/* SOY GEMA · TIENDA DE GEMAS (archivo NUEVO; no toca nada existente)
   Público: catálogo, carrito, compra, formas de pago (transferencia con lista de bancos / efectivo),
            comprobante por WhatsApp o adjunto, seguimiento de la compra, factura PDF, ventana de bienvenida.
   Administración: productos, ajustes y cuentas, pedidos, validar compra (fecha de entrega + factura PDF + correo). */
import {collection,doc,onSnapshot,setDoc,updateDoc,deleteDoc,getDoc,query,where,runTransaction} from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import {K} from './invite.js';
import {certDef} from './cert.js';

export function initTienda(C){
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)],E=x=>C.esc(x==null?'':x),db=C.db;
const col=n=>collection(db,n),dc=(n,i)=>doc(db,n,String(i));
const PUSH_URL=(location.hostname.endsWith('netlify.app')?'':'https://soygema.netlify.app')+'/.netlify/functions/push';
const SITE='https://gemasoy.github.io';
const ALF='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const rnd=n=>{try{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n}catch(x){return Math.floor(Math.random()*n)}};
const newCode=()=>'TG-'+Array.from({length:8},()=>ALF[rnd(ALF.length)]).join('');
const money=n=>'RD$ '+Number(n||0).toLocaleString('es-DO',{minimumFractionDigits:0,maximumFractionDigits:2});
const digits=t=>String(t||'').replace(/\D/g,''),waNum=t=>{const d=digits(t);return(d.length==10?'1':'')+d};
const waLink=(num,text)=>{const n=waNum(num);return n.length>=10?'https://wa.me/'+n+'?text='+encodeURIComponent(text):''};
const lsg=k=>{try{return localStorage.getItem(k)}catch(x){return null}},lss=(k,v)=>{try{localStorage.setItem(k,v)}catch(x){}};
const fdate=ts=>{try{return new Date(ts).toLocaleDateString('es-DO',{day:'numeric',month:'long',year:'numeric'})}catch(x){return''}};
const isoLong=s=>{const p=String(s||'').split('-');return p.length==3?(+p[2])+' de '+C.MESES[+p[1]-1]+' de '+p[0]:String(s||'')};
const copy=async t=>{try{await navigator.clipboard.writeText(t)}catch(x){const i=document.createElement('input');i.value=t;document.body.appendChild(i);i.select();try{document.execCommand('copy')}catch(z){}i.remove()}C.toast('✓ Copiado')};
const PAYN={transferencia:'🏦 Transferencia bancaria',efectivo:'💵 Efectivo'};
const STN={nueva:['⏳','Esperando tu pago','w'],revision:['📎','Comprobante recibido · en revisión','b'],validada:['✅','Compra confirmada','g'],entregada:['📦','Entregada','g'],cancelada:['✖','Cancelada','r']};

/* ================= DATOS EN VIVO ================= */
const DEF={on:true,popup:true,wa:'',pays:{transfer:true,cash:true},pickup:true,deliv:true,cashNote:'',delivNote:'',pickNote:'',banks:[],bizName:'SOY GEMA',bizInfo:'',foot:'¡Gracias por tu compra! Cada mujer es una gema. 💎'};
let CFG={...DEF},PR=[],ALLP=[],ORD=[],adminSubs=[],cart=[];
try{cart=JSON.parse(lsg('sg_cart')||'[]').filter(x=>x&&x.id&&x.q>0)}catch(x){cart=[]}
const saveCart=()=>lss('sg_cart',JSON.stringify(cart));
const mergeCfg=d=>({...DEF,...d,pays:{...DEF.pays,...(d&&d.pays||{})},banks:Array.isArray(d&&d.banks)?d.banks:[]});
onSnapshot(doc(db,'settings','shop'),s=>{CFG=mergeCfg(s.exists()?s.data():{});paint();maybePop();C.redraw()},e=>console.warn('Firestore:',e.code));
onSnapshot(query(col('products'),where('active','==',true)),s=>{PR=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.feat?1:0)-(a.feat?1:0)||(b.ts||0)-(a.ts||0));paint();maybePop()},e=>console.warn('Firestore:',e.code));
const prod=id=>(PR.find(p=>p.id==id)||ALLP.find(p=>p.id==id));
const stockOf=p=>(p.stock===undefined||p.stock===null||p.stock==='')?Infinity:Math.max(0,+p.stock||0);
const shopOn=()=>CFG.on!==false&&PR.length>0;

/* ================= UTILIDADES DE VENTANAS ================= */
function modal(id,cls){let m=document.getElementById(id);if(!m){m=document.createElement('div');m.id=id;m.className='modal';m.innerHTML='<div class="box '+(cls||'')+'"><button class="close" data-tc>&times;</button><div class="tin"></div></div>';document.body.appendChild(m);m.addEventListener('click',e=>{if(e.target===m||e.target.closest('[data-tc]'))closeM(m)})}return m}
let unsubOrder=null;
function closeM(m){m.classList.remove('on');if(m.id=='tpay'&&unsubOrder){unsubOrder();unsubOrder=null}}
const setM=(id,html,cls)=>{['tdet','tcart','tpay','tlook','tpop'].forEach(x=>{if(x!=id){const o=document.getElementById(x);if(o)closeM(o)}});const m=modal(id,cls);m.querySelector('.tin').innerHTML=html;m.classList.add('on');return m};
const photo=p=>(p.photos&&p.photos[0])||'';
const phHTML=(p,c)=>photo(p)?`<img src="${E(photo(p))}" alt="${E(p.name)}" loading="lazy" class="${c||''}">`:`<div class="tnoimg ${c||''}">💎</div>`;

/* ================= PÁGINA PÚBLICA ================= */
let TCAT='';
function cartCount(){return cart.reduce((a,x)=>a+x.q,0)}
function cartLines(){return cart.map(x=>({p:prod(x.id),q:x.q})).filter(l=>l.p&&l.p.active!==false).map(l=>({...l,q:Math.min(l.q,Math.max(1,stockOf(l.p)===Infinity?l.q:stockOf(l.p)))}))}
const cartTotal=()=>cartLines().reduce((a,l)=>a+(+l.p.price||0)*l.q,0);
function paint(){const sec=$('#tienda');if(!sec)return;const vis=shopOn();sec.style.display=vis?'':'none';$$('[data-tnav]').forEach(a=>a.style.display=vis?'':'none');document.body.classList.toggle('has-shop',vis);
 if(!vis){const f=$('#tfab');if(f)f.style.display='none';return}
 const cats=[...new Set(PR.map(p=>(p.cat||'').trim()).filter(Boolean))],list=PR.filter(p=>!TCAT||(p.cat||'').trim()==TCAT);
 const my=myOrders();
 $('#tshop').innerHTML=`<div class="ttools">${cats.length>1?`<div class="tchips"><button type="button" class="chip ${TCAT?'':'on'}" data-t="cat:">Todo</button>${cats.map(c=>`<button type="button" class="chip ${TCAT==c?'on':''}" data-t="cat:${E(c)}">${E(c)}</button>`).join('')}</div>`:'<span></span>'}<button type="button" class="btn o s" data-t="look">🧾 ${my.length?'Mis compras ('+my.length+')':'Ver mi compra'}</button></div>
 <div class="tgrid">${list.map(p=>{const out=stockOf(p)<=0;return`<div class="tcard ${out?'out':''}" data-t="open:${E(p.id)}">${p.feat?'<span class="tbadge">⭐ Favorito</span>':''}<div class="timgw">${phHTML(p)}${out?'<span class="tsold">Agotado</span>':''}</div><div class="tbody"><b>${E(p.name)}</b>${p.desc?`<p class="mu">${E(p.desc)}</p>`:''}<div class="trow"><span class="tprice">${money(p.price)}</span><button type="button" class="btn s" data-t="add:${E(p.id)}" ${out?'disabled':''}>${out?'Agotado':'Agregar 🛒'}</button></div></div></div>`}).join('')}</div>`;
 fab()}
