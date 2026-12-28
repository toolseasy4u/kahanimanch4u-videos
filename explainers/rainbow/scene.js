import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,integ,cueT,camPath,show,bg,particles,setP,makeKid,run,outroOverlay,titleOverlay} from '../lib.js';

// 7 colours, index 0 = red (outer/top) ... 6 = violet (inner/bottom)
const COLS=['#ef4444','#f97316','#facc15','#22c55e','#3b82f6','#4f46e5','#a855f7'];
const UP=V(0,1,0);
const off=(p,o)=>p.map((v,i)=>v+o[i]);
// light beams: thin open cylinders that can "grow" from A to B
function beamMesh(col,r,parent,op=.9){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,1,12,1,true),B(col,{transparent:true,opacity:op,depthWrite:false}));m.castShadow=false;m.receiveShadow=false;parent.add(m);return m;}
function setBeam(m,A,Bp,u=1){u=Math.max(0,Math.min(1,u));m.visible=u>.002;if(!m.visible)return;const d=Bp.clone().sub(A);const L=d.length();m.position.copy(A).addScaledVector(d,u/2);m.scale.set(1,Math.max(1e-4,L*u),1);m.quaternion.setFromUnitVectors(UP,d.normalize());}
function rod(a,b,r,mat,parent){const A=V(...a),Bv=V(...b);const d=Bv.clone().sub(A);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),14),mat);
 m.position.copy(A).add(Bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UP,d.clone().normalize());m.castShadow=true;parent.add(m);return m;}
// 2D optics helpers (x,y plane)
const V2=(x,y)=>new THREE.Vector2(x,y);
function refr(d,n,eta){const ci=-d.dot(n);const k=1-eta*eta*(1-ci*ci);if(k<0)return null;const f=eta*ci-Math.sqrt(k);return V2(eta*d.x+f*n.x,eta*d.y+f*n.y).normalize();}
function refl(d,n){const k=2*d.dot(n);return V2(d.x-k*n.x,d.y-k*n.y).normalize();}
const to3=(p,z=0)=>V(p.x,p.y,z);
// semicircle / full ring curve in the x-y plane, from the left end over the top (u 0..0.5) and round the bottom (0.5..1)
class Ring extends THREE.Curve{constructor(c,r){super();this.c=c;this.r=r;}getPoint(u,o=new THREE.Vector3()){const a=Math.PI-u*Math.PI*2;return o.set(this.c[0]+Math.cos(a)*this.r,this.c[1]+Math.sin(a)*this.r,this.c[2]);}}
function makeBow(c,r0,step,tr,parent,op,rev=false){const bands=COLS.map((col,i)=>{const r=rev?r0+i*step:r0-i*step;
 const g=new THREE.TubeGeometry(new Ring(c,r),260,tr,8,false);const m=new THREE.Mesh(g,B(col,{transparent:true,opacity:op,depthWrite:false}));m.castShadow=false;m.userData={n:g.index.count,op,r};parent.add(m);return m;});return bands;}
function bowShow(bands,u,full=0,opMul=1,hi=-1){bands.forEach((m,i)=>{const f=.5*Math.min(1,u)+.5*full;m.visible=f>.002;m.geometry.setDrawRange(0,Math.floor(m.userData.n*f/3)*3);
 m.material.opacity=m.userData.op*opMul*(hi<0?1:(i===hi?1.7:.45));});}

// =============== WORLD: meadow after the rain, sun low behind the kid (+z), rain + rainbow in front (-z) ===============
const world=new THREE.Group();scene.add(world);
const SKY='#8fd3fb';
const groundMat=M('#7cc95a',{roughness:.95}),groundGhost=M('#7cc95a',{roughness:.95,transparent:true,opacity:.28,depthWrite:false});
const ground=mesh(new THREE.CircleGeometry(40,64),groundMat,world,[0,0,0],[-Math.PI/2,0,0]);ground.castShadow=false;
const ground2=mesh(new THREE.CircleGeometry(40,64),groundGhost,world,[0,.001,0],[-Math.PI/2,0,0]);ground2.castShadow=false;
// path
mesh(new THREE.PlaneGeometry(1.1,14),M('#e9c98f',{roughness:1}),world,[1.6,.005,1],[-Math.PI/2,0,.12]).castShadow=false;
// far hills
const hills=[];for(const [x,z,s,c] of [[-9,-19,6,'#5aa83e'],[0,-22,7,'#4f9a36'],[9,-19,6,'#62b244'],[-16,-14,5,'#5aa83e'],[16,-14,5,'#5aa83e']]){const h=mesh(new THREE.SphereGeometry(1,32,20),M(c,{roughness:.95}),world,[x,-s*.55,z]);h.scale.set(s*1.4,s,s*.8);h.castShadow=false;hills.push(h);}
function tree(x,z,s){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(s);world.add(g);mesh(new THREE.CylinderGeometry(.08,.12,.8,10),M('#8b5a2b'),g,[0,.4,0]);
 for(const [dx,dy,dz,r] of [[0,1.05,0,.45],[.25,.9,.05,.3],[-.25,.92,-.05,.32],[0,1.35,0,.3]])mesh(new THREE.SphereGeometry(r,16,12),M('#2f9e44',{roughness:.85}),g,[dx,dy,dz]);return g;}
