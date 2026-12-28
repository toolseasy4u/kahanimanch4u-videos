import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,makeRoom,run,outroOverlay,titleOverlay} from '../lib.js';

// ================= space: sun + spinning earth =================
const R=1.5;const SUNP=V(-8,.6,-2.5);const SUND=SUNP.clone().normalize();const SPACE='#0b1240';
const space=new THREE.Group();scene.add(space);
{const n=1500,pos=[],col=[];const c=new THREE.Color();
 for(let i=0;i<n;i++){const u=rnd(i,1)*2-1,a=rnd(i,2)*Math.PI*2,r=34+rnd(i,3)*8,s=Math.sqrt(1-u*u);pos.push(r*s*Math.cos(a),r*u,r*s*Math.sin(a));
  c.setHSL(.55+rnd(i,4)*.12,.6,.75+rnd(i,5)*.25);col.push(c.r,c.g,c.b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 space.add(new THREE.Points(g,new THREE.PointsMaterial({size:.17,vertexColors:true,sizeAttenuation:true})));}
// sun
const sunG=new THREE.Group();sunG.position.copy(SUNP);space.add(sunG);
mesh(new THREE.SphereGeometry(1.15,40,30),B('#fde047'),sunG).castShadow=false;
mesh(new THREE.SphereGeometry(.9,32,24),B('#fff7c2'),sunG,[.25,.05,.6]).castShadow=false;
const halo=mesh(new THREE.SphereGeometry(1.7,32,24),B('#fef08a',{transparent:true,opacity:.22,depthWrite:false}),sunG);halo.castShadow=false;
const halo2=mesh(new THREE.SphereGeometry(2.4,32,24),B('#fb923c',{transparent:true,opacity:.1,depthWrite:false}),sunG);halo2.castShadow=false;
const spikes=new THREE.Group();sunG.add(spikes);for(let i=0;i<14;i++){const a=i/14*Math.PI*2;mesh(new THREE.ConeGeometry(.16,.55,8),B('#facc15'),spikes,[Math.cos(a)*1.45,Math.sin(a)*1.45,0],[0,0,a-Math.PI/2]).castShadow=false;}
spikes.lookAt(V(4,1,9).sub(SUNP));
anchors.sunA=sunG;
// earth texture (drawn: oceans, continents, ice, a few clouds) + night lights
const TW=2048,TH=1024;const P=(lon,lat)=>[(lon+180)/360*TW,(90-lat)/180*TH];
const CONT=[
 [[-165,65],[-140,70],[-110,72],[-85,70],[-75,62],[-60,55],[-65,45],[-75,38],[-80,30],[-82,25],[-90,29],[-97,26],[-97,20],[-90,16],[-83,10],[-79,8],[-85,13],[-95,16],[-105,20],[-112,28],[-118,34],[-124,40],[-125,48],[-133,55],[-145,60],[-160,58],[-165,62]],
 [[-50,82],[-30,82],[-20,72],[-40,62],[-50,66],[-58,75]],
 [[-79,8],[-72,12],[-62,10],[-50,0],[-35,-6],[-38,-13],[-40,-22],[-48,-26],[-57,-35],[-65,-42],[-68,-53],[-73,-50],[-75,-40],[-72,-30],[-70,-18],[-76,-14],[-81,-5],[-80,0]],
 [[-10,36],[-9,43],[-2,44],[-5,48],[0,50],[5,53],[8,57],[5,61],[10,64],[15,69],[25,71],[40,68],[45,60],[40,45],[30,46],[28,41],[22,37],[15,38],[12,44],[8,44],[3,42]],
 [[-17,15],[-17,21],[-10,30],[-6,35],[10,37],[20,32],[32,31],[35,28],[43,12],[51,12],[44,2],[40,-10],[40,-15],[35,-24],[27,-34],[19,-35],[15,-25],[12,-15],[13,-5],[9,3],[0,5],[-8,4],[-13,8]],
 [[40,45],[45,60],[40,68],[60,70],[80,73],[100,78],[120,73],[140,72],[160,70],[175,67],[170,60],[160,55],[142,50],[140,40],[130,35],[122,30],[120,22],[110,20],[107,11],[100,13],[103,2],[98,8],[97,17],[92,22],[88,22],[80,15],[77,8],[72,20],[68,24],[60,25],[57,25],[52,30],[50,28],[56,26],[59,22],[52,16],[43,12],[35,28],[36,36],[30,40],[40,42]],
 [[114,-22],[122,-18],[130,-12],[137,-12],[142,-11],[146,-19],[153,-26],[150,-37],[140,-38],[131,-31],[116,-35],[114,-28]],
 [[-5,50],[2,52],[-2,58],[-6,56]],[[44,-13],[50,-15],[47,-25],[43,-22]],[[130,32],[141,36],[142,44],[139,40]],
 [[95,5],[105,-6],[115,-8],[118,-3],[110,2],[100,4]],[[110,0],[118,6],[119,0],[114,-3]],[[132,-2],[141,-3],[150,-8],[141,-9],[134,-4]],[[166,-46],[174,-41],[178,-38],[172,-44],[168,-47]]];
function landPath(ctx){ctx.beginPath();for(const poly of CONT){poly.forEach(([lo,la],i)=>{const [x,y]=P(lo,la);i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.closePath();}}
function makeTextures(){const day=document.createElement('canvas');day.width=TW;day.height=TH;const c=day.getContext('2d');
 const og=c.createLinearGradient(0,0,0,TH);og.addColorStop(0,'#1d6fc4');og.addColorStop(.5,'#2f8fe0');og.addColorStop(1,'#1d6fc4');c.fillStyle=og;c.fillRect(0,0,TW,TH);
 c.lineJoin='round';landPath(c);c.fillStyle='#4cae4f';c.fill();c.strokeStyle='#4cae4f';c.lineWidth=8;c.stroke();
 c.save();landPath(c);c.clip();
 const blot=(lo,la,rx,ry,col)=>{const [x,y]=P(lo,la);const g=c.createRadialGradient(x,y,0,x,y,rx);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.translate(x,y);c.scale(1,ry/rx);c.translate(-x,-y);c.fillStyle=g;c.fillRect(x-rx,y-rx,rx*2,rx*2);c.restore();};
 blot(15,22,230,70,'rgba(222,184,110,1)');blot(45,23,90,60,'rgba(214,170,100,1)');blot(133,-25,120,70,'rgba(205,140,80,1)');blot(100,42,140,45,'rgba(200,170,110,.9)');blot(-110,35,70,50,'rgba(190,150,95,.7)');
 blot(-60,-5,110,70,'rgba(26,120,48,1)');blot(22,0,80,50,'rgba(30,125,52,1)');blot(80,62,260,40,'rgba(70,140,80,.6)');blot(78,22,40,40,'rgba(96,170,70,.8)');
 c.restore();
 c.fillStyle='#f8fafc';c.fillRect(0,0,TW,TH*.03);c.fillRect(0,TH*.93,TW,TH*.07);
 for(let i=0;i<60;i++){const [x,y]=P(-180+rnd(i,301)*360,-60+rnd(i,302)*120);const lo=-180+x/TW*360,la=90-y/TH*180;if(Math.abs(lo-78)<35&&Math.abs(la-20)<22)continue;
  c.fillStyle='rgba(255,255,255,.5)';c.beginPath();c.ellipse(x,y,30+rnd(i,303)*60,8+rnd(i,304)*10,rnd(i,305)*.5-.25,0,Math.PI*2);c.fill();}
 // night lights on land
 const mask=document.createElement('canvas');mask.width=TW/4;mask.height=TH/4;const mc=mask.getContext('2d');mc.scale(.25,.25);landPath(mc);mc.fillStyle='#fff';mc.fill();
 const md=mc.getImageData(0,0,TW/4,TH/4).data;
 const night=document.createElement('canvas');night.width=TW;night.height=TH;const nc=night.getContext('2d');nc.fillStyle='#000';nc.fillRect(0,0,TW,TH);
 for(let i=0;i<5200;i++){const x=rnd(i,401)*TW,y=TH*.12+rnd(i,402)*TH*.66;const mi=(Math.floor(y/4)*(TW/4)+Math.floor(x/4))*4;if(md[mi]<128)continue;
  const r=1.5+rnd(i,403)*2.5;const g=nc.createRadialGradient(x,y,0,x,y,r*2.2);g.addColorStop(0,'rgba(255,224,130,1)');g.addColorStop(1,'rgba(255,190,80,0)');nc.fillStyle=g;nc.fillRect(x-r*2.2,y-r*2.2,r*4.4,r*4.4);}
 const t1=new THREE.CanvasTexture(day),t2=new THREE.CanvasTexture(night);t1.colorSpace=t2.colorSpace=THREE.SRGBColorSpace;t1.anisotropy=t2.anisotropy=4;return [t1,t2];}
const [dayTex,nightTex]=makeTextures();
const earthMat=new THREE.ShaderMaterial({uniforms:{dayMap:{value:dayTex},nightMap:{value:nightTex},sunDir:{value:SUND.clone()},flatK:{value:0}},
 vertexShader:`varying vec2 vUv;varying vec3 vN;varying vec3 vW;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
 fragmentShader:`uniform sampler2D dayMap;uniform sampler2D nightMap;uniform vec3 sunDir;uniform float flatK;varying vec2 vUv;varying vec3 vN;varying vec3 vW;
void main(){vec3 n=normalize(vN);float d=dot(n,normalize(sunDir));float day=smoothstep(-.05,.12,d);vec3 c=texture2D(dayMap,vUv).rgb;
vec3 lit=c*(.6+.75*max(d,0.));vec3 nightC=c*.13+vec3(.02,.035,.12)+texture2D(nightMap,vUv).rgb*1.25;
vec3 v=normalize(cameraPosition-vW);float nv=max(dot(n,v),0.);vec3 col=mix(nightC,lit,day);col=mix(col,c*(.62+.45*nv),flatK);
float fr=pow(1.-nv,3.);col+=vec3(.35,.62,1.)*fr*mix(.15+.7*day,.6,flatK);
gl_FragColor=vec4(col,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`});
const tilt=new THREE.Group();tilt.rotation.x=.35;space.add(tilt);tilt.updateMatrixWorld(true);
const spinG=new THREE.Group();tilt.add(spinG);
const earth=new THREE.Mesh(new THREE.SphereGeometry(R,96,64),earthMat);spinG.add(earth);
const atmo=mesh(new THREE.SphereGeometry(R*1.07,48,32),B('#7dd3fc',{transparent:true,opacity:.13,side:THREE.BackSide,depthWrite:false}),space);atmo.castShadow=false;
function localDir(lat,lon){const ph=(lon/360+.5)*Math.PI*2,th=(90-lat)*Math.PI/180;return V(-Math.cos(ph)*Math.sin(th),Math.cos(th),Math.sin(ph)*Math.sin(th));}
function onEarth(lat,lon,h=0){const g=new THREE.Group();const d=localDir(lat,lon);g.position.copy(d.clone().multiplyScalar(R+h));g.quaternion.setFromUnitVectors(V(0,1,0),d);spinG.add(g);return g;}
const tiltInv=tilt.quaternion.clone().invert();
// spin angle that puts (lat,lon) at hour-angle H from the given world direction (H<0 = before it, earth turns west->east)
function spinFor(lat,lon,H,dir=SUND){const L=localDir(lat,lon),dl=dir.clone().applyQuaternion(tiltInv);return Math.atan2(-dl.z,dl.x)+H-Math.atan2(-L.z,L.x);}
// house (our home) on India, exaggerated size, with a tree and a tiny kid
const IN=[22,79],US=[39,-98];
const houseG=onEarth(IN[0],IN[1],-.005);const hs=new THREE.Group();hs.scale.setScalar(.11);houseG.add(hs);
mesh(new THREE.CylinderGeometry(1.2,1.2,.12,32),M('#65a30d',{roughness:.9}),hs,[0,0,0]);
mesh(new THREE.BoxGeometry(.8,.6,.7),M('#fde68a'),hs,[0,.36,0]);
const roofH=mesh(new THREE.ConeGeometry(.68,.42,4),M('#dc2626',{roughness:.7}),hs,[0,.87,0],[0,Math.PI/4,0]);roofH.scale.set(1,1,.9);
mesh(new THREE.BoxGeometry(.2,.34,.03),M('#92400e'),hs,[.12,.23,.36]);
const winMat=M('#bae6fd',{emissive:'#fde047',emissiveIntensity:0});mesh(new THREE.BoxGeometry(.2,.18,.03),winMat,hs,[-.2,.42,.36]);mesh(new THREE.BoxGeometry(.03,.18,.2),winMat,hs,[.41,.42,0]);
mesh(new THREE.CylinderGeometry(.04,.06,.4,8),M('#8b5a2b'),hs,[-.75,.26,.2]);for(const [dx,dy,r] of [[0,.55,.25],[.12,.45,.17],[-.12,.47,.17]])mesh(new THREE.SphereGeometry(r,14,10),M('#2f9e44'),hs,[-.75+dx,dy,.2]);
const ekid=makeKid(hs,'#f97316');ekid.scale.setScalar(.42);ekid.position.set(.55,.06,.55);
anchor('house',hs,[0,.9,0]);
// pins: India (orange), America (blue)
function pin(lat,lon,col){const g=onEarth(lat,lon);mesh(new THREE.CylinderGeometry(.012,.012,.34,8),M('#f8fafc'),g,[0,.17,0]);mesh(new THREE.SphereGeometry(.07,16,12),M(col,{emissive:col,emissiveIntensity:.35}),g,[0,.36,0]);
 const fl=mesh(new THREE.BoxGeometry(.14,.09,.01),M(col),g,[.08,.29,0]);return g;}
const pinIN=pin(IN[0]+1.5,IN[1]+2.5,'#f97316'),pinUS=pin(US[0],US[1],'#3b82f6');anchor('indiaPin',pinIN,[0,.36,0]);anchor('usaPin',pinUS,[0,.36,0]);
anchor('ocean',spinG,localDir(-18,72).multiplyScalar(R).toArray());anchor('land',spinG,localDir(6,24).multiplyScalar(R).toArray());
// axis rod + poles + spin ring arrow (in the tilted frame, do not spin)
const axisMat=M('#f43f5e',{emissive:'#f43f5e',emissiveIntensity:.35,roughness:.4});const axis=mesh(new THREE.CylinderGeometry(.03,.03,R*2+1.5,12),axisMat,tilt);
const caps=[1,-1].map(s=>mesh(new THREE.SphereGeometry(.07,16,12),axisMat,tilt,[0,s*(R+.75),0]));
anchor('north',tilt,[0,R+.02,0]);anchor('south',tilt,[0,-R-.02,0]);anchor('axisTop',tilt,[0,R+.55,0]);
const ringG=new THREE.Group();tilt.add(ringG);const ringMat=M('#fbbf24',{emissive:'#f59e0b',emissiveIntensity:.6,roughness:.4});
const RR=R+.32;const ringArc=new THREE.Mesh(new THREE.TorusGeometry(RR,.035,10,120,Math.PI*1.6),ringMat);ringArc.rotation.x=Math.PI/2;ringG.add(ringArc);
// torus arc runs from angle 0 to 1.6pi in its plane; after rotation.x=pi/2 that is CCW seen from above. head at the end
const heads=[0,.8].map(k=>{const a=k*Math.PI;const h=mesh(new THREE.ConeGeometry(.1,.26,16),ringMat,ringG);h.position.set(Math.cos(a)*RR,0,Math.sin(a)*RR);h.quaternion.setFromUnitVectors(V(0,1,0),V(Math.sin(a),0,-Math.cos(a)));return h;});
anchors.ringA=heads[0];
// light streaming from the sun towards the day side
const NRAY=150;const rayP=particles(NRAY,.04,'#fde68a',space);rayP.userData.mat.opacity=.85;
anchor('rayMid',space,lerp(SUNP.toArray(),SUND.clone().multiplyScalar(R).toArray(),.55));
function rays(t,amt){rayP.visible=amt>0;if(!amt)return;const side=V(0,1,0).cross(SUND).normalize(),up=SUND.clone().cross(side).normalize();
 for(let i=0;i<NRAY;i++){const u=(rnd(i,501)+t*.35)%1;const a=rnd(i,502)*Math.PI*2,r=Math.sqrt(rnd(i,503))*R*.95;
  const end=SUND.clone().multiplyScalar(R*.4).addScaledVector(side,Math.cos(a)*r).addScaledVector(up,Math.sin(a)*r);const st=SUNP.clone().addScaledVector(SUND,-1.2);
  const p=st.lerp(end,u);setP(rayP,i,p.x,p.y,p.z,(rnd(i,504)<amt?1:0)*ss(0,.08,u)*(1-ss(.9,1,u)));}rayP.instanceMatrix.needsUpdate=true;}
anchors.dayA=new THREE.Object3D();anchors.nightA=new THREE.Object3D();anchors.globe=new THREE.Object3D();anchors.rayIn=new THREE.Object3D();space.add(anchors.dayA,anchors.nightA,anchors.globe,anchors.rayIn);
function sideAnchors(){const cd=cam.position.clone().normalize();anchors.dayA.position.copy(SUND.clone().multiplyScalar(.8).addScaledVector(cd,.7).normalize().multiplyScalar(R*.95));
 anchors.nightA.position.copy(SUND.clone().multiplyScalar(-.8).addScaledVector(cd,.7).normalize().multiplyScalar(R*.95));
 const camUp=V(0,1,0).applyQuaternion(cam.quaternion),camR=V(1,0,0).applyQuaternion(cam.quaternion);anchors.globe.position.copy(camUp.multiplyScalar(R*.72).addScaledVector(camR,R*.62).addScaledVector(cd,R*.2));}

// ================= room: lattu, lamp + kid face, torch-and-ball =================
const room=makeRoom({back:'#c7b8f5',left:'#a7e3d0',floor:'#e8b77a'});room.position.set(200,0,0);
const rug=mesh(new THREE.CircleGeometry(1.4,40),M('#f9a8d4',{roughness:.95}),room,[.9,.005,.9],[-Math.PI/2,0,0]);rug.castShadow=false;
// lattu (spinning top)
const lattu=new THREE.Group();lattu.position.set(.9,0,1.0);room.add(lattu);const lt=new THREE.Group();lattu.add(lt);
{const pts=[[0,0],[.02,.01],[.05,.05],[.15,.15],[.2,.22],[.19,.27],[.12,.31],[.03,.33],[.02,.43],[0,.44]].map(([x,y])=>new THREE.Vector2(x,y));
 mesh(new THREE.LatheGeometry(pts,40),M('#ef4444',{roughness:.45}),lt);
 mesh(new THREE.TorusGeometry(.2,.018,8,40),M('#facc15'),lt,[0,.23,0],[Math.PI/2,0,0]);mesh(new THREE.TorusGeometry(.13,.014,8,40),M('#3b82f6'),lt,[0,.3,0],[Math.PI/2,0,0]);
 for(let i=0;i<4;i++){const a=i/4*Math.PI*2;mesh(new THREE.SphereGeometry(.035,10,8),M(['#facc15','#22c55e','#3b82f6','#ffffff'][i]),lt,[Math.cos(a)*.17,.17,Math.sin(a)*.17]);}
 mesh(new THREE.CylinderGeometry(.004,.004,.02,6),M('#6b7280',{metalness:.7}),lt,[0,-.005,0]);}
anchor('lattu',lattu,[0,.38,0]);
// table, torch, ball on a stand
const table=new THREE.Group();table.position.set(0,0,-1.2);room.add(table);
mesh(new THREE.BoxGeometry(2.6,.08,1.3),M('#b7794a',{roughness:.6}),table,[0,.74,0]);for(const [x,z] of [[-1.2,-.55],[1.2,-.55],[-1.2,.55],[1.2,.55]])mesh(new THREE.BoxGeometry(.08,.72,.08),M('#8b5a2b'),table,[x,.36,z]);
const torch=new THREE.Group();torch.position.set(-.95,.86,0);table.add(torch);
mesh(new THREE.CylinderGeometry(.06,.06,.42,20),M('#2563eb',{roughness:.4}),torch,[0,0,0],[0,0,Math.PI/2]);
mesh(new THREE.CylinderGeometry(.1,.065,.14,20),M('#1e40af',{roughness:.35}),torch,[.27,0,0],[0,0,Math.PI/2]);
const lens=mesh(new THREE.CircleGeometry(.09,24),B('#fffbe6'),torch,[.341,0,0],[0,Math.PI/2,0]);lens.castShadow=false;
mesh(new THREE.BoxGeometry(.06,.03,.05),M('#f97316'),torch,[-.05,.065,0]);
anchors.torch=torch;
const BR=.3;const ballStand=new THREE.Group();ballStand.position.set(.45,.78,0);table.add(ballStand);
mesh(new THREE.CylinderGeometry(.14,.16,.04,24),M('#64748b'),ballStand,[0,0,0]);mesh(new THREE.CylinderGeometry(.015,.015,.15,8),M('#94a3b8',{metalness:.6}),ballStand,[0,.09,0]);
const ballG=new THREE.Group();ballG.position.set(0,.16+BR,0);ballStand.add(ballG);
const ballTex=(()=>{const cv=document.createElement('canvas');cv.width=512;cv.height=256;const c=cv.getContext('2d');c.fillStyle='#38bdf8';c.fillRect(0,0,512,256);
 c.fillStyle='#4ade80';for(let i=0;i<9;i++){c.beginPath();c.ellipse(rnd(i,601)*512,40+rnd(i,602)*176,25+rnd(i,603)*40,15+rnd(i,604)*25,rnd(i,605),0,Math.PI*2);c.fill();}
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;})();
const ballMesh=mesh(new THREE.SphereGeometry(BR,48,32),M('#ffffff',{map:ballTex,roughness:.5}),ballG);
const sticker=mesh(new THREE.CylinderGeometry(.06,.06,.01,24),M('#ef4444',{roughness:.5}),ballG,[0,0,BR+.002],[Math.PI/2,0,0]);
anchor('sticker',ballG,[0,0,BR]);anchor('ballTop',ballStand,[0,.16+BR*1.9,0]);
anchor('ballLit',ballStand,[-BR*.75,.16+BR,BR*.6]);anchor('ballDark',ballStand,[BR*.75,.16+BR*1.25,BR*.55]);
const spot=new THREE.SpotLight('#fff3c4',0,7,.32,.35,1.2);spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);torch.add(spot);spot.position.set(.34,0,0);spot.target=ballG;
const beam=mesh(new THREE.CylinderGeometry(BR*1.05,.09,1.06,32,1,true),B('#fef9c3',{transparent:true,opacity:.1,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}),table,[-.07,.86+.08,0],[0,0,Math.PI/2]);beam.castShadow=false;
const rkid=makeKid(room,'#22c55e');
// lamp next to the kid (for the cheek comparison)
const lamp=new THREE.Group();room.add(lamp);
mesh(new THREE.CylinderGeometry(.12,.15,.05,20),M('#475569'),lamp,[0,.0,0]);mesh(new THREE.CylinderGeometry(.015,.015,1.0,8),M('#94a3b8',{metalness:.6}),lamp,[0,.5,0]);
mesh(new THREE.CylinderGeometry(.1,.2,.22,24,1,true),M('#fbbf24',{side:THREE.DoubleSide,emissive:'#f59e0b',emissiveIntensity:.5}),lamp,[0,1.05,0]);
const bulbL=mesh(new THREE.SphereGeometry(.06,16,12),B('#fffbe6'),lamp,[0,.98,0]);bulbL.castShadow=false;
const lampLight=new THREE.PointLight('#fff1c2',0,4,1.3);lampLight.position.set(0,.98,0);lamp.add(lampLight);
anchor('lamp',lamp,[0,1.1,0]);
anchors.cheekLit=new THREE.Object3D();anchors.cheekDark=new THREE.Object3D();rkid.add(anchors.cheekLit,anchors.cheekDark);anchors.cheekLit.position.set(.15,.93,.13);anchors.cheekDark.position.set(-.15,.93,.13);

// ================= outdoor: horizon sun + moving-train comparison =================
const land=new THREE.Group();land.position.set(-200,0,0);scene.add(land);
mesh(new THREE.PlaneGeometry(400,400),M('#7cc95a',{roughness:.95}),land,[0,0,0],[-Math.PI/2,0,0]).castShadow=false;
for(const [x,z,s,c] of [[-14,-24,6,'#5aa642'],[-4,-28,8,'#68b04c'],[9,-25,7,'#5aa642'],[20,-30,9,'#74b85a'],[-24,-30,8,'#68b04c']]){const h=mesh(new THREE.SphereGeometry(1,24,16),M(c,{roughness:.95}),land,[x,-s*.35,z]);h.scale.set(s*1.4,s*.6,s*.5);h.castShadow=false;}
const hsun=new THREE.Group();land.add(hsun);mesh(new THREE.SphereGeometry(1.4,32,24),B('#fde047'),hsun).castShadow=false;const hhalo=mesh(new THREE.SphereGeometry(2.2,32,24),B('#fef08a',{transparent:true,opacity:.3,depthWrite:false}),hsun);hhalo.castShadow=false;
anchor('east',land,[-15,1.2,-24]);anchor('west',land,[15,1.2,-24]);
// track
const trackG=new THREE.Group();land.add(trackG);for(const z of [-.38,.38])mesh(new THREE.BoxGeometry(60,.05,.06),M('#9ca3af',{metalness:.7,roughness:.3}),trackG,[0,.13,z]);
const sleepers=[];for(let i=0;i<70;i++)sleepers.push(mesh(new THREE.BoxGeometry(.18,.06,1.1),M('#78350f'),trackG,[0,.08,0]));
mesh(new THREE.BoxGeometry(60,.06,1.6),M('#a8a29e',{roughness:1}),trackG,[0,.03,0]).castShadow=false;
// trees (scroll backwards past the train)
function tree(s){const g=new THREE.Group();g.scale.setScalar(s);land.add(g);mesh(new THREE.CylinderGeometry(.09,.13,.9,10),M('#8b5a2b'),g,[0,.45,0]);
 for(const [dx,dy,dz,r] of [[0,1.2,0,.5],[.3,1.05,.05,.34],[-.28,1.08,-.05,.35],[0,1.55,0,.32]])mesh(new THREE.SphereGeometry(r,16,12),M('#2f9e44',{roughness:.85}),g,[dx,dy,dz]);return g;}
const trees=[];for(let i=0;i<14;i++){const t=tree(.9+rnd(i,701)*.6);t.userData={x0:i*2.2+rnd(i,702)*.8,z:-2.2-rnd(i,703)*2.4,span:30.8};trees.push(t);}
function placeTrees(off){trees.forEach(o=>{const {x0,z,span}=o.userData;o.position.set(((x0-off)%span+span)%span-span/2,0,z);});}
anchors.treeRun=new THREE.Object3D();land.add(anchors.treeRun);
// train: engine + coach with window opening and a kid looking out
const train=new THREE.Group();land.add(train);
const coach=new THREE.Group();coach.position.set(-.4,0,0);train.add(coach);
const red=M('#ef4444',{roughness:.5}),cream=M('#fef3c7'),blueT=M('#2563eb',{roughness:.5});
mesh(new THREE.BoxGeometry(3.2,.45,1.2),red,coach,[0,.575,0]);mesh(new THREE.BoxGeometry(3.3,.12,1.3),cream,coach,[0,1.56,0]);mesh(new THREE.BoxGeometry(3.2,.15,1.2),red,coach,[0,1.425,0]);
for(const x of [-1.55,-.55,.45,1.55])mesh(new THREE.BoxGeometry(.18,.55,1.2),red,coach,[x,1.075,0]);
mesh(new THREE.BoxGeometry(3.2,.55,.02),M('#1e3a5f',{roughness:.8}),coach,[0,1.075,-.5]);
mesh(new THREE.BoxGeometry(3.22,.05,1.22),cream,coach,[0,.8,0]);
const tkid=makeKid(coach,'#a855f7');tkid.scale.setScalar(.62);tkid.position.set(-.05,.44,.05);tkid.rotation.y=-.25;
const eng=new THREE.Group();eng.position.set(2.15,0,0);train.add(eng);
mesh(new THREE.BoxGeometry(1.0,1.15,1.2),blueT,eng,[-.25,.95,0]);mesh(new THREE.CylinderGeometry(.42,.42,1.2,24),blueT,eng,[.55,.85,0],[0,0,Math.PI/2]);
mesh(new THREE.CylinderGeometry(.1,.14,.4,16),M('#1f2937'),eng,[.8,1.4,0]);mesh(new THREE.BoxGeometry(1.2,.12,1.3),cream,eng,[-.25,1.58,0]);
mesh(new THREE.CircleGeometry(.14,20),B('#fef9c3'),eng,[1.16,.85,0],[0,Math.PI/2,0]);mesh(new THREE.BoxGeometry(.4,.36,.02),M('#bae6fd',{emissive:'#e0f2fe',emissiveIntensity:.2}),eng,[-.25,1.15,.61]);
const wheels=[];for(const x of [-1.6,-.6,.6,1.6,2.0,2.8])for(const z of [-.5,.5]){const w=mesh(new THREE.CylinderGeometry(.24,.24,.1,20),M('#1f2937',{roughness:.5}),train,[x-.4,.3,z],[Math.PI/2,0,0]);
 mesh(new THREE.BoxGeometry(.3,.05,.11),M('#facc15'),w,[0,0,0]);wheels.push(w);}
anchor('trainA',eng,[.6,1.6,0]);
const smoke=particles(40,.12,'#f1f5f9',land);smoke.userData.mat.opacity=.8;

// ================= helpers =================
function aimSun(p,q){sun.position.set(...p);sun.target.position.set(...q);sun.target.updateMatrixWorld();}
function reset(){space.visible=true;room.visible=false;land.visible=false;bg(SPACE);hemi.intensity=.42;sun.intensity=1.8;fill.intensity=.25;aimSun(SUNP.toArray(),[0,0,0]);
 earthMat.uniforms.flatK.value=0;sunG.visible=true;sunG.scale.setScalar(1);axis.visible=false;caps.forEach(c=>c.visible=false);ringG.visible=false;rayP.visible=false;
 pinIN.visible=false;pinUS.visible=false;houseG.visible=true;spinG.rotation.y=0;spot.intensity=0;beam.visible=false;lampLight.intensity=0;lamp.visible=false;rkid.visible=false;
 lattu.visible=true;ballG.rotation.set(0,0,0);train.visible=true;smoke.visible=false;hsun.visible=true;hemi.color.set('#fff6e0');hemi.groundColor.set('#c79a6b');}
function common(t){spikes.rotation.z=t*.12;halo.scale.setScalar(1+.04*Math.sin(t*2));halo2.scale.setScalar(1+.05*Math.sin(t*1.3+1));}
function post(t){if(!space.visible)return;sideAnchors();
 const hn=V(0,1,0).applyQuaternion(houseG.getWorldQuaternion(new THREE.Quaternion()));const night=1-ss(-.1,.15,hn.dot(SUND));winMat.emissiveIntensity=1.4*night;
 ekid.userData.pose(t,{happy:1});}
function ringSpin(t,k=1){ringG.visible=k>0;ringG.rotation.y=t*.4;ringG.scale.setScalar(.6+.4*k);}
function axisShow(k){axis.visible=k>0;axis.scale.set(1,Math.max(.001,k),1);caps.forEach(c=>{c.visible=k>.95;});}
// piecewise linear through keys [[t,v],...]
function keyed(t,keys){if(t<=keys[0][0])return keys[0][1];for(let i=0;i<keys.length-1;i++){const [a,va]=keys[i],[b,vb]=keys[i+1];if(t<=b){const u=(t-a)/Math.max(1e-3,b-a);return va+(vb-va)*(u*u*(3-2*u)*.5+u*.5);}}return keys[keys.length-1][1];}
const D=Math.PI/180;
function roomDay(){space.visible=false;room.visible=true;bg('#c7b8f5');hemi.intensity=1.05;sun.intensity=1.4;fill.intensity=.55;aimSun([203,6,4],[200,0,0]);}
function roomDark(){space.visible=false;room.visible=true;bg('#1e1b3a');hemi.intensity=.17;hemi.color.set('#c7d2fe');hemi.groundColor.set('#312e81');sun.intensity=0;fill.intensity=.06;aimSun([203,6,4],[200,0,0]);}
function outside(sky){space.visible=false;land.visible=true;bg(sky);hemi.intensity=1.1;sun.intensity=1.5;fill.intensity=.5;aimSun([-196,7,6],[-200,0,0]);}

const SH={};
SH.intro=(t,d,c)=>{common(t);spinG.rotation.y=spinFor(IN[0],IN[1],-.35)+t*.06;rays(t,.8);
 camPath(t,[[0,[2.5,3.4,15],[-3.2,.3,-1]],[d*.6,[.4,1.8,9.4],[-2.6,.2,-.8]],[d,[-.4,1.2,7.6],[-2.0,.15,-.5]]]);
 titleOverlay(t,d,'दिन और रात क्यों होते हैं?','3D में देखो घूमती धरती और सूरज');};
SH.ball=(t,d,c)=>{common(t);sunG.visible=false;earthMat.uniforms.flatK.value=1;aimSun([4,6,9],[0,0,0]);hemi.intensity=.9;
 const camDir=V(.25,.55,1).normalize();spinG.rotation.y=spinFor(IN[0],IN[1],0,camDir)-.25+t*.012;tilt.updateMatrixWorld(true);
 const hp=anchors.house.getWorldPosition(V(0,0,0));const hn=hp.clone().normalize();const b0=cueT(c,'back',d*.2),g0=cueT(c,'ball',d*.4);
 // close-up: camera just above the house, looking across the "flat" ground; then pull back to the full ball
 const tang=V(0,1,0).cross(hn).normalize();const near=hp.clone().addScaledVector(hn,.3).addScaledVector(tang,.5).addScaledVector(V(0,0,1),.25);
 const mid=hn.clone().multiplyScalar(R+1.6).addScaledVector(tang,.5);const far=V(.9,.75,6.2);
 const u1=ss(b0,b0+2.4,t),u2=ss(b0+1.6,g0+.6,t);let p=near.clone().lerp(mid,u1).lerp(far,u2);const q=hp.clone().addScaledVector(hn,-.03).lerp(V(0,.05,0),ss(b0,g0,t));
 setCam(p.toArray(),q.toArray());sideAnchors();};
SH.spin=(t,d,c)=>{const e0=cueT(c,'earth',d*.2),a0=cueT(c,'axis',d*.4),n0=cueT(c,'north',d*.6),r0=cueT(c,'round',d*.75),dy=cueT(c,'day',d*.9);
 if(t<e0){roomDay();lt.rotation.y=t*7;lattu.rotation.set(Math.sin(t*2.3)*.06,0,Math.cos(t*2.3)*.06);rkid.visible=false;
  setCam(orbit([200.9,.25,1.0],1.45,.45,.55+t*.05),[200.9,.25,1.0]);return;}
 common(t);sunG.visible=false;earthMat.uniforms.flatK.value=1;aimSun([4,6,9],[0,0,0]);hemi.intensity=.9;
 spinG.rotation.y=spinFor(IN[0],IN[1],0,V(.3,.2,1).normalize())-1.2+(t-e0)*.35;axisShow(ss(a0-.3,a0+1.5,t));ringSpin(t,ss(r0-.4,r0+.8,t));
 camPath(t,[[e0,[1.0,1.0,5.4],[0,0,0]],[a0,[.8,1.2,6.0],[0,.1,0]],[n0-.3,[1.4,1.8,6.6],[0,.3,0]],[n0+3,[1.6,.2,7.0],[0,-.1,0]],[r0,[1.2,1.6,7.0],[0,0,0]],[d,[.6,2.4,7.0],[0,0,0]]]);};
SH.sunlight=(t,d,c)=>{const s0=cueT(c,'sun',d*.05),l0=cueT(c,'light',d*.2),dy=cueT(c,'day',d*.4),nt=cueT(c,'night',d*.55),lp=cueT(c,'lamp',d*.7),ey=cueT(c,'eyes',d*.88);
 if(t>=lp&&t<ey){roomDark();rkid.visible=true;rkid.position.set(-.6,0,.6);rkid.rotation.set(0,0,0);rkid.userData.pose(t,{happy:.9});lattu.visible=false;
  lamp.visible=true;lamp.position.set(-.05,0,.7);lampLight.intensity=3.2*ss(lp,lp+.6,t);
  camPath(t,[[lp,[198.9,1.35,2.6],[199.6,.9,.6]],[lp+2,[199.3,1.12,2.05],[199.55,.92,.6]],[ey,[199.28,1.1,2.0],[199.55,.92,.6]]]);return;}
 common(t);spinG.rotation.y=spinFor(IN[0],IN[1],-.6)+t*.05;const k=ss(s0-.3,s0+1,t);sunG.scale.setScalar(.05+.95*k);
 earthMat.uniforms.flatK.value=1-ss(l0,l0+1.5,t);rays(t,ss(l0-.5,l0+.8,t));
 camPath(t,[[0,[1.5,2.4,9.4],[-2.6,.3,-1]],[l0+1,[1.0,2.2,9.6],[-3.2,.3,-1]],[dy-.5,[-1.5,1.3,6.4],[-.5,.05,0]],[nt,[-1.2,1.2,6.0],[-.3,0,0]],[ey-.1,[-1.2,1.2,6.0],[-.3,0,0]],[ey+.1,[-.5,1.6,8.4],[-4.2,.4,-1.6]],[d,[-.8,1.5,8.0],[-4.6,.45,-1.6]]]);
 sideAnchors();};
SH.morning=(t,d,c)=>{common(t);const n0=cueT(c,'night',d*.25),m0=cueT(c,'morning',d*.45),no=cueT(c,'noon',d*.6),ev=cueT(c,'evening',d*.8),ag=cueT(c,'again',d*.9);
 const H=keyed(t,[[0,-215*D],[n0,-165*D],[m0,-88*D],[no,0],[ev,88*D],[ag,150*D],[d,185*D]]);spinG.rotation.y=spinFor(IN[0],IN[1],H);tilt.updateMatrixWorld(true);common(t);
 rays(t,.7);const camK=[[0,[1.5,5.0,3.9],[-.1,.15,0]],[d,[1.0,4.8,3.1],[-.1,.15,0]]];camPath(t,camK);
 anchors.rayIn.position.copy(SUND.clone().multiplyScalar(R*1.9).add(V(0,.35,.4)));};
SH.still=(t,d,c)=>{const r0=cueT(c,'rise',d*.03),s0=cueT(c,'set',d*.12),no=cueT(c,'no',d*.25),st=cueT(c,'still',d*.3),tr=cueT(c,'train',d*.45),tp=cueT(c,'trees',d*.55),e0=cueT(c,'earth',d*.72),dr=cueT(c,'dir',d*.85);
 if(t<no){const u=ss(Math.max(0,r0-1),s0+1.8,t);const a=Math.PI*(1-u);const h=Math.sin(a);hsun.position.set(Math.cos(a)*16,h*8.5-.6,-26);
  const sky=new THREE.Color('#fb923c').lerp(new THREE.Color('#8fd3fb'),ss(.15,.6,h));outside(sky);hemi.intensity=.55+.6*ss(0,.6,h);sun.intensity=.4+1.1*ss(0,.6,h);train.visible=false;placeTrees(0);
  setCam([-200,1.3,7],[-200,3.2,-10]);return;}
 if(t>=tr&&t<e0){outside('#8fd3fb');hsun.position.set(-6,9,-30);const sp=4.2;const off=t*sp;
  placeTrees(off);
  const best=trees.reduce((b,o)=>Math.abs(o.position.x+1.5)<Math.abs(b.position.x+1.5)?o:b);anchors.treeRun.position.set(best.position.x,best.scale.x*1.7,best.position.z);
  sleepers.forEach((s,i)=>s.position.x=((i*.5-off)%35+35)%35-17.5);wheels.forEach(w=>w.rotation.y=-t*sp/.24);train.position.y=.01*Math.sin(t*14);
  smoke.visible=true;for(let i=0;i<40;i++){const ph=(rnd(i,801)+t*.6)%1;setP(smoke,i,2.95-ph*3.2+(rnd(i,802)-.5)*.2,1.65+ph*1.1,(rnd(i,803)-.5)*.3,(.6+ph*1.4)*(1-ss(.8,1,ph)));}smoke.instanceMatrix.needsUpdate=true;
  tkid.userData.pose(t,{happy:1,wind:.6});
  camPath(t,[[tr,[-197.5,1.9,6.6],[-199.6,1.1,0]],[tp,[-198.6,1.6,5.8],[-200.3,1.1,0]],[e0,[-199.2,1.5,5.4],[-200.4,1.1,0]]]);return;}
 common(t);spinG.rotation.y=spinFor(IN[0],IN[1],-.5)+(t-no)*.3;ringSpin(t,t>=e0||t<tr?1:0);
 if(t<tr)camPath(t,[[no,[1.6,2.0,9.6],[-3.0,.3,-1]],[tr,[.8,2.4,9.8],[-3.2,.3,-1]]]);
 else camPath(t,[[e0,[2.0,2.6,6.4],[0,0,0]],[d,[1.2,3.2,6.0],[0,0,0]]]);};
SH.torch=(t,d,c)=>{roomDark();const to=cueT(c,'torch',d*.08),so=cueT(c,'sun',d*.14),b0=cueT(c,'ball',d*.24),k0=cueT(c,'sticker',d*.32),sp=cueT(c,'spin',d*.45),hf=cueT(c,'half',d*.55),dy=cueT(c,'day',d*.7),nt=cueT(c,'night',d*.8);
 const on=ss(to-.2,to+.3,t);spot.intensity=26*on;beam.visible=on>0;beam.material.opacity=.11*on;lens.material.color.set(on>.5?'#fffbe6':'#94a3b8');lattu.visible=false;
 sticker.visible=t>k0-.2;sticker.scale.setScalar(ss(k0-.2,k0+.3,t)+.001);
 const rot=keyed(t,[[0,0],[sp,0],[dy,1.5*Math.PI],[nt,2.5*Math.PI],[d,2.5*Math.PI+(d-nt)*.6]]);ballG.rotation.y=rot;
 rkid.visible=true;rkid.position.set(1.25,0,-2.2);rkid.rotation.set(0,-.45,0);rkid.userData.pose(t,{happy:1,reach:t>sp?.8:0});
 camPath(t,[[0,[202.6,2.4,2.8],[200,1.0,-1.2]],[so,[201.4,1.7,1.6],[199.4,1.0,-1.2]],[b0,[201.4,1.7,1.6],[199.6,1.05,-1.2]],[k0,[200.75,1.45,.25],[200.45,1.1,-1.2]],[sp,[200.75,1.45,.25],[200.45,1.1,-1.2]],[hf,[200.35,1.6,.55],[200.3,1.05,-1.2]],[d,[200.55,1.55,.5],[200.4,1.05,-1.2]]]);};
SH.world=(t,d,c)=>{common(t);const i0=cueT(c,'india',d*.05),u0=cueT(c,'usa',d*.15),no=cueT(c,'noon',d*.3),hf=cueT(c,'half',d*.55),fl=cueT(c,'flip',d*.68),ph=cueT(c,'phone',d*.85);
 const H=keyed(t,[[0,-50*D],[no,0],[hf,0],[fl+.6,180*D],[d,195*D]]);spinG.rotation.y=spinFor(IN[0],IN[1],H);rays(t,.7);
 pinIN.visible=t>i0-.3;pinIN.scale.setScalar(ss(i0-.3,i0+.3,t)+.001);pinUS.visible=t>u0-.3;pinUS.scale.setScalar(ss(u0-.3,u0+.3,t)+.001);
 camPath(t,[[0,[2.8,3.2,6.0],[0,0,0]],[u0,[1.4,6.2,3.6],[0,.1,0]],[ph,[1.4,6.2,3.6],[0,.1,0]],[d,[3.4,3.6,5.6],[-.4,0,0]]]);};
SH.recap=(t,d,c)=>{common(t);const b0=cueT(c,'ball',d*.06),a0=cueT(c,'axis',d*.18),h0=cueT(c,'hours',d*.3),dy=cueT(c,'day',d*.45),sp=cueT(c,'spin',d*.65),sl=cueT(c,'sleep',d*.8);
 const H=keyed(t,[[0,40*D],[sl-1.5,150*D],[d,185*D]]);spinG.rotation.y=spinFor(IN[0],IN[1],H);tilt.updateMatrixWorld(true);
 axisShow(ss(a0-.3,a0+1,t));ringSpin(t,ss(h0-.3,h0+.6,t));rays(t,.6);
 if(t<sl-.8)camPath(t,[[0,[1.4,1.8,7.4],[-.6,0,0]],[dy-.3,[1.6,1.9,7.2],[-.4,0,0]],[sl-.8,[3.4,2.2,6.2],[0,0,0]]]);
 else{const hp=anchors.house.getWorldPosition(V(0,0,0)),hn=hp.clone().normalize();const u=ss(sl-.8,sl+1.6,t);const p0=V(3.4,2.2,6.2),p1=hp.clone().addScaledVector(hn,1.5).add(V(.5,.5,.4));
  setCam(p0.lerp(p1,u).toArray(),V(0,0,0).lerp(hp,u).toArray());}
 sideAnchors();};
SH.outro=(t,d,c)=>{common(t);spinG.rotation.y=spinFor(IN[0],IN[1],-.5)+t*.08;rays(t,.6);ringSpin(t,1);
 setCam(orbit([-.8,0,0],7.6,1.6,.42+t*.012),[-1.2,0,0]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{common(1);spinG.rotation.y=spinFor(IN[0],IN[1],-.45,V(-.9,.5,5).normalize());rays(1.2,.8);setCam([-.6,.45,5.6],[-1.75,.15,0]);};
for(const k of Object.keys(SH)){const f=SH[k];SH[k]=(t,d,c)=>{f(t,d,c);post(t);};}
run(SH,reset);
