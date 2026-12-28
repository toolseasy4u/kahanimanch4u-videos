import {THREE,scene,cam,hemi,sun,fill,M,B,ss,lerp,rnd,anchors,V,mesh,anchor,tube,setCam,orbit,cueT,camPath,show,bg,particles,setP,makeKid,makeRoom,run,outroOverlay,titleOverlay} from '../lib.js';

// ================= space: sun, earth, moon on its orbit =================
// Sun far on the -x side (light comes along +x). Moon orbit counter-clockwise seen from above:
// phase p=0 new moon (between earth and sun), .25 first quarter, .5 full moon, .75 last quarter.
const R=1.0,RO=3.0,RM=.55;const SUNP=V(-9,0,0);const SUND=V(-1,0,0);const SPACE='#0b1240';
const space=new THREE.Group();scene.add(space);
function starField(parent,c0,rad,n,seed,upper=false){const pos=[],col=[];const c=new THREE.Color();
 for(let i=0;i<n;i++){let u=rnd(i,seed+1)*2-1;if(upper)u=Math.abs(u)*.95+.03;const a=rnd(i,seed+2)*Math.PI*2,r=rad+rnd(i,seed+3)*8,s=Math.sqrt(1-u*u);pos.push(c0.x+r*s*Math.cos(a),c0.y+r*u,c0.z+r*s*Math.sin(a));
  c.setHSL(.55+rnd(i,seed+4)*.12,.6,.75+rnd(i,seed+5)*.25);col.push(c.r,c.g,c.b);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
 const pts=new THREE.Points(g,new THREE.PointsMaterial({size:.17,vertexColors:true,sizeAttenuation:true}));parent.add(pts);return pts;}
starField(space,V(0,0,0),34,1500,0);
// sun
const sunG=new THREE.Group();sunG.position.copy(SUNP);space.add(sunG);
mesh(new THREE.SphereGeometry(1.5,40,30),B('#fde047'),sunG).castShadow=false;
mesh(new THREE.SphereGeometry(1.15,32,24),B('#fff7c2'),sunG,[.35,.1,.7]).castShadow=false;
const halo=mesh(new THREE.SphereGeometry(2.2,32,24),B('#fef08a',{transparent:true,opacity:.22,depthWrite:false}),sunG);halo.castShadow=false;
const halo2=mesh(new THREE.SphereGeometry(3.0,32,24),B('#fb923c',{transparent:true,opacity:.1,depthWrite:false}),sunG);halo2.castShadow=false;
const spikes=new THREE.Group();sunG.add(spikes);for(let i=0;i<14;i++){const a=i/14*Math.PI*2;mesh(new THREE.ConeGeometry(.2,.7,8),B('#facc15'),spikes,[Math.cos(a)*1.9,Math.sin(a)*1.9,0],[0,0,a-Math.PI/2]).castShadow=false;}
spikes.lookAt(V(4,8,9).sub(SUNP));
anchor('sunA',sunG,[0,1.2,0]);
// earth (same drawn texture as the day-and-night video): oceans, continents, ice, clouds + night lights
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
const earthG=new THREE.Group();space.add(earthG);
const earth=new THREE.Mesh(new THREE.SphereGeometry(R,96,64),earthMat);earthG.add(earth);earth.rotation.z=.3;
const atmo=mesh(new THREE.SphereGeometry(R*1.07,48,32),B('#7dd3fc',{transparent:true,opacity:.13,side:THREE.BackSide,depthWrite:false}),earthG);atmo.castShadow=false;
anchor('earthA',earthG,[0,R*.75,0]);
function localDir(lat,lon){const ph=(lon/360+.5)*Math.PI*2,th=(90-lat)*Math.PI/180;return V(-Math.cos(ph)*Math.sin(th),Math.cos(th),Math.sin(ph)*Math.sin(th));}
// moon texture: grey rock, darker "seas", lots of craters
const moonTex=(()=>{const cw=1024,chh=512,cv=document.createElement('canvas');cv.width=cw;cv.height=chh;const c=cv.getContext('2d');
 c.fillStyle='#d6d1c7';c.fillRect(0,0,cw,chh);
 const blot=(x,y,rx,ry,col)=>{const g=c.createRadialGradient(x,y,0,x,y,rx);g.addColorStop(0,col);g.addColorStop(1,'rgba(0,0,0,0)');c.save();c.translate(x,y);c.scale(1,ry/rx);c.translate(-x,-y);c.fillStyle=g;c.fillRect(x-rx,y-rx,rx*2,rx*2);c.restore();};
 for(let i=0;i<14;i++)blot(rnd(i,11)*cw,120+rnd(i,12)*270,60+rnd(i,13)*110,40+rnd(i,14)*60,'rgba(140,136,128,.75)');
 for(let i=0;i<240;i++){const x=rnd(i,21)*cw,y=30+rnd(i,22)*(chh-60),r=3+Math.pow(rnd(i,23),3)*34;crater(x,y,r);}
 function crater(x,y,r){c.fillStyle='rgba(120,114,106,.55)';c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
  c.strokeStyle='rgba(248,244,236,.75)';c.lineWidth=Math.max(1.5,r*.22);c.beginPath();c.arc(x+r*.12,y+r*.12,r*.92,Math.PI*.9,Math.PI*1.9);c.stroke();
  c.strokeStyle='rgba(90,84,78,.5)';c.lineWidth=Math.max(1,r*.15);c.beginPath();c.arc(x-r*.06,y-r*.06,r*.9,Math.PI*-.1,Math.PI*.9);c.stroke();}
 for(const [lo,la,r] of [[20,15,46],[-40,-25,38],[95,30,34],[-120,10,40],[150,-20,36]])crater((lo+180)/360*cw,(90-la)/180*chh,r);
 const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;})();
const ballTex=(()=>{const cv=document.createElement('canvas');cv.width=256;cv.height=128;const c=cv.getContext('2d');c.fillStyle='#f8f6f0';c.fillRect(0,0,256,128);
 c.strokeStyle='#e5e1d8';c.lineWidth=3;c.beginPath();c.moveTo(0,64);c.bezierCurveTo(64,30,192,98,256,64);c.stroke();const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;})();
// moon shader: a crisp lit half facing sunDir (light ignores everything else, like the real sun on the moon)
const moonVS=`varying vec2 vUv;varying vec3 vN;void main(){vUv=uv;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.);}`;
const moonFS=`uniform sampler2D map;uniform vec3 sunDir;uniform float amb;uniform float lightK;uniform float alpha;uniform vec3 tint;varying vec2 vUv;varying vec3 vN;
void main(){vec3 n=normalize(vN);float d=dot(n,normalize(sunDir));float l=smoothstep(-.035,.06,d)*lightK;vec3 c=texture2D(map,vUv).rgb;
vec3 col=c*amb+tint*amb*.6+c*tint*l*(.78+.42*max(d,0.));gl_FragColor=vec4(col,alpha);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`;
function moonMat(o={}){const a=o.alpha===undefined?1:o.alpha;return new THREE.ShaderMaterial({uniforms:{map:{value:o.map||moonTex},sunDir:{value:SUND.clone()},amb:{value:o.amb===undefined?.06:o.amb},lightK:{value:1},alpha:{value:a},tint:{value:new THREE.Color(o.tint||'#fffaf0')}},
 vertexShader:moonVS,fragmentShader:moonFS,transparent:a<1,depthWrite:a>=1});}
function moonAt(p){const a=Math.PI+p*Math.PI*2;return V(Math.cos(a)*RO,0,-Math.sin(a)*RO);}
const moonG=new THREE.Group();space.add(moonG);const mMat=moonMat({amb:.07});
const moonMesh=new THREE.Mesh(new THREE.SphereGeometry(RM,72,48),mMat);moonG.add(moonMesh);
anchor('moonA',moonG,[0,RM*.7,0]);anchor('craterA',moonMesh,localDir(15,20).multiplyScalar(RM).toArray());
function placeMoon(p){const q=moonAt(p);moonG.position.copy(q);moonMesh.rotation.y=Math.atan2(-q.z,q.x)*0+Math.PI*2*p+2.4;return q;}
// dotted orbit path
const NO=110;const orbDots=particles(NO,.022,'#e0e7ff',space);orbDots.userData.mat.opacity=.55;
for(let i=0;i<NO;i++){const q=moonAt(i/NO);setP(orbDots,i,q.x,q.y,q.z,1);}orbDots.instanceMatrix.needsUpdate=true;
anchors.orbitA=new THREE.Object3D();space.add(anchors.orbitA);
// ghost moons at 8 places on the orbit: every one is lit on the sun side
const ghosts=[];for(let k=0;k<8;k++){const g=new THREE.Mesh(new THREE.SphereGeometry(RM*.92,48,32),moonMat({alpha:.75,amb:.12}));g.position.copy(moonAt(k/8));space.add(g);ghosts.push(g);}
anchor('ghostA',ghosts[3],[0,RM*.7,0]);
// sight line from earth to the moon (yellow dots)
const NS=18;const sight=particles(NS,.04,'#fde047',space);
function sightLine(t,amt,to,sc=1){sight.visible=amt>0;if(!amt)return;const d=to.clone().normalize();for(let i=0;i<NS;i++){const u=((i/NS)+t*.25)%1;const p=d.clone().multiplyScalar(R*1.12+(to.length()-RM*1.15-R*1.12)*u);setP(sight,i,p.x,p.y,p.z,sc*amt*(1-ss(.85,1,u))*ss(0,.1,u));}sight.instanceMatrix.needsUpdate=true;}
// light beams: sun->moon, sun->earth, moon->earth (bounced)
const NB=150;const beams=['#fde68a','#fde68a','#e0f2fe'].map(col=>{const p=particles(NB,.035,col,space);p.userData.mat.opacity=.85;p.visible=false;return p;});
function beam(im,t,from,to,r,amt,seed){im.visible=amt>0;if(!amt)return;const dir=to.clone().sub(from);const len=dir.length();dir.normalize();const side=V(0,1,0).cross(dir);if(side.lengthSq()<1e-4)side.set(1,0,0);side.normalize();const up=dir.clone().cross(side).normalize();
 for(let i=0;i<NB;i++){const u=(rnd(i,501+seed)+t*2.6/len)%1;const a=rnd(i,502+seed)*Math.PI*2,rr=Math.sqrt(rnd(i,503+seed))*r;const p=from.clone().addScaledVector(dir,len*u).addScaledVector(side,Math.cos(a)*rr).addScaledVector(up,Math.sin(a)*rr);
  setP(im,i,p.x,p.y,p.z,(rnd(i,504+seed)<amt?1:0)*ss(0,.05,u)*(1-ss(.93,1,u)));}im.instanceMatrix.needsUpdate=true;}
anchors.rayIn=new THREE.Object3D();anchors.rayOut=new THREE.Object3D();anchors.toSun=new THREE.Object3D();space.add(anchors.rayIn,anchors.rayOut,anchors.toSun);
function lightBeams(t,kMoon,kEarth,kBounce){const mp=moonG.position.clone();const st=SUNP.clone().add(V(1.7,0,0));
 beam(beams[0],t,st,mp.clone().add(V(-RM*.35,0,0)),RM*.8,kMoon,0);beam(beams[1],t,st,V(-R*.4,0,0),R*.8,kEarth,40);
 const ep=mp.clone().normalize().multiplyScalar(R*1.05);beam(beams[2],t,mp.clone().addScaledVector(mp.clone().normalize(),-RM),ep,RM*.35,kBounce,80);
 anchors.rayIn.position.copy(st.clone().lerp(mp,.55));anchors.rayOut.position.copy(mp.clone().lerp(ep,.5));}
// side anchors (lit / dark half) relative to the camera
anchors.moonLit=new THREE.Object3D();anchors.moonDark=new THREE.Object3D();anchors.earthDay=new THREE.Object3D();anchors.earthNight=new THREE.Object3D();anchors.litSide=new THREE.Object3D();anchors.darkSide=new THREE.Object3D();
space.add(anchors.moonLit,anchors.moonDark,anchors.earthDay,anchors.earthNight,anchors.litSide,anchors.darkSide);
function sideAnchors(){const mp=moonG.position;const cm=cam.position.clone().sub(mp).normalize(),ce=cam.position.clone().normalize();
 anchors.moonLit.position.copy(mp.clone().add(SUND.clone().multiplyScalar(.8).addScaledVector(cm,.7).normalize().multiplyScalar(RM*.9)));
 anchors.moonDark.position.copy(mp.clone().add(SUND.clone().multiplyScalar(-.8).addScaledVector(cm,.7).normalize().multiplyScalar(RM*.9)));
 anchors.earthDay.position.copy(SUND.clone().multiplyScalar(.8).addScaledVector(ce,.7).normalize().multiplyScalar(R*.9));
 anchors.earthNight.position.copy(SUND.clone().multiplyScalar(-.8).addScaledVector(ce,.7).normalize().multiplyScalar(R*.9));
 anchors.litSide.position.copy(mp.clone().add(V(-RM*.95,RM*.25,0)));anchors.darkSide.position.copy(mp.clone().add(V(RM*.7,-RM*.2,RM*.5)));
 anchors.toSun.position.copy(mp.clone().add(V(-1.25,.15,0)));}

// ================= sky view: what we see from home at night =================
const SKY=V(300,0,0);const sky=new THREE.Group();sky.position.copy(SKY);scene.add(sky);
const skyStars=starField(sky,V(0,0,0),30,900,700,true);
mesh(new THREE.CircleGeometry(60,48),M('#2f6b3f',{roughness:1}),sky,[0,0,0],[-Math.PI/2,0,0]).castShadow=false;
for(const [x,z,s,c] of [[-14,-22,7,'#285c37'],[-3,-26,9,'#2c6a3c'],[10,-24,8,'#245432'],[22,-28,10,'#2c6a3c']]){const h=mesh(new THREE.SphereGeometry(1,24,16),M(c,{roughness:1}),sky,[x,-s*.35,z]);h.scale.set(s*1.4,s*.55,s*.5);h.castShadow=false;}
const skyHouse=new THREE.Group();skyHouse.position.set(-2.6,0,-2.2);skyHouse.rotation.y=.35;sky.add(skyHouse);
mesh(new THREE.BoxGeometry(1.6,1.1,1.3),M('#fde68a'),skyHouse,[0,.55,0]);const sroof=mesh(new THREE.ConeGeometry(1.3,.8,4),M('#dc2626',{roughness:.7}),skyHouse,[0,1.5,0],[0,Math.PI/4,0]);sroof.scale.set(1,1,.85);
mesh(new THREE.BoxGeometry(.36,.6,.04),M('#92400e'),skyHouse,[.35,.3,.66]);mesh(new THREE.BoxGeometry(.38,.32,.04),M('#fde047',{emissive:'#fbbf24',emissiveIntensity:1.2}),skyHouse,[-.38,.68,.66]);
const sTree=new THREE.Group();sTree.position.set(2.4,0,-3);sky.add(sTree);mesh(new THREE.CylinderGeometry(.12,.18,1.3,10),M('#7c4a22'),sTree,[0,.65,0]);
for(const [dx,dy,dz,r] of [[0,1.7,0,.7],[.45,1.45,.1,.48],[-.42,1.5,-.05,.5],[0,2.2,0,.45]])mesh(new THREE.SphereGeometry(r,16,12),M('#2f9e44',{roughness:.85}),sTree,[dx,dy,dz]);
const skyKid=makeKid(sky,'#f97316');skyKid.position.set(-1.35,0,-.5);skyKid.rotation.y=Math.PI;
const book=new THREE.Group();skyKid.add(book);book.position.set(0,.62,.33);book.rotation.x=-.9;
for(const s of [-1,1]){mesh(new THREE.BoxGeometry(.2,.015,.26),M('#ffffff'),book,[s*.1,0,0],[0,0,s*.12]);}mesh(new THREE.BoxGeometry(.42,.01,.28),M('#2563eb'),book,[0,-.012,0]);
const drawMoon=mesh(new THREE.CylinderGeometry(.045,.045,.004,20),M('#facc15'),book,[.1,.012,0]);
anchor('bookA',book,[0,.05,0]);
const SKYMOON=V(2.5,5.0,-9);const skyMoonG=new THREE.Group();skyMoonG.position.copy(SKYMOON);sky.add(skyMoonG);
const skyMat=moonMat({amb:.035});skyMat.transparent=true;const skyMoon=new THREE.Mesh(new THREE.SphereGeometry(1.3,72,48),skyMat);skyMoonG.add(skyMoon);skyMoon.rotation.y=2.4;
const glowTex=(()=>{const cv=document.createElement('canvas');cv.width=cv.height=256;const c=cv.getContext('2d');const g=c.createRadialGradient(128,128,40,128,128,128);g.addColorStop(0,'rgba(255,250,215,1)');g.addColorStop(.35,'rgba(255,245,200,.45)');g.addColorStop(1,'rgba(255,240,190,0)');c.fillStyle=g;c.fillRect(0,0,256,256);const t=new THREE.CanvasTexture(cv);t.colorSpace=THREE.SRGBColorSpace;return t;})();
const skyGlow=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,opacity:.5,depthWrite:false}));skyGlow.scale.setScalar(5.2);skyGlow.position.set(0,0,-1.4);skyMoonG.add(skyGlow);
anchor('skyMoon',skyMoonG,[0,0,0]);
// a phase angle as seen from the camera: p=0 new, .25 right half lit, .5 full
function viewPhase(mat,obj,p){const w=obj.getWorldPosition(V(0,0,0));const v=cam.position.clone().sub(w).normalize();const r=V(1,0,0).applyQuaternion(cam.quaternion);r.addScaledVector(v,-r.dot(v)).normalize();
 const f=p*Math.PI*2;mat.uniforms.sunDir.value.copy(v.clone().multiplyScalar(-Math.cos(f)).addScaledVector(r,Math.sin(f)));return (1-Math.cos(f))/2;}
