import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {Run,flowAll} from './water.js';
import {route,smooth} from './route.js';
import {sound} from './sound.js';
const $=i=>document.getElementById(i),stage=$('stage'),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),mix=(a,b,k)=>a+(b-a)*k,cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},snap=(v,g=.2)=>Math.round(v/g)*g;
const FILM=location.hash==='#film',CALM=matchMedia('(prefers-reduced-motion:reduce)').matches;
const R=new T.WebGLRenderer({antialias:true,alpha:true,preserveDrawingBuffer:FILM});R.setPixelRatio(FILM?devicePixelRatio:Math.min(2,devicePixelRatio));R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=1.02;stage.prepend(R.domElement);
const S=new T.Scene(),W=new T.Group(),OFF=V(-4.7,0,-3.2);W.position.copy(OFF);S.add(W);S.environment=new T.PMREMGenerator(R).fromScene(new RoomEnvironment(),.04).texture;S.environmentIntensity=.55;
const sun=new T.DirectionalLight('#fff3dc',2.6);sun.position.set(-7,13,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-9,right:9,top:8,bottom:-8,near:1,far:36});sun.shadow.bias=-.0004;sun.shadow.normalBias=.03;S.add(sun,new T.HemisphereLight('#cfe0ff','#b86a44',.6));
const cam=new T.PerspectiveCamera(30,1,.1,200);
// ---- small building helpers
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,roughness:.75,...o}),m={wall:M('#f4f3ef'),cap:M('#c9d6f5'),white:M('#ffffff',{roughness:.18}),wood:M('#c98d55',{roughness:.6}),dark:M('#23305e',{roughness:.5}),chrome:M('#e8ecf4',{metalness:1,roughness:.16}),cloth:M('#3d6ff0',{roughness:.95}),linen:M('#f7efe2',{roughness:.95}),sun:M('#ffcf33',{roughness:.7}),leaf:M('#3f8a4c',{roughness:.9}),pot:M('#d9653b')};
const add=(p,g,mt,x,y,z,sh=1)=>{const o=new T.Mesh(g,mt);o.position.set(x,y,z);o.castShadow=!!sh;o.receiveShadow=true;p.add(o);return o},box=(p,w,h,d,mt,x,y,z,r=0)=>add(p,r?new RoundedBoxGeometry(w,h,d,3,r):new T.BoxGeometry(w,h,d),mt,x,y+h/2,z),cyl=(p,r,h,mt,x,y,z,r2=r)=>add(p,new T.CylinderGeometry(r2,r,h,28),mt,x,y+h/2,z),lathe=(p,a,mt,x,y,z)=>add(p,new T.LatheGeometry(a.map(q=>new T.Vector2(...q)),40),mt,x,y,z);
// ---- the plot: x 0 to 10, z 0 to 6.4. The sewer runs past on the left
const LX=10,LZ=6.4,OUT=[-1.2,3.2],YO=-.74,G=1/60,SX=-1.75,SY=-1.38,FLOOR=-.14;
{const c=document.createElement('canvas');c.width=512;c.height=256;const g=c.getContext('2d'),gr=g.createLinearGradient(0,0,0,256);gr.addColorStop(0,'#c8663a');gr.addColorStop(.35,'#b4502c');gr.addColorStop(1,'#7e331c');g.fillStyle=gr;g.fillRect(0,0,512,256);let r=7;const rn=()=>(r=(r*16807)%2147483647)/2147483647;for(let i=0;i<420;i++){g.globalAlpha=.10+.16*rn();g.fillStyle=rn()>.5?'#e58f62':'#5f2412';g.beginPath();g.ellipse(rn()*512,rn()*256,1+rn()*5,1+rn()*2.5,0,0,7);g.fill()}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
const X0=-2.7,X1=LX+.9,Z0=-.8,Z1=LZ+.8,B=-1.75,e=new T.Mesh(new T.BoxGeometry(X1-X0,-B-.1,Z1-Z0),['#fff','#fff','#fff','#c9a89a','#fff','#fff'].map(c=>new T.MeshStandardMaterial({map:t,color:c,roughness:1,side:T.BackSide})));e.add(new T.LineSegments(new T.EdgesGeometry(e.geometry),new T.LineBasicMaterial({color:'#ffb593'})));e.position.set((X0+X1)/2,(B-.1)/2,(Z0+Z1)/2);W.add(e);
const sh=new T.Shape([[X0,Z0],[X1,Z0],[X1,Z1],[X0,Z1]].map(a=>new T.Vector2(...a)));sh.holes.push(new T.Path([[-.1,-.1],[-.1,LZ+.1],[LX+.1,LZ+.1],[LX+.1,-.1]].map(a=>new T.Vector2(...a))),new T.Path([[-2.3,-.3],[-2.3,LZ+.3],[-.65,LZ+.3],[-.65,-.3]].map(a=>new T.Vector2(...a))));
const lawn=new T.Mesh(new T.ExtrudeGeometry(sh,{depth:.08,bevelEnabled:false}),M('#5fae54',{roughness:1}));lawn.rotation.x=Math.PI/2;lawn.position.y=-.06;lawn.receiveShadow=true;W.add(lawn)}
// see-through slab with a thin tile grid, so you always see the drains
{const f=(x,z,w,d,c,o,y)=>{const q=add(W,new T.BoxGeometry(w,.02,d),new T.MeshStandardMaterial({color:c,transparent:true,opacity:o,roughness:.6,depthWrite:false}),x,y,z,0);q.receiveShadow=true;q.renderOrder=8;return q};f(LX/2,LZ/2,LX,LZ,'#ffffff',.13,FLOOR);f(LX/2,LZ/2,LX,LZ,'#ffffff',.05,-.01);f(1.6,2,3.1,4,'#ffc27a',.30,.002);
const pts=[];for(let x=0;x<=LX+.01;x+=.8)pts.push(x,0,0,x,0,LZ);for(let z=0;z<=LZ+.01;z+=.8)pts.push(0,0,z,LX,0,z);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));const l=new T.LineSegments(g,new T.LineBasicMaterial({color:'#fff',transparent:true,opacity:.16}));l.renderOrder=8;W.add(l)}
const wall=(w,d,x,z,h=.42)=>{box(W,w,h,d,m.wall,x,0,z);box(W,w+.004,.02,d+.004,m.cap,x,h,z)};
wall(LX+.2,.1,LX/2,-.05);wall(.1,LZ,-.05,LZ/2);wall(.1,LZ,LX+.05,LZ/2);wall(2.2,.1,1.1,LZ+.05);wall(6.4,.1,6.8,LZ+.05);wall(.08,2.6,3.2,1.3);wall(.08,2.0,6.9,5.4);
// furniture shrinks out of the way when a fixture comes close
const items=[],item=(x,z,r,f)=>{const g=new T.Group();g.position.set(x,0,z);W.add(g);f(g);items.push({g,x,z,r,s:1})};
item(8.5,5.1,1.35,g=>{box(g,1.5,.26,1.9,m.wood,0,.06,0,.04);box(g,1.44,.2,1.84,m.linen,0,.3,0,.08);box(g,1.5,.1,1.15,m.cloth,0,.45,.36,.05);for(const x of[-.36,.36])box(g,.6,.13,.36,m.white,x,.48,-.68,.06)});
item(5.1,5.4,1.15,g=>{box(g,1.9,.36,.8,m.cloth,0,0,0,.08);box(g,1.9,.42,.2,m.cloth,0,.32,.36,.08);box(g,.9,.05,.5,m.wood,0,.3,-1,.02);cyl(g,.05,.3,m.dark,0,0,-1)});
item(9.3,3.4,.6,g=>{cyl(g,.16,.3,m.pot,0,0,0,.2);for(let i=0;i<9;i++){const l=add(g,new T.SphereGeometry(.17,12,8),m.leaf,Math.cos(i*2.4)*.16,.5+i*.06,Math.sin(i*2.4)*.16);l.scale.set(.6,1.5,.6);l.rotation.z=Math.cos(i*2.4)*-.5}});
item(1.9,5,.95,g=>{box(g,1.2,.05,.8,m.wood,0,.62,0,.02);cyl(g,.05,.62,m.dark,0,0,0);for(const x of[-.85,.85])cyl(g,.17,.4,m.sun,x,0,0)});
item(.55,2.7,.7,g=>box(g,.62,1.2,.66,m.white,0,0,0,.03));
// ---- the four fixtures. Each one stands with its drain at 0,0
const glass=new T.MeshPhysicalMaterial({color:'#dff4ff',transparent:true,opacity:.28,roughness:.05,depthWrite:false}),tw=M('#38c3f5',{roughness:.2,emissive:'#0b5b86',emissiveIntensity:.4});
const curve=a=>{const c=new T.CurvePath();a=a.map(q=>V(...q));for(let i=0;i<a.length-1;i++){const p=i?a[i].clone().lerp(a[i+1],Math.min(.5,.09/a[i].distanceTo(a[i+1]))):a[0],q=i<a.length-2?a[i+1].clone().lerp(a[i],Math.min(.5,.09/a[i].distanceTo(a[i+1]))):a[i+1];c.add(new T.LineCurve3(p,q));if(i<a.length-2)c.add(new T.QuadraticBezierCurve3(q,a[i+1],a[i+1].clone().lerp(a[i+2],Math.min(.5,.09/a[i+1].distanceTo(a[i+2])))))}return c};
const trap=(g,top,u,r)=>{const o=add(g,new T.TubeGeometry(curve([[0,top,.34],[0,u,.34],[0,u,.14],[0,u+.17,.14],[0,u+.17,0]]),60,r,14),glass,0,0,0,0);o.renderOrder=6;add(g,new T.TubeGeometry(curve([[0,u+.13,.34],[0,u,.34],[0,u,.14],[0,u+.13,.14]]),40,r*.84,12),tw,0,0,0,0)};
const F={},fixture=(id,x,z,r,h,f)=>{const g=new T.Group();W.add(g);f(g);const hit=new T.Mesh(new T.BoxGeometry(r*2,h,r*2),new T.MeshBasicMaterial({visible:false}));hit.position.set(0,h/2,.1);hit.userData.id=id;g.add(hit);F[id]={id,g,hit,x0:x,z0:z,x,z,r,run:0,lift:0}};
fixture('toilet',5.6,1.2,.5,.95,g=>{box(g,.86,.03,1.0,m.white,0,0,.05,.012);const b=lathe(g,[[0,0],[.13,0],[.15,.05],[.14,.16],[.165,.28],[.21,.38],[.2,.41],[.15,.4],[.1,.3],[0,.24]],m.white,0,.03,.1);b.scale.z=1.32;const s=add(g,new T.TorusGeometry(.178,.03,12,40),m.white,0,.45,.1);s.rotation.x=Math.PI/2;s.scale.set(1,1.32,.7);const l=add(g,new T.CylinderGeometry(.2,.2,.03,40),m.white,0,.71,-.2);l.rotation.x=Math.PI/2-.12;l.scale.z=1.28;box(g,.42,.38,.19,m.white,0,.42,-.38,.04);box(g,.3,.42,.3,m.white,0,.03,-.26,.05);cyl(g,.035,.012,m.chrome,0,.8,-.38);const w=add(g,new T.CircleGeometry(.13,32),tw,0,.3,.1,0);w.rotation.x=-Math.PI/2;w.scale.y=1.3});
fixture('basin',4.6,.8,.48,1.0,g=>{for(const x of[-.36,.36])box(g,.04,.72,.04,m.dark,x,0,.42);for(const x of[-.36,.36])box(g,.04,.72,.04,m.dark,x,0,-.02);box(g,.86,.05,.56,m.wood,0,.72,.24,.01);lathe(g,[[0,0],[.13,0],[.2,.11],[.205,.13],[.185,.13],[.12,.03],[0,.025]],m.white,0,.77,.34).scale.z=.85;cyl(g,.016,.24,m.chrome,0,.77,.06);box(g,.026,.026,.17,m.chrome,0,1.0,.14);trap(g,.74,.16,.045)});
fixture('shower',6.6,2.8,.52,1.4,g=>{box(g,1.0,.04,1.0,m.white,0,0,.2,.012);cyl(g,.06,.008,m.chrome,0,.045,.34);const p=box(g,1.0,1.25,.015,glass,0,.04,.7);p.castShadow=false;const q=box(g,.015,1.25,1.0,glass,.5,.04,.2);q.castShadow=false;cyl(g,.014,1.35,m.chrome,-.42,.04,-.24);const a=cyl(g,.012,.42,m.chrome,-.22,1.17,-.06);a.rotation.z=Math.PI/2;a.rotation.y=-.7;cyl(g,.11,.025,m.chrome,0,1.34,.2);trap(g,.02,-.42,.05)});
fixture('sink',1.6,.8,.62,.95,g=>{box(g,1.7,.05,.62,m.wood,0,.82,.24,.01);box(g,.5,.8,.56,m.wall,-.58,0,.24,.02);box(g,.5,.8,.56,m.wall,.58,0,.24,.02);box(g,.5,.02,.38,m.chrome,0,.87,.28);box(g,.42,.012,.3,m.dark,0,.88,.28);cyl(g,.016,.3,m.chrome,0,.86,.02);box(g,.026,.026,.2,m.chrome,0,1.14,.11);trap(g,.82,.2,.05)});
// ---- drawing pipes: rings of points, rewritten every frame
const RAD=12,shell=()=>new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{r:{value:.1},t:{value:0},glow:{value:-9},c:{value:new T.Color('#f3fbff')},w:{value:new T.Color('#ffcf1f')}},vertexShader:'attribute vec3 off;attribute float s,bad;uniform float r;varying vec3 n,v;varying float b,q;void main(){b=bad;q=s;vec4 p=modelViewMatrix*vec4(position+off*r,1.);n=normalize(normalMatrix*off);v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',fragmentShader:'uniform vec3 c,w;uniform float t,glow;varying vec3 n,v;varying float b,q;void main(){float e=1.-abs(dot(normalize(n),normalize(v))),f=pow(e,1.7),h=pow(max(dot(normalize(n),normalize(vec3(-.35,.8,.5))),0.),22.),g=exp(-pow((q-glow)*2.2,2.)),st=smoothstep(.35,.65,.5+.5*sin(q*22.-t*5.));vec3 k=mix(c,w,b);float a=.20+.80*f+h*.6+b*(.10+.34*st)+g*.35;gl_FragColor=vec4(mix(k,vec3(1.),h*.8+g*.5),min(a,.96));\n#include <colorspace_fragment>\n}'});
const water=()=>new T.ShaderMaterial({side:T.DoubleSide,uniforms:{r:{value:.1},t:{value:0}},vertexShader:'attribute vec3 off,tan;attribute float s,lev,vel;uniform float r;varying float k,q,u,top,lat;varying vec3 n,v;void main(){vec3 sd=cross(tan,vec3(0.,1.,0.));lat=dot(off,sd/max(.05,length(sd)));k=clamp(lev,0.,1.);q=s;u=vel;float up=smoothstep(.55,.92,abs(tan.y)),l=2.*k-1.;vec3 o=off;float cut=step(l,o.y);o.y=min(o.y,l);float hw=sqrt(max(0.,1.-l*l));if(cut>.5){vec3 h=vec3(off.x,0.,off.z);float hl=length(h);if(hl>1e-4)o.xz=h.xz/hl*min(hl,hw);}vec3 w=off*sqrt(k);o=mix(o,w,up);top=cut*(1.-up);vec4 p=modelViewMatrix*vec4(position+o*r*.88,1.);n=normalize(normalMatrix*mix(off,vec3(0.,1.,0.),top));v=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
fragmentShader:`uniform float t;varying float k,q,u,top,lat;varying vec3 n,v;
float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float no(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}
float st(float d){return no(vec2(d*5.,lat*2.6+3.))*.55+no(vec2(d*12.+7.,lat*5.5+9.))*.45;}
void main(){if(k<.012)discard;float a=fract(t*.7),b=fract(t*.7+.5),x=mix(st(q-u*a/.7),st(q-u*b/.7+3.),abs(a-.5)*2.),f=smoothstep(.52,.74,x)*smoothstep(.12,1.2,abs(u));
vec3 c=mix(vec3(.01,.20,.62),vec3(.02,.46,.86),top);c=mix(c,vec3(.80,.96,1.),f*(.15+.75*top));float l=.72+.4*max(dot(normalize(n),normalize(vec3(-.3,.85,.45))),0.),e=pow(1.-abs(dot(normalize(n),normalize(v))),3.);gl_FragColor=vec4(c*l+e*vec3(.12,.25,.3),1.);
#include <colorspace_fragment>
}`});
class Tube{constructor(N,r){this.N=N;this.r=r;const n=N*(RAD+1),g=this.g=new T.BufferGeometry(),I=[];for(let i=0;i<N-1;i++)for(let j=0;j<RAD;j++){const a=i*(RAD+1)+j,b=a+RAD+1;I.push(a,a+1,b,b,a+1,b+1)}for(const[k,c]of[['position',3],['off',3],['tan',3],['s',1],['lev',1],['vel',1],['bad',1]]){const b=new T.BufferAttribute(new Float32Array(n*c),c);b.setUsage(T.DynamicDrawUsage);g.setAttribute(k,b)}g.setIndex(I);
  this.C=Array.from({length:N},()=>V());this.lev=new Float32Array(N);this.vel=new Float32Array(N);this.bad=new Float32Array(N);this.S=new Float32Array(N);this.w=new T.Mesh(g,water());this.o=new T.Mesh(g,shell());for(const q of[this.w,this.o]){q.material.uniforms.r.value=r;q.frustumCulled=false;W.add(q)}this.o.renderOrder=6}
 draw(){const{C,N,S,g}=this,A=k=>g.attributes[k].array,P=A('position'),O=A('off'),K=A('tan'),s=A('s'),l=A('lev'),ve=A('vel'),b=A('bad');let q=0;t2.set(0,-1,0);nn.set(1,0,0);S[0]=0;for(let i=1;i<N;i++)S[i]=S[i-1]+C[i].distanceTo(C[i-1]);
  for(let i=0;i<N;i++){t1.subVectors(C[Math.min(N-1,i+1)],C[Math.max(0,i-1)]);if(t1.lengthSq()<1e-9)t1.copy(t2);t1.normalize();nn.addScaledVector(t1,-nn.dot(t1));if(nn.lengthSq()<1e-6)nn.set(t1.y,-t1.x,0).lengthSq()<1e-6&&nn.set(0,0,1);nn.normalize();bb.crossVectors(t1,nn);t2.copy(t1);
   for(let j=0;j<=RAD;j++){const c=COS[j],d=SIN[j],e=q*3;P[e]=C[i].x;P[e+1]=C[i].y;P[e+2]=C[i].z;O[e]=nn.x*c+bb.x*d;O[e+1]=nn.y*c+bb.y*d;O[e+2]=nn.z*c+bb.z*d;K[e]=t1.x;K[e+1]=t1.y;K[e+2]=t1.z;s[q]=S[i];l[q]=this.lev[i];ve[q]=this.vel[i];b[q++]=this.bad[i]}}
  for(const k in g.attributes)g.attributes[k].needsUpdate=true;this.w.material.uniforms.t.value=this.o.material.uniforms.t.value=time}}
