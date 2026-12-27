import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {studio} from './studio.js'
import {createHead,colors} from './model.js'
import {createLessons,lessons} from './measurement.js'
import {training} from './training.js'

const $=s=>document.querySelector(s)
const features=[
  ['MSTM 导向管','示意','管内孔与导向轴线','英国 ONR 提到多螺柱拉伸机（Multi Stud Tensioning Machine）。它作用于外圈主螺柱。这里用带喇叭口的管件表现可能的导向接口。','缩写对应关系、导向形式、数量和安装位置均未核实。请与堆内控制棒导向管区分。',1],
  ['垂直吊杆','示意','从上部框架到连接耳板','沿橙色杆件向下看，可以看到叉形接头和销轴。观察上下连接点如何确定杆件方向，再对比外圈较短的主螺柱。','三臂框架与吊杆是通用机械示意。实际吊杆用途、端部和数量未核实。',4],
  ['AMS 桥架底座','示意','支承面与安装孔','绿色支座上方是桥架示例。拆解时观察底座顶面、孔组和桥架之间的相对位置。AMS 为气动测量球系统。','厂商资料确定了系统原理，没有给出底座详图。桥架承载物、连接和走向均为示意。',3],
  ['排气管线','走向示意','从穹顶引向外侧','紫色管线示意顶盖排气。沿弯管追踪管口和直管段的方向，可与法兰密封区域的泄漏引出管区分。','IAEA 图 5 标有 Head Vent Line。三维弯头、出口及接口位置为教学布置。',2],
  ['顶盖本体基准面','选面示意','平面、中心轴与周向','蓝色环面沿法兰下表面外延，略微偏移以便观察。仰视可见密封环。一个平面不能独自确定圆心或周向零位。','公开剖面标有结合面 MATING SURFACE，项目的实际测量基准面未确认。',0]
]
const refs=[
  ['英国 ONR · UK EPR 结构完整性评估，图 1 与第 849 段','https://www.onr.org.uk/media/llwnp4h0/ukepr-si-onr-gda-ar-11-027-r-rev-0.pdf#page=148'],
  ['英国 ONR · 机械工程评估，第 312、519 段','https://www.onr.org.uk/media/fhth5o4t/ukepr-me-onr-gda-ar-11-026-r-rev-0.pdf#page=73'],
  ['IAEA ARIS · EPR 设计报告，图 5、6','https://aris.iaea.org/api/DSR/Download?DSRRequestId=10#page=19'],
  ['Framatome · 气动测量球系统，第 2 页','https://www.framatome.com/solutions-portfolio/app/uploads/2025/09/a0708-ps-us-g-en-799-07-24-aeroball-measurement-system.pdf#page=2'],
  ['Framatome · 其他压水堆一体化顶盖实例','https://www.framatome.com/solutions-portfolio/product/a0146/'],
  ['Framatome · 顶盖制造实物照片','https://www.framatome.com/solutions-portfolio/product/a5556/']
]
const link=i=>'<a target="_blank" rel="noopener" href="'+refs[i][1]+'">'+refs[i][0]+' ↗</a>'
$('#refs').innerHTML=refs.map((_,i)=>link(i)).join('')
$('#sources').onclick=()=>$('dialog').showModal()
const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.025,120)
const stage=$('#stage'),viewer=$('#viewer')
let renderer
try{
  renderer=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:false})
}catch(e){
  $('#loading').textContent='无法启动 WebGL 2。请在 Edge 或 Chrome 中启用图形加速并重新打开。'
  throw e
}
stage.append(renderer.domElement)
renderer.setPixelRatio(Math.min(window.devicePixelRatio,1.75))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.02
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFShadowMap
renderer.shadowMap.autoUpdate=false
scene.environment=studio(renderer)
scene.environmentIntensity=.77
const key=new T.DirectionalLight(0xfff6df,2.05)
key.position.set(4,9,5);key.castShadow=true
key.shadow.mapSize.set(1280,1280)
Object.assign(key.shadow.camera,{left:-5,right:5,top:8,bottom:-4,near:.1,far:24})
key.shadow.camera.updateProjectionMatrix()
key.shadow.normalBias=.009;key.shadow.bias=-.00023
const rim=new T.DirectionalLight(0xb8eaff,2.15)
rim.position.set(-5,3,-6)
scene.add(key,rim,new T.HemisphereLight(0xe8f5ff,0xb8c9d4,.65))
const {layers,anchors}=createHead(scene)
const lesson=createLessons(scene,layers,anchors,stage,camera)
let studying=false,phase=0,tilted=false,closeup=false
const shadowMap=document.createElement('canvas')
shadowMap.width=shadowMap.height=256
const ctx=shadowMap.getContext('2d'),fade=ctx.createRadialGradient(128,128,0,128,128,128)
for(const [r,a] of [[0,.36],[.65,.27],[.76,.16],[.9,.045],[1,0]])fade.addColorStop(r,'rgba(27,49,70,'+a+')')
ctx.fillStyle=fade;ctx.fillRect(0,0,256,256)
const shadow=new T.Mesh(new T.PlaneGeometry(7.85,7.85),new T.MeshBasicMaterial({map:new T.CanvasTexture(shadowMap),transparent:true,depthWrite:false}))
shadow.rotation.x=-Math.PI/2;shadow.position.set(-.1,-.17,-.09);scene.add(shadow)

