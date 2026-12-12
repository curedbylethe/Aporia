import { cpSync, mkdirSync, readdirSync } from 'node:fs';

const target = 'packages/agent-skill/dist/aporia-design';
mkdirSync(target, { recursive: true });
const files = {
  'DESIGN.md': 'DESIGN.md',
  'aporia/RULES.md': 'RULES.md',
  'dist/web/aporia.css': 'TOKENS.css',
  'LICENSE': 'LICENSE',
  'NOTICE': 'NOTICE',
  'CHANGELOG.md': 'CHANGELOG.md',
};
for (const [source, name] of Object.entries(files)) cpSync(source, `${target}/${name}`);
for (const stage of ['aporia-research', 'aporia-plan', 'aporia-implement', 'aporia-review', 'aporia-learn']) {
  mkdirSync(`${target}/skills/${stage}`, { recursive: true });
  cpSync(`packages/agent-skill/skills/${stage}/SKILL.md`, `${target}/skills/${stage}/SKILL.md`);
}
mkdirSync(`${target}/docs`, { recursive: true });
for (const name of readdirSync('docs').filter(name => name.endsWith('.md'))) {
  cpSync(`docs/${name}`, `${target}/docs/${name}`);
}
cpSync('docs/decisions', `${target}/docs/decisions`, { recursive: true });
cpSync('docs/design-decisions', `${target}/docs/design-decisions`, { recursive: true });
cpSync('references', `${target}/references`, { recursive: true });
cpSync('site/aporia.css', `${target}/site/aporia.css`);
cpSync('site/index.html', `${target}/site/index.html`);
cpSync('site/explore.js', `${target}/site/explore.js`);
cpSync('dist/web', `${target}/dist/web`, { recursive: true });
cpSync('assets/fonts', `${target}/assets/fonts`, { recursive: true });
cpSync('AGENTS.md', `${target}/AGENTS.md`);
cpSync('aporia/RULES.md', `${target}/aporia/RULES.md`);
cpSync('aporia/tokens.json', `${target}/aporia/tokens.json`);
mkdirSync(`${target}/scripts`, { recursive: true });
cpSync('scripts/ui-detector.mjs', `${target}/scripts/ui-detector.mjs`);
cpSync('scripts/surface-ledger.schema.json', `${target}/scripts/surface-ledger.schema.json`);
cpSync('adapters', `${target}/adapters`, { recursive: true });
console.log(`Packaged ${target}`);
