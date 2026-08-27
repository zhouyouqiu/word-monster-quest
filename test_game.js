// 无头回归测试：stub DOM/localStorage，验证判定规则 + 每日/复习/重闯流程 + streak + 星级
// 运行：node test_game.js（结算页 cdTimer 的 setInterval 会保活 node，跑完 kill 即可）
const fs = require("fs");
const path = require("path");
const els = {};
const mkEl = () => ({
  hidden: false, innerHTML: "", textContent: "", value: "", disabled: false, offsetWidth: 0,
  classList: { add() {}, remove() {}, toggle() {} },
  addEventListener() {}, focus() {}, onclick: null, style: {},
  appendChild() {}, remove() {},
  querySelector: sel => els[sel] || (els[sel] = mkEl())
});
global.document = {
  querySelector: sel => els[sel] || (els[sel] = mkEl()),
  querySelectorAll: () => [],
  createElement: () => mkEl(),
  documentElement: mkEl()
};
const saved = {};
global.localStorage = {
  getItem: k => (k in saved ? saved[k] : null),
  setItem: (k, v) => { saved[k] = String(v); },
  removeItem: k => { delete saved[k]; }
};
global.location = { search: "", hash: "", pathname: "/t" };
global.history = { replaceState() {} };
global.window = { addEventListener() {} };
global.confirm = () => true;
const sleep = ms => new Promise(r => setTimeout(r, ms));

