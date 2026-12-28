import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,run,outroOverlay,titleOverlay} from '../lib.js';

// ================= garden: soil block with a cut-away front face (z=.6), plant standing at the front edge =================
const SKY='#9ad8fb';
const world=new THREE.Group();scene.add(world);
const FZ=.6;
const soilM=M('#7a4a26',{roughness:1}),grassM=M('#6cc24a',{roughness:.9});
const ground=new THREE.Mesh(new THREE.BoxGeometry(12,2.2,6.6),[soilM,soilM,grassM,soilM,soilM,soilM]);ground.position.set(0,-1.1,FZ-3.3);ground.receiveShadow=true;world.add(ground);
mesh(new THREE.PlaneGeometry(12,.22),M('#4a2c14',{roughness:1}),world,[0,-.11,FZ+.002]).castShadow=false;
mesh(new THREE.PlaneGeometry(12,.7),M('#956336',{roughness:1}),world,[0,-1.85,FZ+.002]).castShadow=false;
for(let i=0;i<34;i++){const s=mesh(new THREE.IcosahedronGeometry(.05+.07*rnd(i,3),0),M(['#9ca3af','#a8a29e','#78716c'][i%3],{flatShading:true}),world,[-5.8+rnd(i,1)*11.6,-.35-rnd(i,2)*1.75,FZ+.01]);s.scale.z=.4;s.rotation.set(i,i*2,i*3);}
// moist patches in the soil
for(let i=0;i<14;i++){const m=mesh(new THREE.CircleGeometry(.12+.1*rnd(i,5),16),M('#5a3519',{roughness:1}),world,[-3+rnd(i,6)*6,-.4-rnd(i,7)*1.2,FZ+.004]);m.scale.y=.6;m.castShadow=false;}
anchor('soilA',world,[-1.4,-.9,FZ+.02]);
// background hills, bushes, trees, little flowers
for(const [x,z,s] of [[-4,-5.2,2.2],[1.5,-5.6,2.6],[5,-5,2]]){const h=mesh(new THREE.SphereGeometry(1,28,16),M('#58b03a',{roughness:.9}),world,[x,-.4,z]);h.scale.set(s*1.3,s*.55,s*.6);}
function tree(x,z,s){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);world.add(g);mesh(new THREE.CylinderGeometry(.07,.1,.7,10),M('#8b5a2b'),g,[0,.35,0]);
 for(const [dx,dy,dz,r] of [[0,.95,0,.38],[.22,.82,.05,.26],[-.2,.85,-.05,.27],[0,1.2,0,.25]])mesh(new THREE.SphereGeometry(r,16,12),M('#2f9e44',{roughness:.85}),g,[dx,dy,dz]);return g;}
tree(-3.6,-2.8,1.3);tree(-2.2,-3.6,1.0);tree(3.4,-3.2,1.2);tree(4.6,-2.2,.9);tree(-5,-1.2,.9);
for(let i=0;i<26;i++){const x=-5.5+rnd(i,21)*11,z=-2.6+rnd(i,22)*3.0;if(Math.abs(x)<.7&&z>-.6)continue;const g=new THREE.Group();g.position.set(x,0,z);world.add(g);
 mesh(new THREE.CylinderGeometry(.008,.008,.16,5),M('#2f9e44'),g,[0,.08,0]);mesh(new THREE.SphereGeometry(.035,10,8),M(['#f472b6','#facc15','#ffffff','#a78bfa'][i%4]),g,[0,.17,0]);}
// sun
const sunG=new THREE.Group();sunG.position.set(-3.8,4.4,-3.6);world.add(sunG);
mesh(new THREE.SphereGeometry(.6,32,24),B('#fde047'),sunG).castShadow=false;
const halo=mesh(new THREE.SphereGeometry(.95,32,24),B('#fef08a',{transparent:true,opacity:.28,depthWrite:false}),sunG);halo.castShadow=false;
const spikes=new THREE.Group();sunG.add(spikes);for(let i=0;i<12;i++){const a=i/12*Math.PI*2;mesh(new THREE.ConeGeometry(.1,.34,8),B('#facc15'),spikes,[Math.cos(a)*.85,Math.sin(a)*.85,0],[0,0,a-Math.PI/2]).castShadow=false;}
spikes.lookAt(V(0,1,6).sub(sunG.position));
anchor('sunA',sunG,[0,-.3,.5]);

// ---------------- the plant ----------------
const plant=new THREE.Group();world.add(plant);
const stemM=M('#4d9e2f',{roughness:.6});
const stemC=new THREE.CatmullRomCurve3([V(0,-.03,FZ),V(.04,.6,FZ),V(-.03,1.25,FZ),V(.02,1.75,FZ),V(0,2.08,FZ)]);
const stem=new THREE.Mesh(new THREE.TubeGeometry(stemC,80,.07,12,false),stemM);stem.castShadow=true;plant.add(stem);
const stemPt=y=>stemC.getPointAt(Math.min(1,Math.max(0,(y+.03)/2.11)));
anchor('stemA',plant,[.06,.75,FZ+.04]);
// leaves: flat shape, drooping, double-sided
const leafM=M('#3fae3a',{roughness:.55,side:THREE.DoubleSide,emissive:'#22c55e',emissiveIntensity:0});
function leafGeo(L,W){const s=new THREE.Shape();s.moveTo(0,0);s.quadraticCurveTo(L*.3,W*.62,L,0);s.quadraticCurveTo(L*.3,-W*.62,0,0);const g=new THREE.ShapeGeometry(s,14);
 const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i);p.setZ(i,-.35*(x/L)**2*L+.25*Math.abs(y));}g.rotateX(-Math.PI/2);g.computeVertexNormals();return g;}
const leaves=[];
const LD=[[.42,.15,.8],[.62,Math.PI-.25,.78],[.85,.55,.74],[1.05,Math.PI+.5,.72],[1.28,-.35,.66],[1.5,Math.PI-.55,.62],[1.72,.25,.56],[1.9,Math.PI+.2,.48],[2.04,-.9,.4],[2.06,Math.PI+.9,.38]];
LD.forEach(([y,ang,L],i)=>{const g=new THREE.Group();g.position.copy(stemPt(y));g.rotation.set(0,-ang,0);plant.add(g);const inner=new THREE.Group();inner.rotation.z=.42;inner.userData.roll=.85*Math.sign(Math.cos(ang));inner.rotation.x=inner.userData.roll;g.add(inner);
 mesh(new THREE.CylinderGeometry(.012,.014,.1,6),stemM,inner,[.05,0,0],[0,0,Math.PI/2]);
 const lf=mesh(leafGeo(L,L*.55),leafM,inner,[.08,0,0]);
 tube([[.08,.005,0],[.08+L*.5,-.03*L,0],[.08+L*.95,-.3*L+.01,0]],.006,M('#a3e635'),inner,false,12);
 const c=new THREE.Object3D();c.position.set(.08+L*.45,-.04*L,0);inner.add(c);leaves.push({g,inner,c,y,ang,L,i});});
