import {THREE,scene,hemi,sun,fill,M,B,ss,lerp,rnd,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,run,outroOverlay,titleOverlay} from '../lib.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';

// ================= shared helpers =================
const fr=x=>x-Math.floor(x),TAU=Math.PI*2,PI=Math.PI;
const bump=(x,c,w)=>Math.exp(-(((x-c)/w)**2));
function pw(s,k){let i=0;while(i<k.length-2&&s>k[i+1][0])i++;return k[i][1]+(k[i+1][1]-k[i][1])*ss(k[i][0],k[i+1][0],s);}
function limb(a,b,r,mat,parent){const A=V(...a),Bv=V(...b);const d=Bv.clone().sub(A);const m=mesh(new THREE.CapsuleGeometry(r,d.length(),8,16),mat,parent);m.position.copy(A).add(Bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
function pcol(n,r,parent,col='#ffffff',lit=true){const im=particles(n,r,'#ffffff',parent);if(lit){im.material=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.45});}
 const c=new THREE.Color();for(let i=0;i<n;i++){setP(im,i,0,-99,0,0);im.setColorAt(i,c.set(Array.isArray(col)?col[i%col.length]:col));}im.instanceColor.needsUpdate=true;im.instanceMatrix.needsUpdate=true;return im;}
const done=im=>{im.instanceMatrix.needsUpdate=true;};
const curve=pts=>new THREE.CatmullRomCurve3(pts.map(p=>Array.isArray(p)?V(...p):p));
function aimArm(a,target){const d=V(...target).sub(a.position).normalize();a.quaternion.setFromUnitVectors(V(0,-1,0),d);}
scene.add(sun.target);scene.add(fill.target);sun.shadow.bias=-.0006;sun.shadow.normalBias=.035;
const worlds={};
function world(name,x,bgc){const g=new THREE.Group();g.position.set(x,0,0);scene.add(g);worlds[name]={g,x,bgc};return g;}
function go(name){for(const k in worlds)worlds[k].g.visible=k===name;const w=worlds[name];bg(w.bgc);sun.position.set(w.x+3,7,6);sun.target.position.set(w.x,1.5,0);sun.target.updateMatrixWorld();fill.position.set(w.x-3.5,3.5,8);fill.target.position.set(w.x,1.5,0);fill.target.updateMatrixWorld();}
const K=(x,keys)=>keys.map(([t,p,q])=>[t,[p[0]+x,p[1],p[2]],[q[0]+x,q[1],q[2]]]);
const glassM=(c='#c7d2fe',o=.22)=>new THREE.MeshPhysicalMaterial({color:c,roughness:.15,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
const floorOf=(g,c)=>{const f=mesh(new THREE.CircleGeometry(14,60),M(c),g,[0,0,0],[-PI/2,0,0]);f.castShadow=false;return f;};
// swept tube along a curve in the xy-plane: P(s)->Vector3, R(s,theta)->radius. th>0 = thick cut-away wall (open towards the camera)
function frame(P,s){const e=.004,a=P(Math.max(0,s-e)),b=P(Math.min(1,s+e));let tx=b.x-a.x,ty=b.y-a.y;const l=Math.hypot(tx,ty)||1;return [P(s),-ty/l,tx/l];}
function sweep(P,R,mat,parent,{n=90,m=36,th=0,open=.1}={}){
 const strips=[],a0=PI-open,a1=TAU+open;const arc=(f,t,dr,k=m)=>Array.from({length:k+1},(_,j)=>[f+(t-f)*j/k,dr]);
 if(th){strips.push(arc(a0,a1,0),arc(a1,a0,th),[[a0,th],[a0,0]],[[a1,0],[a1,th]]);}else strips.push(arc(0,TAU,0));
 const cols=strips.reduce((s,q)=>s+q.length,0);const pos=new Float32Array((n+1)*cols*3),idx=[];let c0=0;
 for(const q of strips){for(let i=0;i<n;i++)for(let j=0;j<q.length-1;j++){const a=i*cols+c0+j,b=a+cols;idx.push(a,a+1,b,b,a+1,b+1);}c0+=q.length;}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));g.setIndex(idx);mat.side=THREE.DoubleSide;
 const me=new THREE.Mesh(g,mat);me.castShadow=!mat.transparent;me.receiveShadow=true;me.frustumCulled=false;parent.add(me);
 me.userData.upd=(P2=P,R2=R)=>{let k=0;for(let i=0;i<=n;i++){const s=i/n,[p,nx,ny]=frame(P2,s);for(const q of strips)for(const [a,dr] of q){const r=R2(s,a)+dr,c=Math.cos(a)*r;pos[k++]=p.x+nx*c;pos[k++]=p.y+ny*c;pos[k++]=p.z+Math.sin(a)*r;}}
  g.attributes.position.needsUpdate=true;g.computeVertexNormals();if(!th){const nn=g.attributes.normal;for(let i=0;i<=n;i++){const a=i*cols,b=a+m;const v=V(nn.getX(a)+nn.getX(b),nn.getY(a)+nn.getY(b),nn.getZ(a)+nn.getZ(b)).normalize();nn.setXYZ(a,v.x,v.y,v.z);nn.setXYZ(b,v.x,v.y,v.z);}}};
 me.userData.upd();return me;}
function makeApple(parent,r,pos){const g=new THREE.Group();if(pos)g.position.set(...pos);parent.add(g);const a=mesh(new THREE.LatheGeometry(new THREE.SplineCurve([[.001,-.82],[.35,-.92],[.75,-.65],[1,-.05],[.95,.45],[.62,.82],[.25,.78],[.001,.6]].map(([x,y])=>new THREE.Vector2(x*r,y*r))).getPoints(36),40),M('#ef2b2b',{roughness:.3}),g);
 mesh(new THREE.CylinderGeometry(.05*r,.07*r,.5*r,8),M('#78350f'),g,[0,.88*r,0],[0,0,-.2]);const l=mesh(new THREE.SphereGeometry(.28*r,14,10),M('#22c55e'),g,[.3*r,1.0*r,0],[0,0,.4]);l.scale.set(1.2,.3,.7);return g;}
function smiley(parent,r,z){for(const s of [-1,1])mesh(new THREE.SphereGeometry(r*.13,10,8),M('#1e1b4b'),parent,[s*r*.32,r*.15,z]);mesh(new THREE.TorusGeometry(r*.22,r*.05,8,16,PI),M('#1e1b4b'),parent,[0,-r*.05,z],[0,0,PI]);}

// ================= ROOM =================
const room=world('room',0,'#fde68a');
{mesh(new THREE.PlaneGeometry(14,14),M('#f2c48d'),room,[0,0,0],[-PI/2,0,0]).castShadow=false;mesh(new THREE.PlaneGeometry(14,4.5),M('#bfdbfe'),room,[0,2.25,-3]).castShadow=false;mesh(new THREE.PlaneGeometry(14,4.5),M('#fecdd3'),room,[-3.5,2.25,0],[0,PI/2,0]).castShadow=false;
 mesh(new THREE.CircleGeometry(1.1,40),M('#86efac'),room,[0,.005,.3],[-PI/2,0,0]).castShadow=false;
 mesh(new THREE.BoxGeometry(1.5,1.1,.06),M('#ffffff'),room,[1.0,2.0,-2.97]);mesh(new THREE.PlaneGeometry(1.36,.96),B('#7dd3fc'),room,[1.0,2.0,-2.93]);mesh(new THREE.BoxGeometry(.05,.96,.04),M('#ffffff'),room,[1.0,2.0,-2.92]);
 mesh(new THREE.BoxGeometry(1.1,.06,.5),M('#a16207'),room,[-1.7,.7,-1.8]);for(const s of [-1,1])mesh(new THREE.BoxGeometry(.07,.7,.4),M('#a16207'),room,[-1.7+s*.45,.35,-1.8]);
 const bk=mesh(new THREE.LatheGeometry([[.001,0],[.2,.02],[.32,.18]].map(p=>new THREE.Vector2(...p)),28),M('#fb923c',{side:THREE.DoubleSide}),room,[-1.7,.74,-1.8]);
 for(let i=0;i<4;i++)makeApple(room,.1,[-1.82+.12*i,.92+.05*(i%2),-1.8+.06*(i%2)]);}
const kid=makeKid(room,'#f97316');const kA=makeApple(kid,.1,[.05,.88,.34]);anchor('appleA',kA,[0,0,.08]);
const crumbs=pcol(16,.012,kid,['#fff7d6','#ef4444']);
function kidStand(t,o){kid.visible=true;kid.position.set(0,0,.3);kid.rotation.set(0,0,0);kid.userData.pose(t,o);kid.userData.arm2.rotation.set(0,0,-.15);}

// ================= BODY WORLD =================
const BX=20;const bw=world('body',BX,'#e0e7ff');floorOf(bw,'#c7d2fe');mesh(new THREE.CylinderGeometry(1.5,1.7,.1,48),M('#a5b4fc'),bw,[0,.05,0]);
const man=new THREE.Group();man.position.set(0,.1,0);man.scale.setScalar(2);bw.add(man);
{const glass=glassM('#a5b4fc',.2);const G=m=>{m.castShadow=false;m.renderOrder=5;return m;};
 G(mesh(new THREE.SphereGeometry(.32,32,24),glass,man,[0,2.62,0]));G(mesh(new THREE.CylinderGeometry(.11,.13,.2,16),glass,man,[0,2.3,0]));
 const tr=G(mesh(new THREE.CapsuleGeometry(.4,.72,10,28),glass,man,[0,1.65,0]));tr.scale.set(1.25,1,.68);
 for(const s of [-1,1]){G(limb([s*.52,2.05,0],[s*.68,1.6,0],.1,glass,man));G(limb([s*.68,1.6,0],[s*.8,1.12,0],.09,glass,man));G(mesh(new THREE.SphereGeometry(.11,16,12),glass,man,[s*.83,1.0,.02]));
  G(limb([s*.22,1.0,0],[s*.25,.58,0],.14,glass,man));G(limb([s*.25,.58,0],[s*.27,.14,0],.12,glass,man));const ft=G(mesh(new THREE.SphereGeometry(.12,16,12),glass,man,[s*.28,.05,.07]));ft.scale.set(.9,.45,1.4);
  mesh(new THREE.SphereGeometry(.035,12,10),M('#312e81'),man,[s*.11,2.7,.29]);}
 mesh(new THREE.TorusGeometry(.08,.017,8,20,PI),M('#be185d'),man,[0,2.55,.3],[0,0,PI]);man.traverse(o=>{o.castShadow=false;});}