for(const [x,z,s] of [[-6.5,-3,1.4],[-7.8,-.5,1.1],[7.2,-3.5,1.3],[-9,3,1.2],[9.5,1,1.1],[-4.6,-12,1.2],[5.5,-12.5,1.1],[11,-8,1.3],[-11,-8,1.3]])tree(x,z,s);
// flowers in the grass
for(let i=0;i<60;i++){const x=(rnd(i,3)-.5)*16,z=(rnd(i,4)-.5)*10-1;if(Math.abs(x)<1.2&&z>-1.5&&z<2)continue;mesh(new THREE.SphereGeometry(.05,8,6),M(['#f472b6','#facc15','#ffffff','#fb923c'][i%4]),world,[x,.06,z]).castShadow=false;}
// house
const house=new THREE.Group();house.position.set(-4.4,0,1.2);house.rotation.y=.5;world.add(house);
mesh(new THREE.BoxGeometry(2,1.5,1.6),M('#fde68a'),house,[0,.75,0]);
const roof=mesh(new THREE.ConeGeometry(1.65,1,4),M('#dc2626',{roughness:.7}),house,[0,2,0],[0,Math.PI/4,0]);roof.scale.set(1,1,.85);
mesh(new THREE.BoxGeometry(.45,.8,.03),M('#92400e'),house,[.35,.4,.81]);
mesh(new THREE.BoxGeometry(.42,.36,.03),M('#bae6fd',{emissive:'#fef9c3',emissiveIntensity:.25}),house,[-.5,.9,.81]);
// sun, low, behind the kid
const sunG=new THREE.Group();sunG.position.set(1.6,3.0,11);world.add(sunG);
mesh(new THREE.SphereGeometry(.75,32,24),B('#fde047'),sunG);
const halo=mesh(new THREE.SphereGeometry(1.15,32,24),B('#fef08a',{transparent:true,opacity:.3,depthWrite:false}),sunG);
const spikes=new THREE.Group();sunG.add(spikes);for(let i=0;i<12;i++){const a=i/12*Math.PI*2;mesh(new THREE.ConeGeometry(.12,.42,8),B('#facc15'),spikes,[Math.cos(a)*1.05,Math.sin(a)*1.05,0],[0,0,a-Math.PI/2]);}
anchors.sunA=sunG;
// grey rain clouds over the rainbow side + white clouds
const cloudG=new THREE.Group();world.add(cloudG);const cloudMat=M('#b8c2d0',{roughness:.95}),whiteMat=M('#ffffff',{roughness:.95});
function puff(parent,n,w,seed,mat,x,y,z,sc=1){const g=new THREE.Group();g.position.set(x,y,z);g.scale.setScalar(sc);parent.add(g);for(let i=0;i<n;i++){const px=(rnd(i,seed)-.5)*w;mesh(new THREE.SphereGeometry(.5+.45*rnd(i,seed+1)*(1-Math.abs(px)/w),16,12),mat,g,[px,rnd(i,seed+2)*.5,(rnd(i,seed+3)-.5)*.9]).castShadow=false;}return g;}
puff(cloudG,12,7,11,cloudMat,-4.2,7.6,-11,1.1);puff(cloudG,12,7,21,cloudMat,4.4,7.9,-11.5,1.1);puff(cloudG,8,4,31,cloudMat,0,8.6,-12,1);
puff(world,7,3,41,whiteMat,-8,6.2,4);puff(world,6,2.6,51,whiteMat,12,5.8,-13);
// drizzle + floating droplets in front (z -6.5..-9.5)
const NR=260;const rainMat=B('#e0f2fe',{transparent:true,opacity:.55,depthWrite:false});const rainIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(.012,.012,.3,5),rainMat,NR);rainIM.frustumCulled=false;world.add(rainIM);
const _o=new THREE.Object3D();
function drizzle(t,amt){rainIM.visible=amt>0;if(!amt)return;for(let i=0;i<NR;i++){const on=rnd(i,61)<amt;const ph=(rnd(i,62)+t*.9)%1;_o.position.set((rnd(i,63)-.5)*15,7.2-7.2*ph,-6.5-rnd(i,64)*3);_o.scale.setScalar(on?1:0);_o.updateMatrix();rainIM.setMatrixAt(i,_o.matrix);}rainIM.instanceMatrix.needsUpdate=true;}
anchor('rainA',world,[-3.4,2.2,-7.4]);
// the rainbow (antisolar centre below the ground) + faint secondary bow
const BC=[0,-.4,-8];
const bow=makeBow(BC,5.6,.17,.1,world,.6);
const bow2=makeBow(BC,6.9,.2,.1,world,.22,true);
anchor('bowTop',world,[0,5.25,-8]);anchor('ringBottom',world,[0,-5.6,-8]);
COLS.forEach((c,i)=>{const r=5.6-i*.17,a=1.25;anchor('band'+i,world,[BC[0]+Math.cos(a)*r,BC[1]+Math.sin(a)*r,BC[2]]);});
{const r=6.9+6*.2,a=1.05;anchor('arc2',world,[BC[0]+Math.cos(a)*r,BC[1]+Math.sin(a)*r,BC[2]]);}
// rays sun -> drop -> eye (chapter 5)
const EYE=V(0,1.0,0);const sunP=V(1.6,3.0,11);
const redD=V(-.6,BC[1]+Math.sqrt(5.6**2-.36),-8),violD=V(-.6,BC[1]+Math.sqrt((5.6-6*.17)**2-.36),-8);
const dropMat=new THREE.MeshPhysicalMaterial({color:'#bfdbfe',roughness:.05,transparent:true,opacity:.85,clearcoat:1,emissive:'#60a5fa',emissiveIntensity:.25});
const redDrop=mesh(new THREE.SphereGeometry(.2,24,18),dropMat,world,redD.toArray()),violDrop=mesh(new THREE.SphereGeometry(.2,24,18),dropMat,world,violD.toArray());
anchors.redDrop=redDrop;anchors.violetDrop=violDrop;
const rayIn=[beamMesh('#fff7c2',.045,world,.85),beamMesh('#fff7c2',.045,world,.85)],rayRed=beamMesh(COLS[0],.05,world,.95),rayViol=beamMesh(COLS[6],.05,world,.95);
// kid (faces -z, towards the rainbow) and a grown-up for the hose experiment
const kid=makeKid(world,'#f97316');anchor('kidA',kid,[0,1.25,0]);
const adult=makeKid(world,'#8b5cf6');adult.scale.setScalar(1.45);anchor('adult',adult,[0,1.25,0]);
// garden tap, hose, spray, mini rainbow, plants (hose experiment near x=4.2)
const gardenG=new THREE.Group();world.add(gardenG);
mesh(new THREE.BoxGeometry(.14,.7,.14),M('#9ca3af'),gardenG,[5.6,.35,1.8]);
const steel=M('#cbd5e1',{metalness:.8,roughness:.25});mesh(new THREE.CylinderGeometry(.03,.03,.14,12),steel,gardenG,[5.6,.6,1.65],[Math.PI/2,0,0]);
const NOZ=V(4.2,.93,.27);
const hose=tube([[5.6,.58,1.58],[5.5,.05,1.2],[4.9,.04,1.0],[4.5,.4,.75],[4.42,.95,.45],NOZ],.035,M('#16a34a',{roughness:.5}),gardenG,false,60);
mesh(new THREE.CylinderGeometry(.03,.045,.16,12),M('#facc15'),gardenG,NOZ.toArray(),[-1.1,0,0]);
const bed=new THREE.Group();bed.position.set(4.3,0,-2.1);gardenG.add(bed);
mesh(new THREE.BoxGeometry(2.4,.16,.7),M('#7c4a26',{roughness:1}),bed,[0,.08,0]);
for(let i=0;i<7;i++){const x=-1+i*.33;mesh(new THREE.CylinderGeometry(.015,.015,.3,6),M('#15803d'),bed,[x,.3,0]);const fl=mesh(new THREE.SphereGeometry(.09,12,10),M(['#f472b6','#facc15','#fb923c','#f472b6','#ffffff','#facc15','#fb923c'][i]),bed,[x,.48,0]);
 for(const s of [-1,1])mesh(new THREE.SphereGeometry(.06,10,8),M('#22c55e'),bed,[x+.06*s,.25,0]).scale.set(1,.5,.6);}
