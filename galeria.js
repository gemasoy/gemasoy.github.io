/* SOY GEMA · Galerías de fotos de eventos (archivo NUEVO; no toca nada existente)
   - La administración sube fotos y las vincula a un evento.
   - Cuando el evento ya pasó, al tocarlo se abre su galería. */
import {collection,doc,onSnapshot,addDoc,updateDoc,deleteDoc,arrayUnion} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';

export function initGaleria(C){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],E=x=>C.esc(x==null?'':x),db=C.db;
const col=n=>collection(db,n),dc=(n,i)=>doc(db,n,String(i));
const GL=[];let busy='',openG=new Set(),form={title:'',ev:''};

onSnapshot(col('galleries'),s=>{GL.length=0;s.docs.forEach(d=>GL.push({id:d.id,...d.data()}));GL.sort((a,b)=>(b.ts||0)-(a.ts||0));C.refresh();C.redraw()},e=>console.warn('Firestore:',e.code));

const forEvent=id=>GL.find(g=>g.ev==id&&(g.photos||[]).length)||null;
const hasGal=id=>!!forEvent(id);

/* ---------- Vista pública (evento que ya pasó) ---------- */
function ensure(id,cls){let m=document.getElementById(id);if(!m){m=document.createElement('div');m.id=id;m.className='modal';m.innerHTML='<div class="box '+(cls||'w')+'"><button class="close" data-gc>&times;</button><div class="gin"></div></div>';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-gc]'))m.classList.remove('on')})}return m}
function openPast(e){const g=forEvent(e.id),m=ensure('gview'),ph=g?g.photos:[],img=C.ev.img(e);
 m.querySelector('.gin').innerHTML=`<span class="tag r">Evento pasado</span><h2 style="margin:6px 0 4px">${E(e.title)}</h2><div class="meta">${C.ev.meta(e)}</div>
 <p class="row" style="margin:10px 0"><a class="btn s" href="#certificados" data-gc>🏅 Buscar mi certificado</a></p>
 ${g?`<h4 class="sech">📸 Así quedó</h4><div class="ggrid">${ph.map((u,i)=>`<button type="button" class="gph" data-gi="${i}" aria-label="Foto ${i+1}"><img src="${E(u)}" alt="" loading="lazy"></button>`).join('')}</div>`:`${img?`<img src="${E(img)}" alt="" style="width:100%;border-radius:14px;max-height:300px;object-fit:${C.ev.mode(e)=='auto'?'contain':'cover'}">`:''}<p class="mu" style="margin-top:10px">Pronto compartiremos las fotos de este evento. 📷</p>`}
 ${e.desc?`<p style="margin-top:14px">${E(e.desc).replace(/\n/g,'<br>')}</p>`:''}${C.ev.more(e)}${C.ev.guests(e)}`;
 m.querySelectorAll('[data-gi]').forEach(b=>b.onclick=()=>lightbox(ph,+b.dataset.gi));
 m.classList.add('on')}

let lb={l:[],i:0};
function lightbox(l,i){lb={l,i};let m=document.getElementById('glb');if(!m){m=document.createElement('div');m.id='glb';m.className='glb';m.innerHTML='<button class="gx" data-l="x" aria-label="Cerrar">&times;</button><button class="gn gp" data-l="p" aria-label="Anterior">‹</button><img alt=""><button class="gn gq" data-l="n" aria-label="Siguiente">›</button><span class="gcnt"></span>';document.body.appendChild(m);
 m.addEventListener('click',e=>{const k=e.target.closest('[data-l]');if(k){const d=k.dataset.l;if(d=='x')m.classList.remove('on');else go(d=='n'?1:-1);return}if(e.target===m)m.classList.remove('on')});
 let sx=0;m.addEventListener('touchstart',e=>{sx=e.touches[0].clientX},{passive:true});m.addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx;if(Math.abs(dx)>50)go(dx<0?1:-1)});
 document.addEventListener('keydown',e=>{if(!m.classList.contains('on'))return;if(e.key=='Escape')m.classList.remove('on');if(e.key=='ArrowRight')go(1);if(e.key=='ArrowLeft')go(-1)})}
 m.classList.add('on');show()}
function go(d){lb.i=(lb.i+d+lb.l.length)%lb.l.length;show()}
function show(){const m=document.getElementById('glb');m.querySelector('img').src=lb.l[lb.i];m.querySelector('.gcnt').textContent=(lb.i+1)+' / '+lb.l.length}

/* ---------- Administración ---------- */
function adminH(){const evs=C.S().events;
 return`<div class="card"><h3>📸 Nueva galería de fotos</h3><p class="mu">Crea una galería, súbele las fotos y vincúlala a un evento. Cuando el evento ya haya pasado, al tocarlo en la página se abre esta galería.</p>
 <label>Evento vinculado</label><select data-gi2="ev"><option value="">— Elige el evento —</option>${evs.map(e=>`<option value="${E(e.id)}" ${form.ev==e.id?'selected':''}>${E(e.title)} · ${E(e.date||'')}</option>`).join('')}</select>
 <label>Título de la galería <span class="mu">(si lo dejas vacío usa el nombre del evento)</span></label><input data-gi2="title" value="${E(form.title)}" maxlength="80" placeholder="Ej.: Así brilló nuestro encuentro">
 <label>Fotos <span class="mu">(puedes elegir varias a la vez)</span></label><input type="file" id="gnf" accept="image/*" multiple>
 <p class="row"><button type="button" class="btn" data-ga="create" ${busy?'disabled':''}>${busy=='new'?'Subiendo…':'Crear galería y subir fotos'}</button></p></div>`+
 (GL.length?GL.map(g=>galH(g,evs)).join(''):'<p class="mu">Todavía no hay galerías.</p>')}
