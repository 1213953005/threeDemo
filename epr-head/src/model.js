import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import Delaunator from 'delaunator'

const tau = 2*Math.PI
const polar=(r,a)=>[r*Math.cos(a),r*Math.sin(a)]
const V=(...args)=>new T.Vector3(...args)
const steel=(color,roughness=.32,metalness=.8)=>new T.MeshStandardMaterial({color,metalness,roughness})
const silver=steel(0xaeb9c4), satin=steel(0x8a99a9,.42), bright=steel(0xe1e6ea,.22)
const dark=steel(0x4b5a69), black=steel(0x233041,.54), gold=steel(0xc7974d,.34)
const colors=['#087cac','#c1631f','#09816c','#9b4aa6','#2f62ca']
export {colors}
const shellY=(r,inner=false)=>Math.sqrt((inner?2.76:3.02)**2-r*r)-.96

// Circular apertures are part of both curved surfaces and remain open in exploded view.
function cap(holes,inner){
  const r=inner?2.325:2.44, points=[],shade=[],normals=[],plane=[],ids=[]
  function add(x,z,id=-1){
    const y=shellY(Math.hypot(x,z),inner)
    const tone=id>=0 ? .28 : .99
    shade.push(tone,tone,tone)
    points.push(x,y,z);plane.push([x,z]);ids.push(id)
    normals.push(...V(x,y+.96,z).normalize().multiplyScalar(inner?-1:1).toArray())
  }
  for(let j=1;j<=34;j++){
    const n=j===34?192:Math.ceil(tau*j)
    for(let i=0;i<n;i++){
      const [x,z]=polar(r*j/34,tau*(i+.5)/n)
      if(!holes.some(h=>Math.hypot(h.x-x,h.z-z)<h.radius+.018))add(x,z)
    }
  }
  holes.forEach(({x,z,radius},id)=>{
    for(let i=0;i<32;i++){
      const [dx,dz]=polar(radius,tau*i/32)
      add(x+dx,z+dz,id)
    }
  })
  const idx=[],t=Delaunator.from(plane).triangles
  for(let i=0;i<t.length;i+=3){
    const a=t[i],b=t[i+1],c=t[i+2]
    if(ids[a]>=0&&ids[a]===ids[b]&&ids[b]===ids[c])continue
    if(inner)idx.push(a,c,b);else idx.push(a,b,c)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points,3))
  g.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
  g.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  g.setIndex(idx)
  return g
}