anchor('plants',bed,[.6,.5,0]);
const NS=320;const spray=particles(NS,.024,'#e0f2fe',gardenG);spray.userData.mat.opacity=.85;
anchor('spray',gardenG,[4.36,1.25,-.75]);
const miniBow=makeBow([4.35,.25,-1.35],.95,.045,.026,gardenG,.75);anchor('miniBow',gardenG,[4.35+Math.cos(1.2)*.95,.25+Math.sin(1.2)*.95,-1.35]);
function sprayShow(t,amt){spray.visible=amt>0;if(!amt)return;for(let i=0;i<NS;i++){const ph=(rnd(i,71)+t*.7)%1;const sp=.95+rnd(i,72)*.3,ang=.9+(rnd(i,73)-.5)*.25,side=(rnd(i,74)-.5)*.9;
 const T=ph*.9;const vy=Math.sin(ang)*sp*3,vz=-Math.cos(ang)*sp*3;setP(spray,i,NOZ.x+side*T*1.2,NOZ.y+.08+vy*T-4.9*T*T,NOZ.z-.1+vz*T,rnd(i,75)<amt?(1-ss(.8,1,ph)):0);}spray.instanceMatrix.needsUpdate=true;}

// =============== LAB (x=40): sunlight bundle + colour wheel, water tank + pencil glass ===============
const LO=[40,0,0];
const lab=new THREE.Group();lab.position.set(...LO);scene.add(lab);
mesh(new THREE.PlaneGeometry(16,8),M('#e8b77a'),lab,[0,0,1],[-Math.PI/2,0,0]).castShadow=false;
mesh(new THREE.PlaneGeometry(16,5),B('#cfe6ff'),lab,[0,2.5,-.9]).castShadow=false;
mesh(new THREE.PlaneGeometry(16,.18),B('#7fb5f0'),lab,[0,1.1,-.89]).castShadow=false;
mesh(new THREE.BoxGeometry(9,.06,1.5),M('#c08552',{roughness:.6}),lab,[0,.72,-.1]);
for(const x of [-4.3,4.3])for(const z of [-.7,.5])mesh(new THREE.BoxGeometry(.08,.7,.08),M('#8b5a2b'),lab,[x,.35,z]);
// sunlight bundle (station A)
const SA0=V(-4.7,2.45,.15),SA1=V(-3.35,.76,.15);
const outerBeam=beamMesh('#fffbe6',.075,lab,.55);
const sdir=SA1.clone().sub(SA0).normalize();const p1=V(0,0,1).cross(sdir).normalize(),p2=sdir.clone().cross(p1).normalize();
const strands=COLS.map((c,i)=>{const m=beamMesh(c,.022,lab,1);const a=i/7*Math.PI*2;m.userData.o=p1.clone().multiplyScalar(Math.cos(a)*.04).addScaledVector(p2,Math.sin(a)*.04);return m;});
const spotA=mesh(new THREE.CircleGeometry(.11,24),B('#fffbe6',{transparent:true,opacity:.85}),lab,[SA1.x,.755,SA1.z],[-Math.PI/2,0,0]);spotA.scale.set(1.3,1,1);
anchor('beamA',lab,SA0.clone().lerp(SA1,.45).toArray());anchor('strands',lab,SA0.clone().lerp(SA1,.7).toArray());
// colour wheel
const wheelG=new THREE.Group();wheelG.position.set(-2.2,1.22,0);lab.add(wheelG);
rod([0,-.47,-.04],[0,0,-.04],.02,M('#8b5a2b'),wheelG);mesh(new THREE.CylinderGeometry(.14,.16,.04,20),M('#8b5a2b'),wheelG,[0,-.47,-.04]);
const disk=new THREE.Group();wheelG.add(disk);
COLS.forEach((c,i)=>{mesh(new THREE.CircleGeometry(.4,24,i/7*Math.PI*2,Math.PI*2/7),M(c,{roughness:.7,side:THREE.DoubleSide}),disk,[0,0,0]);});
mesh(new THREE.CylinderGeometry(.03,.03,.04,12),M('#374151'),wheelG,[0,0,.01],[Math.PI/2,0,0]);
const blurMat=B('#f5f5f0',{transparent:true,opacity:0,depthWrite:false});const blur=mesh(new THREE.CircleGeometry(.405,48),blurMat,wheelG,[0,0,.004]);blur.castShadow=false;
anchor('disk',wheelG,[.24,.24,0]);
// water tank + ray (station B)
const TB=[-.4,0,0];
const glassMat=new THREE.MeshPhysicalMaterial({color:'#e0f2fe',roughness:.05,metalness:0,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false});
mesh(new THREE.BoxGeometry(1.1,.56,.46),glassMat,lab,[TB[0],.75+.28,0]).castShadow=false;
mesh(new THREE.BoxGeometry(1.06,.42,.42),M('#38bdf8',{transparent:true,opacity:.45,roughness:.1,depthWrite:false}),lab,[TB[0],.76+.21,0]).castShadow=false;
const torch=new THREE.Group();lab.add(torch);mesh(new THREE.CylinderGeometry(.05,.06,.26,16),M('#1f2937'),torch);mesh(new THREE.CylinderGeometry(.065,.05,.05,16),M('#facc15',{emissive:'#facc15',emissiveIntensity:.6}),torch,[0,-.15,0]);
const E2=V(-.55,1.18,0),dIn=V(.7,-.6,0).normalize(),S2=E2.clone().addScaledVector(dIn,-.95);
torch.position.copy(S2.clone().addScaledVector(dIn,-.13));torch.quaternion.setFromUnitVectors(V(0,-1,0),dIn);
const sinr=Math.sin(Math.atan2(.7,.6))/1.33,dW=V(sinr,-Math.sqrt(1-sinr*sinr),0);const W2=E2.clone().addScaledVector(dW,(1.18-.78)/Math.sqrt(1-sinr*sinr));
const G2=E2.clone().addScaledVector(dIn,(1.18-.78)/.6*Math.hypot(.7,.6)/Math.hypot(.7,.6)*Math.hypot(.7,.6)/1);
const rayA=beamMesh('#fbbf24',.016,lab,1),rayW=beamMesh('#fbbf24',.016,lab,1),rayG=beamMesh('#ffffff',.01,lab,.5);
const spotW=mesh(new THREE.CircleGeometry(.04,16),B('#fde047'),lab,[W2.x,.765,W2.z],[-Math.PI/2,0,0]);
anchor('rayAir',lab,S2.clone().lerp(E2,.5).toArray());anchor('rayWater',lab,E2.clone().lerp(W2,.6).toArray());
// glass + pencil
const GP=[.85,.75,0];
mesh(new THREE.CylinderGeometry(.14,.13,.46,40,1,true),glassMat,lab,[GP[0],GP[1]+.23,0]).castShadow=false;mesh(new THREE.CylinderGeometry(.13,.13,.015,40),glassMat,lab,[GP[0],GP[1]+.008,0]);
mesh(new THREE.CylinderGeometry(.133,.128,.31,40),M('#38bdf8',{transparent:true,opacity:.4,roughness:.1,depthWrite:false}),lab,[GP[0],GP[1]+.165,0]).castShadow=false;
const WL=GP[1]+.32;const pTop=[GP[0]+.14,WL+.4,.02],pW=[GP[0]+.14-.4*(.18/.58),WL,.02];const pBot=[GP[0]-.04,GP[1]+.05,.02];
const pencilMat=M('#facc15',{roughness:.5});
rod(pTop,pW,.016,pencilMat,lab);mesh(new THREE.CylinderGeometry(.017,.017,.05,12),M('#f472b6'),lab,pTop);
const pW2=[pW[0]+.045,WL,.02],pBot2=[pBot[0]+.07,pBot[1],.02];rod(pW2,pBot2,.019,pencilMat,lab);
anchor('pencilBreak',lab,[pW[0]+.02,WL,.05]);

