(()=>{
'use strict';
const DATA=window.R2I_DATA||{missions:[],modes:{}};
const MISSIONS=DATA.missions;
const MODES=DATA.modes;
const BASE=window.R2I_BASE||'./';
const KEY='r2i_state_v3';
const LEGACY_KEY='raceToImpactV2';
const $=(s,r=document)=>r.querySelector(s);
const $$=(s,r=document)=>[...r.querySelectorAll(s)];
const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
const esc=(v='')=>String(v).replace(/[&<>'"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;','"':'&quot;'}[c]));
const route=(path='')=>BASE+path;
const mode=()=>MODES[state.team.mode]||MODES.full;
const activeIds=()=>mode().caseIds;
const activeMissions=()=>activeIds().map(id=>MISSIONS[id-1]).filter(Boolean);
const selectedFor=(id)=>state.answers[id-1]?.choice;
const choiceFor=(id)=>{const i=selectedFor(id);return Number.isInteger(i)?MISSIONS[id-1].choices[i]:null};

function blankState(){return{
  version:3,
  createdAt:new Date().toISOString(),updatedAt:new Date().toISOString(),
  team:{name:'',country:'',level:'School / regional',members:6,budget:'',destination:'',priority:'Balanced strategy',logo:'',mode:'full'},
  answers:MISSIONS.map(()=>({choice:null,note:''})),
  settings:{contrast:false}
}}
function normalise(raw){
  const fresh=blankState();
  if(!raw||typeof raw!=='object')return fresh;
  fresh.createdAt=raw.createdAt||fresh.createdAt;
  fresh.updatedAt=raw.updatedAt||fresh.updatedAt;
  fresh.team={...fresh.team,...(raw.team||{})};
  if(!MODES[fresh.team.mode])fresh.team.mode='full';
  if(Array.isArray(raw.answers))fresh.answers=MISSIONS.map((_,i)=>({choice:Number.isInteger(raw.answers[i]?.choice)?raw.answers[i].choice:null,note:String(raw.answers[i]?.note||'')}));
  fresh.settings={...fresh.settings,...(raw.settings||{})};
  return fresh;
}
function loadState(){
  try{const raw=localStorage.getItem(KEY);if(raw)return normalise(JSON.parse(raw));}catch(e){}
  try{
    const legacy=localStorage.getItem(LEGACY_KEY);
    if(legacy){const migrated=normalise(JSON.parse(legacy));migrated.team.mode='full';localStorage.setItem(KEY,JSON.stringify(migrated));return migrated;}
  }catch(e){}
  return blankState();
}
let state=loadState();
let saveTimer=null;
function saveState(show=true){
  state.updatedAt=new Date().toISOString();
  try{localStorage.setItem(KEY,JSON.stringify(state));setSaveStatus('Saved',true);if(show)toast('Strategy saved on this device.');}
  catch(e){toast('The browser could not save this strategy.');}
}
function scheduleSave(){clearTimeout(saveTimer);setSaveStatus('Saving…');saveTimer=setTimeout(()=>saveState(false),450)}
function setSaveStatus(text,ok=false){const n=$('#saveIndicator');if(!n)return;n.textContent=text;n.classList.toggle('saved',ok)}
function hasProgress(){return state.answers.some(a=>Number.isInteger(a.choice))||Boolean(state.team.name)}
function completion(){const ids=activeIds();return ids.length?ids.filter(id=>Number.isInteger(selectedFor(id))).length/ids.length:0}
function resources(excludeId=null){
  let usedCredits=0,usedHours=0;
  activeIds().forEach(id=>{if(id===excludeId)return;const c=choiceFor(id);if(c){usedCredits+=c.cost;usedHours+=c.hours}});
  return{usedCredits,usedHours,leftCredits:mode().credits-usedCredits,leftHours:mode().hours-usedHours};
}
function metricTotals(){
  const totals=[0,0,0,0],max=[0,0,0,0];
  activeMissions().forEach(m=>{
    m.choices.forEach(()=>{});
    for(let d=0;d<4;d++)max[d]+=Math.max(...m.choices.map(c=>c.score[d]));
    const c=choiceFor(m.id);if(c)c.score.forEach((v,d)=>totals[d]+=v);
  });
  return{totals,max,pct:totals.map((v,d)=>max[d]?clamp(Math.round(v/max[d]*100),0,100):0)}
}
function portfolioScore(){const p=metricTotals().pct;return Math.round((p.reduce((a,b)=>a+b,0)/4)*completion())}
function benchmarkMatches(){return activeIds().filter(id=>selectedFor(id)===MISSIONS[id-1].realChoice).length}
function achievements(){
  const p=metricTotals().pct,done=completion()===1,r=resources();
  return[
    {id:'climate',icon:'◉',name:'Low-carbon line',desc:'Climate score at 75% or more.',on:p[0]>=75},
    {id:'circular',icon:'↻',name:'Circular engineer',desc:'Circularity score at 75% or more.',on:p[1]>=75},
    {id:'operations',icon:'⚙',name:'Race-ready operator',desc:'Operations score at 75% or more.',on:p[2]>=75},
    {id:'evidence',icon:'✓',name:'Evidence first',desc:'Evidence score at 75% or more.',on:p[3]>=75},
    {id:'benchmark',icon:'⌁',name:'Benchmark reader',desc:'Match at least 40% of real practices.',on:benchmarkMatches()>=Math.ceil(activeIds().length*.4)},
    {id:'resources',icon:'◇',name:'Resource strategist',desc:'Finish with at least 10% of both resources.',on:done&&(!mode().hardLimit||(r.leftCredits>=mode().credits*.1&&r.leftHours>=mode().hours*.1))}
  ]
}
function media(m,small=false){return route(`assets/img/${m.media}${small?'-sm':''}.webp`)}
function caseUrl(id){return route(`strategy/case-${String(id).padStart(2,'0')}/`)}
function firstUnanswered(){return activeIds().find(id=>!Number.isInteger(selectedFor(id)))||activeIds()[activeIds().length-1]}

function toast(message){const t=$('#toast');if(!t)return;t.textContent=message;t.classList.add('show');clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.classList.remove('show'),2300)}
function applySettings(){document.body.classList.toggle('high-contrast',Boolean(state.settings.contrast));const b=$('[data-action="contrast"]');if(b)b.setAttribute('aria-pressed',String(Boolean(state.settings.contrast)))}
function updateHeader(){
  const fill=$('#globalProgress');if(fill)fill.style.width=`${Math.round(completion()*100)}%`;
  const rawPage=document.body.dataset.page;const page=rawPage==='case'?'strategy':rawPage;
  $$('[data-nav]').forEach(a=>a.toggleAttribute('aria-current',a.dataset.nav===page));
  const menu=$('#mainNav');const toggle=$('#mobileToggle');if(toggle)toggle.addEventListener('click',()=>{const open=menu.classList.toggle('open');toggle.setAttribute('aria-expanded',String(open))});
}
function bindGlobal(){
  $$('[data-route]').forEach(a=>a.setAttribute('href',route(a.dataset.route)));
  $('[data-action="save"]')?.addEventListener('click',()=>saveState());
  $('[data-action="contrast"]')?.addEventListener('click',()=>{state.settings.contrast=!state.settings.contrast;applySettings();saveState(false)});
  $('[data-action="new"]')?.addEventListener('click',()=>{if(hasProgress()&&!confirm('Start a new strategy and remove the current local progress?'))return;state=blankState();saveState(false);location.href=route('how-to-play/')});
  $$('[data-action="reset"]').forEach(b=>b.addEventListener('click',()=>{if(confirm('Reset the complete strategy on this device?')){state=blankState();saveState(false);location.href=route('')}}));
  $$('[data-action="export"]').forEach(b=>b.addEventListener('click',exportJSON));
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){$('#mainNav')?.classList.remove('open');$$('.modal.open').forEach(m=>m.classList.remove('open'))}});
}

