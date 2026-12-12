/* ===== Diseñador de certificados y reconocimientos SOY GEMA ===== */
import {K,OPTS,palList} from './invite.js';
import {FIRMA} from './firma-data.js';
export {OPTS,palList};
export const KINDS={
 Certificado:{t:'CERTIFICADO',s:'DE PARTICIPACIÓN',intro:'Se otorga a',lead:'Por su valiosa participación en'},
 Reconocimiento:{t:'RECONOCIMIENTO',s:'ESPECIAL',intro:'Se otorga el presente reconocimiento a',lead:'Por su destacado compromiso, entrega y aporte en'},
 Diploma:{t:'DIPLOMA',s:'DE EXCELENCIA',intro:'Se otorga el presente diploma a',lead:'Por haber completado satisfactoriamente'}};
export const certDef=(v={})=>({kind:'Certificado',orient:'horizontal',pal:'rosa',c1:'#c2527f',c2:'#d4a24c',dark:false,fl:'clasica',dens:2,gm:'diamante',gmc:'pal',frame:'doble',font:'elegante',brand:'SOY GEMA',logo:'',bgi:'',bgo:70,title:'',sub:'',intro:'',body:'',foot:'',seal:true,sig:[{n:'',r:'',img:''},{n:'',r:'',img:''}],...(v||{})});
/* Arma los textos del certificado (con los datos de la persona y la actividad) */
export function certText(cd,d){const st=certDef(cd),k=KINDS[st.kind]||KINDS.Certificado;
 const fill=s=>String(s).replace(/\{nombre\}/g,d.name||'').replace(/\{evento\}/g,d.event||'la actividad').replace(/\{fecha\}/g,d.date||'').replace(/\{lugar\}/g,d.place||'').replace(/\{horas\}/g,d.hours?', con una duración de '+d.hours+' horas':'');
 const auto=k.lead+' '+(d.event||'la actividad')+(d.date?', realizado el '+d.date:'')+(d.place?(d.date?' en ':', realizado en ')+d.place:'')+(d.hours?', con una duración de '+d.hours+' horas':'')+'.';
 return{title:(st.title||k.t).toUpperCase(),sub:(st.sub||k.s).toUpperCase(),intro:st.intro||k.intro,body:st.body&&st.body.trim()?fill(st.body.trim()):auto}}
