// THROWAWAY feasibility spike: 32 hosts, 4 leaves, 8 spines, packet level. Times in ns, sizes in bytes.
export const N=32,LEAVES=4,SPINES=8,HPL=8,PKT=4150,HDR=64,LAT=1000,RATE=12.5,CAP=120350,ELO=24900,EHI=99600;
const BASE=9348.48,TGT=BASE*.75,RTO=72768,MAXW=175284;
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const hash=(a,b,c)=>{let h=Math.imul(a+1,0x9E3779B1)^Math.imul(b+1,0x85EBCA77)^Math.imul(c+1,0xC2B2AE3D);h^=h>>>15;h=Math.imul(h,0x2C1B3C6D);h^=h>>>12;h=Math.imul(h,0x297A2D39);h^=h>>>15;return h>>>0};
class Heap{constructor(){this.t=[];this.f=[];this.a=[];this.s=[];this.n=0;this.q=0}
 less(i,j){return this.t[i]<this.t[j]||(this.t[i]===this.t[j]&&this.s[i]<this.s[j])}
 sw(i,j){for(const k of[this.t,this.f,this.a,this.s]){const x=k[i];k[i]=k[j];k[j]=x}}
 push(t,f,a){let i=this.n++;this.t[i]=t;this.f[i]=f;this.a[i]=a;this.s[i]=this.q++;while(i){const p=(i-1)>>1;if(!this.less(i,p))break;this.sw(i,p);i=p}}
 pop(){const r=[this.t[0],this.f[0],this.a[0]];this.n--;if(this.n){this.sw(0,this.n)}this.t.length=this.f.length=this.a.length=this.s.length=this.n;let i=0;for(;;){let l=2*i+1,m=i;if(l<this.n&&this.less(l,m))m=l;if(l+1<this.n&&this.less(l+1,m))m=l+1;if(m===i)break;this.sw(i,m);i=m}return r}}
