/* The mailroom figure and the fingerprint box. The page says the same things without this file. */
const q=(s,r=document)=>r.querySelector(s),rooms=[...document.querySelectorAll('.room')],parcel=q('#parcel'),say=q('#say'),pause=q('#pause'),house=q('.house');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const RUNS={ok:{n:6},
 repeat:{n:3,end:['Stopped at the mail tray.','The link is already in my notes, so it is not saved again.']},
 wrong:{n:2,end:['Stopped at the checking desk.','The link opens something else, so the assistant should drop it. I wrote that rule, but this step runs outside my computer, so I have no record to show.']},
 unsure:{n:5,end:['Waiting at my desk.','No folder is a clear fit. It stays parked until I decide.']}};
let at=0,run=null,i=0,timer=0;
function place(){const r=rooms[at],[x,y]=r.dataset.at.split(',').map(Number),s=q('svg',r).getBoundingClientRect(),h=house.getBoundingClientRect(),k=s.width/190;
 parcel.style.transform=`translate(${s.left-h.left-house.clientLeft+x*k-parcel.offsetWidth/2}px,${s.top-h.top-house.clientTop+y*k-parcel.offsetHeight/2}px)`}
function go(n,end){at=n;rooms.forEach((r,j)=>j===n?r.setAttribute('aria-current','step'):r.removeAttribute('aria-current'));
 parcel.classList.toggle('link',n>3);parcel.classList.toggle('stop',!!end);place();
 const b=document.createElement('b');b.textContent=end?end[0]:q('b',rooms[n]).textContent+'.';say.replaceChildren(b,' '+(end?end[1]:rooms[n].dataset.say))}
const label=()=>pause.textContent=timer?'Pause':'Play';
function halt(){clearTimeout(timer);timer=0;label()}
function step(){const R=RUNS[run],last=i===R.n-1;say.setAttribute('aria-live',last?'polite':'off');go(i,last&&R.end);i++;
 if(last){run=null;halt()}else{timer=setTimeout(step,2400);label()}}
function start(k){halt();run=k;i=0;step()}
rooms.forEach((r,n)=>r.onclick=()=>{halt();run=null;say.setAttribute('aria-live','polite');go(n)});
document.querySelectorAll('[data-run]').forEach(b=>b.onclick=()=>start(b.dataset.run));
pause.onclick=()=>timer?halt():run?step():start('ok');
q('#ctl').hidden=false;go(0);label();
new ResizeObserver(()=>{parcel.style.transition='none';place();parcel.offsetWidth;parcel.style.transition=''}).observe(house);
if(!calm)new IntersectionObserver((e,o)=>{if(e.some(x=>x.isIntersecting)){o.disconnect();if(!run&&at===0&&!window.still)start('ok')}},{threshold:innerWidth>760?.95:.4}).observe(house);
