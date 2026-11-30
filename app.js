{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const FS=16000,DUR=4,N=FS*DUR,LEAD=0.7;
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const TAU=Math.PI*2;

/* ---------- synthesis ---------- */
const VOW={a:[730,1090,2440],i:[300,2250,3000],e:[530,1840,2480],o:[570,840,2410],u:[320,900,2300]};
function formEnv(f,F){let g=0;for(let j=0;j<3;j++){const d=(f-F[j])/(70+F[j]*.06);g+=Math.exp(-.5*d*d)*(j===0?1:j===1?.6:.35)}return g+.02}
function voice(out,r,{f0,scale=1,syl,vib=.025,amp=1}){
 for(const[t0,t1,v,rise]of syl){const s0=Math.floor(t0*FS),s1=Math.floor(t1*FS),F=VOW[v].map(x=>x*scale);let ph=0;
  const H=Math.floor(3800/(f0*1.3));const amps=new Float32Array(H+1);
  for(let n=s0;n<s1;n++){const u=(n-s0)/(s1-s0);const f=f0*(1+rise*u+.08*Math.sin(Math.PI*u))*(1+vib*Math.sin(TAU*5.5*n/FS))*(1+.004*(r()-.5));ph+=TAU*f/FS;
   if((n-s0)%64===0)for(let k=1;k<=H;k++)amps[k]=formEnv(k*f,F)/Math.sqrt(k);
   const e=Math.min(1,(n-s0)/(.03*FS),(s1-n)/(.06*FS));let x=0;for(let k=1;k<=H;k++)x+=amps[k]*Math.sin(k*ph);out[n]+=amp*e*(x+.15*(r()-.5))}}}
function knock(out,r,t,a=1,modes=[[850,.03],[1650,.02],[2900,.012]]){const s0=Math.floor(t*FS);for(let n=0;n<.12*FS&&s0+n<N;n++){const tt=n/FS;let x=0;for(const[f,tau]of modes)x+=Math.sin(TAU*f*tt)*Math.exp(-tt/tau);if(n<.004*FS)x+=(r()-.5)*3*(1-n/(.004*FS));out[s0+n]+=a*x}}
const SRC={
 adult:{n:'Yetişkin yardım çağrısı',gen:(o,r)=>voice(o,r,{f0:135,syl:[[.95,1.3,'i',.05],[1.34,1.85,'a',.12],[2.45,2.8,'i',.05],[2.84,3.4,'a',.15]]})},
 child:{n:'Çocuk sesi',gen:(o,r)=>voice(o,r,{f0:315,scale:1.2,vib:.04,syl:[[.95,1.35,'a',.05],[1.38,1.95,'e',.15],[2.5,2.9,'a',.05],[2.93,3.5,'e',.18]]})},
 sos:{n:'Vurma (SOS ritmi)',gen:(o,r)=>{let t=1.0;for(const[c,g]of[[3,.17],[3,.42],[3,.17]]){for(let i=0;i<c;i++){knock(o,r,t,.9+.2*r());t+=g}t+=.25}}},
 debris:{n:'Düşen moloz',gen:(o,r)=>{const ts=[1.05,1.22,1.9,2.05,2.12,2.9,3.35];ts.forEach(t=>knock(o,r,t,.4+r()*1.1,[[300+r()*500,.02],[700+r()*900,.01]]));for(let n=Math.floor(1.9*FS);n<2.4*FS;n++)o[n]+=(r()-.5)*.25*Math.exp(-(n/FS-1.9)*6)}},
 cat:{n:'Kedi',gen:(o,r)=>voice(o,r,{f0:560,scale:1.5,vib:.03,amp:.8,syl:[[1.0,1.8,'i',.3],[2.4,3.3,'a',.25]]})}};
const NOI={
 exc:{n:'Ekskavatör',gen:(o,r)=>{const fe=28;const ph=[];for(let k=1;k<=70;k++)ph.push(r()*TAU);let b=0,lp=0;
  for(let n=0;n<N;n++){const t=n/FS;const m=1+.25*Math.sin(TAU*.6*t);let x=0;for(let k=1;k<=70;k++)x+=Math.sin(TAU*fe*k*t*(1+.01*Math.sin(TAU*.2*t))+ph[k-1])/Math.pow(k,.75);
   b=.985*b+(r()-.5)*.6;lp=.7*lp+.3*(r()-.5);const wh=.25*Math.sin(TAU*(420+90*Math.sin(TAU*.15*t))*t);o[n]=m*x*.25+b*.6+lp*.5+wh}}},
 gen:{n:'Jeneratör',gen:(o,r)=>{let lp=0;for(let n=0;n<N;n++){const t=n/FS;let x=0;for(let k=1;k<=40;k++)x+=(k%2?1:.5)*Math.sin(TAU*50*k*t+k)/k;lp=.5*lp+.5*(r()-.5);o[n]=x+lp*.9}}},
 crowd:{n:'Kalabalık',gen:(o,r)=>{const vs=Object.keys(VOW);for(let p=0;p<9;p++){const f0=95+r()*160;const syl=[];let t=0;while(t<DUR-.2){const d=.12+r()*.18;syl.push([t,Math.min(DUR,t+d),vs[Math.floor(r()*5)],(r()-.5)*.2]);t+=d+r()*.12}voice(o,r,{f0,scale:f0>180?1.15:1,syl,amp:.5+r()*.5})}let lp=0;for(let n=0;n<N;n++){lp=.8*lp+.2*(r()-.5);o[n]+=lp*1.2}}}};

/* ---------- DSP ---------- */
const FN=512,HOP=128;const WIN=new Float32Array(FN).map((_,i)=>.5-.5*Math.cos(TAU*i/FN));
function fft(re,im){const n=re.length;for(let i=1,j=0;i<n;i++){let b=n>>1;for(;j&b;b>>=1)j^=b;j^=b;if(i<j){[re[i],re[j]]=[re[j],re[i]];[im[i],im[j]]=[im[j],im[i]]}}
 for(let l=2;l<=n;l<<=1){const a=-TAU/l;const wr=Math.cos(a),wi=Math.sin(a);for(let i=0;i<n;i+=l){let cr=1,ci=0;for(let j=0;j<l/2;j++){const ur=re[i+j],ui=im[i+j],vr=re[i+j+l/2]*cr-im[i+j+l/2]*ci,vi=re[i+j+l/2]*ci+im[i+j+l/2]*cr;re[i+j]=ur+vr;im[i+j]=ui+vi;re[i+j+l/2]=ur-vr;im[i+j+l/2]=ui-vi;const t=cr*wr-ci*wi;ci=cr*wi+ci*wr;cr=t}}}}
function stft(x){const F=[];for(let s=0;s+FN<=x.length;s+=HOP){const re=new Float32Array(FN),im=new Float32Array(FN);for(let i=0;i<FN;i++)re[i]=x[s+i]*WIN[i];fft(re,im);F.push([re,im])}return F}
function istft(F,len){const y=new Float32Array(len),w=new Float32Array(len);F.forEach(([re,im],k)=>{const r2=Float32Array.from(re),i2=Float32Array.from(im).map(v=>-v);fft(r2,i2);const s=k*HOP;for(let i=0;i<FN;i++){y[s+i]+=r2[i]/FN*WIN[i];w[s+i]+=WIN[i]*WIN[i]}});for(let i=0;i<len;i++)if(w[i]>1e-3)y[i]/=w[i];return y}
function denoise(x){
 const F=stft(x),B=FN/2+1,nf=Math.floor((LEAD*FS-FN)/HOP);const Np=new Float32Array(B);
 for(let k=0;k<nf;k++)for(let b=0;b<B;b++)Np[b]+=(F[k][0][b]**2+F[k][1][b]**2)/nf;
 let prevG=new Float32Array(B).fill(1);
 for(const[re,im]of F){const G=new Float32Array(B);for(let b=0;b<B;b++){const P=re[b]**2+im[b]**2;const f=b*FS/FN;let g=Math.max(0,1-2.5*Np[b]/(P+1e-12));g=Math.sqrt(g);if(f<90||f>5000)g*=.2;G[b]=Math.max(.03,.6*g+.4*prevG[b])}
  for(let b=1;b<B-1;b++){const g=(G[b-1]+2*G[b]+G[b+1])/4;re[b]*=g;im[b]*=g;if(b>0&&b<FN/2){re[FN-b]*=g;im[FN-b]*=g}}re[0]*=G[0];re[B-1]*=G[B-1];prevG=G}
 return istft(F,x.length)}
function power(x,a=0,b=x.length){let s=0;for(let i=a;i<b;i++)s+=x[i]*x[i];return s/(b-a)}
function siSnr(y,s){let ys=0,ss=0;const a=Math.floor(LEAD*FS);for(let i=a;i<N;i++){ys+=y[i]*s[i];ss+=s[i]*s[i]}const al=ys/(ss||1);let e=0,t=0;for(let i=a;i<N;i++){const v=al*s[i];t+=v*v;e+=(y[i]-v)**2}return 10*Math.log10(t/(e||1e-9))}

/* ---------- analysis ---------- */
function leadStats(x){const fl=512,hop=256,R=[];for(let s=0;s+fl<=LEAD*FS;s+=hop){let e=0;for(let i=0;i<fl;i++)e+=x[s+i]**2;let best=0,lag=0;for(let l=32;l<=190;l++){let a=0,b=0,c=0;for(let i=0;i<fl-l;i++){a+=x[s+i]*x[s+i+l];b+=x[s+i]**2;c+=x[s+i+l]**2}const r=a/Math.sqrt(b*c+1e-12);if(r>best){best=r;lag=l}}R.push({e,v:best>.45,f0:FS/lag})}
 const v=R.filter(r=>r.v).map(r=>r.f0);const m=v.reduce((a,b)=>a+b,0)/Math.max(1,v.length);const sd=Math.sqrt(v.reduce((a,b)=>a+(b-m)**2,0)/Math.max(1,v.length));
 const em=R.reduce((a,r)=>a+r.e,0)/R.length;const ecv=Math.sqrt(R.reduce((a,r)=>a+(r.e-em)**2,0)/R.length)/em;return{vf:v.length/R.length,f0cv:sd/(m||1),ecv}}
function analyse(y,bab=false){
 const fl=512,hop=256,fr=[];for(let s=0;s+fl<=N;s+=hop){let e=0;for(let i=0;i<fl;i++)e+=y[s+i]**2;fr.push({s,e:e/fl})}
 const nfl=fr.filter(f=>f.s+fl<LEAD*FS);const floor=nfl.reduce((a,f)=>a+f.e,0)/Math.max(1,nfl.length);
 const mx=Math.max(...fr.map(f=>f.e));const th=Math.max(floor*6,mx*.02);
 for(const f of fr){f.lead=f.s+fl<LEAD*FS;f.act=f.s>=LEAD*FS&&f.e>th;f.v=0;if(!f.act&&!f.lead)continue;let best=0,lag=0;
  for(let l=16;l<=230;l++){let a=0,b=0,c=0;for(let i=0;i<fl-l;i++){a+=y[f.s+i]*y[f.s+i+l];b+=y[f.s+i]**2;c+=y[f.s+i+l]**2}const r=a/Math.sqrt(b*c+1e-12);if(r>best){best=r;lag=l}}
  if(best>.55){f.v=1;f.f0=FS/lag}}
 // keep sustained voiced runs >=4
 const lf=fr.filter(f=>f.lead);const babble=bab;for(const f of lf)f.v=0;
 let run=[];const sv=[];const flush=()=>{if(run.length>=4){let d=0;for(let i=1;i<run.length;i++)if(run[i].e<.55*run[i-1].e)d++;if(d/(run.length-1)<.3)sv.push(...run)}run=[]};for(const f of fr){if(f.v)run.push(f);else flush()}flush();
 const act=fr.filter(f=>f.act).length;const svr=act?sv.length/act:0;
 const f0s=sv.map(f=>f.f0).sort((a,b)=>a-b);let f0=f0s.length?f0s[Math.floor(f0s.length/2)]:0;
 // subharmonic guard: prefer octave-up if many above
 // onsets
 const eh=64,env=[];for(let s=0;s+eh<=N;s+=eh){let e=0;for(let i=0;i<eh;i++)e+=y[s+i]**2;env.push(e/eh)}
 const on=[];let last=-1e9;for(let i=10;i<env.length;i++){const t=i*eh/FS;if(t<LEAD)continue;let m=1e9;for(let j=i-10;j<i-1;j++)m=Math.min(m,env[j]);if(env[i]>th*1.5&&env[i]>m*12&&env[i]>=env[i-1]&&(t-last)>.08){on.push(t);last=t}}
 const sus=sv.length;const knockiness=Math.min(1,on.length/4)*(1-Math.min(1,svr*1.5));
 const L={hum:4.2*svr*(f0&&f0<470?1:.15),ani:4.2*svr*(f0>=470?1:.1),kno:3.6*knockiness,noi:act/fr.length<.05?2.5:.9};
 const T=babble?.35:1;const ex=Object.fromEntries(Object.entries(L).map(([k,v])=>[k,Math.exp(v*T)]));const Z=Object.values(ex).reduce((a,b)=>a+b,0);
 const P=Object.fromEntries(Object.entries(ex).map(([k,v])=>[k,v/Z]));
 // rhythm
 let rh=null;if(on.length>=3){const iv=on.slice(1).map((t,i)=>t-on[i]);const m=iv.reduce((a,b)=>a+b,0)/iv.length;const cv=Math.sqrt(iv.reduce((a,b)=>a+(b-m)**2,0)/iv.length)/m;
  const sh=iv.filter(v=>v<.3).length,lo=iv.filter(v=>v>=.3).length;let kind;
  if(on.length>=8&&sh>=4&&lo>=3)kind='sos';else if(cv<.3&&on.length>=4)kind='reg';else kind='irr';rh={on,iv,cv,kind}}
 return{P,f0,svr,on,rh,act,babble:T<1}}

/* ---------- state + render ---------- */
let S={src:'child',noi:'exc',snr:-5};let cur=null;
$('#src').innerHTML=Object.entries(SRC).map(([k,v])=>`<button class="chip" data-s="${k}">${esc(v.n)}</button>`).join('');
$('#noi').innerHTML=Object.entries(NOI).map(([k,v])=>`<button class="chip" data-n="${k}">${esc(v.n)}</button>`).join('');
const cache={};
function gen(){
 const r=rng(42);const key=S.src;if(!cache[key]){const s=new Float32Array(N);SRC[S.src].gen(s,rng(7));cache[key]=s}
 const nk='n_'+S.noi;if(!cache[nk]){const n=new Float32Array(N);NOI[S.noi].gen(n,rng(11));cache[nk]=n}
 const s=cache[key],n=cache[nk];const ps=power(s,Math.floor(LEAD*FS)),pn=power(n);const g=Math.sqrt(ps/(pn*10**(S.snr/10)));
 const mix=new Float32Array(N);for(let i=0;i<N;i++)mix[i]=s[i]+g*n[i];
 const out=denoise(mix);return{s,mix,out}}
function draw(cv,x,reveal=1){
 const ctx=cv.getContext('2d');const W=cv.width,H=cv.height;const F=stft(x);const B=FN/4;// 0-4 kHz? show 0-8k using every bin
 const img=ctx.createImageData(W,H);let mx=-1e9;const M=F.map(([re,im])=>{const c=new Float32Array(FN/2);for(let b=0;b<FN/2;b++){c[b]=10*Math.log10(re[b]**2+im[b]**2+1e-10);if(c[b]>mx)mx=c[b]}return c});
 const stops=[[0,[10,13,16]],[.35,[24,62,80]],[.6,[40,150,175]],[.8,[83,211,232]],[1,[255,244,214]]];
 const col=v=>{for(let i=1;i<stops.length;i++)if(v<=stops[i][0]){const[a,ca]=stops[i-1],[b,cb]=stops[i];const t=(v-a)/(b-a);return ca.map((c,j)=>c+(cb[j]-c)*t)}return stops[4][1]};
 for(let px=0;px<W;px++){const fi=Math.min(M.length-1,Math.floor(px/W*M.length));for(let py=0;py<H;py++){const b=Math.floor((1-py/H)*(FN/2-1));const v=Math.max(0,Math.min(1,(M[fi][b]-mx+70)/70));const c=px/W<=reveal?col(v):[10,13,16];const o=(py*W+px)*4;img.data[o]=c[0];img.data[o+1]=c[1];img.data[o+2]=c[2];img.data[o+3]=255}}
 ctx.putImageData(img,0,0);
 ctx.fillStyle='rgba(255,122,26,.9)';ctx.fillRect(LEAD/DUR*W,0,2,H)}
const CL={hum:'İnsan sesi',kno:'Vurma sesi',ani:'Hayvan sesi',noi:'Yalnızca gürültü'};
function render(rev=1){
 document.querySelectorAll('#src .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.s===S.src));
 document.querySelectorAll('#noi .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.n===S.noi));
 $('#snr').value=S.snr;$('#snrV').textContent=(S.snr>0?'+':S.snr<0?'−':'')+Math.abs(S.snr)+' dB';
 cur=gen();$('#callOut').innerHTML='';draw($('#cMix'),cur.mix);draw($('#cOut'),cur.out,rev);
 const ls=leadStats(cur.mix);const a=analyse(cur.out,ls.vf>.3&&ls.f0cv>.2);cur.a=a;const top=Object.entries(a.P).sort((x,y)=>y[1]-x[1]);const [k,p]=top[0];
 const imp=siSnr(cur.out,cur.s)-siSnr(cur.mix,cur.s);$('#gain').textContent='Ses netliği +'+imp.toFixed(1)+' dB';
 $('#vP').textContent=Math.round(p*100)+'%';
 let lab=CL[k],sub='Tespit güveni';
 if(k==='hum'){const ch=1/(1+Math.exp(-(a.f0-250)/22));lab=ch>.5?'Çocuk sesi':'Yetişkin sesi';sub=`İnsan sesi güveni · çocuk olasılığı %${Math.round(ch*100)}`}
 if(k==='kno'&&a.rh){lab=a.rh.kind==='irr'?'Vurma, düzensiz':'Bilinçli vurma'}
 if(a.babble){sub='Düşük güven: arka plandaki konuşmalar insan sesine benziyor. Ekip doğrulaması önerilir.'}
 $('#vL').textContent=lab;$('#vS').textContent=sub;
 $('#probs').innerHTML=top.map(([kk,v],i)=>`<div class="pb ${i?'':'top'}"><span>${CL[kk]}</span><i style="width:${v*100}%"></i><em>%${Math.round(v*100)}</em></div>`).join('');
 const rh=$('#rhy');
 if(a.rh&&k==='kno'){rh.hidden=false;const txt={sos:'<span class="badge">SOS ritmi</span> 3 kısa · 3 uzun · 3 kısa. Kişi bilinçli ve yardım istiyor.',reg:'<span class="badge">Düzenli tekrar</span> Aralıklar tutarlı, bilinçli vurma olasılığı yüksek.',irr:'Aralıklar düzensiz. Düşen moloz olabilir, düşük öncelik.'}[a.rh.kind];
  rh.innerHTML=`<b>Vurma ritmi analizi</b><br>${txt}<svg viewBox="0 0 400 34">${a.rh.on.map(t=>`<rect x="${(t-LEAD)/(DUR-LEAD)*390+4}" y="6" width="4" height="22" rx="2" fill="${a.rh.kind==='irr'?'#98a5af':'#ff7a1a'}"/>`).join('')}</svg>`}else rh.hidden=true;
 $('#kv').innerHTML=[['Ses netliği kazancı','+'+imp.toFixed(1)+' dB'],['Sensördeki SNR',$('#snrV').textContent],['Temel frekans',a.f0?Math.round(a.f0)+' Hz':'–'],['Sesli bölüm oranı','%'+Math.round(a.svr*100)],['Algılanan vuruş',a.on.length],['Gürültü referansı','ilk '+LEAD+' sn']].map(([x,y])=>`<dt>${x}</dt><dd>${esc(y)}</dd>`).join('');
 return{k,p,lab}}
$('#src').addEventListener('click',e=>{const b=e.target.closest('[data-s]');if(b){S.src=b.dataset.s;render()}});
$('#noi').addEventListener('click',e=>{const b=e.target.closest('[data-n]');if(b){S.noi=b.dataset.n;render()}});
let snrT;$('#snr').addEventListener('input',e=>{S.snr=+e.target.value;$('#snrV').textContent=(S.snr>0?'+':S.snr<0?'−':'')+Math.abs(S.snr)+' dB';clearTimeout(snrT);snrT=setTimeout(render,120)});
let AC,node;
document.querySelectorAll('[data-play]').forEach(b=>b.addEventListener('click',()=>{try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(node)try{node.stop()}catch(_){}const x=cur[b.dataset.play==='src'?'s':b.dataset.play];let m=0;for(const v of x)m=Math.max(m,Math.abs(v));const buf=AC.createBuffer(1,N,FS);const d=buf.getChannelData(0);for(let i=0;i<N;i++)d[i]=x[i]/m*.9;node=AC.createBufferSource();node.buffer=buf;node.connect(AC.destination);node.start()}catch(err){b.textContent='Ses açılamadı'}}));


/* ---------- call & response ---------- */
const CALL=[.8,1.3];
function callResponse(){
 const kind=S.src,r=rng(99),s=new Float32Array(N);
 if(kind==='adult'||kind==='child'||kind==='sos')[1.7,2.05,2.4].forEach(t=>knock(s,r,t,1));
 else if(kind==='debris')knock(s,r,2.85,.8,[[420,.02],[950,.01]]);
 else voice(s,r,{f0:560,scale:1.5,vib:.03,amp:.8,syl:[[2.1,2.8,'i',.3]]});
 const nk='n_'+S.noi;if(!cache[nk]){const n=new Float32Array(N);NOI[S.noi].gen(n,rng(11));cache[nk]=n}
 const n=cache[nk];const ps=Math.max(power(s,Math.floor(1.5*FS),Math.floor(3.2*FS)),1e-9),pn=power(n);const g=Math.sqrt(ps/(pn*10**(S.snr/10)));
 const mix=new Float32Array(N);for(let i=0;i<N;i++)mix[i]=s[i]+g*n[i];
 const out=denoise(mix);const a=analyse(out);
 const on=a.on.filter(t=>t>CALL[1]+.2);const iv=on.slice(1).map((t,i)=>t-on[i]);
 let ok=false,hit=[];for(let i=0;i<on.length&&!ok;i++)for(let j=i+1;j<on.length&&!ok;j++)for(let k=j+1;k<on.length&&!ok;k++){const d1=on[j]-on[i],d2=on[k]-on[j];if(d1>.25&&d1<.5&&d2>.25&&d2<.5&&Math.abs(d1-d2)<.08){ok=true;hit=[on[i],on[j],on[k]]}}
 const voiceReply=!ok&&a.svr>.3;
 return{on,ok,hit,voiceReply,out}}
function renderCall(res){
 const W=600,H=70,x=t=>t/DUR*W;
 const verdict=res.ok?'<span class="badge ok">Doğrulandı</span> Üç vuruşla cevap verdi: kişi canlı ve bilinçli. Öncelik en üste taşındı.':res.voiceReply?'<span class="badge">Cevap vuruş değil</span> Bir ses geldi ama istenen üç vuruş değil (hayvan sesi olabilir). Ekip dinleyerek doğrulamalı.':res.on.length?'<span class="badge">Eşleşmedi</span> Tek ve düzensiz bir vuruş geldi: büyük olasılıkla düşen moloz. Çağrı yeniden denenebilir.':'<span class="badge">Cevap yok</span> Çağrıya cevap gelmedi. Belirli aralıklarla yeniden denenir.';
 $('#callOut').innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Çağrı ve cevap zaman çizelgesi"><line x1="0" y1="${H-14}" x2="${W}" y2="${H-14}" stroke="#2b353e"/><rect x="${x(CALL[0])}" y="14" width="${x(CALL[1])-x(CALL[0])}" height="${H-34}" rx="4" fill="#ff7a1a" opacity=".85"/><text x="${x(CALL[0])}" y="10" fill="#ff7a1a" font-size="11" font-weight="700">çağrı</text>${res.on.map(t=>`<rect x="${x(t)-2}" y="14" width="4" height="${H-34}" rx="2" fill="${res.hit.includes(t)?'#53d3e8':'#5b6670'}"/>`).join('')}<text x="${x(CALL[1])+30}" y="10" fill="#98a5af" font-size="11">dinleme penceresi</text>${[0,1,2,3,4].map(t=>`<text x="${x(t)}" y="${H-2}" fill="#98a5af" font-size="10">${t} sn</text>`).join('')}</svg><p class="callv">${verdict}</p>`;
 if(res.ok)DET.forEach(d=>{if((S.src==='child'&&d.n==='Çocuk sesi')||(S.src==='sos'&&d.n.startsWith('Bilinçli'))||(S.src==='adult'&&d.n==='Yetişkin sesi')){d.ok=true}});renderPrio()}

/* ---------- map ---------- */
const MW=30,MH=21,SC=20;// metres, px per m
const RUB=[[8,4],[17,3],[23,6],[24,13],[19,17.5],[11,17],[6.5,12]];
const C=343;
let nodes,src,est;const NODE0=[[4,2],[27,3],[26,18.5],[3.5,18]];
function resetMap(){nodes=NODE0.map(p=>[...p]);src=[14.5,11];renderMap()}
function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)c=!c}return c}
function inside(ax,ay,bx,by){const ts=[0,1];for(let i=0,j=RUB.length-1;i<RUB.length;j=i++){const[x1,y1]=RUB[j],[x2,y2]=RUB[i];const dx=bx-ax,dy=by-ay,ex=x2-x1,ey=y2-y1;const den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;const t=((x1-ax)*ey-(y1-ay)*ex)/den,u=((x1-ax)*dy-(y1-ay)*dx)/den;if(t>0&&t<1&&u>=0&&u<=1)ts.push(t)}
 ts.sort((a,b)=>a-b);let L=0;const len=Math.hypot(bx-ax,by-ay);for(let i=1;i<ts.length;i++){const m=(ts[i-1]+ts[i])/2;if(inPoly(ax+(bx-ax)*m,ay+(by-ay)*m,RUB))L+=(ts[i]-ts[i-1])*len}return L}
