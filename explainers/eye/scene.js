import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,run,outroOverlay,titleOverlay} from '../lib.js';

// ================= shared helpers =================
const fr=x=>x-Math.floor(x);
const PI=Math.PI;
function limb(a,b,r,mat,parent){const A=V(...a),Bv=V(...b);const d=Bv.clone().sub(A);const m=mesh(new THREE.CylinderGeometry(r,r,d.length(),10),mat,parent);m.position.copy(A).add(Bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return m;}
scene.add(sun.target);
const worlds={};
function world(name,x,bgc){const g=new THREE.Group();g.position.set(x,0,0);scene.add(g);worlds[name]={g,x,bgc};return g;}
function go(name){for(const k in worlds)worlds[k].g.visible=k===name;const w=worlds[name];bg(w.bgc);sun.position.set(w.x+3,6,5);sun.target.position.set(w.x,0,0);sun.target.updateMatrixWorld();}
const off=x=>p=>[p[0]+x,p[1],p[2]];
const K=(x,keys)=>keys.map(([t,p,q])=>[t,off(x)(p),off(x)(q)]);
const noSh=m=>{m.castShadow=false;m.receiveShadow=false;return m;};
// light dots that run along a poly-line
function pathPts(pts){const v=pts.map(p=>V(...p));const ds=[0];for(let i=1;i<v.length;i++)ds.push(ds[i-1]+v[i].distanceTo(v[i-1]));const L=ds[ds.length-1];
 return u=>{const s=u*L;let i=1;while(i<v.length-1&&s>ds[i])i++;return v[i-1].clone().lerp(v[i],(s-ds[i-1])/(ds[i]-ds[i-1]));};}
const SKIN='#f5c29b';
// tree, centred on y=0, 1.8 tall
function makeTree(parent,o={}){const g=new THREE.Group();parent.add(g);const E=c=>M(c,{roughness:.8,emissive:c,emissiveIntensity:o.glow||.05});
 mesh(new THREE.CylinderGeometry(.09,.14,.85,14),E('#92400e'),g,[0,-.48,0]);
 for(const [x,y,z,r,c] of [[0,.18,0,.42,'#22c55e'],[-.27,.02,.08,.3,'#16a34a'],[.28,.04,.05,.3,'#15803d'],[0,.55,0,.32,'#4ade80']])mesh(new THREE.SphereGeometry(r,24,18),E(c),g,[x,y,z]);
 for(const [x,y,z] of [[-.25,.12,.36],[.12,.2,.42],[.32,.08,.34],[-.05,.55,.31],[.02,-.02,.4]])mesh(new THREE.SphereGeometry(.065,14,12),E('#ef4444'),g,[x,y,z]);
 return g;}
// small landscape picture (plane, w x h) used in the window / on the wall / cinema / TV
function makePic(parent,w,h){const g=new THREE.Group();parent.add(g);const P=(geo,c,p)=>noSh(mesh(geo,B(c),g,p));
 P(new THREE.PlaneGeometry(w,h),'#7dd3fc',[0,0,0]);P(new THREE.PlaneGeometry(w,h*.32),'#4ade80',[0,-h*.34,.004]);
 P(new THREE.CircleGeometry(h*.11,28),'#fde047',[w*.32,h*.3,.006]);
 P(new THREE.PlaneGeometry(h*.07,h*.34),'#92400e',[-w*.16,-h*.14,.008]);P(new THREE.CircleGeometry(h*.19,28),'#16a34a',[-w*.16,h*.13,.01]);
 P(new THREE.PlaneGeometry(w*.2,h*.2),'#fb923c',[w*.2,-h*.16,.008]);const r=P(new THREE.CircleGeometry(w*.15,3),'#dc2626',[w*.2,h*.0,.009]);r.rotation.z=PI/2;r.scale.set(.6,1,1);
 return g;}
// ring whose inner hole can change (the iris). lies in xy, faces +z
function makeIris(r1,th0,th1,mat){const n=120,m=5;const geo=new THREE.BufferGeometry();const pos=new Float32Array((n+1)*(m+1)*3),col=new Float32Array((n+1)*(m+1)*3),nor=new Float32Array((n+1)*(m+1)*3);const idx=[];
 for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const k=(j*(n+1)+i)*3;const f=j/m;let s=.72+.5*rnd(i%n,7)*(1-Math.abs(f-.45));if(f>.9)s=.38;if(f<.1)s=.55;col[k]=col[k+1]=col[k+2]=s;nor[k+2]=1;if(j<m&&i<n){const a=j*(n+1)+i;idx.push(a,a+n+1,a+1,a+1,a+n+1,a+n+2);}}
 geo.setAttribute('position',new THREE.BufferAttribute(pos,3));geo.setAttribute('color',new THREE.BufferAttribute(col,3));geo.setAttribute('normal',new THREE.BufferAttribute(nor,3));geo.setIndex(idx);
 const ms=noSh(new THREE.Mesh(geo,mat));ms.frustumCulled=false;ms.userData.set=r0=>{for(let j=0;j<=m;j++)for(let i=0;i<=n;i++){const k=(j*(n+1)+i)*3;const a=th0+(th1-th0)*i/n,r=r0+(r1-r0)*j/m;pos[k]=Math.cos(a)*r;pos[k+1]=Math.sin(a)*r;}geo.attributes.position.needsUpdate=true;};
 ms.userData.set(r1*.4);return ms;}

// ================= ROOM =================
const room=world('room',0,'#fde68a');
{const fl=mesh(new THREE.PlaneGeometry(40,30),M('#e9bd8a'),room,[0,0,0],[-PI/2,0,0]);fl.castShadow=false;
 const bk=mesh(new THREE.PlaneGeometry(40,9),M('#a5e3d8'),room,[0,4.5,-2.4]);bk.castShadow=false;
 const rug=mesh(new THREE.CircleGeometry(1.2,40),M('#fda4af'),room,[0,.005,.3],[-PI/2,0,0]);rug.castShadow=false;}
const winPic=new THREE.Group();winPic.position.set(1.3,2.2,-2.33);room.add(winPic);mesh(new THREE.BoxGeometry(1.9,1.4,.06),M('#ffffff'),winPic,[0,0,-.04]);
noSh(mesh(new THREE.PlaneGeometry(1.75,1.25),B('#7dd3fc'),winPic));noSh(mesh(new THREE.PlaneGeometry(1.75,.35),B('#4ade80'),winPic,[0,-.45,.005]));
noSh(mesh(new THREE.CylinderGeometry(.03,.04,.3,8),B('#92400e'),winPic,[-.5,-.22,.02]));noSh(mesh(new THREE.SphereGeometry(.17,16,12),B('#16a34a'),winPic,[-.5,.04,.02]));
const wSun=noSh(mesh(new THREE.CircleGeometry(.17,32),B('#fde047'),winPic,[.45,.3,.012]));const wRays=new THREE.Group();wRays.position.set(.45,.3,.011);winPic.add(wRays);
for(let i=0;i<12;i++){const a=i/12*PI*2;noSh(mesh(new THREE.PlaneGeometry(.03,.1),B('#fbbf24'),wRays,[Math.cos(a)*.25,Math.sin(a)*.25,0],[0,0,a-PI/2]));}
mesh(new THREE.BoxGeometry(.05,1.25,.04),M('#ffffff'),winPic,[0,0,.04]);anchor('sunA',winPic,[.45,.3,.03]);anchor('farA',winPic,[-.5,.08,.2]);
const kid=makeKid(room,'#f97316');const kArm=kid.userData.arm,kArm2=kid.userData.arm2;
anchor('kidEye',kid,[.075,1.0,.23]);
function aimArm(a,target){const d=V(...target).sub(a.position).normalize();a.quaternion.setFromUnitVectors(V(0,-1,0),d);}
const eyesShut=k=>kid.userData.eyes.forEach(e=>e.scale.y=Math.min(e.scale.y,1-.88*k));
// spectacles
const specs=new THREE.Group();kid.add(specs);{const m=M('#2563eb',{roughness:.3});for(const s of [-1,1]){mesh(new THREE.TorusGeometry(.06,.011,10,28),m,specs,[s*.078,1.0,.235]);limb([s*.138,1.0,.225],[s*.215,1.01,.03],.008,m,specs);}limb([-.02,1.005,.24],[.02,1.005,.24],.009,m,specs);}
const adult=makeKid(room,'#8b5cf6');adult.scale.setScalar(1.45);
anchor('adultA',adult,[0,1.15,.1]);
// hanging bulb
const lamp=new THREE.Group();lamp.position.set(.1,2.15,0);room.add(lamp);
limb([0,.28,0],[0,2.2,0],.012,M('#374151'),lamp);mesh(new THREE.CylinderGeometry(.06,.07,.16,16),M('#64748b',{metalness:.5}),lamp,[0,.2,0]);
const bulbM=new THREE.MeshStandardMaterial({color:'#fff7cc',emissive:'#fde047',emissiveIntensity:0,roughness:.3});noSh(mesh(new THREE.SphereGeometry(.15,28,20),bulbM,lamp));
const halo=noSh(mesh(new THREE.SphereGeometry(.3,28,20),B('#fef08a',{transparent:true,opacity:.3,depthWrite:false}),lamp));
const pl=new THREE.PointLight('#fff1b8',0,9,1.2);lamp.add(pl);anchor('bulbA',lamp,[.1,0,.1]);
// stool + apple
const stool=new THREE.Group();stool.position.set(1.15,0,0);room.add(stool);
mesh(new THREE.CylinderGeometry(.34,.34,.06,32),M('#b45309'),stool,[0,.62,0]);for(const a of [.6,2.2,3.8,5.3])limb([Math.cos(a)*.25,.6,Math.sin(a)*.25],[Math.cos(a)*.3,0,Math.sin(a)*.3],.03,M('#92400e'),stool);
function apple(parent,p,s=1){const g=new THREE.Group();g.position.set(...p);g.scale.setScalar(s);parent.add(g);const a=mesh(new THREE.LatheGeometry([[0,-.13],[.07,-.15],[.14,-.1],[.175,0],[.16,.09],[.09,.14],[.03,.12],[0,.09]].map(q=>new THREE.Vector2(...q)),32),M('#ef4444',{roughness:.3}),g);
 limb([0,.1,0],[.03,.21,0],.01,M('#78350f'),g);const l=mesh(new THREE.SphereGeometry(.05,14,10),M('#22c55e'),g,[.08,.19,0],[0,0,.4]);l.scale.set(1.2,.3,.6);return g;}
