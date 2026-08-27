"use strict";

/* ================= 基础工具 ================= */
/* iOS Safari 的 dvh 首次布局取值错误（底部空一截，滚动一下才恢复）：
   用 visualViewport 实测高度注入 --app-h，工具栏/键盘变化即时更新 */
function setAppH() {
  document.documentElement.style.setProperty("--app-h", window.visualViewport.height + "px");
}
if (window.visualViewport) {
  setAppH();
  window.visualViewport.addEventListener("resize", setAppH);
}

const $ = (sel, el = document) => el.querySelector(sel);
const esc = s => String(s).replace(/[&<>"']/g, c =>
  ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const params = new URLSearchParams(location.search);
if (params.get("reset") === "1") {
  ["dv_records", "dv_progress", "dv_wrongbook"].forEach(k => localStorage.removeItem(k));
  history.replaceState(null, "", location.pathname);
}

const store = {
  get(k, d) {
    try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; }
    catch { return d; }
  },
  set(k, v) { localStorage.setItem(k, JSON.stringify(v)); }
};

function fmtDate(d) {
  return d.getFullYear() + "-" +
    String(d.getMonth() + 1).padStart(2, "0") + "-" +
    String(d.getDate()).padStart(2, "0");
}
/* ?date=YYYY-MM-DD 可覆盖"今天"，便于测试 */
const today = (() => {
  const od = params.get("date");
  return od ? fmtDate(new Date(od + "T12:00:00")) : fmtDate(new Date());
})();
const dayOffset = (s, n) => {
  const d = new Date(s + "T12:00:00");
  d.setDate(d.getDate() + n);
  return fmtDate(d);
};

/* ================= 像素精灵（纯 CSS box-shadow） ================= */
const HEART_ROWS = [".RR.RR.", "RWRRRRR", "RRRRRRR", "RRRRRRR", ".RRRRR.", "..RRR..", "...R..."];
const STAR_ROWS = ["...Y...", "..YYY..", "YYYYYYY", ".YYYYY.", "..YYY..", ".YY.YY.", "YY...YY"];
const SPRITES = {
  slime: {
    pal: { G: "#43d17c", W: "#d8ffe9", D: "#0e2a1c" },
    rows: ["...GGGG...", "..GGGGGG..", ".GWWGGGGG.", ".GGGGGGGG.", "GGDGGGGDGG", "GGGGGGGGGG", "GGGGDDGGGG", ".GGGGGGGG."]
  },
  ghost: {
    pal: { P: "#dff3ff", D: "#223355" },
    rows: ["..PPPPPP..", ".PPPPPPPP.", ".PDDPPDDP.", ".PPPPPPPP.", ".PPPDDPPP.", ".PPPPPPPP.", "PPPPPPPPPP", "P.PP..PP.P"]
  },
  bat: {
    pal: { V: "#8a7bff", R: "#ff5d5d" },
    rows: ["V........V", "VV..VV..VV", "VVVVVVVVVV", ".VVRVVRVV.", ".VVVVVVVV.", "..VV..VV.."]
  },
  shroom: {
    pal: { R: "#ff6b5d", W: "#ffe9e0", F: "#ffe8b0", D: "#3a2410" },
    rows: ["..RRRRRR..", ".RRWRRWRR.", "RRRRRRRRRR", ".FFFFFFFF.", ".FDFFFFDF.", ".FFFFFFFF.", "..FFFFFF.."]
  },
  cyclops: {
    pal: { a: "#8a7bff", b: "#dff3ff", c: "#223555", d: "#ffcd4d" },
    rows: [".daaaaaad.", ".aaaaaaaa.", ".abbccbba.", ".abbccbba.", ".aaaaaaaa.", ".aaaccaaa.", "..aaaaaa..", "..aa..aa.."]
  },
  skeleton: {
    pal: { a: "#dff3ff", b: "#223555", c: "#ffcd4d" },
    rows: ["..aaaaaa..", ".abbaabba.", ".abbaabba.", ".aaabbaaa.", "caaaaaaaac", "..aabbaa..", "..aabbaa..", "..aa..aa.."]
  },
  spider: {
    pal: { a: "#8a7bff", b: "#223555", c: "#dff3ff" },
    rows: [".b......b.", ".bb....bb.", "b.aaaaaa.b", "b.acaaca.b", "b.acaaca.b", "b.aaaaaa.b", ".b.aaaa.b.", "..b....b.."]
  },
  crab: {
    pal: { a: "#ff5d5d", b: "#223555" },
    rows: ["aaa....aaa", "a.a....a.a", ".a.aaaa.a.", ".a.b..b.a.", ".aaaaaaaa.", "..a.aa.a..", "..a.aa.a..", "...a..a..."]
  },
  squid: {
    pal: { a: "#ff5d5d", b: "#dff3ff", c: "#223555" },
    rows: ["...aaaa...", "..aaaaaa..", ".abbaabba.", ".abcaacba.", ".aaaaaaaa.", ".a.a..a.a.", "a..a..a..a", "a..a..a..a"]
  },
  cobra: {
    pal: { a: "#43d17c", b: "#ffcd4d", c: "#223555" },
    rows: ["aa......aa", "aaaaaaaaaa", "aaabaabaaa", "aaabaabaaa", ".aaccccaa.", "..aa..aa..", ".aaaaaaaa.", ".a......a."]
  },
  dragon: {
    pal: { a: "#ff5d5d", b: "#ffcd4d", c: "#8a7bff", d: "#223555" },
    rows: ["b..aaaa..b", "ccaaaaaacc", "ccadaadacc", "ccaaaaaacc", ".caabbaac.", "..aaaaaa..", "..a.aa.a..", "..aa..aa.."]
  },
  bee: {
    pal: { a: "#ffcd4d", b: "#223555", c: "#dff3ff" },
    rows: [".c......c.", ".cc....cc.", ".ccaaaa.cc", "c.abaaba.c", ".aabbbbaa.", ".aaaaaaaa.", ".aabbbbaa.", "....bb...."]
  },
  heart: { pal: { R: "#ff5d5d", W: "#ffb3b0" }, rows: HEART_ROWS },
  heart0: { pal: { R: "#34345c", W: "#3f3f6e" }, rows: HEART_ROWS },
  star: { pal: { Y: "#ffcd4d" }, rows: STAR_ROWS },
  star0: { pal: { Y: "#4e4e7c" }, rows: STAR_ROWS },
  flame: {
    pal: { O: "#ff8a3d", Y: "#ffd94d" },
    rows: ["..O..", ".OO..", ".OYO.", "OOYOO", "OYYYO", ".OOO."]
  }
};
function px(name, u = 7) {
  const s = SPRITES[name];
  const sh = [];
  s.rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch !== ".") sh.push(x * u + "px " + y * u + "px 0 0 " + s.pal[ch]);
    });
  });
  const w = Math.max(...s.rows.map(r => r.length)) * u, h = s.rows.length * u;
  return '<span class="sprite" style="width:' + w + "px;height:" + h + 'px">' +
    '<i style="width:' + u + "px;height:" + u + "px;box-shadow:" + sh.join(",") + '"></i></span>';
}
const CUTE_MONSTERS = [            // 词头 ≤4 字母
  { key: "slime", name: "史莱姆" }, { key: "spider", name: "小蜘蛛" },
  { key: "crab", name: "螃蟹怪" }, { key: "bee", name: "毒黄蜂" }
];
const MID_MONSTERS = [             // 词头 5-7 字母
  { key: "ghost", name: "小幽灵" }, { key: "bat", name: "蝙蝠怪" },
  { key: "shroom", name: "毒蘑菇" }, { key: "squid", name: "章鱼怪" }
];
const BOSS_MONSTERS = [            // 词头 ≥8 字母
  { key: "cyclops", name: "独眼怪" }, { key: "skeleton", name: "骷髅兵" },
  { key: "dragon", name: "喷火龙" }, { key: "cobra", name: "眼镜王蛇" }
];
const MONSTERS = [...CUTE_MONSTERS, ...MID_MONSTERS, ...BOSS_MONSTERS];
function monsterFor(w) {
  const t = headword(w);
  let h = 0;
  for (const c of t) h = (h * 31 + c.codePointAt(0)) >>> 0;
  const pool = t.length <= 4 ? CUTE_MONSTERS : t.length <= 7 ? MID_MONSTERS : BOSS_MONSTERS;
  return pool[h % pool.length];
}
/* 关卡守门怪按进度分档（113 关三等分），与词长分档同一心智模型 */
function gateMonster(lv) {
  let h = 0;
  for (const c of "关卡" + lv) h = (h * 31 + c.codePointAt(0)) >>> 0;
  const pool = lv <= 37 ? CUTE_MONSTERS : lv <= 75 ? MID_MONSTERS : BOSS_MONSTERS;
  return pool[h % pool.length];
}
function popTxt(txt) {
  const st = $("#stage");
  if (!st) return;
  const s = document.createElement("span");
  s.className = "pop-txt";
  s.textContent = txt;
  st.appendChild(s);
  setTimeout(() => s.remove(), 700);
}

