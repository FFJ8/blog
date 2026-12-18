import { plan } from "./reverse-core.js";
const el = (id) => document.getElementById("rz" + id);
const num = el("num"),
  range = el("range"),
  save = el("save"),
  msg = el("msg");
let files = [],
  job,
  worker,
  url;
const fmt = (x) =>
  x < 1024
    ? x + " B"
    : x < 1048576
      ? (x / 1024).toFixed(2) + " KiB"
      : (x / 1048576).toFixed(2) + " MiB";
function stop() {
  worker?.terminate();
  worker = null;
  el("stop").disabled = true;
  el("start").disabled = !job;
}
function update() {
  stop();
  if (url) URL.revokeObjectURL(url);
  url = null;
  save.hidden = true;
  save.removeAttribute("href");
  el("progress").value = 0;
  job = null;
  const { size, raw, entries } = plan(files, Number(num.value));
  el("raw").textContent = files.length ? fmt(raw) : "—";
  el("size").textContent = files.length ? fmt(size) : "—";
  el("ratio").textContent = raw ? ((size / raw) * 100).toFixed(2) + "%" : "—";
  const names = files.map((f) => f.name.toLowerCase());
  msg.textContent = !files.length
    ? "请选择文件"
    : names.some((x) => /[\\/:]/.test(x) || /^\.{1,2}$/.test(x))
      ? "请移除文件名中的路径符号"
      : new Set(names).size !== names.length
        ? "文件重名，请先改名"
        : files.length > 65534
          ? "文件数量过多"
          : !num.checkValidity() || !num.value
            ? "请输入 100 至 28950 的整数"
            : size > 256 * 1024 ** 2
              ? "预计超过 256 MiB，请降低比例或减少文件"
              : "";
  if (!msg.textContent) job = { size, raw, entries };
  el("start").disabled = !job;
}
function choose(list) {
  files = Array.from(list);
  el("list").textContent = files
    .map((f) => f.name + " · " + fmt(f.size))
    .join("\n");
  update();
}
el("files").onchange = (e) => choose(e.target.files);
const drop = el("drop");
drop.ondragover = (e) => {
  e.preventDefault();
  drop.classList.add("over");
};
drop.ondragleave = () => drop.classList.remove("over");
drop.ondrop = (e) => {
  e.preventDefault();
  drop.classList.remove("over");
  choose(e.dataTransfer.files);
};
num.oninput = () => {
  range.value = num.value;
  update();
};
range.oninput = () => {
  num.value = range.value;
  update();
};
for (const b of document.querySelectorAll("#rz [data-ratio]"))
  b.onclick = () => {
    range.value = b.dataset.ratio;
    range.oninput();
  };
el("stop").onclick = () => {
  stop();
  msg.textContent = "已取消";
  el("progress").value = 0;
};
el("start").onclick = () => {
  update();
  if (!job) return;
  const w = new Worker(new URL("./reverse-core.js", import.meta.url), {
    type: "module",
  });
  worker = w;
  el("stop").disabled = false;
  el("start").disabled = true;
  msg.textContent = "正在打包 0%";
  w.onerror = () => {
    if (worker === w) {
      stop();
      msg.textContent = "生成失败，请尝试减少文件大小";
    }
  };
  w.onmessage = ({ data }) => {
    if (worker !== w) return;
    if (typeof data === "number") {
      el("progress").value = data;
      msg.textContent = "正在打包 " + data + "%";
      return;
    }
    stop();
    if (typeof data === "string") {
      msg.textContent = data;
      return;
    }
    url = URL.createObjectURL(new Blob([data], { type: "application/zip" }));
    save.href = url;
    save.hidden = false;
    el("progress").value = 100;
    msg.textContent = "打包完成 · " + fmt(data.length);
  };
  w.postMessage(job);
};
update();