function galH(g,evs){const e=evs.find(x=>x.id==g.ev),ph=g.photos||[];
 return`<details class="card xacc" data-gd="${E(g.id)}" ${openG.has(g.id)?'open':''}><summary><h3>📸 ${E(g.title||(e&&e.title)||'Galería')} <span class="mu">· ${ph.length} fotos</span></h3></summary><div class="xab">
 <p class="mu" style="margin-top:0">${e?'Vinculada a: <b>'+E(e.title)+'</b>':'<b style="color:#c0392b">Sin evento vinculado</b> (no se verá en la página)'}</p>
 <label>Evento vinculado</label><select data-gv="${E(g.id)}">${'<option value="">— Sin evento —</option>'+evs.map(x=>`<option value="${E(x.id)}" ${g.ev==x.id?'selected':''}>${E(x.title)} · ${E(x.date||'')}</option>`).join('')}</select>
 <div class="ggrid sm">${ph.map((u,i)=>`<div class="gph"><img src="${E(u)}" alt="" loading="lazy"><button type="button" class="gdel" data-ga="rm:${E(g.id)}:${i}" aria-label="Quitar foto">✕</button></div>`).join('')||'<p class="mu">Sin fotos.</p>'}</div>
 <label>Agregar más fotos</label><input type="file" data-gadd="${E(g.id)}" accept="image/*" multiple>
 <p class="row">${busy==g.id?'<span class="mu">Subiendo fotos…</span>':''}<button type="button" class="btn x s" data-ga="del:${E(g.id)}">Eliminar galería</button></p>
 <p class="mu">«Eliminar galería» no borra el evento, solo la galería.</p></div></details>`}

async function upMany(files,label){const urls=[];let n=0;for(const f of files){n++;C.toast('Subiendo foto '+n+' de '+files.length+'…');try{urls.push(await C.upFile(f,'galerias'))}catch(x){break}}return urls}

document.addEventListener('click',async e=>{const t=e.target.closest('[data-ga]');if(!t||!C.admin())return;const[k,...r]=t.dataset.ga.split(':');
 try{
 if(k=='create'){const f=$('#gnf'),files=f&&f.files?[...f.files]:[];if(!form.ev)return alert('Elige el evento al que pertenece la galería.');if(!files.length)return alert('Elige al menos una foto.');
  busy='new';C.redraw(true);const urls=await upMany(files);busy='';if(!urls.length){C.redraw(true);return}
  const ev=C.S().events.find(x=>x.id==form.ev);await addDoc(col('galleries'),{ev:form.ev,title:(form.title||'').trim()||(ev&&ev.title)||'Galería',photos:urls,ts:Date.now()});form={title:'',ev:''};C.toast('✓ Galería creada con '+urls.length+' fotos');C.redraw(true)}
 if(k=='rm'){const g=GL.find(x=>x.id==r[0]);if(!g||!confirm('¿Quitar esta foto de la galería?'))return;const ph=(g.photos||[]).slice();ph.splice(+r[1],1);openG.add(g.id);await updateDoc(dc('galleries',g.id),{photos:ph});C.toast('✓ Foto quitada')}
 if(k=='del'){if(!confirm('¿Eliminar esta galería? Las fotos dejan de verse en la página.'))return;await deleteDoc(dc('galleries',r[0]));C.toast('✓ Galería eliminada')}
 }catch(x){busy='';alert('No se pudo: '+(x.code||x.message));C.redraw(true)}});
document.addEventListener('input',e=>{const t=e.target,k=t.dataset&&t.dataset.gi2;if(k)form[k]=t.value});
document.addEventListener('change',async e=>{const t=e.target,d=t.dataset||{};if(!C.admin())return;
 if(d.gi2=='ev'){form.ev=t.value;const ev=C.S().events.find(x=>x.id==t.value);if(ev&&!form.title){form.title=ev.title||'';C.redraw(true)}}
 if(d.gv){try{await updateDoc(dc('galleries',d.gv),{ev:t.value});openG.add(d.gv);C.toast('✓ Vinculada')}catch(x){alert('No se pudo: '+(x.code||x.message))}}
 if(d.gadd&&t.files&&t.files.length){const id=d.gadd;busy=id;openG.add(id);C.redraw(true);try{const urls=await upMany([...t.files]);if(urls.length)await updateDoc(dc('galleries',id),{photos:arrayUnion(...urls)});C.toast('✓ '+urls.length+' fotos agregadas')}catch(x){alert('No se pudo: '+(x.code||x.message))}busy='';C.redraw(true)}});
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.gd;if(k)e.target.open?openG.add(k):openG.delete(k)},true);

return{adminH,openPast,hasGal,forEvent,count:()=>GL.length}}
