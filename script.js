const $=id=>document.getElementById(id),HX=['','#38B764','#FFCD75','#EF7D57'],ri=(a,b)=>a+Math.floor(Math.random()*(b-a+1));
const fmt=n=>+n.toFixed(2)||0,m=n=>String(fmt(n)).replace('-','−');
const T=(n,s)=>fmt(n)==0?'':(n<0?' \u2212 ':' + ')+(Math.abs(n)==1&&s!==''?'':m(Math.abs(n)))+s;
/* Pemformat aljabar: bx(n)="nx" tanpa angka 1; sm([[koef,faktor],...]) = jumlah suku rapi (suku nol dibuang, koefisien \u00b11 disederhanakan, faktor '' = konstanta) */
const bx=n=>fmt(n)==1?'x':fmt(n)==-1?'\u2212x':m(n)+'x';
const sm=t=>{const z=t.filter(([n])=>fmt(n)!=0);return z.length?z.map(([n,f],i)=>(n<0?(i?' \u2212 ':'\u2212'):(i?' + ':''))+(Math.abs(n)==1&&f!==''?'':m(Math.abs(n)))+f).join(''):'0'};
const eqs=(A,B,C)=>`$${A==1?'':A==-1?'-':m(A)}y''${T(B,"y'")}${T(C,'y')}=0$`,bd=k=>`<span class="badge" style="background:${HX[k]}">KASUS ${k}</span>`;
/* Model solusi. f1,f2 = solusi dasar; p = turunan pertama; q = turunan kedua (semua eksak/analitik, tanpa beda hingga) */
function model({A,B,C,y0,v0}){
 const D=B*B-4*A*C,e=Math.exp,E=1e-9;let a,b=0,c1,c2,f1,f2,p1,p2,q1,q2,k;
 if(D>E){const q=Math.sqrt(D);[a,b]=[(-B-q)/(2*A),(-B+q)/(2*A)].sort((x,y)=>x-y);k=1;c2=(v0-a*y0)/(b-a);c1=y0-c2;
  f1=x=>e(a*x);f2=x=>e(b*x);p1=x=>a*e(a*x);p2=x=>b*e(b*x);q1=x=>a*a*e(a*x);q2=x=>b*b*e(b*x)}
 else if(D>-E){k=2;a=-B/(2*A);c1=y0;c2=v0-a*y0;
  f1=x=>e(a*x);f2=x=>x*e(a*x);p1=x=>a*e(a*x);p2=x=>(1+a*x)*e(a*x);q1=x=>a*a*e(a*x);q2=x=>(2*a+a*a*x)*e(a*x)}
 else{k=3;a=-B/(2*A);b=Math.sqrt(-D)/(2*Math.abs(A));c1=y0;c2=(v0-a*y0)/b;const cs=Math.cos,sn=Math.sin;
  f1=x=>e(a*x)*cs(b*x);f2=x=>e(a*x)*sn(b*x);
  p1=x=>e(a*x)*(a*cs(b*x)-b*sn(b*x));p2=x=>e(a*x)*(a*sn(b*x)+b*cs(b*x));
  q1=x=>e(a*x)*((a*a-b*b)*cs(b*x)-2*a*b*sn(b*x));q2=x=>e(a*x)*((a*a-b*b)*sn(b*x)+2*a*b*cs(b*x))}
 return{A,B,C,y0,v0,D,k,a,b,c1,c2,f1,f2,p1,p2,q1,q2,f:x=>c1*f1(x)+c2*f2(x),fp:x=>c1*p1(x)+c2*p2(x),fpp:x=>c1*q1(x)+c2*q2(x)}}
const ex=n=>fmt(n)==0?'':`e^{${bx(n)}}`;
/* Teks di antara $...$ dirender oleh tex() di atas; innerHTML elemen berikut dirender otomatis */
const GK={alpha:'\u03b1',beta:'\u03b2',theta:'\u03b8',pi:'\u03c0',omega:'\u03c9',Delta:'\u0394'},OPS={pm:'\u00b1',cdot:'\u00b7',neq:'\u2260',equiv:'\u2261',lt:'<',gt:'>',ge:'\u2265',le:'\u2264',Rightarrow:'\u21d2',times:'\u00d7','in':'\u2208'},FN=['cos','sin','tan','ln','ker'];
/* Pengubah LaTeX -> MathML (subset yang dipakai aplikasi ini). Berjalan offline, tanpa pustaka luar. */
function tex(s){
 let i=0;const esc=c=>c=='<'?'&lt;':c=='>'?'&gt;':c=='&'?'&amp;':c,sp=w=>`<mspace width="${w}em"/>`;
 const grp=()=>{while(s[i]==' ')i++;if(s[i]=='{'){i++;const r=seq('}');i++;return r}return atom()};
 function post(b){let sub='',sup='',pr=0;
  for(;;){if(s[i]=='_'){i++;sub=grp()}else if(s[i]=='^'){i++;sup=grp()}else if(s[i]=="'"){pr++;i++}else break}
  if(pr)sup=`<mo>${['','\u2032','\u2033','\u2034'][pr]}</mo>`;
  return sub&&sup?`<msubsup>${b}${sub}${sup}</msubsup>`:sub?`<msub>${b}${sub}</msub>`:sup?`<msup>${b}${sup}</msup>`:b}
 function seq(end){let o='';while(i<s.length&&s[i]!=end){const a=atom();if(a)o+=post(a)}return `<mrow>${o}</mrow>`}
 function atom(){const c=s[i];
  if(c==' '){i++;return''}
  if(c=='{'){i++;const r=seq('}');i++;return r}
  if(c=='\\'){i++;let n='';if(/[a-zA-Z]/.test(s[i]))while(/[a-zA-Z]/.test(s[i]||''))n+=s[i++];else n=s[i++];
   if(n=='frac'){const a=grp(),b=grp();return `<mfrac>${a}${b}</mfrac>`}
   if(n=='sqrt')return `<msqrt>${grp()}</msqrt>`;
   if(n=='mathbb'){const j=s.indexOf('}',i),t=s.slice(i+1,j);i=j+1;return `<mi mathvariant="double-struck">${t}</mi>`}
   if(n=='mathrm'){const j=s.indexOf('}',i),t=s.slice(i+1,j);i=j+1;return `<mi>${t}</mi>`}
   if(/^(big|Big|bigg)$/.test(n))return `<mo stretchy="false">${esc(s[i++])}</mo>`;
   if(n==','||n=='!')return sp(.17);if(n==';'||n==' ')return sp(.28);
   if(FN.includes(n))return `<mi>${n}</mi>${sp(.17)}`;
   if(GK[n])return `<mi>${GK[n]}</mi>`;if(OPS[n])return `<mo>${esc(OPS[n])}</mo>`;
   return `<mi>${n}</mi>`}
  if(/[0-9.]/.test(c)){let t='';while(/[0-9.]/.test(s[i]||''))t+=s[i++];return `<mn>${t}</mn>`}
  i++;if(/[a-zA-Z]/.test(c))return `<mi>${c}</mi>`;
  return `<mo${/[()\[\]|]/.test(c)?' stretchy="false"':''}>${esc(c=='-'?'\u2212':c)}</mo>`}
 return `<math displaystyle="true">${seq()}</math>`}
const kx=s=>s.replace(/\$([^$]+)\$/g,(_,t)=>{try{return tex(t.replace(/\u2212/g,'-'))}catch(e){return t}});
const IH=Object.getOwnPropertyDescriptor(Element.prototype,'innerHTML');
['eq','term','t1','t2','t3','kt','qq','qo','qx','neq','ni','nt'].forEach(i=>{const e=$(i);Object.defineProperty(e,'innerHTML',{set(v){IH.set.call(e,kx(v))},get(){return IH.get.call(e)}})});
const LC=(id,a)=>{$(id).innerHTML=kx(a.map(([c,t,s])=>`<div><i class="${t}" style="--c:${c}"></i><span>${s}</span></div>`).join(''))};
function strs(o){
 const{A,B,C,k,a,b,c1,c2}=o,w=t=>`$${t}$`,bb=bx(b),pk=w(`${A==1?'':A==-1?'-':m(A)}r^2${T(B,'r')}${T(C,'',1)}=0`);let rt,W,genx,spx,cs;
 if(k==1){rt=w(String.raw`r_1=${m(a)},\ r_2=${m(b)}`)+' (dua akar real berbeda)';W=w(String.raw`W=(b-a)e^{(a+b)x}=${sm([[b-a,ex(a+b)]])}\neq0`);genx=`c_1${ex(a)}+c_2${ex(b)}`;spx=sm([[c1,ex(a)],[c2,ex(b)]]);cs=w(String.raw`c_2=\frac{y'(0)-a\,y(0)}{b-a}=${m(c2)},\ c_1=y(0)-c_2=${m(c1)}`)}
 else if(k==2){rt=w(`r_1=r_2=${m(a)}`)+' (akar kembar)';W=w(String.raw`W=e^{2ax}=${ex(2*a)||'1'}\neq0`);genx=String.raw`(c_1+c_2x)${ex(a)}`;spx=sm([[c1,ex(a)],[c2,'x'+ex(a)]]);cs=w(String.raw`c_1=y(0)=${m(c1)},\ c_2=y'(0)-a\,y(0)=${m(c2)}`)}
 else{const f=ex(a),t3=[[c1,String.raw`\cos `+bb],[c2,String.raw`\sin `+bb]],nz=t3.filter(([n])=>fmt(n)!=0).length;
  rt=w(String.raw`r=${fmt(a)==0?'':m(a)}\pm ${fmt(b)==1?'':m(b)}i`)+' (akar kompleks sekawan)';W=w(String.raw`W=\beta e^{2\alpha x}=${sm([[b,ex(2*a)]])}\neq0`);
  genx=String.raw`${f}(c_1\cos ${bb}+c_2\sin ${bb})`;spx=nz>1&&f?`${f}(${sm(t3)})`:sm(t3.map(([n,s])=>[n,f+s]));cs=w(String.raw`c_1=y(0)=${m(c1)},\ c_2=\frac{y'(0)-\alpha\,y(0)}{\beta}=${m(c2)}`)}
 return{pk,rt,W,gen:w('y='+genx),sp:w('y='+spx),cs,genx,spx}}

