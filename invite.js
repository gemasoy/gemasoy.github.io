/* ===== Diseñador de invitaciones SOY GEMA =====
   Frente y reverso dibujados en canvas. Todo se configura por evento (objeto "inv"). */

/* ---------- utilidades de color ---------- */
const hx=h=>{h=String(h||'#000000').replace('#','');if(h.length==3)h=h.split('').map(x=>x+x).join('');const n=parseInt(h,16)||0;return[n>>16&255,n>>8&255,n&255]};
const toHex=a=>'#'+a.map(v=>Math.max(0,Math.min(255,Math.round(v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const A=hx(a),B=hx(b);return toHex(A.map((v,i)=>v+(B[i]-v)*t))};
const hueOf=h=>{const[r,g,b]=hx(h).map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;if(!d)return 335;const H=mx==r?((g-b)/d)%6:mx==g?(b-r)/d+2:(r-g)/d+4;return Math.round((H*60+360)%360)};

/* ---------- paletas ---------- */
function mkPal(n,P,A,S,dark,leaf){
 const L=t=>mix(P,'#ffffff',t),D=t=>mix(P,'#000000',t);
 const o={n,P,A,dark:!!dark,gem:hueOf(P),leaf:leaf||(dark?'#5fa77a':'#8fc5a0'),pri:P,acc:A,f1:L(.28),f2:L(.68),g1:S,g2:mix(S,'#ffffff',.55),h1:mix(P,A,.45),h2:mix(mix(P,A,.45),'#ffffff',.6)};
 if(dark)Object.assign(o,{bg:[D(.9),D(.8),D(.68)],ink:'#f7efe6',mute:mix(P,'#ffffff',.5),box:'rgba(8,6,4,.78)',bok:'rgba(255,255,255,.07)',pri:L(.1),okBg:'#12392a',okFg:'#8de0b0',okLn:'#3e9a6e',wBg:'#3d3112',wFg:'#f4d27a',wLn:A});
 else Object.assign(o,{bg:[L(.94),L(.84),L(.68)],ink:D(.7),mute:mix(D(.45),'#ffffff',.3),box:'rgba(255,255,255,.93)',bok:'rgba(255,255,255,.5)',okBg:'#e2f3e8',okFg:'#2f7a4d',okLn:'#6db58a',wBg:'#fff0d3',wFg:'#9a6200',wLn:A});
 return o}
const PD={
 rosa:['Rosa gema','#c2527f','#d4a24c','#f2a29b'],rubi:['Rubí','#b3203f','#d4a24c','#e8856a'],coral:['Coral','#e0664f','#e6a817','#f4a8b8'],
 durazno:['Durazno','#e8896a','#b8892a','#f5c28a'],dorado:['Dorado real','#b48a1c','#7a2e4e','#e6b96b'],esmeralda:['Esmeralda','#1f8a63','#d4a24c','#8fd0b0'],
 turquesa:['Turquesa','#1a9aa8','#e98fb0','#8fd8de'],zafiro:['Zafiro','#2a55b5','#d4a24c','#8fb0ee'],cielo:['Cielo','#5b9bd5','#f2a1b8','#b6d8f2'],
 lavanda:['Lavanda','#8a6fc7','#d4a24c','#c9b6ec'],amatista:['Amatista','#7a3ea1','#e6a817','#d9a4ec'],vino:['Vino','#7b1e3a','#d9b26a','#c9707e'],
 perla:['Perla','#8c7a86','#d4a24c','#d9c9d2'],jardin:['Jardín','#d6537f','#e6b422','#f7a8c4','','#4f9a6a'],
 negro:['Noche y oro','#d4a24c','#e98fb0','#f2d58a','dark'],medianoche:['Medianoche','#8fb4ff','#f4d27a','#c6d6ff','dark'],rosaoscuro:['Rosa oscuro','#ff7fae','#f4d27a','#ffc2d9','dark']};
export const PALS=Object.fromEntries(Object.entries(PD).map(([k,v])=>[k,mkPal(v[0],v[1],v[2],v[3],v[4]=='dark',v[5])]));
export const palList=()=>Object.entries(PALS).map(([k,p])=>({k,n:p.n,a:p.bg[1],b:p.P,dark:p.dark}));
const palFor=st=>st.pal=='custom'?mkPal('Personalizada',st.c1||'#c2527f',st.c2||'#d4a24c',mix(st.c1||'#c2527f','#ffffff',.4),st.dark):(PALS[st.pal]||PALS.rosa);

/* ---------- opciones para los menús ---------- */
export const OPTS={
 fl:[['clasica','Flor clásica'],['margarita','Margaritas'],['rosa','Rosas'],['lirio','Lirios'],['hojas','Solo hojas y ramas'],['ninguna','Sin flores']],
 dens:[[1,'Poca decoración'],[2,'Decoración media'],[3,'Mucha decoración']],
 gm:[['diamante','Diamante'],['esmeralda','Esmeralda (corte rectangular)'],['redonda','Redonda brillante'],['cristal','Cristal hexagonal'],['corazon','Corazón'],['perla','Perlas'],['ninguna','Sin gemas']],
 gmc:[['pal','Del color de la paleta'],['arco','Multicolor']],
 shape:[['vertical','Vertical (tarjeta)'],['cuadrada','Cuadrada (Instagram)'],['historia','Historia (pantalla completa)'],['horizontal','Horizontal (postal)']],
 frame:[['doble','Doble borde redondeado'],['simple','Borde simple'],['esquinas','Esquinas doradas'],['puntos','Borde punteado'],['ninguno','Sin marco']],
 font:[['elegante','Elegante (Cormorant)'],['clasica','Clásica (Playfair)'],['romantica','Romántica (letra cursiva)'],['moderna','Moderna (sin serifa)']],
 pat:[['mixto','Gemas y flores'],['gemas','Solo gemas'],['flores','Solo flores'],['brillos','Solo brillos'],['liso','Liso']]};
const BTXT='• Llega 15 minutos antes del evento.\n• Presenta tu código único al ingresar.\n• Esta invitación es personal e intransferible.\n• Si tienes dudas, escríbenos por WhatsApp.';
export const invDef=(v={})=>({pal:'rosa',c1:'#c2527f',c2:'#d4a24c',dark:false,fl:'clasica',dens:2,gm:'diamante',gmc:'pal',shape:'vertical',frame:'doble',font:'elegante',brand:'SOY GEMA',sub:'',foot:'Presenta este código al ingresar',logo:'',bgi:'',bgo:70,...(v||{}),back:{on:true,pat:'mixto',title:'Detalles importantes',text:BTXT,foot:'¡Te esperamos!',...((v&&v.back)||{})}});

/* ---------- tipografías ---------- */
const CG='"Cormorant Garamond",Georgia,"Times New Roman",serif',DM='"DM Sans","Helvetica Neue",Arial,sans-serif',PF='"Playfair Display",Georgia,serif',GV='"Great Vibes","Brush Script MT",cursive';
const FS={
 elegante:{brand:[CG,'700',1,1],name:[CG,'italic 700',1,0],title:[CG,'700',1,0],val:[CG,'500',1,0],foot:[CG,'italic 500',1,0]},
 clasica:{brand:[PF,'700',.8,1],name:[PF,'italic 700',.78,0],title:[PF,'700',.74,0],val:[PF,'500',.8,0],foot:[PF,'italic 500',.82,0]},
 romantica:{brand:[GV,'400',1.3,0],name:[GV,'400',1.4,0],title:[GV,'400',1.2,0],val:[CG,'600',1,0],foot:[CG,'italic 600',1,0]},
 moderna:{brand:[DM,'700',.7,1],name:[DM,'700',.8,0],title:[DM,'700',.76,0],val:[DM,'500',.78,0],foot:[DM,'500',.78,0]}};
const SANS=(w,z)=>`${w} ${z}px ${DM}`;
const fo=st=>FS[st.font]||FS.elegante;
const fnt=(st,role,z)=>{const f=fo(st)[role];return`${f[1]} ${Math.round(z*f[2])}px ${f[0]}`};
const lsm=(st,role,z)=>fo(st)[role][3]*z;
/* tamaño "base" a partir del tamaño ya escalado (para volver a escalar con fnt) */
const unsc=(st,role,z)=>z/fo(st)[role][2];

/* ---------- dibujo básico ---------- */
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function leaf(c,x,y,L,rt,col){c.save();c.translate(x,y);c.rotate(rt);c.fillStyle=col;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(L*.5,-L*.34,L,0);c.quadraticCurveTo(L*.5,L*.34,0,0);c.fill();c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=2;c.beginPath();c.moveTo(L*.08,0);c.lineTo(L*.9,0);c.stroke();c.restore()}
function spark(c,x,y,r,col){c.save();c.translate(x,y);c.fillStyle=col;c.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4-Math.PI/2,q=i%2?r*.26:r;c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.closePath();c.fill();c.restore()}
const kcol=(P,k)=>k==1?[P.g1,P.g2]:k==2?[P.h1,P.h2]:[P.f1,P.f2];
const centro=(c,R,P)=>{const g=c.createRadialGradient(0,0,0,0,0,R*.24);g.addColorStop(0,mix(P.A,'#ffffff',.55));g.addColorStop(1,P.A);c.fillStyle=g;c.beginPath();c.arc(0,0,R*.22,0,Math.PI*2);c.fill();c.fillStyle='rgba(255,255,255,.8)';for(let i=0;i<6;i++){const a=i*Math.PI/3;c.beginPath();c.arc(Math.cos(a)*R*.12,Math.sin(a)*R*.12,R*.025,0,Math.PI*2);c.fill()}};
function flowerS(c,style,x,y,R,P,k,rt){const[a,b]=kcol(P,k);
 if(style=='hojas'){leaf(c,x,y,R*1.3,rt-.6,P.leaf);leaf(c,x,y,R*1.1,rt+.7,mix(P.leaf,'#ffffff',.2));return}
 if(style=='ninguna'){spark(c,x,y,R*.5,P.acc);return}
 c.save();c.translate(x,y);c.rotate(rt);
 if(style=='margarita'){const n=18;for(let i=0;i<n;i++){c.save();c.rotate(i*2*Math.PI/n);const g=c.createLinearGradient(0,0,0,-R);g.addColorStop(0,mix(b,'#ffffff',.3));g.addColorStop(1,mix(b,'#ffffff',.85));c.fillStyle=g;c.beginPath();c.ellipse(0,-R*.64,R*.1,R*.36,0,0,Math.PI*2);c.fill();c.strokeStyle=a;c.globalAlpha=.55;c.lineWidth=Math.max(1,R*.015);c.stroke();c.restore()}c.globalAlpha=1;
  const g2=c.createRadialGradient(0,0,0,0,0,R*.3);g2.addColorStop(0,mix(P.A,'#ffffff',.5));g2.addColorStop(1,P.A);c.fillStyle=g2;c.beginPath();c.arc(0,0,R*.28,0,Math.PI*2);c.fill();c.fillStyle='rgba(0,0,0,.18)';for(let i=0;i<14;i++){const an=i*2.4,rd=R*.04+R*.17*Math.sqrt(i/14);c.beginPath();c.arc(Math.cos(an)*rd,Math.sin(an)*rd,R*.018,0,Math.PI*2);c.fill()}}
 else if(style=='rosa'){const Ls=4;for(let l=0;l<Ls;l++){const r2=R*(1-l*.21),n=l<2?7:5,off=l*Math.PI/n;for(let i=0;i<n;i++){c.save();c.rotate(i*2*Math.PI/n+off);const g=c.createRadialGradient(0,-r2*.5,r2*.05,0,-r2*.45,r2*.55);g.addColorStop(0,mix(b,a,l/(Ls-1)*.6));g.addColorStop(1,mix(a,b,.35*(1-l/(Ls-1))));c.fillStyle=g;c.beginPath();c.ellipse(0,-r2*.46,r2*.37,r2*.5,0,0,Math.PI*2);c.fill();c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=Math.max(1.2,R*.022);c.stroke();c.restore()}}
  c.strokeStyle=mix(a,'#000000',.25);c.lineWidth=Math.max(1.5,R*.035);c.lineCap='round';c.beginPath();c.arc(0,0,R*.13,0,4.6);c.stroke();c.beginPath();c.arc(R*.03,0,R*.07,Math.PI,5.6);c.stroke()}
 else if(style=='lirio'){for(let i=0;i<6;i++){c.save();c.rotate(i*Math.PI/3);const g=c.createLinearGradient(0,0,0,-R);g.addColorStop(0,a);g.addColorStop(1,b);c.fillStyle=g;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(R*.4,-R*.35,0,-R);c.quadraticCurveTo(-R*.4,-R*.35,0,0);c.fill();c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=Math.max(1.2,R*.02);c.stroke();c.strokeStyle=mix(a,'#000000',.15);c.globalAlpha=.5;c.beginPath();c.moveTo(0,-R*.12);c.lineTo(0,-R*.78);c.stroke();c.globalAlpha=1;c.restore()}
  for(let i=0;i<5;i++){const an=-Math.PI/2+(i-2)*.5,ex=Math.cos(an)*R*.4,ey=Math.sin(an)*R*.4;c.strokeStyle=mix(P.A,'#000000',.2);c.lineWidth=Math.max(1.2,R*.02);c.beginPath();c.moveTo(0,0);c.lineTo(ex,ey);c.stroke();c.fillStyle=P.A;c.beginPath();c.arc(ex,ey,R*.045,0,Math.PI*2);c.fill()}}
 else{const n=8;for(let i=0;i<n;i++){c.save();c.rotate(i*2*Math.PI/n);const g=c.createRadialGradient(0,-R*.6,R*.04,0,-R*.55,R*.62);g.addColorStop(0,b);g.addColorStop(1,a);c.fillStyle=g;c.beginPath();c.ellipse(0,-R*.56,R*.3,R*.5,0,0,Math.PI*2);c.fill();c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=Math.max(1.5,R*.03);c.stroke();c.restore()}centro(c,R,P)}
 c.restore()}
const RB=[335,12,46,150,196,268];
function gem(c,P,st,x,y,s,idx,rt){const kind=st.gm;if(kind=='ninguna'){spark(c,x,y,s*.55,P.acc);return}
 const h=st.gmc=='arco'?RB[(idx||0)%6]:P.gem;c.save();c.translate(x,y);c.rotate(rt||0);
 const fp=(pts,l,sat)=>{c.beginPath();pts.forEach((p,i)=>c[i?'lineTo':'moveTo'](p[0]*s,p[1]*s));c.closePath();c.fillStyle=`hsl(${h} ${sat||72}% ${l}%)`;c.fill();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=Math.max(1.2,s*.04);c.lineJoin='round';c.stroke()};
 const glint=(gx,gy,w)=>{c.fillStyle='rgba(255,255,255,.85)';c.beginPath();c.ellipse(gx*s,gy*s,w*s,w*.45*s,-.5,0,Math.PI*2);c.fill()};
 if(kind=='esmeralda'){const O=[[-.55,-.95],[.55,-.95],[.95,-.55],[.95,.55],[.55,.95],[-.55,.95],[-.95,.55],[-.95,-.55]],I=O.map(p=>[p[0]*.56,p[1]*.56]),Ls=[84,70,60,50,44,54,66,78];O.forEach((p,i)=>{const j=(i+1)%8;fp([p,O[j],I[j],I[i]],Ls[i])});fp(I,90);glint(-.25,-.45,.16)}
 else if(kind=='redonda'){const O=Array.from({length:8},(_,i)=>[Math.cos(i*Math.PI/4+Math.PI/8)*.95,Math.sin(i*Math.PI/4+Math.PI/8)*.95]),I=O.map(p=>[p[0]*.5,p[1]*.5]),Ls=[82,66,56,48,42,52,64,76];O.forEach((p,i)=>{const j=(i+1)%8;fp([p,O[j],I[j],I[i]],Ls[i])});fp(I,88);glint(-.2,-.25,.16)}
 else if(kind=='cristal'){const O=Array.from({length:6},(_,i)=>[Math.cos(-Math.PI/2+i*Math.PI/3)*.98,Math.sin(-Math.PI/2+i*Math.PI/3)*.98]),Ls=[84,66,50,44,58,76];O.forEach((p,i)=>fp([[0,0],p,O[(i+1)%6]],Ls[i]));glint(-.18,-.45,.14)}
 else if(kind=='corazon'){c.beginPath();c.moveTo(0,s*.95);c.bezierCurveTo(-s*1.3,s*.1,-s*.95,-s*.95,0,-s*.42);c.bezierCurveTo(s*.95,-s*.95,s*1.3,s*.1,0,s*.95);c.closePath();const g=c.createLinearGradient(-s,-s,s,s);g.addColorStop(0,`hsl(${h} 80% 78%)`);g.addColorStop(.55,`hsl(${h} 72% 58%)`);g.addColorStop(1,`hsl(${h} 70% 42%)`);c.fillStyle=g;c.fill();c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=Math.max(1.2,s*.05);c.stroke();c.strokeStyle='rgba(255,255,255,.5)';c.lineWidth=Math.max(1,s*.035);c.beginPath();c.moveTo(0,-s*.42);c.lineTo(0,s*.95);c.moveTo(-s*.62,-s*.3);c.lineTo(0,s*.35);c.moveTo(s*.62,-s*.3);c.lineTo(0,s*.35);c.stroke();glint(-.5,-.38,.17)}
 else if(kind=='perla'){const g=c.createRadialGradient(-s*.3,-s*.32,s*.05,0,0,s*.9);g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#f6eee8');g.addColorStop(1,'#c9bdb6');c.fillStyle=g;c.beginPath();c.arc(0,0,s*.82,0,Math.PI*2);c.fill();c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=Math.max(1.2,s*.04);c.stroke();glint(-.3,-.34,.2)}
 else{const Pt=[[-1,-.25],[-.55,-.8],[.55,-.8],[1,-.25],[0,1]],A=[-.2,-.25],B=[.2,-.25];fp([Pt[0],Pt[1],A],76);fp([Pt[1],Pt[2],B,A],88);fp([Pt[2],Pt[3],B],66);fp([Pt[0],A,Pt[4]],60);fp([A,B,Pt[4]],72);fp([B,Pt[3],Pt[4]],50);glint(-.3,-.58,.16)}
 c.restore()}

/* racimos de las esquinas */
function cluster(c,P,st,x,y,sx,sy,K){const fl=st.fl,d=+st.dens||2;c.save();c.translate(x,y);c.scale(sx*K,sy*K);
 const lv=[[30,10,150,.25],[20,40,130,.9],[-5,30,120,1.5],[60,-30,110,-.35],[10,70,120,1.2],[75,50,100,.55]],lv2=lv.concat([[40,-60,130,-.9],[90,10,140,.1],[-30,80,110,1.9],[100,60,110,.8]]);
 (fl=='hojas'?lv2:lv.slice(0,d==1?4:6)).forEach(([a,b,L,r],i)=>leaf(c,a,b,L,r,i%2?mix(P.leaf,'#ffffff',.18):P.leaf));
 if(fl=='hojas'){[[70,-70,12],[110,-30,10],[130,30,11],[-20,100,10],[30,120,12],[95,95,9]].forEach(([a,b,r])=>{c.fillStyle=P.f1;c.beginPath();c.arc(a,b,r,0,Math.PI*2);c.fill();c.fillStyle=P.f2;c.beginPath();c.arc(a-r*.3,b-r*.3,r*.35,0,Math.PI*2);c.fill()})}
 else if(fl!='ninguna'){flowerS(c,fl,0,0,98,P,0,0);if(d>=2){flowerS(c,fl,118,-16,58,P,1,.3);flowerS(c,fl,-18,122,52,P,2,.2)}if(d>=3){flowerS(c,fl,158,78,38,P,0,.5);flowerS(c,fl,-6,-98,40,P,1,.9);flowerS(c,fl,100,118,34,P,2,.1)}}
 if(st.gm!='ninguna'){gem(c,P,st,118,100,30,0,.25);if(d>=2){gem(c,P,st,-46,-26,20,1,-.4);gem(c,P,st,88,-86,17,2,.5)}if(d>=3)gem(c,P,st,150,20,18,3,.2)}
 spark(c,175,20,13,P.acc);if(d>=2){spark(c,40,170,11,P.acc);spark(c,-60,60,9,'#ffffff')}c.restore()}

function rnd(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=(t+Math.imul(t^t>>>7,61|t))^t;return((t^t>>>14)>>>0)/4294967296}}
function pattern(c,P,st,W,H,kind){if(kind=='liso')return;const R=rnd(11),gx=Math.max(4,Math.round(W/105)),gy=Math.max(4,Math.round(H/105));c.save();c.globalAlpha=.6;
 for(let i=0;i<gx;i++)for(let j=0;j<gy;j++){const x=(i+.5)*W/gx+(R()-.5)*46,y=(j+.5)*H/gy+(R()-.5)*46,t=R(),rt=(R()-.5)*1.2,pick=kind=='gemas'?0:kind=='flores'?1:kind=='brillos'?2:(t<.42?0:t<.84?1:2);
  if(pick==0)gem(c,P,st,x,y,15+R()*11,i+j,rt);else if(pick==1)flowerS(c,st.fl=='ninguna'?'clasica':st.fl,x,y,17+R()*11,P,(i+j)%3,rt);else spark(c,x,y,8+R()*7,P.acc)}
 c.restore()}

/* texto */
function txt(c,s,x,y,font,col,ls,al){c.font=font;c.fillStyle=col;c.textAlign=al||'center';c.textBaseline='alphabetic';const L=('letterSpacing' in c);if(L)c.letterSpacing=(ls||0)+'px';c.fillText(s,x+(ls&&L&&(al||'center')=='center'?ls/2:0),y);if(L)c.letterSpacing='0px'}
function wrap(c,s,maxW,font,maxLines){c.font=font;if('letterSpacing' in c)c.letterSpacing='0px';const w=String(s||'').split(/\s+/).filter(Boolean),L=[];let cur='';for(const t of w){const n=cur?cur+' '+t:t;if(c.measureText(n).width>maxW&&cur){L.push(cur);cur=t}else cur=n}if(cur)L.push(cur);if(maxLines&&L.length>maxLines){const k=L.slice(0,maxLines);k[maxLines-1]=k[maxLines-1].replace(/\s*\S*$/,'')+'…';return k}return L}
/* devuelve el tamaño BASE (sin escalar) que cabe en maxW */
function fitF(c,st,role,s,maxW,size,min){let z=size;do{c.font=fnt(st,role,z);if(c.measureText(s).width<=maxW)break;z-=2}while(z>min);return z}
function drawLogo(c,im,x,y,box){const r=Math.min(box/im.width,box/im.height),w=im.width*r,h=im.height*r;c.drawImage(im,x-w/2,y-h/2,w,h)}
function bigGem(c,P,st,imgs,x,y,s){if(imgs.logo)drawLogo(c,imgs.logo,x,y,s*2.4);else gem(c,P,st,x,y,s,0,0)}

/* ---------- fondo, marco y racimos ---------- */
function frame(c,P,st,W,H){const k=st.frame;if(k=='ninguno')return;
 if(k=='simple'){c.lineWidth=6;c.strokeStyle=P.pri;rr(c,34,34,W-68,H-68,30);c.stroke();return}
 if(k=='puntos'){c.save();c.setLineDash([1,15]);c.lineCap='round';c.lineWidth=8;c.strokeStyle=P.pri;rr(c,40,40,W-80,H-80,34);c.stroke();c.setLineDash([]);c.lineWidth=2;c.strokeStyle=P.acc;rr(c,62,62,W-124,H-124,24);c.stroke();c.restore();return}
 if(k=='esquinas'){const m=44,L=140;c.save();c.lineCap='round';c.lineWidth=8;c.strokeStyle=P.acc;[[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]].forEach(([x,y,a,b])=>{c.beginPath();c.moveTo(x,y+b*L);c.lineTo(x,y);c.lineTo(x+a*L,y);c.stroke()});c.lineWidth=2.5;c.strokeStyle=P.pri;rr(c,m+18,m+18,W-2*m-36,H-2*m-36,8);c.stroke();c.restore();return}
 c.lineWidth=8;c.strokeStyle=P.pri;rr(c,30,30,W-60,H-60,40);c.stroke();c.lineWidth=2.5;c.strokeStyle=P.acc;rr(c,52,52,W-104,H-104,28);c.stroke()}
function drawBase(c,P,st,W,H,imgs){
 const g=c.createLinearGradient(0,0,0,H);g.addColorStop(0,P.bg[0]);g.addColorStop(.55,P.bg[1]);g.addColorStop(1,P.bg[2]);c.fillStyle=g;c.fillRect(0,0,W,H);
 if(imgs.bg){const r=Math.max(W/imgs.bg.width,H/imgs.bg.height),w=imgs.bg.width*r,h=imgs.bg.height*r;c.drawImage(imgs.bg,(W-w)/2,(H-h)/2,w,h);c.fillStyle=P.dark?`rgba(0,0,0,${(st.bgo||70)/100})`:`rgba(255,255,255,${(st.bgo||70)/100})`;c.fillRect(0,0,W,H)}
 else{c.fillStyle=P.bok;[[.17,.32,.08],[.84,.4,.055],[.13,.66,.05],[.88,.7,.075],[.78,.22,.04]].forEach(([a,b,q])=>{c.beginPath();c.arc(a*W,b*H,q*Math.min(W,H),0,Math.PI*2);c.fill()})}
 frame(c,P,st,W,H);
 const u=Math.min(W,H)/900,K=[.56,.72,.9][(+st.dens||2)-1]*u,m=76*u;[[m,m,1,1],[W-m,m,-1,1],[m,H-m,1,-1],[W-m,H-m,-1,-1]].forEach(([x,y,a,b])=>cluster(c,P,st,x,y,a,b,K))}

/* ---------- frente: vertical (también cuadrada e historia, escalada) ---------- */
function pill(c,P,st,r,e,x,y){const ok=r.st=='aceptada',t=ok?'RESERVA CONFIRMADA':(e.pay?'CUPO APARTADO · PAGO POR CONFIRMAR':'CUPO APARTADO');c.font=SANS('700',21);if('letterSpacing' in c)c.letterSpacing='3px';const pw=c.measureText(t).width+60;if('letterSpacing' in c)c.letterSpacing='0px';
 c.fillStyle=ok?P.okBg:P.wBg;rr(c,x-pw/2,y,pw,46,23);c.fill();c.strokeStyle=ok?P.okLn:P.wLn;c.lineWidth=2;c.stroke();txt(c,t,x,y+31,SANS('700',21),ok?P.okFg:P.wFg,3)}
function divider(c,P,st,x,y,half){c.strokeStyle=P.acc;c.lineWidth=2.5;c.beginPath();c.moveTo(x-half,y);c.lineTo(x-34,y);c.moveTo(x+34,y);c.lineTo(x+half,y);c.stroke();gem(c,P,st,x,y,15,0,0)}
const subOf=(st,r)=>st.sub||(r.st=='aceptada'?'INVITACIÓN':'RESERVA'),LHT=st=>st.font=='romantica'?58:52;
function measureV(c,r,e,st){const lh=LHT(st),tl=wrap(c,e.title||'',660,fnt(st,'title',46),3),dl=wrap(c,e.date||'Por confirmar',640,fnt(st,'val',36),2),ll=wrap(c,e.loc||'Por confirmar',640,fnt(st,'val',36),2);
 const y0=752+(tl.length-1)*lh,yd=y0+128,yl=yd+(dl.length-1)*42+66,by=yl+42+(ll.length-1)*42+62;return{tl,dl,ll,y0,yd,yl,by,lh,Hc:Math.max(1320,by+104+170)}}
function brandT(c,P,st,s0,x,y,maxW,size){const s=st.font=='romantica'?String(s0).replace(/ /g,'   '):s0,z=fitF(c,st,'brand',s,maxW,size,26);txt(c,s,x,y,fnt(st,'brand',z),P.pri,lsm(st,'brand',z/9))}
function contentV(c,m,P,st,r,e,imgs){const mx=450,br=st.brand||'SOY GEMA';
 bigGem(c,P,st,imgs,mx,205,62);if(!imgs.logo){spark(c,mx-118,172,16,P.acc);spark(c,mx+122,188,13,P.acc);spark(c,mx-78,246,9,'#ffffff');spark(c,mx+88,118,10,'#ffffff')}
 const sc=st.font=='romantica';brandT(c,P,st,br,mx,sc?338:350,780,96);
 txt(c,subOf(st,r),mx,sc?412:402,SANS('500',26),P.ink,9);divider(c,P,st,mx,448,240);pill(c,P,st,r,e,mx,478);
 txt(c,'PARA',mx,sc?568:588,SANS('500',21),P.mute,8);txt(c,r.name||'',mx,sc?678:664,fnt(st,'name',fitF(c,st,'name',r.name||'',640,70,34)),P.ink);
 m.tl.forEach((s,i)=>txt(c,s,mx,752+i*m.lh,fnt(st,'title',46),P.pri));
 c.strokeStyle=P.pri;c.globalAlpha=.28;c.lineWidth=1.5;c.beginPath();c.moveTo(300,m.y0+34);c.lineTo(600,m.y0+34);c.stroke();c.globalAlpha=1;
 txt(c,'FECHA',mx,m.y0+84,SANS('700',19),P.pri,7);m.dl.forEach((s,i)=>txt(c,s,mx,m.yd+i*42,fnt(st,'val',36),P.ink));
 txt(c,'LUGAR',mx,m.yl,SANS('700',19),P.pri,7);m.ll.forEach((s,i)=>txt(c,s,mx,m.yl+42+i*42,fnt(st,'val',36),P.ink));
 codeBox(c,P,st,r,mx,m.by,+st.dens==3?490:530);txt(c,st.foot||'',mx,m.by+104+58,fnt(st,'foot',28),P.mute)}
function codeBox(c,P,st,r,x,y,w){c.fillStyle=P.box;rr(c,x-w/2,y,w,104,22);c.fill();c.save();c.setLineDash([12,9]);c.strokeStyle=P.pri;c.lineWidth=2.5;rr(c,x-w/2,y,w,104,22);c.stroke();c.restore();
 txt(c,'CÓDIGO ÚNICO',x,y+32,SANS('700',18),P.mute,7);let z=50;do{c.font=SANS('700',z);if(c.measureText(r.code||'—').width<=w-50)break;z-=2}while(z>26);txt(c,r.code||'—',x,y+80,SANS('700',z),P.pri,5)}

/* ---------- frente: horizontal ---------- */
function measureH(c,r,e,st){const lh=LHT(st)-4,tl=wrap(c,e.title||'',640,fnt(st,'title',44),3),dl=wrap(c,e.date||'Por confirmar',300,fnt(st,'val',32),3),ll=wrap(c,e.loc||'Por confirmar',300,fnt(st,'val',32),3);
 let yt=230,yl0=yt+(tl.length-1)*lh+60,yv=yl0+56,by=yv+(Math.max(dl.length,ll.length)-1)*40+70;const H=Math.max(900,by+104+120),top=yt-50,bot=by+104+70,off=Math.max(0,(H-(bot-top))/2-top);yt+=off;yl0+=off;yv+=off;by+=off;return{tl,dl,ll,lh,yt,yl0,yv,by,H}}
function contentH(c,m,P,st,r,e,imgs,W,H){const lx=420,rx=1060,y1=Math.max(190,H*.21),br=st.brand||'SOY GEMA';
 bigGem(c,P,st,imgs,lx,y1,58);brandT(c,P,st,br,lx,y1+135,640,92);
 const y2=y1+185;txt(c,subOf(st,r),lx,y2,SANS('500',24),P.ink,8);divider(c,P,st,lx,y2+42,210);pill(c,P,st,r,e,lx,y2+72);
 txt(c,'PARA',lx,y2+175,SANS('500',20),P.mute,8);txt(c,r.name||'',lx,y2+250,fnt(st,'name',fitF(c,st,'name',r.name||'',600,66,32)),P.ink);
 c.save();c.strokeStyle=P.acc;c.globalAlpha=.8;c.setLineDash([1,13]);c.lineCap='round';c.lineWidth=5;c.beginPath();c.moveTo(750,150);c.lineTo(750,H-150);c.stroke();c.restore();
 m.tl.forEach((s,i)=>txt(c,s,rx,m.yt+i*m.lh,fnt(st,'title',44),P.pri));
 txt(c,'FECHA',rx-170,m.yl0,SANS('700',18),P.pri,6);m.dl.forEach((s,i)=>txt(c,s,rx-170,m.yv+i*40,fnt(st,'val',32),P.ink));
 txt(c,'LUGAR',rx+170,m.yl0,SANS('700',18),P.pri,6);m.ll.forEach((s,i)=>txt(c,s,rx+170,m.yv+i*40,fnt(st,'val',32),P.ink));
 codeBox(c,P,st,r,rx,m.by,500);txt(c,st.foot||'',rx,m.by+104+56,fnt(st,'foot',27),P.mute)}

/* ---------- reverso ---------- */
function contentB(c,P,st,r,e,imgs,W,H){const b=st.back,hz=W>H,cw=hz?W-420:W-200,ch=hz?H-190:H-300,x=(W-cw)/2,y=(H-ch)/2,mx=W/2,br=st.brand||'SOY GEMA';
 pattern(c,P,st,W,H,b.pat);
 c.fillStyle=P.box;rr(c,x,y,cw,ch,34);c.fill();c.strokeStyle=P.pri;c.lineWidth=3;rr(c,x,y,cw,ch,34);c.stroke();c.strokeStyle=P.acc;c.lineWidth=1.8;rr(c,x+14,y+14,cw-28,ch-28,24);c.stroke();
 const sc=st.font=='romantica',ty=sc?262:250;bigGem(c,P,st,imgs,mx,y+90,34);brandT(c,P,st,br,mx,y+(sc?168:175),cw-140,56);
 txt(c,b.title||'',mx,y+ty,fnt(st,'title',fitF(c,st,'title',b.title||'',cw-120,44,24)),P.ink);
 c.strokeStyle=P.acc;c.lineWidth=2.5;c.beginPath();c.moveTo(mx-90,y+ty+26);c.lineTo(mx+90,y+ty+26);c.stroke();
 const top=y+ty+72,bot=y+ch-165,paras=String(b.text||'').split('\n');let z=hz?34:(W>900?46:38),lines=[];
 for(;z>=18;z-=2){lines=[];paras.forEach(p=>{const w=wrap(c,p,cw-130,fnt(st,'val',z));(w.length?w:['']).forEach(l=>lines.push(l))});if(lines.length*z*1.42<=bot-top)break}
 const y0=top+Math.max(0,(bot-top-lines.length*z*1.42)/2);lines.forEach((l,i)=>txt(c,l,mx,y0+z+i*z*1.42,fnt(st,'val',z),P.ink));
 txt(c,b.foot||'',mx,y+ch-102,fnt(st,'foot',30),P.pri);txt(c,'Código: '+(r.code||'—'),mx,y+ch-50,SANS('700',20),P.mute,4)}

/* ---------- API ---------- */
const SH={vertical:[900,0],cuadrada:[1080,1080],historia:[1080,1920],horizontal:[1500,0]};
export function drawInvite(c,r,e,inv,side,imgs){const st=invDef(inv),P=palFor(st),im=imgs||{},sh=st.shape in SH?st.shape:'vertical';let W=SH[sh][0],H=SH[sh][1],m,k=1;
 if(sh=='horizontal'){m=measureH(c,r,e,st);H=m.H}else{m=measureV(c,r,e,st);if(sh=='vertical')H=m.Hc;else k=Math.min(1.2,(H-60)/m.Hc)}
 c.canvas.width=W;c.canvas.height=H;drawBase(c,P,st,W,H,im);
 if(side=='b')contentB(c,P,st,r,e,im,W,H);
 else if(sh=='horizontal')contentH(c,m,P,st,r,e,im,W,H);
 else{c.save();c.translate((W-900*k)/2,(H-m.Hc*k)/2);c.scale(k,k);contentV(c,m,P,st,r,e,im);c.restore()}
 return{W,H}}
let FP=null;const loadFonts=()=>FP||(FP=(async()=>{try{if(typeof document=='undefined'||!document.fonts)return;const T='AaÁáÉéÍíÓóÚúÑñ¡¿0123456789';await Promise.race([Promise.all(['700 40px "Cormorant Garamond"','italic 700 40px "Cormorant Garamond"','500 40px "Cormorant Garamond"','italic 500 40px "Cormorant Garamond"','600 40px "Cormorant Garamond"','italic 600 40px "Cormorant Garamond"','500 20px "DM Sans"','700 20px "DM Sans"','700 40px "Playfair Display"','italic 700 40px "Playfair Display"','500 40px "Playfair Display"','italic 500 40px "Playfair Display"','400 40px "Great Vibes"'].map(f=>document.fonts.load(f,T))),new Promise(k=>setTimeout(k,3000))])}catch(x){}})());
const IMC=new Map(),loadImg=u=>{if(!u)return Promise.resolve(null);if(!IMC.has(u))IMC.set(u,new Promise(ok=>{try{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=u;setTimeout(()=>ok(null),8000)}catch(x){ok(null)}}));return IMC.get(u)};
export async function paint(c,r,e,inv,side){const st=invDef(inv);await loadFonts();const imgs={logo:await loadImg(st.logo),bg:await loadImg(st.bgi)};return drawInvite(c.getContext('2d'),r,e,st,side,imgs)}
export async function inviteCanvas(r,e,inv,side){const c=document.createElement('canvas');await paint(c,r,e,inv,side||'f');return c}

/* ---------- PDF (frente + reverso) sin librerías ---------- */
function b64bytes(u){const s=atob(u.split(',')[1]),a=new Uint8Array(s.length);for(let i=0;i<s.length;i++)a[i]=s.charCodeAt(i);return a}
export function pdfFromJpegs(pgs){const enc=new TextEncoder(),parts=[],offs=[];let len=0;const add=b=>{if(typeof b=='string')b=enc.encode(b);parts.push(b);len+=b.length},obj=(n,body)=>{offs[n]=len;add(n+' 0 obj\n'+body+'\nendobj\n')};
 add('%PDF-1.4\n%\u00e2\u00e3\u00cf\u00d3\n');const N=pgs.length;obj(1,'<< /Type /Catalog /Pages 2 0 R >>');obj(2,'<< /Type /Pages /Kids ['+pgs.map((_,i)=>(3+3*i)+' 0 R').join(' ')+'] /Count '+N+' >>');
 pgs.forEach((p,i)=>{const s=800/Math.max(p.w,p.h),pw=Math.round(p.w*s),ph=Math.round(p.h*s),n=3+3*i,cs='q '+pw+' 0 0 '+ph+' 0 0 cm /Im0 Do Q';
  obj(n,'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 '+pw+' '+ph+'] /Resources << /XObject << /Im0 '+(n+2)+' 0 R >> >> /Contents '+(n+1)+' 0 R >>');obj(n+1,'<< /Length '+cs.length+' >>\nstream\n'+cs+'\nendstream');
  offs[n+2]=len;add((n+2)+' 0 obj\n<< /Type /XObject /Subtype /Image /Width '+p.w+' /Height '+p.h+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+p.jpg.length+' >>\nstream\n');add(p.jpg);add('\nendstream\nendobj\n')});
 const xr=len,tot=3*N+3;add('xref\n0 '+tot+'\n0000000000 65535 f \n');for(let i=1;i<tot;i++)add(String(offs[i]).padStart(10,'0')+' 00000 n \n');add('trailer\n<< /Size '+tot+' /Root 1 0 R >>\nstartxref\n'+xr+'\n%%EOF');return new Blob(parts,{type:'application/pdf'})}
export async function invitePdf(r,e,inv){const st=invDef(inv),sides=st.back.on?['f','b']:['f'],pgs=[];for(const s of sides){const c=await inviteCanvas(r,e,st,s);pgs.push({w:c.width,h:c.height,jpg:b64bytes(c.toDataURL('image/jpeg',.93))})}return pdfFromJpegs(pgs)}

/* Herramientas compartidas con el diseñador de certificados */
export const K={mix,palFor,drawBase,txt,wrap,fnt,fitF,lsm,SANS,gem,spark,flowerS,rr,divider,drawLogo,loadFonts,loadImg,b64bytes,pdfFromJpegs};