function initHome(){
  const resume=$('#resumeBtn');
  if(hasProgress()){
    resume?.classList.remove('hidden');
    resume?.addEventListener('click',()=>{location.href=state.answers.some(a=>Number.isInteger(a.choice))?route('strategy/'):state.team.name?route('team/'):route('how-to-play/')});
  }
  const modeGrid=$('#modeGrid');
  if(modeGrid)modeGrid.innerHTML=Object.entries(MODES).map(([id,m])=>`<article class="card mode-card"><span class="mode-tag">${esc(m.badge)}</span><h3>${esc(m.name)}</h3><p>${esc(m.description)}</p><div class="mode-meta"><span class="chip">${m.caseIds.length} rounds</span><span class="chip">${m.hardLimit?m.credits+' credits':'Open resources'}</span></div></article>`).join('');
  const grid=$('#homeCaseGrid');
  if(grid)grid.innerHTML=MISSIONS.map(m=>caseMini(m,false)).join('');
  const last=$('#lastSaved');if(last&&hasProgress())last.textContent=`Last saved ${new Date(state.updatedAt).toLocaleString()}`;
}
function caseMini(m,linked=true){
  const choice=selectedFor(m.id),done=Number.isInteger(choice),match=done&&choice===m.realChoice;
  const inner=`<img src="${media(m,true)}" alt="" loading="lazy"><span class="case-status ${match?'match':done?'done':''}">${match?'Benchmark match':done?'Decided':String(m.id).padStart(2,'0')}</span><div class="case-copy"><small>${esc(m.topic)}</small><b>${esc(m.title)}</b><span>${esc(m.source.team)}</span></div>`;
  return linked?`<a class="case-card" href="${caseUrl(m.id)}">${inner}</a>`:`<article class="case-mini">${inner}</article>`;
}