/* ================= 存档 ================= */
const records = store.get("dv_records", {});      // { date: {level,total,firstTry,passed,words:[[w,m,state]]} }
/* 清理历史空记录（旧版"下一个"按钮未隐藏时可跳过全部单词，产生 total=0 的成绩） */
{
  let dirty = false;
  for (const d of Object.keys(records)) {
    if (!records[d].total) { delete records[d]; dirty = true; }
  }
  if (dirty) store.set("dv_records", records);
}
const progress = store.get("dv_progress", { currentLevel: 1 });
const wrongbook = store.get("dv_wrongbook", {});  // { word: {m,count,lastWrong} }
function saveAll() {
  store.set("dv_records", records);
  store.set("dv_progress", progress);
  store.set("dv_wrongbook", wrongbook);
}

/* ================= 答案判定 ================= */
const norm = s => String(s).toLowerCase().replace(/[\u2019\u2018]/g, "'").replace(/\s+/g, " ").trim();

function answersOf(w) {
  const out = new Set([w]);
  if (w.includes("=")) w.split("=").forEach(p => out.add(p));
  const pm = w.match(/^(.+?)（(.+?)）$/);
  if (pm) { out.add(pm[1]); out.add(pm[2]); out.add(pm[1] + pm[2]); }
  return [...out].map(norm).filter(Boolean);
}
function headword(w) {
  const h = w.split("=")[0];
  const pm = h.match(/^(.+?)（/);
  return pm ? pm[1] : h;
}
const hintPattern = w => headword(w).split("").map((c, i) => i === 0 ? c : "_").join(" ");

