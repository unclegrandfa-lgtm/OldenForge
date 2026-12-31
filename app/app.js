(function(){
'use strict';
const APP_VERSION='1.14.1';
const uiIcon=id=>'<svg class="of-icon" aria-hidden="true" focusable="false" viewBox="0 0 24 24"><use href="#of-'+id+'"/></svg>';
let setPreviewId=null,pickerSearchExpanded=false;
let pickerPage=0;
let perkSelection=null,equipmentFocus='',artifactTipState=null,buildSection='',wheelScale=Math.max(70,Math.min(180,Number(localStorage.getItem('oldenforge.zoom'))||100));
const trUI=(ru,en)=>locale.en?en:ru;
function rangeText(a,b){return fmt(a)===fmt(b)?fmt(a):fmt(a)+' – '+fmt(b);}
const PLUS='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
const CHECK='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 12 4 4L19 6"/></svg>';
const shortSlotNames={back:'Плащ',head:'Шлем',unic_slot:'Реликвия',ring1:'Кольцо 1',ring2:'Кольцо 2',armor:'Доспех',left_hand:'Оружие',right_hand:'Щит',belt:'Пояс',boots:'Обувь',item_slot1:'Предмет 1',item_slot2:'Предмет 2',item_slot3:'Предмет 3',item_slot4:'Предмет 4'};
const dollPositions={unic_slot:[14,8.5],head:[50,8.5],back:[86,8.5],ring1:[14,32],armor:[50,32],ring2:[86,32],left_hand:[14,50],belt:[50,50],right_hand:[86,50],item_slot1:[14,70],item_slot2:[86,70],item_slot3:[14,90],boots:[50,90],item_slot4:[86,90]};
function perkStrip(side){const selected=perkSelection&&DB.skills.find(s=>s.slug===perkSelection.slug&&side.skills[s.slug]);if(!selected)return '';const tier=perkSelection.tier;
 const upgrading=side.skills[selected.slug]<tier;
 const benefit=upgrading?'<div class="rank-benefit" data-rank="'+tier+'">'+effectMarkup(E.skillDescription(selected,tier))+'</div>':'';
 return '<section class="perk-inline perk-popover" role="region" aria-label="Выбор перка"><div class="perk-inline-heading"><strong>'+esc(selected.name)+' <span>· '+(upgrading?'Ранг '+['','','II','III'][tier]+(E.nextSkillAddsLevel(DB,side)?' · +1 уровень после выбора':' · за полученный уровень'):'Перк '+(tier-1))+'</span></strong><div><button class="icon-btn" data-close-perks="true" title="Закрыть выбор" aria-label="Закрыть выбор перков">×</button></div></div>'+benefit+'<div class="perk-inline-options">'+selected.perks.map((p,i)=>perkTier(p,i)===tier?perkButton(selected,p,i,side,true):'').join('')+'</div></section>';}

const heroStatGroups=[['Основные',[['attack','Атака'],['defence','Защита'],['spellPower','СМ'],['intelligence','Знания']]],['Армия',[['luck','Удача'],['morale','Боевой дух']]],['Ресурсы',[['mana','Мана'],['movement','Движение']]]];
function calculationSides(){if(state.linkBuild!==false)return state.sides;if(!state.calculatorSides)state.calculatorSides=JSON.parse(JSON.stringify(state.sides));return state.calculatorSides;}
function linkControl(){return '<label class="build-link" title="Включено: билд, статы, навыки и экипировка участвуют в бое и заклинаниях. Выключено: бой использует независимую копию, магия — ручную силу."><input type="checkbox" data-link-build="true" '+(state.linkBuild!==false?'checked':'')+'><span>Связать с боем и магией</span></label>';}
function currentStats(side){const h=getHero(side),g=E.simulateGrowth(DB,h,side.level,side.growthSeed,side.levelUpHistory,false),v={...side.stats};if(side.projectGrowth&&g.available)for(const k of ['attack','defence','spellPower','intelligence'])v[k]=h[k]+g.values[k];return {...v,luck:v.luck||0,morale:v.morale||0,mana:side.resources?.mana??v.intelligence*10,movement:side.resources?.movement??175};}
function statEditor(side,i,compact=false){const base=currentStats(side),total=E.heroStats(DB,side),resources=resourceStats(side);return '<div class="stat-editor '+(compact?'stat-editor-compact':'')+'"><div class="stat-groups">'+heroStatGroups.map(([name,stats])=>'<fieldset class="stat-group"><legend>'+name+'</legend>'+stats.map(([key,label])=>{if(key==="movement")label=trUI(label,"Movement");const value=resources[key]??total[key],delta=value-base[key];return '<label class="editable-stat" title="'+label+': текущее значение редактируется; итог ниже — с бонусами навыков и экипировки."><span class="stat-label">'+img(statIcon(key),'',label)+'<span>'+label+'</span></span><input type="number" step="1" data-side="'+i+'" data-field="'+(['mana','movement'].includes(key)?'resources.':'stats.')+key+'" value="'+(Math.round(base[key]*10)/10)+'" min="'+(['luck','morale'].includes(key)?-100:0)+'" max="10000" aria-label="'+label+' · текущее"><output data-stat-total="'+key+'" aria-label="'+label+' · итог с бонусами">'+fmt(value)+'<small class="'+(delta===0?'delta-zero':delta<0?'effect-negative':'effect-positive')+'">'+(delta>=0?'+':'')+fmt(delta)+'</small></output></label>';}).join('')+'</fieldset>').join('')+'</div><div class="stat-key"><span>Текущее — ввод</span><strong>Итог с бонусами</strong></div></div>';}

function growthControls(side){
 const undo=resetSnapshots.has(side)?'<button class="quiet undo-reset" data-undo-reset="true">'+trUI('Отменить сброс','Undo reset')+'</button>':'';
 return '<div class="growth-controls">'+field('Уровень','level',side.level,plannerSide,{min:1,max:50})+
  '<label class="check"><input type="checkbox" data-field="projectGrowth" aria-description="'+trUI('Ввод стата переключает на ручной режим.','Editing a stat switches to manual mode.')+'" data-side="'+plannerSide+'" '+(side.projectGrowth?'checked':'')+'>'+trUI('Гипотетический расчёт','Projected growth')+'</label>'+
  '<button class="quiet reset-hero" data-reset-hero="true" title="'+trUI('Сбросить до первого уровня и сохранить экипировку','Reset to level 1 and keep equipment')+'">'+uiIcon('reset')+' '+trUI('Сброс · 1 ур.','Reset · Lv. 1')+'</button>'+
  '<button class="quiet" data-growth-info="true">'+uiIcon('info')+' '+trUI('Раздача','Growth')+'</button>'+undo+'</div>';
}

function eligibleSubclasses(side){const hero=getHero(side);return DB.classes.filter(c=>c.baseClasses.includes(hero.classType+'_'+hero.faction)&&c.talents.every(id=>side.talents.includes(id)));}
function syncSubclass(side,fromTalentChange=false){if(!fromTalentChange&&(side.subclass||side.subclassManual))return;const eligible=eligibleSubclasses(side);if(eligible.length===1)side.subclass=eligible[0].slug;else if(!eligible.some(c=>c.slug===side.subclass))side.subclass='';}
function subclassStatus(side){const active=DB.classes.find(c=>c.slug===side.subclass),eligible=eligibleSubclasses(side);return '<section class="subclass-status" aria-live="polite"><strong>'+(active?'Активен: '+esc(active.name):'Подкласс не выбран')+'</strong><span>'+esc(active?active.description:eligible.length>1?'Подходят несколько подклассов — выберите нужный в списке.':side.subclassManual?'Подкласс отключён вручную. Выберите его в списке или измените таланты.':'Подкласс включится автоматически, когда выбрана подходящая пара талантов.')+'</span></section>';}
function buildStrikePreview(side,i){const r=E.heroStrikePotential(DB,side,{includeArtifacts:true}),cls=r.effects.find(x=>x.id==='hero:class'),talent=r.effects.find(x=>x.id==='hero:talent');return '<section class="build-strike-preview" aria-label="Полный потенциал удара героя"><div class="strike-preview-total"><small>Удар героя · '+(side.includeArtifacts!==false?'с экипировкой':'без экипировки')+'</small><strong>'+fmt(r.low)+' <span>полный урон</span>'+(r.stanceDamage?'<small class="stance-inline">+'+fmt(r.stanceDamage)+' от стойки</small>':'')+'</strong></div><div class="strike-preview-bonuses" title="Прибавки к базовому урону до роста по уровню"><div><small>Подкласс</small><strong>'+(cls?esc(Presentation.computed(cls.metric)):'—')+'</strong></div><div><small>Фехтовальщик</small><strong>'+(talent?esc(Presentation.computed(talent.metric)):'—')+'</strong></div></div><button class="icon-btn" data-build-strike-info="'+i+'" title="Полная формула удара билда" aria-label="Открыть формулу удара этого героя">' +uiIcon('info')+'</button></section>';}


function buildDrawer(side){if(!buildSection)return '';const h=getHero(side),selected=DB.skills.filter(k=>side.skills[k.slug]>0),classes=DB.classes.filter(c=>c.baseClasses.includes(h.classType+'_'+h.faction));return '<aside class="build-drawer"><div class="drawer-head"><strong>'+({skills:'Навыки и перки',talents:'Подкласс и таланты',chances:'Таблица навыков'}[buildSection])+'</strong><button class="icon-btn" data-build-section="" aria-label="Закрыть панель">×</button></div><div class="drawer-body">'+(buildSection==='skills'?'<div class="skill-grid">'+selected.map(k=>buildSkillCard(k,side)).join('')+'</div>':buildSection==='chances'?renderChances(side):'<label class="field"><span>Подкласс</span><select data-subclass="true"><option value="">Без подкласса</option>'+classes.map(c=>'<option value="'+c.slug+'" '+(side.subclass===c.slug?'selected':'')+'>'+c.name+'</option>').join('')+'</select></label>'+subclassStatus(side)+'<div class="card-grid">'+DB.talents.map(t=>'<label class="content-card talent-card"><input type="checkbox" data-talent="'+t.slug+'" '+(side.talents.includes(t.slug)?'checked':'')+'>'+img(t.image)+'<div><h3>'+esc(t.name)+'</h3><p>'+esc(Presentation.computed(t.description))+'</p></div></label>').join('')+'</div>')+'</div></aside>';}
function growthDetail(){const side=state.sides[plannerSide],hero=getHero(side),g=E.simulateGrowth(DB,hero,side.level,side.growthSeed,side.levelUpHistory,side.specialization!==false),expected=E.primaryGrowth(DB,hero,side.level,side.specialization!==false),names=Object.fromEntries(heroStatGroups.flatMap(x=>x[1]));$('#detail-title').textContent='Гипотетическая прокачка · '+hero.name;$('#detail-body').innerHTML='<p>'+(locale.en?'Example distribution by class weights.':'Пример распределения по весам класса.')+'</p>'+(hero.specKind==='experience'&&side.specialization!==false?'<p class="effect-positive">'+esc(locale.translate(hero.specName))+' · '+esc(locale.translate(hero.specDescription))+'</p>':'')+'<div class="growth-summary">'+Object.entries(g.values).map(([k,v])=>'<div>'+img(statIcon(k),'',names[k])+'<strong>+'+v+'</strong><span>'+names[k]+'</span><small>Среднее: +'+fmt(expected.values[k],2)+'</small></div>').join('')+'</div><table class="data-table"><thead><tr><th>Уровень</th><th>Прибавка</th><th>Доля веса</th></tr></thead><tbody>'+g.steps.map(x=>'<tr><td>'+x.level+'</td><td>+1 '+names[x.key]+(x.extra?' · <b class="effect-positive">+1 '+names[x.extra]+' ('+esc(locale.translate(hero.specName))+')</b>':'')+(x.bonus?' · +1 '+names[x.bonus]:'')+'</td><td>'+x.chance+'%</td></tr>').join('')+'</tbody></table>';$('#detail').showModal();}

function resourceStats(s){return E.heroResources(DB,s);}
function heroSummary(s,i){return '<section class="hero-summary editable-summary">'+heroRow(s,i)+statEditor(s,i,true)+'</section>';}

function slotGlyph(slot){
 const key=slot.replace(/\d+$/,'');
 // Outer contour, then the facets inside it. Repeated slots share one symbol.
 const symbols={
  unic_slot:['M20 3 31 15 26 28 20 37 14 28 9 15Z','M9 15H31 M20 3 15 15 20 37 25 15Z M5 10 2 15 6 22 M35 10 38 15 34 22'],
  head:['M20 4Q6 6 6 19L10 31 17 35V23L10 20V16L20 19 30 16V20L23 23V35L30 31 34 19Q34 6 20 4Z','M20 4V14 M10 28 14 30 M30 28 26 30'],
  back:['M14 5Q20 9 26 5L31 10Q30 19 36 33L26 30 20 35 14 30 4 33Q10 19 9 10Z','M10 10Q20 17 30 10 M16 17 14 30 M24 17 26 30'],
  armor:['M14 5Q20 12 26 5L35 10 32 17 28 16 28 29 20 35 12 29 12 16 8 17 5 10Z','M12 16 20 20 28 16 M20 20V29 M12 25 20 29 28 25'],
  belt:['M4 13H36V27H4Z','M14 10H26V30H14Z M20 16 23 20 20 24 17 20Z M8 20H9 M31 20H32'],
  boots:['M11 5H27L25 20Q25 23 34 27L35 33H8V25L12 20Z','M11 10H27 M9 28H34 M12 20 25 17 M23 24 27 22'],
  left_hand:['M13 22 28 6 36 4 34 12 18 27Z','M16 24 31 9 M7 18 22 33 M4 34 14 24 M4 30 10 36'],
  right_hand:['M20 4Q27 9 34 9V17Q34 29 20 36Q6 29 6 17V9Q13 9 20 4Z','M20 10 29 13Q29 24 20 30Q11 24 11 13Z M20 10V30'],
  ring:['M14 14A12 12 0 1 0 26 14L20 19Z M12 9 16 4H24L28 9 20 17Z','M12 9H28 M11 22Q10 27 16 30'],
  item_slot:['M12 6Q20 10 28 6L25 14Q36 23 33 30Q31 36 20 35Q9 36 7 30Q4 23 15 14Z','M12 14H28 M15 20Q11 23 12 27 M23 15 29 21 M23 15 22 23']
 };
 const [shape,lines]=symbols[key]||symbols.item_slot;
 return '<svg viewBox="0 0 40 40" aria-hidden="true"><path d="'+shape+'" fill="currentColor" fill-opacity=".16"/><path d="'+lines+'" stroke-width="1.6"/></svg>';
}
function itemTipAttrs(a){return 'data-artifact-tip="'+a.slug+'" data-tip-side="'+plannerSide+'" aria-describedby="artifact-tooltip"';}
function artifactBenefits(a,side){const source=E.effectSources(DB,{...side,includeArtifacts:true,equipment:{preview:a.slug},skills:{},laws:{},specialization:false},state.sides[1-plannerSide]).find(x=>x.kind==='artifact');return (a.slug==='caduceus-artifact'?['После удара героем: +'+(4*(side.artifactLevels?.[a.slug]||1))+' маны',...(source?.details||[])]:source?.details||[]).filter(d=>!d.startsWith('Дополнительное')).map(text=>{const key=/[Зз]ащит/.test(text)?'defence':/[Зз]нани/.test(text)?'intelligence':/[Сс]ил[ауы] маг|[Мм]агич/.test(text)?'spellPower':/[Аа]так/.test(text)?'attack':/[Уу]дач/.test(text)?'luck':/[Дд]ух|[Мм]орал/.test(text)?'morale':/[Мм]ан/.test(text)?'mana':/[Пп]ередвиж|[Мм]ув|[Дд]вижен/.test(text)?'movement':null;return '<div class="artifact-benefit">'+(key?img(statIcon(key),'',''):'<span class="benefit-symbol">✦</span>')+'<span>'+effectMarkup(text)+'</span></div>';}).join('');}
// Run the same edit against an isolated build. Never issue UI commands from previews.
function buildValues(side){
 return {...E.heroStats(DB,side),...resourceStats(side),level:side.level,strike:E.heroStrikePotential(DB,side,{includeArtifacts:true}).low};
}
function previewChanges(d){
 const side=state.sides[plannerSide],copy=JSON.parse(JSON.stringify(side));
 let changed=false;
 if(d.equipItem)changed=putItem(copy,d.equipItem,itemSlot(d.equipItem));
 else if(d.equipSet)changed=wearSet(d.equipSet,copy);
 else if(d.grade){(copy.artifactLevels??={})[d.item]=Number(d.grade);changed=true;}
 if(!changed)return '';
 syncSubclass(copy);
 const now=buildValues(side),after=buildValues(copy);
 const rows=[['level','Уровень','Level'],['attack','Атака','Attack'],['defence','Защита','Defense'],['spellPower','Сила магии','Spell Power'],['intelligence','Знания','Knowledge'],['luck','Удача','Luck'],['morale','Боевой дух','Morale'],['mana','Мана','Mana'],['movement','Движение','Movement'],['strike','Удар героя','Hero strike']];
 const diff=rows.map(([key,ru,en])=>{
  const a=now[key],b=after[key],delta=b-a;
  if(!Number.isFinite(delta)||fmt(a)===fmt(b))return '';
  return '<div data-compare="'+key+'"><span>'+trUI(ru,en)+'</span><span>'+fmt(a)+' → <b>'+fmt(b)+'</b></span><strong class="'+(delta>0?'effect-positive':'effect-negative')+'">'+(delta>0?'+':'')+fmt(delta)+'</strong></div>';
 }).join('');
 const disabled=copy.includeArtifacts===false&&(d.equipItem||d.equipSet||d.grade);
 return '<div class="preview-tip"><strong>'+trUI('После выбора','After selection')+'</strong>'+(diff||'<small>'+(disabled?trUI('Учёт артефактов выключен','Artifact bonuses are off'):trUI('Характеристики и удар героя не изменятся','No change to stats or hero strike'))+'</small>')+'</div>';
}
const previewTarget='[data-equip-set],[data-grade]';
let previewAnchor;
function clearPreview(){
 previewAnchor=null;document.getElementById?.('stat-comparison')?.remove();
}
function previewAction(event){
 const tile=event.target.closest?.(previewTarget);
 if(!tile||tile===previewAnchor||tile.getAttribute('aria-disabled')==='true')return;
 clearPreview();
 const content=previewChanges(tile.dataset);
 if(!content)return;
 const tip=document.createElement('div');
 tip.id='stat-comparison';tip.setAttribute('role','status');tip.innerHTML=content;
 (tile.closest('dialog')||document.body).append(tip);
 previewAnchor=tile;
 const a=tile.getBoundingClientRect(),p=tip.getBoundingClientRect();
 const anchor=a;
 const right=anchor.right+12,left=anchor.left-12-p.width;
 const x=right+p.width<=innerWidth-8?right:left>=8?left:a.left;
 const y=x===a.left&&a.top>p.height+10?a.top-p.height-8:a.top;
 tip.style.left=E.clamp(x,8,innerWidth-p.width-8)+'px';
 tip.style.top=E.clamp(y,8,innerHeight-p.height-8)+'px';
}
for(const name of ['pointerover','focusin'])document.addEventListener(name,previewAction);
for(const name of ['pointerout','focusout'])document.addEventListener(name,e=>{
 if(previewAnchor?.contains(e.target)&&!previewAnchor.contains(e.relatedTarget))clearPreview();
});
document.addEventListener('scroll',e=>{if(!previewAnchor?.contains(e.target))clearPreview();},true);
document.addEventListener('close',clearPreview,true);
function artifactTooltip(id,sideIndex){const a=DB.artifacts.find(x=>x.slug===id),side=state.sides[sideIndex];if(!a||!side)return '';return '<div class="artifact-tip-heading">'+img(a.image,'',a.name)+'<div><strong>'+esc(a.name)+'</strong><small>'+esc(a.slotLabel)+(side.artifactLevels?.[id]>1?' · уровень '+side.artifactLevels[id]:'')+'</small></div></div><div class="artifact-benefits">'+artifactBenefits(a,side)+'</div><p>'+(side.artifactLevels?.[a.slug]>1?'<small>'+ (locale.en?'Level 1 · ':'Ур. 1 · ')+'</small>':'')+effectMarkup((a.summary||a.shortEffect||'').replace(/<[^>]*>/g,''))+'</p>'+(a.setName?'<small class="gold">Комплект: '+esc(a.setName)+'</small>':'');}
function equippedDetail(side){const a=DB.artifacts.find(x=>x.slug===side.equipment[equipmentFocus]);if(!a)return '<section class="artifact-inspector empty"><strong>Свойства артефакта</strong><span>Наведите на предмет в каталоге. Нажмите, чтобы надеть и закрепить описание.</span></section>';return '<section class="artifact-inspector"><div class="equipped-detail">'+img(a.image,'',a.name)+'<div><strong>'+esc(a.name)+'</strong><small>'+esc(shortSlotNames[equipmentFocus]||'Артефакт')+(a.setName?' · '+esc(a.setName):'')+'</small></div>'+artifactLevelControl(a,side,plannerSide)+'<button class="icon-btn" data-unequip="'+equipmentFocus+'" title="Снять артефакт" aria-label="Снять '+esc(a.name)+'">×</button></div><div class="inspector-properties">'+artifactBenefits(a,side)+'<p>'+(side.artifactLevels?.[a.slug]>1?'<small>'+ (locale.en?'Level 1 · ':'Ур. 1 · ')+'</small>':'')+effectMarkup((a.summary||a.shortEffect||'').replace(/<[^>]*>/g,''))+'</p></div></section>';}

function showArtifactTooltip(target,event){const id=target.dataset.artifactTip,tip=$('#artifact-tooltip');artifactTipState=id;tip.innerHTML=artifactTooltip(id,Number(target.dataset.tipSide??plannerSide))+(target.dataset.equipItem?previewChanges(target.dataset):'');tip.hidden=false;const rect=target.getBoundingClientRect(),width=Math.min(440,window.innerWidth-24);tip.style.width=width+'px';const height=tip.getBoundingClientRect().height;tip.style.left=Math.max(12,Math.min(window.innerWidth-width-12,(event?.clientX??rect.right)+14))+'px';tip.style.top=Math.max(12,Math.min(window.innerHeight-height-12,(event?.clientY??rect.top)+14))+'px';}
function hideArtifactTooltip(){artifactTipState=null;const tip=$('#artifact-tooltip');if(tip)tip.hidden=true;}
function unitStatsColumn(s,opponent){const v=E.unitStats(DB,s,opponent),values=[['attack','Атака',fmt(v.attack,1)],['defence','Защита',fmt(v.defence,1)],['hp','Здоровье',fmt(v.hp,1)],['damageMin','Урон',fmt(v.damageMin,1)+(v.damageMin===v.damageMax?'':'–'+fmt(v.damageMax,1))],['speed','Скорость',fmt(v.speed,1)],['initiative','Инициатива',fmt(v.initiative,1)],['luck','Удача',fmt(v.luck,1)],['morale','Боевой дух',fmt(v.morale,1)]];return '<dl class="unit-stat-column">'+values.map(([k,label,value])=>'<div title="'+label+'">'+img(statIcon(k),'',label)+'<dt>'+label+'</dt><dd>'+value+'</dd></div>').join('')+'</dl>';}
const auxiliaryUnits=new Set(['lava-larva','avatar','star-child']);

const $=s=>document.querySelector(s),E=Engine;
const locale=window.ForgeLocale;
const esc=s=>escapeRaw(locale.translate(s));
const escapeRaw=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=(n,d=1)=>Presentation.number(n,d);
const percent=(n,d=1)=>fmt(n,d)+'%';
const img=(src,cls='',alt='')=>`<img src="${esc(src?.replace(/^\//,''))}" class="${cls}" alt="${esc(alt)}" loading="lazy">`;
const factions={human:{name:'Храм',color:'#c3ae78'},undead:{name:'Некрополь',color:'#9aa88a'},nature:{name:'Роща',color:'#88b489'},demon:{name:'Рой',color:'#c39463'},unfrozen:{name:'Раскол',color:'#91a3c0'},dungeon:{name:'Подземелье',color:'#b595c4'},neutral:{name:'Нейтральные',color:'#9baca4'}};
const schools={day:'Магия дня',night:'Магия ночи',primal:'Первородная магия',space:'Арканная магия',neutral:'Нейтральная магия'};
const slotNames={head:'Шлем',armor:'Доспех',belt:'Пояс',right_hand:'Вспомогательное оружие',left_hand:'Основное оружие',ring:'Кольцо',boots:'Обувь',back:'Плащ',unic_slot:'Реликвия',item_slot:'Предмет'};
const ranks=['Нет','Основы','Продвинутый','Экспертный'];
const titles={battle:['Боевой калькулятор','БОЙ','ПОДГОТОВЬ СРАЖЕНИЕ'],magic:['Книга заклинаний','МАГИЯ','СИЛА В КАЖДОМ ЗАКЛИНАНИИ'],build:['Билд героя','БИЛД','ОТ ПЕРВОГО УРОВНЯ К ЛЕГЕНДЕ'],artifacts:['Артефакты','АРТЕФАКТЫ','СОБЕРИ СВОЁ ПРЕИМУЩЕСТВО'],codex:['Энциклопедия','БАЗА ЗНАНИЙ','ЗНАЙ СВОИХ СОЮЗНИКОВ И ВРАГОВ'],saved:['Мои сценарии','СЦЕНАРИИ','ВОЗВРАЩАЙСЯ К ЛУЧШИМ ИДЕЯМ'],help:['Правила и точность','О ПРИЛОЖЕНИИ','ПОНЯТНЫЙ РАСЧЁТ · ОТКРЫТЫЕ ПРАВИЛА']};
let artifactPage=0,artifactRarity='',artifactSort='',artifactScope='',compactCatalog=localStorage.getItem('oldenforge.compact')==='1';
function catalogTools(){
 const select=(id,label,active,choices)=>'<select id="'+id+'" aria-label="'+label+'">'+choices.map(([v,text])=>'<option value="'+v+'" '+(v===active?'selected':'')+'>'+text+'</option>').join('')+'</select>';
 const rarity=select('art-rarity',trUI('Редкость','Rarity'),artifactRarity,[['',trUI('Любая редкость','All rarities')],['common',trUI('Обычный','Common')],['rare',trUI('Редкий','Rare')],['epic',trUI('Эпический','Epic')],['legendary',trUI('Легендарный','Legendary')],['mythical',trUI('Мифический','Mythical')]]);
 const scope=select('art-scope',trUI('Наличие','Equipment'),artifactScope,[['',trUI('Все предметы','All items')],['missing',trUI('К комплектам','Complete sets')],['worn',trUI('Надетые','Equipped')]]);
 const sort=select('art-sort',trUI('Сортировка','Sort by'),artifactSort,[['',trUI('По умолчанию','Default order')],['offence',trUI('Атака','Attack')],['defence',trUI('Защита','Defense')],['spellPower',trUI('Сила магии','Spell Power')],['intelligence',trUI('Знания','Knowledge')]]);
 return '<div class="catalog-tools">'+scope+rarity+sort+'<button data-density="1" aria-pressed="'+compactCatalog+'">'+trUI('Компактно','Compact')+'</button></div>';
}
function clearCatalog(){artifactScope=artifactRarity=artifactSort=artifactSlot=artifactSearch=equipmentFocus='';artifactPage=0;}
function catalogStat(item){
 return (item.effect?.bonuses||[]).reduce((n,b)=>b.param===artifactSort&&b.allegiance!=='enemy'?n+Number(b.value||0):n,0);
}
let pageAt=-Infinity;
document.addEventListener('wheel',e=>{
 if(e.ctrlKey||!e.deltaY||!e.target.closest?.('.artifact-grid'))return;
 const buttons=document.querySelectorAll('[data-artifact-page]'),next=buttons[e.deltaY<0?0:1];
 if(!next||next.disabled)return;
 e.preventDefault();
 if(e.timeStamp-pageAt>270){pageAt=e.timeStamp;next.click();}
},{passive:false});
let activeTab='build',plannerSide=0,artifactSearch='',artifactSlot='',magicSearch='',magicSchool='',pickerState=null,activeWheelSkill=null,saveTimer,toastTimer;
function sigilsFor(skill,side){if(side.includeArtifacts===false)return [];return [...new Set(Object.values(side.equipment||{}))].map(id=>DB.artifacts.find(x=>x.slug===id)).filter(a=>a&&(DB.mechanics.artifacts[a.slug]?.bonuses||[]).some(b=>b.type==='heroTemporallyActiveSubSkills'&&b.parameters?.[0]?.replaceAll('_','-')===skill.slug));}
function allPerksActive(skill,side){return (side.skills?.[skill.slug]||0)>=2&&sigilsFor(skill,side).length>0&&side.perkActivation?.[skill.slug]!==false;}
function perkSlot(skill,tier,side,cls='',position=''){const all=allPerksActive(skill,side)&&(side.skills[skill.slug]||0)>=tier,chosen=skill.perks.find((p,i)=>perkTier(p,i)===tier&&side.perks.includes(p.name));return '<button class="perk-slot '+cls+' '+(chosen?'filled ':'')+(all?'all-active ':'')+(perkSelection?.slug===skill.slug&&perkSelection.tier===tier?'editing':'')+'" '+position+' data-perk-slot="'+skill.slug+'" data-perk-tier="'+tier+'" aria-label="Перк '+(tier-1)+' · '+esc(skill.name)+'" title="'+esc(all?'Все перки активны от артефакта':chosen?chosen.name+' · ПКМ — убрать перк и понизить навык':'Выбрать перк '+(tier-1))+'">'+(all?CHECK:chosen?img(chosen.image,'',chosen.name):PLUS)+'<small class="perk-number">'+(tier-1)+'</small></button>';}

function allPerksButton(skill,side,position=''){const items=sigilsFor(skill,side),active=allPerksActive(skill,side);return '<button class="all-perks-toggle '+(active?'active':'')+'" '+position+' data-all-perks="'+skill.slug+'" '+(!items.length||(side.skills[skill.slug]||0)<2?'disabled':'')+' aria-pressed="'+active+'" aria-label="Все перки · '+esc(skill.name)+'" title="'+esc(items.length?(side.skills[skill.slug]<2?'Нужен продвинутый ранг. Активируются перки доступных рангов: ':active?'Все доступные перки активны: ':'Включить все перки: ')+items.map(a=>a.name).join(', '):'Нужна святая печать для этого навыка')+'">'+CHECK+'</button>';}

let perkOrigin;
function focusPerks(){document.querySelector('.perk-popover [data-wheel-perk]')?.focus?.({preventScroll:true});}
function returnPerkFocus(){
 const target=perkOrigin?.isConnected?perkOrigin:document.querySelector('[data-wheel-skill="'+activeWheelSkill+'"]');
 target?.focus?.({preventScroll:true});perkOrigin=null;
}
function openPerkPicker(slug,tier){
 if(!perkSelection)perkOrigin=document.activeElement;
 const side=state.sides[plannerSide],rank=side.skills[slug];
 if(!rank)return;
 buildSection='';activeWheelSkill=slug;
 perkSelection={slug,tier:Math.min(tier,rank+1),follow:tier>rank+1};
 render();focusPerks();
}

function openSkillSlot(slug){
 const rank=state.sides[plannerSide].skills[slug];
 if(!rank)return openPicker('skills');
 if(rank===3)return toast('Навык уже экспертный');
 openPerkPicker(slug,rank+1);
}

function unitCard(x){return '<button class="pick-card unit-pick-card" data-picker-id="'+x.slug+'">'+img(x.image,'',x.name)+'<span><strong>'+esc(x.name)+'</strong><small>'+esc(factions[x.faction].name)+' · '+x.damageMin+(x.damageMin===x.damageMax?'':'–'+x.damageMax)+' урона</small></span></button>';}
function unitGroups(data){const groups=new Map();for(const u of data){if(!groups.has(u.tier))groups.set(u.tier,[]);groups.get(u.tier).push(u);}return [...groups.entries()].sort((a,b)=>a[0]-b[0]).map(([tier,units])=>'<section class="unit-tier-row" data-unit-tier="'+tier+'"><div class="unit-tier-label">Тир <b>'+tier+'</b></div><div class="unit-tier-options">'+units.sort((a,b)=>{const aUp=a.slug.includes('-upg'),bUp=b.slug.includes('-upg');return a.faction.localeCompare(b.faction)||a.slug.replace(/-upg.*$/,'').localeCompare(b.slug.replace(/-upg.*$/,''))||aUp-bUp||a.slug.localeCompare(b.slug);}).map(unitCard).join('')+'</div></section>').join('');}
function selectMagicSchool(id){spellCategory='';magicSchool=id;magicSearch='';const spells=DB.spells.filter(s=>s.school===id&&!s.slug.endsWith('-special'));if(!spells.some(s=>s.slug===bookKey(state.magic.spell))&&spells[0]){state.magic.spell=spells[0].slug;state.magic.uses=1;}render();}
function aboutDialog(checkNow=true){$('#detail-title').textContent='OldenForge · обновления';$('#detail-body').innerHTML='<div class="about-summary"><img src="forge.svg" alt=""><div><h3>OldenForge '+APP_VERSION+'</h3><p>База игры '+esc(DB.meta.patch||'0.82.24')+' · сборка '+esc(DB.meta.build)+'</p><small>Локальная мастерская героя · Windows x64</small></div></div><div class="update-status" id="update-status" role="status">Проверка обновлений не выполнялась.</div><div class="dialog-actions"><button class="primary" id="check-updates">' +uiIcon('refresh')+' Проверить свежий патч</button><button class="secondary" id="install-data-update">Установить пакет данных…</button></div><p class="tagline">Проверка получает номер патча из Game Atlas. Установить можно только проверенный пакет из папки updates этого выпуска.</p><button class="quiet" data-open-rules="true">Правила расчёта, источники и ограничения →</button>';$('#detail').showModal();if(checkNow)checkUpdates();}
function checkUpdates(){if(window.chrome?.webview){$('#update-status').textContent='Проверяю опубликованную версию игры…';window.chrome.webview.postMessage({action:'checkUpdate',build:String(DB.meta.build)});}else $('#update-status').textContent='Сетевая проверка и установка пакета доступны в Windows-приложении. Эта браузерная версия работает с локальной базой.';}
function makeSide(hero,unit,count){const h=DB.heroes.find(x=>x.slug===hero)||DB.heroes[0];return{hero:h.slug,unit,count,level:1,stats:{attack:h.attack,defence:h.defence,spellPower:h.spellPower,intelligence:h.intelligence},skills:Object.fromEntries(h.skills.map(x=>[x.slug,1])),perks:[],talents:[],subclass:'',equipment:{},artifactLevels:{},laws:{},combat:{},supports:[],action:"",armyFactions:[],attackMode:DB.units.find(x=>x.slug===unit)?.powers.includes('ranged-attack')?'ranged':'melee',lucky:'auto',luck:0,morale:0,damageBonus:0,reduction:0,active:{},hiveAllies:0,specialization:true,projectGrowth:false,growthSeed:1,resources:{mana:null,movement:175}};}
const defaultState=()=>({schema:1,name:'Новое сражение',linkBuild:true,sides:[makeSide('niev','hive-queen-upg',8),makeSide(DB.heroes.find(x=>x.faction==='human'&&x.classType==='might')?.slug,'angel',10)],context:{legacy:false,noRetaliation:false,includeArtifacts:true},magic:{spell:DB.spells.find(x=>x.name==='Молния')?.slug||DB.spells.find(x=>x.category==='damage'&&x.school==='day')?.slug||DB.spells[0].slug,level:1,power:10,bonus:0,resistance:0,linked:true}});
let state=defaultState(),saves=[];
const resetSnapshots=new WeakMap();let battleLevels=new WeakMap();
try{const old=JSON.parse(localStorage.getItem('oldenforge.current')||'null');if(old)state={...defaultState(),...E.validate(DB,old)};saves=JSON.parse(localStorage.getItem('oldenforge.saves')||'[]');if(!Array.isArray(saves))saves=[];}catch{}
function persist(){clearTimeout(saveTimer);saveTimer=setTimeout(()=>{try{localStorage.setItem('oldenforge.current',JSON.stringify(state));localStorage.setItem('oldenforge.saves',JSON.stringify(saves));}catch{toast('Не удалось сохранить данные: экспортируйте сборку в файл.');}},150);$('#save-count').textContent=saves.length;}
function toast(message){$('#toast').textContent=message;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),3500);}
const getUnit=s=>DB.units.find(u=>u.slug===s.unit),getHero=s=>DB.heroes.find(h=>h.slug===s.hero);
function heading(subtitle,extra=''){return '<div class="page-heading compact-heading"><h1>'+titles[activeTab][0]+'</h1>'+extra+'</div>';}

