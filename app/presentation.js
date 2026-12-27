/* SPDX-License-Identifier: MIT — UI formatting and incremental DOM updates. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.Presentation=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const number=(n,d=1)=>Number(n||0).toLocaleString(globalThis.ForgeLocale?.en?'en-US':'ru-RU',{maximumFractionDigits:Math.min(1,Math.max(0,d))});
 const effectNames={minAllowedMagicRank:'минимальный доступный ранг заклинаний',alwaysCounter:'всегда отвечает на удар',immuneExtraKills:'защита от дополнительной гибели существ',magicCdBonus:'изменение перезарядки заклинаний',finalAbilityDamageBonusPercent:'итоговый урон способностей',outComingBuffDuration:'длительность усилений от героя, раунды',outComingDebuffDuration:'длительность ослаблений от героя, раунды'};
 function text(value){return String(value??'').replace(/<br\s*\/?\s*>/gi,'\n').replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&times;/g,'×').replace(/&minus;/g,'−').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/\b(?:minAllowedMagicRank|alwaysCounter|immuneExtraKills|magicCdBonus|finalAbilityDamageBonusPercent|outComingBuffDuration|outComingDebuffDuration)\b/g,k=>effectNames[k]);}
 function computed(value){return text(value).replace(/(?<![\d.,])[-−+]?\d+[.,]\d{1,}(?![\d.,])/g,s=>{const sign=/^[+−]/.test(s)?s[0]:'';return sign+number(Number(s.replace(/^[+−]/,'').replace(',','.')));});}
 function key(node){if(node.nodeType!==1)return '';if(node.id)return '#'+node.id;for(const a of ['data-doll-slot','data-equip-item','data-spell','data-wheel-skill','data-perk-slot','data-all-perks','data-wheel-perk','data-field','data-stat-total','data-side-tab','data-build-section','data-magic','data-picker-id'])if(node.hasAttribute(a))return node.tagName+':'+a+'='+node.getAttribute(a)+':'+(node.getAttribute('data-side')||'')+':'+(node.getAttribute('data-perk-tier')||'')+':'+(node.getAttribute('data-perk-index')||'');return '';}
 const compatible=(a,b)=>a.nodeType===b.nodeType&&(a.nodeType!==1||a.tagName===b.tagName&&key(a)===key(b));
 function morph(old,fresh){if(old.nodeType!==1){if(old.nodeValue!==fresh.nodeValue)old.nodeValue=fresh.nodeValue;return;}
  const active=old.ownerDocument.activeElement===old,scrollTop=old.scrollTop,scrollLeft=old.scrollLeft,keepOpen=old.tagName==='DETAILS'&&old.open;
  for(const a of [...old.attributes])if(!fresh.hasAttribute(a.name)&&!(a.name==='open'&&keepOpen))old.removeAttribute(a.name);
  for(const a of [...fresh.attributes])if(old.getAttribute(a.name)!==a.value)old.setAttribute(a.name,a.value);
  children(old,fresh);
  if(old.tagName==='INPUT'){if(!active&&old.value!==fresh.value)old.value=fresh.value;old.checked=fresh.checked;}
  if(old.tagName==='TEXTAREA'&&!active)old.value=fresh.value;
  if(old.tagName==='SELECT'&&!active)old.value=fresh.value;
  if(keepOpen)old.open=true;if(old.scrollTop!==scrollTop)old.scrollTop=scrollTop;if(old.scrollLeft!==scrollLeft)old.scrollLeft=scrollLeft;
 }
 function children(old,fresh){let cursor=old.firstChild;for(const next of [...fresh.childNodes]){let match=null;const k=key(next);if(cursor&&compatible(cursor,next))match=cursor;else if(k)match=[...old.childNodes].find(n=>key(n)===k&&compatible(n,next));else if(cursor&&!key(cursor)&&compatible(cursor,next))match=cursor;
   if(match){if(match!==cursor)old.insertBefore(match,cursor);morph(match,next);cursor=match.nextSibling;}else{const added=next.cloneNode(true);old.insertBefore(added,cursor);}
  }while(cursor){const n=cursor.nextSibling;old.removeChild(cursor);cursor=n;}}
 function patch(element,html){if(!element)return;const doc=element.ownerDocument;if(!doc?.createElement){element.innerHTML=html;return;}const template=doc.createElement('template');template.innerHTML=html;children(element,template.content);}
 return {number,text,computed,patch,effectNames};
});
