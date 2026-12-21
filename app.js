{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PARTS=['มอเตอร์/เครื่องยนต์','ไฟฟ้า/แบต','ช่วงล่าง','เบรก','ระบบส่งกำลัง','พวงมาลัย','เฟรม/ตัวถัง','ล้อ/ยาง','เครื่องมือ/อู่','เอกสาร','ติดต่อสปอนเซอร์','บัญชี/งบ','อื่นๆ'];
const SKILLS=['ทั่วไป','มอเตอร์/เครื่องยนต์','ไฟฟ้า/แบต','ช่วงล่าง','เบรก','ระบบส่งกำลัง','เฟรม/ตัวถัง','งานเชื่อม/กลึง','CAD/ออกแบบ','วงจร/โปรแกรม','บัญชี/งบประมาณ','ประสานงาน/สปอนเซอร์'];
const PERM_L={'task.view_all':'เห็นงานของทุกฝ่าย','task.take':'กดรับงานเองได้','task.edit_team':'เพิ่ม แก้ ลบงานในฝ่ายตัวเอง','task.assign_team':'สั่งงานในฝ่ายตัวเอง','task.edit_all':'เพิ่ม แก้ ลบงานทุกฝ่าย','task.assign_all':'สั่งงานทุกฝ่าย','avail.edit_others':'แก้วันเข้าของคนอื่น','buy.request':'ส่งคำขอซื้อ','buy.view_all':'ดูคำขอซื้อทุกฝ่าย','buy.manage':'อนุมัติและอัปเดตการซื้อ (ได้รับแจ้งเตือน)','member.manage':'จัดการสมาชิก ชื่อผู้ใช้ รหัส ฝ่าย บทบาท','sys':'ผู้ดูแลระบบ (ทำได้ทุกอย่าง)'};
const BUY_ST={pending:'รออนุมัติ',approved:'อนุมัติแล้ว',rejected:'ไม่อนุมัติ',ordered:'สั่งซื้อแล้ว',received:'ได้ของแล้ว',cancelled:'ยกเลิก'};
const ST=[['todo','ยังไม่เริ่ม'],['doing','กำลังทำ'],['stuck','ค้าง/รอของ'],['done','เสร็จแล้ว']];
const DAYS=['อา','จ','อ','พ','พฤ','ศ','ส'];
const CYCLE={'':'y',y:'h',h:'n',n:''},SYM={y:'✓',h:'½',n:'✗','':''};
const VIEWS=['tasks','plan','days','buy','team','admin'];
const API=window.EVR_API_URL||'';
const POLL=15000;

let token='',ver='',me='',perms=[],allPerms=[];
let members={},tasks={},avail={},reqs=[],buys=[],teams={},roles={};
let view='tasks',filter='all',bfilter='open',weekOff=0,planOff=0,editT=null,editM=null,handT=null,curReq=null,editB=null,editTeam=null,editRole=null,curTeam=null;
const seen=new Set();
try{token=localStorage.getItem('evr-token')||'';curTeam=localStorage.getItem('evr-team')}catch(_){}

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
const can=p=>perms.includes('sys')||perms.includes(p);
const myTeam=()=>members[me]?.team||'';
const canEditT=team=>can('task.edit_all')||(can('task.edit_team')&&team===myTeam());
const canAssignT=team=>can('task.assign_all')||(can('task.assign_team')&&team===myTeam());
const canStatus=t=>canEditT(t.team)||holder(t)===me||t.helper===me;
const teamList=()=>Object.values(teams).sort((a,b)=>a.ord-b.ord);
const teamName=id=>teams[id]?.name||'';
const roleList=()=>Object.values(roles).sort((a,b)=>a.ord-b.ord);
const isSysRole=id=>roles[id]?.perms.includes('sys');
const inTeam=team=>!curTeam||team===curTeam;
const tTag=id=>teams[id]?`<span class="tag" style="--tc:${esc(teams[id].color)}">${esc(teams[id].name)}</span>`:'';
const baht=n=>Number(n||0).toLocaleString('th-TH')+' ฿';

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
    if(!j.same){ver=j.v;me=j.me;perms=j.perms||[];allPerms=j.allPerms||[];
      members={};j.members.forEach(m=>members[m.id]=m);
      teams={};(j.teams||[]).forEach(t=>teams[t.id]=t);roles={};(j.roles||[]).forEach(r=>roles[r.id]=r);buys=j.purchases||[];
      if(curTeam==null||(curTeam&&!teams[curTeam]))curTeam=myTeam();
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
  $('meTag').innerHTML=esc(nick(me))+(roles[members[me]?.role]?' <span class="role">'+esc(roles[members[me].role].name)+'</span>':'');
  $('adminTab').hidden=!(can('member.manage')||can('sys'));
  $('addTask').hidden=!canEditT(curTeam||myTeam());$('addBuy').hidden=!can('buy.request');
  const ts=$('teamSel');ts.innerHTML='<option value="">ทุกฝ่าย</option>'+teamList().map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');ts.value=curTeam||'';
  const n=reqs.filter(r=>r.status==='pending'&&r.to===me).length+(can('buy.manage')?buys.filter(b=>b.status==='pending').length:0);$('inboxN').hidden=!n;$('inboxN').textContent=n;
}
function renderStrip(){
  const td=todayS(),open=taskList().filter(([,t])=>t.status!=='done'&&inTeam(t.team));
  const inToday=memList().filter(([id,m])=>inTeam(m.team)&&['y','h'].includes(avail[id]?.[td]));
  const late=open.filter(([,t])=>daysLeft(t)<0).length,soon=open.filter(([,t])=>daysLeft(t)===1||daysLeft(t)===0).length;
  const pend=reqs.filter(r=>r.status==='pending').length,mine=open.filter(([,t])=>holder(t)===me).length;
  $('strip').innerHTML=`<span><span class="k">วันนี้เข้า</span> ${inToday.length?inToday.map(([id])=>`<span class="chip ${avail[id][td]==='h'?'h':''}">${esc(nick(id))}</span>`).join(' '):'<span class="k">-</span>'}</span>
   <span><span class="k">ยังไม่เสร็จ</span> <strong>${open.length}</strong></span>
   <span class="${late?'hot':''}"><span class="k">เลยกำหนด</span> <strong>${late}</strong></span>
   <span><span class="k">ส่งพรุ่งนี้/วันนี้</span> <strong>${soon}</strong></span>
   <span><span class="k">รอตอบรับ</span> <strong>${pend}</strong></span>
   <span><span class="k">งานของฉัน</span> <strong>${mine}</strong></span>
   <span><span class="k">ขอซื้อรออนุมัติ</span> <strong>${buys.filter(b=>b.status==='pending'&&inTeam(b.team)).length}</strong></span>`;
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
    if(!h&&!t.pendingTo&&can('task.take'))acts+='<button class="mini yel" data-a="take">รับงาน</button>';
    if(canAssignT(t.team)&&!h&&!t.pendingTo)acts+='<button class="mini" data-a="assign">สั่งงาน</button>';
    if(h&&(h===me||canAssignT(t.team))&&!t.pendingTo)acts+='<button class="mini" data-a="hand">ส่งต่อ</button>';
  }
  if(canEditT(t.team))acts+='<button class="mini" data-a="edit">แก้ไข</button>';
  return `<div class="row p${p} ${t.status==='done'?'done':''}" data-id="${esc(id)}">
    <span class="s c${p}"></span><span class="tid">${esc(id)}</span>
    <span class="ttl" title="${esc(t.title)}">${esc(t.title)}${b&&t.status!=='done'?`<small class="wait">รอ ${esc(b)} เสร็จก่อน</small>`:t.note?`<small>${esc(t.note)}</small>`:''}</span>
    <span class="part">${curTeam?esc(t.part||''):tTag(t.team)}</span>${who}${due}${st}<span class="acts">${acts}</span></div>`;
}
function renderTasks(){
  let L=taskList().filter(([,t])=>inTeam(t.team));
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
  const pb=can('buy.manage')?buys.filter(b=>b.status==='pending'):[];
  $('inbox').innerHTML=(pb.length?`<div class="ib pending"><div><b>คำขอซื้อรออนุมัติ ${pb.length} รายการ</b></div><div style="font-size:13px">${pb.slice(0,5).map(b=>esc(b.item)).join(', ')}</div><div><button class="mini pri" data-a="buys">ไปที่หน้าขอซื้อ</button></div></div>`:'')+L.length?L.map(r=>`<div class="ib ${r.status==='pending'?'pending':''}" data-id="${esc(r.id)}">
     <div><b>${esc(nick(r.from)||'admin')}</b> → <b>${esc(nick(r.to))}</b> · ${r.kind==='assign'?'สั่งงาน':'ส่งต่องาน'} ${esc(r.task)} <span style="color:var(--mute)">${r.date?esc(thDate(r.date)):''}</span></div>
     <div style="font-size:13px">${esc(tasks[r.task]?.title||'')}</div>
     <div>${r.status==='pending'?(r.to===me?'<button class="mini pri" data-a="open">ดูและตอบรับ</button>':'<span class="wait">รอตอบรับ</span>'):r.status==='accepted'?'<span class="chip">รับแล้ว</span>':'<span class="chip n">ปฏิเสธ</span>'}</div></div>`).join(''):'<div class="empty">ยังไม่มีแจ้งเตือน</div>';
}
$('inboxBtn').onclick=()=>{renderInbox();$('dInbox').showModal()};
$('inbox').addEventListener('click',e=>{if(e.target.closest('[data-a=buys]')){$('dInbox').close();bfilter='open';setView('buy');return}const b=e.target.closest('[data-a=open]');if(!b)return;const r=reqs.find(x=>x.id===b.closest('.ib').dataset.id);$('dInbox').close();if(r)openReq(r)});