function skyPhase(p){skyMoonG.updateMatrixWorld(true);const lit=viewPhase(skyMat,skyMoonG,p);skyGlow.material.opacity=.55*Math.pow(lit,.8);skyGlow.scale.setScalar(4.0+1.6*lit);skyMat.uniforms.amb.value=.008+.035*Math.min(1,lit*5);skyMat.uniforms.alpha.value=.18+.82*Math.min(1,lit*10);}

// ================= phase strip (recap + thumbnail) =================
const STR=V(0,300,0);const strip=new THREE.Group();strip.position.copy(STR);scene.add(strip);starField(strip,V(0,0,0),30,700,900);
const SPH=[0,.11,.25,.38,.5];const stripM=SPH.map((p,i)=>{const g=new THREE.Group();g.position.set((i-2)*2.15,0,0);strip.add(g);const mat=moonMat({amb:.05});const m=new THREE.Mesh(new THREE.SphereGeometry(.78,64,40),mat);m.rotation.y=2.4;g.add(m);
 const ring=mesh(new THREE.TorusGeometry(.86,.02,8,64),B('#94a3b8',{transparent:true,opacity:.6}),g);ring.castShadow=false;anchor('strip'+i,g,[0,0,0]);return {g,mat,m};});
function stripPhases(){strip.updateMatrixWorld(true);stripM.forEach((s,i)=>viewPhase(s.mat,s.g,SPH[i]));}