const EXC=.35;// extra delay factor inside rubble (tortuous path)
function tof(p,n){return(Math.hypot(p[0]-n[0],p[1]-n[1])+EXC*inside(p[0],p[1],n[0],n[1]))/C}
const gauss=r=>Math.sqrt(-2*Math.log(1-r()))*Math.cos(TAU*r());
function measure(r,NS,sig){const t=NS.map(n=>tof(src,n)+gauss(r)*sig);return t.map(v=>v-t[0])}
const EXH=.27;function tofHat(p,n){return(Math.hypot(p[0]-n[0],p[1]-n[1])+EXH*inside(p[0],p[1],n[0],n[1]))/C}
const G=.25,GX=MW/G,GY=MH/G;
function locate(NS,obs,sig,corr){
 const L=new Float32Array(GX*GY);let best=-1e9,bi=0;const s2=2*(sig*sig+(1e-3)**2);
 for(let gy=0;gy<GY;gy++)for(let gx=0;gx<GX;gx++){const p=[(gx+.5)*G,(gy+.5)*G];const t=NS.map(n=>corr?tofHat(p,n):Math.hypot(p[0]-n[0],p[1]-n[1])/C);let e=0;for(let i=1;i<NS.length;i++)e+=(t[i]-t[0]-obs[i])**2;const l=-e/s2;L[gy*GX+gx]=l;if(l>best){best=l;bi=gy*GX+gx}}
 let Z=0;for(let i=0;i<L.length;i++){L[i]=Math.exp(L[i]-best);Z+=L[i]}
 const sorted=Float32Array.from(L).sort().reverse();let acc=0,cnt=0;for(const v of sorted){acc+=v;cnt++;if(acc>=.9*Z)break}
 return{L,est:[(bi%GX+.5)*G,(Math.floor(bi/GX)+.5)*G],area:cnt*G*G}}
