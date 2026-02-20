import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const sourcePath = path.join(root, 'public', 'notion-ingredients.json');

const raw = fs.readFileSync(sourcePath, 'utf8');
const ingredientRows = JSON.parse(raw);

const ingredientMap = new Map();

for (const row of Array.isArray(ingredientRows) ? ingredientRows : []) {
  const name = String(row?.name || '').trim();
  if (!name) continue;

  const typeRaw = row?.type;
  const ingredientType = typeof typeRaw === 'string' ? typeRaw.trim() : '';

  const existing = ingredientMap.get(name);
  if (!existing) {
    ingredientMap.set(name, {
      name,
      type: ingredientType || null,
    });
    continue;
  }

  if (!existing.type && ingredientType) {
    existing.type = ingredientType;
  }
}

const values = Array.from(ingredientMap.values())
  .sort((a, b) => a.name.localeCompare(b.name))
  .map((item) => {
    const escapedName = item.name.replace(/'/g, "''");
    const escapedType = item.type?.replace(/'/g, "''") || null;
    const typeSql = escapedType ? `'${escapedType}'` : 'null';
    return `('${escapedName}', ${typeSql})`;
  })
  .join(',\n');

if (!values) {
  console.error('No ingredients found in public/notion-ingredients.json');
  process.exit(1);
}

const sql = `insert into public.ingredients (name, type) values\n${values}\non conflict (name) do update set type = coalesce(excluded.type, public.ingredients.type);`;

console.log(sql);
