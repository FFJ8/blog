const { site, names, entries } = window.blog;
const $ = (s) => document.querySelector(s),
  root = document.documentElement;
const esc = (s) =>
  String(s ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let views = {};
const paths = {
  eye: "M2 12Q12 -3 22 12Q12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  photo: "M3 4H21V20H3ZM4 18l5-6 4 4 3-4 5 6M15 8h.5",
  flower:
    "M12 6C6-2 2 7 7 10 0 11 3 19 9 16 6 23 18 23 15 16 22 20 24 11 17 10 22 5 16 0 12 6ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0",
  grid: "M3 3h7v7H3ZM14 3h7v7h-7ZM3 14h7v7H3ZM14 14h7v7h-7Z",
  list: "M4 6H20M4 12H20M4 18H20",
  frame: "M3 3H21V21H3ZM8 8h.1M16 8h.1M8 16h.1M16 16h.1",
  wave: "M2 9Q7 5 12 9T22 9M2 16Q7 12 12 16T22 16",
  records: "M2 19q3-6 6-1l2 1m0-1 1-5L19 5l4 4-8 8-5 1Zm7-11 4 4m-10 2 4 4",
  study: "M4 3h16v18H4zM8 8h8M8 12h8M8 16h5",
  projects:
    "M8 13C11 5 16 3 21 3c0 5-2 10-10 13ZM9 10H5l-3 4h6m6 1v4l-4 3v-6M6 18l-3 3M16 8h.1",
  dynamic: "M3 4h14v11H8l-5 3V4ZM20 9h1v12l-4-3h-6",
  tools:
    "M21 8a6 6 0 0 1-8 6L6 21a2.5 2.5 0 0 1-3-3l7-7a6 6 0 0 1 7-8l-4 4 4 4 4-4Z",
  navigation: "M2 10 22 3l-7 18-5-7-8-4Zm8 4L22 3M10 14v6l3-2",
  sun: "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon: "M21 14A9 9 0 0 1 10 3a9 9 0 1 0 11 11Z",
  home: "M3 10 12 3 21 10V21H15V14H9V21H3Z",
  menu: "M3 6H21M3 12H21M3 18H21",
  search: "M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6",
  palette:
    "M12 2a10 10 0 0 0 0 20c3 0 1-3 1-4.5S14 15 16 15h2c6 0 5-13-6-13ZM7 10h.5M11 6.5h.5M16 8h.5M7.5 15h.5",
  arrow: "M4 12H20M13 5l7 7-7 7",
  up: "M5 15l7-7 7 7",
  close: "M5 5l14 14M5 19 19 5",
  email: "M3 5H21V19H3ZM3 6l9 7 9-7",
  github:
    "M9 21v-3c-4 1-4-2-6-2m12 5v-3c0-1-.3-1.6-1-2 4-.6 6-2 6-6 0-1.4-.5-2.6-1.5-3.5.4-1 .4-2.3 0-3.5-2 0-3 1-4 1.5a12 12 0 0 0-5 0C8 3.5 7 3 5.5 3c-.4 1.2-.4 2.5 0 3.5A5 5 0 0 0 4 10c0 4 2 5.4 6 6-.7.4-1 1-1 2",
  post: "M4 3H20V21H4ZM4 9H20M4 15H20",
  category: "M2 19V5h7l2 3h11v11Z",
  tag: "M3 3h9l9 9-9 9-9-9Zm5 5h.1",
  clock: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2",
  edit: "M4 12a8 8 0 1 0 3-6L3 9m0-5v5h5",
  calendar: "M4 5H20V21H4ZM4 10H20M8 3V7M16 3V7",
  link: "M13 4h7v7M20 4 10 14M9 5H4V20H19V15",
  rocket:
    "M8 13C11 5 16 3 21 3c0 5-2 10-10 13ZM9 10H5l-3 4h6m6 1v4l-4 3v-6M6 18l-3 3M16 8h.1",
};
const icon = (k) =>
  '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
  paths[k] +
  '"/></svg>';
document
  .querySelectorAll("[data-icon]")
  .forEach((n) => (n.innerHTML = icon(n.dataset.icon)));
root.style.setProperty("--wall", $("#wall").style.backgroundImage);
const mobile = matchMedia("(max-width: 960px)"),
  reduce = matchMedia("(prefers-reduced-motion: reduce)");
const date = (t) => new Date(+t + 28800000).toISOString().slice(0, 10);
const stamp = (t) =>
  date(t) + " " + new Date(+t + 28800000).toISOString().slice(11, 16);
const center = $("#center"),
  frame = $("#frame");
$("#headline").textContent = $("#hero h1").textContent = site.banner[0];

const lines = [site.banner[1]].flat().filter(Boolean);
function subtitle(value) {
  $("#sub").textContent = $("#hero p").textContent = value;
}
if (lines.length && !reduce.matches) {
  let line = 0,
    n = 0,
    back = false;
  function type() {
    const chars = Array.from(lines[line]);
    n += back ? -1 : 1;
    subtitle(chars.slice(0, n).join(""));
    if (n === chars.length) {
      back = true;
      setTimeout(type, 2000);
      return;
    }
    if (n === 0) {
      line = (line + 1) % lines.length;
      back = false;
    }
    setTimeout(type, back ? 50 : 100);
  }
  type();
} else subtitle(lines[0] || "");

$("#bio").textContent = site.bio;
$("#notice").textContent = site.announcement;
$("#repo").href = $("#github").href = site.github;
$("#mail").href = $("#email").href = "mailto:" + site.email;
function enter() {
  frame.inert = false;
  document.body.classList.add("open");
  $("#intro").inert = true;
}
$("#go").onclick = $("#hint").onclick = enter;
const detail = entries.find(
  (e) => e.route === decodeURI(location.pathname).replace(/\/?$/, "/"),
);
const navType = performance.getEntriesByType("navigation")[0]?.type;
if (
  navType !== "reload" &&
  (document.referrer.startsWith(location.origin + "/") ||
    navType === "back_forward")
)
  enter();
const statusMap = {
  planning: "计划中",
  developing: "开发中",
  published: "已发布",
  archived: "已归档",
};
const href = (params) => "/#" + new URLSearchParams(params);
const pill = (text, obj) =>
  '<a class="tag" href="' + href(obj) + '">' + esc(text) + "</a>";
function card(p, full = false) {
  const cover =
    p.image && !full
      ? '<img class="cover" src="' +
        esc(p.image) +
        '" alt="' +
        esc(p.title) +
        '">'
      : "";
  const status = p.status
    ? '<span class="badge ' +
      (Object.hasOwn(statusMap, p.status) ? p.status : "") +
      '">' +
      (p.status === "published" ? icon("rocket") : "● ") +
      esc(Object.hasOwn(statusMap, p.status) ? statusMap[p.status] : p.status) +
      "</span>"
    : "";
  const title = p.title ? "<h2>" + esc(p.title) + "</h2>" : "";
  const tags = p.tags.map((t) => pill("# " + t, { tag: t })).join("");
  const links = p.links
    .map(
      (l) =>
        '<a class="action" target="_blank" rel="noopener noreferrer" href="' +
        esc(l.href) +
        '">' +
        icon(
          String(l.icon).includes("github")
            ? "github"
            : String(l.icon).includes("book")
              ? "post"
              : "link",
        ) +
        esc(l.label) +
        "</a>",
    )
    .join("");
  const more = full
    ? ""
    : '<a class="more" href="' +
      esc(p.route) +
      '" aria-label="查看详情 ' +
      esc(p.title || p.description || names[p.kind]) +
      '">查看详情 ›</a>';
  return (
    '<div class="card ' +
    (full ? "full" : "panel") +
    '">' +
    cover +
    status +
    '<div class="copy">' +
    (p.draft ? "草稿 · " : "") +
    title +
    '<div class="line">' +
    icon("calendar") +
    date(p.published) +
    (p.draft ? "" : '<span class="views" title="含 100–500 的随机初始值，之后每次浏览加 1">' + icon("eye") +
      '<span data-views="' + esc(p.route) + '">' + (views[p.route] ?? "—") + '</span></span>') +
    (p.category ? pill(p.category, { category: p.category }) : "") +
    tags +
    "</div>" +
    "<small>更新于 " +
    stamp(p.updated) +
    "</small>" +
    (p.description && (!full || p.description !== p.text.slice(0, 130))
      ? "<p>" + esc(p.description) + "</p>"
      : "") +
    '<div class="actions">' +
    links +
    more +
    "</div></div></div>"
  );
}

function display() {
  const q = new URLSearchParams(location.hash.slice(1)),
    kind = q.get("kind"),
    category = q.get("category"),
    tag = q.get("tag"),
    status = q.get("status");
  const active = detail?.kind || kind;
  document.body.classList.toggle(
    "landing",
    !detail && !kind && !tag && !category,
  );
  $("#nav").innerHTML = Object.entries({ home: "首页", ...names })
    .map(
      ([k, name]) =>
        '<a aria-label="' +
        name +
        '" class="' +
        ((active || "home") === k ? "selected" : "") +
        '" href="' +
        href(k === "home" ? {} : { kind: k }) +
        '">' +
        icon(k) +
        name +
        "</a>",
    )
    .join("");
  if (detail) {
    $("#list").hidden = true;
    $("article").hidden = false;
    $("#meta").innerHTML = card(detail, true);
    $("article").lang = detail.lang.replace("_", "-");
    return;
  }
  let rows = entries.filter((p) =>
    category
      ? p.category === category
      : tag
        ? p.tags.includes(tag)
        : kind
          ? p.kind === kind
          : !["navigation", "tools"].includes(p.kind),
  );
  if (!kind)
    rows.sort((a, b) => b.published - a.published || b.updated - a.updated);
  if (kind === "projects" && status)
    rows = rows.filter((p) => p.status === status);
  $("#filters").innerHTML =
    kind === "projects"
      ? Object.entries({ "": "全部", ...statusMap })
          .map(
            ([key, label]) =>
              '<a class="' +
              ((status || "") === key ? "selected" : "") +
              '" href="' +
              href({ kind, status: key }) +
              '">' +
              label +
              "</a>",
          )
          .join("")
      : category || tag
        ? pill((category ? "分类 · " + category : "# " + tag) + " ×", {})
        : "";
  const count = Math.ceil(rows.length / 4),
    page = Math.min(count || 1, Math.max(1, parseInt(q.get("page")) || 1));
  $("#grid").innerHTML =
    rows
      .slice((page - 1) * 4, page * 4)
      .map((p) => card(p))
      .join("") ||
    '<section class="panel empty">' +
      icon("post") +
      "<h2>" +
      (kind === "projects" && status
        ? "暂无此状态的项目"
        : kind
          ? "暂无" + esc(names[kind])
          : category || tag
            ? "暂无匹配内容"
            : "还没有新内容") +
      "</h2></section>";
  const pageLink = (n, label) => {
    q.set("page", n);
    return (
      '<a class="' +
      (n === page ? "selected" : "") +
      '" href="' +
      href(q) +
      '">' +
      label +
      "</a>"
    );
  };
  let numbers = "";
  for (let n = 1; n <= count; n++)
    if (n === 1 || n === count || Math.abs(n - page) < 3)
      numbers += pageLink(n, n);
    else if (Math.abs(n - page) === 3) numbers += "…";
  $("#pages").innerHTML =
    count > 1
      ? (page > 1 ? pageLink(page - 1, "‹") : "") +
        numbers +
        (page < count ? pageLink(page + 1, "›") : "")
      : "";
  center.scrollTop = 0;
}
let homeMotion = [];
function pullDownHome() {
  if (reduce.matches || !document.body.classList.contains("landing")) return;
  const hero = $("#hero");
  const offset = frame.offsetTop;
  if (!hero.offsetHeight || offset <= 0) return;
  // Move the banner and content together, leaving the fixed nav and drawer alone.
  const parts = [hero, $("#frame main")];
  if (!mobile.matches) parts.push($("#left"), $("#right"));
  homeMotion = parts.map(part => part.animate(
    [{ translate: "0 -" + offset + "px" }, { translate: "0 0" }],
    { duration: 560, easing: "cubic-bezier(.22,.75,.25,1)" },
  ));
}
display();
window.addEventListener("hashchange", () => {
  if (!detail) {
    for (const motion of homeMotion) motion.cancel();
    homeMotion = [];
    const returning = !document.body.classList.contains("landing") && !location.hash;
    display();
    if (returning) pullDownHome();
    window.scrollTo(0, location.hash.includes("page=") ? frame.offsetTop : 0);
  }
});
window.onscroll = center.onscroll = () =>
  ($("#top").hidden = center.scrollTop + scrollY < 120);
$("#top").onclick = () => {
  for (const el of [window, center])
    el.scrollTo({ top: 0, behavior: reduce.matches ? "auto" : "smooth" });
};
$("#nav").addEventListener("click", (e) => {
  if (e.target.closest("a")?.getAttribute("href") === "/#") $("#top").click();
});
$("#year").textContent = date(Date.now()).slice(0, 4);
const quick = $("#quick"),
  matches = $("#matches");
function lookup() {
  renderMatches();
  matches.hidden = !quick.value.trim();
}
quick.oninput = quick.onfocus = lookup;
quick.onkeydown = (e) => {
  if (e.key === "Escape") {
    matches.hidden = true;
    quick.blur();
  }
  if (e.key === "Enter" || e.key === "ArrowDown") {
    e.preventDefault();
    matches.querySelector("a")?.focus();
  }
};
document.addEventListener("pointerdown", (e) => {
  if (!e.target.closest("#search")) matches.hidden = true;
});
$("#search").addEventListener("focusout", (e) => {
  if (!$("#search").contains(e.relatedTarget)) matches.hidden = true;
});
$("#theme").onclick = () => {
  prefs.mode = root.classList.contains("dark") ? "浅色" : "深色";
  apply();
};
function renderMatches() {
  const term = quick.value.trim().toLowerCase();
  matches.innerHTML = term
    ? entries
        .filter((p) =>
          [p.title, p.description, p.text, p.category, ...p.tags]
            .join(" ")
            .toLowerCase()
            .includes(term),
        )
        .map(
          (p) =>
            '<a href="' +
            esc(p.route) +
            '"><small>' +
            names[p.kind] +
            " · " +
            date(p.published) +
            "</small><br>" +
            esc(p.title || p.description || "图片") +
            "</a>",
        )
        .join("") || "没有匹配的内容"
    : "";
}
const live = entries.filter((p) => !p.draft);
const latest = live.reduce((a, p) => Math.max(a, p.updated), 0);
$("#numbers").innerHTML = [
  ["post", "文章", live.length],
  [
    "category",
    "分类",
    new Set(live.map((p) => p.category).filter(Boolean)).size,
  ],
  ["tag", "标签", new Set(live.flatMap((p) => p.tags)).size],
  ["eye", "浏览量", '<span id="totalViews" title="所有已发布帖子的显示值之和，含每帖 100–500 的随机初始值">—</span>'],
  ["clock", "运行时间", '<span id="elapsed"></span>'],
  ["edit", "最后文章更新", latest ? stamp(latest) : "—"],
]
  .map(([k, t, v]) => "<div>" + icon(k) + t + "<b>" + v + "</b></div>")
  .join("");
async function countPage() {
  if (["localhost", "127.0.0.1"].includes(location.hostname) && location.port !== "4173") return;
  if (detail?.draft || (!detail && location.pathname !== "/")) return;
  try {
    const res = await fetch("/api/views", {
      method: "POST",
      headers: { "X-View-Path": encodeURIComponent(detail?.route || "/") },
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = await res.json();
    views = data.posts;
    $("#totalViews").textContent = data.total;
    document.querySelectorAll("[data-views]").forEach((item) => {
      item.textContent = views[item.dataset.views] ?? 0;
    });
    for (const p of live) views[p.route] ??= 0;
  } catch { /* Statistics are optional when offline. */ }
}
if (document.prerendering)
  document.addEventListener("prerenderingchange", countPage, { once: true });
else countPage();
function tick() {
  const s = Math.max(
    0,
    Math.floor((Date.now() - Date.parse(site.started)) / 1000),
  );
  $("#elapsed").textContent =
    Math.floor(s / 86400) +
    "天 " +
    new Date(s * 1000).toISOString().slice(11, 19);
}
tick();
setInterval(tick, 1000);
const counts = {};
live.forEach((p) => {
  const d = date(p.published);
  counts[d] = (counts[d] || 0) + 1;
});
let today = date(Date.now());
setInterval(() => {
  if (today !== date(Date.now())) {
    today = date(Date.now());
    calendar();
  }
}, 60000);
let year = +today.slice(0, 4),
  month = +today.slice(5, 7) - 1;
function calendar() {
  const first = new Date(Date.UTC(year, month, 1));
  year = first.getUTCFullYear();
  month = first.getUTCMonth();
  $("#month").innerHTML =
    '<button aria-label="上个月">‹</button>' +
    year +
    "年" +
    (month + 1) +
    '月<button aria-label="下个月">›</button>';
  $("#month button").onclick = () => {
    month--;
    calendar();
  };
  $("#month button:last-child").onclick = () => {
    month++;
    calendar();
  };
  let days = [..."日一二三四五六"]
    .map((s) => "<small>" + s + "</small>")
    .join("");
  for (
    let n = 1 - first.getUTCDay();
    n <= new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    n++
  ) {
    const key = new Date(Date.UTC(year, month, n)).toISOString().slice(0, 10);
    days +=
      n < 1
        ? "<i></i>"
        : '<span title="' +
          key +
          " · " +
          (counts[key] || 0) +
          ' 条" class="' +
          (key === today ? "today " : "") +
          (counts[key] ? "has" : "") +
          '">' +
          n +
          "</span>";
  }
  $("#dates").innerHTML = days;
  let heat = "";
  for (let m = 0; m < 12; m++) heat += "<small>" + (m + 1) + "</small>";
  for (let w = 0; w < 4; w++)
    for (let m = 0; m < 12; m++) {
      let total = 0;
      for (
        let n = w * 7 + 1;
        n <=
        (w === 3
          ? new Date(Date.UTC(year, m + 1, 0)).getUTCDate()
          : (w + 1) * 7);
        n++
      )
        total +=
          counts[new Date(Date.UTC(year, m, n)).toISOString().slice(0, 10)] ||
          0;
      heat +=
        '<i style="opacity:' +
        Math.min(1, 0.09 + total * 0.23) +
        '" title="' +
        (m + 1) +
        "月 第" +
        (w + 1) +
        "段 · " +
        total +
        ' 条"></i>';
    }
  $("#heat").innerHTML = heat;
}
calendar();
function moveAside() {
  for (const [id, slot] of [
    ["stats", "phoneStats"],
    ["cal", "phoneCal"],
  ])
    $(mobile.matches ? "#" + slot : "#right").append($("#" + id));
  frame.classList.remove("drawer");
}
moveAside();
mobile.onchange = moveAside;
$("#menu").onclick = () => frame.classList.add("drawer");
$("#shade").onclick = () => frame.classList.remove("drawer");
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") frame.classList.remove("drawer");
});
let touch;
document.addEventListener(
  "touchstart",
  (e) => {
    touch = e.touches[0];
  },
  { passive: true },
);
document.addEventListener(
  "touchend",
  (e) => {
    if (
      !touch ||
      !mobile.matches ||
      frame.inert ||
      $("#prefs:popover-open") ||
      e.target.closest("nav,pre,input,table")
    )
      return;
    const dx = e.changedTouches[0].clientX - touch.clientX,
      dy = e.changedTouches[0].clientY - touch.clientY;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6)
      frame.classList.toggle("drawer", dx > 0);
  },
  { passive: true },
);
const defaults = {
  hue: site.hue,
  mode: "自动",
  layout: "双列",
  border: false,
  tint: true,
  wall: "横幅",
  fullscreen: "经典",
  title: true,
  wave: true,
  blur: 2,
  opacity: 48,
  card: 94,
  gradient: true,
  petals: site.petals,
  clicks: site.clicks,
};
let prefs = {
  ...defaults,
  ...JSON.parse(localStorage.getItem("appearance") || "{}"),
};
if (!prefs.hueVersion && prefs.hue === 165) prefs.hue = defaults.hue;
prefs.hueVersion = 1;
if (!prefs.bannerVersion) {
  prefs.bannerVersion = 1;
  if (prefs.wall === "叠加") prefs.wall = "横幅";
}
const dark = matchMedia("(prefers-color-scheme: dark)");
function apply() {
  root.classList.toggle(
    "dark",
    prefs.mode === "深色" || (prefs.mode === "自动" && dark.matches),
  );
  const night = root.classList.contains("dark");
  $("#theme").innerHTML = icon(night ? "moon" : "sun");
  $("#theme").title = night ? "切换至浅色" : "切换至深色";
  root.dataset.wall = prefs.wall;
  root.classList.toggle("single", prefs.layout === "单列");
  root.classList.toggle("tint", prefs.tint);
  root.classList.toggle("border", prefs.border);
  root.classList.toggle("gradient", prefs.gradient);
  root.classList.toggle("waves", prefs.wave);
  root.classList.toggle("large", prefs.fullscreen === "沉浸");
  for (const [k, v] of Object.entries({
    h: prefs.hue,
    blur: prefs.blur + "px",
    opacity: prefs.opacity + "%",
    card: prefs.card + "%",
  }))
    root.style.setProperty("--" + k, v);
  $("#hero").classList.toggle("no-title", !prefs.title);
  $("#petals").hidden = !prefs.petals || reduce.matches;
  localStorage.setItem("appearance", JSON.stringify(prefs));
}
dark.onchange = apply;
apply();
if (navType === "navigate" && !location.hash && !detail &&
    document.referrer.startsWith(location.origin + "/") &&
    new URL(document.referrer).pathname !== "/") {
  pullDownHome();
}
const tabs = {
  外观: {
    mode: ["显示模式", "自动", "浅色", "深色"],
    hue: ["主题色相", 0, 360],
    layout: ["卡片布局", "单列", "双列"],
    tint: ["卡片跟随主题色"],
    border: ["卡片边框和阴影"],
  },
  壁纸: {
    wall: ["壁纸模式", "横幅", "全屏", "叠加", "关闭"],
    fullscreen: ["全屏布局", "经典", "沉浸"],
    blur: ["背景模糊", 0, 20],
    opacity: ["背景遮罩", 0, 100],
    card: ["卡片不透明度", 30, 100],
    title: ["横幅文字"],
    wave: ["波浪动画"],
  },
  特效: { petals: ["樱花飘落"], clicks: ["点击特效"], gradient: ["渐变过渡"] },
};
const panel = $("#prefs");
const groups = {
  外观: [
    ["主题色相", "hue"],
    ["文章布局", "layout"],
    ["卡片样式", "border", "tint"],
    ["显示模式", "mode"],
  ],
  壁纸: [
    ["壁纸模式", "wall"],
    ["全屏布局", "fullscreen"],
    ["叠加设置", "blur", "opacity", "card"],
    ["壁纸设置", "title", "wave"],
  ],
  特效: [["特效设置", "petals", "clicks", "gradient"]],
};
const symbols = {
  外观: "palette",
  壁纸: "photo",
  特效: "flower",
  border: "frame",
  tint: "palette",
  title: "study",
  wave: "wave",
  petals: "flower",
  clicks: "sun",
  gradient: "palette",
};
let current = "外观";
function renderOptions() {
  const settings = tabs[current];
  $("#options").innerHTML = groups[current]
    .map(([name, ...keys]) => {
      const reset = keys.some((k) => prefs[k] !== defaults[k])
        ? '<button class="undo" aria-label="重置' +
          name +
          '" data-reset="' +
          keys.join(",") +
          '">' +
          icon("edit") +
          "</button>"
        : "";
      const controls = keys
        .map((k) => {
          const [label, ...values] = settings[k];
          if (!values.length)
            return (
              '<label class="switch">' +
              icon(symbols[k]) +
              label +
              '<input type="checkbox" data-setting="' +
              k +
              '" ' +
              (prefs[k] ? "checked" : "") +
              "></label>"
            );
          if (typeof values[0] === "number")
            return (
              '<label class="slider">' +
              (k === "hue" ? "" : label) +
              '<input aria-label="' +
              label +
              '" type="range" data-setting="' +
              k +
              '" min="' +
              values[0] +
              '" max="' +
              values[1] +
              '" value="' +
              prefs[k] +
              '"><output>' +
              prefs[k] +
              "</output></label>"
            );
          return (
            '<div class="choices">' +
            values
              .map(
                (v) =>
                  '<button data-setting="' +
                  k +
                  '" value="' +
                  v +
                  '" aria-pressed="' +
                  (v === prefs[k]) +
                  '">' +
                  (k === "layout"
                    ? icon(v === "单列" ? "list" : "grid") +
                      (v === "单列" ? "列表" : "网格")
                    : v) +
                  "</button>",
              )
              .join("") +
            "</div>"
          );
        })
        .join("");
      return "<section><h3>" + name + reset + "</h3>" + controls + "</section>";
    })
    .join("");
}
function tab(name) {
  current = name;
  $("#tabs").innerHTML = Object.keys(groups)
    .map(
      (k) =>
        '<button data-tab="' +
        k +
        '" aria-pressed="' +
        (k === name) +
        '">' +
        icon(symbols[k]) +
        k +
        "</button>",
    )
    .join("");
  renderOptions();
  panel.scrollTop = 0;
}
panel.oninput = (e) => {
  const el = e.target,
    k = el.dataset.setting;
  if (!k) return;
  prefs[k] = el.type === "range" ? +el.value : el.checked;
  if (el.type === "range") el.nextElementSibling.textContent = el.value;
  apply();
};
panel.onchange = (e) => {
  const key = e.target.dataset.setting;
  if (key) {
    renderOptions();
    panel
      .querySelector('[data-setting="' + key + '"]')
      .focus({ preventScroll: true });
  }
};
panel.onclick = (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  const { tab: page, reset, setting } = button.dataset;
  if (page) {
    tab(page);
    return;
  }
  if (button.id === "reset") {
    prefs = { ...defaults, bannerVersion: 1 };
    apply();
    tab("外观");
    return;
  }
  if (reset) for (const k of reset.split(",")) prefs[k] = defaults[k];
  if (setting) prefs[setting] = button.value;
  apply();
  renderOptions();
};
panel.addEventListener("beforetoggle", (e) => {
  if (e.newState === "open") tab("外观");
});

for (let i = 0; i < 22; i++) {
  const leaf = document.createElement("i");
  leaf.style.cssText =
    "left:" +
    Math.random() * 100 +
    "%;animation-duration:" +
    (10 + Math.random() * 14) +
    "s;animation-delay:-" +
    Math.random() * 24 +
    "s";
  $("#petals").append(leaf);
}
document.addEventListener("click", (e) => {
  if (!prefs.clicks || reduce.matches) return;
  const dot = document.createElement("i");
  dot.className = "burst";
  dot.style.left = e.clientX + "px";
  dot.style.top = e.clientY + "px";
  document.body.append(dot);
  setTimeout(() => dot.remove(), 600);
});

// Keep the original poster until the first frame is ready.
function loadWallpaper() {
  if (reduce.matches || navigator.connection?.saveData || root.dataset.wall === "关闭") return;
  import("/wall/live.js").catch(err => console.warn("Static wallpaper fallback", err));
}
loadWallpaper();
reduce.addEventListener("change", loadWallpaper);
new MutationObserver(loadWallpaper).observe(root, {attributes:true, attributeFilter:["data-wall"]});
