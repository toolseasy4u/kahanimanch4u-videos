// Shared 3D explainer toolkit: renderer, camera, helpers, labels, overlays, kid character, room.
import * as THREE from 'three';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {GTAOPass} from 'three/addons/postprocessing/GTAOPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
export {THREE};
export const HQ=new URLSearchParams(location.search).has('hq');
export const W=1280,H=720;
export const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(W,H);renderer.setPixelRatio(1);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;document.body.prepend(renderer.domElement);
for(const id of ['lines','ov','fade'])document.body.appendChild(document.getElementById(id));
export const scene=new THREE.Scene();
export const cam=new THREE.PerspectiveCamera(45,W/H,0.02,80);
export const hemi=new THREE.HemisphereLight('#fff6e0','#c79a6b',1.1);scene.add(hemi);
export const sun=new THREE.DirectionalLight('#ffffff',1.6);sun.position.set(3,6,4);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);
Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6});scene.add(sun);
export const fill=new THREE.DirectionalLight('#dbeafe',0.6);fill.position.set(-4,2,-2);scene.add(fill);
let composer=null;
if(HQ){sun.shadow.mapSize.set(2048,2048);sun.shadow.radius=4;
 const pm=new THREE.PMREMGenerator(renderer);if(!new URLSearchParams(location.search).has('noenv'))scene.environment=pm.fromScene(new RoomEnvironment(),0.04).texture;
 const rt=new THREE.WebGLRenderTarget(W,H,{type:THREE.HalfFloatType,samples:2});
 composer=new EffectComposer(renderer,rt);composer.addPass(new RenderPass(scene,cam));
 const ao=new GTAOPass(scene,cam,W,H);ao.updateGtaoMaterial({radius:.18,distanceExponent:1.5,thickness:1,scale:1,samples:12});ao.blendIntensity=.9;if(!new URLSearchParams(location.search).has('noao'))composer.addPass(ao);
 composer.addPass(new UnrealBloomPass(new THREE.Vector2(W/2,H/2),.42,.35,.93));composer.addPass(new OutputPass());}
export const M=(c,o={})=>new THREE.MeshStandardMaterial({color:c,roughness:.6,...o});
export const B=(c,o={})=>new THREE.MeshBasicMaterial({color:c,...o});
export const ss=(a,b,t)=>{if(b===a)return t>=a?1:0;const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x);};
export const lerp=(a,b,u)=>a.map((v,j)=>v+(b[j]-v)*u);
export const rnd=(i,k)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x);};
export const anchors={};
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function mesh(geo,mat,parent,pos,rot){const m=new THREE.Mesh(geo,mat);if(pos)m.position.set(...pos);if(rot)m.rotation.set(...rot);m.castShadow=true;m.receiveShadow=true;if(parent)parent.add(m);return m;}
export function anchor(name,parent,pos){const o=new THREE.Object3D();if(pos)o.position.set(...pos);parent.add(o);anchors[name]=o;return o;}
export function tube(points,r,mat,parent,closed=false,seg=120){const c=new THREE.CatmullRomCurve3(points.map(p=>Array.isArray(p)?V(...p):p),closed);const m=new THREE.Mesh(new THREE.TubeGeometry(c,seg,r,10,closed),mat);if(parent)parent.add(m);m.userData.curve=c;return m;}
export function setCam(p,q){cam.position.set(...p);cam.lookAt(V(...q));cam.updateMatrixWorld();}
export function orbit(c,r,h,a){return [c[0]+Math.sin(a)*r,c[1]+h,c[2]+Math.cos(a)*r];}
export function integ(fn,t){let a=0;const n=Math.max(1,Math.ceil(t*60));const dt=t/n;for(let i=0;i<n;i++)a+=fn((i+.5)*dt)*dt;return a*Math.PI*2;}
export function cueT(c,name,def){const v=c&&c[name];return (v===undefined||v===null)?def:v;}
export function camPath(t,keys){ // keys: [[t,pos,target],...]
 let i=0;while(i<keys.length-2&&t>keys[i+1][0])i++;const [t0,p0,q0]=keys[i],[t1,p1,q1]=keys[Math.min(i+1,keys.length-1)];const u=ss(t0,t1,t);setCam(lerp(p0,p1,u),lerp(q0,q1,u));}