const guts=new THREE.Group();guts.position.set(0,1.06,0);guts.scale.setScalar(.27);man.add(guts);
const gEsoM=M('#fb923c',{roughness:.45}),gStM=M('#fb7185',{roughness:.45}),gSmM=M('#fda4af',{roughness:.45}),gLgM=M('#c084fc',{roughness:.45});
const gEC=curve([[0,5.5,.9],[0,5.55,.3],[0,5.1,0],[0,4.4,0],[.12,4.0,0],[.8,3.6,0]]);tube([[0,5.55,.25],[0,5.1,0],[0,4.4,0],[.12,4.0,0],[.8,3.6,0]],.13,gEsoM,guts,false,50);
const gSC=curve([[.75,4.15,0],[1.05,3.6,0],[1.0,3.05,0],[.55,2.68,0],[-.05,2.68,0],[-.45,2.72,0]]);
sweep(s=>gSC.getPoint(s),s=>pw(s,[[0,.02],[.1,.42],[.3,.55],[.55,.48],[.78,.32],[1,.16]]),gStM,guts,{n:50,m:28});
const smPts=[[-.45,2.72,0],[-.85,2.55,-.05],[-.8,2.2,-.1]];for(let r=0;r<5;r++){const y=1.88-r*.34,d=r%2?-1:1;for(const q of [-.78,-.3,.3,.78])smPts.push([q*d,y+.05*Math.sin(q*6+r),.12*Math.sin(q*5+r*2)]);if(r<4)smPts.push([.95*d,y-.17,.05]);}smPts.push([1.0,.3,0],[.2,.22,.1],[-.7,.34,.05],[-1.2,.5,0]);
const gMC=curve(smPts);tube(smPts,.15,gSmM,guts,false,320);
const lgPts=[[-1.32,.12,.1],[-1.36,.6,.1],[-1.38,1.4,.1],[-1.3,2.12,.1],[-.7,2.18,.25],[0,2.1,.28],[.75,2.2,.25],[1.32,2.16,.1],[1.4,1.4,.1],[1.34,.5,.1],[1.0,.02,.1],[.4,.0,.1],[.05,-.18,.1],[0,-.55,.1]];const gLC=curve(lgPts);
sweep(s=>gLC.getPoint(s),s=>pw(s,[[0,.03],[.03,.24],[.85,.23],[1,.14]])*(1+.2*Math.abs(Math.sin(s*PI*26))),gLgM,guts,{n:300,m:20});
anchor('gEso',guts,[.05,4.7,.15]);anchor('gStom',guts,[1.0,3.3,.5]);anchor('gSmall',guts,[.6,1.2,.3]);anchor('gLarge',guts,[1.4,1.5,.35]);anchor('gChest',man,[.66,1.62,.08]);
const bolus=mesh(new THREE.SphereGeometry(.17,20,16),new THREE.MeshStandardMaterial({color:'#ef2b2b',emissive:'#ff3b1f',emissiveIntensity:.7,depthTest:false}),guts);bolus.renderOrder=9;anchor('bolusA',bolus,[0,0,0]);
const trail=pcol(40,.05,guts,'#facc15',false);trail.material.depthTest=false;trail.renderOrder=8;
const gAll=u=>u<.22?gEC.getPointAt(u/.22):u<.36?gSC.getPointAt(.35+.65*(u-.22)/.14):u<.72?gMC.getPointAt((u-.36)/.36):gLC.getPointAt((u-.72)/.28);
function travel(u){bolus.visible=trail.visible=u>0&&u<1;if(!bolus.visible)return;bolus.position.copy(gAll(u));for(let i=0;i<40;i++){const q=Math.max(0,u-(i+1)*.006);const p=gAll(q);setP(trail,i,p.x,p.y,p.z+.02,q>0?(1-i/40):0);}done(trail);}
function glow(e=0,s=0,m=0,l=0,t=0){const k=.32+.18*Math.sin(t*5);[[gEsoM,e],[gStM,s],[gSmM,m],[gLgM,l]].forEach(([mt,v])=>{mt.emissive.copy(mt.color);mt.emissiveIntensity=v*k;const any=e+s+m+l>0;mt.transparent=any&&!v;mt.opacity=any&&!v?.45:1;});}
const nPaths=[[[0,1.45,.1],[0,2.0,.05],[0,2.65,.1]],[[0,1.45,.1],[.4,2.0,.05],[.68,1.6,0],[.83,1.0,.02]],[[0,1.45,.1],[-.4,2.0,.05],[-.68,1.6,0],[-.83,1.0,.02]],[[0,1.35,.1],[.22,1.0,0],[.25,.58,0],[.28,.08,.05]],[[0,1.35,.1],[-.22,1.0,0],[-.25,.58,0],[-.28,.08,.05]]].map(p=>curve(p));
const spread=pcol(170,.024,man,['#facc15','#f97316','#4ade80'],false);
function nourish(t,a){spread.visible=a>0;if(!a)return;for(let i=0;i<170;i++){const u=fr(rnd(i,3)+t*.25);const p=nPaths[i%5].getPointAt(u);setP(spread,i,p.x+(rnd(i,4)-.5)*.09,p.y+(rnd(i,5)-.5)*.09,p.z+(rnd(i,6)-.5)*.09,a*ss(0,.06,u)*(1-ss(.92,1,u)));}done(spread);}

// ================= MOUTH WORLD =================
const MX=40;const mw=world('mouth',MX,'#fef3c7');floorOf(mw,'#fde68a');
const head=new THREE.Group();head.position.set(0,3.5,0);mw.add(head);
const skinM=M('#f5c29b',{side:THREE.DoubleSide}),gumM=M('#f9739a',{roughness:.4}),inM=M('#e0567c',{roughness:.6,side:THREE.DoubleSide}),toothM=M('#fffdf5',{roughness:.2});
const HR=1.95;mesh(new THREE.SphereGeometry(HR,48,24,0,TAU,0,PI/2),skinM,head);mesh(new THREE.SphereGeometry(HR*1.04,48,20,0,TAU,0,PI/2.9),M('#1f2937'),head,[0,.03,-.12],[-.25,0,0]);
for(let i=0;i<5;i++)mesh(new THREE.ConeGeometry(.2,.6,10),M('#1f2937'),head,[-.6+i*.3,2.05-.08*Math.abs(i-2),.1],[.2,0,.3-i*.15]);
for(const s of [-1,1]){mesh(new THREE.SphereGeometry(.3,24,18),M('#ffffff'),head,[s*.6,.85,1.5]);mesh(new THREE.SphereGeometry(.16,18,14),M('#111827',{roughness:.2}),head,[s*.58,.85,1.72]);mesh(new THREE.SphereGeometry(.05,10,8),M('#ffffff'),head,[s*.54,.92,1.87]);mesh(new THREE.SphereGeometry(.33,20,14),skinM,head,[s*1.95,.35,0]).scale.set(.5,1,.7);}
mesh(new THREE.SphereGeometry(.24,20,16),skinM,head,[0,.45,1.9]);
mesh(new THREE.CircleGeometry(HR*.985,48),inM,head,[0,-.005,0],[PI/2,0,0]);
const jaw=new THREE.Group();jaw.position.set(0,0,-1.5);head.add(jaw);
{const lo=mesh(new THREE.SphereGeometry(HR,48,24,0,TAU,PI/2,PI/2),skinM,jaw,[0,-.02,1.5]);lo.scale.y=.6;mesh(new THREE.CircleGeometry(HR*.985,48),inM,jaw,[0,-.01,1.5],[-PI/2,0,0]);}
function arch(parent,z0,up){const pts=[];for(let k=0;k<=24;k++){const f=-1.85+3.7*k/24;pts.push([Math.sin(f)*1.5,up*.06,z0+Math.cos(f)*1.5]);}const g=tube(pts,.21,gumM,parent,false,60);
 for(let k=0;k<13;k++){const f=-1.74+3.48*k/12,fr0=Math.abs(k-6)<=2;const w=fr0?.36:.42,h=fr0?.44:.36,d=fr0?.18:.42;mesh(new RoundedBoxGeometry(w,h,d,3,.08),toothM,parent,[Math.sin(f)*1.5,up*(.16+h/2),z0+Math.cos(f)*1.5],[0,f,0]);}}
arch(head,0,-1);arch(jaw,1.5,1);
const tongue=mesh(new THREE.SphereGeometry(1,36,20),M('#ff7d9c',{roughness:.45}),jaw,[0,.1,1.55]);tongue.scale.set(.85,.24,1.15);
anchor('incA',head,[.2,-.45,1.62]);anchor('molA',head,[1.5,-.4,.45]);anchor('tongueA',jaw,[.35,.28,2.3]);anchor('salA',jaw,[-.75,.35,2.35]);
const bite=makeApple(head,.62);
const bits=pcol(60,.17,head,['#fff3c4','#fde68a','#fff3c4','#ef4444']),saliva=pcol(70,.05,head,'#7dd3fc');
const ball=mesh(new THREE.SphereGeometry(.38,28,20),M('#f2b872',{roughness:.4}),head);anchor('ballA',ball,[.2,.1,.3]);
head.traverse(o=>{o.castShadow=false;if(o.parent===jaw||o===tongue)o.receiveShadow=false;});
const yJ=(z,o,h=0)=>-(z+1.5)*Math.sin(o)+h*Math.cos(o);
function mouth(t,o,{biteU=-1,chew=0,sal=0,ballK=0,ghost=0}={}){jaw.rotation.x=o;skinM.transparent=ghost>0;skinM.opacity=1-.78*ghost;skinM.depthWrite=ghost<.5;
 bite.visible=biteU>=0&&biteU<1;if(bite.visible){const z=lerp([3.0],[1.35],ss(0,.6,biteU))[0];bite.position.set(0,yJ(1.5,o,.0)*.5,z);bite.rotation.set(.35,0,.25);bite.scale.setScalar(1-.25*ss(.6,1,biteU));}
 bits.visible=chew>0;if(chew>0){const sz=1.15-.62*ss(.1,1,chew);for(let i=0;i<60;i++){const s=i%2?1:-1;const z=-.3+1.2*rnd(i,11);const x=s*(1.36+.26*(rnd(i,12)-.5)+.08*Math.sin(t*7+i));const y=yJ(z,o,.5)*(.15+.8*rnd(i,13))-.5*(1-rnd(i,13))*.4-.25;
   const p=V(x,y,z).lerp(ball.position.clone().set((rnd(i,14)-.5)*.5,yJ(.5,o,.62)+(rnd(i,15)-.5)*.2,.5+(rnd(i,16)-.5)*.5),ss(0,.7,ballK));setP(bits,i,p.x,p.y,p.z,sz*(1-ss(.6,1,ballK)));}done(bits);}
 ball.visible=ballK>.5;if(ball.visible){ball.position.set(0,yJ(.6,o,.66),.6);ball.scale.set(1.1,.85,1.1).multiplyScalar(ss(.5,1,ballK));}
 saliva.visible=sal>0;if(sal>0){for(let i=0;i<70;i++){const u=fr(rnd(i,21)+t*.55);const s=i%2?1:-1;const z=-.1+1.9*rnd(i,22);const mx=Math.sqrt(Math.max(.05,1.2-(z>0?z*z*.4:0)));const x=s*(.45+(mx-.45)*rnd(i,23));const y0=-.05,y1=yJ(z,o,.25);setP(saliva,i,x,y0+(y1-y0)*u*u,z,sal*1.2*ss(0,.1,u)*(1-ss(.93,1,u)));}done(saliva);}}
