import 'dotenv/config';
import { Client, APIErrorCode, isNotionClientError } from '@notionhq/client';
import { access, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const token = process.env.NOTION_TOKEN;
const databaseId = process.env.NOTION_DATA_SOURCE_ID;
const cocktailsTable = process.env.NOTION_COCKTAILS_TABLE;
const ingredientsTable = process.env.NOTION_COCKTAIL_INGREDIENTS_TABLE;
const ingredientsRelationField = process.env.NOTION_INGREDIENTS_RELATION_FIELD;
const ingredientCocktailNameField =
  process.env.NOTION_INGREDIENT_COCKTAIL_NAME_FIELD;
const pageSize = Number(process.env.NOTION_PAGE_SIZE || 10);
const localizeImages = process.env.NOTION_LOCALIZE_IMAGES !== 'false';
const imageFetchTimeoutMs = Number(
  process.env.NOTION_IMAGE_FETCH_TIMEOUT_MS || 20000,
);
const imageFetchRetries = Math.max(
  1,
  Number(process.env.NOTION_IMAGE_FETCH_RETRIES || 3),
);
const imageFetchRetryBaseDelayMs = Number(
  process.env.NOTION_IMAGE_FETCH_RETRY_BASE_MS || 600,
);
const imageOutputDir = path.resolve(
  process.cwd(),
  'public/notion-images/cocktails',
);
const cocktailsOutputPath = path.resolve(
  process.cwd(),
  process.env.NOTION_COCKTAILS_JSON_PATH || 'public/notion-cocktails.json',
);

if (!token) {
  console.error('Missing NOTION_TOKEN in .env');
  process.exit(1);
}

if (!databaseId) {
  console.error('Missing NOTION_DATA_SOURCE_ID in .env');
  process.exit(1);
}

if (!cocktailsTable) {
  console.error('Missing NOTION_COCKTAILS_TABLE in .env');
  process.exit(1);
}

if (!ingredientsTable) {
  console.error(
    'Missing NOTION_INGREDIENTS_TABLE in .env (or NOTION_COCKTAIL_INGREDIENTS_TABLE).',
  );
  process.exit(1);
}

const notion = new Client({
  auth: token,
  notionVersion: '2025-09-03',
});

function toPlainText(items = []) {
  return items
    .map((item) => item.plain_text || '')
    .join('')
    .trim();
}

function mapFormulaValue(formula) {
  if (!formula) return null;

  switch (formula.type) {
    case 'string':
      return formula.string;
    case 'number':
      return formula.number;
    case 'boolean':
      return formula.boolean;
    case 'date':
      return formula.date ? formula.date.start : null;
    default:
      return null;
  }
}

function mapRollupValue(rollup) {
  if (!rollup) return null;

  switch (rollup.type) {
    case 'number':
      return rollup.number;
    case 'date':
      return rollup.date ? rollup.date.start : null;
    case 'array':
      return rollup.array.map((item) => {
        if (item.type === 'title') return toPlainText(item.title);
        if (item.type === 'rich_text') return toPlainText(item.rich_text);
        if (item.type === 'number') return item.number;
        if (item.type === 'checkbox') return item.checkbox;
        if (item.type === 'date') return item.date ? item.date.start : null;
        if (item.type === 'select') return item.select?.name || null;
        if (item.type === 'status') return item.status?.name || null;
        return null;
      });
    default:
      return null;
  }
}

function mapPropertyValue(property) {
  switch (property.type) {
    case 'title':
      return toPlainText(property.title);
    case 'rich_text':
      return toPlainText(property.rich_text);
    case 'number':
      return property.number;
    case 'checkbox':
      return property.checkbox;
    case 'select':
      return property.select?.name || null;
    case 'status':
      return property.status?.name || null;
    case 'multi_select':
      return property.multi_select.map((item) => item.name);
    case 'date':
      return property.date
        ? {
            start: property.date.start,
            end: property.date.end,
            time_zone: property.date.time_zone,
          }
        : null;
    case 'email':
      return property.email;
    case 'phone_number':
      return property.phone_number;
    case 'url':
      return property.url;
    case 'files':
      return property.files.map((file) => ({
        name: file.name,
        type: file.type,
        url: file.type === 'file' ? file.file.url : file.external.url,
      }));
    case 'relation':
      return property.relation.map((item) => item.id);
    case 'people':
      return property.people.map((person) => ({
        id: person.id,
        name: person.name || null,
        type: person.type,
      }));
    case 'formula':
      return mapFormulaValue(property.formula);
    case 'rollup':
      return mapRollupValue(property.rollup);
    case 'created_time':
      return property.created_time;
    case 'last_edited_time':
      return property.last_edited_time;
    case 'created_by':
      return property.created_by?.id || null;
    case 'last_edited_by':
      return property.last_edited_by?.id || null;
    case 'unique_id':
      return property.unique_id
        ? {
            number: property.unique_id.number,
            prefix: property.unique_id.prefix,
          }
        : null;
    default:
      return null;
  }
}

function mapNotionPage(page) {
  const clean = {
    id: page.id,
    url: page.url,
    created_time: page.created_time,
    last_edited_time: page.last_edited_time,
    properties: {},
  };

  for (const [propertyName, propertyValue] of Object.entries(
    page.properties || {},
  )) {
    clean.properties[propertyName] = mapPropertyValue(propertyValue);
  }

  return clean;
}

async function queryAllPages(dataSourceId) {
  const pages = [];
  let hasMore = true;
  let startCursor = undefined;

  while (hasMore) {
    const response = await notion.dataSources.query({
      data_source_id: dataSourceId,
      page_size: pageSize,
      start_cursor: startCursor,
    });

    pages.push(...response.results.filter((item) => item.object === 'page'));
    hasMore = response.has_more;
    startCursor = response.next_cursor || undefined;
  }

  return pages;
}

function normalizeName(name) {
  return String(name || '')
    .trim()
    .toLowerCase();
}

function looksLikeId(value) {
  return /^[0-9a-f]{32}$/i.test(value) || /^[0-9a-f-]{36}$/i.test(value);
}

function normalizeNotionId(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .replace(/-/g, '');
}

async function resolveDataSourceId(tableOrId, availableDataSources) {
  if (looksLikeId(tableOrId)) return tableOrId;

  const matched = availableDataSources.find(
    (source) => normalizeName(source.name) === normalizeName(tableOrId),
  );
  if (!matched) {
    const allNames = availableDataSources
      .map((source) => source.name)
      .join(', ');
    throw new Error(
      `Cannot find table "${tableOrId}" in database ${databaseId}. Available tables: ${allNames}`,
    );
  }

  return matched.id;
}

function findIngredientRelationIds(cocktailRow, ingredientIdsSet) {
  const normalizeIds = (ids) =>
    ids.map((id) => normalizeNotionId(id)).filter((id) => Boolean(id));

  if (ingredientsRelationField) {
    const relationValue = cocktailRow.properties[ingredientsRelationField];
    if (
      Array.isArray(relationValue) &&
      relationValue.every((item) => typeof item === 'string')
    ) {
      const normalized = normalizeIds(relationValue);
      if (normalized.every((id) => ingredientIdsSet.has(id))) {
        return normalized;
      }
    }
  }

  for (const value of Object.values(cocktailRow.properties)) {
    if (!Array.isArray(value) || value.length === 0) continue;
    if (!value.every((item) => typeof item === 'string')) continue;
    const normalized = normalizeIds(value);
    if (normalized.every((id) => ingredientIdsSet.has(id))) {
      return normalized;
    }
  }

  return [];
}

function buildIngredientIdsByCocktailFromIngredientRows(
  ingredientRows,
  cocktailIdsSet,
) {
  const idsByCocktail = new Map();

  for (const ingredientRow of ingredientRows) {
    const ingredientId = normalizeNotionId(ingredientRow.id);
    if (!ingredientId) continue;

    for (const value of Object.values(ingredientRow.properties)) {
      if (!Array.isArray(value) || value.length === 0) continue;
      if (!value.every((item) => typeof item === 'string')) continue;
      const normalized = value
        .map((id) => normalizeNotionId(id))
        .filter((id) => Boolean(id));
      if (!normalized.every((id) => cocktailIdsSet.has(id))) continue;

      for (const cocktailId of normalized) {
        const current = idsByCocktail.get(cocktailId) || [];
        current.push(ingredientId);
        idsByCocktail.set(cocktailId, current);
      }
    }
  }

  return idsByCocktail;
}

function normalizeCocktailNameKey(value) {
  return normalizeName(value).replace(/\s+/g, ' ');
}

function readTextList(value) {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    return trimmed
      .split(/\r?\n|,|\/|;/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  if (Array.isArray(value)) {
    return value
      .flatMap((item) => {
        if (typeof item === 'string') return readTextList(item);
        if (item && typeof item === 'object' && typeof item.name === 'string') {
          return readTextList(item.name);
        }
        return [];
      })
      .filter(Boolean);
  }

  return [];
}

function findIngredientCocktailNames(ingredientRow) {
  const preferredFields = [
    ingredientCocktailNameField,
    'Cocktail Name',
    'cocktail name',
    'Cocktail',
    'cocktail',
  ].filter(Boolean);

  for (const fieldName of preferredFields) {
    const value = ingredientRow.properties?.[fieldName];
    const names = readTextList(value);
    if (names.length > 0) return names;
  }

  for (const [key, value] of Object.entries(ingredientRow.properties || {})) {
    if (!normalizeName(key).includes('cocktail')) continue;
    const names = readTextList(value);
    if (names.length > 0) return names;
  }

  return [];
}

function buildIngredientIdsByCocktailNameFromIngredientRows(
  ingredientRows,
  cocktailRows,
) {
  const idsByCocktailName = new Map();
  const cocktailIdsByName = new Map();

  for (const cocktailRow of cocktailRows) {
    const cocktailId = normalizeNotionId(cocktailRow.id);
    const cocktailName = getField(cocktailRow.properties, ['Name', 'name'], '');
    const key = normalizeCocktailNameKey(cocktailName);
    if (!cocktailId || !key) continue;
    cocktailIdsByName.set(key, cocktailId);
  }

  for (const ingredientRow of ingredientRows) {
    const ingredientId = normalizeNotionId(ingredientRow.id);
    if (!ingredientId) continue;

    const cocktailNames = findIngredientCocktailNames(ingredientRow);
    for (const cocktailName of cocktailNames) {
      const cocktailId = cocktailIdsByName.get(
        normalizeCocktailNameKey(cocktailName),
      );
      if (!cocktailId) continue;

      const current = idsByCocktailName.get(cocktailId) || [];
      current.push(ingredientId);
      idsByCocktailName.set(cocktailId, current);
    }
  }

  return idsByCocktailName;
}

function getField(properties, names, fallback = null) {
  for (const name of names) {
    if (name in properties) return properties[name];
  }
  return fallback;
}

function toImageUrl(imageValue) {
  if (!Array.isArray(imageValue) || imageValue.length === 0) return null;
  const first = imageValue[0];
  return first?.url || null;
}

function toBoolean(value) {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'string') return value.toLowerCase() === 'true';
  return false;
}

function toNullableString(value) {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return null;
}

function normalizeStep(value) {
  const step = toNullableString(value);
  if (!step) return null;

  const trimmed = step.trim();
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return JSON.stringify(parsed);
      }
    } catch {
      // Fall through to generic newline cleanup.
    }
  }

  return step
    .replace(/\r?\n/g, ' ')
    .replace(/\s{2,}/g, ' ')
    .trim();
}

