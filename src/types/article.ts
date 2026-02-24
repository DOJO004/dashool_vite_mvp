export type ArticleRichText = {
  plain_text: string;
  href: string | null;
  annotations: {
    bold: boolean;
    italic: boolean;
    strikethrough: boolean;
    underline: boolean;
    code: boolean;
    color: string;
  };
};

export type ArticleBlock = {
  id: string;
  type: string;
  has_children: boolean;
  data: Record<string, unknown>;
  children: ArticleBlock[];
};

export type Article = {
  id: string;
  title: string;
  cover?: string | null;
  category?: string | null;
  published?: boolean;
  meta_title?: string | null;
  meta_description?: string | null;
  slug?: string | null;
  reading_time?: string | null;
  content: ArticleBlock[] | string;
};
