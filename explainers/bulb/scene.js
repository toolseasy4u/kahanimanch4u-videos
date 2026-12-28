import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,makeRoom,run,outroOverlay,titleOverlay,makeChintu,HQ} from '../lib.js';

// ---------- bulb model ----------
function makeBulb(parent,named){
 const g=new THREE.Group();parent.add(g);
 const prof=[[0,-.42],[.2,-.42],[.215,-.3],[.235,-.18],[.27,-.08]];
 for(let i=0;i<=24;i++){const a=-55+i*(145/24);const r=a*Math.PI/180;prof.push([Math.max(0.001,.52*Math.cos(r)),.37+.52*Math.sin(r)]);}
 const glassMat=new THREE.MeshStandardMaterial({color:'#e0f2fe',roughness:.05,metalness:0,transparent:true,opacity:.28,depthWrite:false,side:THREE.DoubleSide});
 const glass=new THREE.Mesh(new THREE.LatheGeometry(prof.map(p=>new THREE.Vector2(p[0],p[1])),48),glassMat);g.add(glass);
 const glassG=new THREE.Group();g.add(glassG);glassG.add(glass);
 const capG=new THREE.Group();g.add(capG);
 const brass=M('#d4a017',{metalness:.85,roughness:.25});
 mesh(new THREE.CylinderGeometry(.215,.2,.3,32),brass,capG,[0,-.57,0]);
 for(let i=0;i<4;i++){const r=mesh(new THREE.TorusGeometry(.212,.018,8,32),brass,capG,[0,-.47-i*.07,0],[Math.PI/2,0,0]);}
 mesh(new THREE.CylinderGeometry(.15,.12,.08,24),M('#111827',{roughness:.3}),capG,[0,-.76,0]);
 const tip=mesh(new THREE.SphereGeometry(.07,20,12,0,Math.PI*2,0,Math.PI/2),brass,capG,[0,-.8,0],[Math.PI,0,0]);
 const inner=new THREE.Group();g.add(inner);
 const stemMat=new THREE.MeshStandardMaterial({color:'#f0f9ff',roughness:.1,transparent:true,opacity:.45,depthWrite:false});
 mesh(new THREE.CylinderGeometry(.04,.09,.42,16),stemMat,inner,[0,-.22,0]);
 const copper=M('#c2410c',{metalness:.7,roughness:.3});
 const leadL=tube([[-.05,-.6,0],[-.05,-.1,0],[-.1,.12,0],[-.13,.33,0]],.011,copper,inner,false,40);
 const leadR=tube([[.05,-.6,0],[.05,-.1,0],[.1,.12,0],[.13,.33,0]],.011,copper,inner,false,40);
 tube([[0,-.02,0],[0,.2,0],[0,.36,0]],.005,M('#94a3b8',{metalness:.8}),inner,false,10);
 const pts=[];for(let i=0;i<=300;i++){const u=i/300;const a=u*Math.PI*2*16;const x=-.13+u*.26;const y=.33+.06*Math.sin(Math.PI*u);pts.push(V(x,y+Math.cos(a)*.022,Math.sin(a)*.022));}
 const filCurve=new THREE.CatmullRomCurve3(pts);
 const filMat=M('#4b5563',{metalness:.6,roughness:.3,emissive:'#ff6a00',emissiveIntensity:0});
 const fil=new THREE.Mesh(new THREE.TubeGeometry(filCurve,600,.0055,6),filMat);inner.add(fil);
 const glow=new THREE.Mesh(new THREE.SphereGeometry(.2,24,24),new THREE.MeshBasicMaterial({color:'#ffd27a',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));glow.position.y=.36;inner.add(glow);
 const glow2=new THREE.Mesh(new THREE.SphereGeometry(.5,24,24),new THREE.MeshBasicMaterial({color:'#ffcf6b',transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));glow2.position.y=.36;inner.add(glow2);
 const light=new THREE.PointLight('#ffd08a',0,8,1.6);light.position.y=.36;inner.add(light);
 if(named){anchors.glass=new THREE.Object3D();anchors.glass.position.set(.38,.62,0);glassG.add(anchors.glass);
  anchors.cap=new THREE.Object3D();anchors.cap.position.set(.21,-.57,0);capG.add(anchors.cap);
  anchors.contacts=new THREE.Object3D();anchors.contacts.position.set(0,-.84,0);capG.add(anchors.contacts);
  anchors.leadL=new THREE.Object3D();anchors.leadL.position.set(-.08,.05,0);inner.add(anchors.leadL);
  anchors.leadR=new THREE.Object3D();anchors.leadR.position.set(.08,.05,0);inner.add(anchors.leadR);
  anchors.filament=new THREE.Object3D();anchors.filament.position.set(0,.39,0);inner.add(anchors.filament);}
 const api={g,glassG,capG,inner,glassMat,fil,filMat,glow,glow2,light,filCurve,leadCurves:[leadL.userData.curve,leadR.userData.curve],
  heat(h,lightScale=1){ // h: 0 cold .. 1 white hot
   const c=new THREE.Color('#4b5563');const red=new THREE.Color('#dc2626'),ora=new THREE.Color('#fb923c'),wh=new THREE.Color('#fff7e0');
   let e;if(h<.33){e=red.clone();}else if(h<.66){e=red.clone().lerp(ora,(h-.33)/.33);}else{e=ora.clone().lerp(wh,(h-.66)/.34);}
   filMat.emissive.copy(e);filMat.emissiveIntensity=h>0?.3+h*3:0;filMat.color.copy(c.lerp(e,Math.min(1,h*1.5)));
   glow.material.opacity=Math.max(0,h-.25)*.7;glow.scale.setScalar(.6+h*.8);glow2.material.opacity=Math.max(0,h-.55)*.45*lightScale;
   light.intensity=Math.max(0,h-.3)*6*lightScale;}};
 return api;}

// ---------- room ----------
const room=makeRoom({back:'#93c5fd',left:'#bbf7d0',floor:'#d6a46b',ceiling:'#fef3c7'});
const BX=-1.6,BY=1.3,BZ=-2.97;
mesh(new THREE.BoxGeometry(.55,.42,.05),M('#fffbeb'),room,[BX,BY,BZ]);
const sw=mesh(new THREE.BoxGeometry(.1,.16,.05),M('#334155'),room,[BX-.12,BY,BZ+.04]);anchors.switch=sw;
const socket=mesh(new THREE.BoxGeometry(.16,.16,.03),M('#f8fafc'),room,[BX+.12,BY,BZ+.04]);anchors.socket=socket;
for(const x of [-.035,.035])mesh(new THREE.CylinderGeometry(.012,.012,.02,10),M('#111'),socket,[x,.02,.02],[Math.PI/2,0,0]);
mesh(new THREE.CylinderGeometry(.014,.014,.02,10),M('#111'),socket,[0,-.035,.02],[Math.PI/2,0,0]);
const cord=mesh(new THREE.CylinderGeometry(.01,.01,.55,8),M('#1f2937'),room,[0,2.92,0]);
const holder=mesh(new THREE.CylinderGeometry(.07,.09,.14,20),M('#f8fafc'),room,[0,2.6,0]);
const pendant=new THREE.Group();pendant.position.set(0,2.32,0);pendant.rotation.x=Math.PI;pendant.scale.setScalar(.3);room.add(pendant);
const roomBulb=makeBulb(pendant,false);
const win=mesh(new THREE.PlaneGeometry(1.4,1),B('#1e3a8a'),room,[1.7,1.9,-2.99]);
const moon=mesh(new THREE.CircleGeometry(.12,24),B('#fef9c3'),room,[2.05,2.15,-2.98]);
for(const [w,h] of [[1.5,.08],[.08,1.1]])mesh(new THREE.BoxGeometry(w,h,.04),M('#7c4a1e'),room,[1.7,1.9,-2.97]);
mesh(new THREE.BoxGeometry(1.2,.45,.6),M('#f59e0b'),room,[-2.6,.22,-2.5]);
mesh(new THREE.BoxGeometry(.9,.06,.5),M('#fde68a'),room,[1.4,.75,-1.6]);for(const x of [1.0,1.8])for(const z of [-1.8,-1.4])mesh(new THREE.BoxGeometry(.05,.72,.05),M('#92400e'),room,[x,.36,z]);
const chintu=makeChintu(room);chintu.position.set(.55,0,-.6);chintu.rotation.y=-.35;chintu.scale.setScalar(1.25);
const kid=makeKid(room,'#3b82f6');kid.position.set(-1.35,0,-2.25);kid.rotation.y=-2.6;

// ---------- studio objects ----------
const studio=new THREE.Group();scene.add(studio);
const big=makeBulb(studio,true);
// air particles
const NA=180;const airP=particles(NA,.025,'#60a5fa',studio);const airOut=anchor('airOut',studio,[-.9,.7,.3]);
// heat particles
const NH=90;const heatP=particles(NH,.03,'#f97316',studio);
// circuit table
const circuit=new THREE.Group();scene.add(circuit);
mesh(new THREE.BoxGeometry(2.8,.08,1.6),M('#d6a46b'),circuit,[0,-.04,0]);
const bat=new THREE.Group();bat.position.set(-.7,.13,0);circuit.add(bat);anchors.battery=bat;
mesh(new THREE.CylinderGeometry(.13,.13,.5,28),M('#16a34a'),bat,[0,0,0],[0,0,Math.PI/2]);
mesh(new THREE.CylinderGeometry(.131,.131,.16,28),M('#111827'),bat,[-.17,0,0],[0,0,Math.PI/2]);
mesh(new THREE.CylinderGeometry(.05,.05,.05,16),M('#d1d5db',{metalness:.8}),bat,[.27,0,0],[0,0,Math.PI/2]);
const swG=new THREE.Group();swG.position.set(0,.02,.45);circuit.add(swG);anchors.cswitch=swG;
mesh(new THREE.BoxGeometry(.36,.04,.14),M('#7c2d12'),swG,[0,0,0]);
for(const x of [-.12,.12])mesh(new THREE.CylinderGeometry(.025,.025,.05,12),M('#d1d5db',{metalness:.8}),swG,[x,.04,0]);
const lever=new THREE.Group();lever.position.set(-.12,.06,0);swG.add(lever);mesh(new THREE.BoxGeometry(.26,.02,.04),M('#d1d5db',{metalness:.85,roughness:.2}),lever,[.13,0,0]);
mesh(new THREE.SphereGeometry(.03,12,12),M('#111827'),lever,[.25,.02,0]);
const cb=new THREE.Group();cb.position.set(.75,.12,0);circuit.add(cb);anchors.cbulb=new THREE.Object3D();anchors.cbulb.position.set(0,.3,0);cb.add(anchors.cbulb);
mesh(new THREE.CylinderGeometry(.12,.14,.12,20),M('#f8fafc'),cb,[0,-.06,0]);
const cbHold=new THREE.Group();cbHold.position.y=.22;cbHold.scale.setScalar(.36);cb.add(cbHold);const smallBulb=makeBulb(cbHold,false);
const wireMat=M('#dc2626'),wire2=M('#1e293b');
const pathA=[[.12,.08,.45],[.35,.05,.4],[.6,.04,.2],[.72,.06,.05]];
const pathB=[[.78,.06,-.05],[.6,.04,-.35],[0,.04,-.45],[-.9,.04,-.35],[-1.05,.1,-.1],[-.98,.13,0]];
const pathC=[[-.42,.13,0],[-.3,.05,.2],[-.2,.04,.42],[-.12,.08,.45]];
tube(pathA,.014,wireMat,circuit,false,30);tube(pathB,.014,wire2,circuit,false,40);tube(pathC,.014,wireMat,circuit,false,30);
const loop=new THREE.CatmullRomCurve3([...pathC,[0,.09,.45],...pathA,...pathB].map(p=>V(...p)));
const NE=36;const elec=particles(NE,.022,'#facc15',circuit);
// LED bulb
const ledG=new THREE.Group();scene.add(ledG);
const ledBody=mesh(new THREE.CylinderGeometry(.3,.2,.32,32),M('#f8fafc',{roughness:.4}),ledG,[0,-.2,0]);
for(let i=0;i<12;i++){const a=i/12*Math.PI*2;mesh(new THREE.BoxGeometry(.01,.28,.05),M('#e5e7eb'),ledG,[Math.cos(a)*.27,-.2,Math.sin(a)*.27],[0,-a,0]);}
const ledCap=new THREE.Group();ledG.add(ledCap);mesh(new THREE.CylinderGeometry(.19,.18,.22,28),M('#d4a017',{metalness:.85,roughness:.25}),ledCap,[0,-.47,0]);mesh(new THREE.CylinderGeometry(.12,.1,.06,20),M('#111827'),ledCap,[0,-.61,0]);
const domeMat=new THREE.MeshStandardMaterial({color:'#ffffff',roughness:.5,transparent:true,opacity:1,emissive:'#fffbe8',emissiveIntensity:0});
const dome=mesh(new THREE.SphereGeometry(.42,40,24,0,Math.PI*2,0,Math.PI*.55),domeMat,ledG,[0,-.15,0]);
const board=mesh(new THREE.CylinderGeometry(.29,.29,.02,32),M('#065f46'),ledG,[0,-.03,0]);
const chips=[];for(let i=0;i<10;i++){const a=i/10*Math.PI*2;const r=i<8?.2:.08;const aa=i<8?a:(i-8)*Math.PI;const c=mesh(new THREE.BoxGeometry(.05,.02,.05),M('#fefce8',{emissive:'#fffbe8',emissiveIntensity:0}),ledG,[Math.cos(aa)*r,-.01,Math.sin(aa)*r]);chips.push(c);}
anchors.chip0=chips[0];
const ledLight=new THREE.PointLight('#fff7ed',0,6,1.6);ledLight.position.y=.1;ledG.add(ledLight);
anchor('oldTop',scene,[-.8,1.05,0]);anchor('ledTop',scene,[.85,.55,0]);

// ---------- state ----------
function reset(){
 room.visible=false;studio.visible=false;circuit.visible=false;ledG.visible=false;
 bg('#dbeafe');hemi.intensity=1.1;sun.intensity=1.6;fill.intensity=.6;
 for(const b of [big,roomBulb,smallBulb]){b.heat(0);b.glassG.position.set(0,0,0);b.capG.position.set(0,0,0);b.glassMat.opacity=.28;}
 big.g.position.set(0,0,0);big.g.scale.setScalar(1);big.g.rotation.set(0,0,0);
 airP.visible=false;heatP.visible=false;elec.visible=false;lever.rotation.z=0;
 domeMat.opacity=1;domeMat.emissiveIntensity=0;chips.forEach(c=>c.material.emissiveIntensity=0);ledLight.intensity=0;ledG.position.set(0,0,0);
 sw.rotation.x=.35;kid.userData.pose(0,{});chintu.visible=HQ;
}
function nightRoom(on){room.visible=true;bg(on?'#fef3c7':'#0f172a');
 hemi.intensity=on?1.0:.22;sun.intensity=on?.9:.05;fill.intensity=on?.5:.15;roomBulb.heat(on?1:0,.9);win.material.color.set(on?'#1e3a8a':'#1e293b');sw.rotation.x=on?-.35:.35;}
function heatRise(t,amt,cx,cy,spread){heatP.visible=amt>.01;heatP.userData.mat.opacity=.55*Math.min(1,amt);
 for(let i=0;i<NH;i++){const ph=((rnd(i,1)+t*.25)%1);const on=rnd(i,4)<amt;const x=cx+(rnd(i,2)-.5)*spread+Math.sin(t*3+i)*.05;const y=cy+ph*1.1;
  setP(heatP,i,x,on?y:-50,(rnd(i,3)-.5)*spread*.6,1-ph*.7);}heatP.instanceMatrix.needsUpdate=true;}

const SH={};
SH.intro=(t,d,c)=>{const p0=cueT(c,'press',d*.25);const on=t>=p0+.7;nightRoom(on);chintu.userData.pose(t,{talk:1,point:on?1:0});
 kid.userData.pose(t,{reach:ss(p0-.2,p0+.5,t)*(1-ss(p0+1.5,p0+2.2,t)),happy:on?1:.3});
 camPath(t,[[0,[.6,1.5,2.6],[-1.2,1.3,-2.6]],[p0+1.2,[.3,1.6,2.4],[-1.0,1.6,-2.2]],[d,[1.4,1.5,3.6],[-.3,1.9,-.8]]]);
 titleOverlay(t,d,'बल्ब कैसे जलता है?','3D में देखो बल्ब के अंदर');if(t<p0+1.5){document.getElementById('title').style.opacity=on?1-ss(d-1.5,d-.6,t):0;document.getElementById('sub').style.opacity=on?1-ss(d-1.5,d-.6,t):0;}};
SH.circuit=(t,d,c)=>{circuit.visible=true;bg('#e0f2fe');const f0=cueT(c,'flow',d*.15),off=cueT(c,'off',d*.55),on2=cueT(c,'on',d*.8);
 const closed=t<off||t>=on2;lever.rotation.z=closed?0:.7;smallBulb.heat(closed?(t<f0?.85:1):0,.7);
 elec.visible=true;const move=closed?1:0;for(let i=0;i<NE;i++){const sp=t<off?t:(t<on2?off:off+(t-on2));const u=((i/NE+sp*.06)%1);const p=loop.getPointAt(u);setP(elec,i,p.x,p.y+.01,p.z,closed?1:.8);}
 elec.instanceMatrix.needsUpdate=true;elec.userData.mat.opacity=closed?1:.35;
 camPath(t,[[0,[0,1.5,2.2],[0,.1,0]],[d*.5,[.5,1.2,1.8],[.05,.1,.15]],[d,[-.3,1.3,2.0],[0,.1,.1]]]);};
SH.parts=(t,d,c)=>{studio.visible=true;bg('#e0e7ff');const o0=cueT(c,'open',1.2);const e=ss(o0,o0+2,t);
 big.glassG.position.y=.55*e;big.capG.position.y=-.38*e;big.glassMat.opacity=.28+.1*e;big.g.rotation.y=t*.08;
 setCam(orbit([0,0,0],3.9,.5,.2),[0,.1,0]);};
SH.filament=(t,d,c)=>{studio.visible=true;bg('#0b1220');hemi.intensity=.5;sun.intensity=.6;const f0=cueT(c,'flow',d*.3),r0=cueT(c,'red',d*.6),o0=cueT(c,'orange',d*.7),w0=cueT(c,'white',d*.8);
 let h=0;if(t>=f0)h=.12*ss(f0,f0+2,t);if(t>=r0)h=.15+.2*ss(r0,r0+.8,t);if(t>=o0)h=.35+.3*ss(o0,o0+.8,t);if(t>=w0)h=.65+.35*ss(w0,w0+1,t);big.heat(h,.6);big.glassMat.opacity=.12;
 elec.visible=false;airP.visible=true;airP.userData.mat.color.set('#facc15');airP.userData.mat.opacity=t>=f0?1:0;
 for(let i=0;i<NA;i++){let p;const u=((i/NA*3+t*.08)%1);if(i%3===0)p=big.leadCurves[0].getPointAt(1-u);else if(i%3===1)p=big.filCurve.getPointAt(u);else p=big.leadCurves[1].getPointAt(u);setP(airP,i,p.x,p.y,p.z+.01,.45);}
 airP.instanceMatrix.needsUpdate=true;
 setCam(lerp([.25,.48,.95],[.05,.42,.62],ss(0,d,t)),[0,.37,0]);};
SH.air=(t,d,c)=>{studio.visible=true;bg('#dbeafe');big.heat(.95,.5);big.glassMat.opacity=.3;const a0=cueT(c,'air',d*.2),h0=cueT(c,'hot',d*.75);
 airP.visible=true;airP.userData.mat.color.set('#60a5fa');airP.userData.mat.opacity=ss(a0-.5,a0+.5,t)*.85;
 for(let i=0;i<NA;i++){const th=rnd(i,1)*Math.PI*2,ph=Math.acos(2*rnd(i,2)-1);let r=.68+rnd(i,3)*.8;r+=.07*Math.sin(t*2+i);const x=r*Math.sin(ph)*Math.cos(th),y=.37+r*Math.cos(ph),z=r*Math.sin(ph)*Math.sin(th);
  setP(airP,i,x,y<-.1?.0-.1-rnd(i,5)*.5:y,z,1);}airP.instanceMatrix.needsUpdate=true;
 heatRise(t,ss(h0,h0+1,t),0,.85,.6);
 setCam(orbit([0,.2,0],3.3,.45,-.3+t*.02),[0,.2,0]);};
SH.led=(t,d,c)=>{studio.visible=true;ledG.visible=true;bg('#e0f2fe');big.g.position.set(-.85,.1,0);big.g.scale.setScalar(.8);big.heat(1,.5);big.glassMat.opacity=.3;
 ledG.position.set(.85,.0,0);const c0=cueT(c,'chips',d*.55),l0=cueT(c,'led',d*.25);domeMat.emissiveIntensity=.9;ledLight.intensity=3;
 const see=ss(c0,c0+1,t)*(1-ss(c0+5,c0+6,t));domeMat.opacity=1-.85*see;chips.forEach(ch=>ch.material.emissiveIntensity=1.5);
 heatRise(t,1,-.85,.85,.6);
 // LED small heat: reuse first few heat particles? show none
 camPath(t,[[0,[-.6,.6,2.6],[-.8,.4,0]],[l0,[0,.7,3.3],[0,.3,0]],[c0,[.9,1.0,1.4],[.85,-.05,0]],[c0+5,[.9,1.0,1.4],[.85,-.05,0]],[d,[0,.7,3.4],[0,.3,0]]]);};
SH.recap=(t,d,c)=>{const p0=cueT(c,'press',1),g0=cueT(c,'glow',d*.35),o0=cueT(c,'off',d*.55),s0=cueT(c,'safe',d*.8);
 const on=t>=p0+.6&&!(t>=o0+1.5&&t<s0);nightRoom(on);
 if(t>=g0-1&&t<o0){room.visible=false;studio.visible=true;bg('#0b1220');hemi.intensity=.5;const h=ss(g0-1,g0+.8,t);big.heat(h,.6);setCam([.3,.5,1.2],[0,.35,0]);}
 else{kid.userData.pose(t,{reach:(ss(p0-.2,p0+.4,t)*(1-ss(p0+1.2,p0+1.8,t)))+(ss(o0+.8,o0+1.4,t)*(1-ss(o0+2.2,o0+2.8,t))),happy:.9});
  setCam([-2.5,1.55,-1.0],[-1.45,1.2,-2.9]);}};
SH.outro=(t,d,c)=>{nightRoom(true);kid.rotation.y=-.2;kid.position.set(-.4,0,.6);kid.userData.pose(t,{wave:t>cueT(c,'bye',d*.85)?1:0,happy:1});
 setCam(orbit([0,1.3,0],4.2,.2,.25+t*.01),[0,1.5,0]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{studio.visible=true;bg('#1e1b4b');hemi.intensity=.6;big.heat(1,.8);big.glassG.position.y=.35;big.capG.position.y=-.25;big.glassMat.opacity=.35;setCam([0,.15,2.6],[0,.05,0]);};
run(SH,reset);
