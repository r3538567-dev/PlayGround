(() => {
  'use strict';
  const states = ["Alabama","Alaska","Arizona","Arkansas","California","Colorado","Connecticut","Delaware","Florida","Georgia","Idaho","Illinois","Indiana","Iowa","Kansas","Kentucky","Louisiana","Maine","Maryland","Massachusetts","Michigan","Minnesota","Mississippi","Missouri","Montana","Nebraska","Nevada","New Hampshire","New Jersey","New Mexico","New York","North Carolina","North Dakota","Ohio","Oklahoma","Oregon","Pennsylvania","Rhode Island","South Carolina","South Dakota","Tennessee","Texas","Utah","Vermont","Virginia","Washington","West Virginia","Wisconsin","Wyoming"];
  const ratings = ['EF0','EF1','EF2','EF3','EF4'];
  const ratingWeights = [25,31,24,15,5];
  const directions = ['SW → NE','W → E','NW → SE','S → N','E → W','NE → SW'];
  const countyNames = ['Alder','Ashford','Briar','Clover','Cypress','Dunlin','Elmwood','Fairview','Fox Hollow','Glenwood','Hawthorn','Juniper','Kingfisher','Larkspur','Maple','Northfield','Oakridge','Pinecrest','Quarry','Redstone','Silver Creek','Thistle','Twin Forks','Willow'];
  const cityNames = ['Juniper Falls','Millhaven','Cedar Ridge','Northgate','Hollow Creek','Pine Crossing','Ashbury','Clearwater','West Briar','Maple Junction','Fox Run','Redfield','Willow Bend','Stonebridge'];
  const $ = id => document.getElementById(id);
  const el = {year:$('yearInput'),state:$('stateInput'),county:$('countyInput'),city:$('cityInput'),name:$('nameInput'),generate:$('generateBtn'),setup:$('setupPanel'),game:$('gamePanel'),archive:$('archivePanel'),map:$('mapGrid'),stormList:$('stormList'),log:$('logList'),score:$('scoreValue'),scoreBar:$('scoreBar'),covered:$('coveredValue'),count:$('stormCount'),round:$('roundLabel'),time:$('mapTime'),promptTitle:$('promptTitle'),promptText:$('promptText'),tokens:$('tokenCount'),advance:$('advanceBtn'),eventName:$('eventName'),place:$('eventPlace'),eventYear:$('eventYear'),mapCaption:$('mapCaption'),toast:$('toast'),archiveSummary:$('archiveSummary'),archiveRows:$('archiveRows')};
  let game = null;
  states.forEach(state => { const o=document.createElement('option'); o.value=state;o.textContent=state;el.state.append(o); });
  el.state.value='Kansas';
  const rand=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
  const pick=a=>a[Math.floor(Math.random()*a.length)];
  const weightedRating=()=>{let n=Math.random()*ratingWeights.reduce((a,b)=>a+b,0);for(let i=0;i<ratings.length;i++){n-=ratingWeights[i];if(n<0)return ratings[i]}return 'EF0'};
  const cellId=(r,c)=>r*5+c;
  const adjacent=(a,b)=>Math.abs(Math.floor(a/5)-Math.floor(b/5))+Math.abs(a%5-b%5)===1;
  function makePath(){
    const path=[rand(0,19)];
    const len=rand(3,5);
    while(path.length<len){const last=path[path.length-1],r=Math.floor(last/5),c=last%5;let options=[];if(r>0)options.push(last-5);if(r<3)options.push(last+5);if(c>0)options.push(last-1);if(c<4)options.push(last+1);options=options.filter(x=>!path.includes(x));if(!options.length)break;path.push(pick(options));}
    return path;
  }
  function buildStorms(n){
    const storms=[];
    for(let i=0;i<n;i++){
      const rating=weightedRating();
      const path=makePath();
      storms.push({id:i+1,rating,path,step:0,width:rand(60,2200),miles:(Math.random()*22+1).toFixed(1),speed:rand(15,70),direction:pick(directions),injuries:rating==='EF0'?rand(0,2):rating==='EF1'?rand(0,8):rating==='EF2'?rand(0,20):rating==='EF3'?rand(2,45):rand(5,80),fatalities:rating==='EF0'||rating==='EF1'?0:rating==='EF2'?rand(0,1):rating==='EF3'?rand(0,3):rand(0,5),warned:0,covered:false});
    }
    return storms;
  }
  function startGame(){
    const year=Number(el.year.value), state=el.state.value, county=el.county.value.trim(),city=el.city.value.trim(),name=el.name.value.trim();
    if(!Number.isInteger(year)||year<1950||year>2026){toast('Choose a year between 1950 and 2026.');el.year.focus();return}
    if(!county||!city||!name){toast('Fill in the county, city, and outbreak name first.');return}
    game={year,state,county,city,name,storms:buildStorms(rand(4,7)),active:0,score:0,covered:0,round:0,warnings:new Set(),warningTokens:2,logs:[],finished:false};
    el.setup.classList.add('hidden');el.archive.classList.add('hidden');el.game.classList.remove('hidden');
    el.eventName.textContent=name;el.place.textContent=`${county} · ${state}`;el.eventYear.textContent=String(year);el.mapCaption.textContent=`${county.toUpperCase()} PLAY GRID · NOT GEOGRAPHIC`;
    log(`Scenario generated near <b>${escapeHTML(city)}</b>. All data is fictional.`,'—');
    render();el.game.scrollIntoView({behavior:'smooth',block:'start'});
  }
  function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
  function activeStorm(){return game.storms[game.active]}
  function optionsFor(storm){
    if(storm.step>=storm.path.length-1)return [];
    const target=storm.path[storm.step+1], candidates=[target];
    let neighbors=Array.from({length:20},(_,i)=>i).filter(i=>i!==target&&!adjacent(i,target));
    // Candidate outlooks are nearby decoy counties alongside the eventual route county.
    neighbors=Array.from({length:20},(_,i)=>i).filter(i=>i!==target&&Math.abs(Math.floor(i/5)-Math.floor(target/5))<=1&&Math.abs(i%5-target%5)<=1);
    while(candidates.length<3&&neighbors.length){const i=rand(0,neighbors.length-1);candidates.push(neighbors.splice(i,1)[0]);}
    return {target,candidates};
  }
  function renderMap(){
    const storm=game.finished?game.storms[game.storms.length-1]:activeStorm(),forecast=game.finished?null:optionsFor(storm);el.map.innerHTML='';
    for(let i=0;i<20;i++){
      const cell=document.createElement('button');cell.type='button';cell.className='county-cell';cell.dataset.cell=String(i);
      const name=countyNames[(i+game.active*3)%countyNames.length];
      cell.innerHTML=`<span class="cell-name">${name}</span><span class="cell-state">${String.fromCharCode(65+Math.floor(i/5))}${(i%5)+1}</span>`;
      if(storm.path[storm.step]===i)cell.classList.add('storm-here');
      if(game.warnings.has(i))cell.classList.add('warned');
      if(forecast&&forecast.candidates.includes(i)&&!game.warnings.has(i))cell.classList.add('selectable');
      if(storm.path.slice(0,storm.step).includes(i))cell.classList.add('past');
      if(forecast&&forecast.candidates.includes(i))cell.addEventListener('click',()=>toggleWarning(i));
      el.map.append(cell);
    }
  }
  function renderStorms(){
    el.stormList.innerHTML=game.storms.map((s,i)=>`<div class="storm-row ${i===game.active&&!game.finished?'active':''}"><span class="storm-id">#${String(s.id).padStart(2,'0')}</span><div class="storm-info"><strong>${i<game.active?'Track complete':i===game.active?'Monitoring now':'Awaiting track'}</strong><small>${i<game.active?`${s.warned} warning${s.warned===1?'':'s'} issued`:i===game.active?`${s.path.length-s.step-1} projected move${s.path.length-s.step===2?'':'s'}`:'In outbreak sequence'}</small></div><span class="rating-chip ${['EF3','EF4'].includes(s.rating)?'strong':''}">${s.rating}</span></div>`).join('');
    el.count.textContent=String(game.storms.length).padStart(2,'0');
  }
  function render(){
    if(!game)return;
    const done=game.finished,storm=done?null:activeStorm(),forecast=done?null:optionsFor(storm);
    renderMap();renderStorms();el.score.textContent=game.score;el.scoreBar.style.width=`${Math.min(100,game.score/Math.max(1,game.storms.length*stormMaxScore())*100)}%`;el.covered.textContent=`${game.covered} / ${game.storms.length}`;
    el.round.textContent=done?'ARCHIVE READY':`ROUND ${String(game.round+1).padStart(2,'0')}`;el.time.textContent=`T+${String(Math.floor(game.round/60)).padStart(2,'0')}:${String(game.round%60).padStart(2,'0')}`;
    el.tokens.textContent=`${game.warningTokens>0?'◈ '.repeat(game.warningTokens):''}${game.warningTokens<2?'◇ '.repeat(2-game.warningTokens):''}`;
    if(done){el.promptTitle.textContent='Outbreak sequence complete';el.promptText.textContent='Your fictional archive is ready below.';el.advance.disabled=true;return;}
    if(forecast){el.promptTitle.textContent=`${storm.rating} track approaching`;el.promptText.textContent=`Select up to two highlighted counties to issue a warning before the storm moves.`;}
    el.advance.disabled=false;el.advance.querySelector('span').textContent=storm.step===storm.path.length-1?'COMPLETE TRACK':'ADVANCE ROUND';
  }
  function stormMaxScore(){return 100}
  function toggleWarning(id){
    if(!game||game.finished)return;
    if(game.warnings.has(id)){game.warnings.delete(id);game.warningTokens++;log(`Warning withdrawn from <b>${countyNames[(id+game.active*3)%countyNames.length]}</b>.`);render();return;}
    if(game.warningTokens<=0){toast('Two warnings per round—remove one to choose a different county.');return}
    game.warnings.add(id);game.warningTokens--;log(`Warning issued for <b>${countyNames[(id+game.active*3)%countyNames.length]}</b>.`);render();
  }
  function advance(){
    if(!game||game.finished)return;
    const s=activeStorm(),forecast=optionsFor(s),target=forecast&&forecast.target;
    if(target==null){finishStorm(s);return}
    game.round++;
    if(game.warnings.has(target)){
      const gained=100;game.score+=gained;game.covered++;s.warned++;s.covered=true;log(`<b>Warning verified.</b> ${countyNames[(target+game.active*3)%countyNames.length]} was covered. +${gained} pts.`);
    }else{
      const lost=Math.min(game.score,15);game.score-=lost;log(`<b>Track advanced.</b> No warning at the impacted county. −${lost} pts.`);
    }
    s.step++;game.warnings.clear();game.warningTokens=2;
    if(s.step>=s.path.length-1)finishStorm(s);else {render();}
  }
  function finishStorm(s){
    log(`<b>Track #${String(s.id).padStart(2,'0')} complete.</b> Simulated rating ${s.rating}; ${s.injuries} fictional injuries, ${s.fatalities} fictional fatalities.`);
    game.active++;
    if(game.active>=game.storms.length){game.finished=true;render();showArchive();return}
    game.warnings.clear();game.warningTokens=2;render();
  }
  function showArchive(){
    const totalInjuries=game.storms.reduce((n,s)=>n+s.injuries,0),totalFatalities=game.storms.reduce((n,s)=>n+s.fatalities,0),highest=game.storms.reduce((a,s)=>ratings.indexOf(s.rating)>ratings.indexOf(a)?s.rating:a,'EF0');
    const fields=[['OUTBREAK',game.name],['LOCATION',`${game.county}, ${game.state}`],['TORNADO TRACKS',game.storms.length],['MAXIMUM RATING',highest],['WATCH SCORE',`${game.score} pts`],['WARNINGS VERIFIED',`${game.covered} / ${game.storms.length}`],['INJURIES · FICTIONAL',totalInjuries],['FATALITIES · FICTIONAL',totalFatalities]];
    el.archiveSummary.innerHTML=fields.map(([label,value])=>`<div class="summary-cell"><span>${escapeHTML(label)}</span><b>${escapeHTML(value)}</b></div>`).join('');
    el.archiveRows.innerHTML=game.storms.map(s=>`<tr><td>TRACK #${String(s.id).padStart(2,'0')}</td><td><span class="rating-label ${s.rating.toLowerCase()}">${s.rating}</span></td><td>${s.width} yd</td><td>${s.miles} mi</td><td>${s.speed} mph</td><td>${s.warned} / ${s.path.length-1}</td></tr>`).join('');
    el.archive.classList.remove('hidden');el.archive.scrollIntoView({behavior:'smooth',block:'start'});
  }
  function log(message,time){
    if(!game)return;game.logs.unshift({message,time:time||`T+${String(Math.floor(game.round/60)).padStart(2,'0')}:${String(game.round%60).padStart(2,'0')}`});
    game.logs=game.logs.slice(0,12);el.log.innerHTML=game.logs.map(item=>`<div class="log-entry"><time>${item.time}</time><span>${item.message}</span></div>`).join('');
  }
  let toastTimer;function toast(message){el.toast.textContent=message;el.toast.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.toast.classList.remove('show'),2400)}
  el.generate.addEventListener('click',startGame);
  $('advanceBtn').addEventListener('click',advance);
  $('newScenarioBtn').addEventListener('click',()=>{el.game.classList.add('hidden');el.archive.classList.add('hidden');el.setup.classList.remove('hidden');el.setup.scrollIntoView({behavior:'smooth',block:'start'});});
  $('replayBtn').addEventListener('click',()=>{el.archive.classList.add('hidden');el.game.classList.add('hidden');el.setup.classList.remove('hidden');el.setup.scrollIntoView({behavior:'smooth',block:'start'});});
  const dialog=$('helpDialog');$('howBtn').addEventListener('click',()=>dialog.showModal());$('closeHelp').addEventListener('click',()=>dialog.close());$('gotItBtn').addEventListener('click',()=>dialog.close());
})();