function initRules(){
  const grid=$('#rulesModeGrid');if(grid)grid.innerHTML=Object.entries(MODES).map(([id,m])=>`<article class="card mode-card"><span class="mode-tag">${esc(m.badge)}</span><h3>${esc(m.name)}</h3><p>${esc(m.description)}</p><div class="mode-meta"><span class="chip">${m.caseIds.length} cases</span><span class="chip">${m.hardLimit?m.credits+' credits · '+m.hours+' h':'Unlimited learning mode'}</span></div></article>`).join('');
}

function initTeam(){
  const form=$('#teamForm');if(!form)return;
  const fields=['name','country','level','members','budget','destination','priority','mode'];
  fields.forEach(k=>{const f=form.elements[k];if(f)f.value=state.team[k]??''});
  renderLogoPreview();renderTeamPreview();
  form.addEventListener('input',renderTeamPreview);
  $('#logoInput')?.addEventListener('change',handleLogo);
  $('#removeLogo')?.addEventListener('click',()=>{state.team.logo='';renderLogoPreview();renderTeamPreview();scheduleSave()});
  $('#importInput')?.addEventListener('change',importJSON);
  form.addEventListener('submit',e=>{
    e.preventDefault();
    const name=form.elements.name.value.trim();
    if(!name){form.elements.name.classList.add('invalid');form.elements.name.focus();toast('Add a team name before starting.');return}
    form.elements.name.classList.remove('invalid');
    const newMode=form.elements.mode.value;
    if(newMode!==state.team.mode&&state.answers.some(a=>Number.isInteger(a.choice))&&!confirm('Changing game mode will reset the existing decisions. Continue?')){form.elements.mode.value=state.team.mode;return}
    if(newMode!==state.team.mode)state.answers=MISSIONS.map(()=>({choice:null,note:''}));
    state.team={...state.team,name,country:form.elements.country.value.trim(),level:form.elements.level.value,members:Math.max(1,Number(form.elements.members.value)||1),budget:form.elements.budget.value.trim(),destination:form.elements.destination.value.trim(),priority:form.elements.priority.value,mode:newMode};
    saveState(false);location.href=route('strategy/');
  });
}
function renderTeamPreview(){
  const form=$('#teamForm');if(!form)return;
  $('#previewName').textContent=form.elements.name.value.trim()||'Your racing team';
  $('#previewMeta').textContent=[form.elements.country.value.trim(),form.elements.level.value].filter(Boolean).join(' · ')||'Configure the programme';
}
function renderLogoPreview(){
  const boxes=$$('.team-logo-preview');boxes.forEach(box=>{box.innerHTML=state.team.logo?`<img src="${state.team.logo}" alt="Uploaded team logo">`:'YOUR TEAM<br>LOGO'});
}
function handleLogo(e){
  const file=e.target.files?.[0];if(!file)return;
  if(!/^image\/(png|jpeg|webp)$/i.test(file.type)){toast('Choose a PNG, JPG or WebP image.');return}
  if(file.size>8*1024*1024){toast('Choose an image smaller than 8 MB.');return}
  const reader=new FileReader();reader.onload=()=>{const img=new Image();img.onload=()=>{const max=520,scale=Math.min(1,max/Math.max(img.width,img.height));const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext('2d').drawImage(img,0,0,c.width,c.height);state.team.logo=c.toDataURL('image/webp',.82);renderLogoPreview();renderTeamPreview();scheduleSave();toast('Logo added locally.');};img.src=reader.result};reader.readAsDataURL(file);
}

