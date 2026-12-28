import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,run,outroOverlay,titleOverlay} from '../lib.js';

const UP=V(0,1,0);
function rod(a,b,r,mat,parent){const A=V(...a),Bv=V(...b);const d=Bv.clone().sub(A);const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,d.length(),14),mat);
 m.position.copy(A).add(Bv).multiplyScalar(.5);m.quaternion.setFromUnitVectors(UP,d.clone().normalize());m.castShadow=true;parent.add(m);return m;}

// ---------------- bicycle (origin on ground under bottom bracket, forward +x, drive side +z) ----------------
const bike=new THREE.Group();scene.add(bike);
const RH=[-.55,.34,0],FH=[.52,.34,0],BB=[0,.3,0],ST=[-.13,.82,0],HTt=[.4,.84,0],HTb=[.44,.68,0];
const red=M('#dc2626',{metalness:.35,roughness:.35}),steel=M('#cbd5e1',{metalness:.85,roughness:.2}),dark=M('#111827',{roughness:.7});
const frame=new THREE.Group();bike.add(frame);
rod(ST,HTt,.022,red,frame);rod(BB,HTb,.026,red,frame);rod(BB,ST,.024,red,frame);rod(HTb,HTt,.03,red,frame);
for(const z of [-.055,.055]){rod([BB[0],BB[1],z*.6],[RH[0],RH[1],z],.013,red,frame);rod([ST[0],ST[1]-.03,z*.4],[RH[0],RH[1],z],.012,red,frame);}
anchor('frame',frame,[.14,.83,0]);
rod([ST[0],ST[1],0],[-.16,.9,0],.016,steel,frame);
const seat=mesh(new THREE.BoxGeometry(.24,.05,.1),dark,frame,[-.18,.93,0]);mesh(new THREE.SphereGeometry(.06,12,12),dark,frame,[-.27,.93,0]).scale.set(1,.6,1.3);anchors.seat=seat;
function wheel(){const g=new THREE.Group();
 const tyreMat=new THREE.MeshStandardMaterial({color:'#1f2937',roughness:.9,transparent:true,opacity:1});
 const tyre=mesh(new THREE.TorusGeometry(.31,.03,14,64),tyreMat,g);
 const treads=[];for(let i=0;i<40;i++){const a=i/40*Math.PI*2;const tr=mesh(new THREE.BoxGeometry(.02,.012,.05),M('#0f172a'),g,[Math.cos(a)*.34,Math.sin(a)*.34,0],[0,0,a]);treads.push(tr);}
 mesh(new THREE.TorusGeometry(.282,.012,8,64),steel,g);
 mesh(new THREE.CylinderGeometry(.025,.025,.12,16),steel,g,[0,0,0],[Math.PI/2,0,0]);
 for(let i=0;i<18;i++){const a=i/18*Math.PI*2;const z=i%2?.04:-.04;rod([0,0,z],[Math.cos(a)*.28,Math.sin(a)*.28,0],.0035,steel,g);}
 const valve=mesh(new THREE.SphereGeometry(.022,10,10),M('#facc15',{emissive:'#facc15',emissiveIntensity:.4}),g,[0,.285,0]);
 g.userData={tyreMat,valve};return g;}