// =============== PRISM ROOM (x=70) ===============
const PO=[70,0,0];
const pr=new THREE.Group();pr.position.set(...PO);scene.add(pr);
mesh(new THREE.PlaneGeometry(14,8),M('#334155',{roughness:.9}),pr,[0,0,0],[-Math.PI/2,0,0]).castShadow=false;
mesh(new THREE.PlaneGeometry(14,6),M('#1e3a8a',{roughness:.9}),pr,[0,3,-1.2]).castShadow=false;
for(let i=0;i<30;i++)mesh(new THREE.SphereGeometry(.02+.02*rnd(i,5),8,6),B('#fef9c3'),pr,[(rnd(i,6)-.5)*12,1+rnd(i,7)*4.5,-1.18]);
const PC=V2(0,1.5),PRr=.38;const PA=V2(PC.x,PC.y+PRr),PBv=V2(PC.x+.866*PRr,PC.y-.5*PRr),PCv=V2(PC.x-.866*PRr,PC.y-.5*PRr);
const prismMat=new THREE.MeshPhysicalMaterial({color:'#e0f2fe',roughness:.02,metalness:0,transparent:true,opacity:.42,clearcoat:1,side:THREE.DoubleSide,depthWrite:false});
const prism=mesh(new THREE.CylinderGeometry(PRr,PRr,.5,3),prismMat,pr,[PC.x,PC.y,0],[-Math.PI/2,0,0]);prism.castShadow=false;
const prismEdges=new THREE.LineSegments(new THREE.EdgesGeometry(prism.geometry),new THREE.LineBasicMaterial({color:'#e0f2fe'}));prism.add(prismEdges);
rod([0,0,0],[0,PC.y-.5*PRr-.02,0],.03,M('#94a3b8',{metalness:.6,roughness:.3}),pr);mesh(new THREE.CylinderGeometry(.22,.25,.05,24),M('#64748b'),pr,[0,.025,0]);
mesh(new THREE.BoxGeometry(.4,.03,.3),M('#94a3b8'),pr,[0,PC.y-.5*PRr-.015,0]);
anchor('prism',pr,[PA.x+.05,PA.y-.08,.25]);
const PRN=COLS.map((c,i)=>1.48+i*.03);
const nL=V2(-.866,.5),nR=V2(.866,.5);const PM=PA.clone().lerp(PCv,.55);const dP=V2(Math.cos(19*Math.PI/180),Math.sin(19*Math.PI/180));const PS=PM.clone().addScaledVector(dP,-3.2);
const SX=1.95;
const prPaths=PRN.map(n=>{const d1=refr(dP,nL,1/n);const s=PA.clone().sub(PM).dot(nR)/d1.dot(nR);const P2=PM.clone().addScaledVector(d1,s);const d2=refr(d1,nR.clone().negate(),n);const k=(SX-.03-P2.x)/d2.x;return {P2,end:P2.clone().addScaledVector(d2,k),d2};});
const ys=prPaths.map(p=>p.end.y),SY=(Math.max(...ys)+Math.min(...ys))/2;
const screen=new THREE.Group();screen.position.set(SX,0,0);pr.add(screen);
mesh(new THREE.BoxGeometry(.05,1.0,.8),M('#f8fafc',{roughness:.8,emissive:'#e2e8f0',emissiveIntensity:.45}),screen,[0,SY,0]);for(const z of [-.3,.3])rod([0,0,z],[0,SY-.5,z],.02,M('#94a3b8'),screen);
const prIn=beamMesh('#fffbe6',.03,pr,.95),prInside=beamMesh('#fffbe6',.026,pr,.75);
const prOut=COLS.map(c=>beamMesh(c,.02,pr,.95));
const prSpots=COLS.map((c,i)=>{const m=mesh(new THREE.PlaneGeometry(.06,Math.abs(ys[0]-ys[6])/6.2+.012),B(c,{transparent:true,opacity:0}),pr,[SX-.026,ys[i],0],[0,-Math.PI/2,0]);m.castShadow=false;return m;});
const racers=COLS.map(c=>mesh(new THREE.SphereGeometry(.045,14,10),B(c),pr));
anchor('prismIn',pr,to3(PS.clone().lerp(PM,.6)).toArray());
anchors.redOut=new THREE.Object3D();pr.add(anchors.redOut);anchors.violetOut=new THREE.Object3D();pr.add(anchors.violetOut);
anchors.redOut.position.copy(to3(prPaths[0].P2.clone().lerp(prPaths[0].end,.55)));anchors.violetOut.position.copy(to3(prPaths[6].P2.clone().lerp(prPaths[6].end,.55)));
anchor('screenSpot',pr,[SX-.03,SY,0]);

