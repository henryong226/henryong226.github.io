/* The map. Boxes are HTML; this draws the arrows between them. The table is the one record of who makes, reads and updates what. */
const NS='http://www.w3.org/2000/svg';
/* from box, to box, words, {arc: 1 above or -1 below, h: height, n: reach on a narrow screen, dash, cut} */
const SYS=[[0,1,'Take in'],[1,2,'Plan'],[2,3,'Build'],[3,4,'Check'],[4,5,'Merge'],[5,6,'Learn'],
 [4,3,'Failed: sent back',{arc:1,h:46,n:42,short:'Sent back'}],[5,2,'Audit finds a gap: new task',{arc:-1,h:52,n:130,short:'Audit: new task'}],[6,2,'Lesson becomes a rule, if I approve',{arc:1,h:104,n:166,dash:1,short:'Rule, if I approve'}]];
const ABOUT=['Anything I bring in, such as a report, an article or an email to myself. The original is saved and nothing updates it.',
 'A cleaned-up version of a source, filed where the work will look for it.',
 'One piece of work, with a way to tell when it is done. Five of the seven processes touch it.',
 'What a builder made for a task. It waits outside the project until it passes.',
 'Pass or fail, written by an agent that did not build the change. The merge depends on it.',
 'Proof that a change went in through the gate. The audit looks for changes that have none.',
 'Something worth repeating or avoiding. It only becomes a rule when I approve it.'];
function draw(box,edges,sel){
 const svg=box.querySelector('svg'),n=[...box.children].slice(1).map(e=>({x:e.offsetLeft,y:e.offsetTop,w:e.offsetWidth,h:e.offsetHeight})),tall=n[1].y>n[0].y+20;
 const add=(t,a,s)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(s)e.textContent=s;svg.append(e)};
 svg.replaceChildren();const words=[];
 for(const [f,t,label,o={}] of edges){const a=n[f],b=n[t],on=sel===f||sel===t?' on':'',c=(o.dash?'d':'')+on;let d,tip,dir,lx,ly,anchor='middle';
  if(!o.arc){
   if(tall){const x=a.x+a.w/2;d=`M${x},${a.y+a.h+4}V${b.y-10}`;tip=[x,b.y-4];dir='d';lx=x+14;ly=(a.y+a.h+b.y)/2+5;anchor='start'}
   else{const y=a.y+a.h/2;d=`M${a.x+a.w+4},${y}H${b.x-10}`;tip=[b.x-4,y];dir='r';lx=(a.x+a.w+b.x)/2;ly=y-14}
  }else if(tall){const down=t>f?1:-1,x1=a.x+a.w+4,x2=b.x+b.w,y1=a.y+a.h/2+down*7,y2=b.y+b.h/2+down*(o.n>150?10:-6),X=x1+o.n;
   d=`M${x1},${y1}H${X-14}Q${X},${y1} ${X},${y1+14*down}V${y2-14*down}Q${X},${y2} ${X-14},${y2}H${x2+10}`;tip=[x2+4,y2];dir='l';lx=X-8;ly=y1-9;anchor='end';if(o.n<50){lx=X+10;ly=(y1+y2)/2+5;anchor='start'}
  }else{const up=o.arc>0,off=t<f?1:-1,ax=a.x+a.w/2-off*(o.h>90?0:10),bx=b.x+b.w/2+off*(o.h>90?-14:14),y1=up?a.y-4:a.y+a.h+4,y2=up?b.y-10:b.y+b.h+10,Y=up?a.y-o.h:a.y+a.h+o.h,s=up?1:-1,r=14,k=bx<ax?-1:1;
   d=`M${ax},${y1}V${Y+r*s}Q${ax},${Y} ${ax+r*k},${Y}H${bx-r*k}Q${bx},${Y} ${bx},${Y+r*s}V${y2}`;tip=[bx,up?b.y-4:b.y+b.h+4];dir=up?'d':'u';lx=(ax+bx)/2;ly=up?Y-10:Y+22}
  add('path',{d,class:c});const [x,y]=tip;
  add('path',{class:'head'+on,d:{r:`M${x},${y}l-9,-5v10z`,l:`M${x},${y}l9,-5v10z`,d:`M${x},${y}l-5,-9h10z`,u:`M${x},${y}l-5,9h10z`}[dir]});
  if(o.cut){const x=tall?a.x+a.w/2:lx,y=tall?(a.y+a.h+b.y)/2:a.y+a.h/2;add('path',{class:'cut',d:`M${x-8},${y-8}l16,16m0,-16l-16,16`});if(tall)lx+=4}
  words.push([lx,ly,anchor,(o.cut?'x':'')+on,tall&&o.short||label]);
 }
 for(const [x,y,a,c,s] of words)add('text',{x,y,'text-anchor':a,class:c},s);
}
const sys=document.getElementById('sys'),btn=[...sys.querySelectorAll('button')],rows=[...document.querySelectorAll('#grid tbody tr')];
let now=2;
function pick(i){now=i;btn.forEach((b,j)=>b.setAttribute('aria-pressed',i===j));
 document.querySelectorAll('#grid tr').forEach(r=>[...r.cells].forEach((c,j)=>c.classList.toggle('on',j===i+1)));
 const who=v=>rows.filter(r=>r.cells[i+1].textContent.includes(v)).map(r=>r.cells[0].firstChild.data+(r.cells[i+1].textContent.includes('once')?' (once I approve)':'')).join(', ')||'Nothing';
 const p=document.getElementById('pick');p.innerHTML='<h3></h3><p></p><dl><div><dt>Made by</dt><dd></dd></div><div><dt>Read by</dt><dd></dd></div><div><dt>Updated by</dt><dd></dd></div></dl>';
 p.querySelector('h3').textContent=btn[i].textContent;p.querySelector('p').textContent=ABOUT[i];['makes','reads','updates'].forEach((v,k)=>p.querySelectorAll('dd')[k].textContent=who(v));
 draw(sys,SYS,i)}
btn.forEach((b,i)=>b.onclick=()=>pick(i));
const all=()=>{draw(sys,SYS,now)};
pick(2);all();new ResizeObserver(all).observe(sys);document.fonts?.ready.then(all);