anchors.leafA=leaves[4].c;anchors.leafB=leaves[5].c;
// fruits (red, round) on short stalks
const fruits=[[.95,1,[.34,.74,FZ+.12]],[1.36,-1,[-.34,1.1,FZ+.1]]].map(([y,s,p])=>{const b=stemPt(y);tube([[b.x,b.y,b.z],[p[0]*.6,p[1]+.18,p[2]-.03],[p[0],p[1]+.1,p[2]]],.012,stemM,plant,false,12);
 const f=mesh(new THREE.SphereGeometry(.11,24,18),M('#ef4444',{roughness:.35}),plant,p);f.scale.y=.9;
 for(let k=0;k<5;k++){const a=k/5*Math.PI*2;mesh(new THREE.ConeGeometry(.018,.07,5),stemM,plant,[p[0]+Math.cos(a)*.03,p[1]+.095,p[2]+Math.sin(a)*.03],[Math.sin(a)*1.2,0,-Math.cos(a)*1.2]);}return f;});
anchors.fruitA=fruits[0];
// little yellow flower on top
{const tp=stemPt(2.08);const fl=new THREE.Group();fl.position.set(tp.x,tp.y+.05,tp.z);plant.add(fl);
 for(let k=0;k<6;k++){const a=k/6*Math.PI*2;const pe=mesh(new THREE.SphereGeometry(.05,12,8),M('#fde047'),fl,[Math.cos(a)*.06,0,Math.sin(a)*.06]);pe.scale.set(1,.35,.6);pe.rotation.y=-a;}
 mesh(new THREE.SphereGeometry(.03,10,8),M('#f97316'),fl,[0,.015,0]);}
// roots drawn on the cut face
const rootM=M('#ecd9b0',{roughness:.8});
const RZ=FZ+.035;
const rootPts=[[[0,-.02],[.02,-.4],[-.05,-.9],[.02,-1.35],[-.02,-1.7]],[[0,-.12],[.35,-.25],[.7,-.45],[1.05,-.62],[1.3,-.9]],[[0,-.28],[-.4,-.42],[-.8,-.6],[-1.2,-.78],[-1.45,-1.05]],
 [[.01,-.62],[.35,-.82],[.6,-1.08],[.78,-1.38]],[[-.03,-.82],[-.38,-1.02],[-.62,-1.3],[-.75,-1.55]],[[.0,-1.1],[.28,-1.32],[.4,-1.6]],[[.18,-.2],[.3,-.05],[.5,-.1]]];
const rootC=rootPts.map((pp,k)=>new THREE.CatmullRomCurve3(pp.map(([x,y])=>V(x,y,RZ+.01*rnd(k,9)))));
rootC.forEach((c,k)=>{const r=k===0?.042:(k<3?.03:.022);const g=new THREE.TubeGeometry(c,60,r,8,false);
 // taper towards the tip
 const p=g.attributes.position;const n=61;for(let i=0;i<p.count;i++){const u=Math.floor(i/9)/(n-1);const q=c.getPointAt(Math.min(1,u));const f=1-.7*u;p.setXYZ(i,q.x+(p.getX(i)-q.x)*f,q.y+(p.getY(i)-q.y)*f,q.z+(p.getZ(i)-q.z)*f);}g.computeVertexNormals();
 const m=new THREE.Mesh(g,rootM);m.castShadow=false;world.add(m);});
// root hairs
const hairs=new THREE.Group();world.add(hairs);const hairM=M('#f5ecd5',{roughness:.8});
for(let i=0;i<150;i++){const c=rootC[i%7];const u=.35+.62*rnd(i,31);const p=c.getPointAt(u),tg=c.getTangentAt(u);const nrm=V(-tg.y,tg.x,0).normalize().multiplyScalar(rnd(i,32)<.5?1:-1);
 const len=.05+.05*rnd(i,33);const m=new THREE.Mesh(new THREE.CylinderGeometry(.004,.006,len,4),hairM);m.position.copy(p).addScaledVector(nrm,len/2+.015);m.position.z+=.01;
 m.quaternion.setFromUnitVectors(V(0,1,0),nrm.clone().add(tg.clone().multiplyScalar((rnd(i,34)-.5)*.8)).normalize());hairs.add(m);}
{const p=rootC[1].getPointAt(.55);anchor('rootA',world,[p.x,p.y,p.z]);const q=rootC[2].getPointAt(.78);anchor('rootHairA',world,[q.x,q.y-.05,q.z]);}
anchor('waterSoil',world,[1.05,-1.0,RZ+.04]);anchor('mineralA',world,[-1.0,-1.05,RZ+.04]);
// --- particles on the main plant
const NW=110;const waterP=particles(NW,.028,'#2563eb',world);
const NMn=36;const minP=particles(NMn,.022,'#f59e0b',world);
function soilWater(t,amt,mn){waterP.visible=amt>0;minP.visible=mn>0;
 if(amt>0){for(let i=0;i<NW;i++){const c=rootC[i%7];const life=(rnd(i,41)+t*.12)%1;const u=1-life;const p=c.getPointAt(Math.max(0,Math.min(1,u)));
  const off=(1-ss(0,.35,life))*(.25+.15*rnd(i,42));const a=rnd(i,43)*6.28;setP(waterP,i,p.x+Math.cos(a)*off,p.y+Math.sin(a)*off,RZ+.05,(rnd(i,44)<amt?1:0)*ss(0,.08,life)*(1-ss(.9,1,life)));}waterP.instanceMatrix.needsUpdate=true;}
 if(mn>0){for(let i=0;i<NMn;i++){const c=rootC[(i*3)%7];const life=(rnd(i,51)+t*.1)%1;const p=c.getPointAt(1-life);const off=(1-ss(0,.4,life))*(.3+.1*rnd(i,52));const a=rnd(i,53)*6.28;
  setP(minP,i,p.x+Math.cos(a)*off,p.y+Math.sin(a)*off,RZ+.055,(rnd(i,54)<mn?1:0)*ss(0,.08,life)*(1-ss(.9,1,life)));}minP.instanceMatrix.needsUpdate=true;}}
