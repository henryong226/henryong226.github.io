// The two-star figure, the weekly chart and the bars. Drawing helpers ($, columns, run) come from ../../assets/page.js.
// Every number here has a source row in the evidence file. n = [label, value, shown text, second-period color].
const TABLES={
 requests:{name:'AI requests',note:'one row per request',x:30,y:50,main:1,db:'factMessage',rows:'88,951',lit:[],q:'What do the agents spend on?',big:'40%',say:'of the $7,438 total went to rereading saved context. Agents read far more than they write.',
  n:[['Rereading saved context',40.4,'40%'],['Saving context for an hour',27.5,'28%'],['Writing answers',19.9,'20%'],['Saving context for 5 minutes',12.2,'12%']],sql:'SELECT TokenType, SUM(Cost) AS Cost\nFROM vSpendBreakdown\nGROUP BY TokenType\nORDER BY Cost DESC;'},
 model:{name:'Model',note:'which AI',x:10,y:20,db:'dimModel',rows:'7',lit:['requests'],q:'Which model takes the money?',big:'91%',say:'of spending went to Opus, the model I used for most of the work.',
  n:[['Opus',91,'91%'],['Sonnet',7,'7%'],['Fable',1.9,'2%']],sql:'SELECT m.Family, SUM(f.NotionalCost) AS Cost\nFROM factMessage f\nJOIN dimModel m ON m.ModelKey = f.ModelKey\nGROUP BY m.Family;'},
 price:{name:'Price list',note:'the price that day',x:30,y:11,db:'dimPricing',rows:'10',lit:['requests'],q:'What did a request cost on the day it ran?',big:'10 prices',say:'One of them halved on October 8. The table keeps the old price and the new one with their dates, so each request is charged at the right one.',
  sql:'SELECT ModelName, EffectiveDate,\n       ExpirationDate, CacheReadRate\nFROM dimPricing\nORDER BY ModelName, EffectiveDate;'},
 session:{name:'Session type',note:'main or helper',x:9,y:50,db:'dimSessionType',rows:'2',lit:['requests'],q:'Do helper agents cost less?',big:'$0.05, not $0.11',say:'A helper agent works for the main one. Its average request cost less than half as much. The jobs differ, so this does not prove helpers are a better deal.',
  n:[['Main agent, per request',11.2,'$0.112'],['Helper agent, per request',4.71,'$0.047']],sql:'SELECT s.SessionType, COUNT(*) AS Requests,\n       AVG(f.NotionalCost) AS CostEach\nFROM factMessage f\nJOIN dimSessionType s\n  ON s.SessionTypeKey = f.SessionTypeKey\nGROUP BY s.SessionType;'},
 time:{name:'Time of day',note:'the hour',x:13,y:82,db:'dimTimeOfDay',rows:'24',lit:['requests'],q:'When do the agents work?',big:'51%',say:'of spending came between midnight and 6 am UTC. That is evening and late night on the US East Coast.',
  sql:'SELECT t.DayPart, SUM(f.NotionalCost) AS Cost\nFROM factMessage f\nJOIN dimTimeOfDay t\n  ON t.TimeOfDayKey = f.TimeOfDayKey\nGROUP BY t.DayPart;'},
 day:{name:'Day',note:'shared by both',x:50,y:24,db:'dimDate',rows:'125',lit:['requests','tasks'],q:'What does a finished task cost?',big:'$13.62, then $53.27',say:'in the middle week of each period. This is the table that makes the answer possible: both sides share the same calendar, so spending can be divided by finished work.',
  n:[['September 1 to October 6',13.62,'$13.62'],['November 2 to December 2',53.27,'$53.27',1]],sql:'SELECT Period, BlockNo, NotionalCost,\n       AcceptedTasks, CostPerAccepted\nFROM vWeeklyCostPerTask\nORDER BY Period, BlockNo;'},
 project:{name:'Project',note:'shared by both',x:50,y:76,db:'dimProject',rows:'2,259',lit:['requests','tasks'],q:'How much of the bill has a job attached?',big:'40%',say:'of spending could be linked to a task. The rest came from sessions that never named one. My records only started naming tasks in October.',
  n:[['Linked to a task',2976.62,'$2,977'],['No task named',4461.29,'$4,461']],sql:"SELECT CASE WHEN p.RootCode = 'UNATTRIB'\n            THEN 'No task' ELSE 'Task' END AS Link,\n       SUM(f.NotionalCost) AS Cost\nFROM factMessage f\nJOIN dimProject p ON p.ProjectKey = f.ProjectKey\nGROUP BY CASE WHEN p.RootCode = 'UNATTRIB'\n              THEN 'No task' ELSE 'Task' END;"},
 tasks:{name:'Tasks',note:'one row per task',x:70,y:50,main:1,db:'factTask',rows:'2,258',lit:[],q:'How many tasks got finished?',big:'376 of 2,258',say:'were closed with a written reason and stayed closed. Most of the rest are still open.',
  sql:'SELECT COUNT(*) AS Tasks,\n       SUM(CAST(Accepted AS int)) AS Finished\nFROM factTask;'},
 kind:{name:'Kind of work',note:'feature, bug, ...',x:90,y:20,db:'dimIssueType',rows:'6',lit:['tasks'],q:'Did the work get easier?',big:'No sign of it',say:'I checked, because easier work would make a lower cost meaningless. New features and bug fixes made up more of the finished work in the second period, not less.',
  n:[['First period',32.2,'32%'],['Second period',46.5,'47%',1]],sql:'SELECT Period, FeatureBugShare\nFROM vTaskMix\nORDER BY Period;'},
 priority:{name:'Priority',note:'how urgent',x:70,y:11,db:'dimPriority',rows:'5',lit:['tasks'],q:'Do urgent tasks close faster?',big:'Not the top ones',say:'The 9 closed tasks marked most urgent took a median of 41 hours. The 233 at the next level took about 3. Nine is a small group.',
  n:[['Most urgent',40.97,'41 hours'],['Next level',3.12,'3.1 hours']],sql:'SELECT DISTINCT p.PriorityLabel,\n       PERCENTILE_CONT(0.5) WITHIN GROUP\n         (ORDER BY f.LeadHours)\n         OVER (PARTITION BY p.PriorityLabel) AS Hours\nFROM factTask f\nJOIN dimPriority p ON p.PriorityKey = f.PriorityKey\nWHERE f.ClosedDateID > 0;'},
 status:{name:'Status',note:'open, closed, ...',x:91,y:50,db:'dimStatus',rows:'6',lit:['tasks'],q:'How much is still open?',big:'1,805 of 2,258',say:'tasks were open on December 14, when I took the snapshot. 389 were closed.',
  n:[['Open',1805,'1,805'],['Closed',389,'389']],sql:'SELECT s.Status, COUNT(*) AS Tasks\nFROM factTask f\nJOIN dimStatus s ON s.StatusKey = f.StatusKey\nGROUP BY s.Status;'},
 waiting:{name:'Waiting on',note:'blocked by others',x:87,y:82,db:'dimDependencyBand',rows:'3',lit:['tasks'],q:'Do blocked tasks take longer?',big:'Yes, by about 9 days',say:'Tasks that wait on three or more others had a median age of 80 days, against 71 for tasks that wait on none. Open tasks count up to December 14 (p = 0.0008).',
  n:[['Waits on 3 or more',79.8,'80 days'],['Waits on none',70.7,'71 days']],sql:'SELECT DISTINCT BandLabel,\n       PERCENTILE_CONT(0.5) WITHIN GROUP\n         (ORDER BY LeadHours)\n         OVER (PARTITION BY BandLabel) AS Hours\nFROM vTaskLead;'}
};
const ASKS=['day','model','session','kind','waiting','project'],map=$('#map'),panel=$('#panel');
for(const [hub,ends] of [['requests',['model','price','session','time','day','project']],['tasks',['day','project','kind','priority','status','waiting']]])
 for(const e of ends){const a=TABLES[hub],b=TABLES[e];S($('svg',map),'line',{x1:b.x,y1:b.y,x2:a.x,y2:a.y,'data-a':hub,'data-b':e})}