/* ================= 统计 ================= */
function calcStreak() {
  const ds = Object.keys(records).sort();
  if (!ds.length) return { cur: 0, best: 0 };
  let best = 1, run = 1;
  for (let i = 1; i < ds.length; i++) {
    run = dayOffset(ds[i - 1], 1) === ds[i] ? run + 1 : 1;
    if (run > best) best = run;
  }
  let cur = 0, d = records[today] ? today : dayOffset(today, -1);
  while (records[d]) { cur++; d = dayOffset(d, -1); }
  return { cur, best: Math.max(best, cur) };
}

/* ================= 会话（战斗进行中） ================= */
let session = null;   // {mode:'daily'|'review'|'replay'|'practice', level, items:[{w,m,answers}], idx, tries, revealed, lock, results|mastered+stillWrong|hits+miss}
let cdTimer = null;

function startDaily() {
  const lv = progress.currentLevel;
  session = {
    mode: "daily", level: lv,
    items: LEVELS[lv - 1].map(([w, m]) => ({ w, m, answers: answersOf(w) })),
    idx: 0, tries: 0, revealed: false, lock: false, results: []
  };
  render();
}

/* 重闯/试炼共用：纯练习会话，完全不改任何存档 */
function buildPractice(level, mode) {
  session = {
    mode, level,
    items: LEVELS[level - 1].map(([w, m]) => ({ w, m, answers: answersOf(w) })),
    idx: 0, tries: 0, revealed: false, lock: false, hits: 0, miss: 0
  };
}

function startReplay() {
  const rec = records[today];
  if (!rec) return;
  buildPractice(rec.level, "replay");
  render();
}

function startPractice(n) {
  if (session && session.mode === "daily" && !confirm("开始试炼将中断本关，确定？")) return;
  buildPractice(n, "practice");
  render();
}

function startReview() {
  const items = Object.entries(wrongbook).map(([w, v]) => ({ w, m: v.m, answers: answersOf(w) }));
  for (let i = items.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [items[i], items[j]] = [items[j], items[i]];
  }
  if (!items.length) return;
  session = {
    mode: "review", items,
    idx: 0, tries: 0, revealed: false, lock: false,
    mastered: 0, stillWrong: 0
  };
  render();
}

function heartsHTML() {
  const remain = session.revealed ? 0 : 2 - session.tries;
  return (remain >= 1 ? px("heart") : px("heart0")) + (remain >= 2 ? px("heart") : px("heart0"));
}