let seed=1,last=null,suggestion=null;
function renderMap(){
 const sig=+$('#sync').value*1e-3,corr=$('#corr').checked;$('#syncV').textContent=String(+$('#sync').value).replace('.',',')+' ms';
 const obs=measure(rng(seed),nodes,sig);last=locate(nodes,obs,sig,corr);est=last.est;
 const err=Math.hypot(est[0]-src[0],est[1]-src[1]);
 $('#sErr').textContent=err.toFixed(1).replace('.',',')+' m';$('#sArea').textContent=last.area.toFixed(1).replace('.',',')+' m²';$('#sNodes').textContent=nodes.length;
 // heat
 const cv=$('#heat'),ctx=cv.getContext('2d');ctx.clearRect(0,0,600,420);const img=ctx.createImageData(600,420);let mx=0;for(const v of last.L)mx=Math.max(mx,v);
 for(let py=0;py<420;py++)for(let px=0;px<600;px++){const gx=Math.floor(px/SC/G),gy=Math.floor(py/SC/G);let v=last.L[gy*GX+gx]/mx;if(v<.01)continue;v=Math.pow(v,.5);const o=(py*600+px)*4;img.data[o]=83*v+10;img.data[o+1]=211*v;img.data[o+2]=232*v;img.data[o+3]=255}
 const off=document.createElement('canvas');off.width=600;off.height=420;off.getContext('2d').putImageData(img,0,0);ctx.filter='blur(10px)';ctx.globalCompositeOperation='lighter';ctx.drawImage(off,0,0);ctx.drawImage(off,0,0);ctx.filter='blur(2px)';ctx.drawImage(off,0,0);ctx.filter='none';ctx.globalCompositeOperation='source-over';
 // svg
 const P=RUB.map(([x,y])=>`${x*SC},${y*SC}`).join(' ');
 const grid=[];for(let x=0;x<=MW;x+=5)grid.push(`<line x1="${x*SC}" y1="0" x2="${x*SC}" y2="420" stroke="#1c232a"/>`);for(let y=0;y<=MH;y+=5)grid.push(`<line x1="0" y1="${y*SC}" x2="600" y2="${y*SC}" stroke="#1c232a"/>`);
 const blocks=[];const r=rng(3);for(let i=0;i<70;i++){const x=6+r()*19,y=3+r()*15;if(inPoly(x,y,RUB))blocks.push(`<rect x="${x*SC}" y="${y*SC}" width="${8+r()*22}" height="${5+r()*12}" transform="rotate(${r()*80-40} ${x*SC} ${y*SC})" fill="${['#4a443c','#57504a','#3e3a35','#615a52'][i%4]}" opacity=".9"/>`)}
 const sug=suggestion?`<g><circle cx="${suggestion[0]*SC}" cy="${suggestion[1]*SC}" r="16" fill="none" stroke="#ff7a1a" stroke-width="2" stroke-dasharray="5 4"><animate attributeName="r" values="12;18;12" dur="1.4s" repeatCount="indefinite"/></circle><text x="${suggestion[0]*SC}" y="${suggestion[1]*SC-24}" fill="#ff7a1a" font-size="13" font-weight="700" text-anchor="middle">önerilen düğüm</text></g>`:'';
 $('#map').innerHTML=`<rect width="600" height="420" fill="#0c1013"/>${grid.join('')}<polygon points="${P}" fill="#2b2824" stroke="#6b6157" stroke-width="2"/>${blocks.join('')}
 <text x="${12*SC}" y="${10*SC}" fill="#8c8379" font-size="13" text-anchor="middle" opacity=".8">çökmüş bina</text>
 ${nodes.map(n=>`<line x1="${n[0]*SC}" y1="${n[1]*SC}" x2="${est[0]*SC}" y2="${est[1]*SC}" stroke="#ff7a1a" stroke-opacity=".25" stroke-dasharray="3 5"/>`).join('')}
 <g><circle cx="${src[0]*SC}" cy="${src[1]*SC}" r="7" fill="none" stroke="#edf1f3" stroke-width="2" stroke-dasharray="3 3"/><text x="${src[0]*SC+12}" y="${src[1]*SC+18}" fill="#c9d1d6" font-size="12">gerçek konum</text></g>
 <circle cx="${est[0]*SC}" cy="${est[1]*SC}" r="${Math.max(10,Math.sqrt(last.area/Math.PI)*SC)}" fill="none" stroke="#53d3e8" stroke-width="1.5" stroke-dasharray="4 3"/><g><path d="M${est[0]*SC} ${est[1]*SC-20} l8 14 a9 9 0 1 1 -16 0z" fill="#ff7a1a"/><circle cx="${est[0]*SC}" cy="${est[1]*SC-9}" r="3.5" fill="#1a0d00"/><text x="${est[0]*SC+12}" y="${est[1]*SC-14}" fill="#ff7a1a" font-size="13" font-weight="700">tahmin</text></g>
 ${nodes.map((n,i)=>`<g class="node" data-i="${i}" style="cursor:grab"><circle cx="${n[0]*SC}" cy="${n[1]*SC}" r="16" fill="transparent"/><rect x="${n[0]*SC-10}" y="${n[1]*SC-10}" width="20" height="20" rx="4" fill="#edf1f3"/><text x="${n[0]*SC}" y="${n[1]*SC+5}" text-anchor="middle" font-size="12" font-weight="800" fill="#101418">${i+1}</text></g>`).join('')}${sug}
 <g transform="translate(470 400)"><line x1="0" y1="0" x2="100" y2="0" stroke="#98a5af" stroke-width="2"/><text x="50" y="-6" fill="#98a5af" font-size="12" text-anchor="middle">5 m</text></g>`;
 renderPrio()}
