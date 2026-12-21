/* wanneewanarai profile: the same account as NeuroSob and LubDub (one user code, one shared D1 database).
   Without a profile everything stays in this browser only. With one, the days sync through /api/wn. */
(function () {
  const $ = (id) => document.getElementById(id);
  const KEY = "wn_key", PROF = "wn_profile";
  const CODE_HINT = $("codeHint").textContent;
  const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } };

  let key = ls(KEY);
  if (key && !/^[0-9a-f]{32}$/.test(key)) key = null;
  let profile = null;
  try { profile = JSON.parse(ls(PROF) || "null"); } catch (e) { profile = null; }
  let photo = null, lastSync = 0, online = false;

  function api(path, opt, k) {
    opt = opt || {};
    opt.headers = Object.assign({ "x-key": k || key || "" }, opt.headers || {});
    return fetch("/api/" + path, opt).then((r) => r.json().catch(() => ({})).then((j) => { j._s = r.status; return j; }));
  }
  const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
  const fmtKey = (k) => k.match(/.{4}/g).join("-");

  /* ---------- faces: drawn exactly like NeuroSob (ids 0-16 people, >= 100 animals, 900 photo) ---------- */
  const HAIR = ["#3a2a22", "#1f1a24", "#7a4b2a", "#c48a3a", "#5a2a1a"];
  const TEAM = [
    { c: "#1d2033", h: 1, s: "short", ceo: 1 }, { c: "#7b3b8c", h: 3, s: "long" }, { c: "#2a4ea8", h: 1, s: "short" },
    { c: "#14794a", h: 0, s: "short" }, { c: "#a0522d", h: 2, s: "bun" }, { c: "#f2f2f2", h: 0, s: "short" },
    { c: "#3d5a80", h: 1, s: "short" }, { c: "#e07a5f", h: 4, s: "long" }, { c: "#f2a541", h: 2, s: "bun" },
    { c: "#5c9ead", h: 0, s: "short" }, { c: "#9b5de5", h: 3, s: "long" }, { c: "#2a9d8f", h: 4, s: "bun" },
    { c: "#e76f51", h: 2, s: "long" }, { c: "#264653", h: 0, s: "short" }, { c: "#f4a261", h: 1, s: "long" },
    { c: "#6a4c93", h: 0, s: "short" }, { c: "#0f7b6c", h: 3, s: "short", trio: 1 },
  ];
  function teamFace(m) {
    const c = document.createElement("canvas"); c.width = 16; c.height = 16;
    const g = c.getContext("2d"), r = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const sk = "#f0c9a0", ey = "#1d2033";
    r(0, 0, 16, 16, "#2c3050");
    if (m.trio) {
      r(0, 11, 5, 5, "#e9c46a"); r(1, 7, 3, 4, sk); r(1, 6, 3, 1, HAIR[2]); r(0, 7, 1, 3, HAIR[2]); r(1, 8, 1, 1, ey); r(3, 8, 1, 1, ey);
      r(11, 11, 5, 5, "#e76f51"); r(12, 7, 3, 4, sk); r(12, 6, 3, 1, HAIR[0]); r(12, 8, 1, 1, ey); r(14, 8, 1, 1, ey);
      r(4, 10, 8, 6, m.c); r(5, 4, 6, 6, sk); r(5, 3, 6, 2, HAIR[m.h]); r(6, 6, 1, 1, ey); r(9, 6, 1, 1, ey); r(7, 8, 2, 1, "#c0392b"); r(7, 10, 2, 1, "#ffffff");
      return c;
    }
    r(4, 9, 8, 7, m.c); r(5, 3, 6, 6, sk); r(5, 2, 6, 2, HAIR[m.h]);
    if (m.s === "long") { r(4, 3, 1, 6, HAIR[m.h]); r(11, 3, 1, 6, HAIR[m.h]); }
    if (m.s === "bun") r(7, 0, 2, 2, HAIR[m.h]);
    r(6, 5, 1, 1, ey); r(9, 5, 1, 1, ey);
    if (m.ceo) { r(7, 9, 2, 1, "#ffffff"); r(7, 10, 2, 4, "#c0392b"); r(4, 9, 1, 7, "#2c3e66"); r(11, 9, 1, 7, "#2c3e66"); }
    return c;
  }
  function face(av) {
    if (av === 900 && photo) { const i = new Image(); i.src = photo; i.alt = ""; return i; }
    if (av >= 100 && window.NSAV) { const c = NSAV.draw(av); if (c) return c; }
    return teamFace(TEAM[av] || TEAM[1]);
  }
  function putFace(el, av) { el.textContent = ""; el.appendChild(face(av)); }

  /* ---------- top-right chip ---------- */
  const meBtn = $("meBtn");
  function paintMe() {
    meBtn.classList.toggle("in", !!profile);
    if (profile) { putFace($("meAv"), profile.av); $("meName").textContent = profile.name; meBtn.setAttribute("aria-label", "Profile: " + profile.name); }
    else {
      $("meAv").innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>';
      $("meName").textContent = "Sign in";
      meBtn.removeAttribute("aria-label");
    }
  }

  /* ---------- sync ---------- */
  function pushDays() {
    if (!key || !profile || !window.WN) return Promise.resolve();
    return api("wn?id=wn_days", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ days: WN.days() }) })
      .then((j) => { if (j._s === 200) { lastSync = Date.now(); paintWho(); } })
      .catch(() => {});
  }
  function pull() {
    if (!key) return Promise.resolve(null);
    return api("wn").then((j) => {
      if (j._s !== 200) return null;
      if (j.profile && j.profile.locked) { profile = { name: j.profile.name, av: j.profile.av }; ls(PROF, JSON.stringify(profile)); }
      if (profile && profile.av === 900) loadPhoto();
      paintMe();
      if (window.WN && j.days) WN.merge(j.days);
      // push back anything this device has that the cloud does not
      const local = window.WN ? WN.days() : {}, remote = j.days || {};
      if (profile && Object.keys(local).some((k) => !remote[k])) pushDays(); else lastSync = Date.now();
      paintWho();
      return j;
    }).catch(() => null);
  }
  function loadPhoto() {
    api("photo/me").then((j) => { if (j && j.data) { photo = j.data; paintMe(); paintWho(); } }).catch(() => {});
  }
  window.WN = Object.assign(window.WN || {}, { onLock: pushDays });

  /* ---------- dialog ---------- */
  const dlg = $("profileDlg");
  function open() {
    paintDialog();
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
  }
  function close() { if (dlg.open) { if (dlg.close) dlg.close(); else dlg.removeAttribute("open"); } }
  meBtn.addEventListener("click", open);
  $("dlgClose").addEventListener("click", close);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });

  function paintDialog() {
    $("dlgOut").hidden = !!profile;
    $("dlgIn").hidden = !profile;
    if (profile) paintWho();
    else {
      tab(false); buildAvatars();
      say($("newHint"), "", false); say($("codeHint"), CODE_HINT, false);
    }
  }
  function paintWho() {
    if (!profile || $("dlgIn").hidden) return;
    putFace($("whoAv"), profile.av);
    $("whoName").textContent = profile.name;
    $("whoSync").textContent = lastSync ? "Synced " + new Date(lastSync).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) : online ? "Syncing" : "Offline, saved on this device";
    $("whoCode").textContent = key ? fmtKey(key) : "";
  }

  function tab(code) {
    $("tabNew").classList.toggle("on", !code); $("tabNew").setAttribute("aria-selected", String(!code));
    $("tabCode").classList.toggle("on", code); $("tabCode").setAttribute("aria-selected", String(code));
    $("newForm").hidden = code; $("codeForm").hidden = !code;
  }
  $("tabNew").addEventListener("click", () => tab(false));
  $("tabCode").addEventListener("click", () => { tab(true); $("codeInput").focus(); });

  // pictures: the same animals NeuroSob offers
  let pick = null;
  function buildAvatars() {
    const g = $("avGrid");
    if (g.childElementCount) return;
    const ids = window.NSAV ? NSAV.list.map((a) => a.id) : [1, 2, 3, 4, 5, 6, 7, 8];
    pick = ids[Math.floor(Math.random() * ids.length)];
    ids.forEach((id) => {
      const b = document.createElement("button");
      b.type = "button"; b.className = "av" + (id === pick ? " on" : "");
      b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(id === pick));
      const a = window.NSAV && NSAV.get(id);
      b.title = a ? a.n : ""; b.setAttribute("aria-label", b.title || "Picture " + id);
      b.appendChild(face(id));
      b.addEventListener("click", () => {
        pick = id;
        g.querySelectorAll(".av").forEach((x) => { const on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-checked", String(on)); });
      });
      g.appendChild(b);
    });
  }

  function say(el, msg, bad) { el.textContent = msg; el.classList.toggle("bad", !!bad); }

  $("newForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const hint = $("newHint"), name = $("newName").value.trim();
    if (!name) { say(hint, "Add a name first", true); $("newName").focus(); return; }
    const k = newKey();
    say(hint, "Creating…", false);
    try {
      const n = await api("name", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name }) }, k);
      if (n._s === 409) { say(hint, "That name is taken on NeuroSob or LubDub. Try another", true); return; }
      if (n._s !== 200) throw 0;
      const p = await api("wn?id=profile", { method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: n.name, av: pick, tag: "" }) }, k);
      if (p._s !== 200) throw 0;
      key = k; ls(KEY, k);
      profile = { name: p.doc.name, av: p.doc.av }; ls(PROF, JSON.stringify(profile));
      paintMe(); await pushDays(); paintDialog();
    } catch (err) { say(hint, "Could not reach the cloud. Try again in a moment", true); }
  });

  $("codeForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const hint = $("codeHint"), k = $("codeInput").value.toLowerCase().replace(/[^0-9a-f]/g, "");
    if (k.length !== 32) { say(hint, "A code has 32 letters and numbers", true); return; }
    say(hint, "Checking…", false);
    try {
      const j = await api("wn", {}, k);
      if (j._s !== 200) throw 0;
      if (!j.known) { say(hint, "No account uses this code", true); return; }
      key = k; ls(KEY, k);
      if (!(j.profile && j.profile.locked)) profile = { name: "No name yet", av: 1 };
      await pull();
      if (!profile) profile = { name: "No name yet", av: 1 };
      ls(PROF, JSON.stringify(profile));
      paintMe(); await pushDays(); paintDialog();
    } catch (err) { say(hint, "Could not reach the cloud. Try again in a moment", true); }
  });

  $("copyCode").addEventListener("click", () => {
    const t = key ? fmtKey(key) : "";
    const done = () => { $("copyCode").textContent = "Copied"; setTimeout(() => { $("copyCode").textContent = "Copy"; }, 1600); };
    if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, () => {}); else done();
  });
  $("signOut").addEventListener("click", () => {
    key = null; profile = null; photo = null; lastSync = 0;
    ls(KEY, null); ls(PROF, null);
    paintMe(); paintDialog();
  });

  /* ---------- start: only show the chip when the cloud is there (static previews have no /api) ---------- */
  paintMe();
  fetch("/api/ping").then((r) => (r.ok ? r.json() : null)).catch(() => null).then((o) => {
    online = !!(o && o.ok);
    meBtn.hidden = !online;
    if (online && key) pull();
  });
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && online && key) pull(); });
})();