function submitAnswer(input) {
  if (!session || session.lock || session.revealed) return;
  const it = session.items[session.idx];
  const val = norm(input.value);
  if (!val) return;
  const m = $("#monster");
  if (it.answers.includes(val)) {
    session.lock = true;
    input.classList.add("ok");
    input.disabled = true;
    if (m) m.classList.add("ko");
    popTxt(session.mode === "review" ? "收服！" : "+1");
    if (session.mode === "daily") {
      session.results.push({ w: it.w, m: it.m, state: session.tries === 0 ? "first" : "hint" });
    } else if (session.mode === "review") {
      delete wrongbook[it.w];
      session.mastered++;
      saveAll();
    } else {
      session.hits++;
    }
    setTimeout(nextItem, 650);
  } else {
    session.tries++;
    input.value = "";
    input.classList.remove("bad");
    void input.offsetWidth; // 重新触发抖动动画
    input.classList.add("bad");
    if (m) {
      m.classList.remove("taunt");
      void m.offsetWidth;
      m.classList.add("taunt");
    }
    const app = $("#app");
    if (app) {
      app.classList.remove("shake");
      void app.offsetWidth;
      app.classList.add("shake");
      setTimeout(() => app.classList.remove("shake"), 450);
    }
    const h = $("#hearts");
    if (h) h.innerHTML = heartsHTML();
    if (session.tries === 1) {
      const hint = $("#q-hint");
      hint.hidden = false;
      hint.innerHTML = "破绽：" + esc(hintPattern(it.w)) +
        " <small>（共 " + headword(it.w).length + " 个字母）</small>";
    } else {
      revealAnswer();
    }
    input.focus();
  }
}

function revealAnswer() {
  const it = session.items[session.idx];
  session.revealed = true;
  session.lock = false;
  if (session.mode === "daily") {
    session.results.push({ w: it.w, m: it.m, state: "wrong" });
  } else if (session.mode === "review") {
    session.stillWrong++;
  } else {
    session.miss++;
  }
  if (session.mode === "daily" || session.mode === "review") {
    const wb = wrongbook[it.w] || { m: it.m, count: 0, lastWrong: null };
    wb.count++;
    wb.lastWrong = today;
    wrongbook[it.w] = wb;
    saveAll();
  }

  const m = $("#monster");
  if (m) m.classList.add("escape");
  const h = $("#hearts");
  if (h) h.innerHTML = heartsHTML();
  const input = $("#q-input");
  input.disabled = true;
  $("#q-submit").disabled = true;
  const ans = $("#q-answer");
  ans.hidden = false;
  ans.innerHTML = "它逃走了！正确拼写：<b>" + esc(it.w) + "</b>";
  const next = $("#q-next");
  next.hidden = false;
  next.focus();
}

function nextItem() {
  if (!session) return;
  session.idx++;
  session.lock = false;
  session.tries = 0;
  session.revealed = false;
  if (session.idx >= session.items.length) finishSession();
  else render();
}

function finishSession() {
  if (session.mode === "daily") {
    const res = session.results;
    records[today] = {
      level: session.level,
      total: res.length,
      firstTry: res.filter(r => r.state === "first").length,
      passed: res.filter(r => r.state !== "wrong").length,
      words: res.map(r => [r.w, r.m, r.state])
    };
    progress.currentLevel = Math.min(progress.currentLevel + 1, LEVELS.length + 1);
    saveAll();
    session = null;
  }
  render(); // review 模式保留 session（idx==length）用于展示再战小结
}

/* ================= 视图渲染 ================= */
const VIEWS = ["today", "stats", "calendar", "wrongbook", "practice"];
let calY, calM;
{
  const t = new Date(today + "T12:00:00");
  calY = t.getFullYear(); calM = t.getMonth();
}

function currentView() {
  const h = location.hash.slice(1);
  return VIEWS.includes(h) ? h : "today";
}

function render() {
  if (cdTimer) { clearInterval(cdTimer); cdTimer = null; }
  const v = currentView();
  document.querySelectorAll(".menu a").forEach(a => a.classList.toggle("active", a.dataset.view === v));
  VIEWS.forEach(x => { $("#view-" + x).hidden = x !== v; });
  const badge = $("#wb-count");
  const n = Object.keys(wrongbook).length;
  badge.textContent = n;
  badge.hidden = !n;
  const st = calcStreak().cur;
  $("#hdr-streak").innerHTML = st > 0 ? px("flame", 6) + "<b>×" + st + "</b>" : "";
  ({ today: renderToday, stats: renderStats, calendar: renderCalendar, wrongbook: renderWrongbook, practice: renderPractice })[v]();
}