const t1=V(),t2=V(),nn=V(),bb=V(),tmp=V(),COS=[...Array(RAD+1)].map((_,j)=>Math.cos(j/RAD*Math.PI*2)),SIN=[...Array(RAD+1)].map((_,j)=>Math.sin(j/RAD*Math.PI*2));let time=0;
// ---- the drains: one main from the toilet to the sewer, three side drains that find their own way in
const HEAD=10,TAIL=9;
class Drain{constructor(id,M,r,top){Object.assign(this,{id,M,r,top,f:F[id],nodes:[],was:[],P:Array.from({length:M+1},()=>V()),U:Array.from({length:M+1},()=>V()),X:Array.from({length:M+1},()=>V()),warn:new Float32Array(M+1),fit:[],len:1,flat:1,main:id==='toilet',jd:3,jt:3,side:1,bends:0});this.tail=this.main?TAIL:0;this.tube=new Tube(HEAD+M+1+this.tail,r);this.run=new Run(M,r*2*.88)}}
const main=new Drain('toilet',110,.16,.03),sides=[new Drain('shower',46,.10,-.25),new Drain('basin',46,.09,.33),new Drain('sink',46,.095,.37)],drains=[main,...sides];for(const d of sides)d.run.to=main.run;
const sewer=new Tube(40,.26);for(let i=0;i<40;i++){sewer.C[i].set(SX,SY-.0004*i,mix(-.75,LZ+.75,i/39));sewer.lev[i]=.34;sewer.vel[i]=.55}
const LEAD=[-.6,3.2];
let dirty=true,held=null,cross=[];
const at=(p,s,o=V())=>{const f=cl(s/p.len)*p.M,i=Math.min(p.M-1,f|0);return o.lerpVectors(p.P[i],p.P[i+1],f-i)},goal=(p,s,o=V())=>{const f=cl(s/p.len)*p.M,i=Math.min(p.M-1,f|0);return o.lerpVectors(p.X[i],p.X[i+1],f-i)},dirAt=(p,s)=>{const i=cl(Math.round(s/p.len*p.M),2,p.M-2);return Math.atan2(p.X[i+2].z-p.X[i-2].z,p.X[i+2].x-p.X[i-2].x)};
function aim(d){// works out where every ring of this drain wants to be
 const f=d.f,pts=[[f.x,f.z],...d.nodes.map(n=>[n.x,n.z])];let end,ye;
 if(d.main){pts.push(LEAD);const r=route(pts,Math.PI,d.was);d.was=r.o;end=smooth([...r.path,OUT],r.mark,.34,d.M);ye=YO}
 else{const J=at(main,main.len-d.jd,tmp).clone(),a=d.dir;d.J=J;pts.push([J.x-Math.cos(a)*.5,J.z-Math.sin(a)*.5]);const r=route(pts,a,d.was);d.was=r.o;end=smooth([...r.path,[J.x,J.z]],r.mark,.24,d.M);ye=J.y+.03}
 const D=d.nodes.map(n=>n.dy),ms=end.marks.slice(1,1+D.length),ks=[0,...ms,end.len],vs=[0,...D,0];d.arcs=ms;let k=1;
 for(let i=0;i<=d.M;i++){const s=end.len*i/d.M;while(k<ks.length-1&&ks[k]<s)k++;const q=cl((s-ks[k-1])/Math.max(1e-6,ks[k]-ks[k-1]));d.X[i].set(end.p[i*2],ye+G*(end.len-s)+mix(vs[k-1],vs[k],q),end.p[i*2+1])}
 d.len=end.len;d.fit=end.bends.map(s=>s/end.len);const n=end.bends.length/2;if(n!==d.bends){if(d.bends&&held)sound.clack(n>d.bends);d.bends=n}}