apple(stool,[0,.8,0]);anchor('appleA',stool,[.05,.85,.15]);
const KX=-1.35; // kid stands here looking at the apple (+x)
const L1=pathPts([[.1,2.1,.05],[1.06,.9,.05]]),L2=pathPts([[1.0,.86,.05],[KX+.24,1.0,.05]]);
const ray1=noSh(limb([.1,2.1,.05],[1.06,.9,.05],.025,B('#fde047',{transparent:true,opacity:0,depthWrite:false}),room));
const ray2=noSh(limb([1.0,.86,.05],[KX+.24,1.0,.05],.025,B('#f87171',{transparent:true,opacity:0,depthWrite:false}),room));
const ph1=particles(16,.035,'#facc15',room),ph2=particles(22,.035,'#ef4444',room);
function photons(im,f,n,t,sp,k,k0=1){im.visible=k>0;if(!im.visible)return;for(let i=0;i<n;i++){const u=fr(i/n+t*sp);const p=f(u);setP(im,i,p.x,p.y,p.z,u<=k?k0:0);}im.instanceMatrix.needsUpdate=true;}
function lampOn(k){bulbM.emissiveIntensity=1.1*k;halo.material.opacity=.3*k;halo.visible=k>.01;pl.intensity=3*k;}
function dark(k,c='#fde68a'){hemi.intensity=1.1-.95*k;sun.intensity=1.6*(1-.95*k);fill.intensity=.6*(1-.8*k);winPic.visible=k<.5;}
// wall + ball for the bounce comparison
const wall=new THREE.Group();wall.position.set(1.15,0,0);room.add(wall);for(let r=0;r<7;r++)for(let c=0;c<4;c++)mesh(new THREE.BoxGeometry(.22,.2,.38),M(['#fb923c','#f97316','#fdba74'][(r+c*2)%3]),wall,[0,.11+r*.215,-.6+c*.4+(r%2)*.1-.05]);
const ball=mesh(new THREE.SphereGeometry(.13,28,20),M('#3b82f6',{roughness:.3}),room);mesh(new THREE.TorusGeometry(.131,.015,8,32),M('#ffffff'),ball);anchor('ballA',ball,[0,.08,.05]);
// desk: book, lamp, food
const desk=new THREE.Group();desk.position.set(-.1,0,.55);room.add(desk);
mesh(new THREE.BoxGeometry(1.7,.06,.65),M('#c08457'),desk,[0,.52,0]);for(const [x,z] of [[-.78,-.27],[.78,-.27],[-.78,.27],[.78,.27]])limb([x,0,z],[x,.52,z],.03,M('#a16207'),desk);
const book=new THREE.Group();book.position.set(0,.57,-.02);book.rotation.x=.25;desk.add(book);for(const s of [-1,1]){mesh(new THREE.BoxGeometry(.25,.02,.32),M('#ffffff'),book,[s*.125,.02,0],[0,0,s*.14]);mesh(new THREE.BoxGeometry(.27,.015,.34),M('#db2777'),book,[s*.13,.0,0],[0,0,s*.14]);}
for(const [x,z,c] of [[-.12,-.05,'#60a5fa'],[.12,.05,'#4ade80']])mesh(new THREE.BoxGeometry(.13,.004,.12),M(c),book,[x,.05,z],[0,0,Math.sign(x)*.14]);
const dl=new THREE.Group();dl.position.set(.58,.55,-.1);desk.add(dl);{const m=M('#0ea5e9',{roughness:.35});mesh(new THREE.CylinderGeometry(.11,.12,.03,24),m,dl,[0,.015,0]);limb([0,0,0],[.08,.35,0],.016,m,dl);limb([.08,.35,0],[-.14,.56,0],.016,m,dl);mesh(new THREE.ConeGeometry(.13,.17,28,1,true),M('#0ea5e9',{side:THREE.DoubleSide}),dl,[-.18,.53,0],[0,0,-.5]);noSh(mesh(new THREE.SphereGeometry(.055,16,12),B('#fef9c3'),dl,[-.2,.49,0]));}
const cone=noSh(mesh(new THREE.ConeGeometry(.36,.55,32,1,true),B('#fef08a',{transparent:true,opacity:.25,depthWrite:false,side:THREE.DoubleSide}),desk,[.26,.78,-.06],[0,0,-.55]));
anchor('dlampA',dl,[-.14,.6,.05]);
const food=new THREE.Group();food.position.set(0,.55,.02);desk.add(food);
mesh(new THREE.CylinderGeometry(.5,.42,.03,40),M('#ffffff'),food,[0,.015,0]).scale.z=.6;
for(let i=0;i<3;i++){const c=mesh(new THREE.ConeGeometry(.05,.34,16),M('#f97316'),food,[-.3+i*.03,.07+i*.035,-.06+i*.09],[0,.3,PI/2+.08]);for(let k=0;k<3;k++)mesh(new THREE.ConeGeometry(.014,.12,6),M('#16a34a'),food,[-.09+i*.03,.08+i*.035+k*.015,-.1+i*.09],[0,0,-1.2+k*.35]);}
anchor('carrotA',food,[-.3,.13,.06]);
limb([.1,.02,0],[.1,.12,0],.035,M('#84cc16'),food);for(const [x,y,z] of [[0,.2,0],[.07,.17,.05],[-.07,.17,.04],[.04,.17,-.07],[-.05,.18,-.05]])mesh(new THREE.SphereGeometry(.065,14,12),M('#15803d',{roughness:.9}),food,[.1+x,y,z]);anchor('vegA',food,[.1,.25,.03]);
apple(food,[.33,.13,.02],.72);anchor('fruitA',food,[.33,.2,.08]);
// TV set for the room
const tvs=new THREE.Group();tvs.position.set(-2.5,0,.1);tvs.rotation.y=.95;room.add(tvs);mesh(new THREE.BoxGeometry(1.3,.45,.4),M('#a16207'),tvs,[0,.22,0]);mesh(new THREE.BoxGeometry(1.3,.8,.06),M('#1f2937',{roughness:.3}),tvs,[0,.92,0]);makePic(tvs,1.2,.7).position.set(0,.92,.035);anchor('tvsetA',tvs,[0,1.3,.04]);

// ================= BIG EYE (front view) =================
const EX=20;const ew=world('eye',EX,'#dbeafe');
{const fl=mesh(new THREE.CircleGeometry(9,60),M('#bfdbfe'),ew,[0,0,0],[-PI/2,0,0]);fl.castShadow=false;
 mesh(new THREE.CylinderGeometry(.75,.95,.25,48),M('#818cf8'),ew,[0,.12,0]);mesh(new THREE.TorusGeometry(.62,.07,12,48),M('#a5b4fc'),ew,[0,.27,0],[PI/2,0,0]);}
const ES=1.25;const eye=new THREE.Group();eye.position.set(0,1.75,0);eye.scale.setScalar(ES);ew.add(eye);
const prof=(r,a0,a1,n=40)=>{const o=[];for(let i=0;i<=n;i++){const a=a0+(a1-a0)*i/n;o.push(new THREE.Vector2(Math.max(0,Math.sin(a)*r),Math.cos(a)*r));}return o;};
const GA=.54; // half angle of the front opening
const ball3=new THREE.Group();ball3.rotation.x=PI/2;eye.add(ball3); // lathe +y -> +z
mesh(new THREE.LatheGeometry(prof(1,PI,GA),64),M('#ffffff',{roughness:.25,emissive:'#ffffff',emissiveIntensity:.22}),ball3).receiveShadow=false;
const irisM=new THREE.MeshStandardMaterial({color:'#b06a2c',vertexColors:true,roughness:.45,side:THREE.DoubleSide});
const iris=makeIris(.53,0,PI*2,irisM);iris.position.z=.845;eye.add(iris);
const pupilD=noSh(mesh(new THREE.CircleGeometry(.5,48),B('#05060a'),eye,[0,0,.8]));
const CR=.6,CY=Math.cos(GA)-Math.sqrt(CR*CR-Math.sin(GA)**2);
const corM=new THREE.MeshPhysicalMaterial({color:'#e0f2fe',roughness:.03,transparent:true,opacity:.2,depthWrite:false,side:THREE.DoubleSide});
const cornea=new THREE.Group();eye.add(cornea);{const c=noSh(mesh(new THREE.SphereGeometry(CR,48,24,0,PI*2,0,Math.asin(Math.sin(GA)/CR)),corM,cornea,[0,0,CY],[PI/2,0,0]));c.renderOrder=4;
 const rim=noSh(mesh(new THREE.TorusGeometry(Math.sin(GA),.014,8,64),B('#7dd3fc',{transparent:true,opacity:.9}),cornea,[0,0,Math.cos(GA)]));
 const g1=noSh(mesh(new THREE.SphereGeometry(.075,20,14),B('#ffffff',{transparent:true,opacity:.92}),cornea,[-.2,.24,CY+CR*.86]));g1.scale.z=.25;g1.renderOrder=5;const g2=noSh(mesh(new THREE.SphereGeometry(.035,16,12),B('#ffffff',{transparent:true,opacity:.85}),cornea,[.19,-.2,CY+CR*.88]));g2.scale.z=.25;g2.renderOrder=5;}