// paths up the stem into each leaf (water) and back down to fruits / roots (sugar)
plant.updateMatrixWorld(true);
const leafW=leaves.map(l=>{const v=new THREE.Vector3();l.c.getWorldPosition(v);return v;});
const upC=leaves.map((l,i)=>{const pts=[];for(let y=-.02;y<l.y;y+=.35)pts.push(stemPt(y).clone().add(V(0,0,.075)));pts.push(stemPt(l.y).clone().add(V(0,0,.07)));pts.push(leafW[i].clone().add(V(0,.03,0)));return new THREE.CatmullRomCurve3(pts);});
const downC=leaves.map((l,i)=>{const pts=[leafW[i].clone().add(V(0,.03,0)),stemPt(l.y).clone().add(V(0,0,.075))];
 if(i%3===0){const f=fruits[0].position;for(let y=l.y-.3;y>.98;y-=.3)pts.push(stemPt(y).clone().add(V(0,0,.075)));pts.push(stemPt(.95).clone().add(V(0,0,.075)),V(f.x*.6,f.y+.16,f.z),f.clone());}
 else if(i%3===1){const f=fruits[1].position;for(let y=l.y;y<1.33;y+=.3)pts.push(stemPt(y).clone().add(V(0,0,.075)));for(let y=l.y-.3;y>1.38;y-=.3)pts.push(stemPt(y).clone().add(V(0,0,.075)));pts.push(stemPt(1.36).clone().add(V(0,0,.075)),V(f.x*.6,f.y+.18,f.z),f.clone());}
 else{for(let y=l.y-.3;y>0;y-=.35)pts.push(stemPt(y).clone().add(V(0,0,.075)));const rc=rootC[(i>>1)%3];[.15,.4,.65,.9].forEach(u=>pts.push(rc.getPointAt(u).clone().add(V(0,0,.04))));}
 const out=[pts[0]];for(let k=1;k<pts.length;k++)if(pts[k].distanceTo(out[out.length-1])>.05)out.push(pts[k]);return new THREE.CatmullRomCurve3(out);});
const NU=90;const upP=particles(NU,.026,'#3b82f6',world);
const NS=90;const sugP=particles(NS,.03,'#fb923c',world);
function along(im,curves,n,t,amt,speed,seed){im.visible=amt>0;if(!amt)return;for(let i=0;i<n;i++){const c=curves[i%curves.length];const u=(rnd(i,seed)+t*speed)%1;const p=c.getPointAt(u);
 setP(im,i,p.x,p.y,p.z,(rnd(i,seed+1)<amt?1:0)*ss(0,.05,u)*(1-ss(.93,1,u)));}im.instanceMatrix.needsUpdate=true;}
const waterUp=(t,a)=>along(upP,upC,NU,t,a,.22,61);
const sugarDown=(t,a)=>along(sugP,downC,NS,t,a,.16,71);
// sun rays to leaves
const rayM=B('#fde047',{transparent:true,opacity:0,depthWrite:false});
const rays=[1,3,4,5,6,7].map(k=>{const A=sunG.position.clone(),Bv=leafW[k];const d=Bv.clone().sub(A);const m=new THREE.Mesh(new THREE.CylinderGeometry(.025,.06,d.length(),8),rayM);
 m.position.copy(A).add(Bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());world.add(m);return m;});
anchor('raySun',world,[(sunG.position.x+leafW[5].x)/2,(sunG.position.y+leafW[5].y)/2,(sunG.position.z+leafW[5].z)/2]);
// kid
const kid=makeKid(world,'#f97316');kid.scale.setScalar(.85);
const KH=V(1.45,.86,.12);
anchor('kidA',world,[1.45,.9,.1]);
// oxygen out of leaves to the kid, CO2 from kid to leaves
const NO=60;const o2P=particles(NO,.032,'#38bdf8',world);const NC=40;const co2P=particles(NC,.032,'#6b7280',world);
const o2C=[2,4,6,1,3].map(k=>new THREE.CatmullRomCurve3([leafW[k].clone().add(V(0,.05,0)),leafW[k].clone().lerp(KH,.5).add(V(0,.35,.2)),KH.clone().add(V(-.05,.02,.12))]));
const co2C=[0,2,4].map(k=>new THREE.CatmullRomCurve3([KH.clone().add(V(-.08,-.06,.12)),leafW[k].clone().lerp(KH,.5).add(V(0,-.25,.25)),leafW[k].clone().add(V(0,-.03,0))]));
anchor('o2Main',world,[...leafW[4].clone().lerp(KH,.5).add(V(0,.35,.2)).toArray()]);
anchor('co2Main',world,[...leafW[2].clone().lerp(KH,.5).add(V(0,-.25,.25)).toArray()]);
const oxy=(t,a)=>along(o2P,o2C,NO,t,a,.2,81);const co2=(t,a)=>along(co2P,co2C,NC,t,a,.2,91);
// juice glass with a straw (comparison for roots)
const juice=new THREE.Group();juice.position.set(-1.0,0,.15);world.add(juice);
const glassM=new THREE.MeshPhysicalMaterial({color:'#e0f2fe',roughness:.05,transparent:true,opacity:.32,side:THREE.DoubleSide});
mesh(new THREE.CylinderGeometry(.15,.13,.42,32,1,true),glassM,juice,[0,.21,0]);mesh(new THREE.CylinderGeometry(.13,.13,.015,32),glassM,juice,[0,.008,0]);
const juiceL=mesh(new THREE.CylinderGeometry(.14,.125,.34,32),M('#fb923c',{roughness:.3,transparent:true,opacity:.92}),juice,[0,.18,0]);
const strawPts=[[.04,.04,0],[.04,.5,0],[.06,.58,0],[.14,.62,0]];tube(strawPts,.016,M('#ec4899',{roughness:.4}),juice,false,30);
anchor('strawA',juice,[.06,.56,0]);anchor('juiceA',juice,[-.06,.2,.12]);
const sipP=particles(14,.012,'#f97316',juice);const strawC=new THREE.CatmullRomCurve3(strawPts.map(p=>V(p[0],p[1],p[2]+.018)));
function sip(t,k){juice.visible=k>0;if(!k)return;juice.scale.setScalar(ss(0,1,k));const lv=.34*(1-.4*ss(0,1,(t%14)/14));juiceL.scale.y=lv/.34;juiceL.position.y=.01+lv/2;
 for(let i=0;i<14;i++){const u=(rnd(i,101)+t*.6)%1;const p=strawC.getPointAt(u);setP(sipP,i,p.x,p.y,p.z,1);}sipP.instanceMatrix.needsUpdate=true;}