// stone mill (chakki)
const mill=new THREE.Group();mill.position.set(7.2,0,0);mw.add(mill);
{const st=M('#94a3b8',{roughness:.9}),st2=M('#cbd5e1',{roughness:.9});mesh(new THREE.CylinderGeometry(1.75,1.85,.18,48),M('#d6a46a'),mill,[0,.09,0]);mesh(new THREE.CylinderGeometry(1.1,1.15,.45,48),st,mill,[0,.42,0]);}
const stone=new THREE.Group();stone.position.set(0,.95,0);mill.add(stone);
{const st2=M('#cbd5e1',{roughness:.9});mesh(new THREE.CylinderGeometry(1.08,1.08,.48,48),st2,stone);for(let i=0;i<10;i++){const a=i/10*TAU;mesh(new THREE.BoxGeometry(.05,.02,.6),M('#94a3b8'),stone,[Math.sin(a)*.68,.245,Math.cos(a)*.68],[0,a,0]);}mesh(new THREE.CylinderGeometry(.27,.27,.03,24),M('#334155'),stone,[0,.24,0]);limb([.82,.24,0],[.82,.8,0],.07,M('#92400e'),stone);}
const wheat=pcol(40,.06,mill,'#d99a2b'),flour=pcol(150,.055,mill,'#ffffff');for(const a of [0,2.1,4.2])0;
{const bowl=mesh(new THREE.TorusGeometry(1.5,.18,14,48),M('#fffbeb',{roughness:1}),mill,[0,.2,0],[PI/2,0,0]);bowl.scale.z=.8;}
anchor('millA',mill,[-.7,1.2,.6]);anchor('flourA',mill,[1.2,.32,.95]);
function millRun(t){stone.rotation.y=t*2.4;for(let i=0;i<40;i++){const u=fr(rnd(i,31)+t*.7);setP(wheat,i,(rnd(i,32)-.5)*.35,2.5-1.35*u,(rnd(i,33)-.5)*.35,1-ss(.92,1,u));}for(let i=0;i<150;i++){const u=fr(rnd(i,34)+t*.6),a=rnd(i,35)*TAU,r=1.1+.38*u;setP(flour,i,Math.cos(a)*r,.68-.42*u*u,Math.sin(a)*r,ss(0,.1,u));}done(wheat);done(flour);}

// ================= PIPE WORLD =================
const PX=60;const pw_=world('pipe',PX,'#dbeafe');floorOf(pw_,'#bfdbfe');
const PT=6.0,PB=1.15,PR=.62;const pP=s=>V(0,PT+(PB-PT)*s,0);
const pipe=sweep(pP,()=>PR,M('#fb8f9f',{roughness:.45}),pw_,{n:110,m:30,th:.2,open:.05});
{const st=mesh(new THREE.SphereGeometry(1.5,40,24,0,TAU,0,PI/2),M('#fb7185',{roughness:.5}),pw_,[.3,0,-.15]);st.scale.set(1.2,.78,.9);}
const pBol=mesh(new THREE.SphereGeometry(.46,28,20),M('#f2b872',{roughness:.45}),pw_);anchor('pBolA',pBol,[-.2,0,.4]);const sqA=anchor('sqA',pw_,[0,4,.2]);anchor('pipeA',pw_,[.7,4.6,.15]);
for(let i=0;i<9;i++){const a=rnd(i,41)*TAU,b=rnd(i,42)*PI;mesh(new THREE.SphereGeometry(.09,10,8),M(i%3?'#ef4444':'#fff3c4'),pBol,[Math.cos(a)*Math.sin(b)*.42,Math.cos(b)*.42,Math.abs(Math.sin(a)*Math.sin(b))*.42]);}
function pipeRun(u,sq=1){const y=PT-.15+(PB-PT-.1)*u;pBol.visible=u>0&&u<1;pBol.position.set(0,y,.06);pBol.scale.set(1,1.15,1);const yc=y+.72;
 pipe.userData.upd(pP,s=>{const yy=PT+(PB-PT)*s;return PR*(1-.66*sq*bump(yy,yc,.36)+.06*bump(yy,y,.4));});sqA.position.set(.42,Math.min(PT-.1,yc),.12);}
// toothpaste
const paste=new THREE.Group();paste.position.set(4.6,0,0);pw_.add(paste);
const tP=s=>V(0,5.4-2.9*s,0);const tR=(pin)=>(s,a)=>{const y=5.4-2.9*s;const flat=pw(s,[[0,.05],[.6,.42],[.9,.55],[1,.3]]);const above=ss(pin-.15,pin+.5,y);const rz=flat*(1-above)+.06*above,rx=pw(s,[[0,.72],[.9,.62],[1,.3]]);return 1/Math.sqrt((Math.cos(a)/rx)**2+(Math.sin(a)/rz)**2);};
const tubeM=sweep(tP,tR(9),M('#38bdf8',{roughness:.35}),paste,{n:60,m:40});mesh(new THREE.BoxGeometry(1.5,.22,.12),M('#0284c7'),paste,[0,5.45,0]);mesh(new THREE.CylinderGeometry(.2,.2,.35,20),M('#ffffff'),paste,[0,2.38,0]);
const fingers=new THREE.Group();paste.add(fingers);for(const s of [-1,1])mesh(new THREE.CapsuleGeometry(.17,1.5,8,16),M('#f5c29b'),fingers,[0,0,s*.24],[0,0,PI/2]);
const pst=mesh(new THREE.CylinderGeometry(.13,.15,1,18),M('#fdf2f8',{roughness:.3}),paste);const blob=mesh(new THREE.SphereGeometry(.24,20,14),M('#fdf2f8',{roughness:.3}),paste);blob.scale.set(1.8,.55,.8);
mesh(new RoundedBoxGeometry(3.4,.22,.3,3,.08),M('#f97316'),paste,[1.2,.72,0]);for(let i=0;i<8;i++)for(let j=0;j<3;j++)mesh(new THREE.CylinderGeometry(.045,.045,.34,6),M('#ffffff'),paste,[-.42+i*.12,.98,-.1+j*.1]);
anchor('pasteA',paste,[.5,4.6,.2]);
function pasteRun(k){const pin=5.2-1.9*k;tubeM.userData.upd(tP,tR(pin));fingers.position.y=pin+.25;const L=Math.max(.01,1.0*ss(0,.35,k));pst.scale.y=L;pst.position.y=2.22-L/2;blob.visible=k>.33;blob.position.set(0,1.2,0);const b=ss(.33,.9,k);blob.scale.set(.7+1.3*b,.3+.4*b,.6+.3*b);}

