import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,run,outroOverlay,titleOverlay} from '../lib.js';

// ================= shared helpers =================
const fr=x=>x-Math.floor(x);
const TAU=Math.PI*2;
const brA=P=>(1-Math.cos(TAU*P))/2;          // 0 = empty, 1 = full of air
const inhaling=P=>Math.sin(TAU*P)>0;
function limb(a,b,r,mat,parent){const A=V(...a),Bv=V(...b);const d=Bv.clone().sub(A);const m=mesh(new THREE.CapsuleGeometry(r,d.length(),8,16),mat,parent);m.position.copy(A).add(Bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
function pcol(n,r,parent,col='#ffffff'){const im=particles(n,r,'#ffffff',parent);const c=new THREE.Color(col);for(let i=0;i<n;i++){setP(im,i,0,-99,0,0);im.setColorAt(i,c);}im.instanceColor.needsUpdate=true;im.instanceMatrix.needsUpdate=true;return im;}
const curve=pts=>new THREE.CatmullRomCurve3(pts.map(p=>Array.isArray(p)?V(...p):p));
function aimArm(a,target){const d=V(...target).sub(a.position).normalize();a.quaternion.setFromUnitVectors(V(0,-1,0),d);}
scene.add(sun.target);
const worlds={};
function world(name,x,bgc){const g=new THREE.Group();g.position.set(x,0,0);scene.add(g);worlds[name]={g,x,bgc};return g;}
function go(name){for(const k in worlds)worlds[k].g.visible=k===name;const w=worlds[name];bg(w.bgc);sun.position.set(w.x+3,7,5);sun.target.position.set(w.x,1,0);sun.target.updateMatrixWorld();}
const K=(x,keys)=>keys.map(([t,p,q])=>[t,[p[0]+x,p[1],p[2]],[q[0]+x,q[1],q[2]]]);
const glassM=(c='#c7d2fe',o=.22)=>new THREE.MeshPhysicalMaterial({color:c,roughness:.15,transparent:true,opacity:o,depthWrite:false,side:THREE.DoubleSide});
const AIR=new THREE.Color('#7dd3fc'),WARM=new THREE.Color('#fdba74'),_c=new THREE.Color();
// a friendly tree (used in chest world flipped, and in the park)
function makeTree(parent,s=1){const g=new THREE.Group();parent.add(g);g.scale.setScalar(s);const bark=M('#8b5a2b',{roughness:.8}),leaf=M('#34a853',{roughness:.8});
 limb([0,-1.2,0],[0,.1,0],.12,bark,g);
 for(const [a,b,r] of [[[0,0,0],[-.55,.6,0],.07],[[0,0,0],[.6,.55,.05],.07],[[0,-.2,0],[.05,.8,-.05],.07],[[-.35,.38,0],[-.75,.75,.05],.045],[[.38,.35,0],[.8,.8,0],.045]])limb(a,b,r,bark,g);
 for(const [x,y,z,r] of [[-.6,.75,0,.38],[.65,.7,.05,.4],[0,1.0,-.05,.48],[-.25,1.25,.1,.3],[.3,1.25,0,.32],[-.95,.85,0,.25],[.98,.88,0,.26]])mesh(new THREE.SphereGeometry(r,20,14),leaf,g,[x,y,z]);
 return g;}

// ================= ROOM (kid) =================
const room=world('room',0,'#fde68a');
{const r=new THREE.Group();room.add(r);
 const fl=mesh(new THREE.PlaneGeometry(14,14),M('#f2c48d'),r,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;
 const bk=mesh(new THREE.PlaneGeometry(14,4.5),M('#bbf7d0'),r,[0,2.25,-3]);bk.castShadow=false;
 const lf=mesh(new THREE.PlaneGeometry(14,4.5),M('#bae6fd'),r,[-3.5,2.25,0],[0,Math.PI/2,0]);lf.castShadow=false;
 const rug=mesh(new THREE.CircleGeometry(1.1,40),M('#fda4af'),r,[0,.005,.3],[-Math.PI/2,0,0]);rug.castShadow=false;
 mesh(new THREE.BoxGeometry(1.5,1.1,.06),M('#ffffff'),r,[.9,2.0,-2.97]);mesh(new THREE.PlaneGeometry(1.36,.96),B('#7dd3fc'),r,[.9,2.0,-2.93]);
 mesh(new THREE.BoxGeometry(.05,.96,.04),M('#ffffff'),r,[.9,2.0,-2.92]);mesh(new THREE.SphereGeometry(.13,16,12),B('#fde047'),r,[1.3,2.25,-2.92]);
 for(const [x,y] of [[.55,1.75],[1.15,1.8]]){const c=mesh(new THREE.SphereGeometry(.09,12,10),B('#ffffff'),r,[x,y,-2.92]);c.scale.set(1.8,.8,.3);}
 // potted plant
 const pot=mesh(new THREE.CylinderGeometry(.22,.16,.35,20),M('#ea580c'),r,[-1.6,.175,-1.6]);
 for(let i=0;i<7;i++){const a=i/7*TAU;const lv=mesh(new THREE.SphereGeometry(.14,14,10),M('#22c55e'),r,[-1.6+Math.cos(a)*.15,.55+.15*rnd(i,3),-1.6+Math.sin(a)*.15]);lv.scale.set(.7,1.4,.7);}
 mesh(new THREE.SphereGeometry(.18,14,10),M('#16a34a'),r,[-1.6,.8,-1.6]);
}
const kid=makeKid(room,'#f97316');kid.position.set(0,0,.3);
const kNose=mesh(new THREE.SphereGeometry(.035,14,10),M('#eab08a'),kid,[0,.955,.215]);
anchor('kidNose',kid,[0,.955,.25]);anchor('kidChest',kid,[.1,.6,.22]);anchor('kidBelly',kid,[.05,.36,.24]);
const {arm:kArm,arm2:kArm2,body:kBody}=kid.userData;
const kIn=pcol(30,.014,kid,'#38bdf8'),kOut=pcol(30,.016,kid,'#e0f2fe');
function kidBreath(t,a,mode,big=1){kBody.scale.set(1+.05*a*big,1+.02*a*big,1+.12*a*big);
 kIn.visible=mode>0;kOut.visible=mode<0;
 if(mode>0){for(let i=0;i<30;i++){const u=fr(rnd(i,11)+t*.9);setP(kIn,i,(rnd(i,12)-.5)*.16*(1-u),.95-.12*(1-u)+(rnd(i,13)-.5)*.1*(1-u),.25+.45*(1-u),ss(0,.2,u)*(1-ss(.85,1,u)));}kIn.instanceMatrix.needsUpdate=true;}
 if(mode<0){for(let i=0;i<30;i++){const u=fr(rnd(i,14)+t*.9);setP(kOut,i,(rnd(i,15)-.5)*.22*u,.9-.06*u+(rnd(i,16)-.5)*.08*u,.23+.5*u,(1-ss(.7,1,u))*ss(0,.1,u));}kOut.instanceMatrix.needsUpdate=true;}}
function kidStand(t,o){kid.visible=true;kid.position.set(0,0,.3);kid.rotation.set(0,0,0);kid.userData.pose(t,o);kArm2.rotation.set(0,0,-.15);}

// ================= BODY WORLD (see-through body, air path) =================
const BX=20;const bw=world('body',BX,'#ede9fe');
{const fl=mesh(new THREE.CircleGeometry(8,60),M('#ddd6fe'),bw,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;mesh(new THREE.CylinderGeometry(.75,.85,.08,40),M('#c4b5fd'),bw,[0,.04,0]);}
const body=new THREE.Group();body.position.set(0,.08,0);bw.add(body);
{const glass=glassM('#c7d2fe',.2);const G=m=>{m.castShadow=false;m.renderOrder=5;return m;};
 G(mesh(new THREE.SphereGeometry(.3,32,24),glass,body,[0,2.62,0]));G(mesh(new THREE.CylinderGeometry(.1,.11,.2,16),glass,body,[0,2.3,0]));
 const tr=G(mesh(new THREE.CapsuleGeometry(.36,.75,10,24),glass,body,[0,1.68,0]));tr.scale.set(1.15,1,.62);
 G(mesh(new THREE.SphereGeometry(.06,16,12),glass,body,[0,2.6,.3]));
 for(const s of [-1,1]){G(limb([s*.43,2.1,0],[s*.6,1.62,0],.1,glass,body));G(limb([s*.6,1.62,0],[s*.74,1.12,0],.09,glass,body));G(mesh(new THREE.SphereGeometry(.11,16,12),glass,body,[s*.77,1.0,.02]));
  G(limb([s*.2,1.05,0],[s*.23,.58,0],.13,glass,body));G(limb([s*.23,.58,0],[s*.25,.14,0],.11,glass,body));const ft=G(mesh(new THREE.SphereGeometry(.12,16,12),glass,body,[s*.26,.05,.07]));ft.scale.set(.8,.45,1.4);
  mesh(new THREE.SphereGeometry(.035,12,10),M('#312e81'),body,[s*.1,2.7,.27]);}
 mesh(new THREE.TorusGeometry(.08,.015,8,20,Math.PI),M('#be185d'),body,[0,2.5,.27],[0,0,Math.PI]);}
const bAirM=M('#fbcfe8',{roughness:.5});
const bPath=[[0,2.58,.3],[0,2.64,.14],[0,2.52,0],[0,2.3,-.01],[0,2.05,0]];
tube(bPath,.03,bAirM,body,false,40);
const bLungs=[-1,1].map(s=>{const l=mesh(new THREE.SphereGeometry(1,28,20),M('#f9a8d4',{roughness:.5,transparent:true,opacity:.85}),body,[s*.2,1.83,-.02]);l.scale.set(.17,.3,.13);l.castShadow=false;
 tube([[0,2.05,0],[s*.1,1.98,0],[s*.18,1.9,0]],.022,bAirM,body,false,12);return l;});
const bDia=mesh(new THREE.SphereGeometry(1,32,12,0,TAU,0,Math.PI*.42),M('#f43f5e',{roughness:.5}),body,[0,1.47,-.02]);bDia.scale.set(.4,.12,.22);
anchor('bNose',body,[0,2.6,.36]);anchor('bThroat',body,[0,2.42,0]);anchor('bTrachea',body,[0,2.15,0]);anchor('bLungs',body,[.22,1.85,.1]);
const bC=[-1,1].map(s=>curve([...bPath,[s*.1,1.98,0],[s*.2,1.82,.02]]));
const bAir=pcol(60,.016,body,'#0ea5e9');
function bodyBreath(t,P,amt){const a=brA(P);bLungs.forEach(l=>l.scale.set(.17*(1+.12*a),.3*(1+.08*a),.13*(1+.12*a)));bDia.position.y=1.47-.05*a;bDia.scale.y=.12*(1-.4*a);
 bAir.visible=amt>0;if(!amt)return;const inn=inhaling(P);for(let i=0;i<60;i++){let u=fr(rnd(i,21)+t*.35);if(!inn)u=1-u;const p=bC[i%2].getPointAt(u);setP(bAir,i,p.x,p.y,p.z+.01,amt);}bAir.instanceMatrix.needsUpdate=true;}

// ================= NOSE WORLD (big face, cut-away nose tunnel, window net) =================
const NX=40;const nw=world('nose',NX,'#fef3c7');
{const fl=mesh(new THREE.CircleGeometry(12,60),M('#fde68a'),nw,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;}
const face=new THREE.Group();face.position.set(0,2.2,0);nw.add(face);
{const skin=M('#f5c29b',{roughness:.6});mesh(new THREE.SphereGeometry(1.4,48,36),skin,face);
 mesh(new THREE.SphereGeometry(1.45,48,24,0,TAU,0,Math.PI/2.3),M('#1f2937'),face,[0,.08,0]);
 for(const s of [-1,1]){mesh(new THREE.SphereGeometry(.24,24,18),M('#ffffff'),face,[s*.45,.38,1.2]);mesh(new THREE.SphereGeometry(.13,18,14),M('#111827',{roughness:.2}),face,[s*.45,.38,1.4]);
  mesh(new THREE.SphereGeometry(.04,10,8),M('#ffffff'),face,[s*.41,.43,1.52]);const ear=mesh(new THREE.SphereGeometry(.3,20,14),skin,face,[s*1.38,0,0]);ear.scale.set(.5,1,.7);
  const ch=mesh(new THREE.SphereGeometry(.18,16,12),M('#fda4af',{transparent:true,opacity:.6}),face,[s*.78,-.25,1.08]);ch.scale.z=.3;}
 mesh(new THREE.TorusGeometry(.3,.05,10,30,Math.PI),M('#b91c1c'),face,[0,-1.0,.92],[-.5,0,Math.PI]);
 const nose=mesh(new THREE.SphereGeometry(.4,32,24),skin,face,[0,-.05,1.36]);nose.scale.set(1,.82,.9);
 for(const s of [-1,1]){const n=mesh(new THREE.SphereGeometry(.085,16,12),M('#7c2d12',{roughness:.9}),face,[s*.15,-.3,1.56]);n.scale.set(1.25,.55,.9);n.rotation.x=.5;}}
anchor('nostrilA',face,[.15,-.33,1.62]);
const faceIn=pcol(70,.032,face,'#7dd3fc');
// cut-away tunnel (inside the nose)
const TX=6.6,TY=2.2,TR=.95,TL=5.4;
const tun=new THREE.Group();tun.position.set(TX,TY,0);nw.add(tun);
const wallM=M('#f9a8d4',{roughness:.7,side:THREE.DoubleSide});
{const w=mesh(new THREE.CylinderGeometry(TR,TR,TL,40,1,true,Math.PI/2,Math.PI),wallM,tun,[0,0,0],[0,0,Math.PI/2]);w.castShadow=false;
 const mu=mesh(new THREE.CylinderGeometry(TR*.94,TR*.94,TL,40,1,true,Math.PI/2,Math.PI),new THREE.MeshStandardMaterial({color:'#fde68a',roughness:.2,transparent:true,opacity:.55,side:THREE.DoubleSide,depthWrite:false}),tun,[0,0,0],[0,0,Math.PI/2]);mu.castShadow=false;
 // thick lips at the cut so it reads as a solid wall
 for(const s of [-1,1]){const lip=mesh(new THREE.BoxGeometry(TL,.12,.16),M('#ec4899',{roughness:.6}),tun,[0,s*(TR+.01),0]);}
 const ring=mesh(new THREE.TorusGeometry(TR,.08,10,40,Math.PI),M('#ec4899'),tun,[-TL/2,0,0],[0,Math.PI/2,Math.PI/2]);
 // hairs near the entrance
 const hairM=M('#6b3a1f',{roughness:.8});
 for(let i=0;i<46;i++){const x=-TL/2+.2+rnd(i,31)*2.3;const ph=.15+rnd(i,32)*(Math.PI-.3);const y=TR*.95*Math.cos(ph),z=-TR*.95*Math.sin(ph);const L=.35+.25*rnd(i,33);
  const k=1-L/TR;limb([x,y,z],[x+.12,y*k,z*k],.018,hairM,tun);}
 // tiny blood vessels that warm the air (behind the mucus)
 for(let i=0;i<6;i++){const ph=.4+i*.45;const pts=[];for(let j=0;j<=12;j++){const x=-.2+j*.22;const p2=ph+.15*Math.sin(j*1.3+i);pts.push(V(x,TR*.97*Math.cos(p2),-TR*.97*Math.sin(p2)));}tube(pts,.025,M('#ef4444',{roughness:.5}),tun,false,40);}}
const warmGlow=mesh(new THREE.CylinderGeometry(TR*.9,TR*.9,TL*.5,40,1,true,Math.PI/2,Math.PI),new THREE.MeshBasicMaterial({color:'#fb923c',transparent:true,opacity:0,side:THREE.DoubleSide,depthWrite:false}),tun,[TL*.25,0,0],[0,0,Math.PI/2]);warmGlow.castShadow=false;
anchor('hairA',tun,[-1.4,.55,-.35]);anchor('mucusA',tun,[1.0,-.82,-.35]);anchor('dustA',tun,[-1.6,-.2,-.1]);anchor('cleanA',tun,[2.4,0,0]);anchor('warmA',tun,[1.2,.4,-.4]);
const tAir=pcol(80,.045,tun,'#7dd3fc'),tDust=pcol(26,.075,tun,'#92400e'),tGerm=pcol(12,.06,tun,'#65a30d');
const dustStop=i=>-TL/2+.4+rnd(i,41)*1.9;
function tunnel(t,amt,warm){tAir.visible=tDust.visible=tGerm.visible=amt>0;warmGlow.material.opacity=.3*warm;if(!amt)return;
 for(let i=0;i<80;i++){const u=fr(rnd(i,42)+t*.16);const x=-TL/2-.6+u*(TL+.6);const r=.65*Math.sqrt(rnd(i,43)),a=rnd(i,44)*Math.PI;const y=r*Math.cos(a),z=-r*Math.sin(a)*.7+.1;
  _c.copy(AIR).lerp(WARM,warm*ss(-.3,.8,x));tAir.setColorAt(i,_c);setP(tAir,i,x,y,z,amt*ss(0,.05,u)*(1-ss(.95,1,u)));}
 tAir.instanceMatrix.needsUpdate=true;tAir.instanceColor.needsUpdate=true;
 for(const [im,n,k] of [[tDust,26,0],[tGerm,12,100]]){for(let i=0;i<n;i++){const u=fr(rnd(i+k,45)+t*.1);const xs=dustStop(i+k);const x=-TL/2-1.2+(xs+TL/2+1.2)*Math.min(1,u*1.5);
   const ph=.25+rnd(i+k,46)*(Math.PI-.5);const rr=u*1.5>=1?TR*.75:TR*(.2+.4*rnd(i+k,47));setP(im,i,x,rr*Math.cos(ph),-rr*Math.sin(ph)*.9,amt*ss(0,.05,u)*(1-ss(.94,1,u)));}im.instanceMatrix.needsUpdate=true;}}
// window with net (jaali)
const win=new THREE.Group();win.position.set(-6.4,2.1,0);nw.add(win);
{const fM=M('#ffffff',{roughness:.5});for(const [w,h,x,y] of [[3,.16,0,1.1],[3,.16,0,-1.1],[.16,2.36,-1.42,0],[.16,2.36,1.42,0]])mesh(new THREE.BoxGeometry(w,h,.2),fM,win,[x,y,0]);
 const sky=mesh(new THREE.PlaneGeometry(2.7,2.06),B('#7dd3fc'),win,[0,0,-1.2]);sky.scale.setScalar(1.6);
 for(let i=0;i<3;i++){const c=mesh(new THREE.SphereGeometry(.25,12,10),B('#ffffff'),win,[-1.2+i*1.1,.7-.3*i,-1.15]);c.scale.set(2,.8,.2);}
 const tr=makeTree(win,.7);tr.position.set(.9,-.6,-1.1);
 const nM=M('#475569',{roughness:.5});for(let i=1;i<14;i++)mesh(new THREE.CylinderGeometry(.008,.008,2.06,4),nM,win,[-1.35+i*.193,0,0]);for(let j=1;j<11;j++)mesh(new THREE.CylinderGeometry(.008,.008,2.7,4),nM,win,[0,-1.03+j*.187,0],[0,0,Math.PI/2]);}
anchor('netA',win,[.5,.45,.02]);
const bugs=pcol(14,.05,win,'#1f2937'),bits=pcol(10,.06,win,'#a16207');
function winNet(t,amt){bugs.visible=bits.visible=amt>0;if(!amt)return;
 for(let i=0;i<14;i++){const u=fr(rnd(i,51)+t*.22);const z=-1.0+Math.min(1,u*1.6)*1.0;const x=-1.1+2.2*rnd(i,52)+Math.sin(t*9+i)*.04,y=-.8+1.6*rnd(i,53)+Math.cos(t*11+i)*.04;setP(bugs,i,x,y,Math.min(-.04,z),amt*ss(0,.08,u)*(1-ss(.92,1,u)));}
 for(let i=0;i<10;i++){const u=fr(rnd(i,54)+t*.15);const z=-1.0+Math.min(1,u*1.5)*1.0;setP(bits,i,-1.1+2.2*rnd(i,55),-.9+1.2*rnd(i,56)-.2*u,Math.min(-.05,z),amt*ss(0,.08,u)*(1-ss(.92,1,u)));}
 bugs.instanceMatrix.needsUpdate=true;bits.instanceMatrix.needsUpdate=true;}
function faceBreath(t,amt){faceIn.visible=amt>0;if(!amt)return;for(let i=0;i<70;i++){const u=fr(rnd(i,61)+t*.45);const s=i%2?1:-1;const dust=i%7===0;
  if(i===0){faceIn.setColorAt(0,_c.set('#7dd3fc'));}
  setP(faceIn,i,s*(.15+1.1*(1-u))+(rnd(i,62)-.5)*.3*(1-u),-.36+.1*(1-u)+(rnd(i,63)-.5)*.3*(1-u),1.62+1.4*(1-u),amt*ss(0,.1,u)*(1-ss(.85,1,u))*(dust?1.4:1));}
 faceIn.instanceMatrix.needsUpdate=true;}
{const c=new THREE.Color('#92400e');for(let i=0;i<70;i+=7)faceIn.setColorAt(i,c);faceIn.instanceColor.needsUpdate=true;}

// ================= AIRWAY WORLD (throat, windpipe with rings, food pipe, lid, straw) =================
const AX=60;const aw=world('airway',AX,'#e0f2fe');
{const fl=mesh(new THREE.CircleGeometry(12,60),M('#bfdbfe'),aw,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;
 for(let i=0;i<10;i++){const a=i/10*TAU;const b=mesh(new THREE.SphereGeometry(.2+.15*rnd(i,4),16,12),M(['#93c5fd','#a5b4fc','#c4b5fd'][i%3]),aw,[Math.cos(a)*(6.5+rnd(i,5)),.1,Math.sin(a)*(6.5+rnd(i,5))-2.5]);b.scale.y=.6;}}
const TZ=.35,EZ=-.5;
const trM=glassM('#fce7f3',.42);trM.depthWrite=false;
{const t=tube([[0,4.4,TZ],[0,3.1,TZ],[0,1.85,TZ]],.34,trM,aw,false,30);t.renderOrder=2;
 const throat=tube([[0,6.0,-.05],[0,5.2,-.05],[0,4.42,-.05]],.62,glassM('#fbcfe8',.32),aw,false,20);throat.renderOrder=2;
 const eso=tube([[0,4.4,EZ],[0,3.0,EZ],[0,.9,EZ]],.27,M('#fb923c',{roughness:.5,transparent:true,opacity:.75}),aw,false,30);
 const arc=1.62*Math.PI;for(let k=0;k<12;k++){const y=4.15-k*.2;const g=new THREE.Group();g.position.set(0,y,TZ);g.rotation.x=Math.PI/2;aw.add(g);
  mesh(new THREE.TorusGeometry(.35,.045,8,32,arc),M('#f8fafc',{roughness:.4}),g,[0,0,0],[0,0,-Math.PI/2-(arc+(TAU-arc)/2)]);}
 for(const s of [-1,1]){const b=tube([[0,1.9,TZ],[s*.35,1.55,TZ],[s*.9,1.05,TZ],[s*1.35,.75,TZ]],.22,trM,aw,false,30);b.renderOrder=2;
  for(let k=0;k<3;k++){const c=b.userData.curve.getPointAt(.25+k*.22),tg=b.userData.curve.getTangentAt(.25+k*.22);const r=mesh(new THREE.TorusGeometry(.225,.035,8,28),M('#f8fafc'),aw,[c.x,c.y,c.z]);r.quaternion.setFromUnitVectors(V(0,0,1),tg);}
  const lg=mesh(new THREE.SphereGeometry(1,28,20),M('#f9a8d4',{roughness:.5,transparent:true,opacity:.8}),aw,[s*1.75,.55,TZ-.1]);lg.scale.set(.6,.5,.45);}}
anchor('tracheaA',aw,[-.3,3.0,TZ+.2]);anchor('ringA',aw,[-.3,3.75,TZ+.15]);anchor('splitA',aw,[0,1.75,TZ+.25]);anchor('esoA',aw,[.25,2.4,EZ+.1]);
anchor('lungAR',aw,[-1.75,.65,TZ+.3]);anchor('lungAL',aw,[1.75,.65,TZ+.3]);
const lidP=new THREE.Group();lidP.position.set(0,4.45,TZ+.36);aw.add(lidP);
mesh(new THREE.BoxGeometry(.62,.72,.06),M('#f472b6',{roughness:.5}),lidP,[0,.36,0]);mesh(new THREE.SphereGeometry(.31,20,10,0,TAU,0,Math.PI/2),M('#f472b6',{roughness:.5}),lidP,[0,.72,0],[0,0,0]).scale.set(1,.3,.1);
anchor('lidA',lidP,[0,.5,.05]);
const food=mesh(new THREE.SphereGeometry(.2,20,16),M('#b45309',{roughness:.7}),aw,[0,6,0]);
const aAir=pcol(80,.045,aw,'#0ea5e9');
const aC=[-1,1].map(s=>curve([[0,6.2,-.05],[0,4.8,.1],[0,4.3,TZ],[0,3.0,TZ],[0,1.9,TZ],[s*.35,1.55,TZ],[s*.9,1.05,TZ],[s*1.4,.72,TZ]]));
const foodC=curve([[0,6.4,-.1],[0,5.0,-.25],[0,4.3,EZ],[0,2.6,EZ],[0,.9,EZ]]);
function airway(t,amt,lid,foodU){aAir.visible=amt>0;lidP.rotation.x=-1.45*lid;food.visible=foodU>0&&foodU<1;if(food.visible){const p=foodC.getPointAt(foodU);food.position.copy(p);food.scale.set(1,1.2,1);}
 if(amt>0){for(let i=0;i<80;i++){const u=fr(rnd(i,71)+t*.18);const p=aC[i%2].getPointAt(u);setP(aAir,i,p.x+(rnd(i,72)-.5)*.3*(u>.3?.7:1.4),p.y,p.z+(rnd(i,73)-.5)*.3,amt*ss(0,.04,u)*(1-ss(.95,1,u)));}aAir.instanceMatrix.needsUpdate=true;}}
// bendy straw
const straw=new THREE.Group();straw.position.set(3.4,0,.6);aw.add(straw);
{const sM=M('#38bdf8',{roughness:.35}),rM=M('#e0f2fe',{roughness:.35});const cup=mesh(new THREE.CylinderGeometry(.55,.42,1.3,30,1,true),glassM('#e0f2fe',.35),straw,[0,.65,0]);cup.castShadow=false;
 mesh(new THREE.CylinderGeometry(.5,.42,.9,30),M('#fb923c',{transparent:true,opacity:.75}),straw,[0,.47,0]);
 tube([[0,.3,0],[0,1.6,0],[0,2.7,0]],.07,sM,straw,false,10);
 const bend=curve([[0,2.7,0],[0,3.05,0],[.15,3.3,0],[.45,3.42,0]]);for(let k=0;k<=10;k++){const p=bend.getPointAt(k/10),tg=bend.getTangentAt(k/10);const r=mesh(new THREE.TorusGeometry(.075,.025,8,20),k%2?rM:sM,straw,[p.x,p.y,p.z]);r.quaternion.setFromUnitVectors(V(0,0,1),tg);}
 tube([[.45,3.42,0],[.8,3.48,0],[1.1,3.5,0]],.07,sM,straw,false,10);}
anchor('strawA',straw,[.1,3.2,.08]);

// ================= CHEST WORLD (lungs, branches, balloons, ribs, diaphragm, syringe, tree) =================
const CX=80;const cw=world('chest',CX,'#fce7f3');
{const fl=mesh(new THREE.CircleGeometry(12,60),M('#fbcfe8'),cw,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;mesh(new THREE.CylinderGeometry(2.4,2.6,.16,48),M('#f9a8d4'),cw,[0,.08,0]);}
const LC=2.35,LS=1.2;
const lungM=new THREE.MeshPhysicalMaterial({color:'#f9a8d4',roughness:.45,transparent:true,opacity:.5,depthWrite:false});
const brM=M('#fdf2f8',{roughness:.45}),alvM=M('#f472b6',{roughness:.5,emissive:'#f472b6',emissiveIntensity:.15});
const alvGroups=[];
function grow(parent,p,dir,len,r,depth,s){const e=p.clone().addScaledVector(dir,len);tube([p,e],r,brM,parent,false,6);
 if(depth===0){const g=new THREE.Group();g.position.copy(e);parent.add(g);for(let k=0;k<7;k++){const q=V(rnd(k,depth+e.x*7)-.5,rnd(k,e.y*5)-.5,rnd(k,e.z*3+1)-.5).normalize().multiplyScalar(.07);mesh(new THREE.SphereGeometry(.065,10,8),alvM,g,[q.x,q.y,q.z]).castShadow=false;}alvGroups.push(g);return;}
 for(const sg of [-1,1]){const d=dir.clone().applyAxisAngle(V(0,0,1),sg*.5).applyAxisAngle(V(0,1,0),sg*.6*(depth%2?1:-1));grow(parent,e,d.normalize(),len*.72,r*.72,depth-1,s);}}
const lungs=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*1.3,LC,0);g.scale.setScalar(LS);cw.add(g);
 const sh=mesh(new THREE.LatheGeometry([[0,-1.1],[.5,-1.05],[.75,-.7],[.8,-.1],[.7,.5],[.45,.95],[.15,1.15],[.001,1.18]].map(([r,y])=>new THREE.Vector2(r,y)),40),lungM,g);sh.scale.set(1,1,.62);sh.castShadow=false;sh.renderOrder=3;
 const start=V(-s*.42,.62,0);tube([V(-s*.9,1.05,0),start],.06,brM,g,false,8);grow(g,start,V(s*.25,-1,0).normalize(),.5,.055,3,s);
 return {g,sh};});
anchor('lungR',lungs[0].g,[-.45,.55,.45]);anchor('lungL',lungs[1].g,[.5,.55,.45]);anchor('branchA',lungs[1].g,[-.1,.1,.05]);
{const t=tube([[0,5.0,0],[0,4.3,0],[0,3.65,0]],.17,M('#fbcfe8',{roughness:.5}),cw,false,20);for(let k=0;k<6;k++)mesh(new THREE.TorusGeometry(.17,.03,6,20),M('#f8fafc'),cw,[0,4.9-k*.2,0],[Math.PI/2,0,0]);
 for(const s of [-1,1])tube([[0,3.65,0],[s*.35,3.45,0],[s*(1.3-.9*LS),LC+1.05*LS,0]],.11,M('#fbcfe8',{roughness:.5}),cw,false,20);}
anchor('airIn',cw,[0,4.4,.2]);
const cAir=pcol(70,.05,cw,'#0ea5e9');
const cC=[-1,1].map(s=>curve([[0,5.3,0],[0,3.7,0],[s*.35,3.45,0],[s*(1.3-.9*LS),LC+1.05*LS,0],[s*1.1,LC+.2,.1],[s*1.4,LC-.6,.1]]));
// ribs, breastbone, backbone
const ribs=new THREE.Group();ribs.position.set(0,0,0);cw.add(ribs);
{const rM=M('#fffbeb',{roughness:.45});for(let k=0;k<7;k++){const y=3.55-k*.36;const rx=1.85+.65*Math.sin(Math.min(1,(k+1)/4)*Math.PI/2),rz=1.05;const pts=[];
  for(let j=0;j<=40;j++){const a=-Math.PI*.44+j/40*Math.PI*1.88;pts.push(V(Math.sin(a+Math.PI*.06)*rx,y-.18*Math.cos(a+Math.PI*.06),-Math.cos(a+Math.PI*.06)*rz+.15));}
  tube(pts.filter((p,j)=>Math.abs(p.x)>.22||p.z<0),.055,rM,ribs,false,80);}
 mesh(new THREE.BoxGeometry(.32,2.4,.1),rM,ribs,[0,2.5,1.15]);for(let k=0;k<12;k++)mesh(new THREE.BoxGeometry(.3,.18,.25),M('#fef3c7'),ribs,[0,4.0-k*.27,-.95]);}
anchor('ribA',ribs,[1.9,2.7,.7]);
const dia=new THREE.Group();dia.position.set(0,.3,0);cw.add(dia);
const diaM=mesh(new THREE.SphereGeometry(1,48,16,0,TAU,0,Math.PI*.42),M('#e11d48',{roughness:.5}),dia);diaM.scale.set(2.35,.9,1.15);
for(let k=0;k<8;k++){const a=k/8*TAU;tube([[Math.sin(a)*.3,.88,Math.cos(a)*.15],[Math.sin(a)*1.4,.65,Math.cos(a)*.7],[Math.sin(a)*2.2,.25,Math.cos(a)*1.08]],.02,M('#be123c'),dia,false,16).scale.set(1,1,1);}
anchor('diaA',dia,[1.2,.72,.75]);
// upside-down tree
const treeP=new THREE.Group();treeP.position.set(-4.8,2.3,0);cw.add(treeP);const ct=makeTree(treeP,1.05);ct.position.y=-.1;
anchor('treeA',treeP,[.05,-.4,.15]);
// big balloon cluster and grapes
const bigC=new THREE.Group();bigC.position.set(4.2,2.6,.3);cw.add(bigC);const bigBalls=[];
{tube([[0,1.4,0],[0,.6,0],[0,.15,0]],.08,brM,bigC,false,10);const bm=M('#f472b6',{roughness:.35,transparent:true,opacity:.85,emissive:'#f9a8d4',emissiveIntensity:.25});
 for(let k=0;k<11;k++){const a=k*2.4,r=k===0?0:.36+.08*(k%3);const p=[Math.cos(a)*r,-.2-.12*k*.5*(k%2?1:.6)-(k>5?.25:0),Math.sin(a)*r*.7];const b=mesh(new THREE.SphereGeometry(.26,24,18),bm,bigC,p);bigBalls.push(b);}
 for(let k=0;k<5;k++){const pts=[];for(let j=0;j<=20;j++){const a=j/20*TAU*1.2+k;pts.push(V(Math.cos(a)*(.55+.05*k),-.15-k*.22+.1*Math.sin(a*2),Math.sin(a)*(.42)+.05));}tube(pts,.018,M('#ef4444'),bigC,false,60);}}
anchor('alvA',bigC,[-.35,-.25,.35]);
const grapes=new THREE.Group();grapes.position.set(4.3,.25,1.6);cw.add(grapes);
{mesh(new THREE.CylinderGeometry(.6,.5,.06,30),M('#ffffff'),grapes,[0,.03,0]);const gm=M('#84cc16',{roughness:.3});
 for(let k=0;k<16;k++){const lay=Math.floor(k/5);mesh(new THREE.SphereGeometry(.11,16,12),gm,grapes,[(rnd(k,81)-.5)*(.55-lay*.12),.14+lay*.17,(rnd(k,82)-.5)*(.4-lay*.1)]);}
 tube([[0,.75,0],[.05,.95,0],[.15,1.05,0]],.02,M('#65a30d'),grapes,false,10);}
anchor('grapeA',grapes,[0,.5,.15]);
// syringe (pichkari) in a bucket of water
const syr=new THREE.Group();syr.position.set(4.3,0,.4);cw.add(syr);
{const bk=mesh(new THREE.CylinderGeometry(.7,.55,.75,30,1,true),M('#60a5fa',{side:THREE.DoubleSide}),syr,[0,.375,0]);mesh(new THREE.CylinderGeometry(.66,.55,.6,30),M('#3b82f6',{transparent:true,opacity:.8}),syr,[0,.3,0]);
 const brl=mesh(new THREE.CylinderGeometry(.28,.28,2.0,28,1,true),glassM('#e0f2fe',.35),syr,[0,1.85,0]);brl.castShadow=false;brl.renderOrder=4;
 mesh(new THREE.CylinderGeometry(.05,.28,.35,20),M('#fb923c'),syr,[0,.68,0]);mesh(new THREE.TorusGeometry(.28,.04,8,28),M('#fb923c'),syr,[0,2.85,0],[Math.PI/2,0,0]);}
const plunger=new THREE.Group();syr.add(plunger);
mesh(new THREE.CylinderGeometry(.26,.26,.1,24),M('#1f2937'),plunger,[0,0,0]);mesh(new THREE.CylinderGeometry(.05,.05,2.0,10),M('#f97316'),plunger,[0,1.0,0]);mesh(new THREE.BoxGeometry(.7,.1,.16),M('#f97316'),plunger,[0,2.0,0]);
const syrWater=mesh(new THREE.CylinderGeometry(.25,.25,1,24),M('#3b82f6',{transparent:true,opacity:.75}),syr,[0,1,0]);
anchor('syrA',plunger,[0,1.5,.06]);anchor('syrW',syr,[0,1.15,.3]);
function syringe(k){plunger.position.y=.95+1.55*k;syrWater.scale.y=Math.max(.01,1.55*k);syrWater.position.y=.9+.775*k;}
function chest(t,a,mode,o={}){const {ribsOn=0,diaOn=1,lungOp=.5}=o;
 lungs.forEach(L=>{L.g.scale.set(LS*(1+.05*a),LS*(1+.07*a),LS*(1+.05*a));L.g.position.y=LC-.08*a;});lungM.opacity=lungOp;
 alvGroups.forEach(g=>g.scale.setScalar(1+.35*a));
 ribs.visible=ribsOn>0;ribs.scale.set(1+.05*a,1+.01*a,1+.08*a);ribs.rotation.x=-.04*a;
 dia.visible=diaOn>0;dia.position.y=.3-.42*a;dia.scale.y=1-.38*a;
 cAir.visible=mode!==0;if(mode){for(let i=0;i<70;i++){let u=fr(rnd(i,91)+t*.32);if(mode<0)u=1-u;const p=cC[i%2].getPointAt(u);setP(cAir,i,p.x+(rnd(i,92)-.5)*.18,p.y,p.z+(rnd(i,93)-.5)*.18+.1,ss(0,.05,u)*(1-ss(.95,1,u)));}cAir.instanceMatrix.needsUpdate=true;}}
function clusterBreath(a){bigBalls.forEach((b,k)=>b.scale.setScalar(.7+.45*a));}

// ================= EXCHANGE WORLD (one balloon, blood vessel, gases) =================
const EX=100;const ew=world('exchange',EX,'#fdf4ff');
{const fl=mesh(new THREE.CircleGeometry(12,60),M('#f5d0fe'),ew,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;}
const AC=V(0,2.4,0),AR=1.45;
const alvBig=mesh(new THREE.SphereGeometry(AR,48,36),new THREE.MeshPhysicalMaterial({color:'#f9a8d4',roughness:.3,transparent:true,opacity:.32,depthWrite:false,side:THREE.DoubleSide}),ew,AC.toArray());alvBig.castShadow=false;alvBig.renderOrder=3;
tube([[0,AC.y+AR-.1,0],[0,AC.y+AR+.8,0],[.2,AC.y+AR+1.8,-.2]],.3,glassM('#fbcfe8',.5),ew,false,20).renderOrder=2;
const capPts=[[-4.2,1.3,.9]];for(let j=0;j<=16;j++){const a=-1.9+j/16*3.8;capPts.push([Math.sin(a)*(AR+.18),AC.y-.15+.55*Math.sin(a*2.2),Math.cos(a)*(AR+.18)]);}capPts.push([3.0,1.9,1.0],[4.6,1.5,.6]);
const capC=curve(capPts);
tube(capPts,.17,new THREE.MeshPhysicalMaterial({color:'#fca5a5',roughness:.2,transparent:true,opacity:.38,depthWrite:false}),ew,false,160).renderOrder=4;
const heartE=new THREE.Group();heartE.position.set(5.1,1.45,.5);ew.add(heartE);
{const hs=new THREE.Shape();hs.moveTo(0,-.5);hs.bezierCurveTo(-1,.2,-.5,.85,0,.35);hs.bezierCurveTo(.5,.85,1,.2,0,-.5);const h=mesh(new THREE.ExtrudeGeometry(hs,{depth:.3,bevelEnabled:true,bevelSize:.12,bevelThickness:.12,bevelSegments:4}),M('#ef4444',{roughness:.4}),heartE,[0,0,-.15]);}
anchor('heartE',heartE,[0,.4,.3]);
{const p=capC.getPointAt(.22);anchor('capA',ew,[p.x,p.y-.12,p.z+.1]);const q=capC.getPointAt(.78);anchor('redA',ew,[q.x,q.y-.1,q.z+.1]);}
anchor('o2A',ew,[-.55,AC.y+.45,.9]);anchor('co2A',ew,[.55,AC.y-.25,.95]);anchor('alvBigA',ew,[-.95,AC.y+.95,.6]);anchor('outA',ew,[.2,AC.y+AR+1.6,0]);
const NB=34,cells=pcol(NB,.12,ew,'#7c6fd6');
const NO=46,o2=pcol(NO,.075,ew,'#38bdf8');const NCO=30,co2=pcol(NCO,.075,ew,'#94a3b8');
const BLU=new THREE.Color('#7c6fd6'),RD=new THREE.Color('#ef2b2b');
const home=i=>{const v=V(rnd(i,101)-.5,rnd(i,102)-.5,rnd(i,103)-.5);v.normalize().multiplyScalar(AR*.75*Math.cbrt(rnd(i,104)));return v.add(AC);};
function exchange(t,o2k,cok,flow=1){cells.visible=true;
 for(let i=0;i<NB;i++){const u=fr(rnd(i,111)+t*.05*flow);const p=capC.getPointAt(u);const k=o2k*ss(.35,.6,u);_c.copy(BLU).lerp(RD,k);cells.setColorAt(i,_c);setP(cells,i,p.x,p.y+(rnd(i,112)-.5)*.1,p.z+(rnd(i,113)-.5)*.1,ss(0,.02,u)*(1-ss(.97,1,u)));}
 cells.instanceMatrix.needsUpdate=true;cells.instanceColor.needsUpdate=true;
 const top=V(.1,AC.y+AR+1.6,-.1);
 for(let i=0;i<NO;i++){const h=home(i);const jig=V(Math.sin(t*2+i),Math.cos(t*1.7+i*2),Math.sin(t*1.3+i*3)).multiplyScalar(.06);let p;
  if(rnd(i,121)<o2k){const u=fr(rnd(i,122)+t*.2);const cp=capC.getPointAt(.35+.25*rnd(i,123));if(u<.3)p=top.clone().lerp(h,ss(0,.3,u));else p=h.clone().lerp(cp,ss(.4,.85,u));setP(o2,i,p.x+jig.x,p.y+jig.y,p.z+jig.z,1-ss(.85,.95,u));}
  else{p=h.add(jig);setP(o2,i,p.x,p.y,p.z,1);}}
 o2.instanceMatrix.needsUpdate=true;
 co2.visible=cok>0;if(cok>0){for(let i=0;i<NCO;i++){const u=fr(rnd(i,131)+t*.18);const cp=capC.getPointAt(.3+.3*rnd(i,132));const h=home(i+200);const p=u<.45?cp.clone().lerp(h,ss(.05,.45,u)):h.clone().lerp(top,ss(.55,1,u));setP(co2,i,p.x,p.y,p.z,cok*ss(0,.08,u)*(1-ss(.95,1,u)));}co2.instanceMatrix.needsUpdate=true;}}

// ================= PARK WORLD (tree friend, sapling, running, smoke) =================
const PX=120;const pw=world('park',PX,'#9ad8fb');
{const g=mesh(new THREE.CircleGeometry(14,60),M('#7ccf4f',{roughness:.9}),pw,[0,0,0],[-Math.PI/2,0,0]);g.castShadow=false;
 for(const [x,z,s] of [[-5,-7,2.6],[1,-8,3.2],[6,-6.5,2.4]]){const h=mesh(new THREE.SphereGeometry(1,28,16),M('#5cb83a',{roughness:.9}),pw,[x,-.4,z]);h.scale.set(s*1.4,s*.6,s*.6);}
 for(let i=0;i<30;i++){const x=-6+rnd(i,141)*12,z=-3.5+rnd(i,142)*5;if(Math.abs(x-.3)<1.6&&z>-1)continue;const f=new THREE.Group();f.position.set(x,0,z);pw.add(f);mesh(new THREE.CylinderGeometry(.01,.01,.18,5),M('#2f9e44'),f,[0,.09,0]);mesh(new THREE.SphereGeometry(.045,10,8),M(['#f472b6','#facc15','#ffffff','#a78bfa'][i%4]),f,[0,.19,0]);}
 const sn=mesh(new THREE.SphereGeometry(.55,24,18),B('#fde047'),pw,[-4.5,5.2,-6]);sn.castShadow=false;
 for(const [x,y] of [[2.5,4.6],[-1.5,5.0]]){for(let k=0;k<3;k++){const c=mesh(new THREE.SphereGeometry(.4,14,10),B('#ffffff'),pw,[x+k*.45,y+(k===1?.15:0),-6]);c.scale.y=.7;c.castShadow=false;}}}
const bigTree=makeTree(pw,1.5);bigTree.position.set(-1.9,1.8,-.9);
anchor('treeP',pw,[-1.9,3.0,-.2]);
const sapling=new THREE.Group();sapling.position.set(1.7,0,.4);pw.add(sapling);
{mesh(new THREE.CylinderGeometry(.25,.3,.08,20),M('#7a4a26'),sapling,[0,.04,0]);mesh(new THREE.CylinderGeometry(.02,.03,.4,8),M('#65a30d'),sapling,[0,.24,0]);
 for(const s of [-1,1]){const l=mesh(new THREE.SphereGeometry(.1,14,10),M('#22c55e'),sapling,[s*.09,.4,0]);l.scale.set(1.3,.45,.8);}mesh(new THREE.SphereGeometry(.09,14,10),M('#4ade80'),sapling,[0,.48,0]);}
const sapStem=sapling;anchor('saplingA',sapling,[0,.4,.1]);
const pkid=makeKid(pw,'#0ea5e9');
const adult=makeKid(pw,'#8b5cf6');adult.scale.setScalar(1.45);adult.position.set(-1.7,0,.4);adult.rotation.y=.7;anchor('adultP',adult,[0,1.05,.1]);
const smoke=new THREE.Group();smoke.position.set(3.3,0,-1.0);pw.add(smoke);
{for(let k=0;k<4;k++)mesh(new THREE.BoxGeometry(.25,.08,.08),M('#78350f'),smoke,[(k%2-.5)*.15,.05+.06*k,0],[0,k*.8,0]);}
const puffs=[];for(let k=0;k<9;k++){const p=mesh(new THREE.SphereGeometry(.28,16,12),M('#9ca3af',{transparent:true,opacity:.75,roughness:1}),smoke,[0,0,0]);p.castShadow=false;puffs.push(p);}
anchor('smokeA',smoke,[0,1.3,0]);
const pCO2=pcol(36,.06,pw,'#94a3b8'),pO2=pcol(36,.06,pw,'#38bdf8');
anchor('co2P',pw,[-.6,1.75,.1]);anchor('o2P',pw,[-.6,1.35,.3]);
const pBr=pcol(24,.03,pkid,'#e0f2fe');
function parkKid(t,x,z,ry,rate,o={}){pkid.position.set(x,o.y||0,z);pkid.rotation.set(0,ry,0);pkid.userData.pose(t,o);const P=t*rate;const a=brA(P);pkid.userData.body.scale.set(1+.04*a,1+.02*a,1+.1*a);
 pBr.visible=!inhaling(P);if(pBr.visible){for(let i=0;i<24;i++){const u=fr(rnd(i,151)+t*1.2);setP(pBr,i,(rnd(i,152)-.5)*.2*u,.92-.05*u,.23+.45*u,(1-ss(.6,1,u)));}pBr.instanceMatrix.needsUpdate=true;}}
function treeSwap(t,co,ox){pCO2.visible=co>0;pO2.visible=ox>0;const m=V(.3,.92,.6),tr=V(-1.75,2.9,-.5);
 if(co>0){for(let i=0;i<36;i++){const u=fr(rnd(i,161)+t*.22);const p=m.clone().lerp(tr,u);p.y+=Math.sin(u*Math.PI)*.7+(rnd(i,162)-.5)*.3;p.z+=(rnd(i,163)-.5)*.4;setP(pCO2,i,p.x,p.y,p.z,co*ss(0,.06,u)*(1-ss(.9,1,u)));}pCO2.instanceMatrix.needsUpdate=true;}
 if(ox>0){for(let i=0;i<36;i++){const u=fr(rnd(i,171)+t*.22);const p=tr.clone().add(V(.5,-.5,.5)).lerp(V(.3,.96,.75),u);p.y+=Math.sin(u*Math.PI)*.25+(rnd(i,172)-.5)*.3;p.z+=(rnd(i,173)-.5)*.3;setP(pO2,i,p.x,p.y,p.z,ox*ss(0,.06,u)*(1-ss(.9,1,u)));}pO2.instanceMatrix.needsUpdate=true;}}

// ================= reset =================
function reset(){go('room');hemi.intensity=1.1;sun.intensity=1.6;fill.intensity=.6;
 kid.visible=true;kid.position.set(0,0,.3);kid.rotation.set(0,0,0);kArm.quaternion.identity();kArm2.quaternion.identity();kBody.scale.set(1,1,1);kIn.visible=kOut.visible=false;
 bAir.visible=false;faceIn.visible=false;tAir.visible=tDust.visible=tGerm.visible=false;warmGlow.material.opacity=0;bugs.visible=bits.visible=false;
 aAir.visible=false;food.visible=false;lidP.rotation.x=0;cAir.visible=false;ribs.visible=false;dia.visible=true;treeP.rotation.z=0;treeP.visible=true;bigC.visible=false;grapes.visible=false;syr.visible=false;syringe(0);
 lungs.forEach(L=>{L.g.visible=true;});lungM.opacity=.5;co2.visible=false;pCO2.visible=pO2.visible=false;pBr.visible=false;
 sapling.scale.setScalar(1);adult.visible=false;smoke.visible=false;pkid.visible=true;bigC.scale.setScalar(1);
 const b=document.getElementById('badge');b.style.display='none';}

const SH={};
SH.intro=(t,d,c)=>{const n0=cueT(c,'nose',d*.12),o0=cueT(c,'out',d*.22),ch=cueT(c,'chest',d*.32),al=cueT(c,'always',d*.5),wh=cueT(c,'where',d*.65),i0=cueT(c,'inside',d*.78);
 if(t<wh-.3){kidStand(t,{happy:1,wave:t<n0-.6?1:0});
  let a=0,mode=0;if(t<o0){a=ss(n0,n0+1.8,t);mode=t>n0&&t<n0+1.9?1:0;}else if(t<ch){a=1-ss(o0,o0+1.6,t);mode=t<o0+1.7?-1:0;}
  else{const P=(t-ch)*.32;a=brA(P);mode=inhaling(P)?1:-1;}
  kidBreath(t,a,mode,t>ch-.2&&t<al?1.6:1);
  camPath(t,[[0,[.5,1.2,3.6],[0,.85,.3]],[n0,[.25,1.0,1.55],[0,.88,.3]],[o0+1,[.3,.95,1.45],[0,.88,.3]],[ch,[.7,.75,1.9],[0,.62,.3]],[al-.2,[.6,.8,2.0],[0,.65,.3]],[al+1.4,[-.4,1.2,3.4],[0,.8,.3]],[wh-.3,[-.3,1.2,3.2],[0,.8,.3]]]);}
 else{go('body');const P=(t-wh)*.3;bodyBreath(t,P,1);camPath(t,K(BX,[[wh-.3,[0,1.8,4.6],[0,1.6,0]],[i0,[.25,2.15,2.4],[0,2.05,0]],[d,[.3,2.0,2.0],[0,1.95,0]]]));}
 titleOverlay(t,d,'हम साँस कैसे लेते हैं?','3D में देखो फेफड़ों के अंदर');};
SH.nose=(t,d,c)=>{const ho=cueT(c,'holes',d*.08),ins=cueT(c,'inside',d*.18),mu=cueT(c,'mucus',d*.28),du=cueT(c,'dust',d*.38),ne=cueT(c,'net',d*.5),wa=cueT(c,'warm',d*.64),cl=cueT(c,'clean',d*.72),hb=cueT(c,'habit',d*.82),nv=cueT(c,'never',d*.92);
 go('nose');
 const inTun=(t>=ins-.3&&t<ne-.3)||(t>=wa-.3&&t<hb-.3),inWin=t>=ne-.3&&t<wa-.3;
 faceBreath(t,!inTun&&!inWin?1:0);tunnel(t,inTun?1:0,ss(wa,wa+1.2,t));winNet(t,inWin?1:0);
 if(t<ins-.3)camPath(t,K(NX,[[0,[0,2.6,7.5],[0,2.2,0]],[ho,[.6,1.75,4.4],[0,1.85,1.2]],[ins-.3,[.6,1.7,4.2],[0,1.82,1.2]]]));
 else if(inTun&&t<ne)camPath(t,K(NX,[[ins-.3,[TX-1.2,TY+.3,4.4],[TX-1.0,TY,0]],[mu,[TX-.6,TY+.2,4.6],[TX-.4,TY-.1,0]],[du,[TX-1.1,TY+.25,3.9],[TX-1.2,TY,0]],[ne-.3,[TX-1.1,TY+.25,3.9],[TX-1.2,TY,0]]]));
 else if(inWin)camPath(t,K(NX,[[ne-.3,[-6.4,2.3,4.6],[-6.4,2.1,0]],[wa-.3,[-6.0,2.2,4.0],[-6.4,2.1,0]]]));
 else if(inTun)camPath(t,K(NX,[[wa-.3,[TX+.2,TY+.3,4.8],[TX+.2,TY,0]],[cl,[TX+.6,TY+.3,4.6],[TX+.6,TY,0]],[hb-.3,[TX+1.0,TY+.2,4.4],[TX+1.0,TY,0]]]));
 else camPath(t,K(NX,[[hb-.3,[1.6,2.4,5.6],[0,1.9,0]],[nv,[.8,2.0,4.6],[0,1.85,.6]],[d,[.6,2.0,4.4],[0,1.85,.6]]]));};
SH.windpipe=(t,d,c)=>{const th=cueT(c,'throat',d*.03),tb=cueT(c,'tube',d*.1),nm=cueT(c,'name',d*.18),rg=cueT(c,'rings',d*.25),st=cueT(c,'straw',d*.37),sp=cueT(c,'split',d*.48),fd=cueT(c,'food',d*.6),sw=cueT(c,'swallow',d*.7),ld=cueT(c,'lid',d*.76),hb=cueT(c,'habit',d*.9);
 if(t<nm-.3){go('body');bodyBreath(t,.15,1);
  camPath(t,K(BX,[[0,[.6,2.5,1.6],[0,2.45,0]],[tb,[.6,2.3,1.7],[0,2.25,0]],[nm-.3,[.5,2.15,1.6],[0,2.1,0]]]));return;}
 go('airway');const lid=ss(sw-.2,sw+.4,t)*(1-ss(hb+.6,hb+1.2,t));const fu=ss(ld,ld+3.2,t);airway(t,t<sw-.2||t>hb+1?1:.15,lid,fu);
 camPath(t,K(AX,[[nm-.3,[1.2,3.5,7.6],[0,3.0,0]],[rg-.2,[1.2,3.5,7.6],[0,3.0,0]],[rg+.8,[.9,3.8,3.4],[0,3.7,.2]],[st-.3,[.9,3.8,3.4],[0,3.7,.2]],[st+.8,[3.2,3.2,4.2],[3.3,2.6,.5]],[sp-.3,[3.0,3.0,4.6],[3.0,2.5,.5]],[sp+.8,[0,1.9,6.0],[0,1.5,0]],[fd-.2,[0,1.9,6.2],[0,1.5,0]],[fd+1.0,[4.4,3.6,4.0],[0,3.2,0]],[sw-.3,[4.4,4.0,3.6],[0,3.9,0]],[ld+.5,[3.4,4.6,2.8],[0,4.4,0]],[hb,[3.8,4.4,3.4],[0,4.0,0]],[d,[4.2,4.0,4.4],[0,3.5,0]]]));};
SH.lungs=(t,d,c)=>{const lu=cueT(c,'lungs',d*.04),tw=cueT(c,'two',d*.1),sg=cueT(c,'sponge',d*.22),br=cueT(c,'branch',d*.3),tr=cueT(c,'tree',d*.4),ba=cueT(c,'balloons',d*.5),gr=cueT(c,'grapes',d*.6),inf=cueT(c,'inflate',d*.7),def=cueT(c,'deflate',d*.8),cr=cueT(c,'crore',d*.9);
 go('chest');let a;if(t<inf-.2)a=.25+.15*Math.sin(t*1.3);else if(t<def-.1)a=ss(inf-.2,inf+1.0,t);else if(t<cr)a=1-ss(def-.1,def+1.0,t);else a=brA((t-cr)*.3);
 const mode=t>=inf-.2&&t<def-.1?1:(t>=def-.1&&t<cr?-1:0);
 chest(t,a,mode,{ribsOn:0,diaOn:1,lungOp:.62-.32*ss(br-.4,br+.5,t)*(1-ss(cr-.3,cr+.6,t))});clusterBreath(a);
 treeP.rotation.z=Math.PI*ss(tr-.1,tr+1.2,t);bigC.visible=t>ba-.6;bigC.scale.setScalar(Math.max(.001,ss(ba-.6,ba,t)));grapes.visible=t>gr-.5;grapes.scale.setScalar(Math.max(.001,ss(gr-.5,gr,t)));
 camPath(t,K(CX,[[0,[0,4.6,4.2],[0,4.0,0]],[tw-.2,[0,3.2,8.6],[0,2.6,0]],[sg-.2,[0,3.0,8.4],[0,2.5,0]],[sg+.8,[1.6,2.9,5.0],[1.3,2.5,0]],[br-.2,[1.6,2.9,5.0],[1.3,2.5,0]],[br+.8,[1.25,2.6,3.4],[1.3,2.3,0]],[tr-.4,[1.25,2.6,3.4],[1.3,2.3,0]],[tr+.4,[-3.4,2.6,6.4],[-3.4,2.3,0]],[ba-.6,[-3.0,2.6,6.4],[-3.0,2.3,0]],[ba+.6,[3.4,2.6,5.2],[3.7,2.0,.3]],[gr+.4,[3.5,2.2,5.6],[4.0,1.6,.5]],[inf-.2,[3.6,2.6,4.6],[4.0,2.3,.3]],[cr-.2,[3.6,2.6,4.6],[4.0,2.3,.3]],[cr+.8,[1.5,3.0,8.8],[1.0,2.3,0]],[d,[1.6,3.0,9.0],[1.1,2.3,0]]]));};
SH.diaphragm=(t,d,c)=>{treeP.visible=false;const dm=cueT(c,'dome',d*.1),dn=cueT(c,'down',d*.25),rb=cueT(c,'ribs',d*.32),inn=cueT(c,'inn',d*.45),sy=cueT(c,'syr',d*.55),up=cueT(c,'up',d*.7),ou=cueT(c,'out',d*.8),be=cueT(c,'belly',d*.88);
 if(t<be-.3){go('chest');const a=ss(dn-.2,dn+1.6,t)*(1-ss(up-.1,up+1.6,t));const mode=t>dn-.2&&t<up?(t<sy?1:0):(t>=up-.1&&t<up+2.4?-1:0);
  chest(t,a,mode,{ribsOn:1,diaOn:1,lungOp:.55});syr.visible=t>sy-.6;syringe(ss(sy+.2,sy+2.2,t)*(1-ss(be-1.4,be-.4,t)));
  camPath(t,K(CX,[[0,[0,2.8,9.2],[0,2.2,0]],[dm,[1.2,1.6,6.8],[.4,1.2,0]],[dn-.3,[1.2,1.6,6.8],[.4,1.2,0]],[rb,[.6,2.3,8.4],[.4,2.0,0]],[inn,[0,3.0,9.0],[0,2.4,0]],[sy-.6,[0,3.0,9.0],[0,2.4,0]],[sy+.5,[3.2,2.6,7.0],[3.7,2.1,0]],[up-.4,[3.2,2.6,7.0],[3.7,2.1,0]],[up+.6,[.4,2.4,8.6],[.2,1.9,0]],[be-.3,[.4,2.4,8.6],[.2,1.9,0]]]));return;}
 go('room');kidStand(t,{happy:1});const k=ss(be-.3,be+.6,t);aimArm(kArm,lerp([.45,.3,.35],[.08,.38,.3],k));aimArm(kArm2,lerp([-.45,.3,.35],[-.06,.4,.3],k));
 const P=(t-be)*.25;const a=brA(P);kidBreath(t,a,inhaling(P)?1:-1,1.6);
 camPath(t,[[be-.3,[1.3,.8,2.2],[0,.55,.3]],[d,[1.1,.75,1.9],[0,.55,.3]]]);};
SH.exchange=(t,d,c)=>{const ga=cueT(c,'gas',d*.06),ne=cueT(c,'need',d*.14),ba=cueT(c,'balloon',d*.24),ve=cueT(c,'vessels',d*.3),io=cueT(c,'into',d*.4),co=cueT(c,'co2',d*.52),bu=cueT(c,'bus',d*.64),he=cueT(c,'heart',d*.76),bo=cueT(c,'body',d*.84),ex=cueT(c,'exhale',d*.92);
 go('exchange');const o2k=ss(io-.2,io+1.5,t),cok=ss(co-.3,co+.8,t);exchange(t,o2k,cok,1+ss(he,he+1,t));heartE.scale.setScalar(1+.08*Math.max(0,Math.sin(t*7)));
 camPath(t,K(EX,[[0,[0,3.4,9.5],[0,2.6,0]],[ga+.6,[-.6,2.9,4.6],[-.4,2.6,.5]],[ne+.6,[-.4,2.9,5.0],[-.2,2.5,.3]],[ba,[0,3.0,7.2],[0,2.4,0]],[ve+.6,[-1.4,2.2,5.6],[-.8,2.1,.6]],[io-.2,[-1.4,2.2,5.6],[-.8,2.1,.6]],[io+1,[-.4,2.6,4.8],[-.2,2.3,.6]],[co-.2,[-.2,2.6,4.8],[0,2.3,.6]],[co+1,[.6,2.4,4.8],[.4,2.2,.6]],[bu,[0,3.0,7.4],[0,2.4,.3]],[he-.3,[0,3.0,7.4],[0,2.4,.3]],[he+.9,[3.4,2.2,5.4],[3.8,1.6,.5]],[bo+1,[3.2,2.4,6.0],[3.4,1.7,.5]],[ex,[.6,4.0,7.8],[.2,3.4,0]],[d,[.6,4.2,8.0],[.2,3.5,0]]]));};
SH.trees=(t,d,c)=>{const tr=cueT(c,'trees',d*.03),co=cueT(c,'co2',d*.12),ox=cueT(c,'o2',d*.24),pl=cueT(c,'plant',d*.32),rn=cueT(c,'run',d*.4),fa=cueT(c,'fast',d*.5),re=cueT(c,'rest',d*.6),pa=cueT(c,'play',d*.72),sm=cueT(c,'smoke',d*.8),tl=cueT(c,'tell',d*.88);
 go('park');const running=t>rn-.3&&t<re-.3;
 if(running){const a=(t-rn)*1.6;parkKid(t,.3+Math.sin(a)*1.1,.6+Math.cos(a)*.7-.7,a+Math.PI/2,1.4,{happy:1,wind:.5,y:Math.abs(Math.sin(t*9))*.08});pkid.userData.arm.rotation.set(Math.sin(t*9)*.8,0,.2);}
 else if(t>=sm+.3&&t<tl){parkKid(t,.3-.9*ss(sm+.3,sm+1.5,t),.6,.6*ss(sm+.3,sm+1.5,t),.3,{happy:.6});}
 else if(t>=tl){parkKid(t,-.6,.6,.4,.3,{happy:.6});}
 else if(t>=pa-.3&&t<sm+.3){parkKid(t,.3,.6,0,.45,{happy:1,wave:1,y:Math.abs(Math.sin(t*6))*.12});}
 else parkKid(t,.3,.6,re-.3<t?0:-.25,t>re?.32:.3,{happy:1});
 treeSwap(t,ss(co-.3,co+.6,t)*(1-ss(pl+.3,pl+1,t)),ss(ox-.3,ox+.6,t)*(1-ss(pl+.3,pl+1,t)));
 sapling.scale.setScalar(t<pl-.3?.001:.4+1.2*ss(pl-.3,pl+1.5,t));
 if(t>fa-.2&&t<re-.3)show('badge','🏃 साँस तेज़!');if(t>=re&&t<pa-.3)show('badge','🙂 लगभग 20 / मिनट');
 smoke.visible=t>sm-.6&&t<tl+1.5;puffs.forEach((p,k)=>{const u=fr(k/9+t*.18);p.position.set(Math.sin(u*5+k)*.25*u,.25+u*1.8,0);p.scale.setScalar(.4+u*1.1);p.material.opacity=.7*(1-u);});
 adult.visible=t>tl-.6;if(adult.visible)adult.userData.pose(t,{happy:.9});
 camPath(t,K(PX,[[0,[.2,2.4,7.2],[-.6,1.6,0]],[co-.3,[.4,2.2,5.8],[-.6,1.7,0]],[ox+1,[0,1.9,5.0],[-.5,1.5,0]],[pl-.3,[.6,1.6,4.8],[.4,1.0,0]],[pl+.8,[1.6,1.2,3.6],[1.5,.5,.3]],[rn-.3,[1.4,1.4,4.0],[1.0,.7,.2]],[rn+.8,[.6,1.6,4.3],[.3,.7,0]],[re-.3,[.6,1.6,4.3],[.3,.7,0]],[re+.6,[.8,1.2,2.8],[.3,.8,.5]],[pa-.3,[.8,1.2,2.8],[.3,.8,.5]],[pa+.6,[.4,1.6,4.6],[.3,.9,0]],[sm-.3,[1.2,1.8,5.6],[1.4,1.1,-.4]],[tl-.4,[1.2,1.8,5.6],[1.4,1.1,-.4]],[tl+.6,[-.5,1.5,4.4],[-1.0,.9,.5]],[d,[-.5,1.5,4.6],[-1.0,.9,.5]]]));};
SH.recap=(t,d,c)=>{const no=cueT(c,'nose',d*.04),tr=cueT(c,'trachea',d*.2),ba=cueT(c,'balloons',d*.36),di=cueT(c,'dia',d*.5),ox=cueT(c,'ox',d*.62),te=cueT(c,'trees',d*.8),dp=cueT(c,'deep',d*.9);
 if(t<tr-.3){go('nose');tunnel(t,1,0);camPath(t,K(NX,[[0,[TX-1.2,TY+.3,4.6],[TX-1.0,TY,0]],[tr-.3,[TX-.8,TY+.3,4.3],[TX-.8,TY,0]]]));return;}
 if(t<ba-.3){go('airway');airway(t,1,0,0);camPath(t,K(AX,[[tr-.3,[1.2,3.5,7.6],[0,3.0,0]],[ba-.3,[1.0,3.2,7.0],[0,2.8,0]]]));return;}
 if(t<di-.3){go('chest');const a=brA((t-ba)*.3);chest(t,a,inhaling((t-ba)*.3)?1:-1,{ribsOn:0,diaOn:1,lungOp:.4});bigC.visible=true;clusterBreath(a);
  camPath(t,K(CX,[[ba-.3,[2.0,2.8,7.6],[2.2,2.3,0]],[di-.3,[2.4,2.7,6.6],[2.8,2.3,0]]]));return;}
 if(t<ox-.3){go('chest');treeP.visible=false;const a=ss(di,di+1.6,t);chest(t,a,1,{ribsOn:1,diaOn:1,lungOp:.55});camPath(t,K(CX,[[di-.3,[.4,2.4,8.6],[.2,1.9,0]],[ox-.3,[.4,2.3,8.2],[.2,1.8,0]]]));return;}
 if(t<te-.3){go('exchange');exchange(t,1,1);camPath(t,K(EX,[[ox-.3,[-.4,2.8,5.6],[-.2,2.4,.4]],[te-.3,[0,2.8,6.4],[0,2.4,.3]]]));return;}
 go('park');parkKid(t,.3,.6,0,.25,{happy:1});treeSwap(t,1,1);sapling.scale.setScalar(1.6);
 camPath(t,K(PX,[[te-.3,[.4,2.2,5.8],[-.6,1.7,0]],[d,[.2,2.0,6.4],[-.6,1.6,0]]]));};
SH.outro=(t,d,c)=>{kidStand(t,{wave:t>cueT(c,'bye',d*.85)?1:0,happy:1});const P=t*.3;kidBreath(t,brA(P),0,1);
 setCam(orbit([0,.75,.3],2.6,.45,.3+t*.02),[0,.72,.3]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{go('chest');treeP.visible=false;bg('#ffd6ec');chest(3,.6,1,{ribsOn:0,diaOn:1,lungOp:.45});lungs.forEach(L=>L.g.position.x*=1);setCam([CX,2.9,7.2],[CX,2.35,0]);};
run(SH,reset);