// solar panel (comparison for chlorophyll)
const panel=new THREE.Group();panel.position.set(1.9,0,-.3);world.add(panel);
mesh(new THREE.CylinderGeometry(.03,.03,.7,10),M('#9ca3af',{metalness:.6,roughness:.3}),panel,[0,.35,0]);
const pTop=new THREE.Group();pTop.position.set(0,.72,0);pTop.rotation.set(0,.6,0);panel.add(pTop);const pTilt=new THREE.Group();pTilt.rotation.x=-.9;pTop.add(pTilt);
const panelM=M('#1e3a8a',{roughness:.25,metalness:.4,emissive:'#3b82f6',emissiveIntensity:0});
mesh(new THREE.BoxGeometry(.8,.5,.03),panelM,pTilt,[0,0,0]);
for(let i=-1;i<=1;i++)mesh(new THREE.BoxGeometry(.008,.5,.035),M('#e5e7eb'),pTilt,[i*.2,0,0]);for(const j of [-.12,.12])mesh(new THREE.BoxGeometry(.8,.008,.035),M('#e5e7eb'),pTilt,[0,j,0]);
mesh(new THREE.BoxGeometry(.84,.54,.02),M('#cbd5e1',{metalness:.6}),pTilt,[0,0,-.02]);
anchor('panelA',pTilt,[.1,.1,.03]);
const bulbP=new THREE.Group();panel.add(bulbP);
// sapling the kid plants
const sapling=new THREE.Group();sapling.position.set(2.3,0,.15);world.add(sapling);
mesh(new THREE.CylinderGeometry(.015,.02,.3,8),stemM,sapling,[0,.15,0]);
for(const s of [-1,1]){const g=new THREE.Group();g.position.set(0,.28,0);g.rotation.set(0,s>0?0:Math.PI,.5);sapling.add(g);mesh(leafGeo(.16,.09),leafM,g,[0,0,0]);}
mesh(new THREE.CylinderGeometry(.12,.14,.03,20),M('#5a3519'),sapling,[0,.012,0]);
anchor('saplingA',sapling,[0,.3,0]);
// watering can
const can=new THREE.Group();world.add(can);const canM=M('#22c55e',{roughness:.4,metalness:.2});
mesh(new THREE.CylinderGeometry(.13,.15,.26,24),canM,can,[0,0,0]);
tube([[-.1,-.06,0],[-.22,.06,0],[-.34,.16,0]],.018,canM,can,false,16);mesh(new THREE.CylinderGeometry(.04,.025,.05,12),canM,can,[-.35,.17,0],[0,0,.9]);
tube([[.08,.12,0],[.1,.24,0],[-.02,.26,0],[-.1,.12,0]],.014,M('#15803d'),can,false,20);
anchor('canA',can,[0,.05,.14]);
const NWc=40;const canP=particles(NWc,.016,'#60a5fa',world);
function pour(t,k){canP.visible=k>0;if(!k)return;const s=V();can.localToWorld(s.set(-.37,.18,0));for(let i=0;i<NWc;i++){const u=(rnd(i,111)+t*1.1)%1;const tx=.12+(rnd(i,112)-.5)*.25,tz=FZ-.15+(rnd(i,113)-.5)*.2;
 setP(canP,i,s.x+(tx-s.x)*u-.03*Math.sin(u*3),s.y+(0-s.y)*u*u+.1*u*(1-u),s.z+(tz-s.z)*u,k);}canP.instanceMatrix.needsUpdate=true;}

// ================= macro stem: big cut-away stem with pipes + a house with a pipe to the roof tank =================
const macro=new THREE.Group();macro.position.set(20,0,0);scene.add(macro);
mesh(new THREE.BoxGeometry(12,.3,6),M('#6cc24a',{roughness:.9}),macro,[0,-.15,0]).castShadow=false;
mesh(new THREE.BoxGeometry(12,1.5,6),M('#7a4a26',{roughness:1}),macro,[0,-1.05,0]).castShadow=false;
const SR=.55,SHt=3.0;
const barkM=M('#4d9e2f',{roughness:.6,side:THREE.DoubleSide});
mesh(new THREE.CylinderGeometry(SR,SR,SHt,40,1,true,Math.PI/2,Math.PI),barkM,macro,[0,SHt/2,0]);
const front=mesh(new THREE.CylinderGeometry(SR,SR,SHt,40,1,true,-Math.PI/2,Math.PI),barkM,macro,[0,SHt/2,0]);
mesh(new THREE.CylinderGeometry(SR*.96,SR*.96,SHt,40,1,true,Math.PI/2,Math.PI),M('#bbf7d0',{roughness:.8,side:THREE.BackSide}),macro,[0,SHt/2,0]);
const cutFace=mesh(new THREE.PlaneGeometry(SR*2,SHt),M('#d9f99d',{roughness:.8,transparent:true,opacity:.0,side:THREE.DoubleSide}),macro,[0,SHt/2,0]);cutFace.castShadow=false;
const pipeM=new THREE.MeshPhysicalMaterial({color:'#bae6fd',roughness:.1,transparent:true,opacity:.45,side:THREE.DoubleSide});
const PX=[-.3,-.1,.1,.3];PX.forEach(x=>mesh(new THREE.CylinderGeometry(.075,.075,SHt,20,1,true),pipeM,macro,[x,SHt/2,-.05]));
anchor('pipeA',macro,[-.3,1.3,.03]);anchor('pipeWater',macro,[.3,1.6,.05]);anchor('stemBig',macro,[.45,1.3,.3]);
anchors.stemA_macro=anchors.stemBig;
const NPw=120;const pipeP=particles(NPw,.045,'#2563eb',macro);
function pipeFlow(t,k){pipeP.visible=k>0;if(!k)return;for(let i=0;i<NPw;i++){const u=(rnd(i,121)+t*.18)%1;setP(pipeP,i,PX[i%4],u*SHt,-.05,(rnd(i,122)<k?1:0)*ss(0,.04,u)*(1-ss(.95,1,u)));}pipeP.instanceMatrix.needsUpdate=true;}
// big leaves on top of the macro stem
const bigLeafM=M('#3fae3a',{roughness:.55,side:THREE.DoubleSide});
for(const [s,y] of [[1,SHt-.25],[-1,SHt-.05]]){const g=new THREE.Group();g.position.set(s*.45,y,0);g.rotation.set(0,s>0?0:Math.PI,.4);macro.add(g);mesh(leafGeo(2.0,1.1),bigLeafM,g,[0,0,0]);}
anchor('leafTop',macro,[.9,SHt+.05,0]);
// house + tank
const house=new THREE.Group();house.position.set(2.8,0,-.4);macro.add(house);
mesh(new THREE.BoxGeometry(1.4,1.1,1.1),M('#fde68a'),house,[0,.55,0]);mesh(new THREE.BoxGeometry(1.5,.08,1.2),M('#f87171'),house,[0,1.14,0]);
mesh(new THREE.BoxGeometry(.32,.6,.03),M('#92400e'),house,[-.25,.3,.56]);mesh(new THREE.BoxGeometry(.3,.26,.03),M('#bae6fd'),house,[.35,.65,.56]);
const tank=mesh(new THREE.CylinderGeometry(.28,.28,.42,28),M('#2563eb',{roughness:.5}),house,[.3,1.39,0]);mesh(new THREE.CylinderGeometry(.29,.29,.05,28),M('#1e3a8a'),house,[.3,1.62,0]);
anchor('tankA',house,[.3,1.45,.28]);
const hpC=new THREE.CatmullRomCurve3([V(-.6,-.02,.62),V(-.6,.6,.62),V(-.6,1.3,.62),V(-.55,1.5,.5),V(.05,1.55,.1),V(.08,1.5,.0)]);
tube(hpC.points,.035,M('#9ca3af',{metalness:.5,roughness:.3}),house,false,60);
anchor('housePipe',house,[-.6,.8,.66]);
const hpP=particles(30,.03,'#3b82f6',house);
function housePipe(t,k){hpP.visible=k>0;if(!k)return;for(let i=0;i<30;i++){const u=(rnd(i,131)+t*.25)%1;const p=hpC.getPointAt(u);setP(hpP,i,p.x,p.y,p.z+.04,ss(0,.05,u)*(1-ss(.92,1,u)));}hpP.instanceMatrix.needsUpdate=true;}
// tall tree silhouette for "ऊँचे पेड़"
const tall=new THREE.Group();tall.position.set(-4.6,0,-1.5);macro.add(tall);
mesh(new THREE.CylinderGeometry(.18,.28,4.6,14),M('#8b5a2b'),tall,[0,2.3,0]);
for(const [x,y,z,r] of [[0,4.8,0,1.1],[.7,4.2,.2,.8],[-.7,4.3,-.1,.85],[0,5.5,0,.75]])mesh(new THREE.SphereGeometry(r,20,14),M('#2f9e44',{roughness:.85}),tall,[x,y,z]);
const tallP=particles(30,.05,'#3b82f6',tall);
function tallFlow(t,k){tallP.visible=k>0;if(!k)return;for(let i=0;i<30;i++){const u=(rnd(i,141)+t*.2)%1;setP(tallP,i,(rnd(i,142)-.5)*.2,u*4.6,.28,ss(0,.05,u)*(1-ss(.92,1,u)));}tallP.instanceMatrix.needsUpdate=true;}