const lidM=M(SKIN,{roughness:.65,side:THREE.DoubleSide});
const mkLid=up=>{const g=new THREE.Group();eye.add(g);mesh(new THREE.SphereGeometry(1.09,64,24,0,PI*2,up?0:PI/2,PI/2),lidM,g);mesh(new THREE.TorusGeometry(1.085,.035,12,80),M('#eaa97c'),g,[0,0,0],[PI/2,0,0]);
 const n=up?15:11;for(let i=0;i<n;i++){const a=(i/(n-1)-.5)*2.1;const d=V(Math.sin(a),up?.55:-.5,Math.cos(a)).normalize();const len=up?.27:.15;const c=mesh(new THREE.ConeGeometry(.02,len,8),M('#1f2937'),g,[Math.sin(a)*1.1+d.x*len/2,d.y*len/2,Math.cos(a)*1.1+d.z*len/2]);c.quaternion.setFromUnitVectors(V(0,1,0),d);}return g;};
const lidU=mkLid(true),lidL=mkLid(false);anchor('lidA',lidU,[-.45,.3,.95]);
const lids=k=>{lidU.rotation.x=.06-.82*k;lidL.rotation.x=-.06+.72*k;cornea.visible=k>.62;};
const blink=t=>{const u=(t%3.4);return 1-ss(0,.1,u)*(1-ss(.14,.3,u));};
anchor('whiteA',eye,[-.72,-.22,.68]);anchor('irisA',eye,[.33,.2,.87]);anchor('pupilA',eye,[-.04,.03,.86]);anchor('corneaA',cornea,[0,.25,CY+CR*.9]);
const inP=particles(70,.035,'#facc15',ew);
function pourIn(t,k,r,from=[0,1.9,6]){inP.visible=k>0;if(!inP.visible)return;for(let i=0;i<70;i++){const u=fr(rnd(i,31)+t*.45);const a=rnd(i,32)*6.28,q=Math.sqrt(rnd(i,33))*r*.85*ES;const e=V(Math.cos(a)*q,1.75+Math.sin(a)*q,1.0);const s=V(from[0]+Math.cos(a)*q*1.8,from[1]+Math.sin(a)*q*1.8,from[2]);const p=s.lerp(e,u);setP(inP,i,p.x,p.y,p.z,rnd(i,34)<k?ss(0,.1,u):0);}inP.instanceMatrix.needsUpdate=true;}
// light source that gets bright / dim
const lampB=new THREE.Group();lampB.position.set(2.5,3.0,.9);ew.add(lampB);const lbM=B('#fde047');noSh(mesh(new THREE.SphereGeometry(.34,32,24),lbM,lampB));
const lbR=new THREE.Group();lampB.add(lbR);for(let i=0;i<12;i++){const a=i/12*PI*2;noSh(mesh(new THREE.ConeGeometry(.06,.26,10),B('#fbbf24'),lbR,[Math.cos(a)*.54,Math.sin(a)*.54,0],[0,0,a-PI/2]));}anchor('lampA',lampB,[0,-.2,.3]);
// curtain window
const cw=new THREE.Group();cw.position.set(6.6,0,0);ew.add(cw);
mesh(new THREE.BoxGeometry(9,7,.1),M('#fef3c7'),cw,[0,3.5,-.2]);mesh(new THREE.BoxGeometry(2.3,1.9,.1),M('#ffffff'),cw,[0,2.1,-.12]);makePic(cw,2.1,1.7).position.set(0,2.1,-.06);const night=noSh(mesh(new THREE.PlaneGeometry(2.1,1.7),B('#1e3a8a',{transparent:true,opacity:0,depthWrite:false}),cw,[0,2.1,-.03]));night.renderOrder=3;
mesh(new THREE.BoxGeometry(.05,1.7,.05),M('#ffffff'),cw,[0,2.1,0]);limb([-1.5,3.25,.15],[1.5,3.25,.15],.035,M('#b45309'),cw);
const curt=[-1,1].map(s=>{const g=new THREE.Group();g.position.set(s*1.4,2.1,.15);cw.add(g);for(let i=0;i<7;i++)mesh(new THREE.CylinderGeometry(.115,.13,2.25,14),M(i%2?'#f472b6':'#ec4899',{roughness:.8}),g,[-s*(.1+i*.2),0,0]);return g;});anchor('curtA',curt[0],[.5,.3,.12]);
const beam=new THREE.Group();cw.add(beam);const bmM=B('#fef08a',{transparent:true,opacity:.3,depthWrite:false});noSh(mesh(new THREE.PlaneGeometry(1,1),bmM,beam,[0,.02,1.2],[-PI/2,0,0]));
const setCurt=k=>{curt.forEach(c=>c.scale.x=.22+.68*k);beam.scale.set(2.2-1.75*k,1,1.8);};
// mirror with the kid
const mir=new THREE.Group();mir.position.set(-7,0,0);ew.add(mir);
mesh(new THREE.BoxGeometry(9,7,.1),M('#c7f0d8'),mir,[0,3.5,-1.5]);mesh(new THREE.CylinderGeometry(.78,.78,.07,48),M('#f59e0b'),mir,[0,1.55,-.6],[PI/2,0,0]);mesh(new THREE.CylinderGeometry(.7,.7,.08,48),M('#e0f2fe',{roughness:.1,emissive:'#bae6fd',emissiveIntensity:.3}),mir,[0,1.55,-.59],[PI/2,0,0]);mesh(new THREE.BoxGeometry(1.6,.8,.5),M('#fb923c'),mir,[0,.4,-.7]);
const mk1=makeKid(mir,'#f97316');mk1.position.set(0,.93,-.5);mk1.scale.set(.85,.85,.12);mk1.userData.arm.visible=mk1.userData.arm2.visible=false;
const mk2=makeKid(mir,'#f97316');mk2.position.set(-1.0,.5,.75);mk2.rotation.y=PI-.75;anchor('mirA',mir,[.6,2.0,-.5]);
// car windscreen with wiper
const car=new THREE.Group();car.position.set(3.6,.0,.3);car.rotation.y=-.25;ew.add(car);
{const cm=M('#ef4444',{roughness:.3});mesh(new THREE.BoxGeometry(2.1,.7,1.1),cm,car,[0,.65,0]);mesh(new THREE.BoxGeometry(1.75,.95,.8),cm,car,[0,1.4,-.25]);noSh(mesh(new THREE.PlaneGeometry(1.5,.75),M('#bae6fd',{roughness:.1}),car,[0,1.42,.16]));
 for(const s of [-1,1]){mesh(new THREE.CylinderGeometry(.16,.16,.06,24),B('#fef9c3'),car,[s*.78,.72,.56],[PI/2,0,0]);mesh(new THREE.CylinderGeometry(.3,.3,.25,28),M('#1f2937'),car,[s*.85,.3,.35],[0,0,PI/2]);}mesh(new THREE.BoxGeometry(.9,.14,.05),M('#1f2937'),car,[0,.62,.56]);}
const wip=[-.38,.36].map(x=>{const g=new THREE.Group();g.position.set(x,1.06,.2);car.add(g);limb([0,0,0],[0,.6,0],.022,M('#111827'),g);return g;});anchor('wiperA',wip[0],[0,.55,.02]);
const drops=particles(40,.028,'#3b82f6',car);