// ================= STOMACH WORLD =================
const SX=80;const sw=world('stomach',SX,'#ffe4e6');floorOf(sw,'#fecdd3');
const sC=curve([[.35,5.15,0],[1.1,4.35,0],[1.25,3.2,0],[.55,2.1,0],[-.7,1.75,0],[-1.75,2.0,0]]);const sP=s=>sC.getPoint(s);
const sBase=s=>pw(s,[[0,.03],[.08,.6],[.26,1.2],[.52,1.08],[.74,.76],[.9,.42],[1,.28]]);
let sF=1,sW=0,sT=0;const sR=(s,a)=>sBase(s)*(.7+.3*sF)*(1-.2*sW*(.5+.5*Math.sin(TAU*(2.3*s-sT*.5)))*ss(.12,.3,s));
const stM=M('#fb7185',{roughness:.5});const stom=sweep(sP,sR,stM,sw,{n:110,m:40,th:.2,open:0});
{const pk=M('#fb923c',{roughness:.5});const e=curve([[-1.0,6.8,0],[-1.0,5.9,0],[-.75,5.2,.12],[.1,4.5,.3]]);sweep(s=>e.getPoint(s),()=>.3,pk,sw,{n:40,m:20,th:.12,open:0});const q=curve([[-1.75,2.0,0],[-2.4,2.05,0],[-2.9,1.6,0],[-2.95,.7,0]]);sweep(s=>q.getPoint(s),s=>pw(s,[[0,.26],[.4,.4],[1,.4]]),M('#fda4af',{roughness:.5}),sw,{n:40,m:20,th:.13,open:0});}
anchor('stA',sw,[2.35,3.5,0]);anchor('juiceA',sw,[1.5,3.4,-.2]);anchor('germA',sw,[-.3,2.0,.1]);anchor('soupA',sw,[-.45,1.7,.2]);
const soupM=M('#f6a94a',{roughness:.3,transparent:true,opacity:.6});const soup=sweep(s=>sP(.3+.68*s),(s,a)=>{const S=.3+.68*s;const r=sR(S,a)*.97*ss(0,.12,s);const z=Math.sin(a);return z>0?r/Math.sqrt(Math.cos(a)**2+(z/.12)**2):r;},soupM,sw,{n:60,m:36});
const chunk=pcol(170,.15,sw),juice=pcol(90,.055,sw,'#d9f99d'),drop=pcol(12,.16,sw,['#ef4444','#fff3c4']);const cA=new THREE.Color(),cB=new THREE.Color('#f0a04b');const cC=['#fff3c4','#ef4444','#fde68a','#fff3c4'];
const germs=[];for(let i=0;i<6;i++){const g=new THREE.Group();sw.add(g);const gm=M('#65a30d',{roughness:.5});mesh(new THREE.SphereGeometry(.15,18,14),gm,g);for(let k=0;k<10;k++){const a=k*2.4,b=Math.acos(1-2*(k+.5)/10);mesh(new THREE.SphereGeometry(.035,8,6),gm,g,[Math.cos(a)*Math.sin(b)*.18,Math.cos(b)*.18,Math.sin(a)*Math.sin(b)*.18]);}smiley(g,.15,.145);germs.push(g);}
const at=(s,rho,a)=>{const [p,nx,ny]=frame(sP,s);const r=sR(s,a)*rho;let z=Math.sin(a)*r;if(z>0)z*=.15;return V(p.x+nx*Math.cos(a)*r,p.y+ny*Math.cos(a)*r,p.z+z);};
function stomach(t,{fillK=1,mash=0,churn=0,juiceK=0,germK=0,enter=0}={}){sF=fillK;sW=churn;sT=t;stom.userData.upd();soup.visible=mash>.02;if(soup.visible){soupM.opacity=.85*mash;soup.userData.upd();}
 const vis=ss(.15,.9,fillK);for(let i=0;i<170;i++){const s0=.3+.58*rnd(i,51);const on=ss(0,.3,vis-(rnd(i,52)*.7));const s=s0+(.02+.07*churn)*Math.sin(t*1.7+i);const p=at(Math.min(.9,s),.82*Math.sqrt(rnd(i,53)),rnd(i,54)*TAU+t*(.1+.7*churn)*(i%2?1:-1));cA.set(cC[i%4]).lerp(cB,mash);chunk.setColorAt(i,cA);setP(chunk,i,p.x,p.y,p.z,on*(1.1-.65*mash));}done(chunk);chunk.instanceColor.needsUpdate=true;
 juice.visible=juiceK>0;if(juiceK>0){for(let i=0;i<90;i++){const u=fr(rnd(i,55)+t*.45);const p=at(.12+.7*rnd(i,56),.97-.6*u,rnd(i,57)*TAU);setP(juice,i,p.x,p.y-.35*u*u,p.z+.05,juiceK*1.3*ss(0,.15,u)*(1-ss(.8,1,u)));}done(juice);}
 germs.forEach((g,i)=>{g.visible=germK>0;const p=at(.5+.38*i/6,.45,1.2+Math.sin(t+i));g.position.set(p.x,p.y,.25);g.scale.setScalar(Math.max(.001,germK));g.rotation.z=Math.sin(t*8+i)*.3;});
 drop.visible=enter>0;if(enter>0){for(let i=0;i<12;i++){const u=fr(i/12+t*.4);const p=u<.5?V(-1.0+.25*ss(.2,.5,u),6.8-3.3*u,.05):V(-.75,5.15,.05).lerp(V(.7,3.6,.05),(u-.5)*2);setP(drop,i,p.x,p.y,p.z,enter*(1-ss(.92,1,u)));}done(drop);}}
// butter-milk pot
const pot=new THREE.Group();pot.position.set(6.6,0,0);sw.add(pot);
{mesh(new THREE.LatheGeometry([[.001,0],[.7,.02],[1.15,.45],[1.3,1.0],[1.1,1.5],[.85,1.75],[.95,1.95]].map(p=>new THREE.Vector2(...p)),44),M('#c2683a',{roughness:.8,side:THREE.DoubleSide}),pot);for(let i=0;i<16;i++){const a=i/16*TAU;mesh(new THREE.SphereGeometry(.06,10,8),M('#fef3c7'),pot,[Math.cos(a)*1.29,1.02,Math.sin(a)*1.29]);}
 mesh(new THREE.CylinderGeometry(.93,.9,.05,40),M('#fffef5',{roughness:.3}),pot,[0,1.72,0]);}
const rod=new THREE.Group();pot.add(rod);limb([0,1.2,0],[0,4.2,0],.08,M('#a16207'),rod);for(let i=0;i<6;i++){const a=i/6*TAU;limb([0,1.76,0],[Math.cos(a)*.42,1.8,Math.sin(a)*.42],.06,M('#ca8a04'),rod);}mesh(new THREE.TorusGeometry(.1,.05,8,20),M('#ef4444'),rod,[0,3.3,0],[PI/2,0,0]);mesh(new THREE.TorusGeometry(.1,.05,8,20),M('#ef4444'),rod,[0,3.42,0],[PI/2,0,0]);
const froth=pcol(40,.09,pot,'#ffffff');tube([[-2.2,3.35,.5],[-.8,3.38,.2],[-.1,3.36,.1]],.03,M('#fbbf24'),pot,false,20);tube([[2.2,3.4,.5],[.8,3.4,.2],[.1,3.4,.1]],.03,M('#fbbf24'),pot,false,20);
anchor('whiskA',rod,[0,2.7,.05]);
function whisk(t){rod.rotation.y=Math.sin(t*4)*3.2;for(let i=0;i<40;i++){const a=rnd(i,61)*TAU+Math.sin(t*4)*.8,r=.15+.68*rnd(i,62);setP(froth,i,Math.cos(a)*r,1.76+.05*Math.abs(Math.sin(t*6+i)),Math.sin(a)*r,.6+.6*rnd(i,63));}done(froth);}

// ================= LENGTH WORLD (6 m long intestine + people lying in a row) =================
const LX=100;const lw=world('length',LX,'#dcfce7');floorOf(lw,'#a7e3b5');
const mean=u=>{const L=u*4,r=Math.min(3,Math.floor(L)),f=L-r;const d=r%2?-1:1;const e=Math.min(1,f/.82);if(f<.82)return V(d*(-.7+1.4*e),2.3-r*.42,0);const a=(f-.82)/.18*PI;return V(d*(.7+.21*Math.sin(a)),2.3-r*.42-.21*(1-Math.cos(a)),0);};
let lk=0;const lP=s=>mean(s).lerp(V(-3+6*s,1.35,.1),lk);const longG=sweep(lP,()=>.17,M('#fda4af',{roughness:.4}),lw,{n:240,m:18});anchor('lenA',lw,[0,1.5,.2]);
mesh(new RoundedBoxGeometry(6.5,.1,1.2,3,.04),M('#fef9c3'),lw,[0,.06,.1]);
const ppl=[['#0ea5e9',1.36,-3],['#f97316',1.36,-1.3],['#8b5cf6',1.36,.4],['#ef4444',.72,2.1]].map(([c,s,x])=>{const k=makeKid(lw,c);k.scale.setScalar(s);k.rotation.z=PI/2;k.position.set(x+1.22*s+.02,.45,.1);k.userData.x=k.position.x;for(const z of [-1,1])mesh(new THREE.CapsuleGeometry(.07,.12,6,10),M('#1e3a8a'),k,[z*.1,.12,0]);return k;});
for(let i=0;i<=6;i++)mesh(new THREE.BoxGeometry(.04,.22,.04),M('#166534'),lw,[-3+i,1.75,.1]);mesh(new THREE.BoxGeometry(6.04,.04,.04),M('#166534'),lw,[0,1.75,.1]);

// ================= VILLI WORLD =================
const VX=120;const vw=world('villi',VX,'#ffe4e6');
{mesh(new THREE.PlaneGeometry(30,12),M('#fecdd3'),vw,[0,3,-5]).castShadow=false;const bl=mesh(new RoundedBoxGeometry(11,1.7,4.2,3,.1),M('#fb7f95',{roughness:.6}),vw,[0,.65,-1.35]);}
const fing=[];const vilM=M('#fda4b8',{roughness:.45}),vilF=new THREE.MeshPhysicalMaterial({color:'#fda4b8',roughness:.3,transparent:true,opacity:.42,depthWrite:false});
for(let r=0;r<4;r++)for(let i=0;i<11;i++){const g=new THREE.Group();g.position.set(-4.75+i*.95+(r%2)*.45,1.45,.35-r*.85);vw.add(g);const b=mesh(new THREE.CapsuleGeometry(.3,1.25,10,20),r?vilM:vilF,g,[0,.62,0]);if(!r){b.castShadow=false;b.renderOrder=4;tube([[-.12,-.2,0],[-.12,.9,0],[-.06,1.2,0],[.06,1.2,0],[.12,.9,0],[.12,-.2,0]],.045,M('#ef4444'),g,false,30);}g.userData.r=r;fing.push(g);}
const front=fing.filter(g=>g.userData.r===0);
tube([[-6,.72,.95],[0,.66,1.0],[6,.72,.95]],.26,new THREE.MeshPhysicalMaterial({color:'#fca5a5',roughness:.2,transparent:true,opacity:.5,depthWrite:false}),vw,false,40).renderOrder=4;
const rbc=pcol(46,.13,vw,'#e11d2e'),nut=pcol(150,.085,vw,['#facc15','#f97316','#22c55e','#38bdf8']);
anchor('nutA',vw,[.6,3.9,.4]);anchor('villA',front[6],[0,1.35,.25]);anchor('vesA',vw,[-.5,.7,1.2]);
function villi(t,ab){fing.forEach((g,i)=>{g.rotation.z=.1*Math.sin(t*1.8+g.position.x*.9);g.rotation.x=.05*Math.sin(t*1.5+i);});
 for(let i=0;i<46;i++){const u=fr(rnd(i,71)+t*.06);setP(rbc,i,-6+12*u,.7+(rnd(i,72)-.5)*.2,.97+(rnd(i,73)-.5)*.2,1);}done(rbc);
 for(let i=0;i<150;i++){const u=fr(rnd(i,74)+t*.11);const y0=3.35+1.1*rnd(i,75),z0=.7-1.8*rnd(i,76);const f=front[i%11],fx=f.position.x;let p;
  if(rnd(i,77)<ab){const tip=V(fx+(rnd(i,78)-.5)*.15,2.85,.35);const a=V(fx-2.2,y0,z0);if(u<.4)p=a.lerp(tip,ss(0,.4,u));else if(u<.68)p=tip.lerp(V(fx+.1,.85,.55),ss(.4,.68,u));else p=V(fx+.1,.75,1.02).lerp(V(fx+2.6,.72,1.05),(u-.68)/.32);}
  else p=V(-6+12*u,y0+.12*Math.sin(t*2+i),z0);setP(nut,i,p.x,p.y,p.z,ss(0,.06,u)*(1-ss(.94,1,u)));}done(nut);}
