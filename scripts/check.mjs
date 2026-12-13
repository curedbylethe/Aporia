/** Dependency-free validation of canonical roles, artifacts, links, and host formats.
 * This cannot replace real Helix, Zed, VS Code or terminal runtime testing.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawn, spawnSync } from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const read=(p)=>fs.readFileSync(path.join(root,p),'utf8');
const json=(p)=>JSON.parse(read(p));
let checks=0;
const ok=(value,msg)=>{assert.ok(value,msg);checks++;};
const eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++;};
const rel=(folder)=>fs.readdirSync(path.join(root,folder),{withFileTypes:true}).filter(f=>f.isFile()).map(f=>f.name);
const canon=json('aporia/tokens.json'); const resolved=json('dist/web/tokens.resolved.json');
ok(canon.color?.paper && canon.color?.ink,'canonical tree must define both editions');
const leaves = (tree, prefix = '') => Object.entries(tree).flatMap(([key, token]) => {
  const name = prefix ? `${prefix}.${key}` : key;
  if (key.startsWith('$')) return [];
  if (Object.hasOwn(token, '$value')) {
    ok(typeof token.$type === 'string' && token.$value !== null, `invalid token ${name}`);
    return [name];
  }
  return leaves(token, name);
});
leaves(canon);
const paperKeys = leaves(canon.color.paper).sort();
eq(paperKeys, leaves(canon.color.ink).sort(), 'Paper and Ink role parity');
eq(paperKeys, resolved.semantic.map(({ key }) => key).sort(), 'resolved semantic role coverage');
eq(leaves(canon.color.ref).sort(), resolved.refs.map(({ name }) => name).sort(), 'resolved primitive coverage');
const tokenValue = (value) => {
  const alias = typeof value === 'string' && /^\{(.+)\}$/.exec(value);
  if (!alias) return value;
  const target = alias[1].split('.').reduce((tree, key) => tree[key], canon);
  return tokenValue(target.$value);
};
for (const [name, role] of Object.entries(canon.type)) {
  for (const metric of ['size', 'leading', 'tracking', 'weight']) {
    eq(resolved.typography[name][metric], tokenValue(role[metric].$value), `resolved typography ${name}.${metric}`);
    ok(read('dist/web/aporia.css').includes(`--type-${name}-${metric}: `), `missing CSS type role ${name}.${metric}`);
  }
}
const contrast = new Map(resolved.contrast.map(pair => [`${pair.edition}/${pair.fg}/${pair.bg}`, pair]));
eq(contrast.size, resolved.contrast.length, 'unique contrast pairs');
const requirePair = (edition, fg, bg, min) => {
  const pair = contrast.get(`${edition}/${fg}/${bg}`);
  ok(pair?.pass && pair.min === min, `missing or failed contrast ${edition} ${fg} on ${bg}`);
};
for (const edition of ['paper', 'ink']) {
  for (const fg of paperKeys.filter(key => key.startsWith('syntax.'))) {
    for (const bg of ['bg.canvas', 'editor.line-active', 'editor.selection', 'editor.search-match', 'editor.diff-added', 'editor.diff-removed'])
      requirePair(edition, fg, bg, 4.5);
  }
  for (const fg of paperKeys.filter(key => key.startsWith('chart.'))) requirePair(edition, fg, 'bg.canvas', 3);
  requirePair(edition, 'fg.primary', 'bg.canvas', 4.5);
  requirePair(edition, 'border.focus', 'bg.canvas', 3);
  requirePair(edition, 'terminal.fg', 'terminal.bg', 4.5);
}
ok(resolved.contrast.every(({ ratio, min, pass }) => pass && ratio >= min), 'contrast regression');
const sem=Object.fromEntries(resolved.semantic.map(s=>[s.key,s]));
const hex=/^#[0-9A-Fa-f]{6}$/;
for(const m of ['paper','ink']){
  for(const k of ['bg.canvas','fg.primary','syntax.keyword','syntax.comment','syntax.type','syntax.string','terminal.bg','terminal.fg']) {
    ok(hex.test(sem[k][m]),`missing solid semantic ${m}.${k}`);
  }
  const hx=read(`dist/helix/lacuna-${m}.toml`);
  ok(hx.includes('"ui.background"'),`Helix ${m} missing ui.background`);
  ok(hx.includes('"ui.selection"'),`Helix ${m} missing selection`);
  ok(hx.includes('"diagnostic.error"'),`Helix ${m} missing diagnostic`);
  ok(hx.includes(sem['bg.canvas'][m]),`Helix ${m} missing canonical canvas`);
  const vs=json(`dist/vscode/themes/lacuna-${m}-color-theme.json`);
  eq(vs.type,m==='paper'?'light':'dark',`VS Code appearance ${m}`);
  eq(vs.colors['editor.background'],sem['bg.canvas'][m],`VS Code ${m} canonical canvas`);
  eq(vs.colors['editor.foreground'],sem['fg.primary'][m],`VS Code ${m} canonical foreground`);
  ok(vs.tokenColors.length>=12,`VS Code ${m} syntax scopes`);
  ok(vs.semanticHighlighting && Object.keys(vs.semanticTokenColors).length>10,`VS Code ${m} semantic tokens`);
  const kitty=read(`dist/kitty/lacuna-${m}.conf`);
  ok(kitty.includes(`background ${sem['terminal.bg'][m]}`),`Kitty ${m} canvas`);
  eq([...kitty.matchAll(/^color(?:[0-9]|1[0-5]) /gm)].length,16,`Kitty ${m} has 16 ANSI colors`);
  const ghost=read(`dist/ghostty/lacuna-${m}`);
  eq([...ghost.matchAll(/^palette = (?:[0-9]|1[0-5])=/gm)].length,16,`Ghostty ${m} has 16 ANSI colors`);
  ok(ghost.includes(`background = ${sem['terminal.bg'][m]}`),`Ghostty ${m} canvas`);
  const alacritty=read(`dist/alacritty/lacuna-${m}.toml`);
  ok(alacritty.includes('[colors.normal]')&&alacritty.includes('[colors.bright]'),`Alacritty ${m} sections`);
  const wez=read(`dist/wezterm/lacuna-${m}.lua`);
  ok(wez.includes('return {') && wez.includes('brights = {'),`WezTerm ${m} output`);
  const glow=json(`dist/glow/lacuna-${m}.json`);
  eq(glow.document.color,sem['fg.primary'][m],`Glow ${m} foreground`);
  eq(glow.heading.color,sem['syntax.markup-heading'][m],`Glow ${m} heading`);
  eq(glow.link.color,sem['link.default'][m],`Glow ${m} link`);
}
const zed=json('dist/zed/lacuna.json');
eq(zed.$schema,'https://zed.dev/schema/themes/v0.2.0.json','Zed published schema version');
eq(zed.themes.length,2,'Zed family editions');
for(const [i,m] of ['paper','ink'].entries()){
  const z=zed.themes[i];
  eq(z.appearance,m==='paper'?'light':'dark',`Zed ${m} appearance`);
  eq(z.style['editor.background'],sem['bg.canvas'][m],`Zed ${m} canvas`);
  eq(z.style.syntax.keyword.color,sem['syntax.keyword'][m],`Zed ${m} syntax`);
  eq(z.style.players.length,4,`Zed ${m} collaborators`);
}
eq(json('dist/zed/themes/lacuna.json'),zed,'Zed extension theme copy drift');
const vspkg=json('dist/vscode/package.json');
eq(vspkg.contributes.themes.length,2,'VS Code extension contributions');
for(const t of vspkg.contributes.themes)ok(fs.existsSync(path.join(root,'dist/vscode',t.path)),'VS Code extension path missing');
let htmlCount=0;
for(const name of rel('previews/dist').filter(f=>f.endsWith('.html'))){
  htmlCount++;
  const html=read(`previews/dist/${name}`);
  ok(html.startsWith('<!doctype html>'),`no doctype in ${name}`);
  ok(!html.includes('href="aporia.html"')&&!html.includes('href="lacuna.html"'),`stale links in ${name}`);
  ok(!html.includes('[object Object]'),`object string in ${name}`);
  ok(!html.includes('class="m fail"'),`illustrative gallery contrast regression in ${name}`);
  for(const [,href] of html.matchAll(/href="([^"]+)"/g)){
    if(href.startsWith('#') || /^(?:https?:|mailto:|data:)/.test(href)) continue;
    const target=href.split('#')[0].split('?')[0];
    if(target)ok(fs.existsSync(path.join(root,'previews/dist',target)),`broken ${name} -> ${href}`);
  }
}
for (const host of ['helix', 'zed'])
  for (const edition of ['paper', 'ink'])
    for (const lang of ['go', 'rust', 'typescript'])
      for (const kind of ['work', 'specimen'])
        ok(read('previews/dist/index.html').includes(`href="${host}-${edition}-${lang}-${kind}.html"`), `gallery entry ${host}/${edition}/${lang}/${kind}`);
const gallery = read('previews/dist/index.html');
for (const role of ['keyword', 'type', 'string', 'comment', 'number']) {
  ok(gallery.includes(`data-syntax="${role}"`), `gallery sample missing syntax role ${role}`);
}
eq(gallery, read('previews/dist/lacuna-themes.html'), 'legacy gallery entrypoint');
const checkPython = spawnSync('python3',['-c','import tomllib,sys;[tomllib.load(open(f,"rb")) for f in sys.argv[1:]]',
  ...['dist/helix/lacuna-paper.toml','dist/helix/lacuna-ink.toml',
  'dist/alacritty/lacuna-paper.toml','dist/alacritty/lacuna-ink.toml']
  .map(p=>path.join(root,p))],{encoding:'utf8'});
if(checkPython.status===0)checks+=4;
else if(checkPython.error?.code==='ENOENT') console.log('Optional Python TOML parser unavailable; TOML parser test skipped');
else throw new Error(`TOML parsing failed: ${checkPython.stderr}`);
const agentDoc=read('docs/AGENT-STANDARDS.md');
const agentHeads=[...agentDoc.matchAll(/^### (S\d+)\..*$/gm)];
eq(agentHeads.map(m=>m[1]).sort(),['S11','S2','S4','S5','S9'],'agent standards first cut is S2, S4, S5, S9, S11 only');
for(const [i,head] of agentHeads.entries()){
  const seg=agentDoc.slice(head.index, agentHeads[i+1]?.index ?? agentDoc.indexOf('\n## ',head.index));
  ok(/MUST|SHOULD|MAY/.test(head[0]),`${head[1]} missing normative level`);
  for(const field of ['Statement:','Rationale:','Evidence:','Sources:','Verification:'])
    ok(new RegExp(`${field} \\S`).test(seg),`${head[1]} missing ${field}`);
  ok(/E[1-4]/.test(seg),`${head[1]} missing evidence grade`);
}
for(const state of ['idle','briefing','planning','awaiting approval','running','waiting on user','interrupted','blocked','expired','completed with evidence','failed','rolled back'])
  ok(agentDoc.includes(`| ${state} |`),`run state ${state} missing`);
ok(!/#(?:[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b|rgb\(|var\(--/.test(agentDoc),'agent standards stay value-free: no hex, rgb, or token values');
ok(agentDoc.slice(agentDoc.indexOf('## Agent run state model'),agentDoc.indexOf('## Artifact contracts')).includes('colour alone'),'run states distinguishable without colour');
const modesDoc=read('docs/MODES.md');
const modeHeads=[...modesDoc.matchAll(/^### (M\d+)\..*$/gm)];
eq(modeHeads.map(m=>m[1]).sort((a,b)=>+a.slice(1)-+b.slice(1)),Array.from({length:11},(_,i)=>`M${i+1}`),'mode chapter is M1 to M11');
for(const [i,head] of modeHeads.entries()){
  const seg=modesDoc.slice(head.index, modeHeads[i+1]?.index ?? modesDoc.indexOf('\n## ',head.index));
  ok(/MUST|SHOULD|MAY/.test(head[0]),`${head[1]} missing normative level`);
  for(const field of ['Statement:','Rationale:','Evidence:','Sources:','Verification:'])
    ok(new RegExp(`${field} \\S`).test(seg),`${head[1]} missing ${field}`);
  ok(/E[1-4]/.test(seg),`${head[1]} missing evidence grade`);
}
ok(!/#(?:[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b|rgb\(|var\(--/.test(modesDoc),'mode chapter stays value-free: no hex, rgb, or token values');
for(const phrase of ['silent or indirect transitions','approve or destroy in another','instruction alone','in product markup'])
  ok(modesDoc.toLowerCase().includes(phrase),`mode chapter missing prohibition or declaration phrase: ${phrase}`);
const interfaceDoc=read('docs/INTERFACE.md');
const postureStart=interfaceDoc.indexOf('## Posture'),postureEnd=interfaceDoc.indexOf('\nUse an ink primary action');
ok(postureStart>=0&&postureEnd>postureStart,'interface posture section boundaries missing');
const postureSection=interfaceDoc.slice(postureStart,postureEnd);
for(const value of ['Sovereign','Transient','Auxiliary','Daemonic (background)'])
  ok(postureSection.includes(`| ${value} |`),`posture value missing: ${value}`);
for(const phrase of ['transient interruptions','exact target','parameters','reversibility','status visible during the run','summary with evidence at completion','required for a whole interface surface','optional per region','value-free','identity package decides','posture field','never in product markup'])
  ok(postureSection.toLowerCase().includes(phrase),`posture section missing phrase: ${phrase}`);
ok(!/#(?:[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b|rgb\(|var\(--/.test(postureSection),'posture section stays value-free: no hex, rgb, or token values');
ok((modesDoc.match(/\[Interface\]\(INTERFACE\.md\)/g)||[]).length>=2,'mode chapter points at the Interface posture definition');
const buildSrc=read('aporia/build.mjs'),platformsSrc=read('scripts/build-platforms.mjs');
ok(buildSrc.includes("const editions = ['paper', 'ink'];")&&!buildSrc.includes('const modes'),'build defines editions, not modes');
ok(platformsSrc.includes("const editions = ['paper', 'ink'];")&&!platformsSrc.includes('const modes'),'platform build defines editions, not modes');
ok(resolved.contrast.every(pair=>['paper','ink'].includes(pair.edition)&&!('mode' in pair)),'resolved contrast entries use edition key');
ok(read('AGENTS.md').includes('Ink edition')&&!read('AGENTS.md').includes('reading mode'),'presentation choice named edition in AGENTS.md');
ok(read('docs/decisions/008.md').startsWith('# DDR-008 · Digital reading editions'),'DDR-008 title names editions');
ok(read('docs/decisions/013.md').includes('Paper and Ink are editions, not modes'),'DDR-013 records editions, not modes');
const stagesDoc=read('docs/STAGES.md');
for(const stage of ['Research','Plan','Implement','Review','Learn']) ok(stagesDoc.includes(`| ${stage} |`),`stage ${stage} missing`);
const productDoc=read('PRODUCT.md');
for(const field of ['## Users','## Purpose','## Positioning','## Operating context','## Constraints','## Brand commitments','## Principles','## Accessibility']) ok(stagesDoc.includes(field.slice(3))&&productDoc.includes(field),`PRODUCT field missing: ${field}`);
for(const phrase of ['docs/design-decisions/','DESIGN-TBD','hook upserts','scripts/surface-ledger.schema.json','Markdown state list','rendered evidence','Review findings','evidence path','`design` marker']) ok(stagesDoc.includes(phrase),`stages doc missing phrase: ${phrase}`);
ok(!/#(?:[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})\b|rgb\(|var\(--/.test(stagesDoc),'stages doc stays value-free: no hex, rgb, or token values');
for(const stage of ['aporia-research','aporia-plan','aporia-implement','aporia-review','aporia-learn']){
  const skill=read(`packages/agent-skill/skills/${stage}/SKILL.md`);
  ok(skill.startsWith(`---\nname: ${stage}\n`),`stage skill frontmatter: ${stage}`);
  ok(!/Paper|Lacuna|\bfont\b|semantic role|type ramp|TOKENS/.test(skill),`stage skill stays value-free: ${stage}`);
}
ok(!fs.existsSync(path.join(root,'packages/agent-skill/SKILL.md')),'single agent skill replaced by stage skills');
ok(read('docs/decisions/014.md').startsWith('# DDR-014 · Stage model and two-tier design records'),'DDR-014 title');
for(const phrase of ['reading to learn or reading to do versus operating','structured dense work versus a short query','no read, persuade or experience split','until eval data exists']) ok(modesDoc.toLowerCase().includes(phrase),`mode classifier missing phrase: ${phrase}`);
for(const phrase of ['dense structured work versus short query','required for every surface','required for a whole interface surface','optional per region','not applicable to editorial','never in product markup']) ok(stagesDoc.toLowerCase().includes(phrase),`stages brief field missing phrase: ${phrase}`);
const planSkill=read('packages/agent-skill/skills/aporia-plan/SKILL.md').toLowerCase();
ok(planSkill.includes('required for every surface')&&planSkill.includes('optional per region')&&planSkill.includes('never declare them in product markup'),'plan skill brief-field scope missing');
const agentsHead=read('AGENTS.md').split('## Choose a mode')[0].toLowerCase();
ok(agentsHead.includes('dense structured work versus short query')&&agentsHead.includes('record the choice in the surface brief'),'AGENTS step 2 classifier criteria missing');
ok(read('docs/decisions/015.md').startsWith('# DDR-015 · Artifact mode classifier and surface brief fields'),'DDR-015 title');
ok(read('docs/design-decisions/README.md').includes('one record'),'design-decisions record layout missing');
ok(resolved.exemptions.every(entry=>['ink','both'].includes(entry.edition)&&!('mode' in entry)),'resolved exemption entries use edition key');
const rulesDoc=read('aporia/RULES.md');
ok(rulesDoc.includes('either edition')&&rulesDoc.includes('per edition')&&rulesDoc.includes('core editions')&&!rulesDoc.includes('core modes'),'RULES names Paper and Ink editions');
ok(read('site/explore.js').includes("querySelector('#reading-edition')")&&read('site/index.html').includes('id="reading-edition"'),'site reading toggle selector matches edition id');
const designMd=read('DESIGN.md');
ok(designMd.startsWith('---\nversion: alpha\nname: Lacuna\n'),'DESIGN.md frontmatter missing');
ok(designMd.includes('Generated from `aporia/tokens.json` by `npm run build`'),'DESIGN.md generated-source note missing');
const solidHex=(edition,value)=>{
  if(hex.test(value))return value.toUpperCase();
  const match=/^rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*\/\s*([\d.]+)\s*\)$/.exec(value);
  ok(match,`DESIGN.md source ${edition} value not solid: ${value}`);
  const bg=sem['bg.canvas'][edition]; const alpha=Number(match[4]);
  return '#'+[1,2,3].map((i,j)=>Math.round(Number(match[i])*alpha+parseInt(bg.slice(1+2*j,3+2*j),16)*(1-alpha)).toString(16).padStart(2,'0')).join('').toUpperCase();
};
for(const entry of resolved.semantic)for(const m of ['paper','ink']){
  const parts=entry.key.split('.');
  const line=`${' '.repeat(2+2*parts.length)}${JSON.stringify(parts.at(-1))}: ${JSON.stringify(solidHex(m,entry[m]))}`;
  ok(designMd.includes(line),`DESIGN.md missing ${m}.${entry.key} value`);
}
for(const [name,role] of Object.entries(resolved.typography)){
  const fam=canon.font[name==='masthead'||name==='display'?'display':name==='code'?'mono':'body'].$value.join(', ');
  const size=role.size.startsWith('clamp(')?role.size.slice(6).split(',')[0].trim():role.size;
  const start=designMd.indexOf(`\n  ${name}:\n`);
  ok(start>0,`DESIGN.md missing typography ${name}`);
  const block=designMd.slice(start,start+500);
  ok(block.includes(`    fontFamily: ${JSON.stringify(fam)}`),`DESIGN.md typography ${name} fontFamily`);
  ok(block.includes(`    fontSize: ${JSON.stringify(size)}`),`DESIGN.md typography ${name} fontSize`);
  ok(block.includes(`    lineHeight: ${role.leading}`),`DESIGN.md typography ${name} lineHeight`);
  ok(block.includes(`    letterSpacing: ${role.tracking}`),`DESIGN.md typography ${name} letterSpacing`);
  ok(block.includes(`    fontWeight: ${role.weight}`),`DESIGN.md typography ${name} fontWeight`);
}
const designHeads=['## Overview','## Colors','## Typography','## Layout','## Shapes','## Motion & Micro-interaction','## Voice & Content Strategy','## Components',"## Do's and Don'ts"];
const designPos=designHeads.map(h=>designMd.indexOf(`\n${h}\n`));
ok(designPos.every((pos,i)=>pos>0&&(i===0||pos>designPos[i-1])),'DESIGN.md sections missing or out of order');
const detector = await import('./ui-detector.mjs');
eq(detector.RULES.map(r => r.id), ['raw-value', 'icon-button-name', 'zoom-disabled', 'reduced-motion'], 'UI detector seed rules are the minimum generic set');
for (const rule of detector.RULES) ok(rule.source && rule.fix, `UI detector rule ${rule.id} lacks attribution or fix`);
const badUi = [
  '<meta name="viewport" content="width=device-width, user-scalable=no">',
  '<button><svg></svg></button><div style="color:#fff; margin:12px; background:rgb(1,2,3)"></div>',
  '<style>.x{transition:all 1s}</style>',
].join('\n');
const goodUi = [
  '<meta name="viewport" content="width=device-width">',
  '<button aria-label="Close"><svg></svg></button><div style="color:var(--fg); margin:var(--space)"></div>',
  '<style>.x{transition:all 1s} @media (prefers-reduced-motion: reduce){.x{transition:none}}</style>',
].join('\n');
const badFindings = detector.detect(badUi, 'bad.html');
eq([...new Set(badFindings.map(f => f.rule))].sort(), ['icon-button-name', 'raw-value', 'reduced-motion', 'zoom-disabled'], 'UI detector flags all four rules');
eq(detector.detect(goodUi, 'good.html'), [], 'UI detector passes tokenised accessible UI');
ok(badFindings.every(f => f.file === 'bad.html' && f.line >= 1 && f.fix), 'UI detector findings carry file, line, fix');
ok(/^bad\.html:\d+ raw-value: /.test(detector.formatFinding(badFindings.find(f => f.rule === 'raw-value'))), 'UI detector finding format is file:line rule: fix');
const goodLedger = { entries: [{ surface: 'a.html', captured: true, reviewed: false, evidence: 'a.html' }] };
eq(detector.validateLedger(goodLedger), [], 'surface ledger accepts a valid entry');
ok(detector.validateLedger({}).length > 0, 'surface ledger rejects missing entries');
ok(detector.validateLedger({ entries: [{ surface: 'a.html', captured: true, reviewed: false }] }).length > 0, 'surface ledger requires evidence path');
ok(detector.validateLedger({ entries: [{ ...goodLedger.entries[0], surprise: true }] }).length > 0, 'surface ledger rejects unknown fields');
ok(detector.validateLedger({ entries: [{ ...goodLedger.entries[0], captured: 'yes' }] }).length > 0, 'surface ledger rejects wrong field types');
ok(detector.validateLedger({ entries: [{ ...goodLedger.entries[0], findings: 'nope' }] }).length > 0, 'surface ledger rejects non-array findings');
ok(detector.validateLedger({ entries: [{ ...goodLedger.entries[0], findings: [{ bogus: 1 }] }] }).length > 0, 'surface ledger rejects malformed finding items');
ok(detector.validateLedger({ entries: [{ ...goodLedger.entries[0], findings: [{ file: 'a', line: 0, rule: 1, fix: 2 }] }] }).length > 0, 'surface ledger rejects bad finding field types');
ok(detector.validateLedger({ entries: [], surprise: 1 }).length > 0, 'surface ledger rejects unknown top-level fields');
ok(detector.validateLedger({ entries: [null] }).length > 0, 'surface ledger rejects null entries without throwing');
eq(detector.detect('<button><img alt="Close"></button>', 'x.html'), [], 'icon button with img alt text passes');
eq(detector.detect('<button><img alt={"Close"} /></button>', 'x.tsx'), [], 'icon button with JSX expression img alt text passes');
eq(detector.detect("<button><img alt={'Close'} /></button>", 'x.tsx'), [], 'icon button with single-quoted JSX expression img alt text passes');
ok(detector.detect('<button><img alt={" "} /></button>', 'x.tsx').some(f => f.rule === 'icon-button-name'), 'JSX icon button with whitespace-only img alt is flagged');
ok(detector.detect('<button onClick={x}><Plus/></button>', 'x.tsx').some(f => f.rule === 'icon-button-name'), 'JSX icon button without a name is flagged');
ok(detector.detect('<button onClick={() => close()}><Plus/></button>', 'x.tsx').some(f => f.rule === 'icon-button-name'), 'JSX icon button with an arrow-function prop is flagged');
ok(detector.detect('<button onClick={() => close()}><svg></svg></button>', 'x.tsx').some(f => f.rule === 'icon-button-name'), 'JSX svg button with an arrow-function prop is flagged');
eq(detector.detect('<button onClick={() => close()} aria-label="Close"><Plus/></button>', 'x.tsx'), [], 'named JSX button with an arrow-function prop passes');
ok(detector.detect("const s = { color: 'rgb(1, 2, 3)', backgroundColor: \"rgba(0, 0, 0, 0.5)\" };", 'x.tsx').some(f => f.rule === 'raw-value'), 'quoted rgb and rgba in a JS style object are flagged');
eq(detector.detect('.x { color: oklch(0.5 0.2 20); }', 'x.css').filter(f => f.rule === 'raw-value').length, 1, 'space-separated oklch is reported once');
eq(detector.detect('.x { color: rgb(255 0 0 / 0.5); }', 'x.css').filter(f => f.rule === 'raw-value').length, 1, 'space-separated rgb is reported once');
eq(detector.detect('.a {\ncolor: rgb(1, 2, 3);\n}\n', 'x.css').find(f => f.rule === 'raw-value')?.line, 2, 'colour at column 0 reports its own line');
ok(detector.detect('<div style="margin: var(--space) 12px"></div>', 'x.html').some(f => f.rule === 'raw-value'), 'raw px beside a var() reference is flagged');
ok(detector.detect('<div style="color: var(--fg, #fff)"></div>', 'x.html').some(f => f.rule === 'raw-value'), 'raw colour in a var() fallback is flagged');
ok(detector.detect('<div style="color: var(--fg, rgb(1, 2, 3))"></div>', 'x.html').some(f => f.rule === 'raw-value'), 'raw rgb() in a var() fallback is flagged');
ok(detector.detect('<div style="color: var(--fg, hsl(120, 50%, 50%))"></div>', 'x.html').some(f => f.rule === 'raw-value'), 'raw hsl() in a var() fallback is flagged');
ok(detector.detect('<div style="color: var(--fg, var(--other, #fff))"></div>', 'x.html').some(f => f.rule === 'raw-value'), 'raw colour in a nested var() fallback is flagged');
let ledger = { entries: [] };
ledger = detector.upsertEntry(ledger, { surface: 'a.html', captured: false, reviewed: false, evidence: 'a.html', findings: [] });
ledger = detector.upsertEntry(ledger, { surface: 'a.html', captured: true, reviewed: false, evidence: 'a.html', findings: [] });
eq(ledger.entries.length, 1, 'surface ledger upsert dedupes by surface');
eq(ledger.entries[0].captured, true, 'surface ledger upsert updates fields');
eq(detector.upsertEntry({ entries: [null] }, { surface: 'a.html', captured: false, reviewed: false, evidence: 'a.html', findings: [] }).entries.map(e => e.surface), ['a.html'], 'surface ledger upsert drops null entries instead of throwing');
let markedLedger = detector.markEntry({ entries: [] }, 'a.html', 'captured', 'captures/a.png');
eq(markedLedger.entries.length, 1, 'markEntry creates the entry when absent');
eq([markedLedger.entries[0].captured, markedLedger.entries[0].reviewed], [true, false], 'markEntry captured sets only captured');
eq(markedLedger.entries[0].evidence, 'captures/a.png', 'markEntry records the passed evidence path');
markedLedger = detector.markEntry({ ...markedLedger, entries: [{ ...markedLedger.entries[0], findings: [{ file: 'a.html', line: 1, rule: 'raw-value', fix: 'use a token' }] }] }, 'a.html', 'reviewed');
eq([markedLedger.entries[0].captured, markedLedger.entries[0].reviewed], [true, true], 'markEntry reviewed preserves a prior captured mark');
eq(markedLedger.entries[0].evidence, 'captures/a.png', 'markEntry without evidence preserves the recorded evidence path');
eq(markedLedger.entries[0].findings.length, 1, 'markEntry preserves recorded findings');
eq(detector.markEntry({ entries: [] }, 'b.html', 'reviewed').entries[0].evidence, 'b.html', 'markEntry defaults evidence to the surface path');
eq(detector.markEntry({ entries: [null] }, 'a.html', 'captured').entries.map(e => e.surface), ['a.html'], 'markEntry drops null entries instead of throwing');
let markThrew = false;
try { detector.markEntry({ entries: [] }, 'a.html', 'bogus'); } catch { markThrew = true; }
ok(markThrew, 'markEntry throws on an unknown mark');
const dupMarked = detector.markEntry({ entries: [{ surface: 'a.html', captured: false, reviewed: false, evidence: 'e1' }, { surface: 'a.html', captured: false, reviewed: false, evidence: 'e2' }] }, 'a.html', 'captured');
eq(dupMarked.entries.map(e => e.captured), [true, true], 'markEntry marks every duplicate entry for the surface');
const hookRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--hook', 'claude-code'], { input: 'not json', encoding: 'utf8' });
eq(hookRun.status, 0, 'UI detector hook exits 0 on malformed payload');
const os = await import('node:os');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'aporia-detector-'));
try {
  const badPath = path.join(tmpDir, 'bad.html');
  fs.writeFileSync(badPath, badUi);
  const fileRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--files', badPath], { encoding: 'utf8' });
  eq(fileRun.status, 2, 'UI detector CLI exits 2 on findings');
  ok(fileRun.stderr.includes('zoom-disabled'), 'UI detector CLI prints findings to stderr');
  const ledgerPath = path.join(tmpDir, 'surface-ledger.json');
  const claudeRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--hook', 'claude-code', '--ledger', ledgerPath], { input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: badPath } }), encoding: 'utf8' });
  eq(claudeRun.status, 2, 'UI detector Claude Code hook exits 2 on findings');
  const writtenLedger = JSON.parse(fs.readFileSync(ledgerPath, 'utf8'));
  eq(detector.validateLedger(writtenLedger), [], 'hook-written ledger validates against the schema');
  eq(writtenLedger.entries.map(e => e.surface), [badPath], 'hook ledger records the scanned surface');
  const evidenceLedgerPath = path.join(tmpDir, 'evidence-ledger.json');
  fs.writeFileSync(evidenceLedgerPath, JSON.stringify({ entries: [{ surface: badPath, captured: true, reviewed: true, evidence: 'captures/panel-desktop.png', findings: [] }] }));
  spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--hook', 'claude-code', '--ledger', evidenceLedgerPath], { input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: badPath } }), encoding: 'utf8' });
  const evidenceLedger = JSON.parse(fs.readFileSync(evidenceLedgerPath, 'utf8'));
  eq(evidenceLedger.entries[0].evidence, 'captures/panel-desktop.png', 'hook re-edit preserves recorded ledger evidence path');
  eq([evidenceLedger.entries[0].captured, evidenceLedger.entries[0].reviewed], [true, true], 'hook re-edit preserves captured and reviewed marks');
  const plainPath = path.join(tmpDir, 'README.md');
  fs.writeFileSync(plainPath, '# not UI\n');
  const nonUiLedgerPath = path.join(tmpDir, 'non-ui-ledger.json');
  const nonUiRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--hook', 'claude-code', '--ledger', nonUiLedgerPath], { input: JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: plainPath } }), encoding: 'utf8' });
  eq(nonUiRun.status, 0, 'hook exits 0 on a non-UI edit');
  eq(fs.existsSync(nonUiLedgerPath), false, 'hook does not create a ledger on a non-UI edit');
  for (const corrupt of ['null', '{"entries":[null]}', '{bad']) {
    const corruptLedgerPath = path.join(tmpDir, 'corrupt-ledger.json');
    fs.writeFileSync(corruptLedgerPath, corrupt);
    const corruptRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--files', badPath, '--ledger', corruptLedgerPath], { encoding: 'utf8' });
    eq(corruptRun.status, 2, 'corrupt ledger does not change the CLI exit code on findings');
    const corruptLedger = JSON.parse(fs.readFileSync(corruptLedgerPath, 'utf8'));
    eq(detector.validateLedger(corruptLedger), [], 'corrupt ledger is normalised and validates after a scan');
    eq(corruptLedger.entries.map(e => e.surface), [badPath], 'corrupt ledger records the scanned surface');
  }
  const markLedgerPath = path.join(tmpDir, 'nested', 'marked-ledger.json');
  const markRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', markLedgerPath, '--surface', badPath, '--evidence', 'captures/panel-desktop.png'], { encoding: 'utf8' });
  eq(markRun.status, 0, '--mark captured exits 0 and creates the ledger');
  const markLedger = JSON.parse(fs.readFileSync(markLedgerPath, 'utf8'));
  eq(detector.validateLedger(markLedger), [], '--mark written ledger validates');
  eq(markLedger.entries.map(e => e.surface), [badPath], '--mark records the surface');
  eq([markLedger.entries[0].captured, markLedger.entries[0].reviewed], [true, false], '--mark captured sets only captured');
  eq(markLedger.entries[0].evidence, 'captures/panel-desktop.png', '--mark records the evidence path');
  const reviewMarkRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'reviewed', '--ledger', markLedgerPath, '--surface', badPath], { encoding: 'utf8' });
  eq(reviewMarkRun.status, 0, '--mark reviewed exits 0');
  const reviewedLedger = JSON.parse(fs.readFileSync(markLedgerPath, 'utf8'));
  eq([reviewedLedger.entries[0].captured, reviewedLedger.entries[0].reviewed], [true, true], '--mark reviewed preserves captured');
  eq(reviewedLedger.entries[0].evidence, 'captures/panel-desktop.png', '--mark without evidence preserves the recorded evidence path');
  const beforeBadMarks = fs.readFileSync(markLedgerPath, 'utf8');
  const badMarkRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'bogus', '--ledger', markLedgerPath, '--surface', badPath], { encoding: 'utf8' });
  ok(badMarkRun.status !== 0, '--mark rejects an unknown mark');
  const noSurfaceRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', markLedgerPath], { encoding: 'utf8' });
  ok(noSurfaceRun.status !== 0, '--mark requires --surface');
  const noLedgerRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--surface', badPath], { encoding: 'utf8' });
  ok(noLedgerRun.status !== 0, '--mark requires --ledger');
  eq(fs.readFileSync(markLedgerPath, 'utf8'), beforeBadMarks, 'rejected --mark leaves the ledger unchanged');
  const corruptMarkPath = path.join(tmpDir, 'corrupt-mark.json');
  fs.writeFileSync(corruptMarkPath, '{bad');
  const corruptMarkRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', corruptMarkPath, '--surface', badPath], { encoding: 'utf8' });
  eq(corruptMarkRun.status, 0, '--mark exits 0 on a corrupt ledger');
  eq(detector.validateLedger(JSON.parse(fs.readFileSync(corruptMarkPath, 'utf8'))), [], '--mark normalises a corrupt ledger');
  const flagAsValueRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', '--surface', badPath], { encoding: 'utf8', cwd: tmpDir });
  ok(flagAsValueRun.status !== 0, '--mark rejects a flag consumed as the --ledger value');
  ok(!fs.existsSync(path.join(tmpDir, '--surface')), '--mark with a flag as value writes no file');
  const emptyEvidenceRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', markLedgerPath, '--surface', badPath, '--evidence', ''], { encoding: 'utf8' });
  eq(emptyEvidenceRun.status, 0, '--mark with empty --evidence exits 0');
  eq(JSON.parse(fs.readFileSync(markLedgerPath, 'utf8')).entries[0].evidence, 'captures/panel-desktop.png', '--mark with empty --evidence preserves the recorded path');
  const beforeValueless = fs.readFileSync(markLedgerPath, 'utf8');
  const valuelessRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'reviewed', '--ledger', markLedgerPath, '--surface', badPath, '--evidence'], { encoding: 'utf8' });
  ok(valuelessRun.status !== 0, '--mark rejects a valueless --evidence');
  const flagEvidenceRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'reviewed', '--evidence', '--ledger', markLedgerPath, '--surface', badPath], { encoding: 'utf8' });
  ok(flagEvidenceRun.status !== 0, '--mark rejects --evidence followed by a flag');
  eq(fs.readFileSync(markLedgerPath, 'utf8'), beforeValueless, 'rejected --evidence leaves the ledger unchanged');
  const nonBooleanPath = path.join(tmpDir, 'nonboolean-mark.json');
  const nonBooleanText = JSON.stringify({ entries: [{ surface: 'a.html', captured: 'yes', reviewed: false, evidence: 'e.png' }] });
  fs.writeFileSync(nonBooleanPath, nonBooleanText);
  const nonBooleanRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'reviewed', '--ledger', nonBooleanPath, '--surface', 'a.html'], { encoding: 'utf8' });
  ok(nonBooleanRun.status !== 0, '--mark refuses an entry whose other flag is not boolean');
  eq(fs.readFileSync(nonBooleanPath, 'utf8'), nonBooleanText, '--mark non-boolean failure leaves the ledger unchanged');
  const invalidLedgerPath = path.join(tmpDir, 'invalid-mark.json');
  const invalidLedgerText = JSON.stringify({ entries: [{ surface: 'a.html', captured: false, reviewed: false, evidence: 'e.png', bogus: 1 }] });
  fs.writeFileSync(invalidLedgerPath, invalidLedgerText);
  const invalidMarkRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', invalidLedgerPath, '--surface', 'a.html'], { encoding: 'utf8' });
  ok(invalidMarkRun.status !== 0, '--mark refuses a ledger that fails validation');
  eq(fs.readFileSync(invalidLedgerPath, 'utf8'), invalidLedgerText, '--mark validation failure leaves the ledger unchanged');
  ok(!fs.existsSync(invalidLedgerPath + '.lock'), '--mark validation failure releases the ledger lock');
  const runAsync = (args) => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), ...args]);
    child.on('error', reject);
    child.on('close', (status) => resolve(status));
  });
  const parallelMarkLedgerPath = path.join(tmpDir, 'parallel-mark.json');
  const parallelMarkSurfaces = Array.from({ length: 16 }, (_, i) => `surface-${i}.html`);
  const parallelMarkRuns = await Promise.all(parallelMarkSurfaces.map(surface => runAsync(['--mark', 'captured', '--ledger', parallelMarkLedgerPath, '--surface', surface])));
  eq(parallelMarkRuns, Array(16).fill(0), 'parallel --mark processes all exit 0');
  const parallelMarkLedger = JSON.parse(fs.readFileSync(parallelMarkLedgerPath, 'utf8'));
  eq(detector.validateLedger(parallelMarkLedger), [], 'parallel --mark ledger validates');
  eq(parallelMarkLedger.entries.map(e => e.surface).sort(), [...parallelMarkSurfaces].sort(), 'parallel --mark records every surface');
  ok(!fs.existsSync(parallelMarkLedgerPath + '.lock'), 'parallel --mark leaves no ledger lock');
  const parallelHookLedgerPath = path.join(tmpDir, 'parallel-hook.json');
  const parallelHookFiles = Array.from({ length: 8 }, (_, i) => path.join(tmpDir, `parallel-bad-${i}.html`));
  for (const file of parallelHookFiles) fs.writeFileSync(file, badUi);
  const parallelHookRuns = await Promise.all(parallelHookFiles.map(file => runAsync(['--files', file, '--ledger', parallelHookLedgerPath])));
  eq(parallelHookRuns, Array(8).fill(2), 'parallel hook processes all exit 2 on findings');
  const parallelHookLedger = JSON.parse(fs.readFileSync(parallelHookLedgerPath, 'utf8'));
  eq(detector.validateLedger(parallelHookLedger), [], 'parallel hook ledger validates');
  eq(parallelHookLedger.entries.map(e => e.surface).sort(), [...parallelHookFiles].sort(), 'parallel hook records every surface');
  ok(!fs.existsSync(parallelHookLedgerPath + '.lock'), 'parallel hook leaves no ledger lock');
  const staleLedgerPath = path.join(tmpDir, 'stale-ledger.json');
  const staleLockPath = staleLedgerPath + '.lock';
  fs.writeFileSync(staleLockPath, 'stale\n');
  const staleTime = new Date(Date.now() - 60000);
  fs.utimesSync(staleLockPath, staleTime, staleTime);
  const staleRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', staleLedgerPath, '--surface', badPath], { encoding: 'utf8' });
  eq(staleRun.status, 0, '--mark reclaims a stale ledger lock');
  eq(JSON.parse(fs.readFileSync(staleLedgerPath, 'utf8')).entries.map(e => e.surface), [badPath], '--mark on a stale lock records the entry');
  ok(!fs.existsSync(staleLockPath), '--mark on a stale lock leaves no lock file');
  const deadPid = spawnSync(process.execPath, ['-e', '']).pid;
  const deadLedgerPath = path.join(tmpDir, 'dead-pid-ledger.json');
  const deadLockPath = deadLedgerPath + '.lock';
  fs.writeFileSync(deadLockPath, `${deadPid}\n`);
  fs.utimesSync(deadLockPath, staleTime, staleTime);
  const deadRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', deadLedgerPath, '--surface', badPath], { encoding: 'utf8' });
  eq(deadRun.status, 0, '--mark reclaims a dead pid lock');
  eq(JSON.parse(fs.readFileSync(deadLedgerPath, 'utf8')).entries.map(e => e.surface), [badPath], '--mark on a dead pid lock records the entry');
  ok(!fs.existsSync(deadLockPath), '--mark on a dead pid lock leaves no lock file');
  const sleeper = spawn(process.execPath, ['-e', 'setTimeout(() => {}, 60000)']);
  try {
    const liveLedgerPath = path.join(tmpDir, 'live-holder-ledger.json');
    const liveLockPath = liveLedgerPath + '.lock';
    fs.writeFileSync(liveLockPath, `${sleeper.pid}\n`);
    fs.utimesSync(liveLockPath, staleTime, staleTime);
    const liveRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', liveLedgerPath, '--surface', badPath], { encoding: 'utf8' });
    eq(liveRun.status, 2, '--mark does not steal a live holder lock');
    ok(liveRun.stderr.includes('cannot lock'), '--mark on a live holder lock reports cannot lock');
    eq(fs.existsSync(liveLedgerPath), false, '--mark on a live holder lock writes no ledger');
    ok(fs.existsSync(liveLockPath), '--mark on a live holder lock leaves the lock in place');
    const ownPidLockPath = path.join(tmpDir, 'own-pid.lock');
    fs.writeFileSync(ownPidLockPath, `${process.pid}\n`);
    fs.utimesSync(ownPidLockPath, staleTime, staleTime);
    eq(detector.lockIsStale(ownPidLockPath, fs.statSync(ownPidLockPath)), true, 'aged lock holding the current pid is stale');
    eq(detector.lockIsStale(liveLockPath, fs.statSync(liveLockPath)), false, 'aged lock holding a live foreign pid is not stale');
  } finally { sleeper.kill(); }
  const danglingLedgerPath = path.join(tmpDir, 'dangling-ledger.json');
  fs.symlinkSync(path.join(tmpDir, 'missing-target'), danglingLedgerPath + '.lock');
  const danglingRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', danglingLedgerPath, '--surface', badPath], { encoding: 'utf8', timeout: 20000 });
  eq(danglingRun.status, 0, '--mark reclaims a dangling symlink lock once it ages out');
  eq(JSON.parse(fs.readFileSync(danglingLedgerPath, 'utf8')).entries.map(e => e.surface), [badPath], '--mark on an aged-out dangling symlink records the entry');
  eq(fs.readdirSync(tmpDir).filter(name => name.startsWith('dangling-ledger.json.lock')), [], '--mark on an aged-out dangling symlink leaves no lock file');
  const agedDanglingLedgerPath = path.join(tmpDir, 'aged-dangling-ledger.json');
  fs.symlinkSync(path.join(tmpDir, 'missing-aged-target'), agedDanglingLedgerPath + '.lock');
  fs.lutimesSync(agedDanglingLedgerPath + '.lock', staleTime, staleTime);
  const agedDanglingRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--mark', 'captured', '--ledger', agedDanglingLedgerPath, '--surface', badPath], { encoding: 'utf8', timeout: 20000 });
  eq(agedDanglingRun.status, 0, '--mark reclaims an aged dangling symlink lock');
  eq(JSON.parse(fs.readFileSync(agedDanglingLedgerPath, 'utf8')).entries.map(e => e.surface), [badPath], '--mark on an aged dangling symlink records the entry');
  eq(fs.readdirSync(tmpDir).filter(name => name.startsWith('aged-dangling-ledger.json.lock')), [], '--mark on an aged dangling symlink leaves no lock file');
  const mixedLedgerPath = path.join(tmpDir, 'mixed-ledger.json');
  const mixedMarkSurfaces = Array.from({ length: 6 }, (_, i) => `mixed-mark-${i}.html`);
  const mixedHookFiles = Array.from({ length: 6 }, (_, i) => path.join(tmpDir, `mixed-bad-${i}.html`));
  for (const file of mixedHookFiles) fs.writeFileSync(file, badUi);
  const mixedRuns = await Promise.all([
    ...mixedMarkSurfaces.map(surface => runAsync(['--mark', 'captured', '--ledger', mixedLedgerPath, '--surface', surface])),
    ...mixedHookFiles.map(file => runAsync(['--files', file, '--ledger', mixedLedgerPath])),
  ]);
  eq(mixedRuns.slice(0, 6), Array(6).fill(0), 'mixed parallel --mark processes all exit 0');
  eq(mixedRuns.slice(6), Array(6).fill(2), 'mixed parallel hook processes all exit 2 on findings');
  const mixedLedger = JSON.parse(fs.readFileSync(mixedLedgerPath, 'utf8'));
  eq(detector.validateLedger(mixedLedger), [], 'mixed parallel ledger validates');
  eq(mixedLedger.entries.map(e => e.surface).sort(), [...mixedMarkSurfaces, ...mixedHookFiles].sort(), 'mixed parallel records mark and hook surfaces');
  ok(!fs.existsSync(mixedLedgerPath + '.lock'), 'mixed parallel leaves no ledger lock');
  const codexRun = spawnSync(process.execPath, [path.join(root, 'scripts/ui-detector.mjs'), '--hook', 'codex'], { input: JSON.stringify({ tool_name: 'apply_patch', tool_input: { command: `*** Begin Patch\n*** Update File: ${badPath}\n*** End Patch` } }), encoding: 'utf8' });
  eq(codexRun.status, 2, 'UI detector Codex hook exits 2 on patch findings');
  ok(codexRun.stderr.includes('zoom-disabled'), 'Codex hook scans the patched file on disk');
} finally { fs.rmSync(tmpDir, { recursive: true, force: true }); }
const smokeRun = spawnSync(process.execPath, [path.join(root, 'adapters/opencode/smoke.mjs')], { cwd: root, encoding: 'utf8' });
eq(smokeRun.status, 0, 'OpenCode adapter smoke harness passes in the gate');
ok((smokeRun.stdout + smokeRun.stderr).includes('SMOKE_OK'), 'OpenCode smoke harness reports handler success');
const claudeAdapter = read('adapters/claude-code/aporia-ui-detector.json');
ok(claudeAdapter.includes('PostToolUse') && claudeAdapter.includes('--hook claude-code') && claudeAdapter.includes('--ledger surface-ledger.json'), 'Claude Code adapter wires detector hook with ledger');
const codexAdapter = read('adapters/codex/aporia-ui-detector.json');
ok(codexAdapter.includes('PostToolUse') && codexAdapter.includes('--hook codex') && codexAdapter.includes('--ledger surface-ledger.json'), 'Codex adapter wires detector hook with ledger');
const opencodeAdapter = read('adapters/opencode/aporia-ui-detector.ts');
ok(opencodeAdapter.includes('execute.after') && opencodeAdapter.includes('scripts/ui-detector.mjs'), 'OpenCode adapter registers execute.after on the detector');
ok(opencodeAdapter.includes('"node"') && !opencodeAdapter.includes('process.execPath'), 'OpenCode adapter spawns node directly instead of the OpenCode binary');
ok(opencodeAdapter.includes('WRITE_TOOLS'), 'OpenCode adapter ignores non-write tools');
ok(read('adapters/README.md').includes('excluded until devalued'), 'adapters README states style-bound exclusion');
ok(read('adapters/README.md').includes('Vercel web-interface-guidelines (MIT)'), 'adapters README cites Vercel attribution');
ok(read('docs/decisions/016.md').startsWith('# DDR-016 · Deterministic UI detector and surface ledger'), 'DDR-016 title');
ok(read('docs/decisions/016.md').includes('Resolution (2026-12-13): marking landed'), 'DDR-016 records --mark resolution');
ok(!stagesDoc.includes("stays the review gate's"), 'stages doc marking follow-up resolved');
ok(read('packages/agent-skill/skills/aporia-implement/SKILL.md').includes('--mark captured'), 'implement skill marks captured');
ok(read('packages/agent-skill/skills/aporia-review/SKILL.md').includes('--mark reviewed'), 'review skill marks reviewed');
ok(read('packages/agent-skill/skills/aporia-implement/SKILL.md').includes('--evidence <path>'), 'implement skill passes the evidence path to --mark');
ok(read('packages/agent-skill/skills/aporia-review/SKILL.md').includes('--evidence <path>'), 'review skill passes the evidence path to --mark');
ok(read('packages/agent-skill/skills/aporia-implement/SKILL.md').includes('--surface <surface>'), 'implement skill passes the recorded surface path to --mark');
ok(read('packages/agent-skill/skills/aporia-review/SKILL.md').includes('--surface <surface>'), 'review skill passes the recorded surface path to --mark');
ok(!read('packages/agent-skill/skills/aporia-implement/SKILL.md').includes('--surface <state>'), 'implement skill does not pass a state name as the surface');
ok(!read('packages/agent-skill/skills/aporia-review/SKILL.md').includes('--surface <state>'), 'review skill does not pass a state name as the surface');
ok(read('scripts/package-skill.mjs').includes("cpSync('adapters'"), 'package-skill ships adapters');
ok(read('scripts/package-skill.mjs').includes("cpSync('scripts/ui-detector.mjs'"), 'package-skill ships the detector');
ok(read('scripts/package-skill.mjs').includes("cpSync('scripts/surface-ledger.schema.json'"), 'package-skill ships the ledger schema');
console.log(`aporia: ${checks} structural assertions passed; ${htmlCount} standalone HTML pages verified`);
console.log(`aporia: ${contrast.size} WCAG pairs passed`);