// ================= CUT EYE (side view, looks to -x) =================
const CX=40;const cwd=world('cut',CX,'#fef3c7');
{const fl=mesh(new THREE.CircleGeometry(12,60),M('#bbf7d0'),cwd,[0,0,0],[-PI/2,0,0]);fl.castShadow=false;}
const AX=1.75,S=1.3;const cut=new THREE.Group();cut.position.set(0,AX,0);cut.scale.setScalar(S);cut.rotation.z=PI/2;cwd.add(cut);
mesh(new THREE.CylinderGeometry(.5,.7,.3,40),M('#818cf8'),cwd,[0,.15,0]);mesh(new THREE.CylinderGeometry(.12,.16,.4,20),M('#a5b4fc'),cwd,[0,.4,-.2]);
const half=(pts,mat)=>mesh(new THREE.LatheGeometry(pts,48,PI/2,PI),mat,cut);
const face=(ro,ri,a,c,cy=0,a2=null)=>{const s=new THREE.Shape();const n=70;const st=a2===null?a:-a2,en=a2===null?2*PI-a:a2;for(let i=0;i<=n;i++){const q=st+(en-st)*i/n;const x=Math.sin(q)*ro,y=cy+Math.cos(q)*ro;i?s.lineTo(x,y):s.moveTo(x,y);}for(let i=n;i>=0;i--){const q=st+(en-st)*i/n;s.lineTo(Math.sin(q)*ri,cy+Math.cos(q)*ri);}return noSh(mesh(new THREE.ShapeGeometry(s),M(c,{side:THREE.DoubleSide,roughness:.7}),cut,[0,0,.004]));};
half(prof(1,PI,GA),M('#ffffff',{roughness:.3,side:THREE.DoubleSide}));
half(prof(.885,PI,GA+.12),M('#fb9d6b',{roughness:.7,side:THREE.DoubleSide}));
face(1,.95,GA,'#ffffff');face(.95,.92,GA+.03,'#b91c1c');face(.92,.875,GA+.12,'#fb923c');
const retGlow=face(.925,.865,2.35,'#fde047');retGlow.position.z=.01;retGlow.material.emissive=new THREE.Color('#fde047');retGlow.material.transparent=true;
const CA=Math.asin(Math.sin(GA)/CR);{const c=noSh(half(prof(CR,0,CA,16),new THREE.MeshPhysicalMaterial({color:'#bae6fd',roughness:.05,transparent:true,opacity:.35,depthWrite:false,side:THREE.DoubleSide})));c.position.y=CY;const f=face(CR,CR-.045,0,'#38bdf8',CY,CA);}
const irisC=new THREE.MeshStandardMaterial({color:'#b06a2c',vertexColors:true,roughness:.45,side:THREE.DoubleSide});
const iris2=makeIris(.54,0,PI,irisC);iris2.rotation.x=-PI/2;iris2.position.y=.76;cut.add(iris2);
const irB=[-1,1].map(s=>noSh(mesh(new THREE.BoxGeometry(1,.06,.03),M('#92400e'),cut,[s*.4,.76,0])));
const pup2=r=>{iris2.userData.set(r);irB.forEach((b,i)=>{b.scale.x=.54-r;b.position.x=(i?1:-1)*(r+.54)/2;});};
const lens=new THREE.Group();lens.position.y=.5;cut.add(lens);
const lm=new THREE.MeshPhysicalMaterial({color:'#67e8f9',roughness:.05,transparent:true,opacity:.6,depthWrite:false,side:THREE.DoubleSide});
{const b=noSh(mesh(new THREE.SphereGeometry(1,40,28,PI,PI),lm,lens));b.scale.set(.37,.17,.3);const f=noSh(mesh(new THREE.CircleGeometry(1,48),M('#a5f3fc',{transparent:true,opacity:.75,emissive:'#22d3ee',emissiveIntensity:.25}),lens,[0,0,.006]));f.scale.set(.37,.17,1);const e=noSh(mesh(new THREE.TorusGeometry(1,.035,8,60),M('#0891b2'),lens,[0,0,.01]));e.scale.set(.37,.17,.4);}
for(const s of [-1,1])for(const k of [-.05,0,.05])noSh(limb([s*.36,.5+k*.4,.0],[s*.7,.55+k*1.6,0],.008,M('#f472b6'),cut));
const nvM=M('#facc15',{roughness:.5});tube([[-.2,-.95,0],[-.27,-1.3,-.03],[-.32,-1.7,-.05],[-.3,-2.3,-.05]],.11,nvM,cut,false,30);
anchor('lensA',cut,[.1,.5,.05]);anchor('retA',cut,[.3,-.84,.02]);
const TX=-3.6,TH=.9;const treeB=new THREE.Group();treeB.position.set(TX,AX,0);cwd.add(treeB);makeTree(treeB);const hill=mesh(new THREE.CylinderGeometry(.55,.8,AX-TH,36),M('#65a30d'),treeB,[0,-TH-(AX-TH)/2,0]);anchor('treeA',treeB,[0,.75,.2]);
const LXx=-.5*S,SL=TH/(LXx-TX),IX=1.03,IH=SL*(IX-LXx);
const rays=[];for(const s of [1,-1])for(const k of [-1,0,1]){const pts=[[TX,AX+s*TH,.06],[-1.36,AX+s*SL*(LXx+1.36)+k*.22,.06],[LXx,AX+k*.17,.06],[IX,AX-s*IH,.06]];const c=s>0?'#f97316':'#2563eb';
 const m1=B(c,{transparent:true,opacity:0,depthWrite:false}),m2=B(c,{transparent:true,opacity:0,depthWrite:false});const a=noSh(limb(pts[0],pts[1],.014,m1,cwd)),b=noSh(limb(pts[1],pts[2],.014,m2,cwd)),d=noSh(limb(pts[2],pts[3],.014,m2,cwd));rays.push({m1,m2,ms:[a,b,d],f:pathPts(pts),s});}
const rpO=particles(60,.034,'#f97316',cwd),rpB=particles(60,.034,'#2563eb',cwd);
function rayShow(t,k1,k2){rays.forEach(r=>{r.m1.opacity=.75*k1;r.m2.opacity=.75*k2;r.ms.forEach((m,i)=>m.visible=(i?k2:k1)>.01);});const lim=k2>0?.5+.5*k2:.5*k1;for(const [im,o] of [[rpO,0],[rpB,3]]){im.visible=k1>0;if(!im.visible)continue;for(let i=0;i<60;i++){const u=fr(i/60*3.03+t*.3);const p=rays[o+i%3].f(u);setP(im,i,p.x,p.y,p.z,u<=lim?1:0);}im.instanceMatrix.needsUpdate=true;}}
const img=new THREE.Group();img.position.set(.84,AX,.02);cwd.add(img);const imgT=makeTree(img,{glow:.45});imgT.traverse(o=>o.castShadow=false);anchor('imgA',img,[0,.3,.1]);
const imgS=k=>{img.visible=k>.01;imgT.rotation.z=PI;const s=IH/TH*.92*k;imgT.scale.set(s*.72,s,s*.4);};
// hand lens comparison
const HX=70;const hwd=world('hand',HX,'#fde2e4');{const fl=mesh(new THREE.CircleGeometry(9,60),M('#fecdd3'),hwd,[0,0,0],[-PI/2,0,0]);fl.castShadow=false;}
const hWin=new THREE.Group();hWin.position.set(-2.5,1.7,0);hWin.rotation.y=.75;hwd.add(hWin);mesh(new THREE.BoxGeometry(2.1,1.7,.1),M('#ffffff'),hWin,[0,0,-.06]);makePic(hWin,1.85,1.45);
const hWall=new THREE.Group();hWall.position.set(2.5,1.7,0);hWall.rotation.y=-.75;hwd.add(hWall);mesh(new THREE.BoxGeometry(2.2,2.9,.1),M('#fff7ed',{emissive:'#fff7ed',emissiveIntensity:.3}),hWall,[0,-.25,-.06]);const hP=makePic(hWall,1.3,1.02);hP.rotation.z=PI;hP.position.z=.01;anchor('wallA',hWall,[0,.4,.05]);
const hL=new THREE.Group();hL.position.set(0,1.75,.45);hL.rotation.y=.5;hwd.add(hL);mesh(new THREE.TorusGeometry(.5,.055,14,48),M('#7c3aed',{roughness:.3}),hL);const gls=noSh(mesh(new THREE.SphereGeometry(.48,32,20),new THREE.MeshPhysicalMaterial({color:'#bae6fd',roughness:.03,transparent:true,opacity:.45,depthWrite:false}),hL));gls.scale.z=.18;limb([0,-.55,0],[0,-1.2,0],.065,M('#7c3aed'),hL);mesh(new THREE.SphereGeometry(.17,20,16),M(SKIN),hL,[0,-1.05,.02]);limb([0,-1.15,0],[.15,-1.72,.1],.11,M('#f97316'),hL);anchor('handA',hL,[0,.45,.05]);
const hp=particles(80,.03,'#facc15',hwd);
function handRays(t){for(let i=0;i<80;i++){const u=fr(rnd(i,61)+t*.3);const a=rnd(i,62)*2-1,b=rnd(i,63)*2-1,c=(rnd(i,64)-.5)*.5,e=(rnd(i,65)-.5)*.5;const P=u<.5?lerp([-2.0+a*.5,1.7+b*.6,.5-a*.5],[c,1.75+e,.45],u*2):lerp([c,1.75+e,.45],[2.1-a*.3,1.7-b*.42,.3-a*.3],u*2-1);setP(hp,i,...P,1);}hp.instanceMatrix.needsUpdate=true;}

// ================= CINEMA =================
const NX=100;const nw=world('cinema',NX,'#312e81');
{const fl=mesh(new THREE.PlaneGeometry(14,12),M('#4c1d95'),nw,[0,0,0],[-PI/2,0,0]);fl.castShadow=false;mesh(new THREE.BoxGeometry(5.2,3.0,.1),M('#111827'),nw,[0,2.3,-3]);for(const s of [-1,1])for(let i=0;i<4;i++)mesh(new THREE.CylinderGeometry(.16,.18,3.9,14),M(i%2?'#dc2626':'#b91c1c'),nw,[s*(2.85+i*.28),1.95,-2.85]);
 for(let r=0;r<2;r++)for(let i=-3;i<=3;i++){mesh(new THREE.BoxGeometry(.62,.75,.14),M('#f43f5e'),nw,[i*.75+(r?.37:0),.5+(1-r)*.0,-.4+r*1.0]);if((i+r)%2){mesh(new THREE.SphereGeometry(.19,20,16),M(['#1f2937','#3f2a1d'][(i+4)%2]),nw,[i*.75+(r?.37:0),1.0,-.55+r]);}}}
makePic(nw,4.9,2.75).position.set(0,2.3,-2.93);anchor('cinA',nw,[0,3.5,-2.9]);const balloon=new THREE.Group();nw.add(balloon);noSh(mesh(new THREE.CircleGeometry(.24,28),B('#e11d48'),balloon));noSh(mesh(new THREE.PlaneGeometry(.14,.11),B('#78350f'),balloon,[0,-.36,0]));