// ================= park: bicycle reflector (night) + merry-go-round (day) =================
const park=new THREE.Group();park.position.set(-200,0,0);scene.add(park);
mesh(new THREE.PlaneGeometry(200,200),M('#7cc95a',{roughness:.95}),park,[0,0,0],[-Math.PI/2,0,0]).castShadow=false;
const road=mesh(new THREE.PlaneGeometry(6,2.2),M('#6b7280',{roughness:.95}),park,[0,.005,0],[-Math.PI/2,0,0]);road.castShadow=false;
const bike=new THREE.Group();bike.position.set(.3,0,0);park.add(bike);const frameM=M('#16a34a',{roughness:.4,metalness:.3}),tyre=M('#1f2937',{roughness:.6});
for(const x of [-.55,.55]){mesh(new THREE.TorusGeometry(.33,.035,10,40),tyre,bike,[x,.36,0]);mesh(new THREE.CylinderGeometry(.03,.03,.08,10),M('#cbd5e1',{metalness:.7}),bike,[x,.36,0],[Math.PI/2,0,0]);
 for(let k=0;k<6;k++)mesh(new THREE.CylinderGeometry(.005,.005,.64,4),M('#e5e7eb',{metalness:.7}),bike,[x,.36,0],[0,0,k/6*Math.PI]);}
