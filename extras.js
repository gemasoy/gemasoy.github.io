/* SOY GEMA · Extras (todo NUEVO y aparte; no modifica datos existentes)
   - Tómbola de premios
   - Asistentes sin reserva + reconocimiento automático por evento
   - Emprendimiento (directorio de negocios)                                   */
import {collection,doc,onSnapshot,addDoc,setDoc,updateDoc,deleteDoc,query,where,writeBatch,arrayUnion} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {searchKeys} from './cert.js';

export const EMO=[['felicidad','😊','Felicidad'],['tristeza','😢','Tristeza'],['soledad','😔','Soledad'],['esperanza','🌱','Esperanza'],['gratitud','💖','Gratitud'],['miedo','😰','Miedo o ansiedad'],['enojo','😠','Enojo'],['amor','🤍','Amor']];
export function initExtras(C){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],esc=C.esc,norm=C.norm,db=C.db;
const col=n=>collection(db,n),dc=(n,i)=>doc(db,n,String(i));
const E=x=>esc(x==null?'':x);
const todayISO=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const rnd=n=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(x){return Math.floor(Math.random()*n)}};
const ALF='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',rcode=(p,n)=>p+Array.from({length:n},()=>ALF[rnd(ALF.length)]).join('');
let adminSubs=[];

/* ====================================================================
   DATOS EN VIVO
   ==================================================================== */
const N={list:[],all:[],cats:[],q:'',cat:'',expanded:false},R={},AT=[],VP=[];
const warn=e=>console.warn('Firestore:',e.code);
/* Públicos: negocios publicados y categorías */
onSnapshot(query(col('negocios'),where('ok','==',true)),s=>{N.list=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.ts||0)-(a.ts||0));C.refresh()},warn);
const RV={};onSnapshot(col('reviews'),s=>{Object.keys(RV).forEach(k=>delete RV[k]);s.docs.forEach(d=>{const x={id:d.id,...d.data()};(RV[x.nid]=RV[x.nid]||[]).push(x)});Object.values(RV).forEach(a=>a.sort((p,q)=>(q.ts||0)-(p.ts||0)));C.refresh();refreshDet()},warn);
const PR=[],AD=[],ADA=[];
onSnapshot(doc(db,'story','main'),d=>{const x=d.exists()?d.data():{};ST.title=x.title||'';ST.html=x.html||'';ST.ts=x.ts||0;C.refresh()},warn);
const ST={title:'',html:'',ts:0,draft:null};
const OWN={uid:'',list:[],hits:[],claims:[],unsubs:[]},CLM=[],HLP=[],ML={aud:'socias',subj:'',text:'',img:'',btn:'',link:'',busy:false};
onSnapshot(query(col('ads'),where('active','==',true)),s=>{AD.length=0;s.docs.forEach(d=>AD.push({id:d.id,...d.data()}));AD.sort((a,b)=>(b.ts||0)-(a.ts||0))},warn);
onSnapshot(col('negcats'),s=>{N.cats=s.docs.map(d=>d.data().name).filter(Boolean);C.refresh()},warn);
/* Solo administración */
function startAdmin(){stopAdmin();
 adminSubs.push(onSnapshot(col('claims'),s=>{CLM.length=0;s.docs.forEach(d=>CLM.push({id:d.id,...d.data()}));C.refresh()},warn),onSnapshot(col('helps'),s=>{HLP.length=0;s.docs.forEach(d=>HLP.push({id:d.id,...d.data()}));HLP.sort((a,b)=>(b.ts||0)-(a.ts||0));C.refresh()},warn));
 adminSubs.push(onSnapshot(col('negocios'),s=>{N.all=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.ts||0)-(a.ts||0));C.refresh()},warn));
 adminSubs.push(onSnapshot(col('raffles'),s=>{Object.keys(R).forEach(k=>delete R[k]);s.docs.forEach(d=>R[d.id]=d.data());C.refresh()},warn));
 adminSubs.push(onSnapshot(col('vpend'),s=>{VP.length=0;s.docs.forEach(d=>VP.push({id:d.id,...d.data()}));VP.sort((a,b)=>(b.ts||0)-(a.ts||0));C.refresh()},warn));
 adminSubs.push(onSnapshot(col('ads'),s=>{ADA.length=0;s.docs.forEach(d=>ADA.push({id:d.id,...d.data()}));ADA.sort((a,b)=>(b.ts||0)-(a.ts||0));C.refresh()},warn));
 adminSubs.push(onSnapshot(col('promos'),s=>{PR.length=0;s.docs.forEach(d=>PR.push({id:d.id,...d.data()}));PR.sort((a,b)=>(b.ts||0)-(a.ts||0));C.refresh()},warn));
 adminSubs.push(onSnapshot(col('attendees'),s=>{AT.length=0;s.docs.forEach(d=>AT.push({id:d.id,...d.data()}));C.refresh()},warn));
}
function stopAdmin(){adminSubs.forEach(u=>u());adminSubs=[];N.all=[];VP.length=0;PR.length=0;ADA.length=0;CLM.length=0;HLP.length=0;Object.keys(R).forEach(k=>delete R[k]);AT.length=0}

/* ====================================================================
   GENERAL: personas de un evento
   ==================================================================== */
/* Personas que cuentan: aceptadas + asistentes agregados a mano. Lista de espera NUNCA. */
function people(ev,incPend){const seen=new Set(),out=[],add=(name,code,pk,ced,tel,src)=>{const k=norm(name||'');if(!k||seen.has(k))return;seen.add(k);out.push({name,code,pk,ced:ced||'',tel:tel||'',src,k})};
 C.S().res.filter(r=>r.ev==ev&&(r.st=='aceptada'||(incPend&&r.st=='pendiente'))).forEach(r=>add(r.name,r.code,'r:'+r.id,r.ced,r.tel,'reserva'));
 AT.filter(a=>a.ev==ev).forEach(a=>add(a.name,a.code,'a:'+a.id,a.ced,a.tel,'manual'));
 return out}

/* ====================================================================
   ASISTENTES SIN RESERVA + RECONOCIMIENTO AUTOMÁTICO
   ==================================================================== */
const RX={},AX={};
const recW=id=>{if(!RX[id]){const e=C.S().events.find(x=>x.id==id)||{},r=e.rec||{};RX[id]={on:!!r.on,tpl:r.tpl||'',from:r.from||e.dISO||'',hours:r.hours||'',excl:[...(r.excl||[])]}}return RX[id]};
const attW=id=>AX[id]||(AX[id]={name:'',ced:'',tel:''});
const tplCd=w=>{const t=w.tpl&&C.S().ctpl.find(x=>x.id==w.tpl);return JSON.parse(JSON.stringify(t?C.certDef(t.cd):C.certDef({kind:'Reconocimiento'})))};
const evDateLong=e=>{if(e.dISO){const p=e.dISO.split('-');return (+p[2])+' de '+C.MESES[+p[1]-1]+' de '+p[0]}return e.date||''};
function detCode(ev,pk,salt){const s=ev+'|'+pk+'|'+salt;let a=2166136261,b=5381;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619)>>>0;b=(Math.imul(b,33)^c)>>>0}
 let t='',x=a,y=b;for(let i=0;i<4;i++){t+=ALF[x%32];x=Math.floor(x/32)}for(let i=0;i<4;i++){t+=ALF[y%32];y=Math.floor(y/32)}return'CERT-'+t.slice(0,4)+'-'+t.slice(4)}
function evExtraH(e){const id=e.id,w=recW(id),S=C.S(),ps=people(id),att=AT.filter(a=>a.ev==id),a=attW(id),saved=e.rec||{},tp=S.ctpl,
 done=S.certs.filter(c=>c.evId==id).length;
 return`<details class="ed xd" data-evd="xr${id}" ${C.evOpen.has('xr'+id)?'open':''}><summary>🏅 Reconocimiento automático y asistentes sin reserva</summary>
 <div class="notice">Esto empieza <b>apagado</b>. No cambia reservas, cupos ni lista de espera. Las personas en <b>lista de espera no reciben</b> reconocimiento.</div>
 <label class="chk"><input type="checkbox" data-xi="rec|${id}|on" ${w.on?'checked':''}> Dar un reconocimiento a cada persona aceptada cuando pase la fecha del evento</label>
 <div class="g2"><div><label>Modelo del reconocimiento</label><select data-xi="rec|${id}|tpl"><option value="">Diseño básico de reconocimiento</option>${tp.map(t=>`<option value="${E(t.id)}" ${w.tpl==t.id?'selected':''}>${E(t.name)}</option>`).join('')}</select></div>
 <div><label>Disponible desde (fecha)</label><input type="date" data-xi="rec|${id}|from" value="${E(w.from)}"></div><div><label>Horas (opcional)</label><input data-xi="rec|${id}|hours" inputmode="numeric" value="${E(w.hours)}" placeholder="4"></div></div>
 ${tp.length?'':'<p class="mu">Para elegir otro modelo, guárdalo antes como plantilla en <b>Certificados → Diseñar y emitir</b>.</p>'}
 <div class="dzp"><canvas class="dzc" data-xrprev="${id}" width="300" height="212"></canvas></div>
 <h4 class="sech">Personas que lo recibirán (${ps.filter(p=>!w.excl.includes(p.pk)).length})</h4>
 <p class="mu">Aceptadas + asistentes agregados abajo. Desmarca a quien no deba recibirlo.</p>
 ${ps.map(p=>`<label class="chk xp"><input type="checkbox" data-xi="rexcl|${id}|${E(p.pk)}" ${w.excl.includes(p.pk)?'':'checked'}> ${E(p.name)} <span class="mu">${p.src=='manual'?'· asistió sin reserva':''}</span></label>`).join('')||'<p class="mu">Todavía no hay personas aceptadas ni asistentes.</p>'}
 <div class="row"><button type="button" class="btn s" data-xa="rec-save:${id}">Guardar configuración</button><button type="button" class="btn o s" data-xa="rec-gen:${id}">Generar ahora (${ps.filter(p=>!w.excl.includes(p.pk)).length})</button></div>
 <p class="mu">${saved.on?`Guardado ✓ · se genera solo desde el ${E(saved.from||'')} cuando abras Administración.`:'Aún no está activado.'}${saved.gen?` Ya se generó el ${new Date(saved.gen).toLocaleDateString('es')}.`:''} Emitidos para este evento: <b>${done}</b>. Si lo generas antes de la fecha, queda oculto hasta ese día.</p>
 <h4 class="sech">Asistentes que no se inscribieron (cuentan para reconocimiento y tómbola)</h4>
 <p class="mu">No usan cupos ni cambian los números del evento.</p>
 ${att.map(x=>`<div class="item row"><b style="flex:1">${E(x.name)} <span class="mu">${E(x.ced||'')} ${E(x.tel||'')} · ${E(x.code||'')}</span></b><button type="button" class="btn x s" data-xa="att-del:${E(x.id)}">Quitar</button></div>`).join('')}
 <div class="row"><input data-xi="att|${id}|name" value="${E(a.name)}" placeholder="Nombre completo" style="flex:2;min-width:150px"><input data-xi="att|${id}|ced" value="${E(a.ced)}" placeholder="Cédula (opcional)" style="flex:1;min-width:110px"><input data-xi="att|${id}|tel" value="${E(a.tel)}" placeholder="Teléfono (opcional)" style="flex:1;min-width:110px"><button type="button" class="btn o s" data-xa="att-add:${id}">+ Agregar asistente</button></div></details>`}
async function saveRec(id){const w=recW(id),e=C.S().events.find(x=>x.id==id);if(!e)return false;
 if(w.on&&!w.from){alert('Elige la fecha desde la cual estará disponible el reconocimiento.');return false}
 const rec={on:!!w.on,tpl:w.tpl||'',from:w.from||'',hours:(w.hours||'').trim(),excl:w.excl.slice(),cd:tplCd(w)};if(e.rec&&e.rec.gen)rec.gen=e.rec.gen;
 await updateDoc(dc('events',id),{rec});
 if(w.on&&!R['salt-'+id])await setDoc(dc('raffles','salt-'+id),{salt:rcode('',10),ts:Date.now()});
 return true}
async function genRec(id,silent){const e=C.S().events.find(x=>x.id==id),rec=e&&e.rec,salt=R['salt-'+id]&&R['salt-'+id].salt;if(!rec||!rec.cd||!salt)return 0;
 const ps=people(id).filter(p=>!(rec.excl||[]).includes(p.pk));let n=0;const cd=rec.cd,kind=cd.kind||'Reconocimiento';
 for(let i=0;i<ps.length;i+=30){const b=writeBatch(db);ps.slice(i,i+30).forEach(p=>{const code=detCode(id,p.pk,salt),data={name:p.name,event:e.title,date:evDateLong(e),place:[e.loc,e.addr].filter(Boolean).join(', '),hours:rec.hours||'',issued:'',code},
  item={code,kind,title:e.title,date:data.date,name:p.name,type:'diseno',from:rec.from||''},keys=searchKeys(p.name,p.ced,p.tel,norm);
  b.set(dc('certpub',code),{...data,cd,from:rec.from||'',evId:id,ts:Date.now()});b.set(dc('certlist',code),{...data,ced:p.ced,tel:p.tel,kind,type:'diseno',item,keys,evId:id,pk:p.pk,ts:Date.now()});keys.forEach(k=>b.set(dc('certs',k),{items:arrayUnion(item)},{merge:true}));n++});await b.commit()}
 await updateDoc(dc('events',id),{'rec.gen':Date.now()});if(!silent)C.toast('✓ Se generaron '+n+' reconocimientos');return n}
/* Se revisa cada vez que cambian los datos; genera solo (una vez por evento) cuando ya pasó la fecha */
const autoDone=new Set();let autoT=null;
function autoRun(){if(!C.admin())return;clearTimeout(autoT);autoT=setTimeout(()=>{const S=C.S();if(!S.events.length||!(S.res.length||AT.length))return;
 S.events.filter(e=>!e.draft&&e.rec&&e.rec.on&&!e.rec.gen&&e.rec.from&&todayISO()>=e.rec.from&&R['salt-'+e.id]&&!autoDone.has(e.id)).forEach(e=>{autoDone.add(e.id);genRec(e.id,true).catch(x=>{autoDone.delete(e.id);console.warn(x)})})},3500)}
function paintRec(){$$('canvas[data-xrprev]').forEach(c=>{const dt=c.closest('details.xd');if(dt&&!dt.open)return;const id=c.dataset.xrprev,e=C.S().events.find(x=>x.id==id);if(!e)return;const ps=people(id);
 C.certPaint(c,{name:(ps[0]&&ps[0].name)||'Nombre de la persona',event:e.title||'Evento',date:evDateLong(e),place:e.loc||'',hours:recW(id).hours,issued:'',code:'CERT-XXXX-XXXX'},tplCd(recW(id))).catch(x=>console.error(x))})}

/* ====================================================================
   TÓMBOLA
   ==================================================================== */
const T={ev:'',mode:'names',prize:'',secs:20,pend:false,reveal:false,sound:true,cert:true,busy:false,last:''};
const winners=ev=>(R[ev]&&R[ev].winners)||[];
function avail(){const won=new Set(winners(T.ev).map(w=>norm(w.name)));return people(T.ev,T.pend).filter(p=>!won.has(p.k))}
const lbl=p=>T.mode=='codes'?(p.code||'—'):p.name;
function raffleH(){const S=C.S(),evs=S.events,ps=T.ev?people(T.ev,T.pend):[],av=T.ev?avail():[],wn=winners(T.ev),ev=evs.find(e=>e.id==T.ev);
 return`<div class="tb"><div class="card tbc">
 <div class="tbh"><span class="tbi">🎰</span><div><h3 style="margin:0">Tómbola de premios</h3><p class="mu" style="margin:2px 0 0">Elige el evento, pulsa girar y la suerte decide. Nadie gana dos veces.</p></div></div>
 <label>Evento</label><select data-xi="tb|ev"><option value="">— Elige un evento —</option>${evs.map(e=>`<option value="${E(e.id)}" ${T.ev==e.id?'selected':''}>${E(e.title)} · ${E(e.date||'')}</option>`).join('')}</select>
 <div class="g2"><div><label>Mostrar en pantalla</label><select data-xi="tb|mode"><option value="names" ${T.mode=='names'?'selected':''}>Nombres</option><option value="codes" ${T.mode=='codes'?'selected':''}>Códigos</option></select></div>
 <div><label>Duración del giro (segundos)</label><input type="number" min="3" max="120" data-xi="tb|secs" value="${E(T.secs)}"></div></div>
 <label>¿Qué se gana? (opcional)</label><input data-xi="tb|prize" value="${E(T.prize)}" placeholder="Ej.: Una canasta de belleza">
 <label class="chk"><input type="checkbox" data-xi="tb|pend" ${T.pend?'checked':''}> Incluir también a quienes tienen el cupo apartado y aún no están aceptadas</label>
 <label class="chk"><input type="checkbox" data-xi="tb|sound" ${T.sound?'checked':''}> Sonido</label>
 <label class="chk"><input type="checkbox" data-xi="tb|cert" ${T.cert?'checked':''}> <span>🏅 Crear automáticamente el <b>certificado de premio</b> de la ganadora (se podrá buscar por nombre, cédula o teléfono)</span></label>
 ${T.ev?`<p class="mu">Participan <b>${ps.length}</b> · ya ganaron <b>${wn.length}</b> · quedan <b>${av.length}</b>. La lista de espera no participa.</p>`:''}
 <div class="globe ${T.busy?'spin':''}"><div class="gl1"></div><div class="gl2"></div><div class="reel" data-xreel>${T.last&&!T.busy?'🎉 '+E(T.last):(T.ev?(av.length?'¿Quién será?':'Ya no quedan participantes'):'Elige un evento')}</div></div>
 <div class="tbp" data-xprize>${T.prize?'🎁 '+E(T.prize):''}</div>
 <p style="text-align:center"><button type="button" class="btn big gir" data-xa="tb-spin" ${T.busy||!av.length?'disabled':''}>${T.busy?'Girando…':'🎰 Girar tómbola'}</button></p></div>
 <div class="card tbw"><div class="row"><h3 style="margin:0;flex:1">🏆 Ganadoras ${ev?'· '+E(ev.title):''}</h3></div>
 ${T.mode=='codes'?`<label class="chk"><input type="checkbox" data-xi="tb|reveal" ${T.reveal?'checked':''}> Mostrar también los nombres (solo para ti)</label>`:''}
 ${wn.map((w,i)=>`<div class="item row xw"><span class="xwn">${i+1}</span><div style="flex:1"><b>${E(T.mode=='codes'?(w.code||w.name):w.name)}</b>${T.mode=='codes'&&T.reveal?` <span class="mu">${E(w.name)}</span>`:''}${w.prize?`<br><span class="mu">🎁 ${E(w.prize)}</span>`:''}<br>${w.cert?`<button type="button" class="btn o s" data-xa="tb-cert:${E(w.cert)}">🏅 Ver certificado</button> <span class="mu">${E(w.cert)}</span>`:`<button type="button" class="btn o s" data-xa="tb-mk:${i}">🏅 Crear certificado de premio</button>`}</div><button type="button" class="btn x s" data-xa="tb-undo:${i}" title="Anular (por ejemplo, si no estaba presente)">Anular</button></div>`).join('')||'<p class="mu">Aún no hay ganadoras en este evento.</p>'}
 <div class="row"><button type="button" class="btn o s" data-xa="tb-xl" ${wn.length?'':'disabled'}>Descargar lista</button><button type="button" class="btn x s" data-xa="tb-reset" ${wn.length?'':'disabled'}>Reiniciar tómbola</button></div>
 <p class="mu">«Anular» devuelve a esa persona a la tómbola. «Reiniciar» borra solo esta lista de ganadoras, no toca reservas ni reconocimientos.</p></div></div>`}