function plan(){// only when something was moved: pick where side drains join, then look for trouble
 aim(main);for(const d of sides){const p=d.nodes.length?[d.nodes.at(-1).x,d.nodes.at(-1).z]:[d.f.x,d.f.z];let best=null;for(let s=.75;s<main.len-.55;s+=.1){const J=goal(main,main.len-s,tmp),a0=dirAt(main,main.len-s);for(const q of[-1,1]){const a=a0+q*Math.PI/4,e=[J.x-Math.cos(a)*.5,J.z-Math.sin(a)*.5],l=Math.hypot(e[0]-p[0],e[1]-p[1]);if(best&&l>best.c)continue;const r=route([p,e],a);let c=r.c+.02*s-(Math.abs(s-d.jt)<.16&&q===d.side?.45:0);if(l<.12)c+=2;if(!best||c<best.c)best={c,s,q,a}}}
  if(best){d.jt=best.s;d.side=best.q;d.dir=best.a}else d.dir??=Math.PI}
 dirty=false}
function check(){// marks every stretch that a real drain could not do
 cross=[];for(const d of drains){d.min=1;d.up=0;d.high=0;const g=new Float32Array(d.M+1);for(let i=0;i<d.M;i++){const s=(d.X[i].y-d.X[i+1].y)/(d.len/d.M);d.min=Math.min(d.min,s);if(s<.0005)d.up++;if(s<G*.6)g[i]=1}
  for(let i=0;i<=d.M;i++)if(d.X[i].y+d.r>FLOOR+.005){g[i]=1;d.high++}d.g=g}
 if(calm>=.5)for(const d of drains)for(const e of drains){if(e!==d&&!e.main&&d.main)continue;const own=e===d;for(let i=2;i<d.M-(e!==d?Math.ceil(.75/d.len*d.M):0);i+=2)for(let j=own?i+Math.ceil(.9/d.len*d.M):0;j<=e.M-2;j+=2){const a=d.X[i],b=e.X[j];if(own&&d.main&&j>d.M-3)continue;if(!own&&!e.main&&(j>e.M-Math.ceil(.75/e.len*e.M)))continue;if(Math.abs(a.y-b.y)<(d.r+e.r)*.9&&Math.hypot(a.x-b.x,a.z-b.z)<(d.r+e.r)*.75){d.g[i]=d.g[i-1]=e.g[j]=1;if(e.g[j-1]!==undefined)e.g[j-1]=1;cross.push([d,i])}}}}
