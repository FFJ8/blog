import { encode } from "./qr-core.js";
const el = (id) => document.getElementById(id);
let page = "qr",
  logo = "",
  svg = "",
  timer;
const msg = (s) => (el("gmsg").textContent = s);
const canvas = el("gcanvas"),
  ctx = canvas.getContext("2d");
function save(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function clear() {
  el("gout").value = "";
  msg("");
  el("make").textContent = page === "uid" ? "生成 UUID" : "生成随机数";
  el("savetxt").hidden = page !== "uid";
  el("copytext").disabled = el("savetxt").disabled = true;
}
for (const btn of document.querySelectorAll("#gen [data-page]"))
  btn.onclick = () => {
    page = btn.dataset.page;
    for (const b of document.querySelectorAll("#gen [data-page]")) {
      b.setAttribute("aria-pressed", b === btn);
      el("g" + b.dataset.page).hidden = b !== btn;
    }
    el("gbatch").hidden = page === "qr";
    clear();
  };
function payload() {
  const type = el("gtype").value,
    raw = el("gtext").value;
  if (type === "text") return raw;
  if (type === "url") {
    if (!raw.trim()) return "";
    try {
      const u = new URL(raw.trim());
      if (["http:", "https:"].includes(u.protocol)) return u.href;
    } catch {}
    throw Error("请填写以 https:// 或 http:// 开头的网址");
  }
  const escape = (s) => s.replace(/[\\;,":]/g, "\\$&");
  const auth = el("auth").value,
    ssid = el("ssid").value,
    pass = el("wpwd").value;
  if (!ssid) return "";
  if (auth !== "nopass" && !pass) throw Error("请输入 Wi-Fi 密码");
  return (
    "WIFI:T:" +
    auth +
    ";S:" +
    escape(ssid) +
    ";" +
    (auth === "nopass" ? "" : "P:" + escape(pass) + ";") +
    ";"
  );
}
function ready(ok) {
  canvas.hidden = !ok;
  el("gempty").hidden = ok;
  for (const id of ["gpng", "gsvg", "gcopy"]) el(id).disabled = !ok;
}
function draw() {
  clearTimeout(timer);
  ready(false);
  msg("");
  const size = +el("gsize").value,
    fg = el("gfg").value,
    bg = el("gbg").value,
    transparent = el("clearbg").checked;
  el("gpx").textContent = size + " px";
  el("gbg").disabled = transparent;
  el("passrow").hidden = el("auth").value === "nopass";
  el("gecc").disabled = !!logo;
  el("unlogo").hidden = !logo && !el("glogo").value;
  el("gnote").textContent = logo
    ? "Logo 已启用 H 级容错，分享前请试扫。"
    : "建议深色前景搭配浅色背景。";
  try {
    const content = payload();
    if (!content) return;
    if (!transparent && fg === bg) throw Error("前景色和背景色不能相同");
    let qr;
    try {
      qr = encode(content, { border: 4, ecc: logo ? "H" : el("gecc").value });
    } catch {
      throw Error("内容过长，请减少字数");
    }
    const n = qr.size;
    if (size < n * 2) throw Error("二维码较密，请调大图片尺寸");
    canvas.width = canvas.height = size;
    let body = "";
    if (!transparent) {
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, size, size);
      body = '<rect width="100%" height="100%" fill="' + bg + '"/>';
    }
    let d = "";
    ctx.fillStyle = fg;
    const px = (i) => Math.round((i * size) / n);
    qr.data.forEach((row, y) => {
      for (let x = 0; x < n; x++) {
        if (!row[x]) continue;
        let end = x + 1;
        while (row[end]) end++;
        d += "M" + x + " " + y + "h" + (end - x) + "v1H" + x + "Z";
        ctx.fillRect(px(x), px(y), px(end) - px(x), px(y + 1) - px(y));
        x = end - 1;
      }
    });
    body += '<path fill="' + fg + '" d="' + d + '"/>';
    if (logo) {
      const w = (n - 8) * 0.18,
        a = (n - w) / 2;
      ctx.fillStyle = "#fff";
      ctx.fillRect(
        (a * size) / n,
        (a * size) / n,
        (w * size) / n,
        (w * size) / n,
      );
      ctx.drawImage(
        logo,
        (a * size) / n,
        (a * size) / n,
        (w * size) / n,
        (w * size) / n,
      );
      body +=
        '<rect x="' +
        a +
        '" y="' +
        a +
        '" width="' +
        w +
        '" height="' +
        w +
        '" fill="white"/><image x="' +
        a +
        '" y="' +
        a +
        '" width="' +
        w +
        '" height="' +
        w +
        '" href="' +
        logo.toDataURL() +
        '"/>';
    }
    svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      size +
      '" height="' +
      size +
      '" viewBox="0 0 ' +
      n +
      " " +
      n +
      '" shape-rendering="crispEdges">' +
      body +
      "</svg>";
    ready(true);
  } catch (e) {
    msg(e.message);
  }
}
el("gtype").onchange = () => {
  const wifi = el("gtype").value === "wifi";
  el("gwifi").hidden = !wifi;
  el("gtext").hidden = wifi;
  el("gtext").placeholder =
    el("gtype").value === "url" ? "https://jjyxw.top" : "输入文字，即时预览";
  draw();
};
el("gqr").oninput = () => {
  ready(false);
  clearTimeout(timer);
  timer = setTimeout(draw, 90);
};
el("glogo").onchange = async () => {
  const file = el("glogo").files[0];
  logo = "";
  if (!file) return draw();
  try {
    const img = await createImageBitmap(file);
    if (file !== el("glogo").files[0]) {
      img.close();
      return;
    }
    logo = document.createElement("canvas");
    logo.width = logo.height = 256;
    const scale = 224 / Math.max(img.width, img.height),
      w = img.width * scale,
      h = img.height * scale;
    logo.getContext("2d").drawImage(img, (256 - w) / 2, (256 - h) / 2, w, h);
    img.close();
    draw();
  } catch {
    draw();
    msg("无法读取 Logo，请更换图片");
  }
};
el("unlogo").onclick = () => {
  el("glogo").value = "";
  logo = "";
  draw();
};
el("gsvg").onclick = () =>
  save(new Blob([svg], { type: "image/svg+xml" }), "qr.svg");
el("gpng").onclick = () => canvas.toBlob((b) => save(b, "qr.png"));
el("gcopy").onclick = async () => {
  try {
    await navigator.clipboard.write([
      new ClipboardItem({
        "image/png": new Promise((resolve) => canvas.toBlob(resolve)),
      }),
    ]);
    msg("已复制图片");
  } catch {
    msg("浏览器未允许复制，请下载 PNG");
  }
};
draw();
// 拒绝采样，避免取模偏差。
const pool = new Uint32Array(256);
let index = 0;
function random(n) {
  const limit = 2 ** 32 - (2 ** 32 % n);
  for (;;) {
    if (!index) {
      crypto.getRandomValues(pool);
      index = pool.length;
    }
    const x = pool[--index];
    if (x < limit) return x % n;
  }
}
function numbers(count) {
  const digits = el("digits").valueAsNumber;
  if (!Number.isInteger(digits) || digits < 0 || digits > 6)
    throw Error("小数位数应为 0 到 6 的整数");
  function scaled(id) {
    const s = el(id).value;
    if (!/^-?\d+(\.\d+)?$/.test(s) || (s.split(".")[1]?.length || 0) > digits)
      throw Error("请填写有效范围，小数位数需覆盖上下限的精度");
    const [whole, frac = ""] = s.split(".");
    return Number(whole + frac.padEnd(digits, "0"));
  }
  const min = scaled("gmin"),
    max = scaled("gmax"),
    span = max - min + 1;
  if (min > max) throw Error("最小值不能大于最大值");
  if (Math.max(Math.abs(min), Math.abs(max)) > 1e14 || span > 2 ** 32)
    throw Error("范围过大，请缩小范围或减少小数位数");
  const repeat = el("repeat").checked;
  if (!repeat && count > span)
    throw Error("不重复时最多生成 " + span + " 个数");
  // 稀疏洗牌，无需创建整个范围的数组。
  const swaps = new Map(),
    values = [];
  for (let i = 0; i < count; i++) {
    const last = span - i - 1,
      k = random(repeat ? span : last + 1);
    values.push(min + (swaps.get(k) ?? k));
    if (!repeat) swaps.set(k, swaps.get(last) ?? last);
  }
  const order = +el("sortnum").value;
  if (order) values.sort((a, b) => (a - b) * order);
  return values.map((n) => (n / 10 ** digits).toFixed(digits)).join(", ");
}
el("gnum").oninput = el("guid").oninput = clear;
el("make").onclick = () => {
  clear();
  try {
    const count = el(page === "uid" ? "ucount" : "ncount").valueAsNumber;
    if (!Number.isInteger(count) || count < 1 || count > 10000)
      throw Error("数量应为 1 到 10000 的整数");
    el("gout").value =
      page === "num"
        ? numbers(count)
        : Array.from({ length: count }, () => {
            let u = crypto.randomUUID();
            if (!el("hyphen").checked) u = u.replaceAll("-", "");
            return el("upper").checked ? u.toUpperCase() : u;
          }).join("\n");
    el("copytext").disabled = el("savetxt").disabled = false;
    el("make").textContent = "重新生成";
  } catch (e) {
    msg(e.message);
  }
};
el("copytext").onclick = async () => {
  try {
    await navigator.clipboard.writeText(el("gout").value);
    msg("已复制结果");
  } catch {
    el("gout").select();
    msg("请手动复制已选中的内容");
  }
};
el("savetxt").onclick = () =>
  save(
    new Blob([el("gout").value], { type: "text/plain;charset=utf-8" }),
    "uuid.txt",
  );