function steps(o,mna){
 const{A,B,C,y0,v0,D,k,a,b,c1,c2}=o,sq=Math.sqrt,sec=(t,x)=>`<div class="st"><b>${t}</b><br>${x}</div>`,S_=strs(o),bb=bx(b),ev=n=>ex(n)||'1',W0=o.f1(0)*o.p2(0)-o.f2(0)*o.p1(0);
 let h=sec('1. Baca persamaannya',String.raw`Bandingkan $Ay''+By'+Cy=0$ dengan soal ${eqs(A,B,C)} sehingga $A=${m(A)}$, $B=${m(B)}$, $C=${m(C)}$.`+(mna?String.raw` Syarat awalnya $y(0)=${m(y0)}$ dan $y'(0)=${m(v0)}$.`:''));
 h+=sec('2. Ubah menjadi persamaan karakteristik',String.raw`Misalkan $y=e^{rx}$, maka $y'=r\,e^{rx}$ dan $y''=r^2e^{rx}$. Substitusi: $Ar^2e^{rx}+Br\,e^{rx}+Ce^{rx}=0$, lalu faktorkan $e^{rx}$ menjadi $(Ar^2+Br+C)\,e^{rx}=0$. Karena $e^{rx}\neq0$, yang perlu diselesaikan hanya<br>${S_.pk}`);
 h+=sec('3. Hitung diskriminan',String.raw`$D=B^2-4AC=(${m(B)})^2-4(${m(A)})(${m(C)})=${m(B*B)}-(${m(4*A*C)})=${m(D)}$ ${bd(k)}<br>`+[0,String.raw`Karena $D\gt0$, ada dua akar real yang berbeda.`,String.raw`Karena $D=0$, ada satu akar real kembar.`,String.raw`Karena $D\lt0$, akarnya bilangan kompleks sekawan.`][k]);
 h+=sec('4. Cari akar-akarnya',k==1?String.raw`Rumus kuadrat: $r=\frac{-B\pm\sqrt{D}}{2A}=\frac{-(${m(B)})\pm\sqrt{${m(D)}}}{2(${m(A)})}=\frac{${m(-B)}\pm${m(sq(D))}}{${m(2*A)}}$<br>Jadi $r_1=${m(a)}$ dan $r_2=${m(b)}$.`:k==2?String.raw`Akar kembar: $r=\frac{-B}{2A}=\frac{${m(-B)}}{${m(2*A)}}=${m(a)}$.<br>Jadi $r_1=r_2=${m(a)}$.`:String.raw`$\sqrt{D}=\sqrt{${m(D)}}=\sqrt{${m(-D)}}\,i$, sehingga $r=\alpha\pm\beta i$ dengan<br>$\alpha=\frac{-B}{2A}=${m(a)}$ dan $\beta=\frac{\sqrt{-D}}{2|A|}=${m(b)}$.`);
 const abel=String.raw`<br>Teorema Abel (pemeriksaan): $W'=-\frac{B}{A}W$, sehingga $W(x)=W(0)\,e^{-\frac{B}{A}x}$. Di sini $W(0)=f_1(0)f_2'(0)-f_2(0)f_1'(0)=${m(W0)}$ dan $-\frac{B}{A}=${m(-B/A)}$, yaitu $W(x)=${sm([[W0,ex(-B/A)]])}$, sama dengan hasil di atas. Karena $W(0)\neq0$, $W$ tidak pernah nol di titik mana pun, jadi $f_1,f_2$ bebas linear dan membentuk himpunan fundamental (basis ruang solusi).`;
 h+=sec('5. Himpunan fundamental dan uji Wronskian',(k==1?String.raw`Dua akar real berbeda memberi dua solusi dasar $f_1=e^{r_1x}=${ev(a)}$ dan $f_2=e^{r_2x}=${ev(b)}$.<br>$W=f_1f_2'-f_2f_1'=e^{r_1x}\cdot r_2e^{r_2x}-e^{r_2x}\cdot r_1e^{r_1x}=(r_2-r_1)\,e^{(r_1+r_2)x}=${sm([[b-a,ex(a+b)]])}\neq0$.`:k==2?String.raw`Akar kembar hanya memberi satu solusi, $f_1=e^{rx}=${ev(a)}$. Solusi kedua dicari dengan reduksi orde d'Alembert: misalkan $y=v(x)\,e^{rx}$. Substitusi menghasilkan $e^{rx}\big[Av''+(2Ar+B)v'+(Ar^2+Br+C)v\big]=0$. Karena $r=-\frac{B}{2A}$ akar ganda, $2Ar+B=0$ dan $Ar^2+Br+C=0$, sehingga tersisa $Av''=0$, yaitu $v=c_1+c_2x$. Jadi $f_2=x\,e^{rx}=${sm([[1,'x'+ex(a)]])}$.<br>$W=f_1f_2'-f_2f_1'=e^{rx}(1+rx)e^{rx}-x\,e^{rx}\cdot r\,e^{rx}=e^{2rx}=${ev(2*a)}\neq0$.`:String.raw`Rumus Euler $e^{i\theta}=\cos\theta+i\sin\theta$ mengubah $e^{(\alpha\pm\beta i)x}$ menjadi dua solusi real: $f_1=e^{\alpha x}\cos\beta x=${ex(a)}\cos ${bb}$ dan $f_2=e^{\alpha x}\sin\beta x=${ex(a)}\sin ${bb}$.<br>$W=f_1f_2'-f_2f_1'=\beta\,e^{2\alpha x}=${sm([[b,ex(2*a)]])}\neq0$.`)+abel);
 h+=sec('6. Tulis solusi umum',String.raw`Solusi umum adalah kombinasi linear dari himpunan fundamental:<br>${S_.gen}`);
 if(mna){
  h+=sec('7. Gunakan syarat awal untuk mencari $c_1$ dan $c_2$',k==1?String.raw`Turunkan: $y'=(${m(a)})c_1${ex(a)}+(${m(b)})c_2${ex(b)}$. Pada $x=0$ nilai $e^0=1$, sehingga<br>$c_1+c_2=${m(y0)}$ dan $(${m(a)})c_1+(${m(b)})c_2=${m(v0)}$.<br>Dari persamaan pertama $c_1=${m(y0)}-c_2$. Masukkan ke persamaan kedua:<br>$c_2=\frac{${m(v0)}-(${m(a)})(${m(y0)})}{${m(b)}-(${m(a)})}=${m(c2)}$, lalu $c_1=${m(y0)}-(${m(c2)})=${m(c1)}$.`:k==2?String.raw`Turunkan: $y'=\big(c_2+(${m(a)})c_1+(${m(a)})c_2x\big)${ex(a)}$. Pada $x=0$:<br>$c_1=${m(y0)}$ dan $c_2+(${m(a)})c_1=${m(v0)}$.<br>Maka $c_2=${m(v0)}-(${m(a)})(${m(y0)})=${m(c2)}$.`:String.raw`Turunkan dengan aturan perkalian: $y'=e^{\alpha x}\big[(\alpha c_1+\beta c_2)\cos\beta x+(\alpha c_2-\beta c_1)\sin\beta x\big]$. Pada $x=0$:<br>$c_1=${m(y0)}$ dan $(${m(a)})c_1+(${m(b)})c_2=${m(v0)}$.<br>Maka $c_2=\frac{${m(v0)}-(${m(a)})(${m(y0)})}{${m(b)}}=${m(c2)}$.`);
  h+=`<div class="st" style="color:${HX[k]}"><b>8. Solusi khusus (jawaban akhir)</b><br>${S_.sp}</div>`;
  h+=sec('9. Cek hasil',String.raw`$y(0)=${m(o.f(0))}$ (seharusnya $${m(y0)}$) dan $y'(0)=${m(o.fp(0))}$ (seharusnya $${m(v0)}$). Keduanya cocok, jadi jawabannya benar.`);
 }else h+=`<div class="st" style="color:${HX[k]}"><b>7. Jawaban akhir</b><br>Tanpa syarat awal, $c_1$ dan $c_2$ dibiarkan sebagai konstanta sembarang, jadi jawabannya adalah solusi umum pada langkah 6:<br>${S_.gen}</div>`;
 const mk=k==1?(a<0&&b<0?'Kedua eksponen negatif, jadi solusi meluruh menuju 0 tanpa berosilasi.':a>0||b>0?'Ada eksponen positif, jadi solusi membesar tanpa batas.':'Ada eksponen nol, jadi solusi mendekati nilai konstan.'):k==2?(a<0?'Eksponen negatif, jadi solusi meluruh menuju 0 tanpa berosilasi.':a>0?'Eksponen positif, jadi solusi membesar tanpa batas.':'Eksponen nol: solusi berupa garis lurus (c\u2081 + c\u2082x).'):(a<0?'Gelombang yang amplitudonya mengecil (meluruh).':a>0?'Gelombang yang amplitudonya membesar.':'Gelombang dengan amplitudo tetap.')+` Periode osilasi = 2\u03c0/\u03b2 = ${m(2*Math.PI/b)}.`;
 return h+`<div class="st"><b>Arti hasilnya.</b> ${mk}</div>`}