const orbit=new OrbitControls(camera,renderer.domElement)
orbit.minDistance=.24;orbit.maxDistance=55;orbit.autoRotateSpeed=.76
orbit.enableDamping=true;orbit.dampingFactor=.15
const vec=(...v)=>new T.Vector3(...v)
const views={iso:[.47,.74,1],top:[0,1,.0001],front:[0,.04,1],under:[0,-1,.0001]}
const focusDirs=[[-1,.57,.73],[-.25,.26,1],[1,.45,.52],[.43,.49,1],[.48,-.68,1]]
let selected=-1,bare=false,solo=false,tags=true,view='iso',amount=0,targetAmount=0
let move=null,dirty=true,spin=false,fit=true
function toggle(id,val){
  const el=$(id);el.classList.toggle('on',val);el.setAttribute('aria-pressed',val)
}
function spinSet(s){spin=orbit.autoRotate=s;toggle('#rotate',spin);dirty=true}
function stop(){move=null;fit=false;spinSet(false);setViewBtn('')}
orbit.addEventListener('start',stop)
orbit.addEventListener('change',()=>dirty=true)
function setViewBtn(v){
  view=v
  document.querySelectorAll('[data-view]').forEach(b=>toggle('[data-view="'+b.dataset.view+'"]',b.dataset.view===v))
}
function world(i,t=amount){
  const [l,p]=anchors[i]
  return p.clone().add(vec(0,t*l.userData.travel,0))
}
function go(center,dir,distance,smooth=true){
  const end=dir.clone().normalize().multiplyScalar(distance)
  if(!smooth){
    move=null;orbit.target.copy(center);camera.position.copy(center).add(end);orbit.update();dirty=true;return
  }
  move={at:performance.now(),from:orbit.target.clone(),delta:camera.position.clone().sub(orbit.target),center,end}
  dirty=true
}
function overview(v='iso',smooth=true){
  spinSet(false);setViewBtn(v);fit=true
  const t=targetAmount, high=bare?2.86+t*1.82:4.16+t*4.35
  const height=high+(bare?0:.3*t)
  const dir=vec(...views[v]).normalize()
  const visibleHeight=height*Math.hypot(dir.x,dir.z)+6.1*Math.abs(dir.y)
  const d=Math.max(6.2/(camera.aspect*(stage.clientWidth<600 ? .86 : .78)),visibleHeight*1.06)/(.6)+.76
  go(vec(0,high*.39-.15*t,0),dir,d,smooth)
}
function focus(){
  fit=false;spinSet(false);setViewBtn('')
  const i=selected
  const center=world(i,targetAmount)
  if(i===0)center.y-=.65
  if(i===1)center.y-=.29
  if(i===2)center.y-=.53
  if(i===3)center.z-=.89
  if(i===4)center.set(0,-.18*targetAmount,0)
  if(solo){
    const box=new T.Box3()
    for(const l of layers)if(l.visible){
      const bounds=new T.Box3().setFromObject(l)
      box.union(bounds.translate(vec(0,l.userData.travel*(targetAmount-amount),0)))
    }
    return go(box.getCenter(vec()),vec(...focusDirs[i]),box.getBoundingSphere(new T.Sphere()).radius*3.85/Math.min(1,camera.aspect))
  }
  go(center,vec(...focusDirs[i]),[6.1,6.9,5.5,6.7,12.6][i]/Math.min(1,camera.aspect))
}