const reset=()=>{for(const d of drains){d.nodes=[];d.was=[]}for(const f of Object.values(F)){f.x=f.x0;f.z=f.z0}dirty=true};
// ---- ducks
const duckG=(()=>{const y=M('#ffd21f',{roughness:.35}),o=M('#ff7a1a',{roughness:.4}),k=M('#0a1c52');return()=>{const g=new T.Group(),b=add(g,new T.SphereGeometry(.075,18,14),y,0,.02,0);b.scale.set(1.25,.8,1);const t=add(g,new T.ConeGeometry(.035,.07,10),y,-.10,.055,0);t.rotation.z=.9;add(g,new T.SphereGeometry(.05,16,12),y,.05,.10,0);const q=add(g,new T.ConeGeometry(.022,.05,10),o,.108,.095,0);q.rotation.z=-Math.PI/2;for(const z of[-.03,.03])add(g,new T.SphereGeometry(.009,8,6),k,.088,.118,z);g.scale.setScalar(1.4);W.add(g);return g}})();
const ducks=[];let made=0,home=0;
const flush=()=>{if(F.toilet.run>.8)return;F.toilet.run=2.6;F.toilet.lift=.12;if(ducks.length>=6)return;ducks.push({g:duckG(),s:-1,v:0,still:0,spin:0,a:Math.PI,y:0});made++;sound.flush()};
function paddle(dt){const r=main.run;for(let k=ducks.length-1;k>=0;k--){const u=ducks[k],p=u.g.position;
  if(u.s<0){u.s=Math.min(0,u.s+dt*1.7);const q=1+u.s,h=main.P[0];p.set(F.toilet.g.position.x,mix(.34,h.y,q*q),F.toilet.g.position.z+(1-q)*.1);if(u.s>=0){u.s=.12;u.v=.6}u.g.rotation.set(0,Math.PI/2,-q*1.5);continue}
  if(u.out){u.t+=dt;if(u.t<.42){const q=u.t/.42;p.set(mix(OUT[0]-.1,SX,Math.sqrt(q)),mix(YO,SY-.03,q*q),OUT[1]);u.g.rotation.z=-q*2.2}else{if(!u.in){u.in=1;home++;sound.plop();sound.quack()}p.set(SX,SY-.04+Math.sin(time*5+u.a)*.012,p.z+dt*.75);u.g.rotation.set(0,mix(u.g.rotation.y,-Math.PI/2,.08),Math.sin(time*4)*.12)}if(p.z>LZ+.6){W.remove(u.g);ducks.splice(k,1)}continue}
  const i=cl(Math.floor(u.s/main.len*r.M),0,r.M-1),y=r.y[i],w=r.speed(i);if(y>.05){u.v+=(w*.98-u.v)*Math.min(1,dt*7);u.wet=1}else u.v*=Math.max(0,1-dt*9);u.s=Math.max(.05,u.s+u.v*dt);u.still=Math.abs(u.v)<.05?u.still+dt:0;
  if(u.s>=main.len-.05){u.out=1;u.t=0;continue}const q=at(main,u.s,tmp);const fl=q.y-main.r*.88+Math.max(y-.035,.06);u.y=u.y?mix(u.y,fl,Math.min(1,dt*14)):fl;const n=cl(Math.round(u.s/main.len*main.M),1,main.M-1),a=main.P[n+1].clone().sub(main.P[n-1]);p.set(q.x,Math.min(u.y,q.y+.02),q.z);u.a=Math.atan2(-a.z,a.x);const roll=cl(Math.abs(u.v)*.12,0,.2);u.g.rotation.set(Math.sin(time*7+k)*roll,u.a,Math.sin(time*5.3+k)*roll)}}