/* ===== mesin grafik: zoom, geser, cubit, hover ===== */
const V={res:1,f12:1,tgt:1,wf:1,comp:1,yh:1,yp:1,gx:1};
const nz=r=>{const p=10**Math.floor(Math.log10(r)),f=r/p;return(f<1.5?1:f<3.5?2:f<7.5?5:10)*p};
function Plot(cv,o){
 const P=Object.assign({cv,x0:-2,x1:10,y0:-5,y1:5,auto:1,cap:50,curves:[],pts:[],hd:[],hv:null,lx:'x',ly:'y'},o),L=40,R=12,Tp=10,Bt=24,ps=new Map(),I=[P.x0,P.x1,P.y0,P.y1,P.auto];let ld=0,dg=-1;
 const CC={'#FFCD75':'#d99a00','#fff':'#111','#38B764':'#2a9d4b','#EF7D57':'#e0592a','#94A3C4':'#8f8f8f','#B4BDF0':'#6042a6','#7DD3FC':'#2d70b3','#F9A8D4':'#c74440'},cc=c=>CC[c]||c,pc=c=>c=='#FFCD75'?'#6042a6':cc(c);
 const dX=()=>(P.x1-P.x0)/(P.W-L-R),dY=()=>(P.y1-P.y0)/(P.H-Tp-Bt),pt=e=>{const r=cv.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]},toD=(a,b)=>[P.x0+(a-L)*dX(),P.y1-(b-Tp)*dY()];
 P.zoom=(fx,fy,cx,cy)=>{if(cx==null){cx=(P.x0+P.x1)/2;cy=(P.y0+P.y1)/2}P.x0=cx-(cx-P.x0)/fx;P.x1=cx+(P.x1-cx)/fx;P.y0=cy-(cy-P.y0)/fy;P.y1=cy+(P.y1-cy)/fy;P.auto=0;P.draw()};
 P.vc=()=>P.curves.filter(c=>!c.g||V[c.g]);
 P.reset=()=>{[P.x0,P.x1,P.y0,P.y1,P.auto]=I;P.draw()};
 P.fit=()=>{let lo=0,hi=0;const a=P.ff!=null?Math.max(P.x0,P.ff):P.x0;
  if(a<P.x1)P.vc().forEach(c=>{if(c.nofit)return;for(let i=0;i<=200;i++){const y=c.f(a+(P.x1-a)*i/200);if(isFinite(y)){lo=Math.min(lo,y);hi=Math.max(hi,y)}}});
  P.pts.forEach(p=>{lo=Math.min(lo,p.y);hi=Math.max(hi,p.y)});lo=Math.max(lo,-P.cap);hi=Math.min(hi,P.cap);
  if(hi-lo<1){hi+=.5;lo-=.5}const d=(hi-lo)*.1;P.y0=lo-d;P.y1=hi+d};
 /* kotak keterangan langsung di grafik (seperti label Desmos) */
 const tag=(g,t,x,y,c,ld)=>{g.font='12px Inter,system-ui,sans-serif';const w=g.measureText(t).width+14,h=22,bx=Math.min(Math.max(x,L+2),P.W-R-w-2),by=Math.min(Math.max(y-h,Tp+2),P.H-Bt-h-2);
  if(ld){g.strokeStyle=c;g.lineWidth=1;g.beginPath();g.moveTo(ld[0],ld[1]);g.lineTo(bx+w/2,by+h/2);g.stroke()}
  g.fillStyle='rgba(255,255,255,.94)';g.strokeStyle=c;g.lineWidth=1.5;g.beginPath();(g.roundRect||g.rect).call(g,bx,by,w,h,6);g.fill();g.stroke();g.fillStyle=c;g.textAlign='left';g.fillText(t,bx+7,by+15)};
 P.draw=()=>{
  const w=P.W=cv.clientWidth,h=P.H=cv.clientHeight;if(!w)return;
  const dp=devicePixelRatio||1;if(cv.width!=Math.round(w*dp)){cv.width=Math.round(w*dp);cv.height=Math.round(h*dp)}
  const g=cv.getContext('2d');g.setTransform(dp,0,0,dp,0,0);if(P.auto)P.fit();g.fillStyle='#F4F6FA';g.fillRect(0,0,w,h);
  const X=P.X=x=>L+(x-P.x0)/(P.x1-P.x0)*(w-L-R),Y=P.Y=y=>Tp+(P.y1-y)/(P.y1-P.y0)*(h-Tp-Bt),sx=nz((P.x1-P.x0)/8),sy=nz((P.y1-P.y0)/6);
  g.font='11px Inter,system-ui,sans-serif';g.lineWidth=1;g.fillStyle='#666';g.strokeStyle='#dde2ec';g.textAlign='center';
  for(let v=Math.ceil(P.x0/sx)*sx;v<=P.x1;v+=sx){g.beginPath();g.moveTo(X(v),Tp);g.lineTo(X(v),h-Bt);g.stroke();g.fillText(String(+v.toFixed(4)),X(v),h-Bt+15)}
  g.textAlign='right';
  for(let v=Math.ceil(P.y0/sy)*sy;v<=P.y1;v+=sy){g.beginPath();g.moveTo(L,Y(v));g.lineTo(w-R,Y(v));g.stroke();g.fillText(String(+v.toFixed(4)),L-5,Y(v)+4)}
  g.strokeStyle='#222';g.lineWidth=1.6;g.beginPath();g.moveTo(X(0),Tp);g.lineTo(X(0),h-Bt);g.moveTo(L,Y(0));g.lineTo(w-R,Y(0));g.stroke();
  g.fillStyle='#222';g.font='italic 13px Inter,system-ui,sans-serif';g.textAlign='right';g.fillText(P.lx,w-R-4,Math.min(Math.max(Y(0)-7,Tp+14),h-Bt-6));g.textAlign='left';g.fillText(P.ly,Math.min(Math.max(X(0)+7,L+4),w-R-40),Tp+14);
  g.save();g.beginPath();g.rect(L,Tp,w-L-R,h-Tp-Bt);g.clip();g.lineJoin='round';
  if(P.ex0)P.ex0(g,X,Y);
  P.vc().forEach(c=>{g.strokeStyle=cc(c.c);g.lineWidth=c.w||2.5;g.setLineDash(c.d?[7,5]:[]);g.beginPath();let pen=0;
   for(let i=0;i<=400;i++){const x=P.x0+(P.x1-P.x0)*i/400,y=c.f(x);if(!isFinite(y)){pen=0;continue}const py=Math.max(-1e4,Math.min(1e4,Y(y)));pen?g.lineTo(X(x),py):g.moveTo(X(x),py);pen=1}g.stroke()});
  g.setLineDash([]);
  P.vc().forEach((c,i)=>{if(!c.lab)return;const x=P.x0+(P.x1-P.x0)*[.8,.6,.4,.7,.3,.5][i%6],y=c.f(x);if(isFinite(y)&&y>P.y0&&y<P.y1){g.fillStyle=cc(c.c);g.beginPath();g.arc(X(x),Y(y),3.5,0,7);g.fill();tag(g,c.lab,X(x)+8,Y(y)-6,cc(c.c))}});
  P.pts.forEach(p=>{const c=pc(p.c),px=X(p.x),py=Y(p.y);if(px<L||px>w-R||py<Tp||py>h-Bt)return;g.fillStyle=c;g.strokeStyle='#fff';g.lineWidth=2;g.beginPath();g.arc(px,py,6,0,7);g.fill();g.stroke();if(p.t)tag(g,p.t,px+14,py-12,c,[px,py])});
  P.hd.forEach(q=>{g.strokeStyle='#6042a6';g.lineWidth=1.5;g.setLineDash([3,3]);g.beginPath();g.arc(X(q.x),Y(q.y),11,0,7);g.stroke();g.setLineDash([])});
  if(P.ex)P.ex(g,X,Y);
  if(P.hv&&P.curves[0]&&dg<0){const hx=toD(P.hv[0],P.hv[1])[0],hy=P.curves[0].f(hx),c=cc(P.curves[0].c);g.strokeStyle='#bbb';g.lineWidth=1;g.setLineDash([4,4]);g.beginPath();g.moveTo(X(hx),Tp);g.lineTo(X(hx),h-Bt);g.stroke();g.setLineDash([]);
   if(isFinite(hy)){g.fillStyle=c;g.beginPath();g.arc(X(hx),Y(hy),4.5,0,7);g.fill();tag(g,`(${+hx.toFixed(2)}, ${+hy.toFixed(2)})`,X(hx)+10,Y(hy)-10,c)}}
  g.restore()};
 const hit=q=>P.hd.findIndex(h=>Math.hypot(P.X(h.x)-q[0],P.Y(h.y)-q[1])<14);
 cv.addEventListener('wheel',e=>{e.preventDefault();const q=pt(e),c=toD(q[0],q[1]),f=Math.exp(-(e.deltaY||e.deltaX)*.0015);P.zoom(e.altKey?1:f,e.shiftKey?1:f,c[0],c[1])},{passive:false});
 cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);const q=pt(e);ps.set(e.pointerId,q);ld=0;dg=ps.size==1?hit(q):-1;if(dg>=0)P.auto=0};
 cv.onpointermove=e=>{const q=pt(e);P.hv=q;
  if(ps.has(e.pointerId)){const o=ps.get(e.pointerId);ps.set(e.pointerId,q);
   if(dg>=0){const c=toD(q[0],q[1]);P.hd[dg].set(c[0],c[1])}
   else if(ps.size==1){const dx=(q[0]-o[0])*dX(),dy=(q[1]-o[1])*dY();P.x0-=dx;P.x1-=dx;P.y0+=dy;P.y1+=dy;P.auto=0}
   else if(ps.size==2){const[a,b]=[...ps.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]);if(ld){const c=toD((a[0]+b[0])/2,(a[1]+b[1])/2),f=d/ld,x0=P.x0,x1=P.x1,y0=P.y0,y1=P.y1;P.x0=c[0]-(c[0]-x0)/f;P.x1=c[0]+(x1-c[0])/f;P.y0=c[1]-(c[1]-y0)/f;P.y1=c[1]+(y1-c[1])/f}ld=d;P.auto=0}}
  else cv.style.cursor=hit(q)>=0?'grab':'crosshair';
  P.draw()};
 cv.onpointerup=cv.onpointercancel=e=>{ps.delete(e.pointerId);ld=0;dg=-1};cv.onpointerleave=()=>{P.hv=null;P.draw()};cv.ondblclick=P.reset;
 const wr=document.createElement('div'),tb=document.createElement('div');wr.className='gw';tb.className='tb';tb.innerHTML='<button title="Perbesar">+</button><button title="Perkecil">\u2212</button><button title="Kembali ke tampilan awal">\u2302</button>';
 cv.parentNode.insertBefore(wr,cv);wr.appendChild(cv);wr.appendChild(tb);const[b1,b2,b3]=tb.children;b1.onclick=()=>P.zoom(1.4,1.4);b2.onclick=()=>P.zoom(1/1.4,1/1.4);b3.onclick=P.reset;
 return P}

