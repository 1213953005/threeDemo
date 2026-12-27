import * as T from 'three'
import {station,toWorld,V} from './survey.js'

// A generic motorised tracker on a tripod. The head rotates about the optical centre.
export function tracker(){
  const root=new T.Group(),pan=new T.Group(),barrel=new T.Group(),smr=new T.Group()
  const ink=0x16374b,steel=0x93a8b9,body=0xeff5f3,rubber=0x1a2733,orange=0xf5a523
  function mesh(parent,geo,color,x,y,z,metal=.33){
    const m=new T.Mesh(geo,new T.MeshStandardMaterial({color,roughness:.32,metalness:metal}))
    m.position.set(x,y,z);parent.add(m);return m
  }
  const cy=(g,r,h,c,y)=>mesh(g,new T.CylinderGeometry(r,r,h,40),c,0,y,0)
  const box=(g,x,y,z,w,h,d,c)=>mesh(g,new T.BoxGeometry(w,h,d),c,x,y,z)
  const at=toWorld(station)
  root.position.copy(at)
  for(let j=0;j<3;j++){
    const a=j*2*Math.PI/3
    const bottom=V(.86*Math.cos(a),-2.36,.86*Math.sin(a)),top=V(.185*Math.cos(a),-.57,.185*Math.sin(a))
    const leg=new T.Group()
    leg.position.copy(bottom)
    leg.quaternion.setFromUnitVectors(V(0,1,0),top.clone().sub(bottom).normalize())
    root.add(leg)
    cy(leg,.044,1.05,steel,.56)
    cy(leg,.071,.97,ink,1.43)
    cy(leg,.079,.105,orange,.96)
    cy(leg,.08,.06,rubber,.05)
    cy(leg,.081,.1,rubber,1.79)
    const brace=bottom.clone().lerp(top,.46)
    const end=V(0,-1,0),d=end.clone().sub(brace)
    const strut=cy(root,.022,d.length(),steel,0)
    strut.position.lerpVectors(brace,end,.5)
    strut.quaternion.setFromUnitVectors(V(0,1,0),d.normalize())
  }
  cy(root,.044,.52,rubber,-.816)
  cy(root,.287,.082,rubber,-.55);cy(root,.232,.12,steel,-.464)
  cy(root,.252,.04,orange,-.38)
  root.add(pan);pan.add(barrel)
  cy(pan,.258,.13,ink,-.295)
  for(const x of [-.223,.223]){
    box(pan,x,-.071,0,.081,.405,.237,body)
    const bearing=cy(pan,.119,.094,ink,0)
    bearing.rotation.z=Math.PI/2;bearing.position.x=x
    box(pan,x,-.16,.12,.041,.064,.012,orange)
  }
  mesh(barrel,new T.SphereGeometry(.199,36,24),ink,0,0,0)
  for(const [z,r,h,c] of [[.131,.178,.102,body],[.193,.147,.055,rubber],[.224,.136,.018,orange],[.236,.116,.022,ink],[.252,.092,.01,0x25839e]]){
    const m=cy(barrel,r,h,c,0);m.rotation.x=Math.PI/2;m.position.z=z
  }
  mesh(barrel,new T.SphereGeometry(.034),0xff4333,0,0,.255).material.emissive.set(0xff2420)
  mesh(smr,new T.SphereGeometry(.063,24,16),0xf1f8ff,0,0,0,.94)
  const socket=cy(smr,.046,.013,0x143b52,0)
  socket.rotation.x=Math.PI/2;socket.position.z=.05
  mesh(smr,new T.SphereGeometry(.028),0xff4128,0,0,.054).material.emissive.set(0xff3121)
  root.add(smr)
  function aim(atPoint){
    const d=atPoint.clone().sub(at)
    pan.rotation.y=Math.atan2(d.x,d.z)
    barrel.rotation.x=-Math.atan2(d.y,Math.hypot(d.x,d.z))
    smr.position.copy(d);smr.lookAt(at)
    return d.normalize().multiplyScalar(.278).add(at)
  }
  return {root,aim,smr}
}