let actx=null;
function beep(f,d,v){if(!T.sound)return;try{actx=actx||new (window.AudioContext||window.webkitAudioContext)();const o=actx.createOscillator(),g=actx.createGain();o.frequency.value=f;o.type='triangle';g.gain.value=v||.05;o.connect(g);g.connect(actx.destination);o.start();g.gain.exponentialRampToValueAtTime(.0001,actx.currentTime+d);o.stop(actx.currentTime+d)}catch(x){}}
function confetti(){try{const cv=document.createElement('canvas');cv.className='confetti';cv.width=innerWidth;cv.height=innerHeight;document.body.appendChild(cv);const g=cv.getContext('2d'),cs=['#c2527f','#e98fb0','#f6b8cd','#d4a24c','#fff','#8a6fc7'],P=Array.from({length:150},()=>({x:Math.random()*cv.width,y:-20-Math.random()*cv.height*.5,vx:(Math.random()-.5)*4,vy:2+Math.random()*5,r:4+Math.random()*7,c:cs[rnd(cs.length)],a:Math.random()*6,va:(Math.random()-.5)*.3}));
 let t0=performance.now();(function f(t){const k=t-t0;g.clearRect(0,0,cv.width,cv.height);P.forEach(p=>{p.x+=p.vx;p.y+=p.vy;p.a+=p.va;g.save();g.translate(p.x,p.y);g.rotate(p.a);g.fillStyle=p.c;g.fillRect(-p.r,-p.r/2,p.r*2,p.r);g.restore()});if(k<4200)requestAnimationFrame(f);else cv.remove()})(t0)}catch(x){}}
/* Certificado de premio: se guarda igual que los demás (certpub + certlist + certs) para que la persona lo encuentre por nombre, cédula o teléfono */
async function prizeCert(p,prize){const e=C.S().events.find(x=>x.id==T.ev)||{},code='CERT-'+rcode('',8).slice(0,4)+'-'+rcode('',8).slice(4),date=evDateLong(e),pr=(prize||'').trim()||'un premio especial';
 const cd=C.certDef({...((e.rec&&e.rec.cd)||{}),kind:'Reconocimiento',title:'CERTIFICADO',sub:'DE PREMIO · TÓMBOLA SOY GEMA',intro:'Se otorga el presente certificado de premio a',body:'Por resultar ganadora de «'+pr+'» en la tómbola de '+(e.title||'SOY GEMA')+(date?', realizada el '+date:'')+'.'}),
 data={name:p.name,event:(e.title||'Tómbola SOY GEMA'),date,place:[e.loc,e.addr].filter(Boolean).join(', '),hours:'',issued:'',code},kind='Reconocimiento',
 item={code,kind,title:'Premio: '+pr+(e.title?' · '+e.title:''),date,name:p.name,type:'diseno'},keys=searchKeys(p.name,p.ced,p.tel,norm),b=writeBatch(db);
 b.set(dc('certpub',code),{...data,cd,evId:T.ev,ts:Date.now()});b.set(dc('certlist',code),{...data,ced:p.ced||'',tel:p.tel||'',kind,type:'diseno',item,keys,evId:T.ev,prize:pr,ts:Date.now()});keys.forEach(k=>b.set(dc('certs',k),{items:arrayUnion(item)},{merge:true}));await b.commit();return code}
async function spin(){if(T.busy)return;const av=avail();if(!T.ev)return alert('Primero elige el evento.');if(!av.length)return alert('Ya no quedan participantes para sortear.');
 const secs=Math.min(120,Math.max(3,+T.secs||20)),pick=av[rnd(av.length)];T.busy=true;T.last='';C.redraw(true);const el=()=>$('[data-xreel]'),t0=performance.now();let last='';
 beep(523,.15,.07);
 await new Promise(ok=>{(function step(){const p=Math.min(1,(performance.now()-t0)/(secs*1000)),r=el();
  if(p>=1){if(r)r.textContent=lbl(pick);return ok()}
  let c;do{c=av[rnd(av.length)]}while(av.length>1&&lbl(c)==last);last=lbl(c);if(r)r.textContent=lbl(c);beep(500+rnd(500),.05,.03);
  setTimeout(step,55+Math.pow(p,3)*430)})()});
 const r=el();if(r)r.classList.add('won');confetti();beep(784,.25,.08);setTimeout(()=>beep(988,.25,.08),180);setTimeout(()=>beep(1319,.5,.08),360);
 const w={name:pick.name,code:pick.code||'',prize:T.prize.trim(),ts:Date.now()};
 if(T.cert){try{w.cert=await prizeCert(pick,T.prize)}catch(x){alert('La ganadora salió, pero no se pudo crear su certificado ahora: '+(x.code||x.message)+'. Podrás crearlo con el botón «Crear certificado de premio».')}}
 try{await setDoc(dc('raffles',T.ev),{winners:[...winners(T.ev),w]},{merge:true})}catch(x){alert('La ganadora salió pero no se pudo guardar: '+(x.code||x.message))}
 await new Promise(ok=>setTimeout(ok,1600));T.last=lbl(pick);T.busy=false;C.redraw(true)}
async function tbAct(k,v){
 if(k=='tb-spin')return spin();
 if(k=='tb-cert'){if(C.certAct)C.certAct(v,'open');return}
 if(k=='tb-mk'){const l=winners(T.ev).slice(),w=l[+v];if(!w)return;const p=people(T.ev,true).find(x=>x.k==norm(w.name))||{name:w.name,ced:'',tel:''};try{w.cert=await prizeCert(p,w.prize);await setDoc(dc('raffles',T.ev),{winners:l},{merge:true});C.toast('✓ Certificado de premio creado')}catch(x){alert('No se pudo crear: '+(x.code||x.message))}return}
 if(k=='tb-undo'){const l=winners(T.ev).slice();if(!confirm('¿Anular a esta ganadora? Volverá a participar.'))return;l.splice(+v,1);await setDoc(dc('raffles',T.ev),{winners:l},{merge:true})}
 if(k=='tb-reset'){if(!confirm('¿Reiniciar la tómbola de este evento? Se borra solo la lista de ganadoras.'))return;await setDoc(dc('raffles',T.ev),{winners:[]},{merge:true})}
 if(k=='tb-xl'){const ev=C.S().events.find(e=>e.id==T.ev)||{};await C.dlSheets([['Ganadoras',winners(T.ev).map((w,i)=>({'N°':i+1,'Nombre':w.name,'Código':w.code||'','Premio':w.prize||'','Evento':ev.title||'','Hora':new Date(w.ts).toLocaleString('es')}))]],'Ganadoras-SOY-GEMA-'+new Date().toISOString().slice(0,10))}}

/* ====================================================================
   EMPRENDIMIENTO
   ==================================================================== */