const bt=(a,b)=>tube([a,b],.025,frameM,bike,false,4);
bt([-.55,.36,0],[-.12,.36,0]);bt([-.55,.36,0],[-.25,.78,0]);bt([-.12,.36,0],[-.25,.78,0]);bt([-.25,.78,0],[.4,.8,0]);bt([-.12,.36,0],[.4,.8,0]);bt([.4,.8,0],[.55,.36,0]);bt([.4,.8,0],[.36,1.0,0]);
mesh(new THREE.BoxGeometry(.26,.05,.12),M('#111827'),bike,[-.27,.86,0]);bt([-.25,.78,0],[-.27,.84,0]);tube([[.28,1.0,-.25],[.36,1.02,0],[.28,1.0,.25]],.018,M('#94a3b8',{metalness:.6}),bike,false,12);
const mud=mesh(new THREE.TorusGeometry(.38,.025,6,24,Math.PI*.7),M('#e5e7eb',{metalness:.4}),bike,[-.55,.36,0],[0,0,Math.PI*.35]);
const reflM=M('#dc2626',{roughness:.25,emissive:'#ff2a2a',emissiveIntensity:0});const refl=mesh(new THREE.CylinderGeometry(.075,.075,.025,6),reflM,bike,[-.91,.6,0],[0,0,Math.PI/2]);
mesh(new THREE.CylinderGeometry(.055,.055,.03,6),M('#fca5a5',{emissive:'#ff6b6b',emissiveIntensity:0}),bike,[-.92,.6,0],[0,0,Math.PI/2]);
const reflIn=bike.children[bike.children.length-1];const reflGlow=mesh(new THREE.SphereGeometry(.13,20,14),B('#ff3b3b',{transparent:true,opacity:0,depthWrite:false}),bike,[-.95,.6,0]);reflGlow.castShadow=false;
anchor('reflA',bike,[-.93,.6,0]);
const torch=new THREE.Group();torch.position.set(-2.6,.75,1.3);park.add(torch);torch.lookAt(V(-200+.3-.92,.6,0));
mesh(new THREE.CylinderGeometry(.06,.06,.42,20),M('#2563eb',{roughness:.4}),torch,[0,0,-.2],[Math.PI/2,0,0]);
mesh(new THREE.CylinderGeometry(.1,.065,.14,20),M('#1e40af',{roughness:.35}),torch,[0,0,.05],[-Math.PI/2,0,0]);
const lens=mesh(new THREE.CircleGeometry(.09,24),B('#94a3b8'),torch,[0,0,.121]);lens.castShadow=false;
mesh(new THREE.BoxGeometry(.03,.06,.05),M('#f97316'),torch,[0,.065,-.2]);anchor('torchA',torch,[0,.08,-.1]);
const spot=new THREE.SpotLight('#fff3c4',0,8,.22,.4,1.2);torch.add(spot);spot.position.set(0,0,.13);const spotT=new THREE.Object3D();spotT.position.set(0,0,3);torch.add(spotT);spot.target=spotT;
const tBeam=mesh(new THREE.CylinderGeometry(.09,.42,1.0,32,1,true),B('#fef9c3',{transparent:true,opacity:.12,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending}),torch,[0,0,.62],[Math.PI/2,0,0]);tBeam.castShadow=false;
{const L=V(-200+.3-.92,.6,0).distanceTo(V(-202.6,.75,1.3));tBeam.scale.set(1,(L-.12)/1.0,1);tBeam.position.z=.12+(L-.12)/2;}
// merry-go-round
const carousel=new THREE.Group();carousel.position.set(-7,0,-1);park.add(carousel);const spinC=new THREE.Group();carousel.add(spinC);
mesh(new THREE.CylinderGeometry(1.7,1.8,.22,40),M('#fbbf24',{roughness:.5}),carousel,[0,.11,0]);
mesh(new THREE.CylinderGeometry(1.55,1.55,.06,40),M('#ec4899',{roughness:.5}),spinC,[0,.25,0]);
for(let i=0;i<4;i++)mesh(new THREE.CylinderGeometry(.1,.1,.6,16),M(['#ef4444','#ffffff','#3b82f6','#ffffff'][i]),spinC,[0,.55+i*.6,0]);
const canopy=mesh(new THREE.ConeGeometry(2.0,.8,40),M('#ef4444',{roughness:.5}),spinC,[0,3.1,0]);mesh(new THREE.TorusGeometry(1.95,.07,8,48),M('#facc15'),spinC,[0,2.7,0],[Math.PI/2,0,0]);
mesh(new THREE.SphereGeometry(.15,16,12),M('#facc15'),spinC,[0,3.55,0]);
const cKids=[];for(let i=0;i<4;i++){const a=i/4*Math.PI*2;const s=new THREE.Group();s.position.set(Math.cos(a)*1.15,0,Math.sin(a)*1.15);s.rotation.y=-a;spinC.add(s);
 mesh(new THREE.CylinderGeometry(.03,.03,2.45,8),M('#e5e7eb',{metalness:.6}),s,[0,1.5,0]);mesh(new THREE.BoxGeometry(.42,.12,.42),M(['#22c55e','#3b82f6','#a855f7','#f97316'][i]),s,[0,.62,0]);
 mesh(new THREE.BoxGeometry(.42,.36,.06),M(['#16a34a','#2563eb','#9333ea','#ea580c'][i]),s,[0,.84,-.2]);
 if(i<3){const k=makeKid(s,['#facc15','#f472b6','#22d3ee'][i]);k.scale.setScalar(.62);k.position.set(0,.5,.02);cKids.push(k);}}
