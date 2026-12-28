const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=path.resolve(__dirname,'../app'),ctx={};ctx.window=ctx;vm.createContext(ctx);
for(const m of fs.readFileSync(app+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g))
 if(m[1]!=='app.js')vm.runInContext(fs.readFileSync(app+'/'+m[1],'utf8'),ctx);
const {DB,Engine:E}=ctx,keys=['attack','defence','spellPower','intelligence'];
const sum=h=>keys.reduce((s,k)=>s+h[k],0);
const hero=id=>DB.heroes.find(h=>h.slug===id);
const side=(id,level=1)=>({hero:id,level,unit:'esquire',count:30,skills:{},equipment:{},perks:[],talents:[],laws:{},armyFactions:[],active:{},combat:{},stats:{attack:0,defence:0,spellPower:0,intelligence:0}});
const scholars=['aunt-daliar','kelarr-son-of-navarr','nor','pip'];
const schools={day:['sunny-rauktol','lia-the-untethered-one'],night:['lodos','shadespinner-oona'],space:['mag','gleard-the-grey'],primal:['wal-kha','khariseth']};
test('Wish to Learn gives separate integer and XP rewards on all 50 levels',()=>{
 assert.deepEqual(Array.from(DB.heroes.filter(h=>h.specKind==='experience'),h=>h.slug).sort(),scholars);
 for(const id of scholars){
  const h=hero(id),s=side(id);
  for(let n=1;n<=50;n++){
   E.setBuildLevel(s,n);
   const points=Math.floor(n/2),raw=E.heroStats(DB,s),g=E.simulateGrowth(DB,h,n);
   assert.equal(sum(raw),points);assert.ok(Math.abs((raw.expPerBonus||0)-points*.05)<1e-8);
   assert.equal(sum(g.specialty),points);assert.equal(sum(g.values),n-1+points);
   assert.ok(Math.abs(sum(E.primaryGrowth(DB,h,n).values)-n+1-points)<1e-7);
   assert.equal(sum(E.heroStats(DB,{...s,specialization:false})),0);
   const projected=E.heroStats(DB,{...s,projectGrowth:true});
   for(const k of keys)assert.equal(projected[k],h[k]+g.values[k]);
   assert.equal(E.heroResources(DB,s).mana,raw.intelligence*10);
   if(n<50)assert.equal(E.levelOffers(DB,s).extraStat,E.simulateGrowth(DB,h,n+1).steps.at(-1).extra);
  }
  E.setBuildLevel(s,19);assert.equal(sum(E.heroStats(DB,s)),9);
  E.resetHero(DB,s);assert.equal(sum(E.heroStats(DB,s)),sum(h));
  const skill='skill-tactics';assert.ok(E.learnBuildSkill(DB,s,skill));
  assert.equal(sum(E.heroStats(DB,s)),sum(h)+2);
  E.lowerSkill(DB,s,skill);assert.equal(sum(E.heroStats(DB,s)),sum(h));
 }
});
test('Bonus points coexist with late stat selections, changing seed and manual battle level',()=>{
 const h=hero('pip'),s={...side('pip',30),levelUpHistory:[{level:30,bonusStat:'attack'}],projectGrowth:true};
 for(const growthSeed of [1,205,946]){
  const g=E.simulateGrowth(DB,h,30,growthSeed,s.levelUpHistory),base=E.simulateGrowth(DB,h,30,growthSeed,s.levelUpHistory,false);
  assert.equal(sum(g.values),45);assert.equal(sum(base.values),30);
  for(const k of keys)assert.equal(g.values[k],base.values[k]+g.specialty[k]);
  const manual={...s,level:12,growthSeed,stats:base.values,projectGrowth:false};
  assert.equal(sum(E.unitStats(DB,manual,side('niev')).hero),36);
  assert.equal(sum(E.heroStats(DB,{...s,growthSeed})),sum(h)+45);
 }
});
test('Every school specialist blocks only its school, including special spells, at all ranks',()=>{
 assert.equal(DB.heroes.filter(h=>h.specKind==='magicSchool').length,8);
 for(const [school,ids] of Object.entries(schools))for(const id of ids){
  const s=side(id),enemy=side('niev');
  assert.equal(E.specialistSchool(hero(id)),school);
  for(const spell of DB.spells){
   assert.equal(!!E.schoolBlocker(DB,s,spell.school),spell.school===school);
   if(spell.school!==school)continue;
   for(let rank=1;rank<=4;rank++){
    const r=E.spell(DB,spell.slug,rank,500,{side:enemy,target:s,uses:10,initialCount:300,bonus:1000});
    assert.equal(r.blockedBy.slug,id);
    assert.equal(r.result,0);assert.equal(r.killed,0);assert.equal(r.mana,0);assert.equal(r.remaining,s.count);
    assert.ok(!r.execution);assert.equal(r.values.length,0);
   }
  }
  const sample=DB.spells.find(x=>x.school===school&&x.category==='damage'&&!x.slug.endsWith('-special'));
  for(const [level,bonus] of [[1,1],[8,1],[9,2],[17,3],[50,7]]){
   const r=E.spell(DB,sample.slug,1,10,{side:{...s,level},target:enemy});
   assert.equal(r.schoolBonus,bonus);assert.equal(r.level,Math.min(4,1+bonus));
   assert.equal(r.mana,E.spellMana(DB,sample,r.level));
  }
  assert.ok(!E.spell(DB,sample.slug,1,10,{side:enemy,target:{...s,specialization:false}}).blockedBy);
 }
});
test('Oona boosts Death’s Grip, denies even pure damage, leaves neutral spells available',()=>{
 const cast=(id,target,slug='night-6-magic-deaths-grip')=>E.spell(DB,slug,1,10,{side:side(id),target:side(target)});
 assert.equal(cast('niev','niev').result,140);
 assert.equal(cast('shadespinner-oona','niev').result,190);
 assert.equal(cast('niev','shadespinner-oona').result,0);
 assert.ok(!cast('niev','shadespinner-oona',DB.spells.find(s=>s.school==='neutral').slug).blockedBy);
});
test('All 23 spell specialists apply only to the correct spell or avatar',()=>{
 const specialists=DB.heroes.filter(h=>h.specKind==='spell');assert.equal(specialists.length,23);
 for(const h of specialists){
  const opts={side:side(h.slug,12),target:side('niev')},slug=h.spells[0].slug;
  const avatar=['sullie','changeling-urgo'].includes(h.slug);
  const discounted=['oriax','artorius-veritas'].includes(h.slug);
  for(const name of avatar?[slug]:[slug,slug+'-special']){
   const r=E.spell(DB,name,1,10,opts);
   assert.equal(r.extraPower,avatar||discounted?0:6,h.name);
   assert.equal(r.discount,discounted?-4:0,h.name);
  }
  const other=E.spell(DB,'primal-1-magic-thunderbolt',1,10,opts);
  assert.equal(other.extraPower,0);assert.equal(other.discount,0);
 }
});
test('Four spellcasting specialists affect both directions of damage or the mana pool',()=>{
 const hit=(a,b)=>E.spell(DB,'primal-1-magic-thunderbolt',1,10,{side:side(a,6),target:side(b,6)});
 for(const id of ['blackhorn','zakron-the-great']){
  assert.equal(hit(id,'niev').bonus,.25);assert.equal(hit('niev',id).bonus,-.25);
  assert.equal(hit(id,id).bonus,0);
 }
 for(const id of ['merry-elias','vatawna'])assert.equal(E.heroResources(DB,{...side(id,8),resources:{mana:100}}).mana,130);
});
test('Wish to Learn reaches the strike calculation and never duplicates when switching to manual',()=>{
 const h=hero('kelarr-son-of-navarr'),s=side(h.slug,20),target=side('niev');
 const simulated={...s,projectGrowth:true};
 const stats=E.simulateGrowth(DB,h,20,1,[],false).values;
 for(const k of keys)stats[k]+=h[k];
 const manual={...s,stats};
 assert.equal(E.heroStrike(DB,simulated,target).attributeSum,sum(h)+19+10);
 assert.equal(E.heroStrike(DB,manual,target).attributeSum,sum(h)+19+10);
 assert.equal(E.heroStrike(DB,{...manual,level:18},target).attributeSum,sum(h)+19+9);
});