function formatIngredient(ingredientRow) {
  return {
    name: getField(ingredientRow.properties, ['Name', 'name'], ''),
    quantity: getField(
      ingredientRow.properties,
      ['Quantity', 'quantity'],
      null,
    ),
    unit: getField(ingredientRow.properties, ['Unit', 'unit'], null),
    type: getField(ingredientRow.properties, ['Type', 'type'], null),
  };
}

function sortIngredientsByType(ingredients) {
  const typePriority = new Map([
    ['base wine', 0],
    ['ingredients', 1],
    ['decorations', 2],
    ['decoration', 2],
  ]);

  return [...ingredients].sort((a, b) => {
    const aType = String(a.type || '')
      .trim()
      .toLowerCase();
    const bType = String(b.type || '')
      .trim()
      .toLowerCase();

    const aPriority = typePriority.get(aType) ?? 99;
    const bPriority = typePriority.get(bType) ?? 99;

    if (aPriority !== bPriority) return aPriority - bPriority;
    return String(a.name || '').localeCompare(String(b.name || ''));
  });
}

function formatCocktail(cocktailRow, ingredientRows) {
  return {
    name: getField(cocktailRow.properties, ['Name', 'name'], ''),
    prep_time: toNullableString(
      getField(
        cocktailRow.properties,
        ['Prep Time', 'prep_time', 'prep time'],
        null,
      ),
    ),
    strength: toNullableString(
      getField(cocktailRow.properties, ['Strength', 'strength'], null),
    ),
    note: toNullableString(
      getField(cocktailRow.properties, ['Note', 'note'], null),
    ),
    method: getField(cocktailRow.properties, ['Method', 'method'], null),
    step: normalizeStep(
      getField(cocktailRow.properties, ['Step', 'step'], null),
    ),
    image_url: toImageUrl(
      getField(cocktailRow.properties, ['Image', 'image'], []),
    ),
    glass_type: getField(
      cocktailRow.properties,
      ['Glass Type', 'glass_type', 'glass type'],
      null,
    ),
    published: toBoolean(
      getField(cocktailRow.properties, ['Published', 'published'], false),
    ),
    ingredients: sortIngredientsByType(
      ingredientRows.map((row) => formatIngredient(row)),
    ),
  };
}

