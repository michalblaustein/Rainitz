/**
 * Helper to ensure an external URL has proper protocol (http/https)
 * and is not an empty hash or placeholder.
 */
export function formatExternalUrl(url?: string | null): string {
  if (!url) return "";
  const trimmed = url.trim();
  if (!trimmed || trimmed === "#") return "";
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return `https://${trimmed}`;
}

/**
 * Robust check to determine if an article/item represents a podcast.
 */
export function isPodcastArticle(article?: any): boolean {
  if (!article) return false;
  const catId = String(article.categoryId || "").toLowerCase().trim();
  const catName = String(article.category || "").toLowerCase().trim();
  const title = String(article.title || "").toLowerCase().trim();
  const link = String(article.link || "").toLowerCase().trim();

  const isMediaPlatform = (
    link.includes("youtube.com") ||
    link.includes("youtu.be") ||
    link.includes("spotify.com") ||
    link.includes("apple.com") ||
    link.includes("podcasts") ||
    link.includes("soundcloud.com") ||
    link.includes("anchor.fm")
  );

  return (
    catId === "podcast" ||
    catId === "podcasts" ||
    catName === "פודקאסט" ||
    catName === "פודקאסטים" ||
    catName === "podcast" ||
    catName === "podcasts" ||
    title.includes("פודקאסט") ||
    title.includes("podcast") ||
    title.includes("פרק ") ||
    isMediaPlatform
  );
}

/**
 * Robust comparator for articles/podcasts that handles Firestore Timestamps,
 * ISO strings, numeric epochs, and DD.MM.YYYY / DD/MM/YY date strings (newest first).
 */
export function getArticleTimestamp(item: any): number {
  if (!item) return 0;
  if (typeof item.createdAt?.toMillis === "function") return item.createdAt.toMillis();
  if (typeof item.createdAt?.seconds === "number") return item.createdAt.seconds * 1000;
  if (typeof item.createdAt === "number") return item.createdAt;
  if (item.createdAt) {
    const t = new Date(item.createdAt).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  if (item.date) {
    const rawDate = String(item.date).trim();
    const parts = rawDate.split(/[./-]/);
    if (parts.length === 3) {
      let y: number;
      let m: number;
      let d: number;
      if (parts[0].length === 4) {
        y = parseInt(parts[0], 10);
        m = parseInt(parts[1], 10) - 1;
        d = parseInt(parts[2], 10);
      } else {
        d = parseInt(parts[0], 10);
        m = parseInt(parts[1], 10) - 1;
        y = parseInt(parts[2].length === 2 ? "20" + parts[2] : parts[2], 10);
      }
      const dt = new Date(y, m, d).getTime();
      if (!isNaN(dt)) return dt;
    }
  }
  return 0;
}

export function getArticleUpdatedTimestamp(item: any): number {
  if (!item) return 0;
  if (typeof item.updatedAt?.toMillis === "function") return item.updatedAt.toMillis();
  if (typeof item.updatedAt?.seconds === "number") return item.updatedAt.seconds * 1000;
  if (typeof item.updatedAt === "number") return item.updatedAt;
  if (item.updatedAt) {
    const t = new Date(item.updatedAt).getTime();
    if (!isNaN(t) && t > 0) return t;
  }
  return getArticleTimestamp(item);
}

export function sortArticles<T = any>(list: T[]): T[] {
  return [...list].sort((a, b) => getArticleTimestamp(b) - getArticleTimestamp(a));
}

/**
 * Deduplicates duplicate articles/podcasts across all categories by ID,
 * real external link, or normalized title (keeping the newest record).
 */
export function dedupeArticles<T = any>(list: T[]): T[] {
  const sorted = sortArticles(list);
  const seenIds = new Set<string>();
  const seenLinks = new Set<string>();
  const seenTitles = new Set<string>();
  const result: T[] = [];

  const normalizeKey = (s: any) =>
    String(s || "")
      .toLowerCase()
      .replace(/["'״׳.,!?:;\-\s]+/g, " ")
      .trim();

  for (const item of sorted as any[]) {
    if (!item) continue;
    const id = String(item.id || "").trim();
    const link = String(item.link || "").trim().toLowerCase().replace(/\/+$/, "");
    const isRealLink = Boolean(link && link !== "#");
    const normTitle = normalizeKey(item.title);

    if (id && seenIds.has(id)) continue;
    if (isRealLink && seenLinks.has(link)) continue;
    if (normTitle && seenTitles.has(normTitle)) continue;

    if (id) seenIds.add(id);
    if (isRealLink) seenLinks.add(link);
    if (normTitle) seenTitles.add(normTitle);
    result.push(item);
  }

  return result;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = parseInt(code, 10);
      return Number.isFinite(n) ? String.fromCharCode(n) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const n = parseInt(hex, 16);
      return Number.isFinite(n) ? String.fromCharCode(n) : "";
    })
    .replace(/&amp;/gi, "&");
}

/**
 * Decodes HTML-escaped structural tags (e.g. &lt;div&gt; or &amp;lt;div&amp;gt; -> <div>)
 * if the content was saved with escaped tags instead of raw HTML.
 */
export function normalizeArticleHtml(content?: string | null): string {
  if (!content) return "";
  let normalized = String(content);

  const escapedTagRegex =
    /&(?:amp;)*lt;\s*\/?\s*(div|p|br|span|strong|b|em|i|u|s|del|h[1-6]|ul|ol|li|blockquote|a|hr|font)\b/i;

  for (let i = 0; i < 3 && escapedTagRegex.test(normalized); i++) {
    normalized = decodeHtmlEntities(normalized);
  }

  return normalized;
}

export function isHtmlContent(content?: string | null): boolean {
  if (!content) return false;
  const normalized = normalizeArticleHtml(content);
  return /<\/?\s*(div|p|br|span|strong|b|em|i|u|s|del|h[1-6]|ul|ol|li|blockquote|a|hr|font)\b[^>]*>/i.test(normalized);
}

/**
 * Strips potentially dangerous scripts/handlers while keeping all rich-text formatting and paragraphs intact.
 */
export function sanitizeArticleHtml(html: string): string {
  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, "")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, "")
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "")
    .replace(/javascript:/gi, "");
}