function fab(){let f=$('#tfab');if(!f){f=document.createElement('button');f.id='tfab';f.type='button';f.dataset.t='cart';document.body.appendChild(f)}const n=cartCount();f.style.display=n&&shopOn()?'flex':'none';f.innerHTML=`🛒 <b>${n}</b> <span>${money(cartTotal())}</span>`}
const myOrders=()=>{try{return JSON.parse(lsg('sg_orders')||'[]')}catch(x){return[]}};
const addMine=c=>{const l=myOrders().filter(x=>x!=c);l.unshift(c);lss('sg_orders',JSON.stringify(l.slice(0,15)))};

/* ----- detalle de producto ----- */
function openProd(id){const p=prod(id);if(!p)return;const out=stockOf(p)<=0,ph=p.photos||[];let q=1;
 const m=setM('tdet',`<div class="tdet"><div class="tmain">${phHTML(p,'big')}</div>${ph.length>1?`<div class="tthumbs">${ph.map((u,i)=>`<button type="button" data-t="ph:${i}" class="${i?'':'on'}"><img src="${E(u)}" alt=""></button>`).join('')}</div>`:''}
 <h2 style="margin:10px 0 4px">${E(p.name)}</h2><div class="tprice big">${money(p.price)}</div>${p.cat?`<span class="tag">${E(p.cat)}</span>`:''}
 ${p.desc?`<p style="margin-top:10px">${E(p.desc).replace(/\n/g,'<br>')}</p>`:''}${stockOf(p)!==Infinity&&!out?`<p class="mu">Quedan ${stockOf(p)} disponibles</p>`:''}
 ${out?'<div class="notice"><b>Agotado</b> por ahora.</div>':`<div class="tqty"><button type="button" data-t="q:-1">−</button><b id="tq">1</b><button type="button" data-t="q:1">+</button></div><button type="button" class="btn big" data-t="addq:${E(p.id)}">Agregar al carrito 🛒</button>`}</div>`);
 m._q=1;m._p=p}

function addCart(id,q){const p=prod(id);if(!p)return;const have=(cart.find(x=>x.id==id)||{q:0}).q,max=stockOf(p);const nq=Math.min(have+(q||1),max===Infinity?99:max);if(nq<=have&&max!==Infinity)return C.toast('No hay más unidades disponibles');
 const l=cart.find(x=>x.id==id);if(l)l.q=nq;else cart.push({id,q:nq});saveCart();fab();C.toast('✓ Agregado al carrito')}

/* ----- carrito ----- */
function openCart(){const L=cartLines();
 if(!L.length){setM('tcart','<h2 style="margin:0 0 8px">🛒 Tu carrito</h2><p class="mu">Está vacío. ¡Elige algo bonito de la tienda!</p><button type="button" class="btn" data-tc>Ver la tienda</button>');return}
 setM('tcart',`<h2 style="margin:0 0 10px">🛒 Tu carrito</h2>${L.map(l=>`<div class="tline"><div class="tth">${phHTML(l.p)}</div><div style="flex:1;min-width:0"><b>${E(l.p.name)}</b><br><span class="mu">${money(l.p.price)}</span><div class="tqty s"><button type="button" data-t="cq:${E(l.p.id)}:-1">−</button><b>${l.q}</b><button type="button" data-t="cq:${E(l.p.id)}:1">+</button><button type="button" class="tdel" data-t="crm:${E(l.p.id)}" aria-label="Quitar">🗑</button></div></div><b>${money(l.p.price*l.q)}</b></div>`).join('')}
 <div class="ttot"><span>Total</span><b>${money(cartTotal())}</b></div><p class="row"><button type="button" class="btn o" data-tc>Seguir comprando</button><button type="button" class="btn" data-t="checkout">Continuar ✨</button></p>`)}

/* ----- datos del comprador y forma de pago ----- */
let CK={name:'',tel:'',ced:'',mail:'',mode:'',addr:'',note:'',pay:''};
function checkoutH(){const me=C.me&&C.me();if(me){CK.name=CK.name||me.name||'';CK.tel=CK.tel||me.tel||'';CK.mail=CK.mail||me.mail||''}
 const modes=[CFG.pickup!==false&&['pickup','🏪 Retiro / punto de entrega'],CFG.deliv!==false&&['deliv','🚚 Entrega a domicilio']].filter(Boolean),pays=[CFG.pays.transfer&&'transferencia',CFG.pays.cash&&'efectivo'].filter(Boolean);
 if(!pays.length)pays.push('efectivo');if(!CK.mode||!modes.some(m=>m[0]==CK.mode))CK.mode=(modes[0]||['pickup'])[0];if(!pays.includes(CK.pay))CK.pay=pays[0];
 const L=cartLines();
 return`<h2 style="margin:0 0 4px">Tus datos</h2><p class="mu" style="margin:0 0 6px">${L.length} ${L.length==1?'producto':'productos'} · <b>${money(cartTotal())}</b></p>
 <label>Nombre completo *</label><input data-tk="name" value="${E(CK.name)}" autocomplete="name">
 <label>Teléfono (con WhatsApp) *</label><input data-tk="tel" value="${E(CK.tel)}" inputmode="tel" autocomplete="tel">
 <div class="g2"><div><label>Cédula <span class="mu">(opcional)</span></label><input data-tk="ced" value="${E(CK.ced)}" inputmode="numeric"></div><div><label>Correo <span class="mu">(te enviamos la factura)</span></label><input data-tk="mail" type="email" value="${E(CK.mail)}" autocomplete="email"></div></div>
 ${modes.length>1?`<label>¿Cómo recibes tu compra?</label><div class="topts">${modes.map(([v,t])=>`<label class="topt ${CK.mode==v?'on':''}"><input type="radio" name="tmode" value="${v}" data-tk="mode" ${CK.mode==v?'checked':''}> ${t}</label>`).join('')}</div>`:''}
 ${CK.mode=='deliv'?`<label>Dirección de entrega *</label><textarea data-tk="addr" rows="2" placeholder="Calle, número, sector, ciudad">${E(CK.addr)}</textarea>${CFG.delivNote?`<p class="mu">${E(CFG.delivNote)}</p>`:''}`:(CFG.pickNote?`<p class="mu">${E(CFG.pickNote)}</p>`:'')}
 <label>Forma de pago</label><div class="topts">${pays.map(v=>`<label class="topt ${CK.pay==v?'on':''}"><input type="radio" name="tpay" value="${v}" data-tk="pay" ${CK.pay==v?'checked':''}> ${PAYN[v]}</label>`).join('')}</div>
 <label>Nota <span class="mu">(opcional)</span></label><input data-tk="note" value="${E(CK.note)}" maxlength="200" placeholder="Algo que debamos saber">
 <p style="margin-top:14px" class="row"><button type="button" class="btn o" data-t="cart">← Carrito</button><button type="button" class="btn big" id="tgo" data-t="place">Ir a pagar →</button></p>`}

async function place(){const L=cartLines();if(!L.length)return alert('Tu carrito está vacío.');
 const n=CK.name.trim(),t=CK.tel.trim();if(n.length<2)return alert('Escribe tu nombre completo.');if(digits(t).length<7)return alert('Escribe un teléfono válido (con WhatsApp).');
 if(CK.mail.trim()&&!/^\S+@\S+\.\S+$/.test(CK.mail.trim()))return alert('El correo no parece correcto. Revísalo o déjalo vacío.');
 if(CK.mode=='deliv'&&CK.addr.trim().length<6)return alert('Escribe la dirección de entrega.');
 for(const l of L){if(stockOf(l.p)<l.q)return alert('«'+l.p.name+'» ya no tiene suficientes unidades. Ajusta tu carrito.')}
 const code=newCode(),me=C.me&&C.me(),o={code,items:L.map(l=>({id:l.p.id,n:String(l.p.name).slice(0,80),p:+l.p.price||0,q:l.q})),total:Math.round(cartTotal()*100)/100,name:n.slice(0,100),tel:t.slice(0,25),ced:CK.ced.trim().slice(0,20),mail:CK.mail.trim().slice(0,80),addr:CK.mode=='deliv'?CK.addr.trim().slice(0,300):'',deliv:CK.mode=='deliv'?'deliv':'pickup',pay:CK.pay,bank:'',note:CK.note.trim().slice(0,200),uid:me&&me.uid?me.uid:'',ts:Date.now(),st:'nueva'};
 const b=$('#tgo');if(b){b.disabled=true;b.textContent='Creando tu compra…'}
 try{await setDoc(dc('orders',code),o);addMine(code);cart=[];saveCart();fab();
  try{window.sgPush&&window.sgPush('admin',{title:'🛍️ Nueva compra',body:o.name+' · '+money(o.total)+' · #'+code,url:'./'})}catch(z){}
  openOrder(code,true)}catch(x){if(b){b.disabled=false;b.textContent='Ir a pagar →'}alert('No se pudo crear la compra: '+(x.code||x.message))}}

