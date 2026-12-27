const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),c={};c.window=c;vm.createContext(c);const app=path.resolve(__dirname,'../app');for(const m of fs.readFileSync(app+'/index.html','utf8').matchAll(/<script src="([^"]+)"[^>]*><\/script>/g))if(m[1]!=='app.js')vm.runInContext(fs.readFileSync(app+'/'+m[1],'utf8'),c);const E=c.Engine,DB=c.DB;
const side=(extra={})=>({hero:'stinger',unit:'esquire',count:10,level:2,stats:{attack:25,defence:0,spellPower:0,intelligence:0,luck:0,morale:0},skills:{'skill-battle-artistry':3},equipment:{},perks:[],talents:[],laws:{},combat:{},active:{},supports:[],armyFactions:[],specialization:false,growthSeed:1,...extra});
const combat=DB.skills.find(s=>s.slug==='skill-battle-artistry'),advanced=combat.perks.find(p=>p.tier===2),expert=combat.perks.find(p=>p.tier===3);
test('Skill right-click downgrade trims higher perks and can remove a starting skill',()=>{const s=side({perks:[advanced.name,expert.name]});assert.ok(E.lowerSkill(DB,s,combat.slug));assert.equal(s.skills[combat.slug],2);assert.ok(s.perks.includes(advanced.name));assert.ok(!s.perks.includes(expert.name));assert.ok(E.lowerSkill(DB,s,combat.slug));assert.equal(s.skills[combat.slug],1);assert.equal(s.perks.length,0);assert.ok(E.lowerSkill(DB,s,combat.slug));assert.ok(!(combat.slug in s.skills));assert.equal(E.lowerSkill(DB,s,combat.slug),false);const id=DB.heroes.find(h=>h.slug===s.hero).skills[0].slug;s.skills[id]=1;assert.ok(E.lowerSkill(DB,s,id));assert.ok(!(id in s.skills));});
test('Removing expert perk lowers to advanced; removing advanced clears dependent perks and lowers to basic',()=>{const s=side({perks:[advanced.name,expert.name]});assert.ok(E.removeBuildPerk(DB,s,combat.slug,3));assert.equal(s.skills[combat.slug],2);assert.deepEqual(s.perks,[advanced.name]);assert.ok(E.selectBuildPerk(DB,s,combat.slug,combat.perks.indexOf(expert)));assert.equal(s.skills[combat.slug],3);assert.ok(E.removeBuildPerk(DB,s,combat.slug,2));assert.equal(s.skills[combat.slug],1);assert.equal(s.perks.length,0);assert.equal(E.removeBuildPerk(DB,s,combat.slug,2),false);});
test('Selecting a perk raises rank and selecting it again preserves selection',()=>{const s=side({skills:{[combat.slug]:1}}),index=combat.perks.indexOf(expert);E.selectBuildPerk(DB,s,combat.slug,index);assert.equal(s.skills[combat.slug],3);E.selectBuildPerk(DB,s,combat.slug,index);assert.equal(s.perks.filter(p=>p===expert.name).length,1);assert.equal(s.skills[combat.slug],3);});
test('Removing an artifact-granted perk disables automatic activation and lowers skill',()=>{const s=side({equipment:{unic_slot:'holy-sigil-of-the-second-man-artifact'}});assert.ok(E.removeBuildPerk(DB,s,combat.slug,3));assert.equal(s.skills[combat.slug],2);assert.equal(s.perkActivation[combat.slug],false);assert.equal(s.equipment.unic_slot,'holy-sigil-of-the-second-man-artifact');});
test('Next offers are reproducible, distinct, eligible, and never exceed skill slots or maximum rank',()=>{for(const hero of DB.heroes)for(const level of [1,10,30,49]){const s=side({hero:hero.slug,level,skills:Object.fromEntries(hero.skills.map(k=>[k.slug,1]))}),r=E.levelOffers(DB,s);assert.equal(r.offers.length,3,hero.slug);assert.equal(new Set(r.offers.map(x=>x.slug)).size,3);assert.deepEqual(r,E.levelOffers(DB,s));for(const offer of r.offers){assert.ok(offer.weight>0);assert.equal(offer.to,(s.skills[offer.slug]||0)+1);assert.ok(offer.to<=3);}}const s=side(),eligible=E.chances(DB,s).filter(x=>x.weight>0).slice(0,8);s.skills=Object.fromEntries(eligible.map(x=>[x.skill.slug,2]));for(const o of E.levelOffers(DB,s).offers)assert.ok(s.skills[o.slug]);s.skills=Object.fromEntries(eligible.map(x=>[x.skill.slug,3]));assert.equal(E.levelOffers(DB,s).offers.length,0);assert.equal(E.levelOffers(DB,{...s,level:50}).maximum,true);});
test('Accepting an offer raises one hero level, one skill rank and exactly one manual primary stat',()=>{const s=side(),before=JSON.parse(JSON.stringify(s)),r=E.levelOffers(DB,s),offer=r.offers[0],gain=E.acceptLevelOffer(DB,s,offer.slug);assert.equal(gain.level,3);assert.equal(s.skills[offer.slug],(before.skills[offer.slug]||0)+1);assert.equal(['attack','defence','spellPower','intelligence'].reduce((sum,k)=>sum+s.stats[k]-before.stats[k],0),1);assert.equal(s.stats[r.stat],before.stats[r.stat]+1);assert.equal(s.levelUpHistory.at(-1).level,3);const unchanged=JSON.stringify(s);assert.equal(E.acceptLevelOffer(DB,s,'not-a-skill'),false);assert.equal(JSON.stringify(s),unchanged);});
test('Simulated growth advances after skills are complete',()=>{const s=side({projectGrowth:true,level:30}),before=JSON.stringify(s.stats),old=E.heroStats(DB,s);s.skills=Object.fromEntries(DB.skills.slice(0,8).map(skill=>[skill.slug,3]));assert.ok(E.acceptStatLevel(DB,s));const next=E.heroStats(DB,s);assert.equal(JSON.stringify(s.stats),before);assert.equal(s.level,31);assert.equal(['attack','defence','spellPower','intelligence'].reduce((sum,k)=>sum+next[k]-old[k],0),2);});
test('Knowledge gain increases an explicitly entered maximum mana by ten',()=>{let s;for(let attempt=1;attempt<100;attempt++){const candidate=side({hero:DB.heroes.find(h=>h.classType!=='might').slug,growthSeed:attempt*104729,level:1,resources:{mana:90,movement:175}});if(E.levelOffers(DB,candidate).stat==='intelligence'){s=candidate;break;}}assert.ok(s);const p=E.levelOffers(DB,s);E.acceptLevelOffer(DB,s,p.offers[0].slug);assert.equal(s.resources.mana,100);});
test('Reroll seed and progression history roundtrip while old scenarios remain valid',()=>{const s=side({offerSeed:8765}),r=E.levelOffers(DB,s);E.acceptLevelOffer(DB,s,r.offers[0].slug);const saved=E.validate(DB,{schema:1,sides:[s,side()]});assert.equal(saved.sides[0].offerSeed,8765+7919);assert.equal(saved.sides[0].levelUpHistory.length,1);assert.deepEqual(E.levelOffers(DB,saved.sides[0]),E.levelOffers(DB,s));assert.equal(E.validate(DB,{schema:1,sides:[side(),side()]}).sides[0].offerSeed,1);});
test('Regression: Protector raises full set damage even when a tiny target dies during the first application',()=>{const s=side({level:2,skills:{},talents:['blademaster','custodian'],equipment:{item_slot1:'orb-of-destruction-artifact',left_hand:'excalibur-artifact',right_hand:'caduceus-artifact'}}),target=side({skills:{},level:1,stats:{attack:0,defence:0,spellPower:0,intelligence:0}}),up={...s,subclass:'protector-of-jadame'},base=E.heroStrikePotential(DB,s),better=E.heroStrikePotential(DB,up);assert.equal(base.perHit,60);assert.equal(base.low,120);assert.equal(better.perHit,120);assert.equal(better.low,240);assert.equal(better.plannedStrikes,2);for(const count of [0,1,10,10000]){const t={...target,count},r=E.heroStrike(DB,up,t);assert.ok(r.low<=r.d.totalHp);assert.equal(r.potentialDamage,240);assert.equal(r.killedMin,Math.min(count,r.killedMin));assert.equal(E.heroStrikePotential(DB,up).low,240);}});
test('Full build potential is monotonic for positive attribute bonuses and does not inherit target-only defenses',()=>{const s=side({level:31,subclass:'protector-of-jadame',talents:['blademaster','custodian']}),base=E.heroStrikePotential(DB,s);for(const key of ['attack','defence','spellPower','intelligence']){const plus={...s,stats:{...s.stats,[key]:s.stats[key]+5}};assert.ok(E.heroStrikePotential(DB,plus).low>base.low);}const defended=side({skills:{'skill-resistance':3,'skill-first-aid':1},perks:[DB.skills.flatMap(k=>k.perks).find(p=>p.id==='resistance_4').name]});assert.ok(E.heroStrike(DB,s,defended).perHit<base.perHit);assert.equal(base.low,base.perHit*base.plannedStrikes);});

