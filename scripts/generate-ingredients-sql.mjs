import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sourcePath = path.join(root, 'public', 'notion-data.json');

const raw = fs.readFileSync(sourcePath, 'utf8');
const cocktails = JSON.parse(raw);

const ingredientMap = new Map();

for (const cocktail of cocktails) {
  const ingredients = Array.isArray(cocktail.ingredients)
    ? cocktail.ingredients
    : [];

  for (const ingredient of ingredients) {
    const name = String(ingredient?.name || '').trim();
    if (!name) continue;

    const nameZhtwRaw = ingredient?.name_zhtw;
    const nameZhtw = typeof nameZhtwRaw === 'string' ? nameZhtwRaw.trim() : '';

    const existing = ingredientMap.get(name);
    if (!existing) {
      ingredientMap.set(name, {
        name,
        nameZhtw: nameZhtw || null,
      });
      continue;
    }

    if (!existing.nameZhtw && nameZhtw) {
      ingredientMap.set(name, {
        name,
        nameZhtw,
      });
    }
  }
}

const values = Array.from(ingredientMap.values())
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((item) => {
    const escapedName = item.name.replace(/'/g, "''");
    const escapedNameZhtw = item.nameZhtw?.replace(/'/g, "''") || null;
    const nameZhtwSql = escapedNameZhtw ? `'${escapedNameZhtw}'` : 'null';
    return `('${escapedName}', ${nameZhtwSql})`;
  })
  .join(',\n');

const sql = `insert into public.ingredients (name, name_zhtw) values\n${values}\non conflict (name) do update set name_zhtw = coalesce(excluded.name_zhtw, public.ingredients.name_zhtw);`;

console.log(sql);