// =============== RAINDROP (y=40, deep sky) ===============
const DO=[0,40,0];
const micro=new THREE.Group();micro.position.set(...DO);scene.add(micro);
const bigDropMat=new THREE.MeshPhysicalMaterial({color:'#93c5fd',roughness:.04,metalness:0,transparent:true,opacity:.36,clearcoat:1,side:THREE.DoubleSide,depthWrite:false,emissive:'#1e3a8a',emissiveIntensity:.15});
const bigDrop=mesh(new THREE.SphereGeometry(1,64,48),bigDropMat,micro);bigDrop.castShadow=false;
const rimMat=B('#dbeafe',{transparent:true,opacity:.7});const rim=mesh(new THREE.TorusGeometry(1,.008,8,120),rimMat,micro);rim.castShadow=false;
const NMIST=160;const mist=particles(NMIST,.06,'#bfdbfe',micro);mist.userData.mat.opacity=.75;
anchor('mist',micro,[-2.9,1.4,-1]);
const DRN=COLS.map((c,i)=>1.31+i*.012);const bD=.84;const P1=V2(-Math.sqrt(1-bD*bD),bD),dD=V2(1,0);
const dPaths=DRN.map(n=>{const d1=refr(dD,P1.clone(),1/n);const P2=P1.clone().addScaledVector(d1,-2*P1.dot(d1));const d2=refl(d1,P2.clone());const P3=P2.clone().addScaledVector(d2,-2*P2.dot(d2));const d3=refr(d2,P3.clone().negate(),n);return {P2,P3,d3};});
const dInB=beamMesh('#fffbe6',.03,micro,.95);const dIns=COLS.map(c=>beamMesh(c,.012,micro,.9)),dBacks=COLS.map(c=>beamMesh(c,.012,micro,.9)),dOuts=COLS.map(c=>beamMesh(c,.022,micro,.95));
const backGlow=mesh(new THREE.SphereGeometry(.07,16,12),B('#ffffff',{transparent:true,opacity:0}),micro,to3(dPaths[3].P2).toArray());
anchor('dropIn',micro,[-2.0,bD,0]);anchors.dropBack=backGlow;anchor('dropOut',micro,to3(dPaths[3].P3.clone().addScaledVector(dPaths[3].d3,1.3)).toArray());

