// node render.js <timeline.json> <outdir> [--frames t1,t2 scene] [--fps 30]
const {chromium}=require('playwright');const {spawn}=require('child_process');const fs=require('fs');const path=require('path');const http=require('http');
const args=process.argv.slice(2);const tl=JSON.parse(fs.readFileSync(args[0],'utf8'));const out=args[1];fs.mkdirSync(out,{recursive:true});
const fps=+(process.env.FPS||30);const only=process.env.ONLY?process.env.ONLY.split(',').map(Number):null;const probe=process.env.PROBE;
const root=__dirname;
const types={'.html':'text/html','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.json':'application/json'};
const srv=http.createServer((q,r)=>{if(q.url.startsWith('/topic.html')){r.writeHead(200,{'Content-Type':'text/html'});return r.end(fs.readFileSync(path.join(root,'page.tpl'),'utf8').replace('TOPIC',tl.topic));}const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end();}
 r.writeHead(200,{'Content-Type':types[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);}).listen(0);
(async()=>{const port=srv.address().port;
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const p=await b.newPage({viewport:{width:1280,height:720}});p.on('pageerror',e=>{console.error('PAGE ERROR',e.message);process.exit(2);});
await p.goto(`http://localhost:${port}/${tl.topic&&fs.existsSync(path.join(root,tl.topic,'scene.js'))?'topic.html':'engine.html'}${(process.env.HQ||tl.hq)?'?hq=1'+(process.env.NOAO?'&noao=1':'')+(process.env.NOENV?'&noenv=1':''):''}`);await p.waitForFunction('window.ready',null,{timeout:60000});
await p.evaluate(q=>window.QUESTION=q,tl.question||'');
const draw=async(s,i,t)=>p.evaluate(([s,t,i,n])=>renderShot(s.shot,t,s.dur,s.cues,s.labels,s.chapter,i>0,i===n-1),[s,t,i,tl.scenes.length]);
if(probe){ // PROBE="sceneIdx:t1,t2;sceneIdx:t"
 for(const part of probe.split(';')){const [si,ts]=part.split(':');for(const t of ts.split(',')){await draw(tl.scenes[+si],+si,+t);await p.screenshot({path:path.join(out,`p_${si}_${t}.jpg`),type:'jpeg',quality:85});}}
 await b.close();srv.close();return;}
if(process.env.THUMB){await p.evaluate(([txt])=>{renderShot('thumb',0,1,{},[],'',false,false);const el=document.getElementById('title');el.style.display='block';el.style.top='40px';el.style.fontSize='110px';el.textContent=txt;
 const s=document.getElementById('sub');s.style.display='block';s.style.top='600px';s.style.fontSize='64px';s.style.color='#fff';s.style.textShadow='0 4px 0 #7c3aed';s.textContent='3D में देखो अंदर!';},[tl.thumb_text||tl.title]);
 await p.screenshot({path:path.join(out,'thumbnail.jpg'),type:'jpeg',quality:92});await b.close();srv.close();return;}
const t0=Date.now();
for(let si=0;si<tl.scenes.length;si++){if(only&&!only.includes(si))continue;const s=tl.scenes[si];const n=Math.round(s.dur*fps);const fin=path.join(out,`scene_${String(si).padStart(2,'0')}.mp4`);
 if(fs.existsSync(fin)&&!only){console.log('skip',si);continue;}
 const tmp=fin.replace('.mp4','.tmp.mp4');
 const ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-c:v','libx264','-crf','19','-preset','veryfast','-pix_fmt','yuv420p','-r',String(fps),tmp],{stdio:['pipe','inherit','inherit']});
 for(let i=0;i<n;i++){await draw(s,si,i/fps);const buf=await p.screenshot({type:'jpeg',quality:92});if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));}
 ff.stdin.end();const code=await new Promise(r=>ff.on('close',r));if(code!==0)throw new Error('ffmpeg failed scene '+si);fs.renameSync(tmp,fin);
 console.log(`scene ${si} (${s.shot}) ${n} frames done, ${((Date.now()-t0)/60000).toFixed(1)} min`);}
await b.close();srv.close();})().catch(e=>{console.error(e);process.exit(1);});
