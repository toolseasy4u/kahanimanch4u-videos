import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,makeRoom,run,outroOverlay,titleOverlay} from '../lib.js';

// ---------------- fridge model (origin: bottom centre, front = +z) ----------------
const FW=.76,FH=1.8,FD=.66;
const fr=new THREE.Group();scene.add(fr);
const bodyMat=M('#f8fafc',{roughness:.35,transparent:true,opacity:1});
const panels=[];
const P=(w,h,d,x,y,z)=>{const m=mesh(new THREE.BoxGeometry(w,h,d),bodyMat,fr,[x,y,z]);panels.push(m);return m;};
P(.03,FH,FD,-FW/2+.015,FH/2,0);P(.03,FH,FD,FW/2-.015,FH/2,0);P(FW,.03,FD,0,FH-.015,0);P(FW,.03,FD,0,.015,0);
const backP=P(FW,FH-.36,.03,0,(FH+.36)/2,-FD/2+.015);
const divider=P(FW,.04,FD-.05,0,1.25,0);
const liner=mesh(new THREE.BoxGeometry(FW-.07,FH-.08,.01),M('#e0f2fe'),fr,[0,FH/2,-FD/2+.04]);
// doors
function door(y0,h){const g=new THREE.Group();g.position.set(-FW/2,y0,FD/2);fr.add(g);
 const mat=M('#f1f5f9',{roughness:.3,transparent:true,opacity:1});const d=mesh(new THREE.BoxGeometry(FW,h,.05),mat,g,[FW/2,h/2,.025]);
 mesh(new THREE.BoxGeometry(.03,Math.min(.35,h*.5),.04),M('#94a3b8',{metalness:.7}),g,[FW-.06,h/2,.07]);
 const gm=M('#64748b',{emissive:'#22d3ee',emissiveIntensity:0});const gk={material:gm};
 for(const [w,hh,x,y] of [[FW-.04,.018,FW/2,.02],[FW-.04,.018,FW/2,h-.02],[.018,h-.04,.02,h/2],[.018,h-.04,FW-.02,h/2]])mesh(new THREE.BoxGeometry(w,hh,.02),gm,g,[x,y,-.005]);
 return {g,mat,gk};}