// ---- fittings: a collar each side of every bend
const collar=new T.InstancedMesh(new T.CylinderGeometry(1,1,.09,24,1,true),M('#2a62f0',{roughness:.35,side:T.DoubleSide}),90);collar.frustumCulled=false;W.add(collar);const q4=new T.Quaternion(),m4=new T.Matrix4(),UP=V(0,1,0);
function collars(){let k=0;const put=(d,s,r)=>{if(k>=90)return;const f=cl(s)*d.M,i=cl(Math.round(f),1,d.M-1);t1.subVectors(d.P[i+1],d.P[i-1]).normalize();q4.setFromUnitVectors(UP,t1);m4.compose(at(d,s*d.len,tmp),q4,t2.set(r,1,r));collar.setMatrixAt(k++,m4)};for(const d of drains){for(const s of d.fit)put(d,s,d.r*1.13);if(!d.main){put(d,1-.30/d.len,d.r*1.13)}}for(const d of sides){put(main,1-(d.jd-.24)/main.len,main.r*1.1);put(main,1-(d.jd+.24)/main.len,main.r*1.1)}put(main,1-.06/main.len,main.r*1.1);collar.count=k;collar.instanceMatrix.needsUpdate=true}
// ---- small water: taps, and whatever ends up on the floor
const drops=new T.InstancedMesh(new T.SphereGeometry(1,8,6),M('#49c6ff',{roughness:.15}),130);drops.frustumCulled=false;W.add(drops);const rnd=i=>{const x=Math.sin(i*127.1)*43758.5453;return x-Math.floor(x)};
const puddle=Object.values(F).map(f=>{const p=add(W,new T.CircleGeometry(1,48),new T.MeshStandardMaterial({color:'#1ea2ea',roughness:.08,transparent:true,opacity:.8,depthWrite:false}),0,.045,0,0);p.rotation.x=-Math.PI/2;p.renderOrder=9;p.scale.setScalar(.001);return{p,f,v:0}});
function wet(){let k=0;const put=(x,y,z,s)=>{if(k<130)drops.setMatrixAt(k++,m4.makeScale(s,s,s).setPosition(x,y,z))};for(const[id,x,y0,y1,z,n,w]of[['shower',0,1.33,.05,.2,46,.1],['basin',0,1.0,.8,.24,10,.008],['sink',0,1.14,.9,.22,10,.008]]){const f=F[id],o=f.g.position;if(f.run>0)for(let i=0;i<n;i++){const q=(rnd(i)+time*(n>20?1.7:3))%1,a=rnd(i+50)*6.28,r=Math.sqrt(rnd(i+90))*w;put(o.x+x+Math.cos(a)*r*(1+q),mix(y0,y1,q),o.z+z+Math.sin(a)*r*(1+q),.013)}}
 for(const q of puddle)if(q.sp>.02)for(let i=0;i<16;i++){const h=(rnd(i)+time*1.5)%1,a=rnd(i+20)*6.28,r=.12+.4*h*rnd(i+7);put(q.f.g.position.x+Math.cos(a)*r,.08+(.5*h-h*h*.55)*(1+rnd(i+3)),q.f.g.position.z+Math.sin(a)*r,.02)}
 drops.count=k;drops.instanceMatrix.needsUpdate=true}
