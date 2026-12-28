/*
 * 大师编辑器哈希变量名「中文辅助释义」
 * ------------------------------------------------------------------
 * 两作（BotW / TotK）的大师编辑器列出的是数据挖掘得到的内部哈希键名
 * （BotW 4.5 万+、TotK 3 万+），没有官方中文名，也不应被替换——
 * 搜索、正则、hash/offset 对照都依赖原始键名。
 *
 * 本文件只做一件事：在原始英文名之外生成一行灰色中文释义：
 *   - 先查 PHRASE（完整名精确覆盖）与 SEG（下划线/点分段的整段词）
 *   - 再对驼峰/独立词元查 WORD 词典
 *   - 未登录词元、纯数字、单字母一律保留原文，绝不臆造翻译
 *   - 一个语义词都没译出时返回 null（界面不显示空注释）
 * 原始键名与搜索行为完全不变；中文模式下中文释义也参与搜索匹配。
 */
window.MasterVarZh=(function(){
	'use strict';

	/* 完整键名精确覆盖（优先于一切切分） */
	var PHRASE={
		'WolfLink_':'狼形林克（amiibo）',
		'100enemy':'DLC 第一弹敌人',
		'Motorcycle':'大师摩托 Zero',
		'AocField':'DLC 场景'
	};

	/* 驼峰连写时的高频前缀（如 IsGetWeapon 不能拆成 是/获得/武器）。
	   命中后消费掉前缀，剩余部分再走驼峰词元拆分。 */
	var PREFIX_EXTRA={
		'IsGet':'已获得','IsHave':'已拥有','HasGet':'已获得','HaveGet':'已获得',
		'IsPlayed':'已游玩','IsClear':'已通关','IsCleared':'已通关',
		'IsOpen':'已开启','IsOpened':'已开启','IsTalked':'已对话','IsTalk':'已对话',
		'IsDefeat':'已击败','IsDefeated':'已击败','IsAppear':'已出现',
		'IsAppeared':'已出现','IsComplete':'已完成','IsCompleted':'已完成',
		'IsFinish':'已完成','IsFinished':'已完成','IsRegistered':'已注册',
		'IsNew':'新','IsSold':'已售出','IsBuy':'已购买','IsUnlock':'已解锁',
		'IsUnlocked':'已解锁','IsUpgrade':'已升级','IsAttack':'已攻击',
		'Have':'拥有','Has':'已拥有','Alreadyheard':'已经听过',
		'AutoBuilderDraftAssassin':'依盖队设计图'
	};

	/* 整段词（按 _ 或 . 切出的一段），命中后不再做驼峰拆分 */
	var SEG={
		/* 通用高频复合段 */
		'MainField':'主地图',
		'100enemy':'DLC1 敌人',
		'AocField':'DLC 场景',
		'TBox':'宝箱',
		'Kibako':'木箱',
		'Mamono':'怪物',
		'Twn':'城镇',
		'Dgn':'地牢',
		'NPC':'NPC',
		'Npc':'NPC',
		'UID':'UID',
		'UidHash':'UID 哈希',
		'ActorName':'实体名称',
		'PictureBook':'图鉴',
		'AlbumPicture':'相册图鉴',
		'DispNameFlag':'显示名称标记',
		'CDungeon':'通关地牢',
		'DgnObj':'地牢对象',
		'MarioClub':'马力欧俱乐部',
		'PorchTime':'物品栏次数',
		'EquipTime':'装备次数',
		/* BotW 常见 Is* 标记段 */
		'IsGet':'已获得',
		'IsPlayed':'已游玩',
		'IsNewPictureBook':'新图鉴标记',
		'IsRegisteredPictureBook':'图鉴已注册',
		'IsClear':'已通关',
		'IsOpen':'已开启',
		'IsAppear':'已出现',
		'IsTalked':'已对话',
		'IsDefeat':'已击败',
		/* TotK 常见结构/系统段 */
		'AutoBuilder':'蓝图系统',
		'CombinedActorInfo':'组合实体信息',
		'ArrivalPointState':'抵达点状态',
		'LastWildHorse':'上一匹野生马',
		'OwnedHorseList':'已拥有马匹列表',
		'DeadHorseList':'已死亡马匹列表'
	};

	/* 词元词典（键统一小写；未收录的保留原文） */
	var WORD={
		/* 结构/通用 */
		'name':'名称','hash':'哈希','offset':'偏移','index':'索引','idx':'索引',
		'id':'ID','uid':'UID','num':'数量','number':'数量','count':'计数','counter':'计数器',
		'total':'总计','size':'大小','length':'长度','type':'类型','state':'状态',
		'status':'状态','data':'数据','content':'内容','info':'信息','base':'基础',
		'default':'默认','latest':'最新','temp':'临时','tmp':'临时','random':'随机',
		'value':'数值','flag':'标记','tags':'标签','tag':'标签','key':'键',
		'point':'点','points':'点数','pos':'位置','position':'位置','coordinate':'坐标',
		'time':'时间','day':'天','date':'日期','level':'等级','lv':'等级','lv1':'等级1',
		'stage':'阶段','step':'步骤','progress':'进度','condition':'条件','result':'结果',
		'start':'开始','end':'结束','finish':'完成','complete':'完成','clear':'清除',
		'cleared':'已通关','check':'检查','checked':'已检查','set':'设置','reset':'重置',
		'open':'打开','opened':'已打开','close':'关闭','closed':'已关闭','unlock':'解锁',
		'unlocked':'已解锁','appear':'出现','appeared':'已出现','hide':'隐藏','hidden':'隐藏',
		'show':'显示','display':'显示','disp':'显示','visible':'可见',
		'new':'新','old':'旧','first':'首次','last':'最近','latest2':'最新',
		'event':'事件','played':'已触发','play':'游玩','talk':'对话','talked':'已对话',
		'visit':'访问','visited':'已访问','activate':'激活','activated':'已激活',
		'ready':'就绪','ready2':'就绪','defeat':'击败','defeated':'已击败',
		'defeat2':'击败','kill':'击败','killed':'已击败','attack':'攻击','damage':'伤害',
		'avoid':'躲避','battle':'战斗','challenge':'挑战','quest':'任务','mission':'任务',
		'reward':'奖励','price':'价格','sold':'已售','buy':'购买','shop':'商店',
		'game':'游戏','test':'测试','debug':'调试','demo':'演示','trial':'试炼',
		'mini':'迷你','minigame':'小游戏','golf':'高尔夫','trip':'出行',
		/* 地点/场景 */
		'field':'区域','main':'主','area':'区域','spot':'地点','location':'地点','map':'地图',
		'road':'道路','path':'道路','ground':'地面','sky':'天空','island':'岛屿',
		'lake':'湖','river':'河','canyon':'峡谷','water':'水','well':'井','cave':'洞窟',
		'dungeon':'地牢','dgn':'地牢','tower':'塔','entrance':'入口','exit':'出口',
		'village':'村庄','town':'城镇','twn':'城镇','house':'房屋','inn':'旅店',
		'hatago':'旅店','camp':'营地','ruins':'遗迹','remains':'遗物',
		'hyrule':'海拉鲁','hateno':'哈特诺','gerudo':'格鲁德','rito':'利特',
		'zora':'卓拉','goron':'鼓隆','korok':'克洛格','lonlon':'隆隆',
		'castletown':'城堡镇','southern':'南部','northern':'北部','east':'东','west':'西',
		'high':'高地','large':'大型','small':'小型','short':'短','long':'长',
		/* 物品/装备 */
		'item':'物品','obj':'对象','object':'对象','material':'材料','materials':'材料',
		'mineral':'矿物','ore':'矿石','gem':'宝石','crystal':'水晶','zonanium':'左纳尼乌姆',
		'wood':'木材','iron':'铁','stone':'石头','rock':'岩石','bone':'骨头',
		'plant':'植物','herb':'草','mushroom':'蘑菇','fruit':'水果','nut':'坚果',
		'fish':'鱼','meat':'肉','insect':'昆虫','food':'食物','cook':'烹饪',
		'cooked':'料理','recipe':'食谱','roast':'烤','roasted':'烤制','chilled':'冰镇',
		'raw':'生','stew':'炖菜','skewer':'烤串','curry':'咖喱',
		'weapon':'武器','sword':'剑','lsword':'大剑','spear':'长枪','bow':'弓',
		'shield':'盾牌','arrow':'箭','arrows':'箭','axe':'斧','club':'棍棒',
		'sticks':'木棍','stick':'木棍','boomerang':'回旋镖','armor':'防具',
		'head':'头部','upper':'上身','lower':'下身','cloth':'布料','clothes':'服装',
		'equip':'装备','equipment':'装备','durability':'耐久','hardness':'硬度',
		'upgrade':'升级','effect':'效果','buff':'增益','medicine':'药','potion':'药水',
		'ammo':'弹药','bomb':'炸弹','normal':'普通','fire':'火','ice':'冰',
		'electric':'电','thunder':'雷','wind':'风','dark':'暗','light':'光',
		'ancient':'古代','giant':'巨大','guardian':'守护者','soldier':'士兵',
		'knight':'骑士','royal':'王室','traveler':'旅行','mighty':'强力',
		/* 收纳/容器 */
		'pouch':'袋子','basket':'篮子','porch':'物品栏','container':'容器','box':'箱子',
		'barrel':'木桶','pot':'罐子','kibako':'木箱','treasure':'宝藏','drop':'掉落',
		'pickup':'拾取','contain':'包含','storage':'存储','bag':'背包','inventory':'背包',
		/* 马匹/动物 */
		'horse':'马','owned':'已拥有','dead':'已死亡','last':'上一匹','wild':'野生',
		'animal':'动物','goat':'山羊','sheep':'绵羊','cow':'牛','doe':'鹿',
		'deer':'鹿','elk':'驼鹿','boar':'野猪','fox':'狐狸','wolf':'狼',
		'dog':'狗','bird':'鸟','crow':'乌鸦','duck':'鸭','heron':'苍鹭',
		'pigeon':'鸽子','seagull':'海鸥','eye':'眼睛','color':'颜色','pattern':'花纹',
		'mane':'鬃毛','rein':'缰绳','saddle':'马鞍','body':'身体','actor':'实体',
		/* 敌人/怪物 */
		'enemy':'敌人','enemies':'敌人','boss':'首领','assassin':'刺客','yiga':'依盖队',
		'demon':'恶魔','zombie':'僵尸','ghost':'幽灵','spirit':'灵魂','dragon':'龙',
		'bokoblin':'波克布林','moblin':'莫力布林','moriblin':'莫力布林',
		'lizalfos':'蜥蜴战士','chuchu':'丘丘','keese':'蝙蝠','octorok':'奥克塔',
		'octarock':'奥克塔','hinox':'西诺克斯','talus':'岩石巨人','lynel':'莱尼尔',
		'golem':'魔像','horriblin':'霍拉布林','construct':'构造体','worm':'蠕虫',
		'junior':'普通','middle':'中级','senior':'高级','white':'白银','black':'黑色',
		'silver':'白银','gold':'黄金','golden':'黄金','red':'红','blue':'蓝',
		/* 收集/图鉴 */
		'picture':'照片','photo':'照片','book':'图鉴','album':'相册','card':'卡片',
		'medal':'徽章','stamp':'印章','seed':'种子','korokseed':'克洛格种子',
		'registered':'已注册','registration':'注册','collect':'收集','collection':'收集',
		'compendium':'图鉴','size':'大小','record':'记录','log':'日志',
		/* TotK 系统 */
		'sage':'贤者','servant':'随从','secret':'秘石','stone':'石','crystal':'水晶',
		'zonai':'左纳乌','zonau':'左纳乌','robot':'机器人','machine':'机械',
		'auto':'自动','builder':'建造器','draft':'图纸','blueprint':'蓝图',
		'capsule':'胶囊','circuit':'电路','terminal':'终端','switch':'开关',
		'player':'玩家','npc':'NPC','shop':'商店','news':'新闻','tips':'提示',
		'background':'背景','after':'之后','before':'之前','just':'刚刚','now':'当前',
		'latest':'最新','minus':'减','plus':'加','all':'全部','any':'任意',
		'none':'无','have':'拥有','had':'曾有',
		/* 动作/状态常见动词 */
		'get':'获得','got':'已获得','take':'取得','give':'给予','buy':'购买',
		'sell':'出售','eat':'食用','drink':'饮用','equip':'装备','wear':'穿戴',
		'use':'使用','used':'已使用','make':'制作','made':'已制作','craft':'制作',
		'cook':'烹饪','break':'破坏','broken':'已破坏','smash':'砸碎','bury':'埋藏',
		'buried':'已埋藏','dig':'挖掘','open':'打开','enter':'进入',
		'talk':'交谈','meet':'遇见','met':'已遇见','find':'发现','found':'已发现',
		'clear':'清除','retire':'撤退','vanish':'消失','vanished':'已消失',
		'activate':'激活','start':'开始','finish':'结束','complete':'完成',
		'add':'添加','remove':'移除','removed':'已移除','disable':'禁用',
		'draw':'绘制','warp':'传送','teleport':'传送','telepo':'传送',
		'prohibition':'禁止','guide':'指南','dress':'装扮','dressing':'装扮',
		'hero':'英雄','cheer':'欢呼','prince':'王子','voice':'语音',
		'heard':'听过','already':'已经','second':'第二','third':'第三',
		'gate':'门','race':'竞赛','reverse':'反向','over':'超过',
		'full':'满','luggage':'行李','rescue':'营救','present':'礼物',
		'thorn':'荆棘','shrine':'神庙','god':'神','heart':'心','baby':'幼体',
		'scene':'场景','far':'远端','near':'近处','kakariko':'卡卡利科',
		'kokko':'咕咕鸡','whale':'鲸鱼','device':'装置','child':'孩童',
		/* 杂项高频 */
		'link':'林克','zelda':'塞尔达','ganon':'加侬','ganondorf':'加侬多夫',
		'mario':'马力欧','club':'棍棒','rupee':'卢比','money':'金钱','coin':'硬币',
		'amiibo':'amiibo','wolf':'狼','cycle':'摩托','motorcycle':'摩托',
		'camera':'相机','rune':'符文','sheikah':'希卡','slate':'石板','paraglider':'滑翔伞',
		'glider':'滑翔','shield':'盾','horse':'马','stable':'驿站','fairy':'妖精',
		'great':'大','fountain':'泉','spring':'温泉','hot':'热',
		'desert':'沙漠','snow':'雪','mountain':'山','forest':'森林','tree':'树',
		'flower':'花','grass':'草','bee':'蜜蜂','honey':'蜂蜜','acorn':'橡果',
		'rock':'岩石','ore':'矿石','gem':'宝石','treasure':'宝藏','chest':'宝箱',
		'key':'钥匙'
	};

	var cache={};

	function camelWords(segment){
		/* 先在小写/数字→大写边界、数字→字母边界切开 */
		var spaced=segment
			.replace(/([a-z0-9])([A-Z])/g,'$1 $2')
			.replace(/([A-Z]+)([A-Z][a-z])/g,'$1 $2')
			.replace(/([A-Za-z])([0-9])/g,'$1 $2')
			.replace(/([0-9])([A-Za-z])/g,'$1 $2');
		return spaced.split(/\s+/).filter(Boolean);
	}

	/* 可作为驼峰前缀消费的词（SEG + 前缀专表），长键优先 */
	var PREFIX_MAP={};
	(function(){
		for(var k in SEG) PREFIX_MAP[k]=SEG[k];
		for(var k2 in PREFIX_EXTRA) PREFIX_MAP[k2]=PREFIX_EXTRA[k2];
	})();
	var PREFIX_KEYS=Object.keys(PREFIX_MAP).sort(function(a,b){return b.length-a.length;});

	function translateWordsText(text, stat){
		var s='';
		var words=camelWords(text);
		for(var j=0;j<words.length;j++){
			var w=words[j];
			if(/^[0-9]+$/.test(w)){ s+=w; continue; }
			var key=w.toLowerCase();
			if(Object.prototype.hasOwnProperty.call(WORD,key)){
				s+=WORD[key]; stat.semantic++;
			}else{
				/* 未登录词（含单字母、生造缩写）保留原文 */
				s+=w;
			}
		}
		return s;
	}

	function translateSegment(p, stat){
		if(Object.prototype.hasOwnProperty.call(SEG,p)){
			stat.semantic++;
			return SEG[p];
		}
		/* 贪心消费已知驼峰前缀（要求前缀后是大写/数字/结尾，避免误伤小写粘连） */
		var rest=p, out='', guard=0;
		while(rest.length && guard++<10){
			var hit=null;
			for(var i=0;i<PREFIX_KEYS.length;i++){
				var key=PREFIX_KEYS[i];
				if(rest.indexOf(key)===0){
					var nx=rest.charAt(key.length);
					if(nx==='' || /[A-Z0-9]/.test(nx)){ hit=key; break; }
				}
			}
			if(!hit) break;
			out+=PREFIX_MAP[hit]; stat.semantic++;
			rest=rest.slice(hit.length);
		}
		if(rest) out+=translateWordsText(rest,stat);
		return out;
	}

	function translate(rawName){
		if(rawName===null || rawName===undefined) return null;
		var raw=String(rawName).replace(/\s*\(unknown\)$/,'');
		if(!raw || raw.charAt(0)==='*' || /^0x/i.test(raw)) return null;
		if(Object.prototype.hasOwnProperty.call(cache,raw)) return cache[raw];

		var result=null;
		if(PHRASE[raw]){
			result=PHRASE[raw];
		}else{
			var parts=raw.split(/([_.])/);
			var out='';
			var stat={semantic:0};
			for(var i=0;i<parts.length;i++){
				var p=parts[i];
				if(p==='_' || p==='.'){
					if(out.charAt(out.length-1)!=='·') out+='·';
					continue;
				}
				if(!p) continue;
				out+=translateSegment(p,stat);
			}
			/* 至少有一个真正的语义词命中才显示，避免纯数字/纯 ID 噪声 */
			if(stat.semantic>0) result=out.replace(/·+$/,'');
		}
		cache[raw]=result;
		return result;
	}

	function currentIsZh(){
		try{
			if(window.BOTW_I18N && typeof BOTW_I18N.get==='function'){
				if(BOTW_I18N.get()) return BOTW_I18N.get()==='zh';
			}
		}catch(e){}
		try{
			var sel=document.getElementById('select-language');
			if(sel && sel.value) return /zh/i.test(sel.value);
		}catch(e){}
		try{
			return /^zh/i.test(document.documentElement.lang||'');
		}catch(e){}
		return true;
	}

	return {
		translate:translate,
		enabled:function(){ return currentIsZh(); }
	};
})();
