(() => {
  const panel = document.querySelector('#hardware')
  const tabs = panel.dataset.group === 'power'
    ? {dcdc:'DC-DC 拓扑', feedback:'反馈电阻', mosfet:'MOSFET 损耗'}
    : {impedance:'阻抗', stackup:'叠层设计', skew:'等长'}
  const states = new Map()
  const nav = document.createElement('nav')
  nav.setAttribute('aria-label','选择计算工具')
  nav.className = 'hw-tabs'
  const root = document.createElement('div')
  panel.append(nav, root)
  function activate() {
    const query = new URLSearchParams(location.search)
    const requested = query.get('tab')
    const id = Object.hasOwn(tabs, requested) ? requested : Object.keys(tabs)[0]
    nav.innerHTML = Object.entries(tabs).map(([key,label]) =>
      '<a href="?tab='+key+'" '+(key===id?'aria-current="page"':'')+'>'+label+'</a>'
    ).join('')
    if (!states.has(id)) states.set(id,{})
    const state = states.get(id)
    if (id==='impedance' && query.has('h')) {
      Object.assign(state,{diff:'1',solve:'1',target:'90'})
    }
    mount(id,state)
  }
  panel.addEventListener('click',event=>{
    const link = event.target.closest('.hw-tabs a, a.jump')
    if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    const jump = link.classList.contains('jump')
    history.pushState(null,'',link.href)
    activate()
    nav.querySelector('[aria-current]').focus({preventScroll:true})
    if(jump) nav.scrollIntoView({block:'start'})
  })
  window.addEventListener('popstate',activate)
  activate()

  function mount(id,state) {
    const rows = []
    const fmt = n => Number(n.toPrecision(5))
    const check = (ok,msg) => { if (!ok) throw Error(msg) }
    const result = (label,value,unit='') => {
      if (typeof value === 'number') {
        check(Number.isFinite(value),'计算超出范围')
        value = fmt(value)
      }
      rows.push([label,value+' '+unit])
    }
    const ti = code => 'https://www.ti.com/lit/an/'+code+'/'+code+'.pdf'
    const adi = 'https://www.analog.com/media/en/training-seminars/tutorials/MT-094.pdf'
    const jlc = 'https://jlcpcb.com/pcb-impedance-calculator'
    let fields, notes, extra, diagram
    function field(key,label,initial,choices) {
      const value = state[key] ??= String(initial)
      const control = choices
        ? '<select name="'+key+'">'+choices.map((s,i)=>'<option value="'+i+'" '+(+value===i?'selected':'')+'>'+s+'</option>').join('')+'</select>'
        : '<input type="number" step="any" name="'+key+'" value="'+value+'">'
      fields += '<label>'+label+control+'</label>'
      if(value==='' || !Number.isFinite(+value)) invalid ||= '请填写有效的'+label
      return +value
    }
    function num(k,l,v,min=0,max=1e9) {
      const x=field(k,l,v)
      if(!(x>min && x<=max)) invalid ||= l+' 应大于 '+min+' 且不超过 '+max
      return x
    }
    const geometry = () => field('type','结构',0,['微带线','对称带状线'])
    const dk = (key='dk') => num(key,'介电常数 Dk',4,1,20)
    function power(){
      const mode=field('mode','拓扑',0,['Buck 降压','Boost 升压','反相 Buck-Boost'])
      const lo=num('lo','最低输入 / V',5), hi=num('hi','最高输入 / V',5)
      const v=num('v','输出电压绝对值 / V',3.3), i=num('i','输出电流 / A',2)
      const f=num('f','开关频率 / kHz',500)*1e3
      const r=num('r','电感纹波峰峰值 / 平均值 (%)',30,0,199)/100
      const dv=num('dv','输出纹波上限 / mV',20)*1e-3
      notes=['理想连续导通 CCM，效率 100%，ESR 为零。全范围共用 L，升压另检查 Vin=2Vo/3 处的纹波比例，忽略损耗、瞬态、容差及直流偏压。反相型为单开关，非四开关。','D 依次为 Vo/Vin、1−Vin/Vo、Vo/(Vin+Vo)，Vo 取幅值。Iin=Vo·Io/Vin，IL 为 Io（降压）或 Io/(1−D)。L=Von·D/(f·r·IL)，Von 为降压时 Vin−Vo，其他为 Vin。ΔI=Von·D/(fL)，峰值 IL+ΔI/2。降压 C≥ΔI/(8fΔV)，其余 C≥Io·D/(fΔV)（关断期电感电流低于负载时可能低估）。',{'TI Buck':ti('slva477c'),'TI Boost':ti('slva372d'),'TI 反相':ti('slva721a')}]
      check(lo<=hi,'最低输入不能高于最高输入')
      check(mode===2 || (mode ? hi<v : lo>v),'降压需最低输入高于输出，升压需最高输入低于输出')
      const ends=[...new Set([lo,hi])].map(x=>{
        const d=[v/x,1-x/v,v/(v+x)][mode], avg=mode?i/(1-d):i
        const voltTime=(mode?x:x-v)*d/f
        return {x,d,avg,voltTime,L:voltTime/(r*avg)}
      })
      // Boost ripple ratio is proportional to Vin²(1−Vin/Vo).
      let L=Math.max(...ends.map(e=>e.L))
      if(mode===1 && lo<2*v/3 && hi>2*v/3) L=Math.max(L,4*v/(27*f*r*i))
      result('输出',mode===2?-v:v,'V')
      result('最小电感',L*1e6,'µH')
      let c=0
      for(const {x,d,avg,voltTime} of ends){
        const delta=voltTime/L, p=x+' V · '
        result(p+'占空比',d*100,'%')
        result(p+'平均输入',v*i/x,'A')
        result(p+'电感纹波',delta,'A p-p')
        result(p+'电感峰值',avg+delta/2,'A')
        c=Math.max(c,mode?i*d/(f*dv):delta/(8*f*dv))
      }
      result('端点所需有效电容',c*1e6,'µF')
    }
    function feedback(){
      const reverse=field('mode','计算方向',0,['求上臂电阻','求输出电压'])
      const ref=num('ref','基准 / V',0.8), bottom=num('bottom','下臂 FB 到地 / kΩ',10)
      const target=num('target','目标输出 / V',3.3)
      const series=field('series','上臂标准系列',1,['E24','E96'])
      const upper=reverse?num('upper','上臂 OUT 到 FB / kΩ',31.6):bottom*(target/ref-1)
      notes=['Vout=Vref·(1+R上/R下)，误差=(实际/目标−1)×100%。下臂固定，忽略反馈偏置电流及器件公差。标准值按相邻十倍程就近选取。', '适用于正输出、对地基准的可调稳压器。',{'TI 分压设计':ti('slva477c')}]
      check(target>ref,'目标输出须高于基准')
      const base=series?'100 102 105 107 110 113 115 118 121 124 127 130 133 137 140 143 147 150 154 158 162 165 169 174 178 182 187 191 196 200 205 210 215 221 226 232 237 243 249 255 261 267 274 280 287 294 301 309 316 324 332 340 348 357 365 374 383 392 402 412 422 432 442 453 464 475 487 499 511 523 536 549 562 576 590 604 619 634 649 665 681 698 715 732 750 768 787 806 825 845 866 887 909 931 953 976 1000':'10 11 12 13 15 16 18 20 22 24 27 30 33 36 39 43 47 51 56 62 68 75 82 91 100'
      const nearest=base.split(' ').map(n=>n*10**Math.floor(Math.log10(upper))/(series?100:10)).reduce((a,b)=>Math.abs(a-upper)<=Math.abs(b-upper)?a:b)
      const out=ref*(1+(reverse?upper:nearest)/bottom)
      result(reverse?'输入上臂':'理想上臂',upper,'kΩ')
      result('最近标准上臂',nearest,'kΩ')
      result(reverse?'按输入上臂输出':'按标准上臂输出',out,'V')
      result('目标误差',(out/target-1)*100,'%')
    }
    function mos(){
      const rms=num('rms','全周期 RMS / A',2), rd=num('rd','热态 RDS(on) / mΩ',10)
      const v=num('v','关断 VDS / V',12), i=num('i','换流电流 / A',3)
      const tr=num('tr','上升时间 / ns',10), tf=num('tf','下降时间 / ns',10)
      const q=num('q','总栅电荷 / nC',20), vg=num('vg','驱动摆幅 / V',5), f=num('f','频率 / kHz',500)
      const a=rms*rms*rd,b=v*i*(tr+tf)*f*0.0005,g=q*vg*f*0.001
      result('导通',a,'mW')
      result('开关过渡',b,'mW')
      result('管内两项合计',a+b,'mW')
      result('驱动回路',g,'mW')
      result('系统三项合计',a+b+g,'mW')
      notes=['P导通=Irms²R（已含占空比），P过渡≈VDS·I·(tr+tf)·f/2，P驱动=Qg·Vg·f。','单管硬开关、线性过渡，每周期一次开关。驱动能量分散于驱动器及内外栅阻。未计 Coss、反向恢复与死区。',{'TI MOSFET 损耗':'https://www.ti.com/lit/an/slyt664/slyt664.pdf'}]
    }
    function impedance(){
      const strip=geometry(), diff=field('diff','模式',1,['单端','差分'])
      if(!diff && state.solve==='2') state.solve='0'
      const solve=field('solve','计算方向',1,diff?['正算阻抗','固定间距求线宽','固定线宽求间距']:['正算阻抗','反算线宽'])
      const er=dk(), h=num('h','介质厚 H / mm',0.1), t=num('t','铜厚 T / µm',35)/1000
      let w=solve===1?0:num('w','线宽 W / mm',0.15)
      let s=diff && solve!==2?num('s','边间距 S / mm',0.15):0
      const target=solve?num('target','目标阻抗 / Ω',diff?90:50):0
      const b=2*h+t
      notes=['H 为铜面到相邻平面的净距，带状线上下对称，平面间距 B=2H+T。反算固定叠层及其余尺寸，二分搜索 W/H=0.1～2 或 S/H=0.2～5，T/H≤0.5。','微带 Z₀=87 ln[5.98H/(0.8W+T)]/√(Dk+1.41)，带状 Z₀=60 ln[1.9B/(0.8W+T)]/√Dk。差分 Z≈2Z₀(1−a exp(−kS))，微带 a=0.48、k=0.96/H，带状 a=0.347、k=2.9/B。','仅用于初选。忽略阻焊、梯形蚀刻、铜粗糙度和频散，请以板厂实际叠层与场求解复核。',{'Lattice §7':'https://www.latticesemi.com/api/document/download?id=47960','ADI MT-094':adi,'嘉立创':jlc}]
      check(t<=0.5*h,'铜厚需 ≤ 介质厚的一半')
      if(solve!==1) check(w>=0.1*h-1e-12 && w<=2*h,'线宽须在 0.1H～2H')
      if(diff && solve!==2) check(s>=0.2*h-1e-12 && s<=5*h,'边间距须在 0.2H～5H')
      const single=width=>(strip?60/Math.sqrt(er):87/Math.sqrt(er+1.41))*Math.log((strip?1.9*b:5.98*h)/(0.8*width+t))
      const z=(width,gap)=>single(width)*(diff?2*(1-(strip?0.347:0.48)*Math.exp(-gap*(strip?2.9/b:0.96/h))):1)
      if(solve){
        const width=solve===1, calc=x=>width?z(x,s):z(w,x)
        let left=h*(width?0.1:0.2),right=h*(width?2:5)
        const range=[calc(left),calc(right)].sort((a,b)=>a-b)
        check(target>=range[0] && target<=range[1],'当前范围仅可实现 '+range.map(fmt).join('～')+' Ω')
        for(let k=0;k<60;k++){
          const mid=(left+right)/2
          if((calc(mid)>target)===width) left=mid
          else right=mid
        }
        if(width) w=left
        else s=left
      }
      result('线宽',w,'mm')
      if(diff) result('边间距',s,'mm')
      result('孤立单端',single(w),'Ω')
      if(diff) result('差分',z(w,s),'Ω')
      extra='<a class="jump" href="?tab=stackup">编辑叠层</a>'
    }
    function stack(){
      const n=field('layers','预设',1,['四层','六层'])?6:4
      const layer=field('layer','目标走线',0,Array.from({length:n},(_,i)=>'L'+(i+1)))
      const roles=['信号','地平面','电源平面'], copper=[], role=[], gaps=[], ers=[]
      let total=0
      fields+='</div><div>'
      for(let i=0;i<n;i++){
        const key='n'+n+'i'+i
        fields+='<div class="slice">'
        role[i]=field(key+'role','L'+(i+1),i===1?1:i===n-2?2:0,roles)
        copper[i]=num(key+'cu','铜厚 / µm',i===0||i===n-1?35:18)
        total+=copper[i]/1000
        fields+='</div>'
        if(i<n-1){
          fields+='<div class="slice"><span>介质 '+(i+1)+'</span>'
          gaps[i]=num(key+'gap','厚度 / mm',(n===4?[0.1,1.3,0.1]:[0.1,0.2,0.9,0.2,0.1])[i],0,10)
          ers[i]=dk(key+'dk')
          total+=gaps[i]
          fields+='</div>'
        }
      }
      notes=['剖面按厚度缩放并保留文字最小高度。总厚为各层之和，不含阻焊。预设为教学示例，请与板厂核对压合厚度及 Dk。','目标信号层相邻的完整地或电源层作为参考。内层需两侧介质相同且都有平面。请另行检查回流路径。',{'嘉立创':jlc}]
      const band=(l,h,cu='')=>'<div class="band '+cu+'" style="min-height:'+Math.max(24,h/total*320)+'px">'+l+'</div>'
      for(let i=0;i<n;i++){
        diagram+=band('L'+(i+1)+' · '+roles[role[i]]+' · '+copper[i]+' µm'+(i===layer?' ◀':''),copper[i]/1000,'copper')
        if(i<n-1) diagram+=band(gaps[i]+' mm · Dk '+ers[i],gaps[i])
      }
      result('总厚',total,'mm')
      const refs=[layer-1,layer+1].filter(i=>i>=0&&i<n)
      const inner=refs.length===2, j=layer===0?0:layer-1
      result('目标层','L'+(layer+1))
      if(role[layer] || refs.some(i=>!role[i])) return result('请调整','目标须为信号且紧邻参考平面')
      result('参考层',refs.map(i=>'L'+(i+1)).join(' / '))
      if(inner && (ers[j]!==ers[layer] || gaps[j]!==gaps[layer])) return result('无法传递','仅支持对称带状线')
      const query=new URLSearchParams({type:+inner,h:gaps[j],dk:ers[j],t:copper[layer]})
      extra='<a class="jump" href="?tab=impedance&'+query+'">带入阻抗计算 · USB 90 Ω</a>'
    }
    function skew(){
      const strip=geometry(),er=dk()
      const reverse=field('mode','换算方向',0,['长度差 → 时差','时差 → 长度差'])
      const ratio=strip?1:num('w','线宽 / mm',0.18)/num('h','介质厚 / mm',0.1)
      const x=reverse?num('ps','时差 / ps',10,-1e9):num('mm','长度差 / mm',10,-1e9)
      const eff=strip?er:(er+1)/2+(er-1)/2*(1/Math.sqrt(1+12/ratio)+(ratio<1?0.04*(1-ratio)**2:0))
      const delay=Math.sqrt(eff)/0.299792458
      result('有效介电常数',eff)
      result('传播延迟',delay,'ps/mm')
      result('长度差',reverse?x/delay:x,'mm')
      result('时差',reverse?x:x*delay,'ps')
      notes=['Δt=ΔL·√εeff/c，c=0.299792458 mm/ps。带状线 εeff=Dk。微带令 u=W/H，εeff≈(Dk+1)/2+(Dk−1)/2·[(1+12/u)⁻¹ᐟ²+修正]，u<1 时加 0.04(1−u)²，否则为零。','相同截面的准静态薄铜近似。正值代表更长、更晚，未计过孔、连接器、蛇形耦合及封装延迟。',{'ADI 传输线基础':adi}]
    }
    if(id==='impedance'){
      const query=new URLSearchParams(location.search)
      for(const k of ['type','dk','h','t']){
        const n=Number(query.get(k))
        if(query.has(k)&&Number.isFinite(n)&&(k!=='type'||[0,1].includes(n))) state[k]=String(n)
      }
    }
    root.innerHTML='<div class="inputs"></div><div class="diagram"></div><div aria-live="polite" class="output"></div><button type="button">复制结果</button><span class="status"></span><div class="notes"></div>'
    const el=s=>root.querySelector(s)
    let invalid
    function render(refresh){
      fields=extra=diagram=invalid=''
      notes=[]
      rows.length=0
      let error=''
      try {
        ;({dcdc:power,feedback,mosfet:mos,impedance,stackup:stack,skew})[id]()
      } catch(e){error=e.message}
      error=invalid||error
      if(refresh) el('.inputs').innerHTML='<div class="fields">'+fields+'</div>'
      el('.diagram').innerHTML=invalid?'':diagram
      el('.output').innerHTML=error?'<div class="error">'+error+'</div>':'<div class="stats">'+rows.map(([l,v])=>'<div class="stat">'+l+'<strong>'+v+'</strong></div>').join('')+'</div>'+extra
      el('button').disabled=!!error
      el('.status').textContent=''
      const links=notes.pop()||{}
      const open=el('details')?.open
      el('.notes').innerHTML='<details '+(open?'open':'')+'><summary>公式、适用条件与参考资料</summary>'+notes.map(n=>'<p>'+n+'</p>').join('')+Object.entries(links).map(([l,u])=>'<a href="'+u+'" target="_blank" rel="noopener">'+l+'</a>').join(' · ')+'</details>'
    }
    el('.inputs').oninput=({target})=>{
      state[target.name]=target.value
      if(target.name==='layers') state.layer='0'
      if(target.name==='diff') state.target=target.value==='0'?'50':'90'
      render(target.tagName==='SELECT')
    }
    el('button').onclick=async()=>{
      const report=[document.title,tabs[id],...Array.from(root.querySelectorAll('label'),l=>l.firstChild.textContent+' '+(l.lastChild.selectedOptions?.[0]?.textContent??l.lastChild.value)),...rows.map(r=>r.join(' '))].join('\n')
      try {
        await navigator.clipboard.writeText(report)
        el('.status').textContent='已复制'
      } catch {
        el('.status').innerHTML='<textarea readonly aria-label="请手动复制"></textarea>'
        el('textarea').value=report
        el('textarea').select()
      }
    }
    render(true)
  }
})()