// ---------------- reset / shots ----------------
function reset(){world.visible=true;lab.visible=false;pr.visible=false;micro.visible=false;bg(SKY);hemi.intensity=1.1;sun.intensity=1.6;fill.intensity=.6;
 bowShow(bow,1);bowShow(bow2,0);ground.visible=true;ground2.visible=false;redDrop.visible=false;violDrop.visible=false;[...rayIn,rayRed,rayViol].forEach(m=>m.visible=false);
 kid.visible=true;kid.position.set(0,0,0);kid.rotation.set(0,Math.PI,0);kid.scale.setScalar(1);adult.visible=false;gardenG.visible=true;spray.visible=false;bowShow(miniBow,0);
 rainIM.visible=false;halo.scale.setScalar(1);cloudG.visible=true;hills.forEach(h=>h.visible=true);}
function common(t){spikes.rotation.z=t*.15;halo.scale.setScalar(1+.05*Math.sin(t*2));}
function kidPose(t,o){kid.userData.pose(t,o);kid.userData.arm2.rotation.set(0,0,-.2);}

const SH={};
SH.intro=(t,d,c)=>{common(t);drizzle(t,.35*(1-ss(d*.3,d*.8,t)));bowShow(bow,ss(.5,d*.45,t));kidPose(t,{happy:1,reach:ss(d*.5,d*.6,t)*.9});
 camPath(t,[[0,[0,2.2,9.5],[0,3.2,-8]],[d*.6,[1.5,1.4,5.0],[0,2.8,-8]],[d,[2.2,1.2,3.6],[-.2,2.6,-8]]]);
 titleOverlay(t,d,'इंद्रधनुष कैसे बनता है?','3D में देखो धूप के छुपे हुए रंग');};
SH.light=(t,d,c)=>{world.visible=false;lab.visible=true;bg('#bfdbfe');const b0=cueT(c,'beam',d*.05),h0=cueT(c,'hidden',d*.12),k0=cueT(c,'disk',d*.45),s0=cueT(c,'slow',d*.55),f0=cueT(c,'fast',d*.72),w0=cueT(c,'white',d*.85);
 const g=ss(0,b0+1.2,t);setBeam(outerBeam,SA0,SA1,g);const sh=ss(h0,h0+1.2,t);outerBeam.material.opacity=.6-.42*sh;strands.forEach((m,i)=>{const o=m.userData.o.clone().multiplyScalar(sh*(1+.15*Math.sin(t*2+i)));setBeam(m,SA0.clone().add(o),SA1.clone().add(o),g*ss(h0-.3,h0+.3,t));});spotA.visible=g>.98;
 const rev=tt=>.25+(tt>s0?.35:0)+12*ss(f0,f0+2.5,tt);disk.rotation.z=-integ(rev,t);blurMat.opacity=.93*ss(f0+1,f0+2.8,t);
 camPath(t,[[0,[-3.7,1.6,3.4],[-4.0,1.5,0]],[h0+.2,[-3.6,1.6,1.25],[-3.95,1.55,.1]],[k0-.6,[-3.6,1.6,1.25],[-3.95,1.55,.1]],[k0+.8,[-2.25,1.25,1.55],[-2.2,1.2,0]],[f0,[-2.25,1.25,1.5],[-2.2,1.2,0]],[d,[-2.22,1.24,1.25],[-2.2,1.2,0]]].map(k=>[k[0],off(k[1],LO),off(k[2],LO)]));};
SH.bend=(t,d,c)=>{world.visible=false;lab.visible=true;bg('#bfdbfe');const s0=cueT(c,'straight',d*.08),e0=cueT(c,'enter',d*.3),w0=cueT(c,'word',d*.45),g0=cueT(c,'glass',d*.6),b0=cueT(c,'broken',d*.75);
 setBeam(rayA,S2,E2,ss(.3,s0+.8,t));setBeam(rayW,E2,W2,ss(e0-.4,e0+.5,t));spotW.visible=t>e0+.5;setBeam(rayG,E2,G2,ss(e0+1.2,e0+2.2,t)*(1-ss(g0-.5,g0,t)));rayG.material.opacity=.4;
 camPath(t,[[0,[-.45,1.15,2.3],[-.45,1.05,0]],[e0+.5,[-.4,1.1,1.7],[-.4,1.0,0]],[g0-.4,[-.3,1.12,1.75],[-.35,1.0,0]],[g0+.8,[.88,1.05,1.05],[.85,1.0,0]],[b0,[.88,1.05,1.0],[.85,1.0,0]],[d,[.86,1.06,.8],[.84,1.04,0]]].map(k=>[k[0],off(k[1],LO),off(k[2],LO)]));};