const rearW=wheel();rearW.position.set(...RH);bike.add(rearW);
const steer=new THREE.Group();steer.position.set(.44,.68,0);bike.add(steer);
const S=(p)=>[p[0]-.44,p[1]-.68,p[2]];
for(const z of [-.05,.05])rod(S([.44,.68,z*.6]),S([FH[0],FH[1],z]),.012,steel,steer);
rod(S([.4,.84,0]),S([.38,1.0,0]),.016,steel,steer);
rod(S([.36,1.0,-.26]),S([.36,1.0,.26]),.014,steel,steer);
for(const z of [-.22,.22])rod(S([.36,1.0,z-.05]),S([.36,1.0,z+.05]),.022,dark,steer);
anchors.handle=new THREE.Object3D();anchors.handle.position.set(...S([.36,1.0,.2]));steer.add(anchors.handle);
const frontW=wheel();frontW.position.set(...S(FH));steer.add(frontW);
// brake caliper + pads (front) + lever + cable
const cal=new THREE.Group();cal.position.set(...S([.5,.67,0]));steer.add(cal);
mesh(new THREE.BoxGeometry(.03,.03,.14),M('#475569',{metalness:.6}),cal,[0,0,0]);
const pads=[-1,1].map(s=>{const p=mesh(new THREE.BoxGeometry(.05,.03,.014),M('#7f1d1d'),cal,[0,-.045,.04*s]);rod([0,0,.06*s],[0,-.045,.04*s],.006,M('#475569'),cal);return p;});
anchors.brake=new THREE.Object3D();anchors.brake.position.set(0,-.045,.04);cal.add(anchors.brake);
const leverG=new THREE.Group();leverG.position.set(...S([.38,1.0,.18]));steer.add(leverG);const leverM=mesh(new THREE.BoxGeometry(.1,.012,.02),M('#475569',{metalness:.6,emissive:'#22d3ee',emissiveIntensity:0}),leverG,[.06,-.015,0]);anchors.lever=leverG;
const cableMat=M('#0f172a',{emissive:'#22d3ee',emissiveIntensity:0});
tube([S([.38,1.0,.17]),S([.5,.96,.12]),S([.56,.82,.05]),S([.5,.7,0])],.006,cableMat,steer,false,30);anchors.cableMid=new THREE.Object3D();anchors.cableMid.position.set(...S([.55,.85,.06]));steer.add(anchors.cableMid);
// drivetrain
const RC=.1,RS=.035,ZD=.085;
const ring=new THREE.Group();ring.position.set(BB[0],BB[1],ZD);bike.add(ring);anchors.chainring=new THREE.Object3D();anchors.chainring.position.set(0,-RC,0);ring.add(anchors.chainring);
const gearMat=M('#e5e7eb',{metalness:.85,roughness:.2,emissive:'#f59e0b',emissiveIntensity:0});
mesh(new THREE.TorusGeometry(RC-.006,.008,8,48),gearMat,ring);for(let i=0;i<36;i++){const a=i/36*Math.PI*2;mesh(new THREE.BoxGeometry(.012,.014,.008),gearMat,ring,[Math.cos(a)*(RC+.004),Math.sin(a)*(RC+.004),0],[0,0,a]);}
for(let i=0;i<5;i++){const a=i/5*Math.PI*2;rod([0,0,0],[Math.cos(a)*(RC-.01),Math.sin(a)*(RC-.01),0],.007,gearMat,ring);}
const ringMark=mesh(new THREE.SphereGeometry(.014,10,10),M('#ef4444',{emissive:'#ef4444',emissiveIntensity:.5}),ring,[0,RC-.02,.006]);
const crankR=new THREE.Group();ring.add(crankR);rod([0,0,.015],[0,-.17,.015],.011,steel,crankR);
const pedalR=new THREE.Group();pedalR.position.set(0,-.17,.045);crankR.add(pedalR);mesh(new THREE.BoxGeometry(.09,.02,.06),dark,pedalR);anchors.pedal=pedalR;
const crankL=new THREE.Group();crankL.position.z=-2*ZD;ring.add(crankL);rod([0,0,-.015],[0,.17,-.015],.011,steel,crankL);
const pedalL=new THREE.Group();pedalL.position.set(0,.17,-.045);crankL.add(pedalL);mesh(new THREE.BoxGeometry(.09,.02,.06),dark,pedalL);
const spr=new THREE.Group();spr.position.set(RH[0],RH[1],ZD);bike.add(spr);anchors.sprocket=new THREE.Object3D();anchors.sprocket.position.set(0,-RS,0);spr.add(anchors.sprocket);
const sprMat=M('#e5e7eb',{metalness:.85,roughness:.2,emissive:'#f59e0b',emissiveIntensity:0});
mesh(new THREE.TorusGeometry(RS-.004,.007,8,32),sprMat,spr);for(let i=0;i<12;i++){const a=i/12*Math.PI*2;mesh(new THREE.BoxGeometry(.01,.012,.008),sprMat,spr,[Math.cos(a)*(RS+.004),Math.sin(a)*(RS+.004),0],[0,0,a]);}
const NL=64;const chainMat=M('#6b7280',{metalness:.8,roughness:.3});const links=[];for(let i=0;i<NL;i++)links.push(mesh(new THREE.BoxGeometry(.022,.008,.01),chainMat,bike));
const cRing=V(BB[0],BB[1],ZD),cSpr=V(RH[0],RH[1],ZD);const Ltop=cRing.distanceTo(cSpr);const LEN=2*Ltop+Math.PI*(RC+RS);
anchor('chainMid',bike,[-.27,.38,ZD]);
function chainPos(s){s=((s%LEN)+LEN)%LEN;// top run from ring top -> spr top (moving backward), around spr, bottom run forward, around ring
 if(s<Ltop){const u=s/Ltop;return [V(BB[0]+(RH[0]-BB[0])*u,BB[1]+RC+((RH[1]+RS)-(BB[1]+RC))*u,ZD),Math.PI];}
 s-=Ltop;if(s<Math.PI*RS){const a=Math.PI/2+s/RS;return [V(RH[0]+Math.cos(a)*RS,RH[1]+Math.sin(a)*RS,ZD),a+Math.PI/2];}
 s-=Math.PI*RS;if(s<Ltop){const u=s/Ltop;return [V(RH[0]+(BB[0]-RH[0])*u,RH[1]-RS+((BB[1]-RC)-(RH[1]-RS))*u,ZD),0];}
 s-=Ltop;const a=-Math.PI/2+s/RC;return [V(BB[0]+Math.cos(a)*RC,BB[1]+Math.sin(a)*RC,ZD),a+Math.PI/2];}
