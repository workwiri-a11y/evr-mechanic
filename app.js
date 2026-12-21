{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PARTS=['มอเตอร์/เครื่องยนต์','ไฟฟ้า/แบต','ช่วงล่าง','เบรก','ระบบส่งกำลัง','พวงมาลัย','เฟรม/ตัวถัง','ล้อ/ยาง','เครื่องมือ/อู่','อื่นๆ'];
const SKILLS=['ทั่วไป','มอเตอร์/เครื่องยนต์','ไฟฟ้า/แบต','ช่วงล่าง','เบรก','ระบบส่งกำลัง','เฟรม/ตัวถัง','งานเชื่อม/กลึง','CAD/ออกแบบ'];
const ST=[['todo','ยังไม่เริ่ม'],['doing','กำลังทำ'],['stuck','ค้าง/รอของ'],['done','เสร็จแล้ว']];
const DAYS=['อา','จ','อ','พ','พฤ','ศ','ส'];
const CYCLE={'':'y',y:'h',h:'n',n:''},SYM={y:'✓',h:'½',n:'✗','':''};
const VIEWS=['tasks','plan','days','team','admin'];
const API=window.EVR_API_URL||'';
const POLL=15000;

let token='',ver='',me='',admin=false;
let members={},tasks={},avail={},reqs=[];
let view='tasks',filter='all',weekOff=0,planOff=0,editT=null,editM=null,handT=null,curReq=null;
const seen=new Set();
try{token=localStorage.getItem('evr-token')||''}catch(_){}

const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const todayS=()=>ymd(new Date());
const thDate=s=>{const d=parse(s);return d.getDate()+'/'+(d.getMonth()+1)};
const nick=id=>members[id]?.nick||'';
const memList=()=>Object.entries(members).sort((a,b)=>(a[1].nick||'').localeCompare(b[1].nick||'','th'));
const taskList=()=>Object.entries(tasks).sort((a,b)=>a[0].localeCompare(b[0],undefined,{numeric:true}));
const holder=t=>t.holder||t.owner||'';
const blocker=t=>t.after&&tasks[t.after]&&tasks[t.after].status!=='done'?t.after:'';
const daysLeft=t=>{if(!t.due||t.status==='done')return null;return Math.round((parse(t.due)-parse(todayS()))/864e5)};
const canStatus=t=>admin||holder(t)===me||t.helper===me;

function toast(m){const t=$('toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.k);toast.k=setTimeout(()=>t.classList.remove('on'),3000)}

/* ---------- API ---------- */
async function call(action,payload={}){
  if(!API)throw new Error('ยังไม่ได้ใส่ลิงก์หลังบ้านใน config.js');
  const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,token,...payload})});
  const txt=await r.text();let j;
  try{j=JSON.parse(txt)}catch(_){throw new Error('หลังบ้านยังไม่พร้อม: เช็กว่า Deploy เป็น Web app, Who has access = Anyone และกด New version แล้ว')}
  if(j.error==='auth'){logoutLocal();throw new Error('กรุณาล็อกอินใหม่')}
  if(j.error)throw new Error(j.error==='wrong'?'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูก':j.error);
  return j;
}
async function act(action,payload,ok){
  try{const j=await call(action,payload);if(ok)toast(typeof ok==='function'?ok(j):ok);await sync(true);return j}
  catch(e){toast(e.message||'บันทึกไม่สำเร็จ');return null}
}
let syncing=false,lastOk=0;
async function sync(force){
  if(!token||syncing)return;syncing=true;
  try{
    const j=await call('sync',{since:force?'':ver});
    lastOk=Date.now();$('gate').hidden=true;
    if(!j.same){ver=j.v;me=j.me;admin=!!j.admin;
      members={};j.members.forEach(m=>members[m.id]=m);
      tasks={};j.tasks.forEach(t=>tasks[t.id]=t);
      avail=j.avail||{};reqs=j.requests||[];render()}
  }catch(e){if(token&&Date.now()-lastOk>45000){$('gate').hidden=false;$('gate').textContent='เชื่อมต่อไม่ได้ กำลังลองใหม่… ('+(e.message||'')+')'}}
  finally{syncing=false}
}
setInterval(()=>{if(document.visibilityState==='visible')sync()},POLL);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')sync()});
addEventListener('focus',()=>sync());

