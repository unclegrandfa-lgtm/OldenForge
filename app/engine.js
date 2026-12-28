/* OldenForge calculations. No network, UI or implicit random rolls. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.Engine = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const clamp=(n,a,b)=>Math.min(b,Math.max(a,Number(n)||0));
  const round=n=>{const f=Math.floor(n),r=n-f;return Math.abs(r-.5)<1e-9?(f%2?f+1:f):Math.round(n);};
  const statKeys=['attack','defence','spellPower','intelligence'];
  const paramMap={offence:'attack',defence:'defence',spellPower:'spellPower',intelligence:'intelligence',moral:'morale',luck:'luck',hp:'hp',speed:'speed',initiative:'initiative',damageMin:'damageMin',damageMax:'damageMax'};
  function multiplier(attack,defence,legacy=false){
    if(legacy)return (20+Math.max(0,attack))/(20+Math.max(0,defence));
    const diff=attack-defence,d=Math.min(100,Math.abs(diff)),m=1+.04*d-.0002*d*(d-1);
    return diff<0?1/m:m;
  }
  function losses(total,hp,count,damage){
    const remaining=Math.max(0,total-Math.max(0,damage));
    const survivors=remaining<=0?0:Math.min(count,Math.ceil(remaining/hp));
    return {killed:count-survivors,survivors,remaining,topHp:survivors?remaining-(survivors-1)*hp:0};
  }
  // Wish to Learn grants one extra roll at each even level. The game does not
  // expose the roll. Use class weights and a separate, reproducible sequence.
  const extraLevel=(hero,level)=>hero?.specKind==='experience'&&level%2===0;
  function primaryGrowth(db,hero,level,specialization=true){
    const g=db.advancement?.find(x=>x.faction===hero?.faction&&x.classType===hero?.classType);
    const result={attack:0,defence:0,spellPower:0,intelligence:0};
    const map={offence:'attack',defence:'defence',spell_power:'spellPower',intelligence:'intelligence'};
    for(let i=1;i<level;i++){
      const pool=g?.pools?.find(p=>i>=p.level_from&&(p.level_to==null||i<=p.level_to));
      const rolls=specialization&&extraLevel(hero,i+1)?2:1;
      for(const c of pool?.chances||[])if(map[c.stat_key])result[map[c.stat_key]]+=rolls*c.chance_percent/100;
    }
    return {values:result,pools:g?.pools||[],available:!!g};
  }
  function simulateGrowth(db,hero,level,seed=1,history=[],specialization=true){
    const awards=new Map(history.filter(x=>x.bonusStat).map(x=>[x.level,x.bonusStat]));
    const table=db.advancement?.find(x=>x.faction===hero?.faction&&x.classType===hero?.classType);
    const values={attack:0,defence:0,spellPower:0,intelligence:0},specialty={...values},steps=[];
    const map={offence:'attack',defence:'defence',spell_power:'spellPower',intelligence:'intelligence'};
    let random=(Number(seed)>>>0)||1;
    let extraRandom=(random^0x9e3779b9)>>>0;
    const next=x=>(Math.imul(x,1664525)+1013904223)>>>0;
    for(let from=1;from<Math.floor(clamp(level,1,50));from++){
      const pool=table?.pools?.find(p=>from>=p.level_from&&(p.level_to==null||from<=p.level_to));
      const choices=(pool?.chances||[]).filter(c=>map[c.stat_key]&&c.chance_percent>0),total=choices.reduce((a,c)=>a+c.chance_percent,0);
      if(!total)return {values,specialty,steps,available:false};
      function draw(state){
        let roll=state/4294967296*total;
        for(const c of choices)if((roll-=c.chance_percent)<0)return c;
        return choices.at(-1);
      }
      random=next(random);
      const chosen=draw(random);
      const key=map[chosen.stat_key];values[key]++;
      let extra;
      if(specialization&&extraLevel(hero,from+1)){
        extraRandom=next(extraRandom);
        extra=map[draw(extraRandom).stat_key];
        specialty[extra]++;values[extra]++;
      }
      const bonus=awards.get(from+1);
      if(statKeys.includes(bonus))values[bonus]++;
      steps.push({level:from+1,key,chance:chosen.chance_percent,...(extra?{extra}:{}),...(bonus?{bonus}:{})});
    }
    return {values,specialty,steps,available:!!table};
  }
  // Build 27416097. Use the perk ID, not the action ID (some IDs differ).
  const doubleSkill=new Map(Object.entries({
    assault_3:'luck',assault_4:'magic-night',battlemage_4:'sorcery',battlemage_5:'resistance',
    diplomacy_1:'formation',diplomacy_4:'economy',economy_1:'logistic',economy_4:'enlightenment',
    enlightenment_2:'leadership',enlightenment_5:'tactics',first_aid_1:'trainer',
    formation_6:'trainer',formation_4:'battlemage',leadership_1:'formation',leadership_4:'magic-day',
    logistic_4:'scouting',logistic_3:'magic-space',luck_1:'magic-primal',luck_2:'economy',
    magic_day_5:'logistic',magic_night_2:'resistance',magic_primal_5:'battlemage',magic_space_2:'summoner',
    mastery_1:'sorcery',mastery_6:'scouting',protection_3:'trainer',protection_4:'diplomacy',
    resistance_4:'first-aid',scouting_1:'luck',sorcery_3:'assault',sorcery_1:'mastery',
    summoner_1:'leadership',summoner_2:'protection',summoner_3:'enlightenment',
    tactics_1:'assault',tactics_4:'protection',trainer_3:'diplomacy',trainer_5:'tactics'
  }));
  function perkPartner(id,side){
    const slug='skill-'+doubleSkill.get(id);
    return doubleSkill.has(id)&&side.skills?.[slug]>0?slug:null;
  }
  function perkBonuses(perk,side,source){
    const id=perk.subskill_id,partner=perkPartner(id,side),bonuses=[];
    for(const b of perk.bonuses||[]){
      if(b.type==='heroActionBonusAddition'&&(doubleSkill.has(id)||id==='resistance_1'||/^magic_(day|night|primal|space)_1$/.test(id)))continue;
      const p=[...b.parameters],factor=partner?2:1;
      if(p[0]==='spellPowerSchoolSet'){
        const others=['day','night','space','primal'].filter(s=>s!==p[1]&&side.skills?.['skill-magic-'+s]>0);
        p[2]=String(Number(p[2])+3*others.length);
      }else if(id==='resistance_1'&&p[0]==='magicCostSchoolSet'){
        if(side.skills?.['skill-magic-'+p[1]]>0)p[3]=String(Number(p[3])*2);
      }else if(partner&&b.type!=='battleSubskillBonus'){
        // Never scale a tier, a spell ID or the percentage column of a flat mana discount.
        const ix=b.type==='astrologyExp'?0:p[0]==='magicCostSidSet'?2:p.length-1;
        p[ix]=String(Number(p[ix])*factor);
      }
      bonuses.push({...b,source,perkId:id,partner,factor,parameters:p});
    }
    return bonuses;
  }
  function skillBonuses(db,side){
    const result=[];
    for(const skill of db.skills){const rank=side.skills?.[skill.slug]||0;if(!rank)continue;
      const level=skill.rawLevels?.find(x=>x.level===rank);
      for(const b of level?.bonuses||[])result.push({...b,source:skill.name});
      for(const name of new Set(side.perks||[])){
        const index=skill.perks?.findIndex(x=>x.name===name)??-1;if(index<0)continue;
        const perk=[...(skill.rawPerks||[])].sort((a,b)=>a.unlock_level-b.unlock_level||a.display_order-b.display_order)[index];
        if(perk&&rank>=perk.unlock_level)result.push(...perkBonuses(perk,side,name));
      }
    }
    return result;
  }
  function heroStats(db,side){
    const h=db.heroes.find(x=>x.slug===side.hero);
    const result={attack:0,defence:0,spellPower:0,intelligence:0,morale:0,luck:0,hp:0,damageMin:0,damageMax:0,speed:0,initiative:0,log:[],unresolved:[],modifiers:[]};
    for(const k of statKeys)result[k]=Number(side.stats?.[k]??h?.[k]??0);
    const specialist=side.specialization!==false&&h?.specKind==='experience';
    if(side.projectGrowth||specialist){
      const g=simulateGrowth(db,h,side.level,side.growthSeed,side.levelUpHistory,specialist);
      if(g.available)for(const k of statKeys)result[k]=side.projectGrowth?Number(h[k])+g.values[k]:result[k]+g.specialty[k];
      if(side.projectGrowth)result.log.push('Пример распределения очков по таблице класса.');
    }
    for(const k of ['luck','morale'])result[k]=Number(side.stats?.[k]||0);
    const perc={};
    for(const b of skillBonuses(db,side))if(b.type==='heroStat'&&b.receiverAllegiance!=='enemy'){
      const p=b.parameters||[],key=paramMap[p[0]];
      if(key&&p.length===2&&Number.isFinite(Number(p[1])))result[key]+=Number(p[1]);
    }
    for(const slug of Object.values(side.equipment||{})){
      const item=db.artifacts.find(x=>x.slug===slug);if(!item)continue;
      let unsupported=false;
      for(const b of item.effect?.bonuses||[]){
        if(b.allegiance&&b.allegiance!=='own'){unsupported=true;continue;}
        const key=paramMap[b.param];
        if(key){result[key]+=b.value;}
        else if(b.param==='all'){for(const k of statKeys)result[k]+=b.value;}
        else if(/^(offence|defence|spellPower|intelligence)(Per|Perc)$/.test(b.param)){
          const base=b.param.replace(/Per(c)?$/,'');const k=paramMap[base];perc[k]=(perc[k]||0)+b.value;
        }else unsupported=true;
      }
      result.log.push(item.name+': '+item.shortEffect);
      if(unsupported||item.effect?.more)result.unresolved.push('Особые эффекты «'+item.name+'»: '+item.summary);
    }
    const talentStat={warrior:'attack',custodian:'defence',wizard:'spellPower',scientist:'intelligence'};
    for(const t of side.talents||[])if(talentStat[t])perc[talentStat[t]]=(perc[talentStat[t]]||0)+.1;
    if((side.talents||[]).includes('jack-of-all-trades'))for(const k of statKeys)result[k]+=1;
    if(side.subclass==='unstoppable')for(const k of statKeys)result[k]+=6;
    if(side.subclass==='triumvirate-emissary')for(const k of ['attack','defence','spellPower'])perc[k]=(perc[k]||0)+.2;
    for(const k of statKeys)result[k]=Math.max(0,result[k]*(1+(perc[k]||0)));
    // Specialization terms come from the game data; only numeric, combat-relevant terms are applied.
    if(side.specialization!==false)for(const term of h?.scaling?.terms||[]){
      const steps=side.level<(term.firstStepLevel||term.levelStep)?0:1+Math.floor((side.level-(term.firstStepLevel||term.levelStep))/(term.levelStep||1));
      const value=Number(term.base||0)+steps*Number(term.increment||0);
      if(term.param==='expPerBonus')result.expPerBonus=value;
      else if(term.subject==='ownCreatures'&&term.param?.includes('DmgMods.')&&!term.receivers?.length)result.modifiers.push({param:term.param,value,source:h.specName});
      else if(value!==0)result.unresolved.push('Специализация «'+h.specName+'»: '+(h.specDescription||h.specSummary));
    }
    const equipped=Object.values(side.equipment||{}).map(s=>db.artifacts.find(x=>x.slug===s)).filter(Boolean);
    for(const set of db.sets||[]){const pieces=equipped.filter(x=>x.setId===set.id).length;for(const tier of set.tiers||[])if(pieces>=tier.piecesRequired)result.unresolved.push('Комплект «'+set.name+'», '+pieces+' предмета: '+tier.text);}
    for(const skill of db.skills)if(side.skills?.[skill.slug]>0){
      const b=skillBonuses(db,{...side,skills:{[skill.slug]:side.skills[skill.slug]}});
      if(b.some(x=>/^(battleSubskillBonus|heroActionBonusAddition|heroBattleAbility|startBattleUnfrozenUnitCountBonus|startBattleUnitsCountPerTierBonus)$/.test(x.type)))result.unresolved.push('Проверьте условия навыка «'+skill.name+'» и выбранных поднавыков.');
    }
    if(side.subclass&&!['paragon','ascendant','harbinger-of-doom','defender-of-the-forest','unfathomable','unstoppable','triumvirate-emissary'].includes(side.subclass)){const c=db.classes.find(x=>x.slug===side.subclass);if(c)result.unresolved.push('Подкласс «'+c.name+'»: '+c.description);}
    result.unresolved=[...new Set(result.unresolved)];
    return result;
  }
  const abilityMode={
    'soul-assimilator':'auto','squash-the-weak':'auto','beelzebub-s-agenda':'auto','seduction':'auto',
    'double-strike':'auto','double-shot':'auto','swift-strike':'auto','duelist':'auto','absolute-resistance':'auto',
    'sharpshooter':'auto','hivemind-nest-protector':'context','blasphemous-adoration':'context','blasphemous-adoration-v2':'context','blasphemous-adoration-v3':'context',
    'living':'info','undead':'auto','construct':'auto','hive-spawn':'auto','embodiment':'info','dragon':'info','magic-creature':'info',
    'melee-attack':'info','ranged-attack':'context','long-reach':'context','flying':'info','blink':'info'
  };
  function mode(a){if(abilityMode[a.slug])return abilityMode[a.slug];if(/^ranged-defense/.test(a.slug))return 'auto';return 'manual';}
  function unitStats(db,side,opponent){
    const u=db.units.find(x=>x.slug===side.unit)||db.units[0];
    const hero=heroStats(db,side),v={...u,unit:u,hero,log:[],warnings:[],damageBonus:0};
    const bm=clamp(side.skills?.['skill-battlemage'],0,3);
    const ratio=[0,.2,.3,.4][bm];
    v.attack=u.attack+hero.attack*(1-ratio)+hero.spellPower*ratio;
    v.defence=u.defence+hero.defence*(1-ratio)+hero.intelligence*ratio;
    v.hp=u.hp+hero.hp;v.damageMin=u.damageMin+hero.damageMin;v.damageMax=u.damageMax+hero.damageMax;
    v.luck=(u.luck||0)+hero.luck+Number(side.luck||0);
    v.morale=(u.morale||0)+hero.morale+Number(side.morale||0);
    v.speed=u.speed+hero.speed;v.initiative=u.initiative+hero.initiative;
    const enemyUnit=db.units.find(x=>x.slug===opponent.unit);
    const enemyFactions=new Set([enemyUnit?.faction,...(opponent.armyFactions||[])]);
    if(u.powers.includes('soul-assimilator')){
      let boost=1;
      if(side.active?.adoration)boost=u.powers.includes('blasphemous-adoration-v3')?4:2;
      const applied=[];
      if(enemyFactions.has('human')){v.attack*=1+.25*boost;applied.push('атака +'+(25*boost)+'%');}
      if(enemyFactions.has('undead')){v.defence*=1+.25*boost;applied.push('защита +'+(25*boost)+'%');}
      if(enemyFactions.has('nature')){v.luck+=2*boost;v.morale+=2*boost;applied.push('удача и дух +'+(2*boost));}
      if(enemyFactions.has('dungeon')){v.damageBonus+=.1*boost;applied.push('урон +'+(10*boost)+'%');}
      if(enemyFactions.has('unfrozen')){v.hp*=1+.2*boost;applied.push('здоровье +'+(20*boost)+'%');}
      if(enemyFactions.has('neutral')){v.speed+=2*boost;applied.push('скорость +'+(2*boost));}
      v.log.push('Ассимилятор душ: '+(applied.join(', ')||'нет подходящей фракции')+(boost>1?' · поклонение ×'+boost:''));
    }
    if(u.powers.includes('hivemind-nest-protector')&&side.hiveAllies){v.defence+=clamp(side.hiveAllies,0,6);v.log.push('Защитник гнезда: +'+side.hiveAllies+' защиты.');}
    if(u.powers.includes('squash-the-weak')&&enemyUnit){const p=.03*Math.max(0,u.tier-enemyUnit.tier);v.damageBonus+=p;if(p)v.log.push('Топчет лилипутов: +'+Math.round(p*100)+'% урона.');}
    const perks=side.perks||[];
    const ownBonuses=skillBonuses(db,side).filter(b=>b.type==='unitStat'&&b.receiverAllegiance!=='enemy');
    const enemyBonuses=skillBonuses(db,opponent).filter(b=>b.type==='unitStat'&&b.receiverAllegiance==='enemy');
    for(const b of [...ownBonuses,...enemyBonuses]){const p=b.parameters||[],key=paramMap[p[0]];
      if(key&&p.length===2){v[key]+=Number(p[1])||0;v.log.push(b.source+': '+p[0]+' '+p[1]);}
      else if(/^(offence|defence|hp)(Perc|Per)$/.test(p[0])){const k=paramMap[p[0].replace(/Per(c)?$/,'')];v[k]*=1+(Number(p[1])||0);}
    }
    if(perks.includes('Боевой раж'))v.attack+=v.morale;
    if(perks.includes('Как повезёт'))v.defence+=v.luck;
    if(u.moraleMin==null||u.moraleMax==null)v.morale=0;else v.morale=clamp(v.morale,u.moraleMin,u.moraleMax);
    if(u.luckMin==null||u.luckMax==null)v.luck=0;else v.luck=clamp(v.luck,u.luckMin,u.luckMax);
    v.attack=Math.max(0,v.attack);v.defence=Math.max(0,v.defence);v.hp=Math.max(1,v.hp);
    v.count=clamp(side.count,0,1e7);v.count=Math.floor(v.count);
    v.totalHp=v.count?((v.count-1)*v.hp+clamp(side.topHp||v.hp,1,v.hp)):0;
    for(const a of u.abilities||[])if(mode(a)==='manual')v.warnings.push(a.name);
    return v;
  }
  function hit(db,attacker,defender,context={}){
    const a=unitStats(db,attacker,defender),d=unitStats(db,defender,attacker),logs=[...a.log];
    const ranged=attacker.attackMode==='ranged',reach=attacker.attackMode==='reach';
    let m=multiplier(a.attack,d.defence,context.legacy),typed=1,all=1+a.damageBonus;
    const tagMatches=tag=>tag==='basic_attack'||(ranged&&tag==='shoot_attack')||(reach&&tag==='range_attack')||(!ranged&&!reach&&tag==='melee_attack');
    let typeIncoming=1;
    const outgoingGroups={},incomingGroups={};
    const add=(groups,tag,value)=>{groups[tag]=(groups[tag]||0)+(Number(value)||0);};
    for(const b of skillBonuses(db,attacker)){const p=b.parameters;if(b.type==='unitStat'&&b.receiverAllegiance!=='enemy'&&p[0]==='modifierSet'&&p[1]==='outDmgMods'&&tagMatches(p[2]))add(outgoingGroups,p[2],p[3]);}
    for(const b of skillBonuses(db,defender)){const p=b.parameters;if(b.type==='unitStat'&&b.receiverAllegiance!=='enemy'&&p[0]==='modifierSet'&&p[1]==='inDmgMods'&&tagMatches(p[2]))add(incomingGroups,p[2],p[3]);}
    for(const mod of a.hero.modifiers){
      const tag=mod.param.split('.').pop();
      if(!mod.param.includes('outDmgMods.'))continue;
      if(tagMatches(tag))add(outgoingGroups,tag,mod.value);
      if(tag==='all')all+=mod.value;
    }
    for(const mod of d.hero.modifiers){if(mod.param.includes('inDmgMods.')&&tagMatches(mod.param.split('.').pop()))add(incomingGroups,mod.param.split('.').pop(),mod.value);}
    if(ranged){
      // Distance and adjacent-enemy penalties are explicit context, not guessed board geometry.
      if(attacker.distancePenalty&&!a.powers.includes('sharpshooter')){all*=.5;logs.push('Дальний выстрел: ×0,5 (ручной переключатель дистанции).');}
      for(const ability of d.unit.abilities||[])if(/^ranged-defense/.test(ability.slug)){
        const pct=Number(ability.description.replaceAll('\u00a0',' ').match(/(\d+)%/)?.[1]||0)/100;
        add(incomingGroups,'shoot_attack',-pct);logs.push(ability.name+': −'+Math.round(pct*100)+'% урона выстрелом.');
      }
    }
    typed=Object.values(outgoingGroups).reduce((total,bonus)=>total*Math.max(0,1+bonus),1);
    typeIncoming=Object.values(incomingGroups).reduce((total,bonus)=>total*Math.max(0,1+bonus),1);
    if(attacker.meleePenalty&&a.powers.includes('ranged-attack')&&!a.powers.includes('duelist')){all*=.5;logs.push('Стрелок в ближнем бою: ×0,5.');}
    all*=1+clamp(attacker.damageBonus,-100,1000)/100;
    all*=1-clamp(defender.reduction,0,100)/100;
    if(defender.defending){d.defence*=1.2;m=multiplier(a.attack,d.defence,context.legacy);logs.push('Защита: +20% к защите цели (сценарный модификатор).');}
    const lucky=attacker.lucky==='yes'||attacker.subclass==='defender-of-the-forest';
    const unlucky=attacker.lucky==='no'||defender.subclass==='harbinger-of-doom';
    const luckMult=lucky?1.5:unlucky?.5:1;
    let min=a.damageMin,max=a.damageMax;
    if(a.unit.powers.includes('seduction')){} // Incoming rule is applied to defender below.
    if(d.unit.powers.includes('seduction')||defender.subclass==='paragon'||defender.subclass==='unfathomable')max=min;
    if(attacker.subclass==='paragon'||attacker.subclass==='unfathomable')min=max;
    const strikes=a.powers.includes('double-strike')||a.powers.includes('double-shot')?2:1;
    const factor=Math.max(0,m)*Math.max(0,typed)*Math.max(0,typeIncoming)*Math.max(0,all)*luckMult;
    // One strike per result; a second strike can follow a retaliation and is shown separately.
    const low=Math.max(0,round(a.count*min*factor)),high=Math.max(0,round(a.count*max*factor));
    const perLuck=(attacker.perks||[]).includes('Животная уверенность')?((attacker.skills?.['skill-magic-primal']||0)>0?.1:.09):.08;
    const avg=(low+high)/2,expectedLuck=attacker.lucky==='auto'&&attacker.subclass!=='defender-of-the-forest'&&defender.subclass!=='harbinger-of-doom'?1+.5*a.luck*perLuck:1;
    const lowLoss=losses(d.totalHp,d.hp,d.count,low),highLoss=losses(d.totalHp,d.hp,d.count,high);
    logs.unshift('Атака '+a.attack.toFixed(2)+' − защита '+d.defence.toFixed(2)+' → ×'+m.toFixed(4));
    logs.push(a.count+' × '+min+'…'+max+' × '+m.toFixed(4)+' × '+typed.toFixed(3)+' × '+Math.max(0,typeIncoming).toFixed(3)+' × '+all.toFixed(3)+' × '+luckMult+' = '+low+'…'+high);
    if(strikes>1)logs.push('Двойная атака: цифры выше за один удар; второй удар зависит от выживших после ответа.');
    return {a,d,low,high,avg,expected:avg*expectedLuck,expectedLuck,strikes,multiplier:m,killedMin:lowLoss.killed,killedMax:highLoss.killed,logs,luckChance:Math.abs(a.luck)*perLuck*100,moraleChance:Math.abs(a.morale)*4};
  }
  function exchange(db,attacker,defender,context={}){
    const first=hit(db,attacker,defender,context);
    const noRetaliation=attacker.attackMode==='ranged'||attacker.attackMode==='reach'||first.a.powers.includes('swift-strike')||context.noRetaliation||attacker.lucky==='yes'&&(attacker.perks||[]).includes('Безупречный удар');
    function response(damage){
      const left=losses(first.d.totalHp,first.d.hp,first.d.count,damage);
      if(noRetaliation||!left.survivors)return {low:0,high:0,survivors:left.survivors};
      const h=hit(db,{...defender,count:left.survivors,topHp:left.topHp,attackMode:'melee',distancePenalty:false,meleePenalty:false},attacker,context);
      return {...h,survivors:left.survivors};
    }
    const r1=response(first.low),r2=response(first.high);
    return {...first,retaliationLow:Math.min(r1.low,r2.low),retaliationHigh:Math.max(r1.high,r2.high),noRetaliation};
  }
  function evaluateFormula(f,spellPower,heroLevel=1){
    if(!f)return null;
    const n=f.axis==='heroLevel'?heroLevel:spellPower;
    if(f.kind==='linear')return (f.base||0)+(f.perPoint||0)*n;
    if(f.kind==='step')return (f.base||0)+(f.bonus||0)*Math.floor(n/(f.per||1));
    return null;
  }
  // Game Atlas, build 27416097. Only spells with changing costs are listed.
  const rankCosts={"day-17-magic-clear-view":[10,6,6,6],
    "day-6-magic-cleansing-ray":[10,6,6,6],
    "neutral-magic-second-sight":[15,11,11,11],
    "neutral-magic-shadow-form":[20,14,14,14],
    "neutral-magic-light-gate":[18,10,10,10],
    "neutral-magic-town-portal":[24,18,18,18],
    "neutral-magic-dimension-door":[22,14,14,14],
    "neutral-magic-pocket-dimension":[22,18,18,18],
    "night-17-magic-read-minds":[10,7,7,7],
    "night-5-magic-shade-cloak":[7,7,4,4],
    "night-18-magic-nairas-veil":[16,12,12,12],
    "night-14-magic-nairas-kiss":[18,14,14,14],
    "primal-17-magic-groundsight":[10,6,6,6],
    "primal-7-magic-wall-of-flame":[12,9,9,9],
    "space-3-magic-energyze":[9,7,7,7],
    "space-8-magic-carapace":[18,14,14,14],
    "space-15-magic-trap-snare":[10,5,5,5],
    "space-14-magic-doreaths-tide":[23,23,19,19]};
  function spellMana(db,s,level){
    const costs=s.mana_costs??s.manaCosts??(String(db.meta?.build)==='27416097'?rankCosts[s.slug.replace(/-special$/,'')]:null);
    return costs?.[clamp(level,1,4)-1]??s.manaCost;
  }
  function spell(db,spellSlug,level,power,opts={}){
    const s=db.spells.find(x=>x.slug===spellSlug);if(!s)return null;
    const row=s.scaling?.byLevel?.find(x=>level>=x.from&&level<=x.to);
    const terms=[...(s.scaling?.constant||[]),...(row?.terms||[])];
    const values=terms.map(t=>({...t,value:evaluateFormula(t.formula,power,opts.heroLevel||1)}));
    const isDamage=s.category==='damage';
    const damage=values.filter(x=>x.stat==='damage'&&x.value!=null);
    const pure=damage.some(x=>/pure/i.test(x.key||''))||/чистого урона/.test(s.shortEffect)&&!/магического урона/.test(s.shortEffect);
    let base=isDamage?(damage.length?damage[0].value:null):(values.find(x=>x.stat==='hp'&&x.value!=null)||values.find(x=>x.value!=null))?.value??null;
    const hero=opts.side?heroStats(db,opts.side):null;
    const target=opts.target?unitStats(db,opts.target,opts.side||opts.target):null;
    let bonus=clamp(opts.bonus,-100,1000)/100;
    if(opts.side?.skills?.['skill-sorcery'])bonus+=[0,.2,.25,.3][clamp(opts.side.skills['skill-sorcery'],0,3)];
    const ownUnit=opts.side&&db.units.find(x=>x.slug===opts.side.unit);
    if(ownUnit?.powers?.includes('beelzebub-s-agenda'))bonus+=.25;
    if(opts.side?.talents?.includes('conjurer'))bonus+=.1;
    let resist=clamp(opts.resistance,0,100)/100;
    if(opts.target?.skills?.['skill-resistance'])resist=1-(1-resist)*(1-[0,.15,.25,.35][clamp(opts.target.skills['skill-resistance'],0,3)]);
    let immune=!!target?.powers.includes('absolute-resistance');
    const result=base==null?null:isDamage?Math.max(0,round(base*(pure?1:1+bonus)*(pure?1:immune?0:1-resist))):Math.max(0,round(base));
    return {data:s,values,base,result,pure,immune,bonus,resistance:resist,mana:opts.side?.subclass==='ascendant'?0:spellMana(db,s,level),killed:isDamage&&target&&result!=null?losses(target.totalHp,target.hp,target.count,result).killed:null,isDamage,effectType:s.category==='heal'?'healing':s.category==='summon'?'summon':values[0]?.key==='duration'?'duration':'other'};
  }
  function chances(db,side){
    const hero=db.heroes.find(x=>x.slug===side.hero);
    const rows=db.skills.map(skill=>{
      const offer=skill.chances?.offers?.find(o=>o.faction_id===hero?.faction&&o.class_type===hero?.classType);
      const heroId=hero?.atlasId;
      const override=skill.chances?.hero_overrides?.find(o=>o.hero_id===heroId&&o.levels?.includes(side.level+1));
      return {skill,weight:override?.weight??offer?.base_weight??0,baseWeight:offer?.base_weight||0,baseTotal:offer?.base_total_weight||0,basePercent:offer?.base_percent??null,override:!!override,selected:side.skills?.[skill.slug]||0,specialPools:(offer?.special_pools||[]).filter(p=>p.levels?.includes(side.level+1))};
    });
    const baseTotal=rows.find(x=>x.baseTotal>0)?.baseTotal||0;
    const adjustedTotal=baseTotal+rows.reduce((sum,r)=>sum+(r.override?r.weight-r.baseWeight:0),0);
    return rows.map(r=>({...r,totalWeight:adjustedTotal,chancePercent:adjustedTotal>0?r.weight/adjustedTotal*100:null}));
  }
  function validate(db,data){
    if(!data||data.schema!==1||!Array.isArray(data.sides)||data.sides.length!==2)throw Error('Это не файл сборки OldenForge версии 1.');
    const pending=[[data,0]];
    while(pending.length){
      const [node,depth]=pending.pop();
      if(depth>32)throw Error('Слишком много вложенных объектов.');
      for(const [k,v] of Object.entries(node)){
        if(['__proto__','prototype','constructor'].includes(k)||/[<>]/.test(k))throw Error('Недопустимое поле сценария.');
        if(v&&typeof v==='object')pending.push([v,depth+1]);
      }
    }
    const result=JSON.parse(JSON.stringify(data));
    result.name=String(result.name||'Импортированный сценарий').slice(0,100);
    result.linkBuild=result.linkBuild!==false;
    result.context={legacy:!!result.context?.legacy,noRetaliation:!!result.context?.noRetaliation,includeArtifacts:result.context?.includeArtifacts!==false};
    const magic=result.magic||{};
    result.magic={spell:db.spells.some(x=>x.slug===magic.spell)?magic.spell:db.spells[0].slug,level:Math.floor(clamp(magic.level||1,1,4)),power:clamp(magic.power,0,10000),bonus:clamp(magic.bonus,-100,1000),resistance:clamp(magic.resistance,0,100),linked:magic.linked!==false};
    for(const s of result.sides){
      if(!db.units.some(x=>x.slug===s.unit)||!db.heroes.some(x=>x.slug===s.hero))throw Error('В сборке есть неизвестный герой или существо.');
      s.count=Math.floor(clamp(s.count,0,1e7));s.level=Math.floor(clamp(s.level,1,50));
      s.stats=s.stats||{};for(const k of statKeys)s.stats[k]=clamp(s.stats[k],0,10000);
      for(const k of ['luck','morale'])s.stats[k]=clamp(s.stats[k],-100,100);s.projectGrowth=!!s.projectGrowth;s.subclassManual=s.subclassManual===true;s.growthSeed=(Number(s.growthSeed)>>>0)||1;s.resources={mana:s.resources?.mana==null?null:clamp(s.resources.mana,0,100000),movement:s.resources?.movement==null?175:clamp(s.resources.movement,0,10000)};
      s.skills=Object.fromEntries(Object.entries(s.skills||{}).filter(([id])=>db.skills.some(x=>x.slug===id)).map(([id,r])=>[id,Math.floor(clamp(r,0,3))]));
      if(Object.values(s.skills).filter(Boolean).length>8)throw Error('У героя больше восьми навыков.');
      const equipment={},seen=new Set();for(const [slot,slug] of Object.entries(s.equipment||{})){const item=db.artifacts.find(x=>x.slug===slug);if(!item||seen.has(slug))continue;const expected=slot.replace(/\d+$/,'');if(expected!==item.slot)continue;if(item.slot==='ring'&&!/^ring[12]$/.test(slot))continue;if(item.slot==='item_slot'&&!/^item_slot[1-4]$/.test(slot))continue;if(!['ring','item_slot'].includes(item.slot)&&slot!==item.slot)continue;equipment[slot]=slug;seen.add(slug);}s.equipment=equipment;
      s.talents=[...new Set((s.talents||[]).filter(t=>db.talents.some(x=>x.slug===t)))];
      if(s.subclass&&!db.classes.some(c=>c.slug===s.subclass&&c.baseClasses.includes(db.heroes.find(h=>h.slug===s.hero).classType+'_'+db.heroes.find(h=>h.slug===s.hero).faction)))s.subclass='';
      s.perks=Array.isArray(s.perks)?s.perks.filter(p=>db.skills.some(k=>(s.skills[k.slug]||0)>0&&k.perks.some(x=>x.name===p))):[];
      s.lucky=['auto','yes','no'].includes(s.lucky)?s.lucky:'auto';
      s.attackMode=['melee','ranged','reach'].includes(s.attackMode)?s.attackMode:'melee';
      s.armyFactions=(s.armyFactions||[]).filter(f=>['human','undead','nature','demon','unfrozen','dungeon','neutral'].includes(f));
    }
    if(Array.isArray(data.calculatorSides)&&data.calculatorSides.length===2)result.calculatorSides=validate(db,{schema:1,sides:data.calculatorSides}).sides;else delete result.calculatorSides;
    return result;
  }
  return {clamp,round,multiplier,losses,heroStats,unitStats,hit,exchange,spell,spellMana,evaluateFormula,primaryGrowth,simulateGrowth,chances,validate,abilityMode,mode,skillBonuses,perkBonuses,perkPartner};
});