/* ===== TAB 1: LAB ===== */
const S={A:1,B:5,C:6,y0:2,v0:-3},CF=[['A','A'],['B','B'],['C','C'],['y0','y(0)'],['v0','y′(0)']];let M,tab=0,play=0,ph=0,tK=0,kp=0;
const PL=Plot($('cv'),{ff:0});
$('sl').innerHTML=CF.map(([k,l])=>`<div class="row"><b class="mono">${l}</b><input type="number" step="any" id="n${k}"><input type="range" id="s${k}" min="-20" max="20" step=".1"></div>`).join('');
CF.forEach(([k])=>{$('n'+k).oninput=e=>{const v=parseFloat(e.target.value);if(!isNaN(v)){S[k]=v;upd(k)}};$('s'+k).oninput=e=>{S[k]=+e.target.value;upd()}});
['o_d1','o_d2','o_bs','o_tg'].forEach(i=>$(i).onchange=()=>{setCurves();PL.draw()});
$('rnd').onclick=()=>{Object.assign(S,{A:ri(1,3),B:ri(-8,8),C:ri(-8,8),y0:ri(-5,5),v0:ri(-8,8)});upd()};
$('zi').onclick=()=>PL.zoom(1.4,1.4);$('zo').onclick=()=>PL.zoom(1/1.4,1/1.4);$('zf').onclick=PL.reset;
$('pp').onclick=()=>{play=!play;$('pp').textContent=play?'❚❚ PAUSE':'▶ PLAY'};
function setCurves(){const{f,f1,f2,c1,c2,k}=M,c=HX[k],tg=$('o_tg').checked;
 PL.curves=[{f,c,w:3,lab:`y(x): solusi (kasus ${k})`},...(tg?[{f:x=>S.y0+S.v0*x,c:'#B4BDF0',d:1,w:1.8,nofit:1,lab:`garis singgung, kemiringan ${m(S.v0)}`}]:[]),...($('o_d1').checked?[{f:M.fp,c:'#7DD3FC',d:1,lab:'y\u2032(x): laju perubahan'}]:[]),...($('o_d2').checked?[{f:M.fpp,c:'#F9A8D4',d:1,lab:'y\u2033(x): percepatan'}]:[]),...($('o_bs').checked?[{f:x=>c1*f1(x),c:'#94A3C4',w:1.8,lab:'c\u2081f\u2081'},{f:x=>c2*f2(x),c:'#94A3C4',w:1.8,lab:'c\u2082f\u2082'}]:[])];
 PL.pts=[{x:0,y:S.y0,c:'#FFCD75',t:`Titik awal (0, ${m(S.y0)}): tarik untuk mengubah y(0)`},...(tg?[{x:1,y:S.y0+S.v0,c:'#B4BDF0',t:`Tarik untuk mengubah y\u2032(0) = ${m(S.v0)}`}]:[])];
 PL.hd=[{x:0,y:S.y0,set:(x,y)=>{S.y0=Math.round(y*10)/10;upd()}},...(tg?[{x:1,y:S.y0+S.v0,set:(x,y)=>{S.v0=Math.round((y-S.y0)*10)/10;upd()}}]:[])];
 PL.cap=Math.max(10,3*(Math.abs(S.y0)+Math.abs(S.v0)))}
PL.ex=(g,X,Y)=>{if(play||ph>0){const x=PL.x0+(PL.x1-PL.x0)*ph;g.fillStyle='#111';g.beginPath();g.arc(X(x),Y(M.f(x)),6,0,7);g.fill()}};
function upd(src){
 CF.forEach(([k])=>{if(k!=src)$('n'+k).value=S[k];$('s'+k).value=S[k]});
 $('eq').innerHTML=eqs(S.A,S.B,S.C);
 if(!S.A){$('warn').textContent='A harus ≠ 0. Kalau A = 0, persamaannya bukan ordo 2 lagi.';return}
 $('warn').textContent='';M=model(S);const s=strs(M),{k,D}=M;
 $('term').innerHTML=steps(M,true);
 setCurves();PL.draw();matUpd()}

