/* 参照元（衣装プロンプト工房）のデータを読み取り専用で読み込み、件数・ID・参照整合性を実測する。
 * 使い方: node tools/legacy/inventory.cjs <参照元チェックアウトのパス>
 * 出力: docs/generated/legacy-inventory.json / docs/generated/legacy-inventory.md
 * 参照元のファイルには書き込まない。localStorage はメモリ上の代替で、clear() は例外にしてある。 */
const fs=require('node:fs'),path=require('node:path'),{execSync}=require('node:child_process');
const {load}=require('./load-legacy.cjs');
const src=path.resolve(process.argv[2]||'');if(!fs.existsSync(path.join(src,'index.html'))){console.error('参照元のパスを指定してください');process.exit(1)}
const sha=execSync('git rev-parse HEAD',{cwd:src}).toString().trim();
const commit=execSync('git log -1 --format=%ci%n%s',{cwd:src}).toString().trim().split('\n');
const {CPW,errs,mem}=load(src);const D=CPW.data;
const has=(l,id)=>Array.isArray(l)&&l.some(x=>x.id===id);
const rows=[],problems=[],refs=[];
function audit(name,list,opts={}){
  const ids=list.map(x=>x.id),dup=[...new Set(ids.filter((x,i)=>x&&ids.indexOf(x)!==i))];
  const enKey=opts.en;
  const emptyEn=enKey?list.filter(x=>!opts.allowEmpty?.(x)&&!(x[enKey]||x.promptEn||x.shortPrompt||x.base)).map(x=>x.id):[];
  const emptyJa=list.filter(x=>!(x.labelJa||x.titleJa)).map(x=>x.id);
  rows.push({name,count:list.length,dupIds:dup,emptyJa,emptyEn,note:opts.note||''});
  if(dup.length)problems.push(`${name}: ID重複 ${dup.join(',')}`);
  if(emptyEn.length)problems.push(`${name}: 英語語彙が空 ${emptyEn.join(',')}`);
}
const EN='shortPrompt';
[['colors','promptEn'],['colorSchemes',EN],['colorRoles',null],['garmentCategories',null],['garments',EN],['wearRoles',null],['partLayers',null],['materials',EN],['transparency',EN],['surfaces',EN],['thickness',EN],['patterns',EN],['decorations',EN],['decorationPlacements','promptEn'],['decorationRoles',null],['decorationSizes',null],['decorationQuantities',null],['decorationDensity',null],['styling',EN],['conditions','base'],['conditionSeverities',null],['conditionExtents',null],['conditionPlacements',null],['motifs',EN],['attributes',null],['worldviews',EN],['eras',EN],['occasions',EN],['seasons',EN],['roles',EN],['styles',EN],['presets',null],['rules',null]].forEach(([k,en])=>audit(k,D[k],{en}));
for(const [k,v] of Object.entries(D.silhouette))audit('silhouette.'+k,v,{en:EN});
const noneOpt=o=>/^no_/.test(o.id)||['main','medium'].includes(o.id);
D.partSlots.forEach(s=>{if(s.options)audit('parts.'+s.id,s.options,{en:EN,allowEmpty:o=>/^no_/.test(o.id)||o.wearState,note:(s.kind||(s.multi?'multi':'single'))});else s.axes.forEach(a=>audit('parts.'+s.id+'.'+a.key,a.options,{en:EN,note:'composite'}))});
D.specialParts.slots.forEach(s=>s.axes.forEach(a=>audit('specialParts.'+s.id+'.'+a.key,a.options,{en:a.key==='color'?null:EN,allowEmpty:o=>/_(medium|one|two)$/.test(o.id),note:'composite'})));
['decorativeChains','restraintChains','floating','magical'].forEach(k=>audit('specialParts.'+k,D.specialParts[k],{en:EN}));
// 参照整合性
D.garmentCategories.forEach(c=>(c.slots||[]).concat(c.requiredSlots||[],c.recommendedSlots||[]).forEach(id=>{if(!has(D.partSlots,id))refs.push(`category ${c.id} → slot ${id}`)}));
D.garments.forEach(g=>{if(!has(D.garmentCategories,g.category))refs.push(`garment ${g.id} → category ${g.category}`);(g.requiredSlots||[]).concat(g.recommendedSlots||[]).forEach(id=>{if(!has(D.partSlots,id))refs.push(`garment ${g.id} → slot ${id}`)})});
D.colors.forEach(c=>{(c.recommendedWith||[]).forEach(id=>{if(!has(D.colors,id))refs.push(`color ${c.id} → ${id}`)});if(!/^#[0-9A-Fa-f]{6}$/.test(c.hex))refs.push(`color ${c.id} hex ${c.hex}`)});
D.decorations.forEach(d=>(d.recommendedPlacements||[]).forEach(id=>{if(!has(D.decorationPlacements,id))refs.push(`decoration ${d.id} → placement ${id}`)}));
D.presets.forEach(p=>{const P=p.patch||{},g=P.garment||{};if(g.subtype&&!has(D.garments,g.subtype))refs.push(`preset ${p.id} → garment ${g.subtype}`);
  Object.entries(P.palette||{}).forEach(([r,id])=>{if(r!=='scheme'&&r!=='hexColors'&&id&&!has(D.colors,id))refs.push(`preset ${p.id} → color ${id}`)});
  ['primary','secondary','trim'].forEach(r=>{const id=(P.materials||{})[r];if(id&&!has(D.materials,id))refs.push(`preset ${p.id} → material ${id}`)});
  ((P.decorations||{}).items||[]).forEach(i=>{if(!has(D.decorations,i.type))refs.push(`preset ${p.id} → decoration ${i.type}`);(i.placements||[]).forEach(pl=>{if(!has(D.decorationPlacements,pl))refs.push(`preset ${p.id} → placement ${pl}`)})});
  Object.entries(P.parts||{}).forEach(([sid,v])=>{const s=D.partSlots.find(x=>x.id===sid);if(!s){refs.push(`preset ${p.id} → slot ${sid}`);return}
    if(s.options)(Array.isArray(v)?v.map(x=>x&&x.id||x):[v]).forEach(id=>{if(id&&!has(s.options,id))refs.push(`preset ${p.id} → ${sid}=${id}`)});
    else Object.entries(v||{}).forEach(([ax,id])=>{const a=s.axes.find(x=>x.key===ax);if(!a||(id&&!has(a.options,id)))refs.push(`preset ${p.id} → ${sid}.${ax}=${id}`)})})});
// スロット間・辞書間で共有されるID（新規側では「slotId:optionId」の複合キーが必要になる根拠）
const owner={};D.partSlots.forEach(s=>(s.options||[]).forEach(o=>(owner[o.id]=owner[o.id]||[]).push('parts.'+s.id)));
D.decorations.forEach(d=>(owner[d.id]=owner[d.id]||[]).push('decorations'));
const shared=Object.entries(owner).filter(([,v])=>v.length>1).map(([id,v])=>({id,in:v}));
// カテゴリ×スロット適用表
const matrix=D.partSlots.map(s=>({slot:s.id,labelJa:s.labelJa,cats:Object.fromEntries(D.garmentCategories.map(c=>[c.id,c.slots.includes(s.id)?((c.requiredSlots||[]).includes(s.id)?'R':(c.recommendedSlots||[]).includes(s.id)?'r':'o'):'']))}));
const garmentsByCat=Object.fromEntries(D.garmentCategories.map(c=>[c.id,D.garments.filter(g=>g.category===c.id).map(g=>({id:g.id,labelJa:g.labelJa,shortPrompt:g.shortPrompt,layer:g.layer||'main',plural:!!g.plural,ownPlan:!!(g.requiredSlots||g.recommendedSlots||g.requiredFields)}))]));
const cf=D.conceptFashion,cfCounts=Object.fromEntries(Object.entries(cf).map(([k,v])=>[k,Array.isArray(v)?v.length:v&&typeof v==='object'?Object.keys(v).length+' keys':typeof v]));
const pres=Object.fromEntries(Object.entries(D.presentation).map(([k,v])=>[k,Array.isArray(v)?v.length:typeof v]));
const testResult=CPW.runTests?null:null;
const result={source:{repo:'nyuriwossan/outfit-prompt-workshop',sha,committedAt:commit[0],subject:commit[1],schemaVersion:CPW.SCHEMA_VERSION},loadErrors:errs,storageWrittenOnLoad:Object.keys(mem),
  headline:{garments:D.garments.length,garmentCategories:D.garmentCategories.length,partSlots:D.partSlots.length,presets:D.presets.length,decorations:D.decorations.length,patterns:D.patterns.length,colors:D.colors.length,materials:D.materials.length,inspiredSubjects:(cf.motifs||[]).length+(cf.attires||[]).length,rules:D.rules.length,styling:D.styling.length,conditions:D.conditions.length,motifs:D.motifs.length,decorationPlacements:D.decorationPlacements.length},
  rows,problems,referenceErrors:refs,sharedIds:shared,slotMatrix:matrix,garmentsByCategory:garmentsByCat,conceptFashion:cfCounts,presentation:pres};
const outDir=path.join(__dirname,'../../docs/generated');fs.mkdirSync(outDir,{recursive:true});
fs.writeFileSync(path.join(outDir,'legacy-inventory.json'),JSON.stringify(result,null,1)+'\n');
const md=[`# 参照元データの実測結果（自動生成）`,``,`- 参照元: \`${result.source.repo}\` \`${sha}\`（${commit[0]}「${commit[1]}」）`,`- スキーマ: ${result.source.schemaVersion}`,`- 生成: \`node tools/legacy/inventory.cjs <参照元のパス>\`。手で編集しないこと。`,`- 読込時エラー: ${errs.length?errs.join(' / '):'なし'}（DOMのないNode環境での読込。データ層・generatorは全件読込済み）`,``,
`## 主要件数`,``,`| 項目 | 件数 |`,`|---|---:|`,...Object.entries(result.headline).map(([k,v])=>`| ${k} | ${v} |`),``,
`## 辞書ごとの件数と品質`,``,`| 辞書 | 件数 | 種別 | ID重複 | 英語空 | 日本語空 |`,`|---|---:|---|---|---|---|`,...rows.map(r=>`| ${r.name} | ${r.count} | ${r.note} | ${r.dupIds.join(', ')||'—'} | ${r.emptyEn.join(', ')||'—'} | ${r.emptyJa.length?r.emptyJa.length+'件':'—'} |`),``,
`## 参照整合性`,``,refs.length?refs.map(r=>'- '+r).join('\n'):'参照切れ 0件（カテゴリ→スロット、基本衣装→カテゴリ/スロット、色→推奨色・HEX形式、装飾→推奨位置、プリセット210件→基本衣装・色・素材・装飾・位置・部位値）',``,
`## 複数の辞書・スロットで共有されるID`,``,`新規側で \`slotId:optionId\` の複合キーが必要な根拠。`,``,...shared.map(s=>`- \`${s.id}\`: ${s.in.join(' / ')}`),``,
`## 大分類×部位スロット（R=必須 r=推奨 o=任意）`,``,`| スロット | ${D.garmentCategories.map(c=>c.id).join(' | ')} |`,`|---|${D.garmentCategories.map(()=>':-:').join('|')}|`,...matrix.map(m=>`| ${m.slot}（${m.labelJa}） | ${D.garmentCategories.map(c=>m.cats[c.id]||'').join(' | ')} |`),``,
`## 基本衣装（大分類別）`,``,...D.garmentCategories.map(c=>`### ${c.id}（${c.labelJa}）${garmentsByCat[c.id].length}件\n\n`+garmentsByCat[c.id].map(g=>`\`${g.id}\` ${g.labelJa}〔${g.shortPrompt}〕${g.layer!=='main'?' layer='+g.layer:''}`).join(' / ')),``,
`## コンセプト系（将来拡張の棚卸し）`,``,'```json',JSON.stringify(cfCounts),'```',``,`## 見せ方（将来拡張の棚卸し）`,``,'```json',JSON.stringify(pres),'```',''].join('\n');
fs.writeFileSync(path.join(outDir,'legacy-inventory.md'),md);
console.log(JSON.stringify({sha,headline:result.headline,problems,referenceErrors:refs.length,loadErrors:errs},null,1));