// ================= micro: leaf cross-section (front face open), stoma on the underside at the front =================
const micro=new THREE.Group();micro.position.set(0,30,0);scene.add(micro);
const MBG='#dcfce7';
const skinM=M('#65c23f',{roughness:.6});
mesh(new THREE.BoxGeometry(6.4,.1,3),skinM,micro,[0,.55,0]);
mesh(new THREE.BoxGeometry(3.55,.1,3),skinM,micro,[-1.375,-.55,0]);mesh(new THREE.BoxGeometry(2.55,.1,3),skinM,micro,[1.925,-.55,0]);mesh(new THREE.BoxGeometry(.3,.1,2.4),skinM,micro,[.5,-.55,-.3]);
mesh(new THREE.PlaneGeometry(6.4,1.1),M('#4ade80',{roughness:.9}),micro,[0,0,.45]).castShadow=false;
{const pl=new THREE.PointLight('#ffffff',6,9,1.2);pl.position.set(1,-2.2,3.2);micro.add(pl);}
// wax shine on top
mesh(new THREE.BoxGeometry(6.4,.02,3),M('#bef264',{roughness:.2,transparent:true,opacity:.6}),micro,[0,.61,0]);
anchor('leafSkin',micro,[-2.2,.6,1.4]);
// palisade cells (tall) + spongy cells (round), instanced
const cellM=new THREE.MeshStandardMaterial({color:'#bbf7d0',roughness:.5,transparent:true,opacity:.5,depthWrite:false});
const pal=[];for(let r=0;r<2;r++)for(let k=0;k<17;k++){const x=-2.88+k*.36,z=1.25-r*.42;pal.push([x,.22,z]);}
const palIM=new THREE.InstancedMesh(new THREE.CapsuleGeometry(.15,.28,6,14),cellM,pal.length);micro.add(palIM);
const _o=new THREE.Object3D();pal.forEach((p,i)=>{_o.position.set(...p);_o.scale.setScalar(1);_o.rotation.set(0,0,0);_o.updateMatrix();palIM.setMatrixAt(i,_o.matrix);});
const VX=-1.6;
const spg=[];for(let i=0;i<400&&spg.length<26;i++){const x=-3+rnd(i,151)*6,z=.62+rnd(i,152)*.8,y=-.28+rnd(i,153)*.14;if(Math.abs(x-VX)<.34)continue;if(Math.abs(x-.5)<.42&&z>.7)continue;if(spg.some(q=>Math.hypot(q[0]-x,q[2]-z)<.34))continue;spg.push([x,y,z]);}
const spgIM=new THREE.InstancedMesh(new THREE.SphereGeometry(.17,16,12),cellM,spg.length);micro.add(spgIM);
spg.forEach((p,i)=>{_o.position.set(...p);_o.scale.set(1,.8,1);_o.updateMatrix();spgIM.setMatrixAt(i,_o.matrix);});
// chloroplasts
const chlM=M('#15803d',{roughness:.4,emissive:'#86efac',emissiveIntensity:0});
const chl=[];pal.forEach((p,i)=>{for(let j=0;j<7;j++)chl.push([p[0]+(rnd(i*7+j,161)-.5)*.17,p[1]+(rnd(i*7+j,162)-.5)*.38,p[2]+(rnd(i*7+j,163)-.5)*.17]);});
spg.forEach((p,i)=>{for(let j=0;j<3;j++)chl.push([p[0]+(rnd(i*3+j,164)-.5)*.2,p[1]+(rnd(i*3+j,165)-.5)*.12,p[2]+(rnd(i*3+j,166)-.5)*.2]);});
const chlIM=new THREE.InstancedMesh(new THREE.SphereGeometry(.042,10,8),chlM,chl.length);micro.add(chlIM);
chl.forEach((p,i)=>{_o.position.set(...p);_o.scale.set(1,.6,1.2);_o.rotation.set(i,i*.7,0);_o.updateMatrix();chlIM.setMatrixAt(i,_o.matrix);});
const TC=pal[8];// target "kitchen" cell, front row
anchor('cellA',micro,[TC[0]-.36,TC[1]+.12,TC[2]+.12]);
{const q=chl[8*7+2];anchor('chloroA',micro,[q[0],q[1],q[2]+.05]);}
// vein (runs into the leaf along z) with water
const veinM=new THREE.MeshPhysicalMaterial({color:'#93c5fd',roughness:.1,transparent:true,opacity:.5,side:THREE.DoubleSide});
mesh(new THREE.CylinderGeometry(.15,.15,3,20,1,true),veinM,micro,[VX,-.2,0],[Math.PI/2,0,0]);
mesh(new THREE.TorusGeometry(.15,.025,8,24),M('#16a34a'),micro,[VX,-.2,1.5]);
anchor('veinA',micro,[VX,-.2,1.5]);
// stoma: two guard cells at the front of the underside gap
const guardM=M('#4ade80',{roughness:.4});
const guards=[-1,1].map(s=>{const g=mesh(new THREE.CapsuleGeometry(.075,.36,8,14),guardM,micro,[.5+s*.08,-.56,1.22],[Math.PI/2,0,0]);g.scale.set(1,1,1.15);g.userData.s=s;return g;});
for(const s of [-1,1])mesh(new THREE.SphereGeometry(.02,8,8),chlM,micro,[.5+s*.08,-.5,1.25]);
const SX=.5,SY=-.56,SZ=1.22;
anchor('stomaA',micro,[SX,SY-.08,SZ+.2]);anchor('co2A',micro,[-.3,-1.15,1.25]);anchor('o2A',micro,[1.3,-1.2,1.25]);
function stoma(open){guards.forEach(g=>{g.position.x=SX+g.userData.s*(.075+.06*open);});}
// sun rays from above
const mrayM=B('#fde047',{transparent:true,opacity:0,depthWrite:false});
const mrays=[-2.2,-1.1,0,1.1,2.2].map(x=>mesh(new THREE.CylinderGeometry(.06,.1,2.2,10),mrayM,micro,[x+.2,1.7,1.05],[0,0,-.12]));
mrays.forEach(m=>m.castShadow=false);
anchor('rayA',micro,[1.4,1.45,1.05]);
const sunMicro=mesh(new THREE.SphereGeometry(.4,24,16),B('#fde047',{transparent:true,opacity:0}),micro,[.35,3.0,.6]);
// CO2 coming in, O2 going out, water from vein, sugar made in the cell
const mCO2C=[],mO2C=[],mWC=[];
for(let i=0;i<10;i++){const x0=SX+(rnd(i,171)-.5)*2.8;mCO2C.push(new THREE.CatmullRomCurve3([V(x0,-1.7,SZ+.1),V(SX+(rnd(i,172)-.5)*.3,-.85,SZ),V(SX,-.56,SZ),V(SX+(rnd(i,173)-.5)*.5,-.25,SZ+.05),V(TC[0]+(rnd(i,174)-.5)*.15,TC[1]-.15+(rnd(i,175)-.5)*.2,TC[2]+.1)]));}
for(let i=0;i<10;i++){const x1=SX+(rnd(i,181)-.2)*2.6;mO2C.push(new THREE.CatmullRomCurve3([V(TC[0]+(rnd(i,182)-.5)*.15,TC[1],TC[2]+.1),V(SX+.1,-.28,SZ+.05),V(SX,-.56,SZ),V(SX+(rnd(i,183)-.3)*.4,-.9,SZ+.1),V(x1,-1.7,SZ+.15)]));}
for(let i=0;i<6;i++)mWC.push(new THREE.CatmullRomCurve3([V(VX+(rnd(i,191)-.5)*.12,-.2+(rnd(i,192)-.5)*.12,-1.4),V(VX,-.2,.6),V(VX,-.2,1.3),V(VX+.5,-.05,1.35),V(TC[0]-.3,TC[1]-.12,TC[2]+.1),V(TC[0],TC[1]+(rnd(i,193)-.5)*.2,TC[2]+.12)]));
const mco2=particles(40,.04,'#6b7280',micro),mo2=particles(40,.04,'#38bdf8',micro),mw=particles(36,.035,'#2563eb',micro);
const mAlong=(im,cs,n,t,a,sp,seed)=>along(im,cs,n,t,a,sp,seed);
const sugM=M('#fffbeb',{roughness:.3,emissive:'#fde68a',emissiveIntensity:.5});
const NSu=26;const sugIM=new THREE.InstancedMesh(new THREE.BoxGeometry(.06,.06,.06),sugM,NSu);sugIM.frustumCulled=false;micro.add(sugIM);
anchor('sugarA',micro,[TC[0]+.05,TC[1]+.05,TC[2]+.2]);
const sugC=new THREE.CatmullRomCurve3([V(TC[0],TC[1],TC[2]+.12),V(TC[0]-.6,TC[1]-.15,TC[2]+.12),V(VX+.3,-.1,1.35),V(VX,-.2,1.0),V(VX,-.2,-1.4)]);
function sugar(t,t0,leave){sugIM.visible=t>t0;if(t<=t0)return;for(let i=0;i<NSu;i++){const born=t0+i*.35;let s=ss(born,born+.3,t);const age=t-born;
 let p;if(leave&&age>2.5){const u=Math.min(1,(age-2.5)*.18);p=sugC.getPointAt(u);if(u>=1)s=0;}else{p=V(TC[0]+Math.cos(i*2.4+t*.8)*(.05+.08*rnd(i,201)),TC[1]+(rnd(i,202)-.5)*.3+Math.sin(t+i)*.03,TC[2]+.14+(rnd(i,203)-.5)*.08);}
 _o.position.copy(p);_o.scale.setScalar(s);_o.rotation.set(t+i,t*.7+i,0);_o.updateMatrix();sugIM.setMatrixAt(i,_o.matrix);}sugIM.instanceMatrix.needsUpdate=true;}

