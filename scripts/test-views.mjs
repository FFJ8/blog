import {localViews} from "./local-views.mjs";
import assert from "node:assert/strict";
import worker from "../dist/_worker.js";
const USAGE=localViews(":memory:");
const hit=(host,path)=>worker.fetch(new Request("https://jjyxw.top/api/views",{
  method:"POST",headers:{Origin:"https://"+host,"X-View-Path":encodeURIComponent(path)}
}),{USAGE});
const route="/projects/esp32/";
for (const [i,host] of ["jjyxw.top","wxyjj.top","www.wxyjj.top","jjyxw.top"].entries()){
  const result=await (await hit(host,route)).json();
  assert.deepEqual(result,{total:i+1,posts:{[route]:i+1}});
}
assert.equal((await hit("example.org",route)).status,403);
assert.equal((await hit("wxyjj.top","/bad/")).status,404);
assert.deepEqual(await (await hit("wxyjj.top","/")).json(),{total:5,posts:{[route]:4}});
console.log("Shared counter tests passed");