test('Full build offers three distinct extra stats, applies one in addition to natural growth and stops at 50',()=>{
 const s=side({level:49,skills:Object.fromEntries(DB.skills.slice(0,8).map(skill=>[skill.slug,3]))});
 const p=E.levelOffers(DB,s),total=()=>Object.values(s.stats).reduce((a,b)=>a+b,0),old=total();
 assert.equal(new Set(p.statOptions).size,3);
 assert.equal(E.acceptStatLevel(DB,s,'mana'),false);
 assert.ok(E.acceptStatLevel(DB,s,p.statOptions[2]));
 assert.equal(total(),old+2);assert.equal(s.level,50);assert.equal(E.acceptStatLevel(DB,s),false);
 assert.equal(E.validate(DB,{schema:1,sides:[s,side()]}).sides[0].levelUpHistory.at(-1).bonusStat,p.statOptions[2]);
});
test('Spell mana follows effective rank, including a third-level discount and free magic',()=>{
 for(const [id,costs] of Object.entries({'neutral-magic-town-portal':[24,18,18,18],'night-5-magic-shade-cloak':[7,7,4,4],'space-8-magic-carapace-special':[18,14,14,14]})){
  for(const [i,cost] of costs.entries()){
   assert.equal(E.spell(DB,id,i+1,1).mana,cost);
   assert.equal(E.spell(DB,id,i+1,1,{side:side()}).mana,cost);
   assert.equal(E.spell(DB,id,i+1,1,{side:side({subclass:'ascendant'})}).mana,0);
  }
 }
});

