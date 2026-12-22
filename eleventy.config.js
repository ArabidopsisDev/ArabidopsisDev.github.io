import path from "node:path";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import markdownIt from "markdown-it";
import markdownItAnchor from "markdown-it-anchor";
import markdownItKatexModule from "@vscode/markdown-it-katex";
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
// 题目块：::: question … ::: 与 <question> … </question> 两种写法。
import questionBlock from "./site/_lib/questionBlock.js";
import { licenses, groups, reference } from "./site/_lib/no-claude/catalog.js";
import { writeDownloads } from "./site/_lib/no-claude/downloads.js";

// @vscode/markdown-it-katex ships CommonJS, so the plugin lives on `default`.
const markdownItKatex = markdownItKatexModule.default ?? markdownItKatexModule;

const SITE_URL = "https://arabid.top";
const excludedTags = new Set(["posts", "all", "project-pages"]);
const normalizeTag = (value) => String(value || "").trim().toLocaleLowerCase("zh-CN");

function toDate(value) {
  return value instanceof Date ? value : new Date(value);
}

// KaTeX emits the same formula twice: a visual HTML tree plus a MathML copy.
// Drop the MathML half so plain-text views (search index, reading time) do not
// count every formula twice.
function stripMathMarkup(html) {
  return String(html)
    .replace(/<span class="katex-mathml">[\s\S]*?<\/math><\/span>/gu, " ")
    .replace(/<math[\s\S]*?<\/math>/gu, " ")
    .replace(/<annotation[\s\S]*?<\/annotation>/gu, " ")
    .replace(/<span class="katex-html"[^>]*>/gu, " ");
}

function slugifyHeading(value) {
  return String(value)
    .normalize("NFKC")
    .toLocaleLowerCase("zh-CN")
    .replace(/<[^>]*>/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/^-+|-+$/gu, "") || "section";
}