const pins=[],rows=[],leaders=[]
features.forEach(([name,note],i)=>{
  const text='<span class="num">0'+(i+1)+'</span><span class="name">'+name+'</span><em>'+note+'</em>'
  for(const type of ['pin','feature']){
    const b=document.createElement('button')
    b.className=type;b.innerHTML=text;b.style.setProperty('--tone',colors[i])
    b.onclick=()=>studying?study(i,phase):choose(i===selected?-1:i)
    const pin=type==='pin'
    $(pin?'#labels':'#list').append(b);(pin?pins:rows).push(b)
  }
  const path=document.createElementNS('http://www.w3.org/2000/svg','g')
  path.innerHTML='<path stroke="'+colors[i]+'" fill="none" stroke-width="1.5" stroke-dasharray="5 3"/><circle r="4.5" fill="'+colors[i]+'" stroke="white" stroke-width="1.6"/>'
  $('#lines').append(path);leaders.push(path)
})
function place(){
  const w=stage.clientWidth,h=stage.clientHeight,y0=stage.offsetTop
  const slots=[[],[]]
  pins.forEach((b,i)=>{
    const p=world(i).project(camera)
    const x=(p.x+1)*w/2,y=(1-p.y)*h/2+y0
    const show=tags&&!bare&&(selected<0||selected===i)&&p.z<1&&p.z>-1&&x>=0&&x<=w&&y>=y0&&y<=y0+h
    b.hidden=!show;b.style.display=show?'flex':'none'
    leaders[i].style.display=show?'':'none'
    if(!show)return
    const right=x>w/2
    const list=slots[+right]
    list.push({x,y,i,b,right})
  })
  const top=Math.max(y0,70),bottom=y0+h-48
  for(const list of slots){
    list.sort((a,b)=>a.y-b.y)
    let last=top-40
    list.forEach(({x,y,i,b,right},j)=>{

      const ideal=y-b.offsetHeight/2+(y>viewer.clientHeight/2?32:-32)
      const py=Math.min(bottom-(list.length-j-1)*40,Math.max(last+40,ideal))
      const avoid=right&&py+38>$('#zoom').offsetTop?49:0
      const px=right?w-b.offsetWidth-(w<600?6:18)-avoid:w<600?6:18
      last=py
      b.style.left=px+'px';b.style.top=py+'px'
      const ex=px+(right?0:b.offsetWidth),ey=py+b.offsetHeight/2
      const [line,dot]=leaders[i].children
      line.setAttribute('d','M'+x+' '+y+' L'+(ex+(right?-13:13))+' '+ey+' H'+ex)
      dot.setAttribute('cx',x);dot.setAttribute('cy',y)
    })
  }
}
function refresh(){
  layers.forEach(l=>{
    const {accessory,feature}=l.userData
    l.visible=solo?feature===selected:bare?!accessory&&feature!==4:true
    l.children.forEach(m=>{
      const material=m.material
      if(material.emissive)material.emissive.set(selected===feature&&selected>=0?colors[selected]:0).multiplyScalar(.37)
    })
  })
  renderer.shadowMap.needsUpdate=true
  $('#isolate').disabled=selected<0
  $('#isolate').textContent=solo?'显示全部':'单独查看'
  $('#bare').textContent=bare?'显示全部附件':'只看顶盖本体'
  toggle('#isolate',solo);toggle('#bare',bare);toggle('#tags',tags)
  $('#tags').disabled=bare
  for(const arr of [rows,pins])arr.forEach((b,i)=>{
    b.classList.toggle('active',i===selected);b.setAttribute('aria-pressed',i===selected)
  })
  let content='<small>结构导读</small><h3>从外圈向中心看</h3><p>外圈是 52 根主螺柱，内侧穹顶上有 89 根驱动机构贯穿管和 16 根仪表贯穿管。数量取自公开资料，孔位为近似排列。</p><p>选择测量要素可定位查看。虚线标注表示结构、位置或走向含示意成分。</p>'
  if(bare)content='<small>本体与贯穿件</small><h3>法兰、穹顶和贯穿管</h3><p>浅色密集管群是驱动机构贯穿管，金色管件代表仪表贯穿管。切换仰视可查看密封区域和内壁，拉动拆解滑块可查看孔口。</p>'
  if(selected>=0){
    const [name,note,title,desc,limit,ref]=features[selected]
    content='<small>'+name+' · '+note+'</small><h3>'+title+'</h3><p>'+desc+'</p><p>'+limit+'</p>'+link(ref)
  }
  $('article').innerHTML=content
  dirty=true
}
function choose(i){
  selected=i;bare=solo=false;refresh()
  if(i<0)overview();else focus()
}
$('#bare').onclick=()=>{bare=!bare;solo=false;selected=-1;refresh();overview()}
$('#isolate').onclick=()=>{solo=!solo;refresh();focus()}
$('#tags').onclick=()=>{tags=!tags;refresh()}
$('#rotate').onclick=()=>{move=null;fit=false;setViewBtn('');spinSet(!spin)}
function zoom(k){
  stop()
  const d=camera.position.clone().sub(orbit.target)
  camera.position.copy(orbit.target).add(d.multiplyScalar(k));orbit.update()
}
$('#plus').onclick=()=>zoom(.8);$('#minus').onclick=()=>zoom(1.25)
function explode(t){
  targetAmount=t;$('#slider').value=Math.round(t*100)
  if(selected>=0&&!fit)focus()
  else overview(view||'iso')
}
$('#slider').oninput=e=>explode(+e.target.value/100)
$('#explode').onclick=()=>explode(targetAmount>.01?0:1)
const steps=[...document.querySelectorAll('#steps button')]
function studyView(v='iso'){
  const [center,dir,d]=lesson.pose(closeup)
  spinSet(false);setViewBtn(v);fit=true
  const k=closeup ? .96 : phase===2||selected===4 ? 1.18 : selected===3||selected===2 ? 1.11 : .56
  go(center,v==='iso'?dir:vec(...views[v]),d*Math.max(1,k/camera.aspect),false)
}
function study(i,step,tilt=false,keepView=false){
  closeup=false
  studying=true;phase=step;selected=i;tilted=tilt
  document.body.classList.add('study')
  toggle('#structure',false);toggle('#study',true)
  bare=solo=false
  // Compare only in assembled coordinates, including when switching mid-explosion.
  targetAmount=amount=0
  $('#slider').value=0;$('output').textContent='0%';$('#explode span').textContent='拆解'
  layers.forEach(l=>{l.position.y=0;l.visible=false})
  rows.forEach((b,k)=>{
    b.classList.toggle('active',k===i);b.setAttribute('aria-pressed',k===i)
  })
  steps.forEach((b,k)=>{
    b.classList.toggle('on',k===step);b.setAttribute('aria-pressed',k===step)
  })
  const [question,points,fitInfo,compare,why]=lessons[i]
  const info=[points,fitInfo,compare][step]
  $('#lesson').innerHTML='<small>0'+(i+1)+'　'+features[i][0]+' · 教学示意</small><h3>'+question+'</h3><p>'+info+'</p><p class="reason">'+why+'</p><p class="note">透视标注可穿过实体。A 借用法兰下表面，点位与数量仅用于讲解。</p>'
  $('#tilt').hidden=step!==2||i===4
  $('#closeup').hidden=step===2||i===2||i===4
  $('#closeup').textContent=i===3?'放大管口':'放大截面'
  $('#tilt').textContent=tilt?'还原姿态 · 当前偏斜已夸大':'模拟偏斜 · 夸张示意'
  toggle('#tilt',tilt)
  lesson.update(i,step,tilt)
  renderer.shadowMap.needsUpdate=true
  if(!keepView)studyView()
  dirty=true
}
steps.forEach((button,k)=>button.onclick=()=>study(selected,k))
$('#closeup').onclick=()=>{
  closeup=!closeup
  $('#closeup').textContent=closeup?'返回全貌':selected===3?'放大管口':'放大截面'
  studyView()
}
$('#tilt').onclick=()=>study(selected,phase,!tilted,true)
let tracking=false
const simulation=training(scene,layers,anchors,stage,camera,(v,center,dir,d)=>{
  spinSet(false);setViewBtn(v);fit=true
  go(center,v==='iso'?dir:vec(...views[v]),d,false)
},shadows=>{dirty=true;if(shadows)renderer.shadowMap.needsUpdate=true})
function track(enabled){
  tracking=enabled
  document.body.classList.toggle('tracking',enabled)
  toggle('#tracker',enabled)
  if(!enabled){simulation.hide();return}
  studying=false;lesson.hide();document.body.classList.remove('study')
  toggle('#study',false);toggle('#structure',false)
  $('#tilt').hidden=$('#closeup').hidden=true
  selected=-1;bare=solo=false;amount=targetAmount=0
  $('#slider').value=0;$('output').textContent='0%';$('#explode span').textContent='拆解'
  layers.forEach(l=>l.position.y=0)
  refresh();simulation.show()
}
$('#tracker').onclick=()=>{if(!tracking)track(true)}
$('#study').onclick=()=>{if(tracking)track(false);if(!studying)study(selected<0?4:selected,0)}
$('#structure').onclick=()=>{
  if(!studying&&!tracking)return
  if(tracking)track(false)
  studying=false;lesson.hide();$('#tilt').hidden=true;$('#closeup').hidden=true
  document.body.classList.remove('study')
  toggle('#structure',true);toggle('#study',false)
  tags=true;selected=-1;refresh();overview('iso',false)
}
$('#reset').onclick=()=>{
  if(tracking)return simulation.pose()
  if(studying)return study(selected,phase)
  tags=true;selected=-1;bare=solo=false;refresh();explode(0);overview()
}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>tracking?simulation.pose(b.dataset.view):studying?studyView(b.dataset.view):overview(b.dataset.view))
const ray=new T.Raycaster()
let start
renderer.domElement.addEventListener('pointerdown',e=>start=[e.clientX,e.clientY])
renderer.domElement.addEventListener('pointerup',e=>{
  if(studying||tracking)return
  if(!start||Math.hypot(e.clientX-start[0],e.clientY-start[1])>4||e.button!==0)return
  start=null
  const r=stage.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera)
  const hit=ray.intersectObjects(layers.filter(l=>l.visible),true)[0]
  if(hit&&!solo&&hit.object.parent.userData.feature>=0)choose(hit.object.parent.userData.feature)
})
function resize(){
  const w=stage.clientWidth,h=stage.clientHeight
  camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h)
  if(tracking)return simulation.pose(view||'iso')
  if(studying)return studyView(view||'iso')
  if(fit)overview(view||'iso',false)
  else if(selected>=0)focus()
  dirty=true
}
new ResizeObserver(resize).observe(stage)
track(true);resize()
let prev=performance.now(),lastShadow=0
function draw(now){
  requestAnimationFrame(draw)
  const dt=Math.min(.35,(now-prev)/1e3);prev=now
  if(targetAmount!==amount){
    amount+=(targetAmount-amount)*(1-Math.exp(-dt*6))
    if(Math.abs(amount-targetAmount)<.002)amount=targetAmount
    layers.forEach(l=>l.position.y=amount*l.userData.travel)
    $('#explode span').textContent=amount>.01?'合拢':'拆解'
    $('output').textContent=Math.round(amount*100)+'%'
    if(now-lastShadow>60||amount===targetAmount){
      renderer.shadowMap.needsUpdate=true;lastShadow=now
    }
    dirty=true
  }
  if(move){
    const t=T.MathUtils.smoothstep(now-move.at,0,620)
    orbit.target.lerpVectors(move.from,move.center,t)
    const a=new T.Spherical().setFromVector3(move.delta),b=new T.Spherical().setFromVector3(move.end)
    const angle=b.theta-a.theta
    camera.position.setFromSphericalCoords(T.MathUtils.lerp(a.radius,b.radius,t),T.MathUtils.lerp(a.phi,b.phi,t),a.theta+Math.atan2(Math.sin(angle),Math.cos(angle))*t).add(orbit.target)
    if(t>=1)move=null
    dirty=true
  }
  orbit.update(dt)
  if(tracking&&simulation.tick(now))dirty=true
  if(!dirty)return
  shadow.visible=!tracking&&!studying&&!solo&&camera.position.y>.15
  if(tracking)simulation.aim()
  renderer.render(scene,camera)
  if(tracking)simulation.draw()
  else if(studying)lesson.draw()
  else place()
  dirty=false
  $('#loading').hidden=true
}
requestAnimationFrame(draw)
