// Translate presentation only. The calculation database and saved values stay canonical.
(()=>{
'use strict';
const data=window.OldenEnglish, storage='oldenforge.language', cyr=/[а-яё]/i;
const dict=new Map(Object.entries(data.dict)), clean=s=>s.replace(/\s+/g,' ').trim();
const byWord=new Map();
for(const [phrase,value] of dict){
 if(phrase.length>145||!value||!/^[а-яё]/i.test(phrase))continue;
 const word=phrase.match(/^[а-яё]+/i)[0],a=byWord.get(word)||[];
 a.push([phrase,value]);byWord.set(word,a);
}
for(const a of byWord.values())a.sort((a,b)=>b[0].length-a[0].length);
let lang='ru';
try{if(localStorage.getItem(storage)==='en')lang='en'}catch{}
function translate(value){
 if(lang!=='en'||typeof value!=='string'||!cyr.test(value))return value;
 const key=clean(value),exact=dict.get(key);
 if(exact)return value.slice(0,value.indexOf(value.trim()))+exact+value.slice(value.trimEnd().length);
 const raw=value.replace(/\u00a0/g,' ');
 const words=/[а-яё]+/gi;let m,pos=0,out='';
 while((m=words.exec(raw))){
  const entries=byWord.get(m[0]);if(!entries)continue;
  const found=entries.find(([k])=>raw.startsWith(k,m.index)&&!cyr.test(raw[m.index+k.length]||''));
  if(!found)continue;
  out+=raw.slice(pos,m.index)+found[1];pos=words.lastIndex=m.index+found[0].length;
 }
 return out+raw.slice(pos);
}
function matches(query,...fields){
 const norm=s=>String(s??'').toLowerCase().replace(/[‑–—]/g,'-').replace(/’/g,"'");
 const q=norm(query).trim();return !q||fields.some(t=>norm(t).includes(q)||(lang==='en'&&norm(translate(t)).includes(q)));
}
function boostyURL(value){
 const raw=String(value||'').trim();
 return /^https:\/\/boosty\.to\/[a-z0-9_][a-z0-9_.-]*(?:\/donate)?\/?$/i.test(raw)?raw:'';
}
window.ForgeLocale={get en(){return lang==='en'},translate,matches,boostyURL,spell:(id,n)=>lang==='en'&&String(window.DB.meta.build)==='27416097'?data.spells[id]?.[n-1]:null};
if(typeof document==='undefined'||typeof MutationObserver==='undefined')return;
const menu=document.querySelector('.more-menu'),toggle=document.getElementById('switch-language'),link=document.getElementById('support-author');
const url=boostyURL(window.OLDENFORGE_BOOSTY_URL);
if(url){link.href=url;link.hidden=false;}
const attrs=['title','alt','aria-label','placeholder'],original=new WeakMap();
function localize(node){
 if(node.nodeType!==1&&node.nodeType!==3)return;
 if(node.nodeType===3){
  const before=node.data,after=translate(before);
  if(before!==after){original.set(node,before);node.data=after;}
  return;
 }
 if(node.matches('script,style,[translate="no"],textarea'))return;
 for(const key of attrs){
  const before=node.getAttribute(key);if(!before)continue;
  const after=translate(before);if(before===after)continue;
  original.set(node,{...original.get(node),[key]:before});node.setAttribute(key,after);
 }
 for(const child of node.childNodes)localize(child);
}
function restore(node){
 const before=original.get(node);
 if(before!=null){if(node.nodeType===3)node.data=before;else for(const [k,v] of Object.entries(before))node.setAttribute(k,v);original.delete(node);}
 for(const child of node.childNodes)restore(child);
}
const observer=new MutationObserver(records=>{
 for(const change of records){
  if(change.target.nodeType===1&&change.target.closest('[translate="no"]'))continue;
  if(change.type==='childList')for(const child of change.addedNodes)localize(child);
  else if(change.type==='characterData'){if(!change.target.parentElement?.closest('[translate="no"]'))localize(change.target);}
  else localize(change.target);
 }
 observer.takeRecords();
});
function apply(){
 observer.disconnect();document.documentElement.lang=lang;
 (toggle.querySelector('span')||toggle).textContent=lang==='en'?'RU  ·  Русский':'EN  ·  English';
 if(lang==='en'){
  localize(document.body);
  observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:attrs});
 }else restore(document.body);
 document.title=lang==='en'?'OldenForge · Hero Workshop':'OldenForge · Мастерская героя';
 window.chrome?.webview?.postMessage({action:'language',language:lang});
}
toggle.addEventListener('click',()=>{
 lang=lang==='en'?'ru':'en';try{localStorage.setItem(storage,lang)}catch{}
 menu.open=false;apply();window.dispatchEvent(new Event('forge-language'));
});
apply();
})();