/* ----- pantalla de la compra: pago, comprobante, estado y factura ----- */
const SEL={};
function waMsg(o,bank){return'Hola, soy '+o.name+'. Hice la compra *'+o.code+'* en la Tienda de Gemas de SOY GEMA por '+money(o.total)+(o.pay=='transferencia'?(bank?' (transferencia a '+bank+')':' (transferencia)'):' (pago en efectivo)')+':\n'+(o.items||[]).map(i=>'• '+i.q+' × '+i.n).join('\n')+'\n'+(o.pay=='transferencia'?'Te envío mi comprobante de pago. 💎':'Quedo atenta a la confirmación. 💎')}
function orderH(o,fresh){const st=o.st||'nueva',S=STN[st]||STN.nueva,banks=CFG.banks||[],bi=SEL[o.code],bk=banks[bi]||null,wa=CFG.wa;
 let pay='';
 if(st=='nueva'||st=='revision'){
  if(o.pay=='transferencia'){
   pay=`<div class="tpayc"><h3 style="margin:0 0 4px">${st=='revision'?'Tu comprobante':'Paga por transferencia'}</h3>
   ${st=='revision'?`<div class="notice ok">📎 <b>Comprobante recibido.</b> Lo estamos revisando y te confirmamos en cuanto lo validemos.</div>`:''}
   ${banks.length?`<p class="mu" style="margin:0 0 8px">Elige el banco al que vas a transferir <b>${money(o.total)}</b>:</p><div class="tbanks">${banks.map((b,i)=>`<button type="button" class="tbank ${bi===i?'on':''}" data-t="bank:${i}"><span>🏦 ${E(b.b)}</span><i>${bi===i?'▾':'›'}</i></button>${bi===i?`<div class="tbd"><div class="tkv"><span>Banco</span><b>${E(b.b)}</b></div>${b.t?`<div class="tkv"><span>Tipo de cuenta</span><b>${E(b.t)}</b></div>`:''}<div class="tkv"><span>Número de cuenta</span><b>${E(b.n)}</b><button type="button" class="btn o s" data-t="copy:${E(b.n)}">Copiar</button></div>${b.h?`<div class="tkv"><span>A nombre de</span><b>${E(b.h)}</b></div>`:''}${b.i?`<div class="tkv"><span>Cédula / RNC</span><b>${E(b.i)}</b></div>`:''}<div class="tkv"><span>Monto exacto</span><b>${money(o.total)}</b><button type="button" class="btn o s" data-t="copy:${o.total}">Copiar</button></div></div>`:''}`).join('')}</div>`:`<p class="mu">Te enviaremos los datos de la cuenta por WhatsApp.</p>`}
   <h4 class="sech" style="margin-top:14px">Cuando transfieras, envía tu comprobante</h4>
   <p class="row"><a class="btn ${wa?'':'dis'}" ${wa?`href="${E(waLink(wa,waMsg(o,bk&&bk.b)))}" target="_blank" rel="noopener"`:''} data-t="wa">💬 Enviar por WhatsApp</a><label class="btn o" for="tproof">📎 ${o.proof?'Cambiar comprobante':'Adjuntar comprobante'}</label><input type="file" id="tproof" accept="image/*,application/pdf" hidden></p>
   ${o.proof?`<p class="mu">Enviado: <a href="${E(o.proof)}" target="_blank" rel="noopener">ver comprobante</a></p>`:''}
   ${!wa?'<p class="mu">El número de WhatsApp de la tienda aún no está configurado.</p>':''}</div>`}
  else pay=`<div class="tpayc"><h3 style="margin:0 0 4px">Pago en efectivo</h3><p>${E(CFG.cashNote||'Pagas en efectivo cuando recibas o retires tu compra. Te confirmaremos por WhatsApp.')}</p>${wa?`<p class="row"><a class="btn" href="${E(waLink(wa,waMsg(o)))}" target="_blank" rel="noopener">💬 Avisar por WhatsApp</a></p>`:''}</div>`}
 else if(st=='validada'||st=='entregada'){const v=o.inv||{};pay=`<div class="tpayc ok"><h3 style="margin:0 0 6px">${st=='entregada'?'📦 ¡Tu compra fue entregada!':'✅ ¡Tu compra está confirmada!'}</h3>${v.deliv?`<div class="tkv"><span>${o.deliv=='deliv'?'Fecha de entrega':'Fecha de retiro'}</span><b>${E(isoLong(v.deliv))}${v.time?' · '+E(v.time):''}</b></div>`:''}${v.notes?`<p style="margin:8px 0 0">${E(v.notes).replace(/\n/g,'<br>')}</p>`:''}<p class="row" style="margin-top:12px"><button type="button" class="btn" data-t="inv:${E(o.code)}">📄 Descargar factura (PDF)</button></p>${v.no?`<p class="mu">Factura ${E(v.no)}</p>`:''}</div>`}
 else if(st=='cancelada')pay=`<div class="notice"><b>Esta compra fue cancelada.</b> Si crees que es un error, escríbenos por WhatsApp.</div>`;
 return`${fresh?'<div class="tthanks">🎉<b>¡Gracias, '+E((o.name||'').split(' ')[0])+'!</b><span>Recibimos tu compra</span></div>':''}
 <div class="thead"><div><span class="mu">Número de compra</span><div class="tcode">${E(o.code)}</div></div><span class="tst ${S[2]}">${S[0]} ${S[1]}</span></div>
 <div class="tlist">${(o.items||[]).map(i=>`<div class="tli"><span>${E(i.n)} <small>× ${i.q}</small></span><b>${money(i.p*i.q)}</b></div>`).join('')}<div class="tli tt"><span>Total</span><b>${money(o.total)}</b></div></div>
 ${pay}<p class="mu" style="margin-top:12px">Guarda tu número de compra. Puedes volver a ver el estado en cualquier momento desde «🧾 Mi compra».</p>`}

async function uploadProof(code,file){if(!file)return;const o=curOrder;if(!o||o.code!=code)return;const bk=(CFG.banks||[])[SEL[code]];C.toast('Subiendo comprobante…');
 try{const url=await C.upFile(file,'tienda');await updateDoc(dc('orders',code),{proof:url,proofTs:Date.now(),bank:bk?String(bk.b).slice(0,60):(o.bank||''),st:'revision'});C.toast('✓ Comprobante enviado');
  try{window.sgPush&&window.sgPush('admin',{title:'📎 Comprobante de compra',body:o.name+' envió su comprobante · #'+code,url:'./'})}catch(z){}}catch(x){if(x&&x.code)alert('No se pudo enviar: '+x.code)}}

let curOrder=null;
function openOrder(code,fresh){code=String(code||'').trim().toUpperCase();if(!/^TG-[A-Z0-9]{8}$/.test(code)){if(/^[A-Z0-9]{8}$/.test(code))code='TG-'+code;else return alert('El número de compra no es válido. Tiene este formato: TG-XXXXXXXX')}
 setM('tpay','<p class="mu">Buscando tu compra…</p>');if(unsubOrder)unsubOrder();
 let first=true;unsubOrder=onSnapshot(dc('orders',code),s=>{if(!s.exists()){curOrder=null;setM('tpay','<h2 style="margin:0 0 8px">No encontramos esa compra</h2><p class="mu">Revisa el número (formato TG-XXXXXXXX).</p><button type="button" class="btn" data-t="look">Intentar de nuevo</button>');return}
  const o={...s.data(),code};curOrder=o;addMine(code);const m=modal('tpay');m.querySelector('.tin').innerHTML=orderH(o,fresh&&first);m.classList.add('on');first=false;
  const f=$('#tproof');if(f)f.onchange=()=>uploadProof(code,f.files[0])},e=>{setM('tpay','<p class="mu">No se pudo abrir la compra ('+E(e.code||'error')+').</p>')})}