const bars=n=>{const top=Math.max(...n.map(r=>r[1]));return `<ul class="hb">${n.map(([l,v,t,two])=>`<li><div class="n"><span>${l}</span><span>${t}</span></div><div class="t"><i class="${two?'k2':'k1'}" style="width:${v/top*100}%"></i></div></li>`).join('')}</ul>`};
function pick(k,go){const t=TABLES[k],on=new Set([k,...t.lit]);
 document.querySelectorAll('[data-k]').forEach(b=>{b.setAttribute('aria-pressed',b.dataset.k===k);b.classList.toggle('on',on.has(b.dataset.k))});
 map.querySelectorAll('line').forEach(l=>l.classList.toggle('on',t.main?l.dataset.a===k:l.dataset.b===k));
 panel.innerHTML=`<h3>${t.q}</h3><p class="big">${t.big}</p><p>${t.say}</p>${t.n?bars(t.n):''}<p class="rows">Table: <code>${t.db}</code>, ${t.rows} rows</p><details><summary>See the SQL</summary><pre tabindex="0" role="region" aria-label="SQL for this question"><code></code></pre></details>`;
 $('code',$('pre',panel)).textContent=t.sql;
 const top=panel.getBoundingClientRect().top+(frameElement?.getBoundingClientRect().top||0);if(go&&(top<50||top>parent.innerHeight*.75))panel.scrollIntoView({block:'start'})}