// towel drinks water
const tw=new THREE.Group();tw.position.set(14,0,0);vw.add(tw);
{mesh(new THREE.CylinderGeometry(3,3,.1,40),M('#fef3c7'),tw,[0,.05,0]);for(const s of [-1,1])limb([s*1.5,.1,-.1],[s*1.5,3.9,-.1],.07,M('#a16207'),tw);limb([-1.65,3.9,-.1],[1.65,3.9,-.1],.07,M('#a16207'),tw);
 mesh(new THREE.CylinderGeometry(1.45,1.15,.8,44,1,true),glassM('#e0f2fe',.45),tw,[0,.5,.1]);mesh(new THREE.TorusGeometry(1.45,.05,8,44),M('#ffffff'),tw,[0,.9,.1],[PI/2,0,0]);
 mesh(new RoundedBoxGeometry(1.9,3.45,.16,3,.06),M('#fde047',{roughness:1}),tw,[0,2.28,-.02]);for(const y of [3.2,3.5])mesh(new THREE.BoxGeometry(1.92,.1,.17),M('#f97316'),tw,[0,y,-.02]);}
const twW=mesh(new THREE.CylinderGeometry(1.36,1.13,.55,44),M('#38bdf8',{transparent:true,opacity:.75}),tw,[0,.42,.1]);const wet=mesh(new THREE.BoxGeometry(1.93,1,.18),M('#0ea5e9',{roughness:.8,transparent:true,opacity:.75}),tw);const up=pcol(40,.05,tw,'#e0f2fe');
anchor('towelA',tw,[-.8,2.6,.1]);
function towel(t,k){const h=.3+1.9*k;wet.scale.y=h;wet.position.set(0,.6+h/2,-.02);twW.scale.y=1-.55*k;twW.position.y=.15+.275*(1-.55*k);for(let i=0;i<40;i++){const u=fr(rnd(i,81)+t*.5);setP(up,i,(rnd(i,82)-.5)*1.7,.7+h*u,.1,(1-ss(.8,1,u)));}done(up);}

// ================= COLON WORLD =================
const CX=140;const cw=world('colon',CX,'#ede9fe');floorOf(cw,'#ddd6fe');
const cP=s=>V(-4.6+9.2*s,2.5,0);const cR=(t)=>s=>1.12*(1-.17*Math.abs(Math.cos(s*PI*5)))*(1+.03*Math.sin(TAU*(s*2-t*.3)));const col=sweep(cP,cR(0),M('#c79bf2',{roughness:.5}),cw,{n:140,m:36,th:.2,open:0});
tube([[-5,4.25,-.1],[0,4.32,-.1],[5,4.25,-.1]],.2,new THREE.MeshPhysicalMaterial({color:'#fca5a5',roughness:.2,transparent:true,opacity:.6,depthWrite:false}),cw,false,40);
const lump=pcol(110,.2,cw),wat=pcol(90,.065,cw,'#38bdf8');anchor('colW',cw,[.8,3.8,.1]);anchor('wasteA',cw,[1.6,2.0,.4]);
const bac=[];['#4ade80','#fbbf24','#38bdf8','#fb7185','#a3e635','#fb923c','#22d3ee','#f472b6'].forEach((c,i)=>{const g=new THREE.Group();cw.add(g);mesh(new THREE.CapsuleGeometry(.16,.24,8,16),M(c,{roughness:.35}),g,[0,0,0],[0,0,PI/2]);smiley(g,.24,.15);bac.push(g);});anchor('bacA',bac[2],[0,-.1,.1]);
const c1=new THREE.Color('#d9b36c'),c2=new THREE.Color('#9a7b3f');
function colon(t,w,b){col.userData.upd(cP,cR(t));for(let i=0;i<110;i++){const u=fr(rnd(i,91)+t*.02);const x=-4.4+8.7*u;const a=PI+rnd(i,92)*PI,rr=.72*Math.sqrt(rnd(i,93));const q=.6+.4*(1-u);setP(lump,i,x,2.5-.32+Math.sin(a)*rr*.7*q,Math.cos(a)*rr*.45-.12,1.15);cA.copy(c1).lerp(c2,u);lump.setColorAt(i,cA);}done(lump);lump.instanceColor.needsUpdate=true;
 wat.visible=w>0;if(w>0){for(let i=0;i<90;i++){const u=fr(rnd(i,94)+t*.3);const x=-4+8*rnd(i,95);setP(wat,i,x+.1*Math.sin(t*3+i),2.3+1.95*u,.25-.3*u,w*1.2*ss(0,.1,u)*(1-ss(.93,1,u)));}done(wat);}
 bac.forEach((g,i)=>{g.visible=b>0;g.scale.setScalar(Math.max(.001,b*1.25));g.position.set(-2.6+i*.75,2.95+.25*Math.sin(t*1.6+i*1.9)-(i%2)*.35,.45);g.rotation.z=.3*Math.sin(t*2+i);});}
// wringing a wet cloth
const cl=new THREE.Group();cl.position.set(12,0,0);cw.add(cl);let tw1=0;
const clP=s=>V(-1.5+3*s,3.2-.12*Math.sin(s*PI),0);const clR=(s,a)=>pw(s,[[0,.36],[.5,.36-.13*tw1],[1,.36]])*(1+.22*Math.cos(3*a+(s-.5)*18*tw1));const cloth=sweep(clP,clR,M('#60a5fa',{roughness:.9}),cl,{n:110,m:48});
const hands=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*1.55,3.2,0);cl.add(g);const sk=M('#f5c29b');mesh(new THREE.SphereGeometry(.42,24,18),sk,g).scale.set(.8,1,1);for(let i=0;i<4;i++)mesh(new THREE.CapsuleGeometry(.1,.3,6,10),sk,g,[-s*.12+s*.0+(i-1.5)*.17,.12,.36],[.5,0,0]);limb([s*.3,-.05,0],[s*1.6,-.7,-.2],.25,sk,g);limb([s*1.1,-.45,-.13],[s*2.1,-.95,-.3],.36,M('#f97316'),g);return g;});
mesh(new THREE.CylinderGeometry(1.15,.85,.95,44,1,true),M('#f472b6',{side:THREE.DoubleSide}),cl,[0,.48,0]);const bkW=mesh(new THREE.CylinderGeometry(1.05,.88,.05,44),M('#38bdf8'),cl,[0,.6,0]);const drip=pcol(70,.06,cl,'#38bdf8');anchor('clothA',cl,[-.2,3.35,.2]);
function wring(t,k){tw1=k;cloth.userData.upd();hands[0].rotation.x=-.9*k;hands[1].rotation.x=.9*k;for(let i=0;i<70;i++){const u=fr(rnd(i,96)+t*1.1);setP(drip,i,-.7+1.4*rnd(i,97),2.9-2.25*u*u,(rnd(i,98)-.5)*.25,k*(1-ss(.93,1,u)));}done(drip);bkW.position.y=.55+.2*k;}

// ================= BATHROOM =================
const HX=160;const hw=world('bath',HX,'#cffafe');
{mesh(new THREE.PlaneGeometry(16,14),M('#e2e8f0'),hw,[0,0,0],[-PI/2,0,0]).castShadow=false;mesh(new THREE.PlaneGeometry(16,6),M('#a5f3fc'),hw,[0,3,-1.8]).castShadow=false;for(let i=0;i<17;i++)mesh(new THREE.BoxGeometry(.025,6,.01),M('#ecfeff'),hw,[-8+i,3,-1.79]);for(let j=0;j<7;j++)mesh(new THREE.BoxGeometry(16,.025,.01),M('#ecfeff'),hw,[0,j*.8,-1.79]);
 const wh=M('#ffffff',{roughness:.2});const to=new THREE.Group();to.position.set(-2.1,0,-.7);to.rotation.y=.35;hw.add(to);
 mesh(new THREE.LatheGeometry([[.3,0],[.26,.25],[.42,.55],[.48,.68],[.36,.68],[.25,.45],[.001,.35]].map(p=>new THREE.Vector2(...p)),36),M('#ffffff',{roughness:.2,side:THREE.DoubleSide}),to,[0,0,.15]).scale.z=1.2;mesh(new THREE.TorusGeometry(.4,.07,10,36),M('#7dd3fc'),to,[0,.71,.15],[PI/2,0,0]).scale.y=1.2;mesh(new RoundedBoxGeometry(.95,.75,.35,3,.06),wh,to,[0,1.0,-.6]);const li=mesh(new THREE.CylinderGeometry(.44,.44,.05,36),M('#7dd3fc'),to,[0,1.12,-.36],[PI/2-.12,0,0]);li.scale.z=1.1;mesh(new THREE.CylinderGeometry(.08,.08,.05,16),M('#94a3b8',{metalness:.6}),to,[0,1.4,-.6]);anchor('toiletA',to,[-.2,.9,.3]);
 mesh(new THREE.CylinderGeometry(.14,.2,.62,24),wh,hw,[1.2,.31,-.5]);mesh(new THREE.LatheGeometry([[.001,0],[.3,.03],[.55,.2],[.6,.3],[.5,.3],[.3,.12],[.001,.1]].map(p=>new THREE.Vector2(...p)),40),M('#ffffff',{roughness:.2,side:THREE.DoubleSide}),hw,[1.2,.58,-.4]);
 tube([[1.2,.85,-.9],[1.2,1.3,-.9],[1.2,1.4,-.75],[1.2,1.32,-.5]],.05,M('#94a3b8',{metalness:.6,roughness:.3}),hw,false,24);
 mesh(new RoundedBoxGeometry(.8,.06,.4,2,.02),wh,hw,[2.15,.86,-.6]);const so=mesh(new RoundedBoxGeometry(.3,.13,.2,4,.05),M('#f472b6',{roughness:.4}),hw,[2.05,.96,-.55]);anchor('soapA',so,[.05,.05,.08]);mesh(new THREE.CylinderGeometry(.55,.55,.04,40),M('#ffffff'),hw,[1.2,2.1,-1.75],[PI/2,0,0]);mesh(new THREE.CylinderGeometry(.48,.48,.05,40),M('#bae6fd',{metalness:.3,roughness:.1}),hw,[1.2,2.1,-1.745],[PI/2,0,0]);}
