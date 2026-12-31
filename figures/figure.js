const $=(s,r=document)=>r.querySelector(s),NS='http://www.w3.org/2000/svg';
const S=(p,t,a={},x)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(x!=null)e.textContent=x;p.append(e);return e};
const tip=document.createElement('div');tip.className='tip';tip.hidden=true;document.body.append(tip);
function show(v,l,x,y){tip.replaceChildren();const b=document.createElement('b');b.textContent=v;tip.append(b,l);tip.hidden=false;const r=tip.getBoundingClientRect();tip.style.left=Math.max(8,Math.min(innerWidth-r.width-8,x+14))+'px';tip.style.top=Math.max(8,y-r.height-14)+'px'}
function tips(el,v,l){el.setAttribute('tabindex',0);el.setAttribute('role','img');el.setAttribute('aria-label',l+': '+v);
 el.onpointermove=e=>show(v,l,e.clientX,e.clientY);el.onpointerleave=el.onblur=()=>tip.hidden=true;
 el.onfocus=()=>{const r=el.getBoundingClientRect();show(v,l,r.x+r.width/2,Math.max(r.y,60))}}
addEventListener('keydown',e=>e.key==='Escape'&&(tip.hidden=true));
/* columns in two groups. o={rows:[{g,l,v,n}],fmt,max,ticks,med:[a,b]} */
function columns(el,o){const W=el.clientWidth,H=340,L=52,B=54,T=22,gap=34,n=o.rows.length,bw=(W-L-gap)/n,y=v=>H-B-(H-B-T)*v/o.max,s=document.createElementNS(NS,'svg');
 s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.setAttribute('height',H);
 o.ticks.forEach(t=>{S(s,'line',{x1:L,x2:W,y1:y(t),y2:y(t),stroke:'#1F2C45'});S(s,'text',{x:L-10,y:y(t)+5,'text-anchor':'end'},o.fmt(t,1))});
 const ext=[[1e9,0],[1e9,0]];
 o.rows.forEach((r,i)=>{const x=L+i*bw+(r.g?gap:0),w=Math.min(46,bw-6),bx=x+(bw-w)/2,g=S(s,'g',{class:'m'}),h=Math.max(1,H-B-y(r.v)),R=Math.min(4,h);
  ext[r.g][0]=Math.min(ext[r.g][0],x);ext[r.g][1]=x+bw;
  S(g,'path',{class:'mark',fill:r.g?'#d95926':'#3987e5',d:`M${bx},${H-B}v${-(h-R)}q0,${-R} ${R},${-R}h${w-2*R}q${R},0 ${R},${R}v${h-R}z`});
  if(bw>44||r.v===Math.max(...o.rows.map(q=>q.v)))S(g,'text',{class:'v',x:bx+w/2,y:y(r.v)-7,'text-anchor':'middle'},o.fmt(r.v,1));
  S(s,'text',{x:bx+w/2,y:H-B+20,'text-anchor':'middle'},r.l);
  tips(S(g,'rect',{class:'hit',x,y:T,width:bw,height:H-B-T}),o.fmt(r.v),r.n)});
 ['Sep 1 to Oct 6','Nov 2 to Dec 2'].forEach((t,g)=>S(s,'text',{x:(ext[g][0]+ext[g][1])/2,y:H-6,'text-anchor':'middle'},t));
 (o.med||[]).forEach((m,g)=>S(s,'line',{x1:ext[g][0],x2:ext[g][1],y1:y(m),y2:y(m),stroke:'#EAF1F8','stroke-width':2,'stroke-dasharray':'5 5'}));
 el.replaceChildren(s)}
/* lines with a crosshair. o={t,x:[labels],series:[{n,v,c,d,w,dy}],max,ticks} */
function lines(el,o){const W=el.clientWidth,H=340,L=46,R=W>620?230:14,B=34,T=14,m=Math.max(...o.t),X=t=>L+(W-L-R)*t/m,y=v=>H-B-(H-B-T)*v/o.max,s=document.createElementNS(NS,'svg');
 s.setAttribute('viewBox',`0 0 ${W} ${H}`);s.setAttribute('height',H);
 o.ticks.forEach(t=>{S(s,'line',{x1:L,x2:W-R,y1:y(t),y2:y(t),stroke:'#1F2C45'});S(s,'text',{x:L-10,y:y(t)+5,'text-anchor':'end'},t+'%')});
 o.x.forEach(([t,l],i)=>S(s,'text',{x:X(t),y:H-8,'text-anchor':i?'end':'start'},l));
 o.series.forEach(q=>{S(s,'polyline',{fill:'none',stroke:q.c,'stroke-width':q.w||2,'stroke-dasharray':q.d||'none',points:q.v.map((v,i)=>X(o.t[i])+','+y(v)).join(' ')});
  q.v.forEach((v,i)=>S(s,'circle',{cx:X(o.t[i]),cy:y(v),r:4,fill:q.c,stroke:'#070B14','stroke-width':2}));
  if(R>20)S(s,'text',{class:'v',x:W-R+14,y:y(q.v.at(-1))+(q.dy||5)},q.n+' '+q.v.at(-1).toFixed(1)+'%')});
 const c=S(s,'line',{y1:T,y2:H-B,stroke:'#8494AA',visibility:'hidden'});
 o.t.forEach((t,i)=>{const a=i?(X(o.t[i-1])+X(t))/2:L,b=i<o.t.length-1?(X(t)+X(o.t[i+1]))/2:W-R,h=S(s,'rect',{class:'hit',x:a,y:T,width:b-a,height:H-B-T}),say=o.series.map(q=>q.n+' '+q.v[i].toFixed(1)+'%').join(', ');
  tips(h,say,'Survey reading '+(i+1)+' of '+o.t.length);const on=()=>{c.setAttribute('x1',X(t));c.setAttribute('x2',X(t));c.setAttribute('visibility','visible')};h.addEventListener('pointermove',on);h.addEventListener('focus',on);['pointerleave','blur'].forEach(e=>h.addEventListener(e,()=>c.setAttribute('visibility','hidden')))});
 el.replaceChildren(s)}
const draw=[];let rz;addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(()=>draw.forEach(f=>f()),120)});
const run=f=>{draw.push(f);f()};document.fonts?.ready.then(()=>draw.forEach(f=>f()));
const dlg=$('dialog');if(dlg)document.querySelectorAll('[data-img]').forEach(b=>b.onclick=()=>{const i=$('img',dlg);i.src=$('img',b).src;i.alt=$('img',b).alt;dlg.showModal()});