anchor('carouselA',spinC,[0,3.3,0]);anchor('poleA',carousel,[0,1.6,0]);

// ================= room: lamp (sun), ball (moon), head (earth) =================
const room=makeRoom({back:'#5b5b9a',left:'#4b7a8c',floor:'#a77b52',ceiling:'#262447'});room.position.set(200,0,0);
const rug=mesh(new THREE.CircleGeometry(1.3,40),M('#f9a8d4',{roughness:.95}),room,[0,.005,0],[-Math.PI/2,0,0]);rug.castShadow=false;
const lamp=new THREE.Group();lamp.position.set(-2.1,0,-.2);room.add(lamp);
mesh(new THREE.BoxGeometry(.7,.06,.7),M('#b7794a'),lamp,[0,.78,0]);for(const [x,z] of [[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]])mesh(new THREE.BoxGeometry(.05,.76,.05),M('#8b5a2b'),lamp,[x,.38,z]);
mesh(new THREE.CylinderGeometry(.14,.17,.06,24),M('#475569'),lamp,[0,.84,0]);mesh(new THREE.CylinderGeometry(.018,.018,.42,8),M('#94a3b8',{metalness:.6}),lamp,[0,1.06,0]);
mesh(new THREE.CylinderGeometry(.045,.045,.07,12),M('#cbd5e1',{metalness:.7}),lamp,[0,1.29,0]);
const bulb=mesh(new THREE.SphereGeometry(.1,20,16),B('#fffbe6'),lamp,[0,1.4,0]);bulb.castShadow=false;
const bulbGlow=mesh(new THREE.SphereGeometry(.22,20,16),B('#fde68a',{transparent:true,opacity:.25,depthWrite:false}),lamp,[0,1.4,0]);bulbGlow.castShadow=false;
const lampLight=new THREE.PointLight('#fff1c2',0,9,1.1);lampLight.position.set(0,1.4,0);lamp.add(lampLight);
anchor('lampA',lamp,[0,1.55,0]);anchor('bulbA',lamp,[0,1.42,0]);
const rkid=makeKid(room,'#22c55e');rkid.position.set(0,0,0);
const BR=.17;const ballMat=moonMat({map:ballTex,amb:.1,tint:'#fffdf5'});const ballP=V(.08,1.34,.64);
const ballMesh=new THREE.Mesh(new THREE.SphereGeometry(BR,48,32),ballMat);ballMesh.position.copy(ballP);rkid.add(ballMesh);
tube([[.24,.93,.29],[.16,1.13,.47],ballP.clone().add(V(0,-BR*.9,-BR*.4)).toArray()],.012,M('#a16207'),rkid,false,12);
anchor('ballA',rkid,ballP.clone().add(V(0,BR*.6,0)).toArray());anchor('headA',rkid,[0,1.05,0]);
const adult=makeKid(room,'#0ea5e9');adult.scale.setScalar(1.45);adult.position.set(1.45,0,-1.3);adult.rotation.y=-.75;anchor('adultA',adult,[0,1.25,0]);

// ================= helpers =================
function aimSun(p,q){sun.position.set(...p);sun.target.position.set(...q);sun.target.updateMatrixWorld();}
function reset(){space.visible=true;sky.visible=false;strip.visible=false;park.visible=false;room.visible=false;bg(SPACE);
 hemi.intensity=.42;hemi.color.set('#fff6e0');hemi.groundColor.set('#c79a6b');sun.intensity=1.6;sun.color.set('#ffffff');fill.intensity=.25;aimSun([3,6,4],[0,0,0]);
 sunG.visible=true;sunG.scale.setScalar(1);moonG.visible=true;mMat.uniforms.lightK.value=1;earthG.visible=true;orbDots.visible=false;ghosts.forEach(g=>g.visible=false);sight.visible=false;beams.forEach(b=>b.visible=false);
 earthMat.uniforms.flatK.value=0;placeMoon(.25);anchors.orbitA.position.copy(moonAt(.62));book.visible=false;skyKid.rotation.y=Math.PI;skyKid.position.set(-1.35,0,-.5);
 spot.intensity=0;tBeam.visible=false;lens.material.color.set('#94a3b8');reflM.emissiveIntensity=0;reflGlow.material.opacity=0;lampLight.intensity=0;
 stripM.forEach(s=>{s.g.visible=true;s.g.scale.setScalar(1);});}