function suggest(){
 const sig=+$('#sync').value*1e-3,corr=$('#corr').checked;const cands=[];for(let a=0;a<28;a++){const t=a/28*TAU;const x=15+12.5*Math.cos(t),y=10.5+9.3*Math.sin(t);if(x>2&&x<28&&y>1.5&&y<19.5&&!inPoly(x,y,RUB))cands.push([x,y])}
 const sv=src;let best=null,ba=1e9;src=est;
 for(const c of cands){if(nodes.some(n=>Math.hypot(n[0]-c[0],n[1]-c[1])<4))continue;const NS=[...nodes,c];const obs=NS.map(n=>tofHat(est,n));const o=obs.map(v=>v-obs[0]);const r=locate(NS,o,sig,corr);if(r.area<ba){ba=r.area;best=c}}
 src=sv;suggestion=best;const s=$('#sugg');
 if(best&&nodes.length<6){s.className='sugg on';s.innerHTML=`<b>Sonraki düğüm önerisi:</b> turuncu halkadaki noktaya bir düğüm eklenirse belirsizlik alanı yaklaşık <b>${last.area.toFixed(1).replace('.',',')} m²</b> → <b>${ba.toFixed(1).replace('.',',')} m²</b> olur. <button class="btn pri" id="addNode" style="margin-top:8px;width:100%">Düğümü buraya yerleştir</button>`;$('#addNode').onclick=addNode}else s.className='sugg'}