export function simulate({evenCards=false,flows,lb='reps',cc='nscc',slow={},fail=null,seed=1,paths=256,noQA=false,noTrimCut=false,freeze=true,log=false,tmax=4e7,bundle=0,thawAfter=1e7}){
 const R=rng(seed*7919),H=new Heap();let now=0,events=0;const at=(d,f,a)=>H.push(now+d,f,a);
 const st={sent:0,rtx:0,trims:0,lost:0,marks:0,acks:0,early:flows.map(()=>[0,0])};const LOG=log?[]:null,SEG=log?[]:null,QL=log?[]:null;
 const Q=[];const mk=(name,ratio=1,spine=-1,leaf=-1)=>{const q={id:Q.length,name,rate:RATE*ratio,cap:CAP*ratio,lo:ELO*ratio,hi:EHI*ratio,L:[],Hq:[],lh:0,hh:0,b:0,busy:0,spine,leaf,cur:null};Q.push(q);return q};
 const up=[],dn=[],hd=[];for(let l=0;l<LEAVES;l++){up[l]=[];dn[l]=[];for(let s=0;s<SPINES;s++){up[l][s]=mk(`L${l}S${s}`,slow[s]??1,s,l);dn[l][s]=mk(`S${s}L${l}`,slow[s]??1,s,l)}}for(let h=0;h<N;h++)hd[h]=mk(`H${h}`);
 const dead=q=>fail&&q.spine===fail.spine&&(fail.leaf===undefined||q.leaf===fail.leaf)&&now>=fail.from&&now<fail.to;
 function serve(q){let p;if(q.hh<q.Hq.length){p=q.Hq[q.hh++];q.cur=[p,1];if(q.hh>4096){q.Hq.splice(0,q.hh);q.hh=0}}else if(q.lh<q.L.length){p=q.L[q.lh++];q.cur=[p,0];if(q.lh>4096){q.L.splice(0,q.lh);q.lh=0}}else{q.busy=0;return}q.busy=1;at(p.sz/q.rate,done,q)}
 function done(q){const[p,hi]=q.cur;if(!hi){q.b-=p.sz;if(q.b>q.hi||(q.b>q.lo&&R()<(q.b-q.lo)/(q.hi-q.lo)))p.ecn=1}if(dead(q)){st.lost++}else{if(SEG){SEG.push(now,q.id,p.f.id,p.trim?2:p.ecn);QL.push(now,q.id,q.b)}at(LAT,arrive,p)}serve(q)}
 function trim(p){p.trim=1;p.sz=HDR;st.trims++}
 function enq(q,p){if(dead(q)){st.lost++;return}if(!p.trim){if(q.b+p.sz<=q.cap||R()<.5){if(q.b+p.sz>q.cap){const v=q.L.pop();q.b-=v.sz;trim(v);q.Hq.push(v)}q.L.push(p);q.b+=p.sz}else{trim(p);q.Hq.push(p)}}else q.Hq.push(p);if(QL)QL.push(now,q.id,q.b);if(!q.busy)serve(q)}
 function arrive(p){const f=p.f;p.hop++;const sl=f.src/HPL|0,dl=f.dst/HPL|0;
  if(sl===dl){if(p.hop===1)enq(hd[f.dst],p);else recv(p);return}
  if(p.hop===1){p.sp=evenCards?deal(f.id*131+seed,p.ev):hash(f.id*131+seed,p.ev,7)%SPINES;enq(up[sl][p.sp],p)}else if(p.hop===2)enq(dn[dl][p.sp],p);else if(p.hop===3)enq(hd[f.dst],p);else recv(p)}
 function recv(p){const f=p.f;if(!p.trim&&bundle){f.rx??=new Set();f.wait??=[];const dup=f.rx.has(p.q);if(!dup){f.rx.add(p.q);f.held=(f.held||0)+4096}f.wait.push(p);if(!p.ecn&&!p.ar&&!dup&&f.held<bundle&&f.rx.size<f.n)return;p.with=f.wait;f.wait=[];f.held=0}
  at((p.f.local?2:4)*(LAT+HDR/RATE),p.trim?nack:ack,p)}
 const F=flows.map((x,i)=>{const n=Math.ceil(x.size/4096);return{...x,id:i,n,next:0,rtxq:[],acked:new Uint8Array(n),done:0,inf:0,cwnd:MAXW,avg:0,nic:0,out:new Map(),local:(x.src/HPL|0)===(x.dst/HPL|0),fin:0,ev0:R()*65536|0,buf:Array.from({length:8},()=>({v:0,ok:0})),head:0,cnt:0,fresh:0,frozen:0,thaw:0,exp:0,fh:0,inc:0,rec:0,ign:0,toign:0,ach:0,qaend:0,tqa:0,fi:0,incm:0,ld:0,la:0,log:[]}});
 const reps={add(f,ev){const b=f.buf[f.head];if(!b.ok)f.fresh++;b.v=ev;b.ok=1;f.head=(f.head+1)%8;f.cnt=Math.min(8,f.cnt+1)},
  next(f){if(f.exp>0){f.exp--;return R()*paths|0}if(f.frozen){if(!f.cnt)return R()*paths|0;const b=f.buf[f.fh++%f.cnt];if(b.ok){b.ok=0;f.fresh--}return b.v}if(!f.fresh)return R()*paths|0;let i=(f.head-f.fresh+8)%8;for(let k=0;k<8&&!f.buf[i].ok;k++)i=(i+1)%8;f.buf[i].ok=0;f.fresh--;return f.buf[i].v},
  fb(f,ev,k){if(k==='to'&&freeze&&!f.frozen&&f.exp===0){f.frozen=1;f.thaw=now+thawAfter}if(f.frozen&&now>f.thaw){f.frozen=0;f.cnt=f.fresh=0;f.buf.forEach(b=>b.ok=0);f.exp=16}if(k==='ok')reps.add(f,ev)}};
 function send(f){if(f.nic||f.fin)return;if(f.inf+PKT>f.cwnd)return;let q,r=0;while(f.rtxq.length){q=f.rtxq.shift();if(!f.acked[q]){r=1;break}q=undefined}if(q===undefined){if(f.next>=f.n)return;q=f.next++}
  if(lb==='rehash'&&now-(f.rt||0)>BASE*2){if(f.rn>4&&f.rm/f.rn>.5)f.ev0=R()*65536|0;f.rt=now;f.rn=f.rm=0}const ev=lb==='ecmp'||lb==='rehash'?f.ev0:lb==='spray'?R()*paths|0:reps.next(f);const ar=r||f.next>=f.n||f.inf+2*PKT>f.cwnd;const p={f,q,ev,ar,sz:PKT,ecn:0,trim:0,hop:0,sp:-1,t:now};f.inf+=PKT;f.out.set(q,p);r?st.rtx++:st.sent++;f.nic=1;at(PKT/RATE,nicdone,p)}
 function nicdone(p){p.f.nic=0;if(SEG)SEG.push(now,-1-p.f.src,p.f.id,0);at(LAT,arrive,p);send(p.f)}
 function clamp(f){f.cwnd=Math.min(MAXW,Math.max(PKT,f.cwnd))}
 function delay(f,d,skip){const x=(!skip&&d>TGT)?BASE*.25:d;f.avg+=.0125*(x-f.avg)}
 function qa(f,loss,skip,d){if(noQA)return false;let r=false;if(f.ign<f.toign&&skip)r=true;else if(now>f.qaend){if(f.qaend!==0&&(f.tqa||loss||d>4*TGT)&&f.ach<MAXW/8){f.cwnd=Math.max(f.ach,PKT);f.toign=f.inf;f.ign=0;f.tqa=0;r=true}f.ach=0;f.qaend=now+BASE+TGT}if(r){f.inc=0;f.rec=0}return r}
 const SA=116856/150000,SB=TGT/12000,AL=4*4086*SA*SB/TGT,FI=5*4086*SA,FS=.25*SA,ETA=.15*4086*SA;
 function ack(p){const f=p.f;if(f.fin)return;let got=0;for(const x of p.with||[p]){if(f.out.get(x.q)===x){f.out.delete(x.q);f.inf-=PKT}if(!f.acked[x.q]){f.acked[x.q]=1;f.done++;got++}}st.acks++;f.rn=(f.rn||0)+1;f.rm=(f.rm||0)+p.ecn;st.marks+=p.ecn;if(now<80000){st.early[f.id][0]++;st.early[f.id][1]+=p.ecn}
  reps.fb(f,p.ev,p.ecn?'ecn':'ok');
  if(cc==='nscc'){const d=Math.max(0,now-p.t-(f.local?BASE*.5:BASE)),nb=PKT*Math.max(1,got);delay(f,d,p.ecn);f.ach+=nb;f.rec+=nb;f.ign+=nb;
   if(!qa(f,false,p.ecn,d)){if(!p.ecn&&d>=TGT)f.inc+=FI*nb;else if(!p.ecn){let fast=false;if(d<1000){f.fi+=nb;if(f.fi>f.cwnd||f.incm){f.cwnd+=nb*FS;f.incm=1;fast=true}}else f.fi=0;if(!fast){f.incm=0;f.inc+=AL*nb*(TGT-d)}}else if(d>=TGT){f.incm=0;f.fi=0;if(f.avg>TGT&&now-f.ld>BASE){f.cwnd*=Math.max(.5,1-.8*(f.avg-TGT)/f.avg);f.ld=now}}
    clamp(f);if(f.rec>8*PKT||now-f.la>BASE){f.cwnd+=f.inc/f.cwnd;if(now-f.la>=BASE){f.cwnd+=ETA;f.la=now}f.inc=0;f.rec=0}clamp(f)}}
  if(LOG)LOG.push(now,f.id,p.ev,p.sp,p.ecn,Math.max(0,now-p.t-(f.local?BASE*.5:BASE))/1000);
  if(f.done===f.n){f.fin=now;left--}else send(f)}
 function nack(p){const f=p.f;if(f.fin)return;f.rn=(f.rn||0)+1;f.rm=(f.rm||0)+1;if(f.out.get(p.q)===p){f.out.delete(p.q);f.inf-=PKT;f.rtxq.push(p.q)}reps.fb(f,p.ev,'nack');
  if(cc==='nscc'){f.ign+=PKT;delay(f,BASE,1);f.tqa=1;if(!qa(f,true,1,0)&&!noTrimCut)f.cwnd-=PKT;clamp(f)}if(LOG)LOG.push(now,f.id,p.ev,p.sp,2,0);send(f)}
 function rto(f){if(f.fin)return;let hit=0;for(const[q,p]of f.out)if(now-p.t>=RTO){f.out.delete(q);f.inf-=PKT;f.rtxq.push(q);reps.fb(f,p.ev,'to');hit++;if(cc==='nscc'){f.cwnd-=PKT;clamp(f)}}else break;st.timeouts=(st.timeouts||0)+hit;at(RTO/8,rto,f);send(f)}
 let left=F.length;for(const f of F){at(0,send,f);at(RTO,rto,f)}
 while(left&&H.n){const e=H.pop();now=e[0];if(now>tmax)break;events++;e[1](e[2])}
 return{us:Math.max(...F.map(f=>f.fin||Infinity))/1000,events,st,LOG,fin:F.map(f=>f.fin/1000),sp:F.map(f=>hash(f.id*131+seed,f.ev0,7)%SPINES),SEG,QL,queues:Q.map(q=>[q.name,q.spine,q.leaf]),resend:st.rtx/st.sent,heard:st.early.filter(e=>e[0]>=5&&e[1]/e[0]>.5).length/st.early.filter(e=>e[0]>=5).length}}

// evenCards: each sender's cards are dealt evenly over the roads, in a shuffled order. Only for the 16-card wall (see docs/stage-6-review.md).
const deals=new Map();function deal(who,ev){let d=deals.get(who);if(!d){d=[...Array(8).keys()];for(let i=7;i>0;i--){const j=hash(who,i,99)%(i+1);[d[i],d[j]]=[d[j],d[i]]}deals.set(who,d)}return d[ev%8]}
