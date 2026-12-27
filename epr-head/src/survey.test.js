import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Quaternion,Scene} from 'three'
import {frameFrom,V,makeSurvey,fitCircle} from './survey.js'
import {createHead} from './model.js'

const near=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<tol, a+' != '+b)
test('arbitrary tracker pose recovers a right-handed part frame, projecting the offset circle',()=>{
  const q=new Quaternion().setFromAxisAngle(V(1,-4,2).normalize(),1.4)
  const tr=p=>p.clone().applyQuaternion(q).add(V(-3210,2841,72))
  const A=[V(17,19,0),V(-20,1,0),V(-9,-2,0),V(0,87,0)].map(tr)
  const B=[0,.53,1.8,2.7,5.8].map(t=>tr(V(25*Math.cos(t),25*Math.sin(t),14)))
  const n=V(0,0,1).applyQuaternion(q)
  const f=frameFrom(A,B,tr(V(25,0,6)),n)
  near(f.local(tr(V(12,-25,35))).distanceTo(V(12,-25,35)),0)
  near(f.x.clone().cross(f.y).dot(f.z),1)
  near(fitCircle(B,n).r,25)
})
test('noise-free offset circles have near-zero residual but measurable centre drift',()=>{
  const {anchors}=createHead(new Scene())
  const {chapters:c}=makeSurvey(anchors,false)
  near(c[3].rms,0)
  near(c[3].stats[2][1],Math.hypot(.71,.42))
  near(c[5].stats[2][1],1)
  near(c[6].stats[3][1],Math.hypot(.61,.42,.83))
  near(c[6].stats[5][1],180/Math.PI*Math.atan2(.51,710))
  assert.equal(c.flatMap(g=>g.rows).length,93)
})
