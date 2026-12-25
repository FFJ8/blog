let ready;
async function initViews(db) {
  await db.prepare("CREATE TABLE IF NOT EXISTS page_views(route TEXT PRIMARY KEY, hits INTEGER NOT NULL)").run();
  await db.prepare("CREATE TABLE IF NOT EXISTS view_seeds(route TEXT PRIMARY KEY, seed INTEGER NOT NULL CHECK(seed BETWEEN 100 AND 500))").run();
  // Only the first insert wins, including concurrent starts of different workers.
  await db.prepare(
    "INSERT OR IGNORE INTO view_seeds(route,seed) SELECT value,100 + abs(random() % 401) FROM json_each(?) WHERE value <> '/'"
  ).bind(JSON.stringify([...viewRoutes])).run();
}
async function countView(req, db) {
  const headers = { "Cache-Control": "no-store" };
  const fail = status => new Response(null, { status, headers });
  if (req.method !== "POST") return fail(405);
  const origin = req.headers.get("Origin");
  const target = new URL(req.url).origin;
  const viaTencent = target === "https://jjyxw.top" &&
    ["https://wxyjj.top", "https://www.wxyjj.top"].includes(origin);
  if (origin !== target && !viaTencent) return fail(403);
  let route;
  try { route = decodeURIComponent(req.headers.get("X-View-Path") || ""); }
  catch { return fail(400); }
  if (!viewRoutes.has(route)) return fail(404);
  try {
    ready ??= initViews(db);
    await ready;
    const statements = [];
    if (route !== "/") {
      statements.push(db.prepare("INSERT INTO page_views VALUES(?,1) ON CONFLICT(route) DO UPDATE SET hits=hits+1").bind(route));
    }
    statements.push(db.prepare(
      "SELECT s.route, s.seed + COALESCE(v.hits,0) AS count FROM view_seeds s LEFT JOIN page_views v ON v.route=s.route"
    ));
    const { results } = (await db.batch(statements)).at(-1);
    const posts = {};
    for (const row of results) {
      if (row.route !== "/" && viewRoutes.has(row.route)) posts[row.route] = row.count;
    }
    const total = Object.values(posts).reduce((sum, count) => sum + count, 0);
    return Response.json({total, posts}, {headers});
  } catch (err) {
    ready = undefined;
    console.error(err.message);
    return fail(503);
  }
}
export default {
  async fetch(req, env, ctx) {
    if (new URL(req.url).pathname === "/api/views") return countView(req, env.USAGE);
    if (!["GET", "HEAD"].includes(req.method))
      return new Response(null, { status: 405 });
    const { pathname, origin } = new URL(req.url);
    const key = pathname.slice(7);
    if (!/^[a-f0-9]{64}\.(avif|webp|png|gif|jpe?g)$/.test(key))
      return new Response(null, { status: 404 });
    const db = env.USAGE,
      month = new Date().toISOString().slice(0, 7);
    const minute = Math.floor(Date.now() / 60000);
    const hash = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(
        minute + ":" + req.headers.get("CF-Connecting-IP"),
      ),
    );
    const id = Array.from(new Uint8Array(hash).slice(0, 12)).join("-");
    const deny = (status) =>
      new Response(null, {
        status,
        headers: { "Cache-Control": "no-store", "Retry-After": "60" },
      });
    try {
      const hit = await db
        .prepare(
          "INSERT INTO limits VALUES(?,?,1) ON CONFLICT(hash) DO UPDATE SET hits=hits+1 WHERE hits<60 RETURNING hits",
        )
        .bind(id, minute)
        .first();
      if (!hit) return deny(429);
      if (Math.random() < 0.02)
        ctx.waitUntil(
          db
            .prepare("DELETE FROM limits WHERE minute<?")
            .bind(minute - 2)
            .run(),
        );
      await db
        .prepare("INSERT OR IGNORE INTO usage(month) VALUES(?)")
        .bind(month)
        .run();
      const test =
        "month=? AND reads<8000000 AND writes<800000 AND (SELECT bytes FROM storage WHERE id=1)<8000000000";
      if (
        !(await db
          .prepare("SELECT 1 FROM usage WHERE " + test)
          .bind(month)
          .first())
      )
        return deny(503);
      const cache = caches.default,
        address = origin + pathname;
      let res = await cache.match(address);
      if (!res) {
        if (
          !(await db
            .prepare(
              "UPDATE usage SET reads=reads+1 WHERE " +
                test +
                " RETURNING reads",
            )
            .bind(month)
            .first())
        )
          return deny(503);
        const obj = await env.MEDIA.get(key);
        if (!obj) return new Response(null, { status: 404 });
        const headers = new Headers({
          "Cache-Control": "public,max-age=86400",
          "X-Content-Type-Options": "nosniff",
        });
        obj.writeHttpMetadata(headers);
        headers.set("etag", obj.httpEtag);
        res = new Response(obj.body, { headers });
        ctx.waitUntil(cache.put(address, res.clone()));
      }
      return req.method === "HEAD"
        ? new Response(null, { headers: res.headers })
        : res;
    } catch (e) {
      console.error(e.message);
      return deny(503);
    }
  },
};