export function createHead(scene){
  const groups={}, batches=new Map(), primitives=new Map()
  const activeMaterials=colors.map(c=>steel(new T.Color(c).lerp(new T.Color(0xffffff),.09),.31,.56))
  function layer(name,travel,feature=-1,accessory=false){
    const l=new T.Group()
    l.name=name;l.userData={travel,feature,accessory}
    scene.add(l);groups[name]=l;return l
  }
  const body=layer('顶盖本体',0), bolts=layer('主螺柱',1.15), tubes=layer('贯穿件',1.82)
  const guide=layer('MSTM 导向管',1.55,0,true),rods=layer('垂直吊杆',2.45,1,true)
  const frame=layer('吊装框架',4.35,1,true),base=layer('AMS 桥架底座',2.35,2,true)
  const tray=layer('桥架示意',3.8,2,true),vent=layer('排气管线',3.35,3,true)
  const datum=layer('顶盖本体基准面',-.3,4)
  const [blue,amber,teal,purple]=activeMaterials
  const liners=[]
  function shape(key,fn){
    if(!primitives.has(key))primitives.set(key,fn())
    return primitives.get(key)
  }
  // Group identical fasteners and nozzles into reusable GPU instances.
  function put(l,g,m,x=0,y=0,z=0,sx=1,sy=1,sz=1,ry=0){
    const key=[l.id,g.id,m.id].join('/')
    if(!batches.has(key))batches.set(key,{l,g,m,matrices:[]})
    const matrix=new T.Matrix4().makeRotationY(ry).scale(V(sx,sy,sz)).setPosition(x,y,z)
    batches.get(key).matrices.push(matrix)
  }
  function cyl(l,m,x,y,z,r,h,n=32){
    put(l,shape('c'+n,()=>new T.CylinderGeometry(1,1,1,n)),m,x,y,z,r,h,r)
  }
  const boxGeo=new T.BoxGeometry()
  function box(l,m,x,y,z,w,h,d,a=0){put(l,boxGeo,m,x,y,z,w,h,d,-a)}
  function turn(l,m,x,y,z,path,n=48){
    const g=shape('t'+n+':'+path.flat(),()=>new T.LatheGeometry(path.map(([r,h])=>new T.Vector2(r,h)),n))
    put(l,g,m,x,y,z)
  }
  function sleeve(l,m,x,y,z,r,h,b,n=32){
    turn(l,m,x,y,z,[[b,0],[r,0],[r,h],[b,h],[b,0]],n)
  }
  function ring(l,m,r,y,t){
    put(l,new T.TorusGeometry(r,t,8,192).rotateX(Math.PI/2),m,0,y,0)
  }
  function line(l,m,pts,r){
    const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a)))
    put(l,new T.TubeGeometry(curve,64,r,16,false),m)
  }
  const holes=[]
  for(let i=-5;i<=5;i++)for(let j=-5;j<=5;j++){
    if(i*i+j*j<=26)holes.push({x:i*.324,z:j*.324,radius:.074})
  }
  for(let i=0;i<16;i++){
    const [x,z]=polar(1.987,tau*(i+.5)/16)
    holes.push({x,z,radius:.059,instrument:true})
  }
  holes.push({x:.162,z:.162,radius:.039,gas:true})
  // General envelope follows ONR Figure 1. Pitch, penetrations and thread detail are visual approximations.
  const flange=new T.Shape()
  flange.absarc(0,0,2.8775,0,tau,false)
  function bore(x,z,r){
    const p=new T.Path();p.absarc(x,-z,r,0,tau,true);flange.holes.push(p)
  }
  bore(0,0,2.325)
  for(let i=0;i<52;i++){
    const [x,z]=polar(2.6925,tau*i/52)
    bore(x,z,.108)
    cyl(bolts,dark,x,.535,z,.101,1.28)
    cyl(bolts,black,x,.603,z,.149,.025)
    turn(bolts,satin,x,.61,z,[[0,0],[.139,0],[.145,.012],[.145,.204],[.13,.22],[0,.22]])
    cyl(bolts,bright,x,.832,z,.127,.009)
    for(let k=0;k<12;k++)cyl(bolts,k===0?black:satin,x,.85+k*.026,z,.105,.013,20)
    turn(bolts,bright,x,1.165,z,[[.102,0],[.094,.021],[.034,.021],[.032,.012],[.032,0]],32)
    cyl(bolts,black,x,1.175,z,.032,.002,6)
    for(let k=0;k<4;k++){
      const [u,v]=polar(.067,tau*k/4)
      cyl(bolts,dark,x+u,1.186,z+v,.009,.002,10)
    }
  }
  put(body,new T.ExtrudeGeometry(flange,{depth:.59,curveSegments:48,bevelEnabled:false}).rotateX(-Math.PI/2),silver)
  ring(body,bright,2.873,.58,.009)
  ring(body,satin,2.875,.055,.005)
  ring(body,bright,2.87,.005,.008)
  for(const r of [2.37,2.43]){
    ring(body,dark,r,-.001,.023)
    ring(body,gold,r,-.012,.014)
  }
  turn(body,silver,0,0,0,[[2.325,.58],[2.56,.59],[2.51,.61],[2.47,.65],[2.44,.702],[2.44,shellY(2.44)],[2.325,shellY(2.325,true)],[2.325,.58]],192)
  ring(body,satin,2.441,.77,.009)
  for(const inside of [false,true]){
    const mat=(inside?satin:silver).clone()
    mat.vertexColors=true
    put(body,cap(holes,inside),mat)
  }
  holes.forEach(({x,z,radius:r,gas,instrument})=>{
    const rad=Math.hypot(x,z),top=gas?2.24:instrument?2.51:2.86
    const bottom=shellY(rad,true)-.125
    // Opening liner connects inner and outer skin.
    const wall=new T.CylinderGeometry(r,r,1,32,1,true)
    const a=wall.attributes.position
    for(let i=0;i<a.count;i++){
      a.setY(i,shellY(Math.hypot(x+a.getX(i),z+a.getZ(i)),a.getY(i)<0))
    }
    wall.computeVertexNormals()
    wall.setIndex(Array.from(wall.index.array).reverse())
    liners.push(wall.translate(x,0,z))

    if(gas)return
    sleeve(tubes,instrument?gold:silver,x,bottom,z,r-.001,top-bottom,r*.66)
    sleeve(tubes,dark,x,bottom,z,r,.026,r*.67)
    const f=instrument ? .091 : .134
    sleeve(tubes,dark,x,top-.12,z,r+.009,.025,r*.78)
    sleeve(tubes,satin,x,top-.088,z,f,.057,r*.68)
    sleeve(tubes,bright,x,top-.03,z,f-.004,.012,r*.68)
    sleeve(tubes,dark,x,top-.018,z,r*.94,.02,r*.66)
    for(let k=0;k<8;k++){
      const [u,v]=polar(f*.84,tau*k/8)
      cyl(tubes,dark,x+u,top-.015,z+v,.012,.015,6)
    }
  })
  put(body,mergeGeometries(liners),new T.MeshStandardMaterial({color:0x535e66,side:T.DoubleSide}))

  // Illustrative fittings. Their positions and counts are for recognition only.
  const anchors=[]
  function foot(l,m,a,r,y,w,d){
    const [x,z]=polar(r,a)
    box(l,m,x,y,z,w,.09,d,a)
    for(const u of [-1,1])for(const v of [-1,1]){
      const [dx,dz]=polar((w/2-.036)*u,a),[fx,fz]=polar((d/2-.036)*v,a+tau/4)
      cyl(l,bright,x+dx+fx,y+.067,z+dz+fz,.022,.044,6)
    }
    return [x,z]
  }
  for(const a of [2.64,2.64+Math.PI]){
    const [x,z]=foot(guide,blue,a,2.32,1.062,.32,.39)
    sleeve(guide,blue,x,1.1,z,.11,1.45,.075)
    for(const y of [1.12,1.23,2.39,2.51])sleeve(guide,bright,x,y,z,.126,.035,.075)
    turn(guide,blue,x,2.54,z,[[.075,0],[.11,0],[.151,.1],[.119,.1],[.075,.01],[.075,0]])
    anchors[0]??=[guide,V(x,2.56,z)]
  }
  function eye(l,m,x,y,z,a,r){
    const p=new T.Shape()
    p.moveTo(-r,-r*1.35);p.lineTo(r,-r*1.35);p.lineTo(r,0);p.absarc(0,0,r,0,Math.PI,false);p.closePath()
    const h=new T.Path();h.absarc(0,0,r*.52,0,tau,true);p.holes.push(h)
    put(l,new T.ExtrudeGeometry(p,{depth:.09,bevelSegments:2,bevelSize:.006,bevelThickness:.006}).translate(0,0,-.045),m,x,y,z,1,1,1,-a)
  }
  for(const a of [1.99,1.99+tau/3,1.99+2*tau/3]){
    const [x,z]=polar(2.258,a)
    eye(body,satin,x,1.246,z,a,.196)
    for(const d of [-.085,.085]){
      const [dx,dz]=polar(d,a+tau/4)
      box(rods,amber,x+dx,1.39,z+dz,.212,.48,.065,a)
    }
    put(rods,new T.CylinderGeometry(.09,.09,.32,32).rotateX(Math.PI/2),bright,x,1.246,z,1,1,1,-a)
    cyl(rods,amber,x,1.628,z,.132,.14)
    cyl(rods,amber,x,2.63,z,.065,2.06)
    for(const y of [1.73,3.34,3.66]){
      cyl(rods,bright,x,y,z,.095,.066)
      cyl(rods,dark,x,y+.053,z,.093,.047,6)
    }
    for(const [dy,w,h] of [[0,.055,.21],[.115,.22,.03],[-.115,.22,.03]]){
      box(frame,satin,x*.5,3.51+dy,z*.5,2.54,h,w,a)
    }
    cyl(frame,dark,x,3.51,z,.145,.245)
    anchors[1]??=[rods,V(x,2.77,z)]
  }
  cyl(frame,satin,0,3.535,0,.364,.28)
  cyl(frame,bright,0,3.67,0,.378,.038)
  eye(frame,dark,0,3.947,0,-.5,.21)
  // Bracket feet, rigid supports and representative instrument runs.
  for(const z of [.42,.88]){
    const x=2.185, y=shellY(Math.hypot(x,z))+.04
    box(base,teal,x,y,z,.35,.142,.29)
    box(base,teal,x,(y+2.72)/2,z,.14,2.72-y,.14)
    box(base,teal,x,2.73,z,.42,.095,.32)
    for(const u of [-1,1])for(const v of [-1,1]){
      cyl(base,bright,x+u*.154,2.801,z+v*.11,.024,.065,6)
      cyl(base,bright,x+u*.134,y+.094,z+v*.1,.023,.055,6)
    }
  }
  box(tray,satin,2.496,2.8,.65,1.252,.04,.671)
  for(const z of [.32,.98])box(tray,dark,2.496,2.87,z,1.25,.17,.04)
  for(let i=0;i<5;i++){
    const z=.43+i*.11
    line(tray,i%2?gold:bright,[[1.85,2.61,z],[1.85,2.807,z],[1.934,2.86,z],[2.53,2.86,z],[3.11,2.86,z]],.027)
  }
  for(const x of [2.11,2.71,3.06])box(tray,teal,x,2.896,.65,.048,.033,.628)
  anchors[2]=[base,V(2.28,2.73,.99)]
  sleeve(vent,purple,.162,1.67,.162,.038,1.39,.026)
  line(vent,purple,[[.162,3.05,.162],[.162,3.12,.162],[.162,3.19,.23],[.162,3.19,.45],[.162,3.19,2.25],[.162,3.19,2.51],[.162,3.25,2.58],[.162,3.37,2.58],[.162,3.52,2.58]],.039)
  for(const z of [.62,1.9])put(vent,new T.CylinderGeometry(.058,.058,.068,24).rotateX(Math.PI/2),bright,.162,3.19,z)
  sleeve(vent,purple,.162,3.495,2.58,.096,.052,.032)
  anchors[3]=[vent,V(.162,3.19,2.4)]
  const sheet=new T.MeshBasicMaterial({color:0x347bfc,transparent:true,opacity:.23,side:T.DoubleSide,depthWrite:false})
  put(datum,new T.RingGeometry(2.31,3.09,160).rotateX(-Math.PI/2),sheet,0,-.027,0)
  ring(datum,activeMaterials[4],3.085,-.026,.014)
  anchors[4]=[datum,V(1.91,-.027,2.42)]
  for(const {l,g,m,matrices} of batches.values()){
    const mesh=new T.InstancedMesh(g,l.userData.feature<0?m:m.clone(),matrices.length)
    matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix))
    mesh.castShadow=l!==datum && matrices.length<400;mesh.receiveShadow=l!==datum
    l.add(mesh)
  }
  return {layers:Object.values(groups),anchors}
}