function sideTabs(){return `<div class="tabs-inline"><button data-side-tab="0" title="${esc(getHero(state.sides[0]).name)}" aria-pressed="${plannerSide===0}" class="${plannerSide===0?'active':''}">Ваш герой · ${esc(getHero(state.sides[0]).name)}</button><button data-side-tab="1" title="${esc(getHero(state.sides[1]).name)}" aria-pressed="${plannerSide===1}" class="${plannerSide===1?'active':''}">Противник · ${esc(getHero(state.sides[1]).name)}</button></div>`;}
function statIcon(key){return 'game/stat-icons/'+({attack:'attack',defence:'defence',spellPower:'spell-power',intelligence:'knowledge',hp:'health',damageMin:'damage',initiative:'initiative',speed:'speed',mana:'mana',movement:'speed'}[key]||key)+'.png';}
function field(label,key,value,side,opts={}){if(opts.options&&['combat.actor','attackMode','combat.heroLucky','lucky','combat.stance'].includes(key))return '<fieldset class="field choice-field '+(opts.full?'full':'')+'"><legend>'+esc(label)+'</legend><div class="choice-buttons" role="group" aria-label="'+esc(label)+'">'+opts.options.map(o=>'<button type="button" data-choice-field="'+key+'" data-choice-side="'+side+'" data-choice-value="'+esc(o[0])+'" aria-pressed="'+(String(value)===String(o[0]))+'">'+(key==='combat.heroLucky'?esc(o[1]).replace(' ×','<br>×'):esc(o[1]))+'</button>').join('')+'</div></fieldset>';return `<label class="field ${opts.full?'full':''}"><span>${label}</span>${opts.options?`<select data-side="${side}" data-field="${key}" aria-label="${esc(label)} ${side===0?'ваш отряд':'противник'}">${opts.options.map(o=>`<option value="${esc(o[0])}" ${String(value)===String(o[0])?'selected':''}>${esc(o[1])}</option>`).join('')}</select>`:`<input type="number" data-side="${side}" data-field="${key}" value="${esc(value)}" min="${opts.min??0}" max="${opts.max??10000}" step="${opts.step||1}" aria-label="${esc(label)} ${side===0?'ваш отряд':'противник'}">`}</label>`;}
function check(label,key,value,side){return `<label class="check"><input type="checkbox" data-side="${side}" data-field="${key}" ${value?'checked':''}>${label}</label>`;}
function hideHeroFeature(){const n=$('#hero-feature-tooltip');if(n){n.hidden=true;if(n.parentElement?.tagName==='DIALOG')document.body.appendChild(n);}}
function showSpecialty(button){
 const id=button.dataset.pickerId||button.dataset.detailId;
 const side=(activeTab==='battle'?calculationSides():state.sides)[Number(button.dataset.side??pickerState?.side??plannerSide)];
 const hero=id?DB.heroes.find(h=>h.slug===id):getHero(side);
 if(!hero)return;
 const popup=button.closest('dialog')||document.body,tip=$('#hero-feature-tooltip');
 if(tip.parentElement!==popup)popup.appendChild(tip);
 const level=id&&id!==side.hero?1:(activeTab==='battle'?battleLevel(side):side.level);
 const terms=E.specialtyTerms(hero,level);
 const total=terms.filter(t=>t.increment&&t.value&&t.param!==null&&t.subject!=='enemyCreatures').map(t=>{
  const label={expPerBonus:'Опыт',hpPerc:'Здоровье',offence:'Атака',defence:'Защита',manaBonusPercent:'Мана',movementPerBonus:'Движение',speed:'Скорость',initiative:'Инициатива',magicCostSidSet:'Мана',spellPowerSidSet:'Сила магии',magicAttackPerBonus:'Урон заклинаний',gold:'Золото',gemstones:'Самоцветы',mercury:'Ртуть',crystals:'Кристаллы',viewRadius:'Обзор',energyPerRoundBonus:'Концентрация',necromancyPerBonus:'Некромантия'}[t.param];
  return label?locale.translate(label)+' '+(t.value>0?'+':'')+fmt(t.value*(t.format==='percent01'?100:1),1)+(t.format==='percent01'?'%':''):'';
 }).filter(Boolean);
 if(hero.specKind==='experience'&&level>=2){
  const points=E.simulateGrowth(DB,hero,level,side.growthSeed).specialty;
  total.unshift((locale.en?'Attribute points +':'Очки характеристик +')+Object.values(points).reduce((a,b)=>a+b,0));
  const names=Object.fromEntries(heroStatGroups.flatMap(x=>x[1]));
  total.push(...Object.entries(points).filter(([,v])=>v).map(([k,v])=>locale.translate(names[k])+' +'+v));
 }
 if(E.specialistSchool(hero))total.push((locale.en?'School level +':'Уровень школы +')+terms[0].value);
 const summary=hero.specKind==='creature'?'<small>'+esc(locale.translate(hero.specSummary))+'</small>':'';
 tip.innerHTML='<strong>'+esc(locale.translate(hero.specName))+'</strong>'+summary+'<p>'+effectMarkup((hero.specDescription||hero.specSummary).replace(/ (\d+)([.]|$)/g,'\u00a0$1$2'))+'</p>'+(total.length?'<b>'+esc(locale.en?'Level ':'Ур. ')+level+' · '+esc(total.join(' · '))+'</b>':'');
 tip.hidden=false;
 const rect=button.getBoundingClientRect(),width=tip.offsetWidth,height=tip.offsetHeight;
 tip.style.left=Math.max(8,Math.min(innerWidth-width-8,rect.left))+'px';
 tip.style.top=Math.max(8,rect.bottom+height+14>innerHeight?rect.top-height-6:rect.bottom+6)+'px';
}
function showHeroFeature(button){hideHeroFeature();const t=DB[button.dataset.featureKind]?.find(t=>t.slug===button.dataset.heroFeature),tip=$('#hero-feature-tooltip');if(!t||!tip)return;tip.innerHTML='<strong>'+esc(t.name)+'</strong><p>'+effectMarkup(t.description)+'</p>';tip.hidden=false;const r=button.getBoundingClientRect(),width=tip.offsetWidth||320;tip.style.left=Math.max(8,Math.min(window.innerWidth-width-8,r.left))+'px';tip.style.top=Math.max(8,Math.min(window.innerHeight-tip.offsetHeight-8,r.bottom+8))+'px';}
function buildArtifactsControl(side,disabled=false){return '<label class="build-link build-artifacts" title="Учитывать экипировку, комплекты и выданные предметами перки этого героя. Снятая галочка сохраняет предметы в слотах."><input type="checkbox" data-build-artifacts="true" '+(disabled?'disabled ':'')+(side.includeArtifacts!==false?'checked':'')+'>Артефакты героя</label>';}
function heroClass(h){return '<b class="faction-name">'+esc(factions[h.faction].name)+'</b> · '+esc(h.classLabel)+' <b>('+(h.classType==='might'?'Воин':'Маг')+')</b>'}
function heroRow(s,i){const h=getHero(s),sub=DB.classes.find(x=>x.slug===s.subclass),features=[...(sub?[{...sub,kind:'classes'}]:[]),...(s.talents||[]).map(id=>DB.talents.find(t=>t.slug===id)).filter(Boolean).map(t=>({...t,kind:'talents'}))];return '<section class="hero-row hero-card"><button class="hero-select" aria-label="Выбрать героя · '+esc(h.name)+'" data-pick="heroes" data-side="'+i+'">'+img(h.image,'portrait',h.name)+'<span class="hero-identity"><span class="hero-name">'+esc(h.name)+'</span><small>'+heroClass(h)+'</small></span><span class="chevron burger" aria-hidden="true"><i></i></span></button><div class="hero-feature-rail">'+features.map(t=>'<button class="hero-feature '+(t.kind==='classes'?'is-subclass':'')+'" data-hero-feature="'+t.slug+'" data-feature-kind="'+t.kind+'" aria-label="'+esc(t.name)+'" title="'+esc(t.name+' — '+Presentation.text(t.description))+'">'+img(t.image||h.image,'',t.name)+'</button>').join('')+'</div></section>';}

