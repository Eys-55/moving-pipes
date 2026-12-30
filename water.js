// The water. Every pipe is cut into M slices. A slice holds some water (A, square metres of cross-section) and
// passes it to its neighbour (Q, cubic metres a second) when its surface sits higher. That is the whole trick:
// sags, back-falls, surges and overflows all come out of it. No scripted behaviour.
const N=128,g=9.81,n2=.011**2;
const yT=new Float32Array(N+1),wT=new Float32Array(N+1),rT=new Float32Array(N+1);// by fullness a: depth/D, surface width/D, (hydraulic radius/D)^(4/3)
{const area=h=>{const t=2*Math.acos(1-2*h);return(t-Math.sin(t))/(2*Math.PI)};for(let i=0;i<=N;i++){let lo=0,hi=1;for(let k=0;k<30;k++){const m=(lo+hi)/2;area(m)<i/N?lo=m:hi=m}const h=(lo+hi)/2,t=2*Math.acos(1-2*h);yT[i]=h;wT[i]=Math.max(.12,Math.sin(t/2));rT[i]=Math.max(.004,(t-Math.sin(t))/(4*Math.max(t,.05)))**(4/3)}}
const L=(T,a)=>{a=Math.min(1,Math.max(0,a))*N;const i=Math.min(N-1,a|0);return T[i]+(T[i+1]-T[i])*(a-i)};
export class Run{
 constructor(M,D){Object.assign(this,{M,D,Af:Math.PI*D*D/4,A:new Float64Array(M),Q:new Float64Array(M+1),q:new Float64Array(M+1),z:new Float64Array(M),y:new Float64Array(M),dx:.1,src:0,spill:0,out:0,to:null,at:0})}
 // new shape: z is the inside bottom of each slice, len the pipe's length. Stretching a pipe thins the water in it
 shape(len){const d=len/this.M,k=this.dx/d;if(Math.abs(k-1)>1e-9){for(let i=0;i<this.M;i++)this.A[i]*=k;this.dx=d}}
 depth(){const{M,A,y,D,Af}=this,slot=.12*D;for(let i=0;i<M;i++){const a=A[i]/Af;y[i]=a<=1?D*L(yT,a):D+(A[i]-Af)/slot}}
 flow(dt){const{M,A,Q,q,z,y,D,Af,dx}=this,D43=D**(4/3);
  for(let i=1;i<M;i++){const s=z[i-1]+y[i-1]-z[i]-y[i],a=s>0?A[i-1]:A[i];if(a<1e-7){q[i]=0;continue}
   // momentum carried along by the water itself, taken from the side it comes from
   const F=k=>{const w=Q[k]>0?A[k-1]:A[k];return k<1||k>=M||w<2e-5?0:Q[k]*Q[k]/w},adv=Q[i]>0?F(i)-F(i-1):F(i+1)-F(i);
   const f=Q[i]*.94+.03*(Q[i-1]+Q[i+1])-dt/dx*adv,v=(f+g*a*dt*s/dx)/(1+g*dt*n2*Math.abs(f)/(a*D43*L(rT,a/Af))),c=.45*(v>0?A[i-1]:A[i])*dx/dt;q[i]=v>c?c:v<-c?-c:v}
  q[0]=0;const e=M-1,a=A[e],T=D*L(wT,a/Af),crit=a*Math.sqrt(g*a/T),cap=.45*a*dx/dt;
  if(!this.to)q[M]=Math.min(cap,Math.max(crit,q[e]));
  else{const m=this.to,j=this.at,up=m.z[j]+m.y[j],me=z[e]+y[e];if(up<z[e]+.6*y[e])q[M]=Math.min(cap,Math.max(crit,q[e]));
   else{const s=me-up,b=s>0?a:Math.min(Af,m.A[j]);const f=Q[M]*.9+.1*Q[e];let v=b<1e-7?0:(f+g*b*dt*s/dx)/(1+g*dt*n2*Math.abs(f)/(b*D43*L(rT,b/Af)));const cm=.2*m.A[j]*m.dx/dt;q[M]=Math.max(-cm,Math.min(cap,v))}}
  Q.set(q)}
 move(dt,floor){const{M,A,Q,dx,z,D,Af}=this,k=dt/dx;for(let i=0;i<M;i++)A[i]=Math.max(0,A[i]+k*(Q[i]-Q[i+1]));A[0]+=k*this.src;if(this.to)this.to.A[this.at]+=dt*Q[M]/this.to.dx;this.out=Q[M];
  const top=floor-z[0];if(top>D){const lim=Af+(top-D)*.12*D;if(A[0]>lim){this.spill+=(A[0]-lim)*dx;A[0]=lim}}}
 speed(i){const a=(this.A[i]);return a<2e-5?0:(this.Q[i]+this.Q[i+1])/2/a}
 volume(){let v=0;for(const a of this.A)v+=a*this.dx;return v}
}
export function flowAll(runs,dt,floor=0,steps=8){const h=dt/steps;for(let s=0;s<steps;s++){for(const r of runs)r.depth();for(const r of runs)r.flow(h);for(const r of runs)r.move(h,floor)}for(const r of runs)r.depth()}