anchor('bikeTop',bike,[0,.9,0]);
// rider
const kid=makeKid(bike,'#8b5cf6');const KS=.62;kid.scale.setScalar(KS);kid.position.set(-.19,.92,0);kid.rotation.y=Math.PI/2;
const helmet=mesh(new THREE.SphereGeometry(.25,24,12,0,Math.PI*2,0,Math.PI/2),M('#22c55e',{roughness:.3}),kid,[0,1.04,0]);
anchors.kidHead=helmet;
const legMat=M('#1e3a8a');const legs=[0,1].map(()=>{const m=new THREE.Mesh(new THREE.CapsuleGeometry(.032,1,6,10),legMat);m.castShadow=true;bike.add(m);return m;});
const _a=new THREE.Vector3(),_b=new THREE.Vector3();
function legTo(leg,hip,foot){const d=foot.clone().sub(hip);leg.position.copy(hip).add(foot).multiplyScalar(.5);leg.scale.set(1,Math.max(.1,d.length()-.06),1);leg.quaternion.setFromUnitVectors(UP,d.normalize());}
// park
const park=new THREE.Group();scene.add(park);
mesh(new THREE.PlaneGeometry(200,40),M('#86efac'),park,[40,0,0],[-Math.PI/2,0,0]).castShadow=false;
mesh(new THREE.PlaneGeometry(200,1.4),M('#9ca3af'),park,[40,.003,0],[-Math.PI/2,0,0]).castShadow=false;
for(let i=0;i<60;i++)mesh(new THREE.PlaneGeometry(.5,.05),B('#f8fafc'),park,[-20+i*2,.006,0],[-Math.PI/2,0,0]);
for(let i=0;i<40;i++){const x=-15+i*3+rnd(i,1)*1.5,z=-2.5-rnd(i,2)*3;mesh(new THREE.CylinderGeometry(.08,.11,.9,10),M('#92400e'),park,[x,.45,z]);mesh(new THREE.SphereGeometry(.5+rnd(i,3)*.3,16,12),M(i%3?'#16a34a':'#15803d'),park,[x,1.2,z]);}
for(let i=0;i<20;i++){const x=-12+i*6,z=2.6+rnd(i,4);mesh(new THREE.SphereGeometry(.25,12,10),M(i%2?'#f472b6':'#fde047'),park,[x,.2,z]);}
// arrows
function arrow(color){const g=new THREE.Group();const m=M(color,{emissive:color,emissiveIntensity:.4});mesh(new THREE.CylinderGeometry(.03,.03,.35,12),m,g,[0,0,0],[0,0,Math.PI/2]);mesh(new THREE.ConeGeometry(.07,.14,16),m,g,[.24,0,0],[0,0,-Math.PI/2]);scene.add(g);return g;}
const arrBack=arrow('#ef4444');arrBack.rotation.y=Math.PI;const arrFwd=arrow('#22c55e');
anchors.pushBack=arrBack;anchors.pushFwd=arrFwd;
const NAir=160;const airP=particles(NAir,.012,'#38bdf8',rearW);anchor('tyreAir',rearW,[0,.31,.03]);anchor('tyreBottom',rearW,[0,-.34,.03]);
const NH=40;const heatP=particles(NH,.012,'#f97316',scene);

