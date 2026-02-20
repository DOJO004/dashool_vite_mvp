import 'dotenv/config';
import { Client, APIErrorCode, isNotionClientError } from '@notionhq/client';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const token = process.env.NOTION_TOKEN;
const databaseId = process.env.NOTION_DATA_SOURCE_ID;
const ingredientsTable =
  process.env.NOTION_INGREDIENTS_TABLE ||
  process.env.NOTION_COCKTAIL_INGREDIENTS_TABLE;
const ingredientsNameField = process.env.NOTION_INGREDIENTS_NAME_FIELD;
const ingredientsTypeField = process.env.NOTION_INGREDIENTS_TYPE_FIELD;
const pageSize = Number(process.env.NOTION_PAGE_SIZE || 50);
const outputPath = path.resolve(
  process.cwd(),
  process.env.NOTION_INGREDIENTS_JSON_PATH || 'public/notion-ingredients.json',
);

if (!token) {
  console.error('Missing NOTION_TOKEN in .env');
  process.exit(1);
}

if (!databaseId) {
  console.error('Missing NOTION_DATA_SOURCE_ID in .env');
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

function normalizeName(name) {
  return String(name || '')
    .trim()
    .toLowerCase();
}

function looksLikeId(value) {
  return /^[0-9a-f]{32}$/i.test(value) || /^[0-9a-f-]{36}$/i.test(value);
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

function toPlainText(items = []) {
  return items
    .map((item) => item.plain_text || '')
    .join('')
    .trim();
}

function firstContent(items = []) {
  if (!Array.isArray(items) || items.length === 0) return '';
  const first = items[0];
  return first?.text?.content?.trim?.() || first?.plain_text?.trim?.() || '';
}

function readName(property) {
  if (!property) return '';
  if (property.type === 'title') {
    return firstContent(property.title) || toPlainText(property.title);
  }
  if (property.type === 'rich_text') return toPlainText(property.rich_text);
  return '';
}

function readType(property) {
  if (!property) return null;
  if (property.type === 'select') return property.select?.name || null;
  if (property.type === 'status') return property.status?.name || null;
  if (property.type === 'rich_text') {
    return firstContent(property.rich_text) || toPlainText(property.rich_text) || null;
  }
  if (property.type === 'title') return toPlainText(property.title) || null;
  return null;
}

function extractIngredient(page) {
  const props = page.properties || {};
  const name =
    firstContent(props.Name?.title) ||
    firstContent(props.name?.title) ||
    readName(props[ingredientsNameField]) ||
    readName(props.Ingredient) ||
    readName(props.ingredient) ||
    readName(Object.values(props).find((property) => property?.type === 'title'));
  if (!name) return null;

  const type =
    firstContent(props.Type?.rich_text) ||
    firstContent(props.type?.rich_text) ||
    readType(props[ingredientsTypeField]) ||
    readType(props.Category) ||
    readType(props.category) ||
    readType(
      Object.values(props).find(
        (property) => property?.type === 'select' || property?.type === 'status',
      ),
    );

  return { name, type };
}

async function main() {
  const database = await notion.databases.retrieve({
    database_id: databaseId,
  });
  const availableDataSources = database.data_sources || [];

  if (!availableDataSources.length) {
    throw new Error(`No data sources found in database ${databaseId}.`);
  }

  const ingredientsDataSourceId = await resolveDataSourceId(
    ingredientsTable,
    availableDataSources,
  );
  const pages = await queryAllPages(ingredientsDataSourceId);

  const deduped = new Map();
  pages.forEach((page) => {
    const item = extractIngredient(page);
    if (!item) return;

    const key = item.name.toLowerCase();
    const existing = deduped.get(key);
    if (!existing) {
      deduped.set(key, item);
      return;
    }
    if (!existing.type && item.type) {
      deduped.set(key, item);
    }
  });

  const output = Array.from(deduped.values()).sort((a, b) =>
    a.name.localeCompare(b.name),
  );
  if (pages.length > 0 && output.length === 0) {
    const firstRowKeys = Object.keys(pages[0]?.properties || {});
    console.error(
      `Fetched ${pages.length} ingredient pages, but no name field was parsed. First-row properties: ${firstRowKeys.join(', ')}`,
    );
  }

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(output, null, 2), 'utf8');

  console.error(
    `Exported ${output.length} ingredients from table "${ingredientsTable}" to ${outputPath}.`,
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
