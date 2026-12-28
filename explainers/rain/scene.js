import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,run,outroOverlay,titleOverlay} from '../lib.js';

// ---------------- world: land (left, -x), sea (right, +x), mountain, river, house, sun ----------------
const world=new THREE.Group();scene.add(world);
const SKY='#9ad8fb';
const brown=M('#a16a3e',{roughness:.9}),grass=M('#6cc24a',{roughness:.9});
// land block (top y=.06, front face z=4 shows a cut-away of the soil)
const land=new THREE.Mesh(new THREE.BoxGeometry(6.5,1.06,8),[brown,brown,grass,brown,brown,brown]);land.position.set(-3.25,-.47,0);land.receiveShadow=true;world.add(land);
mesh(new THREE.BoxGeometry(.7,.1,8),M('#f4d58d',{roughness:.95}),world,[-.1,.02,0]).castShadow=false;
// soil layers on the cut face
mesh(new THREE.PlaneGeometry(6.5,.2),M('#6b4423',{roughness:1}),world,[-3.25,-.05,4.004]).castShadow=false;
const gwMat=M('#3b82f6',{emissive:'#60a5fa',emissiveIntensity:0,roughness:.4});
const gw=mesh(new THREE.PlaneGeometry(6.5,.2),gwMat,world,[-3.25,-.72,4.004]);gw.castShadow=false;anchor('ground',world,[-2.4,-.72,4.01]);
// sea: box + wavy surface
mesh(new THREE.BoxGeometry(8,.6,8),M('#0369a1',{roughness:.4}),world,[3.5,-.33,0]).castShadow=false;
mesh(new THREE.BoxGeometry(8,.38,8),M('#d6b16b',{roughness:.95}),world,[3.5,-.82,0]).castShadow=false;
const seaMat=M('#0ea5e9',{roughness:.4,metalness:0,emissive:'#fcd34d',emissiveIntensity:0});const SEA0=new THREE.Color('#0ea5e9'),SEA1=new THREE.Color('#2dd4f0');
function seaWarm(k){seaMat.color.copy(SEA0).lerp(SEA1,Math.min(1,k*1.7));seaMat.emissiveIntensity=k*.35;}
const seaGeo=new THREE.PlaneGeometry(8,8,40,40);const seaBase=seaGeo.attributes.position.array.slice();
const sea=mesh(seaGeo,seaMat,world,[3.5,0,0],[-Math.PI/2,0,0]);sea.castShadow=false;
anchor('sea',world,[2.6,.05,2.2]);anchor('riverMouth',world,[.75,.05,.75]);anchor('seaHot',world,[3.0,.06,1.2]);
function waves(t){const a=seaGeo.attributes.position.array;for(let i=0;i<a.length;i+=3){const x=seaBase[i],y=seaBase[i+1];a[i+2]=.014*Math.sin(x*3+t*1.6)+.011*Math.sin(y*2.3+t*1.1);}seaGeo.attributes.position.needsUpdate=true;seaGeo.computeVertexNormals();}
// mountains with snow caps
function mountain(x,z,r,h,col){const g=new THREE.Group();g.position.set(x,0,z);world.add(g);mesh(new THREE.ConeGeometry(r,h,9),M(col,{roughness:.9,flatShading:true}),g,[0,h/2,0]);
 const sh=h*.24,sr=r*(sh/h)*1.06;mesh(new THREE.ConeGeometry(sr,sh,9),M('#ffffff',{roughness:.6,flatShading:true}),g,[0,h-sh/2+.004,0]);return g;}
mountain(-4.6,-2,1.6,2.4,'#8d7a5b');mountain(-2.9,-2.9,1.2,1.7,'#7c8f5a');mountain(-6.0,-.6,1.0,1.5,'#7c8f5a');
anchor('snow',world,[-4.6,2.15,-1.85]);anchor('mountainA',world,[-4.2,1.2,-1.0]);
// hills + trees
for(const [x,z,s] of [[-1.8,-1.6,1],[-5.4,1.6,.8],[-3.6,2.4,.6]]){const h=mesh(new THREE.SphereGeometry(1,24,16),M('#58b03a',{roughness:.9}),world,[x,-.35*s,z]);h.scale.set(s*1.1,s*.6,s*.8);}
function tree(x,z,s){const g=new THREE.Group();g.position.set(x,.06,z);g.scale.setScalar(s);world.add(g);mesh(new THREE.CylinderGeometry(.07,.1,.7,10),M('#8b5a2b'),g,[0,.35,0]);
 for(const [dx,dy,dz,r] of [[0,.95,0,.38],[.22,.82,.05,.26],[-.2,.85,-.05,.27],[0,1.2,0,.25]])mesh(new THREE.SphereGeometry(r,16,12),M('#2f9e44',{roughness:.85}),g,[dx,dy,dz]);return g;}
