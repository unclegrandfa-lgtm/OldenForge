/* SPDX-License-Identifier: MIT — checks for hero descriptions, artifact grades and compact battle layouts. */
(async()=>{const checks=[],timings=[],errors=[],q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],box=e=>e.getBoundingClientRect(),wait=ms=>new Promise(r=>setTimeout(r,ms)),snapshot=()=>JSON.parse(localStorage.getItem('oldenforge.current'));
const assert=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});if(!pass)throw Error(name+': '+JSON.stringify(detail));},click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw Error('Missing '+s);const t=performance.now();el.click();timings.push({action:typeof s==='string'?s:el.dataset,ms:performance.now()-t});},tab=id=>click('.primary-nav [data-tab="'+id+'"]'),change=(el,v)=>{if(el.type==='checkbox')el.checked=v;else el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},load=()=>{q('.more-menu').open=true;click('[data-tab="saved"]');click('[data-load-example="'+EXAMPLES.findIndex(x=>x.name.includes('Удар героя'))+'"]');};

window.addEventListener('error',e=>errors.push(e.error?.stack||e.message));
try{
 await document.fonts.ready;await wait(150);
 const hover=el=>el.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));
 const search=(s,v)=>{q(s).value=v;q(s).dispatchEvent(new Event('input',{bubbles:true}))};
 assert('Clean header',!q('.screen-toolbar h1')&&!q('.law-keys'));
 if(innerWidth>=1200&&innerHeight>=1200)assert('820px',Math.abs(box(q('.wheel')).width-820)<1,box(q('.wheel')).width);
 click('.hero-select');click('#picker [data-picker-filter=""]');
 const cards=all('#picker-list [data-picker-id]');
 assert('All heroes by class',cards.length===108&&cards.every((b,i)=>DB.heroes.find(h=>h.slug===b.dataset.pickerId).classType===(i<54?'might':'magic')));
 const typhona=q('[data-picker-id="typhona"]');typhona.scrollIntoView({block:'center'});hover(typhona);await wait(80);
 const tip=q('#hero-feature-tooltip');
 assert('Hydra passive in modal',tip.closest('dialog')&&!tip.hidden&&tip.innerText.includes('20%')&&tip.innerText.includes('гидр'),tip.innerText);
 click(typhona);hover(q('.hero-select'));await wait(60);assert('Passive on avatar',!tip.closest('dialog')&&!tip.hidden&&tip.innerText.includes('гидр'));
 hover(document.body);
 const chooseHero=id=>{click('.hero-select');click('#picker [data-picker-filter=""]');click('[data-picker-id="'+id+'"]');};
 chooseHero('kelarr-son-of-navarr');
 change(q('[data-field="level"]'),20);
 hover(q('.hero-select'));await wait(80);
 assert('Both Wish to Learn bonuses',tip.innerText.includes('+10')&&tip.innerText.includes('+50%'),tip.innerText);
 hover(document.body);click('[data-growth-info]');
 assert('Ten specialty entries',all('#detail-body tbody .effect-positive').length===10);
 q('#detail').close();
 chooseHero('shadespinner-oona');tab('magic');
 click('[data-magic-school="night"]');click('[data-spell="night-6-magic-deaths-grip"]');
 assert('School level boost',q('.spell-result').innerText.includes('Бонус школы'),q('.spell-result').innerText);
 click('[data-side-tab="1"]');
 assert('Blocked school and zero losses',q('.school-locked.active')&&q('.blocked-school')?.innerText.includes('Уна')&&q('.blocked-school strong').innerText==='0'&&q('.spell-casualties b').innerText.startsWith('0 /'));
 assert('Notice stays inside the panel',box(q('.blocked-school')).right<=box(q('.magic-detail-card')).right);
 click('[data-magic-school="day"]');assert('Other schools accessible',!q('.blocked-school'));
 click('[data-side-tab="0"]');tab('build');chooseHero('typhona');
 tab('artifacts');search('#artifact-search','Доспехи божественности');await wait(100);
 click('[data-equip-item="armor-of-divinity-artifact"]');click('[data-grade="2"]');
 assert('Upgrade selected',q('[data-grade="2"]').getAttribute('aria-pressed')==='true');
 assert('Both buttons stay in the inspector',all('[data-grade]').every(b=>box(b).right<box(q('.artifact-inspector')).right));
 search('#artifact-search','Голова Бореолоса');await wait(70);
 click('[data-equip-item="boreolos-head-artifact"]');
 q('.artifact-level input').dispatchEvent(new WheelEvent('wheel',{bubbles:true,cancelable:true,deltaY:-100}));
 assert('Long upgrade track can scroll',q('.artifact-level input').value==='2');
 search('#artifact-search','');await wait(80);
 if(innerWidth<1000||innerWidth>1225){
  tab('battle');click('[data-pick="units"][data-side="0"]');click('#picker [data-picker-filter="undead"]');click('[data-picker-id="skeleton-upg"]');
  const label=q('.compact-unit-pick strong');assert('Hyphenated unit fits',box(label).right<box(q('.unit-stat-column')).left&&label.scrollWidth<=label.clientWidth+1,label.textContent);
  for(const col of all('.combatant-scroll'))assert('No horizontal overflow in battle',col.scrollWidth<=col.clientWidth+1,[col.clientWidth,col.scrollWidth,...[...col.querySelectorAll('*')].filter(n=>box(n).right>box(col).left+col.clientWidth+2).slice(0,5).map(n=>n.className||n.tagName)]);
  assert('Battle titles',all('.combatant>.panel-heading,.results>.panel-heading').every(el=>+getComputedStyle(el).fontWeight>=700));
  chooseHero('kelarr-son-of-navarr');
  const aligned=selector=>{
   const rows=all('.combatant-scroll '+selector);
   assert('Matching positions '+selector,rows.length===2&&Math.abs(box(rows[0]).top-box(rows[1]).top)<1.1,rows.map(el=>box(el).top));
  };
  const checkCommon=()=>['.combat-hero-stats','.combat-unit','.unit-stat-column','.compact-unit-pick img','input[data-field="count"]','input[data-field="level"]','.battle-options>summary'].forEach(aligned);
  checkCommon();aligned('[data-field="action"]');
  assert('Stance follows shared fields',box(q('.stance-controls')).top>=box(q('.combat-main-fields')).bottom-1);
  click('.combatant[data-team="0"] [data-choice-field="combat.actor"][data-choice-value="hero"]');
  checkCommon();
  assert('Hero mode retains a visible creature',box(q('.combat-unit')).height>0&&box(q('.hero-attack-controls')).top>box(q('.combat-unit')).bottom);
  click('.combatant[data-team="0"] [data-choice-field="combat.actor"][data-choice-value="unit"]');
 }else if(innerWidth>=1000){tab('build');hover(q('.hero-select'));}
 document.activeElement?.blur();q('#toast').classList.remove('show');
}catch(e){errors.push(e.stack);}await wait(180);const out=document.createElement('pre');out.id='interaction-results';out.hidden=true;out.textContent=JSON.stringify({checks,timings,errors,width:innerWidth,height:innerHeight,font:getComputedStyle(document.body).fontFamily});document.body.appendChild(out);})();
