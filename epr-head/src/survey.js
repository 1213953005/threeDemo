import {Vector3, Quaternion, Matrix4} from 'three'

// Millimetres, right-handed part coordinates, +Z up. Three.js uses metres and +Y up.
export const V=(...args)=>new Vector3(...args)
export const toWorld=p=>V(p.x,p.z,-p.y).multiplyScalar(.001)
export const station=V(4150,-2600,2360)
const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1)
const degrees=180/Math.PI
const mean=pts=>pts.reduce((s,p)=>s.add(p),V()).divideScalar(pts.length)
const dot=(p,q)=>p.dot(q)
const sub=(p,q)=>p.clone().sub(q)
const project=(p,o,n)=>p.clone().addScaledVector(n,-sub(p,o).dot(n))
const basis=(n,ref=X)=>{
  const u=project(ref,V(),n).normalize()
  return [u,V().crossVectors(n,u)]
}
const rms=arr=>Math.sqrt(arr.reduce((s,a)=>s+a*a,0)/arr.length)

// Orthogonal least squares: the eigenvector of the smallest covariance eigenvalue.
export function fitPlane(pts,hint=Z){
  const c=mean(pts),a=Array.from({length:3},()=>[0,0,0])
  for(const p of pts){
    const d=sub(p,c).toArray()
    for(let i=0;i<3;i++)for(let j=0;j<3;j++)a[i][j]+=d[i]*d[j]
  }
  const v=[X.clone(),Y.clone(),Z.clone()]
  for(let pass=0;pass<24;pass++){
    const [i,j]=[[0,1],[0,2],[1,2]].sort(([u,w],[s,t])=>Math.abs(a[s][t])-Math.abs(a[u][w]))[0]
    if(Math.abs(a[i][j])<1e-12)break
    const theta=.5*Math.atan2(2*a[i][j],a[i][i]-a[j][j])
    const b=Math.cos(theta),d=Math.sin(theta)
    for(let k=0;k<3;k++){
      const x=a[k][i],y=a[k][j];a[k][i]=b*x+d*y;a[k][j]=-d*x+b*y
    }
    for(let k=0;k<3;k++){
      const x=a[i][k],y=a[j][k];a[i][k]=b*x+d*y;a[j][k]=-d*x+b*y
    }
    const x=v[i].clone()
    v[i].multiplyScalar(b).addScaledVector(v[j],d)
    v[j].multiplyScalar(b).addScaledVector(x,-d)
  }
  const n=v[[0,1,2].sort((i,j)=>a[i][i]-a[j][j])[0]].normalize()
  if(n.dot(hint)<0)n.negate()
  const residuals=pts.map(p=>sub(p,c).dot(n))
  return {n,c,residuals}
}

// Fit a circle in its local plane using centred algebraic least squares.
export function fitCircle(pts,hint=Z){
  const plane=fitPlane(pts,hint), {n,c}=plane
  const [u,v]=basis(n,Math.abs(n.x)>.9?Y:X)
  let xx=0,xy=0,yy=0,bx=0,by=0,rr=0
  for(const p of pts){
    const q=sub(p,c),x=q.dot(u),y=q.dot(v),r2=x*x+y*y
    xx+=x*x;xy+=x*y;yy+=y*y;bx+=x*r2/2;by+=y*r2/2;rr+=r2
  }
  const det=xx*yy-xy*xy
  if(Math.abs(det)<1e-10)throw Error('无法从共线点确定圆')
  const x=(yy*bx-xy*by)/det,y=(xx*by-xy*bx)/det
  const center=c.clone().addScaledVector(u,x).addScaledVector(v,y)
  const r=Math.sqrt(rr/pts.length+x*x+y*y)
  const radial=pts.map(p=>project(p,center,n).distanceTo(center)-r)
  return {c:center,n,r,residuals:radial,axial:plane.residuals}
}

export function frameFrom(A,B,C,up){
  const plane=fitPlane(A,up)
  const z=plane.n, ring=fitCircle(B,z)
  const origin=project(ring.c,plane.c,z)
  const [x,y]=basis(z,sub(C,origin))
  return {origin,x,y,z,local(p){
    const q=sub(p,origin)
    return V(dot(q,x),dot(q,y),dot(q,z))
  }}
}