const fDoor=door(1.27,.52),mDoor=door(.04,1.2);anchors.gasket=new THREE.Object3D();anchors.gasket.position.set(FW*.85,.6,0);mDoor.g.add(anchors.gasket);
// shelves & food
for(const y of [.42,.82])mesh(new THREE.BoxGeometry(FW-.08,.015,FD-.12),new THREE.MeshStandardMaterial({color:'#bae6fd',transparent:true,opacity:.5}),fr,[0,y,0]);
const foods=[];
const bottle=(x,y,z,c)=>{const g=new THREE.Group();g.position.set(x,y,z);fr.add(g);mesh(new THREE.CylinderGeometry(.045,.045,.24,16),new THREE.MeshStandardMaterial({color:c,transparent:true,opacity:.8,roughness:.1}),g,[0,.12,0]);mesh(new THREE.CylinderGeometry(.02,.03,.06,12),M('#0ea5e9'),g,[0,.27,0]);foods.push(g);return g;};
bottle(-.22,.835,.05,'#7dd3fc');bottle(-.1,.835,.08,'#bef264');bottle(.2,.435,.06,'#fda4af');
for(let i=0;i<3;i++){const a=mesh(new THREE.SphereGeometry(.055,16,16),M(i==1?'#22c55e':'#ef4444'),fr,[.1+i*.08,.885,.04]);foods.push(a);}
const bowl=mesh(new THREE.SphereGeometry(.1,20,12,0,Math.PI*2,Math.PI/2,Math.PI/2),M('#fb923c'),fr,[-.15,.53,.05]);foods.push(bowl);
anchor('food',fr,[.18,.9,.05]);
const thermostat=mesh(new THREE.CylinderGeometry(.035,.035,.02,20),M('#f43f5e'),fr,[FW/2-.05,1.12,.05],[0,0,Math.PI/2]);anchors.thermostat=thermostat;
mesh(new THREE.BoxGeometry(.12,.05,.1),M('#e2e8f0'),fr,[-.15,1.32,.0]);// ice tray
// ---- refrigerant loop ----
const pipe=M('#94a3b8',{metalness:.6,roughness:.35});const copper=M('#c2410c',{metalness:.7,roughness:.3});
const compressor=new THREE.Group();compressor.position.set(.12,.17,-.24);fr.add(compressor);anchors.compressor=compressor;
mesh(new THREE.CapsuleGeometry(.11,.12,8,16),M('#1f2937',{metalness:.4,roughness:.4}),compressor,[0,0,0]);
mesh(new THREE.BoxGeometry(.3,.03,.2),M('#334155'),compressor,[0,-.17,0]);
const zC=-FD/2-.03;
const condPts=[[.12,.32,-.27],[.3,.42,zC]];for(let i=0;i<10;i++){const y=.45+i*.12;const xs=i%2?[-.3,.3]:[.3,-.3];condPts.push([xs[0],y,zC],[xs[1],y,zC]);}
const condTop=condPts[condPts.length-1];
const capPts=[condTop];for(let i=0;i<=40;i++){const u=i/40;const a=u*Math.PI*8;capPts.push([condTop[0]-.02+Math.cos(a)*.03,condTop[1]+.03+u*.1,zC+.02+Math.sin(a)*.03]);}
capPts.push([-.3,1.72,-FD/2+.02],[-.3,1.7,-FD/2+.06]);
const zE=-FD/2+.07;const evapPts=[];for(let i=0;i<6;i++){const y=1.7-i*.075;const xs=i%2?[.3,-.3]:[-.3,.3];evapPts.push([xs[0],y,zE],[xs[1],y,zE]);}
const evapEnd=evapPts[evapPts.length-1];
const sucPts=[evapEnd,[.34,1.3,-FD/2+.05],[.36,1.2,-FD/2-.015],[.36,.6,-FD/2-.015],[.3,.32,-.28],[.17,.28,-.25]];
const condT=tube(condPts,.012,pipe,fr,false,300);const capT=tube(capPts,.005,copper,fr,false,200);const evapT=tube(evapPts,.014,M('#7dd3fc',{metalness:.5,roughness:.3,emissive:'#38bdf8',emissiveIntensity:0}),fr,false,200);const sucT=tube(sucPts,.013,pipe,fr,false,60);
for(const x of [-.25,-.12,0,.12,.25])mesh(new THREE.CylinderGeometry(.004,.004,1.2,6),pipe,fr,[x,1.05,zC-.012]);
anchor('condenser',fr,[-.3,1.1,zC]);anchor('evap',fr,[.25,1.55,zE]);anchor('capillary',fr,[condTop[0],condTop[1]+.08,zC+.02]);anchor('suction',fr,[.36,.9,-FD/2-.015]);anchor('hotPipe',fr,[.3,.42,zC]);
// combined loop for particles: suction -> compressor -> condenser -> capillary -> evaporator
const segs=[{c:sucT.userData.curve,col0:'#a5f3fc',col1:'#c4b5fd'},{c:condT.userData.curve,col0:'#ef4444',col1:'#60a5fa'},{c:capT.userData.curve,col0:'#3b82f6',col1:'#1d4ed8'},{c:evapT.userData.curve,col0:'#2563eb',col1:'#a5f3fc'}];
const lens=segs.map(s=>s.c.getLength());const tot=lens.reduce((a,b)=>a+b,0);
const NR=220;const ref=particles(NR,.016,'#ffffff',fr);ref.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(NR*3),3);
const _c=new THREE.Color();
function flow(t,speed,on=1,mode){ref.visible=on>0;let k=0;
 for(let i=0;i<NR;i++){let u=((i/NR+t*speed)%1+1)%1;let d=u*tot;let s=0;while(s<3&&d>lens[s]){d-=lens[s];s++;}const lu=Math.min(1,d/lens[s]);
  const p=segs[s].c.getPointAt(lu);let sc=1;if(s===2)sc=.7;if(s===1&&lu>.6)sc=.85;if(s===3)sc=.9-.3*lu;if(s===0)sc=.75;
  setP(ref,i,p.x,p.y,p.z,sc);_c.set(segs[s].col0).lerp(new THREE.Color(segs[s].col1),lu);ref.setColorAt(i,_c);}
 ref.instanceMatrix.needsUpdate=true;ref.instanceColor.needsUpdate=true;}
