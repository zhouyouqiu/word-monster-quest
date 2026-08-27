# CLAUDE.md

每日默写 · 词怪大冒险（Word Monster Quest）—— 纯前端"每日默写单词"游戏。无框架、无构建、无依赖、离线可用，成绩存 localStorage。推送到 GitHub（zhouyouqiu/word-monster-quest）后 Cloudflare Pages 自动部署。

## 运行与调试
- `open index.html`（file:// 即可玩）
- 调试参数：`?date=YYYY-MM-DD` 覆盖"今天"；`?reset=1` 清空存档（dv_records / dv_progress / dv_wrongbook）
- PWA：iOS 经 Safari「添加到主屏幕」全屏运行（manifest + apple meta + 像素图标已配好）

## 文件
| 文件 | 说明 |
| --- | --- |
| `app.js` | 全部逻辑；hash 路由 5 视图 today/practice/stats/calendar/wrongbook |
| `style.css` | FC 像素 RPG 风：3px 硬边框、零圆角、硬投影 |
| `data.js` | 113 关 1580 词，由 `gen_data.py` 生成（词表源：`~/Downloads/初中英语1600词汇_文字版.txt` 第一部分，脚本内为绝对路径） |
| `test_game.js` | 无头回归测试（stub DOM/localStorage），见下 |

## 游戏规则（改动前必读）
- 顺序闯关：每天一关（`progress.currentLevel`），当天存在 `records[today]` 即已完成
- 每词两次机会：错一次显示首字母提示；再错公布答案并记入错词本
- `session` 四种模式：**daily**（计分）/ **review**（图鉴再战：答对移出错词本，答错 count+1）/ **replay**（重闯当天关）与 **practice**（试炼场任选一关）——重闯/试炼共用 `buildPractice()`，**完全不改任何存档**（`revealAnswer` 写错词本仅限 daily/review）
- 星级：全一次对=3 · 全通过=2 · 通过一部分=1 · 全错=0；判定必须带 `total > 0` 防御（0/0 空记录曾误判三星）
- 日历配色：c1 红=有错 · c2 绿=全通过 · c3 金=全一次通过
- 记录 schema：`{level,total,firstTry,passed,words:[[w,m,state]]}`，state ∈ `first`/`hint`/`wrong`
- 答案判定：`norm()` 归一小写/空格/弯直引号；7 个特殊词条（`a=b`、`X（Y）` 形式）两侧都算对（`answersOf()`）
- 词怪分档：词头 ≤4 字母→小怪池 · 5-7→中怪池 · ≥8→首领池（12 只，`monsterFor` 池内哈希，**同词永远同怪**）；关卡守门怪按 113 关三等分（1-37/38-75/76-113）同规则分档（`gateMonster`）
- 启动时清理 `total=0` 的历史脏记录

## 踩过的坑（勿重蹈）
- **CSS `hidden` 属性 vs `display` 规则**：任何设置了 `display`（含 ID 选择器）的元素，`hidden` 属性会被压过而不隐藏——凡用 `hidden` 切换显示的元素必须显式写 `#xxx[hidden]{display:none}`（`#q-next`、`.tab-badge` 因此出过"跳词拿三星"的 bug）
- **iOS Safari 底栏**：不要用 `position:fixed` 做底栏（键盘/工具栏会脱位）；现为 `position:sticky` + body flex + `min-height:var(--app-h)`（JS 用 `visualViewport.height` 实测注入，勿改回 `100dvh`——WebKit 首次布局取值错误）
- 字符串拼接注意引号配对（`'...' + x + "..." + y + '...'` 混用时易错，历史出错两次）

## 测试
```
node test_game.js
```
36 项断言覆盖：判定规则、每日计分、关卡推进、错词本增删、streak、重闯/试炼不改存档、跳词防御、星级边界、词怪分档与图鉴完整性。改 `app.js` 逻辑后必跑。注意：结算页 `cdTimer` 的 `setInterval` 会保活 node，输出 `---- done ----` 后 Ctrl-C 即可。

## 约定
- UI 文案中文、游戏语汇（词怪/图鉴/连击/收服）；commit message 英文、conventional commits
- 像素精灵为纯 CSS `box-shadow`（`SPRITES` + `px(name, u)`），不引入图片；`icon-*.png` 为静态资产
- 改完即 `git push`（自动部署），无需本地预览服务器