const add=(box,k,html,cls='')=>{const b=document.createElement('button');b.type='button';b.dataset.k=k;b.className=cls;b.innerHTML=html;b.onclick=()=>pick(k,1);box.append(b);return b};
ASKS.forEach(k=>add($('.asks'),k,TABLES[k].q));
for(const k in TABLES){const t=TABLES[k],b=add(map,k,`${t.name}<span>${t.note}</span>`,t.main?'main':'');b.style.left=t.x+'%';b.style.top=t.y+'%'}
pick('day');

const R=[[0,1,333.53,16],[0,2,366.62,30],[0,3,639.50,45],[0,4,1048.74,77],[0,5,967.39,88],[1,1,1045.22,15],[1,2,405.44,11],[1,3,142.34,12],[1,4,110.63,1]];
const usd=(v,s)=>'$'+v.toLocaleString('en-US',s?{maximumFractionDigits:0}:{minimumFractionDigits:2,maximumFractionDigits:2});
const M={cost:{f:r=>r[2]/r[3],fmt:usd,max:120,ticks:[0,40,80,120],med:[13.62,53.27],say:'The middle week cost $13.62 per finished task in the first period and $53.27 in the second.'},
 spend:{f:r=>r[2],fmt:usd,max:1200,ticks:[0,400,800,1200],say:'Spending fell 34% per day between the two periods.'},
 done:{f:r=>r[3],fmt:v=>String(v),max:100,ticks:[0,25,50,75,100],say:'Finished tasks fell from 261 to 43 over the two full periods. That is a much bigger drop than spending.'}};
let view='cost';const weeks=()=>{const o=M[view];columns($('#weeks'),{...o,rows:R.map(r=>({g:r[0],l:String(r[1]),v:o.f(r),n:(r[0]?'Second':'First')+' period, week '+r[1]}))});const c=$('#weeks svg');c.append(...c.querySelectorAll('text.v')); // labels sit above the dashed line
 $('#say').textContent=o.say;$('#medkey').hidden=view!=='cost'};run(weeks);
document.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{view=b.dataset.m;document.querySelectorAll('[data-m]').forEach(x=>x.setAttribute('aria-pressed',x===b));weeks()});
$('#tbl tbody').innerHTML=R.map(r=>`<tr><td>${r[0]?'Second':'First'} period, week ${r[1]}</td><td class="r">${usd(r[2])}</td><td class="r">${r[3]}</td><td class="r">${usd(r[2]/r[3])}</td></tr>`).join('');