/* ---------- task edit ---------- */
function openTask(id,assign){
  editT=id;const t=id?tasks[id]:{prio:3,status:'todo'};
  $('tHead').textContent=assign?'สั่งงาน '+id:id?'แก้ไข '+id:'งานใหม่';
  $('tTitle').value=t.title||'';$('tP'+(t.prio||3)).checked=true;
  const tm=t.team||(curTeam&&canEditT(curTeam)?curTeam:myTeam());
  opts($('tTeam'),teamList().filter(x=>canEditT(x.id)||x.id===t.team).map(x=>[x.id,x.name]),tm);$('tTeam').disabled=!!id&&!can('task.edit_all');
  $('tPart').value=t.part||'';$('partList').innerHTML=[...new Set([...PARTS,...Object.values(tasks).map(x=>x.part).filter(Boolean)])].map(p=>`<option value="${esc(p)}">`).join('');
  const ms=memList().map(([i,m])=>[i,m.nick]);
  opts($('tOwner'),ms,t.pendingTo||t.owner||'','ยังไม่มีคนรับ');$('tOwner').disabled=!canAssignT(tm);opts($('tHelper'),ms,t.helper||'','ไม่มี');
  opts($('tAfter'),taskList().filter(([i])=>i!==id).map(([i,x])=>[i,i+' '+x.title.slice(0,40)]),t.after||'','ไม่ต้องรอ');
  $('tDue').value=t.due||'';$('tStart').value=t.start||'';$('tNote').value=t.note||'';
  $('tDel').hidden=!id;$('tDel').textContent='ลบงาน';delete $('tDel').dataset.sure;
  clashNote();$('dTask').showModal();if(assign)$('tOwner').focus();
}
$('addTask').onclick=()=>openTask(null);
$('fTask').addEventListener('submit',async e=>{e.preventDefault();
  const task={id:editT||'',team:$('tTeam').value,title:$('tTitle').value.trim(),prio:Number(document.querySelector('input[name=tPrio]:checked')?.value||3),part:$('tPart').value.trim(),helper:$('tHelper').value,due:$('tDue').value,start:$('tStart').value,after:$('tAfter').value,note:$('tNote').value.trim()};
  if(!task.title)return;
  const old=editT?tasks[editT]:null,want=$('tOwner').disabled?(old?(old.pendingTo||old.owner||''):''):$('tOwner').value,cur=old?(old.pendingTo||old.owner||''):'';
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
  taskList().forEach(([id,t])=>{if(t.status==='done'||!inTeam(t.team))return;const sp=span(t),p=holder(t);if(!sp||!p)return;(byP[p]=byP[p]||[]).push([id,sp])});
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
  taskList().forEach(([id,t])=>{const sp=span(t);if(!inTeam(t.team)||!sp||sp[1]<first||sp[0]>last)return;if(t.status==='done'&&sp[1]<td)return;const k=holder(t)||'';(lanes[k]=lanes[k]||[]).push([id,t,sp])});
  const order=[...memList().map(([id])=>id),''].filter(k=>lanes[k]);
  order.forEach(k=>{const L=lanes[k].sort((a,b)=>a[2][0].localeCompare(b[2][0]));
    html+=`<div class="plane">${k?esc(nick(k)):'ยังไม่มีคนรับ'}</div>`;
    L.forEach(([id,t,sp])=>{const a=sp[0]<first?0:ds.indexOf(sp[0]),b=sp[1]>last?PD-1:ds.indexOf(sp[1]);
      html+=`<div class="prow"><div class="lab" title="${esc(t.title)}">${esc(id)} ${esc(t.title)}</div>${tcol}<button class="pbar p${t.prio||3} ${t.status||'todo'} ${cl[id]?'clash':''}" data-id="${esc(id)}" style="grid-column:${a+2}/${b+3}" title="${esc(id+' '+t.title)}">${esc(id)} ${esc(thDate(sp[0]))}${sp[0]!==sp[1]?'–'+esc(thDate(sp[1])):''}</button></div>`});
  });
  if(!order.length)html+='<div class="empty" style="margin-top:8px">ช่วงนี้ยังไม่มีงานที่ลงวันไว้</div>';
  html+='<div class="prow pfoot"><div class="lab">ต้องส่ง</div>'+ds.map((d,i)=>{const n=taskList().filter(([,t])=>t.due===d&&t.status!=='done'&&inTeam(t.team)).length;return `<div class="c ${n>=2?'hot':''}" style="grid-column:${i+2}">${n||''}</div>`}).join('')+'</div>';
  $('plan').innerHTML=html;
  const nd=taskList().filter(([,t])=>t.status!=='done'&&!t.due&&!t.start&&inTeam(t.team));
  $('noDateWrap').hidden=!nd.length;$('noDate').innerHTML=nd.map(([id,t])=>rowHTML(id,t)).join('');
}
$('plan').addEventListener('click',e=>{const b=e.target.closest('.pbar');if(b&&canEditT(tasks[b.dataset.id]?.team))openTask(b.dataset.id)});
$('pPrev').onclick=()=>{planOff--;renderPlan()};$('pNext').onclick=()=>{planOff++;renderPlan()};$('pNow').onclick=()=>{planOff=0;renderPlan()};

/* ---------- availability ---------- */
function renderDays(){
  const s=monday(weekOff),ds=[...Array(7)].map((_,i)=>{const d=new Date(s);d.setDate(s.getDate()+i);return d});
  const td=todayS(),ms=memList().filter(([,m])=>inTeam(m.team));
  $('wLabel').textContent=thDate(ymd(ds[0]))+' – '+thDate(ymd(ds[6]));
  const head='<thead><tr><th></th>'+ds.map(d=>`<th class="${ymd(d)===td?'t':''}">${DAYS[d.getDay()]} ${d.getDate()}</th>`).join('')+'</tr></thead>';
  const body='<tbody>'+ms.map(([id,m])=>{const ok=can('avail.edit_others')||id===me;return '<tr><th class="nm '+(id===me?'mine':'')+'">'+esc(m.nick)+'</th>'+ds.map(d=>{const v=avail[id]?.[ymd(d)]||'';
    return `<td><button class="cell ${v}" data-m="${esc(id)}" data-d="${ymd(d)}" ${ok?'':'disabled'} aria-label="${esc(m.nick)} ${ymd(d)}">${SYM[v]}</button></td>`}).join('')+'</tr>'}).join('')+'</tbody>';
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
  const groups=(curTeam?[teams[curTeam]]:teamList()).filter(Boolean);
  const orphan=memList().filter(([,m])=>!teams[m.team]);
  const one=([id,m])=>{
    const open=taskList().filter(([,t])=>t.status!=='done'&&holder(t)===id);
    const late=open.filter(([,t])=>daysLeft(t)<0).length,stuck=open.filter(([,t])=>t.status==='stuck').length,v=avail[id]?.[td]||'';
    const pend=reqs.filter(r=>r.status==='pending'&&r.to===id).length;
    return `<div class="mrow"><span><span class="nm">${esc(m.nick)}</span> <span class="chip h">${esc(roles[m.role]?.name||'')}</span><span class="sub" style="display:block">${esc([m.year,m.skill].filter(Boolean).join(' · '))}</span></span>
      <span class="hide sub">${esc([m.phone,m.line&&('Line '+m.line)].filter(Boolean).join(' · '))}</span>
      <span class="nums"><span>ถือ ${open.length}</span>${stuck?`<span class="bad">ค้าง ${stuck}</span>`:''}${late?`<span class="bad">เลย ${late}</span>`:''}${pend?`<span class="bad">รอตอบ ${pend}</span>`:''}${v?`<span class="chip ${v==='h'?'h':v==='n'?'n':''}">วันนี้ ${SYM[v]}</span>`:''}</span><span></span></div>`};
  $('teamList').innerHTML=groups.map(g=>{const L=memList().filter(([,m])=>m.team===g.id);
    return `<h2 class="gh">${tTag(g.id)} <span class="sub">${L.length} คน</span></h2>`+(L.length?L.map(one).join(''):'<div class="empty">ยังไม่มีสมาชิก</div>')}).join('')+
    (!curTeam&&orphan.length?'<h2 class="gh">ยังไม่มีฝ่าย</h2>'+orphan.map(one).join(''):'');
}

/* ---------- purchases ---------- */
const BUY_OPEN=['pending','approved','ordered'];
function buyRow(b){
  const tot=(Number(b.price)||0)*(Number(b.qty)||1),mine=b.by===me,mgr=can('buy.manage');
  let acts='';
  if(mgr&&b.status==='pending')acts+='<button class="mini ok" data-a="approved">อนุมัติ</button><button class="mini" data-a="rejected">ไม่อนุมัติ</button>';
  if(mgr&&b.status==='approved')acts+='<button class="mini yel" data-a="ordered">สั่งซื้อแล้ว</button>';
  if(mgr&&b.status==='ordered')acts+='<button class="mini ok" data-a="received">ได้ของแล้ว</button>';
  if((mine&&b.status==='pending')||(mgr&&BUY_OPEN.includes(b.status)))acts+='<button class="mini" data-a="edit">แก้ไข</button>';
  if(mine&&b.status==='pending')acts+='<button class="mini" data-a="cancelled">ยกเลิก</button>';
  const sub=[b.reason,b.note&&('หมายเหตุ: '+b.note)].filter(Boolean).join(' · ');
  return `<div class="row brow ${['received','rejected','cancelled'].includes(b.status)?'done':''}" data-id="${esc(b.id)}">
    <span class="bst ${b.status}">${BUY_ST[b.status]||''}</span>
    <span class="ttl" title="${esc(b.item)}">${b.link?`<a href="${esc(b.link)}" target="_blank" rel="noopener">${esc(b.item)}</a>`:esc(b.item)}${sub?`<small>${esc(sub)}</small>`:''}</span>
    <span class="part">${tTag(b.team)}</span>
    <span class="qty">${esc(b.qty)} ${esc(b.unit||'')}</span>
    <span class="money">${tot?baht(tot):'-'}</span>
    <span class="who">${esc(nick(b.by))}${b.handler&&b.handler!==b.by?`<span class="pend">โดย ${esc(nick(b.handler))}</span>`:''}</span>
    <span class="due">${b.needBy?'ใช้ '+esc(thDate(b.needBy)):''}</span>
    <span class="acts">${acts}</span></div>`;
}
function renderBuy(){
  let L=buys.filter(b=>inTeam(b.team));
  const sum=st=>L.filter(b=>st.includes(b.status)).reduce((a,b)=>a+(Number(b.price)||0)*(Number(b.qty)||1),0);
  $('buySum').innerHTML=`<span><span class="k">รออนุมัติ</span> <strong>${L.filter(b=>b.status==='pending').length}</strong> (${baht(sum(['pending']))})</span>
    <span><span class="k">อนุมัติแล้ว รอซื้อ</span> <strong>${baht(sum(['approved']))}</strong></span>
    <span><span class="k">ใช้ไปแล้ว (สั่งแล้ว + ได้ของ)</span> <strong>${baht(sum(['ordered','received']))}</strong></span>`;
  if(bfilter==='open')L=L.filter(b=>BUY_OPEN.includes(b.status));
  if(bfilter==='pending')L=L.filter(b=>b.status==='pending');
  if(bfilter==='mine')L=L.filter(b=>b.by===me);
  const o={pending:0,approved:1,ordered:2,received:3,rejected:4,cancelled:5};
  L.sort((a,b)=>(o[a.status]-o[b.status])||(b.ts-a.ts));
  $('buyList').innerHTML=L.length?'<div class="rows">'+L.map(buyRow).join('')+'</div>':'<div class="empty">ยังไม่มีคำขอซื้อในตัวกรองนี้</div>';
}
$('bfilters').addEventListener('click',e=>{const b=e.target.closest('.f');if(!b)return;bfilter=b.dataset.f;
  document.querySelectorAll('#bfilters .f').forEach(x=>x.setAttribute('aria-pressed',x===b));renderBuy()});
$('buyList').addEventListener('click',async e=>{const btn=e.target.closest('button[data-a]');if(!btn)return;
  const id=btn.closest('.row').dataset.id,b=buys.find(x=>x.id===id),a=btn.dataset.a;if(!b)return;
  if(a==='edit')return openBuy(id);
  const verb={approved:'อนุมัติ',rejected:'ไม่อนุมัติ',ordered:'บันทึกว่าสั่งซื้อแล้ว',received:'บันทึกว่าได้ของแล้ว',cancelled:'ยกเลิกคำขอ'}[a];
  const ok=await confirmBox(verb,`<b>${esc(b.item)}</b> × ${esc(b.qty)} ${esc(b.unit||'')}<br><small style="color:var(--mute)">ขอโดย ${esc(nick(b.by))} · ${esc(teamName(b.team))}</small>
    <label style="margin-top:10px">หมายเหตุ <small>ไม่ใส่ก็ได้</small><input id="cNote" value="${a==='rejected'?'':esc(b.note||'')}"></label>`,verb);
  if(ok)await act('buySet',{id,status:a,note:$('cNote')?.value||''},j=>BUY_ST[a]+(j.mailed?' และส่งเมลแจ้ง '+nick(b.by)+' แล้ว':''));
});
function openBuy(id){
  editB=id;const b=id?buys.find(x=>x.id===id):{qty:1,team:curTeam||myTeam()};
  $('bHead').textContent=id?'แก้ไขคำขอซื้อ':'ขอซื้อของ';
  opts($('bTeam'),teamList().map(x=>[x.id,x.name]),b.team||myTeam());
  $('bItem').value=b.item||'';$('bQty').value=b.qty||1;$('bUnit').value=b.unit||'';$('bPrice').value=Number(b.price)||'';
  $('bLink').value=b.link||'';$('bReason').value=b.reason||'';$('bNeed').value=b.needBy||'';
  opts($('bTask'),taskList().filter(([,t])=>t.status!=='done').map(([i,t])=>[i,i+' '+t.title.slice(0,40)]),b.task||'','ไม่ผูกกับงาน');
  $('dBuy').showModal();
}
$('addBuy').onclick=()=>openBuy(null);
$('fBuy').addEventListener('submit',async e=>{e.preventDefault();
  const buy={id:editB||'',team:$('bTeam').value,item:$('bItem').value.trim(),qty:$('bQty').value,unit:$('bUnit').value.trim(),price:$('bPrice').value,link:$('bLink').value.trim(),reason:$('bReason').value.trim(),needBy:$('bNeed').value,task:$('bTask').value};
  if(!buy.item)return;$('dBuy').close();
  if(!editB&&!await confirmBox('ยืนยันส่งคำขอซื้อ',`<b>${esc(buy.item)}</b> × ${esc(buy.qty)} ${esc(buy.unit)}${Number(buy.price)?'<br>ประมาณ '+baht(buy.price*buy.qty):''}<br><small style="color:var(--mute)">ระบบจะแจ้งฝ่ายจัดซื้อทางอีเมล</small>`,'ส่งคำขอ'))return;
  await act('buyRequest',{buy},j=>editB?'บันทึกแล้ว':j.mailed?'ส่งคำขอแล้ว แจ้งฝ่ายจัดซื้อ '+j.mailed+' คนทางอีเมล':j.buyers?'ส่งคำขอแล้ว (ส่งเมลไม่สำเร็จ)':'ส่งคำขอแล้ว (ยังไม่มีใครมีสิทธิ์อนุมัติที่ใส่อีเมลไว้)');
});

/* ---------- my profile ---------- */
$('meTag').onclick=()=>{const m=members[me]||{};$('meHead').textContent=(m.nick||'')+(teams[m.team]?' · '+teams[m.team].name:'');$('meEmail').value=m.email||'';$('mePhone').value=m.phone||'';$('meLine').value=m.line||'';$('meOld').value='';$('meNew').value='';$('dMe').showModal()};
$('fMe').addEventListener('submit',async e=>{e.preventDefault();const m=members[me]||{};
  const p={member:{...m,id:me,email:$('meEmail').value.trim(),phone:$('mePhone').value.trim(),line:$('meLine').value.trim()}};
  if($('meNew').value){p.password=$('meNew').value;p.oldPassword=$('meOld').value}
  if(await act('saveMember',p,'บันทึกแล้ว'))$('dMe').close()});
$('logout').onclick=async()=>{$('dMe').close();try{await call('logout')}catch(_){}logoutLocal()};

/* ---------- admin: members, roles, teams ---------- */
function renderAdmin(){
  if(!(can('member.manage')||can('sys')))return;
  $('memSec').hidden=!can('member.manage');
  $('memAdmin').innerHTML=memList().filter(([,m])=>inTeam(m.team)).map(([id,m])=>`<div class="mrow" data-id="${esc(id)}"><span><span class="nm">${esc(m.nick)}</span> ${tTag(m.team)} <span class="chip h">${esc(roles[m.role]?.name||'-')}</span></span>
    <span class="sub">ชื่อผู้ใช้: <b>${m.username?esc(m.username):'<span class="wait">ยังไม่ตั้ง</span>'}</b>${m.hasPass?'':' · <span class="wait">ยังไม่มีรหัส</span>'}</span>
    <span class="sub hide">${m.email?esc(m.email):'<span class="wait">ไม่มีอีเมล</span>'}</span>
    <span class="acts"><button class="mini" data-a="edit">แก้ไข</button></span></div>`).join('')||'<div class="empty">ไม่มีสมาชิกในฝ่ายนี้</div>';
  const sys=can('sys');$('roleSec').hidden=!sys;$('teamSec').hidden=!sys;
  if(!sys)return;
  const R=roleList();
  $('roleTable').innerHTML='<thead><tr><th></th>'+R.map(r=>`<th><button class="rname" data-r="${esc(r.id)}">${esc(r.name)} ✎</button><small>${memList().filter(([,m])=>m.role===r.id).length} คน</small></th>`).join('')+'</tr></thead><tbody>'+
    allPerms.filter(p=>p!=='sys').map(p=>'<tr><th class="pl">'+esc(PERM_L[p]||p)+'</th>'+R.map(r=>{const full=r.perms.includes('sys');
      return `<td><input type="checkbox" data-r="${esc(r.id)}" data-p="${esc(p)}" ${full||r.perms.includes(p)?'checked':''} ${full?'disabled':''} aria-label="${esc(r.name)}: ${esc(PERM_L[p]||p)}"></td>`}).join('')+'</tr>').join('')+'</tbody>';
  $('teamAdmin').innerHTML=teamList().map(t=>`<div class="mrow" data-id="${esc(t.id)}"><span>${tTag(t.id)}</span><span class="sub">${memList().filter(([,m])=>m.team===t.id).length} คน · ${Object.values(tasks).filter(x=>x.team===t.id&&x.status!=='done').length} งานค้าง</span><span></span><span class="acts"><button class="mini" data-a="edit">แก้ไข</button></span></div>`).join('');
}
$('roleTable').addEventListener('change',async e=>{const c=e.target.closest('input[data-p]');if(!c)return;
  const r=roles[c.dataset.r],ps=new Set(r.perms);c.checked?ps.add(c.dataset.p):ps.delete(c.dataset.p);r.perms=[...ps];
  await act('saveRole',{role:{id:r.id,name:r.name,perms:r.perms}},'บันทึกสิทธิ์ '+r.name+' แล้ว')});
$('roleTable').addEventListener('click',e=>{const b=e.target.closest('.rname');if(b)openRole(b.dataset.r)});
function openRole(id){editRole=id;const r=id?roles[id]:{name:''};$('roHead').textContent=id?'แก้ไขบทบาท':'เพิ่มบทบาท';$('roName').value=r.name;
  $('roDel').hidden=!id||id==='R_ADMIN'||id==='R_MEMBER';$('roDel').textContent='ลบบทบาท';delete $('roDel').dataset.sure;$('dRole').showModal()}
$('addRole').onclick=()=>openRole(null);
$('fRole').addEventListener('submit',async e=>{e.preventDefault();const r=editRole?roles[editRole]:{perms:['task.view_all','task.take','buy.request']};
  $('dRole').close();await act('saveRole',{role:{id:editRole||'',name:$('roName').value.trim(),perms:r.perms}},editRole?'บันทึกแล้ว':'เพิ่มบทบาทแล้ว ติ๊กสิทธิ์ในตารางได้เลย')});
$('roDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='กดอีกครั้งเพื่อลบจริง';return}$('dRole').close();await act('deleteRole',{id:editRole},'ลบบทบาทแล้ว')};
$('teamAdmin').addEventListener('click',e=>{const b=e.target.closest('[data-a=edit]');if(b)openTeam(b.closest('.mrow').dataset.id)});
function openTeam(id){editTeam=id;const t=id?teams[id]:{name:'',color:'#d7141a'};$('tmHead').textContent=id?'แก้ไขฝ่าย':'เพิ่มฝ่าย';$('tmName').value=t.name;$('tmColor').value=t.color||'#d7141a';
  $('tmDel').hidden=!id;$('tmDel').textContent='ลบฝ่าย';delete $('tmDel').dataset.sure;$('dTeam').showModal()}
$('addTeam').onclick=()=>openTeam(null);
$('fTeam').addEventListener('submit',async e=>{e.preventDefault();$('dTeam').close();await act('saveTeam',{team:{id:editTeam||'',name:$('tmName').value.trim(),color:$('tmColor').value}},'บันทึกแล้ว')});
$('tmDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='กดอีกครั้งเพื่อลบจริง';return}$('dTeam').close();await act('deleteTeam',{id:editTeam},'ลบฝ่ายแล้ว')};
$('memAdmin').addEventListener('click',e=>{const b=e.target.closest('[data-a=edit]');if(b)openMem(b.closest('.mrow').dataset.id)});
function openMem(id){
  editM=id;const m=id?members[id]:{role:'R_MEMBER',team:curTeam||myTeam()};
  $('mHead').textContent=id?'แก้ไข '+m.nick:'เพิ่มสมาชิก';
  $('mNick').value=m.nick||'';$('mUser').value=m.username||'';$('mPass').value='';
  opts($('mTeam'),teamList().map(t=>[t.id,t.name]),m.team||'');
  opts($('mRole'),roleList().filter(r=>can('sys')||!r.perms.includes('sys')||r.id===m.role).map(r=>[r.id,r.name]),m.role||'R_MEMBER');
  $('mRole').disabled=!can('sys')&&isSysRole(m.role);
  $('mPassHint').textContent=id&&m.hasPass?'เว้นว่าง = ใช้รหัสเดิม':'ยังไม่มีรหัส';
  $('mYear').value=m.year||'';$('mPhone').value=m.phone||'';$('mLine').value=m.line||'';$('mEmail').value=m.email||'';
  $('mSkill').value=m.skill||'';$('skillList').innerHTML=SKILLS.map(s=>`<option value="${esc(s)}">`).join('');
  $('mDel').hidden=!id||id===me;$('mDel').textContent='ลบสมาชิก';delete $('mDel').dataset.sure;
  $('dMem').showModal();
}
$('addMem').onclick=()=>openMem(null);
$('fMem').addEventListener('submit',async e=>{e.preventDefault();
  const p={member:{id:editM||'',nick:$('mNick').value.trim(),username:$('mUser').value.trim(),team:$('mTeam').value,role:$('mRole').disabled?'':$('mRole').value,email:$('mEmail').value.trim(),year:$('mYear').value.trim(),skill:$('mSkill').value.trim(),phone:$('mPhone').value.trim(),line:$('mLine').value.trim()}};
  if($('mPass').value)p.password=$('mPass').value;
  if(await act('saveMember',p,'บันทึกแล้ว'+(p.password?' ส่งชื่อผู้ใช้กับรหัสให้ '+p.member.nick+' ได้เลย':'')))$('dMem').close()});
$('mDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='กดอีกครั้งเพื่อลบจริง';return}
  $('dMem').close();await act('deleteMember',{id:editM},'ลบแล้ว')};

/* ---------- views ---------- */
$('teamSel').addEventListener('change',e=>{curTeam=e.target.value;try{localStorage.setItem('evr-team',curTeam)}catch(_){}render()});
function setView(v){if(v==='admin'&&!(can('member.manage')||can('sys')))v='tasks';view=v;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.v===v));
  VIEWS.forEach(k=>$('v-'+k).hidden=k!==v);
  if(location.hash.slice(1)!==v)history.replaceState(null,'','#'+v);render()}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setView(b.dataset.v)});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(VIEWS.includes(h)&&h!==view)setView(h)});
function render(){if(!me)return;renderHead();renderStrip();
  if(view==='tasks')renderTasks();if(view==='plan')renderPlan();if(view==='days')renderDays();if(view==='buy')renderBuy();if(view==='team')renderTeam();if(view==='admin')renderAdmin();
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
