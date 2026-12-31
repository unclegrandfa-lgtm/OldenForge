const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const app=path.resolve(__dirname,'../app');
test('Spellbook uses a hero’s own masterful spell without changing the other side',()=>{
 const base=harness(),state=base.snapshot(),db=base.context.DB;
 for(const hero of db.heroes.filter(h=>h.specKind==='spell')){
  state.sides[0].hero=hero.slug;
  state.sides[0].level=12;
  state.magic.spell=hero.spells[0].slug;
  const book=harness('magic',state),html=book.node('#main').innerHTML;
  if(['sullie','changeling-urgo'].includes(hero.slug)){
   assert.doesNotMatch(html,/Сила магии для заклинания/);continue;
  }
  const special=db.spells.find(x=>x.slug===state.magic.spell+'-special');
  assert.ok(html.includes(special.name),hero.slug);
  assert.ok(!html.includes('data-variant='),hero.slug);
  book.click({sideTab:'1'});
  assert.ok(book.node('#main').innerHTML.includes('data-variant='),hero.slug);
 }
});
test('A school ban survives a detached preview but never leaks to the caster',()=>{
 const state=harness().snapshot();
 state.sides[1].hero='shadespinner-oona';state.magic.spell='night-14-magic-nairas-kiss';
 const h=harness('magic',state),view=()=>h.node('#main').innerHTML;
 assert.match(view(),/Школа заблокирована/);assert.match(view(),/Пряха теней Уна/);
 h.change({type:'checkbox',dataset:{linkBuild:'true'},checked:false});
 assert.match(view(),/Школа заблокирована/);
 h.click({sideTab:'1'});assert.doesNotMatch(view(),/Школа заблокирована/);
 assert.match(view(),/Бонус школы/);
});
function harness(tab='build',initialState=null,language='ru'){
  const nodes=new Map(),events={};
  function node(id){if(!nodes.has(id))nodes.set(id,{innerHTML:'',textContent:'',value:'',open:false,dataset:{},classList:{add(){},remove(){},toggle(){}},showModal(){this.open=true;},close(){this.open=false;},focus(){},select(){},setSelectionRange(){}});return nodes.get(id);}
  const storage=new Map([['oldenforge.language',language]]);if(initialState)storage.set('oldenforge.current',JSON.stringify(initialState));const context={console,document:{querySelector:node,querySelectorAll:()=>[],addEventListener:(name,fn)=>events[name]=fn},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v)},location:{hash:'#'+tab},history:{replaceState(){}},setTimeout:fn=>{fn();return 1;},clearTimeout(){},scrollY:0,scrollTo(){}};context.window=context;context.globalThis=context;vm.createContext(context);
  const index=fs.readFileSync(path.join(app,'index.html'),'utf8');for(const match of index.matchAll(/<script src="([^"]+)"[^>]*><\/script>/g)){const name=match[1];vm.runInContext(fs.readFileSync(path.join(app,name),'utf8'),context,{filename:name});}
  return{node,context,snapshot(){return JSON.parse(storage.get('oldenforge.current'));},click(dataset,id){events.click({target:{closest:()=>({dataset,id})}});},input(el){events.input({target:el});},change(el){events.change({target:el});}};
}
test('Hero and creature pickers start with the current hero faction',()=>{const h=harness('battle');h.click({pick:'heroes',side:'0'});const html=h.node('#picker-list').innerHTML;assert.equal((html.match(/class="pick-card/g)||[]).length,18);assert.ok(html.includes('Рой</b> ·'));assert.ok(!html.includes('Храм</b> ·'));assert.equal(h.node('#picker').open,true);h.click({pickerFilter:''});assert.equal((h.node('#picker-list').innerHTML.match(/class="pick-card/g)||[]).length,108);h.click({pick:'units',side:'0'});assert.ok(!h.node('#picker-list').innerHTML.includes('Храм ·'));});
test('Wheel exposes eight skill buttons and two numbered perk circles per learned skill',()=>{const h=harness(),html=h.node('#main').innerHTML;assert.equal((html.match(/class="wheel-node /g)||[]).length,8);assert.equal((html.match(/class="perk-slot orbit-perk /g)||[]).length,4);assert.ok(html.includes('class="wheel-hero"'));assert.ok(html.includes('17,9%'));assert.ok(!html.includes('<span>Н</span>'));assert.ok(!html.includes('<small>Ⅱ</small>'));});
test('A perk slot reveals only its three choices inline and opens no modal',()=>{const h=harness();h.click({addSkill:'true'});h.click({pickerId:'skill-logistic'});h.click({perkSlot:'skill-logistic',perkTier:'2'});const skill=h.context.DB.skills.find(x=>x.slug==='skill-logistic'),html=h.node('#main').innerHTML,strip=html.slice(html.indexOf('<section class="perk-inline perk-popover"'),html.indexOf('</section>',html.indexOf('<section class="perk-inline perk-popover"')));assert.equal((strip.match(/class="perk-choice /g)||[]).length,3);for(const p of skill.perks.slice(0,3))assert.ok(strip.includes(p.name));for(const p of skill.perks.slice(3))assert.ok(!strip.includes(p.name));assert.equal(h.node('#detail').open,false);h.click({closePerks:'true'});assert.ok(!h.node('#main').innerHTML.includes('<section class="perk-inline perk-popover"'));});
test('Choosing perks on the wheel raises rank and preserves one selection per tier',()=>{const h=harness();h.click({addSkill:'true'});h.click({pickerId:'skill-logistic'});h.click({wheelPerk:'skill-logistic',perkIndex:'0'});h.click({wheelPerk:'skill-logistic',perkIndex:'1'});h.click({wheelPerk:'skill-logistic',perkIndex:'3'});const html=h.node('#main').innerHTML,skill=h.context.DB.skills.find(x=>x.slug==='skill-logistic');assert.equal(h.snapshot().sides[0].skills['skill-logistic'],3);assert.ok(html.includes(skill.perks[1].name));assert.ok(html.includes(skill.perks[3].name));assert.ok(!html.includes('alt="'+skill.perks[0].name+'"'));assert.equal(h.node('#detail').open,false);});
test('Left clicking a learned skill waits for a perk',()=>{const h=harness();h.click({wheelSkill:'skill-assault'});assert.equal(h.node('#picker').open,false);assert.equal(h.snapshot().sides[0].skills['skill-assault'],1);assert.ok(h.node('#main').innerHTML.includes('data-wheel-perk="skill-assault"'));});
test('Chance detail compares all twelve faction and class tables',()=>{const h=harness();h.click({chanceInfo:'skill-assault'});const html=h.node('#detail-body').innerHTML;for(const name of ['Храм','Рой','Подземелье','воин','маг'])assert.ok(html.includes(name));assert.equal((html.match(/<tr class=/g)||[]).length,12);assert.ok(html.includes('17,9%'));assert.equal(h.node('#detail').open,true);});
test('Battle results expose coefficient and beneficial and harmful modifiers separately',()=>{const h=harness('battle');const html=h.node('#main').innerHTML;assert.ok(html.includes('coefficient positive'));assert.ok(html.includes('forecast-effect-preview')&&html.includes('data-open-journal'));assert.ok(html.includes('effect-positive'));assert.ok(html.includes('effect-negative'));});
test('Each perk has the correct tier and an existing distinct game icon',()=>{const h=harness();for(const s of h.context.DB.skills){assert.equal(s.perks.length,s.rawPerks.length);for(const [i,p]of s.perks.entries()){assert.equal(p.tier,i<3?2:3);assert.ok(fs.existsSync(path.join(app,p.image.slice(1))),p.image);}}});
test('Expert perks map to expert effects, without interleaving advanced rows',()=>{const h=harness();const side={hero:'niev',level:10,skills:{'skill-assault':3},perks:['Теневые клинки']};const bonuses=h.context.Engine.skillBonuses(h.context.DB,side);assert.ok(bonuses.some(b=>b.parameters?.[0]==='damageMin'&&Number(b.parameters[1])===1));});

test('Effect initialization obeys the shipped CSP and uses external scripts',()=>{const index=fs.readFileSync(path.join(app,'index.html'),'utf8');assert.ok(index.includes("script-src 'self'"));assert.equal((index.match(/<script>/g)||[]).length,0);const h=harness('battle');assert.ok(h.node('#main').innerHTML.includes('Проверено'));assert.ok(h.node('#main').innerHTML.includes('Урон без этого источника'));assert.ok(!h.node('#main').innerHTML.includes('offencePerc'));});
test('Selecting a damaging creature ability updates the typed damage report',()=>{const h=harness('battle');h.change({type:'select-one',tagName:'SELECT',dataset:{field:'action',side:'0'},value:'ability:1'});assert.ok(h.node('#main').innerHTML.includes('Магический урон:'));assert.ok(h.node('#main').innerHTML.includes('Заражающий взрыв'));});
test('Adding an allied stack through the nested field keeps the calculator working',()=>{const h=harness('battle');h.change({type:'select-one',tagName:'SELECT',dataset:{field:'supports.0.unit',side:'0'},value:'angel'});assert.ok(h.node('#results').innerHTML.includes('damage-range'));assert.ok(h.node('#main').innerHTML.includes('value="angel" selected'));});
test('Equipping an upgradeable item exposes its level and recalculates hero stats',()=>{const h=harness('artifacts');h.click({equipItem:'angelic-alliance-armor-of-wonder-artifact'});assert.ok(h.node('#main').innerHTML.includes('data-grade="2"'));h.click({grade:'2',item:'angelic-alliance-armor-of-wonder-artifact',side:'0'});assert.ok(h.node('#main').innerHTML.includes('data-stat-total="attack" aria-label="Атака · итог с бонусами">7<small'));assert.ok(h.node('#main').innerHTML.includes('data-grade="2" data-item="angelic-alliance-armor-of-wonder-artifact" data-side="0" aria-pressed="true"'));});

test('Primary navigation is above the workspace and follows the requested order',()=>{const index=fs.readFileSync(path.join(app,'index.html'),'utf8'),nav=index.slice(index.indexOf('<nav'),index.indexOf('</nav>'));assert.ok(nav.indexOf('data-tab="build"')<nav.indexOf('data-tab="artifacts"'));assert.ok(nav.indexOf('data-tab="artifacts"')<nav.indexOf('data-tab="battle"'));assert.ok(nav.indexOf('data-tab="battle"')<nav.indexOf('data-tab="magic"'));assert.ok(!index.includes('<aside class="sidebar"'));for(const id of ['import','export','save'])assert.ok(new RegExp('<button id="'+id+'"[^>]+aria-label=').test(index));assert.ok(index.includes('role="tooltip"'));});
test('Creature picker groups the current faction by ascending tiers',()=>{const h=harness('battle');h.click({pick:'units',side:'0'});const html=h.node('#picker-list').innerHTML,tiers=[...html.matchAll(/data-unit-tier="(\d+)"/g)].map(x=>Number(x[1]));assert.deepEqual(tiers,[1,2,3,4,5,6,7]);assert.ok(!html.includes('data-picker-id="lava-larva"'));assert.ok(html.includes('Вспомогательные существа'));});
test('Epic filter exposes neutral tier-eight dragons and balance sentinels, but no avatar',()=>{const h=harness('battle');h.click({pick:'units',side:'0'});h.click({unitRoster:'epic'});const html=h.node('#picker-list').innerHTML;assert.ok(html.includes('data-picker-id="magic-dragon"'));assert.ok(html.includes('data-picker-id="sentinel"'));assert.ok(!html.includes('data-picker-id="avatar"'));});
test('Auxiliary roster exposes larvae, avatar and star children regardless of faction filter',()=>{const h=harness('battle');h.click({pick:'units',side:'0'});h.click({unitRoster:'support'});const html=h.node('#picker-list').innerHTML;for(const id of ['lava-larva','avatar','star-child'])assert.ok(html.includes('data-picker-id="'+id+'"'));h.click({pickerId:'avatar'});assert.equal(h.node('#picker').open,false);assert.ok(h.node('#main').innerHTML.includes('Аватар'));});
test('All-perks toggle is gated by a matching artifact and can return a skill to manual selection',()=>{const imported=harness().snapshot();imported.sides[0].skills['skill-assault']=3;const h=harness('build',imported);h.click({allPerks:'skill-assault'});let html=h.node('#main').innerHTML;assert.ok(/data-all-perks="skill-assault" disabled/.test(html));h.click({equipItem:'holy-sigil-of-the-second-man-artifact'});html=h.node('#main').innerHTML;assert.ok(/class="all-perks-toggle active"[^>]*data-all-perks="skill-assault"/.test(html));h.click({allPerks:'skill-assault'});assert.ok(/data-all-perks="skill-assault"  aria-pressed="false"/.test(h.node('#main').innerHTML));h.click({allPerks:'skill-assault'});assert.ok(/class="all-perks-toggle active"[^>]*data-all-perks="skill-assault"/.test(h.node('#main').innerHTML));});
test('Spellbook starts from schools and changing a school replaces the spell choices',()=>{const h=harness('magic');h.click({magicSchool:'day'});const html=h.node('#main').innerHTML;assert.ok(html.includes('id="magic-spell-select"'));assert.ok(html.includes('spell-calculator-grid'));assert.ok(html.includes('data-magic-school="day" class="school-tab active"'));assert.ok(!html.includes('data-spell="'+h.context.DB.spells.find(s=>s.name==='Молния').slug+'"'));const spell=h.context.DB.spells.find(s=>s.school==='day');h.click({spellGroup:'buff'});assert.doesNotMatch(h.node('#main').innerHTML,/data-spell="day-1-magic-healing-water"/);h.click({spell:spell.slug});assert.ok(h.node('#main').innerHTML.includes('<h2>'+spell.name+'</h2>'));});
test('About dialog exposes version, real update check and compatible package installation',()=>{const h=harness();h.click({},'about');assert.ok(h.node('#detail-body').innerHTML.includes('OldenForge 1.14.1'));assert.ok(h.node('#detail-body').innerHTML.includes('id="install-data-update"'));assert.ok(h.node('#update-status').textContent.includes('Windows')); });
test('Built-in full-wheel example exposes all eight skills and sixteen orbit perk buttons',()=>{const h=harness('saved');const i=h.context.EXAMPLES.findIndex(x=>x.name.includes('Восемь навыков'));h.click({loadExample:String(i)});const html=h.node('#main').innerHTML;assert.equal((html.match(/class="wheel-node /g)||[]).length,8);assert.equal((html.match(/class="perk-slot orbit-perk /g)||[]).length,16);assert.equal((html.match(/class="wheel-perk /g)||[]).length,0);});
test('Artifact pagination appears once and limits the visible catalogue without hiding later items',()=>{const h=harness('artifacts');let html=h.node('#main').innerHTML;assert.equal((html.match(/data-equip-item=/g)||[]).length,20);assert.equal((html.match(/class="catalog-pages"/g)||[]).length,1);assert.ok(html.includes('data-artifact-page="1"'));assert.ok(html.indexOf('class="catalog-pages"')>html.indexOf('data-equip-item="'+h.context.DB.artifacts[19].slug+'"'));h.click({artifactPage:'1'});html=h.node('#main').innerHTML;assert.equal((html.match(/data-equip-item=/g)||[]).length,20);assert.ok(html.includes('data-equip-item="'+h.context.DB.artifacts[20].slug+'"'));});

test('Equipment screen exposes every slot around a silhouette and keeps the catalogue beside it',()=>{const h=harness('artifacts'),html=h.node('#main').innerHTML;assert.equal((html.match(/data-doll-slot=/g)||[]).length,14);assert.ok(html.includes('paperdoll.svg'));assert.ok(html.includes('artifact-library panel'));assert.ok(html.includes('Движение'));assert.ok(html.includes('game/stat-icons/mana.png'));});
test('Selecting a paperdoll slot filters the catalogue and equipping targets that slot',()=>{const h=harness('artifacts');h.click({dollSlot:'ring2'});let html=h.node('#main').innerHTML;assert.ok(html.includes('Слот: Кольцо 2'));assert.ok(!html.includes('data-equip-item="angelic-alliance-armor-of-wonder-artifact"'));h.click({equipItem:'alchemist-ring-hat-artifact'});html=h.node('#main').innerHTML;assert.ok(html.includes('data-unequip="ring2"'));assert.ok(html.includes('data-artifact-tip="alchemist-ring-hat-artifact"'));h.click({clearEquipmentFocus:'true'});assert.ok(!h.node('#main').innerHTML.includes('slot-filter-pill'));});
test('Battle screen has vertical unit stats including luck and morale, with secondary conditions folded',()=>{const h=harness('battle'),html=h.node('#main').innerHTML;assert.equal((html.match(/class="unit-stat-column"/g)||[]).length,2);assert.equal((html.match(/class="panel combatant"/g)||[]).length,2);assert.ok(html.includes('game/stat-icons/luck.png'));assert.ok(html.includes('game/stat-icons/morale.png'));assert.ok(html.includes('forecast-metrics'));assert.ok(!html.includes('ПОДГОТОВЬ СРАЖЕНИЕ'));});

test('Build exposes grouped editable stats and no sections below the wheel',()=>{const h=harness(),html=h.node('#main').innerHTML;for(const k of ['attack','defence','spellPower','intelligence','luck','morale'])assert.ok(html.includes('data-field="stats.'+k+'"'));for(const k of ['mana','movement'])assert.ok(html.includes('data-field="resources.'+k+'"'));assert.equal((html.match(/class="stat-group"/g)||[]).length,3);assert.ok(!html.includes('build-secondary'));h.click({buildSection:'chances'});assert.ok(h.node('#main').innerHTML.includes('class="build-drawer"'));});
test('Manual stat edits persist and update the artifact final row',()=>{const h=harness('artifacts');h.input({type:'number',dataset:{field:'stats.attack',side:'0'},value:'42',min:'0',max:'10000'});assert.equal(h.snapshot().sides[0].stats.attack,42);h.change({type:'number',dataset:{field:'stats.attack',side:'0'},value:'42',min:'0',max:'10000'});assert.ok(h.node('#main').innerHTML.includes('data-stat-total="attack" aria-label="Атака · итог с бонусами">42<small'));assert.ok(h.node('#main').innerHTML.includes('class="stat-key"'));});
test('Unlink freezes combat copy, isolates its edits, and relinking uses the live build',()=>{const h=harness();h.change({type:'checkbox',dataset:{linkBuild:'true'},checked:false});const frozen=h.snapshot().calculatorSides[0].stats.attack;h.change({type:'number',dataset:{field:'stats.attack',side:'0'},value:'40',min:'0',max:'10000'});assert.equal(h.snapshot().calculatorSides[0].stats.attack,frozen);h.click({tab:'battle'});h.change({type:'number',dataset:{field:'stats.attack',side:'0'},value:'70',min:'0',max:'10000'});assert.equal(h.snapshot().sides[0].stats.attack,40);assert.equal(h.snapshot().calculatorSides[0].stats.attack,70);h.change({type:'checkbox',dataset:{linkBuild:'true'},checked:true});assert.ok(h.node('#main').innerHTML.includes('value="40" data-side="0" data-field="stats.attack"'));});
test('Global link controls both spell power and hero bonuses',()=>{const h=harness();h.change({type:'number',dataset:{field:'stats.spellPower',side:'0'},value:'33',min:'0',max:'10000'});h.click({tab:'magic'});assert.ok(h.node('#main').innerHTML.includes('value="33" min="0" max="10000" step="1"'));h.change({type:'checkbox',dataset:{linkBuild:'true'},checked:false});h.change({type:'number',dataset:{magic:'power'},value:'5',min:'0',max:'10000'});assert.ok(!h.node('#magic-detail').innerHTML.includes('max="10000" disabled'));assert.ok(h.node('#magic-detail').innerHTML.includes('data-magic="power" value="5"'));});
test('Hypothetical growth keeps manual values and the selected seed when level changes',()=>{const h=harness();h.change({type:'number',dataset:{field:'stats.attack',side:'0'},value:'40',min:'0',max:'10000'});h.change({type:'number',dataset:{field:'level',side:'0'},value:'31',min:'1',max:'50'});h.change({type:'checkbox',dataset:{field:'projectGrowth',side:'0'},checked:true});assert.equal(h.snapshot().sides[0].stats.attack,40);assert.ok(h.node('#main').innerHTML.includes('Ввод стата переключает')); h.click({growthInfo:'true'});assert.equal((h.node('#detail-body').innerHTML.match(/<tr>/g)||[]).length,31);h.change({type:'checkbox',dataset:{field:'projectGrowth',side:'0'},checked:false});assert.ok(h.node('#main').innerHTML.includes('value="40"'));});
test('Perk popover overlays wheel, closes after choice, and no list toggle remains',()=>{const h=harness();h.click({perkSlot:'skill-assault',perkTier:'2'});assert.ok(h.node('#main').innerHTML.includes('perk-popover'));h.click({wheelPerk:'skill-assault',perkIndex:'0'});assert.ok(!h.node('#main').innerHTML.includes('class="perk-inline perk-popover"'));assert.ok(!h.node('#main').innerHTML.includes('data-build-view'));});
test('Artifact properties remain visible after equipping with illustrated bonuses',()=>{const h=harness('artifacts');h.click({equipItem:'angelic-alliance-armor-of-wonder-artifact'});const html=h.node('#main').innerHTML;assert.ok(html.includes('class="artifact-inspector"'));assert.ok(html.includes('class="artifact-benefit"'));assert.ok(html.includes('inspector-properties'));});

test('Editing a simulated stat commits the generated values and switches back to manual entry',()=>{const h=harness();h.change({type:'number',dataset:{field:'level',side:'0'},value:'31',min:'1',max:'50'});h.change({type:'checkbox',dataset:{field:'projectGrowth',side:'0'},checked:true});const old=h.snapshot().sides[0],hero=h.context.DB.heroes.find(x=>x.slug===old.hero),g=h.context.Engine.simulateGrowth(h.context.DB,hero,31,old.growthSeed);h.change({type:'number',dataset:{field:'stats.attack',side:'0'},value:'50',min:'0',max:'10000'});assert.equal(h.snapshot().sides[0].projectGrowth,false);assert.equal(h.snapshot().sides[0].stats.attack,50);assert.equal(h.snapshot().sides[0].stats.intelligence,hero.intelligence+g.values.intelligence);});

test('Clicking a worn catalogue item selects its persistent inspector',()=>{const h=harness('artifacts');h.click({equipItem:'angelic-alliance-armor-of-wonder-artifact'});h.click({clearEquipmentFocus:'true'});assert.ok(h.node('#main').innerHTML.includes('artifact-inspector empty'));h.click({equipItem:'angelic-alliance-armor-of-wonder-artifact'});assert.ok(h.node('#main').innerHTML.includes('data-unequip="armor"'));});

test('Combat has a separate artifact switch and preserves the actual equipment',()=>{const h=harness('artifacts');h.click({equipItem:'angelic-alliance-armor-of-wonder-artifact'});h.click({tab:'battle'});assert.ok(h.node('#main').innerHTML.includes('data-battle-artifacts="true" checked'));h.change({type:'checkbox',dataset:{battleArtifacts:'true'},checked:false});assert.equal(h.snapshot().context.includeArtifacts,false);assert.equal(h.snapshot().sides[0].equipment.armor,'angelic-alliance-armor-of-wonder-artifact');assert.ok(h.node('#main').innerHTML.includes('Артефакты и комплекты</small><strong>Выключены'));h.click({tab:'artifacts'});assert.ok(h.node('#main').innerHTML.includes('data-unequip="armor"'));});
test('Hero actor exposes a distinct calculation and compact modal journal',()=>{const h=harness('battle');h.change({type:'select-one',tagName:'SELECT',dataset:{field:'combat.actor',side:'0'},value:'hero'});assert.ok(h.node('#main').innerHTML.includes('УДАР ГЕРОЯ'));assert.ok(h.node('#main').innerHTML.includes('hero-attack-controls'));assert.ok(h.node('#main').innerHTML.includes('Контратака</span><strong>Нет'));h.click({openJournal:'true'});assert.equal(h.node('#detail').open,true);assert.ok(h.node('#detail-body').innerHTML.includes('journal-pipeline'));assert.ok(h.node('#detail-body').innerHTML.includes('journal-table'));assert.ok(!h.node('#main').innerHTML.includes('battle-log-fold'));});
test('Final totals exist in combat and have bold styling across build and equipment',()=>{const h=harness('battle');for(const i of [0,1])for(const k of ['attack','defence','spellPower','intelligence'])assert.ok(h.node('#main').innerHTML.includes('id="battle-total-'+i+'-'+k+'"'));const css=fs.readFileSync(path.join(app,'release.css'),'utf8');assert.ok(css.includes('font-weight:750'));assert.ok(css.includes('.stat-editor-compact .editable-stat>output'));});
test('Battle artifact switch does not remove bonuses from the linked spellbook',()=>{const h=harness('artifacts');h.click({equipItem:'angelic-alliance-armor-of-wonder-artifact'});h.click({tab:'battle'});h.change({type:'checkbox',dataset:{battleArtifacts:'true'},checked:false});h.click({tab:'magic'});assert.ok(h.node('#main').innerHTML.includes('value="4" min="0" max="10000" step="1"'));});

test('Jadame talent pair automatically activates the subclass in either order',()=>{for(const order of [['custodian','blademaster'],['blademaster','custodian']]){const h=harness();h.click({pick:'heroes',side:'0'});h.click({pickerFilter:''});h.click({pickerId:'stinger'});for(const talent of order)h.change({type:'checkbox',dataset:{talent},checked:true});assert.equal(h.snapshot().sides[0].subclass,'protector-of-jadame');assert.ok(h.snapshot().sides[0].talents.includes('blademaster'));assert.ok(h.snapshot().sides[0].talents.includes('custodian'));h.click({buildSection:'talents'});assert.ok(h.node('#main').innerHTML.includes('Активен: Защитник Джадама'));assert.ok(h.node('#main').innerHTML.includes('value="protector-of-jadame" selected'));}});
test('Removing a required talent disables the subclass and adding it again restores it',()=>{const h=harness();h.click({pick:'heroes',side:'0'});h.click({pickerFilter:''});h.click({pickerId:'stinger'});h.change({dataset:{subclass:'true'},value:'protector-of-jadame'});h.change({type:'checkbox',dataset:{talent:'custodian'},checked:false});assert.equal(h.snapshot().sides[0].subclass,'');h.change({type:'checkbox',dataset:{talent:'custodian'},checked:true});assert.equal(h.snapshot().sides[0].subclass,'protector-of-jadame');});
test('A manually disabled subclass remains disabled until talent selection changes',()=>{const h=harness();h.click({pick:'heroes',side:'0'});h.click({pickerFilter:''});h.click({pickerId:'stinger'});h.change({dataset:{subclass:'true'},value:'protector-of-jadame'});h.change({dataset:{subclass:'true'},value:''});assert.equal(h.snapshot().sides[0].subclass,'');assert.equal(h.snapshot().sides[0].subclassManual,true);});
test('The build displays talent and subclass strike bonuses and opens their formula without changing battle actor',()=>{const h=harness();h.click({pick:'heroes',side:'0'});h.click({pickerFilter:''});h.click({pickerId:'stinger'});h.change({dataset:{subclass:'true'},value:'protector-of-jadame'});const html=h.node('#main').innerHTML;assert.ok(html.includes('build-strike-preview'));assert.ok(html.includes('Фехтовальщик</small><strong>+10 к базе'));h.click({buildStrikeInfo:'0'});assert.equal(h.node('#detail').open,true);assert.ok(h.node('#detail-body').innerHTML.includes('Защитник Джадама'));assert.ok(h.node('#detail-body').innerHTML.includes('Фехтовальщик'));assert.notEqual(h.snapshot().sides[0].combat.actor,'hero');});
test('Auto subclass matching respects faction and hero class',()=>{const h=harness();h.change({type:'checkbox',dataset:{talent:'custodian'},checked:true});h.change({type:'checkbox',dataset:{talent:'blademaster'},checked:true});assert.notEqual(h.snapshot().sides[0].subclass,'protector-of-jadame');});

test('Opening a 1.6 build repairs the missing subclass when its two talents are already selected',()=>{const h=harness();h.click({pick:'heroes',side:'0'});h.click({pickerFilter:''});h.click({pickerId:'stinger'});h.change({dataset:{subclass:'true'},value:'protector-of-jadame'});const legacy=h.snapshot();legacy.sides[0].subclass='';delete legacy.sides[0].subclassManual;const restored=harness('build',legacy);assert.equal(restored.snapshot().sides[0].subclass,'protector-of-jadame');assert.ok(restored.node('#main').innerHTML.includes('build-strike-preview'));});

test('Learning a new perk raises hero level, shifts next-level offers and preserves level on replacement',()=>{const h=harness();h.click({addSkill:'true'});h.click({pickerId:'skill-logistic'});const before=h.snapshot().sides[0];h.click({wheelPerk:'skill-logistic',perkIndex:'0'});const after=h.snapshot().sides[0];assert.equal(after.level,before.level+1);assert.notEqual(after.offerSeed,before.offerSeed);assert.ok(h.node('#main').innerHTML.includes('Гипотетическое повышение · ур. '+(after.level+1)));h.click({wheelPerk:'skill-logistic',perkIndex:'1'});assert.equal(h.snapshot().sides[0].level,after.level);});
test('Build equipment switch roundtrips and reset preserves equipped items',()=>{const h=harness();h.click({equipItem:'caduceus-artifact'});h.change({type:'checkbox',dataset:{buildArtifacts:'true'},checked:false});assert.equal(h.snapshot().sides[0].includeArtifacts,false);assert.ok(h.node('#main').innerHTML.includes('без экипировки'));h.click({resetHero:'true'});const s=h.snapshot().sides[0];assert.equal(s.level,1);assert.ok(Object.values(s.equipment).includes('caduceus-artifact'));assert.equal(s.includeArtifacts,false);const reload=harness('build',h.snapshot());assert.equal(reload.snapshot().sides[0].includeArtifacts,false);});
test('Spell level buttons update selection and keep the calculator editable',()=>{const h=harness('magic');assert.ok(h.node('#main').innerHTML.includes('data-magic-level="4"'));assert.ok(!h.node('#main').innerHTML.includes('<select data-magic="level"'));h.click({magicLevel:'4'});assert.equal(h.snapshot().magic.level,4);assert.ok(h.node('#magic-detail').innerHTML.includes('data-magic-level="4" aria-pressed="true"'));});
test('Skill search starts collapsed and opens through the magnifier',()=>{const h=harness();h.click({addSkill:'true'});assert.equal(h.node('#picker').dataset.search,'closed');h.click({},'toggle-picker-search');assert.equal(h.node('#picker').dataset.search,'open');h.input({id:'picker-search',value:'Тактика',dataset:{}});assert.ok(h.node('#picker-list').innerHTML.includes('Тактика'));h.click({},'toggle-picker-search');assert.equal(h.node('#picker').dataset.search,'closed');assert.ok(h.node('#picker-list').innerHTML.includes('Нападение'));});

// 1.10 — changes must be atomic, including when a proposal is cancelled.
test('Faction offer waits for a perk, cancel is free, both steps can be reversed',()=>{
 const h=harness();h.click({resetHero:'true'});
 const {Engine:E,DB:d}=h.context,side=()=>h.snapshot().sides[0],start=side();
 const id=E.levelOffers(d,start).offers[0].slug,skill=d.skills.find(k=>k.slug===id);
 assert.equal(start.skills[id],1);
 for(const tier of [2,3]){
  const before=side();
  h.click({levelOffer:id});assert.ok(h.node('#main').innerHTML.includes('class="perk-inline perk-popover"'));
  h.click({closePerks:'true'});assert.deepEqual(side(),before);
  h.click({levelOffer:id});h.click({wheelPerk:id,perkIndex:String(skill.perks.findIndex(p=>p.tier===tier))});
  assert.equal(side().level,before.level+1);assert.equal(side().skills[id],tier);
  assert.equal(side().perks.length,tier-1);assert.notEqual(side().offerSeed,before.offerSeed);
 }
 const done=E.validate(d,h.snapshot()).sides[0];
 for(const tier of [3,2]){
  assert.ok(E.removeBuildPerk(d,done,id,tier));assert.equal(done.level,tier-1);
  assert.equal(done.skills[id],tier-1);assert.equal(done.perks.length,tier-2);
 }
 assert.deepEqual(JSON.parse(JSON.stringify(done.stats)),start.stats);
});
test('Choosing tier III from basic cannot skip tier II or double-charge a legacy rank',()=>{
 const {Engine:E,DB:d}=harness().context;
 const s=JSON.parse(JSON.stringify(harness().snapshot().sides[0])),id='skill-assault';E.resetHero(d,s);
 assert.equal(E.learnBuildPerk(d,s,id,3),false);assert.equal(s.level,1);
 s.skills[id]=2;s.level=9;assert.ok(E.learnBuildPerk(d,s,id,0));assert.equal(s.level,9);
 assert.ok(E.learnBuildPerk(d,s,id,3));assert.equal(s.level,9);
 assert.ok(E.removeBuildPerk(d,s,id,2));assert.equal(s.level,9);assert.equal(s.perks.length,0);
});
test('Long skill descriptions include the three Hive percentages and Temple prayers',()=>{
 const {Engine:E,DB:d}=harness().context;
 for(const [i,pct] of [8,12,16].entries())assert.ok(E.skillDescription(d.skills.find(s=>s.name==='Призыв роя'),i+1).includes(pct+'%'));
 assert.match(E.skillDescription(d.skills.find(s=>s.name==='Праведность'),1),/Гимн могуществу/);
});
test('Book has one entry per spell, editable linked level and power, consistent tier text',()=>{
 const h=harness('magic'),data=()=>h.node('#main').innerHTML,detail=()=>h.node('#magic-detail').innerHTML;
 const {DB:d,spellTexts}=h.context;
 assert.equal(Object.keys(spellTexts).length,83);
 for(const s of d.spells.filter(s=>!s.slug.endsWith('-special'))){
  assert.ok([1,4].includes(spellTexts[s.slug].length));
  for(const copy of spellTexts[s.slug])assert.ok(copy.length>5&&!/undefined|\{\d/.test(copy));
 }
 h.click({magicSchool:'primal'});assert.doesNotMatch(data(),/data-spell="[^"]+-special"/);
 h.click({spell:'primal-1-magic-thunderbolt'});
 h.change({dataset:{magic:'heroLevel'},value:'31',min:1,max:50});assert.equal(h.snapshot().sides[0].level,31);
 h.change({dataset:{magic:'power'},value:'7',min:0,max:10000});assert.equal(h.snapshot().magic.manualPower,true);
 for(const level of [1,2,3,4]){
  h.click({magicLevel:String(level)});
  const copy=spellTexts['primal-1-magic-thunderbolt'][level-1];
  assert.ok(detail().replace(/<[^>]*>/g,'').includes(copy));
 }
 h.click({magicSchool:'neutral'});assert.equal(h.snapshot().magic.level,1);assert.ok(data().includes('Волшебная стрела'));
 h.click({magicSchool:'space'});h.click({spell:'space-11-magic-decimate'});
 h.change({dataset:{magic:'uses'},value:'3',min:1,max:100});h.change({dataset:{variant:'true'},checked:true});
 assert.equal(h.snapshot().magic.uses,3);assert.ok(data().includes('+200%'));
});

test('Counterattack losses account for partially wounded top creature and total count',()=>{
 const h=harness('battle'),{Engine:E,DB:d}=h.context,s=h.snapshot();
 s.sides[0].attackMode='melee';s.sides[0].count=3;s.sides[0].topHp=1;s.sides[1].count=1000;
 const calc=harness('battle',s),state=calc.snapshot(),sides=E.battleLoadouts(state.sides,state.context);
 const r=E.exchange(d,...sides,state.context);
 const lo=E.losses(r.a.totalHp,r.a.hp,r.a.count,r.retaliationLow).killed;
 const hi=E.losses(r.a.totalHp,r.a.hp,r.a.count,r.retaliationHigh).killed;
 assert.ok(hi>0&&hi<=3);
 assert.ok(calc.node('#main').innerHTML.includes('Погибнет в вашем отряде — '+lo+(lo===hi?'':'–'+hi)+' из 3'));
});

test('Level 50 can fill empty skills and ranks and reset undo restores this hero',()=>{
 const h=harness();
 h.change({dataset:{field:'level',side:'0'},type:'number',value:'50',min:1,max:50});
 const before=h.snapshot().sides[0];
 h.click({addSkill:'true'});h.click({pickerId:'skill-logistic'});
 h.click({wheelPerk:'skill-logistic',perkIndex:'0'});
 h.click({wheelPerk:'skill-logistic',perkIndex:'3'});
 const upgraded=h.snapshot().sides[0];
 assert.equal(upgraded.level,50);
 assert.equal(upgraded.skills['skill-logistic'],3);
 assert.deepEqual(upgraded.stats,before.stats);
 h.click({resetHero:'true'});assert.equal(h.snapshot().sides[0].level,1);
 h.click({undoReset:'true'});assert.deepEqual(h.snapshot().sides[0],upgraded);
});
test('Battle level changes the strike preview without touching linked hero levels',()=>{
 const h=harness('battle');
 h.click({choiceField:'combat.actor',choiceSide:'0',choiceValue:'hero'});
 const before=h.snapshot().sides[0].level;
 const results=h.node('#results');
 h.change({dataset:{field:'level',side:'0'},type:'number',value:'5',min:1,max:50});
 const low=results.innerHTML;
 h.change({dataset:{field:'level',side:'0'},type:'number',value:'30',min:1,max:50});
 assert.notEqual(results.innerHTML,low);assert.equal(h.snapshot().sides[0].level,before);
 h.click({tab:'magic'});assert.ok(h.node('#main').innerHTML.includes('data-magic="heroLevel" value="'+before+'"'));
});
test('Catalogue marks missing set pieces and equips a complete multi-slot set',()=>{
 const h=harness('artifacts'),{DB:d}=h.context;
 const id='living_arrows_item_set',pieces=d.artifacts.filter(a=>a.setId===id);
 let worn=h.snapshot().sides[0].equipment;
 h.click({equipItem:pieces[0].slug});
 h.input({id:'artifact-search',value:pieces[1].name,selectionStart:0,dataset:{}});
 assert.match(h.node('#main').innerHTML,/artifact-set-star/);
 h.click({catalogMode:'sets'});h.click({equipSet:id});
 worn=Object.values(h.snapshot().sides[0].equipment);
 assert.ok(pieces.every(p=>worn.includes(p.slug)));
 assert.equal(new Set(worn).size,worn.length);
});

test('Every complete set can be equipped over previous gear',()=>{
 const h=harness('artifacts'),d=h.context.DB;
 let count=0;
 for(const set of d.sets){
  const parts=d.artifacts.filter(a=>a.setId===set.id);
  if(!parts.length)continue;
  assert.equal(parts.length,set.size);
  h.click({equipSet:set.id});
  const gear=Object.values(h.snapshot().sides[0].equipment);
  assert.ok(parts.every(item=>gear.includes(item.slug)),set.name);
  assert.equal(new Set(gear).size,gear.length);
  count++;
 }
 assert.equal(count,25);
});
test('Support action only accepts plain secure Boosty profile and donation links',()=>{
 const url=harness().context.ForgeLocale.boostyURL;
 for(const s of ['https://boosty.to/example','https://boosty.to/example/donate'])assert.equal(url(s),s);
 for(const s of ['','http://boosty.to/example','https://boosty.to.evil.test/example','https://boosty.to/example?redirect=x','https://boosty.to/../donate','javascript:alert(1)'])assert.equal(url(s),'');
});
test('English data covers every catalog entry, skill rank and perk',()=>{
 const h=harness(),{DB:d,OldenEnglish:e,Engine:E}=h.context;
 const check=t=>assert.ok(e.dict[t.replace(/\s+/g,' ').trim()],t);
 for(const list of [d.heroes,d.units,d.skills,d.talents,d.classes,d.artifacts,d.sets,d.spells])for(const entry of list)check(entry.name);
 for(const s of d.skills){for(let i=1;i<=3;i++)check(E.skillDescription(s,i));for(const p of s.perks){check(p.name);check(p.description)}}
 for(const s of d.spells.filter(x=>!x.slug.endsWith('-special')))assert.ok(e.spells[s.slug].every(t=>t&&!/\{\d|undefined/.test(t)));
});

test('Codex indexes every selectable law in both branches of every faction',()=>{
 const h=harness('codex'),db=h.context.DB,view=()=>h.node('#main').innerHTML;
 h.click({codexType:'laws'});
 const playable=db.laws.filter(l=>l.group_label);
 assert.equal(playable.length,193);
 for(const faction of new Set(playable.map(l=>l.faction_id))){
  h.click({bookRace:faction});
  for(const branch of ['Army','Faction']){
   h.change({id:'book-filter',value:branch,dataset:{}});
   const expected=playable.filter(l=>l.faction_id===faction&&l.group_label===branch);
   assert.ok(expected.length>0);
   assert.doesNotMatch(view(),/data-book-open="laws\//);
   const blocks=[...view().matchAll(/data-book-law="laws\/([^"]+)"([\s\S]*?)<\/article>/g)];
   expected.sort((a,b)=>a.line_index-b.line_index||a.group_position-b.group_position);
   assert.deepEqual(blocks.map(m=>m[1]),Array.from(expected,l=>l.law_id));
   for(const [i,law] of expected.entries()){
    const costs=[...blocks[i][2].matchAll(/aria-label="Цена (\d+)"/g)].map(m=>Number(m[1]));
    assert.deepEqual(costs,Array.from(law.levels,l=>l.cost));
   }
  }
 }
});
test('Codex keeps hero ranks, distinguishes choices, shows Focus including free actions, and supports returning',()=>{
 const h=harness('codex'),db=h.context.DB,body=()=>h.node('#detail-body').innerHTML;
 let second=0;
 for(const hero of db.heroes){
  h.click({bookOpen:'heroes/'+hero.slug});
  assert.ok(body().includes('История героя')&&!body().includes('Стартовые перки'));
  const tile=h.node('#main').innerHTML.split('data-book-open="heroes/'+hero.slug+'"')[1].split('</button>')[0];
  for(const image of [hero.specIcon,...hero.army.map(x=>x.icon),...hero.skills.map(x=>x.icon)])assert.ok(tile.includes(image.slice(1)),hero.name);
  for(const stack of hero.army)assert.ok(tile.includes(stack.count));
  assert.ok(body().includes(hero.classType==='magic'?'Маг':'Воин'));
  for(const skill of hero.skills){
   const rank=db.skills.find(s=>s.slug===skill.slug).ranks.findIndex(r=>r.name===skill.name)+1;
   assert.equal(h.context.ForgeHeroBook[hero.slug].start[skill.slug],rank);
   if(rank===2){second++;assert.match(tile,/ II</);}
  }
 }
 assert.equal(second,6);
 h.click({bookOpen:'units/angel'});assert.match(body(),/Расход концентрации · 1/);assert.doesNotMatch(body(),/Храм · Храм/);
 h.click({bookOpen:'abilities/morning-dew'});assert.match(body(),/Без затрат концентрации/);
 h.click({bookBack:'1'});assert.equal(h.node('#detail-title').textContent,'Ангел');
});
test('Codex links, assets, search and localized descriptions in both languages',()=>{
 for(const lang of ['ru','en']){
  const h=harness('codex',null,lang),view=()=>h.node('#main').innerHTML;
  const ids=new Set(),links=new Set(),images=new Set();
  for(const [section,count] of Object.entries({heroes:108,units:154,abilities:344,laws:193,skills:31,perks:186,classes:24,talents:20,artifacts:172,spells:83})){
   const parent={perks:'skills',talents:'classes'}[section];
   h.click({codexType:parent||section});
   if(parent)h.click({bookMode:'alt'});
   if(lang==='en')assert.doesNotMatch(view().replace(/<[^>]+>/g,''),/[а-яё]/i);
   if(section==='laws'){
    assert.equal((view().match(/data-book-law=/g)||[]).length,count);
    for(const [,url] of view().matchAll(/src="([^"]+)"/g))images.add(url);
    continue;
   }
   const cards=[...view().matchAll(/data-book-open="([^"]+)"/g)].map(m=>m[1]);
   assert.equal(new Set(cards).size,count,section);
   for(const id of cards){
    ids.add(id);h.click({bookOpen:id});
    const html=h.node('#detail-body').innerHTML;
    assert.doesNotMatch(html,/undefined|\[object Object\]|NaN|\{\d+\}|\[icon:/);
    if(lang==='en')assert.doesNotMatch(html.replace(/<[^>]+>/g,''),/[а-яё]/i);
    for(const [,url] of html.matchAll(/src="([^"]+)"/g))images.add(url);
    for(const [,link] of html.matchAll(/data-book-open="([^"]+)"/g))links.add(link);
   }
  }
  for(const link of links)assert.ok(ids.has(link),link);
  for(const url of images)assert.ok(fs.existsSync(path.join(app,url)),url);
  h.click({codexType:'artifacts'});
  h.input({id:'codex-search',dataset:{},value:lang==='ru'?'Перстень алхимика':'Alchemist'});
  assert.match(view(),/alchemist-ring-hat-artifact/);
  if(lang==='ru'){assert.match(view(),/к.атаке и.силе магии/);assert.doesNotMatch(view(),/Spell Power/);}
 }
});

test('Toolbar and school icons use distinct local SVG definitions',()=>{
 const html=fs.readFileSync(path.join(app,'index.html'),'utf8');
 const js=fs.readFileSync(path.join(app,'app.js'),'utf8');
 const ids=Array.from(html.matchAll(/<path id="of-([\w-]+)"/g),m=>m[1]);
 assert.equal(new Set(ids).size,ids.length);
 const names=['day','night','primal','space','neutral','locked',
  ...Array.from(html.matchAll(/<use href="#of-([\w-]+)"/g),m=>m[1]),
  ...Array.from(js.matchAll(/uiIcon\(['"]([\w-]+)['"]\)/g),m=>m[1])];
 for(const name of names)assert.ok(ids.includes(name),name);
});
test('Windows icon embeds matching PNG dimensions for every DPI variant',()=>{
 const ico=fs.readFileSync(path.join(app,'../forge.ico'));
 assert.equal(ico.readUInt16LE(2),1);
 const sizes=[];
 for(let i=0;i<ico.readUInt16LE(4);i++){
  const entry=6+i*16,size=ico[entry]||256,offset=ico.readUInt32LE(entry+12);
  sizes.push(size);
  assert.equal(ico.readUInt32BE(offset),0x89504e47);
  for(const axis of [16,20])assert.equal(ico.readUInt32BE(offset+axis),size);
 }
 assert.deepEqual(sizes,[16,20,24,32,40,48,64,96,128,256]);
});

test('Codex skill and perk filters match all 12 class tables, including the Necropolis exclusion',()=>{
 const h=harness('codex'),db=h.context.DB,view=()=>h.node('#main').innerHTML;
 h.click({codexType:'skills'});
 for(const {faction,classType} of db.advancement){
  h.click({bookRace:faction});
  h.change({id:'book-filter',value:classType,dataset:{}});
  const expected=db.skills.filter(s=>s.chances.offers.some(o=>o.faction_id===faction&&o.class_type===classType&&o.base_weight>0));
  for(const [mode,section,ids] of [['main','skills',expected.map(s=>s.slug)],['alt','perks',expected.flatMap(s=>s.perks.map(p=>p.id))]]){
   h.click({bookMode:mode});
   const links=Array.from(view().matchAll(/data-book-open="([^"]+)"/g),m=>m[1]);
   assert.deepEqual(links.sort(),Array.from(ids,id=>section+'/'+id).sort());
   if(faction==='undead')assert.doesNotMatch(view(),/data-book-(?:tip|open)="(?:skills\/skill-|perks\/)leadership/);
  }
 }
});
test('Codex puts each upgrade pair beside its base and exposes ability and perk details',()=>{
 const h=harness('codex'),db=h.context.DB,view=()=>h.node('#main').innerHTML;
 h.click({codexType:'units'});
 const groups=view().split('<section class="bk-group">').slice(1).map(group=>Array.from(group.matchAll(/data-book-open="units\/([^"]+)"/g),m=>m[1]));
 const normal=groups.filter(g=>g.length===3);
 assert.equal(normal.length,42);
 for(const group of normal)assert.deepEqual(group.map(id=>db.units.find(u=>u.slug===id).variant),['base','upgrade','upgradeAlt']);
 assert.ok(groups.some(g=>g.length===1&&g[0]==='lava-larva'));
 for(const a of db.units.flatMap(u=>u.abilities).filter(a=>a.kind!=='class'))assert.ok(view().includes('data-book-tip="abilities/'+a.slug+'"'));
 h.click({codexType:'skills'});
 for(const p of db.skills.flatMap(s=>s.perks))assert.ok(view().includes('data-book-tip="perks/'+p.id+'"'));
 const p=db.skills[0].perks[0];
 h.click({bookTip:'perks/'+p.id});assert.equal(h.node('#detail-title').textContent,p.name);
});

test('Codex combines artifact slot and rarity filters independently',()=>{
 const h=harness('codex'),items=h.context.DB.artifacts;
 h.click({codexType:'artifacts'});
 const a=items[0];
 function check(expected){
  const shown=Array.from(h.node('#main').innerHTML.matchAll(/data-book-open="artifacts\/([^"]+)"/g),m=>m[1]);
  assert.deepEqual(shown.sort(),Array.from(expected,x=>x.slug).sort());
 }
 h.click({bookSlot:a.slot});
 check(items.filter(x=>x.slot===a.slot));
 h.change({id:'book-filter',value:a.rarity,dataset:{}});
 check(items.filter(x=>x.slot===a.slot&&x.rarity===a.rarity));
 h.click({bookSlot:''});
 check(items.filter(x=>x.rarity===a.rarity));
 h.change({id:'book-filter',value:'',dataset:{}});
 check(items);
});