// ---- one moment in time
const ring=add(W,new T.TorusGeometry(.3,.022,10,56),new T.MeshBasicMaterial({color:'#fff',transparent:true,depthTest:false}),0,0,0,0);ring.renderOrder=12;ring.visible=false;let ringA=0,talk=0,stuckAt=null;
const lvl=new T.LineSegments(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([...Array(44)].flatMap((_,i)=>[-1.2+i*.25,YO-.13,OUT[1]+.6,-1.07+i*.25,YO-.13,OUT[1]+.6]),3)),new T.LineBasicMaterial({color:'#fff',transparent:true,opacity:0,depthTest:false}));lvl.renderOrder=11;W.add(lvl);
function step(dt){time+=dt;if(dirty)plan(),(held||0),aim(main),jitter=1;
 const spring=(d)=>{const hr=held&&held.d===d?held.i:-1;for(let i=0;i<=d.M;i++){const near=hr<0?.35:Math.exp(-Math.abs(i-hr)/d.M*d.len*.55),k=mix(CALM?200:95,300,near),c=(CALM?2:1.12)*Math.sqrt(k),P=d.P[i],U=d.U[i],X=d.X[i];U.x+=((X.x-P.x)*k-U.x*c)*dt;U.y+=((X.y-P.y)*k-U.y*c)*dt;U.z+=((X.z-P.z)*k-U.z*c)*dt;P.addScaledVector(U,dt)}};
 spring(main);const pin=(d,i0,e,n,w)=>{t1.subVectors(e,d.P[i0]);for(let j=0;j<n;j++)d.P[i0+j*w].addScaledVector(t1,(1-j/n)**2)};pin(main,main.M,tmp.set(OUT[0],YO,OUT[1]),6,-1);
 for(const d of sides){d.jd+=(cl(d.jt,.3,main.len-.3)-d.jd)*(1-Math.exp(-dt*11));d.dd=d.dd===undefined?d.dir:d.dd;aim(d);spring(d);pin(d,d.M,t2.copy(d.J).setY(d.J.y+.03).clone(),9,-1)}
 if(jitter){calm=0;jitter=0;check();tell()}else if(calm<1){// judge again once everything has swung into place
  calm+=dt;if(calm>=.55||(checked+=dt)>.12){checked=0;if(calm>=.55)calm=1;check();tell()}}
 for(const d of drains){const f=d.f,g=f.g.position;const x=d.P[0].x,z=d.P[0].z;f.lift=Math.max(0,f.lift-dt*.5);g.set(x,held?.f===f?mix(g.y,.10,.2):mix(g.y,0,.25),z);
  // the water. Everything it needs is the shape of the pipe right now
  let L=0;for(let i=1;i<=d.M;i++)L+=d.P[i].distanceTo(d.P[i-1]);const r=d.run;r.shape(Math.max(.4,L));for(let i=0;i<d.M;i++)r.z[i]=(d.P[i].y+d.P[i+1].y)/2-d.r*.88;if(!d.main)r.at=cl(Math.floor((1-d.jd/main.len)*main.M),1,main.M-2);
  if(f.run>0){f.run-=dt;r.src=d.main?.026*ss(0,.25,2.6-f.run)*(f.run>.1?1:.3):.0034}else r.src=0;
  for(let i=0;i<=d.M;i++)d.warn[i]+=(d.g[i]-d.warn[i])*Math.min(1,dt*9)}
 flowAll(drains.map(d=>d.run),dt,.0,FILM?10:8);paddle(dt);
 for(const it of items){let s=1;for(const f of Object.values(F)){const q=Math.hypot(f.g.position.x-it.x,f.g.position.z-it.z)-it.r-f.r*.75;s=Math.min(s,ss(-.25,.1,q))}it.s+=(s-it.s)*Math.min(1,dt*10);it.g.visible=it.s>.02;it.g.scale.setScalar(Math.max(.01,it.s))}
 puddle.forEach((q,i)=>{const r=drains.find(d=>d.f===q.f).run,s=r.spill;r.spill=0;q.sp=mix(q.sp||0,s/dt>1e-5?1:0,.12);q.v=Math.max(0,Math.min(.5,q.v+s)-dt*.006);const R=Math.sqrt(q.v)*1.6;q.p.visible=R>.05;q.p.scale.setScalar(Math.max(.001,R));q.p.position.set(q.f.g.position.x,.045+i*.002,q.f.g.position.z+.1)});
 // hand the numbers to the drawing
 for(const d of drains){const u=d.tube,C=u.C,P=d.P,r=d.run,f=.2,n=Math.min(d.M-4,Math.max(2,Math.round(f/d.len*d.M))),x=d.f.g.position.x,z=d.f.g.position.z,y=P[0].y,on=r.src>0?(d.main?.3:.16):0;d.pour=mix(d.pour||0,on,Math.min(1,dt*8));
  for(let i=0;i<HEAD;i++){const q=i/(HEAD-1);if(q<.5)C[i].set(x,mix(d.top,Math.min(d.top-.02,y+f),q*2),z);else{const w=(q-.5)*2,v=1-w,e=P[n];C[i].set(v*v*x+2*v*w*x+w*w*e.x,v*v*Math.min(d.top-.02,y+f)+2*v*w*y+w*w*e.y,v*v*z+2*v*w*z+w*w*e.z)}u.lev[i]=Math.max(d.pour,q>.8?r.y[0]/r.D:0);const over=cl((r.z[0]+r.y[0]-C[i].y)/.05);u.lev[i]=Math.max(u.lev[i],over);u.vel[i]=1.4;u.bad[i]=d.warn[0]}
  for(let i=0;i<=d.M;i++){const k=HEAD+i;C[k].copy(P[Math.max(i,n)]);const a=Math.max(0,i-1),b=Math.min(d.M-1,i);u.lev[k]=(r.y[a]+r.y[b])/2/r.D;u.vel[k]=mix(u.vel[k],(r.speed(a)+r.speed(b))/2,.35);u.bad[k]=d.warn[i]}
  if(d.main){const e=P[d.M],o=cl(r.out/.018);d.fall=mix(d.fall||0,o,.2);for(let i=0;i<TAIL;i++){const w=(i+1)/TAIL,v=1-w;C[HEAD+d.M+1+i].set(v*v*e.x+2*v*w*SX+w*w*SX,v*v*e.y+2*v*w*e.y+w*w*(SY+.2),OUT[1]);u.lev[HEAD+d.M+1+i]=d.fall*.5+(d.fall>.01?.05:0);u.vel[HEAD+d.M+1+i]=1.6;u.bad[HEAD+d.M+1+i]=0}}
  u.o.material.uniforms.glow.value=held?.d===d&&held.i>=0?u.S[HEAD+held.i]:-9;u.draw()}
 sewer.draw();collars();wet();
 const h=held&&held.i>=0;ringA+=((h||demo>0?1:0)-ringA)*Math.min(1,dt*12);ring.visible=ringA>.02;if(h||demo>0){const d=h?held.d:main,i=h?held.i:demoI;ring.position.copy(d.P[i]);ring.quaternion.copy(cam.quaternion)}ring.material.opacity=ringA*.95;ring.scale.setScalar(mix(1.7,1,ringA));
 let mv=0;for(const d of drains)mv=Math.max(mv,d.U[d.M>>1].length());sound.stream(cl(main.run.out/.018),cl(mv/5),held?1:0);
 talk-=dt;const st=ducks.find(u=>u.still>2.2);if(st&&F.toilet.run<=0&&!held&&stuckAt!==st){stuckAt=st;tell()}else if(!st&&stuckAt){stuckAt=null;tell()}
 if(talk<0){talk=.25;numbers()}}
let jitter=1,calm=0,checked=0,demo=0,demoI=50;
// ---- words
const say=t=>{if($('say').textContent!==t)$('say').textContent=t};let touched=false,hint=false,told='';
const kitchen=f=>f.x<3.2&&f.z<4.05;
function tell(){const all=drains,hi=all.find(d=>d.high>1),spill=puddle.some(q=>q.sp>.3),up=all.find(d=>d.up>3),lo=all.find(d=>d.min<G*.6);let t;
 if(hi)t=hi.main?'The pipe has climbed into the floor. A longer drain needs more fall, and you’ve run out of height.':'That side drain has climbed into the floor. Lower it, or shorten the main drain.';
 else if(up)t='That part runs uphill, so water sits in the dip until enough piles up to push through. Flush and watch.';
 else if(lo)t='That part is nearly flat. Water slows down, and ducks get left behind.';
 else if(cross.length)t='Two drains can’t share the same spot. Pull one of them clear.';
 else if(kitchen(F.toilet))t='A toilet in the kitchen? The building code only allows it with a fan, or a hallway or airlock between.';
 else if(stuckAt)t='The duck ran out of water halfway. Flush again and the next wave will pick it up.';
 else if(home&&!held&&!moved)t=`${home===1?'One duck':home+' ducks'} made it to the sewer, on slope alone. No pump.`;
 else if(hint&&view==='side')t='From here you change the height. Pull a pipe down and make a dip, then flush.';
 else if(!touched)t='Drag any pipe, or pick up the toilet and carry it across the house.';
 else t=`Still runs. The toilet end sits ${Math.round((main.X[0].y-YO)*100)} cm higher than the sewer end, and that’s all that moves the water.`;
 say(t)}