SH.prism=(t,d,c)=>{world.visible=false;pr.visible=true;bg('#1e3a8a');hemi.intensity=.9;const p0=cueT(c,'prism',d*.05),e0=cueT(c,'enter',d*.15),a0=cueT(c,'each',d*.25),r0=cueT(c,'red',d*.33),v0=cueT(c,'violet',d*.42),ra=cueT(c,'race',d*.52),sp=cueT(c,'spread',d*.75),sc=cueT(c,'screen',d*.85);
 const P3=(p)=>to3(p);setBeam(prIn,P3(PS),P3(PM),ss(e0-1.2,e0,t));const gIn=ss(e0,e0+.6,t);
 prPaths.forEach((p,i)=>{const sp2=ss(a0,a0+1.6,t);const P2=p.P2;setBeam(prOut[i],P3(P2),P3(p.end),sp2);
  const hi=(i===0&&t>r0&&t<v0)||(i===6&&t>v0&&t<ra);prOut[i].material.opacity=hi?1:.85;prOut[i].scale.x=prOut[i].scale.z=hi?1.6:1;
  prSpots[i].material.opacity=ss(a0+1.4,a0+1.8,t)*(t>sc?1:.75);
  const rr=racers[i];const u=((t-ra)*.35)%1;rr.visible=t>ra&&t<sp+1.5;if(rr.visible)rr.position.copy(P3(P2.clone().lerp(p.end,u)));});
 setBeam(prInside,P3(PM),P3(prPaths[3].P2),gIn);
 const SPC=[SX,SY,0];
 camPath(t,[[0,[-.6,1.5,4.6],[-.2,1.4,0]],[p0+1,[.2,1.75,2.2],[0,1.45,0]],[a0,[.4,1.6,3.2],[.5,1.3,0]],[ra,[.5,1.5,3.4],[.6,1.25,0]],[sc-.4,[.6,1.5,3.4],[.7,1.2,0]],[sc+.8,[1.2,1.1,1.6],off(SPC,[-.15,0,0])],[d,[1.3,1.05,1.4],off(SPC,[-.1,0,0])]].map(k=>[k[0],off(k[1],PO),off(k[2],PO)]));};
SH.drop=(t,d,c)=>{world.visible=false;micro.visible=true;bg('#264b8f');hemi.intensity=1;const m0=cueT(c,'many',d*.05),p0=cueT(c,'prism',d*.2),e0=cueT(c,'enter',d*.35),b0=cueT(c,'back',d*.55),x0=cueT(c,'exit',d*.72),s0=cueT(c,'colors',d*.85);
 const near=ss(p0-.5,p0+2,t);bigDrop.scale.setScalar(1);bigDropMat.opacity=.3;
 for(let i=0;i<NMIST;i++){const r=1.6+rnd(i,81)*7,a=rnd(i,82)*Math.PI*2;setP(mist,i,Math.cos(a)*r+Math.sin(t*.4+i)*.1,(rnd(i,83)-.5)*7+Math.sin(t*.5+i*2)*.08,-1-rnd(i,84)*6,.6+rnd(i,85)*1.4);}mist.instanceMatrix.needsUpdate=true;
 const P=p=>to3(p);setBeam(dInB,V(-4.2,bD,0),P(P1),ss(e0-1.2,e0,t));
 dPaths.forEach((p,i)=>{setBeam(dIns[i],P(P1),P(p.P2),ss(e0,e0+.9,t));setBeam(dBacks[i],P(p.P2),P(p.P3),ss(b0,b0+.9,t));setBeam(dOuts[i],P(p.P3),P(p.P3.clone().addScaledVector(p.d3,2.4)),ss(x0,x0+1.2,t));});
 backGlow.material.opacity=ss(b0,b0+.3,t)*(1-ss(b0+1.5,b0+2.2,t))*(.7+.3*Math.sin(t*10));
 camPath(t,[[0,[0,0,14],[0,0,0]],[m0+1.5,[-.5,.3,11],[0,0,0]],[p0-.3,[-.5,.3,11],[0,0,0]],[p0+1.8,[-.6,-.1,4.8],[-.5,-.05,0]],[x0,[-.6,-.1,4.8],[-.5,-.05,0]],[x0+1.6,[-1.0,-.4,5.6],[-1.0,-.4,0]],[d,[-1.0,-.4,5.4],[-1.0,-.4,0]]].map(k=>[k[0],off(k[1],DO),off(k[2],DO)]));};
SH.geom=(t,d,c)=>{common(t);const s0=cueT(c,'sun',d*.1),r0=cueT(c,'rain',d*.18),l0=cueT(c,'low',d*.3),rd=cueT(c,'red',d*.45),vd=cueT(c,'violet',d*.55),ci=cueT(c,'circle',d*.68),gr=cueT(c,'ground',d*.8),bw=cueT(c,'bow',d*.88);
 drizzle(t,.5*ss(r0-.5,r0+.5,t));kidPose(t,{happy:1});
 const gb=ss(l0+1,rd,t);bowShow(bow,gb,ss(ci,ci+1.6,t)*(1-ss(gr,gr+.8,t)));
 const ghost=t>ci-.3&&t<gr+.6;ground.visible=!ghost;ground2.visible=ghost;hills.forEach(h=>h.visible=!ghost);
 redDrop.visible=violDrop.visible=t>rd-1;const R=V(0,1,0);
 setBeam(rayIn[0],sunP,redD,ss(rd-1,rd,t));setBeam(rayRed,redD,EYE,ss(rd,rd+1,t));setBeam(rayIn[1],sunP,violD,ss(vd-1,vd,t));setBeam(rayViol,violD,EYE,ss(vd,vd+1,t));
 if(t>ci){[rayIn[0],rayIn[1],rayRed,rayViol].forEach(m=>m.material.opacity=.9*(1-ss(ci,ci+1,t)));}else [rayIn[0],rayIn[1]].forEach(m=>m.material.opacity=.85);
 camPath(t,[[0,[15,6.5,13],[0,2.6,1.5]],[l0+1,[16,7,14],[0,2.4,1.5]],[ci-.5,[16,7,14],[0,2.4,1.5]],[ci+1.2,[8,5.5,9],[0,-.5,-6]],[gr+.4,[8,5.5,9],[0,-.5,-6]],[gr+1.8,[2.2,1.6,5.2],[0,2.4,-8]],[d,[2.0,1.5,4.8],[0,2.5,-8]]]);};