let gearGlow=0;
function reset(){park.visible=false;bg('#e0f2fe');hemi.intensity=1.1;sun.intensity=1.6;bike.position.set(0,0,0);bike.rotation.set(0,0,0);steer.rotation.set(0,0,0);
 kid.visible=false;kid.scale.setScalar(KS);kid.position.set(-.19,.92,0);kid.rotation.set(0,Math.PI/2,0);legs.forEach(l=>l.visible=false);helmet.visible=true;arrBack.visible=false;arrFwd.visible=false;airP.visible=false;heatP.visible=false;
 gearMat.emissiveIntensity=0;sprMat.emissiveIntensity=0;leverG.rotation.set(0,0,0);leverM.material.emissiveIntensity=0;cableMat.emissiveIntensity=0;pads.forEach((p,i)=>p.position.z=.04*(i?1:-1));
 rearW.userData.tyreMat.opacity=1;rearW.userData.tyreMat.depthWrite=true;}
// pose drivetrain by crank angle (radians, forward pedalling = clockwise seen from +z = negative z rotation)
function drive(a){ring.rotation.z=-a;pedalR.rotation.z=a;pedalL.rotation.z=a;const ws=a*RC/RS;spr.rotation.z=-ws;rearW.rotation.z=-ws;
 const off=a*RC;links.forEach((l,i)=>{const [p,ang]=chainPos(i/NL*LEN-off);l.position.copy(p);l.rotation.set(0,0,ang);});}
function rider(on){kid.visible=on;legs.forEach(l=>l.visible=on);if(!on)return;kid.userData.pose(0,{happy:1});kid.userData.arm.rotation.set(-1.15,0,0);kid.userData.arm2.rotation.set(-1.15,0,0);
 kid.updateMatrixWorld(true);bike.updateMatrixWorld(true);
 const hips=[V(-.1,.12,0),V(.1,.12,0)];[pedalR,pedalL].forEach((p,i)=>{const hip=kid.localToWorld(hips[i].clone());const foot=p.getWorldPosition(new THREE.Vector3());
  bike.worldToLocal(hip);bike.worldToLocal(foot);legTo(legs[i],hip,foot);});}
function rideX(t,v){return v*t;}
function wheelsRoll(dist){const wa=dist/.34;rearW.rotation.z=-wa;frontW.rotation.z=-wa;const a=wa*RS/RC;ring.rotation.z=-a;pedalR.rotation.z=a;pedalL.rotation.z=a;spr.rotation.z=-wa;
 const off=a*RC;links.forEach((l,i)=>{const [p,ang]=chainPos(i/NL*LEN-off);l.position.copy(p);l.rotation.set(0,0,ang);});}

const SH={};
SH.intro=(t,d,c)=>{park.visible=true;bg('#bae6fd');const x=1.6*t;bike.position.x=x;wheelsRoll(x);rider(true);
 camPath(t,[[0,[x-1.0,1.0,2.6],[x+.3,.6,0]],[d,[x+1.2,1.1,2.4],[x,.6,0]]]);setCam([x+(-1.0+2.2*ss(0,d,t)),1.0,2.6-.2*ss(0,d,t)],[x+.2,.65,0]);
 titleOverlay(t,d,'साइकिल कैसे चलती है?','3D में देखो चेन और गियर का कमाल');};
