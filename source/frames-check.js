/* SPDX-License-Identifier: MIT — checks for wheel frame and spell spacing. */
(async()=>{const checks=[],timings=[],errors=[],q=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],box=e=>e.getBoundingClientRect(),wait=ms=>new Promise(r=>setTimeout(r,ms)),snapshot=()=>JSON.parse(localStorage.getItem('oldenforge.current'));
const assert=(name,pass,detail)=>{checks.push({name,pass:!!pass,detail});if(!pass)throw Error(name+': '+JSON.stringify(detail));},click=s=>{const el=typeof s==='string'?q(s):s;if(!el)throw Error('Missing '+s);const t=performance.now();el.click();timings.push({action:typeof s==='string'?s:el.dataset,ms:performance.now()-t});},tab=id=>click('.primary-nav [data-tab="'+id+'"]'),change=(el,v)=>{if(el.type==='checkbox')el.checked=v;else el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}));},load=()=>{q('.more-menu').open=true;click('[data-tab="saved"]');click('[data-load-example="'+EXAMPLES.findIndex(x=>x.name.includes('Удар героя'))+'"]');};

window.addEventListener('error',e=>errors.push(e.error?.stack||e.message));
try {


 await document.fonts.ready;
 const inspectFrame=()=>{
  const shell=q('.wheel-panel'),canvas=q('.builder-canvas'),stage=q('.wheel-stage'),footer=q('.level-up-footer');
  const css=getComputedStyle(shell),edge=box(shell),top=box(canvas),base=box(footer),buttons=box(q('.wheel-zoom'));
  const sides=['Top','Right','Bottom','Left'];
  assert('One continuous rounded outline',sides.every(k=>css['border'+k+'Width']==='1px')&&parseFloat(css.borderRadius)>=6&&css.overflow==='hidden');
  assert('No extra canvas or stage lines',sides.every(k=>[canvas,stage].every(el=>getComputedStyle(el)['border'+k+'Width']==='0px')));
  assert('Shared inner edges',Math.abs(top.left-edge.left-1)<.1&&top.left===base.left&&top.right===base.right&&Math.abs(edge.right-top.right-1)<.1);
  assert('One footer divider',top.bottom===base.top&&getComputedStyle(footer).borderTopWidth==='1px'&&getComputedStyle(footer).borderLeftWidth==='0px');
  assert('Zoom controls are inset',edge.right-buttons.right>=10&&buttons.top-edge.top>=10);
  assert('Footer inside outline',Math.abs(edge.bottom-base.bottom-1)<1&&base.bottom<=innerHeight+1,[base.bottom,edge.bottom,innerHeight]);
 };
 const checkMagic=label=>{
  const result=box(q('.spell-result')),grid=q('.spell-calculator-grid'),head=box(q('.spell-showcase')),end=box(grid.nextElementSibling);
  const gaps=[result.top-head.bottom,end.top-result.bottom];
  assert(label+' has balanced spacing',gaps.every(x=>Math.abs(x-14)<.5),gaps);
 };
 load();await wait(100);inspectFrame();
 click('[data-wheel-zoom="30"]');inspectFrame();click('[data-wheel-zoom="-30"]');
 q('.more-menu').open=true;click('[data-tab="saved"]');click('[data-load-example="1"]');inspectFrame();
 load();tab('magic');click('[data-magic-school="primal"]');click('[data-spell="primal-1-magic-thunderbolt"]');
 checkMagic('Multiple levels');
 click('.spell-breakdown summary');
 assert('Space after expanded details',box(q('.spell-levels')).top-box(q('.spell-breakdown')).bottom>=13.9);
 click('.spell-breakdown summary');click('[data-magic-school="neutral"]');click('[data-spell="bonus-magic-pure-bolt"]');
 checkMagic('Magic Arrow');
 tab('artifacts');click('[data-side-tab="1"]');
 await wait(160);
 const slotButtons=all('[data-doll-slot]'),panel=box(q('.paperdoll')),icons=all('.doll-slot>svg');
 assert('Empty slots use the new symbols',slotButtons.length===14&&icons.length===14&&icons.every(svg=>svg.querySelectorAll('path').length===2),icons.length);
 const inside=el=>{const b=box(el);return b.left>=panel.left&&b.top>=panel.top&&b.right<=panel.right&&b.bottom<=panel.bottom+1;};
 const issues=slotButtons.filter(el=>!inside(el)||!inside(el.querySelector('span')));
 assert('Equipment names fit the panel',!issues.length,issues.map(el=>el.dataset.dollSlot));
 assert('Knight loaded',q('.hero-outline').naturalWidth>0);
 const menu=q('.more-menu');menu.open=true;
 const support=q('#support-author'),other=q('.more-menu-panel [data-tab="saved"]');
 assert('Support uses normal menu typography',['fontSize','fontWeight','lineHeight','paddingLeft'].every(k=>getComputedStyle(support)[k]===getComputedStyle(other)[k])&&Math.abs(box(support).height-box(other).height)<1,[box(support),box(other)]);
 assert('Menu titles on one line',box(q('.more-menu-panel [data-tab="help"]')).height===box(other).height);
 menu.open=false;
 if(innerWidth>=1270){menu.open=true;click('[data-tab="saved"]');click('[data-load-example="1"]');}
 else if(innerWidth>=1250&&innerHeight>1000){menu.open=true;}
 else if(innerWidth>=1250){tab('magic');}
 q('#toast').classList.remove('show');document.activeElement?.blur();
}catch(e){errors.push(e.stack);}await wait(180);const out=document.createElement('pre');out.id='interaction-results';out.hidden=true;out.textContent=JSON.stringify({checks,timings,errors,width:innerWidth,height:innerHeight,font:getComputedStyle(document.body).fontFamily});document.body.appendChild(out);})();