export function show(id,html,op=1){const el=document.getElementById(id);el.style.display='block';el.innerHTML=html;el.style.opacity=op;}
export function hideOverlays(){for(const id of ['title','sub','chap','badge','qcard']){const el=document.getElementById(id);el.style.display='none';el.style.opacity=1;el.removeAttribute('style');el.style.display='none';}}
export function bg(c){scene.background=new THREE.Color(c);}
// particles: instanced spheres
export function particles(n,r,color,parent){const mat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:1,depthWrite:false});const im=new THREE.InstancedMesh(new THREE.SphereGeometry(r,8,8),mat,n);(parent||scene).add(im);im.userData.mat=mat;im.frustumCulled=false;return im;}
const _d=new THREE.Object3D();
export function setP(im,i,x,y,z,s=1){_d.position.set(x,y,z);_d.scale.setScalar(s);_d.updateMatrix();im.setMatrixAt(i,_d.matrix);}
// kid
export function makeKid(parent,shirt='#22c55e'){const kid=new THREE.Group();parent.add(kid);
 const body=mesh(new THREE.CapsuleGeometry(.22,.35,8,16),M(shirt),kid,[0,.45,0]);
 mesh(new THREE.SphereGeometry(.22,32,32),M('#f5c29b'),kid,[0,.98,0]);
 mesh(new THREE.SphereGeometry(.23,32,16,0,Math.PI*2,0,Math.PI/2.2),M('#1f2937'),kid,[0,1.0,0]);
 const eyes=[-.075,.075].map(x=>mesh(new THREE.SphereGeometry(.03,12,12),M('#111'),kid,[x,1.0,.2]));
 const smile=mesh(new THREE.TorusGeometry(.06,.012,8,20,Math.PI),M('#b91c1c'),kid,[0,.92,.205],[0,0,Math.PI]);
 const tufts=[0,1,2,3,4].map(i=>mesh(new THREE.ConeGeometry(.04,.12,8),M('#1f2937'),kid,[-.1+i*.05,1.2,0]));
 const arm=new THREE.Group();arm.position.set(.24,.72,0);kid.add(arm);mesh(new THREE.CapsuleGeometry(.055,.28,6,10),M(shirt),arm,[0,-.17,0]);mesh(new THREE.SphereGeometry(.06,12,12),M('#f5c29b'),arm,[0,-.36,0]);
 const arm2=new THREE.Group();arm2.position.set(-.24,.72,0);kid.add(arm2);mesh(new THREE.CapsuleGeometry(.055,.28,6,10),M(shirt),arm2,[0,-.17,0]);mesh(new THREE.SphereGeometry(.06,12,12),M('#f5c29b'),arm2,[0,-.36,0]);
 kid.userData={eyes,smile,tufts,arm,arm2,body};
 kid.userData.pose=(t,{wind=0,wave=0,happy=.8,reach=0}={})=>{tufts.forEach((tf,i)=>{tf.rotation.z=Math.sin(t*12*(.5+wind)+i)*.35*wind+wind*.4;tf.rotation.x=wind*.3;});
  smile.scale.setScalar(.5+.7*happy);eyes.forEach(e=>e.scale.y=(((t*3+kid.id)%4)<.15)?.2:1);
  arm.rotation.set(0,0,wave?2.6+Math.sin(t*9)*.35*wave:reach*2.0);arm2.rotation.set(0,0,0);};
 return kid;}
// room with floor/back/left walls
export function makeRoom(o={}){const g=new THREE.Group();scene.add(g);
 const floor=mesh(new THREE.PlaneGeometry(14,14),M(o.floor||'#e8b77a'),g,[0,0,0],[-Math.PI/2,0,0]);floor.castShadow=false;
 const back=mesh(new THREE.PlaneGeometry(14,4.5),M(o.back||'#a7d8f0'),g,[0,2.25,-3]);back.castShadow=false;
 const left=mesh(new THREE.PlaneGeometry(14,4.5),M(o.left||'#c4e8b8'),g,[-3.5,2.25,0],[0,Math.PI/2,0]);left.castShadow=false;
 if(o.ceiling!==false){const c=new THREE.Mesh(new THREE.PlaneGeometry(14,14),B(o.ceiling||'#fff3dc'));c.position.y=3.2;c.rotation.x=Math.PI/2;g.add(c);}
 return g;}