SH.parts=(t,d,c)=>{bg('#e0e7ff');drive(t*.6);frontW.rotation.z=-t*.6*RC/RS;setCam(orbit([0,.55,0],2.6,.25,.15+Math.sin(t*.12)*.25),[0,.6,0]);};
SH.chain=(t,d,c)=>{bg('#e0e7ff');const p0=cueT(c,'press',1),t0=cueT(c,'teeth',d*.35),r0=cueT(c,'rear',d*.6),g0=cueT(c,'go',d*.85);
 const sp=x=>x<p0?0:.18*ss(p0,p0+1.5,x);let a=0;{const n=Math.ceil(t*30);for(let i=0;i<n;i++)a+=sp((i+.5)/30)/30*Math.PI*2;}drive(a);frontW.rotation.z=rearW.rotation.z;
 gearMat.emissiveIntensity=t>=t0&&t<r0?.7:0;sprMat.emissiveIntensity=t>=r0?.7:0;
 camPath(t,[[0,[-.1,.55,1.2],[-.2,.35,0]],[t0,[.05,.42,.65],[0,.32,0]],[r0,[-.45,.42,.6],[-.5,.34,0]],[g0,[-.3,.6,1.9],[-.1,.45,0]],[d,[-.3,.6,2.0],[-.1,.45,0]]]);};
SH.ratio=(t,d,c)=>{bg('#e0e7ff');const c0=cueT(c,'count',d*.35);const sp=x=>x<c0?0:.16;let a=0;{const n=Math.ceil(t*30);for(let i=0;i<n;i++)a+=sp((i+.5)/30)/30*Math.PI*2;}drive(a);frontW.rotation.z=rearW.rotation.z;
 if(t>=c0){const pr=Math.floor(a/(Math.PI*2)+1e-6);show('badge',`पैडल: ${pr} चक्कर &nbsp;|&nbsp; पहिया: ${Math.floor(a*3/(Math.PI*2)+1e-6)} चक्कर`);}
 gearMat.emissiveIntensity=.35;sprMat.emissiveIntensity=.35;setCam([-.27,.5,1.55],[-.27,.36,0]);};
SH.tyre=(t,d,c)=>{park.visible=true;bg('#bae6fd');const a0=cueT(c,'air',d*.15),p0=cueT(c,'push',d*.6),f0=cueT(c,'fwd',d*.75);const x=.25*t;bike.position.x=x;wheelsRoll(x);
 rearW.userData.tyreMat.opacity=t>=a0&&t<p0?.35:1;rearW.userData.tyreMat.depthWrite=!(t>=a0&&t<p0);airP.visible=t>=a0&&t<p0;
 if(airP.visible){for(let i=0;i<NAir;i++){const th=rnd(i,1)*Math.PI*2+t*.2,ph=rnd(i,2)*Math.PI*2+t*3;const r=.31+Math.cos(ph)*.018,zz=Math.sin(ph)*.018;setP(airP,i,Math.cos(th)*r,Math.sin(th)*r,zz,1);}airP.instanceMatrix.needsUpdate=true;}
 arrBack.visible=t>=p0;arrBack.position.set(x+RH[0]-.12,.03,.25);arrBack.scale.setScalar(ss(p0,p0+.5,t));
 arrFwd.visible=t>=f0;arrFwd.position.set(x+RH[0]+.1,.6,.25);arrFwd.scale.setScalar(ss(f0,f0+.5,t));
 setCam([x+RH[0]+.15,.45,1.25],[x+RH[0],.3,0]);};