export function makeSurvey(anchors,noise=true){
  const spin=new Quaternion().setFromRotationMatrix(new Matrix4().makeRotationZ(-.48))
    .multiply(new Quaternion().setFromAxisAngle(Y,.12))
  const raw=p=>sub(p,station).applyQuaternion(spin)
  let seq=1
  const jitter=()=>noise ? .035*Math.sin(++seq*41.439):0
  const sets=[]
  const add=(name,type,ideal,actual=ideal,hint=Z)=>{
    const rows=actual.map((p,j)=>{
      const q=p.clone().add(V(jitter(),jitter(),jitter()))
      // Synthetic optical observations refer to equivalent, already compensated points.
      const m=raw(q),range=m.length(),az=Math.atan2(m.y,m.x),el=Math.asin(m.z/range)
      const instrument=V(Math.cos(el)*Math.cos(az),Math.cos(el)*Math.sin(az),Math.sin(el)).multiplyScalar(range)
      return {name,id:name+'-'+String(j+1).padStart(2,'0'),nom:ideal[j],instrument,range,az,el}
    })
    const g={name,type,rows,hint};sets.push(g);return g
  }
  const circle=(center,r,count=8,n=Z)=>{
    const [u,v]=basis(n)
    return Array.from({length:count},(_,k)=>{
      const a=2*Math.PI*k/count
      return center.clone().addScaledVector(u,r*Math.cos(a)).addScaledVector(v,r*Math.sin(a))
    })
  }
  const A=add('A','plane',circle(V(),2515,12).map((p,j)=>j%2?p.multiplyScalar(2830/2515):p))
  const B=add('B','circle',circle(V(0,0,280),2877.5,12))
  const C=add('C','mark',[V(2877.5,0,485)])
  const rawPts=g=>g.rows.map(p=>p.instrument)
  const frame=frameFrom(rawPts(A),rawPts(B),rawPts(C)[0],Z.clone().applyQuaternion(spin))
  const axis=(id,ref,z1,z2,r,drift)=>{
    const center=V(ref.x*1000,-ref.z*1000,0)
    return [z1,z2].map((z,k)=>{
      const o=center.clone().setZ(z)
      return add(id+(k?'2':'1'),'circle',circle(o,r),circle(o.add(k?drift:V(.15,-.10,0)),r))
    })
  }
  const tube=axis('G',anchors[0][1],1370,2310,75,V(.86,.32,.08))
  const rod=axis('R',anchors[1][1],1940,3180,65,V(-.34,.52,-.14))
  const pads=[-420,-880].map((y,k)=>{
    const pts=[[-112,-62],[0,-62],[112,-62],[112,62],[0,62],[-112,62]].map(([x,b])=>V(2185+x,y+b,2777.5))
    return add('S'+(k+1),'plane',pts,pts.map(p=>p.clone().add(V(0,0,(k ? .78:-.22)+(p.x-2185)*(k ? .0015:-.0004)))))
  })
  const pipe=[-990,-1700].map((y,k)=>{
    const p=V(162,y,3190)
    return add('T'+(k+1),'circle',circle(p,39,8,Y),circle(p.add(V(.23,0,k ? .64:.13)),39,8,Y),Y)
  })
  const port=add('P','circle',circle(V(162,-2580,3547),69),circle(V(162.61,-2580.42,3547.83),69,8,V(.002,-.003,1).normalize()))
  for(const g of sets){
    g.rows.forEach(p=>p.local=frame.local(p.instrument))
    if(g.type==='mark')continue
    const fit=g.type==='plane'?fitPlane:fitCircle
    g.fit=fit(g.rows.map(p=>p.local),g.hint)
    g.nom=fit(g.rows.map(p=>p.nom),g.hint)
    g.rows.forEach((p,j)=>p.residual=g.fit.residuals[j])
  }
  const span=g=>Math.max(...g.fit.residuals)-Math.min(...g.fit.residuals)
  const axisStats=([a,b])=>{
    const d=sub(b.fit.c,a.fit.c)
    return [['上截面中心 ΔX',b.fit.c.x-b.nom.c.x],['上截面中心 ΔY',b.fit.c.y-b.nom.c.y],
      ['两中心横向错位',Math.hypot(d.x,d.y)],['轴线与 +Z 夹角',d.angleTo(Z)*degrees,'°']]
  }
  const part=(title,groups,stats,summary)=>({
    title,groups,stats,summary,rows:groups.flatMap(g=>g.rows),
    rms:rms(groups.flatMap(g=>g.fit?.residuals??[0]))
  })
  const d=sub(port.fit.c,port.nom.c)
  return {frame,chapters:[
    part('05　基准面 A',[A],[['面点残差极差',span(A)],['残差最大绝对值',Math.max(...A.fit.residuals.map(Math.abs))]],'A 面点残差极差'),
    part('建立原点 O',[B],[['拟合半径',B.fit.r],['半径偏差',B.fit.r-B.nom.r]],'外圆半径'),
    part('确定周向 X',[C],[['标记投影到 O 的距离',Math.hypot(C.rows[0].local.x,C.rows[0].local.y)]],'定向'),
    part('01　MSTM 导向管',tube,axisStats(tube),'导向管横向错位'),
    part('02　垂直吊杆',rod,axisStats(rod),'吊杆横向错位'),
    part('03　AMS 桥架底座',pads,[['支座 1 中心 ΔZ',pads[0].fit.c.z-2777.5],['支座 2 中心 ΔZ',pads[1].fit.c.z-2777.5],
      ['支座 2 − 支座 1',pads[1].fit.c.z-pads[0].fit.c.z],['两面夹角',pads[0].fit.n.angleTo(pads[1].fit.n)*degrees,'°']],'两座中心高差'),
    part('04　排气管线',[...pipe,port],[['管口 ΔX',d.x],['管口 ΔY',d.y],['管口 ΔZ',d.z],
      ['管口中心空间偏移',d.length()],['端面法线与 +Z',port.fit.n.angleTo(Z)*degrees,'°'],
      ['直段相对 A 的倾角',Math.abs(90-sub(pipe[1].fit.c,pipe[0].fit.c).angleTo(Z)*degrees),'°']],'管口中心偏移')
  ]}
}
