'use strict';
(() => {
const D=window.DIVVY_DATA;
if(!D){document.getElementById('main').textContent='Data could not load. Keep data.js beside index.html, or use the standalone HTML.';return;}
const $=id=>document.getElementById(id);
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(x,d=0)=>Number(x).toLocaleString('en-US',{minimumFractionDigits:d,maximumFractionDigits:d});
const short=x=>x>=1e6?`${(x/1e6).toFixed(1)}M`:x>=1000?`${+(x/1000).toFixed(1)}k`:fmt(x);
const months=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const blue='#1878b2',orange='#d67a35',gray='#a7b7c4';
let current='overview';
function navigate(id){if(!['overview','stations','weather','methods'].includes(id))id='overview';current=id;document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==id);document.querySelectorAll('.nav').forEach(x=>{x.classList.toggle('active',x.dataset.nav===id);if(x.dataset.nav===id)x.setAttribute('aria-current','page');else x.removeAttribute('aria-current');});history.replaceState(null,'','#'+id);$('tooltip').hidden=true;window.scrollTo({top:0,behavior:'instant'});}
document.querySelectorAll('[data-nav]').forEach(b=>b.addEventListener('click',()=>navigate(b.dataset.nav)));
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();navigate('overview')});
function svgStart(w,h,label){return `<svg viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">`;}
function linePath(points){return points.map(([x,y],i)=>`${i?'L':'M'}${x.toFixed(2)},${y.toFixed(2)}`).join(' ');}
function grid(w,h,max,{left=47,right=15,top=22,bottom=38}={}){let s='';for(let i=0;i<=4;i++){const v=max*i/4,y=h-bottom-(h-top-bottom)*i/4;s+=`<line x1="${left}" y1="${y}" x2="${w-right}" y2="${y}" stroke="#e7edf2"/><text x="${left-9}" y="${y+4}" text-anchor="end">${short(v)}</text>`;}return s;}
function tipAttrs(text){return `tabindex="0" data-tip="${esc(text)}" aria-label="${esc(text)}"`;}
function renderOverview(){const user=$('overview-user').value,rate=$('month-metric').value==='rate';
const selected=D.riders.filter(r=>user==='all'||r.member_casual===user),total=selected.reduce((n,r)=>n+r.trips,0);
$('overview-kpis').innerHTML=[['Retained rides',fmt(total),user==='all'?'All rider groups':user==='member'?'Member trips':'Casual trips'],['Member trip share','63.99%','Fixed full-year share'],['Duration median · member','8.74 min','Eligible durations only'],['Duration median · casual','11.89 min','Eligible durations only']].map(([l,v,n])=>`<div class="kpi"><span>${l}</span><strong>${v}</strong><small>${n}</small></div>`).join('');
const values=months.map((_,i)=>D.monthly.filter(r=>r.month===i+1&&(user==='all'||r.member_casual===user)).reduce((n,r)=>n+(rate?r.trips_per_day:r.trips),0));
const w=560,h=290,l=47,r=15,b=38,t=22,max=Math.max(...values)*1.12,step=(w-l-r)/12;
let s=svgStart(w,h,`Monthly ${rate?'daily rates':'trip totals'}, ${user} riders`)+grid(w,h,max);
values.forEach((v,i)=>{const x=l+i*step+step*.15,y=h-b-v/max*(h-t-b);s+=`<rect x="${x}" y="${y}" width="${step*.70}" height="${h-b-y}" rx="3" fill="${i===values.indexOf(Math.max(...values))?orange:blue}" ${tipAttrs(`${months[i]}: ${fmt(v,rate?1:0)} ${rate?'trips per calendar day':'trips'}`)}/><text x="${l+(i+.5)*step}" y="${h-13}" text-anchor="middle" style="font-size:12px">${months[i]}</text>`;});
$('monthly-chart').innerHTML=s+'</svg>';$('month-caption').textContent=rate?'Average starts per calendar day':'Total starts in each calendar month';
const peak=values.indexOf(Math.max(...values));$('monthly-takeaway').textContent=`${months[peak]} has the highest ${rate?'daily rate':'total'} for this selection: ${fmt(values[peak],rate?1:0)} ${rate?'rides per day':'rides'}. Monthly rates use every day of each month.`;
const lines=[0,1].map(type=>Array.from({length:24},(_,hour)=>D.hourly.filter(r=>r.is_weekend===type&&r.start_hour===hour&&(user==='all'||r.member_casual===user)).reduce((n,r)=>n+r.trips_per_day_at_hour,0)));
const lineMax=Math.max(...lines.flat())*1.12;
s=svgStart(w,h,`Hourly riding by day type, ${user} riders`)+grid(w,h,lineMax);
for(let hour=0;hour<24;hour+=3)s+=`<text x="${l+hour/23*(w-l-r)}" y="${h-13}" text-anchor="middle">${hour}</text>`;
lines.forEach((line,idx)=>{const points=line.map((v,i)=>[l+i/23*(w-l-r),h-b-v/lineMax*(h-t-b)]);s+=`<path d="${linePath(points)}" fill="none" stroke="${idx?orange:blue}" stroke-width="3" ${idx?'stroke-dasharray="6 4"':''}/>`;points.forEach(([x,y],i)=>s+=`<circle cx="${x}" cy="${y}" r="4" fill="${idx?orange:blue}" ${tipAttrs(`${idx?'Weekend':'Weekday'}, ${i}:00: ${fmt(line[i],1)} trips per day at this hour`)}/>`);});
$('hourly-chart').innerHTML=s+'</svg>';
}
function initStations(){const opts=D.stations.map(s=>`<option value="${esc(s.station_id)}">${esc(s.display_name)} [${esc(s.station_id)}]</option>`).join('');$('station-a').innerHTML=opts;$('station-b').innerHTML=opts;setPair();
$('station-table').innerHTML='<table><thead><tr><th>Station / published ID</th><th>Departures</th><th>Arrivals</th><th>Weekday / day</th><th>Weekend / day</th></tr></thead><tbody>'+D.stations.map(s=>`<tr><td>${esc(s.display_name)}<small>${esc(s.station_id)}</small></td><td>${fmt(s.departures)}</td><td>${fmt(s.arrivals)}</td><td>${fmt(s.weekday_departures_per_day,2)}</td><td>${fmt(s.weekend_departures_per_day,2)}</td></tr>`).join('')+'</tbody></table>';
}
function setPair(){const peak=$('station-view').value==='peak';$('station-a').value=peak?'CHI00281':'CHI01747';$('station-b').value=peak?'CHI00498':'CHI00509';renderStations();}
function renderStations(){const stations=[$('station-a').value,$('station-b').value].map(id=>D.stations.find(s=>s.station_id===id));
$('station-cards').innerHTML=stations.map((s,i)=>`<article class="panel station-card"><span class="eyebrow">STATION ${i?'B':'A'} · ANNUAL DEPARTURE RANK ${s.departure_rank}</span><h3>${esc(s.display_name)}</h3><div class="station-id">Published ID ${esc(s.station_id)}</div><div class="station-stats"><div><strong>${fmt(s.departures)}</strong><span>Recorded departures</span></div><div><strong>${fmt(s.arrivals)}</strong><span>Recorded arrivals</span></div></div></article>`).join('');
const w=880,h=215,l=65,r=75,top=35,bottom=40,max=Math.max(...stations.flatMap(s=>[s.weekday_departures_per_day,s.weekend_departures_per_day]))*1.12,plot=w-l-r;
let s=svgStart(w,h,'Weekday and weekend daily departures for selected stations');
for(let i=0;i<=4;i++){const x=l+plot*i/4;s+=`<line x1="${x}" y1="15" x2="${x}" y2="${h-bottom}" stroke="#e7edf2"/><text x="${x}" y="${h-15}" text-anchor="middle">${fmt(max*i/4)}</text>`;}
stations.forEach((v,i)=>{s+=`<text x="18" y="${top+i*80+25}" font-weight="700">${i?'B':'A'}</text>`;['weekday','weekend'].forEach((type,j)=>{const n=v[type+'_departures_per_day'],y=top+i*80+j*25;s+=`<rect x="${l}" y="${y}" width="${n/max*plot}" height="19" rx="3" fill="${j?orange:blue}" ${tipAttrs(`${v.display_name}, ${type}: ${fmt(n,2)} departures per calendar day`)}/><text x="${l+n/max*plot+8}" y="${y+14}">${fmt(n,2)}</text>`;});});$('station-chart').innerHTML=s+'</svg>';
$('station-takeaway').textContent=stations[0].station_id===stations[1].station_id?'The same station is selected twice. Choose another ID for a comparison.':stations.map((s,i)=>`Station ${i?'B':'A'} records ${(s.weekend_departures_per_day/s.weekday_departures_per_day).toFixed(2)}× as many daily departures on weekends as on weekdays.`).join(' ');
renderStationPeaks(stations);
}

