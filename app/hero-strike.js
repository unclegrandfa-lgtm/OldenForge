/* SPDX-License-Identifier: MIT
 * Heroic Strike rules pinned to game build 27416097 (0.82.24).
 * The formula and source references are documented in source/HERO-STRIKE.md.
 */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else factory().install(root.Engine);})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const RULES=Object.freeze({build:'27416097',base:30,combat:[0,20,25,30],growth:.2,mighty:.1,blademaster:10,attributeDamage:2,orb:10,law:20,execution:.15});
 const n=x=>Number(x)||0,clamp=(x,a,b)=>Math.max(a,Math.min(b,n(x)));
 function activePerks(db,side){
  const result=new Set();for(const skill of db.skills){const rank=n(side.skills?.[skill.slug]);if(!rank)continue;
   const seal=side.perkActivation?.[skill.slug]!==false&&Object.values(side.equipment||{}).some(id=>(db.mechanics?.artifacts[id]?.bonuses||[]).some(b=>b.type==='heroTemporallyActiveSubSkills'&&b.parameters?.[0]?.replaceAll('_','-')===skill.slug));
   skill.perks.forEach((p,i)=>{if(rank>=(p.tier||(i<3?2:3))&&((side.perks||[]).includes(p.name)||seal))result.add(p.id);});
  }return result;
 }
 function install(E){
  // Zero means "follow the current stack". Only persist a positive override after explicit input.
  E.setInitialCount=function(side,value){
   const combat=side.combat??={};
   combat.initialCount=Math.floor(clamp(value,0,10000000));
   combat.initialCountManual=combat.initialCount>0;
  };
  E.initialStackCount=(side,current=side.count)=>Math.floor(clamp(side.combat?.initialCount,0,10000000))||Math.floor(n(current));
  E.heroStrikeRules=RULES;E.activePerkIds=activePerks;
  E.battleLoadouts=(sides,context={})=>context.includeArtifacts===false?sides.map(s=>({...s,equipment:{},artifactLevels:{}})):sides;
  const creatureHit=E.hit,creatureExchange=E.exchange;
  E.hit=function(db,a,d,context={}){[a,d]=E.battleLoadouts([a,d],context);return creatureHit(db,a,d,context);};
  E.exchange=function(db,a,d,context={}){[a,d]=E.battleLoadouts([a,d],context);return creatureExchange(db,a,d,context);};
  E.heroStrike=function(db,attacker,defender,context={}){
   [attacker,defender]=E.battleLoadouts([attacker,defender],context);const potential=context.potential===true;
   const a=E.unitStats(db,attacker,defender),d=E.unitStats(db,defender,attacker),hero=db.heroes.find(h=>h.slug===attacker.hero),perks=activePerks(db,attacker),defPerks=activePerks(db,defender),level=Math.floor(clamp(attacker.level||1,1,50));
   const effects=[],notes=[],baseTerms=[];const add=(id,name,kind,details,metric='',status='applied',image)=>effects.push({id,side:0,name,kind,details:Array.isArray(details)?details:[details],metric,status,image,delta:0});
   const base=(id,name,kind,value,detail,image)=>{if(!value)return;baseTerms.push({name,value});add(id,name,kind,detail||('+'+Number(value.toFixed(1)).toLocaleString('ru-RU')+' к базе'),'+'+value+' к базе','applied',image);};
   base('hero:base','Базовый удар героя','hero',RULES.base,'База до навыков, талантов и предметов.',hero.image);
   const rank=Math.floor(clamp(attacker.skills?.['skill-battle-artistry'],0,3));if(rank)base('hero:combat','Ратное дело','skill',RULES.combat[rank],['Основы','Продвинутый','Экспертный'][rank-1]+': +'+RULES.combat[rank]+' к базе.',db.skills.find(k=>k.slug==='skill-battle-artistry')?.image);
   if((attacker.talents||[]).includes('blademaster'))base('hero:talent','Фехтовальщик','talent',RULES.blademaster,null,db.talents.find(t=>t.slug==='blademaster')?.image);
   if(perks.has('wisdom_4'))base('hero:wisdom','Практика заклинаний','skill',10);
   const specIds=new Set(['human_hero_9','demon_hero_5','dungeon_hero_3']);
   const specialist=specIds.has(hero.atlasId)||['old-lord-mandall','curson-duke-of-rage','stinger','tolketh'].includes(hero.slug);
   if(specialist&&attacker.specialization!==false){const term=hero.scaling?.terms?.find(t=>t.subject==='hero'&&t.param==null),first=term?.firstStepLevel||7,step=term?.levelStep||6,count=level<first?0:1+Math.floor((level-first)/step),amount=n(term?.base??10)+count*n(term?.increment??5);base('hero:spec',hero.specName||hero.name,'specialization',amount,'Специализация: 10 + 5 × '+count+' = '+amount+' к базе.',hero.specIcon);notes.push(hero.slug==='old-lord-mandall'?'Разящий удар: последующее усиление получаемого целью урона не применяется к этому же удару.':hero.slug==='stinger'?'Ядовитый удар: урон яда следующих раундов не входит в немедленный результат.':hero.slug==='tolketh'?'Звёздное замедление: снижение скорости цели относится к её следующим действиям.':'Устрашающий удар: снижение инициативы цели относится к её следующим действиям.');}
   const owned=[...new Set(Object.values(attacker.equipment||{}))],itemLevel=id=>clamp(attacker.artifactLevels?.[id]||1,1,db.mechanics?.artifacts[id]?.max_level||1);
   if(owned.includes('orb-of-destruction-artifact')){const item=db.artifacts.find(x=>x.slug==='orb-of-destruction-artifact');base('hero:orb',item.name,'artifact',RULES.orb*itemLevel(item.slug),null,item.image);}
   if(hero.faction==='nature'&&attacker.laws?.fraction_law_nature_25>0)base('hero:law','Сила природы','law',RULES.law);
   const attributeSum=['attack','defence','spellPower','intelligence'].reduce((sum,k)=>sum+n(a.hero[k]),0);
   if(attacker.subclass==='protector-of-jadame'&&hero.faction==='dungeon'&&hero.classType==='might')base('hero:class','Защитник Джадама','subclass',RULES.attributeDamage*attributeSum,'2 × ('+['attack','defence','spellPower','intelligence'].map(k=>Number(n(a.hero[k]).toFixed(3))).join(' + ')+') = '+Number((RULES.attributeDamage*attributeSum).toFixed(3))+' к базе. Итоговые характеристики включают навыки, таланты и экипировку.',db.classes.find(c=>c.slug==='protector-of-jadame')?.image);
   const spent=clamp(attacker.combat?.focusSpent,0,100),growth=RULES.growth+(perks.has('battle_artistry_4')?RULES.mighty:0)+(perks.has('faction_nature_new_5')?.05*spent:0),growthFactor=1+growth*(level-1),baseDamage=baseTerms.reduce((sum,t)=>sum+t.value,0);
   if(perks.has('battle_artistry_4'))add('hero:mighty','Мощный удар','skill','Рост за уровень повышен с 20% до 30%.','+10 п.п. к росту');
   if(perks.has('faction_nature_new_5'))add('hero:burst','Прилив сил','faction','Зарядов потрачено до удара: '+spent+'. +5 п.п. к росту за заряд.',spent?'+'+(5*spent)+' п.п. к росту':'Нет потраченных зарядов',spent?'applied':'inactive');
   let reductionFactor=Math.max(0,1+n(d.inDmgMods?.hero_strike_damage));
   if(defPerks.has('resistance_4')&&defender.skills?.['skill-first-aid']>0)reductionFactor=Math.max(0,reductionFactor-.2);
   if(reductionFactor!==1){const row={id:'hero:protection',side:1,name:'Защитное волшебство / защита от удара героя',kind:'skill',details:['Входящий урон удара героя ×'+reductionFactor.toFixed(3)],metric:'×'+reductionFactor.toFixed(3),status:'applied',delta:0};effects.push(row);}
   const lucky=attacker.combat?.heroLucky||'normal',luckFactor=lucky==='lucky'?1.5:lucky==='unlucky'?.5:1;
   if(luckFactor!==1)add('hero:luck','Режим удара','context','Удача задана вручную, случайный бросок не гарантируется.','×'+luckFactor);
   if((attacker.talents||[]).includes('fortune-s-chosen')){add('hero:fortune','Избранник фортуны','talent','Изменяет шанс удачного удара или сброса восстановления. Не делает каждый удар удачным.','Шанс ×2','info');notes.push('Вероятность случайных срабатываний героя не подменяется шансом удачи выбранного существа. Выберите удачный удар вручную для проверки такого исхода.');}
   if(attacker.subclass==='heaven-s-fury'){add('hero:aoe','Гнев небес','subclass','Тот же урон каждой цели в радиусе одного гекса. Здесь выбран один отряд.','Область 1 гекс','info');notes.push('Потери соседних отрядов не суммируются: их состав и расположение не заданы.');}
   const extraKillLevel=owned.includes('excalibur-artifact')?itemLevel('excalibur-artifact'):0,extraKills=d.tier<=7&&!d.immuneExtraKills?extraKillLevel:0;
   if(extraKillLevel)add('hero:excalibur','Экскалибур','artifact',d.tier>7?'Цель выше 7-го тира: дополнительные убийства не действуют.':d.immuneExtraKills?'Цель защищена от дополнительных убийств.':'Дополнительно убивает '+extraKills+' существ после урона.',extraKills?'+'+extraKills+' существ':'Не действует',extraKills?'applied':'inactive',db.artifacts.find(x=>x.slug==='excalibur-artifact')?.image);
   const repeats=owned.filter(id=>db.artifacts.find(x=>x.slug===id)?.setId==='legendary_hero_item_set').length>=3?2:1;
   if(repeats===2)add('hero:set','Герой сказаний · 3 предмета','set','Эффекты удара применяются дважды. Потери пересчитываются последовательно.','2 применения');
   const manaRestored=owned.includes('caduceus-artifact')?4*itemLevel('caduceus-artifact')*repeats:0;if(manaRestored)add('hero:mana','Кадуцей','artifact','Восстанавливает ману после применения. Не является уроном.','+'+manaRestored+' маны','info',db.artifacts.find(x=>x.slug==='caduceus-artifact')?.image);
   const initialCount=E.initialStackCount(defender,d.count),execution=perks.has('battle_artistry_1');
   const manualFactor=Math.max(0,1+clamp(attacker.damageBonus,-100,1000)/100)*Math.max(0,1-clamp(defender.reduction,0,100)/100),factor=growthFactor*reductionFactor*luckFactor*manualFactor,perHit=E.round(Math.max(0,baseDamage*factor));
   if(manualFactor!==1)add('hero:manual','Ручные поправки боя','context','Дополнительный урон и снижение урона из условий боя.','×'+manualFactor.toFixed(3));
   let remaining=potential?Infinity:d.totalHp,total=0,totalExecution=0,totalExtra=0,deferred=0,protectionSpent=!!defender.combat?.protectionSpent;const hits=[];
   for(let i=0;i<repeats&&remaining>0;i++){
    if(potential){total+=perHit;hits.push({number:i+1,damage:perHit,strikeKills:0,extraKills:0,execution:0,survivors:null});continue;}
    let damage=perHit;if(d.maxInDmg>0)damage=Math.min(damage,d.maxInDmg);if(d.stacksToLeave>0)damage=Math.min(damage,Math.max(0,remaining-(d.stacksToLeave-1)*d.hp-1));
    let protectedNow=false;if(d.overkillProtection&&!protectionSpent&&damage>=remaining){damage=Math.min(damage,Math.max(0,remaining-(Math.ceil(remaining/d.hp)-1)*d.hp-1));protectionSpent=true;protectedNow=true;}
    if(d.deferDamage){deferred+=damage;hits.push({number:i+1,damage:0,deferred:damage,strikeKills:0,extraKills:0,execution:0,survivors:Math.ceil(remaining/d.hp)});continue;}
    const before=Math.ceil(remaining/d.hp);
    damage=Math.min(damage,remaining);remaining=Math.max(0,remaining-damage);
    const afterStrike=Math.ceil(remaining/d.hp),strikeKills=before-afterStrike;
    let extraDamage=Math.min(remaining,extraKills*d.hp);if(protectedNow)extraDamage=0;remaining-=extraDamage;totalExtra+=extraDamage;
    const survivors=Math.ceil(remaining/d.hp);let executed=0;if(execution&&!d.immuneExtraKills&&!protectedNow&&remaining>0&&survivors<=initialCount*RULES.execution){executed=survivors;totalExecution+=remaining;damage+=remaining;remaining=0;}
    total+=damage+extraDamage;hits.push({number:i+1,damage:damage+extraDamage,strikeKills,extraKills:afterStrike-survivors,execution:executed,survivors:Math.ceil(remaining/d.hp)});
   }
   const strikeKills=hits.reduce((sum,h)=>sum+h.strikeKills,0),artifactKills=hits.reduce((sum,h)=>sum+h.extraKills,0),
         executionKills=hits.reduce((sum,h)=>sum+h.execution,0),executionThreshold=Math.floor(initialCount*RULES.execution);
   if(execution)add('hero:execution','Казнь','skill','Порог: не более '+executionThreshold+' существ от начальных '+initialCount+'. Дополнительные убийства: '+executionKills+'.',totalExecution?'Сработала':'Порог не достигнут',totalExecution?'applied':'inactive');
   if(perks.has('battle_artistry_6'))add('hero:confuse','Дезориентирующий удар','skill','Снижает число контратак цели после удара. Контратаки на сам удар героя нет.','−1 контратака','info');
   if(perks.has('battle_artistry_2'))add('hero:revenge','Месть','skill','Повтор доступен после первой гибели дружественного отряда за раунд. В этот прогноз не добавляется автоматически.','Условный повтор','info');
   if(perks.has('battle_artistry_5'))add('hero:thrill','Боевой азарт','skill',remaining===0&&d.count?'Гибель цели разрешает дополнительное использование в этом раунде.':'Дополнительное использование доступно только после убийства цели.','Условный повтор','info');
   if(perks.has('leadership_6'))add('hero:inspire','Вдохновляющий удар','skill','Сброс восстановления — отдельный случайный эффект после удара.','Не добавляет урон','info');
   if(d.immuneExtraKills)notes.push('Иммунитет к дополнительным убийствам: Экскалибур и Казнь не добавляют мгновенные потери.');

   if(d.deferDamage&&!potential)notes.push('Урон отложен на следующий раунд; немедленные потери отсутствуют.');
   const killed=potential?0:d.count-Math.ceil(remaining/d.hp),steps=[{label:'База',value:baseDamage,expression:baseTerms.map(t=>t.value).join(' + ')},{label:'Рост по уровню',value:growthFactor,expression:'1 + '+Number((growth*100).toFixed(3))+'% × ('+level+' − 1)'},{label:'Один удар',value:perHit,expression:baseDamage.toFixed(2)+' × '+growthFactor.toFixed(3)+' × '+(reductionFactor*luckFactor*manualFactor).toFixed(3)},{label:'Итог',value:total,expression:potential?perHit+' × '+repeats+'; полный потенциал без ограничений цели':hits.length+' применение; фактический урон ограничен здоровьем цели'}];
   const logs=steps.map(s=>s.label+': '+s.expression+' = '+s.value.toFixed(3));
   const excaliburEffect=effects.find(e=>e.id==='hero:excalibur');
   if(potential){notes.push('Потенциал не зависит от численности, HP и защиты выбранного противника. Дополнительные убийства не переводятся в урон по условному существу.');if(excaliburEffect){excaliburEffect.status='info';excaliburEffect.metric='Доп. убийства — в бою';}}
   if(excaliburEffect&&extraKills>0&&totalExtra===0&&!potential){excaliburEffect.status='inactive';excaliburEffect.metric='Нет доп. убийств';excaliburEffect.details.push(remaining===0?'Цель погибла от обычного урона удара.':'Дополнительные убийства не применились в этих условиях.');}
   const setEffect=effects.find(e=>e.id==='hero:set');
   if(setEffect&&hits.length<repeats){setEffect.metric='×2 эффекты';setEffect.details.push('Дополнительное применение урона отсутствует: цель уже уничтожена.');}
   const statClass=attacker.subclass==='protector-of-jadame'&&hero.faction==='dungeon'&&hero.classType==='might';
   for(const source of [...E.effectSources(db,attacker,defender,0),...E.effectSources(db,defender,attacker,1)]){
    const statOps=source.ops.filter(op=>op.target==='hero'&&['attack','defence','spellPower','intelligence','offencePer','defencePer','spellPowerPer','intelligencePer'].includes(op.key)&&((source.side===0&&!op.enemy)||(source.side===1&&op.enemy)));
    if(statOps.length&&source.status==='applied')effects.push({...source,id:'hero:attributes:'+source.id,metric:statClass?'Учтено в статах':'Не меняет этот удар',status:statClass?'applied':'info',details:[...source.details,statClass?'Учитывается в итоговых характеристиках; бонус подкласса к базе уже содержит эту прибавку.':'Эта характеристика не меняет обычный удар героя.'],delta:0});
   }
   const knownPerks=new Set(['battle_artistry_1','battle_artistry_2','battle_artistry_4','battle_artistry_5','battle_artistry_6','wisdom_4','leadership_6','faction_nature_new_5']);
   for(const skill of db.skills)for(const p of skill.perks)if(perks.has(p.id)&&!knownPerks.has(p.id)&&/удар[ао]? героя/i.test(p.description||''))add('hero:unmodeled:'+p.id,p.name,'skill',p.description,'Отдельное условие','unsupported',p.image);
   if(String(db.meta.build)!==RULES.build)notes.push('Правила удара героя закреплены за сборкой '+RULES.build+'. Текущая база отличается и требует сверки формулы.');
   // Compare the same two loadouts before the HP cap. The stance is already in a.hero.
   const stanceActive=!!(hero.faction==='dungeon'&&attacker.skills?.['skill-faction-dungeon']&&['attack','defence','spellPower'].includes(attacker.combat?.stance));
   let stanceDamage=0;
   if(stanceActive&&statClass){
    const neutral=E.unitStats(db,{...attacker,combat:{...attacker.combat,stance:''}},defender).hero;
    const before=['attack','defence','spellPower','intelligence'].reduce((sum,k)=>sum+n(neutral[k]),0);
    const neutralBase=baseDamage-RULES.attributeDamage*(attributeSum-before);
    stanceDamage=(perHit-E.round(Math.max(0,neutralBase*factor)))*repeats;
   }
   return{kind:'hero',strikeKills,artifactKills,executionKills,executionThreshold,executionAvailable:execution,artifactAvailable:!!extraKillLevel,stanceActive,scalesWithStats:statClass,stanceDamage,potential,potentialDamage:perHit*repeats,appliedDamage:potential?null:total,targetHpLimit:potential?null:d.totalHp,a,d,low:total,high:total,avg:total,expected:total,multiplier:factor,baseDamage,growth,growthFactor,attributeSum,perHit,hits,extraDamage:totalExtra,executionDamage:totalExecution,manaRestored,focusCost:1,noRetaliation:true,retaliationLow:0,retaliationHigh:0,killedMin:killed,killedMax:killed,strikes:hits.length,plannedStrikes:repeats,luckChance:null,moraleChance:null,effects,steps,logs,notes,initialCount,deferredLow:deferred,deferredHigh:deferred,components:[{type:'Удар героя',baseLow:baseDamage,baseHigh:baseDamage,factor,low:total,high:total,tags:['hero_strike_damage']}]};
  };
  E.heroStrikePotential=function(db,attacker,context={}){const hero=db.heroes[0],unit=db.units.find(u=>u.slug==='esquire')||db.units[0],target={hero:hero.slug,unit:unit.slug,count:1,level:1,stats:{attack:0,defence:0,spellPower:0,intelligence:0,luck:0,morale:0},skills:{},equipment:{},perks:[],talents:[],laws:{},combat:{},active:{},supports:[],armyFactions:[],specialization:false};return E.heroStrike(db,{...attacker,damageBonus:0},target,{...context,potential:true});};
  return E;
 }
 return{install,RULES,activePerks};
});