function inferFileExtension(contentType, urlString) {
  if (contentType?.includes('image/png')) return '.png';
  if (contentType?.includes('image/webp')) return '.webp';
  if (contentType?.includes('image/gif')) return '.gif';
  if (contentType?.includes('image/svg+xml')) return '.svg';
  if (contentType?.includes('image/avif')) return '.avif';
  if (contentType?.includes('image/jpeg')) return '.jpg';

  try {
    const pathname = new URL(urlString).pathname;
    const ext = path.extname(pathname);
    return ext || '.jpg';
  } catch {
    return '.jpg';
  }
}

function extractFileNameFromUrl(urlString, contentType) {
  try {
    const parsed = new URL(urlString);
    const baseName = decodeURIComponent(path.basename(parsed.pathname || ''));
    if (baseName) {
      if (path.extname(baseName)) return baseName;
      return `${baseName}${inferFileExtension(contentType, urlString)}`;
    }
  } catch {
    // Ignore URL parse failure and fallback.
  }

  return `cocktail-image${inferFileExtension(contentType, urlString)}`;
}

function sanitizeFileName(fileName) {
  return fileName.replace(/[\\/:*?"<>|]/g, '_');
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isRetryableNetworkError(error) {
  if (!(error instanceof Error)) return false;
  if (error.name === 'AbortError') return true;

  const cause = error.cause;
  const code =
    cause && typeof cause === 'object' ? String(cause.code || '') : '';

  if (code.startsWith('UND_ERR_')) return true;
  return (
    code === 'ECONNRESET' ||
    code === 'ETIMEDOUT' ||
    code === 'EAI_AGAIN' ||
    code === 'ENOTFOUND' ||
    code === 'EPIPE' ||
    code === 'ECONNREFUSED'
  );
}

function isRetryableStatus(status) {
  return (
    status === 408 ||
    status === 425 ||
    status === 429 ||
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504
  );
}

async function fetchWithRetry(imageUrl, cocktailName) {
  let lastError = null;

  for (let attempt = 1; attempt <= imageFetchRetries; attempt += 1) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), imageFetchTimeoutMs);

    try {
      const response = await fetch(imageUrl, { signal: controller.signal });
      if (response.ok) return response;

      const retryable = isRetryableStatus(response.status);
      if (!retryable || attempt === imageFetchRetries) {
        throw new Error(`HTTP ${response.status}`);
      }

      const delayMs = imageFetchRetryBaseDelayMs * 2 ** (attempt - 1);
      console.warn(
        `Image download retry (${attempt}/${imageFetchRetries}) for ${cocktailName}: HTTP ${response.status}`,
      );
      await sleep(delayMs);
    } catch (error) {
      lastError = error;
      const retryable = isRetryableNetworkError(error);
      if (!retryable || attempt === imageFetchRetries) {
        throw error;
      }

      const delayMs = imageFetchRetryBaseDelayMs * 2 ** (attempt - 1);
      console.warn(
        `Image download retry (${attempt}/${imageFetchRetries}) for ${cocktailName}: ${
          error instanceof Error ? error.message : String(error)
        }`,
      );
      await sleep(delayMs);
    } finally {
      clearTimeout(timeout);
    }
  }

  throw lastError || new Error('Image download failed.');
}