/* ===== TAB 2: MATERI INTERAKTIF ===== */
let R=-2,C1=1,C2=1,dep=0,jr=0;
const P1=Plot($('c1a'),{x0:-8,x1:8,lx:'r',ly:'p(r)'}),P2=Plot($('c1b'),{x0:-2,x1:6,cap:30}),P3=Plot($('c2'),{x0:-2,x1:8,cap:30}),P4=Plot($('c3'),{x0:-2,x1:6,cap:30});
const pf=r=>S.A*r*r+S.B*r+S.C,rts=()=>M.k==1?[M.a,M.b]:M.k==2?[M.a]:[];
$('rr').oninput=e=>{R=+e.target.value;matUpd()};$('cc1').oninput=e=>{C1=+e.target.value;matUpd()};$('cc2').oninput=e=>{C2=+e.target.value;matUpd()};
$('jr').onclick=()=>{const r=rts();if(r.length){R=r[jr++%r.length];$('rr').value=R;matUpd()}};
$('sn').onclick=()=>{C1=M.c1;C2=M.c2;$('cc1').value=C1;$('cc2').value=C2;matUpd()};
$('dp').onclick=()=>{dep=!dep;$('dp').textContent=dep?'KEMBALIKAN f₂ ASLI':'JADIKAN f₂ = 2·f₁';matUpd()};
function matUpd(){
 if(!M||tab!=1)return;const{k,f1,f2,f}=M,hx=HX[k],pr=pf(R),tol=.015*(Math.abs(S.A)+Math.abs(S.B)+Math.abs(S.C)),ok=Math.abs(pr)<tol;
 $('rv').textContent=m(R);$('v1').textContent=m(C1);$('v2').textContent=m(C2);
 P1.curves=[{f:pf,c:hx,w:3,lab:'p(r) = Ar² + Br + C'}];P1.pts=[...rts().map(x=>({x,y:0,c:'#fff',t:`akar r = ${m(x)}`})),{x:R,y:pr,c:'#FFCD75',t:`r = ${m(R)}, p(r) = ${m(pr)}`}];
 P1.ex=(g)=>{if(k==3){g.fillStyle='#EF7D57';g.textAlign='left';g.fillText('D < 0: tidak ada akar real',50,22)}};
 P2.curves=[{f:x=>Math.exp(R*x),c:hx,w:3,lab:'y = e^(rx)'},{f:x=>pr*Math.exp(R*x),c:'#EF7D57',w:2,d:1,g:'res',lab:'Ay″+By′+Cy = p(r)·e^(rx)'}];
 $('t1').innerHTML=`<div class="st">Nilai sekarang: $r=${m(R)}$, sehingga $p(r)=${m(pr)}$.</div><div class="st">Ruas kiri persamaan $=p(r)\\,e^{rx}=${m(pr)}\\,e^{${m(R)}x}$.</div><div class="st" style="color:${ok?'#38B764':'#EF7D57'}"><b>${ok?'Nilainya nol, jadi $r$ adalah akar dan $y=e^{rx}$ ADALAH solusi.':'Tidak nol, jadi $y=e^{rx}$ BUKAN solusi.'}</b></div>`+(k==3?'<div class="st">Karena $D\\lt0$, tidak ada $r$ real yang membuat $p(r)=0$. Akarnya kompleks, itu sebabnya solusinya bergelombang.</div>':'');
 const g1=x=>C1*f1(x)+C2*f2(x),y0=g1(0),v0=C1*M.p1(0)+C2*M.p2(0),a1=Math.abs(y0-S.y0)<.05,a2=Math.abs(v0-S.v0)<.05;
 P3.curves=[{f:f1,c:'#38B764',w:1.8,g:'f12',lab:'f₁'},{f:f2,c:'#EF7D57',w:1.8,g:'f12',lab:'f₂'},{f,c:'#FFCD75',w:2,d:1,g:'tgt',lab:'solusi MNA (target)'},{f:g1,c:'#fff',w:3,lab:'c₁f₁ + c₂f₂'}];P3.pts=[{x:0,y:S.y0,c:'#FFCD75',t:'titik awal (0, y(0))'}];
 $('t2').innerHTML=`<div class="st">$y(0)=${m(y0)}$ (target $${m(S.y0)}$) ${a1?'✓ cocok':'✗ belum'}</div><div class="st">$y'(0)=${m(v0)}$ (target $${m(S.v0)}$) ${a2?'✓ cocok':'✗ belum'}</div>`+(a1&&a2?'<div class="st" style="color:#38B764"><b>Kedua syarat awal terpenuhi: inilah solusi MNA yang tunggal.</b></div>':'<div class="st">Belum cocok. Dua syarat awal menentukan $c_1$ dan $c_2$ secara unik; tombol di bawah mengisinya otomatis.</div>');
 const f2w=dep?x=>2*f1(x):f2,f2p=dep?x=>2*M.p1(x):M.p2,W=x=>f1(x)*f2p(x)-f2w(x)*M.p1(x);
 P4.curves=[{f:f1,c:'#38B764',w:1.8,g:'wf',lab:'f₁'},{f:f2w,c:'#EF7D57',w:1.8,g:'wf',lab:dep?'f₂ = 2f₁':'f₂'},{f:W,c:'#FFCD75',w:3,lab:'W(x) = f₁f₂′ − f₂f₁′'}];
 $('t3').innerHTML=`<div class="st">Rumus untuk pasangan solusi ini: ${strs(M).W}</div><div class="st" style="color:${dep?'#EF7D57':'#38B764'}"><b>${dep?'$W\\equiv0$: $f_1,f_2$ bergantung linear (satu hanya kelipatan yang lain), jadi bukan himpunan fundamental.':'$W\\neq0$: $f_1,f_2$ bebas linear, jadi layak membentuk solusi umum $c_1f_1+c_2f_2$.'}</b></div>`;
 [P1,P2,P3,P4].forEach(p=>p.draw())}

/* ===== TAB 3: BEDAH 3 KASUS ===== */
const K={m:'r',p:-1,q:-4,al:-.5,be:3};let KM;
const KP=Plot($('k1'),{x0:-9,x1:5,y0:-8,y1:8,auto:0,lx:'Re',ly:'Im'}),KC=Plot($('k2'),{x0:-1,x1:10,cap:20,ff:0});
function ksl(){const r=K.m=='r',L=r?[['p','r₁',-8,8],['q','r₂',-8,8]]:[['al','α',-4,3],['be','β',0,8]];
 $('ks').innerHTML=L.map(([k,l,a,b])=>`<div class="row"><b class="mono">${l}</b><b class="mono" id="kv${k}"></b><input type="range" id="ks_${k}" min="${a}" max="${b}" step=".1" value="${K[k]}"></div>`).join('');
 L.forEach(([k])=>$('ks_'+k).oninput=e=>{K[k]=+e.target.value;kUpd()})}
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{K.m=b.dataset.m;document.querySelectorAll('[data-m]').forEach(x=>x.classList.toggle('on',x==b));ksl();kUpd()});
$('eqr').onclick=()=>{if(K.m=='r')K.q=K.p;else K.be=0;ksl();kUpd()};
$('kp').onclick=()=>{kp=!kp;$('kp').textContent=kp?'▶ LANJUT':'❚❚ PAUSE'};
function kUpd(){
 const r=K.m=='r',B=r?-(K.p+K.q):-2*K.al,C=r?K.p*K.q:K.al*K.al+K.be*K.be;
 KM=model({A:1,B,C,y0:1,v0:0});const{k,a,b,c1,c2,f1,f2,f,D}=KM,s=strs(KM),hx=HX[k];
 ['p','q','al','be'].forEach(x=>{const e=$('kv'+x);if(e)e.textContent=m(K[x])});
 let ym=.01;for(let i=0;i<=200;i++)ym=Math.max(ym,Math.abs(f(i*.05)));KM.ym=ym;const Rr=Math.hypot(c1,c2);
 KC.curves=k==3?[{f,c:hx,w:3,lab:'y(x)'},{f:x=>Rr*Math.exp(a*x),c:'#94A3C4',w:1.8,d:1,g:'comp',lab:'selubung R·e^(αx)'},{f:x=>-Rr*Math.exp(a*x),c:'#94A3C4',w:1.8,d:1,g:'comp'}]:[{f,c:hx,w:3,lab:'y(x)'},{f:x=>c1*f1(x),c:'#94A3C4',w:1.8,g:'comp',lab:'c₁f₁'},{f:x=>c2*f2(x),c:'#94A3C4',w:1.8,g:'comp',lab:'c₂f₂'}];
 KP.pts=(k==3?[[a,b,`r = ${m(a)} + ${m(b)}i`],[a,-b,`r = ${m(a)} − ${m(b)}i`]]:k==2?[[a,0,`akar kembar r = ${m(a)}`]]:[[a,0,`r₁ = ${m(a)}`],[b,0,`r₂ = ${m(b)}`]]).map(([x,y,t])=>({x,y,t,c:hx}));
 const info=['','<b>Overdamped (terlalu diredam).</b> Dua akar real berbeda, jadi solusinya jumlah dua eksponensial. Balok merayap pelan kembali ke posisi seimbang tanpa berayun.',String.raw`<b>Critically damped (redaman kritis).</b> Akar kembar $r=-\frac{B}{2A}$ hanya memberi satu solusi $e^{rx}$. Reduksi orde d'Alembert, $y=v(x)e^{rx}$, menghasilkan $e^{rx}\big[Av''+(2Ar+B)v'+(Ar^2+Br+C)v\big]=0$. Karena $2Ar+B=0$ dan $Ar^2+Br+C=0$, tersisa $Av''=0$, jadi $v=c_1+c_2x$: itulah asal pengali $x$. Balok kembali ke posisi seimbang paling cepat tanpa berayun.`,String.raw`<b>Underdamped (kurang diredam).</b> Akar kompleks $r=\alpha\pm\beta i$. Bagian real $\alpha=${m(a)}$ mengatur seberapa cepat gelombang mengecil (selubung $e^{\alpha x}$), bagian imajiner $\beta=${m(b)}$ mengatur kecepatan berayun, dengan periode $2\pi/\beta=${m(2*Math.PI/b)}$. Balok berayun sambil mengecil.`][k];
 const pos=Math.max(a,k==1?b:a)>0;
 $('kt').innerHTML=`<div class="st">${eqs(1,B,C)} dengan $D=${m(D)}$ ${bd(k)}</div><div class="st">Akar: ${s.rt}</div><div class="st">${info}</div><div class="st" style="color:${hx}"><b>Solusi:</b> ${s.sp}</div>`+(pos?String.raw`<div class="st" style="color:#e0592a"><b>Catatan fisika.</b> Ada akar dengan $\mathrm{Re}(r)\gt0$, artinya $B\lt0$ (redaman negatif: sistem mendapat energi dari luar) atau $C\lt0$ (gaya tolak, seperti bandul terbalik). Pegas pasif biasa memiliki $B\ge0$ dan $C\gt0$, sehingga akarnya selalu $\mathrm{Re}(r)\le0$ dan geraknya tidak pernah membesar sendiri.</div>`:'');
 KP.draw();KC.draw();drawS()}
