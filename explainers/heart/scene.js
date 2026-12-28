import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,run,outroOverlay,titleOverlay,integ} from '../lib.js';

// ================= shared helpers =================
const fr=x=>x-Math.floor(x);
const sqV=ph=>ss(.08,.16,ph)*(1-ss(.3,.5,ph));          // ventricles squeeze
const sqA=ph=>ph>.85?ss(.85,.95,ph):1-ss(0,.08,ph);       // atria squeeze (just before)
const avOpen=ph=>1-ss(.06,.1,ph)*(1-ss(.46,.52,ph));     // valves between upper and lower rooms
const slOpen=ph=>ss(.12,.18,ph)*(1-ss(.38,.43,ph));      // exit valves
const flowF=P=>Math.floor(P)+ss(.1,.42,fr(P));           // blood moves in pushes
const beats=(t,fn)=>integ(fn,t)/(Math.PI*2);
const RED=new THREE.Color('#ef2b2b'),BLUE=new THREE.Color('#3b6ff5'),_c=new THREE.Color();
const _o=new THREE.Object3D();
function pcol(n,r,parent,col='#ffffff'){const im=particles(n,r,'#ffffff',parent);const c=new THREE.Color(col);for(let i=0;i<n;i++){setP(im,i,0,-99,0,0);im.setColorAt(i,c);}im.instanceColor.needsUpdate=true;im.instanceMatrix.needsUpdate=true;return im;}
function limb(a,b,r,mat,parent){const A=V(...a),Bv=V(...b);const d=Bv.clone().sub(A);const m=mesh(new THREE.CapsuleGeometry(r,d.length(),8,16),mat,parent);m.position.copy(A).add(Bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
scene.add(sun.target);
const worlds={};
function world(name,x,bgc){const g=new THREE.Group();g.position.set(x,0,0);scene.add(g);worlds[name]={g,x,bgc};return g;}
function go(name){for(const k in worlds)worlds[k].g.visible=k===name;const w=worlds[name];bg(w.bgc);sun.position.set(w.x+3,6,4);sun.target.position.set(w.x,0,0);sun.target.updateMatrixWorld();}
const off=x=>p=>[p[0]+x,p[1],p[2]];
const K=(x,keys)=>keys.map(([t,p,q])=>[t,off(x)(p),off(x)(q)]);

// ================= the 3D heart (outside) =================
const PROF=[[0,-1.45],[.35,-1.22],[.65,-.86],[.88,-.42],[1.0,0],[.98,.35],[.85,.62],[.55,.84],[.001,.92]];
function profR(y){for(let i=0;i<PROF.length-1;i++){const [r0,y0]=PROF[i],[r1,y1]=PROF[i+1];if(y>=y0&&y<=y1)return r0+(r1-r0)*(y-y0)/(y1-y0);}return 0;}
function makeHeart(parent,o={}){const g=new THREE.Group();parent.add(g);const mats=[];
 const mm=c=>{const m=M(c,{roughness:.4,transparent:true,emissive:c,emissiveIntensity:o.glow||0});mats.push(m);return m;};
 const muscle=mm('#f0566e'),dark=mm('#dc4463'),red=mm('#ef3b3b'),blue=mm('#4c7cf0'),fat=mm('#fcd9a8');
 const vent=new THREE.Group();vent.rotation.z=.35;g.add(vent);
 const vm=mesh(new THREE.LatheGeometry(PROF.map(([r,y])=>new THREE.Vector2(r,y)),48),muscle,vent);vm.scale.z=.82;
 for(const [th,mat,r] of [[.1,red,.04],[.55,blue,.034],[-.7,red,.03]]){const pts=[];for(let y=.62;y>-1.25;y-=.14){const rr=profR(y)+.012;pts.push(V(rr*Math.sin(th),y,.82*rr*Math.cos(th)));}tube(pts,r,mat,vent,false,40);}
 const ra=mesh(new THREE.SphereGeometry(.55,32,24),muscle,g,[-.72,.78,.02]);ra.scale.set(1,.9,.85);
 const la=mesh(new THREE.SphereGeometry(.48,32,24),dark,g,[.68,.86,-.3]);
 const aur=mesh(new THREE.SphereGeometry(.24,20,16),dark,g,[-.4,1.0,.42]);aur.scale.set(1.25,.7,.8);
 tube([[.1,.55,0],[.06,1.3,.05],[.3,1.85,-.05],[.75,1.88,-.25],[1.02,1.45,-.4],[1.08,.7,-.55]],.2,red,g,false,60);
 for(const [a,b] of [[[.22,1.8,-.04],[.15,2.4,-.05]],[[.5,1.95,-.14],[.55,2.5,-.15]],[[.78,1.88,-.26],[.92,2.4,-.3]]])tube([a,[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],b],.075,red,g,false,12);
 tube([[-.05,.5,.55],[.08,1.05,.5],[.16,1.36,.36]],.17,blue,g,false,30);
 tube([[.16,1.36,.36],[.6,1.5,.3],[1.15,1.42,.16]],.12,blue,g,false,30);
 tube([[.16,1.36,.36],[-.2,1.5,.32],[-.5,1.48,.36]],.12,blue,g,false,30);
 tube([[-.74,1.1,0],[-.78,1.65,0],[-.8,2.25,0]],.19,blue,g,false,20);
 tube([[-.66,.4,-.25],[-.72,-.25,-.38],[-.74,-.85,-.42]],.17,blue,g,false,20);
 tube([[.95,.98,-.4],[1.2,1.0,-.42],[1.4,1.02,-.45]],.08,red,g,false,12);tube([[.95,.74,-.45],[1.2,.72,-.48],[1.4,.7,-.5]],.08,red,g,false,12);
 const aortaTop=new THREE.Object3D();aortaTop.position.set(.5,2.0,-.1);g.add(aortaTop);
 const front=new THREE.Object3D();front.position.set(.25,-.2,.85);g.add(front);
 const h={g,mats,aortaTop,front,
  beat(ph){const v=sqV(ph),a=sqA(ph);vent.scale.set(1-.07*v,1-.045*v,1-.07*v);ra.scale.set(1-.08*a,.9*(1-.08*a),.85*(1-.08*a));la.scale.setScalar(1-.08*a);},
  glow(k){mats.forEach(m=>m.emissiveIntensity=k);},
  fade(a){mats.forEach(m=>{m.opacity=a;m.depthWrite=a>.98;});g.visible=a>.01;}};
 return h;}

// ================= the cut-open heart (section) =================
const OUT=[[.2,-1.62],[.95,-1.06],[1.36,-.25],[1.42,.55],[1.22,1.05],[.65,1.22],[0,1.15],[-.65,1.22],[-1.22,1.05],[-1.42,.5],[-1.32,-.3],[-.85,-1.03]];
function outline(k){const cy=-.1;const c=new THREE.CatmullRomCurve3(OUT.map(([x,y])=>V(x*k,cy+(y-cy)*k,0)),true,'centripetal');return c.getSpacedPoints(160).slice(0,-1).map(p=>new THREE.Vector2(p.x,p.y));}
const SD=.5,SZ=.28;
const BLUEP=[[-.92,1.72],[-.92,1.2],[-.9,.78],[-.82,.48],[-.8,.25],[-.8,-.05],[-.8,-.5],[-.62,-.95],[-.35,-.98],[-.24,-.5],[-.25,.1],[-.25,.6],[-.25,.95],[-.25,1.35],[-.25,1.72]];
const REDP=[[.92,1.72],[.92,1.2],[.9,.78],[.82,.48],[.8,.25],[.8,-.05],[.8,-.55],[.6,-1.08],[.32,-1.08],[.24,-.5],[.25,.1],[.25,.6],[.25,.95],[.25,1.35],[.25,1.72]];
function makeSection(parent,pre,o={}){const g=new THREE.Group();parent.add(g);
 const cutM=M('#fb7185',{roughness:.6}),sideM=M('#e64563',{roughness:.45}),innerM=M('#ffd9df',{roughness:.8,emissive:'#ffd9df',emissiveIntensity:.3});
 const sh=new THREE.Shape(outline(1));sh.holes.push(new THREE.Path(outline(.9)));
 mesh(new THREE.ExtrudeGeometry(sh,{depth:SD,bevelEnabled:false,curveSegments:1}),[cutM,sideM],g);
 const bp=mesh(new THREE.ShapeGeometry(new THREE.Shape(outline(.95))),innerM,g,[0,0,.002]);bp.castShadow=false;bp.receiveShadow=false;
 // soft back of the heart so it looks round from the side
 const back=mesh(new THREE.SphereGeometry(1,40,24,0,Math.PI*2,Math.PI/2,Math.PI/2),M('#f0566e',{roughness:.45}),g,[0,-.1,0],[Math.PI/2,0,0]);back.scale.set(1.36,.45,1.3);
 // light tint: blue side and red side
 for(const s of [-1,1]){const tint=mesh(new THREE.ShapeGeometry(new THREE.Shape([[0,-1.35],[s*1.3,-.4],[s*1.3,1.0],[0,1.05]].map(([x,y])=>new THREE.Vector2(x,y)))),M(s<0?'#dbe5ff':'#ffd6d6',{transparent:true,opacity:.55,roughness:.8}),g,[0,0,.006]);tint.castShadow=false;tint.receiveShadow=false;}
 const box=(w,h,x,y,rz=0)=>{const m=mesh(new THREE.BoxGeometry(w,h,SD),[sideM,sideM,sideM,sideM,cutM,sideM],g,[x,y,SD/2],[0,0,rz]);return m;};
 box(.13,2.5,.02,-.15,-.04);           // septum (thick wall)
 for(const s of [-1,1]){box(.1,.8,s*.5,.64);box(.36,.1,s*1.15,.25);box(.15,.1,s*.565,.25);}
 // valves: leaflets with a hinge
 const lfM=M('#fffbeb',{roughness:.35,emissive:'#fde68a',emissiveIntensity:.55});
 const leaflet=(hx,hy,dir,len)=>{const p=new THREE.Group();p.position.set(hx,hy,SD/2);g.add(p);mesh(new THREE.BoxGeometry(len,.075,SD*.9),lfM,p,[dir*len/2,0,0]);p.userData.dir=dir;return p;};
 const av=[],sl=[];
 for(const s of [-1,1]){av.push(leaflet(s*.98,.25,-s,.185),leaflet(s*.62,.25,s,.185));sl.push(leaflet(s*.45,.8,-s,.205),leaflet(s*.045,.8,s,.205));}
 // stubs of the big vessels (see-through so blood shows)
 const vb=new THREE.MeshPhysicalMaterial({color:'#5b8cff',roughness:.2,transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false});
 const vr=new THREE.MeshPhysicalMaterial({color:'#ff5a5a',roughness:.2,transparent:true,opacity:.42,side:THREE.DoubleSide,depthWrite:false});
 const stubs=[];for(const [x,m] of [[-.92,vb],[-.25,vb],[.25,vr],[.92,vr]]){const st=mesh(new THREE.CylinderGeometry(.17,.17,.8,24,1,true),m,g,[x,1.33,SZ]);st.castShadow=false;mesh(new THREE.TorusGeometry(.17,.025,8,24),m===vb?M('#3b6ff5'):M('#ef3b3b'),g,[x,1.73,SZ],[Math.PI/2,0,0]);stubs.push(st);}
 anchor(pre+'RA',g,[-.88,.68,SD]);anchor(pre+'LA',g,[.88,.68,SD]);anchor(pre+'RV',g,[-.6,-.45,SD]);anchor(pre+'LV',g,[.6,-.5,SD]);anchor(pre+'septum',g,[.0,-.55,SD]);
 anchor(pre+'valveAV',g,[-.8,.25,SD]);anchor(pre+'valveSL',g,[.25,.8,SD]);anchor(pre+'inSVC',g,[-.92,1.55,SZ+.17]);anchor(pre+'outPA',g,[-.25,1.55,SZ+.17]);
 const toC=pts=>new THREE.CatmullRomCurve3(pts.map(([x,y])=>V(x,y,SZ)));
 const cB=toC(BLUEP),cR=toC(REDP);
 const N=o.n||70;const pb=particles(N,.048,'#3b6ff5',g),pr=particles(N,.048,'#ef2b2b',g);
 return {g,av,sl,pb,pr,
  valves(a,s){av.forEach(p=>{p.rotation.z=(p.userData.dir>0?-1:1)*1.25*a;});sl.forEach(p=>{p.rotation.z=(p.userData.dir>0?1:-1)*1.2*s;});},
  flow(t,P,amt){for(const [im,c,k] of [[pb,cB,3],[pr,cR,7]]){im.visible=amt>0;if(!amt)continue;const F=flowF(P);
    for(let i=0;i<N;i++){const u=(rnd(i,k)+F*.13+t*.006)%1;const p=c.getPointAt(u);const tg=c.getTangentAt(u);const sp=(rnd(i,k+1)-.5)*.2*(u>.2&&u<.75?1:.8);
     setP(im,i,p.x-tg.y*sp,p.y+tg.x*sp,p.z+(rnd(i,k+2)-.5)*.12,(rnd(i,k+3)<amt?1:0)*ss(0,.04,u)*(1-ss(.95,1,u)));}im.instanceMatrix.needsUpdate=true;}},
  beat(ph){const v=sqV(ph);g.scale.set(1-.03*v,1-.015*v,1);this.valves(avOpen(ph),slOpen(ph));}};}

// ================= ROOM (kid) =================
const room=world('room',0,'#fde68a');
{const r=new THREE.Group();room.add(r);
 const fl=mesh(new THREE.PlaneGeometry(14,14),M('#f2c48d'),r,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;
 const bk=mesh(new THREE.PlaneGeometry(14,4.5),M('#fbcfe8'),r,[0,2.25,-3]);bk.castShadow=false;
 const lf=mesh(new THREE.PlaneGeometry(14,4.5),M('#bae6fd'),r,[-3.5,2.25,0],[0,Math.PI/2,0]);lf.castShadow=false;
 const rug=mesh(new THREE.CircleGeometry(1.1,40),M('#a78bfa'),r,[0,.005,.3],[-Math.PI/2,0,0]);rug.castShadow=false;
 // window with sky
 mesh(new THREE.BoxGeometry(1.5,1.1,.06),M('#ffffff'),r,[.9,2.0,-2.97]);mesh(new THREE.PlaneGeometry(1.36,.96),B('#7dd3fc'),r,[.9,2.0,-2.93]);
 mesh(new THREE.BoxGeometry(.05,.96,.04),M('#ffffff'),r,[.9,2.0,-2.92]);mesh(new THREE.SphereGeometry(.13,16,12),B('#fde047'),r,[1.3,2.25,-2.92]);
 // wall hearts decoration (shapes on the wall, no text)
 for(const [x,y,c] of [[-1.8,2.4,'#f472b6'],[-1.2,2.75,'#fb7185'],[2.3,2.5,'#f43f5e']]){const hs=new THREE.Shape();hs.moveTo(0,-.12);hs.bezierCurveTo(-.25,.05,-.12,.2,0,.08);hs.bezierCurveTo(.12,.2,.25,.05,0,-.12);mesh(new THREE.ShapeGeometry(hs),M(c),r,[x,y,-2.98]).scale.setScalar(1.3);}
}
const kid=makeKid(room,'#22c55e');kid.position.set(0,0,.3);
const kidH=makeHeart(kid,{glow:.35});kidH.g.position.set(.075,.62,.19);kidH.g.scale.setScalar(.068);
anchor('kidHeart',kid,[.075,.64,.26]);anchor('kidHead',kid,[0,1.1,.1]);
const {arm:kArm,arm2:kArm2}=kid.userData;
anchor('wristA',kArm,[0,-.3,.02]);anchor('hand2A',kArm2,[0,-.36,0]);
function aimArm(a,target){const d=V(...target).sub(a.position).normalize();a.quaternion.setFromUnitVectors(V(0,-1,0),d);}
const pulseRing=mesh(new THREE.TorusGeometry(.05,.008,8,24),B('#f43f5e',{transparent:true,opacity:0,depthWrite:false}),kArm,[0,-.3,.06]);pulseRing.castShadow=false;
// skipping rope (half ellipse between the hands)
const rope=new THREE.Group();rope.position.set(0,.42,0);kid.add(rope);
{const pts=[];for(let i=0;i<=40;i++){const a=i/40*Math.PI;pts.push(V(Math.cos(a)*.4,Math.sin(a)*.95,0));}tube(pts,.018,M('#ef4444'),rope,false,60);
 for(const s of [-1,1])mesh(new THREE.CylinderGeometry(.03,.03,.14,10),M('#2563eb'),rope,[s*.4,-.04,0]);}
anchor('ropeA',rope,[-.4,.1,0]);
// adult (grown-up) to tell
const adult=makeKid(room,'#8b5cf6');adult.scale.setScalar(1.45);adult.position.set(-1.05,0,-.2);adult.rotation.y=.6;
anchor('adultA',adult,[0,1.05,.1]);
// food table
const table=new THREE.Group();table.position.set(1.55,0,-.35);room.add(table);
mesh(new THREE.BoxGeometry(1.5,.06,.8),M('#c08457'),table,[0,.62,0]);for(const [x,z] of [[-.68,-.33],[.68,-.33],[-.68,.33],[.68,.33]])mesh(new THREE.CylinderGeometry(.035,.035,.62,10),M('#a16207'),table,[x,.31,z]);
const T=.65;
{const ap=mesh(new THREE.SphereGeometry(.09,24,18),M('#ef4444',{roughness:.3}),table,[-.6,T+.09,.12]);ap.scale.y=.9;mesh(new THREE.CylinderGeometry(.008,.008,.06,6),M('#78350f'),table,[-.6,T+.19,.12]);
 const lfa=mesh(new THREE.SphereGeometry(.035,10,8),M('#22c55e'),table,[-.57,T+.2,.12]);lfa.scale.set(1.4,.4,.8);
 const ban=mesh(new THREE.TorusGeometry(.13,.035,10,24,Math.PI*.8),M('#facc15',{roughness:.45}),table,[-.38,T+.15,.18],[0,0,Math.PI*1.1]);
 mesh(new THREE.SphereGeometry(.08,20,14),M('#fb923c'),table,[-.5,T+.08,-.12]);}
anchor('fruitA',table,[-.55,T+.12,.15]);
{const car=mesh(new THREE.ConeGeometry(.04,.3,14),M('#f97316'),table,[-.12,T+.04,.2],[0,0,Math.PI/2+.1]);for(let k=0;k<3;k++)mesh(new THREE.ConeGeometry(.012,.08,6),M('#16a34a'),table,[.05,T+.05+k*.012,.2],[0,0,-1.2+k*.4]);
 mesh(new THREE.CylinderGeometry(.02,.025,.1,8),M('#65a30d'),table,[-.1,T+.05,-.1]);for(const [x,y,z] of [[-.1,.13,-.1],[-.06,.11,-.07],[-.14,.11,-.13],[-.08,.12,-.14],[-.13,.12,-.06]])mesh(new THREE.SphereGeometry(.04,12,10),M('#15803d',{roughness:.9}),table,[x,T+y,z]);
 const bowl=mesh(new THREE.SphereGeometry(.11,20,12,0,Math.PI*2,Math.PI/2,Math.PI/2),M('#ffffff'),table,[.12,T+.11,.05]);mesh(new THREE.CircleGeometry(.1,20),M('#fbbf24'),table,[.12,T+.1,.05],[-Math.PI/2,0,0]);}
anchor('vegA',table,[-.1,T+.14,-.1]);
const glassM=new THREE.MeshPhysicalMaterial({color:'#e0f2fe',roughness:.05,transparent:true,opacity:.35,side:THREE.DoubleSide,depthWrite:false});
mesh(new THREE.CylinderGeometry(.06,.05,.2,20,1,true),glassM,table,[.32,T+.1,.15]);mesh(new THREE.CylinderGeometry(.055,.048,.16,20),M('#60a5fa',{transparent:true,opacity:.8}),table,[.32,T+.08,.15]);
anchor('waterA',table,[.32,T+.15,.15]);
{const pl=mesh(new THREE.CylinderGeometry(.16,.13,.02,24),M('#f8fafc'),table,[.52,T+.01,-.08]);for(let k=0;k<3;k++){const sm=mesh(new THREE.ConeGeometry(.07,.11,3),M('#c2843d',{roughness:.7}),table,[.47+k*.06,T+.065,-.08+(k%2)*.05],[0,k,0]);}
 mesh(new THREE.CylinderGeometry(.06,.045,.07,16),M('#fde68a'),table,[.62,T+.035,.18]);mesh(new THREE.SphereGeometry(.065,16,10,0,Math.PI*2,0,Math.PI/2),M('#f472b6',{roughness:.4}),table,[.62,T+.07,.18]);mesh(new THREE.SphereGeometry(.018,10,8),M('#dc2626'),table,[.62,T+.14,.18]);}
anchor('friedA',table,[.52,T+.1,-.08]);anchor('sweetA',table,[.62,T+.12,.18]);
// dholak (drum) lying on a stand
const drum=new THREE.Group();drum.position.set(-1.05,0,.45);drum.rotation.y=.5;room.add(drum);
const drumBody=mesh(new THREE.LatheGeometry([[.13,-.3],[.17,-.18],[.19,0],[.17,.18],[.13,.3]].map(([r,y])=>new THREE.Vector2(r,y)),32),M('#b45309',{roughness:.5}),drum,[0,.32,0],[0,0,Math.PI/2]);
const skins=[-1,1].map(s=>mesh(new THREE.CylinderGeometry(.13,.13,.012,28),M('#fef3c7',{roughness:.7}),drum,[s*.305,.32,0],[0,0,Math.PI/2]));
for(const x of [-.15,0,.15])mesh(new THREE.TorusGeometry(.185-Math.abs(x)*.2,.01,6,30),M('#fde047'),drum,[x,.32,0],[0,Math.PI/2,0]);
for(const s of [-1,1])mesh(new THREE.BoxGeometry(.04,.18,.3),M('#7c2d12'),drum,[s*.2,.09,0]);
anchor('drumA',drum,[.31,.42,0]);
// bed
const bed=new THREE.Group();bed.position.set(-2.65,0,-1.6);room.add(bed);
mesh(new THREE.BoxGeometry(1.1,.3,2.1),M('#92400e'),bed,[0,.15,0]);mesh(new THREE.BoxGeometry(1.04,.14,2.0),M('#ffffff'),bed,[0,.37,0]);
mesh(new THREE.BoxGeometry(1.1,.75,.08),M('#92400e'),bed,[0,.38,-1.04]);const pil=mesh(new THREE.BoxGeometry(.6,.1,.32),M('#fef9c3'),bed,[0,.49,-.75]);
const blanket=mesh(new THREE.BoxGeometry(1.08,.12,1.15),M('#60a5fa'),bed,[0,.5,.35]);
anchor('bedA',bed,[.3,.6,.6]);
function kidStand(t,o){kid.visible=true;kid.position.set(0,0,.3);kid.rotation.set(0,0,0);kid.userData.pose(t,o);kArm2.rotation.set(0,0,-.15);}

// ================= HEART WORLD (big heart, fist, squeeze ball, house, door) =================
const HX=20;const hw=world('heart',HX,'#ffe4ec');
{const fl=mesh(new THREE.CircleGeometry(9,60),M('#fbcfe8'),hw,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;
 const ped=mesh(new THREE.CylinderGeometry(1.2,1.35,.18,48),M('#f9a8d4'),hw,[0,.09,0]);
 for(let i=0;i<14;i++){const a=i/14*Math.PI*2;const b=mesh(new THREE.SphereGeometry(.18+.12*rnd(i,4),16,12),M(['#fda4af','#f9a8d4','#fbcfe8'][i%3]),hw,[Math.cos(a)*(6+rnd(i,5)),.1,Math.sin(a)*(6+rnd(i,5))-2]);b.scale.y=.6;}}
const HC=[0,1.75,0];
const big=makeHeart(hw);big.g.position.set(...HC);
anchor('heartA',big.g,[-.55,.2,.6]);anchors.aortaA=big.aortaTop;
const sec=makeSection(hw,'');sec.g.position.set(...HC);
// fist
const fist=new THREE.Group();fist.position.set(2.75,1.45,.2);fist.scale.setScalar(2.3);hw.add(fist);
{const sk=M('#f5c29b',{roughness:.65});const palm=mesh(new THREE.SphereGeometry(.34,28,20),sk,fist,[0,0,0]);palm.scale.set(1.05,.95,.8);
 for(let i=0;i<4;i++){mesh(new THREE.CapsuleGeometry(.082,.17,6,12),sk,fist,[-.24+i*.16,.06-.02*Math.abs(i-1.5),.21]);mesh(new THREE.SphereGeometry(.085,14,12),sk,fist,[-.24+i*.16,.2-.02*Math.abs(i-1.5),.14]);}
 limb([-.32,-.12,.18],[.06,-.16,.3],.075,sk,fist);mesh(new THREE.CylinderGeometry(.2,.22,.5,24),sk,fist,[0,-.5,0]);
 mesh(new THREE.CylinderGeometry(.225,.225,.12,24),M('#22c55e'),fist,[0,-.72,0]);}
anchor('fistA',fist,[.15,.2,.2]);
// squeeze ball with water
const ball=new THREE.Group();ball.position.set(-2.75,1.05,.4);hw.add(ball);
const ballB=mesh(new THREE.SphereGeometry(.55,32,24),M('#38bdf8',{roughness:.3}),ball);
const ballN=mesh(new THREE.CylinderGeometry(.06,.16,.3,20),M('#0284c7',{roughness:.3}),ball,[0,.66,0]);
const hands=[-1,1].map(s=>{const h=mesh(new THREE.SphereGeometry(.2,20,16),M('#f5c29b'),ball,[s*.7,0,.05]);h.scale.set(.6,1,1);return h;});
const spray=particles(46,.045,'#60a5fa',ball);
anchor('ballA',ball,[0,.5,.4]);
function squeeze(t,P,k){ball.visible=k>0;if(!k)return;const v=sqV(fr(P));ball.scale.setScalar(ss(0,1,k));ballB.scale.set(1-.18*v,1+.1*v,1-.1*v);hands.forEach((h,i)=>h.position.x=(i?1:-1)*(.7-.16*v));
 for(let i=0;i<46;i++){const ph=fr(P);const life=ss(.1,.7,ph);const born=rnd(i,301)*.25;const u=Math.max(0,life-born)/(1-born);const a=rnd(i,302)*6.28,sp=.25+.5*rnd(i,303);
  setP(spray,i,Math.cos(a)*sp*u*.8,.8+u*1.3-u*u*1.1,Math.sin(a)*sp*u*.5,u>0&&u<1?1-u*.6:0);}spray.instanceMatrix.needsUpdate=true;}
// doll house: two floors, four rooms
const house=new THREE.Group();house.position.set(3.1,0,-.3);house.rotation.y=-.35;hw.add(house);
{const wM=M('#fef3c7');mesh(new THREE.BoxGeometry(1.6,1.7,.06),wM,house,[0,.85,-.42]);for(const s of [-1,1])mesh(new THREE.BoxGeometry(.06,1.7,.9),wM,house,[s*.8,.85,0]);
 mesh(new THREE.BoxGeometry(1.66,.06,.9),wM,house,[0,.03,0]);mesh(new THREE.BoxGeometry(1.66,.06,.9),wM,house,[0,.86,0]);mesh(new THREE.BoxGeometry(1.66,.06,.9),wM,house,[0,1.7,0]);mesh(new THREE.BoxGeometry(.08,1.7,.9),M('#f59e0b'),house,[0,.85,0]);
 const roof=mesh(new THREE.ConeGeometry(1.3,.7,4),M('#ef4444'),house,[0,2.08,0],[0,Math.PI/4,0]);roof.scale.set(1,1,.62);
 for(const [x,y,c] of [[-.4,1.28,'#bfdbfe'],[.4,1.28,'#fecaca'],[-.4,.45,'#93c5fd'],[.4,.45,'#fca5a5']])mesh(new THREE.PlaneGeometry(.7,.76),M(c),house,[x,y,-.385]).castShadow=false;
 mesh(new THREE.BoxGeometry(.3,.14,.2),M('#a78bfa'),house,[-.45,.95,-.1]);mesh(new THREE.BoxGeometry(.25,.25,.25),M('#34d399'),house,[.45,.2,-.1]);}
anchor('houseA',house,[0,2.2,0]);
// door that shuts
const door=new THREE.Group();door.position.set(-3.0,0,.0);door.rotation.y=.45;hw.add(door);
{const fM=M('#7c3aed');mesh(new THREE.BoxGeometry(.1,1.6,.12),fM,door,[-.42,.8,0]);mesh(new THREE.BoxGeometry(.1,1.6,.12),fM,door,[.42,.8,0]);mesh(new THREE.BoxGeometry(.94,.1,.12),fM,door,[0,1.62,0]);}
const doorP=new THREE.Group();doorP.position.set(-.37,0,0);door.add(doorP);
mesh(new THREE.BoxGeometry(.74,1.52,.05),M('#f59e0b'),doorP,[.37,.78,0]);mesh(new THREE.SphereGeometry(.045,12,10),M('#fde047',{metalness:.5,roughness:.3}),doorP,[.65,.78,.05]);
anchor('doorA',doorP,[.5,1.1,.05]);
// stethoscope resting near the heart
const steth=new THREE.Group();steth.position.set(1.55,1.0,.95);hw.add(steth);
{const sM=M('#334155',{roughness:.4});tube([[0,0,0],[.15,.35,.05],[.1,.75,0],[-.15,1.0,-.05],[-.35,1.2,-.1]],.025,sM,steth,false,40);
 mesh(new THREE.CylinderGeometry(.12,.12,.05,24),M('#cbd5e1',{metalness:.7,roughness:.25}),steth,[0,-.03,0],[Math.PI/2-.4,0,0]);
 for(const s of [-1,1])tube([[-.35,1.2,-.1],[-.35+s*.18,1.45,-.1],[-.35+s*.16,1.65,-.05]],.018,M('#94a3b8',{metalness:.6,roughness:.3}),steth,false,16);}
anchor('stethA',steth,[0,.05,.05]);

// ================= LUNG WORLD =================
const LX=40;const lw=world('lungs',LX,'#e0f2fe');
{const fl=mesh(new THREE.CircleGeometry(10,60),M('#bfdbfe'),lw,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;}
const SP=V(0,1.5,0),SS=.85;
const sec2=makeSection(lw,'L',{n:1});sec2.g.position.copy(SP);sec2.g.scale.setScalar(SS);sec2.pb.visible=sec2.pr.visible=false;
const sl2=p=>V(p[0]*SS+SP.x,p[1]*SS+SP.y,(p[2]??SZ)*SS+SP.z);
anchor('inSVC2',lw,[sl2([-.92,1.5,SZ+.2]).x,sl2([-.92,1.5]).y,.4]);anchor('LLV',lw,[sl2([.6,-.5]).x,sl2([.6,-.5]).y,.45]);
const lungM=new THREE.MeshPhysicalMaterial({color:'#f9a8d4',roughness:.35,transparent:true,opacity:.5,depthWrite:false});
const lungs=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*2.75,2.15,-.25);g.scale.setScalar(.9);lw.add(g);
 const sh=mesh(new THREE.LatheGeometry([[0,-1.1],[.5,-1.05],[.75,-.7],[.8,-.1],[.7,.5],[.45,.95],[.15,1.15],[.001,1.18]].map(([r,y])=>new THREE.Vector2(r,y)),40),lungM,g);sh.scale.set(1,1,.6);sh.castShadow=false;sh.renderOrder=3;
 const bM=M('#fdf2f8',{roughness:.5});const ends=[[-.45,-.75],[.4,-.7],[-.55,.0],[.5,.05],[0,-.85],[-.2,.55],[.25,.6]];
 for(const [x,y] of ends){tube([[0,1.0,0],[x*.3,.4,0],[x,y,0]],.035,bM,g,false,20);for(let k=0;k<6;k++)mesh(new THREE.SphereGeometry(.07,12,10),M('#f472b6',{roughness:.6}),g,[x+(rnd(k,x*9)-.5)*.2,y+(rnd(k,y*7)-.5)*.2,(rnd(k,3)-.5)*.15]);}
 return g;});
anchor('lungA',lungs[0],[-.2,.7,.3]);
tube([[0,4.7,-.3],[0,4.2,-.3],[0,3.75,-.3]],.13,M('#fbcfe8',{roughness:.5}),lw,false,20);for(let k=0;k<5;k++)mesh(new THREE.TorusGeometry(.13,.02,6,20),M('#f9a8d4'),lw,[0,4.6-k*.18,-.3],[Math.PI/2,0,0]);
for(const s of [-1,1])tube([[0,3.75,-.3],[s*.9,3.45,-.3],[s*2.0,3.1,-.3],[s*2.75,3.1,-.3]],.09,M('#fbcfe8',{roughness:.5}),lw,false,30);
anchor('tracheaA',lw,[0,4.3,-.15]);
const air=particles(60,.05,'#ffffff',lw);
const airC=[-1,1].map(s=>new THREE.CatmullRomCurve3([V(0,5.0,-.3),V(0,3.8,-.3),V(s*.9,3.45,-.3),V(s*2.0,3.1,-.3),V(s*2.75,3.0,-.3),V(s*2.75,2.1,0)]));
// blood circuit through the lungs (world-local points)
const vB=new THREE.MeshPhysicalMaterial({color:'#5b8cff',roughness:.2,transparent:true,opacity:.4,depthWrite:false}),vR=new THREE.MeshPhysicalMaterial({color:'#ff5a5a',roughness:.2,transparent:true,opacity:.4,depthWrite:false});
const top=x=>sl2([x,1.72]);
const PA=s=>s<0?[[-.21,3.25,.25],[-.9,3.35,.3],[-1.7,3.0,.1],[-2.55,2.65,0]]:[[-.21,3.25,.25],[.5,3.45,.45],[1.4,3.25,.3],[2.55,2.7,0]];
const LOOP=s=>[[s*2.8,2.3,.05],[s*3.05,1.65,.05],[s*2.7,1.2,.05],[s*2.35,1.6,.05],[s*2.4,2.1,0]];
const PV=s=>s<0?[[-2.2,2.4,-.25],[-1.2,3.65,-.45],[.3,3.7,-.4],[.78,3.35,-.05]]:[[2.25,2.35,-.25],[1.6,3.2,-.3],[.95,3.4,-.1],[.78,3.35,-.05]];
const AO=[[.21,3.3,.25],[.35,3.85,.1],[.85,4.15,-.2],[1.4,4.0,-.5],[1.6,3.4,-.7]];
const SVC=[[-.78,4.4,.1],[-.78,3.7,.2]];
for(const s of [-1,1]){tube([top(-.25),...PA(s).map(p=>V(...p))],.13,vB,lw,false,60).renderOrder=2;tube([...PV(s).map(p=>V(...p)),top(.92)],.11,vR,lw,false,60).renderOrder=2;}
tube([top(.25),...AO.map(p=>V(...p))],.15,vR,lw,false,60).renderOrder=2;tube([...SVC.map(p=>V(...p)),top(-.92)],.15,vB,lw,false,20).renderOrder=2;
anchor('pvA',lw,[1.5,3.15,-.3]);anchor('aoA',lw,[1.4,4.0,-.5]);
const circ=[-1,1].map(s=>{const pts=[...SVC.map(p=>V(...p)),...BLUEP.map(p=>sl2(p)),...PA(s).map(p=>V(...p)),...LOOP(s).map(p=>V(...p)),...PV(s).map(p=>V(...p)),...REDP.map(p=>sl2(p)),...AO.map(p=>V(...p))];
 const ds=[0];for(let i=1;i<pts.length;i++)ds.push(ds[i-1]+pts[i].distanceTo(pts[i-1]));const L=ds[ds.length-1];const i0=SVC.length+BLUEP.length+PA(s).length;
 return {c:new THREE.CatmullRomCurve3(pts),u0:ds[i0]/L,u1:ds[i0+4]/L};});
const NC=170;const cp=pcol(NC,.055,lw);
function circuit(t,P,amt,hold){cp.visible=amt>0;if(!amt)return;const F=flowF(P);
 for(let i=0;i<NC;i++){const C=circ[i%2];let u=(rnd(i,401)+F*.035+t*.004)%1;if(hold!==undefined)u=Math.min(u,hold);const p=C.c.getPointAt(u);const k=ss(C.u0,C.u1,u);_c.copy(BLUE).lerp(RED,k);cp.setColorAt(i,_c);
  const j=(rnd(i,402)-.5)*.12;setP(cp,i,p.x+j,p.y+(rnd(i,403)-.5)*.12,p.z+j,(rnd(i,404)<amt?1:0)*ss(0,.01,u)*(1-ss(.985,1,u)));}cp.instanceMatrix.needsUpdate=true;cp.instanceColor.needsUpdate=true;}
// tap and bottle
const tap=new THREE.Group();tap.position.set(5.1,0,.9);tap.rotation.y=-.4;lw.add(tap);
{const pM=M('#94a3b8',{metalness:.6,roughness:.3});mesh(new THREE.BoxGeometry(.3,1.6,.3),M('#e2e8f0'),tap,[-.45,.8,0]);tube([[-.3,1.45,0],[0,1.45,0],[.12,1.38,0],[.14,1.25,0]],.05,pM,tap,false,20);mesh(new THREE.CylinderGeometry(.06,.06,.12,12),M('#ef4444'),tap,[-.05,1.56,0]);
 mesh(new THREE.BoxGeometry(.6,.6,.5),M('#a5b4fc'),tap,[.14,.3,0]);}
const bottle=new THREE.Group();bottle.position.set(.14,.6,0);tap.add(bottle);
mesh(new THREE.CylinderGeometry(.13,.13,.4,24,1,true),glassM,bottle,[0,.2,0]);mesh(new THREE.CylinderGeometry(.05,.13,.12,24,1,true),glassM,bottle,[0,.46,0]);
const bw=mesh(new THREE.CylinderGeometry(.12,.12,.38,24),M('#3b82f6',{transparent:true,opacity:.8}),bottle,[0,.2,0]);
const tapP=particles(24,.022,'#60a5fa',tap);
anchor('bottleA',bottle,[0,.35,.13]);
function fillBottle(t,k){const lv=Math.max(.02,k);bw.scale.y=lv;bw.position.y=.01+.19*lv;tapP.visible=k>0&&k<1;for(let i=0;i<24;i++){const u=(rnd(i,501)+t*1.6)%1;setP(tapP,i,.14,1.2-u*(.6+.38*(1-lv)),0,1);}tapP.instanceMatrix.needsUpdate=true;}

// ================= BODY WORLD (see-through body) =================
const BX=60;const bw2=world('body',BX,'#ede9fe');
{const fl=mesh(new THREE.CircleGeometry(8,60),M('#ddd6fe'),bw2,[0,0,0],[-Math.PI/2,0,0]);fl.castShadow=false;
 mesh(new THREE.CylinderGeometry(.75,.85,.08,40),M('#c4b5fd'),bw2,[0,.04,0]);}
const body=new THREE.Group();body.position.set(0,.08,0);bw2.add(body);
const glass=new THREE.MeshPhysicalMaterial({color:'#c7d2fe',roughness:.15,transparent:true,opacity:.22,depthWrite:false});
const gl=[];const G=m=>{m.castShadow=false;m.renderOrder=5;gl.push(m);return m;};
G(mesh(new THREE.SphereGeometry(.3,32,24),glass,body,[0,2.62,0]));G(mesh(new THREE.CylinderGeometry(.1,.11,.2,16),glass,body,[0,2.3,0]));
{const t=G(mesh(new THREE.CapsuleGeometry(.36,.75,10,24),glass,body,[0,1.68,0]));t.scale.set(1.15,1,.62);}
for(const s of [-1,1]){G(limb([s*.43,2.1,0],[s*.6,1.62,0],.1,glass,body));G(limb([s*.6,1.62,0],[s*.74,1.12,0],.09,glass,body));G(mesh(new THREE.SphereGeometry(.11,16,12),glass,body,[s*.77,1.0,.02]));
 G(limb([s*.2,1.05,0],[s*.23,.58,0],.13,glass,body));G(limb([s*.23,.58,0],[s*.25,.14,0],.11,glass,body));const ft=G(mesh(new THREE.SphereGeometry(.12,16,12),glass,body,[s*.26,.05,.07]));ft.scale.set(.8,.45,1.4);
 mesh(new THREE.SphereGeometry(.035,12,10),M('#312e81'),body,[s*.1,2.67,.27]);}
mesh(new THREE.TorusGeometry(.08,.015,8,20,Math.PI),M('#be185d'),body,[0,2.55,.27],[0,0,Math.PI]);
const bH=makeHeart(body,{glow:.25});bH.g.position.set(.06,1.78,.07);bH.g.scale.setScalar(.13);bH.g.rotation.y=-.15;
const bLungM=new THREE.MeshStandardMaterial({color:'#f9a8d4',roughness:.4,transparent:true,opacity:.5,depthWrite:false});
for(const s of [-1,1]){const l=mesh(new THREE.SphereGeometry(1,24,18),bLungM,body,[s*.22,1.92,-.08]);l.scale.set(.17,.3,.13);l.castShadow=false;l.renderOrder=3;}
anchor('bHeart',body,[.1,1.8,.15]);
const artP=s=>[[.1,2.06,.07],[s*.2,2.15,.07],[s*.43,2.1,.06],[s*.6,1.62,.06],[s*.74,1.14,.06],[s*.77,1.0,.09]];
const legA=s=>[[.08,1.68,.08],[.05,1.42,.09],[s*.12,1.08,.09],[s*.22,.6,.09],[s*.25,.15,.1],[s*.26,.05,.2]];
const headA=[[.1,2.06,.07],[.12,2.25,0],[.13,2.45,-.04],[.12,2.65,-.1],[.04,2.82,-.12]];
const ARTS=[headA,artP(1),artP(-1),legA(1),legA(-1)];
const VEINS=ARTS.map((a,k)=>{const r=a.slice(1).reverse().map(([x,y,z])=>[x-.035*Math.sign(x||1),y,z-.045]);r.push([-.02,1.88,.03]);return r;});
const aM=M('#ef3b3b',{roughness:.35}),vM=M('#4c7cf0',{roughness:.35});
const artC=ARTS.map(p=>{tube(p,.022,aM,body,false,60);return new THREE.CatmullRomCurve3(p.map(q=>V(...q)));});
const veinC=VEINS.map(p=>{tube(p,.02,vM,body,false,60);return new THREE.CatmullRomCurve3(p.map(q=>V(...q)));});
{const p=artC[1].getPointAt(.62);anchor('bArtery',body,[p.x,p.y,p.z+.02]);const q=veinC[2].getPointAt(.4);anchor('bVein',body,[q.x,q.y,q.z]);const a=artC[2].getPointAt(.5);anchor('bArm',body,[a.x,a.y,a.z+.05]);}
anchor('bHand',body,[.78,1.0,.1]);
const NA=140,NV=120;const aP=particles(NA,.018,'#ff3b3b',body),vP=particles(NV,.018,'#3b6ff5',body);
function bodyFlow(t,P,a,v){aP.visible=a>0;vP.visible=v>0;const F=flowF(P);
 if(a>0){for(let i=0;i<NA;i++){const c=artC[i%5];const u=(rnd(i,601)+F*.09+t*.01)%1;const p=c.getPointAt(u);setP(aP,i,p.x,p.y,p.z+.012,(rnd(i,602)<a?1:0)*ss(0,.03,u)*(1-ss(.95,1,u)));}aP.instanceMatrix.needsUpdate=true;}
 if(v>0){for(let i=0;i<NV;i++){const c=veinC[i%5];const u=(rnd(i,611)+F*.08+t*.01)%1;const p=c.getPointAt(u);setP(vP,i,p.x,p.y,p.z+.012,(rnd(i,612)<v?1:0)*ss(0,.03,u)*(1-ss(.95,1,u)));}vP.instanceMatrix.needsUpdate=true;}}
// envelope (letter) riding along the arm artery
const env=new THREE.Group();body.add(env);
mesh(new THREE.BoxGeometry(.1,.065,.012),M('#ffffff'),env);{const fl=mesh(new THREE.CircleGeometry(.05,3),M('#f43f5e'),env,[0,.012,.008],[0,0,-Math.PI/2]);fl.scale.set(.75,1,1);}
anchor('envA',env,[0,.03,.01]);
const spark=particles(30,.014,'#facc15',body);
function deliver(t,k,u){env.visible=k>0;spark.visible=k>0;if(!k)return;const p=artC[1].getPointAt(u);env.position.set(p.x,p.y,p.z+.06);env.scale.setScalar(k*2);
 for(let i=0;i<30;i++){const life=fr(rnd(i,701)+t*.7);const a=rnd(i,702)*6.28,b=rnd(i,703)*3.14;const r=.04+life*.12;setP(spark,i,.77+Math.cos(a)*Math.sin(b)*r,1.0+Math.cos(b)*r,.1+Math.sin(a)*Math.sin(b)*r,(1-life)*ss(.85,.95,u));}spark.instanceMatrix.needsUpdate=true;}

// ================= reset =================
function reset(){go('room');hemi.intensity=1.1;sun.intensity=1.6;fill.intensity=.6;
 kid.visible=true;kid.position.set(0,0,.3);kid.rotation.set(0,0,0);kArm.quaternion.identity();kArm2.quaternion.identity();kArm2.scale.set(1,1,1);rope.visible=false;adult.visible=false;pulseRing.material.opacity=0;
 kidH.g.visible=true;kidH.glow(.35);kidH.beat(0);drum.visible=false;
 big.fade(1);big.glow(0);big.g.position.set(...HC);big.g.scale.setScalar(1);big.g.rotation.y=0;sec.g.position.set(...HC);sec.g.scale.setScalar(1);sec.g.rotation.y=0;sec.g.visible=false;sec.pb.visible=sec.pr.visible=false;fist.visible=false;ball.visible=false;house.visible=false;door.visible=false;steth.visible=false;doorP.rotation.y=-1.2;
 cp.visible=false;air.visible=false;tapP.visible=false;fillBottle(0,0);aP.visible=vP.visible=false;env.visible=false;spark.visible=false;show('badge','',0);document.getElementById('badge').style.display='none';}
function heartBeat(t,P,glow=.35){const ph=fr(P);kidH.beat(ph);kidH.glow(glow+.5*sqV(ph));}

const SH={};
SH.intro=(t,d,c)=>{const h0=cueT(c,'hand',d*.08),k0=cueT(c,'heart',d*.25),a0=cueT(c,'always',d*.5),i0=cueT(c,'inside',d*.8);
 const P=beats(t,x=>1.3);heartBeat(t,P,.3+.4*ss(k0-.5,k0+.5,t));kidStand(t,{happy:1,wave:t<h0-.3?1:0});
 if(t>h0-.3&&t<a0+1)aimArm(kArm2,lerp([-.3,.3,.05],[-.08,.6,.27],ss(h0-.3,h0+.4,t)));
 if(t>=i0-.4){go('heart');big.beat(fr(P));big.glow(.15*sqV(fr(P)));camPath(t,K(HX,[[i0-.4,[0,2.0,7.5],[0,1.8,0]],[d,[0,1.9,5.2],[0,1.75,0]]]));}
 else camPath(t,[[0,[.4,1.3,4.6],[0,.85,.2]],[h0+.6,[.3,.95,2.4],[.05,.7,.3]],[k0+.6,[.12,.74,1.35],[.04,.64,.3]],[a0,[.12,.74,1.35],[.04,.64,.3]],[a0+1.6,[1.1,1.1,3.2],[0,.7,.3]],[i0-.4,[1.0,1.0,2.8],[0,.7,.3]]]);
 titleOverlay(t,d,'दिल कैसे धड़कता है?','3D में देखो दिल के अंदर');};
SH.pump=(t,d,c)=>{const ch=cueT(c,'chest',d*.03),f0=cueT(c,'fist',d*.15),m0=cueT(c,'muscle',d*.3),s0=cueT(c,'squeeze',d*.42),p0=cueT(c,'push',d*.58),b0=cueT(c,'ball',d*.72),pu=cueT(c,'pump',d*.9);
 const P=beats(t,x=>1.15);
 if(t<f0-.3){go('body');bH.beat(fr(P));bH.glow(.25+.5*sqV(fr(P)));bodyFlow(t,P,.35,.3);
  camPath(t,K(BX,[[0,[0,1.6,4.6],[0,1.5,0]],[ch+1.2,[.15,1.8,1.6],[.06,1.8,0]],[f0-.3,[.15,1.8,1.5],[.06,1.8,0]]]));return;}
 go('heart');big.beat(fr(P));big.glow(.25*ss(m0,m0+1,t)*sqV(fr(P)));fist.visible=t<b0-.5;squeeze(t,P,ss(b0-.6,b0+.3,t));
 camPath(t,K(HX,[[f0-.3,[1.4,2.0,7.6],[1.3,1.6,0]],[m0,[1.4,2.0,7.4],[1.3,1.6,0]],[m0+1.4,[.4,1.9,5.0],[0,1.75,0]],[p0,[.6,2.3,4.6],[.2,2.0,0]],[b0-.6,[.6,2.3,4.6],[.2,2.0,0]],[b0+.6,[-1.6,1.8,6.0],[-1.5,1.5,0]],[pu-.2,[-1.5,1.8,6.0],[-1.4,1.5,0]],[pu+1.2,[-.7,2.0,8.2],[-.9,1.5,0]],[d,[-.7,2.0,8.4],[-.9,1.5,0]]]));};
SH.rooms=(t,d,c)=>{const k0=cueT(c,'cut',d*.05),f0=cueT(c,'four',d*.15),tp=cueT(c,'top',d*.25),bt=cueT(c,'bottom',d*.35),i0=cueT(c,'in',d*.45),o0=cueT(c,'out',d*.55),w0=cueT(c,'wall',d*.7),h0=cueT(c,'house',d*.85);
 go('heart');const P=beats(t,x=>.75);const ph=fr(P);const op=1-ss(k0,k0+1.6,t);big.fade(op);big.beat(ph);sec.g.visible=op<.99;sec.beat(ph);
 sec.flow(t,P,ss(i0-.6,i0+.4,t)*.5+ss(o0-.6,o0+.4,t)*.5);house.visible=t>h0-.5;house.scale.setScalar(ss(h0-.5,h0+.3,t)+.001);
 camPath(t,K(HX,[[0,[0,2.0,5.6],[0,1.75,0]],[k0+1.8,[0,1.8,5.2],[0,1.75,0]],[tp-.3,[0,1.8,5.2],[0,1.75,0]],[tp+.8,[0,2.3,3.9],[0,2.2,0]],[bt,[0,2.3,3.9],[0,2.2,0]],[bt+1,[0,1.45,4.1],[0,1.3,0]],[i0,[0,1.9,5.3],[0,1.85,0]],[o0,[0,2.3,5.0],[0,2.2,0]],[w0,[.4,1.5,4.4],[0,1.4,0]],[h0-.5,[.4,1.5,4.6],[0,1.5,0]],[h0+1,[1.7,1.9,6.6],[1.6,1.4,0]],[d,[1.7,1.9,6.8],[1.6,1.4,0]]]));};
SH.vessels=(t,d,c)=>{const b0=cueT(c,'body',d*.04),tb=cueT(c,'tubes',d*.15),hd=cueT(c,'head',d*.25),ar=cueT(c,'arteries',d*.38),ve=cueT(c,'veins',d*.55),ox=cueT(c,'oxygen',d*.68),ev=cueT(c,'every',d*.8),po=cueT(c,'postman',d*.9);
 go('body');const P=beats(t,x=>1.1);bH.beat(fr(P));bH.glow(.25+.5*sqV(fr(P)));
 bodyFlow(t,P,ss(b0-.3,b0+.8,t)*(t>ve&&t<ox?.35:1),ss(b0-.3,b0+.8,t)*(t>ar&&t<ve?.35:1));
 deliver(t,ss(ox-.2,ox+.4,t),Math.min(.97,ss(ox,po+1.2,t)));
 camPath(t,K(BX,[[0,[0,1.5,5.0],[0,1.45,0]],[tb+.6,[0,1.5,4.9],[0,1.45,0]],[hd+.4,[.3,2.1,2.6],[0,2.0,0]],[hd+2.2,[.3,.9,3.6],[0,.9,0]],[ar,[.9,1.7,2.6],[.4,1.6,0]],[ve-.2,[.9,1.7,2.6],[.4,1.6,0]],[ve+.8,[-.8,1.7,2.6],[-.35,1.6,0]],[ox-.2,[-.8,1.7,2.6],[-.35,1.6,0]],[ox+1,[1.0,1.55,2.3],[.45,1.45,0]],[po,[1.1,1.3,1.8],[.6,1.25,0]],[d,[1.2,1.15,1.5],[.72,1.05,0]]]));};
SH.lungs=(t,d,c)=>{const bk=cueT(c,'back',d*.03),bl=cueT(c,'blue',d*.14),lu=cueT(c,'lungs',d*.26),br=cueT(c,'breathe',d*.4),rd=cueT(c,'red',d*.52),ot=cueT(c,'other',d*.66),by=cueT(c,'body',d*.76),bo=cueT(c,'bottle',d*.88);
 go('lungs');const P=beats(t,x=>.8);sec2.beat(fr(P));
 const br1=Math.sin(t*1.4);lungs.forEach(l=>l.scale.set(1+.05*br1,1+.04*br1,1+.05*br1));
 circuit(t,P,1);air.visible=t>br-.4;if(air.visible){for(let i=0;i<60;i++){const u=fr(rnd(i,801)+t*.25);const p=airC[i%2].getPointAt(u);setP(air,i,p.x+(rnd(i,802)-.5)*.1,p.y,p.z+(rnd(i,803)-.5)*.1,ss(br-.4,br+.4,t)*(1-ss(.9,1,u)));}air.instanceMatrix.needsUpdate=true;}
 fillBottle(t,ss(bo+.4,d-.5,t));
 camPath(t,K(LX,[[0,[0,2.5,9.8],[0,2.2,0]],[bl-.2,[-.6,3.0,4.8],[-.6,2.8,0]],[bl+1.4,[-.6,3.0,4.8],[-.6,2.8,0]],[lu+.6,[-1.7,2.4,6.4],[-1.7,2.2,0]],[br,[0,2.5,9.8],[0,2.25,0]],[rd-.2,[0,2.5,9.8],[0,2.25,0]],[rd+.9,[1.4,2.9,6.2],[1.3,2.7,0]],[ot,[.7,1.9,5.6],[.5,1.7,0]],[by-.2,[.7,2.1,5.8],[.5,1.9,0]],[by+1,[1.0,3.0,7.2],[.9,2.7,0]],[bo-.3,[1.0,3.0,7.2],[.9,2.7,0]],[bo+1,[5.0,1.4,3.4],[5.1,.9,.8]],[d,[4.9,1.35,3.2],[5.1,.9,.8]]]));};
SH.valves=(t,d,c)=>{const dr=cueT(c,'doors',d*.03),va=cueT(c,'valve',d*.12),ow=cueT(c,'oneway',d*.22),lb=cueT(c,'lub',d*.4),db=cueT(c,'dub',d*.47),bt=cueT(c,'beat',d*.6),do0=cueT(c,'door',d*.72),dc=cueT(c,'doctor',d*.88);
 go('heart');big.fade(0);sec.g.visible=true;
 const k=.34/Math.max(.6,db-lb);const r=x=>x<lb-.6?0:(x<db+1.4?k:.95);const P=(.08-.6*k)+beats(t,r);const ph=fr(P);
 sec.beat(t<lb-.6?.02:ph);sec.flow(t,t<lb-.6?t*.05:P,.85);
 if(t>lb-.1&&t<do0-.2){const tx=ph>=.08&&ph<.32?'लब!':(ph>=.42&&ph<.66?'डब!':'');if(tx)show('badge','💓 '+tx);}
 door.visible=true;doorP.rotation.y=-1.25*(1-ss(do0+.2,do0+.55,t));steth.visible=t>dc-.6;
 camPath(t,K(HX,[[0,[0,1.9,5.0],[0,1.75,0]],[va,[-.3,2.0,3.4],[-.2,2.0,0]],[lb-.6,[-.3,2.0,3.4],[-.2,2.0,0]],[db+1.5,[-.1,2.0,3.6],[-.1,1.95,0]],[bt,[0,1.85,4.8],[0,1.75,0]],[do0-.4,[0,1.85,4.8],[0,1.75,0]],[do0+.6,[-1.8,1.5,5.6],[-2.0,1.2,0]],[dc-.5,[-1.8,1.5,5.6],[-2.0,1.2,0]],[dc+.8,[.9,1.7,5.4],[.7,1.5,0]],[d,[.9,1.7,5.6],[.7,1.5,0]]]));};
SH.pulse=(t,d,c)=>{const w0=cueT(c,'wrist',d*.04),fi=cueT(c,'fingers',d*.14),pu=cueT(c,'pulse',d*.24),ps=cueT(c,'push',d*.32),mi=cueT(c,'minute',d*.42),ju=cueT(c,'jump',d*.55),fa=cueT(c,'fast',d*.68),ox=cueT(c,'oxygen',d*.78),dr=cueT(c,'drum',d*.88);
 const rate=x=>1.45+1.0*ss(ju,ju+2.5,x);const P=beats(t,rate);const ph=fr(P);heartBeat(t,P,.35);
 const jumping=t>ju-.2&&t<fa-.3;kidStand(t,{happy:1});
 if(jumping){kid.position.y=Math.abs(Math.sin((t-ju)*7))*.18;kArm.rotation.set(0,0,2.5+Math.sin(t*14)*.3);kArm2.rotation.set(0,0,-2.5-Math.sin(t*14)*.3);}
 else if(t>w0-.4){const hand=[.2,.46,.42];aimArm(kArm,hand);kid.updateMatrixWorld(true);const d1=V(...hand).sub(kArm.position).normalize();const wr=kArm.position.clone().addScaledVector(d1,.27);
  const tg=wr.clone().add(V(-.02,.04,.05));const k2=ss(fi-.3,fi+.5,t);const T2=lerp([-.3,.3,.1],tg.toArray(),k2);aimArm(kArm2,T2);kArm2.scale.y=1+k2*Math.max(0,V(...T2).distanceTo(kArm2.position)/.37-1);}
 pulseRing.material.opacity=t>pu-.2&&!jumping?(1-ss(.08,.4,ph))*.9:0;pulseRing.scale.setScalar(1+3*ss(.08,.4,ph));
 if(t>mi-.2&&t<ju)show('badge','💓 लगभग 90 / मिनट');if(t>=fa-.3&&t<dr)show('badge','💓 तेज़! 130 / मिनट');
 drum.visible=t>dr-.6;if(drum.visible){const v=sqV(ph);skins.forEach(s=>s.scale.set(1,1+3*v,1));drumBody.scale.setScalar(1+.03*v);}
 camPath(t,[[0,[.5,1.1,3.2],[0,.75,.3]],[w0+.6,[.75,.85,1.75],[.25,.55,.6]],[ps-.2,[.75,.85,1.75],[.25,.55,.6]],[ps+.9,[.45,.9,2.0],[.12,.62,.45]],[ju-.4,[.45,.9,2.0],[.12,.62,.45]],[ju+.6,[.6,1.0,3.3],[0,.7,.3]],[dr-.6,[.4,1.0,3.3],[0,.7,.3]],[dr+.6,[-.8,1.0,3.4],[-.55,.6,.3]],[d,[-.8,1.0,3.5],[-.55,.6,.3]]]);};
SH.healthy=(t,d,c)=>{const st=cueT(c,'strong',d*.04),rn=cueT(c,'run',d*.12),ro=cueT(c,'rope',d*.2),fo=cueT(c,'food',d*.3),fd=cueT(c,'fried',d*.45),sw=cueT(c,'sweet',d*.52),sl=cueT(c,'sleep',d*.6),so=cueT(c,'slow',d*.7),pn=cueT(c,'pain',d*.8),tl=cueT(c,'tell',d*.92);
 const sleeping=t>sl-.4&&t<pn-.3;const rate=x=>(x>sl&&x<pn)?.9:1.6;const P=beats(t,rate);heartBeat(t,P,.35+.3*ss(st,st+1,t)*(t<rn?1:0));
 kidStand(t,{happy:1});
 if(t<rn){kidH.g.scale.setScalar(.068*(1+.25*ss(st,st+1,t)));kArm.rotation.set(0,0,2.2);kArm2.rotation.set(0,0,-2.2);}
 else kidH.g.scale.setScalar(.068);
 if(t>=rn&&t<fo){rope.visible=true;const a=(t-rn)*6.5;rope.rotation.x=-a;kid.position.y=Math.max(0,-Math.cos(a))*.16;kArm.rotation.set(0,0,.55);kArm2.rotation.set(0,0,-.55);}
 if(sleeping){kid.position.set(-2.65,.47,-1.15);kid.rotation.set(-Math.PI/2,0,0);kid.userData.eyes.forEach(e=>e.scale.y=.15);}
 adult.visible=t>tl-.6;if(adult.visible)adult.userData.pose(t,{happy:.9});
 camPath(t,[[0,[.3,1.0,2.6],[0,.75,.3]],[rn-.2,[.3,1.0,2.6],[0,.75,.3]],[rn+.8,[.6,1.2,3.6],[0,.75,.3]],[fo-.3,[.6,1.2,3.6],[0,.75,.3]],[fo+.8,[1.65,1.45,1.75],[1.6,.7,-.35]],[sl-.4,[1.7,1.45,1.85],[1.62,.7,-.35]],[sl+.6,[-1.1,1.6,1.6],[-2.65,.5,-1.4]],[pn-.3,[-1.2,1.6,1.7],[-2.65,.5,-1.4]],[pn+.6,[.2,1.15,2.8],[-.4,.8,.1]],[d,[.2,1.15,3.0],[-.4,.8,.1]]]);};
SH.recap=(t,d,c)=>{const pm=cueT(c,'pump',d*.06),rm=cueT(c,'rooms',d*.16),ar=cueT(c,'arteries',d*.26),ve=cueT(c,'veins',d*.38),lu=cueT(c,'lungs',d*.5),va=cueT(c,'valves',d*.62),hb=cueT(c,'habits',d*.8),fo=cueT(c,'food',d*.86),sp=cueT(c,'sleep',d*.92);
 const P=beats(t,x=>1.1);const ph=fr(P);
 if(t<rm-.3){go('heart');big.beat(ph);big.glow(.2*sqV(ph));fist.visible=true;camPath(t,K(HX,[[0,[1.4,2.0,7.6],[1.3,1.6,0]],[rm-.3,[1.0,2.0,6.6],[1.0,1.6,0]]]));return;}
 if(t<ar-.3){go('heart');big.fade(0);sec.g.visible=true;sec.beat(ph);sec.flow(t,P,.8);camPath(t,K(HX,[[rm-.3,[0,1.8,5.0],[0,1.75,0]],[ar-.3,[0,1.8,4.7],[0,1.75,0]]]));return;}
 if(t<lu-.3){go('body');bH.beat(ph);bH.glow(.25+.5*sqV(ph));bodyFlow(t,P,t<ve?1:.35,t<ve?.35:1);camPath(t,K(BX,[[ar-.3,[0,1.5,4.8],[0,1.45,0]],[lu-.3,[0,1.6,4.0],[0,1.5,0]]]));return;}
 if(t<va-.3){go('lungs');sec2.beat(ph);circuit(t,P,1);camPath(t,K(LX,[[lu-.3,[0,2.5,9.6],[0,2.2,0]],[va-.3,[-.4,2.5,9.0],[-.4,2.2,0]]]));return;}
 if(t<hb-.3){go('heart');big.fade(0);sec.g.visible=true;sec.beat(ph);sec.flow(t,P,.8);const tx=ph>=.08&&ph<.32?'लब!':(ph>=.42&&ph<.66?'डब!':'');if(tx)show('badge','💓 '+tx);
  camPath(t,K(HX,[[va-.3,[-.2,2.0,3.6],[-.2,1.95,0]],[hb-.3,[-.1,2.0,3.8],[-.1,1.95,0]]]));return;}
 heartBeat(t,P,.4);kidStand(t,{happy:1});rope.visible=true;const a=(t-hb)*6.5;rope.rotation.x=-a;kid.position.y=Math.max(0,-Math.cos(a))*.16;kArm.rotation.set(0,0,.55);kArm2.rotation.set(0,0,-.55);
 camPath(t,[[hb-.3,[.4,1.5,4.4],[-.2,.7,-.3]],[d,[.2,1.6,4.9],[-.4,.7,-.4]]]);};
SH.outro=(t,d,c)=>{const P=beats(t,x=>1.2);heartBeat(t,P,.4);kidStand(t,{wave:t>cueT(c,'bye',d*.85)?1:0,happy:1});
 setCam(orbit([0,.75,.3],2.6,.45,.3+t*.02),[0,.72,.3]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{go('heart');bg('#ffd1dc');big.g.position.set(-1.75,1.55,.3);big.g.scale.setScalar(.82);big.g.rotation.y=.35;big.beat(.2);big.glow(.12);sec.g.visible=true;sec.g.position.set(1.45,1.6,0);sec.g.scale.setScalar(.85);sec.g.rotation.y=-.25;sec.beat(.3);sec.flow(3,3.3,1);setCam([20,1.75,5.6],[20,1.62,0]);};
run(SH,reset);