const DIR = __dirname;
const srcData = fs.readFileSync(path.join(DIR, "data.js"), "utf8");
const src = fs.readFileSync(path.join(DIR, "app.js"), "utf8");
const test = `
(async () => {
  const ok = (name, cond) => console.log((cond ? "PASS" : "FAIL") + "  " + name);

  // ---- 判定规则 ----
  ok("answers pop（popular）", ["pop","popular"].every(a => answersOf("pop（popular）").includes(a)));
  ok("answers toward（s）", answersOf("toward（s）").includes("towards") && answersOf("toward（s）").includes("toward"));
  ok("answers bike=bicycle", answersOf("bike=bicycle").includes("bike") && answersOf("bike=bicycle").includes("bicycle"));
  ok("answers shall（should）", answersOf("shall（should）").includes("shall") && answersOf("shall（should）").includes("should"));
  ok("norm 大小写/空格", norm("  Don't ") === "don't");
  ok("hintPattern", hintPattern("postcard") === "p _ _ _ _ _ _ _");
  ok("headword", headword("toward（s）") === "toward" && headword("kilo=kilogram") === "kilo");

  // ---- 每日流程：第3词提示后通过，第8词两连错，其余一次通过 ----
  startDaily();
  const input = els["#q-input"];
  const plan = { 3: "hint", 7: "wrong" };
  for (let i = 0; i < 14; i++) {
    const it = session.items[i];
    if (plan[i] === "hint") {
      input.value = "xxx"; submitAnswer(input);
      input.value = it.answers[0]; submitAnswer(input);
    } else if (plan[i] === "wrong") {
      input.value = "xxx"; submitAnswer(input);
      input.value = "yyy"; submitAnswer(input);
      nextItem();
    } else {
      input.value = it.answers[0]; submitAnswer(input);
    }
    await sleep(750);
  }
  await sleep(200);
  const rec = records[today];
  ok("record 计分 12/13/14", rec.firstTry === 12 && rec.passed === 13 && rec.total === 14);
  ok("record.words 状态", rec.words[3][2] === "hint" && rec.words[7][2] === "wrong" && rec.words[0][2] === "first");
  ok("关卡推进 1→2", progress.currentLevel === 2);
  ok("错词本 1 词 count=1", Object.keys(wrongbook).length === 1 && Object.values(wrongbook)[0].count === 1);
  ok("存档已写", "dv_records" in global.localStorage.savedKeys());

  // ---- 复习流程：该错词再错 ----
  const wkey = Object.keys(wrongbook)[0];
  startReview();
  input.value = "zzz"; submitAnswer(input);
  input.value = "qqq"; submitAnswer(input);
  nextItem();
  ok("复习小结", session.idx === 1 && session.mastered === 0 && session.stillWrong === 1);
  ok("错词 count=2", wrongbook[wkey] && wrongbook[wkey].count === 2);

  // ---- 复习答对移除 ----
  startReview();
  input.value = wkey; submitAnswer(input);
  await sleep(750);
  ok("答对移出错词本", Object.keys(wrongbook).length === 0);

  // ---- 重闯：练习模式，不改成绩/图鉴 ----
  const recBefore = JSON.stringify(records[today]);
  const wbBefore = JSON.stringify(wrongbook);
  startReplay();
  ok("重闯会话建立", session && session.mode === "replay" && session.items.length === 14);
  input.value = session.items[0].answers[0]; submitAnswer(input);
  await sleep(750);
  input.value = "zzz"; submitAnswer(input);
  input.value = "yyy"; submitAnswer(input);
  nextItem();
  ok("重闯计命中/未中", session.hits === 1 && session.miss === 1);
  session = null; render();
  ok("重闯不改变成绩", JSON.stringify(records[today]) === recBefore);
  ok("重闯不改图鉴", JSON.stringify(wrongbook) === wbBefore);

  // ---- 试炼：任选一关（第 50 关），同样不改存档 ----
  startPractice(50);
  ok("试炼会话建立（第 50 关 14 词）", session && session.mode === "practice" && session.level === 50 && session.items.length === 14);
  ok("试炼取词与第 50 关一致", session.items[0].w === LEVELS[49][0][0] && session.items[13].w === LEVELS[49][13][0]);
  input.value = session.items[0].answers[0]; submitAnswer(input);
  await sleep(750);
  input.value = "zzz"; submitAnswer(input);
  input.value = "yyy"; submitAnswer(input);
  nextItem();
  ok("试炼计命中/未中", session.hits === 1 && session.miss === 1);
  session = null; render();
  ok("试炼不改变成绩", JSON.stringify(records[today]) === recBefore);
  ok("试炼不改图鉴", JSON.stringify(wrongbook) === wbBefore);

  // ---- streak ----
  ok("streak cur=1 best=1", calcStreak().cur === 1 && calcStreak().best === 1);
  // 模拟昨天也有记录
  const y = dayOffset(today, -1);
  records[y] = { level: 0, total: 14, firstTry: 10, passed: 12, words: [] };
  ok("streak cur=2", calcStreak().cur === 2);
  delete records[y];

  // ---- 未公布答案时"下一个"不可推进（旧版可跳词产生 0/0 记录） ----
  startDaily();
  const idx0 = session.idx;
  els["#q-next"].onclick();
  ok("未公布答案点下一个不推进", session.idx === idx0);
  session = null;

  // ---- 0 分只给 0 星 ----
  const html0 = doneHTML({ level: 1, total: 14, firstTry: 0, passed: 0, words: [] });
  ok("0/14 记录 = 0 星", html0.split('"earned"').length - 1 === 0);
  ok("14/14 全一次 = 3 星", doneHTML({ level: 1, total: 14, firstTry: 14, passed: 14, words: [] }).split('"earned"').length - 1 === 3);

  // ---- 词怪图鉴扩容 & 分档 ----
  const CUTE_KEYS = ["slime", "spider", "crab", "bee"];
  const MID_KEYS = ["ghost", "bat", "shroom", "squid"];
  const BOSS_KEYS = ["cyclops", "skeleton", "dragon", "cobra"];
  ok("图鉴 12 只且键唯一", MONSTERS.length === 12 && new Set(MONSTERS.map(m => m.key)).size === 12);
  let sprOk = true;
  for (const m of MONSTERS) {
    const s = SPRITES[m.key];
    if (!s || !s.rows.length) sprOk = false;
    else for (const r of s.rows) for (const ch of r) if (ch !== "." && !s.pal[ch]) sprOk = false;
  }
  ok("12 只精灵定义完整（字符均在调色板内）", sprOk);
  ok("短词→小怪池", CUTE_KEYS.includes(monsterFor("cat").key) && CUTE_KEYS.includes(monsterFor("time").key));
  ok("中词→中怪池", MID_KEYS.includes(monsterFor("house").key) && MID_KEYS.includes(monsterFor("monster").key));
  ok("长词→首领池", BOSS_KEYS.includes(monsterFor("notebook").key) && BOSS_KEYS.includes(monsterFor("beautiful").key));
  ok("同词同怪（含别名归一）", monsterFor("toward（s）").key === monsterFor("toward").key && monsterFor("chocolate").key === monsterFor("chocolate").key);
  ok("守门怪按关卡分档", CUTE_KEYS.includes(gateMonster(2).key) && MID_KEYS.includes(gateMonster(50).key) && BOSS_KEYS.includes(gateMonster(100).key));

  console.log("---- done ----");
})().catch(e => { console.error("TEST FAIL", e); process.exit(1); });
`;
global.localStorage.savedKeys = () => saved;
eval(srcData + "\n" + src + test);