// heat particles
const NH=120;const heat=particles(NH,.022,'#f97316',scene);
const NC=80;const coldP=particles(NC,.03,'#bae6fd',fr);anchor('coldOut',fr,[.3,.9,FD/2+.35]);

// ---------------- kitchen ----------------
const room=makeRoom({back:'#fde68a',left:'#fecaca',floor:'#e7d3b0',ceiling:'#fffbeb'});
for(let i=0;i<14;i++)for(let j=0;j<6;j++)if((i+j)%2===0)mesh(new THREE.PlaneGeometry(.5,.5),M('#f5ecd9'),room,[-3.25+i*.5,.002,-2.75+j*.5],[-Math.PI/2,0,0]).castShadow=false;
mesh(new THREE.BoxGeometry(2.2,.9,.6),M('#0d9488'),room,[-1.9,.45,-2.65]);mesh(new THREE.BoxGeometry(2.25,.05,.65),M('#f8fafc'),room,[-1.9,.92,-2.65]);
for(let i=0;i<3;i++)mesh(new THREE.BoxGeometry(.02,.6,.02),M('#99f6e4'),room,[-2.6+i*.7,.5,-2.34]);
mesh(new THREE.CylinderGeometry(.12,.1,.18,20),M('#ef4444'),room,[-1.4,1.04,-2.6]);
const kid=makeKid(room,'#f97316');
const glass=mesh(new THREE.CylinderGeometry(.04,.035,.11,16),new THREE.MeshStandardMaterial({color:'#7dd3fc',transparent:true,opacity:.7}),kid.userData.arm,[0,-.42,.03]);
// hand (studio)
const handG=new THREE.Group();scene.add(handG);
const skin=M('#f5c29b',{roughness:.55,emissive:'#3b82f6',emissiveIntensity:0});
mesh(new THREE.BoxGeometry(.9,.18,1.0),skin,handG,[0,0,0]).geometry.translate(0,0,0);
for(let i=0;i<4;i++){mesh(new THREE.CapsuleGeometry(.085,.45,6,12),skin,handG,[-.33+i*.22,0,-.75-(i==0||i==3?-.05:0)],[Math.PI/2,0,0]);}
mesh(new THREE.CapsuleGeometry(.1,.35,6,12),skin,handG,[.55,0,.15],[Math.PI/2,0,-1.0]);
mesh(new THREE.CapsuleGeometry(.3,.4,6,12),skin,handG,[0,0,.7],[Math.PI/2,0,0]);
const drops=[];for(let i=0;i<9;i++){const d=mesh(new THREE.SphereGeometry(.06,16,12),new THREE.MeshStandardMaterial({color:'#38bdf8',transparent:true,opacity:.85,roughness:.05}),handG,[-.3+(i%3)*.3,.1,-.3+Math.floor(i/3)*.3]);d.scale.y=.55;drops.push(d);}
anchors.drop0=drops[4];anchor('vapor',handG,[.2,.9,0]);anchor('heatOut',handG,[-.3,.8,0]);
const NV=140;const vap=particles(NV,.03,'#e0f2fe',handG);const hh=particles(60,.035,'#ef4444',handG);
const lips=new THREE.Group();scene.add(lips);// blowing air streaks
const NB=60;const blowP=particles(NB,.02,'#ffffff',scene);