function seal(c,P,st,x,y,R){c.save();c.translate(x,y);
 c.fillStyle=P.pri;[-1,1].forEach(s=>{c.save();c.rotate(s*.38);c.beginPath();c.moveTo(-R*.3,R*.5);c.lineTo(R*.3,R*.5);c.lineTo(R*.3,R*1.6);c.lineTo(0,R*1.32);c.lineTo(-R*.3,R*1.6);c.closePath();c.fill();c.restore()});
 const g=c.createRadialGradient(-R*.3,-R*.3,R*.1,0,0,R);g.addColorStop(0,K.mix(P.acc,'#ffffff',.65));g.addColorStop(1,P.acc);c.fillStyle=g;c.beginPath();for(let i=0;i<56;i++){const a=i*Math.PI/28,q=i%2?R*.9:R;c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.closePath();c.fill();
 c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=Math.max(2,R*.04);c.beginPath();c.arc(0,0,R*.74,0,Math.PI*2);c.stroke();c.fillStyle=P.dark?'rgba(0,0,0,.35)':'rgba(255,255,255,.55)';c.beginPath();c.arc(0,0,R*.7,0,Math.PI*2);c.fill();
 K.gem(c,P,st,0,R*.02,R*.38,0,0);c.restore()}
export function drawCert(c,d,cd,imgs){const st=certDef(cd),P=K.palFor(st),V=st.orient=='vertical',W=V?1060:1500,H=V?1500:1060,mx=W/2,tx=certText(st,d),im=imgs||{};
 c.canvas.width=W;c.canvas.height=H;K.drawBase(c,P,st,W,H,im);
 const Y={gem:V?210:116,brand:V?288:190,title:V?420:294,sub:V?474:338,div:V?524:376,intro:V?606:434,name:V?722:538,line:V?762:570,body:V?842:640,sig:H-(V?310:232)};
 if(im.logo)K.drawLogo(c,im.logo,mx,Y.gem,V?130:116);else K.gem(c,P,st,mx,Y.gem,V?52:46,0,0);
 const bs=K.fitF(c,st,'brand',st.brand||'SOY GEMA',W-420,26,14);K.txt(c,st.brand||'SOY GEMA',mx,Y.brand,K.SANS('700',bs),P.mute,8);
 const TT=st.font=='romantica'?tx.title[0]+tx.title.slice(1).toLowerCase():tx.title,ts=K.fitF(c,st,'brand',TT,W-300,V?100:94,40);K.txt(c,TT,mx,Y.title,K.fnt(st,'brand',ts),P.pri,K.lsm(st,'brand',ts/12));
 K.txt(c,tx.sub,mx,Y.sub,K.SANS('500',V?26:24),P.ink,9);K.divider(c,P,st,mx,Y.div,V?300:270);
 K.txt(c,tx.intro,mx,Y.intro,K.fnt(st,'foot',V?36:33),P.mute);
 const nm=d.name||'Nombre de la persona',ns=K.fitF(c,st,'name',nm,W-280,V?112:108,40);K.txt(c,nm,mx,Y.name,K.fnt(st,'name',ns),P.ink);
 c.font=K.fnt(st,'name',ns);const nw=Math.min(W-240,c.measureText(nm).width+130);c.strokeStyle=P.acc;c.lineWidth=3;c.beginPath();c.moveTo(mx-nw/2,Y.line);c.lineTo(mx+nw/2,Y.line);c.stroke();
 const room=Y.sig-Y.body-(V?130:76);let z=V?38:35,L=[];for(;z>=22;z-=2){L=K.wrap(c,tx.body,W-(V?240:430),K.fnt(st,'val',z),8);if(L.length*z*1.45<=room)break}
 L.forEach((l,i)=>K.txt(c,l,mx,Y.body+i*z*1.45,K.fnt(st,'val',z),P.ink));
 if(d.issued)K.txt(c,d.issued,mx,Math.min(Y.body+L.length*z*1.45+16,Y.sig-80),K.fnt(st,'foot',V?30:28),P.mute);
 const sg=[{n:'Odalina Mejía',r:'Fundadora',i:0}],n=1,pos=n==1?[.3]:n==2?[.24,.76]:n==3?[.19,.5,.81]:[],sw=V?270:310;
 sg.forEach((s,k)=>{const x=W*pos[k];{const g=im.firma||null;if(g){const fh=V?140:112,k=Math.min(fh/g.height,(sw*.9)/g.width),fw=g.width*k,hh=g.height*k;c.imageSmoothingEnabled=true;c.imageSmoothingQuality='high';c.drawImage(g,x-fw/2,Y.sig-hh+3,fw,hh)}}c.strokeStyle=P.ink;c.globalAlpha=.55;c.lineWidth=2;c.beginPath();c.moveTo(x-sw/2,Y.sig);c.lineTo(x+sw/2,Y.sig);c.stroke();c.globalAlpha=1;
  if(s.n)K.txt(c,s.n,x,Y.sig+34,K.SANS('700',V?23:22),P.ink);if(s.r)K.txt(c,s.r,x,Y.sig+64,K.fnt(st,'foot',V?26:24),P.mute)});
 if(st.seal&&n<=2)seal(c,P,st,n==0?mx:n==1?W*.7:mx,Y.sig-(V?18:10),V?64:58);
 K.txt(c,'Código de verificación: '+(d.code||'CERT-XXXX-XXXX'),mx,H-(V?118:104),K.SANS('700',V?21:19),P.mute,3);
 if(st.foot)K.txt(c,st.foot,mx,H-(V?88:76),K.fnt(st,'foot',V?24:22),P.mute);
 return{W,H}}
async function prep(st){await K.loadFonts();const imgs={logo:await K.loadImg(st.logo),bg:await K.loadImg(st.bgi)};imgs.firma=(await K.loadImg(FIRMA))||(await K.loadImg('firma.png'));imgs.sig=await Promise.all((st.sig||[]).map(s=>K.loadImg(s.img)));return imgs}
export async function certPaint(c,d,cd){const st=certDef(cd);return drawCert(c.getContext('2d'),d,st,await prep(st))}
export async function certCanvas(d,cd){const c=document.createElement('canvas');await certPaint(c,d,cd);return c}
export async function certPdf(d,cd){const c=await certCanvas(d,cd);return K.pdfFromJpegs([{w:c.width,h:c.height,jpg:K.b64bytes(c.toDataURL('image/jpeg',.93))}])}

/* Claves para buscar un documento: nombre completo y combinaciones de sus nombres, cédula y teléfono (con y sin el 1 del país) */
export function searchKeys(name,ced,tel,norm){const out=new Set(),add=x=>{const k=norm(x||'');if(k.length>=3)out.add(k)},w=String(name||'').trim().split(/\s+/).filter(Boolean);
 add(name);if(w.length>=2){add(w[0]+w[1]);add(w[0]+w[w.length-1]);if(w.length>=3){add(w[0]+w[1]+w[2]);add(w[0]+w[w.length-2]+w[w.length-1]);add(w[0]+w[w.length-2])}if(w.length>=4){add(w[0]+w[1]+w[2]+w[3])}}
 add(ced);const c=String(ced||'').replace(/\D/g,'');if(c.length==11)add(c);
 const t=String(tel||'').replace(/\D/g,'');if(t.length>=7){add(t);if(t.length==11&&t[0]=='1')add(t.slice(1));if(t.length==10)add('1'+t)}
 return[...out].slice(0,14)}