/* ---------- login ---------- */
function showApp(on){$('loginView').hidden=on;$('appView').hidden=!on}
$('fLogin').addEventListener('submit',async e=>{e.preventDefault();
  $('lErr').hidden=true;$('lGo').disabled=true;$('lGo').textContent='กำลังเข้าสู่ระบบ…';
  try{const j=await call('login',{username:$('lUser').value.trim(),password:$('lPass').value});
    token=j.token;try{localStorage.setItem('evr-token',token)}catch(_){}
    $('lPass').value='';showApp(true);await sync(true)}
  catch(err){$('lErr').hidden=false;$('lErr').textContent=err.message}
  finally{$('lGo').disabled=false;$('lGo').textContent='เข้าสู่ระบบ'}});
function logoutLocal(){token='';ver='';try{localStorage.removeItem('evr-token')}catch(_){}showApp(false)}

/* ---------- helpers ---------- */
function confirmBox(head,html,yes='ยืนยัน'){
  return new Promise(res=>{const d=$('dConf');$('cHead').textContent=head;$('cBody').innerHTML=html;$('cYes').textContent=yes;
    const done=v=>{d.close();$('fConf').onsubmit=null;$('cNo').onclick=null;res(v)};
    $('fConf').onsubmit=e=>{e.preventDefault();done(true)};$('cNo').onclick=()=>done(false);d.oncancel=()=>res(false);d.showModal()});
}
function opts(sel,list,val,blank){sel.innerHTML=(blank!=null?`<option value="">${esc(blank)}</option>`:'')+list.map(([v,l])=>`<option value="${esc(v)}">${esc(l)}</option>`).join('');sel.value=val??''}
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());

/* ---------- header & strip ---------- */
function renderHead(){
  $('meTag').innerHTML=esc(nick(me))+(admin?' <span class="role">admin</span>':'');
  $('adminTab').hidden=!admin;$('addTask').hidden=!admin;
  const n=reqs.filter(r=>r.status==='pending'&&r.to===me).length;$('inboxN').hidden=!n;$('inboxN').textContent=n;
}
function renderStrip(){
  const td=todayS(),open=taskList().filter(([,t])=>t.status!=='done');
  const inToday=memList().filter(([id])=>['y','h'].includes(avail[id]?.[td]));
  const late=open.filter(([,t])=>daysLeft(t)<0).length,soon=open.filter(([,t])=>daysLeft(t)===1||daysLeft(t)===0).length;
  const pend=reqs.filter(r=>r.status==='pending').length,mine=open.filter(([,t])=>holder(t)===me).length;
  $('strip').innerHTML=`<span><span class="k">วันนี้เข้า</span> ${inToday.length?inToday.map(([id])=>`<span class="chip ${avail[id][td]==='h'?'h':''}">${esc(nick(id))}</span>`).join(' '):'<span class="k">-</span>'}</span>
   <span><span class="k">ยังไม่เสร็จ</span> <strong>${open.length}</strong></span>
   <span class="${late?'hot':''}"><span class="k">เลยกำหนด</span> <strong>${late}</strong></span>
   <span><span class="k">ส่งพรุ่งนี้/วันนี้</span> <strong>${soon}</strong></span>
   <span><span class="k">รอตอบรับ</span> <strong>${pend}</strong></span>
   <span><span class="k">งานของฉัน</span> <strong>${mine}</strong></span>`;
}