function addNode(){if(!suggestion)return;nodes.push(suggestion);suggestion=null;renderMap();suggest();renderMap()}
const DET=[{n:'Çocuk sesi',c:.9,why:'çocuk olasılığı yüksek, kesintili çağrı',w:3},{n:'Bilinçli vurma (SOS)',c:.86,why:'ritim bilinçli kişiyi gösteriyor',w:2.6},{n:'Yetişkin sesi',c:.74,why:'zayıf ama sürekli',w:2},{n:'Kedi',c:.81,why:'hayvan sesi',w:.8}];
function renderPrio(){const L=[...DET].sort((a,b)=>(b.ok?10:0)+b.c*b.w-(a.ok?10:0)-a.c*a.w);$('#prio').innerHTML=L.map((d,i)=>`<li><b class="n">${i+1}</b><span><b>${esc(d.n)}</b>${d.ok?' <span class="badge ok">çağrıya cevap verdi</span>':''}<small>${esc(d.why)}</small></span><span class="n">%${Math.round(d.c*100)}</span></li>`).join('')}
// drag
let drag=-1;const svg=$('#map');
function pt(e){const r=svg.getBoundingClientRect();return[(e.clientX-r.left)/r.width*MW,(e.clientY-r.top)/r.height*MH]}
svg.addEventListener('pointerdown',e=>{const g=e.target.closest('.node');if(g){drag=+g.dataset.i;svg.setPointerCapture(e.pointerId)}else{const p=pt(e);if(inPoly(p[0],p[1],RUB)){src=p;suggestion=null;$('#sugg').className='sugg';renderMap();suggest()}}});
svg.addEventListener('pointermove',e=>{if(drag<0)return;const p=pt(e);if(!inPoly(p[0],p[1],RUB)){nodes[drag]=[Math.max(.5,Math.min(29.5,p[0])),Math.max(.5,Math.min(20.5,p[1]))];renderMap()}});
svg.addEventListener('pointerup',()=>{if(drag>=0){drag=-1;suggestion=null;suggest();renderMap()}});
$('#sync').addEventListener('input',()=>{renderMap();suggest();renderMap()});
$('#corr').addEventListener('change',()=>{renderMap();suggest();renderMap()});
$('#relisten').addEventListener('click',()=>{seed++;renderMap();suggest();renderMap()});
$('#resetMap').addEventListener('click',()=>{suggestion=null;resetMap();suggest();renderMap()});


