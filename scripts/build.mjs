import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { parse } from "yaml";
import Markdown from "markdown-it";
import site from "../src/config/siteConfig.ts";
const read = (f) => fs.readFileSync(f, "utf8");
const media = JSON.parse(read("src/media.json"));
const md = new Markdown({ linkify: true, breaks: true });
const names = {
  records: "记录",
  study: "学习",
  projects: "项目",
  dynamic: "动态",
  tools: "工具",
  navigation: "导航",
};
const preview = process.argv.includes("--preview");
const out = preview ? ".local/preview" : "dist";
const put = (name, body) => {
  const f = path.join(out, name);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, body);
};
function url(v, dir = "") {
  if (!v) return "";
  if (/^https?:\/\//i.test(v)) return v;
  let file = decodeURI(v);
  if (!file.startsWith("/")) file = path.posix.resolve("/" + dir, file);
  if (media[file]) return "/media/" + media[file];
  if (preview && file.startsWith("/images/") && fs.existsSync("." + file)) {
    put(file, fs.readFileSync("." + file));
    return encodeURI(file);
  }
  if (file.startsWith("/images/"))
    throw Error("请先上传图片 " + file + " (npm run media)");
  if (file.startsWith("/src/content/")) {
    if (!/\.(png|webp|avif|jpe?g|gif)$/i.test(file))
      throw Error("仅允许相对路径引用图片 " + file);
    const dest = file.slice(4);
    put(dest, fs.readFileSync(file.slice(1)));
    return encodeURI(dest);
  }
  if (!v.startsWith("/") || v.startsWith("//")) throw Error("无效链接 " + v);
  return v;
}
function date(s, file) {
  const v = String(s).trim().replace(" ", "T");
  const d = new Date(
    v +
      (/^\d{4}-\d\d-\d\d$/.test(v)
        ? "T00:00:00+08:00"
        : /([+-]\d\d:\d\d|Z)$/.test(v)
          ? ""
          : "+08:00"),
  );
  if (!Number.isFinite(+d)) throw Error(file + " 日期无效 " + s);
  return +d;
}
async function render(file, body, dir) {
  let html;
  if (file.endsWith(".mdx")) {
    const { evaluate } = await import("@mdx-js/mdx");
    const runtime = await import("preact/jsx-runtime");
    const { renderToString } = await import("preact-render-to-string");
    const page = await evaluate(body, {
      ...runtime,
      baseUrl: new URL("../" + file, import.meta.url),
    });
    html = renderToString(runtime.jsx(page.default, {}));
  } else html = md.render(body);
  return html.replace(
    /<img\b([^>]*?)src="([^"]+)"/g,
    (_, attr, src) =>
      '<img loading="lazy"' +
      attr +
      'src="' +
      url(src, dir).replaceAll('"', "%22") +
      '"',
  );
}
// Pages may check out a single commit. Fetch history so unchanged files keep their dates.
if (
  process.env.CF_PAGES &&
  execFileSync("git", ["rev-parse", "--is-shallow-repository"], {
    encoding: "utf8",
  }).trim() === "true"
) {
  try {
    execFileSync("git", ["fetch", "--unshallow", "--quiet"], {
      timeout: 30000,
    });
  } catch {
    console.warn("无法获取完整 Git 历史，将优先使用同步时记录的文件日期");
  }
}
const shallow =
  execFileSync("git", ["rev-parse", "--is-shallow-repository"], {
    encoding: "utf8",
  }).trim() === "true";
const history =
  shallow && fs.existsSync("src/dates.json")
    ? JSON.parse(read("src/dates.json"))
    : {};
const entries = [],
  bodies = new Map();
fs.rmSync(out, { recursive: true, force: true });
fs.cpSync("public", out, {
  recursive: true,
  filter: file => path.resolve(file) !== path.resolve("public/wall") &&
    path.resolve(file) !== path.resolve("public/clara-lowered.png"),
});
// Only the single-thread encoder runs in the image tool's dedicated worker.
for (const file of ["meta.js", "codec/enc/avif_enc.js", "codec/enc/avif_enc.wasm", "LICENSE"]) {
  put("tools/avif/" + path.basename(file), fs.readFileSync("node_modules/@jsquash/avif/" + file));
}

