import {makeSurvey,V,toWorld,station} from './survey.js'
import {tracker} from './instrument.js'

const $=s=>document.querySelector(s)
const stages=[
 ['先定高度和法向','示例借用法兰下表面。先看靶球在环形区域逐点移动。跟踪仪由距离和两个方向角确定点的位置。','把面点拟合为平面 A，令朝向穹顶的法向为 +Z。A 上的点高度为零，原点和周向仍未确定。','看每个点到 A 的有符号距离。极差是最大值减最小值，仅描述这些点相对拟合面的起伏，不是正式平面度判定。'],
 ['找到平面内的原点','在法兰外圆的一圈上采集示例点。这个截面与 A 有高度差，所以圆心没有直接落在 A 上。','拟合空间圆 B，把圆心沿法向投到 A，得到原点 O。绕 Z 旋转的自由度仍然保留。','比较拟合半径与模型半径。圆的径向残差描述点是否接近同一个圆，不能代表圆心定位准确度。'],
 ['锁定周向，完成建系','采集虚拟定向标记 C。标记只用于演示，公开资料没有给出项目的周向零位。','把 C 投到 A，令从 O 指向该投影的方向为 +X。按右手规则取 Y = Z × X，顶盖坐标系由此确定。','同一个点换了坐标系，数值也会变化。标记投影定义了 X 方向，所以 Y 接近零是建系结果，不是独立精度验证。'],
 ['两圈点确定孔的方向','G1、G2 代表示例导向管的下、上内孔截面。内壁点按已补偿的等效测点表示，靶球轨迹不代表实际可达路径。','分别拟合两个圆。连接下圆心与上圆心得到孔轴的两截面估计。放大局部能看清圆心。','比较上截面中心与名义中心的位置，再看两圆心投影之间的距离。整体平移会改变位置，但不一定改变倾角。'],
 ['分清杆身和连接位置','在同一根示意吊杆的外圆上采两个截面，分别记为 R1 和 R2。它们描述杆身，不代替两端销孔的测量。','连接两截面的外圆拟合中心，得到杆身方向。比较时使用 A 的法向 +Z，它不一定等于现场重力方向。','横向错位是两中心在 XY 面投影的间距。即使每一圈都很圆，杆身仍可能相对 +Z 偏斜。'],
 ['分别观察两个支承面','依次采集 S1、S2 的平坦顶面。螺栓头和支承面属于不同表面。这里用对称布点的中心代表各座中心。','两块面独立拟合，分别得到中心高度和面法向。先比较中心相对 A 的高度，再比较两条法向。','两个面的高度差与两面夹角是不同量。整体抬高两个面不会改变它们之间的高度差。'],
 ['把管段和管口分开看','T1、T2 是直管的两个外圆截面。P 是出口端面上的一圈示例点，用来识别管口位置与朝向。','连接 T1、T2 圆心得到直管段轴线。对 P 拟合端面和圆，圆心代表出口位置，面法向代表接口朝向。','看管口中心相对名义值的三个分量和空间偏移，再看法线倾角。中心重合也不保证端面朝向相同。']
]
const f=n=>(Math.abs(n)<.0005?0:n).toFixed(3)
const values=p=>p.toArray().map(f)
const row=(label,value)=>'<div class="row"><span>'+label+'</span><b>'+value+'</b></div>'
const tag=(s,t)=>'<'+s+'>'+t+'</'+s+'>'
const option=(n,title)=>'<option value="'+n+'">'+(n+1)+' / 8　'+title+'</option>'
const between=(a,b,t)=>a.clone().lerp(b,t)
const orange='#cc4d0d',blue='#165aca',green='#006954',magenta='#ad2780'
export function training(scene,layers,anchors,stage,camera,showView,requestDraw){
  const {frame,chapters}=makeSurvey(anchors)
  const device=tracker()
  scene.add(device.root);device.root.visible=false
  const overlay=document.createElement('canvas')
  overlay.id='trackerInk';overlay.hidden=true;overlay.setAttribute('aria-hidden','true')
  stage.append(overlay)
  const pen=overlay.getContext('2d')
  const phases=[...document.querySelectorAll('#phases button')]
  const chapter=$('#chapter')
  chapter.innerHTML=chapters.map((c,k)=>option(k,c.title)).join('')+option(7,'五项测量回顾')
  let idx=0,phase=0,count=0,playing=false,progress=0,close=false,active=false,last=0
  const current=()=>chapters[idx]
  const axes=[V(0,0,0),V(0,0,0),V(0,0,0),...anchors.slice(0,4).map(([,a])=>a)]
  const isEnd=()=>idx===7
  const complete=()=>count>=current().rows.length
  function pose(v='iso'){
    let center=V(.97,1.15,.36),d=14.5,dir=V(-.19,.54,1)
    if(idx===0){dir=V(-.21,-.65,1);center.y=.75}
    if(idx===2)dir=V(-.43,.56,1)
    if(close&&!isEnd()){
      if(idx===0){center=V(0,.28,0);dir=V(.22,-1.22,1);d=12}
      else if(idx===1){center=V(0,.45,0);dir=V(.2,1,.6);d=12}
      else if(idx===2){center=V(2.68,.28,0);dir=V(1,.55,.9);d=2.6}
      else{
        center=axes[idx].clone()
        center.y=[1.86,2.51,2.72,3.21][idx-3]
        dir=[V(-.5,.44,1),V(.42,.46,1),V(1,1.5,.48),V(1,.56,.34)][idx-3]
        d=[3.57,4.3,2.15,4.38][idx-3]
        if(idx===5)center.set(2.185,2.72,.65)
        if(idx===6)center.z=1.84
      }
    }
    const factor=close&&[3,4].includes(idx) ? .6 : 1.12
    showView(v,center,dir,d*Math.max(1,factor/camera.aspect))
  }
  function buttons(){
    const reviewing=isEnd()
    $('#play').hidden=$('#single').hidden=reviewing||phase!==0
    $('#play').textContent=playing?'Ⅱ 暂停':!reviewing&&complete()?'↻ 重采':count?'▶ 继续':'▶ 开始采点'
    $('#single').disabled=reviewing||complete()
    $('#prev').disabled=!idx&&!phase
    $('#next').textContent=reviewing?'重新学习':phase===0&&!complete()?'补齐并拟合 ›':phase===0?'看拟合 ›':phase===1?'看分析 ›':idx===6?'看汇总 ›':'下一项 ›'
    $('#detail').style.visibility=reviewing?'hidden':'visible'
    $('#detail').textContent=close?'回到全景':'局部放大'
    $('#phases').hidden=reviewing
    phases.forEach((b,j)=>{
      b.classList.toggle('on',j===phase);b.setAttribute('aria-pressed',j===phase)
      b.textContent=idx===2?['采点','建立坐标系','坐标转换'][j]:['采点','拟合','偏差分析'][j]
    })
    $('#beamStatus').textContent=reviewing?'点击汇总中的任一项，回看偏差分析':phase===0?
      (close?'局部视图 · 橙色为已采点':'橙色为已采点 · 红色虚线为示意光路')+' · '+count+' / '+current().rows.length:
      phase===1?'橙色为测点 · 绿色为拟合结果 · 蓝色为基准 A':idx<3?'蓝色为基准 A · 坐标单位 mm':'绿线为名义 · 紫线为偏差放大 100 倍 · 数值未放大'
  }
  function updateCount(){
    const c=current(),p=c.rows[count-1],name=idx<3?'仪器系':'顶盖系'
    let text=row(playing?'正在跟踪':complete()?'采集完成':'等待采点',count+' / '+c.rows.length)
      +'<progress value="'+count+'" max="'+c.rows.length+'"></progress>'
    if(p){
      const coords=values(idx<3?p.instrument:p.local)
      text+=row('已采点 · '+name,p.id)+row('X / mm',coords[0])+row('Y / mm',coords[1])+row('Z / mm',coords[2])
      text+=row('等效斜距 / mm',f(p.range))+row('方位角 / 仰角',f(p.az*180/Math.PI)+'° / '+f(p.el*180/Math.PI)+'°')
    }else text+='<div>按「开始采点」连续演示本组，或按「采一点」逐个观察。</div>'
    $('#readout').innerHTML=text
    buttons()
  }
  function table(){
    const pts=current().rows.slice(0,count)
    if(!pts.length)return ''
    const local=idx>=3||idx===2&&phase===2
    const headers=['点号','X','Y','Z']
    if(phase&&idx!==2)headers.push('残差')
    return '<details><summary>点明细 · '+(local?'顶盖系':'仪器系')+' / mm</summary><table><thead><tr>'+headers.map(h=>tag('th',h)).join('')+'</tr></thead><tbody>'+
      pts.map(p=>{
        const cells=[p.id,...values(local?p.local:p.instrument)]
        if(headers.length===5)cells.push(f(p.residual))
        return '<tr>'+cells.map(x=>tag('td',x)).join('')+'</tr>'
      }).join('')+'</tbody></table></details>'
  }
  function results(){
    const c=current()
    const metrics=c.stats.map(([name,num,unit])=>row(name,f(num)+(unit||' mm'))).join('')
    let detail=''
    if(idx===2){
      const p=c.rows[0]
      const coords=q=>values(q).join(' / ')
      $('#readout').innerHTML=row('定向点 C','mm')+'仪器系<br>'+coords(p.instrument)+'<br>顶盖系<br>'+coords(p.local)
      detail=phase===1?'<p>右手坐标系已建立。后续测点统一变换到这个坐标系中。</p>':metrics
    }else{
      const first=c.groups[0].fit
      const fit=c.groups.map(g=>g.type==='circle'?row(g.name+' 半径',f(g.fit.r)+' mm'):row(g.name+' 平面残差 RMS',f(Math.sqrt(g.fit.residuals.reduce((s,r)=>s+r*r,0)/g.rows.length))+' mm')).join('')
      const info=idx===0?row('法向 · 仪器系',values(frame.z).join(' / ')):idx===1?row('原点 O · 仪器系 / mm','')+values(frame.origin).join(' / '):
        idx===5?c.groups.map(g=>row(g.name+' 中心高度',f(g.fit.c.z)+' mm')).join(''):row('首个圆心 · 顶盖系 / mm','')+values(first.c).join(' / ')
      $('#readout').innerHTML=phase===1?fit+info:metrics
      detail='<p class="reason">本组拟合残差 RMS 为 '+f(c.rms)+' mm。'+(idx===0||idx===5?'按点到各自拟合面的距离计算。':'按各圆面内的径向残差计算。')+'它反映点群与拟合几何的贴合程度，不能替代位置偏差。</p>'
    }
    $('#report').innerHTML=detail+table()
  }
  function summary(){
    $('#guide').innerHTML='<h3>五项结果放在一起看</h3><p>各行对应不同的几何量，不能用同一个阈值比较。选择一行可回到对应示例。</p>'
    $('#readout').innerHTML=row('坐标系','O · X Y Z')+row('模拟点总数',chapters.reduce((s,c)=>s+c.rows.length,0))+row('结果性质','教学数据')
    $('#report').innerHTML=[0,3,4,5,6].map((k,j)=>{
      const g=chapters[k]
      return '<button class="jump" data-jump="'+k+'">'+row(g.summary,f(g.stats[[0,2,2,2,3][j]][1])+' mm ›')+'</button>'
    }).join('')+'<p class="reason">拟合残差小，只说明点群贴近拟合结果。整个零件仍可能有位置偏移或方向偏差。本例不做合格判定。</p>'
    $('#report').querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>select(+b.dataset.jump,2))
  }
  function select(k,s=0,reset=false){
    playing=false;progress=0
    if(idx!==k||reset||phase!==s)close=k>=3&&k<=6&&s>0
    idx=k;phase=s;count=s&&!isEnd()?current().rows.length:0
    chapter.value=k
    // Remove adjacent equipment in the sample view. The transform remains assembled.
    layers.forEach((l,n)=>{
      l.visible=n===0||(isEnd()?n!==layers.length-1:k>=3&&l.userData.feature===k-3&&l===anchors[k-3][0])
    })
    device.root.visible=!close&&!isEnd()
    device.smr.visible=!isEnd()&&s===0
    if(isEnd())summary()
    else{
      const a=stages[k]
      $('#guide').innerHTML='<h3>'+a[0]+'</h3><p>'+a[s+1]+'</p>'
      $('#report').innerHTML=''
      if(s)results();else updateCount()
    }
    buttons();pose();requestDraw(true)
    $('aside').scrollTop=0
  }
  function show(){
    active=true;overlay.hidden=false;select(idx,phase,true)
  }
  function hide(){
    active=playing=false;overlay.hidden=true;device.root.visible=false
  }
  chapter.onchange=()=>select(+chapter.value)
  phases.forEach((b,k)=>b.onclick=()=>select(idx,k))
  $('#prev').onclick=()=>phase?select(idx,phase-1):select(idx-1,2)
  $('#next').onclick=()=>isEnd()?select(0):phase<2?select(idx,phase+1):select(idx+1)
  $('#play').onclick=()=>{
    if(complete()){count=0;progress=0;$('#report').innerHTML=''}
    playing=!playing;last=performance.now();updateCount();requestDraw()
  }
  $('#single').onclick=()=>{playing=false;progress=0;capture();requestDraw()}
  $('#detail').onclick=()=>{close=!close;device.root.visible=!close;buttons();pose();requestDraw(true)}
  function capture(){
    count=Math.min(count+1,current().rows.length)
    if(complete()){playing=false;progress=0}
    updateCount();$('#report').innerHTML=table()
  }
  function tick(t){
    if(!active||!playing)return false
    progress+=Math.max(0,Math.min(300,t-last))/820;last=t
    if(progress>=1){progress-=1;capture()}
    return true
  }
  $('#export').onclick=()=>{
    const data=[['模拟章节','点号','仪器X_mm','仪器Y_mm','仪器Z_mm','顶盖X_mm','顶盖Y_mm','顶盖Z_mm','名义X_mm','名义Y_mm','名义Z_mm','面或径向残差_mm','等效斜距_mm','方位角_deg','仰角_deg']]
    for(const c of chapters)for(const p of c.rows)data.push([c.title,p.id,...values(p.instrument),...values(p.local),...values(p.nom),p.residual===undefined?'':f(p.residual),f(p.range),(p.az*180/Math.PI).toFixed(7),(p.el*180/Math.PI).toFixed(7)])
    data.push([],['教学模拟 · 全流程预生成数据','比较量','数值','单位'])
    for(const c of chapters)for(const [label,n,u] of c.stats)data.push([c.title,label,f(n),u||'mm'])
    const url=URL.createObjectURL(new Blob(['\ufeff'+data.map(r=>r.join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='EPR-teaching-survey.csv';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),3000)
  }

  let lens,target
  function aim(){
    if(isEnd())return
    const pts=current().rows
    const lastPt=pts[Math.max(0,count-1)].local
    const nextPt=pts[Math.min(count,pts.length-1)].local
    const t=Math.min(1,progress*1.45)
    target=toWorld(between(lastPt,nextPt,t*t*(3-2*t)))
    lens=device.aim(target)
  }
  function draw(){
    if(!active)return
    const w=stage.clientWidth,h=stage.clientHeight,scale=Math.min(2,devicePixelRatio)
    if(overlay.width!==Math.round(w*scale)||overlay.height!==Math.round(h*scale)){
      overlay.width=Math.round(w*scale);overlay.height=Math.round(h*scale)
    }
    pen.setTransform(scale,0,0,scale,0,0);pen.clearRect(0,0,w,h)
    pen.lineCap=pen.lineJoin='round'
    function screen(q){
      const p=q.clone().project(camera)
      return [(1+p.x)*w/2,(1-p.y)*h/2,Math.abs(p.z)<=1]
    }
    function path(points,color,width=2,dash=[],fill=''){
      const pts=points.map(screen)
      if(pts.some(p=>!p[2]))return
      pen.beginPath()
      pts.forEach(([x,y],j)=>j?pen.lineTo(x,y):pen.moveTo(x,y))
      if(fill){pen.closePath();pen.fillStyle=fill;pen.fill()}
      pen.setLineDash(dash)
      if(width>=2){pen.strokeStyle='#ffffffb0';pen.lineWidth=width+2;pen.stroke()}
      pen.lineWidth=width;pen.strokeStyle=color;pen.stroke();pen.setLineDash([])
    }
    const used=[]
    function label(p,text,c,offset=0){
      const [x,y,ok]=screen(p)
      if(!ok||x<0||x>w||y<0||y>h)return
      pen.font='600 '+(w<500?11:13)+'px system-ui'
      const tw=pen.measureText(text).width+14
      const u=Math.max(3,Math.min(w-tw-3,x-tw/2+offset))
      let v=Math.max(22,Math.min(y-35,h-26))
      for(let k=0;k<6&&used.some(([a,b,r])=>u<a+r+2&&u+tw>a-2&&Math.abs(v-b)<26);k++)v+=27
      if(v>h-24)return
      used.push([u,v,tw])
      pen.beginPath();pen.roundRect(u,v,tw,24,5)
      pen.fillStyle='#fffffff5';pen.fill();pen.strokeStyle=c+'5a';pen.lineWidth=1;pen.stroke()
      pen.fillStyle=c;pen.textBaseline='middle';pen.fillText(text,u+7,v+12)
    }
    function mark(q,c,r=4,hollow=false){
      const [x,y,ok]=screen(q)
      if(!ok)return
      pen.beginPath();pen.arc(x,y,r,0,2*Math.PI)
      if(!hollow){pen.fillStyle=c;pen.fill()}
      pen.strokeStyle=hollow?c:'white';pen.lineWidth=1.6;pen.stroke()
    }
    const circle=(p,r,n=V(0,1,0))=>{
      const u=V().crossVectors(n,Math.abs(n.x)<.9?V(1,0,0):V(0,1,0)).normalize()
      const v=V().crossVectors(n,u)
      return Array.from({length:81},(_,j)=>p.clone().addScaledVector(u,r*Math.cos(Math.PI*j/40)).addScaledVector(v,r*Math.sin(Math.PI*j/40)))
    }
    const O=V()
    const showAxes=isEnd()||idx>=2&&phase!==0||idx>2
    if(!close&&(idx>0||phase)){
      path(circle(O,3.02),blue,1.6,[],'#347eff18')
      if(idx>0||phase)label(V(-2.67,0,.65),'A',blue)
      const axesNow=showAxes?[[V(1.92,0,0),'X','#bc3535'],[V(0,0,-1.96),'Y',green],[V(0,2.4,0),'Z',blue]]:[[V(0,2.4,0),'+Z',blue]]
      for(const [p,name,c] of axesNow){
        path([O,p],c,2.6);mark(p,c,3);label(p,name,c)
      }
      if(idx>=2||idx===1&&phase){mark(O,green);label(O,'O',green,-15)}
    }
    if(isEnd())return
    const c=current()
    if(!close)label(toWorld(station).add(V(0,.26,0)),'激光跟踪仪','#294157')
    if(!phase){
      if(!idx&&!close)label(V(-2.105,0,1.52),'法兰下表面 · 示例',blue)
      c.rows.forEach((p,k)=>mark(toWorld(p.local),k<count?orange:'#758a9f',k<count?4:3,k>=count))
      if(!close)path([lens,target],'#e33329',2,[7,4])
      mark(target,'#e33821',9,true)
      label(target,(complete()?'已采 ':playing?'跟踪 ':'靶球 ')+c.rows[Math.min(c.rows.length-1,progress>.001?count:Math.max(count-1,0))].id,'#bb391c',24)
      return
    }
    if(idx===2){
      const p=toWorld(c.rows[0].local),foot=p.clone().setY(0)
      path([p,foot,O],orange,2,[5,4]);mark(p,orange,5);label(p,'C · 定向标记',orange);return
    }
    const amplified=phase===2&&idx>=3
    const plot=(p,nom)=>toWorld(amplified?between(nom,p,100):p)
    const geom=(g,nominal)=>{
      const {fit,nom}=g
      const center=nominal?toWorld(nom.c):plot(fit.c,nom.c)
      const color=nominal?green:amplified?magenta:green
      const normal=toWorld(nominal?nom.n:amplified?between(nom.n,fit.n,100):fit.n).normalize()
      if(g.type==='circle'){
        path(circle(center,(nominal?nom.r:fit.r)/1000,normal),color,2)
        if(g.name==='P')path([center,center.clone().addScaledVector(normal,.55)],color,2.5)
      }else if(idx===5){
        const points=g.rows.map(p=>{
          const foot=p.local.clone().addScaledVector(fit.n,-p.local.clone().sub(fit.c).dot(fit.n))
          return nominal?toWorld(p.nom):plot(foot,p.nom)
        })
        path(points,color,2,[],color+'2e')
        path([center,center.clone().addScaledVector(normal,.35)],color,2.5)
      }
      if(idx===1)path([center,O],green,2,[4,3])
      if(idx!==0)mark(center,color,4)
      if(!nominal)label(center,idx===0?'A · 拟合面':g.name+(g.type==='circle'?' 圆心':' 面中心'),color,20)
      return center
    }
    if(!amplified)c.rows.forEach(p=>mark(toWorld(p.local),orange,3.6))
    for(const nominal of amplified?[true,false]:[false]){
      const centers=c.groups.map(g=>geom(g,nominal))
      if(centers.length>1)path(centers.slice(0,2),nominal?green:amplified?magenta:green,2.7,nominal?[5,4]:[])
    }
  }
  return {show,hide,aim,draw,pose,tick}
}