// ================= RETINA CELLS =================
const RX=130;const rw=world('cells',RX,'#fff1e6');
mesh(new THREE.BoxGeometry(7.2,.22,2.7),M('#fdba74',{roughness:.6}),rw,[0,1.0,0]);
const cells=[];for(let j=0;j<7;j++)for(let i=0;i<22;i++){const cone1=(i*2+j*3)%5===0;cells.push({x:-3.3+i*.314+(j%2)*.15,z:-1.15+j*.38,c:cone1?(i+j)%3:-1,r:rnd(i*31+j,5)});}
const CC=['#ef4444','#22c55e','#3b82f6'].map(c=>new THREE.Color(c)),RC=new THREE.Color('#c4b5fd'),WH=new THREE.Color('#fffbe0');
const coneC=cells.filter(c=>c.c>=0),rodC=cells.filter(c=>c.c<0);const _o=new THREE.Object3D(),_c=new THREE.Color();
const inst=(geo,arr,y)=>{const im=new THREE.InstancedMesh(geo,new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.45}),arr.length);im.castShadow=im.receiveShadow=true;im.frustumCulled=false;rw.add(im);arr.forEach((c,i)=>{_o.position.set(c.x,y,c.z);_o.updateMatrix();im.setMatrixAt(i,_o.matrix);im.setColorAt(i,RC);});return im;};
const coneI=inst(new THREE.LatheGeometry([[0,-.4],[.1,-.38],[.13,-.12],[.1,.1],[.05,.38],[0,.42]].map(q=>new THREE.Vector2(...q)),18),coneC,1.5);const rodI=inst(new THREE.CapsuleGeometry(.05,.85,6,12),rodC,1.6);
const nearest=(arr,x,z)=>arr.reduce((b,c)=>Math.hypot(c.x-x,c.z-z)<Math.hypot(b.x-x,b.z-z)?c:b);const cA=nearest(coneC,-.5,1.1),rA=nearest(rodC,.5,1.1);anchor('coneA',rw,[cA.x,1.8,cA.z+.05]);anchor('rodA',rw,[rA.x,2.0,rA.z+.05]);
const pulseC=(c,t)=>{const u=fr(c.r+t*.55);return ss(.5,.56,u)*(1-ss(.62,.95,u));};
function cellsGlow(t,hc,hr,w){coneC.forEach((c,i)=>{_c.copy(CC[c.c]);_c.lerp(WH,Math.min(.75,.75*w*pulseC(c,t)));_c.multiplyScalar(1-.6*hr);coneI.setColorAt(i,_c);});rodC.forEach((c,i)=>{_c.copy(RC).lerp(WH,w*pulseC(c,t));_c.multiplyScalar(1-.6*hc);rodI.setColorAt(i,_c);});coneI.instanceColor.needsUpdate=rodI.instanceColor.needsUpdate=true;}
const fibM=M('#facc15',{roughness:.5});const fibs=[];for(let i=0;i<14;i++){const x=-3.2+i*.46,z=.9-(i%3)*.3;const p=[[x,.9,z],[x+.1,.62,z],[x+.9,.42,z*.5+.25],[4.0,.38-.01*i,.35+(i%4)*.05],[6.5,.38-.01*i,.35+(i%4)*.05]];tube(p,.022,fibM,rw,false,50);fibs.push(new THREE.CatmullRomCurve3(p.map(q=>V(...q))));}
anchor('fibA',rw,[.9,.48,.6]);const fp=particles(84,.06,'#06b6d4',rw),rain=particles(cells.length,.05,'#fbbf24',rw);
function cellLight(t,k){rain.visible=k>0;if(k>0){cells.forEach((c,i)=>{const u=fr(c.r+t*.55)/.5;setP(rain,i,c.x,4.3-u*2.4,c.z,u<1&&rnd(i,71)<k?1:0);});rain.instanceMatrix.needsUpdate=true;}}
function fibSig(t,k){fp.visible=k>0;if(k>0){for(let i=0;i<84;i++){const u=fr(rnd(i,81)+t*.28);const p=fibs[i%14].getPointAt(u);setP(fp,i,p.x,p.y,p.z,k);}fp.instanceMatrix.needsUpdate=true;}}

// ================= HEAD + BRAIN (side view, looks to -x) =================
const BX=160;const bw=world('head',BX,'#ede9fe');{const fl=mesh(new THREE.CircleGeometry(12,60),M('#ddd6fe'),bw,[0,0,0],[-PI/2,0,0]);fl.castShadow=false;}
{const P=[[-.45,.25],[-.5,.75],[-.95,.85],[-1.08,1.05],[-1.02,1.25],[-1.1,1.42],[-1.34,1.55],[-1.12,1.85],[-1.1,2.15],[-1.12,2.5],[-.85,3.0],[-.2,3.3],[.55,3.22],[1.1,2.8],[1.22,2.2],[1.0,1.6],[.65,1.2],[.55,.7],[.62,.25]];
 const c=new THREE.CatmullRomCurve3(P.map(([x,y])=>V(x,y,0)),true,'centripetal');const sh=new THREE.Shape(c.getSpacedPoints(140).slice(0,-1).map(p=>new THREE.Vector2(p.x,p.y)));
 const g=new THREE.ExtrudeGeometry(sh,{depth:.5,bevelEnabled:true,bevelThickness:.4,bevelSize:.02,bevelSegments:8,curveSegments:1});
 const m=noSh(mesh(g,new THREE.MeshPhysicalMaterial({color:'#fdba8c',roughness:.3,transparent:true,opacity:.3,depthWrite:false}),bw,[0,0,-.55]));m.renderOrder=6;
 const e=noSh(mesh(new THREE.TorusGeometry(.17,.045,12,28),M('#f0a878',{transparent:true,opacity:.75}),bw,[.12,1.7,.42]));e.scale.set(.8,1.2,1);
 tube([...P.slice(1,18).map(([x,y])=>[x,y,0])],.022,M('#ea8a5a'),bw,false,140);
 tube([[-1.02,1.18,.05],[-.9,1.14,.16],[-.78,1.18,.24]],.022,M('#be123c'),bw,false,16);mesh(new THREE.CylinderGeometry(.75,.95,.35,40),M('#f97316'),bw,[.05,.17,0]);}
const brain=new THREE.Group();brain.position.set(.12,2.52,0);bw.add(brain);
const brM=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,emissive:'#f472b6',emissiveIntensity:.12});
{const g=new THREE.SphereGeometry(1,200,150);const p=g.attributes.position;const col=new Float32Array(p.count*3);const a=new THREE.Color('#be4b7d'),b=new THREE.Color('#fbb6ce');
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const w=Math.abs(Math.sin(5.2*x+2.1*Math.sin(3.7*y+1.3)+1.7*Math.sin(4.3*z))+Math.sin(5.6*y+2.0*Math.sin(3.1*x+.5)+1.4*z))*.5;const f=ss(0,.35,w);const r=.93+.08*f;p.setXYZ(i,x*r,y*r,z*r);_c.copy(a).lerp(b,f);col.set([_c.r,_c.g,_c.b],i*3);}
 g.setAttribute('color',new THREE.BufferAttribute(col,3));g.computeVertexNormals();const m=mesh(g,brM,brain);m.scale.set(.88,.56,.42);const cb=mesh(new THREE.SphereGeometry(.24,28,20),M('#e879a6'),brain,[.5,-.5,0]);cb.scale.set(1.1,.75,1);limb([.22,-.5,0],[.3,-1.15,0],.09,M('#f9a8d4'),brain);}