/* ---------- watch mode ---------- */
const SITES0=[{id:'A',left:'03:10',note:'Ekip ses gelen B bloğuna geçti'},{id:'B',left:'03:40',note:'Termal kamera taraması yapılamadı'},{id:'C',left:'04:20',note:'İlk taramada ses yok'},{id:'D',left:'04:45',note:'Komşular içeride biri olabileceğini söyledi'}];
let SITES,wt;
function wreset(){SITES=SITES0.map(x=>({...x,calls:0,resp:false}));wt=0;$('#walert').className='alert';DET.splice(0,DET.length,...DET.filter(d=>!d.watch));wrender();renderPrio()}
function wfmt(m){const t=5*60+m;return String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0')}
function wrender(){$('#wclock').textContent=wfmt(wt);
 $('#sites').innerHTML=SITES.map(x=>`<div class="site ${x.resp?'hit':''}"><div class="sh"><b>Enkaz ${x.id}</b><span class="badge ${x.resp?'ok':'mut'}">${x.resp?'Cevap geldi':'Nöbette'}</span></div><div class="pulse">${Array.from({length:Math.max(1,x.calls)},(_,i)=>`<i class="${x.resp&&i===x.calls-1?'r':''}"></i>`).join('')}</div><dl class="kv"><dt>Ekip ayrıldı</dt><dd>${x.left}</dd><dt>Otomatik çağrı</dt><dd>${x.calls}</dd><dt>Sonraki çağrı</dt><dd>${x.resp?'—':wfmt(wt+15)}</dd></dl><p class="sub" style="margin:8px 0 0">${x.resp?'Üç zayıf ama düzenli vuruş. Kişi canlı ve bilinçli. Ekip yönlendirildi.':esc(x.note)}</p></div>`).join('')}
function wtick(){wt+=15;let hit=null;for(const x of SITES){if(x.resp)continue;x.calls++;if(x.id==='C'&&wt>=45){x.resp=true;hit=x}}
 if(hit){$('#walert').className='alert on';$('#walert').innerHTML=`<b>Nöbetçi alarmı ${wfmt(wt)}:</b> Enkaz ${hit.id}, ekibin ses gelmediği için ayrıldığı yerden ${hit.calls}. çağrıya üç zayıf vuruşla cevap verdi. Kişi muhtemelen bilincini yeni kazandı. En yakın ekip yönlendirildi.`;
  if(!DET.some(d=>d.watch))DET.push({n:'Enkaz C: zayıf vuruş',c:.78,why:'nöbetçi moddaki çağrıya 3 vuruşla cevap verdi',w:2.8,ok:true,watch:true});renderPrio()}
 wrender()}
$('#wtick').addEventListener('click',wtick);$('#wreset').addEventListener('click',wreset);

/* ---------- tabs ---------- */
function show(v){document.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-selected',b.dataset.v===v));document.querySelectorAll('.view').forEach(s=>s.classList.toggle('on',s.id==='v-'+v))}
document.querySelector('nav').addEventListener('click',e=>{const b=e.target.closest('button');if(b){show(b.dataset.v);try{history.replaceState(null,'','#'+b.dataset.v)}catch(_){}}});

/* ---------- scenario ---------- */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const cap=(t,s)=>{const c=$('#cap');c.innerHTML=esc(t)+(s?`<small>${esc(s)}</small>`:'');c.classList.add('on')};
let playing=false;
async function wipe(){const R=document.querySelector('.res');R.style.transition='opacity .5s';R.style.opacity=0;for(let r=0;r<=1.001;r+=.05){draw($('#cOut'),cur.out,r);await wait(60)}R.style.opacity=1}
async function scenario(){
 if(playing)return;playing=true;$('#playBtn').disabled=true;scrollTo(0,0);show('lis');
 S={src:'child',noi:'exc',snr:-8};render(0);document.querySelector('.res').style.opacity=0;
 $('#sync').value=1;cap('Deprem sahası. Ekskavatör çalışıyor.','Enkazın etrafına 4 taşınabilir sensör yerleştirildi.');await wait(3800);
 cap('Sensörün duyduğu: makine gürültüsü her şeyi bastırıyor.','Ses, gürültünün 8 dB altında. İnsan kulağı ayırt edemez.');await wait(4200);
 cap('Yapay zekâ gürültüyü ayıklıyor. Makineyi durdurmaya gerek yok.','');await wipe();await wait(1600);
 document.querySelector('.res').scrollIntoView({behavior:'smooth',block:'center'});cap('Altta bir ses var: insan sesi, büyük olasılıkla çocuk.','Sınıflandırma güven skoruyla birlikte ekibe gider.');await wait(4600);
 scrollTo({top:0,behavior:'smooth'});S={src:'sos',noi:'gen',snr:-6};render(0);document.querySelector('.res').style.opacity=0;cap('Başka bir noktada vurma sesi. Jeneratör çalışıyor.','');await wait(2400);await wipe();
 $('#rhy').scrollIntoView({behavior:'smooth',block:'center'});cap('Vuruşların ritmi çözümleniyor: 3 kısa, 3 uzun, 3 kısa.','SOS ritmi. Kişi bilinçli ve yardım istiyor. Bu ayrım projeye özgü.');await wait(5200);
 document.getElementById('call').scrollIntoView({behavior:'smooth',block:'center'});cap('Sistem enkaza sesleniyor: “Beni duyuyorsan üç kez vur.”','Çağrı-cevap doğrulaması: pasif dinlemeden kurtarılan kişiyle iletişime.');$('#callOut').innerHTML='<p class="callv">Çağrı gönderildi, dinleniyor…</p>';await wait(2600);renderCall(callResponse());cap('Cevap geldi: üç düzenli vuruş. Kişi canlı ve bilinçli.','Yanlış alarm neredeyse sıfır. Öncelik listesinde en üste çıkar.');await wait(5000);
 scrollTo({top:0,behavior:'smooth'});show('loc');suggestion=null;$('#sync').value=1.6;resetMap();
 cap('Ses dört düğüme farklı anlarda ulaşıyor.','Varış zamanı farklarından kaynağın konumu hesaplanıyor.');await wait(4200);
 cap('Mavi bulut belirsizlik bölgesi. Turuncu iğne tahmin.','Saat farkı ve enkaz içi yayılım belirsizliği büyütüyor.');await wait(4200);
 suggest();renderMap();cap('Sistem bir sonraki düğümün nereye konacağını öneriyor.','Belirsizliği en çok küçültecek nokta hesaplandı.');await wait(4600);
 addNode();cap('Düğüm yerleştirildi: arama alanı daraldı.','Ekip doğrudan bu noktadan kazmaya başlayabilir.');await wait(4600);
 scrollTo({top:0,behavior:'smooth'});show('wat');wreset();cap('Ses gelmeyen enkazlar ne olacak? Ekip ayrılınca YANKI nöbette kalır.','Bayılan ya da sesi kısılan biri sonradan kendine gelebilir.');await wait(4600);
 wtick();cap('Her 15 dakikada bir otomatik çağrı: “Duyuyorsan üç kez vur.”','');await wait(2400);wtick();await wait(2000);wtick();cap('Nöbetçi alarmı: Enkaz C cevap verdi.','Ekibin ses gelmediği için ayrıldığı enkazda biri hayatta. Ekip geri yönlendirildi.');await wait(5200);
 show('loc');document.querySelector('#v-loc .panel').scrollIntoView({behavior:'smooth',block:'center'});cap('Tespitler önceliğe göre sıralanır: çağrıya cevap verenler en üstte.','Son kararı her zaman kurtarma ekibi verir.');await wait(5200);
 scrollTo({top:0,behavior:'smooth'});cap('Geri satın alamadığımız tek şey zaman. YANKI: makineler durmadan dinle, bul, önceliklendir.','AI-TECH-427-3');await wait(4200);
 $('#cap').classList.remove('on');$('#playBtn').disabled=false;playing=false}
$('#playBtn').addEventListener('click',scenario);
$('#callBtn').addEventListener('click',()=>{$('#callOut').innerHTML='<p class="callv">Çağrı gönderildi, dinleniyor…</p>';setTimeout(()=>renderCall(callResponse()),400)});

window.__t={S,lead:()=>leadStats(cur.mix),render:(o)=>{Object.assign(S,o);return render()},dbg:()=>{const a=cur.a;return{f0:a.f0,svr:a.svr,on:a.on.length,act:a.act,P:a.P,rh:a.rh&&a.rh.kind}}};
render();resetMap();suggest();renderMap();wreset();
const h=location.hash.slice(1);if(h==='loc')show('loc');if(h==='wat')show('wat');if(h==='play')setTimeout(scenario,600);
}
