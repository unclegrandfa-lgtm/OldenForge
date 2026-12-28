/* SPDX-License-Identifier: MIT. Pinned to build 27416097. See source/SPELLS.md. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else factory().install(root.Engine);})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const n=x=>Number(x)||0,limit=(x,a,b)=>Math.max(a,Math.min(b,n(x))),f=x=>Number(x).toLocaleString('ru-RU',{maximumFractionDigits:1});
 function install(E){const original=E.spell,validate=E.validate;
  E.spell=function(db,slug,level,power,opts={}){
   const data=db.spells.find(s=>s.slug===slug),decimate=/^space-11-magic-decimate(?:-special)?$/.test(slug),periodic=slug==='night-14-magic-nairas-kiss';
   // Reject before calculating a repeated hit or applying the execution threshold.
   if((!decimate&&!periodic)||E.schoolBlocker?.(db,opts.target,data?.school))return original(db,slug,level,power,opts);
   const uses=Math.floor(limit(opts.uses||1,1,100)),target=opts.target?E.unitStats(db,opts.target,opts.side||opts.target):null;
   if(!target){const r=original(db,slug,level,power,opts);return {...r,result:null,logs:['Выберите цель в боевом калькуляторе: урон зависит от её здоровья.'],repeated:decimate};}
   const masterful=slug.endsWith('-special'),repeatFactor=decimate?1+(uses-1)*(masterful?2:1):uses;
   let changed={...data,category:'damage'};
   if(decimate){const rows=(db.mechanics?.formulas?.spell_magic_dealers||[]).filter(d=>d.spell_id==='space_11_magic_decimate');
    changed.scaling={constant:[],byLevel:[1,2,3,4].map(l=>{const raw=rows.find(d=>d.spell_levels.includes(l));if(!raw||raw.percent_damage_type!=='max_unit')throw Error('Несовместимая формула Гильотины');return {from:l,to:l,terms:[{stat:'damage',key:'magicDamage',display:f(raw.min_percent_dmg*100)+'% + '+f(raw.min_stack_percent_dmg*100)+'% × СМ; здоровье одного существа × '+f(repeatFactor),formula:{kind:'linear',base:target.hp*raw.min_percent_dmg*repeatFactor,perPoint:target.hp*raw.min_stack_percent_dmg*repeatFactor}}]};})};
   }else changed.scaling={...data.scaling,constant:(data.scaling?.constant||[]).filter(t=>t.stat==='damage'),byLevel:(data.scaling?.byLevel||[]).map(row=>({...row,terms:row.terms.filter(t=>t.stat==='damage').map(t=>({...t,formula:{...t.formula,base:n(t.formula.base)*repeatFactor,perPoint:n(t.formula.perPoint)*repeatFactor}}))}))};
   const r=original({...db,spells:db.spells.map(s=>s.slug===slug?changed:s)},slug,level,power,opts);r.data=data;r.logs=r.logs||[];r.repeated=decimate;r.uses=uses;r.repeatFactor=repeatFactor;r.targetHp=target.hp;r.targetCount=target.count;
   if(decimate)r.logs.unshift('База — максимум HP одного существа: '+f(target.hp)+'. Численность отряда не умножает урон.','Применение №'+uses+' с активной меткой: ×'+f(repeatFactor)+(masterful?' (+200% за повтор).':' (+100% за повтор).')+' После истечения метки начните с 1.');
   else r.logs.unshift('Урон за '+uses+' действий отмеченной цели. Это периодический урон, не урон в момент наложения.');
   const initialCount=Math.floor(limit(opts.initialCount??opts.target?.combat?.initialCount,0,10000000))||target.count;r.initialCount=initialCount;
   if(decimate&&!masterful&&(r.level||level)===4){r.executionAvailable=true;
    if(target.count<=initialCount*.25&&!r.immune&&!target.immuneExtraKills){r.execution=true;r.result=Math.max(r.result||0,target.totalHp);r.logs.push('Добивание: текущая численность '+target.count+' ≤ 25% от начальной '+initialCount+'.');}
   }
   r.killed=r.result==null?null:E.losses(target.totalHp,target.hp,target.count,r.result).killed;r.remaining=r.result==null?null:Math.max(0,target.count-r.killed);return r;
  };
  E.validate=function(db,input){const result=validate(db,input);result.magic.manualPower=input?.magic?.manualPower===true;result.magic.uses=Math.floor(limit(input?.magic?.uses||1,1,100));return result;};
  return E;
 }
 return {install};
});