function abilityPill(a){const m=E.mode(a);return `<button class="ability-pill ${m==='manual'?'manual':m==='info'?'info':''}" data-ability="${esc(a.slug)}" title="${esc(Presentation.text(a.description))}">${img(a.image)}${esc(a.name)} ${m==='manual'?'· !':m==='auto'?'· ✓':''}</button>`;}
function combatControls(s,i){const actions=E.actionList(DB,s);return field('Действие','action',s.action||'',i,{full:true,options:[['','Обычная атака'],...actions.map(a=>[a.id,a.name])]})+'<div class="two full">'+field('Дистанция по формуле игры, 0 = не задана','combat.distance',s.combat?.distance||0,i,{max:30})+field('Пройдено гексов перед ударом','combat.pathLength',s.combat?.pathLength||0,i,{max:100})+'</div>'+(s.action?'<p class="tagline full">'+esc(actions.find(a=>a.id===s.action)?.description||'')+'<br>Рассчитана известная числовая часть по одной цели. Дополнительные компоненты и состояния, область действия и затраты концентрации — по описанию и журналу.</p>':'');}
function effectConditions(s,i){return '<details class="effect-conditions"><summary>История боя и заряды</summary><div class="two">'+[['energy','Концентрация, ед.',1000],['energyLevel','Уровень концентрации',3],['buffsReceived','Получено усилений',100],['alliedDeaths','Погибло дружественных отрядов',100],['roundsElapsed','Прошло раундов',100],['hitsTaken','Получено ударов',100],['attacksMade','Совершено атак',100],['countersUsed','Потрачено контратак в раунде',999]].map(([k,l,max])=>field(l,'combat.'+k,s.combat?.[k]||0,i,{max})).join('')+'</div></details>';}
function stanceControls(s,i){
 if(!s.skills['skill-faction-dungeon']||getHero(s).faction!=='dungeon')return '';
 return '<div class="stance-controls">'+field('Стойка Триумвирата','combat.stance',s.combat?.stance||'',i,{options:[['','Без стойки'],['attack','Атака'],['defence','Защита'],['spellPower','Сила магии']]})+'</div>';
}
function combatLaws(s){
 const faction=getHero(s).faction;
 return (DB.laws||[]).filter(l=>l.faction_id===faction&&l.line_index!=null&&l.levels.some(row=>row.bonuses.some(b=>{
  if(['unitStat','unitBoolStat','battleSubskillBonus','heroStatBattle'].includes(b.type))return true;
  return ['heroStat','heroStatMap'].includes(b.type)&&!['enableEnemyHeroInfo','enableSquadCounts','enableDisguise','sideExpPerBonus','expPerBonus','viewRadius','diplomacyEfficiencyPerBonus','necromancyPerBonus','energyValuesSet'].includes(b.parameters?.[0]);
 })));
}
function lawTiles(s,i,laws){
 return '<div class="law-grid">'+laws.map(l=>{
  const n=Number(s.laws?.[l.law_id]||0);
  const label=esc(l.english_name)+' · '+n+'/'+l.levels.length;
  const dots=l.levels.map(row=>'<i class="'+(row.level<=n?'lit':'')+'"></i>').join('');
  return '<button class="law-tile" type="button" data-law-id="'+esc(l.law_id)+'" data-law-side="'+i+'" aria-label="'+label+'" aria-pressed="'+(n>0)+'">'+img(l.image,'','')+'<span aria-hidden="true">'+dots+'</span></button>';
 }).join('')+'</div>';
}
function lawsControls(s,i,build=false){
 const laws=combatLaws(s);
 if(!laws.length)return '';
 const count=laws.filter(l=>s.laws?.[l.law_id]>0).length;
 const heading='Фракционные законы';
 const body=lawTiles(s,i,laws)+'';
 return build?'<section class="law-panel"><h3>'+heading+'</h3>'+body+'</section>':'<details class="card-details"><summary>'+heading+' <span>'+count+' / '+laws.length+'</span></summary><div class="inside">'+body+'</div></details>';
}
function changeLaw(d,delta){
 const s=(activeTab==='battle'?calculationSides():state.sides)[Number(d.lawSide)];
 if(!s)return;
 const law=combatLaws(s).find(l=>l.law_id===d.lawId);
 if(!law)return;
 s.laws??={};
 const before=Number(s.laws[d.lawId]||0),next=E.clamp(before+delta,0,law.levels.length);
 if(next===before)return;
 if(next)s.laws[d.lawId]=next;else delete s.laws[d.lawId];
 render();
 const tile=document.querySelector('[data-law-side="'+d.lawSide+'"][data-law-id="'+d.lawId+'"]');
 if(tile?.getBoundingClientRect)showLaw(tile);
}
function showLaw(button){hideHeroFeature();
 const law=DB.laws.find(l=>l.law_id===button.dataset.lawId),tip=$('#hero-feature-tooltip');
 if(!law||!tip)return;
 const sides=activeTab==='battle'?calculationSides():state.sides,i=Number(button.dataset.lawSide),s=sides[i];
 const n=Number(s.laws?.[law.law_id]||0);
 const source=E.effectSources(DB,{...s,laws:{[law.law_id]:n||1}},sides[1-i]).find(x=>x.id.endsWith(':law:'+law.law_id));
 const advisory=source&&['info','unsupported'].includes(source.status)&&law.law_id!=='fraction_law_nature_25'?'<p class="law-advice">Справочно · эффект вне расчёта удара</p>':'';
 tip.innerHTML='<strong>'+esc(law.english_name)+' · '+n+'/'+law.levels.length+'</strong>'+law.levels.map(row=>'<p class="law-description '+(row.level===n?'current':'')+'"><b>'+row.level+'</b><span>'+effectMarkup(row.english_description).replace(/\s+damage(?=\s+к\s)/g,'')+'</span></p>').join('')+advisory+'';
 tip.hidden=false;
 const rect=button.getBoundingClientRect(),width=tip.offsetWidth;
 tip.style.left=(rect.right+width+16<window.innerWidth?rect.right+9:Math.max(8,rect.left-width-9))+'px';
 tip.style.top=Math.max(8,Math.min(window.innerHeight-tip.offsetHeight-8,rect.top))+'px';
}
function artifactLevelControl(a,s,i){const data=DB.mechanics.artifacts[a.slug];if(data?.is_upgradeable&&data.max_level<=2){
 const current=Number(s.artifactLevels?.[a.slug]||1);
 return '<div class="choice-buttons artifact-grades" role="group" aria-label="Уровень предмета">'+Array.from({length:data.max_level},(_,index)=>'<button data-grade="'+(index+1)+'" data-item="'+a.slug+'" data-side="'+i+'" aria-pressed="'+(current===index+1)+'">'+(index+1)+'</button>').join('')+'</div>';
}return data?.is_upgradeable?'<div class="artifact-level">'+field('Уровень предмета','artifactLevels.'+a.slug,s.artifactLevels?.[a.slug]||1,i,{min:1,max:data.max_level||1})+'</div>':'<small class="artifact-level-label">Без улучшений</small>';}
function effectReport(r){const kinds={creature:'Существо',artifact:'Артефакт',set:'Комплект',law:'Закон',faction:'Фракция',skill:'Навык',context:'Условие',hero:'Герой',specialization:'Специализация',talent:'Талант',subclass:'Подкласс'},rows=r.effects||[],number=value=>(value>0?'+':'')+fmt(value,1);const table=items=>'<div class="journal-table-wrap"><table class="journal-table"><thead><tr><th>Источник</th><th>Что изменилось</th><th>'+(r.kind==='hero'?'Действие':'Вклад в урон*')+'</th></tr></thead><tbody>'+items.map(x=>'<tr><td><div class="journal-source">'+(x.image?img(x.image):'<span class="journal-symbol">'+uiIcon(({artifact:'artifacts',set:'neutral',law:'codex',talent:'space',subclass:'build'})[x.kind]||'space')+'</span>')+'<span><strong>'+esc(x.name)+'</strong><small>'+esc(kinds[x.kind]||'Эффект')+' · '+(x.side?'противник':'ваш герой')+'</small></span></div></td><td><details><summary>'+effectMarkup(x.details.filter(t=>!t.startsWith('Дополнительное')).slice(0,1).join(''))+'</summary>'+x.details.slice(1).map(t=>'<p>'+effectMarkup(t)+'</p>').join('')+(x.description?'<p>'+esc(Presentation.computed(x.description))+'</p>':'')+'</details></td><td><strong class="'+(x.delta>0?'effect-positive':x.delta<0?'effect-negative':'')+'">'+(r.kind==='hero'?esc(Presentation.computed(x.metric||'—')):number(x.delta||0))+'</strong>'+(r.kind!=='hero'&&x.withoutLow!=null?'<small title="Урон без этого источника">Без: '+fmt(x.withoutLow)+'–'+fmt(x.withoutHigh)+'</small>':'')+'</td></tr>').join('')+'</tbody></table></div>';const section=(label,items,open)=>items.length?'<details class="journal-section" '+(open?'open':'')+'><summary>'+label+' <b>'+items.length+'</b></summary>'+table(items)+'</details>':'';return '<div class="effect-summary"><strong>Проверено '+rows.length+' источников</strong><span>Урон '+fmt(r.low)+(r.low!==r.high?'–'+fmt(r.high):'')+'</span></div>'+section('Изменили этот удар',rows.filter(x=>x.status==='applied'&&(r.kind==='hero'||Math.abs(x.delta||0)>.01)),true)+section('Учтены, без изменения этого урона',rows.filter(x=>x.status==='applied'&&r.kind!=='hero'&&Math.abs(x.delta||0)<=.01),false)+section('Условия не выполнены',rows.filter(x=>x.status==='inactive'),false)+section('Требуют отдельной механики',rows.filter(x=>x.status==='unsupported'||x.pending?.length),false)+section('Последующие эффекты и справка',rows.filter(x=>x.status==='info'),false);}

function activeEffectsControls(s,i){const unit=getUnit(s);return '<div class="active-effects">'+unit.abilities.filter(a=>E.activeBuffs[a.slug]).map(a=>check('Уже действует: '+esc(a.name),'active.'+a.slug,s.active?.[a.slug],i)).join('')+(s.skills['skill-faction-humans']?check('Дар ярости уже получен отрядом','combat.wrathGrace',s.combat?.wrathGrace,i):'')+'</div>';}
function supportsControls(s,i){return '<details class="card-details"><summary>Союзники и ауры <span>До 6 отрядов</span></summary><div class="inside"><p class="tagline">Добавьте другие типы существ в армии. Учитываются поддерживаемые ауры и фракции для ассимиляции. Галочка соседства означает, что союзник стоит рядом с выбранным отрядом. Для аур противника используется заданная дистанция между основными отрядами (1 — соседние).</p><div class="support-list">'+Array.from({length:6},(_,n)=>{const entry=s.supports?.[n]||{};return '<div class="support-row">'+field('Союзник '+(n+1),'supports.'+n+'.unit',entry.unit||'',i,{options:[['','Пустой слот'],...DB.units.map(u=>[u.slug,u.name+' · '+factions[u.faction].name])]})+check('Рядом','supports.'+n+'.adjacent',entry.adjacent,i)+'</div>';}).join('')+'</div></div></details>';}
function sequenceHTML(a){return (a.deferredHigh?'<div class="result-line"><span>Отложено на следующий раунд</span><b>'+fmt(a.deferredLow)+'–'+fmt(a.deferredHigh)+'</b></div>':'')+(a.strikes>1||a.parry?'<div class="sequence-summary"><h3>Вся последовательность</h3>'+(a.parry?'<p class="tagline">Парирование срабатывает раньше удара. Верхний прогноз и журнал показывают силу удара до потерь от парирования.</p><div class="result-line"><span>Первый удар после парирования</span><b>'+fmt(a.firstActualLow)+'–'+fmt(a.firstActualHigh)+'</b></div>':'')+'<div class="result-line"><span>Урон '+a.strikes+' ударов с учётом потерь</span><b class="effect-positive">'+fmt(a.sequenceLow)+'–'+fmt(a.sequenceHigh)+'</b></div><div class="result-line"><span>Урон ответов</span><b class="effect-negative">'+fmt(a.sequenceRetaliationLow)+'–'+fmt(a.sequenceRetaliationHigh)+'</b></div></div>':'');}


function battleLevel(side){return battleLevels.get(side)??side.level;}
function battleSides(){
 return E.battleLoadouts(calculationSides().map(side=>{
  if(!battleLevels.has(side))return side;
  return {...side,level:battleLevel(side),stats:currentStats(side),projectGrowth:false};
 }),state.context);
}
function battleReport(){const [a,d]=battleSides();return a.combat?.actor==='hero'?E.heroStrike(DB,a,d,state.context):E.exchange(DB,a,d,state.context);}
function artifactsControl(){return '<label class="build-link battle-artifacts" title="Влияет только на бой: отключает предметы, комплекты и выданные ими перки у обоих героев. Экипировка в билде сохраняется."><input type="checkbox" data-battle-artifacts="true" '+(state.context.includeArtifacts!==false?'checked':'')+'>Артефакты героев</label>';}
function combatHeroStats(side,i){const h=E.heroStats(DB,battleSides()[i],battleSides()[1-i]);return '<div class="combat-hero-stats">'+[['attack','Атака'],['defence','Защита'],['spellPower','Магия'],['intelligence','Знания']].map(([key,label])=>'<label>'+img(statIcon(key),'',label)+'<span>'+label+'</span><input type="number" step="1" min="0" max="10000" value="'+currentStats(side)[key]+'" data-side="'+i+'" data-field="stats.'+key+'" aria-label="'+label+' героя '+(i?'противника':'вашего отряда')+'"><output id="battle-total-'+i+'-'+key+'" title="Итоговые характеристики с учётом включённых эффектов">'+fmt(h[key],2)+'</output></label>').join('')+'</div>';}
function heroAttackControls(side,i){const sides=battleSides(),lucky=1.5+(E.heroStats(DB,sides[i],sides[1-i]).crit||0),rank=side.skills?.['skill-battle-artistry']||0;return '<section class="hero-attack-controls"><div class="hero-attack-caption">'+img(DB.skills.find(k=>k.slug==='skill-battle-artistry').image)+'<div><strong>Удар героя</strong><small>Уровень меняет множитель только в бою</small></div></div><div class="strike-mode">'+field('Режим удара','combat.heroLucky',side.combat?.heroLucky||'normal',i,{options:[['normal','Обычный ×1'],['lucky','Удачный ×'+fmt(lucky,1)],['unlucky','Неудачный ×0,5']]})+'</div><div class="hero-skill-indicator">Ратное дело: <strong>'+ranks[rank]+'</strong><button class="quiet" data-edit-build="'+i+'">Билд ↗</button></div></section>';}
function killBreakdown(r){
 if(r.kind!=='hero'||r.potential)return '';
 const row=(id,label,kills,hp)=>'<div class="loss-row"><span>'+label+'</span><b data-kills="'+id+'">'+fmt(kills)+'</b><span>'+fmt(hp)+'</span></div>';
 return '<section class="kill-breakdown"><div class="loss-row loss-head"><span>Источник</span><span>Погибло</span><span>Потеря HP</span></div>'+
  row('strike','Удар героя',r.strikeKills,r.low-r.extraDamage-r.executionDamage)+
  (r.artifactAvailable?row('excalibur','Экскалибур',r.artifactKills,r.extraDamage):'')+
  (r.executionAvailable?row('execution','Казнь',r.executionKills,r.executionDamage)+
   '<div class="execution-limit"><span>В начале боя</span> <b>'+fmt(r.initialCount)+'</b> · <span>Порог Казни</span> ≤ <b>'+fmt(r.executionThreshold)+'</b></div>':'')+'</section>';
}
function heroResultHTML(r){return '<div class="panel-heading">УДАР ГЕРОЯ <span class="tag">'+(r.plannedStrikes===2?'Комплект ×2':'Одна цель')+'</span></div><div class="forecast-body"><div class="forecast-top"><div><small>Урон удара до ограничения по HP</small><div class="damage-range">'+fmt(r.potentialDamage)+'</div></div>'+(r.stanceDamage?'<strong class="stance-gain">+'+fmt(r.stanceDamage)+' от стойки</strong>':r.stanceActive&&!r.scalesWithStats?'<small class="stance-note">Для усиления удара нужен «Защитник Джадама»</small>':'')+'</div><div class="hero-damage-comparison"><div><span>Потеря здоровья отряда</span><strong data-applied-damage>'+fmt(r.low)+'</strong></div><div><span>Здоровье отряда</span><strong>'+fmt(r.d.totalHp)+'</strong></div></div><div class="forecast-loss"><span>Потери противника</span><strong>'+fmt(r.killedMin)+' <small>из '+fmt(r.d.count)+'</small></strong><div class="result-progress"><div style="width:'+Math.min(100,r.low/(r.d.totalHp||1)*100)+'%"></div></div></div>'+killBreakdown(r)+'<div class="hero-formula-cards">'+r.steps.slice(0,3).map(step=>'<div><small>'+step.label+'</small><strong>'+(step.label==='Рост по уровню'?'×':'')+fmt(step.value,3)+'</strong></div>').join('')+'</div><div class="hero-effect-list">'+r.effects.filter(x=>x.status==='applied'&&x.id!=='hero:base'&&!x.id.startsWith('hero:attributes:')).map(x=>'<div><span>'+esc(x.name)+'</span><strong>'+effectMarkup(x.metric)+'</strong></div>').join('')+'</div><div class="hero-use-summary"><span>Контратака</span><strong>Нет</strong></div>'+(r.manaRestored?'<div class="hero-use-summary"><span>Восстановление маны</span><strong>+'+r.manaRestored+'</strong></div>':'')+(r.notes.length?'<details class="forecast-details"><summary>Последующие эффекты и условия · '+r.notes.length+'</summary>'+r.notes.map(n=>'<p class="hero-rule-note">'+esc(n)+'</p>').join('')+'</details>':'')+'<button class="secondary journal-button" data-open-journal="true">Подробный журнал расчёта ↗</button></div>';}

function conditionalPerkControls(side,i){
 const ids=E.activePerkIds(DB,E.buildLoadout(side));
 return (ids.has('leadership_4')?check('Вне своей территории','combat.notAllied',side.combat?.notAllied,i):'')+
  (ids.has('tactics_1')?field('Соседние отряды противника','combat.adjacentEnemies',side.combat?.adjacentEnemies||0,i,{max:6}):'');
}
function closeConditions(origin){
 const panel=origin?.closest?.('.battle-options[open]')||document.querySelector('.battle-options[open]');
 if(panel){panel.open=false;panel.querySelector('summary').focus();}
}
function battleCard(i){const s=calculationSides()[i],u=getUnit(s),actions=E.actionList(DB,s),isHero=s.combat?.actor==='hero';return '<section class="panel combatant" data-team="'+i+'" aria-label="'+(i?'Противник':'Ваш отряд')+'"><div class="panel-heading">'+(i?'ОТРЯД ПРОТИВНИКА':'ВАШ ОТРЯД')+'</div><div class="combatant-scroll">'+field('Кто атакует','combat.actor',isHero?'hero':'unit',i,{options:[['unit','Существо'],['hero','Герой']]})+heroRow(s,i)+combatHeroStats(s,i)+'<div class="combat-unit"><button class="compact-unit-pick" data-pick="units" data-side="'+i+'">'+img(u.image,'',u.name)+'<strong>'+esc(u.name).replace(/[-‑–]/g,'-<wbr>')+'</strong><small>Тир '+u.tier+' · '+factions[u.faction].name+'</small></button><div id="unit-stats-'+i+'">'+unitStatsColumn(battleSides()[i],battleSides()[1-i])+'</div></div><div class="combat-mode"><div class="combat-main-fields">'+field('Количество','count',s.count,i,{max:10000000})+field('Уровень в бою','level',battleLevel(s),i,{min:1,max:50})+(isHero?'':field('Тип атаки','attackMode',s.attackMode,i,{full:true,options:[['melee','Ближний бой'],['ranged','Выстрел'],['reach','На расстоянии']]})+field('Действие','action',s.action||'',i,{full:true,options:[['','Обычная атака'],...actions.map(a=>[a.id,a.name])]}))+'</div>'+(isHero?heroAttackControls(s,i):'')+stanceControls(s,i)+'</div><details class="battle-options"><summary>Настройки боя</summary><div class="battle-settings"><header><button class="quiet" data-clear-conditions="'+i+'">'+trUI('Сбросить условия','Reset conditions')+'</button><button class="icon-btn" data-close-conditions="'+i+'" aria-label="'+trUI('Закрыть','Close')+'">'+uiIcon('close')+'</button></header><details class="card-details"><summary>Способности <span>'+u.abilities.length+'</span></summary><div class="inside"><div class="ability-pills">'+u.abilities.map(abilityPill).join('')+'</div>'+activeEffectsControls(s,i)+(u.powers.includes('soul-assimilator')?check('Нечистое поклонение активно','active.adoration',s.active?.adoration,i):'')+(u.powers.includes('hivemind-nest-protector')?field('Других уникальных существ Роя','hiveAllies',s.hiveAllies||0,i,{max:6}):'')+effectConditions(s,i)+'</div></details><details class="card-details"><summary>Условия и поправки</summary><div class="inside"><div class="two">'+(isHero?field('Зарядов потрачено до удара','combat.focusSpent',s.combat?.focusSpent||0,i,{max:100}):'')+field('Дистанция','combat.distance',s.combat?.distance||0,i,{max:30})+field('Пройдено гексов','combat.pathLength',s.combat?.pathLength||0,i,{max:100})+field('Бонус удачи','luck',s.luck||0,i,{min:-20,max:20})+field('Бонус БД','morale',s.morale||0,i,{min:-20,max:20})+field('Доп. урон, %','damageBonus',s.damageBonus||0,i,{min:-100,max:1000})+field('Снижение урона, %','reduction',s.reduction||0,i,{max:100})+startingCountField(s,i)+field('HP верхнего, 0 = полное','topHp',s.topHp||0,i,{max:100000})+field('Удачный удар','lucky',s.lucky,i,{options:[['auto','По шансу'],['yes','Удачный'],['no','Неудачный']]})+'</div>'+check('Призванный отряд','combat.summoned',s.combat?.summoned,i)+check('Родная земля','nativeTerrain',s.nativeTerrain,i)+conditionalPerkControls(s,i)+check('Защита','defending',s.defending,i)+check('Прежний штраф дистанции ×0,5','distancePenalty',s.distancePenalty,i)+check('Штраф ближней атаки ×0,5','meleePenalty',s.meleePenalty,i)+check('Защита от гибели потрачена','combat.protectionSpent',s.combat?.protectionSpent,i)+check('Учитывать специализацию','specialization',s.specialization,i)+check('Гипотетическая прокачка','projectGrowth',s.projectGrowth,i)+'</div></details>'+lawsControls(s,i)+supportsControls(s,i)+'</div></details></div></section>';}