const BUILT=[['Decoración','🎈'],['Jugos y bebidas','🍊'],['Postres y repostería','🍰'],['Panadería','🥐'],['Comida y catering','🍲'],['Diseño de uñas','💅'],['Peluquería y barbería','💇'],['Maquillaje','💄'],['Belleza y estética','✨'],['Cosmética natural','🌿'],['Ropa y moda','👗'],['Zapatos y carteras','👜'],['Joyería y accesorios','💎'],['Artesanías','🧶'],['Manualidades','✂️'],['Costura y confección','🧵'],['Plantas y flores','🪴'],['Fotografía y video','📸'],['Eventos y fiestas','🎉'],['Regalos y detalles','🎁'],['Diseño gráfico','🎨'],['Tecnología','💻'],['Educación y clases','📚'],['Salud y bienestar','🧘'],['Terapias y masajes','💆'],['Limpieza y hogar','🧼'],['Tienda y ventas','🛍️'],['Ropa de niños','🧸'],['Mascotas','🐾'],['Transporte y delivery','🚚'],['Servicios profesionales','💼'],['Otros','⭐']];
const allCats=()=>{const m=new Map();BUILT.forEach(c=>m.set(norm(c[0]),c));N.cats.forEach(n=>{if(!m.has(norm(n)))m.set(norm(n),[n,'⭐'])});[...N.list,...N.all].forEach(b=>{if(b.cat&&!m.has(norm(b.cat)))m.set(norm(b.cat),[b.cat,'⭐'])});return[...m.values()]};
const emo=c=>(allCats().find(x=>norm(x[0])==norm(c))||['','⭐'])[1];
const GR=[['#ffd1e1','#e0709c'],['#ffe9a8','#e0a030'],['#e4d4ff','#8a6fc7'],['#c9f1e4','#2f9e8f'],['#ffd6c9','#e0664f'],['#cfe3ff','#4a7fd0'],['#ffd9ec','#c2527f']];
const gr=s=>{let h=0;for(const c of String(s))h=(h*31+c.charCodeAt(0))>>>0;return GR[h%GR.length]};
const ini=n=>String(n).split(/\s+/).filter(Boolean).slice(0,2).map(w=>w[0]).join('').toUpperCase();
const lite=(u,w)=>/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(u)&&!/\/upload\/[a-z]_/.test(u)?String(u).replace('/image/upload/','/image/upload/f_auto,q_auto,w_'+(w||600)+'/'):u;
const pmax=b=>(b&&+b.photoMax)||3;
const okU=u=>/^https:\/\/\S+$/i.test(String(u||'').trim());
const WAMSG='Hola 👋, quiero más información de tu negocio. Vengo desde la página SOY GEMA 💎';
const waL=(n,t)=>{let d=String(n||'').replace(/\D/g,'');if(d.length==10)d='1'+d;return d.length>=8?'https://wa.me/'+d+(t?'?text='+encodeURIComponent(t):''):''};
const igL=u=>{u=String(u||'').trim();if(!u)return'';if(/^https?:\/\//i.test(u))return okU(u.replace(/^http:/i,'https:'))?u.replace(/^http:/i,'https:'):'';const h=u.replace(/^@/,'').replace(/[^A-Za-z0-9._]/g,'');return h?'https://instagram.com/'+h:''};
const telL=n=>{const d=String(n||'').replace(/[^\d+]/g,'');return d.length>=7?'tel:'+d:''};
const mailL=m=>/^\S+@\S+\.\S+$/.test(String(m||'').trim())?'mailto:'+String(m).trim():'';
const src=()=>C.admin()?N.all:N.list.concat(OWN.list.filter(o=>!N.list.some(x=>x.id==o.id)));
const ALF2='abcdefghijkmnpqrstuvwxyz23456789',dev=()=>{let d=lsg('sg_dev');if(!d){d=Array.from({length:16},()=>ALF2[rnd(ALF2.length)]).join('');lss('sg_dev',d)}return d};
const rvS=id=>{const a=RV[id]||[],n=a.length,avg=n?a.reduce((t,x)=>t+(+x.stars||0),0)/n:0;return{n,avg,a}};
const starsB=avg=>`<span class="xst5" style="--p:${Math.round(Math.max(0,Math.min(5,avg))/5*100)}%" aria-label="${(+avg).toFixed(1)} de 5">★★★★★</span>`;
const rvLine=id=>{const r=rvS(id);return r.n?`<div class="xrl">${starsB(r.avg)} <b>${r.avg.toFixed(1)}</b> <span>(${r.n})</span></div>`:'<div class="xrl none">☆ Sé la primera en opinar</div>'};
const RF={};let curDet='';
function rvH(b){const r=rvS(b.id),f=RF[b.id]=RF[b.id]||{s:0},mine=(RV[b.id]||[]).some(x=>x.id==b.id+'_'+dev()),adm=C.admin();
 const dist=[5,4,3,2,1].map(k=>{const c=r.a.filter(x=>+x.stars==k).length;return`<div class="xdr"><span>${k}★</span><i><b style="width:${r.n?c/r.n*100:0}%"></b></i><em>${c}</em></div>`}).join('');
 return`<div class="xrv"><h3>⭐ Opiniones</h3>${r.n?`<div class="xsum"><div class="xavg"><b>${r.avg.toFixed(1)}</b>${starsB(r.avg)}<small>${r.n} ${r.n==1?'opinión':'opiniones'}</small></div><div class="xdist">${dist}</div></div>`:'<p class="mu">Aún no hay opiniones. ¡Cuéntanos tu experiencia!</p>'}
 ${mine?'<div class="notice">✅ Ya diste tu opinión sobre este negocio. ¡Gracias!</div>':`<div class="xrf"><b>Tu opinión</b><div class="xstp" role="group" aria-label="Elige de 1 a 5 estrellas">${[1,2,3,4,5].map(k=>`<button type="button" class="${f.s>=k?'on':''}" data-xa="rv-star:${E(b.id)}:${k}" aria-label="${k} ${k==1?'estrella':'estrellas'}">★</button>`).join('')}</div><input id="xrvn" placeholder="Tu nombre (opcional)" maxlength="40" value="${E(C.me()?C.me().name:'')}"><textarea id="xrvt" rows="3" maxlength="500" placeholder="¿Qué tal fue? (opcional)"></textarea><button type="button" class="btn s" data-xa="rv-send:${E(b.id)}">Enviar opinión</button></div>`}
 <div class="xrlst">${r.a.slice(0,30).map(x=>`<div class="xri"><div>${starsB(+x.stars)} <b>${E(x.name||'Anónima')}</b> <small>${E(x.d||'')}</small>${adm?` <button type="button" class="xdel" data-xa="rv-del:${E(x.id)}" aria-label="Borrar opinión">🗑</button>`:''}</div>${x.text?`<p>${E(x.text)}</p>`:''}</div>`).join('')}</div></div>`}
function paintDet(){const b=src().find(x=>x.id==curDet);const m=document.getElementById('xdet');if(!b||!m)return;const bx=m.querySelector('.box'),y=bx?bx.scrollTop:0;m.querySelector('.xin').innerHTML=bcard(b,C.admin()).replace('data-xa="neg-open:','data-x-noop="').replace(/class="xc"/,'class="xc xdetail"').replace('</article>',(Array.isArray(b.photos)&&b.photos.filter(okU).length?`<div class="xgal">${b.photos.filter(okU).map(u=>`<a href="${E(u)}" target="_blank" rel="noopener"><img src="${E(lite(u,500))}" alt="" loading="lazy" decoding="async"></a>`).join('')}</div>`:'')+rvH(b)+'</article>');m.classList.add('on');if(bx)bx.scrollTop=y}
function refreshDet(){const m=document.getElementById('xdet');if(!m||!m.classList.contains('on')||!curDet)return;const a=document.activeElement;if(a&&m.contains(a)&&/^(INPUT|TEXTAREA)$/.test(a.tagName))return;if((($('#xrvt')||{}).value||'').length)return;paintDet()}
function bcard(b,adm){const g=gr(b.name),w=waL(b.wa,WAMSG),ig=igL(b.ig),t=telL(b.tel),m=mailL(b.mail),cv=okU(b.cover),lg=okU(b.logo);
 return`<article class="xc"><div class="xcv" style="background:linear-gradient(135deg,${g[0]},${g[1]})" data-xa="neg-open:${E(b.id)}">${cv?`<img src="${E(lite(b.cover,640))}" alt="" loading="lazy" decoding="async">`:`<span class="xpat">${(emo(b.cat)+' ').repeat(40)}</span><span class="xbig">${emo(b.cat)}</span>`}<span class="xtag">${E(b.cat)}</span>${b.ok===false?'<span class="xnw pend">⏳ Por aprobar</span>':b.feat?'<span class="xnw feat">⭐ Destacado</span>':(Date.now()-(b.ts||0)<14*864e5?'<span class="xnw">¡Nuevo!</span>':'')}</div>
 <div class="xb"><span class="xlg" style="background:linear-gradient(135deg,${g[1]},${g[0]})">${lg?`<img src="${E(b.logo)}" alt="" loading="lazy">`:E(ini(b.name))}</span><h3>${E(b.name)}</h3>${rvLine(b.id)}<p>${E(b.desc||'')}</p>${b.feat&&b.promo?`<div class="xpromo">🎁 ${E(b.promo)}</div>`:''}<div class="xmt">📍 ${E(b.addr||'Sin dirección')}</div>
 <div class="xac">${w?`<a class="xwa" data-xct="${E(b.id)}|wa" href="${E(w)}" target="_blank" rel="noopener">💬 WhatsApp</a>`:''}${ig?`<a class="xig" data-xct="${E(b.id)}|ig" href="${E(ig)}" target="_blank" rel="noopener">📷 Instagram</a>`:''}${t?`<a class="xic" data-xct="${E(b.id)}|tel" href="${E(t)}" title="Llamar">📞</a>`:''}${m?`<a class="xic" data-xct="${E(b.id)}|mail" href="${E(m)}" title="Correo">✉️</a>`:''}</div>
 ${adm&&b.more?`<div class="notice xmore">📸 Pide más de ${pmax(b)} fotos. <button type="button" class="btn s" data-xa="neg-pmore:${E(b.id)}">➕ Ampliar a ${pmax(b)+3}</button> <button type="button" class="btn o s" data-xa="neg-pnomore:${E(b.id)}">No ampliar</button></div>`:''}${b.uid&&C.me()&&b.uid==C.me().id?`<div class="xadm"><button type="button" class="btn o s" data-xa="neg-edit:${E(b.id)}">✏️ Editar mi negocio</button></div>`:''}${adm?`<div class="xadm">${b.ok===false?`<button type="button" class="btn s" data-xa="neg-ok:${E(b.id)}">✅ Aprobar</button>`:''}<button type="button" class="btn o s" data-xa="neg-edit:${E(b.id)}">✏️ Editar</button><button type="button" class="btn x s" data-xa="neg-del:${E(b.id)}">🗑 Borrar</button></div>`:''}</div></article>`}
function negFill(){const adm=C.admin(),all=src(),s=N.q.trim().toLowerCase(),l=all.filter(b=>(!N.cat||norm(b.cat)==norm(N.cat))&&(!s||(b.name+' '+(b.desc||'')+' '+b.cat+' '+(b.addr||'')).toLowerCase().includes(s))),cnt={};all.forEach(b=>cnt[norm(b.cat)]=(cnt[norm(b.cat)]||0)+1);
 const cats=allCats();
 $$('[data-ncats]').forEach(e=>{e.className='xcats'+(N.expanded?' wrapd':'');e.setAttribute('data-ncats','');e.innerHTML=`<button type="button" class="chip ${N.cat?'':'on'}" data-xa="neg-cat:">⭐ Todas <small>${all.length}</small></button>`+cats.filter(c=>N.expanded||cnt[norm(c[0])]||norm(c[0])==norm(N.cat)).map(c=>`<button type="button" class="chip ${norm(N.cat)==norm(c[0])?'on':''}" data-xa="neg-cat:${E(c[0])}">${c[1]} ${E(c[0])}${cnt[norm(c[0])]?` <small>${cnt[norm(c[0])]}</small>`:''}</button>`).join('')});
 $$('[data-ntools]').forEach(e=>e.innerHTML=`<span><b>${l.length}</b> ${l.length==1?'negocio':'negocios'}${N.cat?' en <b>'+E(N.cat)+'</b>':''}${N.q?' para «'+E(N.q)+'»':''}</span><span>${N.q||N.cat?'<button type="button" data-xa="neg-clr">Limpiar</button> ':''}${adm?'<button type="button" data-xa="neg-cats">⚙️ Categorías</button> ':''}<button type="button" data-xa="neg-more">${N.expanded?'Ver menos ▴':'Ver todas las categorías ('+cats.length+') ▾'}</button></span>`);
 $$('[data-nfeat]').forEach(e=>{const f=N.list.filter(b=>b.feat).sort((a,c)=>(c.featTs||0)-(a.featTs||0));e.innerHTML=f.length?`<h3 class="xfh">⭐ Menciones especiales</h3><div class="xfs">${f.map(b=>{const g=gr(b.name),r=rvS(b.id);return`<button type="button" class="xfc" data-xa="neg-open:${E(b.id)}"><span class="xfi" style="background:linear-gradient(135deg,${g[0]},${g[1]})">${okU(b.cover)?`<img src="${E(lite(b.cover,420))}" alt="" loading="lazy" decoding="async">`:`<span>${emo(b.cat)}</span>`}</span><b>${E(b.name)}</b>${r.n?`<span class="xrl">${starsB(r.avg)} <small>${r.avg.toFixed(1)}</small></span>`:''}<em>${E(b.promo||b.desc||'')}</em></button>`}).join('')}</div>`:''});
 $$('[data-ngrid]').forEach(e=>e.innerHTML=l.length?l.map(b=>bcard(b,adm)).join(''):`<div class="xempty"><b>${all.length?'No encontramos negocios así':'Aún no hay negocios'}</b>¿Tienes uno? <a href="#" data-xa="neg-add" style="font-weight:700">Agrégalo aquí</a> y aparecerá para todas.</div>`);
 $$('[data-nstat]').forEach(e=>e.textContent=e.dataset.nstat=='n'?(N.list.length+' '+(N.list.length==1?'negocio':'negocios')):(cats.length+' categorías'));
 $$('[data-nteaser]').forEach(e=>e.innerHTML=N.list.slice(0,4).map(b=>{const g=gr(b.name);return`<span class="xmini" style="background:linear-gradient(135deg,${g[1]},${g[0]})" title="${E(b.name)}">${okU(b.logo)?`<img src="${E(b.logo)}" alt="">`:E(ini(b.name))}</span>`}).join(''))}
function dirH(){return`<section class="xhero"><div class="xdeco">💅🎈<br>🍰🪴</div><h2>Emprendimiento</h2><p>Mujeres que brillan con su negocio. Descubre, apoya y contacta directamente a emprendedoras como tú.</p><button type="button" class="btn" data-xa="neg-add">➕ Agregar mi negocio</button> <button type="button" class="btn o" data-xa="help-open">❓ Ayuda</button><span class="xst"><span data-nstat="n"></span><span data-nstat="c"></span></span></section>
 <div data-nfeat></div>
 <div class="xsb">🔍<input data-xi="neg|q" value="${E(N.q)}" placeholder="Busca un negocio o servicio…" autocomplete="off"></div>
 <div class="xcats" data-ncats></div><div class="xtools" data-ntools></div><div class="xgrid" data-ngrid></div>
 <div class="xcta"><h3>¿Tienes un negocio? Súmalo gratis ✨</h3><p>Crea tu cuenta gratis e instala la app. Sube tu foto, tu logo y tus datos de contacto en un minuto, y te avisamos cuando alguien vea tu negocio.</p><button type="button" class="btn" data-xa="neg-add">➕ Agregar mi negocio</button></div>`}
function negAdminH(){const pend=N.all.filter(b=>b.ok===false).length,auto=!!C.S().cfg.negAuto;
 return`${claimsH()}<div class="card"><h3>Cómo se publican los negocios nuevos</h3><label class="chk"><input type="checkbox" data-xi="neg|auto" ${auto?'checked':''}> Publicar al instante (sin que yo los revise)</label><p class="mu">${auto?'Ahora mismo cualquier negocio nuevo aparece enseguida para todas.':'Ahora mismo los negocios nuevos quedan <b>por aprobar</b>: tú los revisas y los apruebas. Es lo más seguro.'}</p>
 <p><b>${pend}</b> por aprobar · <b>${N.all.length-pend}</b> publicados</p><div class="row"><button type="button" class="btn o s" data-xa="neg-xl">Descargar Excel</button></div><p class="mu">Solo la administración puede editar o borrar negocios. Quien lo agrega no puede cambiarlo después.</p></div>
 <div class="card"><h3>🔗 Link para que las emprendedoras agreguen su negocio</h3><p class="mu">Quien lo abra llega directo al formulario, sin buscar nada. Compártelo por WhatsApp o ponlo en tu perfil.</p><input readonly id="xlink" value="${E(negLink())}"><div class="row" style="margin-top:8px"><button type="button" class="btn s" data-xa="lk-copy">📋 Copiar link</button><a class="btn o s" target="_blank" rel="noopener" href="https://wa.me/?text=${encodeURIComponent('Agrega tu negocio gratis en SOY GEMA: '+negLink())}">💬 Compartir por WhatsApp</a></div></div><div class="xwrap">${dirH()}</div>`}
const negLink=()=>location.origin+location.pathname.replace(/index\.html$/,'')+'#negocio';
/* Ventana pública */
function ensureModal(id){let m=document.getElementById(id);if(!m){m=document.createElement('div');m.id=id;m.className='modal';m.innerHTML='<div class="box xbox"><button class="close" data-c>&times;</button><div class="xin"></div></div>';document.body.appendChild(m)}return m}
function openNeg(){const m=ensureModal('xneg');m.querySelector('.xin').innerHTML=`<div class="xwrap">${dirH()}</div>`;m.classList.add('on');negFill()}
function openDetail(id){const b=src().find(x=>x.id==id);if(!b)return;ensureModal('xdet');curDet=id;paintDet();track(id,'view')}
let tmp={cover:'',logo:'',photos:[],up:0};
function negStart(){if(C.admin()){negForm();return}
 if(!C.me()){gate('🔐 Primero crea tu cuenta','Para subir tu negocio necesitas una cuenta gratis de SOY GEMA. Así solo tú puedes editarlo y te avisamos cuando alguien toque tu WhatsApp o tu Instagram.','Entrar o crear cuenta','gate-login');return}
 if(!isStd()&&!lsg('sg_inst')){gate('📲 Instala la app','Para subir tu negocio, instala la app de SOY GEMA en tu teléfono: es gratis, no ocupa casi espacio y así te llegan los avisos de quién ve tu negocio.','Instalar la app','gate-inst');return}
 negForm()}
function gate(t,m,b,a){const d=ensureModal('xgate');d.querySelector('.xin').innerHTML=`<div class="xgt2"><h2>${t}</h2><p>${m}</p><div class="row"><button type="button" class="btn" data-xa="${a}">${b}</button>${a=='gate-inst'?'<button type="button" class="btn o" data-xa="gate-done">Ya la instalé</button>':''}<button type="button" class="btn o" data-xa="help-open">❓ Ayuda</button><button type="button" class="xlnk" data-xa="gate-no">Ahora no</button></div></div>`;d.classList.add('on')}
function negForm(id){ownerSub();const b=id?src().find(x=>x.id==id):null,e=!!b,adm=C.admin();tmp={cover:e?b.cover||'':'',logo:e?b.logo||'':'',photos:e&&Array.isArray(b.photos)?b.photos.filter(okU).slice(0,2):[],up:0,max:e?pmax(b):3};
 const cs=allCats(),m=ensureModal('xform'),opt=cs.map(c=>`<option ${b&&norm(b.cat)==norm(c[0])?'selected':''}>${E(c[0])}</option>`).join('')+'<option value="__new">➕ Otra categoría (no está en la lista)…</option>';
 m.querySelector('.xin').innerHTML=`<div class="xform" data-xedit="${E(id||'')}"><h2 style="margin:0 0 4px">${e?'Editar negocio':'Agrega tu negocio'}</h2><p class="mu" style="margin:0">${e?(adm?'Cambios como administradora.':'Edita tu negocio y guarda los cambios.'):'Gratis para todas las socias.'+(C.S().cfg.negAuto?' Aparecerá para todas al instante.':' La administración lo revisa y lo publica pronto.')}</p>
 <label>Foto de tu emprendimiento</label><div class="xpick"><span class="xpv" id="xpvC">${tmp.cover?`<img src="${E(tmp.cover)}" alt="">`:'📷'}</span><div><label class="btn s o" for="xfC">📷 Elegir foto</label><input type="file" accept="image/*" id="xfC" data-xf="cover" hidden>${tmp.cover&&e?'<button type="button" class="btn s o" data-xa="neg-rm:cover" style="margin-left:6px">Quitar</button>':''}<div class="mu" style="font-size:.8rem;margin-top:4px">Una foto de tus productos o tu local.</div></div></div>
 <div id="xgalw">${galH(e)}</div>
 <label>Logo (opcional)</label><div class="xpick lgo"><span class="xpv" id="xpvL">${tmp.logo?`<img src="${E(tmp.logo)}" alt="">`:'🔰'}</span><div><label class="btn s o" for="xfL">🔰 Elegir logo</label><input type="file" accept="image/*" id="xfL" data-xf="logo" hidden>${tmp.logo&&e?'<button type="button" class="btn s o" data-xa="neg-rm:logo" style="margin-left:6px">Quitar</button>':''}</div></div>
 <label>Nombre del negocio *</label><input id="xn" maxlength="60" value="${E(b&&b.name)}" placeholder="Ej.: Detalles by Karla">
 <label>Categoría *</label><select id="xc">${opt}</select><input id="xcn" maxlength="30" placeholder="Escribe tu categoría (quedará disponible para otras)" style="display:none;margin-top:8px">
 <label>¿Qué ofreces? (breve)</label><textarea id="xd" rows="3" maxlength="400" placeholder="Cuéntanos en pocas palabras">${E(b&&b.desc)}</textarea>
 <div class="g2"><div><label>WhatsApp *</label><input id="xw" type="tel" maxlength="20" value="${E(b&&b.wa)}" placeholder="809 555 0000"></div><div><label>Teléfono</label><input id="xt" type="tel" maxlength="20" value="${E(b&&b.tel)}" placeholder="809 555 0000"></div>
 <div><label>Correo</label><input id="xm" type="email" maxlength="80" value="${E(b&&b.mail)}" placeholder="tu@correo.com"></div><div><label>Instagram (usuario o link)</label><input id="xi" maxlength="100" value="${E(b&&b.ig)}" placeholder="@tunegocio"></div></div>
 <label>Dirección o zona</label><input id="xa" maxlength="120" value="${E(b&&b.addr)}" placeholder="Calle, sector, ciudad">
 <input id="xhp" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-5000px;opacity:0;height:0;width:0" placeholder="no llenar">
 ${e?'':'<div class="notice">📢 Lo que escribas será <b>público</b> para que te puedan contactar. Solo la administración puede cambiar o quitar un negocio.</div>'}
 <div class="row" style="margin-top:14px"><button type="button" class="btn" data-xa="neg-save" style="flex:1">${e?'Guardar cambios':'✅ Enviar mi negocio'}</button></div></div>`;
 m.classList.add('on');$('#xc').onchange=ev=>{$('#xcn').style.display=ev.target.value=='__new'?'block':'none'}}
function galH(e){const left=tmp.max-1-tmp.photos.length,adm=C.admin();
 return`<label>Más fotos <span class="mu">(${tmp.photos.length} de ${tmp.max-1} · en total ${tmp.max} con la principal)</span></label><div class="xgp">${tmp.photos.map((u,i)=>`<span class="xgt"><img src="${E(lite(u,160))}" alt=""><button type="button" data-xa="neg-gr:${i}" aria-label="Quitar foto">✕</button></span>`).join('')}${left>0?`<label class="xgadd" for="xfG">➕<small>Agregar</small></label><input type="file" accept="image/*" id="xfG" data-xf="gal" hidden>`:''}</div>`+(left>0?'':`<div class="notice">Llegaste a las <b>${tmp.max} fotos</b> incluidas. Para publicar más, la administración debe autorizarlo y <b>puede tener un costo</b>.${e&&!adm?'':`<label class="xchk"><input type="checkbox" id="xmore" style="width:auto;margin:0 8px 0 0">Quiero pedir más fotos a la administración</label>`}</div>`)}
async function negSave(){const f=$('#xform .xform');if(!f)return;if(tmp.up)return alert('Espera a que termine de subirse la imagen.');if($('#xhp').value)return closeForm();
 const id=f.dataset.xedit,adm=C.admin(),v=x=>$('#'+x).value.trim();let cat=v('xc');if(cat=='__new')cat=v('xcn');
 if(v('xn').length<2||!cat||v('xw').replace(/\D/g,'').length<7)return alert('Completa el nombre, la categoría y un WhatsApp válido.');
 if(cat.length<2||cat.length>30)return alert('La categoría debe tener entre 2 y 30 letras.');
 if(!adm&&!C.me())return alert('Primero inicia sesión.');
 if(!id&&!adm){let ts=[];try{ts=JSON.parse(localStorage.getItem('sg_negts')||'[]').filter(t=>Date.now()-t<864e5)}catch(x){}if(ts.length>=3)return alert('Ya enviaste varios negocios hoy desde este teléfono. Intenta mañana o escribe a la administración.')}
 const d={name:v('xn').slice(0,60),cat,desc:v('xd').slice(0,400),wa:v('xw').slice(0,20),tel:v('xt').slice(0,20),mail:v('xm').slice(0,80),ig:v('xi').slice(0,100),addr:v('xa').slice(0,120),cover:tmp.cover||'',logo:tmp.logo||'',photos:tmp.photos.filter(okU).slice(0,tmp.max-1)};
 if(!id&&!adm&&$('#xmore')&&$('#xmore').checked)d.more=true;
 if(d.ig&&!igL(d.ig))return alert('Revisa el Instagram: escribe tu usuario (@tunegocio) o el link completo.');
 const btn=$('#xform [data-xa="neg-save"]');if(btn)btn.disabled=true;
 try{
  if(!allCats().some(c=>norm(c[0])==norm(cat)))await setDoc(dc('negcats',norm(cat).slice(0,40)),{name:cat}).catch(()=>{});
  if(id){await updateDoc(dc('negocios',id),d);C.toast('✓ Cambios guardados')}
  else{const ok=adm||!!C.S().cfg.negAuto,rec={...d,ok,ts:Date.now()};if(!adm)rec.uid=C.me().id;await addDoc(col('negocios'),rec);if(!adm){try{const ts=JSON.parse(localStorage.getItem('sg_negts')||'[]');ts.push(Date.now());localStorage.setItem('sg_negts',JSON.stringify(ts))}catch(x){}}
   alert((ok?'🎉 ¡Listo! Tu negocio ya está publicado.':'🎉 ¡Gracias! Recibimos tu negocio. La administración lo revisará y lo publicará pronto.')+(d.more?' Si la administración aprueba más fotos, te escribirá por WhatsApp.':''));if(!adm){try{window.sgPush&&window.sgPush('admin',{title:'🛍️ Negocio nuevo',body:'Una emprendedora agregó su negocio.'})}catch(z){}setTimeout(()=>askAvisos(true),600)}}
  closeForm()}catch(x){if(btn)btn.disabled=false;alert('No se pudo guardar: '+(x.code||x.message))}}
const closeForm=()=>{const m=document.getElementById('xform');if(m)m.classList.remove('on')};
function catsMgr(){const m=ensureModal('xcat'),custom=N.cats;m.querySelector('.xin').innerHTML=`<h2 style="margin:0">Categorías</h2><p class="mu">Las de la lista base no se pueden quitar. Las que escribieron las emprendedoras sí: quitarlas no borra los negocios.</p>${allCats().map(c=>{const isC=custom.some(n=>norm(n)==norm(c[0])),n=src().filter(b=>norm(b.cat)==norm(c[0])).length;return`<div class="item row"><span>${c[1]}</span><b style="flex:1">${E(c[0])}</b><span class="mu">${n} negocios</span>${isC?`<button type="button" class="btn x s" data-xa="neg-delcat:${E(norm(c[0]).slice(0,40))}">Quitar</button>`:''}</div>`}).join('')}`;m.classList.add('on')}

/* ====================================================================
   ACCIONES (un solo lugar para clics, escritura y cambios)
   ==================================================================== */
document.addEventListener('click',async e=>{const t=e.target.closest('[data-xa]');if(!t)return;const[k,...r]=t.dataset.xa.split(':'),v=r.join(':');
 if(t.tagName=='A')e.preventDefault();
 try{
  if(k=='neg-open'){if(v)openDetail(v);return}
  if(k=='neg-cat'){N.cat=v;negFill();return}if(k=='neg-clr'){N.q='';N.cat='';$$('[data-xi="neg|q"]').forEach(i=>i.value='');negFill();return}if(k=='neg-more'){N.expanded=!N.expanded;negFill();return}
  if(k=='neg-add'){$('#xdet')&&$('#xdet').classList.remove('on');negStart();return}
  if(k=='neg-view'){openNeg();return}
  if(k=='neg-save')return negSave();
  if(k=='neg-rm'){tmp[v]='';const p=$(v=='cover'?'#xpvC':'#xpvL');if(p)p.innerHTML=v=='cover'?'📷':'🔰';t.remove();return}
  if(k=='ins-go')return insGo();if(k=='ins-no')return insNo();if(k=='ins-done'){lss('sg_inst','1');closeIns();return}if(k=='ins-open'){openIns();return}
  if(k=='av-go')return avGo();if(k=='av-no'){sss('sg_avd','1');lss('sg_avdt',String(Date.now()));$('#xav')&&$('#xav').remove();return}if(k=='avisos'){askAvisos(true);return}
  if(k=='av-go2'){askAvisos(true);return}
  if(['cl-ok','cl-no','hp-reset','hp-del','ml-send','ml-copy','ml-noimg'].includes(k)&&!C.admin())return;
  if(k=='st-pdf')return stPdf();
  if(['st-edit','st-save','st-f','st-tpl','st-close'].includes(k)&&!C.admin())return;
  if(k=='st-edit')return storyEdit();
  if(k=='st-save')return stSave();
  if(k=='st-f')return stFmt(v);
  if(k=='st-tpl'){const ed=$('#xsted');if(ed&&!ed.textContent.trim())ed.innerHTML=STTPL;return}
  if(k=='st-close'){$('#xstory')&&$('#xstory').classList.remove('on');return}
  if(k=='help-open'){helpMenu();return}
  if(k=='help-ins'){$('#xaid')&&$('#xaid').classList.remove('on');openIns();return}
  if(k=='help-av'){$('#xaid')&&$('#xaid').classList.remove('on');if(canN()&&Notification.permission=='default')askAvisos(true);else C.toast(canN()&&Notification.permission=='granted'?'✓ Ya tienes los avisos activados':'Actívalos en los ajustes del navegador');return}
  if(k=='help-pw'){$('#xaid')&&$('#xaid').classList.remove('on');helpForm();return}
  if(k=='fg-send'){const u=($('#xfu').value||'').trim().toLowerCase();if(!u)return alert('Escribe tu usuario.');const r=await pushPost({act:'forgot',user:u});
   if(r&&r.ok)alert('Si ese usuario existe y tiene correo, te enviamos un enlace. Revisa tu bandeja (y la carpeta de spam). Vale 1 hora.');else alert('La recuperación por correo todavía no está activada. Usa la opción 2 y la administración te ayuda.');return}
  if(k=='rs-go'){const pw=($('#xrp').value||'').trim();if(!/^\d{4,6}$/.test(pw))return alert('La clave debe tener de 4 a 6 números.');const r=await pushPost({act:'reset2',code:v,pw});
   if(r&&r.ok){try{history.replaceState(null,'',location.pathname)}catch(z){}$('#xreset').querySelector('.xin').innerHTML='<div class="xgt2"><h2>✅ Clave cambiada</h2><p>Tu usuario es <b>'+E(r.user)+'</b>. Ya puedes entrar con tu clave nueva.</p><button type="button" class="btn" data-xa="rs-ok">Entrar</button></div>'}else alert(r&&r.error=='expired'?'Este enlace ya venció o ya se usó. Pide uno nuevo.':'No se pudo cambiar la clave. Pide un enlace nuevo.');return}
  if(k=='rs-ok'){$('#xreset')&&$('#xreset').classList.remove('on');C.login();return}
  if(k=='gate-no'){$('#xgate')&&$('#xgate').classList.remove('on');return}
  if(k=='gate-login'){$('#xgate')&&$('#xgate').classList.remove('on');$('#xneg')&&$('#xneg').classList.remove('on');C.login();return}
  if(k=='gate-inst'){$('#xgate')&&$('#xgate').classList.remove('on');openIns();return}
  if(k=='gate-done'){lss('sg_inst','1');$('#xgate')&&$('#xgate').classList.remove('on');negStart();return}
  if(k=='ow-claim'){const sel=$('#xclm');if(!sel||!sel.value)return alert('Elige tu negocio en la lista.');const b=N.list.find(x=>x.id==sel.value);if(!b||!C.me())return;try{await setDoc(dc('claims',b.id+'_'+C.me().id),{nid:b.id,uid:C.me().id,bname:b.name.slice(0,60),who:String(C.me().name||'').slice(0,60),ts:Date.now()});C.toast('✓ Solicitud enviada. La administración la revisará.');try{window.sgPush&&window.sgPush('admin',{title:'🙋 Reclamo de negocio',body:'Una socia pide que su negocio quede a su nombre.'})}catch(z){}}catch(x){alert('No se pudo enviar: '+(x.code||x.message))}return}
  if(k=='cl-ok'){const c=CLM.find(x=>x.id==v);if(!c)return;await updateDoc(dc('negocios',c.nid),{uid:c.uid});await deleteDoc(dc('claims',v));C.toast('✓ Negocio asignado');try{window.sgPush&&window.sgPush('user',{to:c.uid,title:'✅ Tu negocio ya es tuyo',body:'Ya puedes editarlo y recibir avisos de visitas.',url:'./'})}catch(z){}return}
  if(k=='cl-no'){await deleteDoc(dc('claims',v));return}
  if(k=='hp-send'){const n=($('#xhn').value||'').trim(),c=($('#xhc').value||'').trim();if(!n||!c)return alert('Escribe tu nombre y tu WhatsApp o correo.');try{await addDoc(col('helps'),{name:n.slice(0,60),contact:c.slice(0,80),user:(($('#xhu').value||'').trim().toLowerCase()).slice(0,30),ts:Date.now()});try{window.sgPush&&window.sgPush('admin',{title:'🆘 Ayuda con la clave',body:n+' pide ayuda para entrar.'})}catch(z){}$('#xhelp').querySelector('.xin').innerHTML='<div class="xgt2"><h2>✅ Recibimos tu solicitud</h2><p>La administración te escribirá por WhatsApp con tu nueva clave. Si pusiste un correo, también te llegará allí.</p><button type="button" class="btn" data-xa="hp-close">Listo</button></div>'}catch(x){alert('No se pudo enviar: '+(x.code||x.message))}return}
  if(k=='hp-close'){$('#xhelp')&&$('#xhelp').classList.remove('on');return}
  if(k=='hp-del'){if(confirm('¿Quitar esta solicitud?'))await deleteDoc(dc('helps',v));return}
  if(k=='hp-reset'){const h=HLP.find(x=>x.id==v);if(!h)return;const def=h.user||'',user=(prompt('Usuario de '+h.name+' (si no lo recuerda, búscalo en Socias):',def)||'').trim().toLowerCase();if(!user)return;const pw=String(1000+rnd(9000));
   C.toast('Cambiando la clave…');const r=await pushPost({act:'resetpw',user,pw,email:/@/.test(h.contact)||true});
   if(!r||r.error){const e=r&&r.error;alert(e=='nosa'?'Falta activar la llave de Firebase en Netlify (variable FIREBASE_SA). Mira SETUP.md, sección 16.':e=='nouser'?'No existe una cuenta con el usuario «'+user+'». Revísalo en Socias.':'No se pudo cambiar la clave. Revisa que la función de avisos esté publicada.');return}
   const msg='Hola '+h.name.split(' ')[0]+' 💎 Tu nueva clave de SOY GEMA es: '+pw+'\nTu usuario: '+user+'\nEntra y úsala.',ph=String(h.contact).replace(/\D/g,'');
   await updateDoc(dc('helps',v),{done:true,doneTs:Date.now()}).catch(()=>{});C.toast('✓ Clave cambiada'+(r.mailed?' y enviada al correo':''));
   const l=(ph.length>=7?waL(ph):'https://wa.me/')+(ph.length>=7?'?text=':'?text=')+encodeURIComponent(msg);window.open(l,'_blank','noopener');return}
  if(k=='ml-send')return mlSend();
  if(k=='ml-noimg'){ML.img='';C.redraw();return}
  if(k=='ml-copy'){try{await navigator.clipboard.writeText(mlList().join(', '));C.toast('✓ Correos copiados')}catch(x){alert(mlList().join(', '))}return}
  if(k=='ad-close'){adClose();return}
  if(k=='ad-go'){adGo(v);return}
  if(k=='rv-star'){const id=r[0],n=+r[1];RF[id]=RF[id]||{s:0};RF[id].s=n;$$('.xstp button').forEach((x,i)=>x.classList.toggle('on',i<n));return}
  if(k=='rv-send'){const id=r[0],f=RF[id]||{s:0};if(!f.s)return alert('Toca las estrellas para elegir de 1 a 5.');if(Date.now()-(window.__lastRv||0)<8000)return alert('Espera unos segundos antes de enviar otra opinión.');
   const nm=(($('#xrvn')||{}).value||'').trim().slice(0,40),tx=(($('#xrvt')||{}).value||'').trim().slice(0,500);
   try{await setDoc(dc('reviews',id+'_'+dev()),{nid:id,stars:f.s,name:nm,text:tx,d:todayISO(),ts:Date.now()})}catch(x){return alert(x.code=='permission-denied'?'Ya diste tu opinión sobre este negocio desde este teléfono, o el negocio ya no existe.':'No se pudo enviar. Revisa tu conexión e inténtalo otra vez.')}
   window.__lastRv=Date.now();RF[id]={s:0};C.toast('✓ ¡Gracias por tu opinión!');paintDet();return}
  if(!C.admin())return;
  if(k=='rv-del'){if(!confirm('¿Borrar esta opinión? No se puede deshacer.'))return;await deleteDoc(dc('reviews',v));C.toast('Opinión borrada');return}
  if(k=='pr-send')return prSend();
  if(k=='ad-save')return adSave();
  if(k=='ad-new'){ADD=adNew();C.redraw();return}
  if(k=='ad-noimg'){ADD.img='';C.redraw();return}
  if(k=='ad-edit'){const a=ADA.find(x=>x.id==v);if(!a)return;ADD={...adNew(),...a,places:(a.places&&a.places.length?a.places.slice():['all'])};C.redraw();setTimeout(()=>{const f=$('#xat');f&&f.scrollIntoView({block:'center'})},60);return}
  if(k=='ad-toggle'){const a=ADA.find(x=>x.id==v);if(a)await updateDoc(dc('ads',v),{active:!a.active});return}
  if(k=='ad-del'){if(!confirm('¿Borrar este anuncio?'))return;await deleteDoc(dc('ads',v));if(ADD.id==v)ADD=adNew();return}
  if(k=='ad-prev'){adClose();adShow({...ADD,id:''},true);return}
  if(k=='ad-fromneg'){const b=N.all.find(x=>x.id==v);if(!b)return;ADD={...adNew(),nid:v,title:'⭐ '+b.name,body:b.promo||'',btn:'Ver negocio',kind:'both',trig:'time',delay:30,places:['all']};C.redraw();setTimeout(()=>{const f=$('#xat');f&&f.scrollIntoView({block:'center'})},60);return}
  if(k=='band-go'){return}
  if(k=='pr-feat'||k=='pr-featpush'){const id=v,b=N.all.find(x=>x.id==id);if(!b)return;const tx=(FP[id]!=null?FP[id]:(b.promo||'')).trim().slice(0,120);await updateDoc(dc('negocios',id),{feat:true,promo:tx,featTs:Date.now()});delete FP[id];
   if(k=='pr-featpush'){if(!confirm('Se destacará «'+b.name+'» y se enviará un aviso a todas las personas que activaron las notificaciones. ¿Continuar?'))return;await prPush('⭐ '+b.name,tx||'Mira este negocio de nuestra comunidad 🌸','./#n='+id)}else C.toast('✓ Mención especial guardada');return}
  if(k=='pr-unfeat'){await updateDoc(dc('negocios',v),{feat:false});C.toast('Mención quitada');return}
  if(k=='pr-dev'){loadDev();return}
  if(k=='pr-devdel'){if(!confirm('¿Quitar este dispositivo de la lista? Dejará de recibir avisos hasta que vuelva a activarlos.'))return;const r2=await pushPost({act:'del',id:v});if(r2&&r2.ok){DV.items=DV.items.filter(x=>x.id!=v);DV.total=DV.items.length;C.redraw()}else alert('No se pudo quitar.');return}
  if(k=='lk-copy'){const l=negLink();try{await navigator.clipboard.writeText(l)}catch(x){const i=$('#xlink');i&&i.select();document.execCommand&&document.execCommand('copy')}C.toast('✓ Link copiado');return}
  if(k=='vp-pub'){const v=VP.find(x=>x.id==r[0]),e=($('#vpe-'+r[0])||{}).value;if(!v)return;if(!e)return alert('Elige primero la emoción donde se publicará.');const b=writeBatch(db);b.set(dc('voices',v.id),{type:v.type,name:v.name,text:v.text,d:v.d,ts:v.ts,emo:e});b.delete(dc('vpend',v.id));await b.commit();C.toast('✓ Publicado en Voces');return}
  if(k=='vp-del'){if(!confirm('¿Descartar este mensaje? No se puede deshacer.'))return;await deleteDoc(dc('vpend',v));return}
  if(k=='neg-edit'){$('#xdet')&&$('#xdet').classList.remove('on');negForm(v);return}
  if(k=='neg-gr'){tmp.photos.splice(+v,1);const w=$('#xgalw');if(w)w.innerHTML=galH(!!$('#xform .xform').dataset.xedit);return}
  if(k=='neg-pmore'){const b=src().find(x=>x.id==v);if(!b)return;if(!confirm('Ampliar a '+(pmax(b)+3)+' fotos. Recuerda que esto puede tener un costo para ella o para ti (almacenamiento). ¿Continuar?'))return;await updateDoc(dc('negocios',v),{photoMax:pmax(b)+3,more:false});C.toast('✓ Ampliado a '+(pmax(b)+3)+' fotos. Edita el negocio para agregarlas.');return}
  if(k=='neg-pnomore'){await updateDoc(dc('negocios',v),{more:false});C.toast('Solicitud cerrada');return}
  if(k=='neg-ok'){await updateDoc(dc('negocios',v),{ok:true});const b=N.all.find(x=>x.id==v);if(b&&b.mail)autoMail('negok',{to:b.mail,name:b.name,event:b.name});C.toast('✓ Negocio publicado');return}
  if(k=='neg-del'){if(!confirm('¿Borrar este negocio? No se puede deshacer.'))return;await deleteDoc(dc('negocios',v));$('#xdet')&&$('#xdet').classList.remove('on');C.toast('Negocio borrado');return}
  if(k=='neg-cats'){catsMgr();return}
  if(k=='neg-delcat'){if(!confirm('¿Quitar esta categoría de la lista?'))return;await deleteDoc(dc('negcats',v));catsMgr();return}
  if(k=='neg-xl'){await C.dlSheets([['Negocios',N.all.map(b=>({'Negocio':b.name,'Categoría':b.cat,'Estado':b.ok===false?'Por aprobar':'Publicado','Descripción':b.desc||'','WhatsApp':b.wa||'','Teléfono':b.tel||'','Correo':b.mail||'','Instagram':b.ig||'','Dirección':b.addr||'','Foto':b.cover||'','Logo':b.logo||'','Agregado':b.ts?new Date(b.ts).toLocaleDateString('es'):''}))]],'Negocios-SOY-GEMA-'+new Date().toISOString().slice(0,10));return}
  if(k.startsWith('tb-'))return tbAct(k,v);
  if(k=='rec-save'){if(await saveRec(v)){C.toast('✓ Configuración guardada');C.redraw()}return}
  if(k=='rec-gen'){const w=recW(v);if(!w.on){w.on=true}if(!w.from)return alert('Elige la fecha desde la cual estará disponible el reconocimiento.');
   const n=people(v).filter(p=>!w.excl.includes(p.pk)).length;if(!n)return alert('No hay personas para generar.');if(!confirm('Se generarán '+n+' reconocimientos para este evento. Lo que ya existe no se borra. ¿Continuar?'))return;
   if(!await saveRec(v))return;const got=await waitFor(()=>R['salt-'+v]);if(!got)return alert('Espera un momento y vuelve a pulsar «Generar ahora».');await genRec(v);C.redraw();return}
  if(k=='att-add'){const a=attW(v);if(!a.name.trim())return alert('Escribe el nombre completo.');await addDoc(col('attendees'),{ev:v,name:a.name.trim(),ced:a.ced.trim(),tel:a.tel.trim(),code:rcode('ASI-',5),ts:Date.now()});AX[v]={name:'',ced:'',tel:''};C.toast('✓ Asistente agregado');return}
  if(k=='att-del'){if(!confirm('¿Quitar a este asistente?'))return;await deleteDoc(dc('attendees',v));return}
 }catch(x){console.error(x);alert('No se pudo completar la acción: '+(x.code||x.message))}});
const waitFor=async f=>{for(let i=0;i<20;i++){if(f())return true;await new Promise(r=>setTimeout(r,250))}return false};
document.addEventListener('input',e=>{const t=e.target,d=t.dataset&&t.dataset.xi;if(!d)return;const[a,b,c]=d.split('|');
 if(a=='pd'){PD[b]=t.value;return}if(a=='fp'){FP[b]=t.value;return}
 if(a=='ml'){ML[b]=t.value;if(b=='aud')C.keepScroll(()=>C.redraw());return}
 if(a=='ad'&&t.tagName!='SELECT'&&t.type!='date'){ADD[b]=t.value;return}
 if(a=='neg'&&b=='q'){N.q=t.value;negFill();return}
 if(a=='att'){attW(b)[c]=t.value;return}
 if(a=='tb'&&(b=='prize'||b=='secs')){T[b]=b=='secs'?t.value:t.value;const p=$('[data-xprize]');if(b=='prize'&&p)p.textContent=t.value?'🎁 '+t.value:'';return}
 if(a=='rec'&&(c=='hours')){recW(b)[c]=t.value;paintRecSoon()}});
document.addEventListener('change',async e=>{const t=e.target;
 if(t.dataset&&t.dataset.xmlf&&t.files&&t.files[0]){try{ML.img=await C.upFile(t.files[0],'mail');C.keepScroll(()=>C.redraw())}catch(x){}return}
 if(t.dataset&&t.dataset.xadf&&t.files&&t.files[0]){try{ADD.img=await C.upFile(t.files[0],'ads');C.keepScroll(()=>C.redraw())}catch(x){}return}
 if(t.dataset&&t.dataset.xf&&t.files&&t.files[0]){const k=t.dataset.xf;if(k=='gal'){tmp.up++;const w=$('#xgalw');if(w)w.querySelector('.xgadd')&&(w.querySelector('.xgadd').innerHTML='⏳');try{const url=await C.upFile(t.files[0],'negocios');if(tmp.photos.length<tmp.max-1)tmp.photos.push(url)}catch(x){}tmp.up--;if(w)w.innerHTML=galH(!!$('#xform .xform').dataset.xedit);return}tmp.up++;const pv=$(k=='cover'?'#xpvC':'#xpvL');if(pv)pv.innerHTML='⏳';try{const url=await C.upFile(t.files[0],'negocios');tmp[k]=url;if(pv)pv.innerHTML=`<img src="${E(url)}" alt="">`}catch(x){if(pv)pv.innerHTML=k=='cover'?'📷':'🔰'}tmp.up--;return}
 const d=t.dataset&&t.dataset.xi;if(!d)return;const[a,b,c]=d.split('|');
 if(a=='pd'){PD[b]=t.value;return}
 if(a=='ml'){ML[b]=t.value;if(b=='aud')C.keepScroll(()=>C.redraw());return}
 if(a=='ad'){ADD[b]=t.value;if(b=='nid'){const n=N.all.find(x=>x.id==t.value);if(n){if(!ADD.title)ADD.title='⭐ '+n.name;if(!ADD.body)ADD.body=n.promo||''}}if(b=='kind'||b=='trig'||b=='nid')C.keepScroll(()=>C.redraw());return}
 if(a=='adp'){if(b=='_active'){ADD.active=t.checked;return}let p=ADD.places.slice();if(t.checked){p=b=='all'?['all']:p.filter(x=>x!='all').concat(b)}else p=p.filter(x=>x!=b);ADD.places=p.length?p:['all'];C.keepScroll(()=>C.redraw());return}
 try{
 if(a=='neg'&&b=='auto'){await setDoc(dc('settings','site'),{negAuto:t.checked},{merge:true});C.toast(t.checked?'Los negocios nuevos se publican al instante':'Los negocios nuevos quedan por aprobar');return}
 if(a=='tb'){if(b=='ev'||b=='mode'||b=='pend'||b=='sound'||b=='reveal'||b=='cert'){if(b=='ev')T.last='';T[b]=t.type=='checkbox'?t.checked:t.value;C.redraw(true)}return}
 if(a=='vemo'){await updateDoc(dc('voices',b),{emo:t.value});C.toast('✓ Emoción actualizada');return}
 if(a=='rec'){const w=recW(b);w[c]=t.type=='checkbox'?t.checked:t.value;if(c=='tpl'||c=='from'||c=='on')C.keepScroll(()=>C.redraw());return}
 if(a=='rexcl'){const w=recW(b),i=w.excl.indexOf(c);if(t.checked&&i>=0)w.excl.splice(i,1);if(!t.checked&&i<0)w.excl.push(c);C.keepScroll(()=>C.redraw());return}
 }catch(x){alert('No se pudo completar la acción: '+(x.code||x.message))}});
{const ad=$('#ad');if(ad)ad.addEventListener('toggle',e=>{const t=e.target;if(t.matches&&t.matches('details.xd')&&t.open)paintRecSoon()},true)}
let prT=null;const paintRecSoon=()=>{clearTimeout(prT);prT=setTimeout(paintRec,200)};

/* ====================================================================
   VOCES: emoción al comentar + mensajes por decidir (admin)
   ==================================================================== */
const emoOf=k=>EMO.find(e=>e[0]==k);
function vocesAdminH(){const pub=C.S().voices.slice().reverse();
 return`<div class="card"><h3>📥 Mensajes sin emoción · por decidir (${VP.length})</h3><p class="mu">Quien no eligió una emoción dejó que tú decidas. Escoge dónde publicarlo o descártalo. Solo tú ves esto.</p>
 ${VP.map(v=>`<div class="item"><span class="tag">${E(v.type)}</span> <span class="mu">${E(v.name)} · ${E(v.d)}</span><p style="margin:6px 0">${E(v.text)}</p><div class="row"><select id="vpe-${E(v.id)}" style="width:auto"><option value="">Publicar en la emoción…</option>${EMO.map(e=>`<option value="${e[0]}">${e[1]} ${e[2]}</option>`).join('')}</select><button type="button" class="btn s" data-xa="vp-pub:${E(v.id)}">Publicar</button><button type="button" class="btn x s" data-xa="vp-del:${E(v.id)}">Descartar</button></div></div>`).join('')||'<p class="mu">No hay mensajes pendientes.</p>'}</div>
 <div class="card"><h3>💬 Publicados en Voces (${pub.length})</h3>
 ${pub.map(v=>`<div class="item"><div class="row"><span class="tag">${E(v.type)}</span><span class="mu" style="flex:1">${E(v.name)} · ${E(v.d)}</span><select data-xi="vemo|${E(v.id)}" style="width:auto"><option value="" ${v.emo?'':'selected'}>Sin emoción</option>${EMO.map(e=>`<option value="${e[0]}" ${v.emo==e[0]?'selected':''}>${e[1]} ${e[2]}</option>`).join('')}</select><button type="button" class="btn x s" data-dv="${E(v.id)}">Quitar</button></div><p style="margin:6px 0 0">${E(v.text)}</p></div>`).join('')||'<p class="mu">Aún no hay mensajes.</p>'}</div>`}

/* ====================================================================
   INSTALAR COMO APP (después de la presentación)
   ==================================================================== */
const ua=navigator.userAgent,isIOS=/iphone|ipad|ipod/i.test(ua)||(navigator.platform=='MacIntel'&&navigator.maxTouchPoints>1),isAnd=/android/i.test(ua),inApp=/FBAN|FBAV|Instagram|WhatsApp|Line\/|Snapchat|TikTok|; wv\)/i.test(ua);
const isStd=()=>{try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(x){return false}};
const isPhone=()=>isIOS||isAnd||/mobile/i.test(ua);
const lsg=k=>{try{return localStorage.getItem(k)}catch(x){return null}},lss=(k,v)=>{try{localStorage.setItem(k,v)}catch(x){}},sg=k=>{try{return sessionStorage.getItem(k)}catch(x){return null}},sss=(k,v)=>{try{sessionStorage.setItem(k,v)}catch(x){}};
const INS={dip:null};
addEventListener('beforeinstallprompt',e=>{e.preventDefault();INS.dip=e;const b=$('#xins .xib');if(b)b.innerHTML=insBody()});
addEventListener('appinstalled',()=>{INS.dip=null;lss('sg_inst','1');closeIns();C.toast('✓ ¡SOY GEMA instalada! Ábrela desde tu pantalla de inicio.');setTimeout(()=>askAvisos(),2500)});
function insBody(){
 if(INS.dip)return'<button type="button" class="btn big" data-xa="ins-go">📲 Instalar ahora</button>';
 if(inApp)return'<div class="notice">Estás dentro de otra aplicación (WhatsApp, Instagram, Facebook…). Toca los tres puntos <b>⋮</b> y elige <b>«Abrir en el navegador»</b> (Chrome o Safari). Allí podrás instalarla.</div>';
 if(isIOS)return'<ol class="xst3"><li>Toca el botón <b>Compartir</b> <span class="xic2">⬆︎</span> (abajo en Safari).</li><li>Desliza y elige <b>«Agregar a inicio»</b> ➕.</li><li>Toca <b>«Agregar»</b>. ¡Listo! Verás el ícono de la gema.</li></ol><div class="notice">En iPhone debe hacerse desde <b>Safari</b>.</div>';
 return'<ol class="xst3"><li>Toca el menú <b>⋮</b> de tu navegador (arriba a la derecha).</li><li>Elige <b>«Instalar aplicación»</b> o <b>«Agregar a la pantalla de inicio»</b>.</li><li>Confirma. ¡Listo! Verás el ícono de la gema.</li></ol>'}
function openIns(){if($('#xins'))return;const d=document.createElement('div');d.id='xins';d.className='xsheet';
 d.innerHTML=`<div class="xbox2"><span class="xgem">${C.mini?C.mini(335):'💎'}</span><h2>Lleva SOY GEMA en tu teléfono</h2><ul class="xben"><li>✨ Se abre con un toque, como una app</li><li>🔔 Te avisamos de actividades, comentarios y mensajes</li><li>⚡ Carga más rápido y se actualiza al instante</li></ul><div class="xib">${insBody()}</div><button type="button" class="xlnk" data-xa="ins-no">Ahora no</button><button type="button" class="xlnk" data-xa="ins-done">Ya la instalé</button></div>`;
 document.body.appendChild(d);const p=$('#xinpill');if(p)p.remove()}
const closeIns=()=>{const d=$('#xins');if(d)d.remove();const p=$('#xinpill');if(p)p.remove()};
async function insGo(){if(!INS.dip)return;try{INS.dip.prompt();const r=await INS.dip.userChoice;INS.dip=null;if(r&&r.outcome=='accepted'){lss('sg_inst','1');closeIns()}else{const b=$('#xins .xib');if(b)b.innerHTML=insBody()}}catch(x){}}
function insNo(){sss('sg_insd','1');const d=$('#xins');if(d)d.remove();showPill()}
function showPill(){if($('#xinpill')||knownApp())return;const b=document.createElement('button');b.id='xinpill';b.type='button';b.dataset.xa='ins-open';b.textContent='📲 Instalar app';document.body.appendChild(b)}
const knownApp=()=>isStd()||!!lsg('sg_inst')||!!lsg('sg_acct')||!!C.me();
const knownAv=()=>!canN()||Notification.permission!='default'||!!lsg('sg_ps')||!!lsg('sg_avdone');
function insInit(){if(knownApp()||!isPhone())return;
 setTimeout(()=>{if(knownApp())return;if(deep()||sg('sg_insd'))showPill();else openIns()},2800)}
/* Quien ya tiene cuenta en este teléfono no vuelve a ver la invitación a instalar; se le ofrecen los avisos una vez */
const profSet=(k)=>{try{const m=C.me();if(!m||C.admin()||m[k]||lsg('sg_pf_'+k+m.uid))return;lss('sg_pf_'+k+m.uid,'1');updateDoc(dc('profiles',m.uid),{[k]:true}).catch(()=>{})}catch(x){}};
setInterval(()=>{const m=C.me();if(!m||C.admin())return;
 if(m.inst){lss('sg_inst','1');lss('sg_acct','1')}if(m.avisos){lss('sg_avdone','1');lss('sg_avasked','1')}
 if(isStd()||lsg('sg_inst'))profSet('inst');if(canN()&&Notification.permission=='granted'||lsg('sg_ps'))profSet('avisos')},2000);
setInterval(()=>{if(C.me()&&!C.admin()){if(!lsg('sg_acct')){lss('sg_acct','1');$('#xins')&&$('#xins').remove();$('#xinpill')&&$('#xinpill').remove()}
 if(!C.me().avisos&&!lsg('sg_avasked')&&!knownAv()&&!$('#xav')&&!$('#xins')&&!$('.modal.on:not(#mm)')){lss('sg_avasked','1');askAvisos(true)}}},3000);


/* ====================================================================
   AVISOS CON LA APP CERRADA (Web Push vía función de Netlify)
   Si la función no está publicada, todo lo demás sigue funcionando igual.
   ==================================================================== */
const VAPID='BDnrn7VRYc7hLwjyqJTWEovRGx2xDzlbE_-D7ayomGewgrjE8P7quCcdsmIhpeQpU1-7qnl4-PCE_HZOcgcZvIM',PUSH_URL=(location.hostname.endsWith('netlify.app')?'':'https://soygema.netlify.app')+'/.netlify/functions/push';
const b64u=t=>{const p='='.repeat((4-t.length%4)%4),r=atob((t+p).replace(/-/g,'+').replace(/_/g,'/'));return Uint8Array.from([...r].map(c=>c.charCodeAt(0)))};
async function tok(){try{return C.token?await C.token():''}catch(x){return ''}}
async function pushPost(b){try{b.token=await tok();const r=await fetch(PUSH_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)});return r.ok?await r.json():null}catch(x){return null}}
async function pushSub(){try{if(!canN()||Notification.permission!='granted'||!('PushManager' in window)||!navigator.serviceWorker)return;const reg=await navigator.serviceWorker.ready;let sub=await reg.pushManager.getSubscription();if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:b64u(VAPID)});
 const key=(C.me()?C.me().id:'anon')+'|'+sub.endpoint.slice(-30)+'|v2';if(lsg('sg_ps')==key)return;const r=await pushPost({act:'sub',sub:sub.toJSON(),name:C.me()?C.me().name:'',label:devLabel(),inst:isStd()});if(r&&r.ok)lss('sg_ps',key)}catch(x){}}
