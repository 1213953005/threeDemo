import * as T from 'three'

// A is the illustrative plane y=0 of the model. Sample coordinates are construction
// geometry on ideal surfaces, not survey data or a field sampling specification.
export const lessons=[
  ['为什么一个圆心不够？','看导向管直筒段的两圈内壁点。上下截面相隔一段距离，避开了喇叭口。','两圈点各自确定一个示例圆，圆心 C₁、C₂ 的连线表示孔轴。截面是辅助面，外壁轴线不能代替内孔轴线。','把两圆心沿 A 的法向投到 A。轴线与法向平行时，两投影重合。开启偏斜示例，观察它们怎样分开。','单个截面只给出该处中心，无法说明导向方向。'],
  ['外形竖直，连接也对中吗？','在杆身两个截面上看外圆点，再找下方销轴。销轴是另一个几何对象。','两截面中心连成杆身轴线。下销轴中心和上端连接中心用菱形标出，连接位置需要与杆身分开辨认。','比较上下连接中心在 A 上的投影。示例中下端固定，偏斜后上端投影移动。A 的法向不一定是重力铅垂线。','只看杆长，会漏掉上下连接中心之间的横向错位。'],
  ['为什么两个底座要一起看？','橙点取在两块顶面的平坦区。螺栓头高出安装面，不能混作面上的点。','每块顶面各表示一个支承面。菱形代表面中心，连线表示两座相对方向。图中仅画了紧固件，没有还原实际孔系。','沿 A 的法向比较两中心高度，再比较两支承面的朝向。开启偏斜示例可看到两边高度不同。','两面平行仍可能有高差，两中心等高也不能保证面平行。'],
  ['为什么要同时看管口和管段？','看出口端面上的一圈点，再看相邻直管段的两个截面。端面点与直管外圆点分别表示不同表面。','两个截面中心给出直段轴线。管口圆心 P 表示出口位置，端面法线表示接口朝向。弯管不能只用一条直线表示。','P 到 A 的垂距表示出口高度。再看管口法线与 A 法向的夹角，以及直管段相对 A 的方向。','管口中心位置相同，端面朝向也可能不同。'],
  ['基准面能确定什么？','从下方看法兰。橙点散布在示例环形平面上，避开螺柱孔和密封环。此处借用法兰下表面，实际基准待确认。','把环形区域的点拟合为无限延展的平面 A。蓝色区域只画出一部分。法向 n 与 A 垂直，表示高度的参考方向。','选吊杆上一个中心 P，沿法向投到 A 得到 P′。两点间的垂距是相对高度。旋转视角看这条线与 A 的关系。','A 能给出高度零位和法向。确定平面内位置与方位，另需中心和周向依据。']
]
const V=(...a)=>new T.Vector3(...a)
const tau=2*Math.PI
const point='#db5309',line='#007367',face='#175fc9',height='#8a399e'
const ring=(p,r,n=64,alongZ=false)=>Array.from({length:n},(_,i)=>{
  const u=r*Math.cos(i*tau/n),v=r*Math.sin(i*tau/n)
  return p.clone().add(alongZ?V(u,v,0):V(u,0,v))
})
const mid=(a,b)=>a.clone().lerp(b,.5)

// Reuse the same instance matrices and meshes as the assembled model. Only
// show one example of repeated guides and rods, keeping their original frame.
function extract(layer,near){
  const group=new T.Group()
  const m=new T.Matrix4()
  for(const mesh of layer.children){
    const keep=[]
    for(let j=0;j<mesh.count;j++){
      mesh.getMatrixAt(j,m)
      const p=V().setFromMatrixPosition(m)
      if(!near||Math.hypot(p.x-near.x,p.z-near.z)<.53)keep.push(m.clone())
    }
    if(!keep.length)continue
    const copy=new T.InstancedMesh(mesh.geometry,mesh.material.clone(),keep.length)
    keep.forEach((matrix,i)=>copy.setMatrixAt(i,matrix))
    group.add(copy)
  }
  return group
}

