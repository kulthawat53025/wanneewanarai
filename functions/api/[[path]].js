// wanneewanarai API (Cloudflare Pages Function). Binding: DB = the D1 database shared with NeuroSob and LubDub,
// so one user code is one account on all three sites. This site only touches its own rows:
//   docs (uid, "profile")  the shared profile { name, tag, av, locked, t }  (read; written only when a new profile is made here)
//   docs (uid, "wn_days")  this site's diary { days: { "YYYY-MM-DD": { word, color } }, t }
//   names                  unique display names (same rules as the other sites)
//   photos                 read-only: the profile photo, if the user uploaded one on NeuroSob
// Routes: GET /api/ping · GET /api/wn · PUT /api/wn?id=wn_days|profile · POST /api/name · GET /api/photo/me
const SCHEMA = [
  "CREATE TABLE IF NOT EXISTS docs (uid TEXT NOT NULL, id TEXT NOT NULL, data TEXT NOT NULL, t INTEGER NOT NULL, PRIMARY KEY (uid, id))",
  "CREATE TABLE IF NOT EXISTS names (n TEXT PRIMARY KEY, uid TEXT NOT NULL, name TEXT NOT NULL, t INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS names_uid ON names (uid)",
  "CREATE TABLE IF NOT EXISTS photos (uid TEXT PRIMARY KEY, pid TEXT NOT NULL, data TEXT NOT NULL, t INTEGER NOT NULL)",
];
let ready = false;
async function init(db) {
  if (ready) return;
  await db.batch(SCHEMA.map((s) => db.prepare(s)));
  ready = true;
}

const J = (o, st = 200) => new Response(JSON.stringify(o), { status: st, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });

// must match the other sites exactly: uid = first 12 bytes of SHA-256(user code), hex
async function uidOf(req) {
  const k = req.headers.get("x-key") || "";
  if (!/^[0-9a-f]{32}$/.test(k)) return null;
  const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(k));
  return [...new Uint8Array(h)].slice(0, 12).map((b) => b.toString(16).padStart(2, "0")).join("");
}
const norm = (s) => String(s || "").normalize("NFC").replace(/\s+/g, " ").trim().toLowerCase();
const cleanName = (s) => String(s || "").normalize("NFC").replace(/[\u0000-\u001f<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 24);

// one display name per account, unique across the sites (case/space-insensitive); same logic as NeuroSob
async function claimName(db, uid, name) {
  const n = norm(name);
  if (!n) return "bad";
  const row = await db.prepare("SELECT uid, name FROM names WHERE n = ?").bind(n).first();
  if (row && row.uid !== uid) return "taken";
  if (row && row.name === name) return "ok";
  await db.batch([
    db.prepare("DELETE FROM names WHERE uid = ? AND n <> ?").bind(uid, n),
    db.prepare("INSERT INTO names (n, uid, name, t) VALUES (?, ?, ?, ?) ON CONFLICT(n) DO UPDATE SET name = excluded.name, t = excluded.t WHERE names.uid = excluded.uid").bind(n, uid, name, Date.now()),
  ]);
  const chk = await db.prepare("SELECT uid FROM names WHERE n = ?").bind(n).first();
  return chk && chk.uid === uid ? "ok" : "taken";
}

const DAY = /^\d{4}-\d{2}-\d{2}$/, HEX = /^#[0-9a-fA-F]{6}$/;
function cleanDays(b) {
  const days = {};
  const src = b && typeof b.days === "object" && b.days ? b.days : {};
  let n = 0;
  for (const k of Object.keys(src)) {
    const e = src[k];
    if (!DAY.test(k) || !e || !HEX.test(String(e.color))) continue;
    days[k] = { word: String(e.word || "").normalize("NFC").replace(/[\u0000-\u001f]/g, "").slice(0, 15), color: String(e.color).toLowerCase() };
    if (++n >= 4000) break;
  }
  return { days, t: Date.now() };
}

export async function onRequest(ctx) {
  const { request: req, env } = ctx;
  const url = new URL(req.url);
  const path = url.pathname.replace(/^\/api\/?/, "");
  if (!env.DB) return J({ error: "no_db" }, 503);
  const db = env.DB;
  // read the body once: a retry after creating the tables must not read it again
  const body = req.method === "GET" || req.method === "HEAD" ? "" : await req.text();
  try {
    return await handle(req, url, path, db, body);
  } catch (e) {
    if (!ready && /no such table/i.test(String((e && e.message) || e))) {
      try { await init(db); return await handle(req, url, path, db, body); } catch (e2) { e = e2; }
    }
    return J({ error: "server", msg: String((e && e.message) || e).slice(0, 200) }, 500);
  }
}

async function handle(req, url, path, db, body) {
  if (path === "ping") return J({ ok: true });

  if (path === "wn" && req.method === "GET") {
    const uid = await uidOf(req);
    if (!uid) return J({ error: "no_key" }, 401);
    const r = await db.prepare("SELECT id, data FROM docs WHERE uid = ? AND id IN ('profile', 'wn_days')").bind(uid).all();
    const out = { profile: null, days: null };
    for (const x of r.results) {
      if (x.id === "profile") out.profile = JSON.parse(x.data);
      if (x.id === "wn_days") out.days = JSON.parse(x.data).days || {};
    }
    // does this code have anything on the other sites at all? (lets "sign in with a code" reject typos)
    if (!out.profile && !out.days) out.known = !!(await db.prepare("SELECT 1 AS k FROM docs WHERE uid = ? LIMIT 1").bind(uid).first());
    else out.known = true;
    return J(out);
  }

  if (path === "wn" && req.method === "PUT") {
    const uid = await uidOf(req);
    if (!uid) return J({ error: "no_key" }, 401);
    const id = url.searchParams.get("id");
    if (body.length > 300000) return J({ error: "too_big" }, 413);
    const b = JSON.parse(body);
    let doc;
    if (id === "wn_days") doc = cleanDays(b);
    else if (id === "profile") {
      // only for making a new profile here: the name must already be claimed by this account
      const name = cleanName(b.name);
      const own = name && (await db.prepare("SELECT uid FROM names WHERE n = ?").bind(norm(name)).first());
      if (!own || own.uid !== uid) return J({ error: "name" }, 409);
      const av = Math.max(0, Math.min(999, Math.floor(Number(b.av) || 0)));
      doc = { name, tag: String(b.tag || "").slice(0, 40), av, locked: true, t: Date.now() };
    } else return J({ error: "bad_id" }, 400);
    await db.prepare("INSERT INTO docs (uid, id, data, t) VALUES (?, ?, ?, ?) ON CONFLICT(uid, id) DO UPDATE SET data = excluded.data, t = excluded.t").bind(uid, id, JSON.stringify(doc), Date.now()).run();
    return J({ ok: true, doc });
  }

  if (path === "name" && req.method === "POST") {
    const uid = await uidOf(req);
    if (!uid) return J({ error: "no_key" }, 401);
    const b = JSON.parse(body || "{}");
    const name = cleanName(b.name);
    if (!name) return J({ error: "bad" }, 400);
    const r = await claimName(db, uid, name);
    return r === "ok" ? J({ ok: true, name }) : J({ error: r }, r === "taken" ? 409 : 400);
  }

  if (path === "photo/me" && req.method === "GET") {
    const uid = await uidOf(req);
    if (!uid) return J({ error: "no_key" }, 401);
    const r = await db.prepare("SELECT data FROM photos WHERE uid = ?").bind(uid).first();
    return J({ data: r ? r.data : null });
  }

  return J({ error: "not_found" }, 404);
}
