# zelda-savegame-editors

**English** | [中文](#中文说明)

Static, browser-based savegame editors for **The Legend of Zelda: Breath of the Wild (BotW)** and **Tears of the Kingdom (TotK)** — localized into Chinese and extended with batch tools, completionism management, and safety fixes. No build step, no backend: all editing happens locally in the browser.

> **Origin:** This is a fork of [marcrobledo/savegame-editors](https://github.com/marcrobledo/savegame-editors) (specifically `zelda-botw` and `zelda-totk`). The original upstream work remains credited to Marc Robledo; the Chinese localization and the enhancements listed below were implemented on top of it with AI assistance.

## Included Editors

| Game | Entry point | Sample save |
| --- | --- | --- |
| Breath of the Wild | `savegame-editors/zelda-botw/index.html` | `savegame-editors/zelda-botw/game_data.sav` |
| Tears of the Kingdom | `savegame-editors/zelda-totk/index.html` | `savegame-editors/zelda-totk/progress.sav` |

## Key Features vs. Upstream

- **Bilingual interface** — Simplified / Traditional Chinese and English, including startup screen, dialogs, tooltips, toasts, tab titles, map-pin fields, and all item names (1,472 TotK catalog IDs are fully translated in Simplified Chinese). Language switching is immediate and persisted.
- **Game-accurate numeric bounds** — Durability and fuse durability up to `6,553,500`; per-item key-item caps; max hearts floored at 3; stamina maximization capped at 3 wheels with `*Infinite` available for manual selection; editable horse-point counter.
- **One-click and batch operations** — Per-row Maximize / Initialize on the home screen, three durability buttons (Repair / Restore default / Maximize), Select all, three-state batch buttons, one-click armor upgrade, unique-item and Champion-skill exclusivity, equipment duplication, and toast feedback reporting the actual number of changes (including 0).
- **Completionism and map pins** — Card-based progress with paired Unlock all / Initialize and Mark / Unmark pins, automatic pin cancellation on unlock, per-pin editor with JSON import/export (BotW), Hyrule Compendium unlock and stock-photo conversion, and history stats.
- **Horse and tack management** — List-style horse page and batch deletion (BotW), add-horse with automatic tack item creation, and bidirectional reference-counted horse ↔ saddle/reins linkage shared across both games.
- **Inventory and blueprint safety** — BotW splits bows and the 6 arrow types into separate lists with deduplicated filling, handles sparse item arrays (slot holes in third-party saves) without shifting the wrong slot, and bounds equipment attribute writes to the real capacity (weapons 20 / bows 14 / shields 20); TotK annotates blueprint parts, fixes the upstream empty-slot overwrite bug (safe insertion/deletion with length-chain and pointer handling, keeping the current tab on reload), and aborts over-capacity horse imports.
- **Local `file://` usability** — Master-editor hash CSV fetch falls back to bundled script data so the editor still opens directly without a local server; the save file input resets after each load and on close, so closing a save and reopening the same file works again.
- **Unified layout** — Both games share the same interaction skeleton, empty-list handling, button grouping, and 142.5 px input/select sizing across list pages and the master editor; narrow viewports wrap map-pin rows, scroll wide Master tables, and stay free of horizontal overflow down to 360 px.
- **Data integrity fixes** — Single download on Save Changes (BotW); numeric-string tolerance in `MarcFile` writes and localized save-error messages; main-screen edits and the Master editor no longer overwrite each other (edits are flushed before entering the tab, the main screen reloads after leaving, and saving on the Master tab never re-flushes stale UI values); TotK horse edits are no longer reset to defaults when another field changes; "mark missing" pins target the actually missing shrines / lightroots; dialogs render plain text (no HTML injection) and mobile dialog history no longer closes a newly opened dialog; modal/button-state and toast-layering fixes.

For a full item-by-item comparison, see [`zelda-editors-功能对比报告.html`](zelda-editors-功能对比报告.html) (Chinese); for the condensed summary, see [`zelda-editors-功能差异总结报告.html`](zelda-editors-功能差异总结报告.html) or its bilingual [Markdown version](zelda-editors-功能差异总结报告.md).

## Usage

1. Open `savegame-editors/index.html` in a browser (either directly via `file://` or from a static host), or go straight to a game's `index.html`.
2. Load your save file by drag-and-drop or the file picker, or click the sample-save button to try it out.
3. Edit values, then click **Save Changes** to download the modified savegame and replace the original file in your game folder.

**Always back up your save file before editing.** Modifications are applied in memory until you export; a few operations (blueprint deletion, save-slot compression) rewrite binary structures and cannot be undone if the overwritten file is lost.

## Development & Validation

No dependencies need to be installed:

```bash
npm run check:syntax   # node --check on every JS file
npm test               # node --test tests/*.test.js
npm run verify         # both of the above
```

`tests/verify.test.js` covers save loading/saving, numeric bounds, layout and localization rules, and the enhancements above.

### Review & Acceptance Boundary

Code review follows a two-tier boundary defined in [`审查与验收边界.md`](审查与验收边界.md) (Chinese):

- **P0 (out of boundary, must fix, blocks acceptance)** — only reproducible issues that corrupt save bytes, silently drop or revert user edits, produce results opposite to the user's intent on a reachable UI path, break cross-structure references (equipment ↔ FLAGS, horse ↔ tack, map pins, completion counts), or crash/lock the editor.
- **P1 (in boundary, record only, accepted)** — visual, interaction, wording and performance polish; recorded once in the boundary document and not reopened.
- **P2 (out of scope, ignored)** — dead code, unreachable branches, error-message-only defects, style issues, and theoretical inputs that require bypassing the UI.

A review round with no P0 passes acceptance as-is, without opening another round; see the boundary document for the exit criteria and the archive of previous rounds.

## Deployment

The site is pure static content served by **Cloudflare Workers Static Assets** (`wrangler.jsonc` points `assets.directory` to `./savegame-editors`; no Worker script or build step):

```bash
npx wrangler@latest dev
npx wrangler@latest deploy --dry-run
npx wrangler@latest deploy
```

See [`发布指南.md`](发布指南.md) (Chinese) for full deployment, custom-domain, and rollback instructions. Query strings such as `?v=` / `?version=` on asset URLs are intentionally kept as a cache-busting mechanism after releases.

## License & Disclaimer

MIT License — see [`LICENSE`](LICENSE). This project is an unofficial fan tool and is not affiliated with Nintendo. Use at your own risk; the authors are not responsible for corrupted or lost save data. Original upstream editors © Marc Robledo.

---

## 中文说明

[返回英文](#zelda-savegame-editors)

《塞尔达传说：旷野之息》（BotW）与《塞尔达传说：王国之泪》（TotK）的网页版静态存档编辑器，在 upstream 基础上完成中文本地化并扩展了批量操作、完成度管理与多项安全修复。纯前端实现，无需构建、无需后端，所有编辑均在本地浏览器内完成。

> **项目来源**：本项目 fork 自 [marcrobledo/savegame-editors](https://github.com/marcrobledo/savegame-editors) 的 `zelda-botw` 与 `zelda-totk`，原作版权归 Marc Robledo 所有；中文界面及下述增强功能为在此基础上借助 AI 完成。

### 包含的编辑器

| 游戏 | 入口文件 | 示例存档 |
| --- | --- | --- |
| 旷野之息 | `savegame-editors/zelda-botw/index.html` | `savegame-editors/zelda-botw/game_data.sav` |
| 王国之泪 | `savegame-editors/zelda-totk/index.html` | `savegame-editors/zelda-totk/progress.sav` |

### 相对原版的主要功能差异与增强

- **双语界面**：简 / 繁中文与英文，覆盖启动页、弹窗、提示、Toast、标签页标题、地图标记字段及全部物品名（王国之泪简体下 1472 个目录 ID 全部有中文名），切换即时生效并记住偏好。
- **贴合游戏实际的数值范围**：耐久与余料耐久上限 6553500；重要物品按游戏实际上限分级；最大心下限 3 颗心；精力最大化限定 3 圈并保留「*无限」手动可选；驿站点数可编辑。
- **一键与批量操作**：首页按行「最大化 / 初始化」、耐久三按钮（修复 / 恢复默认 / 最大化）、全选、批量按钮三态、防具一键满级、唯一物品与英杰技能排他、整装备复制，操作后右下角 Toast 反馈实际修改数量。
- **完成度与地图标记**：卡片式进度条与成对「解锁全部 / 初始化」「在地图上标记 / 取消标记」，解锁自动撤销该分类图钉；旷野之息新增逐项地图标记弹窗（支持 JSON 导入导出）、履历区块与图鉴「自拍换官方照」。
- **马匹与鞍缰管理**：旷野之息马匹页列表化与批量删除；两作「添加马」自动补鞍 / 缰，并实现马 ↔ 鞍 / 缰双向引用计数关联（删马按引用数连带处理，反向删鞍缰保留马匹）。
- **分类与蓝图安全**：旷野之息将弓与 6 种箭矢拆为独立列表并去重填满，支持含空洞的第三方物品数组（删除 / 复制 / 重排不错位），装备属性数组按真实容量（武器 20 / 弓 14 / 盾 20）写入；王国之泪新增蓝图部件标注，修复原版空槽覆写破坏长度链的问题，支持安全的蓝图插入与删除（原地重载保留当前页签），并在马匹导入超出容量时中止。
- **本地双击可用**：大师编辑器哈希文件 fetch 失败自动回退到脚本数据，无本地服务器也能直接打开；文件选择框每次加载后与关闭存档时自动重置，关闭存档后可再次载入同一存档。
- **统一版式**：两作交互骨架、空列表处理与按钮分组一致，列表页与大师编辑器输入框 / 下拉框统一为 142.5px 基准；窄屏下地图标记行折行、大师表格横向滚动，360px 宽度起无横向溢出。
- **数据一致性修复**：修复旷野之息「保存更改」双弹窗、`MarcFile` 写入拒绝数字字符串导致的保存报错、保存错误提示本地化及弹窗 / 按钮态缺陷；主界面与大师页签互不覆盖（进入前 flush、离开后按缓冲重载、大师页签保存不回写旧界面值）；王国之泪马匹改任意字段不再被默认值回退；神庙 / 树根的「标记遗漏点」改为标记真正未完成项；弹窗文案纯文本渲染（无 HTML 注入），移动端弹窗历史栈不再误关新弹窗；Toast 层级置于工具条之上。

逐项对照见 [`zelda-editors-功能对比报告.html`](zelda-editors-功能对比报告.html)；精简总结见 [`zelda-editors-功能差异总结报告.html`](zelda-editors-功能差异总结报告.html) 及其中英双语 [Markdown 版本](zelda-editors-功能差异总结报告.md)。

### 使用方法

1. 用浏览器打开 `savegame-editors/index.html`（支持 `file://` 直接打开或静态托管），也可直接进入对应游戏的 `index.html`。
2. 拖放或选择存档文件加载，或点击示例存档按钮体验。
3. 编辑完成后点击「保存更改」下载修改后的存档，并替换游戏目录中的原文件。

**编辑前请务必备份存档。** 未点「保存更改」前修改仅存在于内存；蓝图删除、存档压缩等操作会改写二进制结构，覆盖原文件后无法撤销。

### 开发与校验

无需安装依赖：

```bash
npm run check:syntax   # 逐个执行 node --check
npm test               # node --test tests/*.test.js
npm run verify         # 以上两项
```

`tests/verify.test.js` 覆盖存档加载 / 保存、数值边界、版式与本地化规则以及上述增强功能。

### 审查与验收边界

代码审查统一按 [`审查与验收边界.md`](审查与验收边界.md) 的两级边界判定：

- **P0（超出边界，必须修复，阻断验收）**：仅限可复现且会造成以下后果的问题——存档字节写错、用户修改被静默丢弃或回退、正常操作路径下结果与意图相反、跨结构引用不一致（装备 ↔ 属性、马匹 ↔ 鞍缰、地图标记、完成度计数）、编辑器崩溃或无法继续使用。
- **P1（边界内，只记录不修，验收通过）**：视觉、交互、文案与性能打磨项；首次发现记入边界文档的「已知问题清单」一次，此后不重开。
- **P2（边界外，直接忽略）**：死代码、不可达分支、仅影响报错文案的缺陷、代码风格与需绕过 UI 才能触发的理论输入。

一轮审查若无 P0 即验收通过，不再主动开启下一轮；验收标准与前几轮问题的归档见该文档。

### 部署

站点为纯静态资源，使用 **Cloudflare Workers Static Assets** 托管（`wrangler.jsonc` 中 `assets.directory` 指向 `./savegame-editors`，无 Worker 脚本、无构建步骤）：

```bash
npx wrangler@latest dev
npx wrangler@latest deploy --dry-run
npx wrangler@latest deploy
```

完整部署、自定义域名与版本回退说明见 [`发布指南.md`](发布指南.md)。资源 URL 上的 `?v=` / `?version=` 查询串为发版后强制刷新浏览器缓存而保留。

### 许可与免责

MIT License，详见 [`LICENSE`](LICENSE)。本项目为非官方粉丝工具，与任天堂无关；使用风险自负，作者不对存档损坏或丢失负责。原版编辑器版权归 Marc Robledo 所有。