function reset(){room.visible=false;fr.visible=true;handG.visible=false;bg('#e0f2fe');hemi.intensity=1.1;sun.intensity=1.6;
 bodyMat.opacity=1;bodyMat.depthWrite=true;fDoor.mat.opacity=1;mDoor.mat.opacity=1;fDoor.g.rotation.y=0;mDoor.g.rotation.y=0;fDoor.g.visible=true;mDoor.g.visible=true;
 fr.position.set(0,0,0);fr.rotation.set(0,0,0);ref.visible=false;heat.visible=false;coldP.visible=false;blowP.visible=false;vap.visible=false;hh.visible=false;
 evapT.material.emissiveIntensity=0;mDoor.gk.material.emissiveIntensity=0;skin.emissiveIntensity=0;drops.forEach(d=>{d.visible=true;d.scale.setScalar(1);d.scale.y=.55;});
 foods.forEach(f=>{f.traverse(o=>{if(o.material&&o.material.emissive)o.material.emissiveIntensity=0;});});
 kid.position.set(-.3,0,.4);kid.rotation.set(0,.5,0);kid.userData.pose(0,{});glass.visible=false;}
function cutaway(a=1){bodyMat.opacity=1-.78*a;bodyMat.depthWrite=a<.1;fDoor.mat.opacity=1-.85*a;mDoor.mat.opacity=1-.85*a;}
function heatTo(t,amt,from,to,spread){heat.visible=amt>.01;heat.userData.mat.opacity=.8*Math.min(1,amt);
 for(let i=0;i<NH;i++){const ph=((rnd(i,1)+t*.3)%1);const fx=from[0]+(rnd(i,2)-.5)*spread[0],fy=from[1]+(rnd(i,3)-.5)*spread[1],fz=from[2]+(rnd(i,4)-.5)*spread[2];
  const tx=to[0]+(rnd(i,5)-.5)*spread[0]*.6,ty=to[1]+(rnd(i,6)-.5)*.2,tz=to[2];const on=rnd(i,7)<amt;
  setP(heat,i,fx+(tx-fx)*ph,fy+(ty-fy)*ph+Math.sin(t*4+i)*.02,fz+(tz-fz)*ph,on?1-ph*.6:0);}heat.instanceMatrix.needsUpdate=true;}
function heatAway(t,amt){heat.visible=amt>.01;heat.userData.mat.opacity=.75*Math.min(1,amt);
 for(let i=0;i<NH;i++){const ph=((rnd(i,1)+t*.25)%1);const x=(rnd(i,2)-.5)*.65,y=.45+rnd(i,3)*1.25+ph*.5,z=-FD/2-.06-ph*.9;setP(heat,i,x,y,z,rnd(i,7)<amt?1-ph*.7:0);}heat.instanceMatrix.needsUpdate=true;}
function kitchen(){room.visible=true;bg('#fffbeb');fr.position.set(1.2,0,-2.5);fr.rotation.y=0;}

const SH={};
SH.intro=(t,d,c)=>{kitchen();const o=cueT(c,'open',3);const op=ss(o,o+1.2,t)*(1-ss(o+4,o+5.2,t));mDoor.g.rotation.y=-1.6*op;
 kid.position.set(.25,0,-1.75);kid.rotation.y=1.0;glass.visible=t>o+3;kid.userData.pose(t,{reach:ss(o-.4,o+.6,t)*(1-ss(o+2.5,o+3.5,t))+(t>o+3?.6:0),happy:t>o+3?1:.7});
 coldP.visible=op>.3;if(op>.3){coldP.userData.mat.opacity=.5*op;for(let i=0;i<NC;i++){const ph=((rnd(i,1)+t*.35)%1);setP(coldP,i,(rnd(i,2)-.5)*.6,.2+rnd(i,3)*1.0-ph*.2,FD/2+ph*.6,1-ph);}coldP.instanceMatrix.needsUpdate=true;}
 camPath(t,[[0,[0,1.5,2.6],[.8,1.1,-2]],[d,[-.4,1.4,1.9],[.9,1.0,-2.2]]]);titleOverlay(t,d,'फ्रिज ठंडा कैसे करता है?','3D में देखो फ्रिज के अंदर');};