/* ---------- tasks ---------- */
function rowHTML(id,t){
  const left=daysLeft(t),b=blocker(t),h=holder(t),p=t.prio||3;
  const due=left==null?(t.status==='done'?'<span class="due">เสร็จ</span>':'<span class="due">-</span>'):left<0?`<span class="due late">เลย ${-left} วัน</span>`:left===0?'<span class="due soon">ส่งวันนี้</span>':left===1?'<span class="due soon">ส่งพรุ่งนี้</span>':`<span class="due">ส่ง ${thDate(t.due)}</span>`;
  const pend=t.pendingTo?`<span class="pend">รอ ${esc(nick(t.pendingTo))} ตอบรับ</span>`:'';
  const who=h?`<span class="who">${esc(nick(h))}${t.helper?' +'+esc(nick(t.helper)):''}${pend}</span>`:`<span class="who none">ยังไม่มีคนรับ${pend}</span>`;
  const st=`<span class="stw"><select class="st ${t.status||'todo'}" data-a="st" aria-label="สถานะ" ${canStatus(t)?'':'disabled'}>${ST.map(([k,l])=>`<option value="${k}" ${(t.status||'todo')===k?'selected':''}>${l}</option>`).join('')}</select></span>`;
  let acts='';
  if(t.status!=='done'){
    if(!h&&!t.pendingTo)acts+='<button class="mini yel" data-a="take">รับงาน</button>';
    if(admin&&!h&&!t.pendingTo)acts+='<button class="mini" data-a="assign">สั่งงาน</button>';
    if(h&&(h===me||admin)&&!t.pendingTo)acts+='<button class="mini" data-a="hand">ส่งต่อ</button>';
  }
  if(admin)acts+='<button class="mini" data-a="edit">แก้ไข</button>';
  return `<div class="row p${p} ${t.status==='done'?'done':''}" data-id="${esc(id)}">
    <span class="s c${p}"></span><span class="tid">${esc(id)}</span>
    <span class="ttl" title="${esc(t.title)}">${esc(t.title)}${b&&t.status!=='done'?`<small class="wait">รอ ${esc(b)} เสร็จก่อน</small>`:t.note?`<small>${esc(t.note)}</small>`:''}</span>
    <span class="part">${esc(t.part||'')}</span>${who}${due}${st}<span class="acts">${acts}</span></div>`;
}
function renderTasks(){
  let L=taskList();
  if(filter==='mine')L=L.filter(([,t])=>holder(t)===me||t.helper===me||t.pendingTo===me);
  if(filter==='free')L=L.filter(([,t])=>!holder(t));
  if(filter==='ready')L=L.filter(([,t])=>t.status!=='done'&&!blocker(t));
  if(/^p\d$/.test(filter))L=L.filter(([,t])=>(t.prio||3)==filter[1]);
  const key=t=>[(t.prio||3),t.due||'9999'].join('|');
  const open=L.filter(([,t])=>t.status!=='done').sort((a,b)=>key(a[1]).localeCompare(key(b[1]))),done=L.filter(([,t])=>t.status==='done');
  let html=!open.length&&!done.length?'<div class="empty">ไม่มีงานในตัวกรองนี้</div>':'';
  html+='<div class="rows">'+open.map(([id,t])=>rowHTML(id,t)).join('')+'</div>';
  if(done.length)html+=`<details class="donebox"><summary>เสร็จแล้ว ${done.length} งาน</summary><div class="rows">${done.map(([id,t])=>rowHTML(id,t)).join('')}</div></details>`;
  const keep=$('taskList').querySelector('details')?.open;
  $('taskList').innerHTML=html;if(keep)$('taskList').querySelector('details')?.setAttribute('open','');
}
$('filters').addEventListener('click',e=>{const b=e.target.closest('.f');if(!b)return;filter=b.dataset.f;
  document.querySelectorAll('#filters .f').forEach(x=>x.setAttribute('aria-pressed',x===b));renderTasks()});
async function rowAction(a,id,el){
  const t=tasks[id];
  if(a==='st'){const s=el.value;if(t.status===s)return;t.status=s;await act('setStatus',{id,status:s},s==='done'?id+' เสร็จแล้ว':null)}
  if(a==='take'&&await confirmBox('ยืนยันรับงาน',`รับงาน <b>${esc(id)}</b><br>${esc(t.title)}<br>เป็นของคุณ?`,'รับงาน'))await act('take',{id},'รับ '+id+' แล้ว');
  if(a==='assign')openTask(id,true);
  if(a==='hand')openHand(id);
  if(a==='edit')openTask(id);
}
['taskList','noDate'].forEach(k=>{$(k).addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(b)rowAction(b.dataset.a,b.closest('.row').dataset.id,b)});
  $(k).addEventListener('change',e=>{const s=e.target.closest('select[data-a=st]');if(s)rowAction('st',s.closest('.row').dataset.id,s)})});

