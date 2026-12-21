/* wanneewanarai: one colour and one word a day, kept in this browser (localStorage "habitData").
   Data shape is unchanged from the first version: { "YYYY-MM-DD": { word, color } }. */
(function () {
  const STORE = "habitData";
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const $ = (id) => document.getElementById(id);

  // Dates are keyed by the local calendar day, so a colour saved at 6 am in Bangkok lands on today, not yesterday.
  const pad = (n) => String(n).padStart(2, "0");
  const keyOf = (y, m, d) => `${y}-${pad(m + 1)}-${pad(d)}`;
  const now = new Date();
  const todayKey = keyOf(now.getFullYear(), now.getMonth(), now.getDate());
  const thisYear = now.getFullYear();

  function load() {
    try { const o = JSON.parse(localStorage.getItem(STORE) || "{}"); return o && typeof o === "object" ? o : {}; } catch (e) { return {}; }
  }
  function save(data) {
    try { localStorage.setItem(STORE, JSON.stringify(data)); return true; } catch (e) { return false; }
  }
  let data = load();

  const fmtLong = (y, m, d) => new Date(y, m, d).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
  const fmtShort = (k) => { const [y, m, d] = k.split("-").map(Number); return `${d} ${MONTHS[m - 1]} ${y}`; };
  const hexOf = (c) => String(c || "").toUpperCase();
  const daysIn = (y) => ((y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365);

  $("todayDate").textContent = fmtLong(now.getFullYear(), now.getMonth(), now.getDate());

  // years that can be browsed: from the earliest saved entry up to this year
  const yearsWithData = () => [...new Set(Object.keys(data).map((k) => +k.slice(0, 4)).filter((y) => y > 1900))].sort((a, b) => b - a);
  const firstYear = () => Math.min(thisYear, ...yearsWithData());
  let viewYear = thisYear;

  /* ---------- the year grid ---------- */
  const grid = $("grid");
  {
    const ax = $("dayAxis");
    for (let d = 1; d <= 31; d++) {
      const s = document.createElement("span");
      s.textContent = d === 1 || d % 5 === 0 ? d : "";
      ax.appendChild(s);
    }
  }

  function renderYear() {
    $("yearTitle").textContent = viewYear;
    $("prevYear").disabled = viewYear <= firstYear();
    $("nextYear").disabled = viewYear >= thisYear;
    grid.textContent = "";
    let filled = 0;
    // column flow: month by month, 31 rows each, so the grid reads like the first version
    for (let m = 0; m < 12; m++) {
      for (let d = 1; d <= 31; d++) {
        const dt = new Date(viewYear, m, d);
        const cell = document.createElement("button");
        cell.type = "button";
        cell.className = "cell";
        if (dt.getMonth() !== m) { cell.classList.add("none"); cell.tabIndex = -1; cell.setAttribute("aria-hidden", "true"); grid.appendChild(cell); continue; }
        const k = keyOf(viewYear, m, d), e = data[k];
        cell.dataset.k = k;
        if (k === todayKey) cell.classList.add("today");
        if (e && e.color) {
          filled++;
          cell.classList.add("has");
          cell.style.background = e.color;
          cell.setAttribute("aria-label", `${fmtShort(k)}: ${e.word || ""} ${hexOf(e.color)}`);
        } else {
          if (k > todayKey) cell.classList.add("future");
          cell.tabIndex = -1;
          cell.setAttribute("aria-label", fmtShort(k));
        }
        grid.appendChild(cell);
      }
    }
    const meta = $("yearMeta");
    meta.textContent = "";
    const b = document.createElement("b");
    b.textContent = filled;
    meta.append(b, ` of ${daysIn(viewYear)} days have a colour`);
    if (viewYear === thisYear) {
      const end = new Date(thisYear, 11, 31), left = Math.round((end - new Date(thisYear, now.getMonth(), now.getDate())) / 864e5);
      meta.append(left > 0 ? ` · ${left} ${left === 1 ? "day" : "days"} left in ${thisYear}` : ` · last day of ${thisYear}`);
    }
    renderWords();
    renderArchive();
  }

  /* ---------- archive: one small card per past year that has colours ---------- */
  function renderArchive() {
    const past = yearsWithData().filter((y) => y < thisYear);
    const box = $("archive");
    box.hidden = past.length === 0;
    const list = $("archiveList");
    list.textContent = "";
    past.forEach((y) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "arc" + (y === viewYear ? " on" : "");
      const c = document.createElement("canvas");
      const S = 4, G = 1;
      c.width = 12 * (S + G) - G; c.height = 31 * (S + G) - G;
      const g = c.getContext("2d");
      let n = 0;
      for (let m = 0; m < 12; m++) for (let d = 1; d <= 31; d++) {
        if (new Date(y, m, d).getMonth() !== m) continue;
        const e = data[keyOf(y, m, d)];
        g.fillStyle = e && e.color ? e.color : "#262421";
        if (e && e.color) n++;
        g.fillRect(m * (S + G), (d - 1) * (S + G), S, S);
      }
      const t = document.createElement("span");
      t.className = "arc-text";
      const yy = document.createElement("b"); yy.textContent = y;
      const nn = document.createElement("span"); nn.textContent = `${n} ${n === 1 ? "day" : "days"}`;
      t.append(yy, nn);
      b.append(c, t);
      b.setAttribute("aria-label", `Open ${y}, ${n} days`);
      b.addEventListener("click", () => { viewYear = y; renderYear(); $("yearTitle").scrollIntoView({ behavior: "smooth", block: "start" }); });
      list.appendChild(b);
    });
  }

  $("prevYear").addEventListener("click", () => { if (viewYear > firstYear()) { viewYear--; renderYear(); } });
  $("nextYear").addEventListener("click", () => { if (viewYear < thisYear) { viewYear++; renderYear(); } });

  /* ---------- words of the viewed year, in date order ---------- */
  function renderWords() {
    const list = $("wordList");
    list.textContent = "";
    const keys = Object.keys(data).filter((k) => k.startsWith(viewYear + "-") && data[k] && data[k].word).sort();
    keys.forEach((k) => {
      const li = document.createElement("li");
      const dot = document.createElement("i");
      dot.style.background = data[k].color;
      li.title = `${fmtShort(k)} · ${hexOf(data[k].color)}`;
      li.append(dot, data[k].word);
      list.appendChild(li);
    });
    $("wordCount").textContent = keys.length ? keys.length : "";
    $("wordsEmpty").hidden = keys.length > 0;
    list.hidden = keys.length === 0;
  }

  /* ---------- day tooltip (hover on desktop, tap on touch) ---------- */
  const tip = $("tip");
  let tipCell = null;
  function showTip(cell) {
    const e = data[cell.dataset.k];
    if (!e) return hideTip();
    if (tipCell) tipCell.classList.remove("on");
    tipCell = cell;
    cell.classList.add("on");
    $("tipSwatch").style.background = e.color;
    $("tipWord").textContent = e.word || "";
    $("tipMeta").textContent = `${fmtShort(cell.dataset.k)} · ${hexOf(e.color)}`;
    tip.hidden = false;
    const r = cell.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight;
    let x = r.left + r.width / 2 - w / 2, y = r.top - h - 10;
    if (y < 8) y = r.bottom + 10;
    x = Math.max(8, Math.min(x, window.innerWidth - w - 8));
    tip.style.left = x + "px";
    tip.style.top = y + "px";
    requestAnimationFrame(() => tip.classList.add("show"));
  }
  function hideTip() {
    tip.classList.remove("show");
    tip.hidden = true;
    if (tipCell) tipCell.classList.remove("on");
    tipCell = null;
  }
  grid.addEventListener("pointerover", (ev) => { const c = ev.target.closest(".cell.has"); if (c && ev.pointerType === "mouse") showTip(c); });
  grid.addEventListener("pointerout", (ev) => { if (ev.pointerType === "mouse" && ev.target.closest(".cell.has")) hideTip(); });
  // a mouse already sees the tooltip on hover, so a click keeps it; a tap toggles it
  let lastPointer = "mouse";
  grid.addEventListener("pointerdown", (ev) => { lastPointer = ev.pointerType; });
  grid.addEventListener("click", (ev) => {
    const c = ev.target.closest(".cell.has");
    if (!c) return;
    if (tipCell === c && lastPointer !== "mouse") hideTip(); else showTip(c);
  });
  grid.addEventListener("focusin", (ev) => { const c = ev.target.closest(".cell.has"); if (c && c.matches(":focus-visible")) showTip(c); });
  grid.addEventListener("focusout", hideTip);
  document.addEventListener("pointerdown", (ev) => { if (tipCell && !ev.target.closest(".cell")) hideTip(); });
  window.addEventListener("scroll", () => { if (tipCell) hideTip(); }, { passive: true });

  /* ---------- today: pick, then lock ---------- */
  const colorInput = $("colorInput"), wordInput = $("wordInput"), hint = $("hint");
  const HINT = hint.textContent;
  let picked = null;

  colorInput.addEventListener("input", () => {
    picked = colorInput.value;
    $("pickChip").classList.add("picked");
    $("pickFace").style.setProperty("--chip", picked);
    $("pickHex").textContent = hexOf(picked);
    if (hint.classList.contains("bad")) { hint.classList.remove("bad"); hint.textContent = HINT; }
  });
  wordInput.addEventListener("input", () => { if (hint.classList.contains("bad")) { hint.classList.remove("bad"); hint.textContent = HINT; } });

  $("logView").addEventListener("submit", (ev) => {
    ev.preventDefault();
    const word = wordInput.value.trim();
    if (!picked) return warn("Choose a colour first", null);
    if (!word) return warn("Add a word first", wordInput);
    data[todayKey] = { word, color: picked };
    if (!save(data)) { delete data[todayKey]; return warn("This browser would not save it. Private mode may block storage", null); }
    showToday();
    if (viewYear !== thisYear) viewYear = thisYear;
    renderYear();
    if (window.WN && WN.onLock) WN.onLock();
  });
  function warn(msg, el) {
    hint.textContent = msg;
    hint.classList.add("bad");
    if (el) el.focus();
  }

  function showToday() {
    const e = data[todayKey];
    $("logView").hidden = !!e;
    $("lockedView").hidden = !e;
    if (!e) return;
    $("lockedFace").style.setProperty("--chip", e.color);
    const w = $("lockedWord");
    w.textContent = e.word;
    const len = [...e.word].length;
    w.className = "chip-word" + (len <= 5 ? " s" : len > 10 ? " l" : "");
    $("lockedMeta").textContent = `${fmtShort(todayKey)} · ${hexOf(e.color)}`;
  }

  /* ---------- on this day: the same date a month ago and in earlier years ---------- */
  function showOnThisDay() {
    const y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
    const items = [];
    const monthAgo = new Date(y, m - 1, d);
    if (monthAgo.getDate() === d) items.push([keyOf(monthAgo.getFullYear(), monthAgo.getMonth(), d), "A month ago"]);
    yearsWithData().filter((yy) => yy < y).forEach((yy) => {
      const n = y - yy;
      items.push([keyOf(yy, m, d), n === 1 ? "A year ago" : `${n} years ago`]);
    });
    const list = $("otdList");
    list.textContent = "";
    items.filter(([k]) => data[k] && data[k].color).forEach(([k, ago]) => {
      const e = data[k];
      const li = document.createElement("li");
      const b = document.createElement("button");
      b.type = "button";
      b.className = "otd-item";
      const sw = document.createElement("span");
      sw.className = "otd-sw";
      sw.style.background = e.color;
      const t = document.createElement("span");
      t.className = "otd-text";
      const w = document.createElement("span");
      w.className = "otd-word";
      w.textContent = e.word || hexOf(e.color);
      const meta = document.createElement("span");
      meta.className = "otd-meta";
      meta.textContent = `${ago} · ${fmtShort(k)}`;
      t.append(w, meta);
      b.append(sw, t);
      b.setAttribute("aria-label", `${ago}, ${fmtShort(k)}: ${e.word || ""} ${hexOf(e.color)}. Open that year`);
      b.addEventListener("click", () => {
        viewYear = +k.slice(0, 4);
        renderYear();
        const cell = grid.querySelector(`[data-k="${k}"]`);
        if (cell) { cell.scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => showTip(cell), 450); }
      });
      li.appendChild(b);
      list.appendChild(li);
    });
    $("otd").hidden = list.children.length === 0;
  }

  /* ---------- poster: the viewed year as a 1080 x 1920 image, sized for a phone story ---------- */
  const POSTER = { bg: "#161513", empty: "#262421", future: "#1c1a18", fg: "#efe9de", fg2: "#aaa398", muted: "#8a847a" };
  async function drawPoster(year) {
    const W = 1080, H = 1920, PAD = 96, S = 38, G = 8;
    try { await Promise.all(["500 180px Anuphan", "500 34px Anuphan", "400 24px 'IBM Plex Mono'"].map((f) => document.fonts.load(f))); } catch (e) { /* draw with fallbacks */ }
    const c = document.createElement("canvas");
    c.width = W; c.height = H;
    const g = c.getContext("2d");
    const sans = "Anuphan, system-ui, sans-serif", mono = "'IBM Plex Mono', ui-monospace, monospace";
    g.fillStyle = POSTER.bg;
    g.fillRect(0, 0, W, H);

    let n = 0;
    for (let m = 0; m < 12; m++) for (let d = 1; d <= 31; d++) {
      const e = data[keyOf(year, m, d)];
      if (e && e.color && new Date(year, m, d).getMonth() === m) n++;
    }

    g.textBaseline = "alphabetic";
    g.fillStyle = POSTER.fg2;
    g.font = `500 34px ${sans}`;
    g.fillText("#wanneewanarai", PAD, 140);
    g.fillStyle = POSTER.fg;
    g.font = `500 180px ${sans}`;
    g.fillText(String(year), PAD - 8, 320);
    g.fillStyle = POSTER.muted;
    g.font = `400 26px ${mono}`;
    g.textAlign = "right";
    g.fillText(`${n} / ${daysIn(year)} days`, W - PAD, 320);

    const gridW = 12 * (S + G) - G;
    const x0 = Math.round((W - gridW) / 2) + 16, y0 = 412;
    g.font = `400 20px ${mono}`;
    g.textAlign = "center";
    MONTHS.forEach((mm, i) => g.fillText(mm, x0 + i * (S + G) + S / 2, y0 - 20));
    g.textAlign = "right";
    for (let d = 1; d <= 31; d++) if (d === 1 || d % 5 === 0) g.fillText(String(d), x0 - 16, y0 + (d - 1) * (S + G) + S / 2 + 7);

    for (let m = 0; m < 12; m++) for (let d = 1; d <= 31; d++) {
      if (new Date(year, m, d).getMonth() !== m) continue;
      const k = keyOf(year, m, d), e = data[k];
      g.fillStyle = e && e.color ? e.color : k > todayKey ? POSTER.future : POSTER.empty;
      const x = x0 + m * (S + G), y = y0 + (d - 1) * (S + G);
      if (g.roundRect) { g.beginPath(); g.roundRect(x, y, S, S, 7); g.fill(); } else g.fillRect(x, y, S, S);
    }
    return c;
  }

  $("posterBtn").addEventListener("click", async () => {
    const btn = $("posterBtn"), label = $("posterLabel"), year = viewYear;
    btn.disabled = true;
    label.textContent = "Making…";
    try {
      const c = await drawPoster(year);
      const blob = await new Promise((res) => c.toBlob(res, "image/png"));
      if (!blob) throw new Error("no image");
      const name = `wanneewanarai-${year}.png`;
      const file = typeof File === "function" ? new File([blob], name, { type: "image/png" }) : null;
      // phones: open the share sheet (save to photos, post a story); desktops: download the file
      if (file && navigator.canShare && navigator.canShare({ files: [file] }) && matchMedia("(pointer: coarse)").matches) {
        try { await navigator.share({ files: [file] }); } catch (e) { if (e && e.name !== "AbortError") download(blob, name); }
      } else download(blob, name);
      label.textContent = "Saved";
    } catch (e) {
      label.textContent = "Could not save";
    }
    btn.disabled = false;
    setTimeout(() => { label.textContent = "Save image"; }, 1800);
  });
  function download(blob, name) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
  }

  // used by profile.js to sync with the shared account
  window.WN = Object.assign(window.WN || {}, {
    days: () => data,
    merge(remote) {
      let changed = false;
      Object.keys(remote || {}).forEach((k) => {
        const r = remote[k];
        if (!r || !r.color) return;
        const l = data[k];
        if (!l || l.color !== r.color || l.word !== r.word) { data[k] = { word: r.word || "", color: r.color }; changed = true; }
      });
      if (changed) { save(data); showToday(); showOnThisDay(); renderYear(); }
      return changed;
    },
  });

  showToday();
  showOnThisDay();
  renderYear();
})();