async function downloadImageToPublic(imageUrl, cocktailName, cache) {
  if (!imageUrl) return null;
  if (cache.has(imageUrl)) return cache.get(imageUrl);

  try {
    await mkdir(imageOutputDir, { recursive: true });

    const precomputedFileName = sanitizeFileName(
      extractFileNameFromUrl(imageUrl, null),
    );
    const precomputedTargetFile = path.join(imageOutputDir, precomputedFileName);
    if (await fileExists(precomputedTargetFile)) {
      const localPath = `/notion-images/cocktails/${encodeURIComponent(
        precomputedFileName,
      )}`;
      cache.set(imageUrl, localPath);
      return localPath;
    }

    const response = await fetchWithRetry(imageUrl, cocktailName);

    const fileName = sanitizeFileName(
      extractFileNameFromUrl(imageUrl, response.headers.get('content-type')),
    );
    const targetFile = path.join(imageOutputDir, fileName);
    if (await fileExists(targetFile)) {
      const localPath = `/notion-images/cocktails/${encodeURIComponent(fileName)}`;
      cache.set(imageUrl, localPath);
      return localPath;
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    await writeFile(targetFile, buffer);

    const localPath = `/notion-images/cocktails/${encodeURIComponent(fileName)}`;
    cache.set(imageUrl, localPath);
    return localPath;
  } catch (error) {
    console.error(`Image download failed for ${cocktailName}:`, error);
    cache.set(imageUrl, imageUrl);
    return imageUrl;
  }
}

async function localizeCocktailImageUrls(cocktails) {
  if (!localizeImages) return cocktails;

  const cache = new Map();
  const localized = [];

  for (const cocktail of cocktails) {
    const imageUrl = await downloadImageToPublic(
      cocktail.image_url,
      cocktail.name,
      cache,
    );
    localized.push({
      ...cocktail,
      image_url: imageUrl,
    });
  }

  return localized;
}

async function main() {
  const database = await notion.databases.retrieve({
    database_id: databaseId,
  });
  const availableDataSources = database.data_sources || [];
  if (!availableDataSources.length) {
    throw new Error(`No data sources found in database ${databaseId}.`);
  }

  const cocktailsDataSourceId = await resolveDataSourceId(
    cocktailsTable,
    availableDataSources,
  );
  const ingredientsDataSourceId = await resolveDataSourceId(
    ingredientsTable,
    availableDataSources,
  );

  const cocktailPages = await queryAllPages(cocktailsDataSourceId);

  let rows = cocktailPages.map((page) => mapNotionPage(page));
  const ingredientPages = await queryAllPages(ingredientsDataSourceId);
  const ingredientRows = ingredientPages.map((page) => mapNotionPage(page));

  const ingredientsById = new Map(
    ingredientRows.map((row) => [normalizeNotionId(row.id), row]),
  );
  const ingredientIdsSet = new Set(
    ingredientRows.map((row) => normalizeNotionId(row.id)),
  );
  const cocktailIdsSet = new Set(rows.map((row) => normalizeNotionId(row.id)));
  const reverseIngredientIdsByCocktail =
    buildIngredientIdsByCocktailFromIngredientRows(
      ingredientRows,
      cocktailIdsSet,
    );
  const ingredientIdsByCocktailName =
    buildIngredientIdsByCocktailNameFromIngredientRows(ingredientRows, rows);

  let matchedByDirect = 0;
  let matchedByReverse = 0;
  let matchedByCocktailName = 0;

  rows = rows.map((cocktailRow) => {
    const cocktailId = normalizeNotionId(cocktailRow.id);
    const directIngredientIds = findIngredientRelationIds(
      cocktailRow,
      ingredientIdsSet,
    );
    const ingredientIds =
      directIngredientIds.length > 0
        ? directIngredientIds
        : ingredientIdsByCocktailName.get(cocktailId) ||
          reverseIngredientIdsByCocktail.get(cocktailId) ||
          [];
    if (directIngredientIds.length > 0) {
      matchedByDirect += 1;
    } else if ((ingredientIdsByCocktailName.get(cocktailId) || []).length > 0) {
      matchedByCocktailName += 1;
    } else if (ingredientIds.length > 0) {
      matchedByReverse += 1;
    }
    const ingredients = ingredientIds
      .map((id) => ingredientsById.get(id))
      .filter((item) => Boolean(item));

    return {
      ...cocktailRow,
      ingredient_ids: ingredientIds,
      ingredients,
    };
  });

  const outputRows = rows.map((row) =>
    formatCocktail(row, Array.isArray(row.ingredients) ? row.ingredients : []),
  );
  const localizedRows = await localizeCocktailImageUrls(outputRows);

  await mkdir(path.dirname(cocktailsOutputPath), { recursive: true });
  await writeFile(
    cocktailsOutputPath,
    JSON.stringify(localizedRows, null, 2),
    'utf8',
  );
  console.error(
    `Exported ${localizedRows.length} cocktails from table "${cocktailsTable}" to ${cocktailsOutputPath}.`,
  );
  console.error(
    `Ingredient match summary: direct=${matchedByDirect}, cocktail_name=${matchedByCocktailName}, reverse=${matchedByReverse}, total=${localizedRows.length}.`,
  );
}

main().catch((error) => {
  if (isNotionClientError(error)) {
    if (error.code === APIErrorCode.ObjectNotFound) {
      console.error(
        'Notion object not found. Ensure this data source is shared with your integration.',
      );
    } else if (error.code === APIErrorCode.Unauthorized) {
      console.error('Unauthorized. Check NOTION_TOKEN.');
    } else {
      console.error(`Notion API error: ${error.code}`);
    }
  } else {
    console.error('Unexpected error:', error);
  }

  process.exit(1);
});