/* Enviar aviso: kind 'all' (admin → todas), 'user' (a una socia), 'admin' (a la administración) */
window.sgPush=(kind,o)=>{pushPost({act:'send',kind,...o}).catch(()=>{})};

const PD={t:'',b:'',l:''},FP={},DV={items:[],total:null,loading:false,err:'',tried:false};
const devMail=x=>{const p=x.uid&&mlUsers().find(y=>String(y.id)==x.uid);return p&&p.mail?p.mail+' · ':''};
function devLabel(){const u=navigator.userAgent,os=/iPhone/.test(u)?'iPhone':/iPad/.test(u)?'iPad':/Android/.test(u)?'Android':/Windows/.test(u)?'Windows':/Mac/.test(u)?'Mac':/Linux/.test(u)?'Linux':'Dispositivo',br=/EdgA?\//.test(u)?'Edge':/OPR\//.test(u)?'Opera':/SamsungBrowser/.test(u)?'Samsung':/Firefox|FxiOS/.test(u)?'Firefox':/CriOS|Chrome/.test(u)?'Chrome':/Safari/.test(u)?'Safari':'';return os+(br?' · '+br:'')}
async function loadDev(){if(DV.loading)return;DV.loading=true;DV.tried=true;DV.err='';C.redraw();const r=await pushPost({act:'list'});DV.loading=false;if(r&&r.ok){DV.items=r.items||[];DV.total=r.total}else DV.err='No se pudo cargar la lista. Revisa que la función de avisos esté publicada en Netlify y que hayas iniciado sesión como administradora.';C.redraw()}
async function prPush(title,body,url){const r=await pushPost({act:'send',kind:'all',title,body,url});if(r&&r.ok){try{await addDoc(col('promos'),{title,body,url,sent:r.sent||0,ts:Date.now()})}catch(x){}C.toast('📣 Enviado a '+(r.sent||0)+' dispositivos');return r}alert('No se pudo enviar el aviso. Revisa que la función de avisos esté publicada en Netlify.');return null}
async function prSend(){const t=PD.t.trim(),b=PD.b.trim();if(!t)return alert('Escribe un título para el aviso.');if(!b)return alert('Escribe el mensaje.');
 const sel=PD.l||'',url=sel.startsWith('n:')?'./#n='+sel.slice(2):'./'+sel;if(!confirm('Se enviará este aviso a todas las personas que activaron las notificaciones'+(DV.total!=null?' ('+DV.total+' dispositivos)':'')+'.\n\n'+t+'\n'+b+'\n\n¿Enviar ahora?'))return;
 const r=await prPush(t,b,url);if(r){PD.t='';PD.b='';PD.l='';C.redraw()}}
const fdate=ts=>{if(!ts)return'';const d=new Date(ts);return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()};
/* Cada bloque de «Promos» se vuelve un tema desplegable (toca el título para abrirlo o cerrarlo) */
const ACC=new Set();
function accordion(html){const t=document.createElement('template');t.innerHTML=html;
 [...t.content.children].forEach(c=>{if(!c.classList||!c.classList.contains('card'))return;let h=[...c.children].find(x=>x.tagName=='H3')||c.querySelector('h3');if(!h)return;const title=h.innerHTML,key=h.textContent.replace(/[^A-Za-zÁ-úñÑ]+/g,'').slice(0,30)||'x';h.remove();
  const d=document.createElement('details');d.className='card xacc';d.dataset.accx=key;if(ACC.has(key))d.open=true;const sm=document.createElement('summary'),h3=document.createElement('h3');h3.innerHTML=title;sm.appendChild(h3);d.appendChild(sm);const b=document.createElement('div');b.className='xab';while(c.firstChild)b.appendChild(c.firstChild);d.appendChild(b);c.replaceWith(d)});
 return'<div class="xaccnote">👇 Toca un tema para abrirlo. Así encuentras todo más fácil.</div>'+t.innerHTML}
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.accx;if(k)e.target.open?ACC.add(k):ACC.delete(k)},true);
function promoH(){return accordion(promoH0())}
function promoH0(){if(!DV.tried&&!DV.loading)setTimeout(loadDev,50);
 const pub=N.all.filter(b=>b.ok!==false),opts=pub.map(b=>`<option value="n:${E(b.id)}" ${PD.l=='n:'+b.id?'selected':''}>Negocio: ${E(b.name)}</option>`).join(''),
 sel=(v,t)=>`<option value="${v}" ${PD.l==v?'selected':''}>${t}</option>`,
 allRv=[].concat(...Object.values(RV)).sort((a,b)=>(b.ts||0)-(a.ts||0)).slice(0,20),nm=id=>{const b=N.all.find(x=>x.id==id);return b?b.name:'(negocio borrado)'};
 return`${helpsH()}<div class="card"><h3>📣 Enviar una promoción a todas</h3><p class="mu">Llega como notificación del teléfono a todas las personas que activaron los avisos (<b>${DV.total==null?'…':DV.total}</b> dispositivos). Úsalo con cariño: una o dos veces por semana es lo ideal.</p>
 <label>Título</label><input id="xpt" data-xi="pd|t" maxlength="60" value="${E(PD.t)}" placeholder="Ej.: 🎉 ¡Nuevo taller este sábado!"><label>Mensaje <span class="mu">(hasta 140 letras)</span></label><textarea id="xpb" data-xi="pd|b" rows="3" maxlength="140" placeholder="Cuéntales en pocas palabras">${E(PD.b)}</textarea>
 <label>Al tocar el aviso, que abra…</label><select id="xpl" data-xi="pd|l">${sel('','La página principal')}${sel('#eventos','Eventos')}${sel('#emprendimiento','Negocios')}${sel('#voces','Voces')}${opts}</select>
 <div class="row" style="margin-top:10px"><button type="button" class="btn" data-xa="pr-send">📣 Enviar ahora</button></div></div>
 <div class="card"><h3>⭐ Menciones especiales</h3><p class="mu">Destaca un negocio: aparece arriba en Emprendimiento con tu mensaje. Puedes además avisar a todas con un toque.</p>${pub.length?pub.map(b=>`<div class="item"><div class="row"><b>${E(b.name)}</b>${b.feat?' <span class="tag">⭐ Destacado</span>':''}${rvS(b.id).n?` <span class="mu">${rvS(b.id).avg.toFixed(1)}★ (${rvS(b.id).n})</span>`:''}</div><input id="xfp-${E(b.id)}" data-xi="fp|${E(b.id)}" maxlength="120" value="${E(FP[b.id]!=null?FP[b.id]:(b.promo||''))}" placeholder="Mensaje (ej.: 10% de descuento con el código GEMA)"><div class="row" style="margin-top:6px"><button type="button" class="btn s" data-xa="pr-feat:${E(b.id)}">${b.feat?'Guardar cambios':'⭐ Destacar'}</button><button type="button" class="btn o s" data-xa="pr-featpush:${E(b.id)}">⭐ Destacar y avisar a todas</button><button type="button" class="btn o s" data-xa="ad-fromneg:${E(b.id)}">🪧 Crear anuncio</button>${b.feat?`<button type="button" class="btn x s" data-xa="pr-unfeat:${E(b.id)}">Quitar</button>`:''}</div></div>`).join(''):'<p class="mu">Aún no hay negocios publicados.</p>'}</div>
 <div class="card"><h3>🪧 Anuncios en el sitio</h3><p class="mu">Una <b>bandita</b> en la parte de abajo y/o una <b>ventana emergente</b>. Tú decides cuándo y dónde aparece. Los negocios con ⭐ mención especial ya salen solos en la bandita.</p>${adListH()}<div class="adform">${adFormH()}</div></div>
 ${mlH()}
 <div class="card"><h3>📱 Dispositivos con avisos activados</h3>${DV.err?`<div class="notice">${E(DV.err)}</div>`:''}<p class="mu"><b>${DV.total==null?(DV.loading?'Cargando…':'—'):DV.total}</b> dispositivos aceptaron. Del teléfono solo se sabe el tipo de aparato y, si la persona tenía la sesión iniciada, su nombre.</p><div class="row"><button type="button" class="btn o s" data-xa="pr-dev">🔄 Actualizar lista</button></div>
 ${DV.items.map(x=>`<div class="item row"><div style="flex:1"><b>${E(x.name||(x.admin?'Administración':'Visitante sin sesión'))}</b><br><span class="mu">${E(devMail(x))}${E(x.label||'Dispositivo')} · ${x.inst?'app instalada':'navegador'} · desde ${fdate(x.first)}</span></div><button type="button" class="btn x s" data-xa="pr-devdel:${E(x.id)}">Quitar</button></div>`).join('')}</div>
 <div class="card"><h3>💬 Opiniones recientes</h3>${allRv.length?allRv.map(x=>`<div class="item"><div class="row"><span>${starsB(+x.stars)}</span> <b>${E(nm(x.nid))}</b> <span class="mu">${E(x.name||'Anónima')} · ${E(x.d||'')}</span><button type="button" class="xdel" data-xa="rv-del:${E(x.id)}" aria-label="Borrar opinión">🗑</button></div>${x.text?`<p>${E(x.text)}</p>`:''}</div>`).join(''):'<p class="mu">Aún no hay opiniones.</p>'}</div>
 <div class="card"><h3>🗂 Promociones enviadas</h3>${PR.length?PR.slice(0,20).map(x=>`<div class="item"><b>${E(x.title)}</b><br>${E(x.body)}<br><span class="mu">${fdate(x.ts)} · llegó a ${x.sent||0} dispositivos</span></div>`).join(''):'<p class="mu">Todavía no has enviado promociones.</p>'}</div>`}