function counterLoss(a){
 const killed=dmg=>E.losses(a.a.totalHp,a.a.hp,a.a.count,dmg).killed;
 const lo=killed(a.retaliationLow||0),hi=killed(a.retaliationHigh||0);
 return 'Погибнет в вашем отряде — '+fmt(lo)+(hi!==lo?'–'+fmt(hi):'')+' из '+fmt(a.a.count);
}
function resultHTML(){const report=battleReport();if(report.kind==='hero')return heroResultHTML(report);const a=report,b=battleSides()[1].combat?.actor==='hero'?E.heroStrike(DB,battleSides()[1],battleSides()[0],state.context):E.hit(DB,battleSides()[1],battleSides()[0],state.context),effects=(a.effects||[]).filter(s=>s.status==='applied'&&Math.abs(s.delta||0)>.01).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta));return '<div class="panel-heading">ПРОГНОЗ АТАКИ <span class="tag">Первый удар</span></div><div class="forecast-body"><div class="forecast-top"><div><small>Урон по цели</small><div class="damage-range">'+rangeText(a.low,a.high)+'</div></div><span class="coefficient '+(a.multiplier<1?'negative':'positive')+'" title="Коэффициент атаки и защиты">×'+fmt(a.multiplier,3)+'</span></div><div class="forecast-loss"><span>Потери противника</span><strong>'+rangeText(a.killedMin,a.killedMax)+' <small>из '+fmt(a.d.count)+'</small></strong><div class="result-progress"><div style="width:'+Math.min(100,a.avg/(a.d.totalHp||1)*100)+'%"></div></div></div><div class="forecast-metrics"><div><small>Средний урон</small><strong>'+fmt(a.avg,1)+'</strong></div><div><small>С шансом удачи</small><strong>'+fmt(a.expected,1)+'</strong></div><div><small>Удача'+(a.a.luck<0?' · неудача':'')+'</small><strong>'+percent(a.luckChance,1)+'</strong></div><div><small>Боевой дух'+(a.a.morale<0?' · пропуск':'')+'</small><strong>'+percent(a.moraleChance,1)+'</strong></div></div><section class="forecast-counter"><h3>Контратака выживших</h3><b>'+ (a.noRetaliation?'Нет ответа':rangeText(a.retaliationLow,a.retaliationHigh))+'</b><small>'+(counterLoss(a))+'</small></section>'+sequenceHTML(a)+'<div class="forecast-effect-preview">'+effects.slice(0,3).map(s=>'<div><span>'+esc(s.name)+'</span><b class="'+(s.delta>0?'effect-positive':'effect-negative')+'">'+(s.delta>0?'+':'')+fmt(s.delta,1)+'</b></div>').join('')+'</div><details class="forecast-details"><summary>Встречная атака и здоровье</summary><div class="result-line"><span>Противник атакует первым</span><b class="effect-negative">'+rangeText(b.low,b.high)+'</b></div><div class="result-line"><span>HP вашего / противника</span><b>'+fmt(a.a.totalHp)+' / '+fmt(a.d.totalHp)+'</b></div></details><button class="secondary journal-button" data-open-journal="true">Подробный журнал расчёта ↗</button></div>';}

function logHTML(report=null){const r=report||battleReport(),steps=r.kind==='hero'?r.steps:r.components.map(c=>({label:c.type,value:c.low===c.high?c.low:fmt(c.low)+'–'+fmt(c.high),expression:fmt(c.baseLow,2)+(c.baseLow!==c.baseHigh?'–'+fmt(c.baseHigh,2):'')+' × '+fmt(c.factor,4)}));return '<div class="compact-journal"><div class="journal-overview"><div><small>Кто атакует</small><strong>'+(r.kind==='hero'?'Герой':'Существо')+'</strong></div><div><small>Артефакты и комплекты</small><strong>'+(r.potential||state.context.includeArtifacts!==false?'Включены':'Выключены')+'</strong></div><div><small>'+(r.potential?'Режим':'Потери цели')+'</small><strong>'+(r.potential?'Без ограничений цели':r.killedMin+(r.killedMin!==r.killedMax?'–'+r.killedMax:'')+' из '+r.d.count)+'</strong></div></div>'+killBreakdown(r)+'<div class="journal-pipeline" title="На экране числа округлены до 0,1. Промежуточный расчёт выполняется с полной точностью.">'+steps.map((step,i)=>'<div><small>'+(i+1)+'. '+esc(step.label)+'</small><strong>'+esc(typeof step.value==='number'?fmt(step.value,3):step.value)+'</strong><span>'+esc(Presentation.computed(step.expression))+'</span></div>').join('')+'</div>'+effectReport(r)+(r.kind==='hero'?(r.notes||[]).map(n=>'<p class="journal-note">'+esc(n)+'</p>').join(''):'<p class="journal-note">* Вклад — разница среднего урона с источником и без него. Вклады не складываются: эффекты взаимодействуют.</p>')+'<details class="journal-section"><summary>Техническая расшифровка</summary><ol>'+r.logs.map(l=>'<li>'+effectMarkup(l)+'</li>').join('')+'</ol></details></div>';}

function renderBattle(){return '<section class="battle-viewport">'+screenBar('Боевой калькулятор','<button class="quiet swap-button" id="swap">' +uiIcon('swap')+' Поменять стороны</button>',artifactsControl())+'<div class="battle-layout">'+battleCard(0)+battleCard(1)+'<aside class="panel results" id="results" aria-live="polite">'+resultHTML()+'</aside></div></section><section id="calculation-log" hidden>'+logHTML()+'</section>';}

function updateResults(){const before=rememberValues();if(activeTab==='battle'){Presentation.patch($('#results'),resultHTML());Presentation.patch($('#calculation-log'),logHTML());for(let i=0;i<2;i++){Presentation.patch($('#unit-stats-'+i),unitStatsColumn(battleSides()[i],battleSides()[1-i]));const h=E.heroStats(DB,battleSides()[i],battleSides()[1-i]);for(const k of ['attack','defence','spellPower','intelligence'])$('#battle-total-'+i+'-'+k).textContent=fmt(h[k],2);}}markChanges(before);persist();}

function bookKey(id){return id.replace(/-special$/,'')}
function spellLevels(s){
 const texts=window.spellTexts[bookKey(s.slug)];
 if(s.slug.endsWith('-special'))return s.levels.map(row=>row.text);
 if(texts&&String(DB.meta.build)==='27416097')return texts;
 const levels=s.levels.map(row=>row.text);
 if(levels.length>1)return levels;
 const fragments=levels[0]?.split(/Уровень [1-4] /).slice(1);
 return fragments?.length?fragments:[s.shortEffect];
}
function spellCopy(s,n){
 const english=locale.spell(s.slug,n);
 if(english)return english;
 const texts=spellLevels(s);
 return (texts[n-1]||texts[0]||s.shortEffect).replace(/\]\s*%/g,']').replace('от его максимального здоровья','от максимального здоровья одного существа');
}
function magicResult(level=state.magic.level){
 const [side,target]=[calculationSides()[plannerSide],calculationSides()[1-plannerSide]],m=state.magic;
 // When unlinked, calculationSides supplies a separate pair of heroes.
 const caster=side;
 const power=state.linkBuild!==false&&!m.manualPower?E.heroStats(DB,side,target).spellPower:m.power;
 const hero=caster&&getHero(caster),base=bookKey(m.spell);
 const mastered=hero?.specKind==='spell'&&caster.specialization!==false&&hero.spells.some(x=>x.slug===base)&&DB.spells.some(x=>x.slug===base+'-special');
 const result=E.spell(DB,mastered?base+'-special':m.spell,level,power,{side:caster,target,heroLevel:side.level,bonus:m.bonus,resistance:m.resistance,uses:m.uses||1});
 result.power=power;result.mastered=mastered;return result;
}
function castInfo(side,result){
 if(result.blockedBy||!(result.mana>0)||state.linkBuild===false)return '';
 const mana=resourceStats(side).mana;
 return '<span class="available-casts">'+trUI('Применений','Casts')+' <b>'+Math.floor(mana/result.mana)+'</b> '+trUI('при','with')+' '+fmt(mana)+trUI(' маны',' mana')+'</span>';
}
function renderMagicDetail(){
 const m=state.magic,r=magicResult(),s=r.data,side=calculationSides()[plannerSide],target=calculationSides()[1-plannerSide],linked=state.linkBuild!==false;
 const texts=spellLevels(s),levels=texts.map((_,i)=>i+1),effective=Math.min(levels.length,r.level||m.level),base=DB.spells.find(x=>x.slug===bookKey(s.slug)),special=DB.spells.find(x=>x.slug===base.slug+'-special');
 const fieldNumber=(key,label,value,min=0,max=10000)=>'<label class="field"><span>'+label+'</span><input type="number" data-magic="'+key+'" value="'+value+'" min="'+min+'" max="'+max+'" step="1"></label>';
 const types={'day-7-magic-inner-light':'Сокращение, раундов','primal-3-magic-wean':'Сокращение, раундов','day-14-magic-vengeance':'Урон в ответ','night-4-magic-despair':'Чистый урон за ход','primal-9-magic-earths-rage':'Урон по существам','primal-7-magic-wall-of-flame':'Урон за горящий гекс'};
 const duration=r.values?.find(t=>t.key==='duration');
 const label=types[base.slug]||(r.isDamage?'Урон по цели':r.effectType==='duration'||r.values?.[0]?.key==='duration'?'Длительность, раундов':r.effectType==='healing'?'Восстановление здоровья':'Эффект');
 const results=levels.map(n=>n===m.level?r:magicResult(n));
 const selection=levels.length>1?'<div class="field spell-rank-field"><span>Уровень заклинания</span><div class="choice-buttons spell-level-buttons" role="group" aria-label="Уровень заклинания">'+levels.map(n=>'<button type="button" data-magic-level="'+n+'" aria-pressed="'+(m.level===n)+'" title="Расход маны · '+fmt(results[n-1].mana)+'">'+n+'</button>').join('')+'</div></div>':'';
 const variant=r.mastered?'<small class="effect-positive">'+esc(locale.translate(getHero(side).specName))+' · '+esc(locale.translate(s.name))+'</small>':special?'<label class="check"><input type="checkbox" data-variant="true" '+(special===s?'checked':'')+'>Искусный эффект</label>':'';
 const info=linked&&m.manualPower?'<button class="quiet" data-restore-power="true">Вернуть СМ героя</button>':linked?'<small>Из билда · можно изменить для расчёта</small>':'';
 const manaPrice=result=>'<b class="mana-price">'+fmt(result.blockedBy?0:result.mana)+(locale.en?' mana':' маны')+'</b>';
 const summary='<div class="spell-showcase">'+img(s.image,'',base.name)+'<div><div class="eyebrow">'+schools[s.school]+' · Тир '+s.tier+' · Уровень '+effective+(effective!==m.level?' с бонусами':'')+' '+manaPrice(r)+' '+castInfo(side,r)+'</div><h2>'+esc(base.name)+'</h2><p>'+effectMarkup(spellCopy(s,effective))+'</p></div><button class="icon-btn" data-detail-type="spells" data-detail-id="'+s.slug+'" title="Все уровни">' +uiIcon('info')+'</button></div>';
 if(r.blockedBy){
  const explanation=esc(locale.translate(r.blockedBy.name))+' · '+esc(locale.translate(r.blockedBy.specName));
  const zero=r.isDamage?'<div class="eyebrow">'+label+'</div><strong>0</strong><div class="result-line spell-casualties"><span>Погибнет существ</span><b>0 / '+fmt(target.count)+'</b></div>':'';
  const notice='<div class="spell-result blocked-school"><b class="effect-negative">'+(locale.en?'School blocked':'Школа заблокирована')+'</b><p>'+explanation+'</p>'+zero+'<div class="result-line"><span>'+(locale.en?'Mana spent':'Расход маны')+'</span><b>0</b></div></div>';
  return '<div class="content-card magic-detail-card">'+summary+notice+'</div>';
 }
 const controls='<div class="spell-controls">'+selection+variant+fieldNumber('heroLevel','Уровень героя',side.level,1,50)+'<div>'+fieldNumber('power','Сила магии героя',Math.round(r.power*10)/10)+info+'</div>'+(r.isDamage?fieldNumber('resistance','Сопротивление цели, %',m.resistance,0,100)+fieldNumber('bonus','Усиление, %',m.bonus,-100,1000):'')+
 (r.repeated?fieldNumber('uses','Применение по той же цели',m.uses||1,1,100)+'<small>Метка действует один раунд. После её исчезновения начните с 1.</small>':s.slug==='night-14-magic-nairas-kiss'?fieldNumber('uses','Действий отмеченной цели',m.uses||1,1,100):'')+
 (r.executionAvailable?startingCountField(target,1-plannerSide,true):'')+'</div>';
 const row=(name,val)=>'<div class="result-line"><span>'+name+'</span><b>'+val+'</b></div>';
 const prior=results[m.level-2],delta=prior&&prior.result!=null&&r.result!=null?r.result-prior.result:0;
 const change=prior&&!r.blockedBy&&(delta||prior.mana!==r.mana)?'<div class="spell-delta">'+trUI('К уровню ','vs level ')+(m.level-1)+' · '+(delta?'<b class="'+(delta>0?'effect-positive':'effect-negative')+'">'+(delta>0?'+':'')+fmt(delta)+'</b> ':'')+(prior.mana!==r.mana?'<span>'+trUI('Мана ','Mana ')+fmt(prior.mana)+' → '+fmt(r.mana)+'</span>':'')+'</div>':'';
 const result='<div class="spell-result"><div class="eyebrow">'+label+'</div>'+(r.result==null?'<p>Эффект описан в карточке заклинания.</p>':'<strong>'+fmt(r.result)+'</strong>')+change+
 (r.isDamage?'<small>'+(r.pure?'Чистый урон':r.immune?'Цель невосприимчива к магии':'С учётом усилений и сопротивления')+'</small><div class="result-line spell-casualties"><span>Погибнет существ</span><b>'+(r.killed==null?'—':fmt(r.killed))+' / '+fmt(target.count)+'</b></div>':'')+
 (r.schoolBonus?row((locale.en?'School bonus':'Бонус школы')+' · '+esc(locale.translate(getHero(side).specName)),'+'+r.schoolBonus):'')+
 (r.extraPower?row(locale.en?'Spell Power for this spell':'Сила магии для заклинания',fmt(r.power+r.extraPower)+' (+'+r.extraPower+')'):'')+
 (duration?.value!=null&&r.effectType!=='duration'?row('Длительность, раундов',fmt(duration.value)):'')+(base.slug==='primal-9-magic-earths-rage'&&r.values[1]?.value!=null?row('Урон по сооружениям',fmt(r.values[1].value)):'')+(r.isDamage&&r.base!=null?row('Базовый урон',fmt(r.base)):'')+
 (r.isDamage?'<div class="spell-target">'+img(getUnit(target).image)+'<span><small>Цель из боя</small><strong>'+esc(getUnit(target).name)+'</strong></span></div>':'')+'</div>';
 const logs=r.logs?.length?'<details class="spell-breakdown"><summary>Как получился результат</summary><div class="spell-effects">'+r.logs.map(l=>'<p>'+effectMarkup(l)+'</p>').join('')+'</div></details>':'';
 const comparison=levels.length>1?'<details class="spell-levels"><summary>Сравнить уровни</summary><table class="data-table"><thead><tr><th>Уровень</th><th>Эффект</th><th>'+label+'</th></tr></thead><tbody>'+levels.map(n=>{
  const rr=results[n-1],applied=rr.level||n;
  return '<tr class="'+(n===m.level?'highlight':'')+'"><td>'+n+(applied!==n?' → '+applied:'')+' '+manaPrice(rr)+'</td><td>'+effectMarkup(spellCopy(s,applied))+'</td><td>'+(rr.result==null?'—':fmt(rr.result))+'</td></tr>';
 }).join('')+'</tbody></table></details>':'';
 return '<div class="content-card magic-detail-card">'+summary+'<div class="spell-calculator-grid">'+controls+result+'</div>'+logs+comparison+'</div>';
}
function selectSpell(id){
 const m=state.magic;if(bookKey(m.spell)!==bookKey(id))m.uses=1;m.spell=id;
 if(spellLevels(DB.spells.find(x=>x.slug===id)).length===1)m.level=1;
 render();
}
function editMagic(el,commit=false){
 const key=el.dataset.magic,m=state.magic,side=calculationSides()[plannerSide];
 if(el.value===''){if(commit)el.value=el.defaultValue;return;}
 let value=E.clamp(el.value,Number(el.min)||0,Number(el.max)||10000);
 if(['heroLevel','level','uses'].includes(key))value=Math.floor(value);
 if(commit)el.value=String(value);
 if(key==='heroLevel')E.setBuildLevel(side,value);
 else{m[key]=value;if(key==='power')m.manualPower=true;}
 Presentation.patch($('#magic-detail'),renderMagicDetail());persist();
}

let spellCategory='';
// Secondary filters describe effects without changing the combat model.
const spellEffects={
 'day-6-magic-cleansing-ray':['debuff'],
 'day-14-magic-vengeance':['buff','damage'],
 'night-4-magic-despair':['debuff','damage'],
 'night-14-magic-nairas-kiss':['debuff','damage'],
 'night-16-magic-shadow-army':['summon'],
 'primal-3-magic-wean':['debuff'],
 'primal-5-magic-crystal-crown':['utility'],
 'primal-9-magic-earths-rage':['damage'],
 'primal-7-magic-wall-of-flame':['utility','damage'],
 'space-2-magic-energy-explosion':['damage'],
 'space-5-magic-trap-jaws':['utility','damage'],
 'space-9-magic-impending-fate':['damage'],
 'space-11-magic-decimate':['damage'],
 'space-14-magic-doreaths-tide':['buff','debuff'],
 'space-15-magic-trap-snare':['utility','debuff']
};
function spellGroups(spell){
 if(spell.usedOnMap)return ['map'];
 return spellEffects[spell.slug]||[spell.category];
}
function schoolSpells(){
 return DB.spells.filter(spell=>!spell.slug.endsWith('-special')&&spell.school===magicSchool)
  .sort((a,b)=>a.tier-b.tier||locale.translate(a.name).localeCompare(locale.translate(b.name),locale.en?'en':'ru'));
}
function matchesSpell(spell){
 return (!spellCategory||spellGroups(spell).includes(spellCategory))&&
  (!magicSearch||locale.matches(magicSearch,spell.name,spell.shortEffect,locale.spell(spell.slug,1)));
}
function renderMagic(){
 const current=DB.spells.find(s=>s.slug===state.magic.spell);
 if(current&&spellLevels(current).length===1)state.magic.level=1;
 magicSchool=current?.school||'day';
 const list=schoolSpells();
const lockedSchool=id=>E.schoolBlocker(DB,calculationSides()[1-plannerSide],id);
const locked=lockedSchool(magicSchool);
const groups={'':['Все','All'],damage:['Урон','Damage'],buff:['Усиление','Buffs'],debuff:['Ослабление','Debuffs'],heal:['Лечение','Healing'],summon:['Призыв','Summons'],utility:['Тактика','Tactical'],map:['На карте','Adventure map']};
const available=new Set(list.flatMap(spellGroups));
if(!available.has(spellCategory))spellCategory='';
const visible=list.filter(matchesSpell);
const filters=Object.entries(groups).filter(([id])=>!id||available.has(id))
 .map(([id,label])=>'<button type="button" data-spell-group="'+id+'" aria-pressed="'+(spellCategory===id)+'">'+(id?uiIcon('group-'+id):'')+label[Number(locale.en)]+'</button>').join('');

return screenBar('Книга заклинаний',sideTabs(),buildArtifactsControl(state.sides[plannerSide],state.linkBuild===false))+'<div class="magic-layout"><section class="panel magic-library"><div class="magic-topline"><input type="search" id="magic-search" value="'+esc(magicSearch)+'" placeholder="'+(locale.en?'Search spells…':'Поиск заклинаний…')+'" aria-label="Поиск заклинания"></div><div class="school-tabs" role="group" aria-label="Школы магии">'+Object.entries(schools).map(([id,label])=>'<button data-magic-school="'+id+'" class="school-tab '+(lockedSchool(id)?'school-locked ':'')+(magicSchool===id?'active':'')+'" aria-pressed="'+(magicSchool===id)+'" title="'+label+(lockedSchool(id)?' · '+esc(locale.translate(lockedSchool(id).name)):'')+'">'+uiIcon(lockedSchool(id)?'locked':id)+'<span>'+({day:'День',night:'Ночь',primal:'Природа',space:'Аркана',neutral:'Общая'}[id])+'</span></button>').join('')+'</div><div id="magic-spell-select" role="group" aria-label="'+(locale.en?'Spell category':'Категория заклинаний')+'">'+filters+'</div><div class="spell-list">'+visible.map(s=>'<button class="spell-row '+(bookKey(state.magic.spell)===s.slug?'active':'')+'" data-spell="'+s.slug+'">'+img(s.image)+'<span><strong>'+esc(s.name)+'</strong><small>Тир '+s.tier+' · '+(locked?(locale.en?'Unavailable':'Недоступно'):[...new Set(spellLevels(s).map((_,i)=>E.spellMana(DB,s,i+1)))].join(' → ')+' маны')+'</small></span></button>').join('')+(!visible.length?'<div class="no-results">Заклинаний не найдено</div>':'')+'</div></section><section id="magic-detail">'+(visible.length?renderMagicDetail():'<div class="empty-state"><strong>'+trUI('Нет совпадений в этой школе','No matches in this school')+'</strong><button class="secondary" data-clear-spell-search="1">'+trUI('Очистить поиск и фильтр','Clear search and filter')+'</button></div>')+'</section></div>';}

