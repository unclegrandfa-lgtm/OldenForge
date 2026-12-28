const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const app=path.resolve(__dirname,'../app'),ctx={};ctx.window=ctx;vm.createContext(ctx);
for(const m of fs.readFileSync(app+'/index.html','utf8').matchAll(/<script src="([^"]+)"/g))
 if(m[1]!=='app.js')vm.runInContext(fs.readFileSync(app+'/'+m[1],'utf8'),ctx);
const {DB,Engine:E}=ctx;
const stats={attack:5,defence:10,spellPower:15,intelligence:20};
const make=(skills={},perks=[])=>({hero:'niev',level:10,unit:'esquire',count:30,skills,perks,equipment:{},talents:[],laws:{},armyFactions:[],active:{},combat:{adjacentEnemies:2,notAllied:true},supports:[{unit:'angel',adjacent:true}],stats:{...stats},specialization:false});
const source=(s,name)=>E.effectSources(DB,s,make()).find(x=>x.name===name);
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
test('All 38 double bonuses follow the owner’s matching skill, once at any rank',()=>{
 let count=0;
 for(const sk of DB.skills)for(const p of sk.perks){
  const raw=sk.rawPerks.find(r=>r.subskill_id===p.id);
  if(!/double/i.test(raw.english_description))continue;
  count++;
  const partner=DB.skills.find(x=>x.name===p.description.split('навыком ').at(-1).trim());
  assert.ok(partner,p.name);
  const s=make({[sk.slug]:p.tier},[p.name]);
  const base=source(s,p.name);
  assert.ok(base.ops.length&&!base.pending.length&&!base.partner,p.name);
  for(const rank of [1,2,3]){
   s.skills[partner.slug]=rank;
   const active=source(s,p.name);
   assert.equal(active.partner,partner.slug,p.name);
   assert.equal(active.ops.length,base.ops.length);
   for(const [i,op] of active.ops.entries()){
    assert.equal(op.key,base.ops[i].key);assert.equal(op.tag,base.ops[i].tag);
    assert.ok(op.value!==0,p.name);near(op.value,base.ops[i].value*2);
   }
  }
  delete s.skills[partner.slug];
  assert.deepEqual(source(s,p.name).ops,base.ops);
  s.skills[sk.slug]--;assert.equal(source(s,p.name),undefined);
 }
 assert.equal(count,38);
});
test('Endless Charisma doubles the four increments, not the four totals',()=>{
 const s=make({'skill-enlightenment':3},['Бесконечная харизма']);
 const enemy=make({'skill-tactics':3});
 for(const rank of [0,1,3,0]){
  s.skills['skill-tactics']=rank;
  const delta=rank?2:1,hero=E.heroStats(DB,s,enemy);
  for(const k of Object.keys(stats))assert.equal(hero[k],stats[k]+delta);
  assert.equal(E.heroResources(DB,s).mana,200+10*delta);
  assert.equal(E.heroStrike(DB,s,enemy).attributeSum,50+4*delta);
  assert.equal(E.unitStats(DB,s,enemy).hero.attack,5+delta);
  assert.deepEqual(s.stats,stats);
 }
 s.skills['skill-tactics']=1;s.talents=['warrior'];near(E.heroStats(DB,s).attack,7*1.1);
});
test('A seal grants the same conditional perk once even if already learned',()=>{
 const s=make({'skill-enlightenment':3,'skill-tactics':1});
 s.equipment={item1:'holy-sigil-of-insara-artifact'};
 const name='Бесконечная харизма';
 assert.deepEqual(Array.from(source(s,name).ops,x=>x.value),[2,2,2,2]);
 s.perks=[name];assert.equal(source(s,name).ops.length,4);
 s.perks=[];s.includeArtifacts=false;assert.equal(source(s,name),undefined);
});
test('Bonuses apply to the correct side, including territory and adjacent stacks',()=>{
 const s=make({'skill-assault':3,'skill-magic-night':3,'skill-resistance':1},['Защитники реальности','Хроническая слабость']);
 const d=make();
 near(E.heroStats(DB,d,s).spellPower,12);
 near(E.unitStats(DB,d,s).hp,E.unitStats(DB,d).hp-2);
 near(E.heroStats(DB,s,d).spellPower,15);
 const a=make({'skill-leadership':3,'skill-magic-day':1},['Где не садится солнце']);
 near(E.heroStats(DB,a).attack,9);a.combat.notAllied=false;near(E.heroStats(DB,a).attack,5);
 const t=make({'skill-tactics':3,'skill-assault':1,'skill-protection':1},['Один за всех','Все за одного']);
 const before=E.unitStats(DB,{...t,perks:[]}),after=E.unitStats(DB,t);
 near(after.attack-before.attack,4);near(after.defence-before.defence,2);
});
test('Mana, movement and lucky strikes use the boosted coefficient exactly once',()=>{
 const s=make({'skill-formation':3,'skill-trainer':1},['Магический порядок']);
 near(E.heroResources(DB,s).mana,260);
 const m=make({'skill-magic-day':3,'skill-logistic':1},['Скорость света']);
 near(E.heroResources(DB,m).movement,195*1.1);
 const a=make({'skill-magic-primal':3,'skill-battlemage':1},['Правление хаоса']);
 const ordinary=E.heroStrike(DB,a,make());
 a.combat.heroLucky='lucky';const lucky=E.heroStrike(DB,a,make());
 near(lucky.multiplier/ordinary.multiplier,2.5);
 assert.equal(lucky.perHit,E.round(ordinary.baseDamage*ordinary.multiplier*2.5));
});
test('School synergy adds three per other school. Mana surcharge depends on the defender’s matching school',()=>{
 for(const key of ['day','night','primal','space']){
  const sk=DB.skills.find(x=>x.slug==='skill-magic-'+key),p=sk.perks.find(x=>x.id==='magic_'+key+'_1');
  const s=make({[sk.slug]:3},[p.name]);
  assert.equal(E.heroStats(DB,s).spellPowerSchool[key],6);
  for(const k of ['day','night','primal','space'])s.skills['skill-magic-'+k]=3;
  assert.equal(E.heroStats(DB,s).spellPowerSchool[key],15);
  const spell=DB.spells.find(x=>x.school===key&&x.manaCost>0);
  const enemy=make({'skill-resistance':3},['Закупорка']);
  const cast=target=>E.spell(DB,spell.slug,1,10,{side:s,target});
  const raw=cast(make());assert.equal(raw.extraPower,15);
  near(cast(enemy).mana,raw.mana*1.2);
  enemy.skills[sk.slug]=1;near(cast(enemy).mana,raw.mana*1.4);
 }
});
test('Spell discounts, durations and healing use actual perk values',()=>{
 const cast=(s,slug)=>E.spell(DB,slug,1,10,{side:s,target:make()});
 const a=make({'skill-logistic':3,'skill-scouting':1},['Путеводная магия']);
 const town='neutral-magic-town-portal';near(cast(a,town).mana,cast(make(),town).mana-8);
 const b=make({'skill-sorcery':3,'skill-mastery':1},['Прилипучая магия']);
 const duration=s=>cast(s,'space-8-magic-carapace').values.find(x=>x.key==='duration').value;
 near(duration(b),duration(make())+4);
 const c=make({'skill-magic-space':3,'skill-summoner':1},['Всякая жизнь бесконечна']);
 const heal=cast(c,'day-1-magic-healing-water');
 assert.equal(heal.result,E.round(heal.base*1.6));
});
