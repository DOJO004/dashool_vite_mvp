import "dotenv/config";
import { Client, APIErrorCode, isNotionClientError } from "@notionhq/client";

const token = process.env.NOTION_TOKEN;
const dataSourceId = process.env.NOTION_DATA_SOURCE_ID;
const pageSize = Number(process.env.NOTION_PAGE_SIZE || 10);

if (!token) {
  console.error("Missing NOTION_TOKEN in .env");
  process.exit(1);
}

if (!dataSourceId) {
  console.error("Missing NOTION_DATA_SOURCE_ID in .env");
  process.exit(1);
}

const notion = new Client({
  auth: token,
  notionVersion: "2025-09-03",
});

function toPlainText(items = []) {
  return items.map((item) => item.plain_text || "").join("").trim();
}

function mapFormulaValue(formula) {
  if (!formula) return null;

  switch (formula.type) {
    case "string":
      return formula.string;
    case "number":
      return formula.number;
    case "boolean":
      return formula.boolean;
    case "date":
      return formula.date ? formula.date.start : null;
    default:
      return null;
  }
}

function mapRollupValue(rollup) {
  if (!rollup) return null;

  switch (rollup.type) {
    case "number":
      return rollup.number;
    case "date":
      return rollup.date ? rollup.date.start : null;
    case "array":
      return rollup.array.map((item) => {
        if (item.type === "title") return toPlainText(item.title);
        if (item.type === "rich_text") return toPlainText(item.rich_text);
        if (item.type === "number") return item.number;
        if (item.type === "checkbox") return item.checkbox;
        if (item.type === "date") return item.date ? item.date.start : null;
        if (item.type === "select") return item.select?.name || null;
        if (item.type === "status") return item.status?.name || null;
        return null;
      });
    default:
      return null;
  }
}

function mapPropertyValue(property) {
  switch (property.type) {
    case "title":
      return toPlainText(property.title);
    case "rich_text":
      return toPlainText(property.rich_text);
    case "number":
      return property.number;
    case "checkbox":
      return property.checkbox;
    case "select":
      return property.select?.name || null;
    case "status":
      return property.status?.name || null;
    case "multi_select":
      return property.multi_select.map((item) => item.name);
    case "date":
      return property.date
        ? {
            start: property.date.start,
            end: property.date.end,
            time_zone: property.date.time_zone,
          }
        : null;
    case "email":
      return property.email;
    case "phone_number":
      return property.phone_number;
    case "url":
      return property.url;
    case "files":
      return property.files.map((file) => ({
        name: file.name,
        type: file.type,
        url: file.type === "file" ? file.file.url : file.external.url,
      }));
    case "relation":
      return property.relation.map((item) => item.id);
    case "people":
      return property.people.map((person) => ({
        id: person.id,
        name: person.name || null,
        type: person.type,
      }));
    case "formula":
      return mapFormulaValue(property.formula);
    case "rollup":
      return mapRollupValue(property.rollup);
    case "created_time":
      return property.created_time;
    case "last_edited_time":
      return property.last_edited_time;
    case "created_by":
      return property.created_by?.id || null;
    case "last_edited_by":
      return property.last_edited_by?.id || null;
    case "unique_id":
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

  for (const [propertyName, propertyValue] of Object.entries(page.properties || {})) {
    clean.properties[propertyName] = mapPropertyValue(propertyValue);
  }

  return clean;
}

async function main() {
  const response = await notion.dataSources.query({
    data_source_id: dataSourceId,
    page_size: pageSize,
  });

  const rows = response.results
    .filter((item) => item.object === "page")
    .map((page) => mapNotionPage(page));

  console.log(JSON.stringify(rows, null, 2));
  console.error(
    `Fetched ${response.results.length} rows from data source ${dataSourceId}.`
  );
}

main().catch((error) => {
  if (isNotionClientError(error)) {
    if (error.code === APIErrorCode.ObjectNotFound) {
      console.error(
        "Notion object not found. Ensure this data source is shared with your integration."
      );
    } else if (error.code === APIErrorCode.Unauthorized) {
      console.error("Unauthorized. Check NOTION_TOKEN.");
    } else {
      console.error(`Notion API error: ${error.code}`);
    }
  } else {
    console.error("Unexpected error:", error);
  }

  process.exit(1);
});
