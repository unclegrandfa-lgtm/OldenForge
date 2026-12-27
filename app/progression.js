/* SPDX-License-Identifier: MIT — a perk confirms the rank and the hero level together. */
(function(E){
 const description=E.skillDescription;
 E.skillDescription=function(skill,level=1){
  if(skill.slug==='skill-faction-demons'){
   const share=skill.rawLevels?.find(row=>row.level===level)?.english_description?.match(/(\d+)%/)?.[1]||[8,12,16][level-1];
   return 'Раз в раунд герой откладывает яйца на поле боя. В начале следующего раунда из них вылупляются огненные личинки. Здоровье отряда равно '+share+'% суммарного здоровья всех порождений Роя в армии. Сила способностей личинок растёт с уровнем героя. В бою доступно «Раннее вылупление».';
  }
  return description(skill,level).replace('1 ряд(а)','1 ряд').replace('В бою: ','Способности — ');
 };
})(Engine);