async function openLook(){const my=myOrders();
 const m=setM('tlook',`<h2 style="margin:0 0 6px">🧾 Mi compra</h2><p class="mu">Escribe tu número de compra (empieza con <b>TG-</b>) para ver el estado, pagar o descargar tu factura.</p><div class="row"><input id="tlc" placeholder="TG-XXXXXXXX" style="flex:1;min-width:160px;text-transform:uppercase"><button type="button" class="btn" data-t="lookgo">Ver</button></div>
 ${my.length?`<h4 class="sech">Mis compras en este teléfono</h4><div id="tmy"><p class="mu">Cargando…</p></div>`:''}`);
 if(!my.length)return;const rows=[];for(const c of my.slice(0,10)){try{const s=await getDoc(dc('orders',c));if(s.exists())rows.push({...s.data(),code:c})}catch(x){}}
 const box=document.getElementById('tmy');if(!box)return;box.innerHTML=rows.length?rows.map(o=>{const S=STN[o.st]||STN.nueva;return`<button type="button" class="tmyr" data-t="ord:${E(o.code)}"><span><b>${E(o.code)}</b><br><span class="mu">${fdate(o.ts)} · ${money(o.total)}</span></span><span class="tst ${S[2]}">${S[0]} ${S[1]}</span></button>`}).join(''):'<p class="mu">No encontramos compras guardadas.</p>'}

/* ----- ventana de bienvenida (centro de la pantalla) ----- */
let popShown=false;
function maybePop(){if(popShown||!shopOn()||CFG.popup===false)return;popShown=true;let n=0;const tick=()=>{if(C.admin())return;if(document.getElementById('mm')&&$('#mm').classList.contains('on'))return;
  const busy=$$('.modal.on').length>0;if(busy&&n++<45)return setTimeout(tick,1000);if(busy)return;showPop()};setTimeout(tick,3000)}
function showPop(){const pick=PR.slice().sort(()=>rnd(3)-1).sort((a,b)=>(b.feat?1:0)-(a.feat?1:0)).slice(0,4);if(!pick.length)return;
 setM('tpop',`<div class="tpopin"><div class="tpoph">💎 <b>Tienda de Gemas</b><span>Detalles hechos con amor para ti</span></div><div class="tpopg">${pick.map(p=>`<button type="button" class="tpopc" data-t="popopen:${E(p.id)}"><div class="timgw">${phHTML(p)}</div><b>${E(p.name)}</b><span class="tprice">${money(p.price)}</span></button>`).join('')}</div><p class="row" style="justify-content:center;margin-top:12px"><button type="button" class="btn big" data-t="popgo">Entrar a la tienda 🛍️</button></p><p style="text-align:center;margin:6px 0 0"><button type="button" class="link" data-tc>Ahora no</button></p></div>`,'tpopbox')}

/* ================= FACTURA PDF ================= */
async function invoicePdf(o){await K.loadFonts();const P=K.palFor(certDef({pal:'rosa'})),st=certDef({pal:'rosa'}),W=1240,H=1754,rows=o.items||[],per=15,pages=Math.max(1,Math.ceil(rows.length/per)),out=[],v=o.inv||{},biz=CFG.bizName||'SOY GEMA';
 const SER='"Cormorant Garamond", Georgia, serif',INK='#3b2230',MU='#8a6676',PK='#c2527f',GOLD='#d4a24c';
 for(let pg=0;pg<pages;pg++){const cv=document.createElement('canvas');cv.width=W;cv.height=H;const c=cv.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,W,H);
  const g=c.createLinearGradient(0,0,W,260);g.addColorStop(0,'#b0386a');g.addColorStop(1,'#e98fb0');c.fillStyle=g;c.fillRect(0,0,W,260);c.fillStyle=GOLD;c.fillRect(0,260,W,8);
  try{K.gem(c,P,st,120,130,46,0,0)}catch(e){}
  K.txt(c,biz,200,128,'700 58px '+SER,'#fff',2,'left');K.txt(c,'TIENDA DE GEMAS',202,170,K.SANS('700',22),'#ffe3ef',6,'left');
  K.txt(c,'FACTURA',W-70,116,'700 64px '+SER,'#fff',4,'right');K.txt(c,'No. '+(v.no||'—'),W-70,158,K.SANS('700',28),'#fff',1,'right');K.txt(c,fdate(v.at||o.ts),W-70,196,K.SANS('500',24),'#ffe3ef',0,'right');
  const L=(t,x,y)=>K.txt(c,t,x,y,K.SANS('700',18),MU,3,'left'),T=(t,x,y,z,w,col)=>K.txt(c,t,x,y,K.SANS(w||'500',z||26),col||INK,0,'left');
  L('FACTURADO A',80,336);T(o.name||'',80,378,34,'700');let y=414;[o.tel&&'Tel.: '+o.tel,o.ced&&'Cédula: '+o.ced,o.mail,o.addr&&('Entrega: '+o.addr)].filter(Boolean).forEach(t=>{const w=K.wrap(c,t,520,K.SANS('500',24),2);w.forEach(l=>{T(l,80,y,24,'500',MU);y+=32})});
  L('COMPRA',720,336);T(o.code||'',720,378,32,'700',PK);let y2=416;[(PAYN[o.pay]||'').replace(/^[^\wÁ-ú]+/,'')+(o.bank?' · '+o.bank:''),(o.deliv=='deliv'?'Entrega: ':'Retiro: ')+(v.deliv?isoLong(v.deliv)+(v.time?', '+v.time:''):'por coordinar')].forEach(t=>K.wrap(c,t,440,K.SANS('500',24),2).forEach(l=>{T(l,720,y2,24,'500',MU);y2+=32}));
  const ty=560;c.fillStyle='#fde4ee';c.beginPath();c.roundRect?c.roundRect(60,ty,W-120,60,14):c.rect(60,ty,W-120,60);c.fill();
  K.txt(c,'DESCRIPCIÓN',90,ty+39,K.SANS('700',19),PK,3,'left');K.txt(c,'CANT.',760,ty+39,K.SANS('700',19),PK,3,'center');K.txt(c,'PRECIO',930,ty+39,K.SANS('700',19),PK,3,'right');K.txt(c,'IMPORTE',W-90,ty+39,K.SANS('700',19),PK,3,'right');
  let ry=ty+60;rows.slice(pg*per,pg*per+per).forEach(i=>{const nm=K.wrap(c,i.n||'',560,K.SANS('600',26),2);nm.forEach((l,k)=>T(l,90,ry+44+k*30,26,'600'));
   K.txt(c,String(i.q),760,ry+50,K.SANS('600',26),INK,0,'center');K.txt(c,money(i.p),930,ry+50,K.SANS('500',25),INK,0,'right');K.txt(c,money(i.p*i.q),W-90,ry+50,K.SANS('700',26),INK,0,'right');
   c.strokeStyle='#f3d3df';c.lineWidth=2;c.beginPath();c.moveTo(70,ry+80);c.lineTo(W-70,ry+80);c.stroke();ry+=84});
  if(pg==pages-1){const ty2=ry+24;c.fillStyle='#fff5f8';c.strokeStyle='#f3d3df';c.lineWidth=2;c.beginPath();c.roundRect?c.roundRect(W-520,ty2,450,120,18):c.rect(W-520,ty2,450,120);c.fill();c.stroke();
   K.txt(c,'TOTAL',W-490,ty2+70,K.SANS('700',22),MU,4,'left');K.txt(c,money(o.total),W-100,ty2+78,'700 50px '+SER,PK,0,'right');
   c.fillStyle='#e6f7ee';c.strokeStyle='#8fd3ad';c.beginPath();c.roundRect?c.roundRect(70,ty2,330,64,32):c.rect(70,ty2,330,64);c.fill();c.stroke();K.txt(c,'✓ PAGO CONFIRMADO',235,ty2+42,K.SANS('700',22),'#1f7a4a',2);
   if(v.notes){const nl=K.wrap(c,v.notes,W-180,K.SANS('500',24),4);let ny=ty2+190;K.txt(c,'NOTAS',80,ny,K.SANS('700',18),MU,3,'left');nl.forEach(l=>{ny+=34;T(l,80,ny,24,'500')})}}
  const fy=H-190;c.strokeStyle=GOLD;c.lineWidth=3;c.beginPath();c.moveTo(W/2-120,fy);c.lineTo(W/2+120,fy);c.stroke();
  K.txt(c,CFG.foot||'¡Gracias por tu compra!',W/2,fy+52,'italic 600 34px '+SER,PK,0);
  const info=[CFG.bizInfo,'gemasoy.github.io'].filter(Boolean).join('  ·  ');K.txt(c,info.slice(0,110),W/2,fy+92,K.SANS('500',21),MU,0);K.txt(c,'Página '+(pg+1)+' de '+pages,W/2,fy+128,K.SANS('500',18),MU,1);
  out.push({w:W,h:H,jpg:K.b64bytes(cv.toDataURL('image/jpeg',.9))})}
 return K.pdfFromJpegs(out)}
