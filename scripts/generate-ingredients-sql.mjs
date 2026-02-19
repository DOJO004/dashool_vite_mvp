import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sourcePath = path.join(root, 'public', 'notion-data.json');

const raw = fs.readFileSync(sourcePath, 'utf8');
const cocktails = JSON.parse(raw);

const set = new Set();

for (const cocktail of cocktails) {
  const ingredients = Array.isArray(cocktail.ingredients)
    ? cocktail.ingredients
    : [];

  for (const ingredient of ingredients) {
    const name = String(ingredient?.name || '').trim();
    if (!name) continue;
    set.add(name);
  }
}

const values = Array.from(set)
  .sort((a, b) => a.localeCompare(b))
  .map((name) => `('${name.replace(/'/g, "''")}')`)
  .join(',\n');

const sql = `insert into public.ingredients (name) values\n${values}\non conflict (name) do nothing;`;

console.log(sql);