// labels
const svg=document.getElementById('lines');const pool=[];
function lbl(i){while(pool.length<=i){const d=document.createElement('div');d.className='lbl';document.getElementById('ov').appendChild(d);
 const l=document.createElementNS('http://www.w3.org/2000/svg','line');l.setAttribute('stroke','#1e1b4b');l.setAttribute('stroke-width','4');svg.appendChild(l);
 const c=document.createElementNS('http://www.w3.org/2000/svg','circle');c.setAttribute('r','7');c.setAttribute('fill','#fef08a');c.setAttribute('stroke','#1e1b4b');c.setAttribute('stroke-width','3');svg.appendChild(c);pool.push([d,l,c]);}return pool[i];}
function proj(obj){const v=new THREE.Vector3();obj.getWorldPosition(v);const p=v.project(cam);return [(p.x+1)/2*W,(1-p.y)/2*H,p.z<1&&p.z>-1];}
export function run(SH,reset){
 window.renderShot=(shot,t,d,cues,labels,chapter,fadeIn,fadeOut)=>{
  hideOverlays();reset();SH[shot](t,d,cues||{});if(HQ){hemi.intensity*=.62;fill.intensity*=.7;}if(chapter)show('chap',chapter);scene.updateMatrixWorld(true);
  let n=0;for(const L of (labels||[])){if(t<L.t0||t>=L.t1)continue;const a=anchors[L.anchor];if(!a)continue;let vis=a.visible;a.traverseAncestors(p=>{if(p.visible===false)vis=false;});if(!vis)continue;
   const [x,y,ok]=proj(a);if(!ok)continue;const [el,ln,dot]=lbl(n++);const lx=Math.min(1190,Math.max(90,x+(L.dx||0))),ly=Math.min(650,Math.max(80,y+(L.dy||0)));
   const op=ss(L.t0,L.t0+.35,t)*(1-ss(L.t1-.3,L.t1,t));el.style.display='block';el.className='lbl'+(L.bad?' bad':'');el.textContent=L.text;el.style.left=lx+'px';el.style.top=ly+'px';el.style.opacity=op;
   for(const e of [ln,dot])e.style.display='block';ln.setAttribute('x1',x);ln.setAttribute('y1',y);ln.setAttribute('x2',lx);ln.setAttribute('y2',ly);ln.style.opacity=op;dot.setAttribute('cx',x);dot.setAttribute('cy',y);dot.style.opacity=op;}
  for(let i=n;i<pool.length;i++)pool[i].forEach(e=>e.style.display='none');
  document.getElementById('fade').style.opacity=Math.max(fadeIn?1-ss(0,.35,t):0,fadeOut?ss(d-.6,d,t):0);
  if(composer)composer.render();else renderer.render(scene,cam);};
 if(HQ)scene.traverse(o=>{const ms=o.material?(Array.isArray(o.material)?o.material:[o.material]):[];ms.forEach(m=>{if('envMapIntensity' in m)m.envMapIntensity=m.metalness>.5?.9:.3;});});
 document.fonts.load('700 40px B2','पंखा').then(()=>{window.ready=true;});
}
// standard outro overlay helper
export function outroOverlay(t,d,c,question){const q0=cueT(c,'q',d*.45),b0=cueT(c,'bye',d*.85);
 if(t>=q0&&t<b0)show('qcard','<small>बच्चों, बताओ!</small>'+question,ss(q0,q0+.4,t));
 if(t>=b0)show('title','Knowledge for Kids',ss(b0,b0+.5,t));}
export function titleOverlay(t,d,title,sub){show('title',title,1-ss(d-1.5,d-.6,t));if(sub)show('sub',sub,1-ss(d-1.5,d-.6,t));}