/* ====================================================================
   HISTORIA: carta larga con formato, visible para las socias y con PDF
   ==================================================================== */
const OKT={P:'p',DIV:'p',B:'strong',STRONG:'strong',I:'em',EM:'em',U:'u',H1:'h2',H2:'h2',H3:'h3',BLOCKQUOTE:'blockquote',UL:'ul',OL:'ol',LI:'li',HR:'hr',BR:'br'};
function cleanHtml(h){const t=document.createElement('template');t.innerHTML=String(h||'');const out=document.createElement('div');
 const walk=(n,to)=>{n.childNodes.forEach(c=>{if(c.nodeType==3){to.appendChild(document.createTextNode(c.textContent))}else if(c.nodeType==1){const tg=OKT[c.tagName];if(!tg){if(!/^(SCRIPT|STYLE|IFRAME|OBJECT|EMBED)$/.test(c.tagName))walk(c,to);return}
  const e=document.createElement(tg);const al=(c.style&&c.style.textAlign)||c.getAttribute('align')||'';if(/^(center|right|justify)$/.test(al)&&/^(p|h2|h3|blockquote)$/.test(tg))e.className='al-'+al;walk(c,e);to.appendChild(e)}})};
 walk(t.content,out);return out.innerHTML.replace(/(<p><br><\/p>){3,}/g,'<p><br></p>').slice(0,60000)}