/* ---------- requests ---------- */
const mailMsg=(j,to)=>j.mailed?'ส่งแล้ว และส่งเมลแจ้ง '+nick(to)+' แล้ว':j.noEmail?'ส่งแล้ว ('+nick(to)+' ยังไม่มีอีเมล)':'ส่งแล้ว แต่ส่งเมลไม่สำเร็จ';
async function assignTo(id,to){
  const t=tasks[id];
  if(to&&to!==me&&!await confirmBox('ยืนยันสั่งงาน',`สั่งงาน <b>${esc(id)}</b> ${esc(t?.title||'')}<br>ให้ <b>${esc(nick(to))}</b>?<br><small style="color:var(--mute)">${esc(nick(to))} ต้องกดรับก่อน งานจึงจะเป็นของเขา</small>`,'สั่งงาน'))return;
  await act('assign',{id,to},j=>to&&to!==me?mailMsg(j,to):'บันทึกแล้ว');
}
function openHand(id){
  handT=id;const t=tasks[id];$('hTaskName').textContent=id+' '+t.title;
  opts($('hTo'),memList().filter(([i])=>i!==holder(t)).map(([i,m])=>[i,m.nick]),'','เลือกคนรับ');
  ['hDone','hNext','hWhere'].forEach(i=>$(i).value='');$('dHand').showModal();
}
$('fHand').addEventListener('submit',async e=>{e.preventDefault();const to=$('hTo').value;if(!to)return;$('dHand').close();
  const t=tasks[handT];
  if(!await confirmBox('ยืนยันส่งต่องาน',`ส่งต่องาน <b>${esc(handT)}</b> ${esc(t.title)}<br>ให้ <b>${esc(nick(to))}</b>?`,'ส่งต่อ'))return;
  await act('handover',{id:handT,to,done:$('hDone').value.trim(),next:$('hNext').value.trim(),where:$('hWhere').value.trim()},j=>mailMsg(j,to))});
function reqText(r){const t=tasks[r.task];
  return `<div><b>งาน</b> <span class="dot c${t?.prio||3}"></span> ${esc(r.task)} ${esc(t?.title||'')}</div>${t?.due?`<div><b>ต้องส่ง</b> ${esc(thDate(t.due))}</div>`:''}${r.done?`<div><b>ทำถึง</b> ${esc(r.done)}</div>`:''}${r.next?`<div><b>ทำต่อ</b> ${esc(r.next)}</div>`:''}${r.where?`<div><b>ของอยู่</b> ${esc(r.where)}</div>`:''}`}
function showNextReq(){
  if($('dReq').open||$('dConf').open||$('appView').hidden)return;
  const r=reqs.find(r=>r.status==='pending'&&r.to===me&&!seen.has(r.id));if(!r)return;seen.add(r.id);openReq(r);
}
function openReq(r){curReq=r;$('rHead').textContent=(nick(r.from)||'admin')+(r.kind==='assign'?' สั่งงานให้คุณ':' ส่งต่องานให้คุณ');$('rBody').innerHTML=reqText(r);$('dReq').showModal()}
$('fReq').addEventListener('submit',async e=>{e.preventDefault();$('dReq').close();
  if(await confirmBox('ยืนยันรับงาน',`รับงาน <b>${esc(curReq.task)}</b> ${esc(tasks[curReq.task]?.title||'')} เป็นของคุณ?`,'รับงาน'))await act('answer',{rid:curReq.id,yes:true},'รับงาน '+curReq.task+' แล้ว');
  setTimeout(showNextReq,300)});
