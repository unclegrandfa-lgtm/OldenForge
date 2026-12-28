/* Data-driven combat effects. Source data: game build 27416097. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.CombatEffects=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const num=x=>Number(x)||0,clamp=(x,a,b)=>Math.max(a,Math.min(b,num(x)));
 const map={offence:'attack',moral:'morale',damage_min:'damageMin',damage_max:'damageMax',spell_power:'spellPower'};
 const key=x=>map[x]||x.replace(/_([a-z])/g,(_,c)=>c.toUpperCase());
 const labels={attack:'атака',defence:'защита',hp:'здоровье',damageMin:'мин. урон',damageMax:'макс. урон',spellPower:'сила магии',intelligence:'знания',morale:'боевой дух',luck:'удача',speed:'скорость',initiative:'инициатива',armorPen:'пробивание защиты',attackPen:'снижение атаки',crit:'усиление удачного удара',critChanceModifier:'шанс удачи за очко',additionalActionChanceModifier:'шанс духа за очко',outAllDmgMod:'исходящий урон',inAllDmgMod:'входящий урон',heroOffenceModifier:'добавочная доля атаки героя',heroDefenceModifier:'добавочная доля защиты героя',heroSpellPowerModifier:'доля силы магии героя в атаке',heroIntelligenceModifier:'доля знаний героя в защите',alwaysMinDmg:'всегда минимальный урон',alwaysMaxDmg:'всегда максимальный урон',alwaysTakeMinDmg:'получение минимального урона',alwaysTakeMaxDmg:'получение максимального урона',overkillProtection:'защита от гибели',numCounters:'число ответов',ignoreFractionsCount:'игнорирование смешения фракций',manaCostBonus:'изменение стоимости маны',heroicStrikeDamagePerLevelBonus:'рост урона удара героя за уровень'};
 Object.assign(labels,{expPerBonus:'получаемый опыт',roadPerBonus:'движение по дороге',energyPerRoundBonus:'концентрация за раунд',landscapePenaltyPerBonus:'штраф местности',viewRadius:'обзор',diplomacyEfficiencyPerBonus:'дипломатия',necromancyPerBonus:'некромантия'});
 Object.assign(labels,{ignoreAbilityActionCost:'способности не расходуют действие',vampirismHealMultiplier:'исцеление вампиризмом',minAllowedMagicRank:'минимальный доступный ранг заклинаний',alwaysCounter:'всегда отвечает на удар',immuneExtraKills:'защита от дополнительной гибели существ',magicCdBonus:'изменение перезарядки заклинаний',finalAbilityDamageBonusPercent:'итоговый урон способностей',outComingBuffDuration:'длительность усилений от героя, раунды',outComingDebuffDuration:'длительность ослаблений от героя, раунды'});
 const tagsLabel={melee_attack:'ближний бой',shoot_attack:'выстрел',range_attack:'атака на расстоянии',basic_attack:'обычная атака',counter_attack:'контратака',magic_damage:'магический урон',normal_damage:'физический урон',ability:'способность',all:'весь урон'};
 Object.assign(labels,{manaBonus:'максимум маны',manaBonusPercent:'максимум маны',movementBonus:'очки движения',movementPerBonus:'очки движения',magicAttackPerBonus:'магический урон героя',mixedFactionMorale:'дух за состав армии',doubleShot:'двойной выстрел',duelist:'стрельба без штрафа вблизи',ignoreShootDmgBuff:'выстрел без штрафа дистанции',ignoreShootingBlock:'стрельба рядом с врагом',immuneToMagic:'невосприимчивость к магическому урону',immuneToDebuffs:'невосприимчивость к ослаблениям',neutralLuck:'нейтральная удача',neutralMorale:'нейтральный дух',zeroInitiative:'нулевая инициатива',roundRegeneration:'восстановление HP в начале раунда',stoneForm:'перенос атаки в защиту',ignoreEnemyAttack:'игнорирование атаки противника',deferDamage:'перенос урона на следующий раунд',extraPureDamage:'добавочный чистый урон',damagePerDeltaLevelLower:'урон за разницу рангов с более слабой целью',damagePerDeltaLevel:'урон за разницу рангов с более сильной целью',outDamageIfLevelAbove:'урон по цели нужного ранга',outLevelAboveThreshold:'минимальный ранг цели',damagePerHex:'урон за пройденный гекс',maxInDmg:'максимум входящего урона'});
 const percentKeys=/Perc$|Per$|Modifier$|Pen$|DmgMod$|Percent$|^crit$|ChanceModifier$|magicAttackPerBonus|PerBonus$|movementPerBonus|heroicStrikeDamagePerLevelBonus|vampirismHealMultiplier/;
 Object.assign(labels,{coefBattleStatsForMaxMana:'маны за единицу атаки и защиты',energyPerCast:'концентрация при атаке',energyPerTakeDamage:'концентрация при получении урона',energyLevelsPerRoundBonus:'заряды за раунд',movementRestoreBonus:'перенос очков движения',sideExpPerBonus:'очки законов',restoreBattleLossesBonusPercent:'возвращение погибших',diplomacySumValuePerBonus:'сила армии при переговорах',diplomacyCostPerBonus:'стоимость присоединения',finalHealingBonusPercent:'лечение',avatarExtraHits:'дополнительные удары по аватару',goldIncome:'золото в день',dustIncome:'пыль в день',astrologyExp:'опыт астрологии',tierFourGrowth:'прирост существ 4-го ранга',heroResPercent:'найденные ресурсы',temporaryTroops:'временные существа'});
 function describe(op){
  if(op.tag){
   const school=({day:'дня',night:'ночи',space:'арканной магии',primal:'первородной магии',neutral:'общей магии'}[op.tag]||op.tag);
   if(op.key==='magicSchool')return 'Уровень школы '+school+' '+signed(op.value);
   if(op.key==='spellPowerSchool')return 'Сила магии школы '+school+' '+signed(op.value);
   if(op.key==='magicCostSchool')return 'Стоимость заклинаний '+school+' '+signed(op.value*100)+'%';
   if(op.key==='magicCostSid')return 'Походное заклинание · мана '+signed(op.value);
   return (op.key.startsWith('in')?'Входящий':'Исходящий')+' '+(tagsLabel[op.tag]||op.tag)+' '+signed(op.value*100)+'%';
  }
  const k=key(op.key.replace(/Per(c)?$/,''));
  const percent=percentKeys.test(op.key)||/BonusPercent$|^heroResPercent$|^temporaryTroops$/.test(op.key);
  return (labels[k]||labels[op.key]||op.key)+' '+(typeof op.value==='boolean'?(op.value?'включено':'выключено'):signed(percent?op.value*100:op.value)+(percent?'%':''));
 }
 const signed=n=>(n>0?'+':'')+(Math.round(n*10)/10).toLocaleString('ru-RU');
 const factions=(db,s)=>new Set([db.units.find(u=>u.slug===s?.unit)?.faction,...(s?.armyFactions||[]),...(s?.supports||[]).map(x=>db.units.find(u=>u.slug===x.unit)?.faction)].filter(Boolean));
 const infoPowers=new Set(['living','undead','construct','hive-spawn','embodiment','dragon','magic-creature','melee-attack','melee-attack-v2','ranged-attack','ranged-attack-v2','long-reach','flying','blink']);
 const rawRules={crit:'weak-spot',alwaysTakeMinDmg:'seduction',ignoreShootDmgBuff:'sharpshooter',damagePerDeltaLevelLower:'squash-the-weak',damagePerDeltaLevel:'topple-the-strong',damagePerHex:'jousting-bonus',outDamageIfLevelAbove:'apex-predator',outLevelAboveThreshold:'apex-predator',outDmgModsByTargetTags:'dragon-hunter',maxInDmg:'avatar',overkillProtection:'unholy-resilience'};
 const activeBuffs={
  'nature-s-fury':[['damageMin',2],['damageMax',2],['speed',2]],'shields-up':[['inDmgMods',-.3,'shoot_attack']],
  'awaken-earth-i':[['speed',2],['initiative',2],['hp',10],['numCounters',999]],'awaken-earth-ii':[['speed',2],['initiative',2],['hp',10],['numCounters',999]],
  'unrelenting-stone':[['stoneForm',1]],'dragon-s-blood':[['immuneToMagic',1]],'petrification':[['inDmgMods',1,'normal_damage'],['immuneToMagic',1]],
  'exaltation':[['alwaysMaxDmg',1]],'unyielding-will':[['ignoreEnemyAttack',1]]
 };
 const basicStats=new Set(['unitId','offence','attack','defence','damageMin','damageMax','hp','luck','luckMin','luckMax','moral','morale','moralMin','moralMax','speed','initiative']);
 const combatKeys=new Set(('armorPen attackPen crit critChanceModifier anticrit anticritChanceModifier additionalActionChanceModifier skipActionChanceModifier inAllDmgMod outAllDmgMod heroOffenceModifier heroDefenceModifier heroSpellPowerModifier heroIntelligenceModifier hpPerc offencePerc defencePerc damagePerc luckPerc moralPerc speedPerc initiativePerc alwaysMaxDmg alwaysMinDmg alwaysTakeMaxDmg alwaysTakeMinDmg ignoreShootDmgBuff ignoreFractionsCount alwaysCounter numCounters maxInDmg stacksToLeave overkillProtection damagePerHex damagePerDeltaLevel damagePerDeltaLevelLower outDamageIfLevelAbove outLevelAboveThreshold finalAbilityDamageBonusPercent finalDamageBonusPercent vampirismHealMultiplier ignoreFinalDamageBonus ignoreAbilityActionCost abilityPowerPerc immuneToMagic immuneToDebuffs').split(' '));
 const heroKeys=new Set(('heroicStrikeDamagePerLevelBonus attack defence spellPower intelligence luck morale hp damageMin damageMax speed initiative offencePer defencePer spellPowerPer intelligencePer magicAttackPerBonus manaBonus manaBonusPercent movementBonus movementPerBonus manaCostBonus magicCdBonus minAllowedMagicRank outComingBuffDuration outComingDebuffDuration immuneToDebuffs').split(' '));
 const nonCombat=/gold|resource|movement|viewRadius|exp|manaRestore|manaBonus|landscape|saveParty|saveHero|flyMotion|hideArmy|magicCostSid|magicCounter|magicUsage|startEnergy|inComing|outComing|abilityCd|abilityAction|abilityEnergy|summon|restore|daily|diplomacy|join|garrison|growth|cost|income|recruit|heroUnit|unitCost|hire|battleStart|^side|^map|^fraction|^town|^startBattle/i;
 function statOp(target,k,v,other={}){return{target,key:k,value:v,...other};}
 function upgraded(b,level){const p=[...(b.parameters||[])];if(b.upgrade&&level>1){let ix=p.length-1;while(ix>=0&&!Number.isFinite(Number(p[ix])))ix--;if(ix>=0)p[ix]=num(p[ix])+num(b.upgrade.increment)*Math.floor((level-1)/(num(b.upgrade.levelStep)||1));}return p;}
 function install(E){
  const old={...E};
  // Count only completed thresholds. Some increments begin one level after the step.
  function specialtyTerms(hero,level){
   return (hero?.scaling?.terms||[]).map(t=>{
    const first=t.firstStepLevel||t.levelStep;
    const steps=t.levelStep&&level>=first?1+Math.floor((level-first)/t.levelStep):0;
    return {...t,value:num(t.base)+steps*num(t.increment)};
   });
  }
  E.specialtyTerms=specialtyTerms;
  const schools=new Map([
   ['khariseth','primal'],['wal-kha','primal'],
   ['sunny-rauktol','day'],['lia-the-untethered-one','day'],
   ['shadespinner-oona','night'],['lodos','night'],
   ['gleard-the-grey','space'],['mag','space']
  ]);
  E.specialistSchool=h=>schools.get(h?.slug);
  E.schoolBlocker=(db,target,school)=>target&&target.specialization!==false?
   db.heroes.find(h=>h.slug===target.hero&&schools.has(h.slug)&&schools.get(h.slug)===school):undefined;
  function specialtyOps(h,level){
   const ops=[],school=E.specialistSchool(h);
   for(const {subject,param,value,receivers} of specialtyTerms(h,level)){
    if(!value)continue;
    const enemy=subject==='enemyCreatures',opts={enemy,receivers};
    if(!param){
     if(school)ops.push(statOp('hero','magicSchool',value,{tag:school}));
     if(h.specName==='Размножение')ops.push(statOp('unit','hpPerc',value/100,{receivers:['lava_larva']}));
     continue;
    }
    const key=({offence:'attack',moral:'morale'})[param]||param;
    if(param.startsWith('modifierSet.')){
     const [,group,tag]=param.split('.');
     ops.push(statOp('unit',group,value,{...opts,tag}));
    }else if(param==='magicAttackPerBonus'||subject==='hero'&&!param.endsWith('SidSet')){
     ops.push(statOp('hero',key,value,opts));
    }else if(subject==='ownCreatures'||enemy)ops.push(statOp('unit',key,value,opts));
   }
   return ops;
  }
  function sources(db,side,opponent,index=0){
   const list=[],u=db.units.find(x=>x.slug===side.unit)||db.units[0],raw=db.mechanics?.units?.[u.slug];
   const enemy=db.units.find(x=>x.slug===opponent?.unit)||u;
   const add=(id,name,kind,ops=[],extra={})=>{const s={id:index+':'+id,side:index,name,kind,ops,status:ops.length?'applied':'info',details:ops.map(describe),...extra};list.push(s);return s;};
   const normalize=(b,level=1)=>{
    if(level<num(b.activationLevel||1))return {inactive:true};
    const p=upgraded(b,level),enemyReceiver=b.receiverAllegiance==='enemy',target=/^heroStat/.test(b.type)?'hero':'unit';
    const other={enemy:enemyReceiver,receivers:b.receivers||[],biome:b.biomeType,faction:b.fraction};
    if(b.actionArea==='notAllied'&&!side.combat?.notAllied)return {inactive:true};
    if(b.perkId==='tactics_1')return {op:statOp('unit','attack',Math.floor(clamp(side.combat?.adjacentEnemies,0,6))*b.factor)};
    if(b.perkId==='tactics_4')return {op:statOp('unit','defence',Math.min(6,(side.supports||[]).filter(a=>a.unit&&a.adjacent).length)*b.factor)};
    if(b.perkId==='summoner_2')return {op:statOp('unit','avatarExtraHits',b.factor,other)};
    if(b.perkId==='trainer_5')return Number(u.tier)===Number(p[1])?{op:statOp('unit','temporaryTroops',num(p[2]))}:{inactive:true};
    if(b.perkId==='trainer_3')return {op:statOp('hero','tierFourGrowth',num(p[1]))};
    if(b.perkId==='mastery_6')return {op:statOp('hero','astrologyExp',num(p[0]))};
    if(b.perkId==='luck_2')return {op:statOp('hero','heroResPercent',num(p[2]))};
    if(b.perkId&&b.type==='sideRes'&&['gold','dust'].includes(p[0]))return {op:statOp('hero',p[0]+'Income',num(p[1]))};
    if(/^(heroStat|heroStatBattle|heroStatMap|unitStat|unitBoolStat)$/.test(b.type)){
     const k=key(p[0]||'');
     if(b.perkId&&k==='spellPowerSchoolSet')return {op:statOp('hero','spellPowerSchool',num(p[2]),{...other,tag:p[1]})};
     if(b.perkId==='resistance_1'&&k==='magicCostSchoolSet')return {op:statOp('hero','magicCostSchool',num(p[3]),{...other,tag:p[1]})};
     if(b.perkId==='logistic_4'&&k==='magicCostSidSet')return {op:statOp('hero','magicCostSid',num(p[2]),{...other,tag:p[1].replaceAll('_','-')})};
     if(b.perkId&&['coefBattleStatsForMaxMana','energyPerCast','energyPerTakeDamage','energyLevelsPerRoundBonus','movementRestoreBonus','sideExpPerBonus','restoreBattleLossesBonusPercent','diplomacySumValuePerBonus','diplomacyCostPerBonus','finalHealingBonusPercent','viewRadius','crit'].includes(k))return {op:statOp(target,k,num(p[1]),other)};
     if(k==='modifierSet'&&['inDmgMods','outDmgMods','inDmgModsByCasterTags','outDmgModsByTargetTags'].includes(p[1]))return{op:statOp(target,p[1],num(p[3]),{...other,tag:p[2]})};
     if(k==='outDmgMultipliersSet')return{op:statOp(target,'outDmgMultipliers',num(p[3]),{...other,tag:p[1]})};
     if(k==='magicSchoolSet')return{op:statOp(target,'magicSchool',num(p[3]),{...other,tag:p[1]})};
     if(target==='hero'&&heroKeys.has(k)||target==='unit'&&(combatKeys.has(k)||Object.values(labels).includes(k)||['attack','defence','hp','damageMin','damageMax','luck','morale','speed','initiative'].includes(k)))return {op:statOp(target,k,p[1]==='true'?true:p[1]==='false'?false:num(p[1]),other)};
     if(nonCombat.test(k))return{info:true};
     return{pending:true,raw:k};
    }
    if(b.type==='battleSubskillBonus'){
     const sid=p[1]||'',fixed={living_arrows_item_set_bonus:['doubleShot',1],living_arrows_elven_blade_artifact_bonus:['duelist',1],living_arrows_shroomwood_bow_artifact_bonus:['ignoreShootDmgBuff',1],living_arrows_light_and_shade_cloak_artifact_bonus:['ignoreShootingBlock',1],power_of_the_dragon_father_item_set_bonus_1:['immuneToDebuffs',1],power_of_the_dragon_father_item_set_bonus_2:['immuneToMagic',1],gifts_of_dwarven_lords_emerald_resonance_controller_artifact_bonus:['immuneExtraKills',1]};
     if(fixed[sid])return{op:statOp('unit',...fixed[sid])};
     if(/monster_head_artifact_bonus/.test(sid))return{op:statOp('unit','neutralMorale',1,{enemy:sid.endsWith('enemy')})};
     if(/ring_of_neutrality_artifact_bonus/.test(sid))return{op:statOp('unit','neutralLuck',1,{enemy:sid.endsWith('enemy')})};
     if(/artifact_from_another_world_artifact_bonus/.test(sid))return{op:statOp('unit','zeroInitiative',1,{enemy:sid.endsWith('enemy')})};
     if(sid==='elixir_of_life_item_set_bonus')return{op:statOp('unit','roundRegeneration',.025)};
     if(p[0]==='hero_ability'||/shackles_of_war|tactical_guide|ethereal_knowledge_vortex_dress/.test(sid))return{info:true};
     return{pending:true,raw:sid};
    }
    if(b.type==='heroBattleAbility')return{pending:true,raw:p[0]};
    if(b.type==='heroTemporallyActiveSubSkills')return{temporary:p[0]};
    if(nonCombat.test(b.type))return{info:true};
    return{pending:true,raw:b.type};
   };
   const addBonuses=(id,name,kind,bonuses,description='',level=1)=>{
    const s=add(id,name,kind,[],{description,details:[],pending:[],temporary:[],level});
    for(const b of bonuses||[]){const n=normalize(b,level);if(n.op)s.ops.push(n.op);if(n.pending)s.pending.push(n.raw);if(n.temporary)s.temporary.push(n.temporary);}
    s.details=[...new Set(s.ops.map(describe))];s.status=s.ops.length||s.temporary.length?'applied':s.pending.length?'unsupported':'info';
    if(bonuses?.[0]?.partner){
     s.partner=bonuses[0].partner;
     s.details.unshift('×2 · '+db.skills.find(sk=>sk.slug===s.partner).name);
    }
    if(s.temporary.length){s.enables=true;s.details.push('Активирует неизученные поднавыки доступных рангов изученных навыков; их эффекты перечислены отдельными строками.');}
    if(s.pending.length)s.details.push('Дополнительное свойство требует отдельной механики: '+description);
    return s;
   };
   // Read the complete records, rather than the abbreviated catalogue preview.
   const equipped=[...new Set(Object.values(side.equipment||{}))].map(id=>db.artifacts.find(x=>x.slug===id)).filter(Boolean);
   for(const a of equipped){const data=db.mechanics.artifacts[a.slug],level=clamp(side.artifactLevels?.[a.slug]||1,1,data?.max_level||1);addBonuses('artifact:'+a.slug,a.name,'artifact',data?.bonuses,a.summary||a.shortEffect,level);}
   for(const set of db.sets||[]){const count=equipped.filter(x=>x.setId===set.id).length;if(!count)continue;
    for(const tier of set.tiers||[]){const active=count>=tier.piecesRequired,rawTier=db.mechanics.sets[set.id]?.find(x=>x.required_items_amount===tier.piecesRequired);const s=active?addBonuses('set:'+set.id+':'+tier.piecesRequired,set.name+' · '+tier.piecesRequired+' части','set',rawTier?.bonuses,tier.text):add('set:'+set.id+':'+tier.piecesRequired,set.name+' · '+tier.piecesRequired+' части','set',[],{status:'inactive',description:tier.text,details:['Надето '+count+' из '+tier.piecesRequired+' необходимых частей.']});
     if(active&&!rawTier)s.details.push('Не изменяет урон выбранной атаки: '+tier.text);
    }
   }
   let skillSide=side;
   const temporary=list.flatMap(x=>(x.temporary||[]).map(id=>({id,source:x.id}))),enabledBy=new Map(),extraBonuses=[];
   if(temporary.length){skillSide={...side,perks:[...(side.perks||[])]};for(const item of temporary){const skill=db.skills.find(x=>x.slug===item.id||x.slug===item.id.replaceAll('_','-'));if(!skill||!(side.skills?.[skill.slug]>0)||side.perkActivation?.[skill.slug]===false)continue;for(const [i,p]of (skill.perks||[]).entries())if(num(side.skills[skill.slug])>=(p.tier||(i<3?2:3))&&!(side.perks||[]).includes(p.name)){
     const owners=enabledBy.get(p.name)||[];if(!owners.includes(item.source))owners.push(item.source);enabledBy.set(p.name,owners);
     if(skillSide.perks.includes(p.name))continue;skillSide.perks.push(p.name);
     const rawPerk=[...(skill.rawPerks||[])].sort((a,b)=>a.unlock_level-b.unlock_level||a.display_order-b.display_order)[i];
     if(rawPerk&&num(side.skills[skill.slug])<rawPerk.unlock_level)extraBonuses.push(...old.perkBonuses(rawPerk,side,p.name));
    }}}
   const byName=new Map();for(const b of [...old.skillBonuses(db,skillSide),...extraBonuses]){if(!byName.has(b.source))byName.set(b.source,[]);byName.get(b.source).push(b);}
   for(const [name,bonuses]of byName){const skill=db.skills.find(x=>x.name===name),perk=db.skills.flatMap(x=>x.perks||[]).find(x=>x.name===name),s=addBonuses('skill:'+name,name,skill?.slug.startsWith('skill-faction-')?'faction':'skill',bonuses,skill?.ranks?.[(side.skills?.[skill.slug]||1)-1]?.description||perk?.description||'');if(enabledBy.has(name)){s.enabledBy=enabledBy.get(name);s.details.push('Активировано печатью: '+s.enabledBy.map(id=>list.find(x=>x.id===id)?.name).join(', '));}}
   for(const id of side.talents||[]){const talent=db.talents.find(t=>t.slug===id);if(!talent)continue;const stat={warrior:'offencePer',custodian:'defencePer',wizard:'spellPowerPer',scientist:'intelligencePer'}[id],ops=stat?[statOp('hero',stat,.1)]:id==='jack-of-all-trades'?['attack','defence','spellPower','intelligence'].map(k=>statOp('hero',k,1)):[];add('talent:'+id,talent.name,'talent',ops,{description:talent.description,details:ops.length?ops.map(describe):[talent.description],image:talent.image});}
   if(side.subclass){const cls=db.classes.find(c=>c.slug===side.subclass),ops=side.subclass==='unstoppable'?['attack','defence','spellPower','intelligence'].map(k=>statOp('hero',k,6)):side.subclass==='triumvirate-emissary'?['offencePer','defencePer','spellPowerPer'].map(k=>statOp('hero',k,.2)):[];if(cls)add('subclass:'+cls.slug,cls.name,'subclass',ops,{description:cls.description,details:ops.length?ops.map(describe):[cls.description],image:cls.image});}
   if(side.specialization!==false){
    const h=db.heroes.find(x=>x.slug===side.hero);
    if(h){
     const ops=specialtyOps(h,side.level).filter(op=>eligible(op,op.enemy?enemy:u,side));
     // Keep the specialization outside editable base stats, including in battle previews.
     if(h.specKind==='experience'){
      const growth=E.simulateGrowth(db,h,side.level,side.growthSeed);
      for(const [key,value] of Object.entries(growth.specialty))if(value)ops.push(statOp('hero',key,value));
     }
     if(ops.length)add('specialization',h.specName||h.name,'hero',ops,{description:h.specDescription||h.specSummary,details:ops.map(describe)});
    }
   }
   const faction=db.heroes.find(x=>x.slug===side.hero)?.faction;
   const nativeLaw=faction==='undead'&&side.laws?.fraction_law_undead_20>0;
   for(const [id,level]of Object.entries(side.laws||{})){
    const law=db.laws?.find(x=>x.law_id===id&&x.faction_id===faction);
    const row=law?.levels.find(x=>x.level===num(level));
    if(!row)continue;
    const name=law.english_name+' · '+level;
    const lawEffect=(ops,status='applied')=>add('law:'+id,name,'law',ops,{description:row.english_description,details:[row.english_description],status});
    // Resolve conditional laws in the same source list as skills and equipment.
    if(id==='fraction_law_demon_30')lawEffect([statOp('unit','larvaDouble',true,{receivers:['lava_larva']})],u.slug==='lava-larva'?'applied':'inactive');
    else if(id==='fraction_law_nature_5')lawEffect([statOp('unit','faunCounter',true),statOp('unit','numCounters',1)],/^elf-tracker(?:-|$)/.test(u.slug)?'applied':'inactive');
    else if(id==='fraction_law_undead_20')lawEffect([statOp('unit','initiative',1)]);
    else if(id==='fraction_law_human_33'){
     const rate=num(row.bonuses.find(b=>b.parameters?.[0]==='summonDamagePercent')?.parameters[1]);
     lawEffect([statOp('unit','outAllDmgMod',rate)],opponent?.combat?.summoned||enemy.slug==='lava-larva'?'applied':'inactive');
    }else addBonuses('law:'+id,name,'law',row.bonuses,row.english_description);
   }
   const rawProperties=[],assigned=new Map();
   for(const [name,value]of Object.entries(raw?.stats||{})){const k=key(name);if(value==null||basicStats.has(k)||!combatKeys.has(k)&&!['inDmgMods','outDmgMods','inDmgModsByCasterTags','outDmgModsByTargetTags','outDmgMultipliers'].includes(k))continue;
    if(k==='numCounters'&&value===1)continue;
    const ability=u.abilities.find(a=>rawRules[k]&&(a.slug===rawRules[k]||a.slug.startsWith(rawRules[k]+'-')));
    const destination=ability?(assigned.get(ability.slug)||[]):rawProperties;if(ability)assigned.set(ability.slug,destination);
    if(value.list)for(const v of value.list)destination.push(statOp('unit',k,num(v.v),{tag:v.t}));else if(typeof value==='number'&&value!==0)destination.push(statOp('unit',k,k==='numCounters'?value-1:value));
   }
   if(rawProperties.length)add('native',u.name+' · врождённые свойства','creature',rawProperties,{description:'Числовые свойства из конфигурации существа.'});
   const abilitySource=(a,ops,extra={})=>add('ability:'+a.slug,a.name,'creature',ops,{description:a.description,image:a.image,...extra});
   for(const a of u.abilities||[]){const id=a.slug,ops=[...(assigned.get(id)||[])];let status=ops.length?'applied':'unsupported',detail=ops.length?'Числовое свойство из конфигурации существа.':'Условная, активная или пространственная механика; в числовую сумму не включена.';
    if(/^(piercing-strike|unyielding)-i{1,2}$/.test(id)){
     const stat=id.startsWith('piercing')?'armorPen':'attackPen';
     if(!ops.some(op=>op.key===stat)&&!num(raw?.stats?.[stat==='armorPen'?'armor_pen':'attack_pen']))ops.push(statOp('unit',stat,id.endsWith('-ii')?.4:.3));
     status='applied';detail=describe(ops[0]||statOp('unit',stat,id.endsWith('-ii')?.4:.3));
    }
    if(/^(magic-defense-|melee-defense-|disdain$|spell-immunity-|draconic-blade$|paradoxical-shots$|eager-for-battle$)/.test(id)){status='applied';detail='Учтено в характеристиках существа и параметрах атаки.';}
    if(id==='liquidation'||id==='piercing-sting'){status='applied';detail=a.description;}
    if(infoPowers.has(id)){status='info';detail='Тип существа / способ передвижения и атаки. Учитывается при проверке тегов.';}
    if(id==='soul-assimilator'){
     const f=factions(db,opponent),boost=side.active?.adoration?(u.powers.includes('blasphemous-adoration-v3')?4:2):1;
     if(f.has('human'))ops.push(statOp('unit','offencePerc',.25*boost));if(f.has('undead'))ops.push(statOp('unit','defencePerc',.25*boost));if(f.has('nature'))ops.push(statOp('unit','luck',2*boost),statOp('unit','morale',2*boost));if(f.has('dungeon'))ops.push(statOp('unit','outAllDmgMod',.1*boost));if(f.has('unfrozen'))ops.push(statOp('unit','hpPerc',.2*boost));if(f.has('neutral'))ops.push(statOp('unit','speed',2*boost));
     status=ops.length?'applied':'inactive';detail=ops.length?'Фракции противника: '+[...f].map(id=>({human:'Храм',undead:'Некрополь',nature:'Роща',demon:'Рой',dungeon:'Подземелье',unfrozen:'Раскол',neutral:'Нейтральные'}[id]||id)).join(', ')+(boost>1?'; поклонение ×'+boost:''):'Во вражеской армии нет подходящих фракций.';
    }else if(id==='hivemind-nest-protector'){ops.push(statOp('unit','defence',clamp(side.hiveAllies,0,6)));status=side.hiveAllies?'applied':'inactive';detail='Других уникальных существ Роя: '+num(side.hiveAllies);}
    else if(/blasphemous-adoration/.test(id)){status=side.active?.adoration?'applied':'inactive';detail=side.active?.adoration?'Множитель применён внутри «Ассимилятора душ».':'Включается переключателем «Нечистое поклонение активно».';}
    else if(id.startsWith('squash-the-weak')){status=u.tier>enemy.tier?'applied':'inactive';detail='Разница рангов '+Math.max(0,u.tier-enemy.tier)+'; коэффициент '+num(raw?.stats.damage_per_delta_level_lower)*100+'% за ранг.';}
    else if(id.startsWith('topple-the-strong')){status=enemy.tier>u.tier?'applied':'inactive';detail='Разница рангов '+Math.max(0,enemy.tier-u.tier)+'; коэффициент '+num(raw?.stats.damage_per_delta_level)*100+'% за ранг.';}
    else if(id.startsWith('apex-predator')){status=enemy.tier>=num(raw?.stats.out_level_above_threshold)?'applied':'inactive';detail='Требуется цель ранга '+num(raw?.stats.out_level_above_threshold)+' или выше; ранг выбранной цели '+enemy.tier+'.';}
    else if(id==='dragon-hunter'){status=enemy.powers.includes('dragon')?'applied':'inactive';detail=status==='applied'?'Цель относится к драконам.':'Цель не относится к драконам.';}
    else if(/^(double-strike|double-shot|swift-strike|parry|countershot|duelist|sharpshooter|seduction|absolute-resistance|alert|higher-cause|unholy-resilience)/.test(id)){status='applied';detail='Учитывается в правилах удара / ответа или защиты.';}
    else if(/^ranged-defense/.test(id)){status='applied';detail='Сопротивление выстрелам включено во врождённые свойства.';}
    // Effects requiring history use explicit counters, never assume that they triggered.
    const stacks={ 'growing-teeth':['attack',1,'hitsTaken'],'growing-teeth-v2':['attack',2,'hitsTaken'],'blood-for-blood':['morale',1,'hitsTaken'],'anointed-for-attack':['attack',2,'buffsReceived'], 'anointed-for-defense':['defence',2,'buffsReceived'], 'anointed-for-damage':['damageMin',1,'buffsReceived'], 'hungering-hollow':['attack',3,'alliedDeaths'], 'protect-the-fallen':['defence',3,'alliedDeaths'], 'enraged':['damageMin',2,'roundsElapsed'] };
    if(stacks[id]){const [k,v,c]=stacks[id],n=clamp(side.combat?.[c],0,100);ops.push(statOp('unit',k,v*n));if(k==='damageMin')ops.push(statOp('unit','damageMax',v*n));status=n?'applied':'inactive';detail='Накоплено срабатываний: '+n;}
    if(id==='castes'&&db.heroes.find(h=>h.slug===side.hero)?.classType==='might'){ops.push(statOp('unit','outDmgMods',.5,{tag:'basic_attack'}));status='applied';detail='Герой — воин: +50% к обычным атакам.';}
    if(id==='beelzebub-s-agenda'){ops.push(statOp('hero','magicAttackPerBonus',.25));status='applied';detail='Усиливает магический урон заклинаний героя. Обычная атака не меняется.';}
    if(activeBuffs[id]){status=side.active?.[id]?'applied':'inactive';detail='Включается после применения способности в игре.';if(side.active?.[id])for(const[k,v,t]of activeBuffs[id])ops.push(statOp('unit',k,v,t?{tag:t}:{}));}
    if(id==='sharper-blade'){const n=clamp(side.combat?.attacksMade,0,100);ops.push(statOp('unit','luck',n));status=n?'applied':'inactive';detail='Совершено атак: '+n;}
    if(id==='chronology-disruption'){ops.push(statOp('unit','deferDamage',1));status='applied';detail='Урон накапливается и переносится на начало следующего раунда; текущие потери не отображаются как немедленные.';}
    // Combat actions are exposed by their actual dealer records. Unsupported extras remain visible.
    const action=(raw?.actions||[]).find(x=>x.action_type==='ability'&&x.name_sid===a.image?.split('/').pop()?.replace(/\.(png|webp)$/,''));
    if(action&&action.dealers?.some(d=>hasDamage(d))){status=side.action==='ability:'+action.slot_index?'applied':'inactive';detail=status==='applied'?'Выбрано как действие. Рассчитывается урон по одной основной цели.':'Доступно в выборе действия; сейчас выполняется другая атака.';}
    const s=abilitySource(a,ops,{status:ops.length&&status!=='inactive'?'applied':status});s.details.push(detail);
   }
   const stance=side.combat?.stance,rank=num(side.skills?.['skill-faction-dungeon']);if(faction==='dungeon'&&rank&&['attack','defence','spellPower'].includes(stance))add('stance','Сила Триумвирата · стойка','faction',[statOp('hero',stance,rank*2)],{description:'Выбранная действующая стойка.'});
   const prayerRank=num(side.skills?.['skill-faction-humans']);if(prayerRank&&side.combat?.wrathGrace)add('wrathGrace','Праведность · дар ярости','faction',[statOp('unit','extraPureDamage',8+4*prayerRank*Math.floor((num(side.level)-1)/2))],{description:'Дар уже получен; расходуется следующей атакой. Формула игры: 8 + '+4*prayerRank+' за каждые 2 уровня после первого.'});
   if(side.nativeTerrain&&!nativeLaw)add('nativeTerrain','Родная земля','context',[statOp('unit','initiative',1)]);
   if(u.faction!=='neutral')add('armyComposition','Боевой дух · состав армии','context',[statOp('unit','mixedFactionMorale',[1,0,-1,-2,-3,-4,-5][Math.min(6,factions(db,side).size-1)])],{description:'Бонус одной фракции +1, двух 0, затем −1 за каждую следующую. Иммунитет к смешению фракций и ограничения типа существа применяются после этого.'});
   if(side.defending)add('defending','Действие «Защита»','context',[statOp('unit','defencePerc',.2)]);
   if(num(side.damageBonus))add('manualDamage','Дополнительный урон','context',[statOp('unit','manualDamage',clamp(side.damageBonus,-100,1000)/100)]);
   if(num(side.reduction))add('manualReduction','Дополнительное снижение урона','context',[statOp('unit','manualReduction',clamp(side.reduction,0,100)/100)]);
   if(side.meleePenalty)add('meleePenalty','Сценарный штраф ближнего боя','context',[statOp('unit','manualMelee',1)],{description:'Применяется только если конфигурация атаки сама не содержит штрафа.'});
   if(side.distancePenalty)add('distancePenalty','Сценарный дальний выстрел','context',[statOp('unit','manualDistance',1)],{description:'×0,5; при введённой дистанции применяется формула игры вместо этого переключателя.'});
   // Auras from the selected stack and up to six explicitly selected allied stacks.
   const auraUnits=[{unit:u.slug,adjacent:true,selected:true},...(side.supports||[]).filter(s=>s.unit).slice(0,6)];
   for(const [position,entry]of auraUnits.entries()){const owner=db.units.find(x=>x.slug===entry.unit);if(!owner)continue;for(const ability of owner.abilities||[]){const id=ability.slug,ops=[],value=id.endsWith('-v2')?2:1,op=(k,v,enemy=false,tag)=>ops.push(statOp('unit',k,v,{enemy,tag,auraFamily:id.replace(/-v2$/,'')}));
    if(/^dreadful-presence/.test(id))op('morale',-value,true);if(/^demon(?:iac|ic)-stench/.test(id))op('luck',-value,true);if(/^inspiring/.test(id))op('morale',value);if(id==='fires-of-dominion'){op('morale',1);op('luck',1);op('morale',-1,true);op('luck',-1,true);}
    const armyBonus={'power-of-the-abyss':['manaBonus',20],'knowledge-of-death':['expPerBonus',.1],'view-from-the-heavens':['viewRadius',1]}[id];
    if(armyBonus)ops.push(statOp('hero',...armyBonus,{auraFamily:id}));
    if(entry.adjacent){if(id==='heroic-presence'&&!entry.selected)op('additionalActionChanceModifier',.02);if(id==='aegis'&&!entry.selected)op('inDmgMods',-.3,false,'shoot_attack');if(id==='living-cover'&&!entry.selected)op('alwaysTakeMinDmg',1);if(entry.selected&&num(side.combat?.distance)===1){if(id==='dominating-presence')op('alwaysMinDmg',1,true);if(id==='scintillating-scales')op('inDmgMods',.3,true,'magic_damage');}}
    if(ops.length){const existing=entry.selected&&list.find(s=>s.id===index+':ability:'+id);if(existing){existing.ops.push(...ops);existing.details=existing.ops.map(describe);existing.status='applied';}else add('aura:'+position+':'+id,owner.name+' · '+ability.name,'creature',ops,{description:ability.description,image:ability.image});}
   }}
   return list;
  }
  function hasDamage(d){return d.damage_type!=='none'&&d.damage_target_allegiance!=='none'&&['stat_dmg_mult','min_base_dmg','min_stack_dmg','min_damage_per_energy','min_damage_per_energy_level'].some(k=>num(d[k])!==0);}
  function actionList(db,side){const raw=db.mechanics?.units?.[side.unit];return(raw?.actions||[]).filter(a=>a.action_type==='ability'&&a.dealers?.some(hasDamage)).map(a=>{const unit=db.units.find(x=>x.slug===side.unit);const ability=unit?.abilities.find(x=>x.image?.split('/').pop()?.replace(/\.(png|webp)$/,'')===a.name_sid);return{id:'ability:'+a.slot_index,name:ability?.name||a.english_name,description:ability?.description||a.english_description,action:a};});}
  function eligible(op,unit,side){if(op.biome==='native'&&!side.nativeTerrain||op.faction&&op.faction!=='all'&&op.faction!==unit.faction)return false;const tags=new Set([...(unit.powers||[]),...(unit.tags||[]),unit.faction,unit.slug,unit.slug.replaceAll('-','_')]);return !op.receivers?.length||op.receivers.some(r=>tags.has(typeof r==='string'?r:r.tag||r.unitId));}
  function assembly(db,side,opponent,all,index,excluded){
   const u=db.units.find(x=>x.slug===side.unit)||db.units[0],raw=db.mechanics.units[u.slug];
   const hero=old.heroStats(db,{...side,specialization:false,equipment:{},skills:{},perks:[],talents:[],subclass:''});hero.unresolved=hero.unresolved.filter(x=>!x.startsWith('Комплект'));hero.modifiers=[];hero.outDmgMultipliers={};hero.magicSchool={};
   const v={...u,unit:u,hero,log:[],warnings:[],damageBonus:0,tags:[...(raw?.tags||[]),...(u.powers||[])]};
   for(const k of combatKeys)v[k]=0;v.numCounters=1;v.inDmgMods={};v.outDmgMods={};v.inDmgModsByCasterTags={};v.outDmgModsByTargetTags={};v.outDmgMultipliers={};
   v.luck=num(u.luck)+num(side.luck);v.morale=num(u.morale)+num(side.morale);
   const heroOps=[],unitOps=[];
   if(all.some(source=>source.side===index&&source.id!==excluded&&source.id.endsWith(':law:fraction_law_undead_20')))side={...side,nativeTerrain:true};
   for(const s of all){if(s.id===excluded||s.status==='inactive'||s.enabledBy?.length&&s.enabledBy.every(id=>id===excluded))continue;for(const op of s.ops){const receiver=op.enemy?1-s.side:s.side,subject=op.target==='hero'?{...v,faction:db.heroes.find(h=>h.slug===side.hero)?.faction}:v;if(receiver!==index||!eligible(op,subject,side))continue;(op.target==='hero'?heroOps:unitOps).push({...op,source:s});}}
   function apply(obj,ops){const strongest=new Map();for(const op of ops)if(op.auraFamily){const id=op.auraFamily+op.key+op.tag;const previous=strongest.get(id);if(!previous||Math.abs(op.value)>Math.abs(previous.value))strongest.set(id,op);}for(const op of ops){if(op.auraFamily&&strongest.get(op.auraFamily+op.key+op.tag)!==op)continue;if(op.tag){obj[op.key]??={};obj[op.key][op.tag]=(obj[op.key][op.tag]||0)+num(op.value);}else if(typeof op.value==='boolean')obj[op.key]=!!obj[op.key]||op.value;else obj[op.key]=num(obj[op.key])+num(op.value);}}
   apply(hero,heroOps);
   for(const [rawKey,k]of [['offence','attack'],['defence','defence'],['spellPower','spellPower'],['intelligence','intelligence']])hero[k]=Math.max(0,hero[k]*(1+num(hero[rawKey+'Per'])));
   apply(v,unitOps);
   // Hero feeding precedes percent assembly. Battle Magic's four modifiers are already in skill data.
   v.attack+=hero.attack*(1+v.heroOffenceModifier)+hero.spellPower*v.heroSpellPowerModifier;
   v.defence+=hero.defence*(1+v.heroDefenceModifier)+hero.intelligence*v.heroIntelligenceModifier;
   for(const k of ['hp','damageMin','damageMax','speed','initiative','luck','morale'])v[k]+=num(hero[k]);
   if(u.faction!=='neutral'&&!v.ignoreFractionsCount)v.morale+=num(v.mixedFactionMorale);
   for(const [k,p]of [['hp','hpPerc'],['speed','speedPerc'],['initiative','initiativePerc'],['attack','offencePerc'],['defence','defencePerc'],['damageMin','damagePerc'],['damageMax','damagePerc'],['luck','luckPerc'],['morale','moralPerc']])v[k]*=1+num(v[p]);
   if((side.perks||[]).includes('Боевой раж'))v.attack+=v.morale;if((side.perks||[]).includes('Как повезёт'))v.defence+=v.luck;
   if(v.stoneForm){v.defence+=v.attack;v.attack=0;}if(v.neutralLuck)v.luck=0;if(v.neutralMorale)v.morale=0;if(v.zeroInitiative)v.initiative=0;
   v.hp=Math.max(1,v.hp);v.attack=Math.max(0,v.attack);v.defence=Math.max(0,v.defence);v.damageMin=Math.max(1,v.damageMin);v.damageMax=Math.max(v.damageMin,v.damageMax);v.speed=Math.max(1,v.speed);v.initiative=Math.max(0,v.initiative);
   v.morale=u.moraleMin==null||u.moraleMax==null?0:clamp(v.morale,u.moraleMin,u.moraleMax);v.luck=u.luckMin==null||u.luckMax==null?0:clamp(v.luck,u.luckMin,u.luckMax);
   v.count=Math.floor(clamp(side.count,0,1e7));v.totalHp=v.count?((v.count-1)*v.hp+clamp(side.topHp||v.hp,1,v.hp)):0;
   for(const s of all.filter(s=>s.side===index&&s.id!==excluded)){if(s.status==='applied'&&s.ops.length)v.log.push(s.name+': '+s.details.filter(x=>!x.startsWith('Дополнительное')).join('; '));if(s.pending?.length||s.status==='unsupported')hero.unresolved.push(s.name+': '+(s.description||s.details.join('; ')));}
   hero.unresolved=[...new Set(hero.unresolved)];return v;
  }
  function selectedAction(db,side,context){const raw=db.mechanics.units[side.unit],actions=raw?.actions||[];
   if(context.counter)return actions.find(a=>a.action_type==='counter_attack');
   if(side.action?.startsWith('ability:'))return actions.find(a=>a.action_type==='ability'&&a.slot_index===num(side.action.split(':')[1])&&a.dealers?.some(hasDamage))||actions.find(a=>a.action_type==='default_attack');
   if(side.attackMode==='melee'&&actions.some(a=>a.action_type==='default_attack'&&a.dealers.some(d=>d.target_tags?.includes('shoot_attack')||d.target_tags?.includes('range_attack')))){const alt=actions.find(a=>a.action_type==='alternative_attack'&&a.dealers.some(d=>d.target_tags?.includes('melee_attack')));if(alt)return alt;}
   return actions.find(a=>a.action_type==='default_attack');
  }
  function core(db,attacker,defender,context,all,excluded){
   const a=assembly(db,attacker,defender,all,0,excluded),d=assembly(db,defender,attacker,all,1,excluded),action=selectedAction(db,attacker,context),logs=[],components=[];
   const activeAbility=action?.action_type==='ability';
   let dealers=(action?.dealers||[]).filter(hasDamage);
   if(!dealers.length)dealers=[{stat_dmg_mult:1,damage_type:'normal',trigger_counter:1,target_tags:[attacker.attackMode==='ranged'?'shoot_attack':attacker.attackMode==='reach'?'range_attack':'melee_attack','normal_damage','basic_attack']}];
   const lucky=attacker.lucky==='yes'||attacker.subclass==='defender-of-the-forest',unlucky=attacker.lucky==='no'||defender.subclass==='harbinger-of-doom';
   const luckMult=lucky?1.5+num(a.crit):unlucky?.5:1;
   let minimum=a.alwaysMinDmg||d.alwaysTakeMinDmg||d.powers.includes('seduction')||['paragon','unfathomable'].includes(defender.subclass),maximum=a.alwaysMaxDmg||d.alwaysTakeMaxDmg||['paragon','unfathomable'].includes(attacker.subclass);
   if(minimum&&maximum){minimum=false;maximum=false;logs.push('Принудительный минимум и максимум взаимно отменились.');}
   let low=0,high=0,lastM=1;
   const group=(obj,tags)=>Object.entries(obj||{}).filter(([t])=>t==='all'||tags.includes(t)).reduce((n,[,v])=>n*Math.max(0,1+v),1);
   for(const dealer of dealers){const tags=dealer.target_tags||[],pure=dealer.damage_type==='absolute',magic=tags.includes('magic_damage')||dealer.damage_type==='magic_pure';
    // Magic and absolute damage do not use physical Attack/Defense. Pure damage bypasses amplifiers.
    const m=pure||magic?1:old.multiplier(dealer.ignore_caster_offence||d.ignoreEnemyAttack?0:a.attack*(1-clamp(d.attackPen,0,1)),dealer.ignore_enemy_defence?0:d.defence*(1-clamp(a.armorPen,0,1)),context.legacy);lastM=m;
    let factor=1;
    if(!pure){factor=m*group(a.outDmgMods,tags)*group(d.inDmgMods,tags)*group(a.outDmgModsByTargetTags,d.tags)*group(d.inDmgModsByCasterTags,a.tags)*group(a.outDmgMultipliers,tags)*(1+num(a.outAllDmgMod))*(1+num(d.inAllDmgMod));
     for(const mod of a.hero.modifiers||[])if(mod.param?.includes('outDmgMods.')&&(tags.includes(mod.param.split('.').pop())||mod.param.endsWith('.all')))factor*=Math.max(0,1+mod.value);
     for(const mod of d.hero.modifiers||[])if(mod.param?.includes('inDmgMods.')&&tags.includes(mod.param.split('.').pop()))factor*=Math.max(0,1+mod.value);
     factor*=Math.max(0,1+num(a.manualDamage))*Math.max(0,1-num(d.manualReduction));
     const perLower=num(a.damagePerDeltaLevelLower)*Math.max(0,a.tier-d.tier),perHigher=num(a.damagePerDeltaLevel)*Math.max(0,d.tier-a.tier),above=d.tier>=num(a.outLevelAboveThreshold)&&a.outLevelAboveThreshold?num(a.outDamageIfLevelAbove):0;
     factor*=Math.max(0,1+perLower+perHigher+above);
     if(tags.includes('basic_attack')||tags.includes('movement_ability'))factor*=1+num(a.damagePerHex)*clamp(attacker.combat?.pathLength,0,100);
     factor*=1+(activeAbility?num(a.finalAbilityDamageBonusPercent):num(a.finalDamageBonusPercent));
     if(tags.includes('shoot_attack')&&!a.ignoreShootDmgBuff&&!a.powers.includes('sharpshooter')){const distance=num(attacker.combat?.distance);const falloff=distance>0?1+clamp(distance-num(dealer.shoot_threshold),0,num(dealer.shoot_red_count))*num(dealer.shoot_dmg_buff):a.manualDistance?.5:1;factor*=falloff;if(falloff!==1)logs.push('Дистанция выстрела: ×'+falloff.toFixed(3));}
     if(a.duelist&&tags.includes('range_melee_alt_attack_damage'))factor*=2;
     if(a.manualMelee&&num(dealer.stat_dmg_mult)>=1&&a.powers.includes('ranged-attack')&&!a.powers.includes('duelist')&&!a.duelist)factor*=.5;
     if(magic&&(d.powers.includes('absolute-resistance')||d.immuneToMagic))factor=0;
     if(!activeAbility)factor*=luckMult;
    }
    const energy=clamp(attacker.combat?.energy,0,1000),energyLevel=clamp(attacker.combat?.energyLevel,0,3);
    function raw(end){if(!a.count)return 0;const stat=minimum?a.damageMin:maximum?a.damageMax:end==='min'?a.damageMin:a.damageMax;return ((num(dealer.stat_dmg_mult)*stat)+num(dealer[end+'_stack_dmg']))*a.count+num(dealer[end+'_base_dmg'])+energy*num(dealer[end+'_damage_per_energy'])+energyLevel*num(dealer[end+'_damage_per_energy_level']);}
    const lo=old.round(Math.max(0,raw('min')*factor)),hi=old.round(Math.max(0,raw('max')*factor));low+=lo;high+=hi;
    components.push({type:pure?'Чистый':magic?'Магический':'Физический',low:lo,high:hi,factor,baseLow:raw('min'),baseHigh:raw('max'),tags});
   }
   if(!activeAbility&&a.extraPureDamage){const extra=old.round(a.extraPureDamage);low+=extra;high+=extra;components.push({type:'Чистый · дар ярости',low:extra,high:extra,factor:1,baseLow:extra,baseHigh:extra,tags:['absolute_damage']});}
   function effective(damage){
    if(damage>0&&damage<d.totalHp&&!d.immuneExtraKills){
     const left=old.losses(d.totalHp,d.hp,d.count,damage);
     if(a.powers.includes('piercing-sting')&&d.tier<=6)damage=Math.min(d.totalHp,damage+left.topHp);
     const start=num(defender.combat?.initialCount)||d.count;
     if(a.powers.includes('liquidation')&&left.survivors*10<=start)damage=d.totalHp;
    }
    if(d.maxInDmg>0)damage=Math.min(damage,d.maxInDmg);if(d.stacksToLeave>0)damage=Math.min(damage,Math.max(0,d.totalHp-(d.stacksToLeave-1)*d.hp-1));if(d.overkillProtection&&!defender.combat?.protectionSpent&&damage>=d.totalHp&&d.count>0){damage=Math.min(damage,Math.max(0,d.totalHp-(d.count-1)*d.hp-1));}return damage;}
   const rolledLow=low,rolledHigh=high,effLow=effective(low),effHigh=effective(high);low=Math.min(effLow,effHigh);high=Math.max(effLow,effHigh);
   if(d.overkillProtection&&!defender.combat?.protectionSpent&&rolledLow<d.totalHp&&rolledHigh>=d.totalHp)high=Math.max(high,effective(Math.max(0,Math.ceil(d.totalHp)-1)));
   if(low!==rolledLow||high!==rolledHigh)logs.push((low>rolledLow||high>rolledHigh?'Дополнительная гибель: ':'Защита от гибели / предел урона: ')+rolledLow+'…'+rolledHigh+' → '+low+'…'+high+'.');
   let deferredLow=0,deferredHigh=0;if(d.deferDamage){deferredLow=low;deferredHigh=high;low=0;high=0;logs.push('Слом хронологии: '+deferredLow+'…'+deferredHigh+' урона отложено; немедленные потери отсутствуют.');}
   const lowLoss=old.losses(d.totalHp,d.hp,d.count,low),highLoss=old.losses(d.totalHp,d.hp,d.count,high),avg=(low+high)/2;
   const lc=clamp(Math.abs(a.luck)*(.08+(a.luck>=0?num(a.critChanceModifier):num(a.anticritChanceModifier))),0,1),mc=clamp(Math.abs(a.morale)*(.04+(a.morale>=0?num(a.additionalActionChanceModifier):num(a.skipActionChanceModifier))),0,1);
   const expectedLuck=attacker.lucky==='auto'&&!activeAbility?1+(a.luck>=0?.5+num(a.crit):-.5)*lc:1;
   const strikes=!activeAbility&&(a.larvaDouble||a.powers.includes('double-strike')||a.powers.includes('double-shot')||a.doubleShot&&components.some(c=>c.tags.includes('shoot_attack')))?2:1;
   logs.unshift('Атака '+a.attack.toFixed(2)+'; защита '+d.defence.toFixed(2)+' → коэффициент ×'+lastM.toFixed(4));
   for(const c of components)logs.push(c.type+' урон: '+c.baseLow.toFixed(2)+'…'+c.baseHigh.toFixed(2)+' ×'+c.factor.toFixed(4)+' = '+c.low+'…'+c.high);
   const extras=dealers.some(x=>x.buff_sid||x.side_buff_sid||x.target_mechanics?.length||x.min_percent_dmg||x.min_buff_num_dmg||x.level_dmg);if(extras)logs.push('Дополнительные состояния, периодический урон и специальные действия этого удара не входят в немедленный урон. См. описание способности.');
   return{a,d,low,high,deferredLow,deferredHigh,avg,expected:avg*expectedLuck,expectedLuck,strikes,multiplier:lastM,killedMin:lowLoss.killed,killedMax:highLoss.killed,logs,luckChance:lc*100,moraleChance:mc*100,components,action,activeAbility,extras};
  }
  function allSources(db,a,d){return [...sources(db,a,d,0),...sources(db,d,a,1)];}
  function hit(db,a,d,context={}){if(!db.mechanics)return old.hit(db,a,d,context);const all=allSources(db,a,d),r=core(db,a,d,context,all);r.effects=all.map(s=>{if(s.status==='inactive'||!s.ops.length&&!s.enables)return{...s,delta:0};const without=core(db,a,d,context,all,s.id);return{...s,withoutLow:without.low,withoutHigh:without.high,delta:r.avg-without.avg,deltaLow:r.low-without.low,deltaHigh:r.high-without.high};});return r;}
  function unitStats(db,a,d){if(!db.mechanics)return old.unitStats(db,a,d);d=d||{...a,count:0,stats:{attack:0,defence:0,spellPower:0,intelligence:0},skills:{},equipment:{},perks:[],talents:[],laws:{},supports:[],armyFactions:[],specialization:false,active:{},combat:{}};return assembly(db,a,d,allSources(db,a,d),0);}
  function heroStats(db,a,d){return db.mechanics?unitStats(db,a,d).hero:old.heroStats(db,a);}
  function heroResources(db,side){const h=heroStats(db,side),baseHero=old.heroStats(db,{...side,equipment:{},skills:{},perks:[],talents:[],subclass:'',specialization:false}),baseMovement=side.resources?.movement??side.mapStats?.baseMovement??175,flatMovement=num(h.movementBonus)+((side.talents||[]).includes('swiftfoot')?15:0),movementPercent=num(h.movementPerBonus),manaFlat=num(h.manaBonus)+(h.attack+h.defence)*num(h.coefBattleStatsForMaxMana),manaPercent=num(h.manaBonusPercent),manualOffset=side.resources?.mana==null?0:Number(side.resources.mana)-baseHero.intelligence*10;return{mana:Math.max(0,(h.intelligence*10+manualOffset+manaFlat)*(1+manaPercent)),movement:Math.max(0,(baseMovement+flatMovement)*(1+movementPercent)),manaFormula:'('+h.intelligence+' × 10 + '+manualOffset+' + '+manaFlat+') × '+(1+manaPercent),movementFormula:'('+baseMovement+' + '+flatMovement+') × '+(1+movementPercent),baseMovement};}
  function exchange(db,a,d,context={}){if(!db.mechanics)return old.exchange(db,a,d,context);const first=hit(db,a,d,context),tags=first.components.flatMap(x=>x.tags),ranged=tags.includes('shoot_attack'),reach=tags.includes('range_attack');
   const noRetaliation=!first.a.count||!!context.noRetaliation||first.activeAbility&&!first.action?.dealers?.some(x=>x.trigger_counter)||first.a.powers.includes('swift-strike')||ranged&&!first.d.powers.includes('countershot')||reach||a.lucky==='yes'&&(a.perks||[]).includes('Безупречный удар')||num(d.combat?.countersUsed)>=first.d.numCounters;
   function afterDamage(side,received){
    if(!received)return side;
    return {...side,combat:{...side.combat,hitsTaken:num(side.combat?.hitsTaken)+received}};
   }
   function response(damage){const left=old.losses(first.d.totalHp,first.d.hp,first.d.count,damage);if(noRetaliation||!left.survivors)return{low:0,high:0};const reply={...afterDamage(d,damage>0?1:0),count:left.survivors,topHp:left.topHp,action:'',attackMode:ranged?'ranged':'melee',distancePenalty:false,meleePenalty:false};return core(db,reply,a,{...context,counter:true},allSources(db,reply,a));}
   const parry=!noRetaliation&&first.d.powers.includes('parry'),initial={receivedA:0,receivedD:0,ah:first.a.totalHp,dh:first.d.totalHp,attack:0,counter:0,firstDamage:0,counters:num(d.combat?.countersUsed)},cloneSide=(s,h,stats)=>{const left=old.losses(stats.totalHp,stats.hp,stats.count,stats.totalHp-h);return{...s,count:left.survivors,topHp:left.topHp};};
   let paths=[initial];
   function step(counter,firstStrike=false){const next=[];for(const p of paths){if(p.ah<=0||p.dh<=0||counter&&(noRetaliation||p.counters>=first.d.numCounters)){next.push(p);continue;}
     const leftA=afterDamage(cloneSide(a,p.ah,first.a),p.receivedA),leftD=afterDamage(cloneSide(d,p.dh,first.d),p.receivedD);const acting=counter?{...leftD,action:'',attackMode:ranged?'ranged':'melee',distancePenalty:false,meleePenalty:false}:leftA,target=counter?leftA:leftD;
     const hitResult=core(db,acting,target,counter?{...context,counter:true}:context,allSources(db,acting,target));
     for(const amount of new Set([hitResult.low,hitResult.high])){const q={...p};if(amount>0)q[counter?"receivedA":"receivedD"]++;if(counter){q.ah=Math.max(0,q.ah-amount);q.counter+=amount;q.counters++;}else{q.dh=Math.max(0,q.dh-amount);q.attack+=amount;if(firstStrike)q.firstDamage=amount;}next.push(q);}
    }paths=next;}
   if(parry)step(true);step(false,true);if(!parry||first.d.faunCounter)step(true);if(first.strikes>1){step(false);if(first.d.alwaysCounter)step(true);}
   const r1=response(first.low),r2=response(first.high),min=k=>Math.min(...paths.map(p=>p[k])),max=k=>Math.max(...paths.map(p=>p[k]));
   first.logs.push('Последовательность'+(parry?' с парированием':'')+': урон атакующего '+min('attack')+'…'+max('attack')+'; ответы '+min('counter')+'…'+max('counter')+'.');
   return{...first,parry,firstActualLow:min('firstDamage'),firstActualHigh:max('firstDamage'),sequenceLow:min('attack'),sequenceHigh:max('attack'),sequenceRetaliationLow:min('counter'),sequenceRetaliationHigh:max('counter'),retaliationLow:parry?min('counter'):Math.min(r1.low,r2.low),retaliationHigh:parry?max('counter'):Math.max(r1.high,r2.high),noRetaliation};
  }
  function spell(db,slug,level,power,opts={}){
   const entry=db.spells.find(x=>x.slug===slug);
   const blocker=E.schoolBlocker(db,opts.target,entry?.school);
   if(blocker)return {data:entry,level,blockedBy:blocker,base:0,result:0,killed:0,remaining:opts.target.count,mana:0,
    isDamage:entry.category==='damage'||slug.startsWith('space-11-magic-decimate')||slug==='night-14-magic-nairas-kiss',
    values:[],effects:[],logs:[blocker.name+' · '+blocker.specName+' — школа заблокирована.']};
   if(!db.mechanics||!opts.side)return old.spell(db,slug,level,power,opts);
   const target=opts.target||opts.side,all=allSources(db,opts.side,target),a=assembly(db,opts.side,target,all,0),d=assembly(db,target,opts.side,all,1),data=db.spells.find(x=>x.slug===slug);
   const specialist=opts.side.specialization!==false&&db.heroes.find(h=>h.slug===opts.side.hero);
   const personal=specialist&&!['sullie','changeling-urgo'].includes(specialist.slug)&&specialist.spells.some(x=>x.slug===slug.replace(/-special$/,''))?specialtyTerms(specialist,opts.side.level):[];
   const personalPower=personal.find(t=>t.param==='spellPowerSidSet')?.value||0;
   const schoolPower=num(a.hero.spellPowerSchool?.[data.school]);
   const extraPower=personalPower+schoolPower;
   const personalDiscount=personal.find(t=>t.param==='magicCostSidSet')?.value||0;
   const discount=personalDiscount+num(a.hero.magicCostSid?.[slug]);
   const shift=num(a.hero.magicSchool?.[data?.school]),effectiveLevel=clamp(level+shift,1,4),base=old.spell(db,slug,effectiveLevel,num(power)+extraPower,{...opts,side:undefined,target:undefined,bonus:0,resistance:0});
   const r={...base,level:effectiveLevel,extraPower,discount,schoolBonus:specialist&&E.specialistSchool(specialist)===data.school?specialtyTerms(specialist,opts.side.level)[0].value:0,logs:[],effects:all.filter(s=>['artifact','set','law','skill','faction','hero'].includes(s.kind))};
   let bonus=clamp(opts.bonus,-100,1000)/100+num(a.hero.magicAttackPerBonus);if(opts.side.talents?.includes('conjurer'))bonus+=.1;
   let factor=1+bonus;factor*=Math.max(0,1+num(a.hero.outDmgMultipliers?.magic_damage));const resist=clamp(opts.resistance,0,100)/100;factor*=1-resist;factor*=Math.max(0,1+num(d.inDmgMods.magic_damage));
   r.immune=d.powers.includes('absolute-resistance')||d.immuneToMagic||num(db.mechanics.units[d.unit.slug]?.traits.spell_immunity_tier)>=data.tier;r.bonus=bonus;r.resistance=1-(1-resist)*Math.max(0,1+num(d.inDmgMods.magic_damage));
   if(r.isDamage&&r.base!=null){r.result=old.round(Math.max(0,r.base*(r.pure?1:r.immune?0:factor)));r.killed=old.losses(d.totalHp,d.hp,d.count,r.result).killed;}
   const surcharge=num(a.hero.magicCostSchool?.[data.school]);
   r.mana=opts.side.subclass==='ascendant'?0:Math.max(0,(num(base.mana)+num(a.hero.manaCostBonus)+discount)*(1+surcharge));
   if(personalPower||personalDiscount)r.logs.push(specialist.specName+' · '+(personalPower?'+'+personalPower+' к силе магии':personalDiscount+' маны'));
   if(schoolPower)r.logs.push('Синергия магов · +'+schoolPower+' к силе магии');
   if(surcharge)r.logs.push('Закупорка · '+signed(100*surcharge)+'% маны');
   if(discount!==personalDiscount)r.logs.push('Путеводная магия · '+(discount-personalDiscount)+' маны');
   if(data.category==='heal'&&r.base!=null&&a.hero.finalHealingBonusPercent){
    r.result=old.round(r.base*(1+a.hero.finalHealingBonusPercent));
    r.logs.push('Лечение · '+signed(100*a.hero.finalHealingBonusPercent)+'%');
   }
   const duration=r.values.find(t=>t.key==='duration');
   const extension=num(data.category==='buff'?a.hero.outComingBuffDuration:data.category==='debuff'?a.hero.outComingDebuffDuration:0);
   if(duration?.value!=null&&extension){
    duration.value+=extension;
    if(r.effectType==='duration')r.result=duration.value;
    r.logs.push('Длительность · '+signed(extension)+' раунда');
   }
   r.logs.push('Уровень с бонусами '+level+' → '+effectiveLevel,'Расход маны '+r.mana);
   if(r.isDamage)r.logs.push('База '+r.base+(r.pure?' · чистый урон':' · усиление '+signed(bonus*100)+'% · сопротивление '+(r.resistance*100).toFixed(1)+'%')+' · итог '+r.result+'.');
   for(const source of all)if(source.ops.some(op=>op.target==='hero'&&['spellPower','spellPowerPer','magicAttackPerBonus','magicSchool','manaCostBonus','outDmgMultipliers'].includes(op.key)||op.target==='unit'&&(op.key==='inDmgMods'&&op.tag==='magic_damage'||op.key==='immuneToMagic')))r.logs.push(source.name+': '+source.details.join('; '));
   return r;
  }
  E.heroStats=heroStats;E.heroResources=heroResources;E.unitStats=unitStats;E.hit=hit;E.exchange=exchange;E.spell=spell;E.effectSources=sources;E.actionList=actionList;E.activeBuffs=activeBuffs;
  E.mode=a=>infoPowers.has(a.slug)?'info':/^(magic-defense-|melee-defense-|disdain$|spell-immunity-|draconic-blade$|paradoxical-shots$|eager-for-battle$|liquidation$|piercing-sting$|power-of-the-abyss$|knowledge-of-death$|view-from-the-heavens$|demonic-stench|piercing-strike-|unyielding-i|soul-assimilator|squash-the-weak|ranged-defense|double-strike|double-shot|swift-strike|duelist|sharpshooter|seduction|absolute-resistance)/.test(a.slug)?'auto':/^(growing-teeth|blood-for-blood|heroic-presence|blasphemous-adoration|hivemind)/.test(a.slug)?'context':'manual';
  const validate=E.validate;E.validate=function(db,data){const r=validate(db,data);for(const s of r.sides){s.artifactLevels=Object.fromEntries(Object.entries(s.artifactLevels||{}).filter(([id])=>db.artifacts.some(a=>a.slug===id)).map(([id,n])=>[id,Math.floor(clamp(n,1,db.mechanics?.artifacts[id]?.max_level||1))]));s.laws=Object.fromEntries(Object.entries(s.laws||{}).filter(([id])=>db.laws?.some(l=>l.law_id===id)).map(([id,n])=>[id,Math.floor(clamp(n,0,db.laws.find(l=>l.law_id===id).level_count))]));s.perkActivation=Object.fromEntries(Object.entries(s.perkActivation||{}).filter(([id])=>db.skills.some(k=>k.slug===id)).map(([id,v])=>[id,v!==false]));s.supports=(Array.isArray(s.supports)?s.supports:[]).slice(0,6).map(x=>({unit:db.units.some(u=>u.slug===x?.unit)?x.unit:'',adjacent:!!x?.adjacent}));s.combat=s.combat||{};for(const k of ['distance','pathLength','energy','energyLevel','buffsReceived','alliedDeaths','roundsElapsed','hitsTaken','attacksMade','countersUsed'])s.combat[k]=clamp(s.combat[k],0,k==='energyLevel'?3:1000);s.combat.actor=s.combat.actor==='hero'?'hero':'unit';s.combat.heroLucky=['normal','lucky','unlucky'].includes(s.combat.heroLucky)?s.combat.heroLucky:'normal';s.combat.focusSpent=Math.floor(clamp(s.combat.focusSpent,0,100));s.combat.initialCount=Math.floor(clamp(s.combat.initialCount,0,10000000));if(!actionList(db,s).some(a=>a.id===s.action))s.action='';}if(r.calculatorSides)r.calculatorSides=E.validate(db,{schema:1,sides:r.calculatorSides}).sides;return r;};
  return E;
 }
 return{install};
});