SH.balance=(t,d,c)=>{park.visible=true;bg('#bae6fd');const f0=cueT(c,'fall',d*.12),r0=cueT(c,'ride',d*.3),l0=cueT(c,'lean',d*.4),s0=cueT(c,'steer',d*.5);
 if(t<r0){bike.position.x=0;bike.rotation.x=-1.38*ss(f0,f0+1.6,t)**1.6;drive(0);frontW.rotation.z=0;steer.rotation.y=.4*ss(f0,f0+1.6,t);setCam([1.8,1.0,1.6],[0,.4,0]);return;}
 const tt=t-r0;const x=1.3*tt;bike.position.x=x;wheelsRoll(x);rider(true);
 const lean=tt<(l0-r0)?0:(.14*Math.sin((t-l0)*1.3)*Math.exp(-Math.max(0,t-s0-3)*.15));bike.rotation.x=lean;steer.rotation.y=t>=s0?lean*1.6:0;
 setCam([x+2.4,1.0,1.0],[x,.6,0]);};
SH.brake=(t,d,c)=>{park.visible=true;bg('#bae6fd');const l0=cueT(c,'lever',d*.1),c0=cueT(c,'cable',d*.25),p0=cueT(c,'pads',d*.45),s0=cueT(c,'stop',d*.7);
 const v=x=>x<p0?1.2:1.2*(1-ss(p0,s0+.5,x));let x=0;{const n=Math.ceil(t*30);for(let i=0;i<n;i++)x+=v((i+.5)/30)/30;}bike.position.x=x;wheelsRoll(x);rider(true);
 leverG.rotation.y=t>=l0?.35:0;leverM.material.emissiveIntensity=t>=l0&&t<c0+1?.8:0;cableMat.emissiveIntensity=t>=c0&&t<p0+1?.9:0;
 const sq=ss(p0,p0+.4,t);pads.forEach((p,i)=>p.position.z=(.04-.017*sq)*(i?1:-1));
 heatP.visible=t>=p0&&t<s0+1;if(heatP.visible){const w=V();anchors.brake.getWorldPosition(w);for(let i=0;i<NH;i++){const ph=((rnd(i,1)+t*.9)%1);setP(heatP,i,w.x-.02-ph*.15,w.y+ph*.08,w.z+(rnd(i,2)-.5)*.1,1-ph);}heatP.instanceMatrix.needsUpdate=true;}
 camPath(t,[[0,[x+.6,1.35,.9],[x+.38,1.0,0]],[c0,[x+.6,1.35,.9],[x+.38,1.0,0]],[p0,[x+.9,.85,.7],[x+.52,.68,0]],[d,[x+1.3,1.0,1.2],[x+.45,.6,0]]]);
 if(t<p0)setCam([x+.65,1.35,.9],[x+.4,.95,0]);else setCam(lerp([x+.65,1.35,.9],[x+.95,.8,.75],ss(p0,p0+1,t)),lerp([x+.4,.95,0],[x+.52,.66,0],ss(p0,p0+1,t)));};
SH.recap=(t,d,c)=>{park.visible=true;bg('#bae6fd');const x=1.0*t;bike.position.x=x;wheelsRoll(x);rider(true);const h0=cueT(c,'helmet',d*.6);
 gearMat.emissiveIntensity=.3;sprMat.emissiveIntensity=.3;if(t<h0)setCam([x-.1,.7,1.5],[x-.25,.4,0]);else setCam(lerp([x-.1,.7,1.5],[x+.6,1.6,1.6],ss(h0,h0+1.2,t)),lerp([x-.25,.4,0],[x-.1,1.2,0],ss(h0,h0+1.2,t)));};
SH.outro=(t,d,c)=>{park.visible=true;bg('#bae6fd');bike.rotation.x=-.08;drive(0);kid.visible=true;kid.scale.setScalar(.85);kid.position.set(.1,0,.75);kid.rotation.y=0;
 kid.userData.pose(t,{wave:t>cueT(c,'bye',d*.85)?1:0,happy:1});setCam(orbit([0,.7,.3],3.3,.35,.35+t*.01),[0,.8,.3]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{bg('#fde68a');drive(.6);gearMat.emissiveIntensity=.8;sprMat.emissiveIntensity=.8;setCam([.1,.95,2.2],[.0,.55,0]);};
run(SH,reset);