const blobB64=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(String(f.result).split(',')[1]);f.readAsDataURL(b)});

/* ================= ADMINISTRACIÓN ================= */
let NEWER=0;
function startAdmin(){stopAdmin();const t0=Date.now();
 adminSubs.push(onSnapshot(col('products'),s=>{ALLP=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.ts||0)-(a.ts||0));C.redraw()},e=>console.warn('Firestore:',e.code)));
 let init=true;adminSubs.push(onSnapshot(col('orders'),s=>{ORD=s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.ts||0)-(a.ts||0));if(!init)s.docChanges().forEach(ch=>{if(ch.type=='added'&&(ch.doc.data().ts||0)>t0)C.toast('🛍️ Nueva compra de '+(ch.doc.data().name||'una clienta'))});init=false;C.redraw()},e=>console.warn('Firestore:',e.code)))}
function stopAdmin(){adminSubs.forEach(u=>u());adminSubs=[];ORD=[];ALLP=[]}
let SF=null,PF={name:'',price:'',desc:'',cat:'',stock:'',photos:[],feat:false},PE={},openA=new Set(['cfg']),OF='all';
const sfGet=()=>{if(!SF)SF=JSON.parse(JSON.stringify(CFG));return SF};
const pe=p=>PE[p.id]||(PE[p.id]={name:p.name||'',price:p.price??'',desc:p.desc||'',cat:p.cat||'',stock:p.stock===undefined||p.stock===null?'':p.stock,active:p.active!==false,feat:!!p.feat,photos:(p.photos||[]).slice()});
const acc=(k,title,body)=>`<details class="card xacc" data-ta="${k}" ${openA.has(k)?'open':''}><summary><h3>${title}</h3></summary><div class="xab">${body}</div></details>`;
const chk=(path,label)=>`<label class="chk"><input type="checkbox" data-ts="${path}" ${path.split('.').reduce((o,k)=>o&&o[k],sfGet())?'checked':''}> ${label}</label>`;
function adminH(){const s=sfGet(),prods=ALLP;
 const cfg=`<p class="mu" style="margin-top:0">Aquí decides cómo funciona la tienda. Cuando termines, pulsa <b>Guardar ajustes</b>.</p>
 ${chk('on','Tienda abierta (visible en la página)')}${chk('popup','Mostrar la tienda en una ventana al centro cuando alguien entra')}
 <label>WhatsApp de la tienda <span class="mu">(a este número llegan los comprobantes)</span></label><input data-ts="wa" value="${E(s.wa)}" inputmode="tel" placeholder="809-555-0123">
 <h4 class="sech">Formas de pago que ofreces</h4>${chk('pays.transfer','🏦 Transferencia bancaria (la clienta elige el banco y ve la cuenta)')}${chk('pays.cash','💵 Efectivo')}
 <label>Mensaje para pago en efectivo <span class="mu">(opcional)</span></label><input data-ts="cashNote" value="${E(s.cashNote)}" placeholder="Pagas cuando recibas o retires tu compra">
 <h4 class="sech">Entrega</h4>${chk('pickup','🏪 Retiro / punto de entrega')}${chk('deliv','🚚 Entrega a domicilio')}
 <label>Texto del retiro <span class="mu">(dónde y cuándo se retira)</span></label><input data-ts="pickNote" value="${E(s.pickNote)}" placeholder="Ej.: Retiras en el próximo encuentro de SOY GEMA">
 <label>Texto de la entrega a domicilio <span class="mu">(costos, zonas…)</span></label><input data-ts="delivNote" value="${E(s.delivNote)}" placeholder="Ej.: Entregas en Santo Domingo; el envío se confirma por WhatsApp">
 <h4 class="sech">Datos de la factura</h4><label>Nombre que sale en la factura</label><input data-ts="bizName" value="${E(s.bizName)}"><label>Teléfono, dirección o RNC <span class="mu">(una línea)</span></label><input data-ts="bizInfo" value="${E(s.bizInfo)}" placeholder="Ej.: Tel. 809-555-0123 · Santo Domingo"><label>Mensaje al pie de la factura</label><input data-ts="foot" value="${E(s.foot)}">
 <p class="row"><button type="button" class="btn" data-tn="cfg-save">Guardar ajustes</button></p>`;
 const banks=`<p class="mu" style="margin-top:0">Estas cuentas salen cuando la clienta elige «Transferencia». Ella toca el banco y ve los datos.</p>${(s.banks||[]).map((b,i)=>`<div class="item"><div class="g2"><div><label>Banco</label><input data-ts="banks.${i}.b" value="${E(b.b)}" placeholder="Banco Popular"></div><div><label>Tipo de cuenta</label><input data-ts="banks.${i}.t" value="${E(b.t)}" placeholder="Ahorros"></div></div><label>Número de cuenta</label><input data-ts="banks.${i}.n" value="${E(b.n)}" inputmode="numeric"><div class="g2"><div><label>A nombre de</label><input data-ts="banks.${i}.h" value="${E(b.h)}"></div><div><label>Cédula / RNC</label><input data-ts="banks.${i}.i" value="${E(b.i)}"></div></div><button type="button" class="btn x s" data-tn="bank-rm:${i}">Quitar este banco</button></div>`).join('')||'<p class="mu">Aún no has agregado cuentas.</p>'}<p class="row"><button type="button" class="btn o" data-tn="bank-add">+ Agregar banco</button><button type="button" class="btn" data-tn="cfg-save">Guardar cuentas</button></p>`;
 const np=`<label>Nombre del producto *</label><input data-tp="name" value="${E(PF.name)}" maxlength="80"><div class="g2"><div><label>Precio (RD$) *</label><input data-tp="price" value="${E(PF.price)}" inputmode="decimal" placeholder="1500"></div><div><label>Categoría</label><input data-tp="cat" value="${E(PF.cat)}" placeholder="Joyería, Belleza…"></div></div><div class="g2"><div><label>Cantidad disponible <span class="mu">(vacío = sin límite)</span></label><input data-tp="stock" value="${E(PF.stock)}" inputmode="numeric"></div><div><label class="chk" style="margin-top:30px"><input type="checkbox" data-tp="feat" ${PF.feat?'checked':''}> ⭐ Favorito (sale primero)</label></div></div>
 <label>Descripción</label><textarea data-tp="desc" rows="3" maxlength="400">${E(PF.desc)}</textarea><label>Fotos <span class="mu">(hasta 4)</span></label><div class="tpv">${PF.photos.map((u,i)=>`<div class="tpp"><img src="${E(u)}" alt=""><button type="button" data-tn="pf-rm:${i}">✕</button></div>`).join('')}</div><input type="file" id="tpf" accept="image/*" multiple ${PF.photos.length>=4?'disabled':''}>
 <p class="row"><button type="button" class="btn" data-tn="p-add">Agregar a la tienda</button></p>`;
 const list=prods.length?prods.map(p=>{const e=pe(p);return`<details class="item xacc" data-ta="p${E(p.id)}" ${openA.has('p'+p.id)?'open':''}><summary><b>${E(p.name)}</b> <span class="mu">${money(p.price)}${p.stock!==undefined&&p.stock!==null&&p.stock!==''?' · quedan '+p.stock:''}</span> ${p.active===false?'<span class="tag r">Oculto</span>':''}${p.feat?' <span class="tag">⭐</span>':''}</summary><div class="xab s">
  <label>Nombre</label><input data-tpe="${E(p.id)}|name" value="${E(e.name)}"><div class="g2"><div><label>Precio (RD$)</label><input data-tpe="${E(p.id)}|price" value="${E(e.price)}" inputmode="decimal"></div><div><label>Cantidad disponible</label><input data-tpe="${E(p.id)}|stock" value="${E(e.stock)}" inputmode="numeric" placeholder="sin límite"></div></div><label>Categoría</label><input data-tpe="${E(p.id)}|cat" value="${E(e.cat)}"><label>Descripción</label><textarea data-tpe="${E(p.id)}|desc" rows="2">${E(e.desc)}</textarea>
  <div class="tpv">${e.photos.map((u,i)=>`<div class="tpp"><img src="${E(u)}" alt=""><button type="button" data-tn="pe-rm:${E(p.id)}:${i}">✕</button></div>`).join('')}</div><input type="file" data-tpef="${E(p.id)}" accept="image/*" multiple ${e.photos.length>=4?'disabled':''}>
  ${chk2(p.id,'active','Visible en la tienda')}${chk2(p.id,'feat','⭐ Favorito')}<p class="row"><button type="button" class="btn s" data-tn="p-save:${E(p.id)}">Guardar cambios</button><button type="button" class="btn x s" data-tn="p-del:${E(p.id)}">Eliminar producto</button></p></div></details>`}).join(''):'<p class="mu">Todavía no hay productos. Agrega el primero arriba. 👆</p>';
 return acc('cfg','⚙️ Ajustes de la tienda',cfg)+acc('banks','🏦 Cuentas bancarias ('+((s.banks||[]).length)+')',banks)+acc('new','➕ Agregar un producto',np)+acc('list','🛍️ Mis productos ('+prods.length+')',list)}