function common(t){spikes.rotation.z=t*.12;halo.scale.setScalar(1+.04*Math.sin(t*2));halo2.scale.setScalar(1+.05*Math.sin(t*1.3+1));earth.rotation.y=t*.05;}
function post(t){if(space.visible)sideAnchors();if(sky.visible){skyStars.material.size=.15+.05*Math.sin(t*3);skyKid.userData.pose(t,{happy:1});const u=skyKid.userData;if(book.visible){u.arm.rotation.set(-1.2,0,.3);u.arm2.rotation.set(-1.2,0,-.3);}else u.arm.rotation.set(-2.5,0,.1);}
 if(park.visible)cKids.forEach((k,i)=>k.userData.pose(t+i,{happy:1,wind:.4}));}
function keyed(t,keys){if(t<=keys[0][0])return keys[0][1];for(let i=0;i<keys.length-1;i++){const [a,va]=keys[i],[b,vb]=keys[i+1];if(t<=b){const u=(t-a)/Math.max(1e-3,b-a);return va+(vb-va)*(u*u*(3-2*u));}}return keys[keys.length-1][1];}
function skyView(t,p,push=0){space.visible=false;sky.visible=true;bg('#141a4f');hemi.intensity=.55;hemi.color.set('#c7d2fe');hemi.groundColor.set('#1e293b');sun.intensity=.7;sun.color.set('#e0e7ff');fill.intensity=.2;
 aimSun([306,9,-6],[300,0,0]);const k=Math.min(1,push);setCam(lerp([300.2,1.5,5.2],[300.6,1.9,3.4],k),lerp([300.9,3.1,-6],[301.3,3.6,-6],k));skyPhase(p);}
function topView(t,k=0){camPath(k,[[0,[-3.0,9.4,6.6],[-2.6,0,.4]],[1,[-2.0,8.2,6.0],[-1.4,0,.3]]]);}
const WIDE=[[-3.0,7.2,9.6],[-3.3,0,1.3]];
function spaceLook(){bg(SPACE);sun.color.set('#ffffff');}

const SH={};
SH.intro=(t,d,c)=>{const f0=cueT(c,'full',d*.3),h0=cueT(c,'half',d*.4),th=cueT(c,'thin',d*.5),n0=cueT(c,'none',d*.6),g0=cueT(c,'go',d*.7);
 const p=keyed(t,[[0,.5],[h0-.3,.5],[h0+.4,.25],[th-.3,.25],[th+.4,.08],[n0-.3,.08],[n0+.5,0],[g0-.5,0],[g0+1.8,.5]]);
 skyView(t,p,t/d);titleOverlay(t,d,'चाँद का आकार क्यों बदलता है?','3D में देखो चाँद, धरती और सूरज');};
SH.light=(t,d,c)=>{common(t);spaceLook();const m0=cueT(c,'moon',d*.03),cr=cueT(c,'craters',d*.1),nl=cueT(c,'nolight',d*.25),s0=cueT(c,'sun',d*.4),h0=cueT(c,'hit',d*.5),bk=cueT(c,'back',d*.58),e0=cueT(c,'earth',d*.62),rf=cueT(c,'refl',d*.8),tc=cueT(c,'torch',d*.9);
 if(t>=rf){space.visible=false;park.visible=true;bg('#0f1533');hemi.intensity=.16;hemi.color.set('#c7d2fe');hemi.groundColor.set('#1e1b4b');sun.intensity=.15;fill.intensity=.08;aimSun([-196,6,4],[-200,0,0]);
  const on=ss(tc-.1,tc+.3,t);spot.intensity=18*on;tBeam.visible=on>0;tBeam.material.opacity=.13*on;lens.material.color.set(on>.5?'#fffbe6':'#94a3b8');
  const g=ss(tc+.2,tc+.7,t);reflM.emissiveIntensity=2.2*g;reflGlow.material.opacity=.35*g;reflIn.material.emissiveIntensity=2*g;
  camPath(t,[[rf,[-202.3,1.35,3.4],[-200.9,.6,.2]],[tc,[-202.1,1.25,3.1],[-201.1,.62,.3]],[d,[-201.95,1.2,2.9],[-201.1,.62,.3]]]);return;}
 const mp=placeMoon(.25);const dark=ss(nl,nl+.8,t)*(1-ss(s0+.9,s0+1.7,t));mMat.uniforms.lightK.value=1-dark;
 const sk=ss(s0-.3,s0+.6,t);sunG.visible=sk>0;sunG.scale.setScalar(.05+.95*sk);lightBeams(t,ss(s0,s0+.7,t),0,ss(bk-.2,bk+.6,t));earthG.visible=t>s0;
 const close=[mp.x-1.0,mp.y+.45,mp.z+1.35],cq=[mp.x,mp.y,mp.z];
 camPath(t,[[0,[mp.x-1.2,mp.y+.3,mp.z+1.6],cq],[cr,close,[mp.x-.05,mp.y+.05,mp.z]],[nl+.3,[mp.x-.6,mp.y+.6,mp.z+2.0],cq],[s0,[-1.8,4.6,7.8],[-2.6,0,1.8]],[h0,WIDE[0],WIDE[1]],[rf,[-2.8,7.0,9.2],[-3.1,0,1.3]]]);};
