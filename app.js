{
const $=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const PARTS=['มอเตอร์/เครื่องยนต์','ไฟฟ้า/แบต','ช่วงล่าง','เบรก','ระบบส่งกำลัง','พวงมาลัย','เฟรม/ตัวถัง','ล้อ/ยาง','เครื่องมือ/อู่','เอกสาร','ติดต่อสปอนเซอร์','บัญชี/งบ','อื่นๆ'];
const SKILLS=['ทั่วไป','มอเตอร์/เครื่องยนต์','ไฟฟ้า/แบต','ช่วงล่าง','เบรก','ระบบส่งกำลัง','เฟรม/ตัวถัง','งานเชื่อม/กลึง','CAD/ออกแบบ','วงจร/โปรแกรม','บัญชี/งบประมาณ','ประสานงาน/สปอนเซอร์'];
const PERM_L={'task.view_all':'เห็นงานของทุกฝ่าย','task.take':'กดรับงานเองได้','task.edit_team':'เพิ่ม แก้ ลบงานในฝ่ายตัวเอง','task.assign_team':'สั่งงานในฝ่ายตัวเอง','task.edit_all':'เพิ่ม แก้ ลบงานทุกฝ่าย','task.assign_all':'สั่งงานทุกฝ่าย','avail.edit_others':'แก้วันเข้าของคนอื่น','buy.request':'ส่งคำขอซื้อ','buy.view_all':'ดูคำขอซื้อทุกฝ่าย','buy.manage':'อนุมัติและอัปเดตการซื้อ (ได้รับแจ้งเตือน)','spon.view':'ดูข้อมูลสปอนเซอร์','spon.edit':'เพิ่ม แก้ ลบข้อมูลสปอนเซอร์ (ฝ่าย Sponsor ได้เองอัตโนมัติ)','news.team':'ประกาศข่าวถึงคนในฝ่ายตัวเอง','news.all':'ประกาศข่าวถึงทุกคน/ทุกฝ่าย','member.manage':'จัดการสมาชิก ชื่อผู้ใช้ รหัส ฝ่าย บทบาท','buy.big':'ได้รับแจ้งเตือนเมื่อมีคนขอซื้อเกิน 500 บาท (อาจารย์)','report.view':'โหลดรายงาน PDF (ทุกการกระทำ, ขอซื้อและการอนุมัติ)','sys':'ผู้ดูแลระบบ (ทำได้ทุกอย่าง)'};
const BUY_ST={pending:'รออนุมัติ',approved:'อนุมัติแล้ว',rejected:'ไม่อนุมัติ',ordered:'สั่งซื้อแล้ว',received:'ได้ของแล้ว',cancelled:'ยกเลิก'};
const ST=[['todo','ยังไม่เริ่ม'],['doing','กำลังทำ'],['stuck','ค้าง/รอของ'],['review','รอตรวจ'],['done','เสร็จแล้ว']];
/* ส่งงานรอตรวจ: ใช้ได้เมื่อหลังบ้านเป็นเวอร์ชัน 31 ขึ้นไป */
const REV=()=>bv>=31;
const canDelT=t=>!t||bv<35?true:can('sys')||t.creator===me||t.assigner===me||(!t.creator&&!t.assigner&&canEditT(t.team)&&(!holder(t)||holder(t)===me));
const canReview=t=>t.status==='review'&&(t.assigner===me||canEditT(t.team));
const needsReview=t=>REV()&&t.status!=='done'&&(t.assigner&&t.assigner!==me?!(canEditT(t.team)&&holder(t)!==me):!canEditT(t.team));
const reviewerName=t=>t.assigner&&t.assigner!==holder(t)?nick(t.assigner):'หัวหน้าฝ่าย';
const myReview=t=>t.status==='review'&&(t.assigner?t.assigner===me:canEditT(t.team)&&holder(t)!==me);
const DAYS=['อา','จ','อ','พ','พฤ','ศ','ส'];
const CYCLE={'':'y',y:'h',h:'n',n:''},SYM={y:'✓',h:'½',n:'✗','':''};
const VIEWS=['tasks','plan','days','chat','news','buy','spon','team','admin'];
const SP_ST=[['lead','รายชื่อ ยังไม่ติดต่อ'],['contacted','ติดต่อแล้ว'],['proposal','ส่งข้อเสนอแล้ว'],['confirmed','ตอบรับแล้ว'],['received','ได้รับแล้ว'],['declined','ปฏิเสธ']];
const SP_KIND=['เงินสด','สิ่งของ','ส่วนลด','บริการ','สถานที่'];
const API=window.EVR_API_URL||'';
const POLL=6000,SNAP='evr-snap:'+API;

let token='',ver='',me='',perms=[],allPerms=[];
let stories=[];const stSeen=new Set((()=>{try{return JSON.parse(localStorage.getItem('evr-stseen')||'[]')}catch(_){return[]}})());const SV={q:[],p:0,i:0,t:null};let snData='';
let bak=null;let tchat=[];const NEED_BV=41;let bv=0;const keepMem=new Set();let memTeam='';let pushKey='',lates=[],msgs=[],news=[],chatPeer=null,cq='',newsSeen=0;
let members={},tasks={},avail={},reqs=[],buys=[],teams={},roles={},spons=null,sfilter='open',sq='',editS=null;
let view='news',filter='all',bfilter='open',weekOff=0,planOff=0,editT=null,editM=null,handT=null,curReq=null,editB=null,editTeam=null,editRole=null,curTeam=null;
const seen=new Set();
try{token=localStorage.getItem('evr-token')||'';curTeam=localStorage.getItem('evr-team');localStorage.setItem('evr-api',API)}catch(_){}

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
/* คนเดียวอยู่ได้สองฝ่าย: ฝ่ายหลัก + ฝ่ายที่สอง (ผู้ดูแลระบบตั้ง) */
const mTeams=m=>m?[m.team,m.team2].filter(Boolean):[];
const isMine=team=>!!team&&mTeams(members[me]).includes(team);
const tTags=m=>mTeams(m).map(tTag).join('');
const canEditT=team=>can('task.edit_all')||(can('task.edit_team')&&isMine(team));
const canAssignT=team=>can('task.assign_all')||(can('task.assign_team')&&isMine(team));
const canStatus=t=>canEditT(t.team)||holder(t)===me||t.helper===me;
const teamList=()=>Object.values(teams).sort((a,b)=>a.ord-b.ord);
const teamName=id=>teams[id]?.name||'';
const roleList=()=>Object.values(roles).sort((a,b)=>a.ord-b.ord);
const isSysRole=id=>roles[id]?.perms.includes('sys');
/* '@mine' = ทุกฝ่ายของฉัน (คนที่อยู่สองฝ่ายเห็นงานของทั้งสองฝ่ายรวมกัน) */
const MINE='@mine';
const realCur=()=>curTeam===MINE?'':curTeam;
const curList=()=>curTeam===MINE?mTeams(members[me]):curTeam?[curTeam]:null;
const inTeam=team=>!curTeam||(curTeam===MINE?isMine(team):team===curTeam);
const mIn=m=>!curTeam||mTeams(m).some(x=>curTeam===MINE?isMine(x):x===curTeam);
const tTag=id=>teams[id]?`<span class="tag" style="--tc:${esc(teams[id].color)}">${esc(teams[id].name)}</span>`:'';
const baht=n=>Number(n||0).toLocaleString('th-TH')+' ฿';

/* เขียน HTML เฉพาะเมื่อเนื้อหาเปลี่ยนจริง: จอไม่กระพริบ ไม่เด้ง ไม่ปิด dropdown ที่เปิดอยู่ */
const H=id=>{const el=$(id);return{set v(h){if(el._h!==h){el._h=h;el.innerHTML=h}}}};
let lastTouch=0;
['touchstart','touchmove','wheel','scroll'].forEach(ev=>addEventListener(ev,()=>{lastTouch=Date.now()},{passive:true,capture:true}));
const busy=()=>{const a=document.activeElement;return Date.now()-lastTouch<900||(a&&a.closest&&a.closest('main')&&/^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)&&a.type!=='button')};
let needRender=false,rT=null;
function softRender(){if(busy()){needRender=true;clearTimeout(rT);rT=setTimeout(softRender,400);return}needRender=false;requestAnimationFrame(render)}
function toast(m,bad){const t=$('toast');t.textContent=m;t.classList.toggle('bad',!!bad);t.classList.add('on');clearTimeout(toast.k);toast.k=setTimeout(()=>t.classList.remove('on'),bad?8000:3000)}

/* ---------- API ---------- */
async function call(action,payload={},ms=30000){
  if(!API)throw new Error('ยังไม่ได้ใส่ลิงก์หลังบ้านใน config.js');
  const ac=new AbortController(),tm=setTimeout(()=>ac.abort(),ms);let txt;
  try{const r=await fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({action,token,...payload}),signal:ac.signal});txt=await r.text()}
  catch(e){const x=new Error(e.name==='AbortError'?'เน็ตช้า ลองใหม่อีกครั้ง':'เชื่อมต่อไม่ได้ เช็กอินเทอร์เน็ต');x.net=true;throw x}
  finally{clearTimeout(tm)}
  let j;
  try{j=JSON.parse(txt)}catch(_){throw new Error('หลังบ้านยังไม่พร้อม: เช็กว่า Deploy เป็น Web app, Who has access = Anyone และกด New version แล้ว')}
  if(j.error==='auth'){logoutLocal();throw new Error('กรุณาล็อกอินใหม่')}
  if(j.error){const x=new Error(j.error==='wrong'?'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูก':j.error);if(j.retry)x.net=true;x.conflict=j.conflict;throw x}
  return j;
}
/* เขียน: หน้าจอเปลี่ยนทันที บันทึกเบื้องหลัง ข้อมูลล่าสุดกลับมาในคำตอบเดียว */
let pending=0,wseq=0,sv='',fails=0,pollT=null;
function net(){obBar();const n=$('net');if(!n)return;const q=(typeof outbox!=='undefined'&&outbox.length)||0;n.className='net '+(!navigator.onLine||fails>1?'off':pending||q?'busy':'');n.title=!navigator.onLine||fails>1?'ออฟไลน์ กำลังลองใหม่'+(q?' (รอส่ง '+q+' รายการ)':''):q?'รอส่ง '+q+' รายการ':pending?'กำลังบันทึก…':'อัปเดตล่าสุดแล้ว'}
/* เปลี่ยนข้อมูลบนเครื่องก่อน ให้จอเปลี่ยนทันที (ถ้าหลังบ้านปฏิเสธ จะดึงข้อมูลจริงกลับมาเอง) */
let tmpN=0;
function optimistic(a,p){
  const t=p.id&&tasks[p.id],off=()=>{if(t){t.owner='';t.holder='';t.pendingTo=''}};
  switch(a){
    case 'take':off();if(t)t.owner=me;break;
    case 'storyPost':stories.push({id:'tmp'+(++tmpN),by:me,img:'local',local:p.img,text:p.text||'',ts:Date.now()});break;
    case 'storyDelete':stories=stories.filter(s=>s.id!==p.id);break;
    case 'review':if(t){t.status=p.ok?'done':'doing';t.reviewNote=p.ok?'':(p.note||'ส่งกลับให้แก้')}break;
    case 'assign':if(!t)break;if(!p.to)off();else if(p.to===me){off();t.owner=me}else t.pendingTo=p.to;break;
    case 'handover':if(t)t.pendingTo=p.to;break;
    case 'answer':{const q=reqs.find(x=>x.id===p.rid);if(!q)break;q.status=p.yes?'accepted':'declined';const x=tasks[q.task];if(!x)break;x.pendingTo='';if(p.yes){if(q.kind==='assign'){x.owner=q.to;x.holder=''}else x.holder=q.to}break}
    case 'saveTask':{const f=p.task||{};let x;if(f.id&&tasks[f.id])x=Object.assign(tasks[f.id],f);else{const id='…'+(++tmpN);x=tasks[id]={...f,id,status:'todo',owner:'',holder:'',pendingTo:''}}
      if(p.assign!=null){if(!p.assign){x.owner='';x.holder='';x.pendingTo=''}else if(p.assign===me){x.owner=me;x.holder='';x.pendingTo=''}else if(p.assign!=='@team')x.pendingTo=p.assign}break}
    case 'saveMember':{const f={...(p.member||{})};if(!f.role)delete f.role;if(f.id&&members[f.id])Object.assign(members[f.id],f,p.password?{hasPass:true}:{});else if(!f.id){const id='tmp'+(++tmpN);members[id]={...f,id,hasPass:!!p.password}}break}
    case 'deleteTask':delete tasks[p.id];break;
    case 'buyRequest':{const f=p.buy||{},o=f.id&&buys.find(x=>x.id===f.id);if(o)Object.assign(o,f);else buys.unshift({...f,id:'tmp'+(++tmpN),by:me,status:'pending',ts:Date.now()});break}
    case 'buySet':{const o=buys.find(x=>x.id===p.id);if(o){o.status=p.status;if(p.note)o.note=p.note;if(p.status!=='cancelled')o.handler=me}break}
    case 'buyDelete':buys=buys.filter(x=>x.id!==p.id);break;
    case 'saveSponsor':{if(!spons)break;const f=p.sponsor||{},o=f.id&&spons.find(x=>x.id===f.id);if(o)Object.assign(o,f,{updated:String(Date.now()),updatedBy:me});else spons.unshift({...f,id:'tmp'+(++tmpN),updated:String(Date.now()),updatedBy:me});break}
    case 'deleteSponsor':if(spons)spons=spons.filter(x=>x.id!==p.id);break;
    case 'newsPost':news.unshift({id:'tmp'+(++tmpN),by:me,team:p.team,title:p.title,body:p.body,ts:Date.now(),to:p.to,local:p.imgs});break;
    case 'deleteMember':delete members[p.id];break;
    default:return false;
  }
  return true;
}
/* เน็ตหลุด/Google ยุ่ง: ไม่ทิ้งงานที่กด เก็บไว้ในเครื่องแล้วส่งให้เองจนสำเร็จ (ส่งซ้ำก็ไม่เกิดซ้ำ เพราะมีรหัสคำขอ) */
let outbox=[],flushing=false,obFails=0,obErr='';
try{outbox=JSON.parse(localStorage.getItem('evr-outbox')||'[]')}catch(_){outbox=[]}
const saveOutbox=()=>{try{localStorage.setItem('evr-outbox',JSON.stringify(outbox))}catch(_){}};
const newOid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,9);
/* มีงานค้างส่ง: บอกให้เห็นชัด ว่าค้างกี่รายการ เพราะอะไร กดส่งใหม่ได้ */
function obBar(){const b=$('obBar');if(!b)return;const n=(typeof outbox!=='undefined'&&outbox.length)||0;
  if(!n||!obFails&&!flushing&&n<1){b.hidden=true;return}
  if(!obFails){b.hidden=true;return}
  b.hidden=false;$('obTxt').textContent='ยังส่งไม่ได้ '+n+' รายการ'+(obErr?' ('+obErr+')':'')+' แอปจะลองส่งให้เรื่อยๆ'}
function kickOutbox(d){clearTimeout(kickOutbox.t);kickOutbox.t=setTimeout(flushOutbox,d||0)}
async function flushOutbox(){
  if(flushing||!outbox.length||!token)return;flushing=true;net();
  try{
    while(outbox.length){const it=outbox[0];
      try{const j=await call(it.action,{...it.payload,oid:it.oid,sv:spons?sv:''},45000);outbox.shift();saveOutbox();fails=0;
        if(!outbox.length&&j.s&&!pending){wseq++;apply(j.s)}}
      catch(e){if(e.net){obFails++;obErr=e.message||'';kickOutbox(Math.min(60000,3000*2**Math.min(obFails,4)));return}
        outbox.shift();saveOutbox();toast((ACT_L[it.action]||'บันทึก')+'ไม่สำเร็จ: '+(e.message||''),true)}
    }
    obFails=0;obErr='';toast('ส่งข้อมูลที่ค้างไว้ครบแล้ว ✓');sync(true);
  }finally{flushing=false;net()}
}
const ACT_L={setAvail:'บันทึกวันเข้า',setStatus:'เปลี่ยนสถานะงาน',saveMember:'บันทึกสมาชิก',chatSend:'ส่งข้อความ',buyRequest:'ขอซื้อ',saveTask:'บันทึกงาน'};
/* ค่าตอนเปิดฟอร์ม ส่งไปด้วยทุกครั้ง หลังบ้านจะได้ไม่เอาข้อมูลเก่าไปทับของคนอื่น */
const BASE={};
const setBase=(dlg,o)=>{BASE[dlg]=JSON.parse(JSON.stringify(o||{}));const w=$(dlg).querySelector('.conf');if(w)w.remove()};
/* แก้ชนกับคนอื่น: เปิดฟอร์มเดิมกลับมาพร้อมที่พิมพ์ไว้ กดบันทึกอีกครั้ง = ใช้ของเรา */
function onConflict(dlg,same){if(!act.conf)return;(act.conf||[]).forEach(c=>BASE[dlg][c.k]=c.now);
  if(document.querySelector('dialog[open]')||!same)return;
  const f=$(dlg).querySelector('form');let w=f.querySelector('.conf');if(!w){w=document.createElement('p');w.className='ferr conf';w.setAttribute('role','alert');f.querySelector('h3').after(w)}w.textContent=act.err;$(dlg).showModal()}