/* ---- 今日（闯关） ---- */
function renderToday() {
  const el = $("#view-today");
  if (session && session.mode === "daily") {
    el.innerHTML = questionHTML();
    wireQuestion(el);
    return;
  }
  if (session && session.mode === "replay") {
    if (session.idx >= session.items.length) {
      el.innerHTML =
        '<div class="panel center empty-pad">' +
        '<p class="eyebrow">重闯完成</p>' +
        '<div class="score-line num">' + session.hits + "<small> / " + session.items.length + "</small></div>" +
        '<p class="tip">本次为练习，今日成绩保持不变</p>' +
        '<div style="margin-top:14px"><button class="btn" id="btn-back">返回</button></div>' +
        "</div>";
      $("#btn-back", el).onclick = () => { session = null; render(); };
      return;
    }
    el.innerHTML = questionHTML();
    wireQuestion(el);
    return;
  }
  const rec = records[today];
  if (rec) {
    el.innerHTML = doneHTML(rec);
    wireDone(el, rec);
    return;
  }
  if (progress.currentLevel > LEVELS.length) {
    el.innerHTML =
      '<div class="panel center empty-pad">' +
      '<div class="stars-row">' + [1, 2, 3].map(() => '<span class="earned">' + px("star") + "</span>").join("") + "</div>" +
      "<h2>全部通关！</h2>" +
      '<p class="tip">113 关 · 1580 只词怪全部击败</p>' +
      '<div style="margin:14px 0 6px"><button class="btn primary big" id="btn-restart">重新开始</button></div>' +
      '<p class="tip"><a href="#wrongbook">去图鉴清扫漏网的词怪</a></p>' +
      '<p class="tip">重新开始仅重置关卡进度，战绩与图鉴保留</p>' +
      "</div>";
    $("#btn-restart").onclick = () => {
      if (confirm("重新从第 1 关开始？")) {
        progress.currentLevel = 1;
        saveAll();
        render();
      }
    };
    return;
  }
  const lv = progress.currentLevel, n = LEVELS[lv - 1].length;
  const st = calcStreak().cur;
  const mon = gateMonster(lv);
  const previewRows = LEVELS[lv - 1].map(([w, m]) =>
    '<div class="row">' + px(monsterFor(w).key, 5) + "<div><b>" + esc(w) +
    '</b> <span class="wl-m">' + esc(m) + "</span></div></div>").join("");
  el.innerHTML =
    '<div class="panel center empty-pad">' +
    '<div class="stage" style="min-height:66px;padding:4px 0"><div class="monster">' + px(mon.key) + "</div></div>" +
    '<p class="eyebrow">第 ' + lv + " 关 / 共 " + LEVELS.length + " 关</p>" +
    '<div class="hero-num">' + lv + "</div>" +
    '<div class="hero-meta"><span>本关 <b>' + n + '</b> 只词怪</span><span>连击 <b>' + st + '</b> 天</span></div>' +
    '<div style="margin:16px 0 8px"><button class="btn primary big" id="btn-start">开始闯关</button></div>' +
    '<div style="margin-bottom:10px"><button class="btn ghost" id="btn-preview">先背一背</button></div>' +
    '<p class="tip">拼出词怪的英文拼写即可击败它<br>拼错一次露出破绽，再错它就逃进图鉴</p>' +
    "</div>" +
    '<div class="panel battle-log" id="preview" hidden>' +
    '<p class="eyebrow">预习 · 第 ' + lv + " 关词怪</p>" +
    previewRows +
    '<p class="tip">背熟再出发——开始闯关后就要凭记忆拼写咯</p>' +
    "</div>";
  $("#btn-start").onclick = startDaily;
  $("#btn-preview").onclick = () => {
    const p = $("#preview");
    p.hidden = !p.hidden;
  };
}

