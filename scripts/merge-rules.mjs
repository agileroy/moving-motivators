// Fusionne des fichiers de règles Realtime Database qui partagent un même projet Firebase.
// Les règles d'une base sont publiées d'un seul bloc : publier celles d'un outil seul effacerait
// celles des autres. Chaque outil garde sa branche dans son dépôt ; on les réunit avant de publier.
//
// Usage : node scripts/merge-rules.mjs <règles de cet outil> <règles d'un autre outil>… > fusion.json
// Le premier fichier fait foi pour ses propres branches.

import { readFileSync } from 'node:fs';

/** Réunit les branches de plusieurs fichiers de règles ; la racine reste fermée. */
export function mergeRules(files) {
  const rules = { '.read': false, '.write': false };
  const owner = {};
  files.forEach((file, index) => {
    const r = file?.rules;
    if (!r || typeof r !== 'object') throw new Error(`fichier ${index + 1} : pas de clé "rules"`);
    if (r['.read'] !== false || r['.write'] !== false) throw new Error(`fichier ${index + 1} : la racine doit rester fermée`);
    for (const [branch, value] of Object.entries(r)) {
      if (branch.startsWith('.')) continue;
      if (branch in rules) {
        // Le premier fichier (cet outil) fait foi ; une copie de sa branche ailleurs est ignorée.
        if (owner[branch] === 0) continue;
        throw new Error(`branche ${branch} présente dans deux fichiers`);
      }
      rules[branch] = value;
      owner[branch] = index;
    }
  });
  return { rules };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const paths = process.argv.slice(2);
  if (paths.length < 1) {
    console.error('Usage : node scripts/merge-rules.mjs <règles> [<autres règles>…]');
    process.exit(2);
  }
  const merged = mergeRules(paths.map((p) => JSON.parse(readFileSync(p, 'utf8'))));
  process.stdout.write(`${JSON.stringify(merged, null, 2)}\n`);
}