// Chintu Chooha (channel mascot) as the science guide: grey mouse, pink ears, light-blue kurta, yellow button, red satchel, round glasses on head
export function makeChintu(parent){const g=new THREE.Group();parent.add(g);
 const fur=M('#9ca3af',{roughness:.8}),pink=M('#f9a8d4',{roughness:.6}),kurta=M('#7dd3fc',{roughness:.7});
 const body=mesh(new THREE.CapsuleGeometry(.2,.22,8,20),kurta,g,[0,.42,0]);
 mesh(new THREE.SphereGeometry(.028,12,12),M('#facc15',{metalness:.3}),g,[0,.5,.2]);
 const head=new THREE.Group();head.position.set(0,.82,0);g.add(head);
 mesh(new THREE.SphereGeometry(.2,32,24),fur,head,[0,0,0]);
 const snout=mesh(new THREE.SphereGeometry(.11,24,16),fur,head,[0,-.04,.15]);snout.scale.set(1,.8,1.1);
 mesh(new THREE.SphereGeometry(.035,16,12),pink,head,[0,-.02,.27]);
 for(const s of [-1,1]){const ear=new THREE.Group();ear.position.set(.17*s,.15,-.02);ear.rotation.z=-.35*s;head.add(ear);
  mesh(new THREE.CylinderGeometry(.13,.13,.03,28),fur,ear,[0,0,0],[Math.PI/2,0,0]);mesh(new THREE.CylinderGeometry(.095,.095,.032,28),pink,ear,[0,0,.004],[Math.PI/2,0,0]);
  mesh(new THREE.SphereGeometry(.045,16,16),M('#ffffff'),head,[.075*s,.04,.16]);mesh(new THREE.SphereGeometry(.026,12,12),M('#111827',{roughness:.2}),head,[.078*s,.04,.2]);
  mesh(new THREE.SphereGeometry(.008,8,8),M('#ffffff'),head,[.07*s,.055,.222]);
  for(const k of [-1,0,1]){const w=mesh(new THREE.CylinderGeometry(.002,.002,.16,4),M('#374151'),head,[.11*s,-.05+k*.018,.21],[0,0,Math.PI/2+k*.15*s]);}
  const gl=mesh(new THREE.TorusGeometry(.04,.007,8,20),M('#1f2937',{metalness:.5}),head,[.055*s,.17,.1],[-.9,0,0]);}
 const mouth=mesh(new THREE.SphereGeometry(.035,16,12),M('#7f1d1d'),head,[0,-.1,.2]);mouth.scale.set(1,.25,.5);
 const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(.2*s,.56,0);g.add(a);mesh(new THREE.CapsuleGeometry(.045,.16,6,10),kurta,a,[0,-.1,0]);mesh(new THREE.SphereGeometry(.045,12,12),fur,a,[0,-.21,0]);return a;});
 for(const s of [-1,1]){mesh(new THREE.CapsuleGeometry(.05,.08,6,10),fur,g,[.09*s,.1,0]);const ft=mesh(new THREE.SphereGeometry(.06,12,10),pink,g,[.09*s,.03,.04]);ft.scale.set(1,.5,1.5);}
 const strap=mesh(new THREE.TorusGeometry(.215,.012,6,32),M('#b91c1c'),g,[0,.45,0],[0,0,.75]);strap.scale.set(1,1.25,.7);
 const bag=mesh(new THREE.BoxGeometry(.14,.12,.06),M('#dc2626',{roughness:.5}),g,[-.19,.28,.08],[0,.4,0]);
 tube([[0,.25,-.18],[0,.15,-.35],[.1,.1,-.45],[.2,.18,-.5]],.012,pink,g,false,24);
 g.userData.pose=(t,{talk=0,wave=0,point=0}={})=>{mouth.scale.y=.25+talk*(.6+.4*Math.sin(t*22))*.9;head.rotation.z=Math.sin(t*1.7)*.06;head.rotation.y=Math.sin(t*.9)*.12;
  arms[1].rotation.set(point?-1.3:0,0,wave?2.7+Math.sin(t*9)*.3:(point?.3:.15));arms[0].rotation.set(0,0,-.15);body.scale.y=1+Math.sin(t*3)*.015;};
 return g;}