// ---------------- reset / shared ----------------
function reset(){world.visible=true;macro.visible=false;micro.visible=false;bg(SKY);hemi.intensity=1.1;sun.intensity=1.6;fill.intensity=.6;
 for(const im of [waterP,minP,upP,sugP,o2P,co2P,canP,mco2,mo2,mw,pipeP,hpP,tallP])im.visible=false;sugIM.visible=false;
 rayM.opacity=0;mrayM.opacity=0;sunMicro.material.opacity=0;leafM.emissiveIntensity=0;chlM.emissiveIntensity=0;panelM.emissiveIntensity=0;
 kid.visible=false;juice.visible=false;panel.visible=false;sapling.visible=false;can.visible=false;front.visible=true;front.position.x=0;cutFace.material.opacity=0;stoma(.3);
 ground.visible=true;plant.rotation.z=0;}
function common(t){spikes.rotation.z=t*.15;halo.scale.setScalar(1+.05*Math.sin(t*2));leaves.forEach(l=>{l.inner.rotation.x=l.inner.userData.roll+.05*Math.sin(t*1.3+l.i);});}
function kidAt(x,z,ry,t,o){kid.visible=true;kid.position.set(x,0,z);kid.rotation.set(0,ry,0);kid.userData.pose(t,o);kid.userData.arm2.rotation.set(0,0,-.2);}
function goMicro(){world.visible=false;micro.visible=true;bg(MBG);hemi.intensity=1.2;}
function goMacro(){world.visible=false;macro.visible=true;bg(SKY);}
const MC=y=>V(0,30+y,0);
const mic=(p,q)=>[[p[0],p[1]+30,p[2]],[q[0],q[1]+30,q[2]]];
function mkeys(arr){return arr.map(([t,p,q])=>[t,...mic(p,q)]);}
const mac=(p)=>[p[0]+20,p[1],p[2]];

const SH={};
SH.intro=(t,d,c)=>{common(t);const p0=cueT(c,'plant',d*.4),i0=cueT(c,'inside',d*.8);rayM.opacity=.25*ss(p0,p0+1.5,t);kidAt(1.45,.0,-.5,t,{happy:1,wave:t<p0?1:0});
 oxy(t,ss(p0,p0+1.5,t)*.6);
 camPath(t,[[0,[3.6,2.6,7.8],[0,1.2,0]],[p0,[2.2,1.8,5.6],[.2,1.1,.2]],[i0,[.9,1.3,3.9],[0,1.05,.4]],[d,[.5,1.1,3.0],[0,1.0,.5]]]);
 titleOverlay(t,d,'पेड़-पौधे खाना कैसे बनाते हैं?','3D में देखो पत्ती की रसोई');};