const STCSS="body{margin:0;background:#f4efe8;font-family:Georgia,'Times New Roman',serif;color:#111}.paper{max-width:720px;margin:24px auto;background:#fff;border:1px solid #e4dccf;padding:44px 52px;box-shadow:0 12px 30px rgba(60,40,20,.12)}.hd{text-align:center;color:#111;letter-spacing:.35em;font-size:13px;font-weight:700;margin-bottom:6px}.orn{text-align:center;color:#b8975a;letter-spacing:.6em;margin:4px 0 18px}h1{text-align:center;font-size:30px;margin:6px 0 4px;color:#111}.xct h2{font-size:22px;color:#111;margin:26px 0 8px;border-bottom:2px solid #b8975a;padding-bottom:4px}.xct h3{font-size:18px;color:#111;margin:18px 0 4px}.xct p{font-size:17px;line-height:1.8;margin:0 0 13px;text-align:justify}.xct blockquote{margin:16px 6px;padding:8px 18px;border-left:4px solid #b8975a;background:#faf6ee;font-style:italic}.xct ul,.xct ol{font-size:17px;line-height:1.7;padding-left:26px}.xct hr{border:0;text-align:center;margin:20px 0}.xct hr:after{content:'✦ ✦ ✦';color:#b8975a;letter-spacing:.4em}.xct .al-center{text-align:center}.xct .al-right{text-align:right}.xct .al-justify{text-align:justify}.ft{text-align:center;color:#333;font-size:13px;margin-top:30px;font-style:italic}@media(max-width:600px){.paper{padding:26px 20px;margin:0}.xct p{font-size:16px}}";
function storyPaper(){return`<div class="paper"><div class="hd">💎 SOY GEMA</div><div class="orn">✦ ✦ ✦</div><h1>${E(ST.title||'Nuestra historia')}</h1><div class="orn">· · ·</div><div class="xct">${cleanHtml(ST.html)}</div><div class="ft">Con cariño, la familia SOY GEMA 💎</div></div>`}
function storyH(){return ST.html?`<div class="xstory"><div class="xpaper"><div class="hd">💎 SOY GEMA</div><div class="orn">✦ ✦ ✦</div><h1>${E(ST.title||'Nuestra historia')}</h1><div class="orn">· · ·</div><div class="xct">${cleanHtml(ST.html)}</div><div class="ft">Con cariño, la familia SOY GEMA 💎</div></div><div class="row" style="justify-content:center;margin:14px 0"><button type="button" class="btn" data-xa="st-pdf">📄 Descargar en PDF</button></div></div>`:'<div class="card"><h3>📖 Nuestra historia</h3><p class="mu">Pronto compartiremos aquí nuestra historia, valores, visión y metas logradas.</p></div>'}
function storyAdminH(){return`<div class="card"><h3>📖 Historia (carta para las socias)</h3><p class="mu">Escribe una carta larga con <b>negritas</b>, títulos y más. Aparece en la pestaña «Historia» de todas las socias y emprendedoras, con botón para descargar en PDF.</p><div class="row"><button type="button" class="btn" data-xa="st-edit">✏️ ${ST.html?'Editar la carta':'Escribir la carta'}</button>${ST.html?'<button type="button" class="btn o" data-xa="st-pdf">📄 Ver PDF</button>':''}</div>${ST.ts?`<p class="mu">Última vez guardada: ${fdate(ST.ts)}</p>`:''}</div>${ST.html?storyH():''}`}
const STTPL='<h2>Nuestra historia</h2><p>Cuenta aquí cómo nació SOY GEMA…</p><h2>Nuestros valores</h2><p>Los valores que nos guían…</p><h2>Nuestra visión</h2><p>Hacia dónde caminamos…</p><h2>Metas logradas</h2><ul><li>Primera meta lograda</li></ul><hr><p class="al-center"><b>Gracias por ser parte de esta familia.</b></p>';
function storyEdit(){const m=ensureModal('xstory'),tb=[['bold','<b>N</b>','Negrita'],['italic','<i>K</i>','Cursiva'],['underline','<u>S</u>','Subrayado'],['h2','Título','Título'],['h3','Subtítulo','Subtítulo'],['p','Texto','Párrafo normal'],['quote','❝','Cita'],['ul','• Lista','Lista'],['center','⬌','Centrar'],['justify','☰','Justificar'],['hr','✦','Separador'],['undo','↶','Deshacer']];
 m.querySelector('.xin').innerHTML=`<h2 style="margin:0 0 6px">📖 La carta</h2><label>Título de la carta</label><input id="xsti" maxlength="80" value="${E(ST.title||'Nuestra historia')}"><div class="xtb" id="xstb">${tb.map(t=>`<button type="button" data-xa="st-f:${t[0]}" title="${t[2]}">${t[1]}</button>`).join('')}</div><div id="xsted" class="xsted" contenteditable="true" spellcheck="true">${cleanHtml(ST.html)||''}</div><p class="mu">Selecciona un texto y toca <b>N</b> para negrita, o un botón de título. </p><div class="row"><button type="button" class="btn" data-xa="st-save">💾 Guardar carta</button>${ST.html?'':'<button type="button" class="btn o" data-xa="st-tpl">✨ Usar estructura sugerida</button>'}<button type="button" class="btn o" data-xa="st-close">Cerrar</button></div>`;m.classList.add('on')}
function stFmt(c){const ed=$('#xsted');if(!ed)return;ed.focus();const f=(x,v)=>document.execCommand(x,false,v);
 ({bold:()=>f('bold'),italic:()=>f('italic'),underline:()=>f('underline'),h2:()=>f('formatBlock','h2'),h3:()=>f('formatBlock','h3'),p:()=>f('formatBlock','p'),quote:()=>f('formatBlock','blockquote'),ul:()=>f('insertUnorderedList'),center:()=>f('justifyCenter'),justify:()=>f('justifyFull'),hr:()=>f('insertHorizontalRule'),undo:()=>f('undo')})[c]&&({bold:()=>f('bold'),italic:()=>f('italic'),underline:()=>f('underline'),h2:()=>f('formatBlock','h2'),h3:()=>f('formatBlock','h3'),p:()=>f('formatBlock','p'),quote:()=>f('formatBlock','blockquote'),ul:()=>f('insertUnorderedList'),center:()=>f('justifyCenter'),justify:()=>f('justifyFull'),hr:()=>f('insertHorizontalRule'),undo:()=>f('undo')})[c]()}
async function stSave(){const ed=$('#xsted');if(!ed)return;const h=cleanHtml(ed.innerHTML),t=($('#xsti').value||'').trim().slice(0,80);if(h.replace(/<[^>]*>/g,'').trim().length<20)return alert('Escribe un poco más antes de guardar.');
 try{await setDoc(dc('story','main'),{title:t||'Nuestra historia',html:h,ts:Date.now()});C.toast('✓ Carta guardada');$('#xstory').classList.remove('on')}catch(x){alert('No se pudo guardar: '+(x.code||x.message))}}
