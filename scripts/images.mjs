import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

const file = "src/media.json";
const bucket = "jjyxw-media";
const db = "f4183f42-4167-496b-84e9-47eb6b961d52";
function cf(...args) {
  return execFileSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-ExecutionPolicy",
      "Bypass",
      "-File",
      path.join(process.env.APPDATA, "npm", "cf.ps1"),
      ...args,
      "--profile",
      "default",
    ],
    {
      encoding: "utf8",
      env: { ...process.env, NODE_USE_ENV_PROXY: "1" },
      stdio: ["ignore", "pipe", "inherit"],
    },
  );
}

export function manage([mode, name, flag, ...extra], run = cf) {
  const original = fs.readFileSync(file, "utf8");
  const map = JSON.parse(original);
  if (mode === "list") {
    for (const [alias, key] of Object.entries(map))
      console.log(alias + "  https://jjyxw.top/media/" + key);
    return;
  }
  if (
    mode !== "delete" ||
    !name ||
    !Object.hasOwn(map, name) ||
    extra.length ||
    (flag && flag !== "--confirm")
  )
    throw Error(
      "请先用 npm run images 查看路径，再执行 npm run delete -- /images/文件名 [--confirm]",
    );
  const key = map[name];
  if (
    !/^\/images\//.test(name) ||
    !/^[a-f0-9]{64}\.(avif|webp|png|gif|jpe?g)$/.test(key)
  )
    throw Error("图片映射无效");
  console.log(name + " → " + key);
  const shared = Object.keys(map).filter((n) => n !== name && map[n] === key);
  const blockers = [];
  if (fs.existsSync("." + name))
    blockers.push("原图仍在 images 下，下一次同步会重新上传，请先移出该目录");
  for (const dir of ["src", "public"]) {
    for (const rel of fs.readdirSync(dir, { recursive: true })) {
      const f = path.join(dir, rel);
      if (
        f === path.normalize(file) ||
        !/[.](mdx?|[cm]?[jt]sx?|json|html|css|ya?ml|txt)$/i.test(f) ||
        !fs.statSync(f).isFile()
      )
        continue;
      let text = fs.readFileSync(f, "utf8");
      try {
        text = decodeURI(text);
      } catch {}
      if (text.includes(name) || (!shared.length && text.includes(key)))
        blockers.push("仍有引用 " + f);
    }
  }
  if (blockers.length) throw Error(blockers.join("\n"));
  console.log(
    shared.length
      ? "只移除映射，共用图片保留给 " + shared.join(", ")
      : "将删除 R2 对象和本地映射",
  );
  if (!flag) {
    console.log("仅预览。确认已发布移除引用的页面后，可在命令末尾加 --confirm");
    return;
  }
  delete map[name];
  const temp = file + ".tmp";
  fs.writeFileSync(temp, JSON.stringify(map, null, 2) + "\n", { flag: "wx" });
  try {
    if (!shared.length) {
      const args = ["--bucket-name", bucket];
      const rows = JSON.parse(
        run("r2", "objects", "list", ...args, "--prefix", key),
      );
      const obj = rows.find((o) => o.key === key);
      if (!obj || !Number.isSafeInteger(obj.size) || obj.size < 0)
        throw Error("无法确认对象大小，已停止");
      if (fs.readFileSync(file, "utf8") !== original)
        throw Error("映射已变化，请重试");
      run("r2", "objects", "delete", key, ...args, "--force");
      try {
        run(
          "d1",
          "query",
          db,
          "--sql",
          "UPDATE storage SET bytes=MAX(0,bytes-" + obj.size + ") WHERE id=1",
        );
      } catch {
        console.warn("R2 已删除，用量未扣减，请核对计数。字节数 " + obj.size);
        process.exitCode = 1;
      }
    }
    fs.renameSync(temp, file);
    console.log("映射已更新，请用 npm run sync 同步。");
  } finally {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
  }
}
if (import.meta.main) {
  try {
    manage(process.argv.slice(2));
  } catch (e) {
    console.error(e.message);
    process.exitCode = 1;
  }
}
