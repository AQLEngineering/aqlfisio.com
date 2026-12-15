(() => {
const root = document.getElementById('root');
if (!root) return;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
let current, dispose;
function mount(el) {
var A=el.querySelector('#aql-a'), B=el.querySelector('#aql-b');
if(!A||!B)return;

var ca=A.getContext('2d'),cb=B.getContext('2d');
var time=reduced.matches?1.7:0,last=0,playing=!reduced.matches,yaw=40*Math.PI/180,reps=0,deep=false,F='system-ui,sans-serif';
if(!ca||!cb)return;
const ctrl = new AbortController();
const events = {signal:ctrl.signal};
const btn=el.querySelector('#aql-pl');
let visible=!('IntersectionObserver' in window), raf=0;
function refreshButton(){
  btn.textContent=playing?'⏸':'▶';
  btn.setAttribute('aria-label',playing?'Pausar a animação':'Continuar a animação');
}
function animate(){if(!raf && visible && playing && !document.hidden) raf=requestAnimationFrame(frame)}
btn.hidden=false;
refreshButton();
btn.addEventListener('click',()=>{playing=!playing;last=0;refreshButton();animate()},events);
reduced.addEventListener('change',()=>{playing=!reduced.matches;last=0;refreshButton();animate()},events);
document.addEventListener('visibilitychange',()=>{last=0;animate()},events);
const visibility='IntersectionObserver' in window ? new IntersectionObserver(([e])=>{
  visible=e.isIntersecting;last=0;animate();
},{threshold:.1}) : null;
visibility?.observe(el);

var drag=false,lx=0;
function clampYaw(){yaw=Math.max(-1.5,Math.min(1.5,yaw))}
A.addEventListener('pointerdown',function(e){drag=true;lx=e.clientX;A.setPointerCapture(e.pointerId)});
A.addEventListener('pointermove',function(e){if(!drag)return;yaw+=(e.clientX-lx)*.012;lx=e.clientX;clampYaw();drawScene()});
['pointerup','pointercancel'].forEach(function(n){A.addEventListener(n,function(){drag=false})});
A.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'){yaw-=.1;clampYaw();e.preventDefault()}if(e.key==='ArrowRight'){yaw+=.1;clampYaw();e.preventDefault()}drawScene()});

function pose(t){
 var a=.5*t,b=1.25*t,c=.2+.7*t,d=1.4*t,y0=.08;
 var K=[.45*Math.sin(a),y0+.45*Math.cos(a)];
 var H=[K[0]-.45*Math.sin(b),K[1]+.45*Math.cos(b)];
 var S=[H[0]+.55*Math.sin(c),H[1]+.55*Math.cos(c)];
 var W=[S[0]+.5*Math.sin(d),S[1]-.5*Math.cos(d)];
 return {A:[0,y0],T:[.14,0],K:K,H:H,S:S,W:W,E:[(S[0]+W[0])/2,(S[1]+W[1])/2],N:[S[0]+.26*Math.sin(c),S[1]+.26*Math.cos(c)]};
}
function ang(p,q,r){var a=Math.atan2(p[1]-q[1],p[0]-q[0]),b=Math.atan2(r[1]-q[1],r[0]-q[0]),d=Math.abs(a-b);if(d>Math.PI)d=2*Math.PI-d;return d*180/Math.PI}
function proj(p){
 var cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(.28),sp=Math.sin(.28);
 var x=p[0]-.3,y=p[1]-.85,z=p[2]-.9;
 var xr=x*cy+z*sy,zr=-x*sy+z*cy,ys=y*cp-zr*sp,zs=y*sp+zr*cp,d=4.6-zs,k=420/d;
 return [186+xr*k,228-ys*k,d,k];
}
function fillRR(c,x,y,w,h,r){c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);c.fill()}

function scene(P){
 ca.clearRect(0,0,372,400);
 var items=[];
 function seg(p,q,col,w){var u=proj(p),v=proj(q);items.push({d:(u[2]+v[2])/2,fn:function(){ca.strokeStyle=col;ca.lineWidth=w*(u[3]+v[3])/2;ca.lineCap='round';ca.beginPath();ca.moveTo(u[0],u[1]);ca.lineTo(v[0],v[1]);ca.stroke()}})}
 function dot(p,r,col,ring){var u=proj(p);items.push({d:u[2]-.01,fn:function(){ca.fillStyle=col;ca.beginPath();ca.arc(u[0],u[1],r*u[3],0,7);ca.fill();if(ring){ca.strokeStyle='#7db7f0';ca.lineWidth=2;ca.stroke()}}})}
 ca.lineWidth=1;ca.strokeStyle='rgba(150,190,255,.13)';
 for(var i=-4;i<=6;i++){var x=i*.3,u=proj([x,0,-.6]),v=proj([x,0,2.7]);ca.beginPath();ca.moveTo(u[0],u[1]);ca.lineTo(v[0],v[1]);ca.stroke()}
 for(var j=0;j<=11;j++){var z=-.6+j*.3,u2=proj([-1.2,0,z]),v2=proj([1.8,0,z]);ca.beginPath();ca.moveTo(u2[0],u2[1]);ca.lineTo(v2[0],v2[1]);ca.stroke()}
 var L=proj([.2,1.1,2.2]);
 ca.strokeStyle='rgba(125,183,240,.5)';ca.setLineDash([4,4]);
 [[-.7,0],[1.1,0],[-.7,2],[1.1,2]].forEach(function(c){var v=proj([c[0],c[1],0]);ca.beginPath();ca.moveTo(L[0],L[1]);ca.lineTo(v[0],v[1]);ca.stroke()});
 var q=[[-.7,0],[1.1,0],[1.1,2],[-.7,2],[-.7,0]].map(function(c){return proj([c[0],c[1],0])});
 ca.beginPath();q.forEach(function(v,i){i?ca.lineTo(v[0],v[1]):ca.moveTo(v[0],v[1])});ca.stroke();ca.setLineDash([]);
 [[.2,0,2.55],[-.1,0,2.05],[.5,0,2.05]].forEach(function(f){seg([.2,.62,2.2],f,'#7f8fb0',.025)});
 var pc=[[.04,.62],[.36,.62],[.36,1.18],[.04,1.18]].map(function(c){return proj([c[0],c[1],2.2])});
 items.push({d:proj([.2,.9,2.2])[2],fn:function(){ca.fillStyle='#070d1c';ca.strokeStyle='#9fb3d6';ca.lineWidth=1.5;ca.beginPath();pc.forEach(function(v,i){i?ca.lineTo(v[0],v[1]):ca.moveTo(v[0],v[1])});ca.closePath();ca.fill();ca.stroke();var l=proj([.28,1.12,2.19]);ca.fillStyle='#7db7f0';ca.beginPath();ca.arc(l[0],l[1],4,0,7);ca.fill()}});
 function g(v,s){return [v[0],v[1],s*.1]}
 seg(g(P.H,0),g(P.S,0),'#2f5aa8',.2);
 [-1,1].forEach(function(s){
  var col=s<0?'#5f8fc7':'#9cc9f5';
  seg(g(P.T,s),g(P.A,s),col,.07);seg(g(P.A,s),g(P.K,s),col,.09);seg(g(P.K,s),g(P.H,s),col,.11);
  seg(g(P.H,s),g(P.S,s),col,.04);seg(g(P.S,s),g(P.W,s),col,.06);
  ['A','K','H','S','W'].forEach(function(n){dot(g(P[n],s),.036,(n==='K'||n==='H')?'#ffd27a':'#fff',true)});
 });
 seg(g(P.H,-1),g(P.H,1),'#2f5aa8',.04);seg(g(P.S,-1),g(P.S,1),'#2f5aa8',.04);
 dot([P.N[0],P.N[1],0],.1,'#e3ecf8',false);
 items.sort(function(a,b){return b.d-a.d}).forEach(function(i){i.fn()});
}
function arc(c,p,q,r,col){var a1=Math.atan2(p[1]-q[1],p[0]-q[0]),a2=Math.atan2(c[1]-q[1],c[0]-q[0]),d=a2-a1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;cb.strokeStyle=col;cb.lineWidth=3;cb.beginPath();cb.arc(q[0],q[1],r,a1,a1+d,d<0);cb.stroke()}
function phone(P,kn,hp,bk){
 cb.clearRect(0,0,240,400);
 cb.lineCap='butt';
 cb.fillStyle='#070d1c';fillRR(cb,6,12,228,376,28);
 cb.fillStyle='#16213b';fillRR(cb,15,24,210,352,16);
 var X=function(x){return 112+(x-.15)*122},Y=function(y){return 338-y*122};
 var S={};for(var k in P)S[k]=[X(P[k][0]),Y(P[k][1])];
 cb.strokeStyle='rgba(255,255,255,.15)';cb.lineWidth=1;cb.beginPath();cb.moveTo(21,338);cb.lineTo(219,338);cb.stroke();
 cb.lineCap='round';cb.strokeStyle='rgba(255,255,255,.12)';
 [['T','A',10],['A','K',13],['K','H',16],['H','S',22],['S','W',9]].forEach(function(b){cb.lineWidth=b[2];cb.beginPath();cb.moveTo(S[b[0]][0],S[b[0]][1]);cb.lineTo(S[b[1]][0],S[b[1]][1]);cb.stroke()});
 cb.fillStyle='rgba(255,255,255,.12)';cb.beginPath();cb.arc(S.N[0],S.N[1],14,0,7);cb.fill();
 var xs=[],ys=[];for(var n in S){xs.push(S[n][0]);ys.push(S[n][1])}
 var x0=Math.min.apply(0,xs)-20,x1=Math.max.apply(0,xs)+18,y0=Math.min.apply(0,ys)-26;
 cb.strokeStyle='rgba(125,183,240,.6)';cb.lineWidth=1.5;cb.setLineDash([5,4]);cb.strokeRect(x0,y0,x1-x0,338-y0);cb.setLineDash([]);
 cb.fillStyle='#7db7f0';cb.font='700 11px '+F;cb.textAlign='left';cb.fillText('pessoa 0,98',x0+3,y0-4);
 cb.strokeStyle='#7db7f0';cb.lineWidth=3;
 [['N','S'],['S','E'],['E','W'],['S','H'],['H','K'],['K','A'],['A','T']].forEach(function(b){cb.beginPath();cb.moveTo(S[b[0]][0],S[b[0]][1]);cb.lineTo(S[b[1]][0],S[b[1]][1]);cb.stroke()});
 arc(S.A,S.H,S.K,26,'#ffd27a');arc(S.S,S.K,S.H,22,'#9cc9f5');
 for(var m in S){var hl=m==='K'||m==='H';cb.fillStyle=hl?'#ffd27a':'#fff';cb.strokeStyle='#378ADD';cb.lineWidth=2;cb.beginPath();cb.arc(S[m][0],S[m][1],hl?5.5:4.5,0,7);cb.fill();cb.stroke()}
 cb.font='700 12px '+F;cb.fillStyle='#ffd27a';cb.textAlign='left';cb.fillText('Joelho '+Math.round(kn)+'°',Math.min(S.K[0]+10,150),S.K[1]+34);
 cb.fillStyle='#9cc9f5';cb.textAlign='right';cb.fillText('Anca '+Math.round(hp)+'°',S.H[0]-16,S.H[1]+6);
 cb.fillStyle='#c9d6ee';cb.textAlign='left';cb.fillText('Costas '+Math.round(bk)+'° da vertical',26,70);
 cb.fillStyle='#7db7f0';cb.beginPath();cb.arc(30,46,4.5,0,7);cb.fill();
 cb.fillStyle='#fff';cb.fillText('Câmara · 30 fps · 8 pontos',40,50);
 cb.font='800 16px '+F;cb.fillText(reps+(reps===1?' repetição':' repetições'),26,366);
 var ok=kn<100;cb.textAlign='right';cb.font='700 12px '+F;cb.fillStyle=ok?'#8be4b4':'#ffd27a';
 cb.fillText(kn>165?'Em pé':ok?'Boa amplitude':'Desce mais',212,366);cb.textAlign='left';
}
function drawScene(){scene(pose((1-Math.cos(2*Math.PI*time/4))/2));}
function draw(){
 var ph=(1-Math.cos(2*Math.PI*time/4))/2;
 if(ph>.92)deep=true;if(ph<.08&&deep){deep=false;reps++}
 var P=pose(ph),kn=ang(P.A,P.K,P.H),hp=ang(P.K,P.H,P.S),bk=Math.atan2(P.S[0]-P.H[0],P.S[1]-P.H[1])*180/Math.PI;
 scene(P);phone(P,kn,hp,bk);
}
function frame(ts){
 raf=0;
 if(!playing||!visible||document.hidden){last=0;return;}
 if(last)time+=Math.min(.05,(ts-last)/1000);
 last=ts;
 draw();
 animate();
}
draw();
animate();
return ()=>{ctrl.abort();visibility?.disconnect();cancelAnimationFrame(raf)};
}
function bind(){
 const next=root.querySelector('#aql-move-visual');
 if(next===current) return;
 dispose?.();
 current=next;
 dispose=next?mount(next):undefined;
}
new MutationObserver(bind).observe(root,{childList:true,subtree:true});
bind();
})();
