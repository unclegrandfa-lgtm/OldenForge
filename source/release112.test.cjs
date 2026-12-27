const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),c={};c.window=c;vm.createContext(c);const app=path.resolve(__dirname,'../app');for(const m of fs.readFileSync(app+'/index.html','utf8').matchAll(/<script src="([^"]+)"[^>]*><\/script>/g))if(m[1]!=='app.js')vm.runInContext(fs.readFileSync(app+'/'+m[1],'utf8'),c);const E=c.Engine,DB=c.DB;
const side=(extra={})=>({hero:'stinger',unit:'esquire',count:10,level:2,stats:{attack:25,defence:0,spellPower:0,intelligence:0,luck:0,morale:0},skills:{'skill-battle-artistry':3},equipment:{},perks:[],talents:[],laws:{},combat:{},active:{},supports:[],armyFactions:[],specialization:false,growthSeed:1,...extra});

test('All heroes can progress 1–50 with three guaranteed talent rounds, no duplicate awards',()=>{
 for(const hero of DB.heroes){
  const s=side({hero:hero.slug});E.resetHero(DB,s);
  for(let level=2;level<=50;level++){
   const p=E.promotion(DB,s),choice=p.offers[0];
   assert.equal(p.nextLevel,level,hero.slug);
   if([8,18,50].includes(level)){
    assert.equal(p.talentLevel,level);
    assert.equal(new Set(p.talentOptions).size,3);
    assert.ok(p.talentOptions.every(t=>!s.talents.includes(t)));
    assert.equal(p.offers.length+p.statOptions.length,0);
    assert.ok(E.acceptTalentOffer(DB,s,p.talentOptions[0]));
    assert.equal(E.acceptTalentOffer(DB,s,p.talentOptions[0]),false);
   }else if(choice){
    if(choice.from)assert.ok(E.learnBuildPerk(DB,s,choice.slug,choice.from===1?0:3));
    else assert.ok(E.acceptLevelOffer(DB,s,choice.slug));
   }else{
    if(level>=40)assert.equal(p.talentOptions.length,1);
    assert.equal(p.statOptions.length+p.talentOptions.length,3);
    assert.ok(E.acceptStatLevel(DB,s,p.statOptions[0]));
   }
   assert.equal(s.level,level,hero.slug);
  }
  assert.equal(s.talents.length,3);
  assert.equal(s.levelUpHistory.length,49);
  assert.ok(E.promotion(DB,s).maximum);
 }
});
test('Manual levels and imports recover missed talents without adding extra levels',()=>{
 const s=side();E.resetHero(DB,s);E.setBuildLevel(s,50);
 for(const level of [8,18,50]){
  const p=E.promotion(DB,s);assert.equal(p.talentLevel,level);assert.ok(p.catchUp);
  assert.ok(E.acceptTalentOffer(DB,s,p.talentOptions[0]));
  assert.equal(s.level,50);
 }
 const restored=E.validate(DB,{...c.EXAMPLES[4],sides:[s,side()]}).sides[0];
 assert.equal(restored.talents.length,3);assert.equal(E.promotion(DB,restored).talentOptions.length,0);
});
test('A mixed talent replaces a stat option and the third talent suppresses all later draws',()=>{
 const s=side({level:39,talents:['blademaster','custodian'],skills:Object.fromEntries(DB.skills.slice(0,8).map(x=>[x.slug,3]))});
 const p=E.promotion(DB,s);assert.equal(p.talentOptions.length,1);assert.equal(p.statOptions.length,2);
 assert.ok(E.acceptTalentOffer(DB,s,p.talentOptions[0]));assert.equal(s.level,40);
 assert.equal(E.promotion(DB,s).talentOptions.length,0);assert.equal(E.promotion(DB,s).statOptions.length,3);
});
test('Dungeon stance and laws affect total potential once. HP only limits the applied value',()=>{
 const [s,d]=structuredClone(c.EXAMPLES[4].sides);
 for(const [stance,total,bonus] of [['',4028,0],['attack',4268,240],['defence',4292,264],['spellPower',4268,240]]){
  s.combat.stance=stance;
  const r=E.heroStrike(DB,s,d);
  assert.equal(r.stanceDamage,bonus);assert.equal(r.potentialDamage,total);assert.equal(r.low,1200);
  assert.equal(E.heroStrikePotential(DB,s).potentialDamage,total);
 }
 s.laws={fraction_law_dungeon_22:2};assert.equal(E.heroStrike(DB,s,d).potentialDamage,4516);
 s.subclass='';const plain=E.heroStrike(DB,s,d);s.combat.stance='';
 assert.equal(plain.stanceDamage,0);assert.equal(E.heroStrike(DB,s,d).potentialDamage,plain.potentialDamage);
});
const factionSide=(faction,extra={})=>side({hero:DB.heroes.find(h=>h.faction===faction).slug,count:1000,stats:{attack:0,defence:0,spellPower:0,intelligence:0},skills:{},...extra});
test('Law bonuses follow creature, target and faction rather than the selected slot',()=>{
 const d=factionSide('human'),s=factionSide('dungeon',{unit:'minos'});
 const base=E.unitStats(DB,s,d);
 s.laws={fraction_law_dungeon_18:1,fraction_law_dungeon_20:1};
 assert.equal(E.unitStats(DB,s,d).attack,base.attack+2);
 assert.equal(E.unitStats(DB,d,s).initiative,E.unitStats(DB,d,side()).initiative-1);
 s.hero=d.hero;assert.equal(E.unitStats(DB,s,d).attack,base.attack);
});
test('Laws enable double larva attacks and faun counters only for the specified troops',()=>{
 const d=factionSide('nature',{unit:'elf-tracker-upg-alt'}),s=factionSide('demon',{unit:'lava-larva'});
 assert.equal(E.hit(DB,s,d).strikes,1);
 s.laws={fraction_law_demon_30:1};assert.equal(E.hit(DB,s,d).strikes,2);
 s.unit='esquire';assert.equal(E.hit(DB,s,d).strikes,1);
 const first=E.exchange(DB,s,d);
 d.laws={fraction_law_nature_5:1};
 const double=E.exchange(DB,s,d);
 assert.ok(double.parry&&double.d.faunCounter);assert.equal(double.d.numCounters,first.d.numCounters+1);
 assert.ok(double.sequenceRetaliationHigh>first.sequenceRetaliationHigh);
});
test('Native land is counted once and attacks on summoned targets are conditional',()=>{
 const s=factionSide('human'),d=factionSide('undead');
 const plain=E.unitStats(DB,d,s).initiative;
 d.laws={fraction_law_undead_20:1};
 assert.equal(E.unitStats(DB,d,s).initiative,plain+1);d.nativeTerrain=true;assert.equal(E.unitStats(DB,d,s).initiative,plain+1);
 const before=E.hit(DB,s,d).high;
 s.laws={fraction_law_human_33:2};assert.equal(E.hit(DB,s,d).high,before);d.combat.summoned=true;assert.ok(E.hit(DB,s,d).high>before);
});

