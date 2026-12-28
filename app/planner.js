/* SPDX-License-Identifier: MIT — build edits and reproducible hypothetical offers. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else factory().install(root.Engine);})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const integer=(value,a,b)=>Math.max(a,Math.min(b,Math.floor(Number(value)||0))),rank=(side,id)=>integer(side.skills?.[id],0,3),tier=(p,i)=>p.tier||(i<3?2:3);
 function install(E){
  E.skillDescription=function(skill,level=1){const text=skill.ranks?.[level-1]?.description||skill.shortEffect;if(text)return text;const raw=skill.rawLevels?.find(row=>row.level===level),gold=raw?.bonuses?.find(b=>b.type==='sideRes'&&b.parameters?.[0]==='gold');if(gold)return '+'+Number(gold.parameters[1]).toLocaleString('ru-RU')+' золота ежедневно.';return raw?.english_description&&!/\{\d+\}/.test(raw.english_description)?raw.english_description:'Описание в игровой базе не указано.';};
  function trim(side,skill,next){side.skills??={};if(next)side.skills[skill.slug]=next;else delete side.skills[skill.slug];side.perks=(side.perks||[]).filter(name=>!skill.perks.some((p,i)=>p.name===name&&tier(p,i)>next));}
  E.lowerSkill=function(db,side,id){const skill=db.skills.find(s=>s.slug===id),from=rank(side,id);if(!skill||!from)return false;rollback(db,side,id,from-1);trim(side,skill,from-1);if(!side.skills[id]&&side.perkActivation)delete side.perkActivation[id];return true;};
  E.raiseSkill=function(db,side,id){const skill=db.skills.find(s=>s.slug===id),from=rank(side,id);if(!skill||from===3||!from&&Object.values(side.skills||{}).filter(Boolean).length>=8)return false;side.skills??={};side.skills[id]=from+1;return true;};
  E.selectBuildPerk=function(db,side,id,index){const skill=db.skills.find(s=>s.slug===id),p=skill?.perks[index];if(!p||!rank(side,id))return false;const target=tier(p,index);side.perkActivation??={};side.perkActivation[id]=false;side.perks=(side.perks||[]).filter(name=>!skill.perks.some((other,i)=>name===other.name&&tier(other,i)===target));side.perks.push(p.name);side.skills[id]=Math.max(rank(side,id),target);return true;};
  E.removeBuildPerk=function(db,side,id,target){const skill=db.skills.find(s=>s.slug===id);if(!skill||![2,3].includes(target)||!rank(side,id))return false;const granted=side.includeArtifacts!==false&&side.perkActivation?.[id]!==false&&Object.values(side.equipment||{}).some(item=>(db.mechanics?.artifacts[item]?.bonuses||[]).some(b=>b.type==='heroTemporallyActiveSubSkills'&&b.parameters?.[0]?.replaceAll('_','-')===id))&&rank(side,id)>=target;
   if(!granted&&!skill.perks.some((p,i)=>tier(p,i)===target&&(side.perks||[]).includes(p.name)))return false;
   side.perkActivation??={};side.perkActivation[id]=false;const next=Math.min(rank(side,id),target-1);rollback(db,side,id,next);trim(side,skill,next);return true;
  };
  function rng(seed){let value=seed>>>0;return ()=>{value=(value+0x6d2b79f5)>>>0;let x=value;x=Math.imul(x^x>>>15,x|1);x^=x+Math.imul(x^x>>>7,x|61);return ((x^x>>>14)>>>0)/4294967296;};}
  function heroSeed(id){let result=2166136261;for(const c of String(id))result=Math.imul(result^c.charCodeAt(0),16777619)>>>0;return result;}
  const equipped=side=>side?.includeArtifacts===false?{...side,equipment:{},artifactLevels:{}}:side;
  E.buildLoadout=equipped;
  for(const name of ['heroStats','heroResources','unitStats','effectSources','activePerkIds','hit','exchange']){const original=E[name];E[name]=function(db,side,opponent,...args){return original(db,equipped(side),equipped(opponent),...args);};}
  const loadouts=E.battleLoadouts;E.battleLoadouts=(sides,context={})=>loadouts(sides.map(equipped),context);
  const spell=E.spell;E.spell=(db,id,level,power,opts={})=>spell(db,id,level,power,{...opts,side:equipped(opts.side),target:equipped(opts.target)});
  E.resetHero=function(db,side){const hero=db.heroes.find(h=>h.slug===side.hero);if(!hero)return false;Object.assign(side,{level:1,manualLevel:false,stats:{attack:hero.attack,defence:hero.defence,spellPower:hero.spellPower,intelligence:hero.intelligence,luck:0,morale:0},skills:Object.fromEntries(hero.skills.map(k=>[k.slug,1])),perks:[],talents:[],subclass:'',subclassManual:false,projectGrowth:false,growthSeed:1,offerSeed:1,levelUpHistory:[],perkActivation:{},resources:{mana:null,movement:175}});return true;};
  E.skillPriority=function(db,side,id){const hero=db.heroes.find(h=>h.slug===side.hero);if(id.startsWith('skill-faction-'))return 0;const magic=hero?.classType==='magic',martial=['skill-assault','skill-protection','skill-formation','skill-battle-artistry','skill-tactics'],arcane=['skill-battlemage','skill-magic-day','skill-magic-night','skill-magic-primal','skill-magic-space','skill-mastery','skill-sorcery','skill-summoner','skill-wisdom'],support=['skill-logistic','skill-luck','skill-leadership','skill-resistance','skill-first-aid','skill-enlightenment'];return (magic?arcane:martial).includes(id)?1:support.includes(id)?2:(magic?martial:arcane).includes(id)?4:3;};
  E.orderedSkills=function(db,side){const rows=E.chances(db,side),faction=db.heroes.find(h=>h.slug===side.hero)?.skills.find(k=>k.slug.startsWith('skill-faction-'))?.slug;return rows.filter(r=>r.weight>0||r.skill.slug===faction||r.selected>0).sort((a,b)=>E.skillPriority(db,side,a.skill.slug)-E.skillPriority(db,side,b.skill.slug)||b.weight-a.weight||a.skill.name.localeCompare(b.skill.name,'ru'));};
  function requiredLevel(db,side){
   const hero=db.heroes.find(h=>h.slug===side.hero);
   const invested=Object.values(side.skills||{}).reduce((sum,value)=>sum+integer(value,0,3),0);
   // Talent choices that replaced a rank consume their own level.
   const spent=(side.levelUpHistory||[]).filter(x=>x.talent||x.bonusStat).length;
   return Math.max(1,1+invested+spent-(hero?.skills.length||0));
  }
  E.nextSkillAddsLevel=(db,side)=>requiredLevel(db,side)>=side.level;
  E.setBuildLevel=(side,level)=>{
   const next=integer(level,1,50);
   if(next!==side.level)side.levelUpHistory=(side.levelUpHistory||[]).filter(x=>(x.bonusStat||x.talent)&&x.level<=next);
   side.level=next;
   side.manualLevel=true;
  };
  function skillGain(db,side,id,rank){
   if(requiredLevel(db,side)>side.level)return advance(db,side,id,rank);
   return {level:side.level,skill:id,rank,usedExistingLevel:true};
  }
  function rollback(db,side,id,to){
 const initial=db.heroes.find(h=>h.slug===side.hero)?.skills.some(k=>k.slug===id)?1:0;
 const history=side.levelUpHistory||[];
 for(let n=rank(side,id);n>to;n--){
  const index=history.findLastIndex(x=>x.skill===id&&x.rank===n);
  if(index<0&&n<=initial)continue;
  const gain=index>=0?history.splice(index,1)[0]:null;
  if(side.level<=1||(!gain&&(side.manualLevel||side.level>requiredLevel(db,side)-(rank(side,id)-n))))continue;
  if(gain?.stat&&!gain.simulated&&!side.projectGrowth&&side.stats){
   side.stats[gain.stat]=Math.max(0,(Number(side.stats[gain.stat])||0)-1);
   if(gain.stat==='intelligence'&&side.resources?.mana!=null)side.resources.mana=Math.max(0,side.resources.mana-10);
  }
  side.level--;
  if(gain)for(const step of history)if(step.level>gain.level)step.level--;
  side.offerSeed=(((side.offerSeed||1)-7919)>>>0)||1;
 }
}
  function advance(db,side,id,to){if(side.level>=50)return false;const level=integer(side.level,1,50)+1,hero=db.heroes.find(h=>h.slug===side.hero),step=E.simulateGrowth(db,hero,level,side.growthSeed).steps.find(s=>s.level===level),stat=step?.key||null;if(!side.projectGrowth&&stat){side.stats??={};side.stats[stat]=(Number(side.stats[stat])||0)+1;if(stat==='intelligence'&&side.resources?.mana!=null)side.resources.mana=Number(side.resources.mana)+10;}side.level=level;side.offerSeed=((side.offerSeed||1)+7919)>>>0;side.levelUpHistory=[...(side.levelUpHistory||[]),{level,skill:id,rank:to,stat,simulated:!!side.projectGrowth}].slice(-49);return {level,skill:id,rank:to,stat};}
  E.learnBuildSkill=function(db,side,id){const from=rank(side,id);if(from||!E.raiseSkill(db,side,id))return false;return skillGain(db,side,id,1);};
  E.learnBuildPerk=function learnBuildPerk(db,side,id,index){
 const skill=db.skills.find(k=>k.slug===id),perk=skill?.perks[index],from=rank(side,id);
 if(!perk||!from)return false;
 const target=tier(perk,index);
 if(target>from+1)return false;
 // Filling missing perks of imported ranks and replacing perks are free edits.
 if(!E.selectBuildPerk(db,side,id,index))return false;
 return target>from?skillGain(db,side,id,target):{level:side.level,replacement:true};
};
  E.levelOffers=function(db,side){const next=integer(side.level,1,50)+1;const maximum=next>50;const occupied=Object.values(side.skills||{}).filter(Boolean).length,pool=E.chances(db,side).filter(row=>row.weight>0&&row.selected<3&&(row.selected>0||occupied<8)),eligibleTotal=pool.reduce((a,b)=>a+b.weight,0),random=rng((heroSeed(side.hero)^Math.imul(next,2654435761)^((Number(side.offerSeed)>>>0)||1))>>>0),remaining=[...pool],offers=[];
   while(offers.length<3&&remaining.length){const priority=Math.min(...remaining.map(r=>E.skillPriority(db,side,r.skill.slug))),preferred=remaining.filter(r=>E.skillPriority(db,side,r.skill.slug)===priority),total=preferred.reduce((sum,row)=>sum+row.weight,0);let value=random()*total,index=0;for(;index<preferred.length-1;index++){value-=preferred[index].weight;if(value<0)break;}const row=preferred[index];remaining.splice(remaining.indexOf(row),1);offers.push({slug:row.skill.slug,from:row.selected,to:row.selected+1,weight:row.weight,tablePercent:row.chancePercent,eligiblePercent:row.weight/eligibleTotal*100});}
   const hero=db.heroes.find(h=>h.slug===side.hero),growth=E.simulateGrowth(db,hero,next,side.growthSeed),step=growth.steps.find(s=>s.level===next);const statsOnly=!maximum&&Object.values(side.skills||{}).filter(n=>n===3).length===8;
   const keys=['attack','defence','spellPower','intelligence'],statOptions=[];
   if(statsOnly)while(statOptions.length<3)statOptions.push(keys.splice(Math.floor(random()*keys.length),1)[0]);
   return {nextLevel:Math.min(50,next),maximum,offers,stat:step?.key||null,extraStat:side.specialization!==false?step?.extra:null,statsOnly,statOptions,eligibleTotal,approximate:true};
  };
  E.acceptLevelOffer=function(db,side,id){const proposal=E.levelOffers(db,side),offer=proposal.offers.find(x=>x.slug===id);if(!offer||offer.from)return false;
   return E.learnBuildSkill(db,side,id);
  };
  E.acceptStatLevel=(db,side,choice)=>{
   const proposal=E.levelOffers(db,side),bonus=choice??proposal.statOptions[0];
   if(!proposal.statsOnly||!proposal.statOptions.includes(bonus))return false;
   const gain=advance(db,side,'',0);
   if(!gain)return false;
   side.levelUpHistory.at(-1).bonusStat=bonus;
   if(!side.projectGrowth)side.stats[bonus]=(Number(side.stats[bonus])||0)+1;
   if(bonus==='intelligence'&&side.resources?.mana!=null)side.resources.mana=Number(side.resources.mana)+10;
   return {...gain,bonus};
  };
  // Patch 0.82.24. Keep the skill sampler independent of the talent roll.
  E.promotion=function(db,side){
   const proposal=E.levelOffers(db,side),known=side.talents||[];
   const spare=Boolean(proposal.offers.length&&!E.nextSkillAddsLevel(db,side));
   const result={...proposal,spare,talentOptions:[],talentLevel:null,catchUp:false};
   if(known.length>=3)return result;
   // Selecting a milestone via the editor or wheel must not forfeit its choice.
   const milestones=[8,18,50],due=milestones.filter(l=>l<=side.level)[known.length];
   const level=due||proposal.nextLevel;
   const guaranteed=!!due||(!spare&&!proposal.maximum&&milestones.includes(level));
   const random=rng((heroSeed(side.hero)^Math.imul(level,2246822519)^((side.offerSeed||1)>>>0))>>>0);
   const mixed=!spare&&!proposal.maximum&&level>=30&&level<50&&(level>=40||random()<0.5);
   if(!guaranteed&&!mixed)return result;
   const pool=db.talents.filter(t=>!known.includes(t.slug));
   for(let i=0;i<(guaranteed?3:1)&&pool.length;i++)result.talentOptions.push(pool.splice(Math.floor(random()*pool.length),1)[0].slug);
   result.talentLevel=level;
   result.catchUp=!!due;
   result.spare=false;
   result.offers=proposal.offers.slice(0,guaranteed?0:2);
   result.statOptions=proposal.statOptions.slice(0,guaranteed?0:2);
   return result;
  };
  E.acceptTalentOffer=function(db,side,slug){
   const p=E.promotion(db,side);
   if(!p.talentOptions.includes(slug))return false;
   if(!p.catchUp){
    if(!advance(db,side,'',0))return false;
    side.levelUpHistory.at(-1).talent=slug;
   }else side.offerSeed=((side.offerSeed||1)+7919)>>>0;
   side.talents=[...(side.talents||[]),slug];
   side.subclassManual=false;
   const h=db.heroes.find(t=>t.slug===side.hero);
   const valid=db.classes.filter(c=>c.baseClasses.includes(h.classType+'_'+h.faction)&&c.talents.every(id=>side.talents.includes(id)));
   if(valid.length===1)side.subclass=valid[0].slug;
   return true;
  };
  const validate=E.validate;E.validate=function(db,data){const result=validate(db,data);for(const side of [...result.sides,...(result.calculatorSides||[])]){// The bundled Jadame example used to pin its target at 100, even after changing units.
    if(result.name==='Удар героя · Язва — Защитник Джадама'&&side.combat?.initialCount===100&&!side.combat.initialCountManual&&side.supports?.some(x=>x.unit==='ent-upg'&&x.adjacent)) E.setInitialCount(side,0);
    side.talents=(side.talents||[]).slice(0,3);side.manualLevel=side.manualLevel===true;side.includeArtifacts=side.includeArtifacts!==false;side.offerSeed=(Number(side.offerSeed)>>>0)||1;side.levelUpHistory=(Array.isArray(side.levelUpHistory)?side.levelUpHistory:[]).slice(-49).filter(x=>(x?.skill===''||db.skills.some(s=>s.slug===x?.skill))&&x.level>=2&&x.level<=50).map(x=>({level:integer(x.level,2,50),skill:x.skill,rank:integer(x.rank,x.skill?1:0,3),simulated:!!x.simulated,...(!x.skill&&db.talents.some(t=>t.slug===x.talent)?{talent:x.talent}:{}),...(!x.skill&&['attack','defence','spellPower','intelligence'].includes(x.bonusStat)?{bonusStat:x.bonusStat}:{}),stat:['attack','defence','spellPower','intelligence'].includes(x.stat)?x.stat:null}));}return result;};
  return E;
 }
 return {install};
});
