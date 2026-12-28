const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),vm=require('vm');
const app=path.resolve(__dirname,'../app'),ctx={};ctx.window=ctx;vm.createContext(ctx);for(const name of ['database','advancement','perks','mechanics'])vm.runInContext(fs.readFileSync(path.join(app,name+'.js'),'utf8'),ctx);const DB=ctx.DB;
const E=require(path.join(app,'effects')).install(require(path.join(app,'engine')));
function side(unit='esquire',extra={}){return{hero:'niev',unit,count:100,level:1,stats:{attack:0,defence:0,spellPower:0,intelligence:0},skills:{},equipment:{},perks:[],talents:[],armyFactions:[],active:{},lucky:'auto',specialization:false,attackMode:'melee',combat:{},supports:[],...extra};}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' != '+b);
const forHero=(hero,level=10,unit='hydra')=>side(unit,{hero,level,specialization:true});
test('All 31 skills resolve, including personal weights for 108 heroes at levels 2–50',()=>{
 assert.equal(DB.skills.length,31);assert.equal(DB.heroes.length,108);
 for(const sk of DB.skills)assert.ok(sk.chances.offers.length,sk.slug);
 for(const h of DB.heroes){
  assert.ok(h.specDescription.trim()&&h.specName.trim(),h.name);
  for(let level=1;level<50;level++){
   const rows=E.chances(DB,forHero(h.slug,level));
   assert.equal(rows.reduce((a,x)=>a+x.weight,0),rows[0].totalWeight);
   close(rows.reduce((a,x)=>a+x.chancePercent,0),100);
   const leader=rows.find(x=>x.skill.slug==='skill-leadership');
   assert.equal(leader.weight===0,h.faction==='undead',h.name);
  }
 }
});
test('All creature specialists target the base unit and each specified upgrade, including enemy penalties',()=>{
 for(const h of DB.heroes){
  const t=h.scaling?.terms.find(x=>x.param==='offence'&&x.subject==='ownCreatures');
  if(!t?.receivers.length)continue;
  for(const id of t.receivers){
   const slug=id.replaceAll('_','-'),x=forHero(h.slug,10,slug),plain=side(slug);
   const stats=E.unitStats(DB,x,plain),base=E.unitStats(DB,plain,plain),enemy=E.unitStats(DB,plain,x);
   close(stats.attack,base.attack+2);close(stats.defence,base.defence+2);
   close(enemy.attack,Math.max(0,base.attack-2));close(enemy.defence,Math.max(0,base.defence-2));
   close(stats.hp,base.hp*1.2);close(stats.speed,base.speed+1);close(stats.initiative,base.initiative+1);
  }
 }
});
test('Typhona thresholds are reversible and skip unrelated creatures',()=>{
 const h=forHero('typhona',4),u=E.unitStats(DB,h);
 close(E.unitStats(DB,{...h,level:5}).attack,u.attack+1);
 close(E.unitStats(DB,{...h,level:5,specialization:false}).attack,u.attack);
 close(E.unitStats(DB,{...h,unit:'angel'}).hp,E.unitStats(DB,side('angel')).hp);
});
test('Experience and attribute rewards coexist with other resource specialties',()=>{
 const k=E.heroStats(DB,forHero('kelarr-son-of-navarr',20));
 close(k.expPerBonus,.5);close(k.attack+k.defence+k.spellPower+k.intelligence,10);
 const specialist=param=>DB.heroes.find(h=>h.scaling?.terms.some(t=>t.param===param)).slug;
 close(E.heroResources(DB,forHero(specialist('movementPerBonus'),16)).movement,192.5);
 close(E.heroResources(DB,{...forHero(specialist('manaBonusPercent'),8),resources:{mana:100}}).mana,130);
});
test('Spell specialization is limited to the named spell',()=>{
 const h=DB.heroes.find(x=>x.name==='Фалеор'),a=forHero(h.slug,10),target=side('angel');
 const cast=(slug,s,power)=>E.spell(DB,slug,1,power,{side:s,target}).base;
 close(cast(h.spells[0].slug,a,5),cast(h.spells[0].slug,{...a,specialization:false},10));
 close(cast('primal-6-magic-ice-bolt',a,5),cast('primal-6-magic-ice-bolt',{...a,specialization:false},5));
});
test('Every unit and hero can be assembled without invalid statistics',()=>{
 for(const [i,u]of DB.units.entries()){
  const x=E.unitStats(DB,forHero(DB.heroes[i%DB.heroes.length].slug,50,u.slug),side('angel'));
  for(const k of ['hp','attack','defence','damageMin','damageMax','initiative','speed','luck','morale'])assert.ok(Number.isFinite(x[k]),u.slug+' '+k);
 }
});
test('Creature passives, hit counters and nonstacking supports',()=>{
 close(E.unitStats(DB,side('sunlight-cavalry')).armorPen,.3);
 close(E.unitStats(DB,side('inquisitor')).attackPen,.3);
 close(E.unitStats(DB,side('hydra',{combat:{hitsTaken:3}})).attack,27);
 close(E.heroResources(DB,side('arbitrator-upg-alt',{supports:[{unit:'arbitrator-upg-alt'}]})).mana,20);
 const enemy=side(DB.units.find(u=>u.powers.includes('demonic-stench')).slug);
 close(E.unitStats(DB,side('hydra'),enemy).luck,-1);
});
test('Extra kills are bounded by tier and stack size',()=>{
 const wasp=side('wasp-upg-alt',{count:1});
 const hit=E.hit(DB,wasp,side('hydra'));
 assert.ok(hit.low>=hit.d.hp);assert.ok(E.hit(DB,wasp,side('angel')).high<100);
});
test('Data package digest matches the desktop host and public metadata omits the private source URL',()=>{
 const pack=fs.readFileSync(path.resolve(app,'../updates/0.82.24.oldenforge-data.json'));
 const digest=require('crypto').createHash('sha256').update(pack).digest('hex');
 assert.ok(fs.readFileSync(path.resolve(app,'../source/OldenForge.cs'),'utf8').includes(digest));
 assert.equal(DB.meta.original,undefined);assert.equal(JSON.parse(pack).database.meta.original,undefined);
});