SH.hand=(t,d,c)=>{fr.visible=false;handG.visible=true;bg('#fef3c7');const w0=cueT(c,'water',d*.15),b0=cueT(c,'blow',d*.3),h0=cueT(c,'heat',d*.55);
 drops.forEach((dr,i)=>{const app=ss(w0+i*.08,w0+.4+i*.08,t);const dry=ss(b0+1+i*.25,b0+3+i*.25,t);dr.scale.set(app*(1-dry),app*.55*(1-dry),app*(1-dry));dr.visible=app*(1-dry)>.02;});
 blowP.visible=t>=b0&&t<b0+6;if(blowP.visible){blowP.userData.mat.opacity=.6;for(let i=0;i<NB;i++){const ph=((rnd(i,1)+t*.8)%1);setP(blowP,i,-1.6+ph*1.8,.35+(rnd(i,2)-.5)*.3,(rnd(i,3)-.5)*.8,.8);}blowP.instanceMatrix.needsUpdate=true;}
 vap.visible=t>=b0+.8;vap.userData.mat.opacity=.7*ss(b0+.8,b0+1.5,t);for(let i=0;i<NV;i++){const ph=((rnd(i,1)+t*.3)%1);setP(vap,i,-.3+(rnd(i,2))*.7+ph*.3,.1+ph*1.0,-.4+rnd(i,3)*.8,1-ph*.6);}vap.instanceMatrix.needsUpdate=true;
 hh.visible=t>=h0;hh.userData.mat.opacity=.9*ss(h0,h0+.6,t);for(let i=0;i<60;i++){const ph=((rnd(i,4)+t*.3)%1);setP(hh,i,-.4+rnd(i,5)*.8,.05+ph*1.0,-.4+rnd(i,6)*.8,1-ph*.5);}hh.instanceMatrix.needsUpdate=true;
 skin.emissiveIntensity=.25*ss(h0+1,h0+3,t);handG.rotation.y=-.3;
 setCam(orbit([0,.1,0],2.4,1.25,.4+t*.01),[0,.25,0]);};
SH.parts=(t,d,c)=>{cutaway(1);fr.rotation.y=0;flow(t,.04,1);const b0=cueT(c,'back',d*.35);
 const a=-.5-2.2*ss(b0-.5,b0+2,t);setCam(orbit([0,.95,0],3.1,.35,a),[0,.95,0]);};
SH.evap=(t,d,c)=>{cutaway(1);const g0=cueT(c,'gas',d*.2),p0=cueT(c,'pull',d*.45),c0=cueT(c,'cold',d*.8);flow(t,.04,1);evapT.material.emissiveIntensity=.6*ss(g0,g0+1,t);
 heatTo(t,ss(p0,p0+1,t)*(1-ss(c0+1,c0+2.5,t)),[0,.75,.05],[0,1.5,zE],[.55,.6,.3]);
 foods.forEach(f=>f.traverse(o=>{if(o.material&&o.material.emissive){o.material.emissive.set('#38bdf8');o.material.emissiveIntensity=.35*ss(c0,c0+1.5,t);}}));
 setCam(orbit([0,1.1,0],2.2,.25,.55+t*.005),[0,1.1,0]);};
SH.condense=(t,d,c)=>{cutaway(1);const s0=cueT(c,'squeeze',d*.15),h0=cueT(c,'hot',d*.45),r0=cueT(c,'release',d*.55),l0=cueT(c,'liquid',d*.85);flow(t,.04,1);
 compressor.scale.setScalar(1+.04*Math.sin(t*25)*ss(s0,s0+.5,t));heatAway(t,ss(r0,r0+1,t));
 camPath(t,[[0,[1.0,.55,-1.2],[.1,.3,-.3]],[h0,[1.0,.55,-1.3],[.1,.35,-.3]],[r0+1,[.4,1.1,-2.6],[0,1.0,-.3]],[d,[-.7,1.2,-2.4],[0,1.0,-.3]]]);};