const chk2=(id,k,l)=>`<label class="chk"><input type="checkbox" data-tpec="${E(id)}|${k}" ${pe({id}).active!==undefined&&PE[id][k]?'checked':''}> ${l}</label>`;

function ordersH(){const cnt=s=>ORD.filter(o=>(o.st||'nueva')==s).length,F=[['all','Todas',ORD.length],['nueva','Por pagar',cnt('nueva')],['revision','Con comprobante',cnt('revision')],['validada','Confirmadas',cnt('validada')],['entregada','Entregadas',cnt('entregada')],['cancelada','Canceladas',cnt('cancelada')]],
 L=ORD.filter(o=>OF=='all'||(o.st||'nueva')==OF);
 return`<div class="card"><div class="stats"><div class="stat"><b>${cnt('nueva')+cnt('revision')}</b>Por revisar</div><div class="stat"><b>${cnt('validada')}</b>Confirmadas</div><div class="stat"><b>${cnt('entregada')}</b>Entregadas</div><div class="stat"><b>${money(ORD.filter(o=>o.st=='validada'||o.st=='entregada').reduce((a,o)=>a+(+o.total||0),0))}</b>Vendido</div></div>
 <div class="tchips wrap" style="margin-top:10px">${F.map(([k,t,n])=>`<button type="button" class="chip ${OF==k?'on':''}" data-tn="of:${k}">${t} (${n})</button>`).join('')}</div></div>`+
 (L.map(o=>{const st=o.st||'nueva',S=STN[st]||STN.nueva,wa=waLink(o.tel,'Hola '+(o.name||'').split(' ')[0]+', te escribimos de SOY GEMA por tu compra '+o.code+'. 💎'),v=o.inv||{};
  return`<div class="card tord"><div class="row"><b style="flex:1">#${E(o.code)}</b><span class="tst ${S[2]}">${S[0]} ${S[1]}</span></div><p class="mu" style="margin:2px 0 8px">${fdate(o.ts)} · ${new Date(o.ts).toLocaleTimeString('es-DO',{hour:'2-digit',minute:'2-digit'})}</p>
  <p style="margin:0"><b>${E(o.name)}</b> · <a href="${E(wa||'#')}" target="_blank" rel="noopener">${E(o.tel)}</a>${o.mail?' · '+E(o.mail):''}${o.ced?'<br><span class="mu">Cédula: '+E(o.ced)+'</span>':''}</p>
  <div class="tlist" style="margin:8px 0">${(o.items||[]).map(i=>`<div class="tli"><span>${E(i.n)} <small>× ${i.q}</small></span><b>${money(i.p*i.q)}</b></div>`).join('')}<div class="tli tt"><span>Total</span><b>${money(o.total)}</b></div></div>
  <p class="mu" style="margin:0 0 6px">${PAYN[o.pay]||''}${o.bank?' · '+E(o.bank):''} · ${o.deliv=='deliv'?'🚚 Entrega: '+E(o.addr):'🏪 Retiro'}${o.note?'<br>📝 '+E(o.note):''}</p>
  ${o.proof?`<p style="margin:6px 0"><a href="${E(o.proof)}" target="_blank" rel="noopener" class="tproof">${/\.pdf($|\?)/i.test(o.proof)?'📄 Ver comprobante (PDF)':`<img src="${E(o.proof)}" alt="Comprobante">`}</a></p>`:(o.pay=='transferencia'&&st=='nueva'?'<p class="mu">Aún sin comprobante.</p>':'')}
  ${v.no?`<p class="mu" style="margin:4px 0">Factura <b>${E(v.no)}</b>${v.deliv?' · entrega '+E(isoLong(v.deliv)):''}${o.mailed?' · ✉️ enviada por correo':''}</p>`:''}
  <p class="row">${st=='nueva'||st=='revision'?`<button type="button" class="btn s" data-tn="val:${E(o.id)}">✅ Validar compra</button>`:''}${st=='validada'||st=='entregada'?`<button type="button" class="btn s" data-tn="inv:${E(o.id)}">📄 Factura PDF</button><button type="button" class="btn o s" data-tn="val:${E(o.id)}">✏️ Fecha de entrega</button>${o.mail?`<button type="button" class="btn o s" data-tn="resend:${E(o.id)}">✉️ ${o.mailed?'Reenviar':'Enviar'} por correo</button>`:''}`:''}${st=='validada'?`<button type="button" class="btn o s" data-tn="st:${E(o.id)}:entregada">📦 Marcar entregada</button>`:''}${st!='cancelada'&&st!='entregada'?`<button type="button" class="btn x s" data-tn="st:${E(o.id)}:cancelada">Cancelar</button>`:''}${st=='cancelada'?`<button type="button" class="btn o s" data-tn="st:${E(o.id)}:nueva">Reabrir</button>`:''}<button type="button" class="btn x s" data-tn="o-del:${E(o.id)}">Borrar</button></p></div>`}).join('')||'<p class="mu">Aún no hay compras en esta lista.</p>')}