$('rNo').onclick=async()=>{$('dReq').close();await act('answer',{rid:curReq.id,yes:false},'ปฏิเสธแล้ว');setTimeout(showNextReq,300)};
$('rLater').onclick=()=>{$('dReq').close();setTimeout(showNextReq,300)};
function renderInbox(){
  const L=reqs.filter(r=>r.to===me||r.from===me).slice(0,40);
  $('inbox').innerHTML=L.length?L.map(r=>`<div class="ib ${r.status==='pending'?'pending':''}" data-id="${esc(r.id)}">
     <div><b>${esc(nick(r.from)||'admin')}</b> → <b>${esc(nick(r.to))}</b> · ${r.kind==='assign'?'สั่งงาน':'ส่งต่องาน'} ${esc(r.task)} <span style="color:var(--mute)">${r.date?esc(thDate(r.date)):''}</span></div>
     <div style="font-size:13px">${esc(tasks[r.task]?.title||'')}</div>
     <div>${r.status==='pending'?(r.to===me?'<button class="mini pri" data-a="open">ดูและตอบรับ</button>':'<span class="wait">รอตอบรับ</span>'):r.status==='accepted'?'<span class="chip">รับแล้ว</span>':'<span class="chip n">ปฏิเสธ</span>'}</div></div>`).join(''):'<div class="empty">ยังไม่มีแจ้งเตือน</div>';
}
$('inboxBtn').onclick=()=>{renderInbox();$('dInbox').showModal()};
$('inbox').addEventListener('click',e=>{const b=e.target.closest('[data-a=open]');if(!b)return;const r=reqs.find(x=>x.id===b.closest('.ib').dataset.id);$('dInbox').close();if(r)openReq(r)});

/* ---------- task edit ---------- */
function openTask(id,assign){
  editT=id;const t=id?tasks[id]:{prio:3,status:'todo'};
  $('tHead').textContent=assign?'สั่งงาน '+id:id?'แก้ไข '+id:'งานใหม่';
  $('tTitle').value=t.title||'';$('tP'+(t.prio||3)).checked=true;
  opts($('tPart'),PARTS.map(p=>[p,p]),t.part||'','ไม่ระบุ');
  const ms=memList().map(([i,m])=>[i,m.nick]);
  opts($('tOwner'),ms,t.pendingTo||t.owner||'','ยังไม่มีคนรับ');opts($('tHelper'),ms,t.helper||'','ไม่มี');
  opts($('tAfter'),taskList().filter(([i])=>i!==id).map(([i,x])=>[i,i+' '+x.title.slice(0,40)]),t.after||'','ไม่ต้องรอ');
  $('tDue').value=t.due||'';$('tStart').value=t.start||'';$('tNote').value=t.note||'';
  $('tDel').hidden=!id;$('tDel').textContent='ลบงาน';delete $('tDel').dataset.sure;
  clashNote();$('dTask').showModal();if(assign)$('tOwner').focus();
}
$('addTask').onclick=()=>openTask(null);
$('fTask').addEventListener('submit',async e=>{e.preventDefault();
  const task={id:editT||'',title:$('tTitle').value.trim(),prio:Number(document.querySelector('input[name=tPrio]:checked')?.value||3),part:$('tPart').value,helper:$('tHelper').value,due:$('tDue').value,start:$('tStart').value,after:$('tAfter').value,note:$('tNote').value.trim()};
  if(!task.title)return;
  const old=editT?tasks[editT]:null,want=$('tOwner').value,cur=old?(old.pendingTo||old.owner||''):'';
  $('dTask').close();
  const j=await act('saveTask',{task},want!==cur?null:(old?'บันทึกแล้ว':'เพิ่มงานแล้ว'));
  if(j&&want!==cur)await assignTo(j.id,want);
});
$('tDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='กดอีกครั้งเพื่อลบจริง';return}
  $('dTask').close();await act('deleteTask',{id:editT},'ลบ '+editT+' แล้ว')};
const span=t=>{const a=t.start||t.due,b=t.due||t.start;if(!a)return null;return a<=b?[a,b]:[b,a]};
function clashNote(){
  const p=$('tOwner').value,a=$('tStart').value||$('tDue').value,b=$('tDue').value||$('tStart').value,el=$('tClash');
  if(!a){el.hidden=true;return}
  const lo=a<b?a:b,hi=a<b?b:a,msg=[];
  if(p){const hit=taskList().filter(([id,t])=>id!==editT&&t.status!=='done'&&(holder(t)===p||t.pendingTo===p)&&span(t)&&span(t)[0]<=hi&&lo<=span(t)[1]);
    if(hit.length)msg.push(nick(p)+' มีงาน '+hit.map(([id])=>id).join(', ')+' ช่วงเดียวกัน')}
  const dueHit=$('tDue').value?taskList().filter(([id,t])=>id!==editT&&t.status!=='done'&&t.due===$('tDue').value).map(([id])=>id):[];
  if(dueHit.length)msg.push('วันส่งชนกับ '+dueHit.join(', '));
  el.hidden=!msg.length;el.textContent=msg.join(' · ');
}
['tOwner','tStart','tDue'].forEach(i=>$(i).addEventListener('change',clashNote));

