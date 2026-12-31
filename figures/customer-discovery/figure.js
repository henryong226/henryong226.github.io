const F=$('#calc'),usd=v=>'$'+Math.round(v).toLocaleString('en-US'),mil=v=>'$'+(v/1e6).toFixed(1)+' million';
function calc(){const g=n=>+F.elements[n].value/100,base=['extra','miss','late','paid','fee'].every(n=>F.elements[n].value===F.elements[n].defaultValue);
 for(const l of F.querySelectorAll('label'))$('output',l).textContent=$('input',l).value+'%';
 const missed=10.69e6*g('extra')*g('miss')*g('late'),got=missed*(base?.487688:g('paid')),fee=got*g('fee');
 $('#mk').textContent=mil(fee*1113);$('#one').textContent=`One average warehouse misses ${usd(missed)}, collects ${usd(got)} of it and pays a fee of ${usd(fee)}.`}
F.oninput=calc;F.onreset=()=>setTimeout(calc);calc();
const Y=[['First model',49.8,'Each company collects $106,900 a year in missed charges. It pays $18,000 a year plus 25%.'],['Follow each charge to the end',28.1,'Some charges are never found, billed or paid. Each company collects between $26,000 and $29,000.'],['Set a price the customer can live with',8.7,'At the old price a warehouse kept about $190 a year, so there was no reason to buy. The new price is 30% of what it collects, with no yearly fee.']];
$('#why').innerHTML=Y.map(([n,v,t],i)=>`<li><div class="n"><span>${n}</span><span>$${v} million</span></div><div class="t"><i style="width:${v/49.8*100}%;background:${i==2?'#3987e5':'#2f4a70'}"></i></div><p class="soft">${t}</p></li>`).join('');