test('All heroes can finish the wheel, then choose a bonus through level 50',()=>{
 for(const h of DB.heroes){
  const s={hero:h.slug};E.resetHero(DB,s);
  for(let n=0;n<24&&!E.levelOffers(DB,s).statsOnly;n++){
   const o=E.levelOffers(DB,s).offers[0],skill=DB.skills.find(x=>x.slug===o.slug);
   assert.ok(o.from?E.learnBuildPerk(DB,s,o.slug,skill.perks.findIndex(p=>p.tier===o.to)):E.acceptLevelOffer(DB,s,o.slug),h.slug);
  }
  assert.equal(s.level,25-h.skills.length);
  while(s.level<50){
   const proposal=E.levelOffers(DB,s);assert.equal(proposal.statOptions.length,3);
   assert.ok(E.acceptStatLevel(DB,s,proposal.statOptions[1]));
  }
  assert.equal(E.acceptStatLevel(DB,s),false);
 }
});

test('Manually setting a high level covers every missing skill rank',()=>{
 for(const level of [28,50]){
  const s={hero:'stinger'};E.resetHero(DB,s);E.setBuildLevel(s,level);
  const old=JSON.stringify(s.stats);
  for(let n=0;n<24;n++){
   const o=E.levelOffers(DB,s).offers[0];if(!o)break;
   const k=DB.skills.find(x=>x.slug===o.slug);
   assert.ok(o.from?E.learnBuildPerk(DB,s,k.slug,k.perks.findIndex(p=>p.tier===o.to)):E.acceptLevelOffer(DB,s,o.slug));
  }
  assert.equal(Object.values(s.skills).filter(x=>x===3).length,8);
  assert.equal(s.level,level);assert.equal(JSON.stringify(s.stats),old);
  assert.equal(E.levelOffers(DB,s).statOptions.length,level===50?0:3);
  assert.equal(E.levelOffers(DB,s).maximum,level===50);
 }
});