site.avatar = url(site.avatar);
site.background = url(site.background);
for (const kind in names) {
  const root = "src/content/" + kind;
  for (const item of fs.readdirSync(root, { recursive: true })) {
    if (!/\.mdx?$/.test(item)) continue;
    const file = root + "/" + item.replaceAll("\\", "/"),
      dir = path.posix.dirname(file);
    const match = read(file)
      .replace(/^\uFEFF/, "")
      .replaceAll("\r\n", "\n")
      .match(/^---\n([\s\S]*?)\n---[ \t]*(?:\n|$)([\s\S]*)$/);
    if (!match) throw Error(file + " 缺少 Frontmatter");
    const p = parse(match[1]);
    if (p.draft && !preview) continue;
    const slug = String(p.slug || path.basename(item).replace(/\.mdx?$/, ""));
    if (!/^[\p{L}\p{N}_-]+$/u.test(slug))
      throw Error(file + " 请填写有效 slug（文字、数字、- 或 _）");
    const route = "/" + kind + "/" + slug + "/";
    if (bodies.has(route)) throw Error("重复地址 " + route);
    const html = await render(file, match[2], dir);
    bodies.set(route, html);
    const text = html
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    const published = date(p.published, file);
    const git =
      history[file] ||
      execFileSync("git", ["log", "-1", "--format=%cI", "--", file], {
        encoding: "utf8",
      }).trim();
    const updated = p.updated
      ? date(p.updated, file)
      : git
        ? date(git, file)
        : published;
    if (p.tags && !Array.isArray(p.tags)) throw Error(file + " tags 须为数组");
    const links = (p.link || []).map((l) => ({
      label: l.label || l.value,
      icon: l.icon,
      href: url(l.value),
    }));
    entries.push({
      route,
      kind,
      title: p.title || "",
      description: p.description || text.slice(0, 130),
      text,
      autoCover: !p.image,
      image: p.image
        ? url(p.image, dir)
        : html.match(/<img[^>]*src="([^"]+)"/)?.[1],
      tags: p.tags || [],
      category: p.category || "",
      published,
      updated,
      order: Number(p.order || 0),
      links,
      status: kind === "projects" ? p.status : "",
      lang: p.lang || "zh_CN",
      draft: !!p.draft,
    });
  }
}
entries.sort(
  (a, b) =>
    b.order - a.order || b.published - a.published || b.updated - a.updated,
);
const data =
  "window.blog=" +
  JSON.stringify({ site, names, entries }).replaceAll("<", "\\u003c");
function asset(name, source) {
  const hash = createHash("sha256").update(source).digest("hex").slice(0, 16);
  const file = "assets/" + name.replace(".", "." + hash + ".");
  put(file, source);
  return "/" + file;
}
const shell = read("src/ui/index.html")
  .replace("/style.css", asset("style.css", read("src/ui/style.css")))
  .replace("/app.js", asset("app.js", read("src/ui/app.js")))

  .replaceAll("SITE_NAME", md.utils.escapeHtml(site.name))
  .replaceAll(
    "WALLPAPER",
    site.background.replaceAll("'", "%27").replaceAll('"', "%22"),
  )
  .replaceAll("AVATAR", md.utils.escapeHtml(site.avatar))
  .replace("<!--blog-data-->", () => data);
put("index.html", shell.replace("<!--body-->", ""));
for (const [route, html] of bodies) {
  const p = entries.find((e) => e.route === route);
  put(
    route + "index.html",
    shell
      .replace(
        "<title>",
        "<title>" + md.utils.escapeHtml(p.title || names[p.kind]) + " · ",
      )
      .replace("<!--body-->", () => html),
  );
}

const routes = JSON.stringify(["/", ...entries.filter(p => !p.draft).map(p => p.route)]);
put("_worker.js", "const viewRoutes = new Set(" + routes + ");\n" + read("src/media-worker.js"));
put(
  "_routes.json",
  JSON.stringify({ version: 1, include: ["/media/*", "/api/views"], exclude: [] }),
);
console.log(entries.length + " 条内容，输出至 " + out);

// 订阅与站点地图只读取公开内容
const origin = "https://jjyxw.top/";
const xml = (v) => md.utils.escapeHtml(String(v));
const title = xml(site.name);
const iso = (t) => new Date(t).toISOString();
const items = entries
  .filter((p) => !p.draft)
  .sort((a, b) => b.published - a.published);
const addr = (p) => xml(new URL(p.route, origin).href);
const caption = (p) =>
  xml(
    p.title ||
      p.description.slice(0, 60) ||
      names[p.kind] + " · " + iso(p.published).slice(0, 10),
  );
const declaration = '<?xml version="1.0" encoding="UTF-8"?>\n';
put(
  "rss.xml",
  declaration +
    '<rss version="2.0"><channel><title>' +
    title +
    "</title><link>" +
    origin +
    "</link><description>" +
    title +
    " · 最新内容</description>" +
    items
      .map(
        (p) =>
          "<item><title>" +
          caption(p) +
          "</title><link>" +
          addr(p) +
          "</link><guid>" +
          addr(p) +
          "</guid><pubDate>" +
          new Date(p.published).toUTCString() +
          "</pubDate><description>" +
          xml(p.description) +
          "</description></item>",
      )
      .join("") +
    "</channel></rss>",
);
const updated = items.reduce(
  (v, p) => Math.max(v, p.updated),
  Date.parse(site.started),
);
put(
  "atom.xml",
  declaration +
    '<feed xmlns="http://www.w3.org/2005/Atom"><title>' +
    title +
    "</title><id>" +
    origin +
    "</id><author><name>" +
    title +
    "</name></author><updated>" +
    iso(updated) +
    '</updated><link rel="self" href="' +
    origin +
    'atom.xml"/><link href="' +
    origin +
    '"/>' +
    items
      .map(
        (p) =>
          "<entry><title>" +
          caption(p) +
          "</title><id>" +
          addr(p) +
          '</id><link href="' +
          addr(p) +
          '"/><updated>' +
          iso(p.updated) +
          "</updated><published>" +
          iso(p.published) +
          "</published><summary>" +
          xml(p.description) +
          "</summary></entry>",
      )
      .join("") +
    "</feed>",
);
put(
  "sitemap.xml",
  declaration +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' +
    origin +
    "</loc></url>" +
    items
      .map(
        (p) =>
          "<url><loc>" +
          addr(p) +
          "</loc><lastmod>" +
          iso(p.updated) +
          "</lastmod></url>",
      )
      .join("") +
    "</urlset>",
);