anchor('brainA',brain,[-.2,.3,.35]);
const cortM=B('#fde047',{transparent:true,opacity:0,depthWrite:false,depthTest:false});const cort=noSh(mesh(new THREE.SphereGeometry(.24,28,20),cortM,bw,[.8,2.42,.3]));cort.renderOrder=8;anchor('cortexA',bw,[.84,2.42,.4]);
// eye inside the head
const he=new THREE.Group();he.position.set(-.86,2.0,.3);he.rotation.y=-PI/2+.55;he.scale.setScalar(.24);bw.add(he);mesh(new THREE.SphereGeometry(1,36,28),M('#ffffff',{roughness:.25}),he);noSh(mesh(new THREE.SphereGeometry(1.02,36,20,0,PI*2,0,.55),M('#b06a2c'),he,[0,0,0],[PI/2,0,0]));noSh(mesh(new THREE.SphereGeometry(1.035,28,16,0,PI*2,0,.26),B('#05060a'),he,[0,0,0],[PI/2,0,0]));
const NV=[[-.63,1.98,.3],[-.35,1.93,.36],[0,1.98,.42],[.4,2.15,.42],[.78,2.4,.36]];tube(NV,.042,M('#facc15',{emissive:'#facc15',emissiveIntensity:.25}),bw,false,60);const nvC=new THREE.CatmullRomCurve3(NV.map(p=>V(...p)));{const p=nvC.getPointAt(.25);anchor('nerveA',bw,[p.x,p.y,p.z+.04]);}
const ns=particles(16,.055,'#06b6d4',bw);ns.userData.mat.depthTest=false;ns.renderOrder=9;
function nerveSig(t,k,lim=1){ns.visible=k>0;if(k>0){for(let i=0;i<16;i++){const u=fr(i/16+t*.5);const p=nvC.getPointAt(u);setP(ns,i,p.x,p.y,p.z+.03,u<=lim?k:0);}ns.instanceMatrix.needsUpdate=true;}}
const tr2=new THREE.Group();tr2.position.set(-3.0,1.5,.2);tr2.scale.setScalar(.95);bw.add(tr2);makeTree(tr2);mesh(new THREE.CylinderGeometry(.5,.7,.68,32),M('#65a30d'),tr2,[0,-1.24,0]);
const tl=pathPts([[-2.6,1.75,.25],[-1.12,2.0,.3]]);const tp=particles(18,.035,'#facc15',bw);
const bub=new THREE.Group();bub.position.set(2.55,3.35,0);bw.add(bub);{const w=B('#ffffff');noSh(mesh(new THREE.CircleGeometry(.95,48),w,bub,[0,0,-.3]));for(let i=0;i<11;i++){const a=i/11*PI*2;noSh(mesh(new THREE.CircleGeometry(.36,28),w,bub,[Math.cos(a)*.88,Math.sin(a)*.82,-.31]));}noSh(mesh(new THREE.CircleGeometry(.16,24),w,bub,[-1.1,-.95,-.3]));noSh(mesh(new THREE.CircleGeometry(.09,20),w,bub,[-1.38,-1.12,-.3]));}
const bT=makeTree(bub,{glow:.25});bT.scale.set(.85,.85,.35);anchor('bubA',bub,[-.75,.35,0]);
// wire + TV
const tv=new THREE.Group();tv.position.set(9,0,0);bw.add(tv);mesh(new THREE.BoxGeometry(2.0,.6,.6),M('#a16207'),tv,[1.1,.3,0]);mesh(new THREE.BoxGeometry(2.1,1.35,.1),M('#1f2937',{roughness:.3}),tv,[1.1,1.35,0]);makePic(tv,1.94,1.18).position.set(1.1,1.35,.055);const tvOff=noSh(mesh(new THREE.PlaneGeometry(1.94,1.18),B('#0f172a',{transparent:true}),tv,[1.1,1.35,.075]));anchor('tvA',tv,[1.9,1.8,.1]);
mesh(new THREE.BoxGeometry(.7,.3,.5),M('#0ea5e9'),tv,[-1.9,.75,0]);mesh(new THREE.BoxGeometry(.9,.6,.6),M('#c08457'),tv,[-1.9,.3,0]);noSh(mesh(new THREE.SphereGeometry(.035,12,10),B('#4ade80'),tv,[-1.7,.78,.26]));
const wr=[[-1.55,.75,.1],[-1.1,.4,.35],[-.5,.2,.45],[0,.55,.4],[.2,1.0,.1]];tube(wr,.035,M('#facc15'),tv,false,50);const wrC=new THREE.CatmullRomCurve3(wr.map(p=>V(...p)));const wp=particles(10,.07,'#06b6d4',tv);

// ================= reset =================
function reset(){go('room');hemi.intensity=1.1;sun.intensity=1.6;fill.intensity=.6;winPic.visible=true;wSun.scale.setScalar(1);
 kid.visible=true;kid.position.set(0,0,.3);kid.rotation.set(0,0,0);kArm.quaternion.identity();kArm2.quaternion.identity();specs.visible=false;adult.visible=false;lamp.visible=stool.visible=wall.visible=ball.visible=desk.visible=tvs.visible=false;book.visible=true;food.visible=false;dl.visible=cone.visible=true;lampOn(0);
 ray1.material.opacity=ray2.material.opacity=0;ph1.visible=ph2.visible=false;
 eye.rotation.set(0,0,0);lidU.visible=lidL.visible=true;lids(1);iris.userData.set(.22);irisM.color.set('#b06a2c');cornea.position.z=0;inP.visible=false;lampB.visible=false;cw.visible=mir.visible=car.visible=false;night.material.opacity=0;setCurt(0);
 treeB.position.x=TX;treeB.visible=true;rayShow(0,0,0);imgS(0);pup2(.3);lens.scale.y=1;retGlow.material.opacity=0;retGlow.material.emissiveIntensity=.6;
 rain.visible=fp.visible=ns.visible=tp.visible=false;bub.visible=false;tv.visible=false;cortM.opacity=0;brM.emissiveIntensity=.12;tr2.visible=true;}
const stand=(t,o)=>{kid.userData.pose(t,o);kArm2.rotation.set(0,0,-.15);};
function bounceScene(t,k1,k2){lamp.visible=stool.visible=true;kid.position.set(KX,0,0);kid.rotation.y=PI/2;ray1.material.opacity=.45*k1;ray2.material.opacity=.45*k2;photons(ph1,L1,16,t,.5,k1);photons(ph2,L2,22,t,.35,k2);}

const SH={};
SH.intro=(t,d,c)=>{const c0=cueT(c,'close',d*.07),o0=cueT(c,'open',d*.27),s0=cueT(c,'small',d*.5),h0=cueT(c,'how',d*.66),i0=cueT(c,'inside',d*.82);
 if(t<h0-.3){const k=ss(c0-.1,c0+.5,t)*(1-ss(o0,o0+.5,t));stand(t,{happy:1,wave:t<c0-.2?1:0});eyesShut(k);dark(k*.8);winPic.visible=true;
  camPath(t,[[0,[.5,1.25,3.9],[.15,1.0,.2]],[c0+.5,[.15,1.05,1.7],[0,.98,.3]],[o0,[.15,1.05,1.7],[0,.98,.3]],[o0+1.2,[.5,1.35,3.6],[.25,1.15,0]],[s0-.3,[.5,1.35,3.5],[.25,1.15,0]],[h0-.3,[.05,1.02,1.05],[0,1.0,.3]]]);}
 else{go('eye');lids(t<i0?blink(t-h0-.3+3.2):1);eye.rotation.y=Math.sin((t-h0)*1.1)*.3*(1-ss(i0-.5,i0,t));iris.userData.set(.22+.05*ss(i0,d,t));camPath(t,K(EX,[[h0-.3,[0,2.0,6.2],[0,1.85,0]],[i0,[0,1.95,5.4],[0,1.8,0]],[d,[0,1.8,2.7],[0,1.75,0]]]));}
 if(t<c0-.2||t>=h0-.3)titleOverlay(t,t<c0?c0+1:d,'आँख कैसे देखती है?','3D में देखो आँख के अंदर');};
SH.light=(t,d,c)=>{const o0=cueT(c,'on',d*.28),f0=cueT(c,'fall',d*.38),b0=cueT(c,'bounce',d*.46),r0=cueT(c,'reach',d*.55),g0=cueT(c,'ball',d*.7),i0=cueT(c,'in',d*.84);
 const k=1-ss(o0,o0+.35,t);stand(t,{happy:t<o0?.3:1});bounceScene(t,ss(f0-.4,f0+.8,t),ss(b0-.1,r0+.5,t));dark(.96*k);lampOn(1-k);bg(k>.5?'#0b1020':'#fde68a');winPic.visible=false;
 if(t>=g0-.3&&t<i0-.3){stool.visible=false;wall.visible=true;ball.visible=true;ph1.visible=ph2.visible=false;ray1.material.opacity=ray2.material.opacity=0;const u=fr((t-g0+.3)/1.9);const x0=KX+.42,x1=.91;if(u<.45){const v=u/.45;ball.position.set(x0+(x1-x0)*v,.62+Math.sin(v*PI*.6)*.35,.24);}else{const v=(u-.45)/.55;ball.position.set(x1+(x0-x1)*v,.95-.33*v+Math.sin(v*PI)*.15,.24);}ball.rotation.z=-t*6;aimArm(kArm2,[-.15,.62+.1*Math.sin(u*6.28),.5]);aimArm(kArm,[.2,.62+.1*Math.sin(u*6.28),.5]);}
 camPath(t,[[0,[0,1.5,4.6],[-.1,1.1,0]],[o0,[0,1.5,4.5],[-.1,1.1,0]],[o0+1,[.1,1.6,4.4],[-.05,1.25,0]],[b0,[.1,1.5,4.2],[0,1.2,0]],[r0+.4,[-.4,1.3,3.7],[-.25,1.05,0]],[g0-.3,[-.3,1.3,3.7],[-.2,1.05,0]],[g0+.4,[0,1.3,3.9],[-.1,.9,0]],[i0-.3,[0,1.3,3.9],[-.1,.9,0]],[i0+.8,[-.35,1.25,2.6],[-.75,1.0,0]],[d,[-.35,1.25,2.5],[-.75,1.0,0]]]);};
