import { execFileSync } from "node:child_process";
import fs from "node:fs";
const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
if (git("branch", "--show-current") !== "main") throw Error("请先切换到 main");
if (git("diff", "--cached", "--name-only"))
  throw Error("存在已暂存的改动，请先检查并提交");
git(
  "add",
  "--",
  "src",
  "scripts",
  "public",
  "package.json",
  "package-lock.json",
  "README.md",
  ".gitignore",
  ".node-version",
  "images/.gitkeep",
);
if (git("diff", "--cached", "--name-only"))
  console.log(git("commit", "-m", "Update blog " + new Date().toISOString()));
const dates = {};
for (const file of git("ls-files", "-z", "src/content")
  .split("\0")
  .filter((x) => /\.mdx?$/.test(x))) {
  dates[file] = git("log", "-1", "--format=%cI", "--", file);
}
fs.writeFileSync("src/dates.json", JSON.stringify(dates, null, 2) + "\n");
git("add", "--", "src/dates.json");
if (git("diff", "--cached", "--name-only"))
  console.log(git("commit", "-m", "Refresh content timestamps"));
git("push", "origin", "main");
