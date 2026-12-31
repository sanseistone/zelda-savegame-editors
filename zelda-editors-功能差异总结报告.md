# Zelda Savegame Editors — Functional Differences & Enhancements vs. Upstream

**English** | [中文](#中文说明)

<a id="english"></a>

> **Scope:** Upstream = unmodified `marcrobledo/savegame-editors` (`zelda-botw` / `zelda-totk`); This project = current working copy.
> Only functional differences and enhancements are listed here — validation procedures and known limitations are omitted.
> Source: [`zelda-editors-功能对比报告.html`](zelda-editors-功能对比报告.html), plus enhancements and data-integrity fixes landed on 2026-12-30 / 12-31.

## 1. Localization & Bilingual Coverage

The upstream interface is English-only; this project provides full Chinese localization with complete bilingual dictionaries.

| Scope | Area | Difference / Enhancement |
|---|---|---|
| Both | Full Chinese UI | **New** — Startup screen, tabs, buttons, headers, dialogs, toasts, prompts, map-pin editor fields/enums, and 65 enemy × 5 stat labels in the history section all support Simplified / Traditional Chinese; switching takes effect immediately. |
| Both | Browser tab title | **New** — Tab title follows the selected language (English by default) and persists across reloads. |
| Both | Complete bilingual dictionaries | **Improved** — Added English translations for all custom features (zero Chinese strings left in English mode); Simplified Chinese and English dictionaries are kept key-for-key aligned; the risk-warning dialog is localized with unified button styling. |
| BotW | Language-switch round-trip | **Fixed** — Elements record their original source text and re-translate from it unless externally modified, so repeated English ↔ Chinese switches no longer mix up labels that share one English translation. |
| TotK | 100% Chinese item dropdowns | **New** — Added 107 previously untranslated item IDs (13 weapons, 5 bows, 9 shields, 4 armors, 64 materials, 1 food, 10 key items, 1 horse), so all 1,472 catalog IDs display Chinese names in Simplified Chinese with no English IDs left. |
| BotW | Map dropdowns & horse labels | **New** — Chinese labels for map options while retaining original `value` identifiers; numbered bilingual labels ("普通马 NN / Horse NN") for 24 generic wild horse types; horse name cards refresh with the active language. |

## 2. Numeric Bounds & Game Semantics

Upstream numeric limits do not match in-game values and some fields are disabled; this project redefines them according to actual save semantics.

| Scope | Area | Difference / Enhancement |
|---|---|---|
| Both | Durability & fuse bounds | **Improved** — Durability and modifier value caps raised to `6553500`; TotK's two previously disabled fuse-durability inputs are now editable up to `6553500` and auto-fill the fuse material's default maximum on selection (clearing resets to `0 / -1`); editable-range hints added below each equipment row. |
| TotK | Real key-item caps | **Improved** — Unique items locked to `1` and non-editable; Sage's Vows `20`, Light of Blessing `152`, Moramora `147`, Korok Seeds `1000`, Travel Medallion `3`, Old Maps `31`, Tablet of Memory `12`, Yiga Schematics `34`, ore / crystals / spirit drops (魄) `999999`; stable points counter editable up to `999999` and synced bidirectionally with the home screen. |
| Both | Max hearts & stamina | **Improved** — Max-hearts dropdown floored at 3 hearts (abnormally low save values are clamped up); one-click Maximize caps stamina at 3 wheels in both games, while BotW adds `*Infinite` as a manual-only option matching TotK. |
| BotW | Playtime display | **Improved** — Replaced the read-only input with a plain numeric span moved directly below the game-version row and right-aligned to the same edge. |

## 3. One-Click & Batch Tools

Upstream relies mostly on manual per-item editing; this project adds per-row shortcuts, full durability toolsets, batch states, and uniqueness protection.

| Scope | Area | Difference / Enhancement |
|---|---|---|
| Both | Per-row Maximize / Initialize | **New** — Maximize / Initialize buttons on each home-screen numeric row (rupees, hearts, stamina, battery, stable points, inventory sizes; BotW also adds monies and Champion ability charges), affecting only that field and dispatching `change` for downstream validation; paired Unlock all / Initialize on completionism cards. |
| Both | Three durability buttons | **New** — Repair / Restore default / Maximize durability. Repair never lowers current durability and leaves modifier fields untouched; Maximize also fills both fuse-durability values; newly added equipment receives its official default durability. BotW repair semantics finalized as `min(default + page value, cap)` without lowering the current value. |
| Both | Select all, three-state batch bar & toasts | **New** — Select all / Deselect all on every list; batch buttons show/hide and enable/disable by three states (empty list / nothing selected / selected); Delete is last and shows the selected count (including the TotK food toolbar and the BotW horse toolbar); selection persists through upgrade/repair; a bottom-right toast reports the actual number of changes, including `0`, and is layered above the sticky toolbars. |
| Both | Automatic full-cap disabling | **New** — Maximize selected values is greyed out with a tooltip when every selected item is already at its cap; one-click fill-all and normal add buttons disable with "All added" once the catalog is complete and re-enable after deletion; completionism rows show Initialize when full and disable their pin button. |
| Both | One-click armor upgrade | **New** — Upgrade all raises selected armor to its maximum level in one action; already-maxed pieces are excluded and repeated clicks report `0` changes. |
| Both | Unique item / Champion skill exclusivity | **New** — Already-owned unique key items and same-group Champion skills (normal / enhanced are mutually exclusive) are disabled in dropdowns and silently skipped when adding; stackable items are unaffected; BotW's skill Upgrade / Downgrade button stays in the corresponding row and toggles both ways. |
| BotW | Equipment row menu & full duplication | **Improved** — Row actions include Repair durability, Infinite durability, duplicate entire equipment, and delete; duplication writes name, current durability, and modifier type/value into the real equipment property slots. |

## 4. Completionism & Map Pins

Upstream offers only scattered counters or a single bulk action; this project unifies both games into card-based progress management tied to pin data.

| Scope | Area | Difference / Enhancement |
|---|---|---|
| Both | Card-based completionism | **New** — BotW's six rows rebuilt as a 3-column full-width card grid matching TotK (progress bar + paired Unlock all / Initialize + bottom Mark / Unmark pins); TotK's 21 single-line cards share the same three-tier layout with 25 new `reset*` methods, and Initialize rolls back associated key-item quantities. |
| Both | Unlock ↔ pin linkage | **New** — Unlock all cancels existing pins for that category and disables the pin button; Initialize re-enables it. Mark / Unmark adds and removes pins precisely by coordinate + icon, removes the upstream 50-pin batch limit, and loaded saves that are already complete display Initialize immediately. |
| TotK | Missing-only pin targets & reset rollback | **Fixed** — Shrine / lightroot "pin missing" now marks the entries that are *not* cleared / lit (previously it pinned the completed ones); resetting discovered shrines also removes the corresponding `Obj_DungeonClearSeal` count from the pouch; lock-style GUID arrays tolerate malformed values instead of aborting initialization. |
| TotK | Map-pin sub-editor isolation | **Fixed** — Opening the Master map-pin sub-editor first flushes pending home-screen pin edits, and saving only refreshes the pin counter instead of reloading (and overwriting) the home-screen pins from the buffer. |
| BotW | Completionism & history sections | **New** — Ported TotK's history block (overall difficulty score, monsters defeated, compendium photos, locations discovered); each card's Initialize writes its counters and flags back to their initial state with a toast reporting the cleared count; initializing Koroks / defeated enemies / discovered locations also removes their map pins. |
| BotW | Per-item map-pin editor | **New** — Dialog editing 200 icon slots and 600 XYZ coordinate slots, writing back on Save only, with JSON import/export; fixes the modal `inert` state that broke navigation after closing the dialog. |
| Both | Hyrule Compendium actions | **New** — Unlock all writes stock photos without overwriting player photos; BotW's "Restore official photos" is renamed "Use stock photos" with result feedback; unlock counting corrected to "value ≠ 0" over the save's actual entry count. |
| TotK | Korok unlock cap | **Fixed** — Removed the upstream leftover 421 limit so Unlock all reaches `800/800`, syncing Korok Seed quantity by the difference. |

## 5. Horses & Saddle / Reins Management

Upstream horses have no batch capability and neither game links horses to tack; this project adds list management and bidirectional reference-counted linkage.

| Scope | Area | Difference / Enhancement |
|---|---|---|
| BotW | List-style horse page | **New** — Rebuilt to match TotK: fixed column header, index / checkbox / icon / name card, two-column edit grid, sticky bottom toolbar; untamed horses in a separate subdued row; supports select all, indeterminate state, row highlighting, and batch clearing of the five String64 fields with row hiding. |
| Both | Add horse | **New** — BotW's Add horse places a Giant Horse in the first empty slot (with dedicated mane / saddle / reins); TotK's add-horse also auto-creates tack. Both add the corresponding tack items to the key-items pouch (deduplicated, quantity 1). |
| Both | Bidirectional horse ↔ tack linkage | **New** — Deleting a horse counts live references across all slots and removes only saddles/reins no longer used by any remaining horse (shared tack is kept), with a toast listing removals. Conversely, deleting a tack item from the pouch clears the field and dropdown on every referencing horse (and its owned flag) while **keeping the horse**; manually changing a horse's saddle/reins or a tack item's ID syncs the other side. |
| TotK | Horse edit stability & import guard | **Fixed** — Editing any field of a named horse (Epona, Giant, White Giant…) no longer resets type / mane / saddle / reins to the default template; defaults apply only when the horse ID itself is switched. Importing a horse JSON while the pouch is full aborts instead of creating an over-capacity row. |

## 6. Inventory Categories & Blueprint Safety

| Scope | Area | Difference / Enhancement |
|---|---|---|
| BotW | Bows & arrows split | **New** — Separate "Bows" and "Arrows" lists: bows keep attribute and durability tools; arrows are fixed to 6 types with quantity-only editing and their own toolbar. Add arrows skips owned types, adds only the first missing type at `999`, and warns at `MAX_ITEMS=420`. |
| TotK | Blueprint part annotation | **New** — Parses CombinedActorInfo to annotate all 30 blueprint slots with part counts and names (e.g. "01 ★ · N parts Wooden Stick×3 Wooden Plank×2…"), shows "Empty slot" for blank entries, displays full part lists on hover and in a summary line, and redraws on language switch. |
| TotK | Blueprint deletion & safe empty-slot creation | **Fixed / New** — Fixes the upstream empty-slot overwrite bug where writing `6688` bytes in place broke the length chain and made the save unreadable: insertion/deletion now shifts the whole block by the hash type table and translates known pointers only (unknown version/Mod fields are preserved as scalars); `writeBinary` gains an out-of-bounds guard. A red Delete button resets Index, camera coordinates, and favorites with a save reminder; the toolbar is reflowed into one compact non-wrapping row. Reloading after insertion / deletion stays on the Master tab and runs the load routine once; the preview area carries a notice that blueprint data is sent to the third-party blehditor.ssmvc.org service. |
| BotW | Sparse inventories (slot holes) | **Fixed** — Saves whose item arrays contain empty slot holes are handled by real slot order for single delete, batch delete, duplicate, and remove-by-name (instead of the first contiguous prefix, which could delete or duplicate the wrong slot); add-all and arrow helpers skip occupied slots rather than overwriting them. |
| BotW | Equipment capacity guards | **Fixed** — FLAGS / FLAGSV attribute arrays are cleared and written within the real capacity (weapons 20 / bows 14 / shields 20) instead of the 420 item limit, preventing out-of-range writes into other save variables. |

## 7. Master Editor & Local `file://` Usability

| Scope | Area | Difference / Enhancement |
|---|---|---|
| Both | Double-click local use | **Fixed** — When fetching the master-editor hash CSV fails, the editor falls back to loading bundled hash script data, so `file://` no longer stalls on "Loading"; adds a collapsible usage guide. |
| Both | Master tab ↔ main screen isolation | **Fixed** — Entering the Master tab first flushes pending main-screen edits to the buffer; leaving it reloads the main screen from the buffer; saving on the Master tab no longer re-flushes stale UI values over variables edited directly in the Master editor. Invalid search patterns fall back to literal text matching (BotW), and mod-hash imports reset the file input after each pick (TotK). |
| Both | Shared library layout | **Unified** — Both game pages load the single shared `savegame-editors/savegame-editor.js` through a relative path (`../savegame-editor.js`); `master-var-zh.js` exists as identical copies in the shared folder and both game folders (loaded as `./master-var-zh.js`); the site is plain static hosting with versioned asset URLs and no service worker. |
| Both | Unified control sizing & layout | **Unified** — All inputs and selects across list pages and the master editor in both games share the BotW materials-page baseline (142.5 px wide; 34 px text inputs / 36 px selects), including batch and filter/page controls; home-screen numeric columns and coordinate-row right edges align between games without truncating long floats. |

## 8. Interaction Skeleton & Data Integrity Fixes

| Scope | Area | Difference / Enhancement |
|---|---|---|
| Both | Unified interaction skeleton | **Unified** — Startup screen, tabs, bottom button grouping (Select all → Add → batch operations → Delete), visual separators, sticky horizontally scrollable bars, and empty-list behavior (only Add visible) are consistent. |
| BotW | Double save dialog | **Fixed** — Removed the redundant `tempFile.save()` inside `save()`, so one click on Save Changes downloads once. |
| Both | Numeric-string write compatibility | **Fixed** — `MarcFile` now converts finite numeric strings before writing (retaining out-of-range / NaN guards), resolving `invalid savegame data` errors caused by `<select>` returning strings; save-error messages are localized. |
| Both | Dialog & button-state fixes | **Fixed** — Confirmation dialogs close automatically on accept; `showTab` uses flex so CSS `order` grouping applies; completionism silent edits no longer lose `COORDS` and break map-pin buttons; map-pin counting no longer stops at the first empty slot; map-pin editor save writes back only edited / imported slots (BotW). |
| Both | Same-file reload | **Fixed** — The save picker is cleared after each load and when closing the file, so load → close → load the same file triggers the editor again (previously Safari / Chrome fired no `change` event on the repeated selection). |
| Both | Dialog text & mobile history safety | **Fixed** — Alert / confirm dialogs render messages as plain text instead of HTML; mobile history closes the dialog synchronously before `history.back()`, so a delayed `popstate` no longer closes a newly opened dialog. |
| Both | Narrow-screen layout | **Fixed** — Coordinate groups can shrink in the 722–961 px range, TotK map-pin rows wrap on phones, the BotW Master table scrolls inside its own wrapper, and dialogs widen on narrow screens; 360 px viewports no longer overflow horizontally. |

---

## 中文说明

[返回英文](#english)

> **对比范围**：原版＝上游 `marcrobledo/savegame-editors`（`zelda-botw` / `zelda-totk` 未修改状态）；本项目＝当前工作副本。
> 仅列相对原版的功能差异与增强，不含验证过程与已知限制。
> 来源：[`zelda-editors-功能对比报告.html`](zelda-editors-功能对比报告.html)，并纳入 2026-12-30 / 12-31 已落地的后续增强与数据一致性修复。

### 一、界面本地化与双语覆盖

原版仅英文界面；本项目实现全界面中文并补齐中英词库一一对应。

| 范围 | 功能点 | 相对原版的差异与增强 |
|---|---|---|
| 两作 | 全界面中文化 | **新增** — 启动页、选项卡、按钮、表头、弹窗、Toast、提示文案、地图标记编辑器字段与枚举、履历积分 65 种敌人 × 5 项统计全部支持简体 / 繁体中文，切换即时生效 |
| 两作 | 标签页标题随语言 | **新增** — 浏览器标签页标题随中 / 英文切换并持久化；默认英文显示英文标题 |
| 两作 | 中英词库完整对应 | **改进** — 补齐自定义新增功能的全部英文译文（英文模式 0 中文残留），简体与英文词典键一一对应；风险提示弹窗中文化、按钮样式统一 |
| BOTW | 语言切换往返一致 | **修复** — 元素记录原始源文案并从源重译（内容未被外部修改时），中英反复切换后不再出现共用同一英文译文的文案错配 |
| TOTK | 下拉物品名 100% 中文 | **新增** — 补齐 107 项未译物品 ID（武器 13、弓 5、盾 9、防具 4、材料 64、料理 1、重要物品 10、马匹 1），1472 个目录 ID 在简体中文下全部显示中文名，不再残留英文 ID |
| BOTW | 地图下拉与马种译名 | **新增** — 地图选项文案中文翻译而保留原始 `value`；24 种通用野生马补「普通马 NN / Horse NN」中英编号标签；名称卡品种名随语言刷新 |

### 二、数值范围与游戏语义对齐

原版数值上限与游戏实际不符、部分字段禁用；本项目按游戏上限与存档语义重新定义。

| 范围 | 功能点 | 相对原版的差异与增强 |
|---|---|---|
| 两作 | 耐久与余料上限 | **改进** — 耐久与附加数值上限放宽到 `6553500`；TOTK 原禁用的两个余料耐久输入框改为可编辑并放宽到 6553500，选 / 换余料时自动填默认最大值，清空回到 `0 / -1`；每行下方给出可修改范围说明 |
| TOTK | 重要物品真实上限 | **改进** — 唯一物品固定 1 且不可编辑；贤者遗志 20、祝福之光 152、魔犹伊 147、克洛格果实 1000、传送标记 3、残旧地图 31、设计图石板 12、依盖队设计图 34、矿石 / 结晶 / 魄 999999；驿站点数改为可编辑（999999）并与首页双向联动 |
| 两作 | 最大心 / 最大精力约束 | **改进** — 最大心下拉最小 3 颗心并抬升异常存档值；两作「最大化」将精力限定为 3 圈，BOTW 新增「*无限」与 TOTK 一致的手动可选项（不参与一键最大化） |
| BOTW | 游玩时长显示 | **改进** — 由只读输入框改为纯数值显示并上移至版本号下方，与右缘对齐 |

### 三、快捷操作与批量工具

原版以逐项手动编辑为主；本项目补齐按行快捷按钮、成套耐久工具、批量状态与唯一性保护。

| 范围 | 功能点 | 相对原版的差异与增强 |
|---|---|---|
| 两作 | 首页数值按行最大化 / 初始化 | **新增** — 卢比、心心、精力、电池、驿站点数、袋大小（BOTW 另含魔币、英杰技能次数）每行独立「最大化 / 初始化」按钮，只影响对应字段并触发联动校验；各卡片「解锁全部 / 初始化」成对操作 |
| 两作 | 耐久三按钮 | **新增** — 「修复耐久度 / 恢复默认耐久度 / 最大化耐久度」；修复只补至默认值不压低、不触碰特性框；最大化同时拉满余料两值；新增装备自动填官方默认耐久；BOTW 修复语义定稿为 `min(默认耐久 + 页面数值, 上限)` 且不降当前值 |
| 两作 | 全选 / 三态批量按钮 / Toast | **新增** — 所有列表统一「全选 / 取消全选」；批量按钮按空列表 / 未勾选 / 勾选三态显隐与启停，删除按钮置末并显示选中数（含 TOTK 料理工具条与 BOTW 马匹工具条）；升级、修复后保留勾选；操作后右下角 Toast 报告实际修改数量（含 0），且层级置于吸底工具条之上 |
| 两作 | 满额自动禁用 | **新增** — 「一键最大化数值」在勾选物品全部已达上限时灰显禁用并附提示；一键补齐 / 普通添加在目录项全部拥有后禁用并显示「已全部添加」，删除后恢复；完成度按钮满额自动显示「初始化」并禁用标记按钮 |
| 两作 | 防具一键满级 | **新增** — 「升级全部」一键升到最高等级，已满级不计入，重复点击提示修改 0 件 |
| 两作 | 唯一物品 / 技能排他 | **新增** — 唯一重要物品与同组英杰技能（普通 / 加强版互斥）在下拉中禁用已拥有项，添加时静默跳过，可叠加物品不受影响；BOTW 英雄技能升级 / 降级按钮常驻对应行内可来回切换 |
| BOTW | 装备行菜单与整装复制 | **改进** — 行菜单提供修复耐久、无限耐久、整装备复制与删除；复制连同名称、当前耐久、附加属性类型与数值写入真实装备属性槽 |

### 四、完成度与地图标记

原版只有零散统计或单一批量入口；本项目将两作统一为卡片式进度管理，并打通标记与图钉数据。

| 范围 | 功能点 | 相对原版的差异与增强 |
|---|---|---|
| 两作 | 卡片式完成度 | **新增** — BOTW 由零散行重构为与 TOTK 一致的 3 列铺满卡片（进度条 + 成对「解锁全部 / 初始化」+ 底部「在地图上标记 / 取消标记」）；TOTK 21 张卡片统一三层结构并补齐 25 个 reset 方法，初始化同步回退关联钥匙物品数量 |
| 两作 | 解锁与标记联动 | **新增** — 点击「解锁全部」自动撤销该分类已放置图钉并禁用标记按钮，初始化后恢复；标记与取消标记按坐标 + 图标精确增删，取消单次 50 个批量上限；加载已完成存档即显示「初始化」 |
| TOTK | 遗漏点标记方向与复位回退 | **修复** — 神庙 / 树根「标记遗漏点」改为标记尚未通关 / 未点亮项（此前会标记已完成项）；初始化神庙「已发现」时同步从袋中扣减对应 `Obj_DungeonClearSeal` 数量；锁型 GUID 数组对畸形值容错，不再中断初始化 |
| TOTK | 地图标记子编辑器隔离 | **修复** — 打开大师页签的地图标记子编辑器前先 flush 主界面待保存的标记修改；保存后只刷新计数，不再从缓冲整组回读覆盖主界面标记 |
| BOTW | 完成度与履历区块 | **新增** — 移植 TOTK 履历区块（综合难度评分、击败怪物总数、解锁图鉴照片、探索地点）；各卡片「初始化」把计数器与标记写回初始状态并以 Toast 报告清除数量；克洛格 / 讨伐 / 探索点初始化时同步移除对应地图图钉 |
| BOTW | 逐项地图标记编辑器 | **新增** — 新增弹窗按行编辑 200 个图标与 600 个 XYZ 坐标槽，保存写回、取消不写回，支持 JSON 导入 / 导出；修复关闭弹窗后模态 inert 未释放导致导航失效的问题 |
| 两作 | 海拉鲁图鉴操作 | **新增** — 「一键解锁」写入官方照片且不覆盖玩家自拍；BOTW 原「恢复官方照片」正名为「自拍换官方照」并补结果提示；统计口径修正为「已解锁＝值非 0」且分母用存档实际条目数 |
| TOTK | 克洛格解锁上限 | **修复** — 移除原版遗留的 421 上限，解锁全部直达 800/800 并按差额同步克洛格果实数量 |

### 五、马匹与鞍具 / 缰绳管理

原版马匹无批量能力、两作均无马具关联；本项目实现列表化管理及双向引用计数联动。

| 范围 | 功能点 | 相对原版的差异与增强 |
|---|---|---|
| BOTW | 马匹页列表化重构 | **新增** — 参照 TOTK 改为状态栏表头 + 序号 / 勾选 / 图标 / 名称卡 + 两列编辑网格 + 吸底工具条；未驯服马独立弱化行；支持全选、半选、行高亮、批量清空 5 个字符串字段并隐藏行 |
| 两作 | 添加马 | **新增** — BOTW 新增「添加马」在首个空槽默认加入巨大马（含专用鬃毛 / 鞍 / 缰）；TOTK 加马自动补鞍缰；两作均同步补入重要物品袋（去重、数量 1） |
| 两作 | 马 ↔ 鞍 / 缰双向关联 | **新增** — 删马按全槽实时引用计数，仅删除不再被任何马使用的鞍 / 缰（多马共用保留）并 Toast 清单；反向只删袋中鞍 / 缰时清空所有引用马的字段与下拉、同步拥有旗标而**保留马**；手动给马更换鞍缰或改物品 ID 时同步另一侧的引用与下拉 |
| TOTK | 马匹编辑稳定与导入防护 | **修复** — 编辑已知马（伊波娜 / 巨大马 / 白巨马等）的任意字段不再把类型 / 鬃毛 / 鞍 / 缰回退为默认模板，仅切换马匹 ID 时套用默认值；背包已满时导入马匹 JSON 中止并输出警告（console.warn），不再生成超容量行 |

### 六、物品分类与蓝图安全操作

| 范围 | 功能点 | 相对原版的差异与增强 |
|---|---|---|
| BOTW | 弓箭页拆分 | **新增** — 拆为独立「弓」「箭矢」列表：弓保留属性与耐久工具条；箭矢固定 6 种、仅数量与独立工具条，「添加箭矢」自动跳过已有并默认填满 999，达到 `MAX_ITEMS=420` 提示已满 |
| TOTK | 蓝图部件标注 | **新增** — 解析 CombinedActorInfo，30 个槽位下拉标注「序号 ★ · N 个部件 木棍×3 木板×2…」，空槽显示「空槽」，悬停与摘要行给出完整部件清单，切语言即时重绘 |
| TOTK | 蓝图删除与空槽安全新建 | **修复 / 新增** — 修复原版空槽原地覆写 6688B 砸断长度链导致游戏拒读的严重缺陷：改为按类型表整段插入 / 压缩并平移已知指针，未知版本 / Mod 字段按标量保留；`writeBinary` 增加长度越界护栏；新增红色「删除」按钮，同步复位 Index、相机坐标、收藏状态并提示保存；工具行改为紧凑单行不换行布局。插入 / 删除后的原地重载停留在大师页签且只执行一次 load；预览区增加隐私说明，明示蓝图数据会发送至第三方 blehditor.ssmvc.org |
| BOTW | 含空洞物品数组 | **修复** — 物品数组中间存在空槽（第三方或部分编辑的存档）时，单选删除、批量删除、复制与按名移除均按真实槽位序处理（不再只认首个连续段而删错 / 复制错槽位）；一键补齐与箭矢辅助跳过已占用槽位，不再覆盖已有物品 |
| BOTW | 装备属性数组容量保护 | **修复** — FLAGS / FLAGSV 属性数组的清零与写回按真实容量（武器 20 / 弓 14 / 盾 20）设界，不再以 420 物品上限遍历，避免越界写入破坏其它存档变量 |

### 七、大师编辑器与本地 file:// 可用性

| 范围 | 功能点 | 相对原版的差异与增强 |
|---|---|---|
| 两作 | 本地双击可用 | **修复** — 大师编辑器 fetch 哈希 CSV 失败时自动回退到 `<script>` 加载打包哈希数据，`file://` 直接打开不再卡在「加载中」；新增折叠式「使用说明」 |
| 两作 | 大师页签与主界面隔离 | **修复** — 进入大师页签前先把主界面待保存修改 flush 到缓冲；离开大师页签后按缓冲重载主界面；在大师页签点「保存更改」不再用旧界面值回写缓冲，覆盖在大师编辑器中直接修改的变量。搜索框非法正则按字面文本匹配（BOTW）；哈希导入选择文件后清空输入框以便重复导入（TOTK） |
| 两作 | 共享库布局 | **统一** — 两个游戏页通过相对路径 `../savegame-editor.js` 引用 `savegame-editors/savegame-editor.js` 单一共享库；`master-var-zh.js` 在共享目录与两个游戏目录各有一份相同副本（按 `./master-var-zh.js` 加载）；站点为纯静态托管 + 版本化资源 URL，无 Service Worker |
| 两作 | 控件尺寸与版式统一 | **统一** — 两作所有列表页与大师编辑器输入框 / 下拉框统一为旷野之息材料列表页基准（142.5px 宽、文本框 34px / 下拉框 36px 高），批量下拉与筛选 / 翻页控件同步对齐；首页数值列、坐标行右缘在两作间对齐，长浮点坐标不截断 |

### 八、交互骨架与数据一致性修复

| 范围 | 功能点 | 相对原版的差异与增强 |
|---|---|---|
| 两作 | 统一交互骨架 | **统一** — 启动页、选项卡、底部按钮分组顺序（全选 → 增加 → 批量操作 → 删除）、视觉分隔与吸底可横向滚动一致；空列表仅显示「增加物品」 |
| BOTW | 保存双弹窗修复 | **修复** — 移除 `save()` 内多余的 `tempFile.save()`，一次点击「保存更改」只弹出一次下载 |
| 两作 | 数字字符串写入兼容 | **修复** — `MarcFile` 写入增加有限数字字符串转换，保留越界 / NaN 防护，解决下拉返回数字字符串时「保存更改」报 `invalid savegame data`；保存错误提示本地化 |
| 两作 | 弹窗与按钮态缺陷 | **修复** — 公共确认弹窗接受后自动关闭；按钮组 `showTab` 改用 flex 使 CSS `order` 生效；完成度静默修改修复 `COORDS` 丢失与地图标记按钮报错；地图图钉计数遇首个空槽提前停止的问题同步修复；BOTW 地图标记弹窗保存只写回实际改动 / 导入的槽位 |
| 两作 | 同文件重复载入 | **修复** — 文件选择框每次加载后与关闭存档时清空，载入 → 关闭 → 再载入同一存档可再次触发编辑器（此前再次选择同一文件不触发 `change`） |
| 两作 | 弹窗文本安全与移动端历史栈 | **修复** — 提示 / 确认弹窗消息改用纯文本渲染（不再解析 HTML）；移动端关闭弹窗先同步隐藏再 `history.back()`，迟到的 `popstate` 不再误关刚打开的新弹窗 |
| 两作 | 窄屏布局 | **修复** — 坐标控件组在 722–961px 可收缩、TOTK 地图标记行在手机宽度折行、BOTW 大师表格在自身容器内横向滚动、窄屏弹窗放宽宽度；360px 视口起页面无横向溢出 |
