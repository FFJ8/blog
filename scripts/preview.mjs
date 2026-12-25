import { execFileSync } from "node:child_process";
import { createServer } from "node:http";
import fs from "node:fs";
import path from "node:path";
execFileSync(process.execPath, ["scripts/build.mjs", "--preview"], {
  stdio: "inherit",
});
import { localViews } from "./local-views.mjs";
const USAGE = localViews(".local/preview-views.sqlite");
const worker = (await import("../.local/preview/_worker.js")).default;
const media = JSON.parse(fs.readFileSync("src/media.json"));
const types = {
  ".wasm": "application/wasm",
  ".svg": "image/svg+xml",
  ".xml": "application/xml; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".js": "text/javascript",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".gif": "image/gif",
};
createServer(async (req, res) => {
  try {
    let p = decodeURIComponent(new URL(req.url, "http://localhost").pathname);
    if (p.includes("..") || p.includes("\\")) throw Error();
    if (p === "/api/views") {
      const response = await worker.fetch(new Request("http://" + req.headers.host + p, {
        method: req.method, headers: req.headers
      }), {USAGE});
      res.writeHead(response.status, Object.fromEntries(response.headers));
      return res.end(await response.text());
    }
    if (p.startsWith("/media/")) {
      const file = Object.keys(media).find((k) => media[k] === p.slice(7));
      if (!file || !fs.existsSync("." + file)) {
        res.writeHead(302, {
          Location: "https://jjyxw.top/media/" + encodeURIComponent(p.slice(7)),
        });
        return res.end();
      }
      p = "." + file;
    } else p = ".local/preview" + p + (p.endsWith("/") ? "index.html" : "");
    const data = fs.readFileSync(p);
    res.setHeader(
      "Content-Type",
      types[path.extname(p)] || "application/octet-stream",
    );
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
}).listen(4173, "127.0.0.1", () => console.log("http://127.0.0.1:4173"));