let moved=false;
function numbers(){$('n1').textContent=main.len.toFixed(1)+' m';const room=(FLOOR-main.r-Math.max(...[0,.25,.5,.75].map(q=>main.X[Math.round(q*main.M)].y)))/G;$('n2').textContent=room>0?room.toFixed(0)+' m':'0 m';$('n2t').textContent='more before it hits the floor';if(puddle.some(q=>q.sp>.3))say('It’s coming up through the floor. The water had nowhere else to go.')}
// ---- camera
let view='top',spin=0,tilt=0,zoom=1,pan=0;const wide=()=>stage.clientWidth>stage.clientHeight;
const aimCam=()=>{const w=wide();if(view==='top')return w?{x:0,y:-.5,z:.1,az:-.22+spin,el:cl(.93+tilt,.2,1.45),w:14.4/zoom,h:8.9/zoom}:{x:-.45,y:-.5,z:0,az:-1.40+spin,el:cl(1.04+tilt,.2,1.45),w:8.7/zoom,h:13.2/zoom};
 const d=ducks.find(u=>u.s>=0&&!u.in&&Math.abs(u.v)>.08),x=w?0:cl(d&&!held?d.g.position.x+OFF.x:pan,-4.6,4.4);if(d&&!held&&!w)pan=x;return{x,y:w?-.3:-.42,z:0,az:spin*.5,el:cl(.07+tilt*.5,.02,.6),w:(w?14.2:5.4)/zoom,h:3.2/zoom}};
let cv=null;const PAD=()=>wide()?0:56;function look(v){const w=stage.clientWidth,h=stage.clientHeight;if(R._w!==w||R._h!==h){R._w=w;R._h=h;R.setSize(w,h,false);cam.aspect=w/h;const pad=PAD();cam.setViewOffset(w,h,0,-pad/2,w,h);cam.updateProjectionMatrix()}const t=Math.tan(cam.fov*Math.PI/360),d=Math.max(v.w/2/(t*cam.aspect),v.h/2/t*h/(h-PAD()));cam.position.set(v.x+Math.sin(v.az)*Math.cos(v.el)*d,v.y+Math.sin(v.el)*d,v.z+Math.cos(v.az)*Math.cos(v.el)*d);cam.lookAt(v.x,v.y,v.z);cam.updateMatrixWorld()}
const tags=[['To the sewer',()=>V(SX,SY+.2,LZ-.6),()=>view==='top'||pan<-2],['Dead level',()=>V(cl(cv.x-OFF.x-(wide()?0:1.6),-1,9),YO-.13,OUT[1]+.6),()=>view==='side'],['Kitchen',()=>V(2.3,.0,3.2),()=>view==='top'&&!touched]].map(([t,f,on])=>{const e=document.createElement('div');e.className='tag';e.textContent=t;stage.append(e);return{e,f,on}});
function label(){for(const q of tags){const p=q.f().add(OFF).project(cam),on=q.on()&&!held;q.e.style.opacity=on?1:0;q.e.style.transform=`translate(${cl((p.x*.5+.5)*stage.clientWidth-q.e.offsetWidth/2,8,stage.clientWidth-q.e.offsetWidth-8)}px,${cl((-p.y*.5+.5)*stage.clientHeight+6,4,stage.clientHeight-28)}px)`}}
const frame=dt=>{step(dt);const g=aimCam(),k=cv?1-Math.exp(-dt*4):1;cv??=g;for(const q in g)cv[q]+=(g[q]-cv[q])*k;lvl.material.opacity+=((view==='side'?.8:0)-lvl.material.opacity)*k;look(cv);R.render(S,cam);label()};
// ---- hands
const ray=new T.Raycaster(),pl=new T.Plane(),scr=(p)=>{tmp.copy(p).add(OFF).project(cam);return[(tmp.x*.5+.5)*stage.clientWidth,(-tmp.y*.5+.5)*stage.clientHeight]},cast=(x,y)=>ray.setFromCamera(new T.Vector2(x/stage.clientWidth*2-1,-y/stage.clientHeight*2+1),cam),hitPlane=(x,y,py)=>{cast(x,y);pl.set(V(0,1,0),-py);const o=ray.ray.intersectPlane(pl,V());return o&&o.sub(OFF)},hitWall=(x,y,pz)=>{cast(x,y);pl.set(V(0,0,1),-(pz+OFF.z));const o=ray.ray.intersectPlane(pl,V());return o&&o.sub(OFF)};
function pick(x,y,fat){let b={px:fat?40:26};for(const d of drains)for(let i=1;i<d.M;i++){const s=scr(d.P[i]),q=Math.hypot(s[0]-x,s[1]-y)+(d.main?0:2);if(q<b.px)b={px:q,d,i}}
 cast(x,y);const h=ray.intersectObjects(Object.values(F).map(f=>f.hit))[0];if(h&&(!b.d||b.px>9||view==='top'&&b.i<10))return{f:F[h.object.userData.id]};return b.d?b:null}
function grab(d,i){const s=i/d.M*d.len;let n=d.nodes.find((n,k)=>Math.abs(d.arcs[k]-s)<.45);if(!n){const k=d.arcs.findIndex(a=>a>s),X=d.X[i];n={x:X.x,z:X.z,dy:0};const at=k<0?d.nodes.length:k,A=[0,...d.arcs,d.len],D=[0,...d.nodes.map(n=>n.dy),0];n.dy=mix(D[at],D[at+1],cl((s-A[at])/Math.max(1e-6,A[at+1]-A[at])));d.nodes.splice(at,0,n);d.was=[]}return n}
const pts=new Map();let pinch=null,down=null;
const begin=(e)=>{const r=stage.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;sound.wake();demo=0;pts.set(e.pointerId,[x,y]);try{stage.setPointerCapture(e.pointerId)}catch{}
 if(pts.size===2){drop();const[a,b]=[...pts.values()];pinch={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:zoom};down=null;return}if(pts.size>2)return;
 const h=pick(x,y,e.pointerType==='touch');down={x,y,t:performance.now(),far:0,spin,tilt,pan,h};if(!h)return;stage.classList.add('held');
 if(h.f){const p=view==='top'?hitPlane(x,y,.2):hitWall(x,y,h.f.z);held={f:h.f,i:-1,x:h.f.x-(p?.x||0),z:h.f.z-(p?.z||0)};if(!p)held=null}
 else{const X=h.d.P[h.i],p=view==='top'?hitPlane(x,y,X.y):hitWall(x,y,X.z);if(!p)return;held={d:h.d,i:h.i,X0:X.clone(),p0:p,n:null}}
 sound.grab()};