/* ---------- timeline ---------- */
const PD=21;
function clashes(){const res={},byP={};
  taskList().forEach(([id,t])=>{if(t.status==='done')return;const sp=span(t),p=holder(t);if(!sp||!p)return;(byP[p]=byP[p]||[]).push([id,sp])});
  Object.values(byP).forEach(L=>L.forEach(([i,a])=>L.forEach(([j,b])=>{if(i<j&&a[0]<=b[1]&&b[0]<=a[1]){(res[i]=res[i]||[]).push(j);(res[j]=res[j]||[]).push(i)}})));return res}
function monday(off){const d=new Date();d.setDate(d.getDate()-((d.getDay()+6)%7)+off*7);return d}
function renderPlan(){
  const s=monday(planOff),ds=[...Array(PD)].map((_,i)=>{const d=new Date(s);d.setDate(s.getDate()+i);return ymd(d)});
  const td=todayS(),first=ds[0],last=ds[PD-1],cl=clashes(),ti=ds.indexOf(td);
  $('pLabel').textContent=thDate(first)+' – '+thDate(last);
  const nc=Object.keys(cl).length;$('pWarn').hidden=!nc;$('pWarn').textContent='มีงานทับช่วงกัน '+nc+' งาน';
  const tcol=ti>=0?`<div class="tcol" style="grid-column:${ti+2}"></div>`:'';
  let html='<div class="prow phead"><div class="lab"></div>'+ds.map((d,i)=>{const x=parse(d);return `<div class="d ${d===td?'t':''}" style="grid-column:${i+2}">${DAYS[x.getDay()]}<br>${x.getDate()}</div>`}).join('')+'</div>';
  const lanes={};
  taskList().forEach(([id,t])=>{const sp=span(t);if(!sp||sp[1]<first||sp[0]>last)return;if(t.status==='done'&&sp[1]<td)return;const k=holder(t)||'';(lanes[k]=lanes[k]||[]).push([id,t,sp])});
  const order=[...memList().map(([id])=>id),''].filter(k=>lanes[k]);
  order.forEach(k=>{const L=lanes[k].sort((a,b)=>a[2][0].localeCompare(b[2][0]));
    html+=`<div class="plane">${k?esc(nick(k)):'ยังไม่มีคนรับ'}</div>`;
    L.forEach(([id,t,sp])=>{const a=sp[0]<first?0:ds.indexOf(sp[0]),b=sp[1]>last?PD-1:ds.indexOf(sp[1]);
      html+=`<div class="prow"><div class="lab" title="${esc(t.title)}">${esc(id)} ${esc(t.title)}</div>${tcol}<button class="pbar p${t.prio||3} ${t.status||'todo'} ${cl[id]?'clash':''}" data-id="${esc(id)}" style="grid-column:${a+2}/${b+3}" title="${esc(id+' '+t.title)}">${esc(id)} ${esc(thDate(sp[0]))}${sp[0]!==sp[1]?'–'+esc(thDate(sp[1])):''}</button></div>`});
  });
  if(!order.length)html+='<div class="empty" style="margin-top:8px">ช่วงนี้ยังไม่มีงานที่ลงวันไว้</div>';
  html+='<div class="prow pfoot"><div class="lab">ต้องส่ง</div>'+ds.map((d,i)=>{const n=taskList().filter(([,t])=>t.due===d&&t.status!=='done').length;return `<div class="c ${n>=2?'hot':''}" style="grid-column:${i+2}">${n||''}</div>`}).join('')+'</div>';
  $('plan').innerHTML=html;
  const nd=taskList().filter(([,t])=>t.status!=='done'&&!t.due&&!t.start);
  $('noDateWrap').hidden=!nd.length;$('noDate').innerHTML=nd.map(([id,t])=>rowHTML(id,t)).join('');
}
$('plan').addEventListener('click',e=>{const b=e.target.closest('.pbar');if(b&&admin)openTask(b.dataset.id)});
$('pPrev').onclick=()=>{planOff--;renderPlan()};$('pNext').onclick=()=>{planOff++;renderPlan()};$('pNow').onclick=()=>{planOff=0;renderPlan()};