test('Execution follows the current stack unless the player enters a starting count',()=>{
 const [a,d]=structuredClone(c.EXAMPLES[4].sides);
 Object.assign(a,{level:17,stats:{attack:7,defence:9,spellPower:4,intelligence:3,luck:0,morale:0},perks:['Казнь'],equipment:{},laws:{fraction_law_dungeon_22:2},projectGrowth:false,combat:{actor:'hero',stance:'attack'}});
 Object.assign(d,{hero:'sunny-rauktol',level:1,unit:'hydra-upg',count:19,skills:{},equipment:{},supports:[]});
 const report=()=>{const r=E.heroStrike(DB,a,d);return [r.initialCount,r.executionThreshold,r.strikeKills,r.executionKills,r.killedMin,r.low,r.executionDamage];};
 assert.deepEqual(report(),[19,2,4,0,4,681,0]);
 E.setInitialCount(d,100);
 assert.deepEqual(report(),[100,15,4,15,19,3040,2359]);
 d.count=20;
 assert.deepEqual(report(),[100,15,4,0,4,681,0]);
 E.setInitialCount(d,0);
 assert.deepEqual(report(),[20,3,4,0,4,681,0]);
});
test('Repeated hits on a wounded stack separate deaths from weapon, strike and execution',()=>{
 const [a,d]=structuredClone(c.EXAMPLES[4].sides);
 Object.assign(a,{level:1,perks:['Казнь']});
 Object.assign(d,{count:40,topHp:3,combat:{initialCount:100},supports:[]});
 const r=E.heroStrike(DB,a,d);
 assert.deepEqual([r.hits.length,r.strikeKills,r.artifactKills,r.executionKills,r.killedMin],[2,30,2,8,40]);
 for(let count=1;count<=100;count++){
  d.count=count;
  const h=E.heroStrike(DB,a,d);
  assert.equal(h.strikeKills+h.artifactKills+h.executionKills,h.killedMin);
  assert.ok(h.killedMin<=count);
 }
});
test('Only remove the obsolete starting count of the old Jadame example',()=>{
 const old=structuredClone(c.EXAMPLES[4]),target=old.sides[1];
 target.count=19;target.unit='hydra-upg';target.combat.initialCount=100;
 const reload=()=>E.initialStackCount(E.validate(DB,structuredClone(old)).sides[1]);
 assert.equal(reload(),19);
 target.combat.initialCount=800;assert.equal(reload(),800);
 E.setInitialCount(target,100);assert.equal(reload(),100);
 old.name='Custom';delete target.combat.initialCountManual;assert.equal(reload(),100);
});
