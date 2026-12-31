/* SPDX-License-Identifier: MIT — checks for 1.12 interface changes. */
(async()=>{const checks=[],timings=[],errors=[],q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],box=e=>e.getBoundingClientRect(),wait=ms=>new Promise(r=>setTimeout(r,ms)),snapshot=()=>JSON.parse(localStorage.getItem('oldenforge.current'));
const assert=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});if(!pass)throw Error(name+': '+JSON.stringify(detail));},click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw Error('Missing '+s);const t=performance.now();el.click();timings.push({action:typeof s==='string'?s:el.dataset,ms:performance.now()-t});},tab=id=>click('.primary-nav [data-tab="'+id+'"]'),change=(el,v)=>{if(el.type==='checkbox')el.checked=v;else el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},load=()=>{q('.more-menu').open=true;click('[data-tab="saved"]');click('[data-load-example="'+EXAMPLES.findIndex(x=>x.name.includes('Удар героя'))+'"]');};

window.addEventListener('error',e=>errors.push(e.error?.stack||e.message));
try {
 await document.fonts.ready;load();await wait(180);
click('[data-add-skill]');q('#picker-search').value='Логистика';q('#picker-search').dispatchEvent(new Event('input',{bubbles:true}));click('#picker-list [data-picker-id="skill-logistic"]');
 const logistic=DB.skills.find(x=>x.slug==='skill-logistic'),level=()=>q('.growth-controls [data-field="level"]').value;
 for(const rank of [2,3]){
  const oldLevel=level();
  click('[data-wheel-skill="skill-logistic"]');
  const benefit=q('.perk-popover .rank-benefit'),options=q('.perk-popover .perk-inline-options');
  assert('Next rank '+rank+' benefit above perks',benefit&&benefit.textContent===Engine.skillDescription(logistic,rank)&&box(benefit).bottom<=box(options).top&&options.children.length>0,benefit?.textContent);
  click('[data-close-perks]');assert('Cancel rank '+rank+' changes nothing',level()===oldLevel&&!q('.perk-popover'));
  click('[data-wheel-skill="skill-logistic"]');click('.perk-popover [data-wheel-perk]');
 }
 load();tab('battle');
 const count=()=>q('[data-field="count"][data-side="1"]'),start=()=>q('[data-field="combat.initialCount"][data-side="1"]');
 change(count(),19);
 assert('Starting count tracks changes',start().value==='19',start().value);
 change(start(),100);change(count(),20);
 assert('Pinned count holds',start().value==='100');
 click('[data-auto-count="1"]');assert('Auto uses current stack',start().value==='20');
 change(start(),100);
 click('[data-pick="units"][data-side="1"]');click(all('#picker-list [data-picker-id]').find(el=>el.dataset.pickerId!=='esquire'));
 assert('Another unit clears starting count',start().value===count().value&&q('[data-auto-count="1"]').getAttribute('aria-pressed')==='true');
 assert('Hero kills visible in forecast and log',!!q('#results [data-kills="strike"]')&&!!q('#calculation-log [data-kills="strike"]'));
 load();
 const coords=[];
 for(const page of ['build','artifacts','battle','magic']){
  tab(page);await wait(100);
  const a=box(q('.screen-toolbar')),b=box(q('.toolbar-checks input')),c=box(q('[data-link-build]'));
  coords.push([a.left,a.top,b.left,b.top,c.left,c.top]);
  assert(page+' toolbar fits',!q('.screen-toolbar h1')&&box(q('.screen-toolbar').firstElementChild).right<b.left&&c.right<=innerWidth,coords.at(-1));
  if(page==='artifacts'){const tabs=box(q('[data-catalog-mode="sets"]')),search=box(q('#artifact-search'));assert('Catalog spacing',Math.max(search.top-tabs.bottom,search.left-tabs.right)>=7);}
 }
 assert('Stable toolbar axes',coords.every(x=>x.every((v,i)=>Math.abs(v-coords[0][i])<1.5)),coords);
 tab('build');
 assert('Wheel only',!q('[data-build-view]')&&!!q('.wheel'));
 const tile='[data-law-id="fraction_law_dungeon_22"][data-law-side="0"]';
 const right=el=>{const e=new MouseEvent('contextmenu',{bubbles:true,cancelable:true,button:2});el.dispatchEvent(e);return e.defaultPrevented;};
 const dots=()=>all(tile+' .lit').length;
 const val=s=>Number(q(s).firstChild.textContent.replace(/\s/g,''));
 const build=()=>val('.strike-preview-total strong');
 const initialHit=build();
 assert('Map bonus appears as two ranks',all(tile+' i').length===2&&dots()===0);
 click(tile);const one=build();click(tile);click(tile);
 assert('Law raises hero strike, capped at II',initialHit===4028&&one===4152&&build()===4276&&dots()===2,{initialHit,one,after:build()});
 assert('Remove law in two steps',right(q(tile))&&dots()===1&&build()===one&&right(q(tile))&&dots()===0&&build()===initialHit);
 click(tile);tab('battle');
 assert('Linked law in combat',dots()===1&&q('.battle-options')&&!q('.battle-options').open);
 q('.battle-options').open=true;q(tile).closest('details').open=true;
 assert('Combat edits law in place',right(q(tile))&&dots()===0&&q('.battle-options').open&&q(tile).closest('details').open);
 click('[data-choice-field="combat.actor"][data-choice-side="0"][data-choice-value="hero"]');
 const strike=()=>val('#results .damage-range');
 for(const [stance,total] of [['attack',4268],['defence',4292],['spellPower',4268]]){
  click('[data-choice-side="0"][data-choice-field="combat.stance"][data-choice-value="'+stance+'"]');
  assert('Stance '+stance+' changes strike above HP cap',strike()===total&&val('[data-applied-damage]')===1200&&!!q('.stance-gain'),strike());
 }
 tab('build');click('[data-reset-hero]');
 for(let n=2;n<=18;n++){
  if(n===8||n===18){
   assert('Three distinct talent offers at '+n,new Set(all('[data-talent-offer]').map(el=>el.dataset.talentOffer)).size===3&&!q('[data-level-offer]'));
   click('[data-talent-offer]');
  }else{
   click('[data-level-offer]');if(q('.perk-popover'))click('.perk-popover [data-wheel-perk]');
  }
  await wait(165);assert('Level '+n+' awarded once',snapshot().sides[0].level===n,snapshot().sides[0].level);
 }
 assert('Two learned talents',snapshot().sides[0].talents.length===2);
 change(q('.growth-controls [data-field="level"]'),50);assert('Manual 50 offers remaining talent',all('[data-talent-offer]').length===3);
 click('[data-talent-offer]');await wait(180);assert('Third talent without extra level',snapshot().sides[0].level===50&&snapshot().sides[0].talents.length===3&&!q('[data-talent-offer]'));
 load();click(tile);await wait(100);
 q('.more-menu').open=true;click('#switch-language');await wait(100);
 q(tile).dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));
 await wait(100);
 assert('English law tooltip',q('#hero-feature-tooltip').textContent.includes('Attack, Defense')&&!/[а-яё]/i.test(q('#hero-feature-tooltip').textContent),q('#hero-feature-tooltip').textContent);
 q('.more-menu').open=true;click('#switch-language');await wait(100);
 const stage=q('.wheel-stage'),available=stage.clientHeight-2*parseFloat(getComputedStyle(stage).paddingTop);if(innerWidth>=1300)assert('Wheel fills available height up to 820px',Math.abs(box(q('.wheel')).width-Math.min(820,available))<1,box(q('.wheel')).width);
 assert('Law icons load',all('.law-tile img').every(im=>im.naturalWidth>0));
 assert('No horizontal overflow',document.documentElement.scrollWidth<=innerWidth);
 if(innerWidth>=1300)assert('Law panel fits',box(q('.law-panel')).bottom<innerHeight,box(q('.law-panel')).bottom);
 document.activeElement?.blur();q('#toast').classList.remove('show');
 document.body.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));
}catch(e){errors.push(e.stack);}await wait(180);const out=document.createElement('pre');out.id='interaction-results';out.hidden=true;out.textContent=JSON.stringify({checks,timings,errors,width:innerWidth,height:innerHeight,font:getComputedStyle(document.body).fontFamily});document.body.appendChild(out);})();
