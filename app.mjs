import {FilesetResolver, HandLandmarker} from './assets/vision_bundle.mjs';
const $=id=>document.getElementById(id), video=$('video'), canvas=$('skeleton'), ctx=canvas.getContext('2d');
const status=$('status');
let model, stream, active=false, mouse=false, pressed=false, lastVideo=-1, lastSent=0, inFlight=false, lastDetect=0, pointer={x:.5,y:.5};
let current={tracked:false,x:.5,y:.5,pinch:0,open:.5,mode:'camera'};
const clamp=n=>Math.max(0,Math.min(1,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
const edges=[[0,1],[1,2],[2,3],[3,4],[0,5],[5,6],[6,7],[7,8],[5,9],[9,10],[10,11],[11,12],[9,13],[13,14],[14,15],[15,16],[13,17],[0,17],[17,18],[18,19],[19,20]];
async function send(state,force=false){
  const now=performance.now(); if(inFlight||(!force&&now-lastSent<45))return;
  lastSent=now;inFlight=true;
  try{const r=await fetch('/gesture',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(state)});if(!r.ok)throw Error('bridge '+r.status);}
  catch(e){status.textContent='本机连接中断，请确认 start.command 的窗口仍在运行。';}
  finally{inFlight=false;}
}
function showState(s){$('pinch').value=s.pinch;$('pv').textContent=Math.round(s.pinch*100)+'%';$('openness').value=s.open;$('ov').textContent=Math.round(s.open*100)+'%';$('mode').textContent=s.tracked?(s.mode==='mouse'?'TEST / 鼠标测试':s.pinch>.7?'CHARGE / 蓄能': 'TRACKING / 手势追踪'):'IDLE / 自动演示';}
async function loadModel(){
  if(model)return;
  status.textContent='正在载入本机手部识别模型…';
  const vision=await FilesetResolver.forVisionTasks('./assets/wasm');
  const opts={baseOptions:{modelAssetPath:'./assets/hand_landmarker.task',delegate:'GPU'},runningMode:'VIDEO',numHands:1,minHandDetectionConfidence:.55,minHandPresenceConfidence:.55,minTrackingConfidence:.55};
  try{model=await HandLandmarker.createFromOptions(vision,opts);}catch(e){opts.baseOptions.delegate='CPU';model=await HandLandmarker.createFromOptions(vision,opts);}
}
function stop(){active=false;stream?.getTracks().forEach(t=>t.stop());stream=null;video.srcObject=null;ctx.clearRect(0,0,640,480);$('stop').disabled=true;$('start').disabled=false;$('empty').hidden=false;current={...current,tracked:false,pinch:0};send(current,true);showState(current);}
$('start').onclick=async()=>{
  mouse=false;$('pad').hidden=true;$('start').disabled=true;
  try{
    await loadModel();
    stream=await navigator.mediaDevices.getUserMedia({video:{width:{ideal:640},height:{ideal:480},facingMode:'user'},audio:false});
    video.srcObject=stream;await video.play();active=true;lastVideo=-1;$('stop').disabled=false;$('empty').hidden=true;
    status.textContent='摄像头已开启。把一只手放入画面，捏合拇指与食指试试看。';
  }catch(e){stop();status.textContent=e.name==='NotAllowedError'?'摄像头权限未允许。请手动允许此页面使用摄像头后再试。':'无法启动识别：'+e.message;}
};
$('stop').onclick=()=>{stop();mouse=false;$('pad').hidden=true;status.textContent='摄像头已停止，TD 回到自动演示。';};
$('mouse').onclick=()=>{stop();mouse=!mouse;$('pad').hidden=!mouse;status.textContent=mouse?'鼠标测试模式：在下方区域移动，按住聚拢，松开释放。':'已回到自动演示。';};
$('pad').onpointermove=e=>{const r=e.currentTarget.getBoundingClientRect();pointer={x:clamp((e.clientX-r.left)/r.width),y:1-clamp((e.clientY-r.top)/r.height)};};
$('pad').onpointerdown=e=>{pressed=true;e.currentTarget.setPointerCapture(e.pointerId);};
$('pad').onpointerup=$('pad').onpointercancel=()=>{pressed=false;};
function loop(now){
  if(active&&video.readyState>=2&&video.currentTime!==lastVideo&&now-lastDetect>40){
    lastVideo=video.currentTime;lastDetect=now;
    try{
      const result=model.detectForVideo(video,now);const h=result.landmarks[0];ctx.clearRect(0,0,640,480);
      if(h){
        const palm=Math.max(.025,dist(h[0],h[9]));
        const pinch=1-clamp((dist(h[4],h[8])/palm-.18)/.85);
        const openness=clamp(([8,12,16,20].reduce((a,i)=>a+dist(h[i],h[0])/palm,0)/4-1.05)/1.05);
        const ids=[0,5,9,13,17];const x=ids.reduce((a,i)=>a+h[i].x,0)/5;const y=ids.reduce((a,i)=>a+h[i].y,0)/5;
        current={tracked:true,x:1-x,y:1-y,pinch,open:openness,mode:'camera'};
        ctx.strokeStyle='#66f1ef';ctx.lineWidth=2;for(const[a,b]of edges){ctx.beginPath();ctx.moveTo(h[a].x*640,h[a].y*480);ctx.lineTo(h[b].x*640,h[b].y*480);ctx.stroke();}
        ctx.fillStyle='#bd8bff';for(const p of h){ctx.beginPath();ctx.arc(p.x*640,p.y*480,4,0,Math.PI*2);ctx.fill();}
      }else current={...current,tracked:false,pinch:0};
    }catch(e){stop();status.textContent='识别中断：'+e.message;}
  }
  if(mouse)current={tracked:true,...pointer,pinch:pressed?1:0,open:pressed?0:1,mode:'mouse'};
  if(active||mouse){send(current);showState(current);}
  requestAnimationFrame(loop);
}
window.addEventListener('pagehide',stop);requestAnimationFrame(loop);
window.addEventListener('error',e=>{status.textContent='页面错误：'+e.message;});