function chanceRow(skill,side){return E.chances(DB,side).find(x=>x.skill.slug===skill.slug);}
function chanceBadge(skill,side){const r=chanceRow(skill,side);return r?.chancePercent==null?'Нет данных':'<span class="chance-label">Таблица · </span>'+percent(r.chancePercent)+(r.override?' ★':'');}

function perkTier(p,index){return p.tier||((index<3)?2:3);}
function perkButton(skill,p,index,side,compact=false){const tier=perkTier(p,index),selected=side.perks.includes(p.name),rank=side.skills[skill.slug]||0;return '<button class="perk-choice '+(selected?'selected ':'')+(rank<tier?'planned':'')+'" data-wheel-perk="'+esc(skill.slug)+'" data-perk-index="'+index+'" aria-pressed="'+selected+'" aria-description="'+esc(Presentation.text(p.description))+'"><span class="perk-picture">'+img(p.image||skill.image,'',p.name)+(selected?'<span class="perk-tick">✓</span>':'')+'</span><span class="perk-copy"><strong>'+esc(p.name)+(E.perkPartner(p.id,side)?' <b class="effect-positive">×2</b>':'')+'</strong><small>'+(compact?esc(Presentation.text(p.description)):ranks[tier]+(rank<tier?' · повысит навык':''))+'</small></span></button>';}
function choosePerk(skill,index){
 const side=state.sides[plannerSide],follow=perkSelection?.follow;
 if(!E.learnBuildPerk(DB,side,skill.slug,index)){
  openPerkPicker(skill.slug,2);
  return;
 }
 activeWheelSkill=skill.slug;perkSelection=follow?{slug:skill.slug,tier:3}:null;render();if(follow)focusPerks();else if(perkOrigin)returnPerkFocus();
}

function chanceDetail(slug){const skill=DB.skills.find(x=>x.slug===slug),side=state.sides[plannerSide],hero=getHero(side),current=chanceRow(skill,side);$('#detail-title').textContent=skill.name+' · таблица получения';$('#detail-body').innerHTML='<div class="chance-explainer"><div class="chance-number">'+chanceBadge(skill,side)+'</div><strong>Доля в таблице класса, не оценка полезности</strong><p>'+esc(hero.name)+' · '+heroClass(hero)+'</p><p>Вес навыка <b>'+fmt(current?.weight||0)+'</b> из <b>'+fmt(current?.totalWeight||0)+'</b>. Доля = вес ÷ сумма весов × 100%.</p><p>Это шанс одного выбора из полной взвешенной таблицы. <b>Точный шанс увидеть навык при повышении уровня здесь не рассчитывается:</b> он зависит от доступных навыков, их рангов, занятых слотов и специальных правил предложения.</p><p class="chance-state">'+(side.level>=50?'Достигнут максимальный уровень героя.':side.skills[slug]===3?'Навык экспертный — повышение ранга завершено.':side.skills[slug]?'Навык уже изучен: в игре предлагается развитие доступного ранга.':'Навык ещё не изучен: доступность определяется правилами повышения уровня.')+'</p></div><table class="data-table"><thead><tr><th>Фракция</th><th>Класс</th><th>Доля в базовой таблице</th><th>Особый пул · ур. '+(side.level+1)+'</th></tr></thead><tbody>'+DB.advancement.map(g=>skill.chances?.offers?.find(o=>o.faction_id===g.faction&&o.class_type===g.classType)||{faction_id:g.faction,class_type:g.classType,base_percent:0}).map(o=>{const h=DB.heroes.find(h=>h.faction===o.faction_id&&h.classType===o.class_type),pools=(o.special_pools||[]).filter(p=>p.levels?.includes(side.level+1));return '<tr class="'+(o.faction_id===hero.faction&&o.class_type===hero.classType?'highlight':'')+'"><td>'+esc(factions[o.faction_id]?.name)+'</td><td>'+esc(h?.classLabel||o.class_label)+' · '+(o.class_type==='might'?'воин':'маг')+'</td><td><strong>'+percent(o.base_percent)+'</strong></td><td>'+(pools.length?pools.map(p=>percent(p.chance_percent)).join(' / '):'Нет отдельного пула')+'</td></tr>';}).join('')+'</tbody></table>'+(current?.override?'<p class="tagline">★ Учтена персональная поправка героя на этом уровне. В сравнении классов приведены базовые доли.</p>':'');$('#detail').showModal();}

function effectMarkup(text){return esc(Presentation.computed(locale.translate(text))).replace(/([+−-]?\d+(?:[.,]\d+)?%?|×\d+(?:[.,]\d+)?)/g,(n)=>'<strong class="'+(/^[−-]/.test(n)||n[0]==='×'&&Number(n.slice(1).replace(',','.'))<1?'effect-negative':/^[+×]/.test(n)?'effect-positive':'effect-number')+'">'+n+'</strong>');}


function buildSkillCard(skill,side){const rank=side.skills[skill.slug]||0,start=getHero(side).skills.some(x=>x.slug===skill.slug);return '<section class="content-card skill-card" id="skill-card-'+skill.slug+'"><div class="skill-head">'+img(skill.image)+'<strong>'+esc(skill.name)+'</strong><button class="quiet" data-detail-type="skills" data-detail-id="'+skill.slug+'" title="Описание">' +uiIcon('info')+'</button></div><div class="skill-rank-row"><button class="skill-rank-button" data-raise-skill="'+skill.slug+'" title="ЛКМ — повысить; ПКМ по карточке — понизить или убрать">'+ranks[rank]+'</button><button class="chance-badge" data-chance-info="'+skill.slug+'">'+chanceBadge(skill,side)+'</button></div><div class="skill-perk-summary">'+[2,3].map(t=>{const p=skill.perks.find((p,i)=>perkTier(p,i)===t&&side.perks.includes(p.name));return '<div>'+perkSlot(skill,t,side)+'<span>'+esc(allPerksActive(skill,side)&&(side.skills[skill.slug]||0)>=t?'Все доступные перки '+String(t-1):p?.name||'Выбрать перк '+String(t-1))+'</span></div>';}).join('')+'</div></section>';}

function renderWheel(side){const selected=Object.entries(side.skills).filter(([,n])=>n>0);if(!selected.some(([id])=>id===activeWheelSkill))activeWheelSkill=selected[0]?.[0]||null;const point=(r,a)=>({x:50+r*Math.cos(a),y:50+r*Math.sin(a)}),position=(r,a)=>{const p=point(r,a);return 'style="left:'+p.x.toFixed(5)+'%;top:'+p.y.toFixed(5)+'%"';};let content='',lines='';for(let i=0;i<8;i++){const angle=i*Math.PI/4-Math.PI/2,entry=selected[i],skill=DB.skills.find(s=>s.slug===entry?.[0]),p=point(30,angle);if(skill){const one=point(42,angle-11*Math.PI/180),two=point(42,angle+11*Math.PI/180);lines+='<path d="M'+p.x+' '+p.y+'L'+one.x+' '+one.y+'M'+p.x+' '+p.y+'L'+two.x+' '+two.y+'"/>';content+=perkSlot(skill,2,side,'orbit-perk',position(42,angle-11*Math.PI/180))+allPerksButton(skill,side,position(45.6,angle))+perkSlot(skill,3,side,'orbit-perk',position(42,angle+11*Math.PI/180));}
content+='<button class="wheel-node '+(skill?'':'empty')+' '+(activeWheelSkill===skill?.slug?'focused':'')+'" '+position(30,angle)+' '+(skill?'data-wheel-skill="'+skill.slug+'" aria-label="Выбор навыка · '+esc(skill.name)+'" title="'+esc(skill.name)+' · '+ranks[entry[1]]+'. ЛКМ — повысить, ПКМ — понизить или убрать."':'data-add-skill="true" aria-label="Добавить навык"')+'>'+(skill?img(skill.image,'',skill.name):PLUS)+(skill?'<span class="rank-dot">'+'ⅠⅡⅢ'[entry[1]-1]+'</span>':'')+'</button>'+(skill?'<div class="wheel-skill-label" data-wheel-label="'+i+'" '+'style="--label-x:'+Math.cos(angle)+';--label-y:'+Math.sin(angle)+';left:calc(50% + var(--label-radius) * var(--label-x));top:calc(50% + var(--label-radius) * var(--label-y))"'+'><span'+(locale.translate(skill.name).length>=10&&!locale.translate(skill.name).includes(' ')?' data-long-word':'')+'>'+esc(skill.name).replace(' ','<br>')+'</span><button class="wheel-chance" data-chance-info="'+skill.slug+'" title="Доля в таблице класса. Нажмите для пояснения">'+chanceBadge(skill,side)+'</button></div>':'');}
return '<div class="wheel-stage"><div class="wheel" aria-label="Колесо из восьми навыков"><svg viewBox="0 0 100 100" class="orbit-connectors" aria-hidden="true">'+lines+'</svg><button class="wheel-hero" data-pick="heroes" data-side="'+plannerSide+'" aria-label="Выбрать героя · '+esc(getHero(side).name)+'">'+img(getHero(side).image,'',getHero(side).name)+'<small>'+selected.length+' / 8</small></button>'+content+'</div></div>';}


function renderChances(side){const rows=E.chances(DB,side).filter(x=>x.weight>0||x.selected||!x.skill.slug.startsWith('skill-faction-')),h=getHero(side);return '<section class="panel"><div class="panel-heading">ТАБЛИЦА ПОЛУЧЕНИЯ НАВЫКОВ <span>'+heroClass(h)+' · ур. '+(side.level+1)+'</span></div><div class="chance-table-body"><p class="tagline">Доля веса в полной таблице класса. Это не оценка полезности и не точный шанс появления при повышении уровня. ★ — персональная поправка героя на этом уровне. Отдельно показан специальный пул, если он предусмотрен. Итоговое предложение зависит также от изученных навыков и правил генерации.</p><table class="data-table"><thead><tr><th>Навык</th><th>Доля веса</th><th>Спецпул</th><th>В билде</th><th></th></tr></thead><tbody>'+rows.sort((a,b)=>b.chancePercent-a.chancePercent).map(x=>'<tr><td>'+img(x.skill.image,'table-skill-icon')+esc(x.skill.name)+(x.override?' ★':'')+'</td><td><strong class="chance-value">'+(x.weight?percent(x.chancePercent,2):'0% · нет в пуле')+'</strong></td><td>'+(x.specialPools.length?x.specialPools.map(p=>percent(p.chance_percent,2)).join(' / '):'—')+'</td><td>'+ranks[x.selected]+'</td><td><button class="quiet" data-chance-info="'+x.skill.slug+'">Все фракции ↗</button></td></tr>').join('')+'</tbody></table></div></section>';}
function renderLevelOffers(side){
 const p=E.promotion(DB,side),labels={attack:'атаке',defence:'защите',spellPower:'силе магии',intelligence:'знаниям'};
 const talentRound=p.talentOptions.length===3;
 const title=talentRound?'Выберите талант · ур. '+p.talentLevel:p.spare?'Навыки за полученные уровни':p.maximum?'Максимальный уровень':'Гипотетическое повышение · ур. '+p.nextLevel;
 const bonus=p.stat&&!p.spare&&!p.catchUp?'<small>+1 к '+labels[p.stat]+(p.extraStat?' · <b class="effect-positive">+1 к '+labels[p.extraStat]+' ('+esc(locale.translate(getHero(side).specName))+')</b>':'')+'</small>':'';
 const cards=p.offers.map(o=>{
  const skill=DB.skills.find(k=>k.slug===o.slug);
  return '<button class="level-offer" data-level-offer="'+o.slug+'" aria-description="'+esc(E.skillDescription(skill,o.to))+'">'+img(skill.image,'',skill.name)+'<span><strong>'+esc(skill.name)+'</strong><small>'+(o.from?ranks[o.from]+' → '+ranks[o.to]:'Новый навык · '+ranks[o.to])+'</small></span></button>';
 });
 for(const key of p.statOptions)cards.push('<button class="level-offer stat-level" data-stat-level="'+key+'">'+img(statIcon(key),'','')+'<span><strong>+1 к '+labels[key]+'</strong><small>Дополнительно за уровень</small></span></button>');
 for(const slug of p.talentOptions){
  const t=DB.talents.find(x=>x.slug===slug);
  cards.push('<button class="level-offer talent-offer" data-talent-offer="'+slug+'" aria-description="'+esc(t.description)+'">'+img(t.image,'',t.name)+'<span><strong>'+esc(t.name)+'</strong><small>'+esc(t.description)+'</small></span></button>');
 }
 const shuffle=cards.length?'<button class="icon-btn" data-reroll-offers="true" title="Другие варианты повышения" aria-label="Другие варианты повышения">' +uiIcon('refresh')+'</button>':'';
 return '<footer class="level-up-footer"><div class="level-offer-caption"><strong>'+title+'</strong>'+bonus+shuffle+'</div>'+(cards.length?'<div class="level-offers">'+cards.join('')+'</div>':'')+'</footer>';
}
function renderSkillPicker(data){
 const side=state.sides[pickerState.side],list=$('#picker-list'),pager=$('#picker-pages');
 const width=list.clientWidth||((window.innerWidth||1300)-76),height=list.clientHeight||((window.innerHeight||1200)-144);
 const cols=Math.max(1,Math.min(5,Math.floor((width+10)/228)));
 const schools=data.filter(k=>k.slug.startsWith('skill-magic-')),rest=data.filter(k=>!schools.includes(k));
 const mage=getHero(side).classType==='magic';
 const start=mage?cols:Math.floor(Math.max(0,data.length-schools.length)/cols)*cols;
 if(schools.length)rest.splice(Math.min(start,rest.length),0,...schools);
 const count=Math.ceil(rest.length/cols),rows=count*(148+10)<=height+10?count:Math.max(1,Math.floor((height-34)/158));
 const length=Math.max(1,cols*rows),pages=Math.max(1,Math.ceil(rest.length/length));
 pickerPage=Math.max(0,Math.min(pickerPage,pages-1));
 pager.hidden=pages===1;
 pager.innerHTML=pages===1?'':'<button data-picker-page="'+(pickerPage-1)+'" '+(!pickerPage?'disabled':'')+' aria-label="Предыдущая страница">‹</button><span>Страница '+(pickerPage+1)+' / '+pages+'</span><button data-picker-page="'+(pickerPage+1)+'" '+(pickerPage===pages-1?'disabled':'')+' aria-label="Следующая страница">›</button>';
 const chances=E.chances(DB,side),full=Object.values(side.skills).filter(Boolean).length>=8;
 list.innerHTML='<div class="skill-picker-grid" style="--picker-columns:'+cols+';--rows:'+Math.max(1,rows)+'">'+rest.slice(length*pickerPage,length*(pickerPage+1)).map(skill=>{
  const row=chances.find(x=>x.skill.slug===skill.slug),rank=side.skills[skill.slug]||0,disabled=rank>=3||(!rank&&full);
  const title=skill.name+' '+['I','I','II','III'][rank];
  return '<article class="pick-card skill-pick-card '+(disabled?'skill-unavailable':'')+'" role="button" tabindex="0" aria-disabled="'+disabled+'" data-picker-id="'+skill.slug+'" aria-label="'+esc(title)+'"><span class="skill-pick-icon" title="Вес '+row.weight+' из '+row.totalWeight+' в таблице класса">'+img(skill.image)+'<em>'+percent(row.chancePercent||0)+'</em></span><span class="skill-pick-name"'+(skill.name.length>14&&!skill.name.includes(' ')?' data-long-word':'')+'>'+esc(skill.name)+'&nbsp;<b>'+['I','I','II','III'][rank]+'</b></span><div class="skill-pick-description" tabindex="0">'+effectMarkup(E.skillDescription(skill,rank||1))+'</div></article>';
 }).join('')+(!data.length?'<div class="no-results">Навыки не найдены</div>':'')+'</div>';
 const descriptions=Array.from(list.querySelectorAll?.('.skill-pick-description')||[]);
 const overflow=descriptions.map(d=>d.scrollHeight>d.clientHeight+1);
 descriptions.forEach((d,i)=>{d.classList.toggle('long-copy',overflow[i]);if(!overflow[i])d.removeAttribute('tabindex');});
}
function screenBar(title,actions,artifacts){
 return '<div class="screen-toolbar" aria-label="'+esc(title)+'">'+actions+'<div class="toolbar-checks">'+artifacts+linkControl()+'</div></div>';
}
function renderBuild(){
 const side=state.sides[plannerSide];
 return '<section class="build-viewport">'+screenBar('Билд героя',sideTabs(),buildArtifactsControl(side))+
 '<div class="builder-layout"><aside class="builder-sidebar">'+heroRow(side,plannerSide)+growthControls(side)+statEditor(side,plannerSide)+
 '<nav class="build-tools"><button data-build-section="skills">Навыки и перки</button><button data-build-section="talents">Подкласс и таланты</button><button data-build-section="chances">Таблица навыков</button></nav>'+lawsControls(side,plannerSide,true)+'</aside>'+
 '<section class="builder-workspace">'+buildStrikePreview(side,plannerSide)+
 '<div class="wheel-panel"><div class="builder-canvas" style="--wheel-scale:'+(wheelScale/100)+'"><div class="wheel-zoom"><button data-wheel-zoom="-30" title="Уменьшить колесо">−</button><button class="fit-wheel" data-fit-wheel="1" title="'+trUI('Вписать в окно','Fit to window')+'" aria-label="'+trUI('Вписать в окно','Fit to window')+'">'+wheelScale+'%</button><button data-wheel-zoom="30" title="Увеличить колесо">+</button></div>'+
 renderWheel(side)+perkStrip(side)+buildDrawer(side)+'</div>'+renderLevelOffers(side)+'</div></section></div></section>';
}


const actualSlots=[...new Set(DB.artifacts.map(x=>x.slot))];
function slotList(){return actualSlots.flatMap(s=>s==='ring'?[['ring1','Кольцо I'],['ring2','Кольцо II']]:s==='item_slot'?[['item_slot1','Предмет I'],['item_slot2','Предмет II'],['item_slot3','Предмет III'],['item_slot4','Предмет IV']]:[[s,slotNames[s]||DB.artifacts.find(x=>x.slot===s)?.slotLabel||s]]);}
function catalogLayout(sets){
 const height=window.innerHeight||1168,width=window.innerWidth||1300;
 if(!sets&&compactCatalog){
  const cols=width>=1180?10:width>=970?8:7;
  const rows=Math.max(2,Math.min(10,Math.floor((height-480)/70)));
  return {cols,rows,size:cols*rows};
 }
 if(sets){
  const cols=width>=1180?5:width>=960?4:3;
  const rows=height>=1100?4:height>=950?3:height>=770?2:1;
  return {cols,rows,size:cols*rows};
 }
 const cols=height>=970?5:4,rows=height<650?1:height<840?2:height<970?3:4;
 return {cols,rows,size:cols*rows};
}
function catalogCount(n,sets){
 if(locale.en)return n+' '+(sets?'set':'item')+(n===1?'':'s');
 const suffix=n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2;
 return n+' '+(sets?['комплект','комплекта','комплектов']:['предмет','предмета','предметов'])[suffix];
}
function artifactPagination(count,showingSets,size){const pages=Math.max(1,Math.ceil(count/size));return '<nav class="catalog-pages" aria-label="Страницы каталога"><button data-artifact-page="'+Math.max(0,artifactPage-1)+'" '+(artifactPage===0?'disabled':'')+' aria-label="Предыдущая страница">‹</button><span>'+Math.min(pages,artifactPage+1)+' / '+pages+' · '+catalogCount(count,showingSets)+'</span><button data-artifact-page="'+Math.min(pages-1,artifactPage+1)+'" '+(artifactPage>=pages-1?'disabled':'')+' aria-label="Следующая страница">›</button></nav>';}