function stPdf(){if(!ST.html)return;const w=window.open('','_blank');if(!w)return alert('Permite las ventanas emergentes para ver el PDF.');
 w.document.write('<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+E(ST.title||'Nuestra historia')+' · SOY GEMA</title><style>'+STCSS+'@page{size:A4;margin:16mm}@media print{body{background:#fff}.paper{border:0;box-shadow:0;margin:0;padding:0;max-width:none}.bar{display:none}}.bar{position:sticky;top:0;background:#b0388f;color:#fff;text-align:center;padding:10px;font:600 15px sans-serif}.bar button{background:#fff;color:#b0388f;border:0;border-radius:99px;padding:8px 18px;font-weight:700;margin-left:8px;cursor:pointer}</style></head><body><div class="bar">Para guardar en PDF: toca «Imprimir» y elige «Guardar como PDF»<button onclick="print()">Imprimir / PDF</button></div>'+storyPaper()+'</body></html>');w.document.close();setTimeout(()=>{try{w.focus();w.print()}catch(x){}},700)}
document.addEventListener('mousedown',e=>{if(e.target.closest&&e.target.closest('#xstb'))e.preventDefault()});
/* ====================================================================
   CUENTAS DE EMPRENDEDORAS: dueña, visitas, reclamos, ayuda y correos
   ==================================================================== */
function ownerSub(){const u=C.me()&&!C.admin()?String(C.me().id):'';if(u==OWN.uid)return;OWN.unsubs.forEach(f=>f());OWN.unsubs=[];OWN.uid=u;OWN.list=[];OWN.hits=[];OWN.claims=[];if(!u)return;
 OWN.unsubs.push(onSnapshot(query(col('negocios'),where('uid','==',u)),s=>{OWN.list=s.docs.map(d=>({id:d.id,...d.data()}));C.refresh()},warn),
  onSnapshot(query(col('hits'),where('ou','==',u)),s=>{OWN.hits=s.docs.map(d=>d.data());C.refresh()},warn),
  onSnapshot(query(col('claims'),where('uid','==',u)),s=>{OWN.claims=s.docs.map(d=>({id:d.id,...d.data()}));C.refresh()},warn),
  onSnapshot(dc('private',u),d=>{const x=d.exists()?d.data():{};if(x.inst){lss('sg_inst','1');lss('sg_acct','1');$('#xins')&&$('#xins').remove();$('#xinpill')&&$('#xinpill').remove()}if(x.av){lss('sg_avdone','1');$('#xav')&&$('#xav').remove()}},warn))}
/* Lo que la persona ya hizo (instalar, activar avisos) queda guardado en su cuenta: en otro teléfono o al volver a entrar no se le insiste */
function flagSave(){const m=C.me();if(!m||C.admin()||!navigator.onLine)return;const o={};if(isStd()||lsg('sg_inst'))o.inst=true;if(canN()&&Notification.permission=='granted'&&lsg('sg_ps'))o.av=true;const k=m.id+JSON.stringify(o);if(!Object.keys(o).length||lsg('sg_fl')==k)return;setDoc(dc('private',String(m.id)),o,{merge:true}).then(()=>lss('sg_fl',k)).catch(()=>{})}
setInterval(flagSave,4000);
setInterval(ownerSub,2000);
function track(nid,ch){try{if(C.admin())return;const b=N.list.find(x=>x.id==nid)||OWN.list.find(x=>x.id==nid);if(!b||!b.uid)return;if(C.me()&&String(C.me().id)==b.uid)return;
 const k='sg_t_'+nid+ch,last=+lsg(k)||0;if(Date.now()-last<(ch=='view'?3600000:600000))return;lss(k,String(Date.now()));
 pushPost({act:'owner',nid,ch});setDoc(dc('hits',nid+'_'+ch+'_'+dev()+'_'+todayISO()),{nid,ch,ou:b.uid,ts:Date.now(),d:todayISO()}).catch(()=>{})}catch(x){}}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-xct]');if(!a)return;const p=a.dataset.xct.split('|');track(p[0],p[1])},true);
function ownerH(){const me=C.me();if(!me||C.admin())return'';ownerSub();const wk=Date.now()-7*864e5,cnt=(id,ch)=>OWN.hits.filter(h=>h.nid==id&&h.ch==ch&&h.ts>wk).length,
 on=canN()&&Notification.permission=='granted',free=N.list.filter(b=>!b.uid&&!OWN.claims.some(c=>c.nid==b.id));
 return`<div class="card xown"><h3>🛍️ Mi negocio</h3>${OWN.list.length?OWN.list.map(b=>`<div class="item"><div class="row"><b>${E(b.name)}</b> <span class="tag ${b.ok?'':'r'}">${b.ok?'Publicado':'⏳ Por aprobar'}</span></div><p class="mu">Esta semana: 👀 ${cnt(b.id,'view')} vieron tu negocio · 💬 ${cnt(b.id,'wa')} WhatsApp · 📷 ${cnt(b.id,'ig')} Instagram · 📞 ${cnt(b.id,'tel')} llamadas · ✉️ ${cnt(b.id,'mail')} correos</p><div class="row"><button type="button" class="btn o s" data-xa="neg-edit:${E(b.id)}">✏️ Editar</button>${b.ok?`<button type="button" class="btn o s" data-xa="neg-open:${E(b.id)}">Ver cómo se ve</button>`:''}</div></div>`).join(''):'<p class="mu">Todavía no tienes un negocio en la página.</p>'}
 ${OWN.list.length&&!on&&canN()?'<div class="notice">🔔 Activa los avisos para enterarte al instante cuando alguien toque tu WhatsApp o tu Instagram. <button type="button" class="btn s" data-xa="av-go2">Activar avisos</button></div>':''}
 <div class="row"><button type="button" class="btn s" data-xa="neg-add">➕ Agregar un negocio</button><button type="button" class="btn o s" data-xa="help-open">❓ Ayuda</button></div>
 ${OWN.claims.length?`<p class="mu">⏳ Solicitud en revisión: ${OWN.claims.map(c=>E(c.bname)).join(', ')}</p>`:''}
 ${free.length?`<details class="xd"><summary>¿Tu negocio ya está en la página? Reclámalo</summary><p class="mu">Elígelo y la administración confirmará que es tuyo.</p><select id="xclm"><option value="">— Elige tu negocio —</option>${free.map(b=>`<option value="${E(b.id)}">${E(b.name)}</option>`).join('')}</select><div class="row" style="margin-top:8px"><button type="button" class="btn s" data-xa="ow-claim">🙋 Es mío</button></div></details>`:''}</div>`}
function claimsH(){return CLM.length?`<div class="card"><h3>🙋 Negocios reclamados (${CLM.length})</h3><p class="mu">Estas socias dicen que el negocio es suyo. Confirma por WhatsApp si hace falta y aprueba.</p>${CLM.map(c=>`<div class="item"><b>${E(c.bname)}</b><br><span class="mu">Lo reclama: ${E(c.who||'(sin nombre)')} · ${fdate(c.ts)}</span><div class="row" style="margin-top:6px"><button type="button" class="btn s" data-xa="cl-ok:${E(c.id)}">✅ Aprobar</button><button type="button" class="btn x s" data-xa="cl-no:${E(c.id)}">Rechazar</button></div></div>`).join('')}</div>`:''}
function helpMenu(){const m=ensureModal('xaid'),wa=C.S().cfg.wa?waL(C.S().cfg.wa,'Hola, necesito ayuda con SOY GEMA.'):'',
 q=(t,b)=>`<details class="xd"><summary>${t}</summary><div class="xaa">${b}</div></details>`;
 m.querySelector('.xin').innerHTML=`<h2 style="margin:0 0 4px">❓ Ayuda</h2><p class="mu" style="margin:0 0 10px">Cuenta, app y negocios. Toca la pregunta.</p>
 ${q('¿Cómo creo mi cuenta?','<ol><li>Toca <b>Mi espacio</b> (o «Entrar o crear cuenta»).</li><li>Elige <b>Crear cuenta</b> y escribe tu nombre, WhatsApp y correo.</li><li>Inventa un <b>usuario</b> y una <b>clave de 4 a 6 números</b>. Anótalos.</li></ol>')}
 ${q('¿Cómo instalo la app?','<p><b>Android:</b> toca «Instalar la app». <b>iPhone:</b> abre en Safari, toca Compartir ⬆️ y luego «Agregar a inicio».</p><div class="row"><button type="button" class="btn s" data-xa="help-ins">📲 Instalar ahora</button></div>')}
 ${q('¿Cómo subo mi negocio?','<ol><li>Ten tu cuenta y la app instalada.</li><li>Entra a <b>Emprendimiento → Agregar mi negocio</b>.</li><li>Pon nombre, categoría, WhatsApp, fotos y Instagram.</li><li>La administración lo revisa y lo publica.</li></ol><p>¿Tu negocio ya estaba en la página? Entra a Mi espacio → Emprendimiento → «Reclámalo».</p>')}
 ${q('¿Cómo activo los avisos?','<p>Así te enteras al instante cuando alguien toca tu WhatsApp o Instagram, y de las novedades.</p><div class="row"><button type="button" class="btn s" data-xa="help-av">🔔 Activar avisos</button></div><p class="mu">En iPhone funcionan solo con la app instalada.</p>')}
 ${q('¿Qué avisos me llegan?','<p>💬 Alguien tocó tu WhatsApp · 📷 tu Instagram · 📞 tu teléfono · ✉️ tu correo · 👀 vieron tu negocio. Máximo uno cada 10 minutos por tipo. En Mi espacio → Mi negocio ves el conteo de la semana.</p>')}
 ${q('Olvidé mi usuario o mi clave','<p>Pide ayuda y la administración te da una clave nueva por WhatsApp.</p><div class="row"><button type="button" class="btn s" data-xa="help-pw">🆘 Pedir ayuda</button></div>')}
 ${wa?`<div class="row" style="margin-top:12px;justify-content:center"><a class="btn" target="_blank" rel="noopener" href="${E(wa)}">💬 Escribir a la administración</a></div>`:''}`;m.classList.add('on')}
const autoMail=(kind,o)=>{try{pushPost({act:'auto',kind,...o})}catch(x){}};
function resetOpen(code){const m=ensureModal('xreset');m.querySelector('.xin').innerHTML=`<div class="xgt2"><h2>🔑 Crea tu clave nueva</h2><p>Escribe una clave de 4 a 6 números.</p><div class="pw"><input id="xrp" type="password" inputmode="numeric" pattern="[0-9]*" maxlength="6" placeholder="4 a 6 números" autocomplete="new-password"></div><div class="row" style="margin-top:10px"><button type="button" class="btn" data-xa="rs-go:${E(code)}">Guardar clave</button></div></div>`;m.classList.add('on')}
try{const q=new URLSearchParams(location.search).get('reset');if(q&&/^[a-f0-9]{20,64}$/.test(q))setTimeout(()=>resetOpen(q),1200)}catch(x){}
function helpForm(){const m=ensureModal('xhelp');m.querySelector('.xin').innerHTML=`<div class="xgt2"><h2>🆘 Ayuda para entrar</h2><p><b>Opción 1:</b> recupérala por correo. Escribe tu usuario y te enviamos un enlace al correo con el que te registraste.</p><input id="xfu" maxlength="30" autocapitalize="none" placeholder="Tu usuario"><div class="row" style="margin:8px 0"><button type="button" class="btn" data-xa="fg-send">✉️ Enviarme el enlace</button></div><p><b>Opción 2:</b> dinos quién eres y la administración te dará una clave nueva por WhatsApp.</p><label>Tu nombre</label><input id="xhn" maxlength="60" autocomplete="name"><label>Tu WhatsApp o correo</label><input id="xhc" maxlength="80" autocomplete="tel"><label>Tu usuario (si lo recuerdas)</label><input id="xhu" maxlength="30" autocapitalize="none"><div class="row" style="margin-top:10px"><button type="button" class="btn" data-xa="hp-send">Enviar</button><button type="button" class="xlnk" data-xa="hp-close">Cancelar</button></div></div>`;m.classList.add('on')}
function helpsH(){const l=HLP.filter(h=>!h.done);return`<div class="card"><h3>🆘 Ayuda para entrar${l.length?' ('+l.length+')':''}</h3>${l.length?l.map(h=>`<div class="item"><b>${E(h.name)}</b> <span class="mu">${E(h.contact)}${h.user?' · usuario: '+E(h.user):''} · ${fdate(h.ts)}</span><div class="row" style="margin-top:6px"><button type="button" class="btn s" data-xa="hp-reset:${E(h.id)}">🔑 Poner clave nueva</button><button type="button" class="btn x s" data-xa="hp-del:${E(h.id)}">Quitar</button></div></div>`).join(''):'<p class="mu">Nadie ha pedido ayuda. Cuando alguien olvide su clave te llegará un aviso aquí.</p>'}</div>`}
const mlUsers=()=>C.S().users||[],mlMail=x=>String(x||'').trim().toLowerCase(),mlOk=x=>/^\S+@\S+\.\S+$/.test(x);
function mlSets(){const u=mlUsers().filter(x=>x.user!='odalina'&&x.mail).map(x=>mlMail(x.mail)),r=(C.S().res||[]).map(x=>mlMail(x.mail)),n=N.all.map(x=>mlMail(x.mail)),
 a=DV.items.filter(x=>x.uid).map(x=>{const p=mlUsers().find(y=>String(y.id)==x.uid);return p?mlMail(p.mail):''});
 const U=l=>[...new Set(l.filter(mlOk))];return{socias:U(u),res:U(r),neg:U(n),avis:U(a),todas:U([...u,...r,...n,...a])}}
const mlList=()=>mlSets()[ML.aud]||[];
async function mlSend(){const to=mlList(),sub=(ML.subj||'').trim(),tx=(ML.text||'').trim();if(!to.length)return alert('No hay correos en esa lista.');if(!sub||!tx)return alert('Escribe el asunto y el mensaje.');
 if(!confirm('Se enviará este correo a '+to.length+' personas.\n\n'+sub+'\n\n¿Enviar ahora?'))return;ML.busy=true;C.redraw();const r=await pushPost({act:'mail',to,subject:sub,text:tx,img:okU(ML.img)?ML.img:'',btn:(ML.btn||'').trim(),link:okU(ML.link)?ML.link:''});ML.busy=false;
 if(r&&r.ok){C.toast('✉️ Enviado a '+r.sent+(r.failed?' ('+r.failed+' fallaron)':''));ML.subj='';ML.text='';ML.img='';ML.btn='';ML.link='';ML.nokey=false}else if(r&&r.error=='nokey')ML.nokey=true;else alert('No se pudo enviar. Revisa que la función de avisos esté publicada en Netlify.');C.redraw()}
function mlH(){const S2=mlSets(),opt=(v,t)=>`<option value="${v}" ${ML.aud==v?'selected':''}>${t} (${S2[v].length})</option>`;
 return`<div class="card"><h3>✉️ Enviar un correo</h3><p class="mu">Solo llega a quienes dejaron su correo al registrarse o reservar.</p><label>¿A quién?</label><select data-xi="ml|aud">${opt('socias','Socias con cuenta')}${opt('avis','Personas que activaron avisos y tienen cuenta')}${opt('res','Personas que reservaron')}${opt('neg','Emprendedoras (correo del negocio)')}${opt('todas','Todas juntas')}</select>
 <label>Asunto</label><input data-xi="ml|subj" maxlength="120" value="${E(ML.subj)}" placeholder="Ej.: Nuevo taller este sábado"><label>Mensaje</label><textarea data-xi="ml|text" rows="4" maxlength="2000" placeholder="Escribe tu mensaje">${E(ML.text)}</textarea>
 <label>Foto (opcional, sale arriba del mensaje)</label><div class="row">${okU(ML.img)?`<img src="${E(lite(ML.img,160))}" height="48" alt=""><button type="button" class="btn x s" data-xa="ml-noimg">Quitar</button>`:''}<input type="file" accept="image/*" data-xmlf="1"></div>
 <div class="g2"><div><label>Botón (opcional)</label><input data-xi="ml|btn" maxlength="30" value="${E(ML.btn)}" placeholder="Ej.: Reservar mi cupo"></div><div><label>Enlace del botón</label><input data-xi="ml|link" maxlength="200" value="${E(ML.link)}" placeholder="https://gemasoy.github.io"></div></div>
 ${ML.nokey?`<div class="notice">Aún no está activado el envío automático de correos (falta la clave gratis de Brevo, mira SETUP.md sección 16). Mientras tanto copia la lista y envíalo desde tu Gmail con copia oculta (CCO).<div class="row" style="margin-top:6px"><button type="button" class="btn s" data-xa="ml-copy">📋 Copiar los ${mlList().length} correos</button><a class="btn o s" href="mailto:?bcc=${encodeURIComponent(mlList().join(','))}&subject=${encodeURIComponent(ML.subj)}&body=${encodeURIComponent(ML.text)}">Abrir mi correo</a></div></div>`:''}
 <div class="row" style="margin-top:10px"><button type="button" class="btn" data-xa="ml-send" ${ML.busy?'disabled':''}>${ML.busy?'Enviando…':'✉️ Enviar ahora'}</button><button type="button" class="btn o" data-xa="ml-copy">📋 Copiar correos</button></div></div>`}
/* ====================================================================
   ANUNCIOS: bandita inferior + ventana emergente (con tiempo, clic y lugares)
   ==================================================================== */
const PLACES=[['all','Todo el sitio'],['inicio','Inicio'],['eventos','Eventos'],['emp','Emprendimiento'],['voces','Voces'],['cert','Certificados'],['mi','Mi espacio']];
const adNew=()=>({id:'',title:'',body:'',btn:'Ver más',link:'',nid:'',img:'',kind:'pop',trig:'time',delay:30,clicks:1,places:['all'],freq:'ses',auto:0,from:'',to:'',active:true});
let ADD=adNew();
const clampN=(v,a,b,d)=>{v=parseInt(v,10);return isNaN(v)?d:Math.max(a,Math.min(b,v))};
const place=()=>{if($('#mm.on'))return'mi';if($('#xneg.on')||$('#xdet.on')||$('#xform.on'))return'emp';let cur='inicio';const y=innerHeight*.4;for(const[id,p] of [['inicio','inicio'],['camino','inicio'],['eventos','eventos'],['emprendimiento','emp'],['voces','voces'],['certificados','cert']]){const e=document.getElementById(id);if(e&&e.getBoundingClientRect().top<=y)cur=p}return cur};
const adOK=a=>{const t=todayISO();return(!a.from||a.from<=t)&&(!a.to||a.to>=t)};
const adHere=(a,pl)=>(a.places&&a.places.length?a.places:['all']).some(x=>x=='all'||x==pl);
const adMem=()=>{try{return JSON.parse(localStorage.getItem('sg_ads')||'{}')}catch(x){return{}}};
const adMark=id=>{const m=adMem();m[id]=Date.now();lss('sg_ads',JSON.stringify(m));sss('sg_ad_'+id,'1')};
const adFreq=a=>{const m=adMem(),last=m[a.id]||0,f=a.freq||'ses';if(f=='once')return!last;if(f=='day')return!last||new Date(last).toDateString()!=new Date().toDateString();if(f=='always')return Date.now()-last>300000;return!sg('sg_ad_'+a.id)};
let vis=0,ck=0,ckAt=0,lastPop=0;
setInterval(()=>{if(!document.hidden){vis++;adCheck()}},1000);
document.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('#xadp'))return;if(e.target.closest&&e.target.closest('button,a,[data-xa],[role="button"]')){ck++;ckAt=Date.now();setTimeout(adCheck,450)}},true);
const adBlocked=()=>{const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.type!='checkbox'&&a.type!='radio'&&a.type!='button')return true;if($('#xadp')||$('#xins')||$('#xav'))return true;return $$('.modal.on').some(m=>!['xneg','xdet','mm'].includes(m.id))};
function adCheck(){if(C.admin()||document.hidden||!AD.length||adBlocked())return;if(lastPop&&Date.now()-lastPop<60000)return;const pl=place();
 for(const a of AD){if(!(a.kind=='pop'||a.kind=='both')||!adOK(a)||!adHere(a,pl)||!adFreq(a))continue;const tOk=vis>=(+a.delay||30),cOk=ck>=(+a.clicks||1)&&Date.now()-ckAt<3000,tr=a.trig||'time';
  if((tr=='time'&&tOk)||(tr=='click'&&cOk)||(tr=='any'&&(tOk||cOk))){adShow(a);return}}}
function adShow(a,force){if($('#xadp'))return;const n=a.nid?(N.list.find(x=>x.id==a.nid)||N.all.find(x=>x.id==a.nid)):null,img=okU(a.img)?a.img:(n&&okU(n.cover)?n.cover:''),d=document.createElement('div');d.id='xadp';d.className='xadp';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Anuncio');
 d.innerHTML=`<div class="xadc"><button type="button" class="xadx" data-xa="ad-close" aria-label="Cerrar">✕</button>${img?`<div class="xadi"><img src="${E(lite(img,720))}" alt=""></div>`:'<div class="xadi nop">⭐</div>'}<div class="xadb"><span class="xadk">${n?'⭐ Mención especial':'📣 Novedad'}</span><h3>${E(a.title||(n?n.name:''))}</h3>${n&&rvS(n.id).n?rvLine(n.id):''}<p>${E(a.body||(n?n.promo||n.desc:'')||'')}</p><div class="row"><button type="button" class="btn" data-xa="ad-go:${E(a.id||'x')}">${E(a.btn||'Ver más')}</button><button type="button" class="xlnk" data-xa="ad-close">Ahora no</button></div></div>${+a.auto>0?`<i class="xadt" style="animation-duration:${+a.auto}s"></i>`:''}</div>`;
 document.body.appendChild(d);d._ad=a;if(!force){lastPop=Date.now();if(a.id)adMark(a.id)}const x=d.querySelector('.xadx');x&&x.focus();if(+a.auto>0)d._t=setTimeout(adClose,(+a.auto)*1000)}