SH.orbit=(t,d,c)=>{common(t);spaceLook();const b0=cueT(c,'back',d*.05),m0=cueT(c,'moon',d*.15),ar=cueT(c,'around',d*.25),sw=cueT(c,'swing',d*.4),mo=cueT(c,'month',d*.62),se=cueT(c,'secret',d*.88);
 if(t>=sw&&t<mo){space.visible=false;park.visible=true;bg('#8fd3fb');hemi.intensity=1.05;sun.intensity=1.5;fill.intensity=.55;aimSun([-203,7,5],[-207,0,-1]);spinC.rotation.y=t*.9;
  camPath(t,[[sw,[-203.2,2.6,4.6],[-207,1.6,-1]],[mo,[-202.8,2.4,4.0],[-207,1.5,-1]]]);return;}
 const p=.25+Math.max(0,t-ar)*.032;placeMoon(p%1);orbDots.visible=t>ar-.3;lightBeams(t,0,0,0);
 if(t<sw)camPath(t,[[0,WIDE[0],WIDE[1]],[b0,WIDE[0],WIDE[1]],[m0+.5,[-3.0,9.4,6.6],[-2.6,0,.4]],[sw,[-2.4,8.8,6.6],[-2.0,0,.4]]]);
 else camPath(t,[[mo,[-2.2,8.6,6.4],[-1.8,0,.3]],[d,[-1.0,7.6,6.8],[-1.0,0,.3]]]);
 anchors.orbitA.position.copy(moonAt((p+.2)%1));};
SH.half=(t,d,c)=>{common(t);spaceLook();const s0=cueT(c,'sun',d*.05),l0=cueT(c,'lit',d*.2),dk=cueT(c,'dark',d*.3),e0=cueT(c,'earth',d*.45),tn=cueT(c,'turn',d*.62),mo=cueT(c,'more',d*.78);
 if(t<e0){const mp=placeMoon(.25);earthG.visible=false;const a=keyed(t,[[0,Math.PI*.98],[l0,Math.PI*.7],[dk+1.5,Math.PI*.5],[e0,Math.PI*.47]]);
  setCam([mp.x+Math.cos(a)*2.3,mp.y+.55,mp.z+Math.sin(a)*2.3],[mp.x-.15,mp.y,mp.z]);return;}
 if(t<tn){moonG.visible=false;setCam(lerp([.3,.6,3.3],[.2,.9,3.0],ss(e0,tn,t)),[-.05,0,0]);return;}
 const p=.25+(t-tn)*.03;placeMoon(p%1);const gk=ss(tn,tn+1.2,t);ghosts.forEach(g=>{g.visible=gk>0;g.material.uniforms.alpha.value=.75*gk;});moonG.visible=gk<.5;orbDots.visible=true;lightBeams(t,0,.6,0);
 camPath(t,[[tn,[-3.0,9.4,6.6],[-2.6,0,.4]],[d,[-2.2,9.0,5.4],[-2.0,0,.2]]]);};
SH.newmoon=(t,d,c)=>{common(t);spaceLook();const st=cueT(c,'start',d*.05),bt=cueT(c,'between',d*.15),ls=cueT(c,'litside',d*.35),dk=cueT(c,'dark',d*.55),sk=cueT(c,'sky',d*.7),am=cueT(c,'amavasya',d*.9);
 if(t>=sk){const s=skyView(t,0,ss(sk,d,t)*.8);return;}
 const p=keyed(t,[[0,-.3],[bt,0],[d,0]]);const mp=placeMoon((p+1)%1);orbDots.visible=true;lightBeams(t,1,t<ls?1:0,0);sightLine(t,ss(dk-.4,dk+.4,t),mp,t>ls?.5:1);
 camPath(t,[[0,[-3.0,9.4,6.6],[-2.6,0,.4]],[bt+.6,[-4.2,6.4,6.8],[-4.0,0,0]],[ls,[-3.6,4.2,5.6],[-4.0,0,0]],[dk,[-.4,1.15,2.1],[-3.0,.05,0]],[sk,[-.2,1.05,1.9],[-3.0,.05,0]]]);};
SH.waxing=(t,d,c)=>{common(t);spaceLook();const fw=cueT(c,'forward',d*.03),th=cueT(c,'thin',d*.2),gr=cueT(c,'grow',d*.42),sv=cueT(c,'seven',d*.6),hf=cueT(c,'half',d*.75),ad=cueT(c,'ardh',d*.85);
 if(t>=th&&t<sv){skyView(t,keyed(t,[[th,.07],[gr,.08],[sv-.4,.2]]),.2+.3*ss(th,sv,t));return;}
 if(t>=hf){skyView(t,.25,.5+.5*ss(hf,d,t));return;}
 const p=t<th?keyed(t,[[fw,0],[th,.075]]):keyed(t,[[sv,.2],[hf-.3,.25]]);placeMoon(p);orbDots.visible=true;lightBeams(t,1,1,0);sightLine(t,1,moonG.position);
 camPath(t,[[0,[-3.0,9.4,6.6],[-2.6,0,.4]],[th,[-2.5,8.6,6.4],[-2.1,0,.6]],[sv,[-2.2,8.4,6.8],[-1.6,0,.9]],[hf,[-2.0,8.2,6.8],[-1.4,0,1.0]]]);};
SH.full=(t,d,c)=>{common(t);spaceLook();const mo=cueT(c,'more',d*.02),ff=cueT(c,'fifteen',d*.12),fc=cueT(c,'faces',d*.3),rd=cueT(c,'round',d*.42),pu=cueT(c,'purnima',d*.52),sh=cueT(c,'shrink',d*.65),ag=cueT(c,'again',d*.78),mn=cueT(c,'month',d*.9);
 if(t>=rd&&t<mn){const p=keyed(t,[[rd,.5],[sh,.5],[ag,.86],[ag+2,1.0]]);skyView(t,p,ss(rd,mn,t));return;}
 orbDots.visible=true;
 if(t<mn){const p=keyed(t,[[0,.25],[ff+.4,.5]]);const mp=placeMoon(p);lightBeams(t,t<fc?1:0,t<fc?1:0,0);sightLine(t,t<fc?1:0,mp);
  if(t<fc)camPath(t,[[0,[-2.0,8.2,6.8],[-1.4,0,1.0]],[ff,[-1.2,8.0,6.6],[-.6,0,.6]],[fc,[-.8,7.8,6.0],[-.2,0,.2]]]);
  else camPath(t,[[fc,[.5,1.25,2.0],[3.0,.05,0]],[rd,[.7,1.15,1.8],[3.0,.05,0]]]);return;}
 const p=.5+(t-mn)*.12;placeMoon(p%1);lightBeams(t,1,1,0);anchors.orbitA.position.copy(moonAt((p+.2)%1));
 camPath(t,[[mn,[-2.4,9.2,6.4],[-2.0,0,.4]],[d,[-2.0,9.0,6.2],[-1.8,0,.4]]]);};