function equipmentSets(sets,equipped){if(!sets.some(set=>set.id===setPreviewId))setPreviewId=null;return '<section class="equipment-sets set-strip" aria-label="Комплекты"><strong>Комплекты</strong><div>'+(sets.length?sets.map(set=>{const count=equipped.filter(a=>a.setId===set.id).length;return '<button class="set-pill '+(set.tiers.some(t=>count>=t.piecesRequired)?'active':'')+'" data-set-info="'+esc(set.id)+'" aria-expanded="'+(setPreviewId===set.id)+'" aria-controls="set-preview" title="'+esc(set.tiers.map(t=>(count>=t.piecesRequired?'✓ ':'○ ')+t.piecesRequired+': '+Presentation.text(t.text)).join('\n'))+'">'+esc(set.name)+' <b>'+count+'/'+set.size+'</b></button>';}).join(''):'<small>Наденьте предметы одного комплекта</small>')+'</div>'+sets.filter(set=>set.id===setPreviewId).map(set=>{const count=equipped.filter(a=>a.setId===set.id).length;return '<section id="set-preview" class="set-popover" role="region" aria-label="Бонусы комплекта"><header><strong>'+esc(set.name)+' <small>'+count+'/'+set.size+'</small></strong><button class="icon-btn" data-close-set="true" aria-label="Закрыть бонусы комплекта" title="Закрыть">×</button></header><div class="set-popover-tiers">'+set.tiers.map(t=>'<p class="set-tier '+(count>=t.piecesRequired?'active':'')+'"><span class="set-tier-state" aria-label="'+(count>=t.piecesRequired?'Активен':'Не собран')+'">'+(count>=t.piecesRequired?'✓':'○')+'</span><span><b>'+t.piecesRequired+' предмета</b> · '+effectMarkup(t.text)+'</span></p>').join('')+'</div></section>';}).join('')+'</section>';}
let catalogMode='items';

function setPieces(set){
 return DB.artifacts.filter(item=>item.setId===set.id);
}

function wearSet(id,side){
 const set=DB.sets.find(entry=>entry.id===id);
 if(!set)return false;
 const pieces=setPieces(set);
 if(pieces.length!==set.size)return false;
 const equipment={...side.equipment};
 const slots=slotList().map(([key])=>key);
 const pending=pieces.filter(item=>!slots.some(key=>equipment[key]===item.slug));
 const reserved=new Set(slots.filter(key=>pieces.some(item=>item.slug===equipment[key])));
 for(const item of pending){
  const matching=slots.filter(key=>key.replace(/\d+$/,'')===item.slot&&!reserved.has(key));
  const slot=matching.find(key=>!equipment[key])||matching[0];
  if(!slot)return false;
  reserved.add(slot);
  equipment[slot]=item.slug;
 }
 side.equipment=equipment;
 return true;
}

function setInspector(set){
 const inner=set?'<strong>'+esc(set.name)+'</strong>'+set.tiers.map(t=>'<div><b>'+catalogCount(t.piecesRequired,false)+'</b> · '+effectMarkup(t.text)+'</div>').join(''):
  '<strong>Бонусы комплекта</strong><span>Наведите на комплект, чтобы увидеть бонусы. Нажмите, чтобы надеть все предметы и заменить занятые ими слоты.</span>';
 return '<section class="artifact-inspector set-inspector" data-preview="'+esc(set?.id||'')+'">'+inner+'</section>';
}
function previewSet(e){
 const tile=e.target.closest?.('[data-equip-set]');
 if(!tile)return;
 const box=$('.set-inspector');
 if(!box||box.dataset.preview===tile.dataset.equipSet)return;
 const set=DB.sets.find(s=>s.id===tile.dataset.equipSet);
 if(set){box.outerHTML=setInspector(set);}
}
document.addEventListener('pointerover',previewSet);
document.addEventListener('focusin',previewSet);
function renderSetTile(set,equipped){
 const pieces=setPieces(set);
 const count=equipped.filter(item=>item.setId===set.id).length;
 return '<button class="artifact-tile set-tile '+(count===set.size?'worn':'')+'" data-equip-set="'+esc(set.id)+'" aria-label="Надеть комплект '+esc(set.name)+'"><span class="set-art">'+pieces.slice(0,4).map(item=>img(item.image,'','')).join('')+'</span><strong>'+esc(set.name)+'</strong><small>'+count+'/'+set.size+' надето</small></button>';
}

function renderArtifacts(){const s=state.sides[plannerSide],equipped=Object.values(s.equipment).map(id=>DB.artifacts.find(a=>a.slug===id)).filter(Boolean);let catalog=DB.artifacts.filter(a=>(!artifactSlot||a.slot===artifactSlot)&&(!artifactSearch||locale.matches(artifactSearch,a.name,a.shortEffect,a.setName,a.summary)));const showingSets=catalogMode==='sets';
if(showingSets){
 const query=artifactSearch.trim().toLowerCase();
 catalog=DB.sets.filter(set=>setPieces(set).length===set.size&&(!query||locale.matches(query,set.name)));
}
if(!showingSets){
 const worn=new Set(equipped.map(a=>a.slug)),partial=new Set(equipped.map(a=>a.setId).filter(Boolean));
 catalog=catalog.filter(a=>(!artifactRarity||a.rarity===artifactRarity)&&
  (!artifactScope||(artifactScope==='worn'?worn.has(a.slug):partial.has(a.setId)&&!worn.has(a.slug))));
 if(artifactSort)catalog.sort((a,b)=>catalogStat(b)-catalogStat(a));
}
const {cols,rows,size}=catalogLayout(showingSets);
artifactPage=Math.min(artifactPage,Math.max(0,Math.ceil(catalog.length/size)-1));const sets=DB.sets.filter(set=>equipped.some(a=>a.setId===set.id));return '<section class="equipment-viewport">'+screenBar('Артефакты',sideTabs(),buildArtifactsControl(s))+heroSummary(s,plannerSide)+'<div class="equipment-layout"><section class="paperdoll-panel" aria-label="Экипировка героя"><div class="paperdoll"><img class="hero-outline" src="paperdoll.svg" alt="Силуэт героя">'+slotList().map(([slot,name])=>{const a=DB.artifacts.find(x=>x.slug===s.equipment[slot]),p=dollPositions[slot]||[50,50];return '<button class="doll-slot '+(a?'filled ':'')+(equipmentFocus===slot?'focused':'')+'" style="left:'+p[0]+'%;top:'+p[1]+'%" data-doll-slot="'+slot+'" '+(a?itemTipAttrs(a):'title="'+esc(name)+' · выбрать артефакт"')+' aria-label="'+esc(name)+(a?' · '+esc(a.name):' · пусто')+'">'+(a?img(a.image,'',a.name):slotGlyph(slot))+'<span>'+esc(shortSlotNames[slot]||name)+'</span></button>';}).join('')+'</div></section><section class="artifact-library panel"><div class="artifact-library-head"><div class="artifact-catalog-title"><h2>Каталог</h2><div class="choice-buttons" role="group" aria-label="Каталог"><button data-catalog-mode="items" aria-pressed="'+!showingSets+'">Предметы</button><button data-catalog-mode="sets" aria-pressed="'+showingSets+'">Комплекты</button></div></div><div class="artifact-search"><input id="artifact-search" type="search" value="'+esc(artifactSearch)+'" placeholder="'+(showingSets?'Поиск комплекта…':'Поиск артефакта…')+'" aria-label="'+(showingSets?'Поиск комплекта':'Поиск артефактов')+'"><select id="artifact-slot" aria-label="Тип артефакта" '+(showingSets?'disabled':'')+'><option value="">Все слоты</option>'+actualSlots.map(id=>'<option value="'+id+'" '+(id===artifactSlot?'selected':'')+'>'+esc(slotNames[id]||id)+'</option>').join('')+'</select></div>'+(showingSets?'':catalogTools())+(!showingSets&&equipmentFocus&&artifactSlot?'<button class="slot-filter-pill" data-clear-equipment-focus="true">Слот: '+esc(shortSlotNames[equipmentFocus]||equipmentFocus)+' ×</button>':'')+'</div><div class="artifact-grid" data-compact="'+(!showingSets&&compactCatalog)+'" style="--catalog-columns:'+cols+';--catalog-rows:'+rows+'">'+catalog.slice(artifactPage*size,(artifactPage+1)*size).map(a=>showingSets?renderSetTile(a,equipped):'<button class="artifact-tile '+(equipped.some(x=>x.slug===a.slug)?'worn ':'')+'rarity-'+a.rarity+'" data-equip-item="'+a.slug+'" '+itemTipAttrs(a)+' aria-label="Надеть '+esc(a.name)+'"><span class="artifact-art">'+img(a.image,'',a.name)+'</span><strong>'+esc(a.name)+'</strong>'+(equipped.some(x=>x.slug===a.slug)?'<span class="artifact-worn-mark">✓</span>':a.setId&&sets.some(set=>set.id===a.setId)?'<span class="artifact-set-star" role="img" aria-label="Часть собираемого комплекта">★</span>':'')+'</button>').join('')+(!catalog.length?'<div class="no-results">'+(showingSets?'Комплекты не найдены':'Артефактов не найдено')+' <button class="quiet" data-clear-catalog="1">'+trUI('Сбросить фильтры','Clear filters')+'</button></div>':'')+'</div>'+artifactPagination(catalog.length,showingSets,size)+(showingSets?setInspector():equippedDetail(s))+'</section></div>'+equipmentSets(sets,equipped)+'</section>';}

