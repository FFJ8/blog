const input = document.getElementById("webp-input");
const quality = document.getElementById("webp-quality");
const value = document.getElementById("webp-value");
const convert = document.getElementById("webp-convert");
const results = document.getElementById("webp-results");

let downloadUrls = [];

// 初始化压缩质量
quality.value = 80;

// 实时显示压缩质量
quality.addEventListener("input", () => {
  value.textContent = quality.value + "%";
});

// 格式化文件大小
function formatSize(bytes) {
  if (bytes < 1024) {
    return bytes + " B";
  }

  if (bytes < 1024 * 1024) {
    return (bytes / 1024).toFixed(2) + " KB";
  }

  return (bytes / 1024 / 1024).toFixed(2) + " MB";
}

function encodeAvif(worker, pixels, quality) {
  return new Promise((resolve, reject) => {
    worker.onmessage = ({ data }) => {
      if (data.error) reject(new Error(data.error));
      else resolve(new Blob([data], { type: "image/avif" }));
    };
    worker.onerror = () =>
      reject(new Error("AVIF 编码器加载失败，请刷新后重试"));
    worker.postMessage({ pixels, quality }, [pixels.data.buffer]);
  });
}
// 开始转换
convert.addEventListener("click", async () => {
  const files = Array.from(input.files);

  if (!files.length) {
    alert("请先选择图片");
    return;
  }

  // 清理上次转换结果
  downloadUrls.forEach((url) => URL.revokeObjectURL(url));
  downloadUrls = [];
  results.replaceChildren();

  convert.disabled = true;
  convert.textContent = "转换中……";

  const selected = document.querySelector(
    'input[name="output-format"]:checked',
  ).value;
  const label = selected === "avif" ? "AVIF" : "WebP";
  const compression = Number(quality.value);
  let worker;
  const controls = document.querySelectorAll("#webp-tool input");
  controls.forEach((el) => (el.disabled = true));

  try {
    for (const [index, file] of files.entries()) {
      convert.textContent =
        "正在转换 " + label + " " + (index + 1) + " / " + files.length;
      try {
        const bitmap = await createImageBitmap(file);

        const canvas = document.createElement("canvas");

        canvas.width = bitmap.width;
        canvas.height = bitmap.height;

        const ctx = canvas.getContext("2d");

        ctx.drawImage(bitmap, 0, 0);
        bitmap.close();

        let blob;
        if (selected === "avif") {
          worker ??= new Worker("/tools/avif-worker.js", { type: "module" });
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
          canvas.width = 0;
          blob = await encodeAvif(worker, pixels, compression);
        } else {
          blob = await new Promise((resolve) =>
            canvas.toBlob(resolve, "image/webp", compression / 100),
          );
          canvas.width = 0;
        }
        if (!blob?.size || blob.type !== "image/" + selected)
          throw new Error("浏览器未能生成 " + label);
        const url = URL.createObjectURL(blob);
        downloadUrls.push(url);

        // 计算压缩比例
        const rate = ((1 - blob.size / file.size) * 100).toFixed(1);

        // 创建结果卡片
        const card = document.createElement("div");
        card.className = "webp-card";

        // 图片预览
        const preview = document.createElement("img");
        preview.src = url;
        preview.alt = file.name;

        // 文件名称
        const name = document.createElement("h4");
        name.textContent = file.name;

        // 文件大小对比
        const info = document.createElement("p");

        info.textContent =
          formatSize(file.size) +
          " → " +
          formatSize(blob.size) +
          (rate >= 0
            ? "（减少 " + rate + "%）"
            : "（增加 " + Math.abs(rate) + "%）");

        // 下载按钮
        const download = document.createElement("a");

        download.href = url;
        download.download = file.name.replace(/\.[^.]+$/, "") + "." + selected;

        download.textContent = "下载 " + label;
        download.className = "webp-download";

        card.append(preview, name, info, download);
        results.appendChild(card);
      } catch (error) {
        const message = document.createElement("p");
        worker?.terminate();
        worker = null;
        message.textContent = file.name + " 转换失败，" + error.message;
        results.appendChild(message);
      }
    }
  } finally {
    worker?.terminate();
    controls.forEach((el) => (el.disabled = false));
    convert.disabled = false;
    convert.textContent = "开始转换";
  }
});