SH.order=(t,d,c)=>{common(t);const ks=['red','orange','yellow','green','blue','indigo','violet'].map((k,i)=>cueT(c,k,d*(.12+i*.05)));const tr=cueT(c,'trick',d*.55),sc2=cueT(c,'second',d*.85);
 let hi=-1;ks.forEach((k,i)=>{if(t>=k)hi=i;});if(t>=tr+.5)hi=6-Math.floor(Math.min(6.99,Math.max(0,(t-tr-.5)/((sc2-tr-1)/7))));if(t>=sc2-.3||t<ks[0])hi=-1;
 bowShow(bow,1,0,1,hi);bowShow(bow2,1,0,ss(sc2,sc2+1.5,t));kidPose(t,{happy:1,reach:t>sc2?.9:0});
 camPath(t,[[0,[1.4,1.6,4.2],[0,3.0,-8]],[ks[0],[.6,2.6,1.0],[-.8,4.0,-8]],[ks[6],[.2,2.2,1.4],[-1.3,3.4,-8]],[tr+.5,[1.0,1.8,3.0],[0,2.6,-8]],[sc2,[1.0,1.8,3.0],[0,2.6,-8]],[sc2+1.5,[1.6,1.6,5.2],[0,3.2,-8]],[d,[1.6,1.6,5.4],[0,3.3,-8]]]);};
SH.hose=(t,d,c)=>{common(t);const a0=cueT(c,'adult',d*.1),s0=cueT(c,'sun',d*.2),f0=cueT(c,'spray',d*.35),r0=cueT(c,'rainbow',d*.5),p0=cueT(c,'plants',d*.65),x0=cueT(c,'dont',d*.82);
 bowShow(bow,0);cloudG.visible=false;adult.visible=true;adult.position.set(4.6,0,.75);adult.rotation.set(0,Math.PI+.15,0);adult.userData.pose(t,{happy:.9});adult.userData.arm.rotation.set(-1.3,0,0);adult.userData.arm2.rotation.set(0,0,-.2);
 kid.position.set(5.5,0,.6);kid.rotation.set(0,Math.PI+.35,0);kidPose(t,{happy:1});if(t>r0)kid.userData.arm.rotation.set(-1.9,0,0);
 sprayShow(t,ss(f0-.3,f0+.5,t));bowShow(miniBow,ss(r0-.3,r0+.8,t),0,1);
 camPath(t,[[0,[6.0,2.4,5.4],[4.6,.9,-.3]],[s0,[5.0,2.0,5.0],[4.6,.9,-.5]],[f0,[2.0,1.5,3.0],[4.3,.85,-.9]],[r0+.6,[1.9,1.2,2.6],[4.3,.7,-1.1]],[p0,[1.9,1.2,2.6],[4.3,.7,-1.1]],[x0-.6,[2.0,1.25,2.7],[4.3,.7,-1.1]],[x0+1.2,[10.5,3,-3],[3,2.3,5]],[d,[10.6,3,-3.4],[3,2.4,5]]]);};
SH.recap=(t,d,c)=>{common(t);const s0=cueT(c,'seven',d*.1),b0=cueT(c,'bend',d*.25),dr=cueT(c,'drop',d*.38),sp=cueT(c,'sunback',d*.55),rd=cueT(c,'red',d*.7),vi=cueT(c,'violet',d*.78),sf=cueT(c,'safe',d*.88);
 drizzle(t,.3);kidPose(t,{happy:1});bowShow(bow,1,0,1,t>rd&&t<vi?0:(t>vi&&t<sf?6:-1));halo.scale.setScalar(1+.2*ss(s0,s0+.4,t)*(1-ss(b0,b0+.4,t))*Math.abs(Math.sin(t*3)));
 camPath(t,[[0,[16,7,14],[0,2.4,1.5]],[sp,[15.5,7,14],[0,2.4,1.5]],[sp+1.5,[1.6,1.7,4.8],[0,2.8,-8]],[sf-.5,[1.4,1.7,4.6],[0,2.8,-8]],[sf+1,[16,7,14],[0,2.4,1.5]],[d,[16,7,14.3],[0,2.4,1.5]]]);};
SH.outro=(t,d,c)=>{common(t);drizzle(t,.2);kid.rotation.set(0,.35,0);kidPose(t,{wave:t>cueT(c,'bye',d*.85)?1:0,happy:1});
 setCam([1.7+Math.sin(t*.1)*.4,1.05,3.3],[-.3,2.1,-8]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{common(1);bowShow(bow,1,0,1.5);kid.position.set(1.0,0,.6);kid.rotation.set(0,.45,0);kidPose(1,{happy:1});kid.userData.arm2.rotation.set(0,0,-2.4);setCam([1.9,1.05,3.2],[-.1,2.2,-8]);};
run(SH,reset);