const hKid=makeKid(hw,'#22c55e');const tapW=pcol(50,.025,hw,'#38bdf8'),foam=pcol(60,.05,hw,'#ffffff');
function wash(t,k){hKid.position.set(.62,.18,.05);hKid.rotation.y=.95;hKid.userData.pose(t,{happy:1});aimArm(hKid.userData.arm,[.12+.04*Math.sin(t*9),.62,.4]);aimArm(hKid.userData.arm2,[-.02-.04*Math.sin(t*9),.62,.4]);
 for(let i=0;i<50;i++){const u=fr(rnd(i,101)+t*1.6);setP(tapW,i,1.2+(rnd(i,102)-.5)*.04,1.3-.58*u,-.48+(rnd(i,103)-.5)*.04,k);}done(tapW);
 for(let i=0;i<60;i++){const u=fr(rnd(i,104)+t*.35);const b=i%3===0;setP(foam,i,.98+(rnd(i,105)-.5)*.3+(b?.3*u:0),.84+(rnd(i,106)-.5)*.16+(b?1.1*u:0),-.18+(rnd(i,107)-.5)*.25,k*(b?.8*(1-ss(.85,1,u)):.7+.4*Math.sin(t*5+i)));}done(foam);}

// ================= TABLE =================
const TX=180;const tb=world('table',TX,'#fef9c3');
{mesh(new THREE.PlaneGeometry(16,14),M('#f2c48d'),tb,[0,0,0],[-PI/2,0,0]).castShadow=false;mesh(new THREE.PlaneGeometry(16,6),M('#bbf7d0'),tb,[0,3,-3]).castShadow=false;const wd=M('#c98a4b',{roughness:.6});mesh(new RoundedBoxGeometry(3.6,.1,1.3,3,.04),wd,tb,[0,.62,.55]);for(const [x,z] of [[-1.6,.05],[1.6,.05],[-1.6,1.05],[1.6,1.05]])mesh(new THREE.CylinderGeometry(.05,.05,.6,12),wd,tb,[x,.3,z]);
 mesh(new RoundedBoxGeometry(.7,.08,.5,3,.03),M('#60a5fa'),tb,[0,.32,-.45]);mesh(new RoundedBoxGeometry(.7,.85,.08,3,.03),M('#60a5fa'),tb,[0,.75,-.75]);}
const TY=.67;const plate=(x,z,r=.36)=>mesh(new THREE.LatheGeometry([[.001,.01],[r*.7,.015],[r,.06]].map(p=>new THREE.Vector2(...p)),36),M('#ffffff',{side:THREE.DoubleSide,roughness:.3}),tb,[x,TY,z]);
const good=new THREE.Group(),junk=new THREE.Group(),broom=new THREE.Group();tb.add(good,junk,broom);
plate(-1.1,.6,.46);plate(0,.75,.42);
makeApple(good,.15,[-1.25,TY+.17,.6]);mesh(new THREE.SphereGeometry(.14,20,16),M('#fb923c'),good,[-.93,TY+.16,.72]);{const b=curve([[-1.4,TY+.12,.85],[-1.2,TY+.08,.98],[-.95,TY+.1,.97],[-.82,TY+.2,.9]]);sweep(s=>b.getPoint(s),s=>pw(s,[[0,.015],[.2,.055],[.8,.055],[1,.015]]),M('#facc15'),good,{n:24,m:14});}
for(let i=0;i<9;i++)mesh(new THREE.SphereGeometry(.05,12,10),M('#7c3aed'),good,[-1.12+.07*(i%3),TY+.08+.07*Math.floor(i/3),.42+.03*(i%2)]);
{const gr=M('#16a34a',{roughness:.8});for(let k=0;k<3;k++){const g=new THREE.Group();g.position.set(-.2+k*.17,TY+.06,.66+.05*(k%2));good.add(g);mesh(new THREE.CylinderGeometry(.035,.05,.14,10),M('#86efac'),g,[0,.05,0]);for(let j=0;j<7;j++){const a=j/6*TAU;mesh(new THREE.SphereGeometry(.06,10,8),gr,g,[j<6?Math.cos(a)*.06:0,.15+(j<6?0:.05),j<6?Math.sin(a)*.06:0]);}}
 for(let k=0;k<3;k++){const c=mesh(new THREE.ConeGeometry(.045,.34,14),M('#f97316'),good,[-.05+k*.1,TY+.07,.95-.02*k],[0,0,PI/2+.15]);}}
mesh(new THREE.LatheGeometry([[.001,0],[.16,.01],[.3,.2],[.32,.22]].map(p=>new THREE.Vector2(...p)),36),M('#94a3b8',{metalness:.5,roughness:.3,side:THREE.DoubleSide}),good,[.75,TY,.75]);mesh(new THREE.CylinderGeometry(.28,.24,.03,36),M('#facc15',{roughness:.3}),good,[.75,TY+.17,.75]);for(let i=0;i<14;i++)mesh(new THREE.SphereGeometry(.02,8,6),M(i%3?'#eab308':'#22c55e'),good,[.75+(rnd(i,1)-.5)*.4,TY+.19,.75+(rnd(i,2)-.5)*.4]);
anchor('fruitA',good,[-1.2,TY+.3,.7]);anchor('vegA',good,[0,TY+.25,.72]);anchor('dalA',good,[.75,TY+.22,.85]);
const glassG=new THREE.Group();tb.add(glassG);mesh(new THREE.CylinderGeometry(.13,.105,.4,28,1,true),glassM('#bae6fd',.45),glassG,[0,.2,0]);const gWat=mesh(new THREE.CylinderGeometry(.115,.1,.3,28),M('#38bdf8',{transparent:true,opacity:.75}),glassG,[0,.16,0]);anchor('glassA',glassG,[.05,.25,.1]);
{const br=limb([0,.75,0],[0,2.3,0],.05,M('#a16207'),broom);mesh(new THREE.CylinderGeometry(.09,.12,.2,20),M('#ef4444'),broom,[0,.72,0]);for(let i=0;i<44;i++){const a=i*2.4,r=.32*Math.sqrt(i/44);limb([Math.cos(a)*r*.3,.65,Math.sin(a)*r*.3],[Math.cos(a)*r,.04,Math.sin(a)*r],.018,M(i%2?'#eab308':'#ca8a04'),broom);}broom.position.set(3.4,0,.6);}anchor('broomA',broom,[0,1.1,.06]);const dustP=pcol(30,.05,tb,'#a8a29e');
{const pk=mesh(new RoundedBoxGeometry(.42,.6,.16,4,.07),M('#ef4444',{roughness:.3,metalness:.2}),junk,[-.55,TY+.32,.8],[-.1,.2,0]);mesh(new THREE.CircleGeometry(.13,24),M('#fde047'),pk,[0,.02,.085]);for(let i=0;i<6;i++){const c=mesh(new THREE.CylinderGeometry(.09,.09,.012,18),M('#fcd34d'),junk,[-.75+i*.1,TY+.03+.012*(i%2),1.02+.03*(i%2)],[.15*(i%2),0,.1]);}
 mesh(new THREE.CylinderGeometry(.3,.3,.02,32),M('#ffffff'),junk,[.1,TY+.02,.85]);for(let i=0;i<5;i++)mesh(new THREE.SphereGeometry(.09,16,12),M(['#f59e0b','#fdba74'][i%2]),junk,[.1+Math.cos(i*1.26)*.14*(i<4?1:0),TY+(i<4?.11:.24),.85+Math.sin(i*1.26)*.14*(i<4?1:0)]);
 mesh(new THREE.LatheGeometry([[.001,0],[.13,.01],[.13,.4],[.05,.58],[.05,.68]].map(p=>new THREE.Vector2(...p)),28),M('#fb923c',{roughness:.2,transparent:true,opacity:.85}),junk,[.65,TY,.85]);mesh(new THREE.CylinderGeometry(.06,.06,.06,18),M('#ef4444'),junk,[.65,TY+.7,.85]);}
anchor('junkA',junk,[.1,TY+.45,.85]);
const tKid=makeKid(tb,'#f97316');anchor('tKidA',tKid,[-.18,.7,.15]);const mum=makeKid(tb,'#ec4899'),dad=makeKid(tb,'#2563eb');mum.scale.setScalar(1.45);dad.scale.setScalar(1.55);{const hair=M('#1f2937');mesh(new THREE.SphereGeometry(.12,16,12),hair,mum,[0,1.05,-.22]);for(const s of [-1,1])mesh(new THREE.CapsuleGeometry(.05,.18,6,10),hair,mum,[s*.2,.9,-.02]);}anchor('adA',mum,[0,1.15,.15]);
function table(t,{g=1,j=0,drink=0,ad=0,br=0,sad=0}={}){good.visible=g>0;good.scale.setScalar(1);junk.visible=j>0;junk.scale.set(1,1,1);tKid.position.set(0,.36,-.4);tKid.rotation.y=0;tKid.userData.pose(t,{happy:sad?.35:1});const u=tKid.userData;
 if(drink>0){const k=ss(0,1,drink);aimArm(u.arm,lerp([.5,.45,.45],[.05,.86,.3],k));glassG.position.set(...lerp([.72,.67,.25],[.04,1.13,-.04],k));glassG.rotation.x=-.9*k;gWat.scale.y=1-.4*k;}else{glassG.position.set(1.3,TY,.75);glassG.rotation.x=0;gWat.scale.y=1;aimArm(u.arm,[.35,.4,.35]);}aimArm(u.arm2,[-.35,.4,.35]);if(sad){aimArm(u.arm,[.06,.42,.26]);aimArm(u.arm2,[-.06,.45,.26]);}
 mum.visible=dad.visible=ad>0;mum.position.set(-1.35,0,-.7);mum.rotation.y=.6;dad.position.set(1.35,0,-.7);dad.rotation.y=-.6;mum.userData.pose(t,{happy:.8});dad.userData.pose(t,{happy:.8});
 broom.visible=dustP.visible=br>0;if(br){const sw=Math.sin(t*3);broom.rotation.z=.3*sw;broom.position.x=3.4+.3*sw;for(let i=0;i<30;i++){const q=fr(rnd(i,111)+t*.5);setP(dustP,i,3.6+1.3*q+rnd(i,112)*.3,.06+.35*Math.sin(q*PI)*rnd(i,113),.4+.6*rnd(i,114),1-ss(.7,1,q));}done(dustP);}}