KP.ex0=(g,X,Y)=>{g.fillStyle='rgba(56,183,100,.12)';g.fillRect(0,0,X(0),KP.H);g.fillStyle='#2a9d4b';g.font='12px Inter,sans-serif';g.textAlign='left';g.fillText('Re < 0: solusi meluruh menuju 0',48,24)};
KC.ex=(g,X,Y)=>{g.fillStyle='#111';g.beginPath();g.arc(X(tK),Y(KM.f(tK)),6,0,7);g.fill()};
function drawS(){const cv=$('k3'),w=cv.clientWidth,h=cv.clientHeight;if(!w||!KM)return;const dp=devicePixelRatio||1;if(cv.width!=Math.round(w*dp)){cv.width=Math.round(w*dp);cv.height=Math.round(h*dp)}
 const g=cv.getContext('2d');g.setTransform(dp,0,0,dp,0,0);g.clearRect(0,0,w,h);const rest=w*.6,bx=rest+KM.f(tK)/KM.ym*w*.28,cy=h/2;
 g.fillStyle='#5A6988';g.fillRect(0,8,12,h-16);g.strokeStyle='#94A3C4';g.lineWidth=2;g.setLineDash([4,4]);g.beginPath();g.moveTo(rest,8);g.lineTo(rest,h-8);g.stroke();g.setLineDash([]);
 g.fillStyle='#555';g.font='12px Inter,sans-serif';g.fillText('posisi seimbang (y = 0)',rest+6,h-10);g.fillText(`balok: y = ${fmt(KM.f(tK))}`,16,h-10);g.strokeStyle='#444';g.lineWidth=3;g.beginPath();g.moveTo(12,cy);const e=bx-22,n=16;for(let i=1;i<=n;i++)g.lineTo(12+(e-12)*i/n,cy+(i%2?-12:12)*(i<n?1:0));g.stroke();
 g.fillStyle=HX[KM.k];g.strokeStyle='#0F101A';g.fillRect(bx-22,cy-22,44,44);g.strokeRect(bx-22,cy-22,44,44)}

/* ===== TAB 4: PD TAK HOMOGEN & RESONANSI ===== */
/* A y'' + B y' + C y = F0 cos(wx). Solusi khusus (koefisien tak tentu): yp = P cos wx + Q sin wx;
   (C-Aw^2)P + BwQ = F0 dan -BwP + (C-Aw^2)Q = 0. Jika B=0 dan w=w0: yp = x(Q sin wx) dengan Q = F0/(2Aw). */
const N={A:1,B:0,C:4,F:1,w:1.5,y0:0,v0:0},NF=[['A','A (massa)',.5,5,.1],['B','B (redaman)',0,6,.1],['C','C (kekakuan)',.5,30,.5],['F','F\u2080 (amplitudo gaya)',0,5,.1],['w','\u03c9 (frekuensi gaya)',0,10,.05],['y0','y(0)',-5,5,.1],['v0','y\u2032(0)',-5,5,.1]];let NM;
const N1=Plot($('n1'),{x0:-1,x1:30,cap:200,ff:0}),N2=Plot($('n2'),{x0:0,x1:12,cap:20,lx:'\u03c9',ly:'R'});
$('nsl').innerHTML=NF.map(([k,l,a,b,st])=>`<div class="row"><b class="mono">${l}</b><b class="mono" id="nv${k}"></b><input type="range" id="ns${k}" min="${a}" max="${b}" step="${st}" value="${N[k]}"></div>`).join('');
NF.forEach(([k])=>$('ns'+k).oninput=e=>{N[k]=+e.target.value;nUpd()});
$('nw0').onclick=()=>{N.w=Math.sqrt(N.C/N.A);nUpd()};$('nb0').onclick=()=>{N.B=0;$('nsB').value=0;nUpd()};
function nhModel(){const{A,B,C,F,w,y0,v0}=N,stat=w<1e-9,d=C-A*w*w,De=d*d+B*B*w*w,res=!stat&&B==0&&Math.abs(d)<1e-9*(Math.abs(C)+1);let P=0,Q=0,yp,yq;
 if(stat){P=F/C;yp=()=>P;yq=()=>0}
 else if(res){Q=F/(2*A*w);yp=x=>Q*x*Math.sin(w*x);yq=x=>Q*(Math.sin(w*x)+w*x*Math.cos(w*x))}
 else{const r=De>0?1/De:0;P=F*d*r;Q=F*B*w*r;yp=x=>P*Math.cos(w*x)+Q*Math.sin(w*x);yq=x=>w*(Q*Math.cos(w*x)-P*Math.sin(w*x))}
 const hm=model({A,B,C,y0:y0-yp(0),v0:v0-yq(0)});
 return{A,B,C,F,w,d,De,res,stat,P,Q,yp,yq,hm,f:x=>hm.f(x)+yp(x),g:x=>F*Math.cos(w*x),w0:Math.sqrt(C/A)}}
function nhSteps(M_){const{A,B,C,F,w,d,De,res,stat,P,Q,hm,yp,yq}=M_,y0=N.y0,v0=N.v0,sec=(t,x)=>`<div class="st"><b>${t}</b><br>${x}</div>`,H=model({A,B,C,y0:0,v0:0}),sH=strs(H),sS=strs(hm),sn=bx(w),
 gT=stat?m(F):sm([[F,String.raw`\cos `+sn]]),ypT=stat?m(P):res?sm([[Q,String.raw`x\sin `+sn]]):sm([[P,String.raw`\cos `+sn],[Q,String.raw`\sin `+sn]]),
 j2=(a,b)=>{if(a=='0')return b;if(b=='0')return a;const one=!/ [+\u2212] /.test(b);return one?(b[0]=='\u2212'?a+' \u2212 '+b.slice(1):a+' + '+b):String.raw`${a}+\big(${b}\big)`};
 let h=sec('1. Bentuk soal',String.raw`$Ay''+By'+Cy=g(x)$ dengan $A=${m(A)}$, $B=${m(B)}$, $C=${m(C)}$, $g(x)=${gT}$, $y(0)=${m(y0)}$, $y'(0)=${m(v0)}$.<br>Solusinya berbentuk $y=y_h+y_p$: $y_h$ solusi homogen (ruas kanan dianggap 0) dan $y_p$ satu solusi khusus untuk ruas kanan $g(x)$.`);
 h+=sec('2. Cari $y_h$ (bagian homogen)',String.raw`Persamaan karakteristik: ${sH.pk}<br>$D=${m(H.D)}$, akar: ${sH.rt}<br>Jadi ${sH.gen.replace('$y=','$y_h=')}`);
 h+=sec('3. Tebak bentuk $y_p$ (koefisien tak tentu)',stat?String.raw`Karena $\omega=0$, gaya luar konstan: $g(x)=F_0$. Tebak $y_p=K$ (konstanta), sehingga $y_p'=y_p''=0$ dan persamaan menjadi $CK=F_0$.`:res?String.raw`Aturan modifikasi: jika mode gaya luar ($e^{i\omega x}$) berimpit dengan akar karakteristik yang berulang $s$ kali ($s\in\{0,1,2\}$), tebakan dikalikan $x^s$. Di sini $B=0$ dan $\omega=\omega_0$ membuat tebakan $P\cos\omega x+Q\sin\omega x$ sudah solusi homogen ($s=1$), sehingga $y_p=x\,(P\cos\omega x+Q\sin\omega x)$.`:String.raw`Karena $g(x)=F_0\cos\omega x$ dan $\pm i\omega$ bukan akar karakteristik ($s=0$), tebak $y_p=P\cos\omega x+Q\sin\omega x$. Turunannya $y_p'=-P\omega\sin\omega x+Q\omega\cos\omega x$ dan $y_p''=-P\omega^2\cos\omega x-Q\omega^2\sin\omega x$.`);
 h+=sec('4. Cari konstanta tebakan',stat?String.raw`$K=\frac{F_0}{C}=${m(P)}$.`:res?String.raw`Substitusi ke persamaan (dengan $B=0$ dan $C=A\omega^2$) menyisakan $2A\omega\,(Q\cos\omega x-P\sin\omega x)=F_0\cos\omega x$. Maka $P=0$ dan $Q=\frac{F_0}{2A\omega}=${m(Q)}$.`:String.raw`Substitusi ke persamaan lalu samakan koefisien $\cos\omega x$ dan $\sin\omega x$:<br>$(C-A\omega^2)P+B\omega Q=F_0$ dan $-B\omega P+(C-A\omega^2)Q=0$.<br>Dengan angka: $${m(d)}P${T(B*w,'Q')}=${m(F)}$ dan $${m(-B*w)}P${T(d,'Q')}=0$.<br>$\Delta=(C-A\omega^2)^2+(B\omega)^2=${m(De)}$, sehingga $P=\frac{F_0(C-A\omega^2)}{\Delta}=${m(P)}$ dan $Q=\frac{F_0B\omega}{\Delta}=${m(Q)}$.`);
 h+=sec('5. Solusi umum',String.raw`$y_p=${ypT}$<br>$y=y_h+y_p=${j2(sH.genx,ypT)}$`);
 h+=sec('6. Syarat awal',String.raw`$y_p(0)=${m(yp(0))}$ dan $y_p'(0)=${m(yq(0))}$, sehingga $y_h(0)=y(0)-y_p(0)=${m(hm.y0)}$ dan $y_h'(0)=y'(0)-y_p'(0)=${m(hm.v0)}$. Dengan rumus yang sama seperti di tab Lab diperoleh $c_1=${m(hm.c1)}$ dan $c_2=${m(hm.c2)}$.`);
 h+=`<div class="st" style="color:#2a9d4b"><b>7. Jawaban akhir</b><br>$y_h=${sS.spx}$<br>$y_p=${ypT}$<br>$y=y_h+y_p=${j2(sS.spx,ypT)}$</div>`;
 return h+`<div class="st"><b>Arti hasilnya.</b> `+(stat?String.raw`Gaya konstan hanya menggeser posisi seimbang menjadi $y=F_0/C=${m(P)}$; $y_h$ bergerak di sekitarnya.`:B>0?String.raw`Karena $B>0$, $y_h$ meluruh (disebut transien) dan lama-lama hanya $y_p$ yang tersisa (keadaan tunak) dengan amplitudo $R=\frac{F_0}{\sqrt{\Delta}}=${m(F/Math.sqrt(De))}$.`:res?String.raw`Karena $B=0$ dan $\omega=\omega_0$ terjadi resonansi: amplitudo $y_p$ membesar linear mengikuti $x$ tanpa batas.`:String.raw`Karena $B=0$, tidak ada redaman yang meluruhkan $y_h$, sehingga gerak bebas dan gerak paksa bergabung dan membentuk layangan (amplitudo naik turun).`)+`</div>`}