/* ---------- availability ---------- */
function renderDays(){
  const s=monday(weekOff),ds=[...Array(7)].map((_,i)=>{const d=new Date(s);d.setDate(s.getDate()+i);return d});
  const td=todayS(),ms=memList();
  $('wLabel').textContent=thDate(ymd(ds[0]))+' – '+thDate(ymd(ds[6]));
  const head='<thead><tr><th></th>'+ds.map(d=>`<th class="${ymd(d)===td?'t':''}">${DAYS[d.getDay()]} ${d.getDate()}</th>`).join('')+'</tr></thead>';
  const body='<tbody>'+ms.map(([id,m])=>{const can=admin||id===me;return '<tr><th class="nm '+(id===me?'mine':'')+'">'+esc(m.nick)+'</th>'+ds.map(d=>{const v=avail[id]?.[ymd(d)]||'';
    return `<td><button class="cell ${v}" data-m="${esc(id)}" data-d="${ymd(d)}" ${can?'':'disabled'} aria-label="${esc(m.nick)} ${ymd(d)}">${SYM[v]}</button></td>`}).join('')+'</tr>'}).join('')+'</tbody>';
  const foot='<tfoot><tr><td style="text-align:left;color:var(--mute)">คนเข้า</td>'+ds.map(d=>{const k=ymd(d),n=ms.filter(([id])=>['y','h'].includes(avail[id]?.[k])).length;return `<td class="${n<2&&k>=td?'low':''}">${n}</td>`}).join('')+'</tr></tfoot>';
  $('avTable').innerHTML=head+body+foot;
}
$('avTable').addEventListener('click',async e=>{const c=e.target.closest('.cell');if(!c||c.disabled)return;
  const m=c.dataset.m,d=c.dataset.d,nv=CYCLE[avail[m]?.[d]||''];
  (avail[m]=avail[m]||{})[d]=nv;renderDays();renderStrip();
  await act('setAvail',{member:m,date:d,v:nv})});
$('wPrev').onclick=()=>{weekOff--;renderDays()};$('wNext').onclick=()=>{weekOff++;renderDays()};$('wNow').onclick=()=>{weekOff=0;renderDays()};

/* ---------- team ---------- */
function renderTeam(){
  const td=todayS();
  $('teamList').innerHTML=memList().map(([id,m])=>{
    const open=taskList().filter(([,t])=>t.status!=='done'&&holder(t)===id);
    const late=open.filter(([,t])=>daysLeft(t)<0).length,stuck=open.filter(([,t])=>t.status==='stuck').length,v=avail[id]?.[td]||'';
    const pend=reqs.filter(r=>r.status==='pending'&&r.to===id).length;
    return `<div class="mrow"><span><span class="nm">${esc(m.nick)}</span>${m.role==='admin'?' <span class="chip h">admin</span>':''}<span class="sub" style="display:block">${esc([m.year,m.skill].filter(Boolean).join(' · '))}</span></span>
      <span class="hide sub">${esc([m.phone,m.line&&('Line '+m.line)].filter(Boolean).join(' · '))}</span>
      <span class="nums"><span>ถือ ${open.length}</span>${stuck?`<span class="bad">ค้าง ${stuck}</span>`:''}${late?`<span class="bad">เลย ${late}</span>`:''}${pend?`<span class="bad">รอตอบ ${pend}</span>`:''}${v?`<span class="chip ${v==='h'?'h':v==='n'?'n':''}">วันนี้ ${SYM[v]}</span>`:''}</span><span></span></div>`}).join('');
}

/* ---------- my profile ---------- */
$('meTag').onclick=()=>{const m=members[me]||{};$('meHead').textContent=m.nick||'';$('meEmail').value=m.email||'';$('mePhone').value=m.phone||'';$('meLine').value=m.line||'';$('meOld').value='';$('meNew').value='';$('dMe').showModal()};
$('fMe').addEventListener('submit',async e=>{e.preventDefault();const m=members[me]||{};
  const p={member:{...m,id:me,email:$('meEmail').value.trim(),phone:$('mePhone').value.trim(),line:$('meLine').value.trim()}};
  if($('meNew').value){p.password=$('meNew').value;p.oldPassword=$('meOld').value}
  if(await act('saveMember',p,'บันทึกแล้ว'))$('dMe').close()});