function adClose(){const d=$('#xadp');if(d){clearTimeout(d._t);d.remove()}}
function adGo(id){const d=$('#xadp'),a=(d&&d._ad&&(d._ad.id==id||id=='x'))?d._ad:(AD.find(x=>x.id==id)||ADA.find(x=>x.id==id));adClose();if(!a)return;if(a.nid&&(N.list.find(x=>x.id==a.nid)||N.all.find(x=>x.id==a.nid))){openDetail(a.nid);return}const l=String(a.link||'');if(l.startsWith('n:')){const i=l.slice(2);if(N.list.find(x=>x.id==i)||N.all.find(x=>x.id==i))openDetail(i);return}if(l.startsWith('#'))location.hash=l}
addEventListener('keydown',e=>{if(e.key=='Escape')adClose()});
document.addEventListener('click',e=>{if(e.target===$('#xadp'))adClose()});
const adBand=()=>{const pl=place(),L=[];N.list.filter(b=>b.feat).sort((a,c)=>(c.featTs||0)-(a.featTs||0)).forEach(b=>L.push(['⭐',b.name+(b.promo?' · '+b.promo:''),'n:'+b.id]));AD.filter(a=>(a.kind=='band'||a.kind=='both')&&adOK(a)&&adHere(a,pl)).forEach(a=>L.push(['📣',a.title,'ad:'+a.id]));return L};
const PRF=[['','La página principal'],['#eventos','Eventos'],['#emprendimiento','Negocios'],['#voces','Voces']];
function adListH(){return ADA.length?ADA.map(a=>`<div class="item"><div class="row"><b>${E(a.title)}</b> <span class="tag ${a.active?'':'r'}">${a.active?'Activo':'Pausado'}</span><span class="mu">${a.kind=='band'?'Bandita':a.kind=='both'?'Ventana + bandita':'Ventana'}</span></div><p class="mu">${a.kind=='band'?'Se ve en la bandita inferior.':(a.trig=='click'?'Al dar clic en cualquier botón (clic n.º '+(a.clicks||1)+')':a.trig=='any'?'A los '+(a.delay||30)+' s o al clic n.º '+(a.clicks||1):'A los '+(a.delay||30)+' segundos de abrir')}${a.kind=='band'?'':' · '+({ses:'una vez por visita',day:'una vez al día',always:'cada vez que entre (máx. 1 cada 5 min)',once:'una sola vez por persona'}[a.freq||'ses'])} · en: ${(a.places&&a.places.length?a.places:['all']).map(x=>(PLACES.find(p=>p[0]==x)||['',x])[1]).join(', ')}${a.from||a.to?' · '+(a.from||'…')+' → '+(a.to||'…'):''}</p>
 <div class="row"><button type="button" class="btn o s" data-xa="ad-edit:${E(a.id)}">✏️ Editar</button><button type="button" class="btn o s" data-xa="ad-toggle:${E(a.id)}">${a.active?'⏸ Pausar':'▶️ Activar'}</button><button type="button" class="btn x s" data-xa="ad-del:${E(a.id)}">🗑 Borrar</button></div></div>`).join(''):'<p class="mu">Aún no tienes anuncios.</p>'}
function adFormH(){const d=ADD,pop=d.kind!='band',tt=d.trig=='time'||d.trig=='any',tc=d.trig=='click'||d.trig=='any',neg=N.all.filter(b=>b.ok!==false),
 opt=(v,t,cur)=>`<option value="${v}" ${cur==v?'selected':''}>${t}</option>`;
 return`<h4 class="sech">${d.id?'Editar anuncio':'Nuevo anuncio'}</h4>
 <label>Basado en un negocio (opcional)</label><select id="xan" data-xi="ad|nid"><option value="">— Anuncio libre —</option>${neg.map(b=>opt(b.id,b.name,d.nid)).join('')}</select>
 <label>Título</label><input id="xat" data-xi="ad|title" maxlength="60" value="${E(d.title)}" placeholder="Ej.: ⭐ Detalles Karla"><label>Mensaje</label><textarea id="xab" data-xi="ad|body" rows="2" maxlength="140" placeholder="Ej.: 10% de descuento con el código GEMA">${E(d.body)}</textarea>
 ${pop?`<div class="g2"><div><label>Texto del botón</label><input id="xabt" data-xi="ad|btn" maxlength="24" value="${E(d.btn)}"></div><div><label>Al tocar abre…</label><select id="xal" data-xi="ad|link">${PRF.map(x=>opt(x[0],x[1],d.link)).join('')}</select></div></div>
 <label>Foto (opcional${d.nid?'; si no pones una, usa la del negocio':''})</label><div class="row">${okU(d.img)?`<img src="${E(lite(d.img,160))}" height="48" alt=""><button type="button" class="btn x s" data-xa="ad-noimg">Quitar</button>`:''}<input type="file" accept="image/*" data-xadf="1"></div>`:''}
 <label>Cómo se muestra</label><select id="xak" data-xi="ad|kind">${opt('pop','Ventana emergente',d.kind)}${opt('band','Solo bandita inferior',d.kind)}${opt('both','Ventana emergente + bandita',d.kind)}</select>
 ${pop?`<label>Cuándo aparece la ventana</label><select id="xatr" data-xi="ad|trig">${opt('time','Después de unos segundos de abrir el sitio',d.trig)}${opt('click','Cuando la persona toca cualquier botón',d.trig)}${opt('any','Lo que pase primero (tiempo o clic)',d.trig)}</select>
 <div class="g2">${tt?`<div><label>Segundos tras abrir</label><input id="xadl" data-xi="ad|delay" type="number" min="5" max="600" value="${d.delay}"></div>`:''}${tc?`<div><label>Con el clic n.º</label><input id="xack" data-xi="ad|clicks" type="number" min="1" max="20" value="${d.clicks}"></div>`:''}</div>
 <label>Dónde aparece</label><div class="xplc">${PLACES.map(p=>`<label class="chk"><input type="checkbox" data-xi="adp|${p[0]}" ${d.places.includes(p[0])?'checked':''}> ${p[1]}</label>`).join('')}</div>
 <p class="mu">Para llegarle a las emprendedoras: elige «Emprendimiento» y «Cuando la persona toca cualquier botón».</p>
 <div class="g2"><div><label>Cuántas veces</label><select id="xaf" data-xi="ad|freq">${opt('ses','Una vez por visita',d.freq)}${opt('day','Una vez al día',d.freq)}${opt('always','Cada vez que entre (máx. 1 cada 5 min)',d.freq)}${opt('once','Una sola vez por persona',d.freq)}</select></div><div><label>Se cierra sola en (seg.)</label><input id="xaa" data-xi="ad|auto" type="number" min="0" max="60" value="${d.auto}"><small class="mu">0 = se queda hasta cerrar</small></div></div>`:`<label>Dónde aparece la bandita</label><div class="xplc">${PLACES.map(p=>`<label class="chk"><input type="checkbox" data-xi="adp|${p[0]}" ${d.places.includes(p[0])?'checked':''}> ${p[1]}</label>`).join('')}</div>`}
 <div class="g2"><div><label>Desde (opcional)</label><input id="xaf1" data-xi="ad|from" type="date" value="${E(d.from)}"></div><div><label>Hasta (opcional)</label><input id="xaf2" data-xi="ad|to" type="date" value="${E(d.to)}"></div></div>
 <label class="chk"><input type="checkbox" data-xi="adp|_active" ${d.active?'checked':''}> Activo</label>
 <div class="row" style="margin-top:10px"><button type="button" class="btn" data-xa="ad-save">💾 ${d.id?'Guardar cambios':'Guardar anuncio'}</button><button type="button" class="btn o" data-xa="ad-prev">👁 Ver cómo se ve</button>${d.id||d.title?'<button type="button" class="btn x" data-xa="ad-new">Empezar de nuevo</button>':''}</div>`}
async function adSave(){const d=ADD;if(!d.title.trim())return alert('Escribe un título.');if(!d.body.trim()&&!d.nid)return alert('Escribe el mensaje o elige un negocio.');
 const rec={title:d.title.trim().slice(0,60),body:d.body.trim().slice(0,140),btn:(d.btn||'Ver más').trim().slice(0,24),link:d.link||'',nid:d.nid||'',img:okU(d.img)?d.img:'',kind:d.kind,trig:d.trig,delay:clampN(d.delay,5,600,30),clicks:clampN(d.clicks,1,20,1),places:d.places.length?d.places:['all'],freq:d.freq,auto:clampN(d.auto,0,60,0),from:d.from||'',to:d.to||'',active:!!d.active,ts:Date.now()};
 if(d.id){await updateDoc(dc('ads',d.id),rec)}else await addDoc(col('ads'),rec);ADD=adNew();C.toast('✓ Anuncio guardado');C.redraw()}
/* ====================================================================
   AVISOS DEL TELÉFONO (notificaciones)
   ==================================================================== */
const canN=()=>'Notification' in window;
function askAvisos(force){if(!canN()||Notification.permission!='default'||$('#xav')||lsg('sg_ps')||lsg('sg_avdone'))return;if(!force&&(sg('sg_avd')||Date.now()-(+lsg('sg_avdt')||0)<7*864e5))return;
 const d=document.createElement('div');d.id='xav';d.className='xsheet';
 d.innerHTML=`<div class="xbox2"><span class="xgem">🔔</span><h2>Activa los avisos</h2><ul class="xben"><li>📅 Cuando haya una actividad nueva</li><li>💬 Cuando alguien comente o te escriba</li><li>🌸 Novedades de la comunidad</li></ul><button type="button" class="btn big" data-xa="av-go">🔔 Activar avisos</button><button type="button" class="xlnk" data-xa="av-no">Ahora no</button></div>`;document.body.appendChild(d)}
async function avGo(){const d=$('#xav');try{const r=await Notification.requestPermission();if(d)d.remove();if(r=='granted'){pushSub();sys('SOY GEMA','¡Listo! Ya te avisaremos de lo nuevo 🌸','hola');C.toast('✓ Avisos activados')}else C.toast('Los avisos quedaron desactivados. Puedes cambiarlo en los ajustes del navegador.')}catch(x){if(d)d.remove()}}
async function sys(title,body,tag,url){try{const o={body,icon:'icon-192.png',badge:'icon-192.png',tag:tag||'sg',renotify:true,data:{url:url||'./'},vibrate:[120,60,120]};const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration();if(reg)return reg.showNotification(title,o);new Notification(title,o)}catch(x){}}
function say(title,body,tag){if(canN()&&Notification.permission=='granted'&&document.hidden)sys(title,body,tag);else C.toast(title+': '+body)}
/* Detecta lo nuevo (la primera vez solo toma nota, sin avisar) */
function seenGet(){try{return JSON.parse(localStorage.getItem('sg_seen')||'null')}catch(x){return null}}
function scan(){const S=C.S(),me=C.me();let st=seenGet()||{};let out=[];const mark=(k,ids)=>{if(!ids.length)return[];const had=st[k]!==undefined,old=new Set(st[k]||[]);const fresh=ids.filter(i=>!old.has(i));st[k]=[...new Set([...(st[k]||[]),...ids])].slice(-400);return had?fresh:[]};
 const e=mark('ev',S.events.filter(x=>!x.draft).map(x=>x.id));e.forEach(i=>{const x=S.events.find(y=>y.id==i);out.push(['📅 Nueva actividad',x?x.title:'Mira lo nuevo','ev'])});
 if(me){const mine=S.notes.filter(n=>(n.to=='all'||n.to==String(me.id))&&n.by!=String(me.id));const n=mark('nt',mine.map(x=>x.id));n.forEach(i=>{const x=mine.find(y=>y.id==i),u=S.users.find(y=>String(y.id)==String(x.by));out.push(['🌸 '+(u?u.name.split(' ')[0]:'SOY GEMA'),(x.text||'Tienes un aviso'),'nt'+i])})}
 if(C.admin()){const v=mark('vo',S.voices.map(x=>x.id));if(v.length)out.push(['💬 Voces',v.length==1?'Hay un comentario nuevo.':'Hay '+v.length+' comentarios nuevos.','vo']);
  const vp=mark('vp',VP.map(x=>x.id));if(vp.length)out.push(['📥 Mensaje por decidir','Llegó un mensaje sin emoción.','vp']);
  const rs=mark('rs',S.res.filter(x=>x.st=='pendiente'||x.st=='espera').map(x=>x.id));if(rs.length)out.push(['🎟️ Nueva reserva',rs.length==1?'Hay una reserva nueva.':'Hay '+rs.length+' reservas nuevas.','rs']);
  const ng=mark('ng',N.all.filter(x=>x.ok===false).map(x=>x.id));if(ng.length)out.push(['🛍️ Negocio por aprobar','Una emprendedora agregó su negocio.','ng'])}
 try{localStorage.setItem('sg_seen',JSON.stringify(st))}catch(x){}
 if(out.length>3)out=[['🌸 SOY GEMA','Tienes '+out.length+' novedades.','multi']];out.forEach(o=>say(o[0],o[1],o[2]))}
let scanT=null;const scanSoon=()=>{clearTimeout(scanT);scanT=setTimeout(()=>{try{scan()}catch(x){console.warn(x)}},1500)};

/* ====================================================================
   LINK DIRECTO PARA EMPRENDEDORAS
   ==================================================================== */
const deep=()=>/[#?&]negocio(\b|=|$)/.test(location.hash+location.search);
function deepOpen(){if(!deep())return;closeIns();openNeg();negStart()}
const nidOf=()=>{const m=/#n=([\w-]+)/.exec(location.hash);return m?m[1]:''};
function goNid(){const id=nidOf();if(!id)return false;const b=N.list.find(x=>x.id==id)||(C.admin()&&N.all.find(x=>x.id==id));if(!b)return false;closeIns();$('#xneg')&&$('#xneg').classList.remove('on');openDetail(id);try{history.replaceState(null,'',location.pathname+location.search)}catch(x){}return true}
addEventListener('hashchange',()=>{goNid();deepOpen()});
try{navigator.serviceWorker&&navigator.serviceWorker.addEventListener('message',e=>{if(e.data&&e.data.go){try{const u=new URL(e.data.go,location.href);if(u.hash){location.hash=u.hash;if(u.hash==location.hash)goNid()}}catch(x){}}})}catch(x){}
addEventListener('hashchange',()=>setTimeout(deepOpen,50));
setTimeout(deepOpen,1000);
/* ====================================================================
   BARRA INFERIOR DINÁMICA
   ==================================================================== */
let gi=0,gT=null;
function gmsgs(){const S=C.S(),L=adBand();const ev=(S.events||[]).filter(x=>!x.draft&&x.dISO&&x.dISO>=new Date().toISOString().slice(0,10)).sort((a,b)=>a.dISO<b.dISO?-1:1)[0];
 if(ev){const d=Math.round((new Date(ev.dISO+'T12:00')-Date.now())/864e5);L.push(['📅',(d<=0?'¡Hoy! ':d==1?'¡Mañana! ':'En '+d+' días: ')+ev.title,'#eventos'])}
 L.push(['💎','Brillamos juntas','#inicio']);L.push(['🛍️','Agrega tu negocio gratis','neg']);L.push(['💬','Cuéntanos cómo te sientes','#voces']);
 if(!knownApp()&&isPhone())L.push(['📲','Instala la app','ins']);
 if(!knownAv())L.push(['🔔','Activa los avisos','av']);return L}
function gbar(){let b=$('#gbar');if(!b){b=document.createElement('div');b.id='gbar';b.innerHTML='<span class="gsp"></span><button type="button" class="gm"><span class="gt"></span><span class="gd"></span></button>';if(/netlify\.app$/.test(location.hostname))b.classList.add('nl');document.body.appendChild(b);const fit=()=>{try{const r=document.documentElement.style;r.setProperty('--gh',Math.ceil(b.getBoundingClientRect().height)+'px');r.setProperty('--gx','0px');const pb=document.getElementById('pb');if(pb&&getComputedStyle(pb).display!='none'){const ov=Math.ceil(pb.getBoundingClientRect().bottom-b.getBoundingClientRect().top);if(ov>0&&ov<120)r.setProperty('--gx',(ov+6)+'px')}}catch(x){}};setInterval(()=>{try{fit()}catch(x){}},2500);fit();addEventListener('resize',fit);addEventListener('orientationchange',()=>setTimeout(fit,300));setTimeout(fit,400);setTimeout(fit,1500);try{new ResizeObserver(fit).observe(b)}catch(x){}
  b.querySelector('.gm').onclick=()=>{const m=gmsgs()[gi%gmsgs().length];if(!m)return;if(m[2]=='neg'){openNeg();negStart()}else if(m[2]=='ins')openIns();else if(m[2]=='av')askAvisos(true);else if(m[2].startsWith('n:'))openDetail(m[2].slice(2));else if(m[2].startsWith('ad:'))adGo(m[2].slice(3));else location.hash=m[2]}}
 const L=gmsgs(),m=L[gi%L.length],t=b.querySelector('.gt');t.style.animation='none';void t.offsetWidth;t.style.animation='';t.textContent=m[0]+' '+m[1];b.querySelector('.gd').innerHTML=L.map((x,i)=>`<i class="${i==gi%L.length?'on':''}"></i>`).join('')}
setTimeout(()=>{gbar();gT=setInterval(()=>{gi++;gbar()},5000)},1500);
insInit();
setTimeout(pushSub,3000);setInterval(pushSub,60000);
setTimeout(()=>{if(isStd())askAvisos()},4500);

/* ====================================================================
   PUNTOS DE ENGANCHE CON app.js
   ==================================================================== */
return{
 startAdmin,stopAdmin,evExtraH,raffleH,negAdminH,vocesAdminH,promoH,askAvisos,openIns,emoOf,
 installBtn:()=>(isStd()?'':'<button class="btn" data-xa="ins-open">📲 Instalar la app</button>'),
 avisosBtn:()=>(canN()&&Notification.permission!='granted'?'<button class="btn o" data-xa="avisos">🔔 Activar avisos</button>':''),
 autoMail,helpMenu,storyH,storyAdminH,memberH:()=>`<div class="xwrap">${ownerH()}${dirH()}</div>`,helpForm,
 busy:()=>T.busy,
 after(){paintRec();negFill()},
 tick(){negFill();autoRun();scanSoon();if(nidOf())goNid()},
 recentOk:()=>N.list.length
}}