// ================= reset + shots =================
const thA=makeApple(bw,.72,[-2.25,4.0,.6]);thA.rotation.z=.2;
function reset(){go('room');thA.visible=false;bolus.scale.setScalar(1);hemi.intensity=1.1;sun.intensity=1.6;fill.intensity=1.0;kid.userData.arm.quaternion.identity();kid.userData.arm2.quaternion.identity();kA.visible=false;kA.scale.setScalar(1);crumbs.visible=false;
 glow();travel(0);nourish(0,0);[tKid,hKid].forEach(k=>{k.userData.arm.quaternion.identity();k.userData.arm2.quaternion.identity();});document.getElementById('badge').style.display='none';}
const SH={};
SH.intro=(t,d,c)=>{const e=cueT(c,'eat',d*.12),cr=cueT(c,'crunch',d*.2),gn=cueT(c,'gone',d*.33),wh=cueT(c,'where',d*.42),pa=cueT(c,'path',d*.52),i0=cueT(c,'inside',d*.72);
 if(t<wh-.2){kidStand(t,{happy:1,wave:t<e-1?1:0});const a=ss(e-1,e+.1,t);if(t>e-1){const nib=t>cr-.1&&t<gn?.025*Math.sin(t*14):0;const p=lerp([.42,.6,.38],[.05,.86+nib,.36],a);kA.visible=t<gn+.3;kA.position.set(...p);kA.scale.setScalar(Math.max(.01,(1-.45*ss(cr,gn,t))*(1-ss(gn,gn+.3,t))));aimArm(kid.userData.arm,[p[0]+.05,p[1]-.06,p[2]-.05]);
   if(t>gn+.4)kid.userData.arm.rotation.set(0,0,2.2),kid.userData.arm2.rotation.set(0,0,-2.2);}
  crumbs.visible=t>cr&&t<gn+.3;if(crumbs.visible){for(let i=0;i<16;i++){const u=fr(rnd(i,7)+t*1.4);setP(crumbs,i,.05+(rnd(i,8)-.5)*.35*u,.88-.5*u*u,.33+.2*u*rnd(i,9),1-ss(.8,1,u));}done(crumbs);}
  camPath(t,[[0,[.5,1.25,3.6],[0,.85,.3]],[e,[.3,1.05,1.9],[0,.85,.3]],[gn,[.2,1.0,1.6],[0,.85,.3]],[wh-.2,[0,1.1,2.4],[0,.8,.3]]]);}
 else{go('body');travel(ss(pa-.4,d,t)*.98+.005);camPath(t,K(BX,[[wh-.2,[0,3.4,8.4],[0,3.1,0]],[pa,[0,3.8,5.2],[0,3.7,0]],[i0,[.4,3.4,4.0],[0,3.3,0]],[d,[-.3,3.2,3.8],[0,3.1,0]]]));}
 titleOverlay(t,d,'खाना पेट में कहाँ जाता है?','3D में देखो सेब का सफ़र');};
const KM=k=>K(MX,k.map(([t,p,q])=>q[0]<5?[t,[p[0],p[1]+.75,p[2]],[q[0],q[1]+.75,q[2]]]:[t,p,q]));
SH.mouth=(t,d,c)=>{const f=cueT(c,'front',d*.07),b=cueT(c,'back',d*.15),m=cueT(c,'mill',d*.28),s=cueT(c,'saliva',d*.42),g=cueT(c,'tongue',d*.6),bl=cueT(c,'ball',d*.67),h=cueT(c,'habit',d*.76);go('mouth');millRun(t);
 const ch=.36+.13*Math.sin(t*6);let o=.55,op={};
 if(t<b-.3){const bu=(t-f+1.2)/2.6;o=bu<.55?.62:.62-.3*ss(.55,.75,bu)+.15*ss(.85,1,bu);op={biteU:Math.max(0,Math.min(.999,bu)),ghost:0};}
 else if(t<m-.3){o=ch;op={chew:.2+.4*ss(b,m,t),ghost:ss(b-.3,b+.6,t)};}
 else if(t<g-.2){o=.6;op={chew:.65,sal:ss(s-.3,s+.6,t),ghost:0};}
 else if(t<h-.2){o=.6+.25*ss(g-.2,g+.8,t);op={chew:.8,sal:1-ss(g,g+1,t),ballK:ss(g,bl+.4,t)};}
 else{o=ch;op={chew:.3+.6*ss(h,d,t),ghost:ss(h-.2,h+.5,t)};}
 mouth(t,o,op);
 camPath(t,KM([[0,[0,3.0,8.2],[0,2.7,0]],[f,[.4,2.3,5.6],[0,2.2,.6]],[b-.3,[.6,2.3,5.4],[0,2.2,.6]],[b+.8,[3.6,2.7,4.4],[.5,2.35,.4]],[m-.35,[3.9,2.7,4.1],[.5,2.35,.4]],[m+.4,[7.2,2.9,5.2],[7.2,1.1,0]],[s-.4,[7.5,2.6,4.8],[7.2,1.0,0]],[s+.5,[-.4,2.7,5.2],[0,2.0,.6]],[g+.6,[-.3,2.0,5.6],[0,1.7,.6]],[h-.2,[.3,2.0,5.0],[0,1.6,.6]],[h+.9,[3.7,2.7,4.8],[.45,2.4,.3]],[d,[3.2,2.8,5.8],[.3,2.5,.2]]]));};
SH.pipe=(t,d,c)=>{const sw=cueT(c,'swallow',d*.04),tu=cueT(c,'tube',d*.12),n=cueT(c,'name',d*.18),q=cueT(c,'squeeze',d*.3),p=cueT(c,'paste',d*.46),te=cueT(c,'ten',d*.6),ca=cueT(c,'care',d*.72),si=cueT(c,'sit',d*.86);
 if(t<n-.3){go('body');glow(ss(tu-.2,tu+.3,t),0,0,0,t);travel(.01+.12*ss(sw-.6,n,t));camPath(t,K(BX,[[0,[1.4,5.2,2.8],[0,5.0,0]],[tu,[1.0,4.9,2.7],[0,4.75,0]],[n-.3,[.6,4.7,2.8],[0,4.55,0]]]));return;}
 if(t<te-.3){go('pipe');pipeRun(t<q-.3?fr((t-n+.8)/5.2)*.98+.01:fr((t-q+.6)/5.2)*.98+.01);paste.visible=t>p-.5;pasteRun(ss(p-.2,p+3.2,t));
  camPath(t,K(PX,[[n-.3,[1.2,4.0,7.4],[0,3.4,0]],[q-.2,[.9,3.9,6.8],[0,3.5,0]],[q+.8,[.9,4.0,6.6],[0,3.7,0]],[p-.4,[.9,3.6,6.4],[0,3.4,0]],[p+.5,[5.0,3.6,7.4],[4.9,3.0,0]],[te-.3,[4.8,3.4,6.6],[4.8,2.8,0]]]));return;}
 if(t<ca-.2){go('body');const k=ss(te,ca-.3,t);glow(1-ss(.8,1,k),ss(.75,.95,k),0,0,t);travel(.02+.28*k);camPath(t,K(BX,[[te-.3,[.8,4.7,4.0],[0,4.4,0]],[ca-.2,[.8,4.2,3.4],[.1,4.1,0]]]));return;}
 go('table');table(t,{g:1});camPath(t,K(TX,[[ca-.2,[1.2,1.8,4.2],[0,.95,.1]],[si,[.8,1.5,3.0],[0,1.0,0]],[d,[.4,1.45,2.7],[0,1.0,0]]]));};
SH.stomach=(t,d,c)=>{const bg0=cueT(c,'bag',d*.1),f=cueT(c,'fill',d*.17),j=cueT(c,'juice',d*.27),ge=cueT(c,'germs',d*.35),ch=cueT(c,'churn',d*.42),w=cueT(c,'whisk',d*.52),so=cueT(c,'soup',d*.64),e=cueT(c,'empty',d*.76),gr=cueT(c,'growl',d*.82);go('stomach');whisk(t);pot.visible=t>w-.6&&t<so+.3;
 const ea=.06+.94*ss(f-.2,f+2.2,t);const emp=ss(e-.6,e+.8,t);
 stomach(t,{fillK:ea*(1-emp),mash:(.25*ss(ch,w,t)+.75*ss(so-.3,so+2.2,t))*(1-emp),churn:Math.max(ss(ch-.3,ch+.8,t)*(1-emp),.9*ss(gr-.3,gr+.2,t)),juiceK:ss(j-.3,j+.5,t)*(1-ss(so,so+1,t)),germK:ss(ge-1.0,ge-.4,t)*(1-ss(ge+.7,ge+2.0,t)),enter:ss(f-.8,f-.2,t)*(1-ss(j-.6,j,t))});
 if(t>=gr&&t<gr+3)show('badge','गुड़गुड़!',ss(gr,gr+.2,t));const sh=t>gr&&t<gr+2.5?.03*Math.sin(t*38):0;
 camPath(t,K(SX,[[0,[-.6,5.4,7.2],[-.2,4.6,0]],[bg0,[.2,3.8,8.6],[-.1,3.4,0]],[f+1.5,[.2,3.8,8.2],[-.1,3.4,0]],[j,[.8,3.6,6.2],[.6,3.2,0]],[ge+.4,[.2,2.9,5.6],[.2,2.6,0]],[ch-.2,[.2,3.2,6.0],[.2,2.8,0]],[ch+.8,[.1,3.5,7.8],[0,3.2,0]],[w-.4,[.1,3.5,7.8],[0,3.2,0]],[w+.5,[6.6,4.0,6.4],[6.6,2.1,0]],[so-.4,[6.8,3.8,6.0],[6.6,2.0,0]],[so+.6,[0,3.4,7.0],[-.1,2.9,0]],[e,[0,3.6,8.0],[0,3.2,0]],[d,[.3+sh,3.6,7.6],[0,3.2+sh,0]]]));};