export function createLessons(scene,layers,anchors,stage,camera){
  const root=new T.Group()
  scene.add(root);root.visible=false
  const items=anchors.slice(0,4).map(([layer,p],i)=>extract(layer,i<2?p:null))
  const head=extract(layers[0])
  root.add(head,...items)
  const opaque=head.children.map(m=>m.material)
  const ghost=new T.MeshBasicMaterial({color:0x668299,transparent:true,opacity:.105,depthWrite:false,side:T.FrontSide})
  const overlay=document.createElement('canvas')
  overlay.id='geometry';overlay.setAttribute('aria-hidden','true')
  stage.append(overlay)
  const pen=overlay.getContext('2d')
  const tube=anchors[0][1],rod=anchors[1][1]
  const poses=[
    [V(tube.x,1.825,tube.z),V(-.6,.43,1),3.75],
    [V(rod.x,2.43,rod.z),V(.37,.35,1),5.8],
    [V(2.185,2.71,.65),V(.9,1.28,.55),1.98],
    [V(.162,3.23,1.81),V(1,.56,.3),3.55],
    [V(0,.35,0),V(.35,-1.14,1),12.8]
  ]
  const stations=[
    [V(tube.x,1.37,tube.z),V(tube.x,2.31,tube.z)],
    [V(rod.x,1.94,rod.z),V(rod.x,3.18,rod.z)],
    [V(2.185,2.7775,.42),V(2.185,2.7775,.88)],
    [V(.162,3.19,.99),V(.162,3.19,1.7)]
  ]
  const connections=[V(rod.x,1.246,rod.z),V(rod.x,3.51,rod.z)]
  const port=V(.162,3.547,2.58)
  const tiltPivots=[stations[0][0],connections[0],stations[2][0],port]
  const dirs=[V(-.19,.4,1),V(.41,.41,1),V(1,.25,.48),V(1,.43,.46),V(.61,.52,1)]
  let i=4,step=0,tilted=false
  function update(index,phase,tilt){
    i=index;step=phase;tilted=tilt&&step===2&&i!==4
    root.visible=true;overlay.hidden=false
    head.visible=i===4||step===2
    head.children.forEach((m,k)=>m.material=step===2?ghost:opaque[k])
    items.forEach((obj,k)=>{
      obj.visible=k===i||(step===2&&i===4&&k===1)
      obj.rotation.set(0,0,0);obj.position.set(0,0,0)
      if(k===i&&tilted){
        const pivot=tiltPivots[k]
        if(i>=2)obj.rotation.x=-.39
        else obj.rotation.z=-.35
        obj.position.copy(pivot).sub(pivot.clone().applyQuaternion(obj.quaternion))
      }
      obj.updateMatrix()
    })
  }
  function pose(close){
    if(close&&step<2){
      if(i<2)return [stations[i][1],V(.55,1,.75),i===0?.65:.59]
      if(i===3)return [port,V(1,.95,.27),.74]
    }
    if(step===2&&i===3)return [V(0,1.66,0),dirs[i],12.35]
    if(step===2&&i===2)return [V(.9,1.47,.28),dirs[i],8.4]
    if(step===2)return [V(0,1.13,0),dirs[i],11.25]
    if(i===4&&step===1)return [V(0,.55,0),V(.35,-.66,1),13.3]
    return poses[i]
  }
  function hide(){root.visible=false;overlay.hidden=true}
  hide()
  function draw(){
    const w=stage.clientWidth,h=stage.clientHeight,dpr=Math.min(2,devicePixelRatio)
    if(!w||!h)return
    if(overlay.width!==Math.round(w*dpr)||overlay.height!==Math.round(h*dpr)){
      overlay.width=Math.round(w*dpr);overlay.height=Math.round(h*dpr)
    }
    pen.setTransform(dpr,0,0,dpr,0,0)
    pen.clearRect(0,0,w,h)
    pen.lineJoin=pen.lineCap='round'
    const compact=w<580
    const labels=[]
    const moved=p=>tilted?p.clone().applyMatrix4(items[i].matrix):p.clone()
    const screen=p=>{
      const q=p.clone().project(camera)
      return {x:(1+q.x)*w/2,y:(1-q.y)*h/2,ok:q.z>=-1&&q.z<=1}
    }
    function path(pts,c,width=2,dash=false,fill=null,closed=false){
      const a=pts.map(screen)
      if(a.some(p=>!p.ok))return
      pen.beginPath()
      a.forEach(({x,y},k)=>k?pen.lineTo(x,y):pen.moveTo(x,y))
      if(closed)pen.closePath()
      if(fill){pen.fillStyle=fill;pen.fill()}
      pen.setLineDash(dash?[5,5]:[])
      if(width>=2){
        pen.strokeStyle='#ffffffbc';pen.lineWidth=width+2.2;pen.stroke()
      }
      pen.strokeStyle=c;pen.lineWidth=width;pen.stroke();pen.setLineDash([])
    }
    function mark(p,c=point,r=4,diamond=false){
      const {x,y,ok}=screen(p)
      if(!ok)return
      pen.beginPath()
      if(diamond){
        pen.moveTo(x,y-r);pen.lineTo(x+r,y);pen.lineTo(x,y+r);pen.lineTo(x-r,y);pen.closePath()
      }else pen.arc(x,y,r,0,tau)
      pen.fillStyle=c;pen.fill();pen.lineWidth=1.65;pen.strokeStyle='white';pen.stroke()
    }
    function label(p,text,c,side){labels.push({p:screen(p),text,c,side})}
    function arrow(a,b,c){
      path([a,b],c,2.5,true)
      const p=screen(a),q=screen(b)
      if(!p.ok||!q.ok||Math.hypot(q.x-p.x,q.y-p.y)<10)return
      const t=Math.atan2(q.y-p.y,q.x-p.x)
      pen.beginPath();pen.moveTo(q.x,q.y)
      for(const d of [-.41,.41])pen.lineTo(q.x-13*Math.cos(t+d),q.y-13*Math.sin(t+d))
      pen.closePath();pen.fillStyle=c;pen.fill()
    }
    function planeA(){
      const o=V(0,0,0)
      path(ring(o,3.14,120),face,1.7,false,'#4c9af52b',true)
      for(let j=-5;j<=5;j++){
        const z=j*.55,r=Math.sqrt(3.14**2-z*z)
        path([V(-r,0,z),V(r,0,z)],'#3976ba55',.85)
        path([V(z,0,-r),V(z,0,r)],'#3976ba55',.85)
      }
      const sign=i===0||i===1||i===4?1:-1
      const origin=V(sign*1.29,0,-sign*.56),end=origin.clone().setY(1.85)
      arrow(origin,end,face)
      label(end,'法向 n',face,sign)
      label(V(sign*2.52,0,1.2),'基准面 A',face,sign)
    }
    function projection(p,sign){
      const foot=p.clone().setY(0)
      const camRight=V().setFromMatrixColumn(camera.matrixWorld,0)
      camRight.y=0;camRight.normalize().multiplyScalar(sign*.64)
      const high=p.clone().add(camRight),low=foot.clone().add(camRight)
      path([p,foot],height,1.8,true)
      path([p,high,low,foot],height,1.7)
      label(mid(high,low),'相对高度 h',height,sign)
      mark(foot,height,5,true);label(foot,'投影 P′',height,sign)
      mark(p,line,5,true);label(p,'参考点 P',line,sign)
    }
    if(step===2){
      planeA()
      const k=i===4?1:i
      if(k<=1){
        const [a,b]=k===1?connections:stations[0]
        path([moved(a),moved(b)],line,3)
        mark(moved(a),line,4,true)
        if(tilted){
          path([a,b],face,2,true)
          path([a,a.clone().setY(0)],face,1.6,true)
          const pa=a.clone().setY(0),pb=moved(b).setY(0)
          mark(pa,face,5,true);path([pa,pb],height,2.8)
          label(pa,'下点投影',face,-1)
        }
        projection(moved(b),k===0||i===4?-1:1)
      }
      if(k===2){
        const [a,b]=stations[2].map(moved)
        path([a,b],line,3)
        for(const p of [a,b]){
          const f=p.clone().setY(0)
          path([p,f],height,2,true)
          mark(f,height,5,true);mark(p,line,5,true)
        }
        const end=a.clone().add(V(0,0,1.15))
        path([a,end],face,2,true)
        path([a,b],line,2.8)
        if(tilted)path([b,b.clone().setY(a.y)],height,3)
        label(end,'平行于 A',face,-1)
        label(mid(b,b.clone().setY(0)),'两座高度',height,1)
        label(mid(a,b),'面中心连线',line,1)
      }
      if(k===3){
        const [a,b]=stations[3]
        path([moved(a.clone().setZ(.42)),moved(b.clone().setZ(2.22))],line,3)
        label(moved(a),'直段轴线',line,1)
        const end=moved(port.clone().add(V(0,.72,0)))
        arrow(port,end,line);label(end,'端面法线',line,-1)
        projection(port,-1)
      }
    }else if(i===4){
      if(step)planeA()
      for(const r of [2.515,2.83])for(const p of ring(V(),r,12))mark(p)
      label(V(-2.515,0,0),'法兰面示例点',point,-1)
    }else if(i===2){
      const [a,b]=stations[2]
      if(step)path([a,b],line,2.7)
      for(const p of [a,b]){
        const on=(x,z)=>p.clone().add(V(x,0,z))
        if(step){
          path([on(-.21,-.16),on(.21,-.16),on(.21,.16),on(-.21,.16)],face,2,false,'#5094fc52',true)
          mark(p,line,6,true)
        }
        for(const s of [-1,1])for(const t of [-1,1])mark(on(s*.11,t*.065))
      }
      label(a,step?'支承面 1':'后座面点',step?face:point,1)
      label(b,step?'支承面 2':'前座面点',step?face:point,-1)
      if(step)label(mid(a,b),'面中心连线',line,1)
    }else{
      const [a,b]=stations[i],r=[.075,.065,0,.039][i]
      const axis=i===3?'z':'y'
      if(step){
        const start=a.clone(),end=b.clone()
        start[axis]-=.22;end[axis]+=.18
        path([start,end],line,2.7)
        label(mid(a,b),['内孔轴线','杆身轴线','','直段轴线'][i],line,-1)
      }
      ;[a,b].forEach((p,j)=>{
        if(step)path(ring(p,r,48,i===3),face,1.5,false,'#4d9eff40',true)
        for(const q of ring(p,r,6,i===3))mark(q,point,step?3:4)
        if(step)mark(p,line,5,true)
        label(p,step?['圆心 C₁','圆心 C₂'][j]:['截面 1 取点','截面 2 取点'][j],step?line:point,1)
      })
      if(i===1&&step){
        for(const [j,p] of connections.entries()){
          mark(p,height,6,true);label(p,j?'上连接中心':'下销轴中心',height,-1)
        }
      }
      if(i===3){
        if(step){
          path(ring(port,.096),face,2,false,'#438cff60',true)
          const n=port.clone().setY(port.y+.19)
          arrow(port,n,face);label(n,'端面法线',face,-1)
          mark(port,line,5,true)
        }
        for(const p of ring(port,.069,8))mark(p)
        label(port,step?'管口中心 P':'端面点',step?line:point,-1)
      }
    }

    // Reflow labels independently on each side so their leaders follow camera motion.
    pen.font='600 '+(compact?11:13)+'px system-ui, sans-serif'
    pen.textBaseline='middle'
    for(const side of [-1,1]){
      const list=labels.filter(l=>l.side===side&&l.p.ok&&l.p.x>=0&&l.p.x<w&&l.p.y>=0&&l.p.y<h)
        .sort((a,b)=>a.p.y-b.p.y)
      let last=2
      list.forEach(({p,text,c},j)=>{
        const tw=pen.measureText(text).width+16
        const y=Math.max(last+33,Math.min(h-32-(list.length-1-j)*34,p.y))
        last=y
        const pad=compact?5:22
        const x=side===-1?pad:w-pad-tw-(y>h-119?46:0)
        const ex=side===-1?x+tw:x
        pen.beginPath();pen.moveTo(p.x,p.y);pen.lineTo(ex-side*11,y);pen.lineTo(ex,y)
        pen.strokeStyle=c;pen.lineWidth=1.15;pen.stroke()
        pen.beginPath();pen.roundRect(x,y-13,tw,26,6)
        pen.fillStyle='#ffffffef';pen.fill();pen.strokeStyle=c+'66';pen.stroke()
        pen.fillStyle=c;pen.fillText(text,x+8,y)
      })
    }
  }
  return {update,hide,pose,draw}
}