function relativeUrl(target, from) {
  if (!target || /^(?:[a-z]+:)?\/\//i.test(target) || target.startsWith("mailto:")) return target;
  const [pathname, suffix = ""] = target.split(/(?=[?#])/u, 2);
  const source = from || "/";
  const fromDirectory = source.endsWith("/") ? source : path.posix.dirname(source);
  let result = path.posix.relative(fromDirectory, pathname || "/");
  if (!result) result = ".";
  if (!result.startsWith(".")) result = `./${result}`;
  if (pathname.endsWith("/") && !result.endsWith("/")) result += "/";
  return result + suffix;
}

function versionedAssetUrl(target, from) {
  const source = path.resolve(process.cwd(), target.replace(/^\/+/, ""));
  const digest = createHash("sha256").update(readFileSync(source)).digest("hex").slice(0, 10);
  return `${relativeUrl(target, from)}?v=${digest}`;
}

// Shared by the site build and tools/check-question-blocks.mjs so the question
// block rendering is verified against the exact pipeline the pages use.
export function createMarkdown() {
  const markdown = markdownIt({
    html: true,
    linkify: true,
    typographer: false,
  }).use(markdownItAnchor, {
    level: [2, 3, 4],
    slugify: slugifyHeading,
  }).use(markdownItKatex, {
    throwOnError: false,
    errorColor: "#b5462f",
    strict: "ignore",
    trust: false,
    enableBareBlocks: true,
    enableFencedBlocks: true,
  }).use(questionBlock);
  // Source coordinates let the desktop editor follow the paragraph being edited.
  markdown.core.ruler.push("editor-source-lines", (state) => {
    const leadingLines = state.src.match(/^\n*/u)[0].length;
    for (const token of state.tokens) {
      if (token.block && token.map && token.nesting !== -1 && token.type !== "inline") {
        token.attrSet("data-source-line", String(token.map[0] + 1 - leadingLines));
        token.attrSet("data-source-end", String(token.map[1] - leadingLines));
      }
    }
  });
  return markdown;
}

export default function (eleventyConfig) {
  eleventyConfig.addPlugin(syntaxHighlight);
  eleventyConfig.setDataDeepMerge(true);
  eleventyConfig.addGlobalData("noClaude", { licenses, groups, reference });
  eleventyConfig.on("eleventy.after", ({ directories, outputMode }) => {
    if (outputMode === "fs") return writeDownloads(path.join(directories.output, "no-claude"), SITE_URL);
  });

  const markdown = createMarkdown();
  eleventyConfig.setLibrary("md", markdown);
  eleventyConfig.addFilter("editorSourceRevision", (inputPath) => {
    const text = readFileSync(inputPath, "utf8").replace(/^\uFEFF/u, "").replaceAll("\r\n", "\n");
    const body = text.replace(/^---\n[\s\S]*?\n---\n?/u, "").replace(/^\n+/u, "");
    return createHash("sha256").update(body.trimEnd() + "\n").digest("hex");
  });

  const copies = {
    "./index.html": "index.html",
    "./history.html": "history.html",
    "./404.html": "404.html",
    "./index0.html": "index0.html",
    "./shop.html": "shop.html",
    "./assets": "assets",
    "./Admin": "Admin",
    "./Aim": "Aim",
    "./annex": "annex",
    "./Apps": "Apps",
    "./Article": "Article",
    "./codes": "codes",
    "./Docs": "Docs",
    "./news": "news",
    "./Proj": "Proj",
    "./Publicity": "Publicity",
    "./Services": "Services",
    "./courses": "courses",
    "./projects": "projects",
    "./stories/rearrange/assets": "stories/rearrange/assets",
    "./certificates": "certificates",
    "./CNAME": "CNAME",
    "./node_modules/katex/dist/katex.min.css": "assets/vendor/katex/katex.min.css",
    "./node_modules/katex/dist/fonts": "assets/vendor/katex/fonts",
    "./robots.txt": "robots.txt",
    "./site.webmanifest": "site.webmanifest",
    "./.nojekyll": ".nojekyll"
  };
  for (const [source, destination] of Object.entries(copies)) {
    eleventyConfig.addPassthroughCopy({ [source]: destination });
  }
  eleventyConfig.addWatchTarget("./assets/css/");
  eleventyConfig.addWatchTarget("./assets/js/");

  eleventyConfig.addCollection("posts", (collectionApi) =>
    collectionApi
      .getFilteredByGlob("./site/blog/posts/*.md")
      .filter((post) => !post.data.draft || process.env.ELEVENTY_RUN_MODE === "serve")
      .sort((a, b) => b.date - a.date)
  );
  const visibleProjectPages = (api) => api.getFilteredByGlob("./site/blog/projects/*/*.md")
    .filter((page) => page.url && (!page.data.draft || process.env.ELEVENTY_RUN_MODE === "serve"));
  eleventyConfig.addCollection("projects", (api) => visibleProjectPages(api)
    .filter((page) => path.basename(page.inputPath) === "index.md").sort((a, b) => b.date - a.date));
  eleventyConfig.addCollection("projectPages", visibleProjectPages);
  eleventyConfig.addCollection("searchableContent", (api) => [
    ...api.getFilteredByGlob("./site/blog/posts/*.md").filter((post) => !post.data.draft || process.env.ELEVENTY_RUN_MODE === "serve"),
    ...visibleProjectPages(api),
  ].sort((a, b) => b.date - a.date));
  eleventyConfig.addFilter("projectDocuments", (pages = [], id) => pages.filter((item) => item.data.projectId === id)
    .sort((a, b) => (path.basename(b.inputPath) === "index.md") - (path.basename(a.inputPath) === "index.md") || a.date - b.date));
  eleventyConfig.addCollection("tagList", (collectionApi) => {
    const tags = new Map();
    for (const post of collectionApi.getFilteredByGlob("./site/blog/posts/*.md")) {
      for (const tag of post.data.tags || []) {
        const key = normalizeTag(tag);
        if (key && !excludedTags.has(key) && !tags.has(key)) tags.set(key, tag);
      }
    }
    return [...tags.values()].sort((a, b) => a.localeCompare(b, "zh-CN"));
  });

  eleventyConfig.addFilter("dateDisplay", (value) =>
    new Intl.DateTimeFormat("zh-CN", {
      timeZone: "Asia/Shanghai",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(toDate(value)).replaceAll("/", ".")
  );
  eleventyConfig.addFilter("dateYear", (value) =>
    new Intl.DateTimeFormat("en", { timeZone: "Asia/Shanghai", year: "numeric" }).format(toDate(value))
  );
  eleventyConfig.addFilter("rfc3339", (value) => toDate(value).toISOString());
  eleventyConfig.addFilter("rssDate", (value) => toDate(value).toUTCString());
  eleventyConfig.addFilter("relativeUrl", relativeUrl);
  eleventyConfig.addFilter("versionedAssetUrl", versionedAssetUrl);
  eleventyConfig.addFilter("absoluteUrl", (value) => new URL(value, SITE_URL).toString());
  eleventyConfig.addFilter("json", (value) => JSON.stringify(value));
  eleventyConfig.addFilter("stripHtml", (value = "") => stripMathMarkup(value).replace(/<[^>]*>/gu, " ").replace(/\s+/gu, " ").trim());
  eleventyConfig.addFilter("xmlEscape", (value = "") => String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;"));
  eleventyConfig.addFilter("tagSlug", (value) => eleventyConfig.getFilter("slugify")(value));
  eleventyConfig.addFilter("postsByTag", (posts, tag) => {
    const wanted = normalizeTag(tag);
    return posts.filter((post) => (post.data.tags || []).some((item) => normalizeTag(item) === wanted));
  });
  eleventyConfig.addFilter("publicTags", (tags = []) => tags.filter((tag) => !excludedTags.has(normalizeTag(tag))));
  eleventyConfig.addFilter("readingTime", (content = "") => {
    const plain = stripMathMarkup(content).replace(/<[^>]*>/gu, " ");
    const cjk = (plain.match(/[\u3400-\u9fff]/gu) || []).length;
    const words = (plain.replace(/[\u3400-\u9fff]/gu, " ").match(/[\p{L}\p{N}_-]+/gu) || []).length;
    return Math.max(1, Math.ceil((cjk + words) / 300));
  });
  eleventyConfig.addFilter("relatedPosts", (posts, currentUrl, currentTags = []) => {
    const wanted = new Set(currentTags.filter((tag) => !excludedTags.has(tag)));
    return posts
      .filter((post) => post.url !== currentUrl)
      .map((post) => ({
        post,
        score: (post.data.tags || []).filter((tag) => wanted.has(tag)).length,
      }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score || b.post.date - a.post.date)
      .slice(0, 3)
      .map((entry) => entry.post);
  });
  eleventyConfig.addFilter("previousPost", (posts, currentUrl) => {
    const index = posts.findIndex((post) => post.url === currentUrl);
    return index >= 0 ? posts[index + 1] : null;
  });
  eleventyConfig.addFilter("nextPost", (posts, currentUrl) => {
    const index = posts.findIndex((post) => post.url === currentUrl);
    return index > 0 ? posts[index - 1] : null;
  });

  return {
    dir: {
      input: "site",
      includes: "_includes",
      data: "_data",
      output: "_site",
    },
    htmlTemplateEngine: "njk",
    markdownTemplateEngine: "njk",
    templateFormats: ["md", "njk", "html"],
  };
}
