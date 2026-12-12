export const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
/* ---------- Gemas ---------- */
let U=0;const F={1:[[50,140],[135,45],[110,140]],2:[[135,45],[110,140],[160,140]],3:[[135,45],[265,45],[240,140],[160,140]],4:[[265,45],[240,140],[290,140]],5:[[265,45],[290,140],[350,140]],6:[[50,140],[110,140],[200,365]],7:[[110,140],[160,140],[200,365]],8:[[160,140],[240,140],[200,365]],9:[[240,140],[290,140],[200,365]],10:[[290,140],[350,140],[200,365]]};
const LT=[80,70,90,66,58,74,60,66,50,72];
function gemG(hue,n=3,sat=78){const u=++U,pts=a=>a.map(p=>p.join(',')).join(' ');
 if(n==0)return`<polygon points="60,320 70,220 150,140 260,160 340,230 335,320 220,365 120,355" fill="hsl(${hue} 18% 62%)"/><polygon points="150,140 260,160 220,250 120,230" fill="hsl(${hue} 20% 72%)" opacity=".7"/><polyline points="120,355 140,250 260,160" fill="none" stroke="#fff" opacity=".25" stroke-width="4"/>`;
 if(n==1)return`<polygon points="60,320 70,220 150,140 260,160 340,230 335,320 220,365 120,355" fill="hsl(${hue} 40% 74%)"/><g fill="none" stroke="#fff" stroke-width="4" opacity=".7"><polyline points="70,220 160,250 120,355"/><polyline points="160,250 260,160"/><polyline points="160,250 220,365"/><polyline points="260,160 335,320"/></g><polygon points="150,140 260,160 160,250" fill="#fff" opacity=".3"/>`;
 let s=`<defs><clipPath id="c${u}"><polygon points="50,140 135,45 265,45 350,140 200,365"/></clipPath></defs><g opacity="${n==2?.62:1}">`;
 for(let i=1;i<=10;i++)s+=`<polygon points="${pts(F[i])}" fill="hsl(${hue} ${n==2?45:sat}% ${LT[i-1]}%)" stroke="#fff" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round"/>`;
 s+='</g>';if(n==3)s+=`<g clip-path="url(#c${u})"><g class="shim"><rect x="-190" y="0" width="60" height="380" fill="#fff" opacity=".5" transform="skewX(-22)"/><rect x="-110" y="0" width="22" height="380" fill="#fff" opacity=".4" transform="skewX(-22)"/></g></g>`;
 return s}
const star=(x,y,r,d=0)=>`<path class="tw" style="animation-delay:${d}s" transform="translate(${x} ${y})" d="M0-${r} L${r*.22} -${r*.22} L${r} 0 L${r*.22} ${r*.22} L0 ${r} L-${r*.22} ${r*.22} L-${r} 0 L-${r*.22} -${r*.22}Z" fill="#fff" stroke="#e98fb0" stroke-width="1"/>`;
const mini=(h,n=3)=>`<svg viewBox="0 0 400 380" aria-hidden="true">${gemG(h,n)}</svg>`;
function hero(n){return`<svg viewBox="0 0 520 480" role="img" aria-label="Gema en etapa ${n+1} de 4"><defs><radialGradient id="gl"><stop offset="0" stop-color="#f6b8cd" stop-opacity=".9"/><stop offset="1" stop-color="#f6b8cd" stop-opacity="0"/></radialGradient></defs>
<circle cx="260" cy="250" r="230" fill="url(#gl)"/><circle cx="260" cy="250" r="195" fill="none" stroke="#e98fb0" stroke-opacity=".35" stroke-dasharray="3 9"/>
<g transform="translate(10 215) rotate(-14) scale(.36)" class="fl">${gemG(275,3,60)}</g><g transform="translate(375 250) rotate(12) scale(.32)" class="fl" style="animation-delay:-2s">${gemG(18,3,85)}</g><g transform="translate(360 28) rotate(8) scale(.2)" class="fl" style="animation-delay:-4s">${gemG(335,3)}</g><g transform="translate(60 40) rotate(-8) scale(.18)" class="fl" style="animation-delay:-1s">${gemG(300,3,70)}</g>
<g transform="translate(70 70) scale(.95)" class="fl" style="animation-delay:-3s">${gemG(335,n)}</g>
${n==3?star(110,90,16)+star(430,120,12,.8)+star(380,400,14,1.5)+star(80,360,10,.4)+star(260,40,13,1.1):''}</svg>`}
const INFO=['Origen: una piedra en bruto, sin forma, pero con todo el potencial.','Presión: los momentos difíciles la van definiendo.','Tallado: cada aprendizaje abre una nueva faceta.','Brillo: la gema muestra su valor. Eras tú desde el inicio.'];
let stg=0;function showGem(){$('#hero').innerHTML=hero(stg);$('#gtxt').textContent=INFO[stg];$('#stages').innerHTML=['Origen','Presión','Tallado','Brillo'].map((t,i)=>`<button class="${i==stg?'on':''}" data-g="${i}">${mini(335,i)}${t}</button>`).join('')}
$('#stages').onclick=e=>{const b=e.target.closest('[data-g]');if(b){stg=+b.dataset.g;showGem()}};
setInterval(()=>{stg=(stg+1)%4;showGem()},4500);
function poster(t,h){const w=t.split(' '),m=Math.ceil(w.length/2),l1=w.slice(0,m).join(' '),l2=w.slice(m).join(' '),i=++U;
 return'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 520"><defs><linearGradient id="b${i}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${h} 85% 90%)"/><stop offset="1" stop-color="hsl(${h} 55% 62%)"/></linearGradient></defs><rect width="400" height="520" fill="url(#b${i})"/><circle cx="200" cy="190" r="140" fill="#fff" opacity=".25"/><g transform="translate(70 70) scale(.65)">${gemG(h)}</g><text x="200" y="400" font-family="Georgia,serif" font-size="38" font-weight="700" fill="#fff" text-anchor="middle">${esc(l1)}</text><text x="200" y="445" font-family="Georgia,serif" font-size="38" font-weight="700" fill="#fff" text-anchor="middle">${esc(l2)}</text><text x="200" y="490" font-family="Georgia,serif" font-size="18" fill="#fff" text-anchor="middle" letter-spacing="6">SOY GEMA</text></svg>`)}

export{gemG,mini,hero,poster,showGem};
