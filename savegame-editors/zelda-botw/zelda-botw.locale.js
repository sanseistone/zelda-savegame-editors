/*
	The legend of Zelda: Breath of the wild Savegame Editor - i18n v20261224

	界面语言切换（中文 / English）
	- 静态界面文案通过中英对照词典即时替换
	- 物品名称、附加属性、染色名称通过切换 BOTW_Data 数据源实现
*/
var BOTW_I18N=(function(){
	var PAIRS=[
[
"名称",
"Name"
],
[
"附加属性 / 数值",
"Modifier / Value"
],
[
"附加属性",
"Modifier"
],
[
"数值",
"Value"
],
[
"耐久度",
"Durability"
],
[
"染色",
"Dye"
],
[
"数量",
"Quantity"
],
[
"想试试看吗？",
"Do you want to try it out?"
],
[
"使用示例存档",
"Try an example savegame"
],
[
"或将文件拖到这里",
"or drop the file here"
],
[
"浏览",
"Browse"
],
[
"我明白了",
"I understand"
],
[
"本工具使用风险自负。使用即表示你需自行承担任何数据丢失的责任。",
"Use this tool at your own risk. By using it you accept that you are responsible for any data loss."
],
[
"物品数量已达上限（",
"Item limit reached ("
],
[
"个），无法继续添加。",
"items), cannot add more."
],
[
"添加物品失败：",
"Failed to add item:"
],
[
"添加物品失败：当前分类（",
"Failed to add item: no item available in category ("
],
[
"）没有可选物品。",
")."
],
[
"附加属性数值：攻击力提升=攻击加成，耐久力提升=耐久加成，五连发=箭矢数量，其余属性可填 0",
"Modifier value: Attack Up = attack bonus, Durability Up = durability bonus, Five-Shot Burst = arrow count, others can be 0"
],
[
"此存档中没有大师摩托数据（DLC2 未解锁）",
"No Master Cycle data in this savegame (DLC2 not unlocked)"
],
[
"武器耐久度",
"Weapon durability"
],
[
"弓耐久度",
"Bow durability"
],
[
"盾牌耐久度",
"Shield durability"
],
[
"存档文件无效",
"Invalid savegame file"
],
[
"所有未保存的修改都会丢失。",
"All changes will be lost."
],
[
"已添加",
"Added"
],
[
"个克洛格的果实",
"Korok seeds"
],
[
"已击败",
"Defeated"
],
[
"只西诺克斯",
"Hinox"
],
[
"只岩石巨人",
"Stone Talus"
],
[
"只莫尔德拉吉克",
"Molduga"
],
[
"已探索",
"Visited"
],
[
"个未知地点",
"unknown locations"
],
[
"已把",
"Restored"
],
[
"张图鉴照片恢复为官方照片。",
"compendium pictures to stock."
],
[
"现在可以安全删除 <u>pict_book</u> 文件夹下的所有 .jpg 文件。",
"You can now safely delete all .jpg files in the <u>pict_book</u> folder."
],
[
"已移除",
"Removed"
],
[
"个地图标记",
"map pins"
],
[
"已在地图上添加",
"Added"
],
[
"个未标记的",
"unmarked"
],
[
/* <title> 中的 &ndash; 会被浏览器解析为真实的 – 字符，document.title 取到的是解码后文本，
   故词典键/值必须用真实 en-dash（U+2013），不能写字面 &ndash;，否则英文模式匹配不到、标题一直是中文 */
"存档编辑器 – 塞尔达传说：旷野之息",
"Savegame Editor – The legend of Zelda: Breath of the wild"
],
[
"《塞尔达传说：旷野之息》存档编辑器",
"Savegame Editor for The legend of Zelda: BOTW"
],
[
"作者",
"by"
],
[
"在 GitHub 上查看",
"See on GitHub"
],
[
"赞助",
"Donate"
],
[
"主页",
"Home"
],
[
"武器",
"Weapons"
],
[
"弓箭",
"Bows"
],
[
"弓",
"Bow"
],
[
"箭矢",
"Arrows"
],
[
"添加箭矢",
"Add arrows"
],
[
"一键补齐全部箭矢",
"Add all arrow types"
],
[
"一键补齐全部防具",
"Add all armor"
],
[
"一键补齐全部材料",
"Add all materials"
],
[
"一键补齐顶级料理",
"Add all top-tier food"
],
[
"一键补齐箭矢：新增 %d 种，每种数量 999",
"Added missing arrows: %d type(s), 999 per type"
],
[
"6 种箭矢均已存在，未添加新物品",
"All 6 arrow types already exist, nothing was added"
],
[
"已全部添加",
"All added"
],
[
"该分类已全部添加，未新增物品",
"All items in this category have already been added, nothing was added"
],
[
"添加弓",
"Add bow"
],
[
"盾牌",
"Shields"
],
[
"防具",
"Clothes"
],
[
"材料",
"Materials"
],
[
"料理",
"Food"
],
[
"重要物品",
"Other"
],
[
"马匹",
"Horses"
],
[
"大师编辑器",
"Master editor"
],
[
"关闭文件",
"Close file"
],
[
"保存更改",
"Save changes"
],
[
"游戏版本",
"Game version"
],
[
"基本数值",
"Stats"
],
[
"卢比",
"Rupees"
],
[
"魔币（Mon）",
"Mons"
],
[
"乌尔波扎的愤怒·剩余次数",
"Gerudo relic remaining uses"
],
[
"达尔克尔的守护·剩余次数",
"Goron relic remaining uses"
],
[
"力巴尔的勇猛·剩余次数",
"Rito relic remaining uses"
],
[
"大师摩托",
"Motorcycle"
],
[
"游玩时长",
"Playtime"
],
[
"最大心心",
"Max. hearts"
],
[
"1 颗心",
"1"
],
[
"2 颗心",
"2 hearts"
],
[
"3 颗心",
"3 hearts"
],
[
"4 颗心",
"4 hearts"
],
[
"5 颗心",
"5 hearts"
],
[
"6 颗心",
"6 hearts"
],
[
"7 颗心",
"7 hearts"
],
[
"8 颗心",
"8 hearts"
],
[
"9 颗心",
"9 hearts"
],
[
"10 颗心",
"10 hearts"
],
[
"11 颗心",
"11 hearts"
],
[
"12 颗心",
"12 hearts"
],
[
"13 颗心",
"13 hearts"
],
[
"14 颗心",
"14 hearts"
],
[
"15 颗心",
"15 hearts"
],
[
"16 颗心",
"16 hearts"
],
[
"17 颗心",
"17 hearts"
],
[
"18 颗心",
"18 hearts"
],
[
"19 颗心",
"19 hearts"
],
[
"20 颗心",
"20 hearts"
],
[
"21 颗心",
"21 hearts"
],
[
"22 颗心",
"22 hearts"
],
[
"23 颗心",
"23 hearts"
],
[
"24 颗心",
"24 hearts"
],
[
"25 颗心",
"25 hearts"
],
[
"26 颗心",
"26 hearts"
],
[
"27 颗心",
"27 hearts"
],
[
"28 颗心",
"28 hearts"
],
[
"29 颗心",
"29 hearts"
],
[
"30 颗心",
"30 hearts"
],
[
"最大精力",
"Max. stamina"
],
[
"1 圈",
"1 wheel"
],
[
"1 圈 + 1/5",
"1 wheel+1/5"
],
[
"1 圈 + 2/5",
"1 wheel+2/5"
],
[
"1 圈 + 3/5",
"1 wheel+3/5"
],
[
"1 圈 + 4/5",
"1 wheel+4/5"
],
[
"2 圈",
"2 wheels"
],
[
"2 圈 + 1/5",
"2 wheels+1/5"
],
[
"2 圈 + 2/5",
"2 wheels+2/5"
],
[
"2 圈 + 3/5",
"2 wheels+3/5"
],
[
"2 圈 + 4/5",
"2 wheels+4/5"
],
[
"3 圈",
"3 wheels"
],
[
"*无限",
"*Infinite"
],
[
"难度系数",
"Scale score"
],
[
"坐标",
"Coordinates"
],
[
"林克当前位置（XYZ）",
"Current Link coordinates (XYZ)"
],
[
"地图",
"Map"
],
[
"完成度",
"Completionism"
],
[
"克洛格的果实",
"Korok seeds"
],
[
"全部获得",
"Get all"
],
[
"在地图上标记",
"Add pins to Map"
],
[
"已击败西诺克斯",
"Defeated Hinox"
],
[
"全部击败",
"Defeat all"
],
[
"已击败岩石巨人",
"Defeated Talus"
],
[
"已击败莫尔德拉吉克",
"Defeated Molduga"
],
[
"海拉鲁图鉴",
"Hyrule Compendium"
],
[
"恢复官方照片",
"Set to stock"
],
[
"自拍换官方照",
"Use stock photos"
],
[
"将所有未登记条目解锁为官方照片",
"Unlock all unregistered entries with official stock photos"
],
[
"仅将玩家自拍的条目替换为官方照片，不会解锁未登记条目",
"Replace player-taken photos with official stock photos; does not unlock missing entries"
],
[
"海拉鲁图鉴已全部解锁",
"Hyrule Compendium is already fully unlocked"
],
[
"自拍已替换 ",
"Replaced "
],
[
" 张为官方照片",
" custom photo(s) with official stock photos"
],
[
"没有需要替换的自拍照片",
"No custom photos to replace"
],
[
"已探索地点",
"Visited locations"
],
[
"全部探索",
"Visit all"
],
[
"地图标记",
"Map Pins"
],
[
"移除所有地图标记",
"Remove all map pins"
],
[
"清除",
"Clear"
],
[
"履历",
"Records"
],
[
"综合难度评分（对应履历积分）",
"Overall difficulty score"
],
[
"已击败怪物总数",
"Total enemies defeated"
],
[
"已解锁图鉴照片",
"Compendium photos unlocked"
],
[
"每次添加的标记数量（1-100，由近到远）",
"Pins to add per click (1-100, nearest first)"
],
[
"添加物品",
"Add item"
],
[
"马匹 #1",
"Horse #1"
],
[
"马匹 #2",
"Horse #2"
],
[
"马匹 #3",
"Horse #3"
],
[
"马匹 #4",
"Horse #4"
],
[
"马匹 #5",
"Horse #5"
],
[
"未驯服的马",
"Untamed horse"
],
[
"当前马匹坐标（XYZ）",
"Current horse coordinates (XYZ)"
],
[
"大师编辑器加载中…",
"Master editor is loading..."
],
[
"筛选：",
"Filter:"
],
[
"- 全部 -",
"- All -"
],
[
"显示名称标记",
"Display flag names"
],
[
"已击败敌人",
"Defeated enemies"
],
[
"物品",
"Items"
],
[
"获取标记",
"Get flags"
],
[
"克洛格",
"Korok"
],
[
"图鉴",
"Compendium"
],
[
"搜索哈希键名",
"Search hash keys"
],
[
"页：",
"Page:"
],
[
"语言",
"Language"
],
[
"中文（简体）",
"Chinese (simplified)"
],
[
"界面语言",
"Language"
]
];

	var EXTRA_PAIRS=[
[
"已把 ",
"Restored "
],
[
" 张图鉴照片恢复为官方照片。<br/>现在可以安全删除 <u>pict_book</u> 文件夹下的所有 .jpg 文件。",
" compendium pictures to stock.<br/>You can now safely delete all .jpg files in the <u>pict_book</u> folder."
],
[
"解锁全部",
"Unlock all"
],
[
"初始化",
"Initialize"
],
[
"取消标记",
"Remove pins"
],
[
"已解锁 ",
"Unlocked "
],
[
" 个图鉴条目",
" compendium entries"
],
[
"海拉鲁图鉴已全部解锁，无需修改。",
"Hyrule compendium is already fully unlocked."
],
[
"已移除 ",
"Removed "
],
[
" 个地图标记",
" map pins"
],
[
"已在地图上添加 ",
"Added "
],
[
" 个未标记的",
" unmarked "
],
[
"地图标记数量已达上限 (",
"Map pin limit reached ("
],
[
")，请先清除地图标记。",
"), please clear map pins first."
],
[
"克洛格的果实",
"Korok seeds"
],
[
"西诺克斯",
"Hinox"
],
[
"岩石巨人",
"Stone Talus"
],
[
"莫尔德拉吉克",
"Molduga"
],
[
"地点",
"locations"
],
[
"已添加 ",
"Added "
],
[
" 个克洛格的果实",
" Korok seeds"
],
[
"已击败 ",
"Defeated "
],
[
" 只西诺克斯",
" Hinox"
],
[
" 只岩石巨人",
" Stone Talus"
],
[
" 只莫尔德拉吉克",
" Molduga"
],
[
"已探索 ",
"Visited "
],
[
" 个未知地点",
" unknown locations"
],
[
"确定清除这项进度吗？",
"Clear this progress?"
],
[
"已清除 ",
"Cleared "
],
[
" 个已探索地点",
" explored locations"
]
];
	PAIRS=PAIRS.concat(EXTRA_PAIRS);

	PAIRS=PAIRS.concat([
		["修复耐久度","Restore durability"],
		["已修复 ","Restored durability of "],
		[" 件装备的耐久度"," equipment items"],
		[" 件装备的耐久度为最高值"," equipment items to max durability"],
		["当前列表没有可修复的装备","No equipment to restore in this list"],
		["最大化耐久度","Maximize durability"],
		["已将 ","Set "],
		[" 件装备的耐久度和数值"," equipment items (durability & value)"],
		[" 件装备的耐久度和数值设为最大值"," equipment items (durability & value) to max"],
		["恢复默认耐久度","Restore default durability"],
		[" 件装备恢复为默认耐久度"," equipment items restored to default durability"],
		["所选装备已是默认耐久度","The selected equipment already have default durability"]
	]);

	PAIRS=PAIRS.concat([
		["附加属性的加成数值（不是攻击力或耐久度本身）：攻击力提升=额外攻击力，耐久力提升=额外耐久度，五连发=每次射出的箭数；0 表示无加成","Modifier bonus value (not the attack power or durability itself): Attack Up = extra attack power, Durability Up = extra durability, Five-Shot Burst = number of arrows per shot; 0 means no bonus"],
		["耐久度：装备可用的总耐久值","Durability: total durability of the equipment"],
		["Invalid savegame file","存档文件无效"],
		["Unable to save: invalid savegame data","无法保存：存档数据无效"],
		["数值：附加属性的加成值，不是攻击力或耐久度本身。攻击力提升=额外攻击力，耐久力提升=额外耐久度，五连发=每次射出的箭数；0 表示无加成，4294967295 为最大值","Value: bonus value of the modifier, not the attack power or durability itself. Attack Up = extra attack power, Durability Up = extra durability, Five-Shot Burst = arrows per shot; 0 means no bonus, 4294967295 is the maximum"],
		["这里填写左侧「附加属性」的加成数值，不是攻击力或耐久度本身：攻击力提升=额外攻击力，耐久力提升=额外耐久度，五连发=每次射出的箭数；速射、狙击、投掷、盾防等属性一般填 0。0 表示无加成，4294967295 为可填写最大值","Set the bonus value for the modifier on the left (not the attack power or durability itself): Attack Up = extra attack power, Durability Up = extra durability, Five-Shot Burst = arrows per shot; for Quick Shot, Long Throw, Shield Guard Up etc. use 0. 0 means no bonus, 4294967295 is the maximum allowed value"]
	]);

	PAIRS=PAIRS.concat([
		["管理","Manage"],
		["无限耐久度","Infinite durability"],
		["复制","Duplicate"],
		["删除","Delete"],
		["确定删除这件物品吗？","Delete this item?"],
		["物品栏已满，无法复制","Inventory is full, cannot duplicate"],
		["已复制装备，请点击“保存更改”写回存档","Equipment duplicated. Click \"Save changes\" to write it back to the save."]
	]);

	PAIRS=PAIRS.concat([
		["删除所选","Delete selected"],
		["全选","Select all"],
		["取消全选","Deselect all"],
		["确定删除所选的 ","Delete the "],
		[" 件物品吗？"," selected items?"],
		["接受","Accept"],
		["取消","Cancel"]
	]);

	PAIRS=PAIRS.concat([
		["附加属性数值：攻击力提升=攻击加成，耐久力提升=耐久加成，五连发=箭矢数量，其余属性填 0","Modifier value: Attack Up = attack bonus, Durability Up = durability bonus, five-shot burst = arrow count, other modifiers = 0"]
	]);

	PAIRS=PAIRS.concat([
		["最大化数量","Maximize quantity"],
		["已最大化 ","Maximized quantity of "],
		[" 件物品的数量"," items"],
		["所选物品没有数量可设置","Selected items have no quantity to maximize"],
		["所选物品没有数量可修改","Selected items have no quantity to change"]
	]);

	PAIRS=PAIRS.concat([
		["升级全部","Upgrade all"],
		["升级","Upgrade"],
		["升级技能","Upgrade skill"],
		["已升级 ","Upgraded "],
		["已降级 ","Downgraded "],
		["降级","Downgrade"],
		[" 个英雄技能"," champion skills"],
		[" 件防具"," armors"]
	]);

	PAIRS=PAIRS.concat([
		["重要物品均已存在，未添加新物品","All key items already exist, nothing was added"]
	]);

	PAIRS=PAIRS.concat([
		["添加巨大马","Add Giant Horse"],
		["巨大马","Giant Horse"],
		["请先载入存档","Please load a save first"],
		["5 个登记马匹栏位均已占用；可在某匹马的“类型”中直接改选为巨大马","All 5 registered horse slots are full; you can change an existing horse's type to Giant Horse"],
		["已在马匹 #","Giant Horse added to #"],
		[" 添加巨大马，请点击“保存更改”写回存档"," . Click \"Save changes\" to write it back to the save."]
	]);

	PAIRS=PAIRS.concat([
		["请先勾选要删除的马匹","Please tick the horses you want to delete first"],
		[" 匹马吗？"," horses?"],
		["确定删除所选的 ","Delete the selected "],
		["已删除 ","Deleted "],
		[" 匹马，请点击“保存更改”写回存档"," horses. Click \"Save changes\" to write the save back."],
		["；已连带删除 ","; cascade-deleted "],
		[" 件无马匹使用的鞍/韁"," unused saddle/reins item(s)"],
		["；对应鞍/韁已自动加入重要物品","; its saddle/reins were added to Key Items automatically"],
		["马鞍/缰绳已自动加入重要物品","Saddle/reins added to Key Items automatically"],
		["重要物品袋已满，无法自动加入马具","Key Items pouch is full; could not add horse tack automatically"]
	]);

	/* 马匹列表式布局表头/状态词 */
	PAIRS=PAIRS.concat([
		["添加马","Add Horse"],
		["序号","No."],
		["马匹名称","Horse"],
		["名字","Name"],
		["类型","Type"],
		["马鞍","Saddle"],
		["缰绳","Bridle"]
	]);

	PAIRS=PAIRS.concat([
		["使用说明","How to use the master editor"],
		["大师编辑器会把 game_data.sav 里的全部变量按哈希表列出来，可用上方「筛选」或「搜索」按名称定位，搜索支持正则（例如 Weapon_、^Location_）。","The master editor lists every hash variable of game_data.sav. Use the filter menu or the search box to find variables by name; regular expressions work too (e.g. Weapon_, ^Location_)."],
		["左侧是变量名，右侧是可直接修改的值：勾选框是开关，数字框是整数或浮点数，文本框是字符串。","Left is the variable name, right is its editable value: a checkbox for booleans, a number input for integers/floats, a text input for strings."],
		["变量较多时用底部的「页」翻页，每页 100 条。","There are 100 variables per page, use the page buttons at the bottom to browse."],
		["修改只会写入内存中的存档，点右上角「保存更改」才会导出新的 game_data.sav。","Changes are only written to the savegame in memory; click Save changes (top right) to export the new game_data.sav."],
		["名称带 [x] [y] [z] 的是向量或数组的分量；以 * 0x 开头的是哈希表里没有的未知变量，只能查看。","Names ending with [x] [y] [z] are vector/array components; entries starting with * 0x are unknown hashes and are read-only."],
		["不熟悉的变量不要改，可能损坏存档，改动前请先备份存档文件。","Do not edit variables you do not understand, it may corrupt the savegame. Always keep a backup."],
		["地图标记编辑器","Map pins editor"],
		["标记图标","Pin icon"],
		["标记位置","Pin position"],
		["导出","Export"],
		["导入","Import"],
		["保存","Save"]
	]);

	/* 自定义新增功能：中文字库 / 英文字库成对补齐（缺一不可）
	   批量修改、一键补齐、基本数值按钮、列表提示等 */
	PAIRS=PAIRS.concat([
		["最大化","Maximize"],
		["存档槽位 #","Save slot #"],
		["批量修改特性…（先勾选）","Batch change modifier... (select first)"],
		["请先勾选要修改的装备","Select the equipment to modify first"],
		["已批量修改 ","Batch changed "],
		[" 件装备的特性"," equipment items' modifiers"],
		["先勾选装备，再选择特性，将批量应用到所有勾选项","Select equipment first, then choose a modifier to apply to all selected items"],
		["批量修改颜色…（先勾选）","Batch change color... (select first)"],
		["请先勾选要修改的防具","Select the armor to modify first"],
		["已染色 ","Dyed "],
		["，",", "],
		[" 件官方不可染色已跳过"," non-dyeable armor pieces skipped"],
		["先勾选防具，再选择颜色；官方不可染色的防具会自动跳过","Select armor first, then choose a color; officially non-dyeable armor is skipped automatically"],
		["防具补齐完成：新增 ","Armor added: "],
		[" 件；已拥有跳过 "," items; skipped already owned "],
		[" 个系列"," series"],
		["；槽位已满跳过 ","; skipped (inventory full) "],
		["一键补齐防具失败：","Failed to add all armor: "],
		["材料补齐完成：新增 ","Materials added: "],
		[" 种；已拥有跳过 "," types; skipped already owned "],
		[" 种"," types"],
		["；物品槽位已满跳过 ","; skipped (inventory full) "],
		["一键补齐材料失败：","Failed to add all materials: "],
		["顶级料理补齐完成：新增 ","Top-tier dishes added: "],
		[" 份；已存在跳过 "," dishes; skipped existing "],
		[" 份"," dishes"],
		["一键补齐顶级料理失败：","Failed to add all top-tier dishes: "],
		["添加物品失败：当前分类（arrows）没有可选物品。","Failed to add item: no available items in category (arrows)."],
		[" 个），无法继续添加。"," items), cannot add more."],
		["存档中缺少克洛格进度数据，无法执行此操作","The savegame contains no Korok progress data; this action cannot be performed."],
		["无法下载示例存档","Unexpected error: can't download example savegame"],
		["出错了：无法下载哈希文件","Failed to download the hashes file"]
	]);

	var _zh2en={}, _en2zh={};
	for(var i=0; i<PAIRS.length; i++){
		_zh2en[PAIRS[i][0]]=_zh2en[PAIRS[i][0]] || PAIRS[i][1];
		_en2zh[PAIRS[i][1]]=_en2zh[PAIRS[i][1]] || PAIRS[i][0];
	}

	/* 启动/导入界面默认英文；用户在语言选择器中切换后仍以 botw_lang 持久化记忆 */
	var _lang='en';
	var _dataZH=null, _dataEN=null;

	function _translate(str){
		if(!str) return str;
		if(_lang==='en')
			return _zh2en[str] || str;
		return _en2zh[str] || str;
	}

	function _translateSource(source){
		var key=source.trim();
		if(!key) return source;
		var translated=_translate(key);
		return translated!==key ? source.replace(key, translated) : source;
	}

	function _applyTextNodes(){
		if(!document.body) return;
		var walker=document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
		var nodes=[], node;
		while((node=walker.nextNode()))
			nodes.push(node);
		for(var i=0; i<nodes.length; i++){
			node=nodes[i];
			var parent=node.parentElement;
			if(parent && /^(SCRIPT|STYLE|TEXTAREA)$/.test(parent.nodeName))
				continue;
			var raw=node.nodeValue;
			/* 若多个中文源文案共用同一英文译文（如「已添加 / 已在地图上添加」都译作 Added），
			   不能直接对当前译文反复查表，否则中英往返切换后文案会互换。
			   这里为每个文本节点记录首次出现的原文，并在节点内容未被外部改动时始终从原文重译 */
			var source=(typeof node.__botwI18nSource==='string' && raw===node.__botwI18nOutput)
				? node.__botwI18nSource : raw;
			var output=_translateSource(source);
			node.__botwI18nSource=source;
			node.__botwI18nOutput=output;
			if(output!==raw)
				node.nodeValue=output;
		}
	}

	function _applyAttributes(){
		if(!document.body) return;
		var elems=document.querySelectorAll('[title],[placeholder],[alt],[data-tooltip]');
		for(var i=0; i<elems.length; i++){
			var el=elems[i];
			var attrs=['title','placeholder','alt','data-tooltip'];
			for(var j=0; j<attrs.length; j++){
				var raw=el.getAttribute(attrs[j]);
				if(!raw) continue;
				var srcMap=el.__botwI18nAttrSource || (el.__botwI18nAttrSource={});
				var outMap=el.__botwI18nAttrOutput || (el.__botwI18nAttrOutput={});
				var attr=attrs[j];
				var source=(typeof srcMap[attr]==='string' && raw===outMap[attr]) ? srcMap[attr] : raw;
				var output=_translateSource(source);
				srcMap[attr]=source;
				outMap[attr]=output;
				if(output!==raw)
					el.setAttribute(attr, output);
			}
		}
	}

	function _applyTitle(){
		if(!document.title) return;
		var raw=document.title;
		var source=(typeof document.__botwI18nTitleSource==='string' && raw===document.__botwI18nTitleOutput)
			? document.__botwI18nTitleSource : raw;
		var output=_translateSource(source);
		document.__botwI18nTitleSource=source;
		document.__botwI18nTitleOutput=output;
		if(output!==raw)
			document.title=output;
	}

	function _applyEverything(){
		_applyTextNodes();
		_applyAttributes();
		_applyTitle();
		if(window.applySharedLibraryStrings)
			applySharedLibraryStrings();
	}

	function _ensureLanguageSelector(){
		if(!document.body)
			return;
		if(document.getElementById('select-language')){
			document.getElementById('select-language').value=_lang;
			return;
		}

		var block=document.createElement('div');
		block.id='container-language';
		block.className='text-center';
		/* 选项顺序：English 在上、中文（简体）在下；当前选中值仍由 selectEl.value=_lang 决定，与排列无关。
		   用 DOM 节点搭建，译文只作为纯文本写入 */
		var langLabel=document.createElement('label');
		langLabel.setAttribute('for','select-language');
		langLabel.textContent=_translate('语言');
		block.appendChild(langLabel);
		block.appendChild(document.createTextNode(' '));
		var langSelect=document.createElement('select');
		langSelect.id='select-language';
		var optEn=document.createElement('option');
		optEn.value='en';
		optEn.textContent='English';
		langSelect.appendChild(optEn);
		var optZh=document.createElement('option');
		optZh.value='zh';
		optZh.textContent=_translate('中文（简体）');
		langSelect.appendChild(optZh);
		block.appendChild(langSelect);

		var dragzone=document.getElementById('dragzone');
		if(dragzone && dragzone.parentElement)
			dragzone.parentElement.insertBefore(block, dragzone);
		else
			document.body.insertBefore(block, document.body.firstChild);

		var selectEl=block.querySelector('select');
		selectEl.value=_lang;
		selectEl.addEventListener('change', function(){
			BOTW_I18N.set(this.value);
		}, false);
	}

	return{
		get:function(){ return _lang; },
		t:_translate,
		apply:_applyEverything,
		hasPair:function(str){ return !!(_zh2en[str] || _en2zh[str]); },
		init:function(){
			var lang='en';
			try{
				lang=localStorage.getItem('botw_lang') || 'en';
			}catch(e){}
			this.set(lang);

			/* 启动界面（拖放上传区）随公共库动态生成，等全部加载后再放语言选择 */
			if(document.readyState==='complete')
				_ensureLanguageSelector();
			else
				window.addEventListener('load', _ensureLanguageSelector, false);
		},
		set:function(lang){
			_lang=(lang==='en')?'en':'zh';

			if(!_dataZH) _dataZH=window.BOTW_Data_ZH || window.BOTW_Data;
			if(!_dataEN) _dataEN=window.BOTW_Data_EN;
			/* zelda-botw.locations.js 在 locale.js 之后加载并挂载 COORDS；切换语言替换
			   BOTW_Data 时必须保留该坐标表，否则「在地图上标记」按钮会因缺少 COORDS 报错 */
			var extraCoords=window.BOTW_Data && window.BOTW_Data.COORDS;
			window.BOTW_Data=(_lang==='en' && _dataEN)?_dataEN:_dataZH;
			if(extraCoords)
				window.BOTW_Data.COORDS=extraCoords;

			try{
				localStorage.setItem('botw_lang', _lang);
			}catch(e){}
			document.documentElement.setAttribute('lang', _lang==='en'?'en':'zh-CN');

			if(window.SavegameEditor && SavegameEditor.refreshLanguage)
				SavegameEditor.refreshLanguage();

			_applyEverything();

			/* 通知动态列表（如大师编辑器）重绘语言相关内容 */
			try{
				document.dispatchEvent(new CustomEvent('botw-lang-changed', {detail:{lang:_lang}}));
			}catch(e){}
		}
	};
})();

function _(str){
	return BOTW_I18N.t(str);
}

window.addEventListener('DOMContentLoaded', function(){
	BOTW_I18N.init();
}, false);

/* 关闭存档回到载入界面时重新显示语言选择 */
window.addEventListener('load', function(){
	if(typeof window.closeFile==='function' && !window.__botwLanguageHooked){
		var _closeFile=window.closeFile;
		window.closeFile=function(){
			_closeFile.apply(window, arguments);
			var block=document.getElementById('container-language');
			if(block)
				block.style.display='';
		};
		window.__botwLanguageHooked=true;
	}
}, false);