async function act(action,payload,ok){
  act.conf=null;
  const oid=newOid();
  pending++;wseq++;net();
  try{if(optimistic(action,payload||{}))render()}catch(_){}
  if(typeof ok==='string'){toast(ok);ok=null}
  if(outbox.length){pending--;outbox.push({action,payload,oid});saveOutbox();kickOutbox();net();return {queued:true,assigned:true}}
  try{const j=await call(action,{...payload,oid,sv:spons?sv:''},45000);fails=0;if(ok)toast(typeof ok==='function'?ok(j):ok);
    pending--;wseq++;if(j.s&&!pending&&!outbox.length)apply(j.s);else if(!pending&&!outbox.length)sync(true);return j}
  catch(e){pending--;wseq++;
    if(e.net&&token){obErr=e.message||'';outbox.push({action,payload,oid});saveOutbox();toast('เน็ตไม่เสถียร เก็บไว้ส่งให้อัตโนมัติ ✓');kickOutbox(2000);return {queued:true,assigned:true}}
    act.err=e.message||'บันทึกไม่สำเร็จ';act.conf=e.conflict||null;toast((ACT_L[action]||'บันทึก')+'ไม่สำเร็จ: '+act.err,true);if(token)sync(true);return null}
  finally{net()}
}
function apply(j){
  if(j.same)return;ver=j.v;me=j.me;perms=j.perms||[];allPerms=j.allPerms||[];
  members={};j.members.forEach(m=>members[m.id]=m);
  teams={};(j.teams||[]).forEach(t=>teams[t.id]=t);roles={};(j.roles||[]).forEach(r=>roles[r.id]=r);buys=j.purchases||[];
  if(j.spSame&&spons){}else{spons=j.sponsors||null;sv=spons?j.sv||'':''}
  {const multi=mTeams(members[me]).length>1;
   if(curTeam==null||(curTeam===MINE&&!multi)||(curTeam&&curTeam!==MINE&&!teams[curTeam]))curTeam=multi?MINE:myTeam();
   // ได้ฝ่ายที่สองครั้งแรก: เปลี่ยนไปดูทั้งสองฝ่ายให้เลย
   try{if(multi&&!localStorage.getItem('evr-two')){localStorage.setItem('evr-two','1');if(curTeam===myTeam()){curTeam=MINE;localStorage.setItem('evr-team',MINE)}}}catch(_){}}
  tasks={};j.tasks.forEach(t=>tasks[t.id]=t);
  avail=j.avail||{};reqs=j.requests||[];msgs=j.messages||[];newMsgs();tchat=j.taskChat||tchat||[];if(typeof renderTChat==='function'&&$('dView').open)renderTChat();news=j.news||[];stories=j.stories||[];lates=j.late||[];if(j.push)pushKey=j.push;bv=j.bv||0;bak=j.backup||null;if(j.sheet){$('sheetLink').href=j.sheet;$('sheetLink').hidden=false}
  if(!newsSeen){try{newsSeen=Number(localStorage.getItem('evr-newsSeen:'+me))||0}catch(_){}if(!newsSeen){newsSeen=Date.now();try{localStorage.setItem('evr-newsSeen:'+me,newsSeen)}catch(_){}}}
  if(!$('appView').hidden)softRender();
  saveSnap();if(!pushCheck.done){pushCheck.done=true;setTimeout(pushCheck,1500)}
}
/* ข้อความใหม่เข้ามาตอนเปิดแอปอยู่: เด้งแบนเนอร์ด้านบน แตะเพื่อตอบ (แบบไลน์) */
let seenMsg=null;
function newMsgs(){const ids=msgs.map(m=>m.id);if(!seenMsg||!me){seenMsg=new Set(ids);return}
  const fresh=msgs.filter(m=>!seenMsg.has(m.id)&&m.to===me&&!m.read&&!(view==='chat'&&chatPeer===m.from&&document.visibilityState==='visible'));
  ids.forEach(i=>seenMsg.add(i));if(!fresh.length)return;
  const m=fresh[fresh.length-1],who=members[m.from]?.nick||'ข้อความใหม่',b=$('chatPop');
  b.innerHTML=`<b class="av">${esc(who.slice(0,1))}</b><span><b>${esc(who)}${fresh.length>1?' ('+fresh.length+')':''}</b><small>${esc(m.text||'📷 รูปภาพ')}</small></span>`;
  b.dataset.peer=m.from;b.hidden=false;requestAnimationFrame(()=>b.classList.add('on'));
  try{navigator.vibrate&&navigator.vibrate([60,30,60])}catch(_){}
  clearTimeout(newMsgs.t);newMsgs.t=setTimeout(hidePop,5000)}
function hidePop(){const b=$('chatPop');b.classList.remove('on');setTimeout(()=>{if(!b.classList.contains('on'))b.hidden=true},250)}
$('obGo').onclick=()=>{obFails=Math.max(obFails,1);kickOutbox(0)};
$('chatPop').addEventListener('click',()=>{const p=$('chatPop').dataset.peer;hidePop();const h='chat='+encodeURIComponent(p);if(location.hash==='#'+h)dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=h});
function clearNotes(peer){navigator.serviceWorker?.ready.then(reg=>reg.getNotifications(peer?{tag:'chat-'+peer}:{})).then(L=>L&&L.forEach(n=>n.close())).catch(()=>{})}
function saveSnap(){clearTimeout(saveSnap.k);saveSnap.k=setTimeout(()=>{try{localStorage.setItem(SNAP,JSON.stringify({v:ver,sv,me,perms,allPerms,members:Object.values(members),teams:Object.values(teams),roles:Object.values(roles),purchases:buys,sponsors:spons,push:pushKey,tasks:Object.values(tasks),avail,requests:reqs,messages:msgs,taskChat:tchat,news,late:lates}))}catch(_){}},800)}
function loadSnap(){try{const j=JSON.parse(localStorage.getItem(SNAP)||'null');if(j&&j.members){apply(j);sv=j.sv||'';return true}}catch(_){}return false}
let syncing=false,again=false,lastOk=0;
async function sync(force){
  if(!token)return;if(syncing){if(force)again=true;return}
  if((pending||outbox.length)&&!force)return;
  syncing=true;const seq=wseq;
  try{
    const j=await call('sync',{since:force?'':ver,sv:spons?sv:''},20000);
    lastOk=Date.now();fails=0;$('gate').hidden=true;
    if(seq===wseq&&!pending&&!outbox.length)apply(j);else if(!outbox.length)again=true;
  }catch(e){fails++;if(token&&Date.now()-lastOk>45000&&!me){$('gate').hidden=false;$('gate').textContent='เชื่อมต่อไม่ได้ กำลังลองใหม่… ('+(e.message||'')+')'}}
  finally{syncing=false;net();if(again){again=false;setTimeout(()=>sync(true),50)}}
}
/* ดึงข้อมูลถี่เมื่อมีคนใช้งานอยู่ ห่างลงเมื่อวางเครื่องไว้ (ประหยัดโควตา Google ไม่ให้ล่ม) */
let lastUse=Date.now();['pointerdown','keydown'].forEach(ev=>addEventListener(ev,()=>{const idle=Date.now()-lastUse>120000;lastUse=Date.now();if(idle)sync()},{passive:true,capture:true}));
function schedule(){clearTimeout(pollT);const d=(fails?Math.min(60000,POLL*2**Math.min(fails,3)):Date.now()-lastUse<120000?POLL:20000)+Math.random()*1000;
  pollT=setTimeout(async()=>{if(document.visibilityState==='visible'&&navigator.onLine)await sync();schedule()},d)}
schedule();
let hiddenAt=0;
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(outbox.length)kickOutbox(300);else sync();lastChk=0;checkUpdate()}else{hiddenAt=Date.now();if(newVer)applyUpdate()}});
/* มีเวอร์ชันใหม่ขึ้นเว็บ: โหลดใหม่เองตอนกลับมาเปิดแอป (ไม่ต้องบอกใคร) */
const MYV=(document.querySelector('script[src*="app.js"]')?.getAttribute('src').match(/v=(\d+)/)||[])[1]||'';
/* เช็กทุกนาที เจอเวอร์ชันใหม่ก็สลับให้เองทันทีที่ไม่ได้พิมพ์/เปิดหน้าต่างค้างอยู่ ไม่ต้องปัดแอปทิ้ง */
let lastChk=0,newVer='';
async function checkUpdate(){if(!MYV||newVer||Date.now()-lastChk<55000)return;lastChk=Date.now();
  try{const t=await (await fetch('index.html?chk='+Date.now(),{cache:'no-store'})).text();const v=(t.match(/app\.js\?v=(\d+)/)||[])[1];
    if(v&&+v>+MYV){newVer=v;applyUpdate()}}catch(_){}}
function applyUpdate(){if(!newVer)return;const hidden=document.visibilityState!=='visible';
  if(!hidden&&(pending||outbox.length||document.querySelector('dialog[open]')||busy()||(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)&&document.activeElement.value))){clearTimeout(applyUpdate.t);applyUpdate.t=setTimeout(applyUpdate,1500);return}
  try{sessionStorage.setItem('evr-upd',String(scrollY))}catch(_){}
  navigator.serviceWorker?.getRegistration().then(r=>r&&r.update()).catch(()=>{}).finally(()=>location.reload())}
setInterval(()=>{if(document.visibilityState==='visible')checkUpdate()},60000);

addEventListener('focus',()=>sync());
addEventListener('online',()=>{fails=0;net();kickOutbox(500);sync()});addEventListener('offline',net);

/* ---------- login ---------- */
function showApp(on){$('loginView').hidden=on;$('appView').hidden=!on}
$('fLogin').addEventListener('submit',async e=>{e.preventDefault();
  $('lErr').hidden=true;$('lGo').disabled=true;$('lGo').textContent='กำลังเข้าสู่ระบบ…';
  try{const j=await call('login',{username:$('lUser').value.trim(),password:$('lPass').value});
    token=j.token;try{localStorage.setItem('evr-token',token)}catch(_){}
    $('lGo').textContent='กำลังโหลดข้อมูล…';
    if(j.s)apply(j.s);else await sync(true);
    $('lPass').value='';view='news';history.replaceState(null,'','#news');showApp(true);setView('news')}
  catch(err){$('lErr').hidden=false;$('lErr').textContent=err.message}
  finally{$('lGo').disabled=false;$('lGo').textContent='เข้าสู่ระบบ'}});
