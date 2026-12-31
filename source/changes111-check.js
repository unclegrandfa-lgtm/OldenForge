/* SPDX-License-Identifier: MIT — checks for 1.11 interface changes. */
(async()=>{const checks=[],timings=[],errors=[],q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],box=e=>e.getBoundingClientRect(),wait=ms=>new Promise(r=>setTimeout(r,ms)),snapshot=()=>JSON.parse(localStorage.getItem('oldenforge.current'));
const assert=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});if(!pass)throw Error(name+': '+JSON.stringify(detail));},click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw Error('Missing '+s);const t=performance.now();el.click();timings.push({action:typeof s==='string'?s:el.dataset,ms:performance.now()-t});},tab=id=>click('.primary-nav [data-tab="'+id+'"]'),change=(el,v)=>{if(el.type==='checkbox')el.checked=v;else el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},load=()=>{q('.more-menu').open=true;click('[data-tab="saved"]');click('[data-load-example="'+EXAMPLES.findIndex(x=>x.name.includes('Удар героя'))+'"]');};

window.addEventListener('error',e=>errors.push(e.message));
try {
 await document.fonts.ready;load();await wait(180);
 let start=snapshot().sides[0];
 click('[data-reset-hero]');await wait(180);assert('Reset reaches level 1',snapshot().sides[0].level===1);
 click('[data-undo-reset]');await wait(180);assert('Undo restores initial build',JSON.stringify(start.stats)===JSON.stringify(snapshot().sides[0].stats));
 change(q('.growth-controls [data-field="level"]'),50);
 click('[data-add-skill]');click('#toggle-picker-search');q('#picker-search').value='Логистика';q('#picker-search').dispatchEvent(new Event('input',{bubbles:true}));click('[data-picker-id="skill-logistic"]');
 click('[data-perk-slot="skill-logistic"][data-perk-tier="2"]');click('.perk-popover [data-wheel-perk]');
 await wait(180);assert('Level 50 accepts skills and perks',snapshot().sides[0].level===50&&snapshot().sides[0].skills['skill-logistic']===2);
 tab('battle');change(q('[data-field="level"][data-side="0"]'),13);
 await wait(180);assert('Battle preview leaves build level intact',snapshot().sides[0].level===50);
 tab('magic');assert('Mana shown for effective rank',q('.spell-showcase .mana-price')?.textContent.includes('маны'));
 assert('Spell power input advances by one',q('[data-magic="power"]').step==='1');
 assert('Comparison puts mana after rank',q('.spell-levels td:first-child .mana-price')?.textContent.includes('маны')&&q('.spell-levels th:last-child')?.textContent!=='Мана');
 click('[data-magic-school="space"]');click('[data-spell="space-8-magic-carapace"]');
 assert('Level buttons only show level',!q('[data-magic-level] small'));
 for(const [index,cost] of [18,14,14,14].entries()){
  click('[data-magic-level="'+(index+1)+'"]');
  assert('Mana at rank '+(index+1),parseInt(q('.spell-showcase .mana-price').textContent)===cost);
 }
 tab('artifacts');click('[data-catalog-mode="sets"]');
 click('[data-equip-set="angelic_alliance_item_set"]');await wait(180);
 assert('All Angelic Alliance pieces equipped',DB.artifacts.filter(a=>a.setId==='angelic_alliance_item_set').every(a=>Object.values(snapshot().sides[0].equipment).includes(a.slug)));
 click('[data-close-set]');click('[data-catalog-mode="items"]');
 const item=DB.artifacts.find(a=>a.setId==='angelic_alliance_item_set');
 const slot=Object.entries(snapshot().sides[0].equipment).find(([,id])=>id===item.slug)[0];
 q('[data-doll-slot="'+slot+'"]').dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,cancelable:true}));
 q('#artifact-search').value=item.name;q('#artifact-search').dispatchEvent(new Event('input',{bubbles:true}));
 assert('Missing set item receives star',!!q('[data-equip-item="'+item.slug+'"] .artifact-set-star'));
 q('#artifact-search').value='';q('#artifact-search').dispatchEvent(new Event('input',{bubbles:true}));
 assert('Relic on left and cloak on right',box(q('[data-doll-slot="unic_slot"]')).left<box(q('[data-doll-slot="back"]')).left);
 click('#switch-language');await wait(100);
 assert('English navigation and persistence',q('[data-tab="battle"]').textContent.includes('Battle Calculator')&&localStorage.getItem('oldenforge.language')==='en');
 assert('Donation link configured',!q('#support-author').hidden&&q('#support-author').href==='https://boosty.to/vismutjam/donate');
 for(const id of ['artifacts','build','battle','magic','codex','saved','help']){
 click('[data-tab="'+id+'"]');await wait(65);
 const left=[...new Set(q('#main').innerText.split('\n').filter(t=>/[а-яё]/i.test(t)))];
 assert('Translated '+id,left.length===0,left.slice(0,4));timings.push({tab:id,untranslated:left.slice(0,20)});
 if(id==='build'){
  click('[data-add-skill]');await wait(80);
  timings.push({tab:'skills',untranslated:q('#picker-list').innerText.split('\n').filter(t=>/[а-яё]/i.test(t)).slice(0,10)});
  q('#picker').close();
 }
 }
 tab('artifacts');q('#artifact-search').value='Excalibur';q('#artifact-search').dispatchEvent(new Event('input',{bubbles:true}));await wait(50);
 assert('English search',q('[data-equip-item]')?.textContent.includes('Excalibur'));
 click('#switch-language');await wait(50);
 assert('Russian restored',q('[data-tab="battle"]').textContent.includes('Боевой калькулятор'));
 click('#switch-language');
 click('[data-catalog-mode="sets"]');
 q('#artifact-search').value='Ambassador';q('#artifact-search').dispatchEvent(new Event('input',{bubbles:true}));await wait(120);
 click('[data-equip-set="ambassadors_word_item_set"]');await wait(220);
 const parts=DB.artifacts.filter(a=>a.setId==='ambassadors_word_item_set');
 assert('Diplomacy set slots',parts.length===3&&parts.every(a=>Object.values(snapshot().sides[0].equipment).includes(a.slug)));
 assert('Diplomacy art loads',parts.every(a=>Array.from(document.images).some(im=>im.src.endsWith(a.image)&&im.naturalWidth>0)));
 click('[data-close-set]');await wait(100);
}catch(e){errors.push(e.stack);}await wait(180);const out=document.createElement('pre');out.id='interaction-results';out.hidden=true;out.textContent=JSON.stringify({checks,timings,errors,width:innerWidth,height:innerHeight,font:getComputedStyle(document.body).fontFamily});document.body.appendChild(out);})();
