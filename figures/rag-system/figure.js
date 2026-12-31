(()=>{const box=document.querySelector('#kg'),cv=box.querySelector('canvas'),c=cv.getContext('2d'),say=document.querySelector('#kg-say'),pause=document.querySelector('#kg-pause'),rows=[...document.querySelectorAll('#knowledge .know tbody tr')];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,G=Math.PI*(3-Math.sqrt(5)),ball=(i,n)=>{const y=1-2*(i+.5)/n,r=Math.sqrt(1-y*y);return[Math.cos(G*i)*r,y,Math.sin(G*i)*r]};
const F=KG.f.map((name,k)=>{const S=KG.s[k],L=KG.l[k],deg=S.map(n=>n);L.forEach(([a,b])=>{deg[a]+=6;deg[b]+=6});
 const order=S.map((_,i)=>i).sort((a,b)=>deg[b]-deg[a]),mix=S.map((_,i)=>[(i*.7548776662)%1,i]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]),P=[],E=[],at=[];
 order.forEach((i,j)=>{const d=ball(mix[j],S.length),r=.12+.56*Math.cbrt((j+.5)/S.length);at[i]=P.length;P.push([d[0]*r,d[1]*r,d[2]*r,1+Math.min(2.6,Math.sqrt(deg[i])*.28)])});
 S.forEach((n,i)=>{const o=P[at[i]];for(let q=0;q<n;q++){const d=ball(q,n),r=.1+.05*Math.cbrt(n)+.03*(q%3);E.push(at[i],P.length);P.push([o[0]+d[0]*r,o[1]+d[1]*r,o[2]+d[2]*r,0])}});
 const own=E.length;L.forEach(([a,b])=>E.push(at[a],at[b]));const total=S.length+S.reduce((a,b)=>a+b,0);
 const b=document.createElement('button');b.type='button';b.innerHTML='<b></b><span></span>';b.firstChild.textContent=name;b.lastChild.textContent=S.length+' notes';b.setAttribute('aria-pressed','false');box.append(b);
 return{name,P,E,own,at,b,S,links:E.length/2,size:Math.cbrt(total/1169),turn:k*.9,X:new Float32Array(P.length),Y:new Float32Array(P.length)}});
let W,H,R,on=null,held=null,run=false,seen=false,last=0;
const wide=[[.13,.24],[.385,.24],[.645,.24],[.885,.24],[.24,.72],[.51,.72],[.78,.72]],tall=[[.26,.11],[.74,.11],[.26,.35],[.74,.35],[.26,.6],[.74,.6],[.5,.84]];
function size(){const d=Math.min(2,devicePixelRatio||1);W=box.clientWidth;H=box.clientHeight;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0);const A=W<700?tall:wide;R=W<700?W*.29:Math.min(W*.165,H*.26);
 F.forEach((f,k)=>{f.x=A[k][0]*W;f.y=A[k][1]*H;f.b.style.left=f.x+'px';f.b.style.top=f.y+R*.8+'px'});draw()}
function draw(){c.clearRect(0,0,W,H);F.forEach((f,k)=>{const dim=on!==null&&on!==k,s=R*f.size,co=Math.cos(f.turn),si=Math.sin(f.turn),{X,Y,P,E}=f;
 for(let i=0;i<P.length;i++){const p=P[i],z=p[2]*co-p[0]*si,q=1/(1-z*.22);X[i]=f.x+(p[0]*co+p[2]*si)*s*q;Y[i]=f.y+(p[1]*.96+z*.2)*s*q}
 c.globalAlpha=dim?.16:1;const line=(a,b,st,w)=>{c.beginPath();for(let i=a;i<b;i+=2){c.moveTo(X[E[i]],Y[E[i]]);c.lineTo(X[E[i+1]],Y[E[i+1]])}c.strokeStyle=st;c.lineWidth=w;c.stroke()};
 line(0,f.own,'rgba(74,103,148,.42)',.6);line(f.own,E.length,'rgba(143,211,255,.75)',.9);
 c.fillStyle='rgba(143,211,255,.62)';for(let i=f.S.length;i<P.length;i++)c.fillRect(X[i]-.7,Y[i]-.7,1.4,1.4);
 c.fillStyle='#eaf1f8';c.beginPath();for(let i=0;i<f.S.length;i++){c.moveTo(X[i]+P[i][3],Y[i]);c.arc(X[i],Y[i],P[i][3],0,7)}c.fill()});
 c.globalAlpha=on===null?1:.4;c.strokeStyle='#8fd3ff';c.lineWidth=1.6;KG.x.forEach(([a,i,b,j])=>{const p=F[a],q=F[b];c.beginPath();c.moveTo(p.X[p.at[i]],p.Y[p.at[i]]);c.lineTo(q.X[q.at[j]],q.Y[q.at[j]]);c.stroke()});c.globalAlpha=1}
function light(k){on=k;rows.forEach((r,i)=>r.classList.toggle('lit',i===k));if(k!==null){const f=F[k];say.textContent=`${f.name}: ${f.S.length} notes, ${f.S.reduce((a,b)=>a+b,0).toLocaleString('en-US')} sections, ${f.links.toLocaleString('en-US')} links.`}else say.textContent='Pick a field to see its size.';if(!run)draw()}
F.forEach((f,k)=>{f.b.onpointerenter=e=>e.pointerType==='mouse'&&light(k);f.b.onpointerleave=()=>light(held);f.b.onfocus=()=>light(k);f.b.onblur=()=>light(held);f.b.onclick=()=>{held=held===k?null:k;F.forEach((g,j)=>g.b.setAttribute('aria-pressed',held===j));light(held)}});
function tick(t){if(!run)return;const d=Math.min(.05,(t-last)/1000);last=t;F.forEach((f,k)=>f.turn+=d*(k%2?-.13:.13));draw();requestAnimationFrame(tick)}
let want=!calm;const go=()=>{const r=want&&seen&&!document.hidden;if(r&&!run){run=true;last=performance.now();requestAnimationFrame(tick)}else run=r;pause.textContent=want?'Pause':'Play'};
pause.onclick=()=>{want=!want;go()};document.addEventListener('visibilitychange',go);new IntersectionObserver(e=>{seen=e.at(-1).isIntersecting;go()}).observe(box);
document.querySelector('#kg-wrap').hidden=false;new ResizeObserver(size).observe(box);size();light(null);go();document.documentElement.dataset.kg='ready'})();