function doneHTML(rec) {
  let stars = 0;
  if (rec.total > 0 && rec.passed > 0) stars = rec.firstTry === rec.total ? 3 : rec.passed === rec.total ? 2 : 1;
  const hintN = rec.passed - rec.firstTry;
  const wrongN = rec.total - rec.passed;
  const starsRow = [1, 2, 3].map(i =>
    '<span class="' + (i <= stars ? "earned" : "") + '" style="animation-delay:' + (0.15 * i).toFixed(2) + 's">' +
    px(i <= stars ? "star" : "star0") + "</span>").join("");
  const rows = rec.words.map(([w, m, st]) =>
    '<div class="row ' + st + '"><span class="mk">' + (st === "wrong" ? "✗" : "✓") + "</span>" +
    px(monsterFor(w).key, 5) + "<div><b>" + esc(w) + '</b> <span class="wl-m">' + esc(m) +
    (st === "hint" ? "（破绽提示后击败）" : "") + "</span></div></div>").join("");
  return (
    '<div class="panel center empty-pad">' +
    '<span class="done-tag">今日已完成</span>' +
    '<div class="stars-row">' + starsRow + "</div>" +
    "<h2>第 " + rec.level + " 关</h2>" +
    '<div class="score-line num">' + rec.passed + "<small> / " + rec.total + "</small></div>" +
    '<p class="tip">一击必杀 ' + rec.firstTry + " 只" +
    (hintN ? " · 破绽击败 " + hintN + " 只" : "") +
    (wrongN ? " · 逃脱 " + wrongN + " 只已进图鉴" : " · 零逃脱") + "</p>" +
    '<p class="countdown" style="margin-top:10px">下一关解锁还有 <b id="cd">--:--:--</b></p>' +
    '<div style="margin-top:14px;display:flex;gap:10px;justify-content:center">' +
    '<button class="btn" id="btn-recap">查看战报</button>' +
    '<button class="btn ghost" id="btn-replay">重新闯关</button>' +
    "</div>" +
    '<p class="tip" style="margin-top:8px">重新闯关为练习模式，不计入成绩与图鉴</p>' +
    "</div>" +
    '<div class="panel battle-log" id="recap" hidden>' +
    '<p class="eyebrow">战报 · 第 ' + rec.level + " 关</p>" +
    rows +
    "</div>"
  );
}

function wireDone(el, rec) {
  $("#btn-recap", el).onclick = () => {
    const r = $("#recap", el);
    r.hidden = !r.hidden;
  };
  $("#btn-replay", el).onclick = startReplay;
  const cd = $("#cd", el);
  const tick = () => {
    const now = new Date();
    const nx = new Date(now);
    nx.setHours(24, 0, 0, 0);
    let s = Math.max(0, Math.floor((nx - now) / 1000));
    const p = x => String(x).padStart(2, "0");
    cd.textContent = p(Math.floor(s / 3600)) + ":" + p(Math.floor(s % 3600 / 60)) + ":" + p(s % 60);
  };
  tick();
  cdTimer = setInterval(tick, 1000);
}

/* ---- 战斗画面（每日/图鉴再战共用） ---- */
function questionHTML() {
  const it = session.items[session.idx];
  const total = session.items.length;
  const mon = monsterFor(it.w);
  const segs = Array.from({ length: total }, (_, k) =>
    "<span" + (k < session.idx ? " class=\"on\"" : "") + "></span>").join("");
  const hintBits = session.tries
    ? "破绽：" + esc(hintPattern(it.w)) + " <small>（共 " + headword(it.w).length + " 个字母）</small>"
    : "";
  return (
    '<div class="panel">' +
    '<div class="hud">' +
    '<span class="lv num">' + (session.mode === "daily"
      ? "第 " + session.level + " 关"
      : session.mode === "review"
        ? "图鉴再战"
        : (session.mode === "replay" ? "重闯" : "试炼") + " · 第 " + session.level + " 关") + "</span>" +
    '<span class="hearts" id="hearts">' + heartsHTML() + "</span>" +
    '<span class="cnt num">' + (session.idx + 1) + " / " + total + "</span>" +
    "</div>" +
    '<div class="segbar">' + segs + "</div>" +
    '<div class="stage" id="stage">' +
    '<div class="monster" id="monster">' + px(mon.key) + "</div>" +
    "</div>" +
    '<p class="mname" style="margin-top:-6px">' + mon.name + "</p>" +
    '<div class="dlg">' +
    '<span class="who">词怪提问</span>' +
    '<p class="meaning">' + esc(it.m) + "</p>" +
    '<p class="hint" id="q-hint"' + (session.tries ? "" : " hidden") + ">" + hintBits + "</p>" +
    "</div>" +
    '<div class="q-row">' +
    '<input id="q-input" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false"' +
    ' placeholder="输入英文咒语"' + (session.revealed ? " disabled" : "") + ">" +
    '<button class="btn primary" id="q-submit"' + (session.revealed ? " disabled" : "") + ">发动</button>" +
    "</div>" +
    '<p class="q-answer" id="q-answer"' + (session.revealed ? "" : " hidden") + ">它逃走了！正确拼写：<b>" + esc(it.w) + "</b></p>" +
    '<button class="btn big" id="q-next"' + (session.revealed ? "" : " hidden") + ">下一个 ▸</button>" +
    "</div>"
  );
}

