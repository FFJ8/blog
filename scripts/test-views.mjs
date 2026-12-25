import { localViews } from "./local-views.mjs";
import assert from "node:assert/strict";
import worker from "../dist/_worker.js";

const USAGE = localViews(":memory:");
const route = "/projects/esp32/";
USAGE.prepare("CREATE TABLE page_views(route TEXT PRIMARY KEY, hits INTEGER NOT NULL)").run();
USAGE.prepare("INSERT INTO page_views VALUES(?,7)").bind(route).run();
USAGE.prepare("INSERT INTO page_views VALUES('/',42),('/removed/',55)").run();
const hit = (host, path, handler = worker) => handler.fetch(new Request("https://jjyxw.top/api/views", {
  method: "POST", headers: {Origin:"https://" + host, "X-View-Path":encodeURIComponent(path)}
}), {USAGE});
const start = await (await hit("jjyxw.top", "/")).json();
assert.equal(start.total, Object.values(start.posts).reduce((a,b)=>a+b,0));
USAGE.prepare("INSERT INTO view_seeds VALUES('/removed/',123)").run();
assert.deepEqual(await (await hit("jjyxw.top","/")).json(),start);
assert.equal(USAGE.prepare("SELECT hits FROM page_views WHERE route='/'").rows().results[0].hits,42);
assert.equal(start.posts["/"], undefined);
assert.ok(route in start.posts);
for (const [path, n] of Object.entries(start.posts)) {
  const seed = n - (path === route ? 7 : 0);
  assert.ok(Number.isInteger(seed) && seed >= 100 && seed <= 500);
}
for (const [i,host] of ["jjyxw.top","wxyjj.top","www.wxyjj.top","jjyxw.top"].entries()){
  const result = await (await hit(host,route)).json();
  assert.deepEqual(result,{total:start.total+1+i,posts:{...start.posts,[route]:start.posts[route]+i+1}});
}
assert.equal((await hit("example.org",route)).status,403);
assert.equal((await hit("wxyjj.top","/bad/")).status,404);
const fresh = (await import("../dist/_worker.js?restart")).default;
assert.deepEqual(await (await hit("wxyjj.top","/",fresh)).json(),{total:start.total+4,posts:{...start.posts,[route]:start.posts[route]+4}});
console.log("Seed, existing hits, shared increments, restart and totals passed");