/**
 * Converts article content to clean plain text for compact card summaries:
 * - Removes all HTML tags (including <div>, </div>, <p>, <br>, escaped or double-escaped tags)
 * - Decodes HTML entities (&nbsp;, &quot;, &#39;, etc.)
 * - Cleans Markdown markers for legacy non-HTML articles
 * - Preserves natural spacing between sentences and words
 */
export function formatArticlePreviewText(content?: string | null): string {
  if (!content) return "";
  let text = normalizeArticleHtml(content);

  // Drop non-visible script/style blocks completely
  text = text
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?>[\s\S]*?<\/style>/gi, " ");

  // Replace HTML tags with spaces so words across tags don't run together
  text = text.replace(/<\/?[a-z][^>]*>/gi, " ");

  // Decode any remaining entities and remove any residual escaped HTML tags
  text = decodeHtmlEntities(text).replace(/<\/?[a-z][^>]*>/gi, " ");

  // Clean legacy Markdown formatting
  text = text
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[#*`~]/g, "");

  return text.replace(/\s+/g, " ").trim();
}

/**
 * Prepares article content for compact card previews:
 * - Interprets HTML tags (so <div>, <p>, <strong>, etc. never display as raw text)
 * - Trims leading empty break blocks so the preview lines show real text immediately
 * - Cleans Markdown markers for legacy non-HTML articles
 */
export function formatArticlePreviewHtml(content?: string | null): string {
  if (!content) return "";
  const normalized = normalizeArticleHtml(content).trim();

  if (isHtmlContent(normalized)) {
    return sanitizeArticleHtml(normalized)
      .replace(/^(?:\s*<(?:div|p)[^>]*>\s*(?:<br\s*\/?>|&nbsp;|\s)*<\/(?:div|p)>\s*)+/i, "")
      .replace(/^(?:\s*<br\s*\/?>\s*)+/i, "");
  }

  // Legacy Markdown/plain text preview: remove markdown symbols and escape HTML safely
  const plain = normalized
    .replace(/[#*`~]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .trim();

  return plain
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\n+/g, "<br />");
}

export function stripHtmlForCount(content?: string | null): string {
  return formatArticlePreviewText(content);
}