function wireQuestion(el) {
  const input = $("#q-input", el);
  const card = $("#q-card", el);
  $("#q-submit", el).onclick = () => submitAnswer(input);
  input.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      if (!session.revealed) submitAnswer(input);
    }
  });
  $("#q-next", el).onclick = () => { if (session.revealed) nextItem(); };
  if (card) card.addEventListener("keydown", e => {
    if (e.key === "Enter" && session.revealed) {
      e.preventDefault();
      nextItem();
    }
  });
  input.focus();
}

/* ---- 战绩 ---- */
function renderStats() {
  const el = $("#view-stats");
  const s = calcStreak();
  const ds = Object.keys(records);
  const totW = ds.reduce((a, d) => a + records[d].total, 0);
  const firstW = ds.reduce((a, d) => a + records[d].firstTry, 0);
  const doneLv = Math.min(progress.currentLevel - 1, LEVELS.length);
  el.innerHTML =
    '<div class="panel">' +
    '<p class="eyebrow">冒险成绩单</p>' +
    '<div class="stat-grid">' +
    '<div class="stat"><b>' + s.cur + "</b><span>连击天数</span></div>" +
    '<div class="stat"><b>' + s.best + "</b><span>最长连击</span></div>" +
    '<div class="stat"><b>' + ds.length + "</b><span>出征天数</span></div>" +
    '<div class="stat"><b>' + totW + "</b><span>击败词怪</span></div>" +
    '<div class="stat"><b>' + (totW ? Math.round(firstW / totW * 100) + "%" : "--") + "</b><span>一击必杀率</span></div>" +
    '<div class="stat"><b>' + Object.keys(wrongbook).length + "</b><span>图鉴在押</span></div>" +
    "</div></div>" +
    '<div class="panel">' +
    '<p class="eyebrow">闯关进度</p>' +
    '<div class="barwrap"><span>已通关卡</span><b>' + doneLv + " / " + LEVELS.length + "</b></div>" +
    '<div class="expbar"><i style="width:' + Math.round(doneLv / LEVELS.length * 100) + '%"></i></div>' +
    "</div>";
}

/* ---- 日志（日历） ---- */
function renderCalendar() {
  const el = $("#view-calendar");
  const first = new Date(calY, calM, 1);
  const days = new Date(calY, calM + 1, 0).getDate();
  const lead = first.getDay();
  let cells = "";
  for (let i = 0; i < lead; i++) cells += '<div class="cal-cell"></div>';
  for (let d = 1; d <= days; d++) {
    const key = calY + "-" + String(calM + 1).padStart(2, "0") + "-" + String(d).padStart(2, "0");
    const r = records[key];
    let cls = "";
    if (r) cls = r.total > 0 && r.passed === r.total ? (r.firstTry === r.total ? "c3" : "c2") : "c1";
    cells += '<div class="cal-cell ' + (key === today ? "today " : "") + cls + '">' + d +
      (r ? '<span class="cal-badge">' + r.passed + "/" + r.total + "</span>" : "") + "</div>";
  }
  const weeks = ["日", "一", "二", "三", "四", "五", "六"]
    .map(w => '<div class="cal-cell wk">' + w + "</div>").join("");
  el.innerHTML =
    '<div class="panel">' +
    '<p class="eyebrow">冒险日志</p>' +
    '<div class="cal-head">' +
    '<button class="btn ghost sm" id="cal-prev">‹ 上月</button>' +
    "<b>" + calY + " 年 " + (calM + 1) + " 月</b>" +
    '<button class="btn ghost sm" id="cal-next">下月 ›</button>' +
    "</div>" +
    '<div class="cal-grid">' + weeks + cells + "</div>" +
    '<p class="tip">金 = 三星 · 绿 = 全通过 · 红 = 有逃脱</p>' +
    "</div>";
  $("#cal-prev", el).onclick = () => { calM--; if (calM < 0) { calM = 11; calY--; } render(); };
  $("#cal-next", el).onclick = () => { calM++; if (calM > 11) { calM = 0; calY++; } render(); };
}