const IC={b:new THREE.Color('#b06a2c'),l:new THREE.Color('#4aa3ef'),g:new THREE.Color('#4fbf6a')};
SH.parts=(t,d,c)=>{const b0=cueT(c,'ball',d*.08),w0=cueT(c,'white',d*.15),r0=cueT(c,'ring',d*.24),bl=cueT(c,'blue',d*.34),gr=cueT(c,'green',d*.39),p0=cueT(c,'pupil',d*.45),h0=cueT(c,'hole',d*.54),k0=cueT(c,'cornea',d*.63),l0=cueT(c,'lids',d*.77),v0=cueT(c,'wiper',d*.9);
 go('eye');const bare=ss(b0-.6,b0+.2,t)*(1-ss(l0-.5,l0+.1,t));lidU.visible=lidL.visible=bare<.5;if(bare>.5)lids(1);else lids(t<l0?blink(t+1):(.5+.5*Math.cos((t-l0)*3.2)));
 if(bare>.5)eye.rotation.y=-.75*ss(b0-.1,b0+.9,t)*(1-ss(b0+.9,w0+.9,t))+(t<w0?0:0);if(t>=k0-.6&&t<l0-.4)eye.rotation.y=.95*ss(k0-.6,k0+.5,t)*(1-ss(l0-1,l0-.4,t));
 irisM.color.copy(IC.b).lerp(IC.l,ss(bl-.1,bl+.3,t)*(1-ss(p0-.5,p0,t))).lerp(IC.g,ss(gr-.1,gr+.3,t)*(1-ss(p0-.5,p0,t)));if(t>r0-.1&&t<p0-.2)iris.scale.setScalar(1);
 pourIn(t,ss(h0-.3,h0+.6,t)*(1-ss(k0-.9,k0-.5,t)),.22,[1.2,2.2,4.6]);cornea.position.z=.55*ss(k0-.1,k0+1,t)*(1-ss(l0-1.1,l0-.5,t));
 car.visible=t>v0-.7;if(car.visible){const a=Math.sin(t*4.5)*.85;wip.forEach(w=>w.rotation.z=-a);for(let i=0;i<40;i++)setP(drops,i,(rnd(i,51)-.5)*1.4,1.1+rnd(i,52)*.65,.18,fr(rnd(i,53)+t*.7)<.6?1:0);drops.instanceMatrix.needsUpdate=true;}
 camPath(t,K(EX,[[0,[0,2.0,5.6],[0,1.85,0]],[w0,[-.3,1.9,4.6],[0,1.75,0]],[r0,[0,1.8,3.9],[0,1.75,0]],[r0+1,[.2,1.85,3.1],[0,1.75,0]],[h0-.2,[.1,1.85,3.1],[0,1.75,0]],[h0+.8,[-1.5,2.2,4.2],[0,1.8,.4]],[k0-.6,[-1.5,2.2,4.2],[0,1.8,.4]],[k0+.6,[0,2.0,4.5],[.35,1.75,0]],[l0-.5,[0,2.0,4.5],[.3,1.75,0]],[l0+.4,[0,2.0,5.0],[0,1.9,0]],[v0-.6,[0,2.0,5.0],[0,1.9,0]],[v0+.5,[1.9,2.0,6.8],[1.8,1.5,0]],[d,[1.9,2.0,6.9],[1.8,1.5,0]]]));};
SH.pupil=(t,d,c)=>{const b0=cueT(c,'bright',d*.1),s0=cueT(c,'small',d*.18),m0=cueT(c,'dim',d*.34),g0=cueT(c,'big',d*.42),r0=cueT(c,'ring',d*.54),q0=cueT(c,'curtain',d*.62),u0=cueT(c,'shut',d*.71),o0=cueT(c,'openc',d*.82),i0=cueT(c,'mirror',d*.88);
 go('eye');let r=.26+.06*Math.sin(t*2.4)*(1-ss(b0-.5,b0,t));r=r+(.12-r)*ss(s0-.2,s0+.8,t);r=r+(.4-r)*ss(g0-.2,g0+1,t);if(t>r0)r=.26-.13*Math.cos(Math.min(t,q0)*2.2-r0*2.2+PI);iris.userData.set(r);lids(1);
 const br=ss(b0-.3,b0+.3,t)*(1-ss(m0-.3,m0+.3,t)),dm=ss(m0-.3,m0+.5,t)*(1-ss(r0-.5,r0,t));
 if(t<q0-.4){lampB.visible=t>b0-.4&&t<r0;lampB.scale.setScalar(.5+.5*br+.06*Math.sin(t*8)*br);lbM.color.set('#8b8a6a').lerp(new THREE.Color('#fde047'),Math.max(br,.15));lbR.visible=br>.3;lbR.rotation.z=t*.5;
  hemi.intensity=1.1+.5*br-.65*dm;sun.intensity=1.6+.3*br-1.2*dm;const bgc=new THREE.Color('#dbeafe').lerp(new THREE.Color('#fef9c3'),br).lerp(new THREE.Color('#1e2a5a'),dm);bg(bgc);pourIn(t,t<m0?br:.3*dm,r,[2.5,3.0,.95+3.2]);
  camPath(t,K(EX,[[0,[0,1.9,4.2],[0,1.8,0]],[b0-.3,[0,1.9,4.0],[0,1.8,0]],[b0+.5,[.1,2.0,5.0],[.55,2.0,0]],[s0+.6,[.1,1.95,4.4],[.5,1.95,0]],[r0-.2,[.1,1.95,4.3],[.5,1.95,0]],[r0+.5,[0,1.85,3.0],[0,1.76,0]],[q0-.4,[0,1.85,2.8],[0,1.76,0]]]));}
 else if(t<i0-.3){cw.visible=true;const n=ss(o0-1.2,o0-.5,t);setCurt(.15+.75*ss(u0-.2,u0+.9,t)*(1-ss(o0-.2,o0+.8,t))-.15*ss(o0,o0+.8,t));night.material.opacity=.6*n;bmM.opacity=.35*(1-.6*n);hemi.intensity=1.1-.35*n;
  camPath(t,K(EX,[[q0-.4,[6.3,2.3,5.4],[6.6,1.95,0]],[i0-.3,[6.8,2.2,4.9],[6.6,2.0,0]]]));}
 else{mir.visible=true;mk1.userData.pose(t,{happy:1});mk2.userData.pose(t,{happy:1});camPath(t,K(EX,[[i0-.3,[-6.5,1.9,4.2],[-7.1,1.35,-.3]],[d,[-6.7,1.8,2.7],[-7.1,1.5,-.4]]]));}};
SH.lens=(t,d,c)=>{const k0=cueT(c,'cut',d*.05),l0=cueT(c,'lens',d*.17),e0=cueT(c,'tree',d*.24),n0=cueT(c,'enter',d*.28),b0=cueT(c,'bend',d*.38),i0=cueT(c,'image',d*.46),u0=cueT(c,'upside',d*.54),h0=cueT(c,'hand',d*.68),p0=cueT(c,'near',d*.82),f0=cueT(c,'far',d*.92);
 if(t<k0){go('eye');lids(1);eye.rotation.y=-PI/2*ss(0,k0,t)*.9;lidU.visible=lidL.visible=t<k0*.35;camPath(t,K(EX,[[0,[0,1.9,5.0],[0,1.75,0]],[k0,[0,1.9,4.6],[0,1.75,0]]]));return;}
 if(t>=h0-.3&&t<p0-.3){go('hand');handRays(t);hP.scale.setScalar(ss(h0,h0+1.2,t)+.001);hL.position.x=Math.sin(t*1.5)*.04;camPath(t,K(HX,[[h0-.3,[0,2.1,6.9],[0,1.5,0]],[p0-.3,[.2,2.1,6.3],[.1,1.55,0]]]));return;}
 go('cut');treeB.visible=t>e0-.4;const late=t>=p0-.3;if(!late){rayShow(t,ss(n0,n0+1.2,t),ss(b0-.6,b0+1.1,t));imgS(ss(i0-.1,i0+.8,t));retGlow.material.opacity=.0;}
 else{const nr=ss(p0-.1,p0+.8,t)*(1-ss(f0-.1,f0+.8,t));lens.scale.y=.85+.85*nr;treeB.position.x=TX+1.0*nr-.5*(1-nr);treeB.visible=true;}
 camPath(t,K(CX,[[k0,[0,1.95,4.3],[0,1.75,0]],[l0-.4,[.1,1.9,4.1],[.05,1.75,0]],[l0+.6,[-.7,1.95,2.9],[-.45,1.75,0]],[e0-.3,[-.7,1.95,2.9],[-.45,1.75,0]],[e0+.8,[-1.4,2.0,5.4],[-1.35,1.75,0]],[b0-.5,[-1.4,2.0,5.4],[-1.35,1.75,0]],[b0+.7,[-.7,1.9,3.7],[-.5,1.75,0]],[i0,[-.3,1.9,3.6],[.0,1.75,0]],[u0+.2,[.2,1.85,2.9],[.35,1.75,0]],[u0+1.6,[-1.3,2.0,5.4],[-1.25,1.75,0]],[h0-.3,[-1.3,2.0,5.4],[-1.25,1.75,0]],[p0-.29,[-1.3,2.0,5.0],[-1.2,1.75,0]],[d,[-1.3,2.0,4.8],[-1.2,1.75,0]]]));};
SH.retina=(t,d,c)=>{const r0=cueT(c,'retina',d*.08),n0=cueT(c,'cinema',d*.18),k0=cueT(c,'cells',d*.3),o0=cueT(c,'colour',d*.38),q0=cueT(c,'rods',d*.53),w0=cueT(c,'wake',d*.66),m0=cueT(c,'msg',d*.77),f0=cueT(c,'follow',d*.92);
 if(t<n0-.3){go('cut');rayShow(t,1,1);imgS(1);retGlow.material.opacity=ss(r0-.3,r0+.3,t)*(.7+.3*Math.sin(t*6));camPath(t,K(CX,[[0,[-.7,1.95,4.6],[-.4,1.75,0]],[n0-.3,[.2,1.9,2.8],[.45,1.72,0]]]));return;}
 if(t<k0-.5){go('cinema');balloon.position.set(-1.9+fr((t-n0)*.12)*4,2.9+Math.sin(t*1.5)*.1,-2.9);camPath(t,K(NX,[[n0-.3,[0,2.3,5.0],[0,1.9,-2]],[k0-.5,[0,2.2,3.9],[0,2.0,-2]]]));return;}
 go('cells');const hc=ss(o0-.1,o0+.4,t)*(1-ss(q0-.4,q0,t)),hr=ss(q0-.1,q0+.4,t)*(1-ss(w0-.5,w0,t)),w=ss(w0,w0+.8,t);cellsGlow(t,hc,hr,w);cellLight(t,w);fibSig(t,ss(m0-.2,m0+.5,t));
 camPath(t,K(RX,[[k0-.5,[0,3.6,6.2],[0,1.3,0]],[o0,[0,2.9,4.9],[0,1.4,0]],[o0+1,[-.35,2.5,3.7],[-.3,1.55,0]],[q0,[.2,2.5,3.7],[.2,1.55,0]],[w0-.4,[.3,2.5,3.7],[.3,1.55,0]],[w0+.6,[.2,2.6,5.4],[.1,1.7,0]],[m0-.2,[.2,2.5,5.4],[.1,1.7,0]],[m0+.8,[.4,1.7,5.0],[.3,1.2,0]],[f0,[.6,1.6,4.9],[.5,1.15,0]],[d,[3.1,1.2,3.6],[3.5,.75,0]]]));};