function renderStationPeaks(stations){
const peak=$('station-view').value==='peak';$('station-peak-panel').hidden=!peak;$('station-daytype-panel').hidden=peak;
const rows=stations.flatMap((station,i)=>['AM','PM'].map(period=>({...D.stationPeaks.find(r=>r.station_id===station.station_id&&r.peak_period===period),letter:i?'B':'A'})));
const w=880,h=340,l=150,r=75,t=32,step=70,max=Math.max(...rows.flatMap(x=>[x.departures_per_weekday,x.arrivals_per_weekday]),1)*1.15,plot=w-l-r;
let s=svgStart(w,h,'Morning and evening departures and arrivals per weekday for selected stations');
for(let i=0;i<=4;i++){const x=l+plot*i/4;s+=`<line x1="${x}" y1="12" x2="${x}" y2="${h-40}" stroke="#e7edf2"/><text x="${x}" y="${h-15}" text-anchor="middle">${fmt(max*i/4,1)}</text>`;}
rows.forEach((row,i)=>{const y=t+i*step;s+=`<text x="8" y="${y+14}" style="font-size:14px;font-weight:650">Station ${row.letter} · ${row.peak_period}</text>`;
['departures','arrivals'].forEach((field,j)=>{const n=row[field+'_per_weekday'],yy=y+j*23;s+=`<rect x="${l}" y="${yy}" width="${n/max*plot}" height="17" rx="3" fill="${j?orange:blue}" ${tipAttrs(`${row.display_name}, ${row.peak_period} ${field}: ${fmt(n,2)} per weekday (${fmt(row[field])} total)`)}/><text x="${l+n/max*plot+7}" y="${yy+13}">${fmt(n,2)}</text>`;});});
$('station-peak-chart').innerHTML=s+'</svg>';
const signed=n=>(n>0?'+':'')+fmt(n,2);
$('station-peak-takeaway').textContent=stations[0].station_id===stations[1].station_id?'The same station is selected twice. Choose another ID for a comparison.':stations.map((station,i)=>{const rs=rows.filter(r=>r.letter===(i?'B':'A'));return `Station ${i?'B':'A'} net departures: AM ${signed(rs[0].net_departures_per_weekday)}, PM ${signed(rs[1].net_departures_per_weekday)} per weekday.`;}).join(' ');
$('station-peak-table').innerHTML='<table><thead><tr><th>Station / ID</th><th>Window</th><th>Departures</th><th>Arrivals</th><th>Departures / day</th><th>Arrivals / day</th><th>Net / day</th></tr></thead><tbody>'+D.stationPeaks.map(row=>`<tr><td>${esc(row.display_name)}<small>${esc(row.station_id)}</small></td><td>${row.peak_period}</td><td>${fmt(row.departures)}</td><td>${fmt(row.arrivals)}</td><td>${fmt(row.departures_per_weekday,2)}</td><td>${fmt(row.arrivals_per_weekday,2)}</td><td>${signed(row.net_departures_per_weekday)}</td></tr>`).join('')+'</tbody></table>';
$('station-peak-summary').textContent=`Across the fixed top 20, ${D.peakSummary.strict_sign_reversal_stations} IDs have opposite AM/PM net signs. Some differences are small. Positive means more recorded departures; negative means more recorded arrivals. This does not establish daily recurrence, significance, trip purpose, or bike shortages.`;
}