const bookState={type:'heroes',mode:'main',query:'',faction:'',filter:''};
let book,bookLanguage;
const bookHistory=[];
const bookViews=new Map();
function saveBookPosition(){
 if(activeTab==='codex'&&$('#main').dataset.view==='codex')bookViews.set(bookState.type,{state:{...bookState},y:$('.bk-list')?.scrollTop||0});
}
function restoreBookPosition(){
 const y=bookViews.get(bookState.type)?.y||0;
 $('.bk-list').scrollTop=y;
}
function renderCodex(){
 if(!book||bookLanguage!==locale.en){
  book=window.createForgeCodex({db:DB,engine:E,locale,factions,schools,esc:escapeRaw,img,spellLevels,spellCopy});
  bookLanguage=locale.en;
 }
 return book.render(bookState);
}
function focusBookGrid(el){
 if(!el?.closest?.('.bk-list'))return;
 const grid=el.closest('.bk-list');
 grid.querySelector('button[tabindex="0"]')?.setAttribute('tabindex','-1');
 el.tabIndex=0;
}
function navigateBook(e){
 const grid=e.target.closest?.('.bk-list');
 if(!grid||!e.target.matches('button')||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
 const all=Array.from(grid.querySelectorAll('button')),i=all.indexOf(e.target);
 let target=all[i+(e.key==='ArrowRight'?1:-1)];
 if(e.key==='Home'||e.key==='End')target=e.key==='Home'?all[0]:all.at(-1);
 if(e.key==='ArrowUp'||e.key==='ArrowDown'){
  const card=e.target.closest('.bk-card'),cards=Array.from(grid.querySelectorAll('.bk-card'));
  const step=e.key==='ArrowUp'?-1:1,cols=getComputedStyle(card.parentElement).gridTemplateColumns.split(' ').length;
  const next=cards[cards.indexOf(card)+step*cols]||cards[step<0?0:cards.length-1];
  target=next.matches('button')?next:next.querySelector('button');
 }
 e.preventDefault();target?.focus();
}
function bookFocus(e){if(e.target.matches('button'))focusBookGrid(e.target);}
function setupBookGrid(){
 const list=$('.bk-list');
 if(!list?.querySelectorAll)return;
 const buttons=list.querySelectorAll('button');
 buttons.forEach((b,i)=>b.tabIndex=i===0?0:-1);
 list.addEventListener('focusin',bookFocus);
 list.onkeydown=navigateBook;
}
function refreshBook(searchOnly=false){
 hideHeroFeature();
 const html=renderCodex();
 if(searchOnly&&document.createElement){
  const tpl=document.createElement('template');tpl.innerHTML=html;
  $('.bk-count').textContent=tpl.content.querySelector('.bk-count').textContent;
  $('.bk-list').replaceChildren(...tpl.content.querySelector('.bk-list').childNodes);
 }else Presentation.patch($('#main'),html);
 setupBookGrid();
 $('.bk-list').scrollTop=0;
 window.scrollTo(0,0);
}
function openBookEntry(id,back=false){
 hideHeroFeature();
 const dialog=$('#detail'),item=book.detail(id);
 if(!item)return;
 if(!dialog.open)bookHistory.length=0;
 if(!back)bookHistory.push(id);
 $('#detail-title').textContent=item.name;
 $('#detail-body').innerHTML=(bookHistory.length>1?'<button data-book-back="1" class="bk-back">‹ '+(locale.en?'Back':'Назад')+'</button>':'')+item.body;
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;$('#detail-body').scrollTop=0;
 $('#close-detail').focus({preventScroll:true});
}
function exampleCards(){return '<section class="example-presets"><h2>Готовые примеры</h2><div>'+ (window.EXAMPLES||[]).map((example,i)=>'<button class="secondary" data-load-example="'+i+'">'+esc(example.name)+'</button>').join('')+'</div></section>';}
function scenarioTitle(name){return name==='Новое сражение'||window.EXAMPLES?.some(item=>item.name===name)?esc(name):escapeRaw(name)}
let recovery=null,undoTimer,renameIndex=null;
try{recovery=JSON.parse(localStorage.getItem('oldenforge.draft')||'null');}catch{}
function changeScenario(next){
 const snapshot=JSON.stringify(state);
 try{localStorage.setItem('oldenforge.draft',snapshot);}
 catch{toast(trUI('Не удалось сохранить черновик. Экспортируйте текущую сборку.','Cannot back up this build. Export it first.'));return false;}
 recovery=JSON.parse(snapshot);state=next;battleLevels=new WeakMap();plannerSide=0;
 magicSearch='';spellCategory='';equipmentFocus='';setPreviewId=null;perkSelection=null;buildSection='';
 return true;
}
function deleteSaved(index){
 if(!saves[index])return;
 const [removed]=saves.splice(index,1);render();
 const box=$('#undo-save');
 box.hidden=false;box.querySelector('span').textContent=trUI('Удалено · ','Deleted · ')+removed.name;
 box.querySelector('button').textContent=trUI('Отменить','Undo');
 box.querySelector('button').onclick=()=>{
  saves.splice(Math.min(index,saves.length),0,removed);
  box.hidden=true;clearTimeout(undoTimer);render();
 };
 clearTimeout(undoTimer);undoTimer=setTimeout(()=>{box.hidden=true;},10000);
}
function scenarioPortraits(x){
 return '<div class="scenario-portraits">'+x.sides.map(s=>'<span>'+img(getHero(s).image,'',getHero(s).name)+img(getUnit(s).image,'',getUnit(s).name)+'</span>').join('')+'</div>';
}
function renderSaved(){return heading('Сохраняйте пары отрядов, магию и билды. Экспорт создаёт один JSON-файл, которым можно поделиться.')+`<div class="stepbar"><span class="muted" style="font-size:11px">Текущий сценарий: <b class="gold" translate="no">${scenarioTitle(state.name)}</b></span>${recovery?'<button class="secondary" data-restore-draft="1">'+trUI('Вернуть предыдущую сборку','Restore previous build')+'</button>':''}<button class="primary" id="new-scenario">+ Новый сценарий</button></div>${saves.length?saves.map((x,i)=>`<div class="content-card saved-card section-space">${scenarioPortraits(x)}<div><div class="eyebrow">${new Date(x.savedAt).toLocaleString(locale.en?'en-US':'ru-RU')}</div><h3 translate="no">${escapeRaw(x.name)}</h3><p>${esc(DB.units.find(u=>u.slug===x.sides[0].unit)?.name)} × ${x.sides[0].count} против ${esc(DB.units.find(u=>u.slug===x.sides[1].unit)?.name)} × ${x.sides[1].count}</p></div><div class="actions"><button class="secondary" data-load-save="${i}">Открыть</button><button class="quiet" data-rename-save="${i}">${trUI('Переименовать','Rename')}</button><button class="quiet" data-copy-save="${i}">${trUI('Создать копию','Duplicate')}</button><button class="quiet" data-export-save="${i}">Экспорт</button><button class="icon-btn" data-delete-save="${i}" aria-label="Удалить сохранение ${esc(x.name)}">${uiIcon("close")}</button></div></div>`).join(''):`<div class="empty-state"><strong>Здесь будут ваши сражения</strong><p>Настройте отряды и нажмите «Сохранить» в правом верхнем углу.</p></div>`}<p class="tagline">Текущая сессия сохраняется автоматически на этом компьютере. Именованные сценарии хранятся отдельно. Для резервной копии используйте экспорт.</p>`+exampleCards();}
function renderHelp(){return heading('Здесь видно, откуда взяты цифры и где заканчивается автоматический расчёт.')+`<div class="coverage"><span class="notice-icon">${uiIcon("info")}</span><div><b>OldenForge ${APP_VERSION} · открытый исходный код.</b> Расчёт одного удара героя или существа. Составные механики и весь бой моделируются частично. Неучтённые эффекты явно отмечены. Полная автоматизация всех механик фракций требует дополнительной проверки на игровых боях.</div></div><div class="help-grid section-space"><section class="content-card"><h2>Уже рассчитывается</h2><ul><li>Разница атаки и защиты по формуле 0.82.06.</li><li>Герой, численность, HP верхнего существа, раненые и потери.</li><li>Ассимилятор душ по составу вражеской армии и «Нечистое поклонение».</li><li>Защитник гнезда и «Топчет лилипутов».</li><li>Нападение, оборона, боевая магия, удача и лидерство.</li><li>Полные числовые бонусы предметов, их улучшения, пороги комплектов и числовые законы фракций.</li><li>Контратака после потерь, отсутствие ответа у стремительного удара, выстрела и атаки на расстоянии.</li><li>Формулы заклинаний, сопротивление, чистый урон, абсолютное сопротивление.</li><li>Таблицы весов навыков, гипотетическая раздача статов и средний прирост для сравнения.</li><li>Колесо из восьми навыков, поднавыки, таланты и требования подкласса.</li></ul></section><section class="content-card"><h2>Требуют ручных условий</h2><p>Положение на поле, дистанционные штрафы, количество других существ Роя, временные усиления и ослабления задаются в карточке отряда. Текст всех способностей доступен в энциклопедии.</p><p>Не автоматизированы все скриптовые законы и фракционные способности, полная геометрия аур, призыв, некромантия после боя, периодический урон, часть стекающихся эффектов, специализаций и дополнительных действий артефактов. Двойные удары и парирование имеют отдельный прогноз последовательности; побочные состояния между её ударами моделируются не полностью.</p><p>Выбор таланта или подкласса в планировщике — намерение для билда. Применяется ограниченный набор числовых эффектов; дополнительные способности прочтите в карточке.</p><p>В «Условия боя» можно внести дополнительный урон и снижение урона в процентах. Это сценарная поправка; порядок наложения некоторых игровых эффектов может отличаться.</p></section><section class="content-card"><h2>Формула обычной атаки</h2><p>Пусть <code>d = min(100, |АТК − ЗАЩ|)</code>.</p><p><code>k = 1 + 0,04d − 0,0002d(d − 1)</code></p><p>При превосходстве атаки урон умножается на k, при превосходстве защиты — делится. При равенстве множитель равен 1. Пределы: ×3,02 и ×0,3311. В настройках можно включить прежнюю формулу <code>(20 + АТК) / (20 + ЗАЩ)</code> для старых сценариев.</p><p>Округление — к ближайшему целому с округлением середины к чётному. Модификаторы сгруппированы по типу; сложные взаимодействия пока требуют сверки.</p><label class="check"><input id="legacy-formula" type="checkbox" ${state.context.legacy?'checked':''}>Использовать старую формулу до 0.82.06</label><label class="check"><input id="no-retaliation" type="checkbox" ${state.context.noRetaliation?'checked':''}>Вручную отключить контратаку</label></section><section class="content-card"><h2>Что означают проценты</h2><p>Удача: базово 8% на единицу и ×1,5 при удачном ударе. Боевой дух: базово 4% на единицу. Пределы берутся у типа существа. Числовые модификаторы шансов из предметов учитываются. Система защиты от серий не моделируется.</p><p>Веса навыков загружены из таблиц класса. Они не равны вероятности увидеть навык в итоговом выборе: доступность, занятые слоты, уровень и специальные правила меняют пул. Персональные изменения веса отмечены звёздочкой.</p><p>Гипотетическая прокачка разыгрывает по одному целому стату за уровень из таблицы фракции и класса. Это пример возможной раздачи, не предсказание игры. Средний прирост для сравнения — сумма вероятностей каждого повышения.</p></section><section class="content-card"><h2>Источники и версия</h2><p>Данные: игровой патч 0.82.24, Steam build 27416097, справочники от 18–19 декабря 2026 года. Это зафиксированный снимок базы; более поздние изменения не загружаются автоматически.</p><p><a class="source-link" href="https://www.oldenera.gg/database" target="_blank" rel="noreferrer">OldenEra.gg — характеристики, эффекты и иконки ↗</a></p><p><a class="source-link" href="https://olden-era.gameatlas.games/classes/" target="_blank" rel="noreferrer">Game Atlas — механики, законы, рост и веса навыков ↗</a></p><p><a class="source-link" href="https://steamcommunity.com/games/3105440/announcements/detail/696528162820981235" target="_blank" rel="noreferrer">Unfrozen — изменение формулы в 0.82.06 ↗</a></p><p>Независимый фанатский инструмент. Названия, игровые тексты и изображения принадлежат правообладателям игры. Приложение не связано с Ubisoft, Hooded Horse и Unfrozen.</p></section><section class="content-card"><h2>Как пользоваться</h2><p>1. Выберите пресеты героя и существа в карточках боя.<br>2. Укажите количество и реальные статы героя.<br>3. Настройте навыки, подкласс и предметы во вкладках.<br>4. Откройте способности и условия боя, задайте нужные эффекты.<br>5. Проверьте расшифровку и сохраните сценарий.</p><p>Горячие клавиши: Alt + 1…5 — разделы, Ctrl + S — сохранить сценарий, Escape — закрыть окно. Нажатие на иконку способности открывает её полное описание.</p><p>Обновляйте database.js, advancement.js, perks.js и mechanics.js согласованным набором данных одного патча. Исходники и тесты приложены в папке source.</p></section></div>`;}
function rememberValues(){
 const nodes=document.querySelectorAll('[data-stat-total],.damage-range,.strike-preview-total>strong,.spell-result>strong');
 return new Map(Array.from(nodes,e=>[e,e.firstChild?.textContent]));
}
function markChanges(before){
 if(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;
 for(const [el,old] of before){
  if(!el.isConnected||old===el.firstChild?.textContent)continue;
  el.animate?.([{backgroundColor:'#bca76855'},{backgroundColor:'transparent'}],{duration:620,easing:'ease-out'});
 }
}
function render(){const before=rememberValues();clearPreview();hideArtifactTooltip();hideHeroFeature();state.sides.forEach(side=>syncSubclass(side));const y=window.scrollY;$('#about-tooltip').innerHTML='<strong>OldenForge '+APP_VERSION+'</strong><span>База игры '+esc(DB.meta.patch||'0.82.24')+' · сборка '+esc(DB.meta.build)+'</span><span>Расчёты работают без интернета.</span><small>Нажмите для проверки патча и обновления данных.</small>';$('#crumb').textContent=titles[activeTab][1];document.querySelectorAll('.nav').forEach(n=>n.classList.toggle('active',n.dataset.tab===activeTab));const main=$('#main');main.dataset.view=activeTab;Presentation.patch(main,({battle:renderBattle,magic:renderMagic,build:renderBuild,artifacts:renderArtifacts,codex:renderCodex,saved:renderSaved,help:renderHelp})[activeTab]());if(activeTab==='codex')setupBookGrid();alignBattleRows();document.querySelectorAll('.primary-nav [data-tab]').forEach(n=>{if(n.dataset.tab===activeTab)n.setAttribute('aria-current','page');else n.removeAttribute('aria-current');});markChanges(before);if(window.scrollY!==y)window.scrollTo(0,y);persist();}

function go(tab){if(!titles[tab])return;saveBookPosition();setPreviewId=null;perkSelection=null;buildSection='';document.querySelector('.more-menu')?.removeAttribute?.('open');document.querySelector('.primary-nav [data-tab="'+tab+'"]')?.focus?.();if(activeTab==='battle'&&tab!=='battle')battleLevels=new WeakMap();activeTab=tab;history.replaceState(null,'','#'+tab);window.scrollTo(0,0);render();if(tab==='codex')restoreBookPosition();}
function openPicker(type,side=plannerSide,slot=null){pickerPage=0;pickerSearchExpanded=false;pickerState={type,side,slot,filter:['heroes','units'].includes(type)?getHero((activeTab==='battle'?calculationSides():state.sides)[side]).faction:'',query:''};$('#picker-title').textContent={units:'Выберите существо',heroes:'Выберите героя',skills:'Добавьте навык',artifacts:'Выберите артефакт'}[type];$('#picker-search').value='';$('#picker').dataset.kind=type;$('#picker').showModal();pickerRender();if(pickerSearchExpanded||type!=='skills')$('#picker-search').focus();else $('#toggle-picker-search')?.focus();}
function heroOrder(x,y){return Number(x.classType==='magic')-Number(y.classType==='magic')||locale.translate(x.name).localeCompare(locale.translate(y.name),locale.en?'en':'ru');}
function pickerRender(){hideHeroFeature();const p=pickerState;$('#picker').dataset.search=pickerSearchExpanded||p.type!=='skills'?'open':'closed';$('#toggle-picker-search').hidden=p.type!=='skills';$('#toggle-picker-search').setAttribute?.('aria-expanded',String(pickerSearchExpanded));let data=DB[p.type]||[];if(p.type==='heroes')data=data.slice().sort(heroOrder);if(p.type==='skills'){const side=state.sides[p.side];data=E.orderedSkills(DB,side).map(row=>row.skill);}
if(p.type==='artifacts'&&p.slot)data=data.filter(a=>a.slot===p.slot.replace(/\d+$/,''));
if(p.type==='units'){if(p.roster==='epic')data=data.filter(u=>u.faction==='neutral'&&u.tier>=7&&!auxiliaryUnits.has(u.slug));else if(p.roster==='support')data=data.filter(u=>auxiliaryUnits.has(u.slug));else data=data.filter(u=>!auxiliaryUnits.has(u.slug)&&(!p.filter||u.faction===p.filter));}else if(p.filter)data=data.filter(x=>x.faction===p.filter);
if(p.query){const q=p.query.toLowerCase();data=data.filter(x=>locale.matches(q,x.name,x.search,x.shortEffect,x.specName,x.classLabel,factions[x.faction]?.name,...(x.abilities||[]).map(t=>t.name)));}
$('#picker').dataset.kind=p.type;$('#picker-pages').hidden=true;$('#picker-filters').innerHTML=['units','heroes'].includes(p.type)?'<button class="chip '+(!p.filter&&!p.roster?'active':'')+'" data-picker-filter="">Все фракции</button>'+Object.entries(factions).map(([id,f])=>'<button class="chip '+(p.filter===id&&!p.roster?'active':'')+'" data-picker-filter="'+id+'">'+f.name+'</button>').join('')+(p.type==='units'?'<button class="chip epic-chip '+(p.roster==='epic'?'active':'')+'" data-unit-roster="epic">7+ · Высшие существа</button>':''):'';
if(p.type==='units'){$('#picker-list').innerHTML='<div class="unit-tier-list">'+(data.length?unitGroups(data):'<div class="no-results">Существ не найдено</div>')+'</div><button class="support-roster-button '+(p.roster==='support'?'active':'')+'" data-unit-roster="support"><span>⊕</span><span><strong>Вспомогательные существа</strong><small>Огненные личинки, аватар, дети звёзд</small></span></button>';return;}
if(p.type==='skills'){renderSkillPicker(data);return;}
let current='';
$('#picker-list').innerHTML=current+data.map(x=>'<button class="pick-card '+(p.type==='skills'?'skill-pick-card':'')+'" data-picker-id="'+x.slug+'">'+img(x.image,'',x.name)+'<span><strong>'+esc(x.name)+'</strong>'+(p.type==='skills'?'<em class="picker-chance">'+chanceBadge(x,state.sides[p.side])+' <small>доля веса, не итоговый шанс</small></em>':'')+'<small>'+(p.type==='heroes'?heroClass(x):esc(x.shortEffect))+'</small></span></button>').join('')+(!data.length&&!current?'<div class="no-results">Подходящих пресетов не найдено</div>':'');}

function selectPreset(slug){const p=pickerState,s=(activeTab==='battle'?calculationSides():state.sides)[p.side];if(p.type==='units'){const u=DB.units.find(x=>x.slug===slug);if(s.unit!==slug)E.setInitialCount(s,0);s.unit=slug;if(p.side!==plannerSide)state.magic.uses=1;s.attackMode=u.powers.includes('ranged-attack')?'ranged':u.powers.includes('long-reach')?'reach':'melee';s.topHp=0;s.active={};}
  if(p.type==='heroes'){resetSnapshots.delete(s);battleLevels.delete(s);if(p.side===plannerSide)delete state.magic.manualPower;if(getHero(s).faction!==DB.heroes.find(h=>h.slug===slug)?.faction){s.laws={};if(s.combat)s.combat.stance='';}s.hero=slug;E.resetHero(DB,s);}
  if(p.type==='skills'){if(Object.values(s.skills).filter(Boolean).length>=8&&!s.skills[slug]){toast('У героя уже восемь навыков.');return;}if(s.skills[slug]){$('#picker').close();return openSkillSlot(slug);}if(!E.learnBuildSkill(DB,s,slug)){toast('Навык уже максимального ранга');return;}activeWheelSkill=slug;}
  if(p.type==='artifacts'){equip(slug,p.slot,p.side);}
  $('#picker').close();render();}
function putItem(s,slug,slot){
 const a=DB.artifacts.find(x=>x.slug===slug);
 if(!a||Object.values(s.equipment).includes(slug))return false;if(!slot){const matching=slotList().filter(([key])=>key.replace(/\d+$/,'')===a.slot);slot=(matching.find(([key])=>!s.equipment[key])||matching[0])?.[0];}if(!slot)return false;s.equipment[slot]=slug;return true;
}
function equip(slug,slot=null,side=plannerSide){
 if(!putItem(state.sides[side],slug,slot)){toast('Этот артефакт уже надет.');return false;}
 toast(trUI('Экипировано · ','Equipped · ')+locale.translate(DB.artifacts.find(a=>a.slug===slug).name));return true;
}
function itemSlot(slug){
 const a=DB.artifacts.find(x=>x.slug===slug);
 return equipmentFocus&&equipmentFocus.replace(/\d+$/,'')===a?.slot?equipmentFocus:null;
}
function detail(type,id){const x=DB[type]?.find(x=>x.slug===id);if(!x)return;$('#detail-title').textContent=x.name;let body=`<div class="detail-hero">${img(x.image,'',x.name)}<div><div class="eyebrow">${type==='heroes'?heroClass(x):esc(x.faction?factions[x.faction].name:x.school?schools[x.school]:x.slotLabel||'ПРЕСЕТ')}</div>${x.tier?`<h3>Ранг ${x.tier}</h3>`:''}<p class="subtitle">${esc(Presentation.computed(x.shortEffect||x.specDescription||x.description||''))}</p></div></div>`;
  if(type==='units')body+=`<div class="stats-total">${[['Атака',x.attack],['Защита',x.defence],['Здоровье',x.hp],['Урон',x.damageMin+'–'+x.damageMax],['Инициатива',x.initiative]].map(([l,v])=>`<div><strong>${v}</strong><small>${l}</small></div>`).join('')}</div>`+x.abilities.map(a=>abilityDetail(a)).join('');
  if(type==='heroes')body+=`<h3>${esc(x.specName)}</h3><p class="subtitle">${esc(Presentation.text(x.specDescription))}</p><h3 class="section-space">Стартовые навыки</h3><p class="subtitle">${x.skills.map(k=>esc(k.name)).join(' · ')}</p><h3 class="section-space">Стартовая армия</h3><p class="subtitle">${x.army.map(k=>esc(k.name)+' × '+k.count).join('<br>')}</p>`;
  if(type==='skills')body+=(x.ranks||[]).map((r,i)=>`<div class="detail-ability"><div><h3>${ranks[i+1]} · ${esc(r.name)}</h3><p>${esc(Presentation.text(E.skillDescription(x,i+1)))}</p></div></div>`).join('')+(x.perks||[]).map(p=>`<div class="detail-ability"><div><h3>${esc(p.name)}</h3><p>${esc(Presentation.text(p.description))}</p></div></div>`).join('');
  if(type==='spells')body=spellLevels(x).map((_,i)=>'<div class="detail-ability"><div><h3>Уровень '+(i+1)+'</h3><p>'+effectMarkup(spellCopy(x,i+1))+'</p></div></div>').join('');
  if(type==='classes')body+=`<p class="tagline">Нужны таланты: ${x.talents.map(t=>esc(DB.talents.find(y=>y.slug===t)?.name||t)).join(' + ')}</p>`;
  $('#detail-body').innerHTML=body;$('#detail').showModal();}
function abilityDetail(a){const m=E.mode(a);return `<div class="detail-ability">${img(a.image)}<div><h3>${esc(a.name)}<span class="auto-badge ${m==='manual'?'manual':''}">${m==='auto'?'Авто':m==='context'?'Нужны условия':m==='info'?'Свойство':'Ручной учёт'}</span></h3><p>${esc(Presentation.text(a.description))}</p>${a.focus?`<small>Стоимость: ${a.focus} зар. концентрации</small>`:''}</div></div>`;}
function openAbility(id){const a=DB.units.flatMap(u=>u.abilities).find(a=>a.slug===id);if(!a)return;$('#detail-title').textContent=a.name;$('#detail-body').innerHTML=abilityDetail(a);$('#detail').showModal();}
function setPath(obj,path,value){const keys=path.split('.');if(keys.some(key=>['__proto__','prototype','constructor'].includes(key)))return;for(let i=0;i<keys.length-1;i++){if(!obj[keys[i]])obj[keys[i]]={};obj=obj[keys[i]];}obj[keys.at(-1)]=value;}
function startingCountField(side,index,magic=false){
 const auto=!side.combat?.initialCount, label=magic?'Цель в начале боя':'Численность в начале боя';
 const attrs=magic?'data-magic-initial="true"':'data-field="combat.initialCount" data-side="'+index+'"';
 return '<div class="field start-count"><span>'+label+'</span><div><input type="number" min="0" max="10000000" step="1" aria-label="'+label+'" '+attrs+' value="'+E.initialStackCount(side)+'"><button type="button" data-auto-count="'+index+'" aria-pressed="'+auto+'" title="Приравнять к текущей численности">Авто</button></div></div>';
}
function syncStartingCount(side,index){
 const auto=!side.combat?.initialCount;
 const input=$('[data-field="combat.initialCount"][data-side="'+index+'"]');
 if(input&&document.activeElement!==input)input.value=E.initialStackCount(side);
 $('[data-auto-count="'+index+'"]')?.setAttribute('aria-pressed',String(auto));
}
function updateSide(el){const index=Number(el.dataset.side),s=(activeTab==='battle'?calculationSides():state.sides)[index],key=el.dataset.field;let value=el.type==='checkbox'?el.checked:el.type==='number'?E.clamp(el.value,Number(el.min)||0,Number(el.max)||10000):el.value;
  if(key.startsWith('skills.')){const slug=key.slice(7);value=Number(value);if(!s.skills[slug]&&value>0&&Object.values(s.skills).filter(Boolean).length>=8){toast('Доступно восемь навыков.');render();return;}}
  if(s.projectGrowth&&/^stats\.(attack|defence|spellPower|intelligence)$/.test(key)){const generated=currentStats(s);for(const k of ['attack','defence','spellPower','intelligence'])s.stats[k]=generated[k];s.projectGrowth=false;const box=document.querySelector('[data-field="projectGrowth"]');if(box)box.checked=false;}
  if(key==='level'&&activeTab==='battle'){battleLevels.set(s,Math.floor(value));updateResults();return;}
  if(key==='level')E.setBuildLevel(s,value);
  else if(key==='combat.initialCount')E.setInitialCount(s,value);
  else setPath(s,key,value);
  if(key==='combat.initialCount'||key==='count')syncStartingCount(s,index);
  updateResults();if(activeTab==='build'||activeTab==='artifacts'){const h=E.heroStats(DB,s),r=resourceStats(s),base=currentStats(s);if(key==='level'&&s.projectGrowth)document.querySelectorAll('.editable-stat input[data-field^="stats."]').forEach(input=>{input.value=base[input.dataset.field.slice(6)];});document.querySelectorAll('[data-stat-total]').forEach(out=>{const k=out.dataset.statTotal,v=r[k]??h[k],delta=v-base[k];out.innerHTML=fmt(v,2)+'<small class="'+(delta===0?'delta-zero':delta<0?'effect-negative':'effect-positive')+'">'+(delta>=0?'+':'')+fmt(delta,2)+'</small>';});if(activeTab==='build')render();}}
function exportData(data){const text=JSON.stringify({...data,exportedAt:new Date().toISOString(),dataBuild:DB.meta.build},null,2);const name=(data.name||'OldenForge').replace(/[<>:"/\\|?*\x00-\x1f]/g,'-').slice(0,80)+'.json';if(window.chrome?.webview){window.chrome.webview.postMessage({action:'export',name,text});return;}const url=URL.createObjectURL(new Blob([text],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);toast('Сборка экспортирована.');}
function importText(text){const previous=state;try{if(text.length>2000000)throw Error('Файл слишком большой.');const result=E.validate(DB,JSON.parse(text));if(!changeScenario({...defaultState(),...result}))return;toast('Сборка открыта');render();}catch(e){state=previous;toast('Не удалось открыть: '+e.message);}}
function saveDialog(index=null){renameIndex=index;const suggested=locale.translate(getUnit(state.sides[0]).name)+(locale.en?' vs ':' против ')+locale.translate(getUnit(state.sides[1]).name);$('#detail-title').textContent='Сохранить сценарий';$('#detail-body').innerHTML=`<form id="save-form"><label class="field"><span>Название сценария</span><input id="scenario-name" required maxlength="100" value="${escapeRaw(state.name==='Новое сражение'?suggested:state.name)}" autofocus></label><p class="tagline">Сохранятся оба отряда, характеристики, навыки, артефакты и настройки магии.</p><button class="primary" type="submit">Сохранить сценарий</button></form>`;if(index!==null){
 $('#detail-title').textContent=trUI('Переименовать сценарий','Rename scenario');
 $('#scenario-name').value=saves[index].name;
 $('#save-form .tagline')?.remove?.();
 $('#save-form button').textContent=trUI('Сохранить','Save');
 }
 $('#detail').showModal();$('#scenario-name').select();}
document.addEventListener('submit',e=>{if(e.target.id!=='save-form')return;e.preventDefault();const name=$('#scenario-name').value.trim();if(!name){$('#scenario-name').focus();return;}
 if(renameIndex!==null){saves[renameIndex].name=name;renameIndex=null;$('#detail').close();render();return;}
 if(saves.length>=100){toast(trUI('Уже 100 сценариев. Освободите место.','100 scenarios saved. Free up space first.'));$('#detail').close();return;}
 state.name=name;saves.unshift({...JSON.parse(JSON.stringify(state)),savedAt:new Date().toISOString()});saves=saves.slice(0,100);$('#detail').close();persist();toast('Сценарий «'+name+'» сохранён');if(activeTab==='saved')render();});
document.addEventListener('click',e=>{if(['picker','detail'].includes(e.target.id)&&e.target.open&&e.target.getBoundingClientRect){const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close();return;}const b=e.target.closest('button,a,[data-picker-id]');if(!b)return;const d={...b.dataset};clearPreview();
  if(d.closeConditions!=null){closeConditions(b);return;}
  if(d.clearConditions!=null){
   const side=calculationSides()[Number(d.clearConditions)],base=defaultState().sides[Number(d.clearConditions)];
   for(const key of ['luck','morale','damageBonus','reduction','topHp','lucky','nativeTerrain','defending','distancePenalty','meleePenalty']){
    if(key in base)side[key]=base[key];else delete side[key];
   }
   for(const key of ['distance','pathLength','focusSpent','summoned','protectionSpent'])delete side.combat?.[key];
   E.setInitialCount(side,0);render();toast(trUI('Условия сброшены','Conditions reset'));return;
  }
  if(d.heroFeature)return;
  if(b.id==='toggle-picker-search'){pickerSearchExpanded=!pickerSearchExpanded;if(!pickerSearchExpanded){pickerState.query='';$('#picker-search').value='';}pickerPage=0;pickerRender();if(pickerSearchExpanded)$('#picker-search').focus();return;}
  if(d.resetHero){
   const side=state.sides[plannerSide],defaults={hero:side.hero};
   if(!E.resetHero(DB,defaults))return;
   if(!resetSnapshots.has(side)||Object.keys(defaults).some(k=>JSON.stringify(defaults[k])!==JSON.stringify(side[k]))){
    const previous=JSON.parse(JSON.stringify(side));
    resetSnapshots.set(side,Object.fromEntries(Object.keys(defaults).map(key=>[key,previous[key]])));
   }
   delete state.magic.manualPower;
   E.resetHero(DB,side);
   battleLevels.delete(side);
   perkSelection=null;activeWheelSkill='';render();toast('Герой сброшен до первого уровня');return;
  }
  if(d.undoReset){
   const side=state.sides[plannerSide],snapshot=resetSnapshots.get(side);
   if(snapshot){Object.assign(side,snapshot);resetSnapshots.delete(side);perkSelection=null;render();toast('Прокачка восстановлена');}
   return;
  }
  if(d.statLevel){if(E.acceptStatLevel(DB,state.sides[plannerSide],d.statLevel))render();return;}
  if(d.clearSpellSearch){magicSearch='';spellCategory='';render();$('#magic-search').focus();return;}
  if(d.magicLevel){const before=rememberValues();state.magic.level=Number(d.magicLevel);Presentation.patch($('#magic-detail'),renderMagicDetail());markChanges(before);persist();return;}
  if(d.lawId){changeLaw(d,1);return;}
  if(d.autoCount!=null){
   const index=Number(d.autoCount),side=calculationSides()[index];
   E.setInitialCount(side,0);
   if(activeTab==='magic')Presentation.patch($('#magic-detail'),renderMagicDetail());
   else{syncStartingCount(side,index);updateResults();}
   persist();return;
  }
  if(d.grade){const s=state.sides[Number(d.side)];(s.artifactLevels??={})[d.item]=Number(d.grade);render();return;}
  if(d.choiceField){const side=(activeTab==='battle'?calculationSides():state.sides)[Number(d.choiceSide)];setPath(side,d.choiceField,d.choiceValue);render();return;}

  if(d.setInfo){setPreviewId=setPreviewId===d.setInfo?null:d.setInfo;render();return;}
  if(d.closeSet){setPreviewId=null;render();return;}
  if(d.pickerPage!=null){pickerPage=Number(d.pickerPage);pickerRender();return;}
  if(d.talentOffer){
   const side=state.sides[plannerSide];
   const id=d.talentOffer;
   if(E.acceptTalentOffer(DB,side,id)){
    perkSelection=null;syncSubclass(side,true);render();
   }
   return;
  }
  if(d.levelOffer){const side=state.sides[plannerSide];if(side.skills[d.levelOffer])return openSkillSlot(d.levelOffer);const gain=E.acceptLevelOffer(DB,side,d.levelOffer);if(gain){activeWheelSkill=d.levelOffer;perkSelection=null;render();}return;}
  if(d.rerollOffers){const side=state.sides[plannerSide];side.offerSeed=((side.offerSeed||1)+7919)>>>0;render();return;}
  if(d.raiseSkill){openSkillSlot(d.raiseSkill);return;}
  if(d.buildStrikeInfo!=null){const i=Number(d.buildStrikeInfo);$('#detail-title').textContent='Удар билда · '+getHero(state.sides[i]).name;$('#detail-body').innerHTML=logHTML(E.heroStrikePotential(DB,state.sides[i],{includeArtifacts:true}));$('#detail').showModal();return;}
  if(d.openJournal){$('#detail-title').textContent='Подробный журнал расчёта';$('#detail-body').innerHTML=logHTML();$('#detail').showModal();return;}
  if(d.editBuild!=null){plannerSide=Number(d.editBuild);go('build');return;}
  if(d.wheelZoom||d.fitWheel){
    wheelScale=d.fitWheel?100:E.clamp(wheelScale+Math.sign(Number(d.wheelZoom))*10,70,180);
    localStorage.setItem('oldenforge.zoom',String(wheelScale));render();
    const stage=$('.wheel-stage');
    stage.scrollTop=(stage.scrollHeight-stage.clientHeight)/2;
    stage.scrollLeft=(stage.scrollWidth-stage.clientWidth)/2;
    return;
  }
  if(d.buildSection!=null){buildSection=buildSection===d.buildSection?'':d.buildSection;perkSelection=null;render();return;}
  if(d.growthInfo){growthDetail();return;}
  if(d.perkSlot){openPerkPicker(d.perkSlot,Number(d.perkTier));return;}
  if(d.allPerks){const side=state.sides[plannerSide],skill=DB.skills.find(x=>x.slug===d.allPerks);if(!skill||!sigilsFor(skill,side).length)return;side.perkActivation??={};side.perkActivation[skill.slug]=!allPerksActive(skill,side);render();return;}
  if(d.clearPerk){const side=state.sides[plannerSide],skill=DB.skills.find(x=>x.slug===d.clearPerk),tier=Number(d.clearTier);side.perks=side.perks.filter(name=>!skill.perks.some((p,i)=>p.name===name&&perkTier(p,i)===tier));side.perkActivation??={};side.perkActivation[skill.slug]=false;$('#detail').close();render();return;}
  if(d.removeSkill){while(state.sides[plannerSide].skills[d.removeSkill])E.lowerSkill(DB,state.sides[plannerSide],d.removeSkill);$('#picker').close();render();return;}
  if(d.unitRoster){pickerState.roster=d.unitRoster;pickerRender();return;}
  if(d.magicSchool){selectMagicSchool(d.magicSchool);$('.spell-list').scrollTop=0;return;}
  if(d.spellGroup!=null){
    spellCategory=d.spellGroup;
    const matches=schoolSpells().filter(matchesSpell);
    if(matches.length&&!matches.some(s=>s.slug===bookKey(state.magic.spell)))selectSpell(matches[0].slug);
    else render();
    $('.spell-list').scrollTop=0;
    return;
  }
  if(d.loadExample!=null){try{if(!changeScenario({...defaultState(),...E.validate(DB,JSON.parse(JSON.stringify(window.EXAMPLES[Number(d.loadExample)])))}))return;go('build');toast('Пример открыт');}catch(e){toast('Пример не совместим с установленной базой: '+e.message);}return;}
  if(d.artifactPage!=null){artifactPage=Number(d.artifactPage);render();return;}
  if(d.openRules){$('#detail').close();go('help');return;}
  if(d.closePerks){perkSelection=null;render();returnPerkFocus();return;}
  if(d.dollSlot){clearCatalog();catalogMode='items';equipmentFocus=d.dollSlot;artifactSlot=d.dollSlot.replace(/\d+$/,'');artifactSearch='';artifactPage=0;render();return;}
  if(d.clearEquipmentFocus){equipmentFocus='';artifactSlot='';artifactPage=0;render();return;}
  if(d.tab){go(d.tab);return;}
  if(d.pick){openPicker(d.pick,Number(d.side));return;}
  if(d.sideTab!=null){delete state.magic.manualPower;state.magic.uses=1;perkSelection=null;plannerSide=Number(d.sideTab);render();return;}
  if(d.wheelSkill){openSkillSlot(d.wheelSkill);return;}
  if(d.wheelPerk){const skill=DB.skills.find(x=>x.slug===d.wheelPerk);choosePerk(skill,Number(d.perkIndex));return;}
  if(d.chanceInfo){chanceDetail(d.chanceInfo);return;}
  if(d.pickerFilter!=null){pickerState.roster='';pickerState.filter=d.pickerFilter;pickerRender();return;}
  if(d.pickerId){if(b.getAttribute?.('aria-disabled')==='true')return;
  const desc=e.target.closest?.('.skill-pick-description');
  if(desc&&desc.scrollHeight>desc.clientHeight&&e.clientX>desc.getBoundingClientRect().left+desc.clientWidth)return;
  selectPreset(d.pickerId);return;}
  if(d.ability){openAbility(d.ability);return;}
  if(d.detailType){detail(d.detailType,d.detailId);return;}
  if(d.armyFaction){const s=state.sides[Number(d.side)],id=d.armyFaction;s.armyFactions=s.armyFactions.includes(id)?s.armyFactions.filter(x=>x!==id):[...s.armyFactions,id];render();return;}
  if(d.openBuild!=null){plannerSide=Number(d.openBuild);go('build');return;}
  if(d.addSkill){openPicker('skills');return;}
  if(d.restorePower){delete state.magic.manualPower;render();return;}if(d.spell){selectSpell(d.spell);return;}
  if(d.class){const s=state.sides[plannerSide],c=DB.classes.find(x=>x.slug===d.class);if(s.subclass===c.slug)s.subclass='';else{s.subclass=c.slug;s.talents=[...new Set([...c.talents,...s.talents])].slice(0,3);}render();return;}
  if(d.equipSlot){openPicker('artifacts',plannerSide,d.equipSlot);return;}
  if(d.clearCatalog){clearCatalog();render();return;}
  if(d.density){compactCatalog=!compactCatalog;localStorage.setItem('oldenforge.compact',compactCatalog?'1':'0');artifactPage=0;render();return;}
  if(d.catalogMode){catalogMode=d.catalogMode;artifactPage=0;artifactSearch='';render();return;}
  if(d.equipSet){
   const side=state.sides[plannerSide];
   if(wearSet(d.equipSet,side)){
    setPreviewId=d.equipSet;equipmentFocus='';artifactSlot='';render();toast('Комплект надет');
   }
   return;
  }
  if(d.equipItem){const worn=Object.entries(state.sides[plannerSide].equipment).find(([,id])=>id===d.equipItem);if(worn){equipmentFocus=worn[0];render();return;}if(equip(d.equipItem,itemSlot(d.equipItem))){equipmentFocus=Object.entries(state.sides[plannerSide].equipment).find(([,id])=>id===d.equipItem)?.[0]||'';render();}return;}
  if(d.unequip){delete state.sides[plannerSide].equipment[d.unequip];render();return;}
  if(d.codexType){
   saveBookPosition();
   Object.assign(bookState,bookViews.get(d.codexType)?.state||{type:d.codexType,query:'',filter:'',faction:'',mode:'main'});
   refreshBook();restoreBookPosition();return;
  }
  if(d.bookSlot!=null){bookState.mode=d.bookSlot||'main';refreshBook();return;}
  if(d.bookMode){bookState.mode=d.bookMode;refreshBook();return;}
  if(d.bookRace!=null){bookState.faction=d.bookRace;refreshBook();return;}
  if(d.bookOpen||d.bookTip){openBookEntry(d.bookOpen||d.bookTip);return;}
  if(d.bookBack){bookHistory.pop();openBookEntry(bookHistory.at(-1),true);return;}
  if(d.loadSave!=null){try{if(!changeScenario({...defaultState(),...E.validate(DB,JSON.parse(JSON.stringify(saves[Number(d.loadSave)])))}))return;go('battle');toast('Сценарий открыт');}catch(e){toast(e.message);}return;}
  if(d.exportSave!=null){exportData(saves[Number(d.exportSave)]);return;}
  if(d.deleteSave!=null)return deleteSaved(Number(d.deleteSave));
  if(d.restoreDraft&&recovery){if(changeScenario({...defaultState(),...E.validate(DB,recovery)}))go('build');return;}
  if(d.renameSave!=null)return saveDialog(Number(d.renameSave));
  if(d.copySave!=null){
   if(saves.length>=100)return toast(trUI('Уже 100 сценариев','100 scenarios saved'));
   const copy=JSON.parse(JSON.stringify(saves[Number(d.copySave)]));
   copy.name=trUI('Копия · ','Copy · ')+copy.name.slice(0,91);copy.savedAt=new Date().toISOString();
   saves.unshift(copy);render();return;
  }
  switch(b.id){case 'about':aboutDialog();break;case 'check-updates':checkUpdates();break;case 'install-data-update':if(window.chrome?.webview)window.chrome.webview.postMessage({action:'installDataPackage'});else toast('Установка пакета доступна в Windows-приложении.');break;case 'swap':calculationSides().reverse();state.magic.uses=1;render();break;case 'save':saveDialog();break;case 'export':exportData(state);break;case 'import':if(window.chrome?.webview)window.chrome.webview.postMessage({action:'import'});else $('#file-input').click();break;case 'close-picker':$('#picker').close();break;case 'close-detail':$('#detail').close();break;case 'new-scenario':if(!changeScenario(defaultState()))return;go('build');toast('Создан новый сценарий');break;}
});
document.addEventListener('input',e=>{const el=e.target;if(el.dataset.magic){editMagic(el);return;}if(el.dataset.field&&el.type==='number'){updateSide(el);return;}if(el.id==='picker-search'){pickerPage=0;pickerState.query=el.value;pickerRender();return;}if(el.id==='codex-search'){bookState.query=el.value;refreshBook(true);return;}const searches={'magic-search':v=>magicSearch=v,'artifact-search':v=>{artifactSearch=v;artifactPage=0;}};if(searches[el.id]){searches[el.id](el.value);const id=el.id,start=el.selectionStart;
 if(id==='magic-search'){
  const found=schoolSpells().filter(matchesSpell);
  if(found.length&&!found.some(s=>s.slug===bookKey(state.magic.spell)))selectSpell(found[0].slug);
  else render();
  $('.spell-list').scrollTop=0;
 }else render();const n=$('#'+id);n.focus();n.setSelectionRange(start,start);}});
document.addEventListener('change',e=>{const el=e.target;
  if(el.dataset.magicInitial){const target=calculationSides()[1-plannerSide];E.setInitialCount(target,el.value);el.value=E.initialStackCount(target);Presentation.patch($('#magic-detail'),renderMagicDetail());persist();return;}
  if(el.dataset.buildArtifacts){state.sides[plannerSide].includeArtifacts=el.checked;render();return;}
  if(el.dataset.battleArtifacts){state.context.includeArtifacts=el.checked;render();return;}
  if(el.dataset.linkBuild){delete state.magic.manualPower;if(!el.checked){state.calculatorSides=JSON.parse(JSON.stringify(state.sides));state.magic.power=E.heroStats(DB,state.sides[plannerSide]).spellPower;}state.linkBuild=el.checked;state.magic.linked=true;render();return;}
  if(el.dataset.subclass){const side=state.sides[plannerSide],c=DB.classes.find(x=>x.slug===el.value);side.subclass=c?.slug||'';side.subclassManual=true;if(c)side.talents=[...new Set([...c.talents,...side.talents])].slice(0,3);render();return;}
  if(el.dataset.variant){selectSpell(bookKey(state.magic.spell)+(el.checked?'-special':''));return;}

  if(el.dataset.field){updateSide(el);if(el.dataset.field==='combat.initialCount')el.value=E.initialStackCount(calculationSides()[Number(el.dataset.side)]);if(activeTab==='artifacts'||activeTab==='battle'&&el.tagName==='SELECT')render();return;}
  if(el.dataset.magic){editMagic(el,true);return;}


  if(el.dataset.talent){const s=state.sides[plannerSide];if(el.checked&&s.talents.length>=3){el.checked=false;toast('Можно выбрать три таланта');return;}s.talents=el.checked?[...new Set([...s.talents,el.dataset.talent])]:s.talents.filter(x=>x!==el.dataset.talent);s.subclassManual=false;syncSubclass(s,true);render();return;}
  if(['art-sort','art-scope','art-rarity'].includes(el.id)){
    if(el.id==='art-sort')artifactSort=el.value;
    if(el.id==='art-scope')artifactScope=el.value;
    if(el.id==='art-rarity')artifactRarity=el.value;
    artifactPage=0;render();return;
  }
  if(el.id==='magic-school'){magicSchool=el.value;render();return;}if(el.id==='book-filter'){bookState.filter=el.value;refreshBook();return;}if(el.id==='artifact-slot'){artifactPage=0;artifactSlot=el.value;equipmentFocus='';render();return;}
  if(el.id==='legacy-formula'){state.context.legacy=el.checked;persist();toast(el.checked?'Включена прежняя формула':'Включена формула 0.82.06');return;}if(el.id==='no-retaliation'){state.context.noRetaliation=el.checked;persist();return;}
  if(el.id==='file-input'&&el.files[0]){const f=el.files[0];if(f.size>2000000){toast('Слишком большой файл сборки.');return;}f.text().then(importText);el.value='';}
});
document.addEventListener('focusout',hideHeroFeature);
document.addEventListener('keydown',e=>{if(e.target.dataset?.lawId&&['ArrowDown','ArrowUp','-','+'].includes(e.key)){e.preventDefault();changeLaw(e.target.dataset,['ArrowUp','+'].includes(e.key)?1:-1);}});
function showContextTip(e){
 const symbol=e.target.closest?.('[data-book-tip]');
 if(symbol&&book){
  if(e.type==='pointerover'&&symbol.contains(e.relatedTarget))return;
  hideArtifactTooltip();
  const tip=$('#hero-feature-tooltip'),rect=symbol.getBoundingClientRect();
  tip.innerHTML=book.tip(symbol.dataset.bookTip);
  tip.hidden=false;
  tip.style.left=Math.max(8,Math.min(innerWidth-tip.offsetWidth-8,rect.left+(rect.width-tip.offsetWidth)/2))+'px';
  tip.style.top=Math.max(8,rect.bottom+tip.offsetHeight+16<=innerHeight?rect.bottom+8:rect.top-tip.offsetHeight-8)+'px';
  return;
 }
 const law=e.target.closest?.('[data-law-id]'),feature=e.target.closest?.('[data-hero-feature]');const hero=e.target.closest?.('[data-pick="heroes"],#picker[data-kind="heroes"] [data-picker-id],[data-detail-type="heroes"]');if(hero)showSpecialty(hero);else if(law)showLaw(law);else if(feature)showHeroFeature(feature);else hideHeroFeature();const target=e.target.closest?.('[data-artifact-tip]');if(target)showArtifactTooltip(target,e.type==='pointerover'?e:undefined);else hideArtifactTooltip();
}
document.addEventListener('pointerover',showContextTip);
document.addEventListener('focusin',showContextTip);
document.addEventListener('pointerout',e=>{const el=e.target.closest?.('[data-book-tip]');if(el&&!el.contains(e.relatedTarget))hideHeroFeature();});
document.addEventListener('scroll',e=>{if(activeTab==='codex'&&e.target.matches?.('.bk-list'))hideHeroFeature();},{passive:true,capture:true});
document.addEventListener('pointerdown',e=>{hideArtifactTooltip();hideHeroFeature();if(setPreviewId&&!e.target.closest?.('.set-popover,[data-set-info]')){setPreviewId=null;document.querySelector('.set-popover')?.remove();document.querySelectorAll('[data-set-info][aria-expanded="true"]').forEach(b=>b.setAttribute('aria-expanded','false'));}if(perkSelection&&!e.target.closest?.('.perk-popover,.perk-slot')){perkSelection=null;document.querySelector('.perk-popover')?.remove();document.querySelectorAll('.perk-slot.editing').forEach(n=>n.classList.remove('editing'));}if(buildSection&&!e.target.closest?.('.build-drawer,[data-build-section]')){buildSection='';document.querySelector('.build-drawer')?.remove();}const menu=document.querySelector('.more-menu');if(menu?.open&&!e.target.closest?.('.more-menu'))menu.open=false;});
document.addEventListener('contextmenu',e=>{const law=e.target.closest?.('[data-law-id]');if(law?.dataset.lawId){e.preventDefault();changeLaw(law.dataset,-1);return;}const side=state.sides[plannerSide];if(activeTab==='build'){const perk=e.target.closest?.('[data-perk-slot],[data-wheel-perk]');if(perk){e.preventDefault();const skill=DB.skills.find(s=>s.slug===(perk.dataset.perkSlot||perk.dataset.wheelPerk)),index=Number(perk.dataset.perkIndex),tier=Number(perk.dataset.perkTier)||perkTier(skill.perks[index],index);if(!perk.dataset.perkSlot&&!(side.perks||[]).includes(skill.perks[index]?.name))return;if(E.removeBuildPerk(DB,side,skill.slug,tier)){perkSelection=null;render();toast(skill.name+' · '+ranks[side.skills[skill.slug]]);}return;}const node=e.target.closest?.('[data-wheel-skill],[data-build-skill],[data-raise-skill]');if(node){e.preventDefault();const id=node.dataset.wheelSkill||node.dataset.buildSkill||node.dataset.raiseSkill;if(E.lowerSkill(DB,side,id)){perkSelection=null;render();toast(DB.skills.find(s=>s.slug===id).name+' · '+(side.skills[id]?ranks[side.skills[id]]:'убран'));}return;}}const slot=e.target.closest?.('[data-doll-slot]');if(!slot||!side.equipment[slot.dataset.dollSlot])return;e.preventDefault();delete side.equipment[slot.dataset.dollSlot];render();toast('Артефакт снят');});

document.addEventListener('wheel',e=>{
 const grade=e.target.closest?.('.artifact-level input[type="number"]');
 if(grade&&e.deltaY&&!e.ctrlKey){
  if(e.cancelable)e.preventDefault();
  const next=E.clamp(Number(grade.value)-Math.sign(e.deltaY),Number(grade.min),Number(grade.max));
  if(next!==Number(grade.value)){grade.value=next;grade.dispatchEvent(new Event('change',{bubbles:true}));}
  return;
 }
 const card=e.target.closest?.('.skill-pick-card');
 if(!card)return;
 const desc=card.querySelector('.skill-pick-description.long-copy');
 if(!desc||desc.contains(e.target))return;
 desc.scrollTop+=e.deltaY*(e.deltaMode===1?18:1);
 if(e.cancelable)e.preventDefault();
},{passive:false});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){clearPreview();hideArtifactTooltip();
 if(activeTab==='battle'&&!$('#detail').open&&!$('#picker').open)closeConditions(e.target);
}if(e.key==='Escape'&&activeTab==='codex')hideHeroFeature();if(['Enter',' '].includes(e.key)&&e.target.matches?.('article[data-picker-id]')){e.preventDefault();e.target.click();return;}if(e.key==='Escape'&&!$('#detail').open&&!$('#picker').open&&(perkSelection||buildSection||setPreviewId)){
 const restore=!!perkSelection;perkSelection=null;buildSection='';setPreviewId=null;render();if(restore)returnPerkFocus();
}if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();saveDialog();}if(e.altKey&&/^[1-5]$/.test(e.key)){e.preventDefault();go(['build','artifacts','battle','magic','codex'][Number(e.key)-1]);}});
if(window.chrome?.webview)window.chrome.webview.addEventListener('message',e=>{if(e.data.action==='import')importText(e.data.text);if(e.data.action==='toast')toast(e.data.text);if(e.data.action==='updateStatus')$('#update-status').textContent=e.data.text;});
document.addEventListener('error',e=>{const el=e.target;if(el?.tagName==='IMG'&&!el.dataset.fallback){el.dataset.fallback='true';el.src='forge.svg';}},true);
// Keep separate scroll areas. Measure the natural height of both rows before
// applying their shared height, including when a long localized name wraps.
function alignBattleRows(){
 if(activeTab!=='battle')return;
 const pairs=['.choice-field','.hero-row','.combat-hero-stats','.combat-unit','.combat-unit .compact-unit-pick','.combat-mode'].map(selector=>[...document.querySelectorAll('.combatant-scroll > '+selector)]).filter(rows=>rows.length===2);
 for(const pair of pairs)for(const row of pair)row.style.removeProperty('min-height');
 const heights=pairs.map(pair=>Math.max(...pair.map(row=>row.offsetHeight)));
 pairs.forEach((pair,i)=>{for(const row of pair)row.style.minHeight=heights[i]+'px';});
}
window.addEventListener?.('resize',alignBattleRows);
document.fonts?.ready?.then(()=>{alignBattleRows();if($('#picker').open&&pickerState?.type==='skills')pickerRender();});
window.addEventListener?.('forge-language',()=>{render();if($('#picker').open&&pickerState)pickerRender();});
let resizeTimer;window.addEventListener?.('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if($('#picker').open&&pickerState?.type==='skills'){pickerPage=0;pickerRender();}if(activeTab==='artifacts')render();},150);});
activeTab=titles[location.hash.slice(1)]?location.hash.slice(1):'build';render();
})();