function renderSidebar(){
  const team=$('#teamSummary');if(team)team.innerHTML=`<div class="logo">${state.team.logo?`<img src="${state.team.logo}" alt="">`:'R2I'}</div><div><b>${esc(state.team.name||'Unnamed team')}</b><small class="muted">${esc(mode().name)}</small></div>`;
  const r=resources(),m=mode();
  setText('#creditsLeft',m.hardLimit?Math.max(0,r.leftCredits):'Open');setText('#hoursLeft',m.hardLimit?Math.max(0,r.leftHours):'Open');
  setMeter('#creditsMeter',m.hardLimit?(r.usedCredits/m.credits)*100:completion()*100,r.leftCredits<10);setMeter('#hoursMeter',m.hardLimit?(r.usedHours/m.hours)*100:completion()*100,r.leftHours<10);
  const p=metricTotals().pct;['climate','circularity','operations','evidence'].forEach((n,i)=>{setText(`#${n}Pct`,p[i]+'%');setMeter(`#${n}Meter`,p[i])});
  const al=$('#achievementList');if(al)al.innerHTML=achievements().map(a=>`<div class="achievement ${a.on?'unlocked':''}"><span class="icon">${a.icon}</span><div><b>${esc(a.name)}</b><small>${esc(a.desc)}</small></div></div>`).join('');
}
function setText(sel,val){const n=$(sel);if(n)n.textContent=val}
function setMeter(sel,pct,danger=false){const m=$(sel);if(!m)return;m.style.width=clamp(pct,0,100)+'%';m.parentElement?.classList.toggle('danger',danger)}

function initStrategy(){
  renderSidebar();
  const grid=$('#seasonGrid');if(grid)grid.innerHTML=activeMissions().map(m=>caseMini(m,true)).join('');
  const complete=activeIds().filter(id=>Number.isInteger(selectedFor(id))).length;
  setText('#seasonProgress',`${complete}/${activeIds().length}`);setText('#impactScore',portfolioScore());setText('#benchmarkCount',benchmarkMatches());
  const next=firstUnanswered(),nextBtn=$('#nextCaseBtn');if(nextBtn){nextBtn.href=caseUrl(next);nextBtn.textContent=completion()===1?'Review final case →':`Continue with case ${String(next).padStart(2,'0')} →`}
  if(!state.team.name)$('#teamMissing')?.classList.remove('hidden');
}

