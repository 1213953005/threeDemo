import * as T from 'three'

// Reflective steel needs both dark flags and bright, broad softboxes.
export function studio(renderer){
  const w=512,h=256,data=new Float32Array(w*h*4)
  for(let row=0;row<h;row++)for(let col=0;col<w;col++){
    const u=col/w, y=row/h, i=(row*w+col)*4
    let v=y<.45?.18+.13*Math.cos(y*18):.045
    if(y>.66)v=.4
    if(y>.875)v=2.2
    if(y>.32&&y<.82)for(const [x,width,power] of [[.06,.09,3],[.21,.022,6],[.34,.105,3.8],[.57,.04,4],[.75,.08,2],[.94,.017,7]]){
      if(Math.abs(u-x)<width/2)v=power
    }
    if(y>.73&&y<.8&&u>.37&&u<.85)v=4.5
    data[i]=v*.91;data[i+1]=v;data[i+2]=v*1.12;data[i+3]=1
  }
  const tex=new T.DataTexture(data,w,h,T.RGBAFormat,T.FloatType)
  tex.mapping=T.EquirectangularReflectionMapping;tex.needsUpdate=true
  const generator=new T.PMREMGenerator(renderer)
  const map=generator.fromEquirectangular(tex).texture
  generator.dispose();tex.dispose()
  return map
}
