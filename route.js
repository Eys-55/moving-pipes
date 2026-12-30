// Turns a handful of points into a drain a plumber could build: straight runs and 45 degree bends only.
const TAU=Math.PI*2,turn=(a,b)=>{let d=Math.abs(a-b)%TAU;return d>Math.PI?TAU-d:d},bend=t=>{const k=t/(Math.PI/4);return .22*k*k+(k>2.2?4:0)};
const EPS=.02;
// each leg is either straight-then-diagonal (0) or diagonal-then-straight (1)
function leg(a,b,o){const dx=b[0]-a[0],dz=b[1]-a[1],X=Math.abs(dx),Z=Math.abs(dz);if(X<EPS||Z<EPS||Math.abs(X-Z)<EPS)return null;const m=Math.min(X,Z),sx=Math.sign(dx)*m,sz=Math.sign(dz)*m;return o?[a[0]+sx,a[1]+sz]:[b[0]-sx,b[1]-sz]}
export function route(pts,endDir,was=[]){
 let best=[{c:0,o:[],d:null,path:[pts[0]],mark:[0]}];
 for(let i=1;i<pts.length;i++){const next=[];for(let o=0;o<2;o++){const m=leg(pts[i-1],pts[i],o);if(!m&&o)continue;let win=null;
   for(const s of best){const seq=m?[m,pts[i]]:[pts[i]];let c=s.c,d=s.d,p=pts[i-1];for(const q of seq){const l=Math.hypot(q[0]-p[0],q[1]-p[1]);if(l<1e-6)continue;const a=Math.atan2(q[1]-p[1],q[0]-p[0]);if(d!==null)c+=bend(turn(a,d));c+=l;d=a;p=q}
    if(m&&was[i-1]!==undefined&&was[i-1]!==o)c+=.12;if(!win||c<win.c)win={c,o:[...s.o,o],d,path:[...s.path,...seq],mark:[...s.mark,s.path.length+seq.length-1]}}
   next.push(win)}best=next}
 if(endDir!=null)for(const s of best)if(s.d!==null)s.c+=bend(turn(s.d,endDir));
 return best.reduce((a,b)=>b.c<a.c?b:a)}
// rounds the corners and spreads n+1 points evenly along the result. Returns points, length, and where the marks and bends ended up
export function smooth(path,mark,r,n){const d=[],at=[],fit=[];const put=(x,z)=>{const l=d.at(-1);if(!l||Math.hypot(x-l[0],z-l[1])>1e-5)d.push([x,z])};
 path.forEach((p,i)=>{const a=path[i-1],b=path[i+1];if(!a||!b){put(...p);at.push(d.length-1);return}const l1=Math.hypot(a[0]-p[0],a[1]-p[1]),l2=Math.hypot(b[0]-p[0],b[1]-p[1]);if(l1<1e-6||l2<1e-6){at.push(Math.max(0,d.length-1));return}
  const u=[(a[0]-p[0])/l1,(a[1]-p[1])/l1],v=[(b[0]-p[0])/l2,(b[1]-p[1])/l2],ang=Math.PI-Math.acos(Math.max(-1,Math.min(1,u[0]*v[0]+u[1]*v[1])));if(ang<.08){put(...p);at.push(d.length-1);return}
  const f=Math.min(r*Math.max(.7,ang/.785),l1*.48,l2*.48);const s=d.length;for(let j=0;j<=8;j++){const q=j/8,w=1-q;put(p[0]+(u[0]*w*w+v[0]*q*q)*f,p[1]+(u[1]*w*w+v[1]*q*q)*f);if(j===4)at.push(d.length-1)}fit.push(s,d.length-1)});
 const S=[0];for(let i=1;i<d.length;i++)S.push(S[i-1]+Math.hypot(d[i][0]-d[i-1][0],d[i][1]-d[i-1][1]));const len=S.at(-1)||1e-6,out=new Float64Array((n+1)*2);let k=1;
 for(let i=0;i<=n;i++){const s=len*i/n;while(k<S.length-1&&S[k]<s)k++;const f=Math.min(1,Math.max(0,(s-S[k-1])/Math.max(1e-9,S[k]-S[k-1])));out[i*2]=d[k-1][0]+(d[k][0]-d[k-1][0])*f;out[i*2+1]=d[k-1][1]+(d[k][1]-d[k-1][1])*f}
 return{p:out,len,marks:mark.map(m=>S[at[m]]),bends:fit.map(i=>S[i])}}