/* ---- 图鉴（错词本） ---- */
function renderWrongbook() {
  const el = $("#view-wrongbook");
  if (session && session.mode === "review") {
    if (session.idx >= session.items.length) {
      el.innerHTML =
        '<div class="panel center empty-pad">' +
        '<p class="eyebrow">再战结束</p>' +
        '<div class="score-line num">' + session.mastered + "<small> / " + session.items.length + "</small></div>" +
        '<p class="tip">收服 ' + session.mastered + " 只 · 逃脱 " + session.stillWrong + " 只</p>" +
        '<div style="margin-top:14px;display:flex;gap:10px;justify-content:center">' +
        '<button class="btn primary" id="btn-again">再战一轮</button>' +
        '<button class="btn ghost" id="btn-exit">收工</button>' +
        "</div></div>";
      $("#btn-again", el).onclick = startReview;
      $("#btn-exit", el).onclick = () => { session = null; render(); };
      return;
    }
    el.innerHTML = questionHTML();
    wireQuestion(el);
    return;
  }
  const keys = Object.keys(wrongbook)
    .sort((a, b) => wrongbook[b].count - wrongbook[a].count ||
      (wrongbook[b].lastWrong || "").localeCompare(wrongbook[a].lastWrong || ""));
  if (!keys.length) {
    el.innerHTML =
      '<div class="panel center empty-pad">' +
      '<div class="stage" style="min-height:56px;padding:2px 0"><div class="monster">' + px("ghost") + "</div></div>" +
      "<p>图鉴空空如也</p>" +
      '<p class="tip">还没有词怪从你手下逃脱过</p></div>';
    return;
  }
  el.innerHTML =
    '<div class="panel">' +
    '<p class="eyebrow">图鉴 · 未收服 ' + keys.length + " 只</p>" +
    keys.map(w =>
      '<div class="dex-row">' + px(monsterFor(w).key, 6) +
      '<div class="dw"><b>' + esc(w) + '</b><span class="wb-m">' + esc(wrongbook[w].m) + "</span></div>" +
      '<span class="flee-badge">逃脱×' + wrongbook[w].count + "</span></div>").join("") +
    '<div class="center" style="margin-top:16px">' +
    '<button class="btn primary big" id="btn-review-start">再战词怪（' + keys.length + " 只）</button></div>" +
    "</div>";
  $("#btn-review-start", el).onclick = startReview;
}

/* ---- 试炼场（任选一关练手，完全不改存档） ---- */
function renderPractice() {
  const el = $("#view-practice");
  if (session && session.mode === "practice") {
    if (session.idx >= session.items.length) {
      el.innerHTML =
        '<div class="panel center empty-pad">' +
        '<p class="eyebrow">试炼完成</p>' +
        '<div class="score-line num">' + session.hits + "<small> / " + session.items.length + "</small></div>" +
        '<p class="tip">本次为试炼，不计成绩、不进图鉴</p>' +
        '<div style="margin-top:14px"><button class="btn" id="btn-back">返回</button></div>' +
        "</div>";
      $("#btn-back", el).onclick = () => { session = null; render(); };
      return;
    }
    el.innerHTML = questionHTML();
    wireQuestion(el);
    return;
  }
  const best = {};   // level -> 历史最优颜色（c3 > c2 > c1，重复闯同一关取最好成绩）
  const rank = { c1: 1, c2: 2, c3: 3 };
  for (const d of Object.keys(records)) {
    const r = records[d];
    if (!r.total) continue;
    const c = r.passed === r.total ? (r.firstTry === r.total ? "c3" : "c2") : "c1";
    if (!best[r.level] || rank[c] > rank[best[r.level]]) best[r.level] = c;
  }
  const cur = progress.currentLevel;
  const cells = LEVELS.map((_, i) => {
    const n = i + 1;
    const cls = ((best[n] || "") + (n === cur ? " cur" : "")).trim();
    return '<button class="lv-cell' + (cls ? " " + cls : "") + '" data-lv="' + n + '">' + n + "</button>";
  }).join("");
  el.innerHTML =
    '<div class="panel">' +
    '<p class="eyebrow">试炼场</p>' +
    '<p class="tip" style="margin:0 0 10px">任选一关练手 · 不计成绩 · 不进图鉴</p>' +
    '<div class="lv-grid">' + cells + "</div>" +
    '<p class="tip">金 = 三星 · 绿 = 全通过 · 红 = 有逃脱 · 虚线框 = 当前进度</p>' +
    "</div>";
  el.querySelectorAll(".lv-cell").forEach(b => { b.onclick = () => startPractice(+b.dataset.lv); });
}

/* ================= 启动 ================= */
window.addEventListener("hashchange", render);
render();