SH.brain=(t,d,c)=>{const n0=cueT(c,'nerve',d*.05),r0=cueT(c,'run',d*.2),b0=cueT(c,'back',d*.3),f0=cueT(c,'flip',d*.43),s0=cueT(c,'say',d*.5),q0=cueT(c,'fast',d*.6),v0=cueT(c,'tv',d*.69),e0=cueT(c,'end',d*.86);
 go('head');const on=t>v0-.3&&t<e0-.3;
 if(on){tv.visible=true;const k=ss(v0+.9,v0+1.5,t);tvOff.material.opacity=1-k;for(let i=0;i<10;i++){const u=fr(i/10+t*.6);const p=wrC.getPointAt(u);setP(wp,i,p.x,p.y,p.z+.02,u<(t-v0+.3)*.9?1:0);}wp.instanceMatrix.needsUpdate=true;camPath(t,K(BX,[[v0-.3,[8.9,1.7,5.2],[8.95,1.0,0]],[e0-.3,[9.3,1.6,4.5],[9.4,1.05,0]]]));return;}
 photons(tp,tl,18,t,.5,1);nerveSig(t,ss(r0-.6,r0,t),Math.min(1,(t-r0+.6)*.7));cortM.opacity=ss(b0-.2,b0+.4,t)*(.45+.2*Math.sin(t*7));brM.emissiveIntensity=.12+.2*ss(e0-.2,e0+.3,t)*(.6+.4*Math.sin(t*6));
 bub.visible=t>b0+.4;bub.scale.setScalar(ss(b0+.4,b0+1.1,t)+.001);bT.rotation.z=PI*(1-ss(f0-.1,f0+.9,t));
 camPath(t,K(BX,[[0,[-1.2,2.0,4.9],[-1.0,1.95,0]],[n0+.8,[-.5,2.0,2.9],[-.35,2.05,0]],[r0-.3,[-.5,2.0,2.9],[-.35,2.05,0]],[r0+1,[.05,2.3,3.5],[.05,2.25,0]],[b0,[.2,2.4,3.8],[.2,2.4,0]],[b0+1.1,[.6,2.6,6.1],[.55,2.5,0]],[s0,[.6,2.6,6.1],[.55,2.5,0]],[s0+1,[.3,2.6,6.7],[.15,2.4,0]],[v0-.3,[.3,2.6,6.6],[.15,2.4,0]],[e0-.29,[.3,2.6,6.6],[.15,2.4,0]],[d,[.3,2.5,5.4],[.15,2.4,0]]]));};
SH.care=(t,d,c)=>{const s0=cueT(c,'sun',d*.1),r0=cueT(c,'read',d*.24),v0=cueT(c,'tv',d*.33),f0=cueT(c,'far',d*.45),u0=cueT(c,'rub',d*.55),g0=cueT(c,'food',d*.64),b0=cueT(c,'blur',d*.75),p0=cueT(c,'specs',d*.9);
 stand(t,{happy:1});wRays.rotation.z=t*.6;wSun.scale.setScalar(1+.05*Math.sin(t*5));
 const atDesk=(t>=r0-.3&&t<v0-.3)||(t>=g0-.3&&t<b0-.3);if(atDesk){desk.visible=true;kid.position.set(-.1,0,-.08);const fd=t>=g0-.3;food.visible=fd;book.visible=dl.visible=cone.visible=!fd;if(!fd){aimArm(kArm,[.22,.58,.5]);aimArm(kArm2,[-.22,.58,.5]);}else kArm.rotation.z=2.4+Math.sin(t*6)*.2;}
 if(t>=v0-.3&&t<u0-.3){tvs.visible=true;const k=ss(f0-.1,f0+.7,t);kid.position.set(.35,0,.3);kid.rotation.y=-1.35+k*(1.35+2.55);kid.userData.pose(t,{happy:1});}
 if(t>=u0-.3&&t<g0-.3){const w=Math.sin(t*9)*.02;aimArm(kArm,[.12+w,1.0,.3]);aimArm(kArm2,[-.12+w,1.0,.3]);kArm.scale.y=kArm2.scale.y=1.05;eyesShut(1);}
 if(t>=b0-.3){kid.position.set(.35,0,.3);adult.visible=true;adult.position.set(-.55,0,-.1);adult.rotation.y=.5;adult.userData.pose(t,{happy:1});specs.visible=t>p0-.4;kid.rotation.y=-.35*(1-ss(p0-.4,p0+.1,t));if(t>p0)kArm.rotation.z=2.6+Math.sin(t*7)*.25;}
 camPath(t,[[0,[.2,1.15,2.4],[0,.9,.2]],[s0-.4,[.3,1.3,2.9],[.15,1.0,.2]],[s0+.5,[.5,1.5,4.4],[.6,1.45,-.6]],[r0-.3,[.5,1.5,4.3],[.6,1.5,-.6]],[r0-.29,[.2,1.4,2.9],[-.05,.85,.2]],[v0-.3,[.2,1.35,2.6],[-.02,.85,.2]],[v0-.29,[-.5,1.5,4.9],[-.75,.95,0]],[f0-.2,[-.5,1.5,4.9],[-.75,.95,0]],[f0+.9,[.3,1.6,4.9],[.55,1.35,-.5]],[u0-.3,[.3,1.6,4.9],[.55,1.35,-.5]],[u0-.29,[.1,1.1,2.1],[0,.95,.3]],[g0-.3,[.1,1.1,1.9],[0,.95,.3]],[g0-.29,[.1,1.5,2.7],[-.1,.8,.3]],[g0+1,[0,1.35,2.35],[-.1,.78,.3]],[b0-.3,[0,1.35,2.3],[-.1,.78,.3]],[b0-.29,[.2,1.35,3.7],[-.05,1.05,0]],[p0-.4,[.2,1.35,3.6],[-.05,1.05,0]],[p0+.7,[.45,1.1,1.8],[.3,.98,.3]],[d,[.45,1.1,1.7],[.3,.98,.3]]]);};
SH.recap=(t,d,c)=>{const p0=cueT(c,'pupil',d*.2),l0=cueT(c,'lens',d*.38),n0=cueT(c,'nerve',d*.52),f0=cueT(c,'flip',d*.7),k0=cueT(c,'care',d*.78);
 if(t<p0-.3){stand(t,{happy:1});bounceScene(t,1,1);lampOn(1);winPic.visible=false;camPath(t,[[0,[.1,1.6,4.5],[-.05,1.2,0]],[p0-.3,[-.1,1.45,3.9],[-.1,1.15,0]]]);return;}
 if(t<l0-.3){go('eye');lids(1);const r=.26+.12*Math.sin((t-p0)*1.9);iris.userData.set(r);pourIn(t,.8,r,[1.2,2.2,4.6]);camPath(t,K(EX,[[p0-.3,[-.6,2.0,4.3],[0,1.8,0]],[l0-.3,[-.3,1.95,3.5],[0,1.78,0]]]));return;}
 if(t<n0-.3){go('cut');rayShow(t,1,1);imgS(1);retGlow.material.opacity=.7;camPath(t,K(CX,[[l0-.3,[-1.3,2.0,5.4],[-1.25,1.75,0]],[n0-.3,[-.8,1.95,4.4],[-.75,1.75,0]]]));return;}
 if(t<k0-.3){go('head');photons(tp,tl,18,t,.5,1);nerveSig(t,1);cortM.opacity=.5+.2*Math.sin(t*7);bub.visible=true;bub.scale.setScalar(1);bT.rotation.z=PI*(1-ss(f0-.2,f0+.7,t));camPath(t,K(BX,[[n0-.3,[.3,2.6,6.8],[.15,2.4,0]],[k0-.3,[.4,2.6,6.3],[.25,2.45,0]]]));return;}
 stand(t,{happy:1});desk.visible=true;kid.position.set(-.1,0,-.08);aimArm(kArm,[.22,.58,.5]);aimArm(kArm2,[-.22,.58,.5]);camPath(t,[[k0-.3,[.3,1.5,3.3],[0,.95,.1]],[d,[.2,1.35,2.6],[0,.88,.2]]]);};
SH.outro=(t,d,c)=>{specs.visible=true;stand(t,{wave:t>cueT(c,'bye',d*.85)?1:0,happy:1});setCam(orbit([0,.8,.3],2.6,.45,.3+t*.02),[0,.75,.3]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{go('cut');bg('#7dd3fc');rayShow(2,1,1);imgS(1);retGlow.material.opacity=1;setCam([CX-1.25,2.0,4.9],[CX-1.2,1.72,0]);};
run(SH,reset);