const bigTree=tree(-1.0,1.0,1.15);anchor('tree',bigTree,[.15,1.05,.3]);
for(let i=0;i<10;i++)tree(-6+rnd(i,7)*4.6,-3.4+rnd(i,8)*1.6,.6+rnd(i,9)*.4);
tree(-5.6,3.0,.8);tree(-3.4,3.3,.7);
// river (flat ribbon) + mountain streams
function ribbon(curve,w,mat,parent,n=140){const pos=[],idx=[];for(let i=0;i<=n;i++){const u=i/n,p=curve.getPointAt(u),tg=curve.getTangentAt(u);const nx=-tg.z,nz=tg.x,l=Math.hypot(nx,nz)||1;
 pos.push(p.x+nx/l*w/2,p.y,p.z+nz/l*w/2,p.x-nx/l*w/2,p.y,p.z-nz/l*w/2);if(i<n){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,mat);m.receiveShadow=true;parent.add(m);return m;}
const riverMat=M('#38bdf8',{roughness:.2,emissive:'#0ea5e9',emissiveIntensity:.1,side:THREE.DoubleSide});
const riverC=new THREE.CatmullRomCurve3([V(-3.64,.075,-.72),V(-2.9,.075,-.2),V(-2.0,.075,.35),V(-1.1,.075,.0),V(-.4,.075,.5),V(.6,.04,.7)]);
ribbon(riverC,.32,riverMat,world);anchor('river',world,[-1.55,.08,.2]);
const MC=V(-4.6,0,-2);
function streamCurve(ang){const d=V(Math.sin(ang),0,Math.cos(ang));const pts=[];for(const y of [1.55,1.15,.75,.35,.06]){const r=1.6*(1-y/2.4)+.03;pts.push(MC.clone().addScaledVector(d,r).setY(y+.02));}pts.push(V(-3.64,.075,-.72));return new THREE.CatmullRomCurve3(pts);}
const streams=[streamCurve(.45),streamCurve(.85)];streams.forEach(c=>tube(c.points,.035,riverMat,world,false,60));
{const p=streams[1].getPointAt(.45);anchor('stream',world,[p.x,p.y,p.z]);}
// house with tap
const house=new THREE.Group();house.position.set(-2.6,.06,1.6);world.add(house);
mesh(new THREE.BoxGeometry(1.3,.9,1.0),M('#fde68a'),house,[0,.45,0]);
const roof=mesh(new THREE.ConeGeometry(1.08,.62,4),M('#dc2626',{roughness:.7}),house,[0,1.21,0],[0,Math.PI/4,0]);roof.scale.set(1,1,.82);
mesh(new THREE.BoxGeometry(.32,.56,.03),M('#92400e'),house,[.1,.28,.51]);
mesh(new THREE.BoxGeometry(.28,.24,.03),M('#bae6fd',{emissive:'#fef9c3',emissiveIntensity:.25}),house,[-.36,.55,.51]);
mesh(new THREE.BoxGeometry(.3,.03,.04),M('#ffffff'),house,[-.36,.55,.525]);
anchor('house',house,[0,1.25,.3]);
const tapG=new THREE.Group();tapG.position.set(.47,.38,.5);house.add(tapG);
const steel=M('#cbd5e1',{metalness:.8,roughness:.25});
mesh(new THREE.CylinderGeometry(.025,.025,.14,12),steel,tapG,[0,0,.07],[Math.PI/2,0,0]);mesh(new THREE.CylinderGeometry(.022,.022,.08,12),steel,tapG,[0,-.04,.14]);
const tapHandle=mesh(new THREE.BoxGeometry(.1,.018,.018),M('#ef4444'),tapG,[0,.04,.1]);
const tapWater=mesh(new THREE.CylinderGeometry(.012,.012,.26,8),B('#60a5fa',{transparent:true,opacity:.8}),tapG,[0,-.21,.14]);
const bucket=mesh(new THREE.CylinderGeometry(.09,.07,.14,16,1,true),M('#2563eb',{side:THREE.DoubleSide}),house,[.47,.07,.64]);
anchor('tap',tapG,[0,-.04,.14]);
// well near the cut face + its shaft drawn on the face
const well=new THREE.Group();well.position.set(-4.2,.06,3.55);world.add(well);
mesh(new THREE.CylinderGeometry(.24,.26,.22,20,1,true),M('#9ca3af',{side:THREE.DoubleSide,roughness:.95}),well,[0,.11,0]);
mesh(new THREE.TorusGeometry(.25,.035,8,24),M('#6b7280'),well,[0,.22,0],[Math.PI/2,0,0]);
mesh(new THREE.CircleGeometry(.23,20),M('#1d4ed8',{roughness:.2}),well,[0,.08,0],[-Math.PI/2,0,0]);
for(const s of [-1,1])mesh(new THREE.BoxGeometry(.04,.5,.04),M('#8b5a2b'),well,[.27*s,.4,0]);
mesh(new THREE.BoxGeometry(.6,.04,.04),M('#8b5a2b'),well,[0,.64,0]);
anchors.well=well;
mesh(new THREE.PlaneGeometry(.3,.74),M('#334155',{roughness:1}),world,[-4.2,-.33,4.006]).castShadow=false;
const shaftWater=mesh(new THREE.PlaneGeometry(.3,.12),gwMat,world,[-4.2,-.7,4.008]);shaftWater.castShadow=false;
// clothes line
const line=new THREE.Group();line.position.set(-.55,.06,2.7);world.add(line);
for(const s of [-1,1])mesh(new THREE.CylinderGeometry(.02,.02,.8,8),M('#8b5a2b'),line,[.42*s,.4,0]);
tube([[-.42,.76,0],[0,.72,0],[.42,.76,0]],.006,M('#f8fafc'),line,false,20);
const clothCols=['#ec4899','#facc15','#22c55e'],cloths=clothCols.map((c,i)=>{const m=mesh(new THREE.BoxGeometry(.2,.26,.01),M(c,{roughness:.9}),line,[-.25+i*.25,.6,0]);m.userData.c=new THREE.Color(c);return m;});
anchor('clothes',line,[0,.6,.02]);
// kid with umbrella + paper boat in a puddle
const kid=makeKid(world,'#f97316');kid.scale.setScalar(.5);
const umb=new THREE.Group();kid.add(umb);
mesh(new THREE.CylinderGeometry(.018,.018,1.15,8),M('#374151'),umb,[-.27,.95,0]);
const canopy=mesh(new THREE.ConeGeometry(.62,.28,8,1,true),M('#3b82f6',{side:THREE.DoubleSide,roughness:.5}),umb,[-.2,1.62,0]);
mesh(new THREE.SphereGeometry(.03,8,8),M('#facc15'),umb,[-.2,1.77,0]);
const puddle=mesh(new THREE.CircleGeometry(.38,28),M('#7dd3fc',{roughness:.1}),world,[-1.7,.065,3.35],[-Math.PI/2,0,0]);puddle.castShadow=false;
const boat=new THREE.Group();boat.position.set(-1.65,.08,3.35);world.add(boat);
mesh(new THREE.BoxGeometry(.2,.04,.08),M('#ffffff'),boat,[0,0,0]);mesh(new THREE.ConeGeometry(.06,.13,3),M('#fef3c7'),boat,[0,.08,0]);
// sun with rays
const sunG=new THREE.Group();sunG.position.set(4.6,4.3,-3);world.add(sunG);
mesh(new THREE.SphereGeometry(.55,32,24),B('#fde047'),sunG);
const halo=mesh(new THREE.SphereGeometry(.85,32,24),B('#fef08a',{transparent:true,opacity:.28,depthWrite:false}),sunG);
const spikes=new THREE.Group();sunG.add(spikes);for(let i=0;i<12;i++){const a=i/12*Math.PI*2;mesh(new THREE.ConeGeometry(.09,.32,8),B('#facc15'),spikes,[Math.cos(a)*.78,Math.sin(a)*.78,0],[0,0,a-Math.PI/2]);}
anchors.sunA=sunG;
const rayMat=B('#fde047',{transparent:true,opacity:0,depthWrite:false});const rays=[];
for(const [x,z] of [[1.6,-.8],[2.4,1.4],[3.2,0],[4.2,1.6],[5.2,-.4],[2.0,.4]]){const A=V(4.6,4.3,-3),Bv=V(x,.05,z);const d=Bv.clone().sub(A);const m=new THREE.Mesh(new THREE.CylinderGeometry(.03,.05,d.length(),8),rayMat);
 m.position.copy(A).add(Bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(V(0,1,0),d.clone().normalize());world.add(m);rays.push(m);}
anchor('rayMid',world,[3.9,2.15,-1.5]);
// little decoration clouds far back
function puffCloud(parent,n,w,seed){const g=new THREE.Group();parent.add(g);for(let i=0;i<n;i++){const x=(rnd(i,seed)-.5)*w;mesh(new THREE.SphereGeometry(.25+.2*rnd(i,seed+1)*(1-Math.abs(x)/w),16,12),M('#ffffff',{roughness:.95}),g,[x,rnd(i,seed+2)*.2,(rnd(i,seed+3)-.5)*.4]);}return g;}
const deco=[puffCloud(world,7,1.6,11),puffCloud(world,6,1.3,21)];deco[0].position.set(1.4,3.9,-3.8);deco[1].position.set(-5.2,3.6,-3.6);
// cold layer high up
const coldMat=B('#e0f2fe',{transparent:true,opacity:0,depthWrite:false});const NI=90;const ice=particles(NI,.022,'#ffffff',world);
function iceShow(t,k){ice.visible=k>0;if(!k)return;for(let i=0;i<NI;i++){setP(ice,i,-5+rnd(i,111)*11+Math.sin(t*.5+i)*.1,3.25+rnd(i,112)*.9+Math.sin(t*.7+i*2)*.05,-2.5+rnd(i,113)*5,k*(.6+.6*Math.abs(Math.sin(t*2+i))));}ice.instanceMatrix.needsUpdate=true;}const cold=mesh(new THREE.BoxGeometry(14,1.2,8),coldMat,world,[0,3.75,0]);cold.castShadow=false;
anchor('coldZone',world,[1.4,3.25,1.2]);
// main rain cloud
const cloud=new THREE.Group();world.add(cloud);const cloudMat=M('#ffffff',{roughness:.95});const puffs=[];
{const arr=[];for(let i=0;i<46;i++){const x=(rnd(i,31)-.5)*2.6,z=(rnd(i,32)-.5)*1.1;arr.push([Math.abs(x)*.8+Math.abs(z),x,rnd(i,33)*.42*(1-(x/1.45)**2),z,.3+.24*rnd(i,34)*(1-Math.abs(x)/1.6)]);}
 arr.sort((a,b)=>a[0]-b[0]);arr.forEach(([_,x,y,z,r])=>{const m=mesh(new THREE.SphereGeometry(r,18,14),cloudMat,cloud,[x,y,z]);m.userData.r=1;puffs.push(m);});}
anchor('cloud',cloud,[.3,.55,.45]);anchor('rainA',cloud,[.2,-1.5,.5]);
function setCloud(g,dark){puffs.forEach((p,i)=>{const s=ss(i/puffs.length-.05,i/puffs.length+.12,g);p.scale.setScalar(s);p.visible=s>.01;});cloud.visible=g>.01;
 cloudMat.color.set('#ffffff').lerp(new THREE.Color('#6b7a90'),dark);}
// rain streaks
const NR=420;const rainMat=B('#3b82f6',{transparent:true,opacity:.75,depthWrite:false});const rainIM=new THREE.InstancedMesh(new THREE.CylinderGeometry(.008,.008,.16,5),rainMat,NR);rainIM.frustumCulled=false;world.add(rainIM);
const _o=new THREE.Object3D();
function rain(t,amt,cx,cz,top,w=2.4,dpt=1.4){rainIM.visible=amt>0;if(!amt)return;for(let i=0;i<NR;i++){const on=rnd(i,41)<amt;const ph=(rnd(i,42)+t*1.5)%1;
 _o.position.set(cx+(rnd(i,43)-.5)*w,top-(top-.07)*ph,cz+(rnd(i,44)-.5)*dpt);_o.scale.setScalar(on?1:0);_o.updateMatrix();rainIM.setMatrixAt(i,_o.matrix);}rainIM.instanceMatrix.needsUpdate=true;}
// vapour (instanced dots, coloured warm -> cold by height)
const NV=320;const vap=particles(NV,.034,'#ffffff',world);vap.userData.mat.opacity=.9;const cW=new THREE.Color('#fff7ed'),cC=new THREE.Color('#93c5fd'),_c=new THREE.Color();
for(let i=0;i<NV;i++)vap.setColorAt(i,cW);
anchor('vapour',world,[2.6,1.3,.6]);anchor('vapLow',world,[3.2,.9,1.0]);anchor('vapHigh',world,[2.0,2.75,.6]);
function vapour(t,o){const {sea=0,cl=0,tr=0,tx=null,top=3.1,speed=.12}=o;vap.visible=sea+cl+tr>0;if(!vap.visible)return;
 for(let i=0;i<NV;i++){let x,y,z,s,age,x0,z0;
  if(i<240){x0=.8+rnd(i,1)*4.4;z0=-2.2+rnd(i,2)*4.6;age=(rnd(i,3)+t*speed)%1;y=.05+top*(1-(1-age)**2);const dr=tx===null?0:age*age;x=x0+((tx??x0)-x0)*dr;z=z0*(1-.6*dr)+Math.sin(t*1.5+i)*.05;s=rnd(i,4)<sea?1:0;}
  else if(i<280){x0=-.8+rnd(i,1)*.5;z0=2.7;age=(rnd(i,3)+t*.25)%1;y=.6+1.6*age;x=x0+Math.sin(t*2+i)*.05*age;z=z0+(rnd(i,2)-.5)*.1;s=rnd(i,4)<cl?1:0;}
  else{const a=rnd(i,1)*Math.PI*2;age=(rnd(i,3)+t*.22)%1;x=-1.0+Math.cos(a)*.38*1.15;z=1.0+Math.sin(a)*.38*1.15;y=1.15+1.6*age;x+=Math.sin(t*2+i)*.05*age;s=rnd(i,4)<tr?1:0;}
  s*=ss(0,.08,age)*(1-ss(.85,1,age));setP(vap,i,x,y,z,s);_c.copy(cW).lerp(cC,Math.min(1,(y-.1)/2.6));vap.setColorAt(i,_c);}
 vap.instanceMatrix.needsUpdate=true;vap.instanceColor.needsUpdate=true;}
// water flowing in river + streams, seeping into the ground
const NF=110;const flowP=particles(NF,.03,'#f0f9ff',world);
function flow(t,amt){flowP.visible=amt>0;if(!amt)return;for(let i=0;i<NF;i++){const c=i<70?riverC:streams[i%2];const u=(rnd(i,51)+t*(i<70?.09:.2))%1;const p=c.getPointAt(u);
 setP(flowP,i,p.x+(rnd(i,52)-.5)*(i<70?.18:.03),p.y+.02,p.z+(rnd(i,53)-.5)*(i<70?.18:.03),rnd(i,54)<amt?1:0);}flowP.instanceMatrix.needsUpdate=true;}
const NS=50;const seepP=particles(NS,.03,'#3b82f6',world);
function seep(t,amt){seepP.visible=amt>0;if(!amt)return;for(let i=0;i<NS;i++){const ph=(rnd(i,61)+t*.35)%1;setP(seepP,i,-6+rnd(i,62)*5.6,.0-.68*ph,4.012,rnd(i,63)<amt?1:0);}seepP.instanceMatrix.needsUpdate=true;}
// water-cycle loop arrow
const LZ=2.7;const loopC=new THREE.CatmullRomCurve3([[2.6,.25],[3.05,1.4],[2.5,2.8],[.8,3.5],[-.9,3.5],[-2.2,2.8],[-2.6,1.4],[-1.9,.45],[-.4,.3],[1.1,.2]].map(([x,y])=>V(x,y,LZ)),true);
const loopMat=M('#f97316',{emissive:'#f97316',emissiveIntensity:.6,roughness:.4});
const loopGeo=new THREE.TubeGeometry(loopC,200,.04,10,true);const loop=new THREE.Mesh(loopGeo,loopMat);world.add(loop);const loopN=loopGeo.index.count;
const heads=[.1,.35,.6,.85].map(u=>{const h=mesh(new THREE.ConeGeometry(.1,.24,16),loopMat,world);const p=loopC.getPointAt(u),tg=loopC.getTangentAt(u);h.position.copy(p);h.quaternion.setFromUnitVectors(V(0,1,0),tg);h.userData.u=u;return h;});
const bead=mesh(new THREE.SphereGeometry(.09,16,12),B('#fef08a'),world);
{const p=loopC.getPointAt(.4);anchor('cycleTop',world,[p.x,p.y,p.z]);}
function loopShow(u,t){loop.visible=u>0;loopGeo.setDrawRange(0,Math.floor(loopN*Math.min(1,u)/3)*3);heads.forEach(h=>{h.visible=u>h.userData.u+.02;});bead.visible=u>=1;if(u>=1)bead.position.copy(loopC.getPointAt((t*.08)%1));}
// gentle lightning far behind the mountains
const bolt=tube([[-3.6,3.4,-3.6],[-3.85,2.85,-3.6],[-3.45,2.45,-3.6],[-3.75,1.8,-3.6]],.03,B('#fef08a'),world,false,40);

// ---------------- micro view: inside the cloud (placed high up, only sky behind) ----------------
const micro=new THREE.Group();micro.position.set(0,30,0);scene.add(micro);
for(let i=0;i<7;i++)mesh(new THREE.SphereGeometry(.9+rnd(i,71)*.7,20,16),B('#ffffff',{transparent:true,opacity:.35,depthWrite:false}),micro,[(rnd(i,72)-.5)*5,(rnd(i,73)-.5)*2.4,-2.5-rnd(i,74)]);
const dropMat=new THREE.MeshPhysicalMaterial({color:'#60a5fa',roughness:.08,metalness:0,transparent:true,opacity:.82,clearcoat:1});
const DP=[[-.85,.35,0],[0,-.2,.2],[.85,.38,-.1],[-.45,-.6,-.15],[.6,-.58,.1]];
const dust=DP.map((p,i)=>{const m=mesh(new THREE.IcosahedronGeometry(.045,0),M('#8b5a2b',{flatShading:true}),micro,p);m.rotation.set(i,i*2,0);return m;});
const cdrops=DP.map(p=>mesh(new THREE.SphereGeometry(1,24,18),dropMat,micro,p));
anchors.dust=dust[0];anchors.drops=cdrops[1];
const NMV=60;const mvap=particles(NMV,.018,'#e0f2fe',micro);
const CL=[[-.8,.15,0],[.1,-.15,.2],[.85,.25,-.1]];const mdrops=[];
CL.forEach((c,ci)=>{for(let k=0;k<5;k++){const a=rnd(ci*5+k,81)*Math.PI*2,r=k?.45+rnd(ci*5+k,82)*.3:0;const m=mesh(new THREE.SphereGeometry(.07,22,16),dropMat,micro,[c[0]+Math.cos(a)*r,c[1]+Math.sin(a)*r*.8,c[2]]);m.userData={c,ci,k,sx:c[0]+Math.cos(a)*r,sy:c[1]+Math.sin(a)*r*.8};mdrops.push(m);}});
anchors.microDrop=mdrops[3];anchor('mergeA',micro,CL[0]);const bigA=anchor('bigDrop',micro,CL[1]);

// ---------------- cold glass on a table (comparison) ----------------
const glassG=new THREE.Group();glassG.position.set(20,0,0);scene.add(glassG);
mesh(new THREE.BoxGeometry(2.4,.06,1.4),M('#c08552',{roughness:.6}),glassG,[0,.72,0]);
mesh(new THREE.PlaneGeometry(4,3),M('#fde7c4'),glassG,[0,1.5,-.7]).castShadow=false;
mesh(new THREE.PlaneGeometry(4,.12),M('#93c5fd'),glassG,[0,1.05,-.69]).castShadow=false;
const glassMat=new THREE.MeshPhysicalMaterial({color:'#e0f2fe',roughness:.05,metalness:0,transparent:true,opacity:.3,side:THREE.DoubleSide});
mesh(new THREE.CylinderGeometry(.17,.15,.48,40,1,true),glassMat,glassG,[0,.99,0]);mesh(new THREE.CylinderGeometry(.15,.15,.02,40),glassMat,glassG,[0,.76,0]);
mesh(new THREE.CylinderGeometry(.16,.145,.36,40),M('#7dd3fc',{transparent:true,opacity:.55,roughness:.1}),glassG,[0,.95,0]);
for(const [x,z,r] of [[-.06,.02,.3],[.06,-.04,.8],[0,.07,1.3]])mesh(new THREE.BoxGeometry(.08,.07,.08),M('#f0f9ff',{transparent:true,opacity:.8,roughness:.1}),glassG,[x,1.12,z],[r,r*.7,0]);
const gdrops=[];for(let i=0;i<90;i++){const a=(rnd(i,91)-.5)*2.6,y=.8+rnd(i,92)*.42;const r=.17-(y-.75)*.02/.48+.005;
 const m=mesh(new THREE.SphereGeometry(.009+.009*rnd(i,93),10,8),new THREE.MeshPhysicalMaterial({color:'#eff6ff',roughness:.05,transparent:true,opacity:.92,clearcoat:1,emissive:'#bfdbfe',emissiveIntensity:.35}),glassG,[Math.sin(a)*r,y,Math.cos(a)*r]);m.scale.y=1.3;gdrops.push(m);}
anchors.glass=new THREE.Object3D();anchors.glass.position.set(-.17,1.05,0);glassG.add(anchors.glass);anchors.glassDrop=gdrops.reduce((b,m)=>m.position.z>b.position.z&&m.position.x>.04?m:b,gdrops[0]);
const NG=40;const gvap=particles(NG,.006,'#ffffff',glassG);gvap.userData.mat.opacity=.7;

// ---------------- reset / shots ----------------
function reset(){world.visible=true;micro.visible=false;glassG.visible=false;bg(SKY);hemi.intensity=1.1;sun.intensity=1.6;fill.intensity=.6;
 cloud.position.set(-1.2,3.1,0);setCloud(0,0);rainIM.visible=false;vap.visible=false;flowP.visible=false;seepP.visible=false;rayMat.opacity=0;rays.forEach(r=>r.visible=true);seaWarm(0);ice.visible=false;
 coldMat.opacity=0;cold.visible=false;loopShow(0,0);bolt.visible=false;kid.visible=false;umb.visible=true;tapWater.visible=true;tapHandle.rotation.set(0,0,0);gwMat.emissiveIntensity=0;
 riverMat.emissiveIntensity=.1;deco.forEach(d=>d.visible=true);cloths.forEach(m=>m.material.color.copy(m.userData.c));halo.scale.setScalar(1);}
function common(t){waves(t);spikes.rotation.z=t*.15;halo.scale.setScalar(1+.05*Math.sin(t*2));}
function dim(k){hemi.intensity=1.1-.35*k;sun.intensity=1.6-.9*k;bg(new THREE.Color(SKY).lerp(new THREE.Color('#8aa1b8'),k));}
function kidAt(x,z,ry,t,o){kid.visible=true;kid.position.set(x,.06,z);kid.rotation.set(0,ry,0);kid.userData.pose(t,o);kid.userData.arm2.rotation.set(0,0,-.25);}

const SH={};
SH.intro=(t,d,c)=>{common(t);setCloud(1,.45);dim(.35);rain(t,.55,-1.4,.6,2.85,3.2,2.4);vapour(t,{sea:.35,tx:-1.2});kidAt(-1.25,3.15,.35,t,{happy:1});boat.rotation.y=t*.3;boat.position.y=.08+.01*Math.sin(t*3);
 camPath(t,[[0,[4.5,3.0,9.5],[-.6,1.4,0]],[d*.55,[1.6,1.8,7.2],[-1.0,1.3,1.6]],[d,[.3,1.2,5.6],[-1.3,.95,2.6]]]);
 titleOverlay(t,d,'बारिश कैसे होती है?','3D में देखो पानी का लंबा सफ़र');};
SH.sun=(t,d,c)=>{common(t);const l0=cueT(c,'look',d*.3),r0=cueT(c,'rays',d*.42),w0=cueT(c,'warm',d*.6);
 rayMat.opacity=.42*ss(r0,r0+.8,t)*(.8+.2*Math.sin(t*4));seaWarm(.38*ss(w0,w0+3,t)*(.85+.15*Math.sin(t*2)));
 camPath(t,[[0,[.3,2.6,7.6],[0,.4,0]],[l0-.5,[.6,2.4,7.4],[.2,.5,0]],[l0+1.2,[6.6,1.9,6.2],[3.4,2.1,-1.2]],[w0,[6.6,1.9,6.2],[3.4,2.1,-1.2]],[w0+2,[3.6,1.0,4.6],[3.0,.2,.6]],[d,[3.2,.9,4.2],[3.0,.2,.6]]]);};
SH.evap=(t,d,c)=>{common(t);const r0=cueT(c,'rise',d*.15),c0=cueT(c,'clothes',d*.65),l0=cueT(c,'leaves',d*.85);
 rayMat.opacity=.3;seaWarm(.3);vapour(t,{sea:ss(r0-1,r0+3,t),cl:t>c0-1?1:0,tr:t>l0-1.5?1:0});
 cloths.forEach(m=>m.material.color.copy(m.userData.c).multiplyScalar(.55+.45*ss(c0,c0+4,t)));
 camPath(t,[[0,[3.6,.45,4.0],[3.0,.15,.8]],[r0+2,[4.8,1.1,5.0],[2.8,1.0,0]],[c0-.3,[4.8,1.1,5.0],[2.8,1.0,0]],[c0+1,[-.2,1.0,4.6],[-.6,.8,2.6]],[l0,[-.2,1.0,4.6],[-.6,.8,2.6]],[l0+1.2,[.6,1.7,4.3],[-1.0,1.5,1.0]],[d,[.7,1.8,4.2],[-1.0,1.6,1.0]]]);};
SH.rise=(t,d,c)=>{common(t);const c0=cueT(c,'cold',d*.35),s0=cueT(c,'snow',d*.55),w0=cueT(c,'slow',d*.75);
 rayMat.opacity=.25;seaWarm(.3);vapour(t,{sea:1,cl:.6,tr:.6,top:3.2});cold.visible=t>=c0;coldMat.opacity=.3*ss(c0,c0+1,t);iceShow(t,ss(c0,c0+1,t));
 camPath(t,[[0,[2.6,1.4,8.2],[2.0,1.6,0]],[c0,[2.2,2.0,8.4],[1.4,2.3,0]],[s0-.2,[2.2,2.0,8.4],[1.4,2.3,0]],[s0+1.2,[-2.6,2.7,1.6],[-4.6,2.0,-1.9]],[w0,[-2.6,2.7,1.6],[-4.6,2.0,-1.9]],[w0+1.5,[3.4,2.6,4.6],[2.0,2.6,0]],[d,[3.3,2.7,4.5],[2.0,2.7,0]]]);};
SH.cloud=(t,d,c)=>{const ds=cueT(c,'dust',d*.1),dr=cueT(c,'drops',d*.2),cl=cueT(c,'cloud',d*.35),gl=cueT(c,'glass',d*.55),gd=cueT(c,'gdrops',d*.68);
 if(t<cl){world.visible=false;micro.visible=true;bg('#cfe6fb');const u=ss(ds+.8,dr+1.2,t);
  dust.forEach((m,i)=>{m.scale.setScalar(ss(ds-.2,ds+.4,t)*(1-.5*u));m.rotation.y=t*.5+i;});
  cdrops.forEach((m,i)=>{m.visible=u>0;m.scale.setScalar(.01+.12*u);m.position.y=DP[i][1]+Math.sin(t*1.2+i)*.03;});
  mdrops.forEach(m=>m.visible=false);
  for(let i=0;i<NMV;i++){const k=i%5,p=DP[k];const a=rnd(i,101)*Math.PI*2+t*.6,b=rnd(i,102)*Math.PI;const r0=.35+.35*rnd(i,103);const r=r0*(1-u)+.02;
   setP(mvap,i,p[0]+Math.cos(a)*Math.sin(b)*r+Math.sin(t+i)*.02,p[1]+Math.cos(b)*r*.8,p[2]+Math.sin(a)*Math.sin(b)*r,u>.97?0:1);}mvap.instanceMatrix.needsUpdate=true;mvap.visible=true;
  setCam([Math.sin(t*.2)*.15,30.05,2.5],[0,29.95,0]);return;}
 if(t<gl){common(t);seaWarm(.25);rayMat.opacity=.15;const g=.12+.88*ss(cl-.3,cl+3.2,t);setCloud(g,0);vapour(t,{sea:1,tx:-1.2,top:3.0});
  camPath(t,[[cl,[1.4,2.0,6.4],[-1.0,2.6,0]],[gl,[.9,2.4,5.6],[-1.2,2.9,0]]]);return;}
 world.visible=false;glassG.visible=true;bg('#fde7c4');hemi.intensity=1.15;
 gdrops.forEach((m,i)=>{const s=ss(gd+rnd(i,94)*2.8,gd+rnd(i,94)*2.8+.5,t);m.visible=s>.01;m.scale.set(s,s*1.3,s);});
 for(let i=0;i<NG;i++){const a=(rnd(i,95)-.5)*2.4,y=.82+rnd(i,96)*.4;const ph=(rnd(i,97)+(t-gl)*.35)%1;const r=.17+.5*(1-ph);setP(gvap,i,Math.sin(a)*r,y,Math.cos(a)*r,t>gl+.5?ss(0,.15,ph)*(1-ss(.85,1,ph)):0);}gvap.instanceMatrix.needsUpdate=true;
 camPath(t,[[gl,[.45,1.12,1.25].map((v,i)=>v+[20,0,0][i]),[20,.97,0]],[d,[-.05,1.04,.95].map((v,i)=>v+[20,0,0][i]),[20,.97,0]]]);};
SH.drops=(t,d,c)=>{const j0=cueT(c,'join',d*.15),h0=cueT(c,'heavy',d*.55),f0=cueT(c,'fall',d*.68),k0=cueT(c,'dark',d*.78),r0=cueT(c,'rain',d*.9);
 if(t<f0){world.visible=false;micro.visible=true;bg('#cfe6fb');dust.forEach(m=>m.visible=false);cdrops.forEach(m=>m.visible=false);mvap.visible=false;
  const m=ss(j0,h0-.3,t);const fall=t>h0+.4?(t-h0-.4)**2*.09:0;
  mdrops.forEach(o=>{const {c:cc,ci,k,sx,sy}=o.userData;const wob=Math.sin(t*1.3+ci*2+k)*.04;
   if(k===0){const merged=[1,2,3,4].reduce((n,q)=>n+ss(q/4-.12,q/4,m),0);o.scale.setScalar(Math.cbrt(1+merged));o.scale.y*=.94;o.position.set(cc[0]+wob,cc[1]+Math.cos(t+ci)*.03-fall*(1+ci*.15),cc[2]);}
   else{const u=ss(k/4-.25,k/4,m);o.visible=u<.999;o.position.set(sx+(cc[0]-sx)*u+wob,sy+(cc[1]-sy)*u+Math.sin(t*1.1+k)*.03*(1-u),cc[2]);}});
  bigA.position.set(CL[1][0],CL[1][1]-fall*1.15,CL[1][2]);
  setCam([0,30.05-fall*.85,2.7],[0,29.95-fall*.85,0]);return;}
 common(t);const dk=ss(k0-.5,k0+1.5,t);setCloud(1,.15+.7*dk);dim(.6*dk);rain(t,.12+.88*ss(r0-.6,r0+.6,t),-1.2,0,2.85,2.6,1.2);
 camPath(t,[[f0,[1.0,1.9,6.3],[-1.2,2.0,0]],[d,[1.6,1.7,6.6],[-1.2,1.7,0]]]);};
SH.river=(t,d,c)=>{common(t);const fl=cueT(c,'flow',d*.15),rv=cueT(c,'river',d*.27),se=cueT(c,'sea',d*.37),so=cueT(c,'soak',d*.47),ag=cueT(c,'again',d*.7),cy=cueT(c,'cycle',d*.83);
 cloud.position.set(-3.6,3.15,-1.1);const clr=ss(ag,ag+2,t);setCloud(1-.5*clr,.75*(1-clr));dim(.55*(1-clr));rain(t,1-ss(ag-.5,ag+1,t),-3.4,-.6,2.9,2.8,2.4);
 flow(t,1);riverMat.emissiveIntensity=.1+.35*ss(rv,rv+1,t)*(1-ss(se+2,se+3,t));seep(t,t>so-.5?1:0);gwMat.emissiveIntensity=.6*ss(so,so+3,t);
 seaWarm(.3*clr);rayMat.opacity=.3*clr;vapour(t,{sea:clr,tx:null});loopShow(ss(cy-.3,cy+2.2,t),t);
 camPath(t,[[0,[-.6,2.8,2.2],[-4.0,1.2,-1.4]],[fl+1.5,[-.7,2.0,.5],[-3.7,.6,-1.1]],[rv,[-.2,1.6,3.8],[-1.6,.2,.1]],[se,[2.0,1.4,4.4],[.6,.1,.6]],[so,[-2.8,.05,7.4],[-3.0,-.35,4]],[ag,[-2.8,.05,7.4],[-3.0,-.35,4]],[ag+2,[1.0,2.4,9.6],[.1,1.6,0]],[d,[.6,2.3,9.4],[.1,1.7,0]]]);};
SH.recap=(t,d,c)=>{common(t);const s0=cueT(c,'sun',d*.08),v0=cueT(c,'vap',d*.18),c0=cueT(c,'cloud',d*.3),r0=cueT(c,'rain',d*.42),n0=cueT(c,'river',d*.52),st=cueT(c,'storm',d*.66),tp=cueT(c,'tap',d*.82),sv=cueT(c,'save',d*.9);
 loopShow(1,t);rayMat.opacity=.35*(1-ss(r0,r0+1,t));seaWarm(.3);vapour(t,{sea:ss(v0-.5,v0+1,t),tx:-1.2,top:3.0});setCloud(ss(c0-1,c0+1.5,t),.5*ss(r0-.5,r0+.5,t));
 rain(t,ss(r0-.3,r0+.6,t)*(1-ss(n0+1,n0+2,t)),-1.3,0,2.85,2.6,1.2);flow(t,ss(n0-.5,n0+.5,t));
 halo.scale.setScalar(1+.25*Math.max(0,Math.sin((t-s0)*4))*ss(s0,s0+.3,t)*(1-ss(v0,v0+.3,t)));
 if(t>=st){loop.visible=false;heads.forEach(h=>h.visible=false);bead.visible=false;dim(.4);bolt.visible=((t-st)*1.2)%2.2<.14;if(bolt.visible)bg('#c7d2fe');kidAt(t<tp?-2.1:-1.75,t<tp?2.25:2.3,t<tp?0:-Math.PI/2,t,{happy:1,reach:t>tp?.9:0});umb.visible=false;
  tapHandle.rotation.z=Math.PI/2*ss(sv-.4,sv+.4,t);tapWater.visible=t<sv+.2;}
 camPath(t,[[0,[1.2,2.5,9.8],[.1,1.7,0]],[st-.6,[-.6,2.6,9.6],[-.1,1.7,0]],[st+.8,[-1.0,1.25,5.0],[-2.4,.75,1.6]],[tp,[-1.0,1.25,5.0],[-2.4,.75,1.6]],[tp+1,[-2.65,.7,3.15],[-2.05,.42,2.1]],[d,[-2.6,.72,3.1],[-2.05,.42,2.1]]]);};
SH.outro=(t,d,c)=>{common(t);setCloud(1,.3);dim(.2);rain(t,.35,-1.2,.8,2.85,3.2,2.6);kidAt(-1.25,3.15,.25,t,{wave:t>cueT(c,'bye',d*.85)?1:0,happy:1});boat.rotation.y=t*.3;
 setCam(orbit([-1.3,.7,3.0],2.6,.55,.25+t*.012),[-1.3,.75,3.0]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{common(1);cloud.position.set(-1.0,2.55,.3);setCloud(1,.35);dim(.15);rain(1,.7,-.9,.3,2.3,2.6,1.2);vapour(1.3,{sea:.8,tx:-1.2,top:3.0});rayMat.opacity=.3;seaWarm(.25);kidAt(-1.25,3.15,.35,1,{happy:1});
 setCam([1.0,1.75,6.6],[-.7,2.0,.6]);};
run(SH,reset);