let weatherRows=[];
function inspectDay(date){const row=weatherRows.find(r=>r.date_key===date);if(!row)return;
const day=new Date(row.date_key+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'short',day:'numeric'});
$('day-inspector').innerHTML=`<h3>${esc(day)}</h3><div class="day-name">2025 · ${row.member_casual==='member'?'Member':'Casual'} rides</div><div class="day-number">${fmt(row.trips)}<span>rides started this day</span></div><div class="day-values"><div><span>Temperature midpoint</span><strong>${fmt(row.temp_mid_c,1)}°C</strong></div><div><span>Precipitation</span><strong>${fmt(row.precip_mm,1)} mm</strong></div><div><span>Day type</span><strong>${row.is_weekend?'Weekend':'Weekday'}</strong></div></div>${row.trace_precip?'<p class="small-note">Trace precipitation was recorded; it remains below the 1 mm comparison threshold.</p>':''}`;
}
function renderWeather(){const user=$('weather-user').value,day=$('weather-day').value,wet=$('weather-wet').value;
weatherRows=D.dailyWeather.filter(r=>r.member_casual===user&&(day==='all'||r.is_weekend===+day)&&(wet==='all'||(wet==='wet'?r.precip_mm>=1:r.precip_mm<1)));
$('weather-count').textContent=`${weatherRows.length} daily observations · ${user==='member'?'Member':'Casual'} trips`;
const w=730,h=350,l=58,r=18,t=22,b=50,max=20000,minX=-25,maxX=35;
let s=svgStart(w,h,'Temperature midpoint and daily trip counts; focus points for details')+grid(w,h,max,{left:l,right:r,top:t,bottom:b});
for(let v=-20;v<=30;v+=10){let x=l+(v-minX)/(maxX-minX)*(w-l-r);s+=`<text x="${x}" y="${h-25}" text-anchor="middle">${v}°</text>`;}
s+=`<text x="${l}" y="12" class="plot-unit">Trips / day</text><text x="${(w+l-r)/2}" y="${h-3}" text-anchor="middle">Temperature midpoint (°C)</text>`;
weatherRows.forEach(row=>{const x=l+(row.temp_mid_c-minX)/(maxX-minX)*(w-l-r),y=h-b-row.trips/max*(h-t-b),tip=`${row.date_key} · ${fmt(row.trips)} rides · ${fmt(row.temp_mid_c,1)}°C · ${fmt(row.precip_mm,1)} mm`;
s+=`<circle cx="${x}" cy="${y}" r="4.2" fill="${row.precip_mm>=1?blue:gray}" opacity=".78" data-date="${row.date_key}" ${tipAttrs(tip)}/>`;});
$('weather-chart').innerHTML=s+'</svg>';
if(weatherRows.length)inspectDay(weatherRows[Math.floor(weatherRows.length/2)].date_key);else $('day-inspector').innerHTML='<p>No days match these filters.</p>';
}
function renderModels(){const models=['member','casual'].map(u=>D.weatherModels.find(r=>r.member_casual===u&&r.threshold_mm===1&&!r.quadratic));
$('model-comparison').innerHTML='<div class="table-wrap"><table><thead><tr><th>Comparison</th><th>Members</th><th>Casual riders</th></tr></thead><tbody>'+[['Raw daily means','raw_difference_pct'],['Month × day-type standardization','calendar_standardized_difference_pct'],['Calendar + temperature model','modeled_wet_difference_pct']].map(([l,k])=>`<tr><td>${l}</td>${models.map((m,i)=>`<td><strong style="color:${i?orange:blue}">${fmt(m[k],1)}%</strong></td>`).join('')}</tr>`).join('')+'</tbody></table></div>';
}
function renderMethods(){const v=D.verification;$('verification-tests').textContent=`${v.unit_tests_passed} tests passed`;$('verification-outputs').innerHTML=`${v.matching_tables} tables reproduced<br>${v.matching_figures} identical PNGs`;$('verification-description').textContent=`Divvy 2025 and NOAA/NCEI GHCN-Daily station USW00094846. Full verified rebuild: ${fmt(v.pipeline_seconds,2)} seconds in an isolated Python environment on macOS. ${v.acquisition}`;$('coverage-chart').innerHTML=D.coverage.map(r=>`<div class="coverage-row"><div><span>${r.rideable_type==='classic_bike'?'Classic':'Electric'} / ${r.member_casual==='member'?'Member':'Casual'}</span><strong>${fmt(r.missing_either_pct,2)}%</strong></div><div class="coverage-track"><div class="coverage-fill" style="width:${r.missing_either_pct}%;background:${r.member_casual==='member'?blue:orange}"></div></div></div>`).join('');renderQA();}
function renderQA(){const openQuestions=new Set(Array.from(document.querySelectorAll('#qa-list details[open] summary')).map(el=>el.textContent));const query=$('qa-search').value.trim().toLowerCase(),zh=$('chinese-notes').checked;const rows=D.qa.filter(q=>[q.question,q.answer,q.zh].join(' ').toLowerCase().includes(query));$('qa-list').innerHTML=rows.length?rows.map(q=>`<details class="qa" ${openQuestions.has(q.question)?'open':''}><summary>${esc(q.question)}</summary><p>${esc(q.answer)}</p>${zh?`<p class="zh" lang="zh">${esc(q.zh)}</p>`:''}</details>`).join(''):'<p class="empty">No matching questions. Try “weather”, “station”, or “SQLite”.</p>';}
function reset(){ $('station-view').value='peak';$('overview-user').value='all';$('month-metric').value='rate';$('weather-user').value='member';$('weather-day').value='all';$('weather-wet').value='all';$('qa-search').value='';$('chinese-notes').checked=false;document.querySelectorAll('#qa-list details').forEach(e=>e.open=false);setPair();renderOverview();renderWeather();renderQA();document.querySelectorAll('.data-details, .model-panel details, #station-peak-panel details').forEach(e=>e.open=false);$('tooltip').hidden=true;}
['overview-user','month-metric'].forEach(id=>$(id).addEventListener('change',renderOverview));
['station-a','station-b','station-view'].forEach(id=>$(id).addEventListener('change',renderStations));
['weather-user','weather-day','weather-wet'].forEach(id=>$(id).addEventListener('change',renderWeather));
$('station-preset').addEventListener('click',setPair);$('qa-search').addEventListener('input',renderQA);$('chinese-notes').addEventListener('change',renderQA);$('reset').addEventListener('click',reset);
function showTooltip(el,e){const tt=$('tooltip');tt.textContent=el.dataset.tip;tt.hidden=false;const bounds=el.getBoundingClientRect(),x=e?.clientX??bounds.x+bounds.width/2,y=e?.clientY??bounds.y;tt.style.left=Math.max(8,Math.min(window.innerWidth-tt.offsetWidth-12,x+14))+'px';tt.style.top=Math.max(8,Math.min(window.innerHeight-tt.offsetHeight-12,y-tt.offsetHeight-12))+'px';if(el.dataset.date)inspectDay(el.dataset.date);}
document.addEventListener('pointerover',e=>{const el=e.target.closest?.('[data-tip]');if(el)showTooltip(el,e);});document.addEventListener('pointerout',e=>{if(e.target.closest?.('[data-tip]'))$('tooltip').hidden=true;});document.addEventListener('focusin',e=>{if(e.target.matches('[data-tip]'))showTooltip(e.target);});document.addEventListener('focusout',e=>{if(e.target.matches('[data-tip]'))$('tooltip').hidden=true;});document.addEventListener('click',e=>{const el=e.target.closest?.('[data-date]');if(el)inspectDay(el.dataset.date);});document.addEventListener('keydown',e=>{if(e.key==='Escape')$('tooltip').hidden=true;});
initStations();renderOverview();renderWeather();renderModels();renderMethods();navigate(location.hash.slice(1)||'overview');
})();