const drag=(e)=>{if(!pts.has(e.pointerId))return;const r=stage.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;pts.set(e.pointerId,[x,y]);
 if(pinch&&pts.size>=2){const[a,b]=[...pts.values()];zoom=cl(pinch.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pinch.d,.7,2.6);return}if(!down)return;const dx=x-down.x,dy=y-down.y;down.far=Math.max(down.far,Math.hypot(dx,dy));if(down.far<5)return;
 if(!held){if(view==='top'){spin=down.spin-dx*.006;tilt=cl(down.tilt+dy*.005,-.75,.45)}else{pan=cl(down.pan-dx/stage.clientWidth*cv.w,-4.6,4.4);tilt=cl(down.tilt+dy*.005,0,1.1)}return}
 touched=moved=true;hint=false;stage.classList.add('known');
 if(held.f){const f=held.f,p=view==='top'?hitPlane(x,y,.2):hitWall(x,y,f.z);if(!p)return;let nx=cl(snap(p.x+held.x),.6,LX-.6),nz=view==='top'?cl(snap(p.z+held.z),.6,LZ-.8):f.z;for(const o of Object.values(F))if(o!==f&&Math.hypot(o.x-nx,o.z-nz)<.95)return;if(nx!==f.x||nz!==f.z){f.x=nx;f.z=nz;dirty=true;sound.tick()}return}
 const d=held.d;held.n??=grab(d,held.i);const n=held.n;
 if(view==='top'){const p=hitPlane(x,y,held.X0.y);if(!p)return;const nx=cl(snap(held.X0.x+p.x-held.p0.x),-.2,LX-.2),nz=cl(snap(held.X0.z+p.z-held.p0.z),.2,LZ-.2);if(nx!==n.x||nz!==n.z){n.x=nx;n.z=nz;dirty=true;sound.tick()}}
 else{const p=hitWall(x,y,held.X0.z);if(!p)return;held.d0??=n.dy;const v=cl(snap(held.d0+p.y-held.p0.y,.03),-.75,.75);if(v!==n.dy){n.dy=v;dirty=true;sound.tick()}}
 if(dirty){aim(d);const k=d.nodes.indexOf(n);if(k>=0&&d.arcs[k]!==undefined)held.i=cl(Math.round(d.arcs[k]/d.len*d.M),1,d.M-1)}};
const drop=()=>{if(!held)return;const d=held.d;held=null;stage.classList.remove('held');if(d){// let go of points that no longer do anything
  const keep=[];d.nodes.forEach((n,k)=>{const a=keep.at(-1)||d.f,b=d.nodes[k+1]||(d.main?{x:LEAD[0],z:LEAD[1]}:null);if(Math.hypot(n.x-a.x,n.z-a.z)<.35&&Math.abs(n.dy-(a.dy||0))<.05)return;if(b&&Math.abs(n.dy)<.02&&!b.dy&&!a.dy){const w=route([[a.x,a.z],[b.x,b.z]]).path,q=smooth(w,w.map((_,i)=>i),.01,60);let near=9;for(let i=0;i<=60;i++)near=Math.min(near,Math.hypot(q.p[i*2]-n.x,q.p[i*2+1]-n.z));if(near<.15)return}keep.push(n)});if(keep.length!==d.nodes.length){d.nodes=keep;d.was=[]}}
 dirty=true;sound.thunk();navigator.vibrate?.(12)};
const end=e=>{pts.delete(e.pointerId);if(pinch){if(pts.size<2)pinch=null;if(!pts.size)down=null;return}const d=down;down=null;const tap=d&&d.far<8&&performance.now()-d.t<450;if(tap&&d.h?.f){held=null;stage.classList.remove('held');use(d.h.f)}else drop();stage.classList.remove('held')};
const use=f=>{if(f.id==='toilet')flush();else{f.run=f.run>0?0:f.id==='shower'?14:6;sound.tap()}};
if(!FILM){stage.addEventListener('pointerdown',e=>{if(e.target.closest('button'))return;begin(e)});stage.addEventListener('pointermove',drag);for(const k of['pointerup','pointercancel'])stage.addEventListener(k,end);stage.addEventListener('wheel',e=>{e.preventDefault();zoom=cl(zoom*Math.exp(-e.deltaY*.0015),.7,2.6)},{passive:false});stage.addEventListener('contextmenu',e=>e.preventDefault())}
let away=false;const carry=()=>{away=!away;for(const id of['toilet','basin','shower']){F[id].x=F[id].x0+(away?2.6:0);F[id].z=F[id].z0}main.nodes=main.nodes.filter(n=>n.dy);dirty=true;touched=moved=true;stage.classList.add('known');$('bmove').textContent=away?'Move it back':'Move the bathroom';sound.thunk()};
const turnTo=v=>{view=v;spin=tilt=0;zoom=1;pan=cl(main.P[20].x+OFF.x-1.4,-4.6,4.4);$('bview').textContent=v==='top'?'Look from the side':'Look from above';hint=v==='side';tell()};
$('bflush').onclick=()=>{sound.wake();demo=0;moved=false;flush();if(view==='top')tell()};$('bmove').onclick=()=>{sound.wake();demo=0;carry()};$('bview').onclick=()=>{sound.wake();demo=0;turnTo(view==='top'?'side':'top')};$('breset').onclick=()=>{away=false;$('bmove').textContent='Move the bathroom';reset();touched=moved=false;home=0;for(const u of ducks)W.remove(u.g);ducks.length=0;for(const d of drains){d.run.A.fill(0);d.run.Q.fill(0);d.f.run=0}for(const q of puddle)q.v=0;zoom=1;spin=tilt=0};
$('bsound').onclick=()=>{const on=sound.toggle();$('bsound').setAttribute('aria-pressed',on);$('bsound').textContent=on?'Sound on':'Sound off'};$('binfo').onclick=()=>$('info').showModal();$('bclose').onclick=()=>$('info').close();$('info').onclick=e=>{if(e.target===$('info'))$('info').close()};
// ---- begin
plan();for(let k=0;k<3;k++){for(const d of sides){d.jd=d.jt}for(const d of drains){aim(d);d.P.forEach((p,i)=>p.copy(d.X[i]))}}calm=1;check();tell();numbers();
window.dbg={F,drains,main,sides,step,frame,flush,turnTo,carry,reset,use,ducks,scr,cam,puddle,grab,mark:()=>{dirty=true},hold:h=>{held=h},get view(){return view},get cv(){return cv},set cv(v){cv=v},get held(){return held},say:()=>$('say').textContent,home:()=>home,look,R,S};
if(!FILM){let last=0,t0=0,fine=2,slow=0;R.setAnimationLoop(now=>{const raw=(now-last)/1000,dt=Math.min(.033,raw);last=now;if(document.hidden)return;t0+=dt;
  // if a phone can't keep up, draw fewer pixels rather than fewer frames
  if(t0>2&&raw>.024&&raw<.2){if(++slow>50&&fine>1){fine=1;slow=0;R.setPixelRatio(1.25);R._w=0}}else slow=Math.max(0,slow-.5);
  // show, once, that the pipes can be grabbed
  if(!touched&&!CALM&&!down){if(t0>.6&&!made){flush()}if(t0>1.6&&demo===0&&!step.shown){step.shown=1;demoI=62;demo=.001;main.nodes=[{x:snap(main.X[62].x),z:snap(main.X[62].z),dy:0,demo:1}]}}
  if(demo>0){demo+=dt;const n=main.nodes[0];if(n?.demo){const z=snap(3.2+1.8*ss(.1,1.1,demo)*(1-ss(1.8,2.7,demo)));if(z!==n.z){n.z=z;dirty=true}demoI=cl(Math.round((main.arcs[0]||0)/main.len*main.M),1,main.M-1)}if(demo>3||!n?.demo){demo=0;main.nodes=[];dirty=true}}
  else if(main.nodes[0]?.demo&&!held){main.nodes=[];dirty=true}
  frame(dt)})}
window.ready=true;