function nUpd(){
 if(tab!=3)return;NM=nhModel();const{A,B,C,F,w,res,w0}=NM,R0=F/Math.sqrt(NM.De),rat=w/w0,Rw=u=>F/Math.sqrt((C-A*u*u)**2+(B*u)**2);
 NF.forEach(([k])=>{$('nv'+k).textContent=m(N[k])});
 $('neq').innerHTML=String.raw`$${A==1?'':A==-1?'-':m(A)}y''${T(B,"y'")}${T(C,'y')}=${NM.stat?m(F):sm([[F,String.raw`\cos `+bx(w)]])}$`;
 N1.curves=[{f:NM.f,c:'#38B764',w:3,lab:'y(x) = yh + yp (total)'},{f:NM.yp,c:'#EF7D57',w:2,d:1,g:'yp',lab:res?'yp: amplitudo membesar (resonansi)':'yp: respons paksa (tunak)'},{f:NM.hm.f,c:'#94A3C4',w:2,d:1,g:'yh',lab:'yh: gerak bebas (transien)'},{f:NM.g,c:'#B4BDF0',w:1.5,d:1,g:'gx',lab:'gaya luar g(x)'}];
 N1.pts=[{x:0,y:N.y0,c:'#FFCD75',t:'titik awal (0, y(0))'}];
 N2.curves=[{f:Rw,c:'#38B764',w:3,lab:'amplitudo R(\u03c9)'}];
 N2.pts=[{x:w,y:Math.min(Rw(w),20),c:'#FFCD75',t:`\u03c9 = ${m(w)}, R = ${isFinite(Rw(w))?m(Rw(w)):'tak hingga'}`}];
 N2.ex0=(g,X)=>{g.strokeStyle='#6042a6';g.lineWidth=1.5;g.setLineDash([5,4]);g.beginPath();g.moveTo(X(w0),0);g.lineTo(X(w0),N2.H);g.stroke();g.setLineDash([]);g.fillStyle='#6042a6';g.font='12px Inter,sans-serif';g.textAlign='left';g.fillText(`\u03c9\u2080 = ${m(w0)} (frekuensi alami)`,X(w0)+6,22)};
 $('ni').innerHTML=`<div class="st">$\\omega_0=\\sqrt{C/A}=${m(w0)}$ dan rasio $\\omega/\\omega_0=${m(rat)}$.</div>`+(res?`<div class="st" style="color:#e0592a"><b>RESONANSI.</b> $B=0$ dan $\\omega=\\omega_0$: gaya luar tepat searah dengan getaran alami, sehingga amplitudo $y_p$ membesar linear tanpa batas.</div>`:Math.abs(rat-1)<.12&&B<.3?`<div class="st" style="color:#d99a00"><b>Mendekati resonansi.</b> Amplitudo respons paksa sangat besar ($R=${m(R0)}$) dan terlihat efek layangan (amplitudo naik turun).</div>`:`<div class="st">Amplitudo respons paksa $R=\\frac{F_0}{\\sqrt{\\Delta}}=${m(R0)}$.</div>`);
 $('nt').innerHTML=nhSteps(NM);N1.draw();N2.draw()}

/* ===== TAB 5: BANK SOAL & GENERATOR LATIHAN ===== */
let QZ=null,qs=[0,0],sel=null,HS=[],qn=0;
try{HS=JSON.parse(localStorage.getItem('pdlh_hist')||'[]')}catch(e){}
const sh=a=>a.map(v=>[Math.random(),v]).sort((x,y)=>x[0]-y[0]).map(v=>v[1]),key=o=>[o.A,o.B,o.C,o.y0,o.v0].join(','),seen=o=>HS.includes(key(o)),keep=o=>{HS=[...HS,key(o)].slice(-300);try{localStorage.setItem('pdlh_hist',JSON.stringify(HS))}catch(e){}};
const TEMA=['pegas dan balok di atas meja','ayunan bandul kecil','rangkaian listrik RLC','suspensi sepeda motor','pintu otomatis dengan peredam','getaran jembatan pejalan kaki','pelampung yang naik turun di air','garpu tala','seismograf','kapal yang terombang-ambing','shockbreaker mobil','mikrofon di dudukan pegas','lengan robot kecil','senar gitar yang bergetar'];
function loc(k,mna,lv){const A=lv==1?1:lv==2?[1,1,2][ri(0,2)]:[2,3,4,-1][ri(0,3)],r=lv==1?4:lv==2?6:9;let B,C;
 if(k==1){const p=ri(-r,r);let q=ri(-r,r);if(p==q)q+=ri(1,3);B=-A*(p+q);C=A*p*q}
 else if(k==2){const p=ri(-r+1,r-1);B=-2*A*p;C=A*p*p}
 else{const al=ri(-(r>>1),r>>1),be=ri(1,lv==3?6:4);B=-2*A*al;C=A*(al*al+be*be)}
 return{A,B,C,y0:mna?ri(-r,r):null,v0:mna?ri(-2*r,2*r):null,konteks:''}}
function newQ(){
 const kk=+$('sk').value||ri(1,3),jj=+$('sj').value,want=jj?jj==2:Math.random()<.5,lv=+$('st').value,tema=TEMA[ri(0,TEMA.length-1)];let P0;
 for(let i=0;i<80;i++){P0=loc(kk,want,lv);if(want&&!P0.y0&&!P0.v0)P0.y0=1;if(!seen(P0))break}
 keep(P0);qn++;
 const{A,B,C}=P0,mna=P0.y0!=null&&P0.v0!=null,y0=mna?P0.y0:0,v0=mna?P0.v0:0,mo=model({A,B,C,y0,v0}),ans=o=>mna?strs(o).sp:strs(o).gen;
 const set=new Set([ans(mo)]),ds=[],add=o=>{if(ds.length<3){const t=ans(model(o));if(!set.has(t)){set.add(t);ds.push(t)}}};
 add({A,B:-B,C,y0,v0});if(mna)add({A,B,C,y0:v0,v0:y0});
 for(let i=0;i<80&&ds.length<3;i++)add({A,B:B+ri(-3,3),C:C+ri(-3,3),y0:y0+ri(-2,2),v0:v0+ri(-3,3)});
 const os=sh([ans(mo),...ds]);QZ={os,a:os.indexOf(ans(mo)),done:0,ex:`<div class="st"><b>Pembahasan lengkap</b> (langkah demi langkah, sama seperti solver di tab Lab)</div>`+steps(mo,mna)};sel=null;
 $('qb').style.display='block';$('qc').textContent=`Konteks soal: ${tema}. Persamaan di bawah memodelkan simpangan y dari posisi seimbang.`;
 $('qq').innerHTML=`Tentukan ${mna?'solusi khusus (MNA)':'solusi umum'} dari ${eqs(A,B,C)}${mna?` dengan $y(0)=${m(y0)}$ dan $y'(0)=${m(v0)}$`:''}.`;
 $('qo').innerHTML=os.map((o,j)=>`<button class="opt mono" data-j="${j}">${'ABCD'[j]}. ${o}</button>`).join('');$('qx').innerHTML='';
 $('qm').textContent=`Soal ke-${qn} \u00b7 kasus ${kk} \u00b7 tingkat ${['','mudah','sedang','sulit'][lv]} \u00b7 dibangkitkan algoritma (kunci dijamin benar) dan belum pernah muncul sebelumnya.`}
$('nq').onclick=newQ;
$('qo').onclick=e=>{const b=e.target.closest('button');if(!b)return;sel=+b.dataset.j;document.querySelectorAll('#qo .opt').forEach(x=>x.classList.toggle('sel',x==b))};
$('qk').onclick=()=>{if(!QZ)return;if(sel==null){$('qx').textContent='Pilih salah satu jawaban dulu.';return}
 document.querySelectorAll('#qo .opt').forEach((b,j)=>{b.classList.remove('sel','ok','bad');if(j==QZ.a)b.classList.add('ok');else if(j==sel)b.classList.add('bad')});
 const ok=sel==QZ.a;if(!QZ.done){QZ.done=1;qs[1]++;if(ok)qs[0]++;$('qsc').textContent=`Skor ${qs[0]}/${qs[1]}`}
 $('qx').innerHTML=`<b style="color:${ok?'#38B764':'#EF7D57'}">${ok?'BENAR!':'BELUM TEPAT.'}</b><div class="st"><b>Kunci jawaban: ${'ABCD'[QZ.a]}.</b> ${QZ.os[QZ.a]}</div>${QZ.ex}`};