SH.lamp=(t,d,c)=>{space.visible=false;room.visible=true;bg('#15132b');hemi.intensity=.2;hemi.color.set('#c7d2fe');hemi.groundColor.set('#312e81');sun.intensity=0;fill.intensity=.08;
 const hm=cueT(c,'home',d*.02),lp=cueT(c,'lamp',d*.08),bl=cueT(c,'ball',d*.2),hd=cueT(c,'head',d*.32),tn=cueT(c,'turn',d*.4),th=cueT(c,'thin',d*.55),hf=cueT(c,'half',d*.62),fu=cueT(c,'full',d*.7),sf=cueT(c,'safe',d*.8);
 const on=ss(lp-.2,lp+.4,t);lampLight.intensity=5*on+.3;bulb.material.color.set(on>.5?'#fffbe6':'#9ca3af');bulbGlow.visible=on>.5;
 const th0=keyed(t,[[0,.35],[tn,.35],[tn+1.2,-Math.PI/2+.05],[th,-Math.PI/2+.2],[th+.4,-Math.PI/2+.26],[hf+.5,-.22],[fu+.7,Math.PI/2-.3],[d,Math.PI/2-.3]]);
 rkid.rotation.y=th0;rkid.userData.pose(t,{happy:1});rkid.userData.arm.rotation.set(-2.2,0,0);rkid.updateMatrixWorld(true);
 const bw=ballMesh.getWorldPosition(V(0,0,0)),lw=bulb.getWorldPosition(V(0,0,0));ballMat.uniforms.sunDir.value.copy(lw.sub(bw).normalize());
 adult.userData.pose(t,{happy:1,wave:t>=sf?0:0});
 if(t>=tn+.6&&t<sf){const f=V(Math.sin(th0),0,Math.cos(th0)),sd=V(Math.cos(th0),0,-Math.sin(th0));const k=V(200,0,0);
  const cp=k.clone().add(V(0,1.36,0)).addScaledVector(f,-.56).addScaledVector(sd,-.17);setCam(cp.toArray(),bw.toArray());return;}
 if(t<tn+.6)camPath(t,[[0,[202.6,2.1,3.6],[199.4,1.0,-.2]],[lp,[201.9,1.8,2.9],[199.1,1.1,-.2]],[bl,[201.0,1.55,2.1],[199.8,1.15,0]],[hd,[200.7,1.45,1.8],[199.9,1.15,.2]],[tn+.6,[200.5,1.4,1.6],[199.9,1.2,.2]]]);
 else camPath(t,[[sf,[202.2,2.0,2.9],[199.2,1.2,-.6]],[d,[202.0,1.95,2.7],[199.3,1.2,-.6]]]);};
SH.recap=(t,d,c)=>{common(t);spaceLook();const sl=cueT(c,'sunlight',d*.04),ob=cueT(c,'orbit',d*.15),mo=cueT(c,'month',d*.25),hf=cueT(c,'half',d*.35),se=cueT(c,'see',d*.45),nw=cueT(c,'new',d*.58),th=cueT(c,'thin',d*.66),ad=cueT(c,'ardh',d*.72),fu=cueT(c,'full',d*.8),dr=cueT(c,'draw',d*.9);
 if(t>=dr){skyView(t,.5,.3);book.visible=true;skyKid.rotation.y=.45;skyKid.position.set(.35,0,1.4);
  setCam([299.9,1.35,4.6],[300.9,2.2,-3]);skyPhase(.5);return;}
 if(t>=nw){space.visible=false;strip.visible=true;bg('#0b1240');setCam([0,300.0,8.4],[0,300,0]);stripPhases();
  const at=[nw,th,ad,(ad+fu)/2,fu];stripM.forEach((s,i)=>{const k=ss(at[i]-.3,at[i]+.3,t);s.g.visible=k>0;s.g.scale.setScalar(.001+k);});return;}
 if(t<ob){const mp=placeMoon(.25);lightBeams(t,1,0,.9);camPath(t,[[0,[-1.8,4.6,7.8],[-2.6,0,1.8]],[ob,WIDE[0],WIDE[1]]]);return;}
 const p=.25+(t-ob)*.05;placeMoon(p%1);orbDots.visible=true;anchors.orbitA.position.copy(moonAt((p+.2)%1));
 const gk=ss(hf-.3,hf+.8,t);ghosts.forEach(g=>{g.visible=gk>0;g.material.uniforms.alpha.value=.75*gk;});moonG.visible=gk<.5;
 camPath(t,[[ob,[-3.0,9.4,6.6],[-2.6,0,.4]],[nw,[-2.4,9.0,6.0],[-2.0,0,.3]]]);};
SH.outro=(t,d,c)=>{common(t);spaceLook();const p=.1+t*.035;placeMoon(p%1);orbDots.visible=true;lightBeams(t,1,1,0);
 setCam(orbit([-2.6,0,0],11.2,5.2,.25+t*.012),[-2.6,-.6,0]);outroOverlay(t,d,c,window.QUESTION||'');};
SH.thumb=()=>{reset();space.visible=false;strip.visible=true;bg('#0b1240');setCam([0,299.7,8.9],[0,299.85,0]);stripPhases();};
for(const k of Object.keys(SH)){const f=SH[k];SH[k]=(t,d,c)=>{f(t,d,c);post(t);};}
run(SH,reset);