SH.roots=(t,d,c)=>{common(t);const u0=cueT(c,'under',d*.05),r0=cueT(c,'roots',d*.12),h0=cueT(c,'hairs',d*.3),w0=cueT(c,'water',d*.45),m0=cueT(c,'minerals',d*.55),s0=cueT(c,'straw',d*.7),k0=cueT(c,'hold',d*.82),wi=cueT(c,'wind',d*.92);
 soilWater(t,ss(w0-.3,w0+1,t),ss(m0-.3,m0+1,t));waterUp(t,ss(w0+1,w0+3,t)*.6);
 sip(t,ss(s0-.6,s0+.3,t)*(1-ss(k0-.4,k0,t)));
 plant.rotation.z=t>wi?.06*Math.sin((t-wi)*3)*ss(wi,wi+.5,t):0;
 camPath(t,[[0,[.4,1.2,3.2],[0,.9,.5]],[u0+1.2,[.3,-.4,3.6],[0,-.7,.6]],[h0,[.2,-.5,3.5],[0,-.75,.6]],[h0+1.2,[-1.0,-.75,1.75],[-.9,-.85,.6]],[w0-.2,[-.8,-.7,1.9],[-.7,-.85,.6]],[w0+1.2,[.3,-.55,3.4],[0,-.8,.6]],[s0-.5,[.3,-.5,3.4],[0,-.75,.6]],[s0+.8,[-.7,.45,1.75],[-.95,.28,.15]],[k0-.3,[-.7,.45,1.75],[-.95,.28,.15]],[k0+1.2,[.6,.2,4.6],[0,-.1,.5]],[d,[.6,.25,4.8],[0,-.05,.5]]]);};
SH.stem=(t,d,c)=>{const u0=cueT(c,'up',d*.05),s0=cueT(c,'stem',d*.12),tb=cueT(c,'tubes',d*.22),k0=cueT(c,'cut',d*.35),cl=cueT(c,'climb',d*.48),tk=cueT(c,'tank',d*.62),ta=cueT(c,'tall',d*.75),tp=cueT(c,'top',d*.9);
 if(t<tb){common(t);waterUp(t,.8);
  camPath(t,[[0,[.8,1.0,3.4],[0,.9,.5]],[s0+.8,[.35,.9,1.6],[0,.85,.6]],[d,[.35,.9,1.6],[0,.85,.6]]]);return;}
 goMacro();tall.visible=t>ta-1.5;const op=ss(k0,k0+1.4,t);front.position.x=op*2.2;front.visible=op<.99;pipeFlow(t,ss(cl-1.5,cl,t));housePipe(t,ss(tk-1,tk,t));tallFlow(t,ss(ta-.5,ta+.5,t));
 camPath(t,[[tb,mac([.9,1.7,5.4]),mac([0,1.6,0])],[k0+1.5,mac([.9,1.6,4.0]),mac([0,1.5,0])],[cl+1.5,mac([.5,1.5,2.7]),mac([0,1.5,0])],[tk-.4,mac([1.2,1.5,3.8]),mac([1.2,1.3,0])],[tk+.8,mac([3.0,1.6,3.3]),mac([2.6,1.1,-.3])],[ta-.3,mac([3.0,1.6,3.3]),mac([2.6,1.1,-.3])],[ta+1.2,mac([-1.4,3.0,8.8]),mac([-2.4,2.7,-.8])],[tp,mac([-1.0,3.0,8.4]),mac([-1.8,2.8,-.6])],[d,mac([.7,2.9,4.0]),mac([.3,2.8,0])]]);};
SH.stomata=(t,d,c)=>{const l0=cueT(c,'leaf',d*.03),z0=cueT(c,'zoom',d*.1),h0=cueT(c,'holes',d*.18),s0=cueT(c,'stoma',d*.3),o0=cueT(c,'open',d*.4),c0=cueT(c,'co2',d*.55),e0=cueT(c,'exhale',d*.7),n0=cueT(c,'nose',d*.85);
 if(t<z0+1.2){common(t);camPath(t,[[0,[1.4,1.6,2.6],[0,1.3,.6]],[l0+.5,[1.0,1.35,1.6],[.25,1.22,.55]],[z0+1.2,[.55,1.3,.85],[.33,1.24,.5]]]);return;}
 goMicro();stoma(t<o0?.35:.5+.5*Math.sin((t-o0)*2.2));
 const ca=ss(c0-.5,c0+.5,t);mAlong(mco2,mCO2C,40,t,ca,.16,211);
 camPath(t,mkeys([[z0+1.2,[2.2,2.4,4.6],[0,.2,.5]],[h0+.5,[1.6,-1.1,3.2],[.5,-.55,1.1]],[s0+.4,[1.0,-1.25,2.3],[.5,-.6,1.2]],[c0,[1.0,-1.25,2.3],[.5,-.6,1.2]],[c0+1.6,[.6,-.4,4.2],[.2,-.4,.9]],[d,[.5,-.3,4.0],[.2,-.4,.9]]]));};
SH.chloro=(t,d,c)=>{const g0=cueT(c,'green',d*.05),p0=cueT(c,'peek',d*.25),c0=cueT(c,'cells',d*.35),gr=cueT(c,'grains',d*.45),s0=cueT(c,'sun',d*.6),k0=cueT(c,'catch',d*.72),pn=cueT(c,'panel',d*.88);
 if(t<p0+.6){common(t);leafM.emissiveIntensity=.25*ss(g0,g0+1,t)*(.6+.4*Math.sin(t*3));
  camPath(t,[[0,[1.7,1.7,2.9],[0,1.25,.4]],[p0-.4,[1.1,1.5,1.8],[.1,1.2,.5]],[p0+.6,[.6,1.35,1.0],[.25,1.25,.5]]]);return;}
 if(t>=pn-.2){common(t);panel.visible=true;rayM.opacity=.38;leafM.emissiveIntensity=.2;panelM.emissiveIntensity=.4+.2*Math.sin(t*4);
  camPath(t,[[pn-.2,[3.2,1.6,2.7],[1.4,.9,-.1]],[d,[3.0,1.5,2.5],[1.4,.9,-.1]]]);return;}
 goMicro();const rs=ss(s0-.2,s0+1,t);mrayM.opacity=.4*rs;sunMicro.material.opacity=rs;chlM.emissiveIntensity=1.5*ss(k0-.3,k0+1,t)*(.7+.3*Math.sin(t*5));
 camPath(t,mkeys([[p0+.6,[.6,.6,4.6],[0,0,0]],[c0+.4,[-.1,.25,2.6],[-.1,.15,.9]],[gr+1.5,[.05,.3,2.15],[.05,.2,1.0]],[s0-.2,[.3,.5,3.6],[.2,.4,.7]],[s0+1.2,[.5,.8,4.4],[.2,.7,.6]],[d,[.4,.7,4.2],[.2,.5,.6]]]));};