/* ----- validar compra ----- */
function valOpen(id){const o=ORD.find(x=>x.id==id);if(!o)return;const v=o.inv||{};
 setM('tval',`<h2 style="margin:0 0 4px">✅ Validar compra</h2><p class="mu" style="margin:0 0 8px"><b>#${E(o.code)}</b> · ${E(o.name)} · ${money(o.total)}</p>
 ${o.proof?`<p><a href="${E(o.proof)}" target="_blank" rel="noopener">📎 Ver el comprobante</a></p>`:''}
 <label>${o.deliv=='deliv'?'Fecha de entrega':'Fecha de retiro'}</label><input type="date" id="tvd" value="${E(v.deliv||'')}"><label>Hora o franja <span class="mu">(opcional)</span></label><input id="tvt" value="${E(v.time||'')}" placeholder="Ej.: 3:00 p. m. · en la mañana"><label>Nota para la clienta <span class="mu">(sale en la factura)</span></label><textarea id="tvn" rows="3" placeholder="Ej.: Te llamamos antes de llegar. ¡Gracias por tu compra!">${E(v.notes||'')}</textarea>
 ${o.mail?`<label class="chk"><input type="checkbox" id="tvm" ${o.mailed?'':'checked'}> <span>✉️ Enviar por correo a <b>${E(o.mail)}</b> el certificado de compra con la factura</span></label>`:'<p class="mu">Esta clienta no dejó correo: no se enviará correo.</p>'}
 <p class="row"><button type="button" class="btn" id="tvgo" data-tn="val-go:${E(o.id)}">Confirmar y crear factura</button></p><div id="tvres"></div>`)}
async function nextInvNo(){const ref=dc('settings','shop');const n=await runTransaction(db,async tx=>{const s=await tx.get(ref),n=((s.exists()&&+s.data().invN)||0)+1;tx.set(ref,{invN:n},{merge:true});return n});return 'F-'+String(n).padStart(4,'0')}
async function sendMail(o){const blob=await invoicePdf(o),pdf=await blobB64(blob),token=await C.token();
 const r=await fetch(PUSH_URL,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({act:'orden',token,to:o.mail,name:o.name,code:o.code,no:o.inv.no,total:o.total,deliv:o.inv.deliv?isoLong(o.inv.deliv)+(o.inv.time?', '+o.inv.time:''):'',kind:o.deliv=='deliv'?'entrega':'retiro',notes:o.inv.notes||'',items:(o.items||[]).map(i=>({n:i.n,q:i.q,p:i.p})),pdf,link:SITE+'/#compra='+o.code})});
 const j=await r.json().catch(()=>({}));if(j&&j.sent)await updateDoc(dc('orders',o.id),{mailed:Date.now()});return j}
async function valGo(id){const o=ORD.find(x=>x.id==id);if(!o)return;const b=$('#tvgo');if(b){b.disabled=true;b.textContent='Creando factura…'}const res=$('#tvres');
 try{const old=o.inv||{},no=old.no||await nextInvNo(),inv={no,at:old.at||Date.now(),deliv:($('#tvd').value||'').trim(),time:($('#tvt').value||'').trim().slice(0,60),notes:($('#tvn').value||'').trim().slice(0,400)},wantMail=!!($('#tvm')&&$('#tvm').checked),st=o.st=='entregada'?'entregada':'validada';
  await updateDoc(dc('orders',id),{st,inv});
  if(!old.no){for(const i of o.items||[]){const p=ALLP.find(x=>x.id==i.id);if(p&&p.stock!==undefined&&p.stock!==null&&p.stock!==''){try{await updateDoc(dc('products',p.id),{stock:Math.max(0,(+p.stock||0)-i.q)})}catch(x){}}}}
  const full={...o,st,inv};let mailMsg='';
  if(wantMail&&o.mail){res.innerHTML='<p class="mu">Enviando correo…</p>';try{const j=await sendMail(full);mailMsg=j&&j.sent?'<div class="notice ok">✉️ Correo enviado a <b>'+E(o.mail)+'</b> con la factura adjunta.</div>':'<div class="notice">⚠️ La compra quedó confirmada, pero el correo no se pudo enviar'+(j&&j.error=='nokey'?' (falta configurar Brevo en Netlify)':'')+'. Puedes reintentarlo con «Enviar por correo» o mandar la factura por WhatsApp.</div>'}catch(x){mailMsg='<div class="notice">⚠️ La compra quedó confirmada, pero el correo no salió (sin conexión con el servidor de correos).</div>'}}
  if(o.uid){try{window.sgPush&&window.sgPush('user',{to:o.uid,title:'✅ Compra confirmada',body:'Tu compra '+o.code+' fue confirmada. Ya puedes descargar tu factura.',url:'./#compra='+o.code})}catch(z){}}
  const wa=waLink(o.tel,'Hola '+(o.name||'').split(' ')[0]+' 💎 Tu compra *'+o.code+'* quedó confirmada ✅'+(inv.deliv?'\n'+(o.deliv=='deliv'?'Entrega: ':'Retiro: ')+isoLong(inv.deliv)+(inv.time?', '+inv.time:''):'')+'\nPuedes ver y descargar tu factura aquí: '+SITE+'/#compra='+o.code+'\n¡Gracias!');
  res.innerHTML=`<div class="notice ok" style="margin-top:12px">✅ <b>Compra confirmada.</b> Factura <b>${E(no)}</b> creada.</div>${mailMsg}<p class="row"><button type="button" class="btn" data-tn="inv:${E(id)}">📄 Descargar factura (PDF)</button>${wa?`<a class="btn o" href="${E(wa)}" target="_blank" rel="noopener">💬 Avisar por WhatsApp</a>`:''}</p>`;
  if(b)b.style.display='none'}catch(x){if(b){b.disabled=false;b.textContent='Confirmar y crear factura'}alert('No se pudo validar: '+(x.code||x.message))}}
async function downloadInv(o){if(!o||!o.inv)return alert('Esta compra aún no tiene factura.');C.toast('Creando factura…');try{const b=await invoicePdf(o);C.saveBlob(b,'Factura-'+o.inv.no+'-'+o.code+'.pdf')}catch(x){console.error(x);alert('No se pudo crear la factura.')}}