SH.capillary=(t,d,c)=>{cutaway(1);flow(t,.04,1);const c0=cueT(c,'cold',d*.35),l0=cueT(c,'loop',d*.6);
 camPath(t,[[0,[-.9,1.75,-1.4],[condTop[0],condTop[1],zC]],[c0+1,[-.9,1.7,-1.2],[condTop[0],condTop[1]+.05,zC]],[l0+1,[0,1.2,-3.0],[0,1.0,-.3]],[d,[1.6,1.3,-2.2],[0,1.0,0]]]);};
SH.thermo=(t,d,c)=>{kitchen();const r0=cueT(c,'rest',d*.2),h0=cueT(c,'hum',d*.4),s0=cueT(c,'seal',d*.55),o0=cueT(c,'door',d*.75);
 const running=t<r0+.5||(t>h0+1&&t<h0+3);cutaway(t<s0?.9:0);if(t<s0)flow(running?t:r0,.04,1);
 show('badge',running?'कंप्रेसर: चालू ⚡':'कंप्रेसर: आराम 😴');
 mDoor.gk.material.emissiveIntensity=t>=s0&&t<o0?1.2:0;const op=ss(o0,o0+1,t);mDoor.g.rotation.y=-.6*ss(s0,s0+1,t)-.8*op;
 coldP.visible=op>.2;if(coldP.visible){coldP.userData.mat.opacity=.6*op;for(let i=0;i<NC;i++){const ph=((rnd(i,1)+t*.35)%1);setP(coldP,i,(rnd(i,2)-.5)*.6,.15+rnd(i,3)*1.0-ph*.3,FD/2+ph*.8,1-ph*.5);}coldP.instanceMatrix.needsUpdate=true;}
 if(t<s0)setCam([2.4,1.3,-.6],[1.2,1.0,-2.5]);else camPath(t,[[s0,[2.1,1.2,-.9],[1.1,.8,-2.2]],[d,[2.6,1.4,-.3],[1.2,.9,-2.3]]]);};
SH.recap=(t,d,c)=>{cutaway(1);flow(t,.05,1);const e0=cueT(c,'e',d*.1),c0=cueT(c,'c',d*.35),k0=cueT(c,'k',d*.5),p0=cueT(c,'p',d*.65),n0=cueT(c,'end',d*.8);
 evapT.material.emissiveIntensity=t>=e0&&t<c0?.8:0;heatTo(t,t>=e0&&t<c0?1:0,[0,.75,.05],[0,1.5,zE],[.55,.6,.3]);if(t>=k0&&t<p0)heatAway(t,1);
 camPath(t,[[0,[1.2,1.3,2.2],[0,1.1,0]],[c0,[1.6,.8,1.0],[0,.6,-.2]],[k0,[.4,1.1,-2.7],[0,1.0,-.3]],[p0,[-1.0,1.7,-1.5],[-.3,1.6,-.4]],[n0,[0,1.2,3.2],[0,.95,0]],[d,[0,1.2,3.4],[0,.95,0]]]);};
SH.outro=(t,d,c)=>{kitchen();kid.position.set(.2,0,-.4);kid.rotation.y=.3;glass.visible=true;kid.userData.pose(t,{wave:t>cueT(c,'bye',d*.85)?1:0,happy:1});
 setCam(orbit([.3,1.2,-1.2],3.6,.25,.2+t*.01),[.3,1.15,-1.4]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{bg('#bae6fd');cutaway(.8);flow(3,.04,1);fDoor.g.rotation.y=-1.2;mDoor.g.rotation.y=-1.3;setCam([2.0,1.1,3.3],[.15,.85,0]);};
run(SH,reset);
