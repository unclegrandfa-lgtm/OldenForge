// SPDX-License-Identifier: MIT
// Read-only index. Game identifiers and the calculation model always stay in the original language.
'use strict';
window.createForgeCodex=function({db,engine,locale,factions,schools,esc,img,spellLevels,spellCopy}){

 const en=locale.en, t=(ru,eng)=>en?eng:ru, tr=s=>locale.translate(s||'');
 const rank=['','I','II','III','IV','V','VI','VII','VIII'];
 const alpha=new Intl.Collator(en?'en':'ru',{numeric:true,sensitivity:'base'});
 const names={heroes:t('Герои','Heroes'),units:t('Существа','Creatures'),abilities:t('Способности','Abilities'),
   laws:t('Законы','Laws'),skills:t('Навыки','Skills'),classes:t('Подклассы','Subclasses'),
   artifacts:t('Артефакты','Artifacts'),spells:t('Заклинания','Spells')};
 const modes={skills:[names.skills,t('Перки','Perks')],classes:[names.classes,t('Таланты','Talents')]};
 const order=['human','undead','dungeon','nature','demon','unfrozen','neutral'];
 const race=f=>tr(factions[f]?.name);
 const role=c=>c==='might'?t('Воин','Warrior'):t('Маг','Mage');
 const cost=a=>a.kind==='ability'?(a.focus?t('Расход концентрации · ','Focus cost · ')+a.focus:t('Без затрат концентрации','No Focus cost')):'';
 const kinds={ability:t('Активные','Active'),passive:t('Пассивные','Passive'),class:t('Природа существа','Creature type')};
 const kind=a=>a.kind==='ability'?t('Активная','Active'):a.kind==='passive'?t('Пассивная','Passive'):kinds.class;
 const lanes={Army:t('Армия','Army'),Faction:t('Фракция','Faction')};
 const filterLabels={heroes:{might:role('might'),magic:role('magic')},laws:lanes,abilities:kinds,
   skills:{might:role('might'),magic:role('magic')},
   units:Object.fromEntries(rank.slice(1).map((n,i)=>[i+1,t('Ранг ','Tier ')+n])),
   artifacts:Object.fromEntries(db.artifacts.map(a=>[a.slot,tr(a.slotLabel)])),
   spells:Object.fromEntries(Object.entries(schools).map(([k,v])=>[k,tr(v)]))};
 const rarity={common:t('Обычный','Common'),rare:t('Редкий','Rare'),epic:t('Эпический','Epic'),legendary:t('Легендарный','Legendary'),mythical:t('Мифический','Mythical')};
 const join=(...args)=>args.filter(Boolean).join(' · ');
 const norm=s=>String(s??'').toLowerCase().replace(/ё/g,'е').replace(/[^a-zа-я0-9]+/g,' ').trim();
 const rich=s=>esc(Presentation.text(s).replace(/(\d+(?:[.,]\d+)?)\s+раз\(а\)/g,(_,n)=>n.replace('.',',')+(/[.,]/.test(n)||(/[234]$/.test(n)&&!/1[234]$/.test(n))?' раза':' раз'))).replace(/([+−–-]?\d+(?:[.,]\d+)?%?)/g,'<b>$1</b>');
 const title=s=>'<h3>'+esc(s)+'</h3>';
 const text=s=>'<p>'+rich(s)+'</p>';
 const image=(src,name='')=>src?img(src,'',name):'';
 const chunk=(icon,name,copy='',tag='')=>'<div class="bk-row">'+image(icon)+'<div><strong>'+esc(name)+'</strong>'+(tag?'<small>'+esc(tag)+'</small>':'')+(copy?text(copy):'')+'</div></div>';
 const rel=(id,name,icon)=>'<button class="bk-link" data-book-open="'+esc(id)+'">'+image(icon)+esc(name)+'<span aria-hidden="true">›</span></button>';
 const chips=list=>'<div class="bk-links">'+list.join('')+'</div>';
 const stats=items=>'<div class="bk-stats">'+items.map(([label,value])=>'<div><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>').join('')+'</div>';
 const stat=(x,unit)=>[[t('Атака','Attack'),x.attack],[t('Защита','Defense'),x.defence],...(unit?
   [[t('Здоровье','Health'),x.hp],[t('Урон','Damage'),x.damageMin===x.damageMax?x.damageMin:x.damageMin+'–'+x.damageMax],
    [t('Скорость','Speed'),x.speed],[t('Инициатива','Initiative'),x.initiative],[t('Удача','Luck'),x.luck],[t('Дух','Morale'),x.morale]]:
   [[t('Сила магии','Spell Power'),x.spellPower],[t('Знания','Knowledge'),x.intelligence]])];
 const rows=[],index=new Map();
 function add(section,x,fields){
   const rec={section,id:section+'/'+x.slug,name:tr(x.name),image:x.image,meta:'',desc:'',tag:'',group:'',pos:0,fac:x.faction,...fields};
   rec.search=norm([x.name,rec.name,rec.tag,rec.meta,rec.desc,rec.group,rec.related].join(' '));
   rows.push(rec);index.set(rec.id,rec);
 }
 const skillById=new Map(db.skills.map(s=>[s.slug,s]));
 const perks=(s,n)=>s.perks.filter(p=>p.tier===n);
 function perkCopy(p){
   if(en)return tr(p.description);
   if(p.id==='economy_1')return 'Ежедневно приносит +250 золота. С «Логистикой» доход удваивается.';
   if(p.id==='economy_4')return 'Ежедневно приносит +5 алхимической пыли. С «Проницательностью» доход удваивается.';
   return p.description.replace(/\nУсиливается навыком .+$/,'');
 }
 const perkRow=p=>chunk(p.image,tr(p.name),perkCopy(p));
 function specialty(h){
   return tr(h.specDescription).replace(/за уровни героя: каждые (\d+)/g,(_,n)=>'за каждые '+n+(n<5?' уровня':' уровней')+' героя');
 }
 for(const h of db.heroes){
   const bio=window.ForgeHeroBook[h.slug],lang=Number(en);
   const start=h.skills.map(v=>{
     const skill=skillById.get(v.slug);
     const level=bio?.start?.[v.slug]||Math.max(1,skill?.ranks.findIndex(r=>r.name===v.name)+1);
     return {level,skill,label:tr(skill?.name||v.name)+' '+rank[level],icon:v.icon};
   });
   const starting=start.map(x=>x.label).join(' · ');
   add('heroes',h,{filter:h.classType,pos:h.classType==='might'?0:1,group:race(h.faction),tag:role(h.classType),
     meta:tr(h.classLabel),desc:specialty(h),start,army:h.army,spec:tr(h.specName),specIcon:h.specIcon,
     related:[starting,specialty(h),tr(h.specName),...h.army.map(u=>tr(u.name)),...h.spells.map(s=>tr(s.name)),bio?.motto[lang]].join(' '),
     detail:()=>stats(stat(h,false))+title(tr(h.specName))+text(specialty(h))+
       title(t('Стартовые навыки','Starting skills'))+chips(start.map(v=>rel('skills/'+v.skill.slug,v.label,v.icon)))+
       (h.spells.length?title(t('Стартовые заклинания','Starting spells'))+chips(h.spells.map(s=>rel('spells/'+s.slug,tr(s.name),s.icon))):'')+
       title(t('Стартовая армия','Starting army'))+chips(h.army.map(u=>rel('units/'+u.slug,tr(u.name)+' × '+u.count,u.icon)))+
       (bio?title(t('История героя','Biography'))+'<blockquote>'+esc(bio.motto[lang])+'</blockquote>'+text(bio.story[lang]):'')});
 }
 const abilityMap=new Map();
 for(const u of db.units){
   for(const a of u.abilities){
     if(!abilityMap.has(a.slug))abilityMap.set(a.slug,{...a,units:[]});
     abilityMap.get(a.slug).units.push(u);
   }
   const tier=t('Ранг ','Tier ')+rank[u.tier];
   const form={base:t('Обычное','Base'),upgrade:t('Улучшение','Upgrade'),upgradeAlt:t('Альтгрейд','Alt. upgrade')};
   const summon=u.slug==='lava-larva';
   const group=join(race(u.faction),u.faction==='neutral'?'':summon?t('Призыв','Summon'):tier);
   add('units',u,{pos:(summon?100:u.tier*10)+['base','upgrade','upgradeAlt'].indexOf(u.variant),filter:String(u.tier),group,
     tag:u.faction==='neutral'||summon?tier:form[u.variant],meta:tr(u.abilities.find(a=>a.kind==='class')?.name),
     icons:u.abilities.filter(a=>a.kind!=='class').sort((a,b)=>Number(a.kind!=='ability')-Number(b.kind!=='ability')),
     mini:stat(u,true),related:u.abilities.map(a=>tr(a.name)+' '+tr(a.description)).join(' '),
     detail:()=>stats(stat(u,true))+Object.entries(kinds).map(([k,label])=>{
       const a=u.abilities.filter(a=>a.kind===k);
       return a.length?title(label)+a.map(v=>chunk(v.image,tr(v.name),tr(v.description),cost(v))).join(''):'';
     }).join('')});
 }
 for(const a of abilityMap.values()){
   const units=a.units.slice().sort((x,y)=>order.indexOf(x.faction)-order.indexOf(y.faction)||x.tier-y.tier);
   add('abilities',a,{fac:[...new Set(units.map(u=>u.faction))],filter:a.kind,tag:kind(a),
     meta:join(cost(a),t('Существ','Creatures')+' '+units.length),desc:tr(a.description),
     group:tr(a.name).slice(0,1).toLocaleUpperCase(),related:units.map(u=>tr(u.name)).join(' '),
     detail:()=>text(tr(a.description))+order.map(f=>{
       const group=units.filter(u=>u.faction===f);
       return group.length?title(race(f))+chips(group.map(u=>rel('units/'+u.slug,tr(u.name)+' · '+rank[u.tier],u.image))):'';
     }).join('')});
 }
 // Only entries assigned to one of the two in-game trees are playable.
 for(const l of db.laws.filter(l=>lanes[l.group_label])){
   const lawText=v=>{
     const s=v.english_description;
     if(en&&s?.includes('2,5%')&&s.includes('некромантии'))return 'All your heroes gain +2.5% Necromancy power.';
     return tr(s).replace(/сounterattack/g,'counterattack').replace(/(\d)\.(\d)\s+раз\(а\)/g,'$1,$2 раза').replace(/\s+damage(?=\s+к\s)/g,'').replace(/hero’s sight(?=\s+клет)/g,'радиус обзора героя');
   };
   const stage=t('Ступень ','Stage ')+rank[l.line_index];
   const levels=l.levels.map(v=>({cost:v.cost,num:v.level,copy:lawText(v)}));
   add('laws',{slug:l.law_id,name:l.english_name,image:l.image},{fac:l.faction_id,filter:l.group_label,
     group:join(race(l.faction_id),lanes[l.group_label],stage),pos:l.line_index*100+l.group_position,
     stage:l.line_index,threshold:l.unlock_count,levels,related:levels.map(v=>v.copy).join(' ')});
 }
 const family=s=>{
   if(s.slug.startsWith('skill-faction-'))return t('Фракционные','Faction skills');
   if(s.slug.startsWith('skill-magic-'))return t('Школы магии','Magic schools');
   if(['skill-battlemage','skill-mastery','skill-sorcery','skill-summoner','skill-wisdom'].includes(s.slug))return t('Магия','Magic');
   if(['skill-diplomacy','skill-economy','skill-enlightenment','skill-logistic','skill-scouting','skill-trainer'].includes(s.slug))return t('Приключения','Adventure');
   return t('Сражения','Combat');
 };
 for(const s of db.skills){
   const group=family(s),offers=(s.chances?.offers||[]).filter(o=>o.base_weight>0);
   const fac=s.slug.startsWith('skill-faction-')?offers[0]?.faction_id:null;
   const routes={fac,offers};
   const scope=fac?race(fac):offers.length===db.advancement.length?t('Все классы','All classes'):
     [...new Set(offers.map(o=>o.class_type))].length===1?role(offers[0].class_type):
     t('Недоступно','Unavailable')+' · '+order.slice(0,-1).filter(f=>!offers.some(o=>o.faction_id===f)).map(race).join(', ');
   const desc=n=>en?s.rawLevels?.find(x=>x.level===n)?.english_description||tr(s.ranks[n-1].description):engine.skillDescription(s,n);
   const copy=s.ranks.map((v,i)=>desc(i+1));
   const skillName=tr(s.name);
   add('skills',s,{...routes,group,meta:scope,tag:t('Перки','Perks'),
     desc:copy[0],icons:s.perks,related:[...copy,...s.perks.map(p=>tr(p.name)+' '+perkCopy(p))].join(' '),
     detail:()=>s.ranks.map((v,i)=>title(rank[i+1]+' · '+tr(v.name))+text(copy[i])+
       (i?'<div class="bk-options">'+perks(s,i+1).map(perkRow).join('')+'</div>':'')).join('')});
   for(const p of s.perks){
     add('perks',{...p,slug:p.id},{...routes,group:join(fac?race(fac):'',skillName),meta:skillName,
       pos:p.tier,tag:t('Ранг ','Rank ')+rank[p.tier],desc:perkCopy(p),
       detail:()=>text(perkCopy(p))+chips([rel('skills/'+s.slug,skillName,s.image)])+
         title(t('Другие перки этого ранга','Other perks at this rank'))+perks(s,p.tier).filter(v=>v!==p).map(perkRow).join('')});
   }
 }
 const classFac=c=>c.baseClasses[0].split('_')[1];
 const roles=c=>c.baseClasses.map(id=>role(id.split('_')[0])).join(' / ');
 for(const c of db.classes){
   const talents=c.talents.map(k=>db.talents.find(x=>x.slug===k));
   const req=talents.map(x=>tr(x.name)).join(' + ');
   add('classes',c,{fac:classFac(c),group:race(classFac(c)),meta:roles(c),desc:tr(c.description),pair:talents,related:req,
     pos:c.baseClasses.length>1?2:Number(c.baseClasses[0].startsWith('magic')),
     detail:()=>text(tr(c.description))+title(t('Нужны оба таланта','Requires both talents'))+
       talents.map(v=>chunk(v.image,tr(v.name),tr(v.description))).join('')+
       chips(talents.map(v=>rel('talents/'+v.slug,tr(v.name),v.image)))});
 }
 for(const v of db.talents){
   const classes=db.classes.filter(c=>c.talents.includes(v.slug));
   const related=classes.map(c=>tr(c.name)).join(' · ');
   add('talents',v,{fac:classes.map(classFac),group:modes.classes[1],meta:names.classes+' · '+classes.length,
     desc:tr(v.description),related,detail:()=>text(tr(v.description))+title(names.classes)+
       chips(classes.map(c=>rel('classes/'+c.slug,join(race(classFac(c)),tr(c.name)),c.image)))});
 }
 for(const a of db.artifacts){
   const set=db.sets.find(s=>s.id===a.setId);
   const items=set?db.artifacts.filter(b=>b.setId===a.setId&&b!==a):[];
   const group=tr(a.slotLabel);
   const desc=tr(a.summary);
   add('artifacts',a,{slot:a.slot,filter:a.rarity,group,meta:group,tag:rarity[a.rarity],desc,foot:tr(a.setName),related:tr(a.setName),
     detail:()=>text(desc)+(set?title(tr(set.name))+set.tiers.map(v=>chunk('',t('Предметов ','Pieces ')+v.piecesRequired,tr(v.text))).join('')+
       chips(items.map(b=>rel('artifacts/'+b.slug,tr(b.name),b.image))):'')});
 }
 for(const s of db.spells.filter(x=>!x.slug.endsWith('-special'))){
   const upgraded=db.spells.find(x=>x.slug===s.slug+'-special');
   const levels=x=>spellLevels(x).map((_,i)=>({mana:engine.spellMana(db,x,i+1),copy:spellCopy(x,i+1)}));
   const variants=[s,upgraded].filter(Boolean).map(x=>[x,levels(x)]);
   const first=variants[0][1][0];
   add('spells',s,{filter:s.school,group:tr(schools[s.school]),pos:s.tier,meta:tr(schools[s.school]),
     desc:first.copy,tag:t('Ранг ','Tier ')+rank[s.tier],foot:[...new Set(variants[0][1].map(x=>x.mana))].join(' → ')+t(' маны',' mana'),
     related:upgraded?tr(upgraded.name):'',detail:()=>variants.map(([x,levels])=>
       (variants.length>1?title(tr(x.name)):'')+levels.map((v,i)=>chunk('',join(t('Уровень ','Level ')+(i+1),t('Мана ','Mana ')+v.mana),v.copy)).join('')).join('')});
 }
 function symbols(x){
   const units=x.section==='units';
   return '<span class="bk-icons">'+x.icons.map(p=>{
     const id=units?'abilities/'+p.slug:'perks/'+p.id;
     const badge=units&&p.kind==='ability'?'<b>'+esc(p.focus)+'</b>':'';
     return '<button class="bk-symbol" data-book-tip="'+esc(id)+'" aria-label="'+esc(join(tr(p.name),units?cost(p):''))+'">'+image(p.image)+badge+'</button>';
   }).join('')+'</span>';
 }
 function lawCard(x){
   const levels=x.levels.map(v=>'<div class="bk-law-level"><b>'+rank[v.num]+'</b><span>'+rich(v.copy)+'</span>'+
     '<strong aria-label="'+t('Цена ','Cost ')+esc(v.cost)+'">'+esc(v.cost)+'<i aria-hidden="true"></i></strong></div>');
   return '<article class="bk-law" data-book-law="'+esc(x.id)+'"><header>'+image(x.image)+'<strong>'+esc(x.name)+'</strong></header><div>'+levels.join('')+'</div></article>';
 }
 function heroCard(x){
   const skills=x.start.map(v=>'<span>'+image(v.icon)+esc(v.label)+'</span>').join('');
   const army=x.army.map(u=>'<span title="'+esc(tr(u.name))+'">'+image(u.icon,tr(u.name))+esc(u.count)+'</span>').join('');
   return '<button class="bk-card" data-book-open="'+esc(x.id)+'"><span class="bk-head">'+image(x.image)+
     '<span><strong>'+esc(x.name)+'</strong><small>'+esc(x.meta)+' · <b>'+esc(x.tag)+'</b></small>'+
     '<span class="bk-spec-name" title="'+esc(x.spec)+'">'+esc(x.spec)+'</span></span>'+image(x.specIcon)+'</span>'+
     '<span class="bk-copy">'+rich(x.desc)+'</span>'+
     '<span class="bk-start" role="group" aria-label="'+t('Стартовые навыки','Starting skills')+'">'+skills+'</span>'+
     '<span class="bk-army" role="group" aria-label="'+t('Стартовая армия','Starting army')+'">'+army+'</span></button>';
 }
 const cachedCards=new Map();
 function card(x){
   if(!cachedCards.has(x.id))cachedCards.set(x.id,renderCard(x));
   return cachedCards.get(x.id);
 }
 function renderCard(x){
   if(x.section==='heroes')return heroCard(x);
   if(['artifacts','spells'].includes(x.section)){
     const price=x.section==='spells'?'<b class="mana-price">'+esc(x.foot)+'</b>':'';
     const extra=x.section==='artifacts'?'<span class="bk-set">'+esc(x.foot||'')+'</span>':'';
     return '<button class="bk-card" data-book-open="'+esc(x.id)+'"><span class="bk-head">'+image(x.image)+
       '<span><strong>'+esc(x.name)+'</strong><small>'+esc(join(x.meta,x.tag))+'</small>'+price+'</span></span>'+
       '<span class="bk-copy">'+rich(x.desc)+'</span>'+extra+'</button>';
   }
   if(x.section==='talents')return '<button class="bk-card" data-book-open="'+esc(x.id)+'" data-book-tip="'+esc(x.id)+'"><span class="bk-head">'+image(x.image)+'<strong>'+esc(x.name)+'</strong></span><span class="bk-copy">'+rich(x.desc)+'</span></button>';
   const pair=x.pair?'<span class="bk-pair">'+x.pair.map(v=>'<span>'+image(v.image)+esc(tr(v.name))+'</span>').join('<b>+</b>')+'</span>':'';
   const mini=x.mini?'<span class="bk-mini">'+x.mini.map(([label,value],i)=>'<span title="'+esc(label)+'">'+image('game/stat-icons/'+['attack','defence','health','damage','speed','initiative','luck','morale'][i]+'.png',label)+'<b>'+esc(value)+'</b></span>').join('')+'</span>':'';
   if(x.icons){
     const label=t('Перки II и III рангов','Rank II and III perks');
     return '<article class="bk-card"><button class="bk-launch" data-book-open="'+esc(x.id)+'"><span class="bk-head">'+image(x.image)+
       '<span><strong>'+esc(x.name)+'</strong><small>'+esc(join(x.meta,x.section==='units'?x.tag:''))+'</small></span></span>'+
       (x.desc?'<span class="bk-copy">'+rich(x.desc)+'</span>':'')+mini+'</button>'+
       '<div class="bk-extras">'+(x.section==='skills'?'<small>'+label+'</small>':'')+symbols(x)+'</div></article>';
   }
   const hint=x.section==='perks'?' data-book-tip="'+esc(x.id)+'"':'';
   return '<button class="bk-card" data-book-open="'+esc(x.id)+'"'+hint+'><span class="bk-head">'+image(x.image)+
     '<span><strong>'+esc(x.name)+'</strong><small>'+esc(x.meta)+'</small></span></span>'+
     '<span class="bk-copy">'+rich(x.desc)+'</span>'+pair+
     '<span class="bk-bottom"><span>'+esc(x.tag||x.group)+'</span><span aria-hidden="true">→</span></span></button>';
 }
 const button=(key,value,label,selected,n)=>'<button data-'+key+'="'+esc(value)+'" aria-pressed="'+selected+'">'+esc(label)+(n==null?'':' <small>'+n+'</small>')+'</button>';
 function render({type,mode,query,faction,filter}){
   const section=mode==='alt'&&modes[type]?({skills:'perks',classes:'talents'})[type]:type;
   const list=rows.filter(x=>x.section===section);
   const hasFac=list.some(x=>x.fac);
   const includes=(x,f)=>Array.isArray(x.fac)?x.fac.includes(f):x.fac===f;
   const search=norm(query);
   const selected=list.filter(x=>{
     if(type==='artifacts'&&mode&&mode!=='main'&&mode!==x.slot)return false;
     if(!x.search.includes(search))return false;
     if(x.offers&&(faction||filter))return x.offers.some(o=>(!faction||o.faction_id===faction)&&(!filter||o.class_type===filter));
     return (!faction||!x.fac||includes(x,faction))&&(!filter||x.filter===filter);
   });
   const groups=new Map();
   for(const x of selected){
     if(!groups.has(x.group))groups.set(x.group,[]);
     groups.get(x.group).push(x);
   }
   function compare([label,a],[other,b]){
     const x=a[0],y=b[0];
     if(['heroes','units','classes','laws'].includes(section)){
       return order.indexOf(x.fac)-order.indexOf(y.fac)||(section==='laws'?Number(x.filter==='Faction')-Number(y.filter==='Faction'):0)||x.pos-y.pos;
     }
     if(section==='skills')return Number(!x.fac)-Number(!y.fac);
     return alpha.compare(label,other);
   }
   const tabs='<div class="bk-tabs">'+Object.entries(names).map(([k,label])=>button('codex-type',k,label,k===type,rows.filter(x=>x.section===k).length)).join('')+'</div>';
   const sub=modes[type]?'<div class="bk-switch">'+modes[type].map((s,i)=>button('book-mode',i?'alt':'main',s,(mode==='alt')===!!i,i?rows.filter(x=>x.section===(type==='skills'?'perks':'talents')).length:null)).join('')+'</div>':'';
   const filters=type==='artifacts'?rarity:filterLabels[type];
   const slots=type==='artifacts'?'<div class="bk-races">'+button('book-slot','',t('Все слоты','All slots'),!mode||mode==='main')+Object.entries(filterLabels.artifacts).map(([id,label])=>button('book-slot',id,label,id===mode)).join('')+'</div>':'';
   const category=type==='artifacts'?t('Редкость','Rarity'):t('Категория','Category');
   const all=type==='artifacts'?t('Любая редкость','All rarities'):t('Все категории','All categories');
   const menu=filters?'<select id="book-filter" aria-label="'+category+'"><option value="">'+all+'</option>'+
      Object.entries(filters).map(([v,label])=>'<option value="'+esc(v)+'" '+(v===filter?'selected':'')+'>'+esc(label)+'</option>').join('')+'</select>':'';
   const races=hasFac?'<div class="bk-races">'+button('book-race','',t('Все фракции','All factions'),!faction)+
     order.filter(f=>list.some(x=>includes(x,f))).map(f=>button('book-race',f,race(f),faction===f)).join('')+'</div>':'';
   const ordered=[...groups].sort(compare);
   for(const [,entries] of ordered)entries.sort((a,b)=>a.pos-b.pos||alpha.compare(a.name,b.name));
   function renderGroup([label,entries]){
     const heading=section==='talents'?'':'<h2>'+esc(label)+' <small>'+entries.length+'</small></h2>';
     return '<section class="bk-group">'+heading+'<div class="bk-grid">'+entries.map(card).join('')+'</div></section>';
   }
   function renderLaws(factionId){
     const entries=ordered.filter(([,items])=>items[0].fac===factionId);
     if(!entries.length)return '';
     const branches=Object.keys(lanes).filter(key=>!filter||key===filter);
     const stages=[...new Set(entries.map(([,items])=>items[0].stage))].sort((a,b)=>a-b);
     const headings=branches.map(key=>'<h3>'+esc(lanes[key])+'</h3>').join('');
     const content=stages.map(stage=>{
       const groups=entries.filter(([,items])=>items[0].stage===stage);
       const threshold=groups[0][1][0].threshold;
       const caption=threshold?t('Порог открытия ','Unlock threshold ')+threshold:t('Доступно сразу','Available immediately');
       const columns=branches.map(key=>groups.find(([,items])=>items[0].filter===key)?.[1]||[]);
       const count=Math.max(...columns.map(column=>column.length));
       const lines=[];
       for(let row=0;row<count;row++){
         for(const column of columns)lines.push(column[row]?lawCard(column[row]):'<div></div>');
       }
       return '<h4>'+t('Ступень ','Stage ')+rank[stage]+' <small>'+caption+'</small></h4>'+lines.join('');
     });
     return '<section class="bk-laws"><h2>'+esc(race(factionId))+'</h2><div class="bk-law-columns" style="--branches:'+branches.length+'">'+headings+content.join('')+'</div></section>';
   }
   const sections=section==='laws'?order.map(renderLaws).join(''):ordered.map(renderGroup).join('');
   return '<div class="bk" data-category="'+section+'"><div class="bk-bar">'+tabs+'<div class="bk-controls">'+sub+
     '<input type="search" id="codex-search" aria-label="'+t('Поиск в энциклопедии','Search encyclopedia')+'" placeholder="'+t('Название, способность или эффект…','Name, ability or effect…')+'" value="'+esc(query)+'">'+menu+
     '<span class="bk-count" role="status">'+selected.length+' / '+list.length+'</span></div>'+races+slots+'</div>'+
     '<div class="bk-list" aria-label="'+t('Карточки. Перемещение стрелками','Cards. Use arrow keys to navigate')+'">'+(sections||'<div class="bk-empty">'+t('Совпадений нет. Измените запрос или фильтр.','No results. Try another search or filter.')+'</div>')+'</div></div>';
 }
 function detail(id){
   const x=index.get(id);
   if(!x?.detail)return null;
   const meta=[...new Set([x.section==='abilities'?'':x.group,x.meta,x.section==='skills'?'':x.tag].flatMap(v=>v.split(' · ')).filter(Boolean))].join(' · ');
   return {name:x.name,body:'<div class="bk-detail"><div class="bk-identity">'+image(x.image)+'<strong>'+esc(meta)+'</strong></div>'+x.detail()+'</div>'};
 }
 function tip(id){
   const x=index.get(id);
   return x?'<strong>'+esc(x.name)+'</strong><small>'+esc(join(x.tag,x.meta))+'</small>'+text(x.desc):'';
 }
 return {render,detail,rows,tip};
};