$('logout').onclick=async()=>{$('dMe').close();try{await call('logout')}catch(_){}logoutLocal()};

/* ---------- admin ---------- */
function renderAdmin(){
  if(!admin)return;
  $('memAdmin').innerHTML=memList().map(([id,m])=>`<div class="mrow" data-id="${esc(id)}"><span><span class="nm">${esc(m.nick)}</span>${m.role==='admin'?' <span class="chip h">admin</span>':''}</span>
    <span class="sub">ชื่อผู้ใช้: <b>${m.username?esc(m.username):'<span class="wait">ยังไม่ตั้ง</span>'}</b>${m.hasPass?'':' · <span class="wait">ยังไม่มีรหัส</span>'}</span>
    <span class="sub hide">${m.email?esc(m.email):'<span class="wait">ไม่มีอีเมล</span>'}</span>
    <span class="acts"><button class="mini" data-a="edit">แก้ไข</button></span></div>`).join('');
}
$('memAdmin').addEventListener('click',e=>{const b=e.target.closest('[data-a=edit]');if(b)openMem(b.closest('.mrow').dataset.id)});
function openMem(id){
  editM=id;const m=id?members[id]:{role:'member'};
  $('mHead').textContent=id?'แก้ไข '+m.nick:'เพิ่มสมาชิก';
  $('mNick').value=m.nick||'';$('mUser').value=m.username||'';$('mPass').value='';$('mRole').value=m.role||'member';
  $('mPassHint').textContent=id&&m.hasPass?'เว้นว่าง = ใช้รหัสเดิม':'ยังไม่มีรหัส';
  $('mYear').value=m.year||'';$('mPhone').value=m.phone||'';$('mLine').value=m.line||'';$('mEmail').value=m.email||'';
  opts($('mSkill'),SKILLS.map(s=>[s,s]),m.skill||'','ไม่ระบุ');
  $('mDel').hidden=!id||id===me;$('mDel').textContent='ลบสมาชิก';delete $('mDel').dataset.sure;
  $('dMem').showModal();
}
$('addMem').onclick=()=>openMem(null);
$('fMem').addEventListener('submit',async e=>{e.preventDefault();
  const p={member:{id:editM||'',nick:$('mNick').value.trim(),username:$('mUser').value.trim(),role:$('mRole').value,email:$('mEmail').value.trim(),year:$('mYear').value.trim(),skill:$('mSkill').value,phone:$('mPhone').value.trim(),line:$('mLine').value.trim()}};
  if($('mPass').value)p.password=$('mPass').value;
  if(await act('saveMember',p,'บันทึกแล้ว'+(p.password?' ส่งชื่อผู้ใช้กับรหัสให้ '+p.member.nick+' ได้เลย':'')))$('dMem').close()});
$('mDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='กดอีกครั้งเพื่อลบจริง';return}
  $('dMem').close();await act('deleteMember',{id:editM},'ลบแล้ว')};

/* ---------- views ---------- */
function setView(v){if(v==='admin'&&!admin)v='tasks';view=v;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.v===v));
  VIEWS.forEach(k=>$('v-'+k).hidden=k!==v);
  if(location.hash.slice(1)!==v)history.replaceState(null,'','#'+v);render()}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setView(b.dataset.v)});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(VIEWS.includes(h)&&h!==view)setView(h)});
function render(){if(!me)return;renderHead();renderStrip();
  if(view==='tasks')renderTasks();if(view==='plan')renderPlan();if(view==='days')renderDays();if(view==='team')renderTeam();if(view==='admin')renderAdmin();
  showNextReq()}

/* ---------- install (PWA) ---------- */
let deferred=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('install').hidden=false});
$('install').onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$('install').hidden=true};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ---------- boot ---------- */
const h0=location.hash.slice(1);view=VIEWS.includes(h0)?h0:'tasks';
if(token){showApp(true);VIEWS.forEach(k=>$('v-'+k).hidden=k!==view);sync(true)}else showApp(false);
}