/* ================= ACCIONES ================= */
document.addEventListener('click',async e=>{
 const t=e.target.closest('[data-t]');
 if(t&&!(t.tagName=='A'&&t.dataset.t=='wa')){const[k,...r]=t.dataset.t.split(':'),v=r.join(':');
  if(k=='open'){if(e.target.closest('[data-t^="add:"]'))return;openProd(v);return}
  if(k=='add'){e.stopPropagation();addCart(v,1);return}
  if(k=='addq'){const m=$('#tdet');addCart(v,m._q||1);closeM(m);return}
  if(k=='q'){const m=$('#tdet'),p=m._p,max=stockOf(p),n=Math.max(1,Math.min(max===Infinity?99:max,(m._q||1)+(+v)));m._q=n;$('#tq').textContent=n;return}
  if(k=='ph'){const m=$('#tdet'),u=(m._p.photos||[])[+v];if(u){const im=m.querySelector('.tmain img');if(im)im.src=u;m.querySelectorAll('.tthumbs button').forEach((b,i)=>b.classList.toggle('on',i==+v))}return}
  if(k=='cat'){TCAT=v;paint();return}
  if(k=='cart'){openCart();return}
  if(k=='cq'){const[id,d]=v.split(':'),l=cart.find(x=>x.id==id),p=prod(id);if(l&&p){const max=stockOf(p);l.q=Math.max(1,Math.min(max===Infinity?99:max,l.q+(+d)));saveCart();fab();openCart()}return}
  if(k=='crm'){cart=cart.filter(x=>x.id!=v);saveCart();fab();openCart();return}
  if(k=='checkout'){if(!cartLines().length)return;setM('tcart',checkoutH());return}
  if(k=='place'){place();return}
  if(k=='look'){openLook();return}
  if(k=='lookgo'){const c=($('#tlc')||{}).value;if(c)openOrder(c);return}
  if(k=='ord'){openOrder(v);return}
  if(k=='bank'){const o=curOrder;if(!o)return;SEL[o.code]=SEL[o.code]===+v?-1:+v;const m=modal('tpay');m.querySelector('.tin').innerHTML=orderH(o,false);const f=$('#tproof');if(f)f.onchange=()=>uploadProof(o.code,f.files[0]);return}
  if(k=='copy'){copy(v);return}
  if(k=='inv'){const o=curOrder&&curOrder.code==v?curOrder:null;if(o)downloadInv(o);else{const s=await getDoc(dc('orders',v));if(s.exists())downloadInv({...s.data(),code:v})}return}
  if(k=='popopen'){closeM($('#tpop'));openProd(v);return}
  if(k=='popgo'){closeM($('#tpop'));const s=$('#tienda');if(s)s.scrollIntoView({behavior:'smooth'});return}
 }
 const a=e.target.closest('[data-tn]');if(!a||!C.admin())return;const[k,...r]=a.dataset.tn.split(':'),v=r.join(':');
 try{
  if(k=='of'){OF=v;C.redraw(true);return}
  if(k=='val'){valOpen(v);return}
  if(k=='val-go'){valGo(v);return}
  if(k=='inv'){downloadInv(ORD.find(x=>x.id==v));return}
  if(k=='resend'){const o=ORD.find(x=>x.id==v);if(!o||!o.inv)return;C.toast('Enviando correo…');const j=await sendMail(o).catch(()=>({}));C.toast(j&&j.sent?'✓ Correo enviado':'No se pudo enviar el correo'+(j&&j.error=='nokey'?' (falta Brevo)':''));return}
  if(k=='st'){const[id,s]=r;const o=ORD.find(x=>x.id==id);if(!o)return;if(s=='cancelada'&&!confirm('¿Cancelar esta compra?'))return;await updateDoc(dc('orders',id),{st:s});C.toast('✓ Listo');return}
  if(k=='o-del'){if(!confirm('¿Borrar esta compra para siempre?'))return;await deleteDoc(dc('orders',v));C.toast('✓ Compra borrada');return}
  if(k=='cfg-save'){const s=sfGet();const w=digits(s.wa);if(s.wa&&w.length<7)return alert('El WhatsApp no parece correcto.');
   if(s.pays&&s.pays.transfer&&!(s.banks||[]).some(b=>b.b&&b.n))if(!confirm('Activaste transferencia pero no hay ninguna cuenta bancaria completa. ¿Guardar de todos modos?'))return;
   const clean={...s,banks:(s.banks||[]).filter(b=>(b.b||'').trim()&&(b.n||'').trim()).map(b=>({b:b.b.trim().slice(0,60),t:(b.t||'').trim().slice(0,30),n:b.n.trim().slice(0,40),h:(b.h||'').trim().slice(0,80),i:(b.i||'').trim().slice(0,30)}))};delete clean.invN;
   await setDoc(dc('settings','shop'),clean,{merge:true});SF=null;C.toast('✓ Ajustes guardados');C.redraw(true);return}
  if(k=='bank-add'){sfGet().banks.push({b:'',t:'Ahorros',n:'',h:'',i:''});openA.add('banks');C.redraw(true);return}
  if(k=='bank-rm'){sfGet().banks.splice(+v,1);openA.add('banks');C.redraw(true);return}
  if(k=='pf-rm'){PF.photos.splice(+v,1);openA.add('new');C.redraw(true);return}
  if(k=='p-add'){const price=parseFloat(String(PF.price).replace(',','.'));if(PF.name.trim().length<2)return alert('Escribe el nombre del producto.');if(!(price>0))return alert('Escribe el precio (solo números).');
   const d={name:PF.name.trim().slice(0,80),price,desc:PF.desc.trim().slice(0,400),cat:PF.cat.trim().slice(0,30),photos:PF.photos.slice(0,4),active:true,feat:!!PF.feat,ts:Date.now()};if(String(PF.stock).trim()!==''&&!isNaN(+PF.stock))d.stock=Math.max(0,Math.floor(+PF.stock));
   await setDoc(dc('products','p'+Date.now().toString(36)+rnd(1000)),d);PF={name:'',price:'',desc:'',cat:'',stock:'',photos:[],feat:false};openA.add('list');C.toast('✓ Producto agregado');C.redraw(true);return}
  if(k=='pe-rm'){const[id,i]=r;pe({id,...(ALLP.find(x=>x.id==id)||{})}).photos.splice(+i,1);openA.add('p'+id);C.redraw(true);return}
  if(k=='p-save'){const p=ALLP.find(x=>x.id==v);if(!p)return;const e2=pe(p),price=parseFloat(String(e2.price).replace(',','.'));if(e2.name.trim().length<2||!(price>0))return alert('Revisa el nombre y el precio.');
   const d={name:e2.name.trim().slice(0,80),price,desc:String(e2.desc).trim().slice(0,400),cat:String(e2.cat).trim().slice(0,30),photos:e2.photos.slice(0,4),active:!!e2.active,feat:!!e2.feat};d.stock=String(e2.stock).trim()===''||isNaN(+e2.stock)?null:Math.max(0,Math.floor(+e2.stock));
   await updateDoc(dc('products',v),d);delete PE[v];C.toast('✓ Cambios guardados');C.redraw(true);return}
  if(k=='p-del'){if(!confirm('¿Eliminar este producto de la tienda? Las compras ya hechas no se borran.'))return;await deleteDoc(dc('products',v));delete PE[v];C.toast('✓ Producto eliminado');return}
 }catch(x){alert('No se pudo: '+(x.code||x.message))}});

document.addEventListener('input',e=>{const t=e.target;if(!t.dataset)return;const d=t.dataset;
 if(d.tk){CK[d.tk]=t.value;return}
 if(d.ts&&C.admin()){const s=sfGet(),p=d.ts.split('.');let o=s;for(let i=0;i<p.length-1;i++){o=o[p[i]]=o[p[i]]==null?{}:o[p[i]]}o[p[p.length-1]]=t.type=='checkbox'?t.checked:t.value;return}
 if(d.tp&&C.admin()){PF[d.tp]=t.type=='checkbox'?t.checked:t.value;return}
 if(d.tpe&&C.admin()){const[id,k]=d.tpe.split('|'),p=ALLP.find(x=>x.id==id);if(p)pe(p)[k]=t.value;return}});
document.addEventListener('change',async e=>{const t=e.target;if(!t.dataset)return;const d=t.dataset;
 if(d.tk=='mode'||d.tk=='pay'){CK[d.tk]=t.value;const m=$('#tcart');if(m&&m.classList.contains('on')){m.querySelector('.tin').innerHTML=checkoutH()}return}
 if(!C.admin())return;
 if(d.ts&&t.type=='checkbox'){const s=sfGet(),p=d.ts.split('.');let o=s;for(let i=0;i<p.length-1;i++)o=o[p[i]]=o[p[i]]==null?{}:o[p[i]];o[p[p.length-1]]=t.checked;return}
 if(d.tpec){const[id,k]=d.tpec.split('|'),p=ALLP.find(x=>x.id==id);if(p)pe(p)[k]=t.checked;return}
 if(t.id=='tpf'&&t.files&&t.files.length){const room=4-PF.photos.length;for(const f of [...t.files].slice(0,room)){try{PF.photos.push(await C.upFile(f,'tienda'))}catch(x){break}}openA.add('new');C.redraw(true);return}
 if(d.tpef&&t.files&&t.files.length){const p=ALLP.find(x=>x.id==d.tpef);if(!p)return;const e2=pe(p);for(const f of [...t.files].slice(0,4-e2.photos.length)){try{e2.photos.push(await C.upFile(f,'tienda'))}catch(x){break}}openA.add('p'+p.id);C.redraw(true)}});
document.addEventListener('toggle',e=>{const k=e.target.dataset&&e.target.dataset.ta;if(k)e.target.open?openA.add(k):openA.delete(k)},true);

/* enlace directo a una compra (por ejemplo desde el correo): gemasoy.github.io/#compra=TG-XXXXXXXX */
const hashOrder=()=>{const m=/compra=(TG-[A-Za-z0-9]{8})/i.exec(location.hash||'');if(m){const c=m[1].toUpperCase();history.replaceState(null,'',location.pathname+location.search);setTimeout(()=>openOrder(c),600)}};
hashOrder();addEventListener('hashchange',hashOrder);

return{adminH,ordersH,startAdmin,stopAdmin,pending:()=>ORD.filter(o=>o.st=='nueva'||o.st=='revision'||!o.st).length}}