SH.small=(t,d,c)=>{const g=cueT(c,'go',d*.02),n=cueT(c,'name',d*.1),l=cueT(c,'long',d*.18),p=cueT(c,'people',d*.24),co=cueT(c,'coil',d*.33),go_=cueT(c,'good',d*.4),f=cueT(c,'fingers',d*.52),a=cueT(c,'absorb',d*.6),to=cueT(c,'towel',d*.65),b=cueT(c,'blood',d*.75),bo=cueT(c,'body',d*.8),po=cueT(c,'power',d*.86);
 if(t<l-.9||(t>=co-.6&&t<go_-.3)){go('body');glow(0,0,1,0,t);if(t<l){travel(.3+.2*ss(0,l-.9,t));camPath(t,K(BX,[[0,[.6,3.8,3.6],[0,3.6,0]],[n,[.4,3.1,3.0],[0,2.9,0]],[l-.9,[.2,3.0,2.7],[0,2.85,0]]]));}else{travel(.38+.32*ss(co-.6,go_,t));camPath(t,K(BX,[[co-.6,[-.5,3.1,2.6],[0,2.85,0]],[go_-.3,[.5,3.0,2.5],[0,2.85,0]]]));}return;}
 if(t<co){go('length');lk=ss(l-.5,l+1.5,t);longG.userData.upd();ppl.forEach((k,i)=>{const u=ss(p-.7+i*.22,p-.2+i*.22,t);k.visible=u>0;k.position.y=.45+1.6*(1-u);k.userData.pose(t,{happy:1});});camPath(t,K(LX,[[l-.9,[0,2.1,4.2],[0,1.7,0]],[l+.6,[0,2.0,6.0],[0,1.2,0]],[co,[.2,2.0,5.6],[0,1.05,0]]]));return;}
 if(t>=to-.3&&t<b-.3){go('villi');towel(t,ss(to-.1,to+2.6,t));camPath(t,K(VX,[[to-.3,[14.6,2.8,6.4],[14,1.9,0]],[b-.3,[14.3,2.5,5.6],[14,1.8,0]]]));return;}
 if(t<bo-.3){go('villi');villi(t,t>=a-.3?1:ss(f,a,t));camPath(t,K(VX,[[go_-.3,[-.6,4.4,6.6],[0,3.0,0]],[f-.3,[-.2,4.0,6.0],[0,2.9,0]],[f+.8,[.6,3.3,4.8],[.6,2.3,.2]],[to-.3,[.9,3.0,4.6],[.7,2.1,.2]],[b-.29,[.3,2.4,4.8],[0,1.5,.4]],[bo-.3,[-.2,2.2,4.4],[-.1,1.35,.4]]]));return;}
 if(t<po-.2){go('body');glow(0,0,1,0,t);nourish(t,1);camPath(t,K(BX,[[bo-.3,[.6,3.4,6.6],[0,3.1,0]],[po-.2,[-.5,3.5,7.6],[0,3.0,0]]]));return;}
 const a0=(t-po)*2.0;kid.userData.pose(t,{happy:1,wind:.3});kid.position.set(Math.sin(a0)*.75,Math.abs(Math.sin(t*8))*.14,.3+Math.cos(a0)*.3);kid.rotation.y=a0+PI/2;const w=Math.sin(t*8);kid.userData.arm.rotation.set(w,0,.25);kid.userData.arm2.rotation.set(-w,0,-.25);if(t>d-1.8){kid.position.set(0,Math.abs(Math.sin(t*6))*.2,.5);kid.rotation.y=0;kid.userData.arm.rotation.set(0,0,2.5);kid.userData.arm2.rotation.set(0,0,-2.5);}
 camPath(t,[[po-.2,[.4,1.2,3.1],[0,.75,.2]],[d,[.1,1.2,3.0],[0,.8,.3]]]);};
SH.large=(t,d,c)=>{const n=cueT(c,'name',d*.05),f=cueT(c,'frame',d*.17),w=cueT(c,'water',d*.27),cl=cueT(c,'cloth',d*.37),fr_=cueT(c,'friends',d*.49),wa=cueT(c,'waste',d*.62),to=cueT(c,'toilet',d*.69),so=cueT(c,'soap',d*.88);
 if(t<w-.4){go('body');glow(0,0,0,1,t);travel(.66+.32*ss(n-1,w-.4,t));camPath(t,K(BX,[[0,[-.6,3.1,3.4],[-.1,2.9,0]],[f,[.4,3.1,2.9],[0,2.85,0]],[w-.4,[.2,3.0,2.6],[0,2.85,0]]]));return;}
 if(t>=to-.3){go('bath');wash(t,ss(so-1.2,so-.4,t));hKid.visible=t>so-1.5;camPath(t,K(HX,[[to-.3,[-.9,1.9,3.8],[-1.7,.9,-.4]],[so-1.6,[-.7,1.7,3.6],[-1.6,.9,-.4]],[so-.5,[1.5,1.6,2.7],[1.1,.95,-.2]],[d,[1.9,1.5,2.3],[1.15,.95,-.2]]]));return;}
 go('colon');if(t>=cl-.3&&t<fr_-.3){wring(t,ss(cl,cl+1.4,t));camPath(t,K(CX,[[cl-.3,[12.4,3.4,6.6],[12,2.3,0]],[fr_-.3,[11.8,3.2,6.2],[12,2.2,0]]]));return;}
 colon(t,t<cl?ss(w-.2,w+.6,t):.35,ss(fr_-.3,fr_+.5,t)*(1-ss(wa-.2,wa+.4,t)));
 if(t<cl)camPath(t,K(CX,[[w-.4,[0,3.4,7.4],[0,2.8,0]],[cl-.3,[.6,3.3,6.4],[.3,2.9,0]]]));else camPath(t,K(CX,[[fr_-.3,[-.3,3.0,5.4],[-.2,2.5,0]],[wa-.3,[.5,2.9,5.0],[.3,2.5,0]],[wa+.8,[1.3,3.0,5.0],[1.2,2.3,0]],[to-.3,[1.5,2.9,4.6],[1.3,2.3,0]]]));};
SH.habits=(t,d,c)=>{const f=cueT(c,'fruit',d*.12),r=cueT(c,'fibre',d*.24),b=cueT(c,'broom',d*.36),w=cueT(c,'water',d*.46),h=cueT(c,'wash',d*.58),j=cueT(c,'junk',d*.7),te=cueT(c,'tell',d*.86);
 if(t>=h-.3&&t<j-.3){go('bath');hKid.visible=true;wash(t,1);camPath(t,K(HX,[[h-.3,[1.7,1.7,2.8],[1.15,.95,-.2]],[j-.3,[1.9,1.5,2.2],[1.15,.95,-.2]]]));return;}
 go('table');table(t,{g:t<j-.3||t>te-.6?1:0,j:t>=j-.3&&t<te-.6?1:0,drink:t>w-.6&&t<h?ss(w,w+1.3,t)+.001:0,ad:t>te-.6?1:0,br:t>b-.8&&t<w-.2?1:0,sad:t>te-.6?1:0});
 camPath(t,K(TX,[[0,[1.2,1.9,4.2],[0,.95,.1]],[f,[-.2,1.75,2.7],[-.15,.78,.6]],[r,[.1,1.6,2.4],[-.05,.78,.65]],[b-.6,[.2,1.6,2.3],[0,.78,.65]],[b+.2,[3.3,1.5,3.9],[3.3,.95,.5]],[w-.5,[3.3,1.5,3.8],[3.3,.95,.5]],[w+.3,[.7,1.45,2.2],[.1,1.05,0]],[h-.3,[.6,1.4,2.0],[.1,1.1,0]],[j-.29,[.4,1.6,2.8],[.05,.95,.5]],[te-.61,[.2,1.5,2.5],[.05,.95,.5]],[te-.6,[.2,1.9,4.4],[0,1.0,-.2]],[d,[0,1.8,3.9],[0,1.05,-.2]]]));};
SH.recap=(t,d,c)=>{const p=cueT(c,'pipe',d*.2),s=cueT(c,'stomach',d*.36),m=cueT(c,'small',d*.46),l=cueT(c,'large',d*.58),a=cueT(c,'all',d*.74);
 if(t<p-.3){go('mouth');mouth(t,.42+.13*Math.sin(t*6),{chew:.4,sal:1});camPath(t,KM([[0,[.8,2.4,6.0],[0,2.35,.5]],[p-.3,[.5,2.4,5.2],[0,2.2,.5]]]));return;}
 if(t<s-.3){go('pipe');pipeRun(fr((t-p+.8)/5)*.98+.01);paste.visible=false;camPath(t,K(PX,[[p-.3,[.9,4.0,6.4],[0,3.5,0]],[s-.3,[.9,3.6,6.0],[0,3.2,0]]]));return;}
 if(t<m-.3){go('stomach');pot.visible=false;stomach(t,{fillK:1,mash:.3+.6*ss(s,m,t),churn:1,juiceK:1});camPath(t,K(SX,[[s-.3,[.1,3.6,8.2],[0,3.3,0]],[m-.3,[.1,3.5,7.4],[0,3.2,0]]]));return;}
 if(t<l-.3){go('villi');villi(t,1);camPath(t,K(VX,[[m-.3,[.6,3.3,5.2],[.6,2.2,.2]],[l-.3,[.4,2.8,4.8],[.4,1.9,.2]]]));return;}
 if(t<a-.3){go('colon');colon(t,1,0);camPath(t,K(CX,[[l-.3,[0,3.3,7.0],[0,2.9,0]],[a-.3,[.8,3.2,6.2],[.4,2.8,0]]]));return;}
 go('body');travel(.01+.97*ss(a-.3,d-.4,t));camPath(t,K(BX,[[a-.3,[.6,4.3,4.6],[0,4.0,0]],[d,[-.3,3.5,5.0],[0,3.3,0]]]));};
SH.outro=(t,d,c)=>{const by=cueT(c,'bye',d*.85);kidStand(t,{wave:t>by?1:0,happy:1});if(t<by){kA.visible=true;kA.position.set(.42,.72,.42);aimArm(kid.userData.arm,[.42,.66,.36]);}setCam(orbit([0,.75,.3],2.6,.45,.12+t*.01),[0,.72,.3]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{go('body');bg('#7dd3fc');glow();thA.visible=true;bolus.visible=true;travel(.17);bolus.scale.setScalar(1.3);setCam([BX+.3,4.6,6.3],[BX,4.45,0]);};
run(SH,reset);
