/* SPDX-License-Identifier: MIT — checks for the set catalogue. */
(async()=>{const checks=[],timings=[],errors=[],q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],box=e=>e.getBoundingClientRect(),wait=ms=>new Promise(r=>setTimeout(r,ms)),snapshot=()=>JSON.parse(localStorage.getItem('oldenforge.current'));
const assert=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});if(!pass)throw Error(name+': '+JSON.stringify(detail));},click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw Error('Missing '+s);const t=performance.now();el.click();timings.push({action:typeof s==='string'?s:el.dataset,ms:performance.now()-t});},tab=id=>click('.primary-nav [data-tab="'+id+'"]'),change=(el,v)=>{if(el.type==='checkbox')el.checked=v;else el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},load=()=>{q('.more-menu').open=true;click('[data-tab="saved"]');click('[data-load-example="'+EXAMPLES.findIndex(x=>x.name.includes('Удар героя'))+'"]');};

window.addEventListener('error',e=>errors.push(e.error?.stack||e.message));
try {

 await document.fonts.ready;load();tab('artifacts');click('[data-catalog-mode="sets"]');
 const changeLanguage=()=>{q('.more-menu').open=true;click('#switch-language');};
 const first=()=>{click('[data-catalog-mode="sets"]');};
 for(const lang of ['ru','en']){
  if(lang==='en')changeLanguage();
  first();await wait(100);
  const seen=new Set();
  for(let page=0;page<26;page++){
   await wait(60);
   for(const tile of all('[data-equip-set]')){
    const name=tile.querySelector('strong'),count=tile.querySelector('small'),art=tile.querySelector('.set-art'),imgs=[...art.children],rect=box(tile);
    const inside=el=>{const b=box(el);return b.left>=rect.left&&b.right<=rect.right&&b.top>=rect.top&&b.bottom<=rect.bottom};
    const ok=imgs.every(el=>inside(el)&&box(el).width>=16&&box(el).height>=16)&&inside(name)&&inside(count)&&name.scrollWidth<=name.clientWidth+1&&name.scrollHeight<=name.clientHeight+1&&box(art).bottom<=box(name).top+1&&box(name).bottom<=box(count).top+1&&Math.abs(box(name).left+box(name).right-rect.left-rect.right)<2;
    assert(lang+' '+name.textContent+' fits',ok,ok?undefined:[rect,box(name),box(count),box(art),box(imgs[0]),innerHeight]);
    seen.add(tile.dataset.equipSet);
   }
   const next=q('.catalog-pages button:last-child');if(next.disabled)break;click(next);
  }
  assert(lang+' checked all sets',seen.size===DB.sets.length,seen.size);
  first();await wait(80);
  const item=q('[data-equip-set]');
  item.dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));await wait(60);
  assert(lang+' hover preview names match',q('.set-inspector strong').textContent===item.querySelector('strong').textContent,q('.set-inspector').textContent);
  assert(lang+' enlarged strip fits',box(q('.set-strip')).bottom<=innerHeight+1&&parseFloat(getComputedStyle(q('.set-strip>strong')).fontSize)>=14&&parseFloat(getComputedStyle(q('.set-pill')).fontSize)>=12,box(q('.set-strip')));
  assert(lang+' no page overflow',document.documentElement.scrollWidth<=innerWidth);
 }
 changeLanguage();await wait(100);
 const buttons=q('.set-strip>div');
 for(let i=0;i<12;i++)buttons.append(buttons.firstElementChild.cloneNode(true));
 const firstTile=q('[data-equip-set]');
 assert('Many partial sets leave room for the catalogue',box(firstTile.querySelector('img')).height>=16&&box(firstTile.querySelector('small')).bottom<=box(firstTile).bottom&&box(q('.set-strip')).bottom<=innerHeight+1);
 first();await wait(70);
 q('[data-equip-set]').dispatchEvent(new PointerEvent('pointerover',{bubbles:true}));q('#toast').classList.remove('show');document.activeElement?.blur();
}catch(e){errors.push(e.stack);}await wait(180);const out=document.createElement('pre');out.id='interaction-results';out.hidden=true;out.textContent=JSON.stringify({checks,timings,errors,width:innerWidth,height:innerHeight,font:getComputedStyle(document.body).fontFamily});document.body.appendChild(out);})();
