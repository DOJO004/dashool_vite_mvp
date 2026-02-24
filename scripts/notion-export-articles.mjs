import 'dotenv/config';
import { Client, APIErrorCode, isNotionClientError } from '@notionhq/client';
import { access, mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';

const token = process.env.NOTION_TOKEN;
const databaseId = process.env.NOTION_DATA_SOURCE_ID;
const pageSize = Number(process.env.NOTION_PAGE_SIZE || 20);
const articlesTable = process.env.NOTION_ARTICLES_TABLE || 'articles';
const outputPath = path.resolve(
  process.cwd(),
  process.env.NOTION_ARTICLES_JSON_PATH || 'public/notion-articles.json',
);
const articleImagesDir = path.resolve(
  process.cwd(),
  process.env.NOTION_ARTICLE_IMAGES_DIR || 'public/notion-images/articles',
);
const articleImagesWebBase =
  process.env.NOTION_ARTICLE_IMAGES_WEB_BASE || '/notion-images/articles';

if (!token) {
  console.error('Missing NOTION_TOKEN in .env');
  process.exit(1);
}

if (!databaseId) {
  console.error('Missing NOTION_DATA_SOURCE_ID in .env');
  process.exit(1);
}

const notion = new Client({
  auth: token,
  notionVersion: '2025-09-03',
});

function toPlainText(items = []) {
  return items
    .map((item) => item?.plain_text || '')
    .join('')
    .trim();
}

function normalizeRichText(richText = []) {
  if (!Array.isArray(richText)) return [];
  return richText.map((item) => ({
    plain_text: item?.plain_text || '',
    href: item?.href || null,
    annotations: item?.annotations || {
      bold: false,
      italic: false,
      strikethrough: false,
      underline: false,
      code: false,
      color: 'default',
    },
  }));
}

function looksLikeId(value) {
  return /^[0-9a-f]{32}$/i.test(value) || /^[0-9a-f-]{36}$/i.test(value);
}

function normalizeName(name) {
  return String(name || '')
    .trim()
    .toLowerCase();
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

function getTitleFromProperties(properties = {}) {
  const titleProp = Object.values(properties).find(
    (property) => property?.type === 'title',
  );
  if (titleProp?.type === 'title') return toPlainText(titleProp.title);
  return '';
}

function getContentFromProperties(properties = {}) {
  const preferredKeys = ['Content', 'content', 'Body', 'body', 'Note', 'note'];
  for (const key of preferredKeys) {
    const property = properties[key];
    if (!property) continue;
    if (property.type === 'rich_text') {
      const text = toPlainText(property.rich_text);
      if (text) return text;
    }
    if (property.type === 'title') {
      const text = toPlainText(property.title);
      if (text) return text;
    }
  }

  const richTextProp = Object.values(properties).find(
    (property) =>
      property?.type === 'rich_text' && Array.isArray(property.rich_text),
  );
  if (richTextProp?.type === 'rich_text') {
    return toPlainText(richTextProp.rich_text);
  }

  return '';
}

function getStringFromProperty(property) {
  if (!property) return '';
  if (property.type === 'rich_text') return toPlainText(property.rich_text);
  if (property.type === 'title') return toPlainText(property.title);
  if (property.type === 'select') return property.select?.name || '';
  if (property.type === 'multi_select') {
    return Array.isArray(property.multi_select)
      ? property.multi_select
          .map((item) => item?.name || '')
          .filter(Boolean)
          .join(', ')
      : '';
  }
  if (property.type === 'number') {
    return property.number == null ? '' : String(property.number);
  }
  return '';
}

function getBooleanFromProperty(property) {
  if (!property) return null;
  if (property.type === 'checkbox') return Boolean(property.checkbox);
  if (property.type === 'select') {
    const value = (property.select?.name || '').trim().toLowerCase();
    if (value === 'true' || value === 'yes' || value === 'published')
      return true;
    if (value === 'false' || value === 'no' || value === 'draft')
      return false;
  }
  if (property.type === 'status') {
    const value = (property.status?.name || '').trim().toLowerCase();
    if (value === 'published') return true;
    if (value === 'draft') return false;
  }
  return null;
}

function getCategoryFromProperties(properties = {}) {
  const preferredKeys = ['category', 'Category'];
  for (const key of preferredKeys) {
    const value = getStringFromProperty(properties[key]);
    if (value) return value;
  }
  return '';
}

function getReadingTimeFromProperties(properties = {}) {
  const preferredKeys = [
    'reading time',
    'Reading time',
    'reading_time',
    'Reading Time',
    'read time',
    'Read Time',
  ];
  for (const key of preferredKeys) {
    const value = getStringFromProperty(properties[key]);
    if (value) return value;
  }
  return '';
}

function getMetaTitleFromProperties(properties = {}) {
  const preferredKeys = ['meta_title', 'Meta Title', 'meta title', 'Meta title'];
  for (const key of preferredKeys) {
    const value = getStringFromProperty(properties[key]);
    if (value) return value;
  }
  return '';
}

function getMetaDescriptionFromProperties(properties = {}) {
  const preferredKeys = [
    'meta_description',
    'Meta Description',
    'meta description',
    'Meta description',
  ];
  for (const key of preferredKeys) {
    const value = getStringFromProperty(properties[key]);
    if (value) return value;
  }
  return '';
}

function getSlugFromProperties(properties = {}) {
  const preferredKeys = ['slug', 'Slug'];
  for (const key of preferredKeys) {
    const value = getStringFromProperty(properties[key]);
    if (value) return value;
  }
  return '';
}

function getPublishedFromProperties(properties = {}) {
  const preferredKeys = ['published', 'Published'];
  for (const key of preferredKeys) {
    const value = getBooleanFromProperty(properties[key]);
    if (value !== null) return value;
  }
  return true;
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

function textFromBlock(block) {
  const type = block?.type;
  const value = type ? block[type] : null;
  const richText = value?.rich_text;
  if (!Array.isArray(richText)) return '';
  return toPlainText(richText);
}

function mapBlockData(block) {
  const type = block?.type;
  const value = type ? block[type] : null;
  const richText = value?.rich_text;

  if (type === 'image') {
    const image = value || {};
    const url =
      image?.type === 'external'
        ? image?.external?.url || null
        : image?.file?.url || null;
    return {
      image: {
        type: image?.type || null,
        url,
      },
      caption: normalizeRichText(image?.caption || []),
      rich_text: [],
    };
  }

  return {
    rich_text: normalizeRichText(richText || []),
    color: value?.color || null,
    checked: value?.checked ?? null,
    language: value?.language || null,
  };
}

function getCoverImageUrl(page) {
  const cover = page?.cover;
  if (!cover) return null;
  if (cover.type === 'external') {
    return cover.external?.url || null;
  }
  if (cover.type === 'file') {
    return cover.file?.url || null;
  }
  return null;
}

function findFirstImageUrl(blocks) {
  if (!Array.isArray(blocks)) return null;
  for (const block of blocks) {
    if (block?.type === 'image') {
      const url = block?.data?.image?.url;
      if (typeof url === 'string' && url) return url;
    }
    const childUrl = findFirstImageUrl(block?.children);
    if (childUrl) return childUrl;
  }
  return null;
}

function inferImageExtension(url, contentType) {
  const normalizedType = String(contentType || '').toLowerCase();
  if (normalizedType.includes('image/png')) return '.png';
  if (normalizedType.includes('image/webp')) return '.webp';
  if (normalizedType.includes('image/gif')) return '.gif';
  if (normalizedType.includes('image/avif')) return '.avif';
  if (normalizedType.includes('image/svg')) return '.svg';
  if (normalizedType.includes('image/jpeg') || normalizedType.includes('image/jpg'))
    return '.jpg';

  try {
    const pathname = new URL(url).pathname.toLowerCase();
    const ext = path.extname(pathname);
    if (
      ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg'].includes(ext)
    ) {
      return ext === '.jpeg' ? '.jpg' : ext;
    }
  } catch {
    // Ignore URL parse failures and fallback.
  }

  return '.jpg';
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

async function findExistingLocalizedImage(fileNameBase) {
  const allowedExts = ['.png', '.jpg', '.webp', '.gif', '.avif', '.svg'];
  for (const ext of allowedExts) {
    const fileName = sanitizeFileName(`${fileNameBase}${ext}`);
    const filePath = path.join(articleImagesDir, fileName);
    if (await fileExists(filePath)) {
      return `${articleImagesWebBase}/${encodeURIComponent(fileName)}`;
    }
  }
  return null;
}

async function downloadImageToLocal(url, fileNameBase) {
  if (!url) return null;

  try {
    const existingImage = await findExistingLocalizedImage(fileNameBase);
    if (existingImage) {
      return existingImage;
    }

    const guessedFromUrl = sanitizeFileName(
      `${fileNameBase}${inferImageExtension(url, '')}`,
    );
    const guessedPath = path.join(articleImagesDir, guessedFromUrl);
    if (await fileExists(guessedPath)) {
      return `${articleImagesWebBase}/${encodeURIComponent(guessedFromUrl)}`;
    }

    const response = await fetch(url);
    if (!response.ok) {
      console.error(`Failed to download image (${response.status}): ${url}`);
      return url;
    }

    const contentType = response.headers.get('content-type') || '';
    const fileName = sanitizeFileName(
      `${fileNameBase}${inferImageExtension(url, contentType)}`,
    );
    const filePath = path.join(articleImagesDir, fileName);
    if (await fileExists(filePath)) {
      return `${articleImagesWebBase}/${encodeURIComponent(fileName)}`;
    }
    const arrayBuffer = await response.arrayBuffer();

    await writeFile(filePath, Buffer.from(arrayBuffer));
    const localUrl = `${articleImagesWebBase}/${encodeURIComponent(fileName)}`;
    return localUrl;
  } catch (error) {
    console.error(`Failed to download image: ${url}`, error);
    return url;
  }
}

async function localizeBlockImages(blocks, articleId, state) {
  if (!Array.isArray(blocks)) return;

  for (const block of blocks) {
    if (block?.type === 'image') {
      const image = block?.data?.image;
      const currentUrl = image?.url;
      if (typeof currentUrl === 'string' && currentUrl) {
        state.imageIndex += 1;
        const localUrl = await downloadImageToLocal(
          currentUrl,
          `${articleId}_image${state.imageIndex}`,
        );
        if (localUrl) {
          block.data.image.url = localUrl;
        }
      }
    }
    if (Array.isArray(block?.children) && block.children.length > 0) {
      await localizeBlockImages(block.children, articleId, state);
    }
  }
}

async function fetchBlockTree(blockId) {
  const blocks = [];
  let hasMore = true;
  let startCursor = undefined;

  while (hasMore) {
    const response = await notion.blocks.children.list({
      block_id: blockId,
      page_size: 100,
      start_cursor: startCursor,
    });

    for (const block of response.results || []) {
      const children = block.has_children
        ? await fetchBlockTree(block.id)
        : [];
      blocks.push({
        id: block.id,
        type: block.type,
        has_children: Boolean(block.has_children),
        data: mapBlockData(block),
        children,
      });
    }

    hasMore = response.has_more;
    startCursor = response.next_cursor || undefined;
  }

  return blocks;
}

async function fetchPageContent(pageId) {
  const chunks = [];
  let hasMore = true;
  let startCursor = undefined;

  while (hasMore) {
    const response = await notion.blocks.children.list({
      block_id: pageId,
      page_size: 100,
      start_cursor: startCursor,
    });

    for (const block of response.results || []) {
      const text = textFromBlock(block);
      if (text) chunks.push(text);
    }

    hasMore = response.has_more;
    startCursor = response.next_cursor || undefined;
  }

  return chunks.join('\n').trim();
}

async function main() {
  await mkdir(articleImagesDir, { recursive: true });

  const database = await notion.databases.retrieve({
    database_id: databaseId,
  });
  const availableDataSources = database.data_sources || [];
  if (!availableDataSources.length) {
    throw new Error(`No data sources found in database ${databaseId}.`);
  }

  const dataSourceId = await resolveDataSourceId(
    articlesTable,
    availableDataSources,
  );
  const pages = await queryAllPages(dataSourceId);

  const articles = [];
  for (const page of pages) {
    const properties = page.properties || {};
    const title = getTitleFromProperties(properties);
    const propContent = getContentFromProperties(properties);
    const category = getCategoryFromProperties(properties);
    const readingTime = getReadingTimeFromProperties(properties);
    const metaTitle = getMetaTitleFromProperties(properties);
    const metaDescription = getMetaDescriptionFromProperties(properties);
    const slug = getSlugFromProperties(properties);
    const published = getPublishedFromProperties(properties);
    const blockTree = await fetchBlockTree(page.id);
    const blockText = await fetchPageContent(page.id);
    const titleImageUrl =
      getCoverImageUrl(page) || findFirstImageUrl(blockTree) || null;

    let content = blockTree;
    if ((!Array.isArray(content) || content.length === 0) && propContent) {
      content = [
        {
          id: `${page.id}-prop-content`,
          type: 'paragraph',
          has_children: false,
          data: {
            rich_text: [
              {
                plain_text: propContent,
                href: null,
                annotations: {
                  bold: false,
                  italic: false,
                  strikethrough: false,
                  underline: false,
                  code: false,
                  color: 'default',
                },
              },
            ],
          },
          children: [],
        },
      ];
    }

    if (!title && !propContent && !blockText) continue;
    const articleId = page.id.replace(/-/g, '');
    const imageState = { imageIndex: 0 };
    await localizeBlockImages(content, articleId, imageState);
    const localTitleImageUrl = titleImageUrl
      ? await downloadImageToLocal(titleImageUrl, `${articleId}_cover`)
      : null;

    articles.push({
      id: page.id,
      title: title || 'Untitled',
      cover: localTitleImageUrl,
      category: category || null,
      published,
      slug: slug || null,
      reading_time: readingTime || null,
      meta_title: metaTitle || title || 'Untitled',
      meta_description: metaDescription || propContent || blockText || '',
      content,
    });
  }

  await mkdir(path.dirname(outputPath), { recursive: true });
  await writeFile(outputPath, JSON.stringify(articles, null, 2), 'utf8');

  console.error(
    `Exported ${articles.length} articles from table "${articlesTable}" to ${outputPath}.`,
  );
}

main().catch((error) => {
  if (isNotionClientError(error)) {
    if (error.code === APIErrorCode.ObjectNotFound) {
      console.error(
        'Notion object not found. Ensure the article data source is shared with your integration.',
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
