import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';

const cocktailsPath = path.resolve(
  process.cwd(),
  process.env.NOTION_COCKTAILS_JSON_PATH || 'public/notion-cocktails.json',
);
const outputPath = path.resolve(
  process.cwd(),
  process.env.NOTION_INGREDIENTS_JSON_PATH || 'public/notion-ingredients.json',
);

function normalizeName(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function toNullableString(value) {
  if (value === null || value === undefined) return null;
  const text = String(value).trim();
  return text || null;
}

async function main() {
  const raw = await readFile(cocktailsPath, 'utf8');
  const cocktails = JSON.parse(raw);

  if (!Array.isArray(cocktails)) {
    throw new Error(`${cocktailsPath} does not contain an array.`);
  }

  const deduped = new Map();

  for (const cocktail of cocktails) {
    const ingredients = Array.isArray(cocktail?.ingredients)
      ? cocktail.ingredients
      : [];

    for (const ingredient of ingredients) {
      const name = toNullableString(ingredient?.name);
      if (!name) continue;

      const type = toNullableString(ingredient?.type);
      const key = normalizeName(name);
      const existing = deduped.get(key);

      if (!existing) {
        deduped.set(key, { name, type });
        continue;
      }

      if (!existing.type && type) {
        deduped.set(key, { name: existing.name, type });
      }
    }
  }

  const output = Array.from(deduped.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(output, null, 2), 'utf8');

  console.error(
    `Exported ${output.length} unique ingredients from ${cocktailsPath} to ${outputPath}.`,
  );
}

main().catch((error) => {
  console.error('Unexpected error:', error);
  process.exit(1);
});