function logoutLocal(){pushCheck.done=false;outbox=[];saveOutbox();try{caches.delete('evr-auth');caches.delete('evr-img')}catch(_){}try{imgCache.clear()}catch(_){}pushSent='';token='';ver='';sv='';me='';msgs=[];news=[];chatPeer=null;newsSeen=0;spons=null;try{localStorage.removeItem('evr-token');localStorage.removeItem(SNAP)}catch(_){}showApp(false)}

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
  H('meTag').v='<span class="av">'+(members[me]?.photo?avHTML(me):esc((nick(me)||'?').slice(0,1)))+'</span><span class="nm2">'+esc(nick(me))+'</span>'+(roles[members[me]?.role]?' <span class="role">'+esc(roles[members[me].role].name)+'</span>':'');kickPhotos();
  $('moreSpon').hidden=!spons;$('moreAdmin').hidden=!(can('member.manage')||can('sys'));
  $('adminTab').hidden=!(can('member.manage')||can('sys'));
  document.querySelector('#tabs [data-v=spon]').hidden=!spons;
  $('addTask').hidden=!(curList()||[myTeam()]).some(canEditT)&&!canEditT(myTeam());$('addBuy').hidden=!can('buy.request');
  const ts=$('teamSel');H('teamSel').v=(mTeams(members[me]).length>1?`<option value="${MINE}">ฝ่ายของฉัน (${mTeams(members[me]).length})</option>`:'')+'<option value="">ทุกฝ่าย</option>'+teamList().map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');ts.value=curTeam||'';
  const cu=msgs.filter(m=>m.to===me&&!m.read).length;['chatN','chatN2'].forEach(k=>{$(k).hidden=!cu;$(k).textContent=cu});try{if(navigator.setAppBadge){cu?navigator.setAppBadge(cu):navigator.clearAppBadge()}}catch(_){}
  const nn=view==='news'?0:news.filter(x=>x.ts>newsSeen&&x.by!==me).length;['newsN','newsN2'].forEach(k=>{$(k).hidden=!nn;$(k).textContent=nn});
  $('addNews').hidden=!(can('news.team')||can('news.all'));
  const rv=Object.values(tasks).filter(t=>canReview(t)&&inTeam(t.team)).length,fr=document.querySelector('#filters [data-f=review]');if(fr){fr.hidden=!REV();fr.innerHTML='รอตรวจ'+(rv?` <b class="badge">${rv}</b>`:'')}
  const n=reqs.filter(r=>r.status==='pending'&&r.to===me).length+Object.values(tasks).filter(myReview).length+toApprove().length;['inboxN','inboxN2','moreN'].forEach(k=>{$(k).hidden=!n;$(k).textContent=n});
}
function renderStrip(){
  const td=todayS(),open=taskList().filter(([,t])=>t.status!=='done'&&inTeam(t.team));
  const inToday=memList().filter(([id,m])=>mIn(m)&&['y','h'].includes(avail[id]?.[td]));
  const late=open.filter(([,t])=>daysLeft(t)<0).length,soon=open.filter(([,t])=>daysLeft(t)===1||daysLeft(t)===0).length;
  const pend=reqs.filter(r=>r.status==='pending').length,mine=open.filter(([,t])=>holder(t)===me).length;
  H('strip').v=`<span><span class="k">วันนี้เข้า</span> ${inToday.length?inToday.map(([id])=>`<span class="chip ${avail[id][td]==='h'?'h':''}">${esc(nick(id))}</span>`).join(' '):'<span class="k">-</span>'}</span>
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
  const pend=t.pendingTo?`<span class="pend">รอ ${esc(nick(t.pendingTo))} ตอบรับ</span>`:t.status==='review'?`<span class="pend">รอ ${esc(reviewerName(t))} ตรวจ</span>`:'';
  const who=h?`<span class="who">${esc(nick(h))}${t.helper?' +'+esc(nick(t.helper)):''}${pend}</span>`:`<span class="who none">ยังไม่มีคนรับ${pend}</span>`;
  const st=`<span class="stw"><select class="st ${t.status||'todo'}" data-a="st" aria-label="สถานะ" ${canStatus(t)?'':'disabled'}>${ST.filter(([k])=>k!=='review'||t.status==='review').map(([k,l])=>`<option value="${k}" ${(t.status||'todo')===k?'selected':''}>${l}</option>`).join('')}</select></span>`;
  let acts='';
  if(canReview(t))acts+='<button class="mini pri" data-a="pass">ผ่าน ✓</button><button class="mini" data-a="back">ส่งกลับแก้</button>';
  else if(bv>=35&&t.status!=='done'&&t.status!=='review'&&holder(t)===me&&needsReview(t))acts+='<button class="mini pri" data-a="submit">ส่งงาน</button>';
  if(t.status!=='done'){
    if(!h&&!t.pendingTo&&can('task.take'))acts+='<button class="mini yel" data-a="take">รับงาน</button>';
    if(canAssignT(t.team)&&!h&&!t.pendingTo)acts+='<button class="mini" data-a="assign">สั่งงาน</button>';
    if(h&&(h===me||canAssignT(t.team))&&!t.pendingTo&&t.status!=='review')acts+='<button class="mini" data-a="hand">ส่งต่อ</button>';
  }
  if(canEditT(t.team))acts+='<button class="mini" data-a="edit">แก้ไข</button>';
  return `<div class="row p${p} ${t.status==='done'?'done':''}" data-id="${esc(id)}">
    <span class="s c${p}"></span><span class="tid">${esc(id)}</span>
    <span class="ttl" title="${esc(t.title)}">${esc(t.title)}${t.reviewNote&&t.status!=='done'&&t.status!=='review'?`<small class="fix">ต้องแก้: ${esc(t.reviewNote)}</small>`:b&&t.status!=='done'?`<small class="wait">รอ ${esc(b)} เสร็จก่อน</small>`:t.note?`<small>${esc(t.note)}</small>`:''}</span>
    <span class="part">${realCur()?esc(t.part||''):tTag(t.team)}</span>${who}${due}${st}<span class="acts">${acts}</span></div>`;
}
function renderTasks(){
  let L=taskList().filter(([,t])=>inTeam(t.team));
  if(filter==='mine')L=L.filter(([,t])=>holder(t)===me||t.helper===me||t.pendingTo===me);
  if(filter==='free')L=L.filter(([,t])=>!holder(t));
  if(filter==='review')L=L.filter(([,t])=>t.status==='review');
  if(filter==='ready')L=L.filter(([,t])=>t.status!=='done'&&!blocker(t));
  if(/^p\d$/.test(filter))L=L.filter(([,t])=>(t.prio||3)==filter[1]);
  const key=t=>[(t.prio||3),t.due||'9999'].join('|');
  const open=L.filter(([,t])=>t.status!=='done').sort((a,b)=>key(a[1]).localeCompare(key(b[1]))),done=L.filter(([,t])=>t.status==='done');
  let html=!open.length&&!done.length?'<div class="empty">ไม่มีงานในตัวกรองนี้</div>':'';
  html+='<div class="rows">'+open.map(([id,t])=>rowHTML(id,t)).join('')+'</div>';
  if(done.length)html+=`<details class="donebox"><summary>เสร็จแล้ว ${done.length} งาน</summary><div class="rows">${done.map(([id,t])=>rowHTML(id,t)).join('')}</div></details>`;
  const keep=$('taskList').querySelector('details')?.open;
  H('taskList').v=html;if(keep)$('taskList').querySelector('details')?.setAttribute('open','');
}
$('filters').addEventListener('click',e=>{const b=e.target.closest('.f');if(!b)return;filter=b.dataset.f;
  document.querySelectorAll('#filters .f').forEach(x=>x.setAttribute('aria-pressed',x===b));renderTasks()});
async function rowAction(a,id,el){
  const t=tasks[id];
  if(a==='st'){let s=el.value;if(t.status===s)return;
    if(s==='review'&&!REV()){el.value=t.status||'todo';return}
    if((s==='done'||s==='review')&&needsReview(t)){
      if(bv>=35){el.value=t.status||'todo';openSubmit(id);return}
      s='review';t.status='review';t.reviewNote='';el.value='review';el.className='st review';
      await act('setStatus',{id,status:'done'},'ส่งให้ '+reviewerName(t)+' ตรวจแล้ว');return}
    if(s==='review')s='done';t.status=s;await act('setStatus',{id,status:s},s==='done'?id+' เสร็จแล้ว':null)}
  if(a==='pass')await act('review',{id,ok:true},id+' ผ่านการตรวจ ✓');
  if(a==='back')openBack(id);
  if(a==='submit')openSubmit(id);
  if(a==='take'&&await confirmBox('ยืนยันรับงาน',`รับงาน <b>${esc(id)}</b><br>${esc(t.title)}<br>เป็นของคุณ?`,'รับงาน'))await act('take',{id},'รับ '+id+' แล้ว');
  if(a==='assign')openTask(id,true);
  if(a==='hand')openHand(id);
  if(a==='edit')openTask(id);
}
/* แตะที่งาน = เปิดดูรายละเอียด (ทุกคนดูได้) */
function openView(id){const t=tasks[id];if(!t)return;handT=id;const p=t.prio||3,h=holder(t),b=blocker(t),left=daysLeft(t);
  const L=(k,v)=>v?`<div class="vrow"><span class="k">${k}</span><span>${v}</span></div>`:'';
  $('vHead').innerHTML=`<span class="dot c${p}"></span> ${esc(id)}`;
  H('vBody').v=`<p class="vtitle">${esc(t.title)}</p>`+
    (t.reviewNote&&t.status!=='done'&&t.status!=='review'?`<p class="ferr">ต้องแก้: ${esc(t.reviewNote)}</p>`:'')+
    L('สถานะ',esc((ST.find(x=>x[0]===(t.status||'todo'))||[,''])[1]))+
    L('ฝ่าย',tTag(t.team))+L('หมวด',esc(t.part||''))+
    L('คนทำ',h?esc(nick(h))+(t.helper?' + '+esc(nick(t.helper)):''):'<span class="wait">ยังไม่มีคนรับ</span>')+
    L('รอตอบรับ',t.pendingTo?esc(nick(t.pendingTo)):'')+
    L('คนสั่งงาน',t.assigner?esc(nick(t.assigner)):'')+
    L('เริ่ม',t.start?esc(thDate(t.start)):'')+
    L('ต้องส่ง',t.due?esc(thDate(t.due))+(t.status!=='done'&&left!=null?(left<0?` <b class="bad">เลย ${-left} วัน</b>`:left===0?' <b>วันนี้</b>':` (อีก ${left} วัน)`):''):'')+
    L('ต้องรอ',b?esc(b+' '+(tasks[b]?.title||'')):'')+
    L('หมายเหตุ',t.note?`<span style="white-space:pre-wrap">${esc(t.note)}</span>`:'');
  const pf=(t.proof?String(t.proof).split(','):[]).map(x=>x.split('|'));
  H('vProof').v=pf.length?'<div class="k">หลักฐานที่ส่ง</div><div class="pfl">'+pf.map(([fid,k])=>k==='pdf'?`<button type="button" class="pdf" data-pdf="${esc(fid)}">📄 PDF</button>`:`<img class="cimg" data-k="task" data-img="${esc(fid)}" ${imgCache.get(fid)?`src="${imgCache.get(fid)}"`:''} alt="หลักฐาน">`).join('')+'</div>':'';
  const row=document.createElement('div');row.innerHTML=rowHTML(id,t);const acts=row.querySelector('.acts');
  let ah=acts?acts.innerHTML:'';if(bv>=35&&needsReview(t)&&t.status!=='review'&&t.status!=='done'&&canStatus(t)&&!ah.includes('data-a="submit"'))ah='<button class="mini pri" data-a="submit">ส่งงาน</button>'+ah;
  H('vActs').v=ah;
  const inChat=bv>=35&&([holder(t),t.helper,t.pendingTo,t.assigner,t.creator].includes(me)||canEditT(t.team));$('vChat').hidden=!inChat;if(inChat)renderTChat();
  if(!$('dView').open)$('dView').showModal();clearTimeout(loadImgs.t);loadImgs.t=setTimeout(loadImgs,60)}
function renderTChat(){const id=handT;if(!id)return;const box=$('vMsgs'),atEnd=box.scrollHeight-box.scrollTop-box.clientHeight<40;
  const L=tchat.filter(m=>m.task===id);
  const html=L.map(m=>`<div class="msg${m.from===me?' me':''}${m.tmp?' tmp':''}${m.img?' pic':''}">${m.from!==me?`<b class="who">${esc(nick(m.from))}</b>`:''}${m.img?`<img class="cimg" data-k="task" data-img="${esc(m.img)}" ${m.local||imgCache.get(m.img)?`src="${m.local||imgCache.get(m.img)}"`:''} alt="รูปภาพ">`:''}${esc(m.text||'')}<small>${hm(m.ts)}</small></div>`).join('')||'<div class="empty">ยังไม่มีข้อความ คุยเรื่องงานนี้ได้ที่นี่</div>';
  if(box.innerHTML!==html)box.innerHTML=html;if(atEnd||!box.dataset.t||box.dataset.t!==id)box.scrollTop=box.scrollHeight;box.dataset.t=id;clearTimeout(loadImgs.t);loadImgs.t=setTimeout(loadImgs,60)}
$('fTChat').addEventListener('submit',async e=>{e.preventDefault();const text=$('vText').value.trim(),task=handT;if(!text||!task)return;$('vText').value='';
  const tmp={id:'tmp'+Date.now(),task,from:me,text,ts:Date.now(),tmp:true};tchat.push(tmp);renderTChat();$('vMsgs').scrollTop=1e9;
  if(!await act('taskChat',{task,text})){tchat=tchat.filter(m=>m!==tmp);$('vText').value=text;renderTChat()}});
$('vPic').onclick=()=>$('vFile').click();
$('vFile').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';const task=handT;if(!f||!task)return;let data;try{data=await shrink(f)}catch(_){toast('เปิดรูปนี้ไม่ได้',true);return}
  const tmp={id:'tmp'+Date.now(),task,from:me,text:'',img:'local',local:data,ts:Date.now(),tmp:true};tchat.push(tmp);renderTChat();$('vMsgs').scrollTop=1e9;
  const j=await act('taskChat',{task,text:'',img:data});if(j&&j.img){imgCache.set(j.img,data);renderTChat()}else if(!j){tchat=tchat.filter(m=>m!==tmp);renderTChat()}});
$('dView').addEventListener('click',async e=>{const im=e.target.closest('img.cimg[src]');if(im){$('imgBig').src=im.src;$('dImg').showModal();return}
  const p=e.target.closest('[data-pdf]');if(!p)return;p.disabled=true;p.textContent='กำลังเปิด…';const w=window.open('','_blank');
  try{const j=await call('taskFile',{img:p.dataset.pdf},60000);const bin=atob(j.data.split(',')[1]),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
    const url=URL.createObjectURL(new Blob([u8],{type:'application/pdf'}));if(w)w.location.href=url;else{const a=document.createElement('a');a.href=url;a.download=j.name||'file.pdf';a.click()}}
  catch(err){if(w)w.close();toast('เปิดไฟล์ไม่ได้: '+err.message,true)}finally{p.disabled=false;p.textContent='📄 PDF'}});
$('vActs').addEventListener('click',e=>{const b=e.target.closest('button[data-a]');if(!b)return;const id=handT;$('dView').close();rowAction(b.dataset.a,id,b)});
['taskList','noDate'].forEach(k=>{$(k).addEventListener('click',e=>{if(!e.target.closest('button,select,a,input,label')){const r=e.target.closest('.row[data-id]');if(r){openView(r.dataset.id);return}}const b=e.target.closest('button[data-a]');if(b)rowAction(b.dataset.a,b.closest('.row').dataset.id,b)});
  $(k).addEventListener('change',e=>{const s=e.target.closest('select[data-a=st]');if(s)rowAction('st',s.closest('.row').dataset.id,s)})});

/* ---------- requests ---------- */
const mailMsg=(j,to)=>j.mailed?'ส่งแล้ว และส่งเมลแจ้ง '+nick(to)+' แล้ว':j.noEmail?'ส่งแล้ว ('+nick(to)+' ยังไม่มีอีเมล)':'ส่งแล้ว แต่ส่งเมลไม่สำเร็จ';
async function assignTo(id,to){
  const t=tasks[id];
  if(to&&to!==me&&!await confirmBox('ยืนยันสั่งงาน',`สั่งงาน <b>${esc(id)}</b> ${esc(t?.title||'')}<br>ให้ <b>${esc(nick(to))}</b>?<br><small style="color:var(--mute)">${esc(nick(to))} ต้องกดรับก่อน งานจึงจะเป็นของเขา</small>`,'สั่งงาน'))return;
  await act('assign',{id,to},j=>to&&to!==me?mailMsg(j,to):'บันทึกแล้ว');
}
/* ส่งงาน: ต้องมีรูปอย่างน้อย 1 รูป แนบ PDF ได้ */
const subFiles=[];
function openSubmit(id){handT=id;const t=tasks[id];$('sbTask').textContent=id+' '+t.title;$('sbNote').value='';subFiles.length=0;renderSub();$('sbErr').hidden=true;$('dSubmit').showModal()}
function renderSub(){H('sbFiles').v=subFiles.map((f,i)=>`<span class="nth">${f.kind==='img'?`<img src="${f.data}" alt="">`:`<span class="pdf">PDF<small>${esc(f.name.slice(0,14))}</small></span>`}<button type="button" data-i="${i}" aria-label="เอาออก">×</button></span>`).join('');
  const n=subFiles.filter(f=>f.kind==='img').length;$('sbCount').textContent=n?'รูป '+n+' · PDF '+(subFiles.length-n):'ยังไม่มีรูป (ต้องมีอย่างน้อย 1 รูป)'}
const readURL=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
$('sbImg').onclick=()=>$('sbImgF').click();$('sbPdf').onclick=()=>$('sbPdfF').click();
$('sbImgF').addEventListener('change',async e=>{for(const f of [...e.target.files]){if(subFiles.length>=10)break;try{subFiles.push({kind:'img',name:f.name,data:await shrink(f)})}catch(_){toast('เปิดรูปนี้ไม่ได้',true)}}e.target.value='';renderSub()});
$('sbPdfF').addEventListener('change',async e=>{for(const f of [...e.target.files]){if(subFiles.length>=10)break;if(f.size>10*1024*1024){toast(f.name+' ใหญ่เกิน 10 MB',true);continue}subFiles.push({kind:'pdf',name:f.name,data:(await readURL(f)).replace(/^data:[^;]*;/,'data:application/pdf;')})}e.target.value='';renderSub()});
$('sbFiles').addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(!b)return;subFiles.splice(+b.dataset.i,1);renderSub()});
$('fSubmit').addEventListener('submit',async e=>{e.preventDefault();if(!subFiles.some(f=>f.kind==='img')){$('sbErr').textContent='ต้องแนบรูปอย่างน้อย 1 รูปก่อนส่งงาน';$('sbErr').hidden=false;return}
  const id=handT,t=tasks[id],files=subFiles.map(f=>({data:f.data,name:f.name})),note=$('sbNote').value.trim();$('dSubmit').close();
  const prev=t.status;t.status='review';t.reviewNote='';render();
  if(!await act('setStatus',{id,status:'done',files,note},'ส่งงานให้ '+reviewerName(t)+' ตรวจแล้ว')){t.status=prev;render()}});
function openBack(id){handT=id;const t=tasks[id];$('bkTask').textContent=id+' '+t.title+(holder(t)?' · '+nick(holder(t)):'');$('bkNote').value='';$('dBack').showModal()}
$('fBack').addEventListener('submit',async e=>{e.preventDefault();const note=$('bkNote').value.trim();$('dBack').close();
  await act('review',{id:handT,ok:false,note},'ส่งกลับให้ '+nick(holder(tasks[handT]))+' แก้แล้ว')});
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
/* คำขอซื้อที่รอเราอนุมัติ (ของตัวเองอนุมัติเองไม่ได้) */
function toApprove(){return can('buy.manage')?buys.filter(b=>b.status==='pending'&&!(bv>=41&&b.by===me)):[]}
function renderInbox(){
  const L=reqs.filter(r=>r.to===me||r.from===me).slice(0,40);
  const pb=toApprove();
  H('inbox').v=(pb.length?`<div class="ib pending"><div><b>คำขอซื้อรออนุมัติ ${pb.length} รายการ</b></div><div style="font-size:13px">${pb.slice(0,5).map(b=>esc(b.item)).join(', ')}</div><div><button class="mini pri" data-a="buys">ไปที่หน้าขอซื้อ</button></div></div>`:'')+(L.length?L.map(r=>`<div class="ib ${r.status==='pending'?'pending':''}" data-id="${esc(r.id)}">
     <div><b>${esc(nick(r.from)||'admin')}</b> → <b>${esc(nick(r.to))}</b> · ${r.kind==='assign'?'สั่งงาน':'ส่งต่องาน'} ${esc(r.task)} <span style="color:var(--mute)">${r.date?esc(thDate(r.date)):''}</span></div>
     <div style="font-size:13px">${esc(tasks[r.task]?.title||'')}</div>
     <div>${r.status==='pending'?(r.to===me?'<button class="mini pri" data-a="open">ดูและตอบรับ</button>':'<span class="wait">รอตอบรับ</span>'):r.status==='accepted'?'<span class="chip">รับแล้ว</span>':r.status==='cancelled'?'<span class="wait">ยกเลิกแล้ว</span>':'<span class="chip n">ปฏิเสธ</span>'}</div></div>`).join(''):pb.length?'':'<div class="empty">ยังไม่มีแจ้งเตือน</div>');
}
$('inboxBtn').onclick=()=>{renderInbox();$('dInbox').showModal()};
$('inbox').addEventListener('click',e=>{if(e.target.closest('[data-a=buys]')){$('dInbox').close();bfilter='open';setView('buy');return}const b=e.target.closest('[data-a=open]');if(!b)return;const r=reqs.find(x=>x.id===b.closest('.ib').dataset.id);$('dInbox').close();if(r)openReq(r)});

/* ---------- task edit ---------- */
function openTask(id,assign){
  editT=id;const t=id?tasks[id]:{prio:3,status:'todo'};setBase('dTask',id?t:null);
  $('tHead').textContent=assign?'สั่งงาน '+id:id?'แก้ไข '+id:'งานใหม่';
  $('tTitle').value=t.title||'';$('tP'+(t.prio||3)).checked=true;
  const tm=t.team||(realCur()&&canEditT(realCur())?realCur():(curList()||[]).find(canEditT)||myTeam());
  opts($('tTeam'),teamList().filter(x=>canEditT(x.id)||x.id===t.team).map(x=>[x.id,x.name]),tm);$('tTeam').disabled=!!id&&!can('task.edit_all');
  $('tPart').value=t.part||'';$('partList').innerHTML=[...new Set([...PARTS,...Object.values(tasks).map(x=>x.part).filter(Boolean)])].map(p=>`<option value="${esc(p)}">`).join('');
  const ms=memList().map(([i,m])=>[i,m.nick]);
  opts($('tOwner'),ms,t.pendingTo||t.owner||'','ยังไม่มีคนรับ');$('tOwner').disabled=!canAssignT(tm);teamOpt(!id);opts($('tHelper'),ms,t.helper||'','ไม่มี');
  opts($('tAfter'),taskList().filter(([i])=>i!==id).map(([i,x])=>[i,i+' '+x.title.slice(0,40)]),t.after||'','ไม่ต้องรอ');
  $('tDue').value=t.due||'';$('tStart').value=t.start||'';$('tNote').value=t.note||'';
  $('tDel').hidden=!id||!canDelT(tasks[id]);$('tDel').textContent='ลบงาน';delete $('tDel').dataset.sure;
  clashNote();$('dTask').showModal();if(assign)$('tOwner').focus();
}
$('addTask').onclick=()=>openTask(null);
/* สั่งทั้งฝ่าย: ทุกคนในฝ่ายได้งานของตัวเองคนละชิ้น (เฉพาะตอนสร้างงานใหม่) */
const teamPpl=tm=>memList().filter(([i,m])=>i!==me&&mTeams(m).includes(tm));
function teamOpt(isNew){const sel=$('tOwner'),o=sel.querySelector('option[value="@team"]');if(o)o.remove();
  const tm=$('tTeam').value;if(!isNew||bv<40||!canAssignT(tm))return;const n=teamPpl(tm).length;if(!n)return;
  const x=document.createElement('option');x.value='@team';x.textContent='👥 ทุกคนในฝ่าย ('+n+' คน)';sel.insertBefore(x,sel.options[1]||null)}
$('tTeam').addEventListener('change',()=>{const v=$('tOwner').value;teamOpt(!editT);if(v==='@team')$('tOwner').value=$('tOwner').querySelector('option[value="@team"]')?'@team':''});
$('fTask').addEventListener('submit',async e=>{e.preventDefault();
  const task={id:editT||'',team:$('tTeam').value,title:$('tTitle').value.trim(),prio:Number(document.querySelector('input[name=tPrio]:checked')?.value||3),part:$('tPart').value.trim(),helper:$('tHelper').value,due:$('tDue').value,start:$('tStart').value,after:$('tAfter').value,note:$('tNote').value.trim()};
  if(!task.title)return;
  const old=editT?tasks[editT]:null,want=$('tOwner').disabled?(old?(old.pendingTo||old.owner||''):''):$('tOwner').value,cur=old?(old.pendingTo||old.owner||''):'';
  const asg=want!==cur;
  if(want==='@team'){const n=teamPpl(task.team).length;
    if(!await confirmBox('สั่งทั้งฝ่าย',`สั่งงาน <b>${esc(task.title)}</b><br>ให้ทุกคนในฝ่าย <b>${esc(teamName(task.team))}</b> (${n} คน)<br><small style="color:var(--mute)">แต่ละคนจะได้งานของตัวเองคนละชิ้น และต้องกดรับก่อน</small>`,'สั่งทั้งฝ่าย'))return;
    $('dTask').close();await act('saveTask',{task,assign:'@team'},j=>'สั่งงานให้ '+(j.count||n)+' คนแล้ว');return}
  if(asg&&want&&want!==me&&!await confirmBox('ยืนยันสั่งงาน',`สั่งงาน ${old?'<b>'+esc(old.id)+'</b> ':''}${esc(task.title)}<br>ให้ <b>${esc(nick(want))}</b>?<br><small style="color:var(--mute)">${esc(nick(want))} ต้องกดรับก่อน งานจึงจะเป็นของเขา</small>`,'สั่งงาน'))return;
  $('dTask').close();const base=old?BASE.dTask:undefined;
  const j=await act('saveTask',asg?{task,base,assign:want}:{task,base},asg?(j=>j.assigned&&want&&want!==me?mailMsg(j,want):old?'บันทึกแล้ว':'เพิ่มงานแล้ว'):(old?'บันทึกแล้ว':'เพิ่มงานแล้ว'));
  if(!j)onConflict('dTask',editT===task.id);
  if(j&&asg&&!j.assigned)await act('assign',{id:j.id,to:want},j2=>want&&want!==me?mailMsg(j2,want):'บันทึกแล้ว');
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
  H('plan').v=html;
  const nd=taskList().filter(([,t])=>t.status!=='done'&&!t.due&&!t.start&&inTeam(t.team));
  $('noDateWrap').hidden=!nd.length;H('noDate').v=nd.map(([id,t])=>rowHTML(id,t)).join('');
}
$('plan').addEventListener('click',e=>{const b=e.target.closest('.pbar');if(b&&canEditT(tasks[b.dataset.id]?.team))openTask(b.dataset.id)});
$('pPrev').onclick=()=>{planOff--;renderPlan()};$('pNext').onclick=()=>{planOff++;renderPlan()};$('pNow').onclick=()=>{planOff=0;renderPlan()};

/* ---------- availability ---------- */
function renderDays(){
  const s=monday(weekOff),ds=[...Array(7)].map((_,i)=>{const d=new Date(s);d.setDate(s.getDate()+i);return d});
  const td=todayS(),ms=memList().filter(([,m])=>mIn(m));
  $('wLabel').textContent=thDate(ymd(ds[0]))+' – '+thDate(ymd(ds[6]));
  const head='<thead><tr><th></th>'+ds.map(d=>`<th class="${ymd(d)===td?'t':''}">${DAYS[d.getDay()]} ${d.getDate()}</th>`).join('')+'</tr></thead>';
  const body='<tbody>'+ms.map(([id,m])=>{const ok=can('avail.edit_others')||id===me;return '<tr><th class="nm '+(id===me?'mine':'')+'">'+esc(m.nick)+'</th>'+ds.map(d=>{const v=avail[id]?.[ymd(d)]||'';
    return `<td><button class="cell ${v}" data-m="${esc(id)}" data-d="${ymd(d)}" ${ok?'':'disabled'} aria-label="${esc(m.nick)} ${ymd(d)}">${SYM[v]}</button></td>`}).join('')+'</tr>'}).join('')+'</tbody>';
  const foot='<tfoot><tr><td style="text-align:left;color:var(--mute)">คนเข้า</td>'+ds.map(d=>{const k=ymd(d),n=ms.filter(([id])=>['y','h'].includes(avail[id]?.[k])).length;return `<td class="${n<2&&k>=td?'low':''}">${n}</td>`}).join('')+'</tr></tfoot>';
  H('avTable').v=head+body+foot;
}
$('avTable').addEventListener('click',async e=>{const c=e.target.closest('.cell');if(!c||c.disabled)return;
  const m=c.dataset.m,d=c.dataset.d,nv=CYCLE[avail[m]?.[d]||''];
  (avail[m]=avail[m]||{})[d]=nv;renderDays();renderStrip();
  await act('setAvail',{member:m,date:d,v:nv})});
$('wPrev').onclick=()=>{weekOff--;renderDays()};$('wNext').onclick=()=>{weekOff++;renderDays()};$('wNow').onclick=()=>{weekOff=0;renderDays()};

/* ---------- team ---------- */
/* ทำเนียบสมาชิก: รูป ชื่อ ตำแหน่ง ฝ่าย แยกตามฝ่าย */
let teamTab='dir';
$('teamTabs').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;teamTab=b.dataset.t;renderTeam()});
function renderDir(){
  const rank=m=>{const r=roles[m.role];return r&&r.perms.includes('sys')?0:m.role==='R_HEAD'?1:m.position?2:3};
  const groups=(curList()?curList().map(x=>teams[x]):teamList()).filter(Boolean);
  const card=([id,m])=>`<button class="pcard" data-id="${esc(id)}">${avHTML(id,'big')}<b>${esc(m.nick)}</b>${m.fullname?`<small>${esc(m.fullname)}</small>`:''}<span class="pos">${esc(m.position||roles[m.role]?.name||'สมาชิก')}</span>${tTags(m)}</button>`;
  const orphan=memList().filter(([,m])=>!teams[m.team]);
  H('dirList').v=groups.map(g=>{const L=memList().filter(([,m])=>mTeams(m).includes(g.id)).sort((a,b)=>rank(a[1])-rank(b[1])||0);
    return `<h2 class="gh">${tTag(g.id)} <span class="sub">${L.length} คน</span></h2><div class="dir">${L.map(card).join('')||'<div class="empty">ยังไม่มีสมาชิก</div>'}</div>`}).join('')+
    (!curTeam&&orphan.length?`<h2 class="gh">ยังไม่มีฝ่าย</h2><div class="dir">${orphan.map(card).join('')}</div>`:'');
  kickPhotos()}
$('dirList').addEventListener('click',e=>{const b=e.target.closest('.pcard');if(b)openPerson(b.dataset.id)});
function openPerson(id){const m=members[id];if(!m)return;
  const L=(k,v)=>v?`<div class="vrow"><span class="k">${k}</span><span>${v}</span></div>`:'';
  H('psBody').v=`<div class="pshead">${avHTML(id,'huge')}<div><h3>${esc(m.nick)}</h3>${m.fullname?`<div>${esc(m.fullname)}</div>`:''}<div class="pos">${esc(m.position||roles[m.role]?.name||'')}</div>${tTags(m)}</div></div>`+
    (m.bio?`<p style="white-space:pre-wrap;margin:8px 0">${esc(m.bio)}</p>`:'')+
    L('ปี / สาขา',esc(m.year||''))+L('ถนัด',esc(m.skill||''))+L('เบอร์',m.phone?`<a href="tel:${esc(m.phone)}">${esc(m.phone)}</a>`:'')+L('Line',esc(m.line||''));
  $('psChat').hidden=id===me;$('psChat').onclick=()=>{$('dPerson').close();location.hash='chat='+encodeURIComponent(id)};
  $('dPerson').showModal();kickPhotos()}
function renderTeam(){
  document.querySelectorAll('#teamTabs [data-t]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.t===teamTab));
  $('dirList').hidden=teamTab!=='dir';$('teamList').hidden=$('lateBox').hidden=teamTab==='dir';
  if(teamTab==='dir'){renderDir();return}
  const td=todayS();renderLate();
  const groups=(curList()?curList().map(x=>teams[x]):teamList()).filter(Boolean);
  const orphan=memList().filter(([,m])=>!teams[m.team]);
  const one=([id,m])=>{
    const open=taskList().filter(([,t])=>t.status!=='done'&&holder(t)===id);
    const late=open.filter(([,t])=>daysLeft(t)<0).length,stuck=open.filter(([,t])=>t.status==='stuck').length,v=avail[id]?.[td]||'';
    const pend=reqs.filter(r=>r.status==='pending'&&r.to===id).length;
    return `<div class="mrow"><span><span class="nm">${esc(m.nick)}</span> <span class="chip h">${esc(roles[m.role]?.name||'')}</span><span class="sub" style="display:block">${esc([m.year,m.skill].filter(Boolean).join(' · '))}</span></span>
      <span class="hide sub">${esc([m.phone,m.line&&('Line '+m.line)].filter(Boolean).join(' · '))}</span>
      <span class="nums"><span>ถือ ${open.length}</span>${stuck?`<span class="bad">ค้าง ${stuck}</span>`:''}${late?`<span class="bad">เลย ${late}</span>`:''}${(()=>{const n=lates.filter(l=>l.member===id).length;return n?`<span class="chip h" title="เคยส่งงานเลยกำหนด">เคยเลย ${n}</span>`:''})()}${pend?`<span class="bad">รอตอบ ${pend}</span>`:''}${v?`<span class="chip ${v==='h'?'h':v==='n'?'n':''}">วันนี้ ${SYM[v]}</span>`:''}</span><span></span></div>`};
  H('teamList').v=groups.map(g=>{const L=memList().filter(([,m])=>mTeams(m).includes(g.id));
    return `<h2 class="gh">${tTag(g.id)} <span class="sub">${L.length} คน</span></h2>`+(L.length?L.map(one).join(''):'<div class="empty">ยังไม่มีสมาชิก</div>')}).join('')+
    (!curTeam&&orphan.length?'<h2 class="gh">ยังไม่มีฝ่าย</h2>'+orphan.map(one).join(''):'');
}

/* ---------- purchases ---------- */
const BUY_OPEN=['pending','approved','ordered'];
function buyRow(b){
  const tot=(Number(b.price)||0)*(Number(b.qty)||1),mine=b.by===me,mgr=can('buy.manage');
  let acts='';
  if(mgr&&b.status==='pending'&&!(mine&&bv>=41))acts+='<button class="mini ok" data-a="approved">อนุมัติ</button><button class="mini" data-a="rejected">ไม่อนุมัติ</button>';
  if(mgr&&b.status==='approved')acts+='<button class="mini yel" data-a="ordered">สั่งซื้อแล้ว</button>';
  if(mgr&&b.status==='ordered')acts+='<button class="mini ok" data-a="received">ได้ของแล้ว</button>';
  if((mine&&b.status==='pending')||(mgr&&BUY_OPEN.includes(b.status)))acts+='<button class="mini" data-a="edit">แก้ไข</button>';
  if(mine&&b.status==='pending')acts+='<button class="mini" data-a="cancelled">ยกเลิก</button>';
  if(can('sys'))acts+='<button class="mini del" data-a="delete" aria-label="ลบ" title="ลบรายการนี้">ลบ</button>';
  const sub=[b.tax==='y'?'🧾 ออกใบกำกับภาษีได้':b.tax==='n'?'ไม่มีใบกำกับภาษี':'',b.reason,b.note&&('หมายเหตุ: '+b.note)].filter(Boolean).join(' · ');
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
  H('buySum').v=`<span><span class="k">รออนุมัติ</span> <strong>${L.filter(b=>b.status==='pending').length}</strong> (${baht(sum(['pending']))})</span>
    <span><span class="k">อนุมัติแล้ว รอซื้อ</span> <strong>${baht(sum(['approved']))}</strong></span>
    <span><span class="k">ใช้ไปแล้ว (สั่งแล้ว + ได้ของ)</span> <strong>${baht(sum(['ordered','received']))}</strong></span>`;
  if(bfilter==='open')L=L.filter(b=>BUY_OPEN.includes(b.status));
  if(bfilter==='pending')L=L.filter(b=>b.status==='pending');
  if(bfilter==='mine')L=L.filter(b=>b.by===me);
  const o={pending:0,approved:1,ordered:2,received:3,rejected:4,cancelled:5};
  L.sort((a,b)=>(o[a.status]-o[b.status])||(b.ts-a.ts));
  H('buyList').v=L.length?'<div class="rows">'+L.map(buyRow).join('')+'</div>':'<div class="empty">ยังไม่มีคำขอซื้อในตัวกรองนี้</div>';
}
$('bfilters').addEventListener('click',e=>{const b=e.target.closest('.f');if(!b)return;bfilter=b.dataset.f;
  document.querySelectorAll('#bfilters .f').forEach(x=>x.setAttribute('aria-pressed',x===b));renderBuy()});
$('buyList').addEventListener('click',async e=>{const btn=e.target.closest('button[data-a]');if(!btn)return;
  const id=btn.closest('.row').dataset.id,b=buys.find(x=>x.id===id),a=btn.dataset.a;if(!b)return;
  if(a==='edit')return openBuy(id);
  if(a==='delete'){if(await confirmBox('ลบคำขอซื้อ',`ลบ <b>${esc(b.item)}</b>?<br><small style="color:var(--mute)">${bv>=41?'กู้คืนได้ภายใน 30 วันที่หน้าตั้งค่า':'ลบแล้วกู้คืนไม่ได้'} ยอดเงินในสรุปจะหายไปด้วย</small>`,'ลบ'))await act('buyDelete',{id},'ลบแล้ว');return}
  const verb={approved:'อนุมัติ',rejected:'ไม่อนุมัติ',ordered:'บันทึกว่าสั่งซื้อแล้ว',received:'บันทึกว่าได้ของแล้ว',cancelled:'ยกเลิกคำขอ'}[a];
  const ok=await confirmBox(verb,`<b>${esc(b.item)}</b> × ${esc(b.qty)} ${esc(b.unit||'')}<br><small style="color:var(--mute)">ขอโดย ${esc(nick(b.by))} · ${esc(teamName(b.team))}</small>
    <label style="margin-top:10px">หมายเหตุ <small>ไม่ใส่ก็ได้</small><input id="cNote" value="${a==='rejected'?'':esc(b.note||'')}"></label>`,verb);
  if(ok)await act('buySet',{id,status:a,note:$('cNote')?.value||''},j=>BUY_ST[a]+(j.mailed?' และส่งเมลแจ้ง '+nick(b.by)+' แล้ว':''));
});
function openBuy(id){
  editB=id;const b=id?buys.find(x=>x.id===id):{qty:1,team:realCur()||myTeam()};setBase('dBuy',id?b:null);
  $('bHead').textContent=id?'แก้ไขคำขอซื้อ':'ขอซื้อของ';
  opts($('bTeam'),teamList().map(x=>[x.id,x.name]),b.team||myTeam());
  $('bItem').value=b.item||'';$('bQty').value=b.qty||1;$('bUnit').value=b.unit||'';$('bPrice').value=Number(b.price)?Number(b.price).toLocaleString('en-US'):'';$('bTotal').value=Number(b.price)?(Number(b.price)*(Number(b.qty)||1)).toLocaleString('en-US'):'';
  $('bLink').value=b.link||'';$('bReason').value=b.reason||'';$('bNeed').value=b.needBy||'';
  $('bTaxBox').hidden=bv<37;document.querySelectorAll('input[name=bTax]').forEach(x=>x.checked=x.value===(b.tax||''));
  opts($('bTask'),taskList().filter(([,t])=>t.status!=='done').map(([i,t])=>[i,i+' '+t.title.slice(0,40)]),b.task||'','ไม่ผูกกับงาน');
  $('dBuy').showModal();
}
$('addBuy').onclick=()=>openBuy(null);
const num=v=>Number(String(v||'').replace(/[^0-9.]/g,''))||0;
const fmt=n=>n?(Math.round(n*100)/100).toLocaleString('en-US'):'';
$('bPrice').addEventListener('input',()=>{$('bTotal').value=fmt(num($('bPrice').value)*(num($('bQty').value)||1))});
$('bTotal').addEventListener('input',()=>{$('bPrice').value=fmt(num($('bTotal').value)/(num($('bQty').value)||1))});
$('bQty').addEventListener('input',()=>{if($('bPrice').value)$('bTotal').value=fmt(num($('bPrice').value)*(num($('bQty').value)||1))});
$('fBuy').addEventListener('submit',async e=>{e.preventDefault();
  const buy={id:editB||'',team:$('bTeam').value,item:$('bItem').value.trim(),qty:$('bQty').value,unit:$('bUnit').value.trim(),price:num($('bPrice').value),link:$('bLink').value.trim(),reason:$('bReason').value.trim(),needBy:$('bNeed').value,task:$('bTask').value};
  if(bv>=37)buy.tax=(document.querySelector('input[name=bTax]:checked')||{}).value||'';
  if(!buy.item)return;$('dBuy').close();
  if(!editB&&!await confirmBox('ยืนยันส่งคำขอซื้อ',`<b>${esc(buy.item)}</b> × ${esc(buy.qty)} ${esc(buy.unit)}${Number(buy.price)?'<br>ประมาณ '+baht(buy.price*buy.qty):''}${buy.tax?'<br>ใบกำกับภาษี: '+(buy.tax==='y'?'ออกได้':'ออกไม่ได้'):''}<br><small style="color:var(--mute)">ระบบจะแจ้งฝ่ายจัดซื้อทางอีเมล</small>`,'ส่งคำขอ'))return;
  const old=editB&&BASE.dBuy,n=v=>Number(v)||0;
  if(old&&bv>=41&&old.status!=='pending'&&(n(old.price)!==n(buy.price)||n(old.qty)!==n(buy.qty)||old.item!==buy.item||(old.unit||'')!==buy.unit||old.team!==buy.team)&&!await confirmBox('ต้องอนุมัติใหม่','แก้ของ จำนวน ราคา หรือฝ่ายแล้ว คำขอนี้จะกลับไป<b>รออนุมัติ</b>อีกครั้ง','แก้ไข')){$('dBuy').showModal();return}
  const j=await act('buyRequest',{buy,base:old||undefined},j=>j.reapprove?'บันทึกแล้ว รออนุมัติยอดใหม่':editB?'บันทึกแล้ว':j.mailed?'ส่งคำขอแล้ว แจ้งฝ่ายจัดซื้อ '+j.mailed+' คนทางอีเมล':j.buyers?'ส่งคำขอแล้ว (ส่งเมลไม่สำเร็จ)':'ส่งคำขอแล้ว (ยังไม่มีใครมีสิทธิ์อนุมัติที่ใส่อีเมลไว้)');
  if(!j&&old)onConflict('dBuy',editB===buy.id);
});

/* ---------- sponsors ---------- */
const SP_CALL=['ยังไม่โทร','โทรอีกรอบ','ไม่รับสาย','รอการตอบกลับ','ติดต่อไปแล้ว','ไม่มีการตอบกลับ'];
const SP_DEAL=[['','ยังไม่รู้ผล'],['ไม่ชัว','ไม่ชัวร์'],['ตกลง','ตกลง'],['ไม่ตกลง','ไม่ตกลง']];
const SP_CAT=['เครื่องมือช่าง อะไหล่','เงินสนับสนุน','อาหารสนับสนุน','make up','อื่นๆ'];
const SP_TIER=['Diamond','Platinum','Gold','Silver','Bronze','Iron'];
let scat='';
const dealC=d=>({'ตกลง':'ok','ไม่ชัว':'mb','ไม่ตกลง':'no'})[d]||'';
const spDue=x=>x.nextFollow&&x.nextFollow<=todayS()&&x.deal!=='ไม่ตกลง';
function sponRow(x){
  const ed=can('spon.edit');
  const sub=[x.company&&x.company!==x.name?x.company:'',x.phone,x.email].filter(Boolean).join(' · ');
  const give=[x.gives,x.tier,x.got].filter(Boolean).join(' · ');
  return `<div class="row srow d-${dealC(x.deal)}" data-id="${esc(x.id)}">
    <span class="s"></span>
    <span class="ttl" title="${esc(x.name)}">${esc(x.name)}${sub?`<small>${esc(sub)}</small>`:''}</span>
    <span class="part">${esc(x.kind||'')}${x.ask?`<small>ขอ: ${esc(x.ask)}</small>`:''}</span>
    <span class="stw"><select class="st" data-a="call" aria-label="สถานะการติดต่อ" ${ed?'':'disabled'}>${SP_CALL.map(k=>`<option ${x.call===k?'selected':''}>${k}</option>`).join('')}</select></span>
    <span class="stw"><select class="st deal ${dealC(x.deal)}" data-a="deal" aria-label="ผล" ${ed?'':'disabled'}>${SP_DEAL.map(([k,l])=>`<option value="${k}" ${(x.deal||'')===k?'selected':''}>${l}</option>`).join('')}</select></span>
    <span class="part give" title="${esc(give)}">${esc(give)}${x.note?`<small title="${esc(x.note)}">${esc(x.note)}</small>`:''}</span>
    <span class="who ${x.caller?'':'none'}">${x.caller?esc(x.caller):'-'}</span>
    <span class="due ${spDue(x)?'late':''}">${x.nextFollow?'ติดตาม '+esc(thDate(x.nextFollow)):x.lastContact?'คุย '+esc(thDate(x.lastContact)):''}</span>
    <span class="acts"><button class="mini" data-a="edit">${ed?'แก้ไข':'ดู'}</button></span></div>`;
}
function renderSpon(){
  if(!spons)return;
  $('addSpon').hidden=!can('spon.edit');$('impSpon').hidden=!can('sys');
  const cats=[...new Set([...SP_CAT,...spons.map(x=>x.kind).filter(Boolean)])];
  H('scats').v=[['','ทุกหมวด'],...cats.map(c=>[c,c])].map(([k,l])=>`<button class="f" data-c="${esc(k)}" aria-pressed="${scat===k}">${esc(l)} <small>${spons.filter(x=>!k||x.kind===k).length}</small></button>`).join('');
  let L=spons.filter(x=>!scat||x.kind===scat);
  const ok=L.filter(x=>x.deal==='ตกลง');
  H('sponSum').v=`<span><span class="k">ทั้งหมด</span> <strong>${L.length}</strong></span>
    <span><span class="k">ยังไม่โทร</span> <strong>${L.filter(x=>x.call==='ยังไม่โทร').length}</strong></span>
    <span><span class="k">รอตอบ/โทรใหม่</span> <strong>${L.filter(x=>['รอการตอบกลับ','โทรอีกรอบ','ไม่รับสาย'].includes(x.call)&&!x.deal).length}</strong></span>
    <span><span class="k">ตกลงแล้ว</span> <strong>${ok.length}</strong></span>
    <span><span class="k">ได้รับแล้ว</span> <strong>${ok.filter(x=>x.got==='ได้รับแล้ว').length}</strong></span>
    <span><span class="k">เงินที่ตกลง</span> <strong>${baht(ok.reduce((a,x)=>a+(Number(x.value)||0),0))}</strong></span>
    <span class="${L.filter(spDue).length?'hot':''}"><span class="k">ถึงวันติดตาม</span> <strong>${L.filter(spDue).length}</strong></span>`;
  const myNick=nick(me);
  if(sfilter==='todo')L=L.filter(x=>x.call==='ยังไม่โทร');
  else if(sfilter==='wait')L=L.filter(x=>['รอการตอบกลับ','โทรอีกรอบ','ไม่รับสาย'].includes(x.call)&&!x.deal);
  else if(sfilter==='yes')L=L.filter(x=>x.deal==='ตกลง');
  else if(sfilter==='follow')L=L.filter(spDue);
  else if(sfilter==='mine')L=L.filter(x=>x.caller&&x.caller.includes(myNick));
  else if(sfilter==='open')L=L.filter(x=>x.deal!=='ไม่ตกลง');
  const q=sq.trim().toLowerCase();if(q)L=L.filter(x=>[x.name,x.company,x.ask,x.phone,x.email,x.gives,x.note,x.caller,x.contact].join(' ').toLowerCase().includes(q));
  const dO={'ตกลง':0,'ไม่ชัว':1,'':2,'ไม่ตกลง':3};
  L.sort((a,b)=>(spDue(b)-spDue(a))||(dO[a.deal||'']-dO[b.deal||''])||a.name.localeCompare(b.name,'th'));
  const shown=L.slice(0,sLimit);
  H('sponList').v=L.length?'<div class="rows">'+shown.map(sponRow).join('')+'</div>'+(L.length>sLimit?`<button class="btn more" id="sMore">แสดงเพิ่ม (${L.length-sLimit})</button>`:''):'<div class="empty">ไม่มีข้อมูลในตัวกรองนี้</div>';
}
let sLimit=80;
$('scats').addEventListener('click',e=>{const b=e.target.closest('.f');if(!b)return;scat=b.dataset.c;sLimit=80;renderSpon()});
$('sfilters').addEventListener('click',e=>{const b=e.target.closest('.f');if(!b)return;sfilter=b.dataset.f;sLimit=80;
  document.querySelectorAll('#sfilters .f').forEach(x=>x.setAttribute('aria-pressed',x===b));renderSpon()});
$('sSearch').addEventListener('input',e=>{sq=e.target.value;clearTimeout(window.__sq);window.__sq=setTimeout(renderSpon,150)});
$('sponList').addEventListener('change',async e=>{const s=e.target.closest('select[data-a]');if(!s)return;const id=s.closest('.row').dataset.id,x=spons.find(y=>y.id===id),k=s.dataset.a;
  if((x[k]||'')===s.value)return;x[k]=s.value;renderSpon();await act('setSponsor',{id,[k]:s.value},x.name+': '+(s.value||'ยังไม่รู้ผล'))});
$('sponList').addEventListener('click',e=>{if(e.target.id==='sMore'){sLimit+=200;renderSpon();return}const b=e.target.closest('button[data-a=edit]');if(b)openSpon(b.closest('.row').dataset.id)});
const SF=['name','company','kind','ask','phone','email','line','address','contact','call','deal','gives','value','got','tier','benefits','docs','caller','lastContact','nextFollow','note'];
function openSpon(id){
  editS=id;const x=id?spons.find(y=>y.id===id):{call:'ยังไม่โทร',deal:'',kind:scat||SP_CAT[0],caller:nick(me)};const ed=can('spon.edit');setBase('dSpon',id?x:null);
  $('sHead').textContent=id?(ed?'แก้ไข ':'')+x.name:'เพิ่มสปอนเซอร์';
  opts($('s_call'),SP_CALL.map(k=>[k,k]),x.call||SP_CALL[0]);opts($('s_deal'),SP_DEAL,x.deal||'');
  $('kindList').innerHTML=[...new Set([...SP_CAT,...spons.map(y=>y.kind).filter(Boolean)])].map(k=>`<option value="${esc(k)}">`).join('');
  $('tierList').innerHTML=SP_TIER.map(k=>`<option value="${esc(k)}">`).join('');
  $('callerList').innerHTML=memList().map(([,m])=>`<option value="${esc(m.nick)}">`).join('');
  SF.filter(k=>k!=='call'&&k!=='deal').forEach(k=>$('s_'+k).value=x[k]==null?'':(k==='value'&&!Number(x[k])?'':x[k]));
  $('sDocsLink').hidden=!/^https?:\/\//.test(x.docs||'');$('sDocsLink').href=x.docs||'#';
  $('fSpon').querySelectorAll('input,select,textarea').forEach(el=>el.disabled=!ed);
  $('sSave').hidden=!ed;$('sDel').hidden=!id||!ed;$('sDel').textContent='ลบ';delete $('sDel').dataset.sure;
  $('sMeta').textContent=x.updated?'แก้ล่าสุด '+new Date(Number(x.updated)).toLocaleDateString('th-TH')+(x.updatedBy?' โดย '+nick(x.updatedBy):''):'';
  $('dSpon').showModal();
}
$('addSpon').onclick=()=>openSpon(null);
$('fSpon').addEventListener('submit',async e=>{e.preventDefault();const sp={id:editS||''};SF.forEach(k=>sp[k]=$('s_'+k).value);
  if(!sp.name.trim())return;$('dSpon').close();if(!await act('saveSponsor',{sponsor:sp,base:editS?BASE.dSpon:undefined},editS?'บันทึกแล้ว':'เพิ่ม '+sp.name+' แล้ว')&&sp.id)onConflict('dSpon',editS===sp.id)});
$('sDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='กดอีกครั้งเพื่อลบจริง';return}$('dSpon').close();await act('deleteSponsor',{id:editS},'ลบแล้ว')};
const SCOLS=[['name','ชื่อ'],['company','รายชื่อบริษัท'],['kind','หมวด'],['ask','สินค้า/ของที่ขอ'],['phone','เบอร์โทร'],['email','อีเมล'],['line','Line'],['address','ที่อยู่'],['contact','การติดต่อ'],['call','สถานะคำขอ'],['deal','สปอนหรือไม่'],['gives','ให้อะไร'],['value','มูลค่า'],['got','ได้รับหรือยัง'],['tier','ระดับ'],['benefits','มอบของ'],['docs','เอกสาร'],['caller','คนติดต่อ'],['lastContact','คุยล่าสุด'],['nextFollow','นัดติดตาม'],['note','หมายเหตุ']];
$('expSpon').onclick=()=>{const cell=v=>'"'+String(v??'').replace(/"/g,'""')+'"';
  const L=spons.filter(x=>!scat||x.kind===scat);
  const csv='\ufeff'+SCOLS.map(c=>cell(c[1])).join(',')+'\n'+L.map(x=>SCOLS.map(([k])=>cell(x[k])).join(',')).join('\n');
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='EVR-sponsors'+(scat?'-'+scat:'')+'.csv';a.click()};
$('impSpon').onclick=()=>$('impFile').click();
$('impFile').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  const rows=parseCSV(await f.text());if(rows.length<2)return toast('ไฟล์ว่าง');
  const head=rows[0].map(h=>h.trim().toLowerCase());
  const idx={};SCOLS.forEach(([k,l])=>{const i=head.findIndex(h=>h===l.toLowerCase()||h===k.toLowerCase());if(i>=0)idx[k]=i});
  if(idx.name==null)idx.name=0;
  const list=rows.slice(1).filter(r=>r.some(c=>c.trim())).map(r=>{const o={};Object.entries(idx).forEach(([k,i])=>o[k]=r[i]||'');o.value=String(o.value||'').replace(/[^0-9.]/g,'');return o});
  if(!await confirmBox('นำเข้าข้อมูลสปอนเซอร์',`พบ ${list.length} รายการ<br><small style="color:var(--mute)">คอลัมน์ที่จับคู่ได้: ${Object.keys(idx).join(', ')}</small>`,'นำเข้า'))return;
  await act('importSponsors',{list},j=>'นำเข้า '+j.n+' รายการแล้ว')};
function parseCSV(t){const out=[];let row=[],c='',q=false;t=t.replace(/^\ufeff/,'');
  for(let i=0;i<t.length;i++){const ch=t[i];if(q){if(ch==='"'){if(t[i+1]==='"'){c+='"';i++}else q=false}else c+=ch}
    else if(ch==='"')q=true;else if(ch===','){row.push(c);c=''}else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(c);out.push(row);row=[];c=''}else c+=ch}
  if(c||row.length){row.push(c);out.push(row)}return out}

/* ---------- my profile ---------- */
let mePhoto=null;
$('meTag').onclick=()=>{const m=members[me]||{};mePhoto=null;setBase('dMe',m);$('outOthers').hidden=bv<41;$('repBox').hidden=!(bv>=38&&can('report.view'));$('meProf').hidden=bv<36;$('meFull').value=m.fullname||'';$('mePos').value=m.position||'';$('meYear').value=m.year||'';$('meSkill').value=m.skill||'';$('meBio').value=m.bio||'';
  H('mePic').v=avHTML(me,'huge');kickPhotos();$('meHead').textContent=(m.nick||'')+(mTeams(m).length?' · '+mTeams(m).map(teamName).join(' + '):'');$('meEmail').value=m.email||'';$('mePhone').value=m.phone||'';$('meLine').value=m.line||'';$('meOld').value='';$('meNew').value='';pushStatus();$('dMe').showModal()};
$('fMe').addEventListener('submit',async e=>{e.preventDefault();const m=members[me]||{};
  const p={base:BASE.dMe,member:{...BASE.dMe,id:me,email:$('meEmail').value.trim(),phone:$('mePhone').value.trim(),line:$('meLine').value.trim()}};
  if(bv>=36){Object.assign(p.member,{fullname:$('meFull').value.trim(),position:$('mePos').value.trim(),year:$('meYear').value.trim(),skill:$('meSkill').value.trim(),bio:$('meBio').value.trim()});if(mePhoto)p.photo=mePhoto}
  if($('meNew').value){p.password=$('meNew').value;p.oldPassword=$('meOld').value}
  const ph=p.photo;$('dMe').close();const j=await act('saveMember',p,()=>'บันทึกแล้ว');
  if(!j){(act.conf||[]).forEach(c=>BASE.dMe[c.k]=c.now);$('dMe').showModal();toast(act.err,true);return}
  if(ph){const nid=members[me]?.photo;if(nid){phCache.set(nid,ph);try{(await caches.open('evr-img')).put('ph-'+nid,new Response(ph)).catch(()=>{})}catch(_){}}render()}});
$('mePicBtn').onclick=()=>$('mePicF').click();$('mePic').onclick=()=>$('mePicF').click();
$('mePicF').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';if(!f)return;
  try{mePhoto=await shrinkTo(f,480,0.82)}catch(_){toast('เปิดรูปนี้ไม่ได้',true);return}$('mePic').innerHTML=`<img class="ph huge" src="${mePhoto}" alt="">`});
$('outOthers').onclick=async()=>{$('dMe').close();if(await confirmBox('ออกจากระบบเครื่องอื่น','เครื่องอื่นทั้งหมดที่ล็อกอินบัญชีนี้จะหลุดทันที เครื่องนี้ใช้ต่อได้','ออกจากระบบ'))await act('logoutOthers',{},j=>j.n?'ออกจากระบบแล้ว '+j.n+' เครื่อง':'ไม่มีเครื่องอื่นล็อกอินอยู่')};
$('logout').onclick=async()=>{$('dMe').close();try{await call('logout')}catch(_){}logoutLocal()};

/* ---------- admin: members, roles, teams ---------- */
function renderAdmin(){
  if(!(can('member.manage')||can('sys')))return;
  $('memSec').hidden=!can('member.manage');
  $('impAllTeam').innerHTML='<option value="">ตั้งฝ่ายให้ทุกคน…</option>'+teamList().map(t=>`<option value="${esc(t.id)}">${esc(t.name)}</option>`).join('');
  H('memTeams').v=[['','ทุกฝ่าย'],...teamList().map(t=>[t.id,t.name])].map(([id,n])=>`<button class="f" data-t="${esc(id)}" aria-pressed="${memTeam===id}">${esc(n)} <small>${memList().filter(([,m])=>!id||m.team===id).length}</small></button>`).join('');
  H('memAdmin').v=memList().filter(([id,m])=>!memTeam||mTeams(m).includes(memTeam)||keepMem.has(id)).map(([id,m])=>`<div class="mrow" data-id="${esc(id)}"><span><span class="nm">${esc(m.nick)}</span> ${tTags(m)} <span class="chip h">${esc(roles[m.role]?.name||'-')}</span></span>
    <span class="sub">ชื่อผู้ใช้: <b>${m.username?esc(m.username):'<span class="wait">ยังไม่ตั้ง</span>'}</b>${m.hasPass?'':' · <span class="wait">ยังไม่มีรหัส</span>'}</span>
    <span class="sub hide">${m.email?esc(m.email):'<span class="wait">ไม่มีอีเมล</span>'}</span>
    <span class="acts">${m.email?`<button class="mini" data-a="inv" title="ส่งอีเมลให้กดเข้าแอปและตั้งรหัส">ส่งลิงก์</button>`:''}<button class="mini" data-a="edit">แก้ไข</button></span></div>`).join('')||'<div class="empty">ไม่มีสมาชิกในฝ่ายนี้</div>';
  const sys=can('sys');$('roleSec').hidden=!sys;$('teamSec').hidden=!sys;$('sysSec').hidden=!sys;
  $('sysInfo').textContent=bv>=NEED_BV?'หลังบ้านเป็นเวอร์ชันล่าสุดแล้ว ✓':'หลังบ้านยังเป็นเวอร์ชันเก่า: วางโค้ดใหม่ใน Apps Script > Save > Deploy > Manage deployments > ✏️ > New version';
  if(!sys)return;
  $('bakBox').hidden=bv<41;
  if(bv>=41&&bak){const ok=bak.ts&&Date.now()-bak.ts<36*36e5&&!bak.err;$('bakInfo').className=ok?'legend':'ferr';
    $('bakInfo').textContent=(bak&&bak.ts?'สำรองล่าสุด '+new Date(bak.ts).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' น.':'ยังไม่เคยสำรอง')+(ok?' ✓':bak&&bak.err?' · ครั้งล่าสุดไม่สำเร็จ: '+bak.err:bak&&bak.ts?' · นานเกินไป เปิด Apps Script แล้ว Run setup':' · เปิด Apps Script แล้ว Run setup')}
  const R=roleList();
  H('roleTable').v='<thead><tr><th></th>'+R.map(r=>`<th><button class="rname" data-r="${esc(r.id)}">${esc(r.name)} ✎</button><small>${memList().filter(([,m])=>m.role===r.id).length} คน</small></th>`).join('')+'</tr></thead><tbody>'+
    allPerms.filter(p=>p!=='sys').map(p=>'<tr><th class="pl">'+esc(PERM_L[p]||p)+'</th>'+R.map(r=>{const full=r.perms.includes('sys');
      return `<td><input type="checkbox" data-r="${esc(r.id)}" data-p="${esc(p)}" ${full||r.perms.includes(p)?'checked':''} ${full?'disabled':''} aria-label="${esc(r.name)}: ${esc(PERM_L[p]||p)}"></td>`}).join('')+'</tr>').join('')+'</tbody>';
  H('teamAdmin').v=teamList().map(t=>`<div class="mrow" data-id="${esc(t.id)}"><span>${tTag(t.id)}</span><span class="sub">${memList().filter(([,m])=>mTeams(m).includes(t.id)).length} คน · ${Object.values(tasks).filter(x=>x.team===t.id&&x.status!=='done').length} งานค้าง</span><span></span><span class="acts"><button class="mini" data-a="edit">แก้ไข</button></span></div>`).join('');
}
/* ถังขยะ: ของที่ลบใน 30 วัน กดกู้คืนได้ */
const TR_L={Tasks:'งาน',Purchases:'คำขอซื้อ',Members:'สมาชิก',Sponsors:'สปอนเซอร์',News:'ประกาศ'};
async function openTrash(){H('trList').v='<div class="empty">กำลังโหลด…</div>';if(!$('dTrash').open)$('dTrash').showModal();
  try{const j=await call('trashList');H('trList').v=j.items.map(x=>`<div class="ib" data-id="${esc(x.id)}"><div><b>${esc(x.title)}</b></div><div style="font-size:13px;color:var(--mute)">${TR_L[x.sheet]||''} · ลบโดย ${esc(nick(x.by)||'-')} · ${new Date(x.ts).toLocaleDateString('th-TH',{day:'numeric',month:'short'})}</div><div><button type="button" class="mini pri" data-a="restore">กู้คืน</button></div></div>`).join('')||'<div class="empty">ถังขยะว่าง</div>'}
  catch(e){H('trList').v='<div class="empty">'+esc(e.message)+'</div>'}}
$('trashBtn').onclick=openTrash;
$('trList').addEventListener('click',async e=>{const b=e.target.closest('[data-a=restore]');if(!b)return;b.disabled=true;
  if(await act('trashRestore',{id:b.closest('.ib').dataset.id},'กู้คืนแล้ว ✓'))openTrash();else b.disabled=false});
$('bakGet').onclick=async e=>{const b=e.currentTarget,old=b.textContent;
  if(!await confirmBox('ดาวน์โหลดไฟล์สำรอง','ไฟล์นี้มีเบอร์ อีเมล แชท และข้อมูลสปอนเซอร์ของทุกคน<br>เก็บไว้ในที่ที่คุณเปิดได้คนเดียว','ดาวน์โหลด'))return;
  b.disabled=true;b.textContent='กำลังเตรียมไฟล์…';
  try{const j=await call('backupFile',{},120000),bin=atob(j.data.split(',')[1]),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
    const url=URL.createObjectURL(new Blob([u8],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})),a=document.createElement('a');a.href=url;a.download=j.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast('โหลดไฟล์สำรองแล้ว')}
  catch(x){toast(x.message,1)}finally{b.disabled=false;b.textContent=old}};
/* ติ๊กสิทธิ์: เห็นผลทันที แล้วรวมหลายติ๊กส่งครั้งเดียว ส่งทีละรอบต่อบทบาท (ไม่ให้คำขอแซงกันจนสิทธิ์เพี้ยน) */
const roleQ={};
$('roleTable').addEventListener('change',e=>{const c=e.target.closest('input[data-p]');if(!c)return;
  const r=roles[c.dataset.r],ps=new Set(r.perms);c.checked?ps.add(c.dataset.p):ps.delete(c.dataset.p);r.perms=[...ps];saveSnap();
  const q=roleQ[r.id]||(roleQ[r.id]={});q.dirty=true;pending++;q.n=(q.n||0)+1;net();clearTimeout(q.t);q.t=setTimeout(()=>flushRole(r.id),500)});
async function flushRole(id){const q=roleQ[id];if(!q||q.busy||!q.dirty)return;q.busy=true;q.dirty=false;const n=q.n;q.n=0;pending-=n;
  const r=roles[id];await act('saveRole',{role:{id:r.id,name:r.name,perms:[...r.perms]}});
  q.busy=false;if(q.dirty)flushRole(id);else toast('บันทึกสิทธิ์ '+r.name+' แล้ว ✓')}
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
$('memTeams').addEventListener('click',e=>{const b=e.target.closest('[data-t]');if(!b)return;memTeam=b.dataset.t;keepMem.clear();renderAdmin()});
$('memAdmin').addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const id=b.closest('.mrow').dataset.id;if(b.dataset.a==='edit')openMem(id);if(b.dataset.a==='inv')sendInvite([id])});
async function sendInvite(ids){
  const L=ids.map(i=>members[i]).filter(Boolean);if(!L.length){toast('ไม่มีใครที่ต้องส่ง');return}
  const one=L.length===1;
  if(!await confirmBox('ส่งลิงก์เข้าแอป',one?`ส่งอีเมลให้ <b>${esc(L[0].nick)}</b> (${esc(L[0].email)})<br>กดลิงก์แล้วตั้งรหัสเข้าแอปได้เลย${L[0].hasPass?'<br><small style="color:var(--mute)">คนนี้มีรหัสแล้ว ลิงก์จะใช้ตั้งรหัสใหม่</small>':''}`:`ส่งอีเมลเชิญให้ <b>${L.length} คน</b> ที่ยังไม่มีรหัส<br><small style="color:var(--mute)">${L.map(m=>esc(m.nick)).join(', ')}</small>`,'ส่ง'))return;
  await act('invite',{ids:L.map(m=>m.id)},j=>'ส่งแล้ว '+j.sent.length+' คน'+(j.noEmail.length?' · ไม่มีอีเมล: '+j.noEmail.join(', '):'')+(j.over.length?' · โควตาเมลวันนี้หมด: '+j.over.join(', '):''));
}
$('invAll').onclick=()=>sendInvite(memList().filter(([id,m])=>id!==me&&!m.hasPass&&m.email).map(([id])=>id));
function openMem(id){
  editM=id;const m=id?members[id]:{role:'R_MEMBER',team:realCur()||myTeam()};setBase('dMem',id?m:null);
  $('mHead').textContent=id?'แก้ไข '+m.nick:'เพิ่มสมาชิก';$('mErr').hidden=true;
  $('mNick').value=m.nick||'';$('mUser').value=m.username||'';$('mPass').value='';
  opts($('mTeam'),teamList().map(t=>[t.id,t.name]),m.team||'');
  opts($('mTeam2'),[['','— ไม่มี —'],...teamList().map(t=>[t.id,t.name])],m.team2||'');$('mTeam2L').hidden=!(bv>=39&&can('sys'));
  opts($('mRole'),roleList().filter(r=>can('sys')||!r.perms.includes('sys')||r.id===m.role).map(r=>[r.id,r.name]),m.role||'R_MEMBER');
  $('mRole').disabled=!can('sys')&&isSysRole(m.role);
  $('mPassHint').textContent=id&&m.hasPass?'เว้นว่าง = ใช้รหัสเดิม':'ยังไม่มีรหัส';
  $('mYear').value=m.year||'';$('mPhone').value=m.phone||'';$('mLine').value=m.line||'';$('mEmail').value=m.email||'';
  $('mSkill').value=m.skill||'';$('skillList').innerHTML=SKILLS.map(s=>`<option value="${esc(s)}">`).join('');
  $('mDel').hidden=!id||id===me;$('mDel').textContent='ลบสมาชิก';delete $('mDel').dataset.sure;
  $('dMem').showModal();
}
$('addMem').onclick=()=>openMem(null);
/* bulk import members (paste from Excel) */
let impRows=[];
const baseNick=n=>n.replace(/\(.*?\)/g,'').trim();
function guessMatch(n){
  const L=memList();let m=L.find(([,x])=>x.nick===n);if(m)return m[0];
  const b=baseNick(n);if(b.length<3)return '';
  const hit=L.filter(([,x])=>x.nick.includes(b)||(x.nick.length>=3&&b.includes(x.nick)));return hit.length===1?hit[0][0]:'';
}
function parseMembers(t){
  let rows=t.split(/\r?\n/).map(l=>l.split(l.includes('\t')?'\t':',').map(c=>c.trim())).filter(r=>r.some(Boolean));
  let col={dept:0,year:1,phone:2,nick:3,email:-1,team:-1};
  const h=rows[0]||[],f=k=>h.findIndex(c=>k.some(x=>c.includes(x)));
  if(f(['ชื่อเล่น','ชื่อ'])>=0){col={dept:f(['สาขา']),year:f(['ชั้นปี','ปี']),phone:f(['เบอร์','โทร']),nick:f(['ชื่อเล่น','ชื่อ']),email:f(['อีเมล','email']),team:f(['ฝ่าย','ทีม'])};rows=rows.slice(1)}
  const g=(r,i)=>i>=0?(r[i]||''):'';
  const used=new Set();
  return rows.map(r=>{let nick=g(r,col.nick);if(!nick)return null;
    if(used.has(nick)){let k=2;while(used.has(nick+' '+k))k++;nick=nick+' '+k}used.add(nick);
    const y=g(r,col.year),d=g(r,col.dept);
    const year=[/^\d+$/.test(y)?'ปี '+y:y,d].filter(Boolean).join(' ');
    const tn=g(r,col.team).toLowerCase(),team=(teamList().find(t=>tn&&t.name.toLowerCase().includes(tn))||{}).id||'';
    const match=guessMatch(nick);
    return {nick,year,phone:g(r,col.phone),email:g(r,col.email),match,team:team||members[match]?.team||realCur()||myTeam()};
  }).filter(Boolean);
}
function renderImp(){
  const tOpt=v=>teamList().map(t=>`<option value="${esc(t.id)}" ${t.id===v?'selected':''}>${esc(t.name)}</option>`).join('');
  const mOpt=v=>`<option value="">เพิ่มเป็นคนใหม่</option>`+memList().map(([i,m])=>`<option value="${esc(i)}" ${i===v?'selected':''}>อัปเดต ${esc(m.nick)}</option>`).join('');
  $('impPrev').innerHTML=impRows.length?`<table class="imp"><thead><tr><th>ชื่อเล่น</th><th>ปี / สาขา</th><th>เบอร์</th><th>ฝ่าย</th><th>คนในระบบ</th></tr></thead><tbody>${impRows.map((r,i)=>`<tr data-i="${i}"><td><b>${esc(r.nick)}</b></td><td>${esc(r.year)}</td><td>${esc(r.phone)}</td><td><select data-k="team">${tOpt(r.team)}</select></td><td><select data-k="match">${mOpt(r.match)}</select></td></tr>`).join('')}</tbody></table>`:'';
  $('impGo').disabled=!impRows.length;$('impGo').textContent=impRows.length?`บันทึก ${impRows.length} คน`:'บันทึก';
  $('impInfo').textContent=impRows.length?`ใหม่ ${impRows.filter(r=>!r.match).length} คน · อัปเดตคนเดิม ${impRows.filter(r=>r.match).length} คน`:'';
}
$('impMem').onclick=()=>{$('impText').value='';impRows=[];renderImp();$('dImp').showModal()};
$('impText').addEventListener('input',()=>{impRows=parseMembers($('impText').value);renderImp()});
$('impPrev').addEventListener('change',e=>{const s=e.target.closest('select[data-k]');if(!s)return;impRows[s.closest('tr').dataset.i][s.dataset.k]=s.value;renderImp()});
$('impAllTeam').addEventListener('change',e=>{if(!e.target.value)return;impRows.forEach(r=>r.team=e.target.value);e.target.value='';renderImp()});
$('fImp').addEventListener('submit',async e=>{e.preventDefault();if(!impRows.length)return;
  const rows=impRows.slice();$('impGo').disabled=true;let ok=0,bad=[];
  for(const [i,r] of rows.entries()){
    $('impGo').textContent=`กำลังบันทึก ${i+1}/${rows.length}…`;
    const old=r.match?members[r.match]:null;
    const m=old?{...old,id:r.match,team:r.team,year:r.year||old.year,phone:r.phone||old.phone,email:r.email||old.email}:{id:'',nick:r.nick,team:r.team,role:'R_MEMBER',year:r.year,phone:r.phone,email:r.email};
    try{await call('saveMember',{member:m});ok++}catch(err){bad.push(r.nick+' ('+err.message+')')}
  }
  $('dImp').close();toast('บันทึกแล้ว '+ok+' คน'+(bad.length?' · ไม่สำเร็จ: '+bad.join(', '):''));await sync(true)});
$('fMem').addEventListener('submit',async e=>{e.preventDefault();
  const p={member:{id:editM||'',nick:$('mNick').value.trim(),username:$('mUser').value.trim(),team:$('mTeam').value,...(bv>=39&&can('sys')?{team2:$('mTeam2').value===$('mTeam').value?'':$('mTeam2').value}:{}),role:$('mRole').disabled?'':$('mRole').value,email:$('mEmail').value.trim(),year:$('mYear').value.trim(),skill:$('mSkill').value.trim(),phone:$('mPhone').value.trim(),line:$('mLine').value.trim()}};
  if($('mPass').value)p.password=$('mPass').value;
  if(editM)p.base=BASE.dMem;
  // เช็กชื่อซ้ำก่อนส่ง บอกในหน้าต่างเลยว่าซ้ำกับใคร (ไม่ต้องรอหลังบ้าน)
  const un=p.member.username.toLowerCase(),dup=memList().find(([i,m])=>i!==editM&&(m.nick===p.member.nick||(un&&(m.username||'').toLowerCase()===un)));
  if(dup){const[,d]=dup;memErr(d.nick===p.member.nick?'ชื่อเล่น "'+d.nick+'" มีอยู่แล้ว ('+teamName(d.team)+') ถ้าเป็นคนละคน ใส่ให้ต่างกัน เช่น '+d.nick+'2':'ชื่อผู้ใช้ "'+p.member.username+'" มีคนใช้แล้ว ('+d.nick+')');return}
  if(editM)keepMem.add(editM);const moved=memTeam&&p.member.team!==memTeam;
  $('dMem').close();if(!await act('saveMember',p,()=>(moved?'ย้าย '+p.member.nick+' ไปฝ่าย '+teamName(p.member.team)+' แล้ว (ดูได้ที่ฝ่ายนั้น)':'บันทึกแล้ว')+(p.password?' ส่งชื่อผู้ใช้กับรหัสให้ '+p.member.nick+' ได้เลย':''))){(act.conf||[]).forEach(c=>BASE.dMem[c.k]=c.now);$('dMem').showModal();memErr('บันทึกไม่สำเร็จ: '+act.err)}});
function memErr(t){const e=$('mErr');e.textContent=t;e.hidden=false;e.scrollIntoView({block:'nearest'})}
$('mDel').onclick=async e=>{const b=e.currentTarget;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='กดอีกครั้งเพื่อลบจริง';return}
  $('dMem').close();await act('deleteMember',{id:editM},'ลบแล้ว')};

/* ---------- views ---------- */
$('teamSel').addEventListener('change',e=>{curTeam=e.target.value;keepMem.clear();try{localStorage.setItem('evr-team',curTeam)}catch(_){}render()});
function setView(v){if((v==='admin'&&!(can('member.manage')||can('sys')))||(v==='spon'&&!spons))v='tasks';view=v;
  document.querySelectorAll('#tabs button').forEach(b=>b.setAttribute('aria-current',b.dataset.v===v));
  const main=['news','tasks','chat','buy'];document.querySelectorAll('#bnav button').forEach(b=>b.setAttribute('aria-current',b.dataset.v===v||(b.dataset.v==='more'&&!main.includes(v))));
  scrollTo(0,0);
  VIEWS.forEach(k=>$('v-'+k).hidden=k!==v);
  if(location.hash.slice(1)!==v)history.replaceState(null,'','#'+v);render()}
$('tabs').addEventListener('click',e=>{const b=e.target.closest('button');if(b)setView(b.dataset.v)});
$('bnav').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.v==='more')$('dMore').showModal();else setView(b.dataset.v)});
$('dMore').addEventListener('close',()=>{const v=$('dMore').returnValue;$('dMore').returnValue='';if(!v)return;if(v==='inbox')$('inboxBtn').click();else if(v==='me')$('meTag').click();else setView(v)});
$('dMore').addEventListener('click',e=>{if(e.target===$('dMore'))$('dMore').close()});
addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(h.startsWith('invite=')){startInvite(decodeURIComponent(h.slice(7)));return}if(h.startsWith('chat=')&&me){chatPeer=decodeURIComponent(h.slice(5));setView('chat');return}if(h.startsWith('task=')&&me){const id=decodeURIComponent(h.slice(5));setView('tasks');history.replaceState(null,'','#tasks');setTimeout(()=>openView(id),50);return}if(VIEWS.includes(h)&&h!==view)setView(h)});
function render(){if(!me)return;renderHead();renderStrip();
  if(view==='tasks')renderTasks();if(view==='plan')renderPlan();if(view==='days')renderDays();$('strip').hidden=view==='chat'||view==='news';if(view==='chat')renderChat();if(view==='news')renderNews();if(view==='buy')renderBuy();if(view==='spon')renderSpon();if(view==='team')renderTeam();if(view==='admin')renderAdmin();
  showNextReq()}

/* ---------- ประวัติงานเลยกำหนด ---------- */
const lateDays=l=>Math.max(1,Math.round((parse(l.doneAt||todayS())-parse(l.due))/864e5));
function renderLate(){
  const L=lates.filter(l=>inTeam(l.team));
  if(!L.length){H('lateBox').v='';return}
  const by={};L.forEach(l=>{const k=l.member||'';(by[k]=by[k]||{n:0,open:0,days:0});by[k].n++;by[k].days+=lateDays(l);if(!l.doneAt)by[k].open++});
  const sum=Object.entries(by).sort((a,b)=>b[1].n-a[1].n||b[1].days-a[1].days).map(([id,x])=>`<span class="lp ${x.open?'o':''}"><b>${esc(id?nick(id):'ยังไม่มีคนรับ')}</b> ${x.n} งาน · รวม ${x.days} วัน</span>`).join('');
  const rows=L.map(l=>`<div class="lr ${l.doneAt?'':'o'}"><span class="bar2"></span><b>${esc(l.task)}</b><span class="tt">${esc(l.title)}</span><span>${esc(l.member?nick(l.member):'ยังไม่มีคนรับ')}</span>${tTag(l.team)}<span class="sub">กำหนด ${esc(thDate(l.due))}${l.doneAt?' · เสร็จ '+esc(thDate(l.doneAt)):''}</span><b class="ld">${lateDays(l)} วัน</b></div>`).join('');
  H('lateBox').v=`<h2 class="gh">งานเลยกำหนด <span class="sub">แดง = ยังไม่เสร็จ · เหลือง = เสร็จช้า</span></h2><div class="lsum">${sum}</div><details class="ldet"><summary>ดูทั้งหมด ${L.length} รายการ</summary>${rows}</details>`;
}

/* ---------- แชท ---------- */
const hm=ts=>{const d=new Date(ts);return pad(d.getHours())+':'+pad(d.getMinutes())};
function renderChat(){
  const last={},unread={};
  msgs.forEach(m=>{const p=m.from===me?m.to:m.from;last[p]=m;if(m.to===me&&!m.read)unread[p]=(unread[p]||0)+1});
  const q=cq.trim().toLowerCase();
  const L=memList().filter(([id,m])=>id!==me&&(!q||(m.nick||'').toLowerCase().includes(q))).sort((a,b)=>((last[b[0]]?.ts||0)-(last[a[0]]?.ts||0))||0);
  const html=L.map(([id,m])=>`<button class="cp" data-id="${esc(id)}" aria-current="${id===chatPeer}"><span class="nm">${esc(m.nick)} ${tTag(m.team)}</span>${unread[id]?`<span class="bd">${unread[id]}</span>`:'<span></span>'}<span class="last">${last[id]?esc((last[id].from===me?'คุณ: ':'')+(last[id].text||(last[id].img?'📷 รูปภาพ':''))):'&nbsp;'}</span></button>`).join('')||'<div class="empty">ไม่พบชื่อ</div>';
  if($('cList').innerHTML!==html)H('cList').v=html;
  $('chatBox').classList.toggle('open',!!chatPeer);
  const p=members[chatPeer];
  $('cText').disabled=$('cGo').disabled=$('cPic').disabled=!p;$('cPic').hidden=bv<33;
  if(!p){$('cName').textContent='เลือกคนที่จะคุยด้วย';H('cTeam').v='';return}
  $('cName').textContent=p.nick;H('cTeam').v=tTag(p.team);
  const box=$('cMsgs'),atEnd=box.scrollHeight-box.scrollTop-box.clientHeight<60||box.dataset.peer!==chatPeer;
  let day='';
  const mh=msgs.filter(m=>(m.from===me&&m.to===chatPeer)||(m.from===chatPeer&&m.to===me)).map(m=>{const d=new Date(m.ts).toLocaleDateString('th-TH',{day:'numeric',month:'short'});
    const sep=d!==day?`<div class="cday">${esc(d)}</div>`:'';day=d;
    const im=m.img?`<img class="cimg" data-img="${esc(m.img)}" ${m.local||imgCache.get(m.img)?`src="${m.local||imgCache.get(m.img)}"`:''} alt="รูปภาพ">`:'';
    return sep+`<div class="msg${m.from===me?' me':''}${m.tmp?' tmp':''}${m.img?' pic':''}">${im}${esc(m.text)}<small>${hm(m.ts)}${m.from===me&&m.read?' ✓✓':''}</small></div>`}).join('')||'<div class="empty">ยังไม่มีข้อความ ทักไปได้เลย</div>';
  if(box.innerHTML!==mh)box.innerHTML=mh;clearTimeout(loadImgs.t);loadImgs.t=setTimeout(loadImgs,60);
  if(atEnd)box.scrollTop=box.scrollHeight;box.dataset.peer=chatPeer;
  if(unread[chatPeer]&&document.visibilityState==='visible'&&!renderChat.marking){
    renderChat.marking=true;msgs.forEach(m=>{if(m.from===chatPeer&&m.to===me)m.read=true});renderHead();clearNotes(chatPeer);
    act('chatRead',{peer:chatPeer}).finally(()=>renderChat.marking=false);
  }
}
function openPeer(id){chatPeer=id;renderChat();if(innerWidth>700)$('cText').focus()}
$('cList').addEventListener('click',e=>{const b=e.target.closest('.cp');if(b)openPeer(b.dataset.id)});
$('cBack').onclick=()=>{chatPeer=null;renderChat()};
$('cSearch').addEventListener('input',e=>{cq=e.target.value;renderChat()});
$('cText').addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&innerWidth>700){e.preventDefault();$('fChat').requestSubmit()}});
$('cText').addEventListener('input',e=>{const t=e.target;t.style.height='auto';t.style.height=Math.min(120,t.scrollHeight)+'px'});
/* รูปโปรไฟล์: โหลดทีละหลายรูปในคำขอเดียว เก็บไว้ในเครื่อง */
const phCache=new Map(),phLoading=new Set();
function avHTML(id,cls){const m=members[id]||{},ph=m.photo,c=ph&&phCache.get(ph);
  return ph?`<img class="ph ${cls||''}" data-ph="${esc(ph)}" ${c?`src="${c}"`:''} alt="${esc(m.nick||'')}">`:`<span class="ph none ${cls||''}">${esc((m.nick||'?').slice(0,1))}</span>`}
async function loadPhotos(){const els=[...document.querySelectorAll('img.ph[data-ph]:not([src])')];if(!els.length)return;
  const need=[...new Set(els.map(e=>e.dataset.ph))].filter(id=>!phLoading.has(id));if(!need.length)return;
  const set=(id,d)=>{phCache.set(id,d);document.querySelectorAll(`img.ph[data-ph="${CSS.escape(id)}"]`).forEach(x=>x.src=d)};
  const miss=[];let c=null;try{c=await caches.open('evr-img')}catch(_){}
  for(const id of need){let d=null;if(c){try{const r0=await c.match('ph-'+id);if(r0)d=await r0.text()}catch(_){}}if(d)set(id,d);else miss.push(id)}
  if(!miss.length)return;miss.forEach(id=>phLoading.add(id));
  try{const j=await call('photos',{ids:miss},45000);for(const [id,d] of Object.entries(j.photos||{})){set(id,d);if(c)c.put('ph-'+id,new Response(d)).catch(()=>{})}}catch(_){}
  finally{miss.forEach(id=>phLoading.delete(id))}}
function kickPhotos(){clearTimeout(kickPhotos.t);kickPhotos.t=setTimeout(loadPhotos,80)}
/* รูปในแชท: ย่อในเครื่องก่อนส่ง เก็บไว้ในเครื่องเพื่อเปิดซ้ำได้ทันที */
const imgCache=new Map(),imgLoading=new Set();
async function loadImgs(){
  for(const el of document.querySelectorAll('img.cimg[data-img]:not([src])')){const id=el.dataset.img,act0=el.dataset.k==='story'?'storyImg':el.dataset.k==='news'?'newsImg':el.dataset.k==='task'?'taskFile':'chatImg';if(!id||id==='local'||imgLoading.has(id))continue;imgLoading.add(id);
    (async()=>{let d=imgCache.get(id);
      if(!d){try{const c=await caches.open('evr-img');const r=await c.match('img-'+id);if(r)d=await r.text()}catch(_){}}
      if(!d){try{d=(await call(act0,{img:id},45000)).data;try{(await caches.open('evr-img')).put('img-'+id,new Response(d)).catch(()=>{})}catch(_){}}catch(_){}}
      imgLoading.delete(id);if(d){imgCache.set(id,d);document.querySelectorAll(`img.cimg[data-img="${CSS.escape(id)}"]`).forEach(x=>x.src=d)}})()}
}
async function shrink(file){return shrinkTo(file,1600,0.8)}
async function shrinkTo(file,max,q){const url=URL.createObjectURL(file);try{const im=new Image();im.src=url;await im.decode();
  const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
  const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);return c.toDataURL('image/jpeg',q)}finally{URL.revokeObjectURL(url)}}
$('cPic').onclick=()=>$('cFile').click();
$('cFile').addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];e.target.value='';const to=chatPeer;if(!f||!to)return;
  let data;try{data=await shrink(f)}catch(_){toast('เปิดรูปนี้ไม่ได้ ลองรูปอื่น');return}
  const tmp={id:'tmp'+Date.now(),from:me,to,text:'',img:'local',local:data,ts:Date.now(),tmp:true};msgs.push(tmp);renderChat();$('cMsgs').scrollTop=1e9;
  const j=await act('chatSend',{to,text:'',img:data});
  if(j&&j.img){imgCache.set(j.img,data);try{(await caches.open('evr-img')).put('img-'+j.img,new Response(data)).catch(()=>{})}catch(_){}renderChat()}
  else if(!j){msgs=msgs.filter(m=>m!==tmp);renderChat()}});
$('cMsgs').addEventListener('click',e=>{const im=e.target.closest('img.cimg[src]');if(!im)return;$('imgBig').src=im.src;$('dImg').showModal()});
$('dImg').addEventListener('click',()=>$('dImg').close());
$('fChat').addEventListener('submit',async e=>{e.preventDefault();const text=$('cText').value.trim(),to=chatPeer;if(!text||!to)return;
  $('cText').value='';$('cText').style.height='';
  msgs.push({id:'tmp'+Date.now(),from:me,to,text,ts:Date.now(),tmp:true});$('cMsgs').scrollTop=1e9;renderChat();$('cMsgs').scrollTop=1e9;
  const j=await act('chatSend',{to,text});if(!j){msgs=msgs.filter(m=>!(m.tmp&&m.text===text));$('cText').value=text;renderChat()}});

/* ---------- ประกาศ ---------- */
function renderNews(){renderStories();
  const top=news.reduce((a,x)=>Math.max(a,x.ts),0),seenBefore=newsSeen;
  if(top>newsSeen){newsSeen=top;try{localStorage.setItem('evr-newsSeen:'+me,newsSeen)}catch(_){}}
  H('newsList').v=news.length?news.map(x=>`<div class="news${x.ts>seenBefore&&x.by!==me?' new':''}" data-id="${esc(x.id)}" style="--tc:${x.team&&teams[x.team]?esc(teams[x.team].color):'var(--red)'}"><span class="bar2"></span>
    <span class="nt">${esc(x.title)}</span><span>${x.by===me||can('sys')?'<button class="mini del" data-a="del">ลบ</button>':''}</span>
    ${x.body?`<div class="nb">${esc(x.body)}</div>`:''}${(x.local||x.imgs)?`<div class="nimgs n${Math.min(3,(x.local||x.imgs).length)}">${(x.local||x.imgs).map((im,i)=>x.local?`<img class="cimg" src="${im}" alt="รูปประกาศ">`:`<img class="cimg" data-k="news" data-img="${esc(im)}" ${imgCache.get(im)?`src="${imgCache.get(im)}"`:''} alt="รูปประกาศ" loading="lazy">`).join('')}</div>`:''}<div class="nm2">${x.to?`<span class="tag" style="--tc:var(--ink)" title="${esc(x.to.map(nick).join(', '))}">${x.by===me?'ถึง '+esc(x.to.length>3?x.to.slice(0,3).map(nick).join(', ')+' +'+(x.to.length-3):x.to.map(nick).join(', ')):'ถึงคุณ'}</span>`:x.team?tTag(x.team):'<span class="tag" style="--tc:var(--red)">ทุกคน</span>'} · ${esc(nick(x.by))} · ${new Date(x.ts).toLocaleString('th-TH',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})}</div></div>`).join(''):'<div class="empty">ยังไม่มีประกาศ</div>';
  renderHead();clearTimeout(loadImgs.t);loadImgs.t=setTimeout(loadImgs,60);
}
$('newsList').addEventListener('click',async e=>{const im=e.target.closest('img.cimg[src]');if(im){$('imgBig').src=im.src;$('dImg').showModal();return}const b=e.target.closest('[data-a=del]');if(!b)return;const id=b.closest('.news').dataset.id,x=news.find(y=>y.id===id);
  if(await confirmBox('ลบประกาศ',`ลบ <b>${esc(x.title)}</b>?`,'ลบ')){news=news.filter(y=>y.id!==id);renderNews();await act('newsDelete',{id},'ลบแล้ว')}});
/* แนบรูปในประกาศ (หลังบ้านเวอร์ชัน 34 ขึ้นไป) สูงสุด 6 รูป */
const nImgs=[];
function renderNImgs(){H('nImgs').v=nImgs.map((d,i)=>`<span class="nth"><img src="${d}" alt=""><button type="button" data-i="${i}" aria-label="เอารูปออก">×</button></span>`).join('')}
$('nAddImg').onclick=()=>$('nFile').click();
$('nFile').addEventListener('change',async e=>{const fs=[...(e.target.files||[])];e.target.value='';
  for(const f of fs){if(nImgs.length>=6){toast('แนบได้สูงสุด 6 รูป');break}try{nImgs.push(await shrink(f))}catch(_){toast('เปิดรูปนี้ไม่ได้')}}renderNImgs()});
$('nImgs').addEventListener('click',e=>{const b=e.target.closest('button[data-i]');if(!b)return;nImgs.splice(+b.dataset.i,1);renderNImgs()});
/* เลือกรายคน (หลังบ้านเวอร์ชัน 32 ขึ้นไป) */
const nPick=new Set();
function renderPick(){const all=can('news.all'),q=$('nSearch').value.trim().toLowerCase();
  const L=memList().filter(([i,m])=>i!==me&&(all||mTeams(m).some(isMine))&&(!q||(m.nick||'').toLowerCase().includes(q)||teamName(m.team).toLowerCase().includes(q)));
  H('nPeople').v=L.map(([i,m])=>`<label class="pk${nPick.has(i)?' on':''}"><input type="checkbox" data-id="${esc(i)}" ${nPick.has(i)?'checked':''}>${esc(m.nick)} <small>${esc(teamName(m.team))}</small></label>`).join('')||'<div class="empty">ไม่พบชื่อ</div>';
  $('nCount').textContent=nPick.size?'เลือกแล้ว '+nPick.size+' คน: '+[...nPick].map(nick).join(', '):'ยังไม่ได้เลือก'}
$('nTeam').addEventListener('change',()=>{const p=$('nTeam').value==='__pick';$('nPick').hidden=!p;if(p)renderPick()});
$('nSearch').addEventListener('input',renderPick);
$('nPeople').addEventListener('change',e=>{const c=e.target.closest('input[data-id]');if(!c)return;c.checked?nPick.add(c.dataset.id):nPick.delete(c.dataset.id);renderPick()});
$('addNews').onclick=()=>{const all=can('news.all');
  opts($('nTeam'),[...(all?[['','ทุกคน (ทุกฝ่าย)']]:[]),...teamList().filter(t=>all||isMine(t.id)).map(t=>[t.id,'ฝ่าย '+t.name]),...(bv>=32?[['__pick','เลือกรายคน…']]:[])],all?'':myTeam());
  nPick.clear();$('nSearch').value='';$('nPick').hidden=true;nImgs.length=0;renderNImgs();$('nAddImg').hidden=bv<34;
  $('nTitle').value='';$('nBody').value='';$('dNews').showModal()};
$('fNews').addEventListener('submit',async e=>{e.preventDefault();let team=$('nTeam').value;const title=$('nTitle').value.trim(),body=$('nBody').value.trim();if(!title)return;
  let to;if(team==='__pick'){if(!nPick.size){$('nCount').textContent='เลือกคนรับอย่างน้อย 1 คน';return}to=[...nPick];team=''}
  const who=to?(to.length>6?to.slice(0,6).map(nick).join(', ')+' และอีก '+(to.length-6)+' คน':to.map(nick).join(', ')):team?'ฝ่าย '+teamName(team):'ทุกคน';
  if(!await confirmBox('ยืนยันประกาศ',`ประกาศถึง <b>${esc(who)}</b><br>${esc(title)}<br><small style="color:var(--mute)">จะส่งอีเมลแจ้งทุกคนที่มีอีเมล</small>`,'ประกาศ'))return;
  $('dNews').close();
  const imgs=nImgs.slice();
  await act('newsPost',{team,title,body,...(to?{to}:{}),...(imgs.length?{imgs}:{})},j=>'ประกาศแล้ว'+(j.mailed?' · ส่งเมล '+j.mailed+' คน':'')+(j.notMailed?' · โควตาเมลวันนี้ไม่พอ '+j.notMailed+' คน':''))});

/* ---------- ลิงก์เข้าแอปครั้งแรก ---------- */
let invTok='';
async function startInvite(tok){
  invTok=tok;showApp(false);$('fLogin').hidden=true;$('fInv').hidden=false;$('iErr').hidden=true;$('iGo').disabled=true;
  try{const j=await call('inviteInfo',{invite:tok});$('invHead').textContent='สวัสดี '+j.nick+' 👋';$('iUser').value=j.username||'';$('iGo').disabled=false;($('iUser').value?$('iPass'):$('iUser')).focus()}
  catch(e){$('iErr').hidden=false;$('iErr').textContent=e.message;$('fLogin').hidden=false}
}
$('fInv').addEventListener('submit',async e=>{e.preventDefault();$('iErr').hidden=true;
  if($('iPass').value!==$('iPass2').value){$('iErr').hidden=false;$('iErr').textContent='รหัสผ่านสองช่องไม่ตรงกัน';return}
  $('iGo').disabled=true;$('iGo').textContent='กำลังตั้งรหัส…';
  try{const j=await call('acceptInvite',{invite:invTok,username:$('iUser').value.trim(),password:$('iPass').value});
    token=j.token;try{localStorage.setItem('evr-token',token);localStorage.removeItem(SNAP)}catch(_){}
    $('iPass').value=$('iPass2').value='';$('fInv').hidden=true;$('fLogin').hidden=false;$('lUser').value=j.username;
    if(j.s)apply(j.s);else await sync(true);
    history.replaceState(null,'','#news');view='news';showApp(true);setView('news');toast('ตั้งรหัสเรียบร้อย ชื่อผู้ใช้ของคุณคือ '+j.username)}
  catch(err){$('iErr').hidden=false;$('iErr').textContent=err.message}
  finally{$('iGo').disabled=false;$('iGo').textContent='ตั้งรหัสและเข้าแอป'}});

/* ---------- แจ้งเตือนเข้าโทรศัพท์ ---------- */
let pushSent='',authSaved='';
const isIOS=/iP(hone|ad|od)/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const standalone=matchMedia('(display-mode: standalone)').matches||navigator.standalone;
const pushOK=()=>'serviceWorker' in navigator&&'PushManager' in window&&'Notification' in window;
const u8=b=>{const s=atob(b.replace(/-/g,'+').replace(/_/g,'/')+'='.repeat((4-b.length%4)%4));return Uint8Array.from(s,c=>c.charCodeAt(0))};
function saveAuth(){const k=API+'|'+token;if(!token||authSaved===k)return;authSaved=k;try{caches.open('evr-auth').then(c=>c.put('auth',new Response(JSON.stringify({api:API,token})))).catch(()=>{authSaved=''})}catch(_){}}
async function subscribe(test){
  const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();
  if(sub&&localStorage.getItem('evr-pushKey')!==pushKey){try{await sub.unsubscribe()}catch(_){}sub=null}
  if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:u8(pushKey)});
  try{localStorage.setItem('evr-pushKey',pushKey)}catch(_){}
  const k=me+'|'+sub.endpoint;if(pushSent===k&&!test)return;pushSent=k;
  return await call('pushSub',{endpoint:sub.endpoint,test:!!test});
}
function pushCheck(){
  saveAuth();
  const bar=$('pushBar');let show=false;
  if(!pushKey){bar.hidden=true;return}
  if(pushOK()){
    if(Notification.permission==='granted')subscribe(false).catch(()=>{});
    else if(Notification.permission==='default'){show=true;$('pushTxt').textContent='🔔 เปิดการแจ้งเตือน ให้แชท ประกาศ และงานใหม่เด้งเข้าโทรศัพท์';$('pushOn').hidden=false}
  }else if(isIOS&&!standalone){show=true;$('pushTxt').textContent='🔔 อยากให้แจ้งเตือนเด้งเข้า iPhone: กดปุ่มแชร์ ⎋ แล้ว "เพิ่มไปยังหน้าจอโฮม" จากนั้นเปิดแอปจากไอคอน EVR';$('pushOn').hidden=true}
  try{if(localStorage.getItem('evr-pushX')===todayS())show=false}catch(_){}
  bar.hidden=!show;
}
$('pushOn').onclick=async()=>{
  try{const p=await Notification.requestPermission();
    if(p==='granted'){await subscribe(true);toast('เปิดแจ้งเตือนแล้ว ✓');$('pushBar').hidden=true}
    else{toast('ยังไม่ได้อนุญาต เปิดได้ที่ตั้งค่าเบราว์เซอร์ > การแจ้งเตือน');$('pushBar').hidden=true}}
  catch(e){toast('เปิดแจ้งเตือนไม่สำเร็จ: '+(e.message||e))}};
function pushStatus(){const el=$('pushStat');
  el.textContent='แจ้งเตือนในเครื่องนี้: '+(!pushKey?'หลังบ้านยังไม่ใช่เวอร์ชันใหม่ (ต้องวางโค้ดใหม่)':!pushOK()?(isIOS&&!standalone?'iPhone ต้องเพิ่มแอปไปหน้าจอโฮมก่อน แล้วเปิดจากไอคอน':'เบราว์เซอร์นี้ไม่รองรับ'):Notification.permission==='granted'?'อนุญาตแล้ว':Notification.permission==='denied'?'ถูกปิดไว้ (เปิดได้ที่ตั้งค่าเบราว์เซอร์ > การแจ้งเตือน)':'ยังไม่ได้อนุญาต')}
$('pushTest').onclick=async()=>{const el=$('pushStat');
  if(!pushKey||!pushOK()){pushStatus();return}
  try{if(Notification.permission!=='granted'&&await Notification.requestPermission()!=='granted'){pushStatus();return}
    el.textContent='กำลังส่งแจ้งเตือนทดสอบ…';pushSent='';
    const j=await subscribe(true),p=j&&j.push;
    el.textContent=!p?'ส่งแล้ว ถ้าไม่เด้งภายใน 10 วินาที ให้วางโค้ดหลังบ้านใหม่':p.err?'หลังบ้านส่งไม่ได้: '+p.err+' (ให้กด Run setup แล้วกดอนุญาต)':!p.subs?'ไม่พบเครื่องที่ลงทะเบียน ลองใหม่อีกครั้ง':'ส่งไปแล้ว '+p.subs+' เครื่อง ('+p.codes.join(', ')+') ถ้าไม่เด้ง ให้เช็กว่าเปิดแจ้งเตือนของเบราว์เซอร์/แอปในตั้งค่าโทรศัพท์'}
  catch(e){el.textContent='ไม่สำเร็จ: '+(e.message||e)}};
$('pushX').onclick=()=>{$('pushBar').hidden=true;try{localStorage.setItem('evr-pushX',todayS())}catch(_){}};
navigator.serviceWorker?.addEventListener('message',e=>{if(!e.data)return;if(e.data.sync)sync(true);if(e.data.go!=null){if(location.hash==='#'+e.data.go)dispatchEvent(new HashChangeEvent('hashchange'));else location.hash=e.data.go}});

/* ---------- install (PWA) ---------- */
let deferred=null;
addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('install').hidden=false});
$('install').onclick=async()=>{if(!deferred)return;deferred.prompt();await deferred.userChoice;deferred=null;$('install').hidden=true};
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});

/* ---------- boot ---------- */
let h0=location.hash.slice(1);
if(h0.startsWith('invite=')){startInvite(decodeURIComponent(h0.slice(7)))}else{
if(h0.startsWith('chat=')){chatPeer=decodeURIComponent(h0.slice(5));h0='chat'}
if(h0.startsWith('task=')){const id=decodeURIComponent(h0.slice(5));h0='tasks';history.replaceState(null,'','#tasks');setTimeout(()=>{if(tasks[id])openView(id)},900)}
view=VIEWS.includes(h0)?h0:'news';
try{const u=sessionStorage.getItem('evr-upd');if(u!=null){sessionStorage.removeItem('evr-upd');setTimeout(()=>{scrollTo(0,+u||0);toast('อัปเดตแอปเป็นเวอร์ชันใหม่แล้ว ✓')},300)}}catch(_){}
if(token){showApp(true);VIEWS.forEach(k=>$('v-'+k).hidden=k!==view);if(loadSnap())setView(view);if(outbox.length)kickOutbox(800);else sync()}else showApp(false);
}
/* รายงาน PDF: log ทุกการกระทำ / ขอซื้อ+การอนุมัติ ย้อนหลังได้ */
async function getReport(kind,btn){const old=btn.textContent;btn.disabled=true;btn.textContent='กำลังทำ PDF…';
  try{const j=await call('report',{kind,from:$('repFrom').value,to:$('repTo').value},90000);
    const bin=atob(j.data.split(',')[1]),u8=new Uint8Array(bin.length);for(let i=0;i<bin.length;i++)u8[i]=bin.charCodeAt(i);
    const url=URL.createObjectURL(new Blob([u8],{type:'application/pdf'})),a=document.createElement('a');
    a.href=url;a.download=j.name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);toast('โหลด '+j.name+' แล้ว')}
  catch(e){toast(e.message,1)}finally{btn.disabled=false;btn.textContent=old}}
$('repLog').onclick=e=>getReport('log',e.currentTarget);
$('repBuy').onclick=e=>getReport('buy',e.currentTarget);

/* ---------- สตอรี่ (แบบ IG อยู่ 24 ชม.) ---------- */
const saveSeen=()=>{try{const ok=new Set(stories.map(s=>s.id));localStorage.setItem('evr-stseen',JSON.stringify([...stSeen].filter(i=>ok.has(i))))}catch(_){}};
const stBy=()=>{const by={};stories.forEach(s=>(by[s.by]=by[s.by]||[]).push(s));return by};
const stNew=L=>L.some(s=>!stSeen.has(s.id)&&s.by!==me);
const ago=ts=>{const m=Math.max(1,Math.round((Date.now()-ts)/6e4));return m<60?m+' นาที':Math.round(m/60)+' ชม.'};
function stOrder(){const by=stBy(),last=i=>by[i][by[i].length-1].ts;
  return Object.keys(by).filter(i=>i!==me&&members[i]).sort((a,b)=>(stNew(by[b])-stNew(by[a]))||(last(b)-last(a)))}
function renderStories(){const box=$('stories');if(!box)return;if(bv<40){box.hidden=true;return}box.hidden=false;
  const by=stBy(),mine=by[me]||[],withS=stOrder(),rest=memList().map(([i])=>i).filter(i=>i!==me&&!by[i]);
  const one=(id,label,L,add)=>`<button type="button" class="sto${L&&L.length?(stNew(L)?' new':' seen'):''}" data-id="${esc(id)}">${avHTML(id,'big')}${add?'<span class="plus" data-add="1">+</span>':''}<small>${esc(label)}</small></button>`;
  H('stories').v=one(me,'สตอรี่ของคุณ',mine,true)+withS.map(i=>one(i,members[i].nick,by[i])).join('')+rest.map(i=>one(i,members[i]?.nick||'')).join('');kickPhotos()}
$('stories').addEventListener('click',e=>{const b=e.target.closest('.sto');if(!b)return;const id=b.dataset.id,L=stBy()[id]||[];
  if(id===me&&(e.target.closest('[data-add]')||!L.length)){$('snFile').click();return}
  if(L.length)openStory(id);else openPerson(id)});
function openStory(id){const by=stBy(),order=[me,...stOrder()].filter(i=>by[i]&&by[i].length);SV.q=order.map(i=>by[i]);SV.p=order.indexOf(id);
  const L=SV.q[SV.p];SV.i=Math.max(0,L.findIndex(s=>!stSeen.has(s.id)));showStory();$('dStory').showModal()}
function showStory(){clearTimeout(SV.t);const L=SV.q[SV.p];if(!L||!L[SV.i]){closeStory();return}const s=L[SV.i];stSeen.add(s.id);saveSeen();
  H('sBars').v=L.map((x,k)=>`<i class="${k<SV.i?'done':k===SV.i?'run':''}"></i>`).join('');$('sBars').querySelectorAll('i.run').forEach(x=>{x.style.animation='none';x.offsetWidth;x.style.animation=''});
  H('sWho').v=avHTML(s.by)+'<b>'+esc(nick(s.by))+'</b><small>'+ago(s.ts)+'</small>';
  const im=$('sImg');im.removeAttribute('src');if(s.local)im.src=s.local;else{im.dataset.img=s.img;const c=imgCache.get(s.img);if(c)im.src=c;else loadImgs()}
  $('sText').textContent=s.text||'';$('sDel').hidden=!(s.by===me||can('sys'))||String(s.id).startsWith('tmp');
  SV.t=setTimeout(nextStory,6000);kickPhotos()}
function nextStory(){const L=SV.q[SV.p];if(SV.i<L.length-1)SV.i++;else{SV.p++;SV.i=0}showStory()}
function prevStory(){if(SV.i>0)SV.i--;else if(SV.p>0){SV.p--;SV.i=SV.q[SV.p].length-1}showStory()}
function closeStory(){clearTimeout(SV.t);if($('dStory').open)$('dStory').close();if(view==='news')renderStories()}
$('sNext').onclick=nextStory;$('sPrev').onclick=prevStory;$('sClose').onclick=closeStory;
$('dStory').addEventListener('close',()=>{clearTimeout(SV.t);if(view==='news')renderStories()});
$('sDel').onclick=async()=>{const s=SV.q[SV.p]?.[SV.i];if(!s)return;clearTimeout(SV.t);if(!await confirmBox('ลบสตอรี่','ลบสตอรี่นี้?','ลบ')){showStory();return}closeStory();await act('storyDelete',{id:s.id},'ลบสตอรี่แล้ว')};
$('snFile').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;
  try{snData=await shrinkTo(f,1280,0.8)}catch(_){toast('เปิดรูปนี้ไม่ได้',1);return}$('snPrev').src=snData;$('snText').value='';$('dStoryNew').showModal()});
$('fStory').addEventListener('submit',async e=>{e.preventDefault();if(!snData)return;const text=$('snText').value.trim();$('dStoryNew').close();
  const img=snData;snData='';await act('storyPost',{img,text},'ลงสตอรี่แล้ว (อยู่ 24 ชม.)')});
}