SH.food=(t,d,c)=>{const k0=cueT(c,'kitchen',d*.04),w0=cueT(c,'water',d*.1),c0=cueT(c,'co2',d*.17),s0=cueT(c,'sun',d*.24),su=cueT(c,'sugar',d*.35),nm=cueT(c,'name',d*.42),ro=cueT(c,'roti',d*.55),tr=cueT(c,'travel',d*.68),fr=cueT(c,'fruit',d*.82),rt=cueT(c,'root',d*.92);
 if(t<tr-.3){goMicro();stoma(.8);mAlong(mw,mWC,36,t,ss(w0-.4,w0+.4,t),.18,221);mAlong(mco2,mCO2C,40,t,ss(c0-.4,c0+.4,t),.16,231);
  const rs=ss(s0-.4,s0+.6,t);mrayM.opacity=.42*rs;sunMicro.material.opacity=rs;chlM.emissiveIntensity=1.2*rs*(.7+.3*Math.sin(t*5));sugar(t,su-.1,t>ro);
  camPath(t,mkeys([[0,[.3,.4,4.4],[-.2,.0,.6]],[w0+.8,[-.7,.15,3.6],[-.8,-.05,.9]],[c0+.8,[.6,-.35,3.6],[.3,-.3,.9]],[s0+.8,[.4,.55,4.0],[.1,.3,.8]],[su+.3,[.45,.45,3.1],[.1,.15,1.0]],[ro,[.45,.45,3.1],[.1,.15,1.0]],[tr-.3,[-.6,.2,3.6],[-.8,0,.6]]]));return;}
 common(t);sugarDown(t,1);rayM.opacity=.25;
 camPath(t,[[tr-.3,[1.6,1.2,4.2],[0,.6,.4]],[fr,[1.4,.9,3.4],[.1,.4,.5]],[fr+1,[.9,.75,2.0],[.25,.6,.6]],[rt-.2,[.9,.75,2.0],[.25,.6,.6]],[rt+1.2,[.5,-.4,3.3],[.1,-.75,.6]],[d,[.5,-.35,3.4],[.1,-.7,.6]]]);};
SH.oxygen=(t,d,c)=>{const g0=cueT(c,'gift',d*.05),o0=cueT(c,'out',d*.15),b0=cueT(c,'breathe',d*.3),c0=cueT(c,'co2',d*.5),f0=cueT(c,'friends',d*.68),p0=cueT(c,'plant',d*.9);
 if(t>=o0-.3&&t<b0-.3){goMicro();stoma(.9);mAlong(mo2,mO2C,40,t,ss(o0-.3,o0+.5,t),.18,241);
  camPath(t,mkeys([[o0-.3,[.9,-.3,3.6],[.5,-.6,1.0]],[b0-.3,[1.2,-.9,3.0],[.7,-.9,1.1]]]));return;}
 common(t);oxy(t,t<o0?ss(g0,g0+1,t)*.6:1);co2(t,ss(c0-.3,c0+.6,t));rayM.opacity=.25;
 const pl=ss(p0-.2,p0+1.2,t);sapling.visible=t>p0-.2;sapling.scale.setScalar(.01+pl*1.2);
 kidAt(t>p0-.5?1.85:1.45,t>p0-.5?.3:0,t>p0-.5?-.2:-.55,t,{happy:1,reach:t>p0-.5?.6:0});
 camPath(t,[[0,[2.2,1.5,4.0],[.6,1.0,.2]],[o0-.3,[1.6,1.4,2.4],[.3,1.2,.4]],[b0-.3,[2.4,1.3,3.8],[.8,.95,.2]],[c0,[2.6,1.2,4.0],[.8,.9,.2]],[f0,[3.4,1.6,5.2],[.8,.9,0]],[p0-.4,[3.4,1.6,5.2],[.8,.9,0]],[p0+.6,[3.2,.75,2.3],[2.1,.35,.1]],[d,[3.1,.7,2.2],[2.1,.35,.1]]]);};
SH.recap=(t,d,c)=>{common(t);const r0=cueT(c,'roots',d*.05),s0=cueT(c,'stem',d*.17),l0=cueT(c,'leaves',d*.3),c0=cueT(c,'chloro',d*.42),su=cueT(c,'sugar',d*.52),o0=cueT(c,'oxygen',d*.64),w0=cueT(c,'water',d*.8),sn=cueT(c,'sun',d*.92);
 soilWater(t,ss(r0-.3,r0+.6,t)*(1-ss(w0-.5,w0,t)),ss(r0,r0+.8,t)*(1-ss(w0-.5,w0,t)));waterUp(t,ss(s0-.3,s0+.6,t)*(1-ss(w0-.5,w0,t)));
 rayM.opacity=.35*ss(c0-.3,c0+.6,t)+.2*ss(sn-.3,sn+.3,t);leafM.emissiveIntensity=.25*ss(c0-.3,c0+.6,t)*(1-ss(su,su+1,t));
 sugarDown(t,ss(su-.3,su+.6,t)*(1-ss(w0-.5,w0,t)));oxy(t,ss(o0-.3,o0+.6,t)*(1-ss(w0-.5,w0,t)));
 kidAt(1.45,0,-.55,t,{happy:1,reach:t>w0-.6?.9:0});
 if(t>w0-.6){can.visible=true;can.position.set(.95,.62,.15);can.rotation.set(0,0,-.35);pour(t,ss(w0-.2,w0+.4,t));co2(t,0);}
 if(t<l0+.2)co2(t,0);else co2(t,ss(l0-.3,l0+.6,t)*(1-ss(c0,c0+.6,t)));
 camPath(t,[[0,[.6,1.6,6.2],[0,.25,.3]],[r0+.4,[.7,1.2,5.9],[0,.0,.4]],[s0,[.7,1.2,5.9],[0,.1,.4]],[l0,[1.6,1.6,5.0],[.4,.8,.3]],[w0-.8,[1.6,1.6,5.0],[.4,.8,.3]],[w0+.5,[1.9,1.0,2.9],[.6,.45,.3]],[sn-.3,[1.9,1.0,2.9],[.6,.45,.3]],[d,[1.4,1.4,5.6],[-.4,1.4,0]]]);};
SH.outro=(t,d,c)=>{common(t);rayM.opacity=.22;oxy(t,.6);kidAt(1.45,0,-.4,t,{wave:t>cueT(c,'bye',d*.85)?1:0,happy:1});sapling.visible=true;sapling.scale.setScalar(1.2);
 setCam(orbit([.6,.9,.2],4.2,.7,.35+t*.012),[.6,.85,.2]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{common(1);rayM.opacity=.4;leafM.emissiveIntensity=.15;soilWater(1,.8,.6);waterUp(1,.8);sugarDown(1.6,.8);oxy(1.3,1);kidAt(1.45,0,-.5,1,{happy:1});
 setCam([1.5,.95,4.6],[.35,.45,.3]);};
run(SH,reset);