function initCase(){
  const id=Number(document.body.dataset.case);const m=MISSIONS[id-1];if(!m)return;
  if(!activeIds().includes(id)){$('#inactiveCase')?.classList.remove('hidden');$('#caseContent')?.classList.add('hidden');return}
  renderCase(m);
  document.addEventListener('keydown',e=>{
    if(['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName))return;
    if(/^[1-4]$/.test(e.key))choose(id,Number(e.key)-1);
    if(e.key==='ArrowLeft')navigateCase(id,-1);if(e.key==='ArrowRight')navigateCase(id,1);
  });
}
function renderCase(m){
  renderSidebar();
  document.title=`${String(m.id).padStart(2,'0')} · ${m.title} — Race to Impact`;
  setText('#caseTag',m.tag);setText('#caseTitle',m.title);setText('#caseScene',m.scene);setText('#caseQuestion',m.question);setText('#caseChallenge',m.challenge);setText('#caseCounter',`Case ${String(activeIds().indexOf(m.id)+1).padStart(2,'0')} / ${String(activeIds().length).padStart(2,'0')}`);
  const img=$('#caseImage');if(img){img.src=media(m);img.alt=''}
  const picked=selectedFor(m.id),revealed=Number.isInteger(picked);
  const chips=$('#sceneChips');if(chips)chips.innerHTML=revealed?m.chips.map(c=>`<span class="data-chip"><b>${esc(c[0])}</b><small>${esc(c[1])}</small></span>`).join(''):`<span class="data-chip"><b>Hidden</b><small>real benchmark</small></span><span class="data-chip"><b>4 routes</b><small>compare resources</small></span><span class="data-chip"><b>Official</b><small>source after choice</small></span>`;
  const sceneText=$('#caseRealText');if(sceneText){sceneText.textContent=revealed?m.text:'Choose a route before the real Formula 1 practice and measured result are revealed.';sceneText.classList.toggle('muted',!revealed)}
  const list=$('#choiceList');if(list){
    const base=resources(m.id),hard=mode().hardLimit;
    list.innerHTML=m.choices.map((c,i)=>{
      const affordable=!hard||(base.usedCredits+c.cost<=mode().credits&&base.usedHours+c.hours<=mode().hours)||i===picked;
      return `<button class="choice ${i===picked?'selected':''} ${!affordable?'unaffordable':''}" data-choice="${i}" ${!affordable?'aria-disabled="true"':''}><span class="letter">${String.fromCharCode(65+i)}</span><b>${esc(c.t)}</b><p>${esc(c.d)}</p><span class="choice-meta"><span>${c.cost} impact credits</span><span>${c.hours} engineering h</span><span>${esc(c.profile)}</span></span>${i===picked?'<span class="selected-mark">SELECTED</span>':''}</button>`
    }).join('');
    $$('.choice',list).forEach(b=>b.addEventListener('click',()=>choose(m.id,Number(b.dataset.choice))));
  }
  renderReveal(m,picked);
  const note=$('#adaptationNote');if(note){note.value=state.answers[m.id-1].note||'';note.oninput=()=>{state.answers[m.id-1].note=note.value;scheduleSave()}}
  const ids=activeIds(),idx=ids.indexOf(m.id),prev=$('#prevCase'),next=$('#nextCase');
  if(prev){prev.href=idx>0?caseUrl(ids[idx-1]):route('strategy/');prev.textContent=idx>0?'← Previous case':'← Season map'}
  if(next){next.href=idx<ids.length-1?caseUrl(ids[idx+1]):route('report/');next.textContent=idx<ids.length-1?'Next case →':'Build report →'}
}
function renderReveal(m,picked){
  const box=$('#caseReveal');if(!box)return;
  if(!Number.isInteger(picked)){box.classList.add('hidden');box.innerHTML='';return}
  const c=m.choices[picked],labels=['Climate','Circularity','Operations','Evidence'];
  box.classList.remove('hidden');box.innerHTML=`<h4>Your consequence</h4><p>${esc(c.outcome)}</p><div class="delta-row">${c.score.map((v,i)=>`<span class="delta ${v>0?'positive':v<0?'negative':''}">${labels[i]} ${v>0?'+':''}${v}</span>`).join('')}</div><div class="benchmark"><h4>Real F1 benchmark ${picked===m.realChoice?'· route matched':''}</h4><p><strong>${esc(m.source.team)} · ${esc(m.source.metric)}</strong><br>${esc(m.source.text)}</p><a href="${esc(m.source.url)}" target="_blank" rel="noopener noreferrer">Open official source ↗</a></div>`;
}
function choose(id,index){
  const m=MISSIONS[id-1],c=m.choices[index],base=resources(id);
  if(mode().hardLimit&&(base.usedCredits+c.cost>mode().credits||base.usedHours+c.hours>mode().hours)){toast('This route exceeds the remaining resources. Revise an earlier decision or choose another route.');return}
  state.answers[id-1].choice=index;saveState(false);renderCase(m);toast(index===m.realChoice?'Decision saved · real benchmark matched.':'Decision saved · benchmark revealed.');
}
function navigateCase(id,dir){const ids=activeIds(),i=ids.indexOf(id),target=ids[i+dir];if(target)location.href=caseUrl(target)}

function initReport(){
  renderSidebar();
  const p=metricTotals().pct,r=resources(),score=portfolioScore(),done=Math.round(completion()*activeIds().length),matches=benchmarkMatches();
  setText('#reportScore',score);const orb=$('#scoreOrb');if(orb)orb.style.setProperty('--score-angle',`${score*3.6}deg`);
  setText('#reportCompletion',`${done}/${activeIds().length}`);setText('#reportCredits',mode().hardLimit?Math.max(0,r.leftCredits):'Open');setText('#reportHours',mode().hardLimit?Math.max(0,r.leftHours):'Open');setText('#reportMatches',`${matches}/${activeIds().length}`);
  setText('#reportTeamName',state.team.name||'Unnamed Racing Team');setText('#reportTeamMeta',[state.team.country,state.team.level,mode().name].filter(Boolean).join(' · '));
  const logo=$('#reportLogo');if(logo)logo.innerHTML=state.team.logo?`<img src="${state.team.logo}" alt="Team logo">`:'TEAM<br>LOGO';
  const labels=['Climate','Circularity','Operations','Evidence'];labels.forEach((l,i)=>{setText(`#report${l}`,p[i]+'%');setMeter(`#report${l}Meter`,p[i])});
  const exec=$('#executiveSummary');if(exec)exec.innerHTML=buildExecutive(p,r,done,matches);
  const rec=$('#recommendations');if(rec)rec.innerHTML=buildRecommendations(p,r).map(x=>`<li>${esc(x)}</li>`).join('');
  const decisions=$('#decisionList');if(decisions)decisions.innerHTML=activeMissions().map(m=>decisionRow(m)).join('');
  const sources=$('#sourceGrid');if(sources)sources.innerHTML=activeMissions().map(m=>`<article class="source-card"><b>${String(m.id).padStart(2,'0')} · ${esc(m.source.team)} · ${esc(m.source.metric)}</b><p>${esc(m.source.title)}</p><a href="${esc(m.source.url)}" target="_blank" rel="noopener noreferrer">Official source ↗</a></article>`).join('');
  const warning=$('#incompleteWarning');if(warning)warning.classList.toggle('hidden',completion()===1);
  const first=firstUnanswered(),fix=$('#completeStrategy');if(fix)fix.href=caseUrl(first);
  $('#printBtn')?.addEventListener('click',()=>window.print());
  $('#copySummary')?.addEventListener('click',copySummary);
}
function buildExecutive(p,r,done,matches){
  const labels=['climate impact','circularity','operational resilience','evidence quality'];let strong=0,weak=0;p.forEach((v,i)=>{if(v>p[strong])strong=i;if(v<p[weak])weak=i});
  const resourceText=mode().hardLimit?`It used ${r.usedCredits} of ${mode().credits} impact credits and ${r.usedHours} of ${mode().hours} engineering hours.`:'It was completed in Open Learning Lab mode, where resource costs remain visible but do not block decisions.';
  return `<p><strong>${esc(state.team.name||'The team')}</strong> completed ${done} of ${activeIds().length} strategic rounds in the ${esc(mode().name)}. ${resourceText}</p><p>The strongest portfolio dimension is <strong>${labels[strong]}</strong> at ${p[strong]}%, while the principal development area is <strong>${labels[weak]}</strong> at ${p[weak]}%. The strategy matched ${matches} of ${activeIds().length} actions reported by Formula 1 organisations, but the score rewards the coherence of the whole portfolio rather than imitation alone.</p><p>Primary declared priority: <strong>${esc(state.team.priority||'Balanced strategy')}</strong>${state.team.destination?`. Intended competition destination: <strong>${esc(state.team.destination)}</strong>`:''}.</p>`;
}
function buildRecommendations(p,r){
  const rec=[];const min=Math.min(...p),i=p.indexOf(min);
  rec.push([
    'Strengthen carbon baselines, transport demand reduction and energy monitoring before making external claims.',
    'Add material passports, reuse targets and end-of-life routes to every design and procurement decision.',
    'Pair ambitious pilots with contingency plans, clear owners, testing gates and operational telemetry.',
    'Define data owners, boundaries, evidence files and review dates for every sustainability claim.'
  ][i]);
  if(completion()<1)rec.push(`Complete the remaining ${activeIds().length-Math.round(completion()*activeIds().length)} cases before treating the report as a full-season strategy.`);
  if(mode().hardLimit&&r.leftCredits<mode().credits*.1)rec.push('The budget is nearly exhausted: prioritise low-cost measurement and process improvements before adding capital-heavy actions.');
  if(mode().hardLimit&&r.leftHours<mode().hours*.1)rec.push('Engineering capacity is nearly exhausted: consolidate owners, reuse evidence templates and phase technically complex interventions.');
  if(benchmarkMatches()<Math.ceil(activeIds().length*.25))rec.push('Review the Intelligence page to compare your assumptions with the operational practices reported by teams, circuits and logistics partners.');
  return rec;
}
function decisionRow(m){
  const idx=selectedFor(m.id),c=Number.isInteger(idx)?m.choices[idx]:null,note=state.answers[m.id-1].note;
  return `<article class="decision-row"><span class="n">${String(m.id).padStart(2,'0')}</span><div><h4>${esc(m.title)}</h4><p>${c?esc(c.t)+' — '+esc(c.outcome):'<em>No decision recorded.</em>'}</p>${note?`<p><strong>Team adaptation:</strong> ${esc(note)}</p>`:''}</div><aside><b>${c?esc(c.profile):'Incomplete'}</b>${c?`${c.cost} credits · ${c.hours} h<br>${c.score.map((v,i)=>['C','R','O','E'][i]+(v>=0?'+':'')+v).join(' · ')}`:''}</aside></article>`;
}
function copySummary(){const text=`Race to Impact — ${state.team.name||'Unnamed team'}\nScore: ${portfolioScore()}/100\nMode: ${mode().name}\nCompleted: ${Math.round(completion()*activeIds().length)}/${activeIds().length}\nBenchmark matches: ${benchmarkMatches()}/${activeIds().length}\nMetrics: ${metricTotals().pct.join(' / ')}`;navigator.clipboard?.writeText(text).then(()=>toast('Summary copied.')).catch(()=>toast('Could not copy the summary.'))}

function initIntelligence(){
  const shield=$('#spoilerShield'),content=$('#intelContent');
  const unlocked=sessionStorage.getItem('r2i_intel_unlocked')==='1';
  shield?.classList.toggle('hidden',unlocked);content?.classList.toggle('hidden',!unlocked);
  $('#revealIntel')?.addEventListener('click',()=>{sessionStorage.setItem('r2i_intel_unlocked','1');shield.classList.add('hidden');content.classList.remove('hidden');renderIntel()});
  if(unlocked)renderIntel();
  $('#intelSearch')?.addEventListener('input',renderIntel);$('#intelTopic')?.addEventListener('change',renderIntel);$('#intelTeam')?.addEventListener('change',renderIntel);
  const topics=[...new Set(MISSIONS.map(m=>m.topic))].sort(),teams=[...new Set(MISSIONS.map(m=>m.source.team))].sort();
  fillSelect('#intelTopic',topics,'All topics');fillSelect('#intelTeam',teams,'All organisations');
}
function fillSelect(sel,items,label){const s=$(sel);if(s)s.innerHTML=`<option value="">${esc(label)}</option>`+items.map(v=>`<option>${esc(v)}</option>`).join('')}
function renderIntel(){
  const q=($('#intelSearch')?.value||'').toLowerCase(),topic=$('#intelTopic')?.value||'',team=$('#intelTeam')?.value||'';
  const items=MISSIONS.filter(m=>(!q||JSON.stringify(m).toLowerCase().includes(q))&&(!topic||m.topic===topic)&&(!team||m.source.team===team));
  setText('#intelCount',`${items.length} cases`);const grid=$('#intelGrid');if(grid)grid.innerHTML=items.map(m=>`<article class="card intel-card"><span class="eyebrow">Case ${String(m.id).padStart(2,'0')} · ${esc(m.topic)}</span><div class="metric">${esc(m.source.metric)}</div><h3>${esc(m.source.title)}</h3><p><strong>${esc(m.source.team)}</strong><br>${esc(m.source.text)}</p><footer><a href="${caseUrl(m.id)}">Open case →</a><a href="${esc(m.source.url)}" target="_blank" rel="noopener noreferrer">Official source ↗</a></footer></article>`).join('');
}

function exportJSON(){
  const payload={...state,exportedAt:new Date().toISOString(),app:'Race to Impact'};const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`race-to-impact-${(state.team.name||'team').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'team'}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('Strategy data exported.');
}
function importJSON(e){
  const file=e.target.files?.[0];if(!file)return;const reader=new FileReader();reader.onload=()=>{try{const parsed=normalise(JSON.parse(reader.result));if(!confirm('Replace the current local strategy with this imported file?'))return;state=parsed;saveState(false);location.reload()}catch(err){toast('This file is not a valid Race to Impact export.')}};reader.readAsText(file);
}

function initPage(){
  applySettings();bindGlobal();updateHeader();
  const page=document.body.dataset.page;
  ({home:initHome,rules:initRules,team:initTeam,strategy:initStrategy,case:initCase,report:initReport,intelligence:initIntelligence}[page]||(()=>{}))();
  if('serviceWorker'in navigator&&/^https?:$/.test(location.protocol))window.addEventListener('load',()=>navigator.serviceWorker.register(route('sw.js')).catch(()=>{}));
  setSaveStatus(hasProgress()?'Saved':'Local',hasProgress());
}
document.addEventListener('DOMContentLoaded',initPage);
})();