/* ===== navigasi & animasi ===== */
document.querySelector('nav').onclick=e=>{const t=e.target.dataset.t;if(t==null)return;tab=+t;
 document.querySelectorAll('nav .btn').forEach(b=>b.classList.toggle('on',b.dataset.t==t));document.querySelectorAll('.tab').forEach((s,i)=>s.classList.toggle('on',i==t));
 if(tab==0)PL.draw();if(tab==1)matUpd();if(tab==2){ksl();kUpd()}if(tab==3)nUpd()};
addEventListener('resize',()=>{PL.draw();matUpd();nUpd();if(tab==2)kUpd()});
let lt=performance.now();
function frame(now){const dt=Math.min(.1,(now-lt)/1000);lt=now;
 if(play&&tab==0){ph=(ph+dt/7)%1;PL.draw()}
 if(tab==2&&!kp&&KM){tK=(tK+dt*1.5)%10;KC.draw();drawS()}
 requestAnimationFrame(frame)}
document.querySelectorAll('.tx').forEach(e=>{e.innerHTML=kx(e.innerHTML)});
LC('lg0',[['#2a9d4b','',String.raw`<b>Kurva tebal</b> = solusi $y(x)$. Warnanya mengikuti kasus: hijau = $D\gt0$, kuning tua = $D=0$, oranye = $D\lt0$ (dua akar real berbeda, akar kembar, akar kompleks).`],['#6042a6','q',String.raw`<b>Bulatan ungu di $x=0$</b> = syarat awal $(0,\,y(0))$, tempat kurva dimulai. Tarik naik turun untuk mengubah $y(0)$.`],['#6042a6','d',String.raw`<b>Garis putus ungu</b> = garis singgung di $x=0$ dengan kemiringan $y'(0)$. Bulatan ungu kedua di ujungnya bisa ditarik untuk mengubah $y'(0)$.`],['#2d70b3','d',String.raw`<b>Biru putus</b> = $y'(x)$, laju perubahan $y$ (muncul bila dicentang).`],['#c74440','d',String.raw`<b>Merah putus</b> = $y''(x)$, percepatan (muncul bila dicentang). Bersama $y$ dan $y'$ ia memperlihatkan bahwa $Ay''+By'+Cy=0$.`],['#8f8f8f','',String.raw`<b>Abu-abu</b> = dua komponen $c_1f_1$ dan $c_2f_2$ yang dijumlahkan menjadi $y(x)$ (muncul bila dicentang).`],['#111','q',String.raw`<b>Bulatan hitam</b> = partikel animasi (tombol PLAY). <b>Garis dan titik tipis</b> yang mengikuti kursor = pembaca nilai $x$ dan $y$.`]]);
LC('lg1',[['#2a9d4b','',String.raw`<b>Kurva berwarna</b> (warna sesuai kasus) = $p(r)=Ar^2+Br+C$. Sumbu mendatar di sini adalah $r$ (bukan $x$), sumbu tegak adalah nilai $p(r)$.`],['#111','q',String.raw`<b>Bulatan hitam</b> = akar, yaitu titik tempat kurva memotong sumbu mendatar ($p(r)=0$). Tidak ada bila $D\lt0$.`],['#6042a6','q',String.raw`<b>Bulatan ungu</b> = nilai $r$ yang sedang dipilih. Saat ia menimpa bulatan hitam, $e^{rx}$ menjadi solusi.`]]);
LC('lg2',[['#2a9d4b','',String.raw`<b>Kurva tebal</b> = tebakan $y=e^{rx}$ untuk $r$ yang dipilih.`],['#e0592a','d',String.raw`<b>Oranye putus</b> = hasil memasukkan tebakan ke ruas kiri, yaitu $Ay''+By'+Cy=p(r)e^{rx}$. Jika rata di nol, persamaan terpenuhi dan tebakannya benar.`]]);
LC('lg3',[['#2a9d4b','',String.raw`<b>Hijau</b> = $f_1(x)$ dan <b>oranye</b> = $f_2(x)$, dua solusi dasar dari akar-akar tadi. Keduanya bahan baku jawaban.`],['#111','',String.raw`<b>Hitam tebal</b> = $c_1f_1+c_2f_2$, campuran buatanmu.`],['#d99a00','d',String.raw`<b>Kuning tua putus</b> = solusi yang benar untuk syarat awal di Lab (target). Tujuanmu: menimpakan kurva hitam ke garis ini.`],['#6042a6','q',String.raw`<b>Bulatan ungu</b> = titik awal $(0,y(0))$.`]]);
LC('lg4',[['#2a9d4b','',String.raw`<b>Hijau</b> = $f_1$ dan <b>oranye</b> = $f_2$ (garis tipis).`],['#d99a00','',String.raw`<b>Kuning tua tebal</b> = Wronskian $W(x)$. Selama tidak menyentuh nol, $f_1$ dan $f_2$ bebas linear. Bila terus rata di nol, salah satunya hanyalah kelipatan yang lain.`]]);
LC('lg5',[['#2a9d4b','q',String.raw`<b>Bulatan berwarna</b> = akar persamaan karakteristik di bidang kompleks. Sumbu mendatar = bagian real ($\mathrm{Re}$), sumbu tegak = bagian imajiner ($\mathrm{Im}$). Akar kembar menumpuk jadi satu titik.`],['#bfe3c9','q',String.raw`<b>Area hijau muda</b> ($\mathrm{Re}\lt0$) = solusi meluruh ke 0. Makin ke kiri makin cepat meluruh; makin jauh dari sumbu mendatar makin cepat bergelombang. Akar di kanan garis tegak membuat solusi membesar.`]]);
LC('lg6',[['#2a9d4b','',String.raw`<b>Kurva tebal</b> = solusi $y(x)$ (warna = kasus: hijau 1, kuning tua 2, oranye 3).`],['#8f8f8f','',String.raw`<b>Abu-abu</b> = dua komponen yang dijumlahkan (kasus 1 dan 2). <b>Abu-abu putus</b> = selubung $\pm R\,e^{\alpha x}$, pagar yang membatasi gelombang (kasus 3).`],['#111','q',String.raw`<b>Bulatan hitam</b> = waktu $x$ yang berjalan; geraknya sama dengan balok di bawah.`]]);
LC('lg7',[['#2a9d4b','q',String.raw`<b>Balok</b> = nilai $y$ saat itu (simpangan dari posisi seimbang), warna = kasus. Dinding dan zig-zag = pegas.`],['#8f8f8f','d',String.raw`<b>Garis putus</b> = posisi seimbang ($y=0$). Balok di kanan garis berarti $y\gt0$, di kiri berarti $y\lt0$.`]]);
LC('lg8',[['#2a9d4b','',String.raw`<b>Hijau tebal</b> = solusi total $y=y_h+y_p$.`],['#e0592a','d',String.raw`<b>Oranye putus</b> = $y_p$, respons paksa. Ia bertahan dan mengikuti frekuensi gaya luar (keadaan tunak); saat resonansi amplitudonya terus membesar.`],['#8f8f8f','d',String.raw`<b>Abu-abu putus</b> = $y_h$, gerak bebas. Jika ada redaman ($B>0$) ia meluruh dan disebut transien.`],['#6042a6','d',String.raw`<b>Ungu putus</b> = gaya luar $g(x)=F_0\cos\omega x$ sebagai pembanding.`],['#6042a6','q',String.raw`<b>Bulatan ungu</b> = titik awal $(0,y(0))$.`]]);
LC('lg9',[['#2a9d4b','',String.raw`<b>Kurva hijau</b> = amplitudo respons paksa $R(\omega)=\frac{F_0}{\sqrt{(C-A\omega^2)^2+(B\omega)^2}}$ untuk setiap frekuensi gaya $\omega$.`],['#6042a6','d',String.raw`<b>Garis ungu putus</b> = frekuensi alami $\omega_0=\sqrt{C/A}$. Saat $B=0$ kurva naik tak terhingga di sini: itulah resonansi.`],['#6042a6','q',String.raw`<b>Bulatan ungu</b> = $\omega$ yang sedang dipilih dan amplitudo yang dihasilkannya.`]]);
const TG=(cid,a)=>{const d=document.createElement('div');d.className='xl tg';d.innerHTML=a.map(([g,c,t])=>`<label><input type="checkbox" data-g="${g}" checked><i style="--c:${c}"></i><span>${t}</span></label>`).join('');$(cid).parentNode.after(d)};
document.addEventListener('change',e=>{const g=e.target.dataset&&e.target.dataset.g;if(g){V[g]=e.target.checked;matUpd();if(tab==2)kUpd();nUpd()}});
TG('c1b',[['res','#e0592a','tampilkan garis putus: ruas kiri persamaan']]);
TG('c2',[['f12','#2a9d4b','tampilkan f₁ dan f₂'],['tgt','#d99a00','tampilkan solusi MNA (target)']]);
TG('c3',[['wf','#2a9d4b','tampilkan f₁ dan f₂']]);
TG('k2',[['comp','#8f8f8f','tampilkan komponen / selubung']]);
TG('n1',[['yp','#e0592a','tampilkan yp (respons paksa)'],['yh','#8f8f8f','tampilkan yh (gerak bebas)'],['gx','#6042a6','tampilkan gaya luar g(x)']]);
upd();ksl();requestAnimationFrame(frame);
