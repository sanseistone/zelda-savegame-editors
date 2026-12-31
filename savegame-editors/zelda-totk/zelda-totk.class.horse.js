/*
	The legend of Zelda: Tears of the Kingdom savegame editor - Horse class (last update 2023-07-29)

	by Marc Robledo 2023
	horse data thanks to JonJaded, Ozymandias07 and Karlos007
*/

function Horse(itemData, overrideId){
	this.category='horses';

	this.id=itemData.id;
	this.name=itemData.name;
	this.mane=typeof itemData.mane==='string'? hash(itemData.mane): itemData.mane;
	this.saddles=typeof itemData.saddles==='string'? hash(itemData.saddles): itemData.saddles;
	this.reins=typeof itemData.reins==='string'? hash(itemData.reins): itemData.reins;
	this.bond=itemData.bond;
	this.bondChecked=itemData.bondChecked;
	this.statsStrength=itemData.statsStrength;
	this.statsSpeed=itemData.statsSpeed;
	this.statsStamina=itemData.statsStamina;
	this.statsPull=itemData.statsPull;
	this.horseType=itemData.horseType;
	this.colorType=itemData.colorType;
	this.footType=itemData.footType;
	this.amiiboUidHash=typeof itemData.amiiboUidHash==='string'? BigInt(itemData.amiiboUidHash) : itemData.amiiboUidHash;
	this.roomId=itemData.roomId;

	this.iconPattern=itemData.iconPattern;
	this.iconEyeColor=itemData.iconEyeColor;
	this.iconPrimaryColorRed=itemData.iconPrimaryColorRed;
	this.iconPrimaryColorGreen=itemData.iconPrimaryColorGreen;
	this.iconPrimaryColorBlue=itemData.iconPrimaryColorBlue;
	this.iconSecondaryColorRed=itemData.iconSecondaryColorRed;
	this.iconSecondaryColorGreen=itemData.iconSecondaryColorGreen;
	this.iconSecondaryColorBlue=itemData.iconSecondaryColorBlue;
	this.iconNoseColorRed=itemData.iconNoseColorRed;
	this.iconNoseColorGreen=itemData.iconNoseColorGreen;
	this.iconNoseColorBlue=itemData.iconNoseColorBlue;
	this.iconHairPrimaryColorRed=itemData.iconHairPrimaryColorRed;
	this.iconHairPrimaryColorGreen=itemData.iconHairPrimaryColorGreen;
	this.iconHairPrimaryColorBlue=itemData.iconHairPrimaryColorBlue;
	this.iconHairSecondaryColorRed=itemData.iconHairSecondaryColorRed;
	this.iconHairSecondaryColorGreen=itemData.iconHairSecondaryColorGreen;
	this.iconHairSecondaryColorBlue=itemData.iconHairSecondaryColorBlue;
	
	if(this.horseType===6 || this.horseType===11 || this.horseType>13)
		console.warn('unknown horse horseType value: '+this.horseType);
}

Horse.prototype.getItemTranslation=function(){
	return _(this.id);
}
Horse.prototype.export=function(){
	return{
		totkStruct:Pouch.getCategoryItemStructId(this.category),
		id:this.id,
		name:this.name,
		mane:this.mane,
		saddles:this.saddles,
		reins:this.reins,
		bond:this.bond,
		bondChecked:this.bondChecked,
		statsStrength:this.statsStrength,
		statsSpeed:this.statsSpeed,
		statsStamina:this.statsStamina,
		statsPull:this.statsPull,
		horseType:this.horseType,
		colorType:this.colorType,
		footType:this.footType,
		amiiboUidHash:this.amiiboUidHash.toString(),
		roomId:this.roomId,

		iconPattern:this.iconPattern,
		iconEyeColor:this.iconEyeColor,
		iconPrimaryColorRed:this.iconPrimaryColorRed,
		iconPrimaryColorGreen:this.iconPrimaryColorGreen,
		iconPrimaryColorBlue:this.iconPrimaryColorBlue,
		iconSecondaryColorRed:this.iconSecondaryColorRed,
		iconSecondaryColorGreen:this.iconSecondaryColorGreen,
		iconSecondaryColorBlue:this.iconSecondaryColorBlue,
		iconNoseColorRed:this.iconNoseColorRed,
		iconNoseColorGreen:this.iconNoseColorGreen,
		iconNoseColorBlue:this.iconNoseColorBlue,
		iconHairPrimaryColorRed:this.iconHairPrimaryColorRed,
		iconHairPrimaryColorGreen:this.iconHairPrimaryColorGreen,
		iconHairPrimaryColorBlue:this.iconHairPrimaryColorBlue,
		iconHairSecondaryColorRed:this.iconHairSecondaryColorRed,
		iconHairSecondaryColorGreen:this.iconHairSecondaryColorGreen,
		iconHairSecondaryColorBlue:this.iconHairSecondaryColorBlue
	}
}
Horse.prototype.refreshHtmlInputs=function(fixValues, ignoreEquipment){
	/* 仅在切换马匹 ID 时套用该品种的官方默认类型/外观/马具：
	   Pouch.updateItemRow 在任意字段编辑后都会以 fixValues=true 重算，
	   无条件覆盖会把玩家刚改的马鞍/缰绳/鬃毛/类型改回默认值并随存档写回。 */
	if(fixValues && this.lastInputChanged==='id'){
		var defaultValues=Horse.DEFAULT_VALUES[this.id] || Horse.DEFAULT_VALUES['GameRomHorse'];
		if(defaultValues.horseType)
			this.horseType=defaultValues.horseType;
		if(defaultValues.mane)
			this.mane=defaultValues.mane;
		if(defaultValues.saddles)
			this.saddles=defaultValues.saddles;
		if(defaultValues.reins)
			this.reins=defaultValues.reins;
	}
	this._htmlInputs.colorType.disabled=(this.horseType!==Horse.TYPE_NORMAL);
	this._htmlInputs.footType.disabled=(this.horseType!==Horse.TYPE_NORMAL);
}



/* 按当前语言重算选项文案。不能只在存档 load() 时算一次：
   用户可能先载入存档、后切换语言，行是切到马匹页时才构建的。 */
Horse.localizeOptionTables=function(){
	[Horse.MANES, Horse.SADDLES, Horse.REINS, Horse.OPTIONS_STATS_STAMINA].forEach(function(table){
		table.forEach(function(option){
			if(typeof option.originalName==='string')
				option.name=_(option.originalName);
		});
	});
};

Horse.buildHtmlElements=function(item){
	Horse.localizeOptionTables();
	item._htmlInputs={
		name:Pouch.createItemInput(item, 'name', 'WString16', {maxLength:9, label:_('Horse name')}),
		mane:Pouch.createItemInput(item, 'mane', 'Enum', {enumValues:Horse.MANES, label:_('Mane')}),
		saddles:Pouch.createItemInput(item, 'saddles', 'Enum', {enumValues:Horse.SADDLES, label:_('Saddle')}),
		reins:Pouch.createItemInput(item, 'reins', 'Enum', {enumValues:Horse.REINS, label:_('Reins')}),
		bond:Pouch.createItemInput(item, 'bond', 'Float', {min:0, max:100, label:_('Bond')}),
		statsStrength:Pouch.createItemInput(item, 'statsStrength', 'Int', {min:100, max:350, label:_('Stats: Strength')}),
		statsSpeed:Pouch.createItemInput(item, 'statsSpeed', 'Int', {enumValues:Horse.OPTIONS_STATS, label:_('Stats: Speed')}),
		statsStamina:Pouch.createItemInput(item, 'statsStamina', 'Int', {enumValues:Horse.OPTIONS_STATS_STAMINA, label:_('Stats: Stamina')}),
		statsPull:Pouch.createItemInput(item, 'statsPull', 'Int', {enumValues:Horse.OPTIONS_STATS, label:_('Stats: Pull')}),
		colorType:Pouch.createItemInput(item, 'colorType', 'Int', {min:0, max:40, label:_('Horse color')}),
		footType:Pouch.createItemInput(item, 'footType', 'Int', {min:0, max:1, label:_('Foot type')})
	};
}


Horse.OPTIONS_STATS=[
	{value:1, name:'★★'},
	{value:2, name:'★★★'},
	{value:3, name:'★★★★'},
	{value:4, name:'★★★★★'}
];
Horse.OPTIONS_STATS_STAMINA=[
	{value:2, name:'★★'},
	{value:3, name:'★★★'},
	{value:4, name:'★★★★'},
	{value:5, name:'★★★★★'},
	{value:0, originalName:'Infinite'}
];
Horse.AVAILABILITY=[
	'GameRomHorse',
	'GameRomHorse00',
	'GameRomHorse01',
	'GameRomHorse02',
	'GameRomHorse03',
	'GameRomHorse04',
	'GameRomHorse05',
	'GameRomHorse06',
	'GameRomHorse07',
	'GameRomHorse08',
	'GameRomHorse09',
	'GameRomHorse10',
	'GameRomHorse11',
	'GameRomHorse12',
	'GameRomHorse13',
	'GameRomHorse14',
	'GameRomHorse15',
	'GameRomHorse16',
	'GameRomHorse17',
	'GameRomHorse18',
	'GameRomHorse19',
	'GameRomHorse20',
	'GameRomHorse21',
	'GameRomHorse22',
	'GameRomHorse23',
	'GameRomHorse25',
	'GameRomHorse26',
	'GameRomHorseEpona',
	'GameRomHorseZelda',
	'GameRomHorse00L',
	'GameRomHorse01L',
	'GameRomHorseGold',
	'GameRomHorseSpPattern',

	//untammable
	'GameRomHorseBone',
	'GameRomHorseBone_AllDay',
	'GameRomHorseForStreetVender',
	'GameRomHorseNushi'
];



Horse.TYPE_NORMAL=1; //normal
Horse.TYPE_ZELDA=3; //Royal White Stallion
Horse.TYPE_EPONA=4; //Epona
Horse.TYPE_GIANT_BLACK=2; //00L (Giant Black Stallion)
Horse.TYPE_GIANT_WHITE=13; //01L (Giant White Stallion)
Horse.TYPE_GOLD=12; //Gold
Horse.TYPE_SPOT=8; //SpPattern

Horse.TYPE_DEER=0; //deer
Horse.TYPE_DONKEY=7; //Donkey
Horse.TYPE_STALHORSE=5; //Stalhorse
Horse.TYPE_LORD=9; //Lord of the mountain
Horse.TYPE_BEAR=10; //Bear

Horse.DEFAULT_VALUES={
	GameRomHorse:{
		horseType:Horse.TYPE_NORMAL
	},
	GameRomHorseZelda:{
		horseType:Horse.TYPE_ZELDA
	},
	GameRomHorseSpPattern:{
		horseType:Horse.TYPE_SPOT,
		iconPattern: '05',
		iconEyeColor: 'Black',
		iconPrimaryColorRed: 2,
		iconPrimaryColorGreen: 3,
		iconPrimaryColorBlue: 2,
		iconSecondaryColorRed: 51,
		iconSecondaryColorGreen: 41,
		iconSecondaryColorBlue: 29,
		iconNoseColorRed: 42,
		iconNoseColorGreen: 32,
		iconNoseColorBlue: 23,
		iconHairPrimaryColorRed: 255,
		iconHairPrimaryColorGreen: 255,
		iconHairPrimaryColorBlue: 255,
		iconHairSecondaryColorRed: 3,
		iconHairSecondaryColorGreen: 3,
		iconHairSecondaryColorBlue: 3
	},
	GameRomHorseGold:{
		horseType:Horse.TYPE_GOLD
	},
	GameRomHorseEpona:{
		horseType:Horse.TYPE_EPONA,
		mane: hash('Horse_Link_Mane'),
		saddles: hash('GameRomHorseSaddle_06') ,
		reins: hash('GameRomHorseReins_06'),
		statsStrength: 220,
		statsSpeed: 3,
		statsStamina: 4,
		statsPull: 2,
		horseType: 4,
		colorType: 0,
		footType: 0,
		iconPattern: '01',
		iconEyeColor: 'Black',
		iconPrimaryColorRed: 14,
		iconPrimaryColorGreen: 5,
		iconPrimaryColorBlue: 3,
		iconSecondaryColorRed: 168,
		iconSecondaryColorGreen: 149,
		iconSecondaryColorBlue: 104,
		iconNoseColorRed: 5,
		iconNoseColorGreen: 4,
		iconNoseColorBlue: 3,
		iconHairPrimaryColorRed: 255,
		iconHairPrimaryColorGreen: 255,
		iconHairPrimaryColorBlue: 255,
		iconHairSecondaryColorRed: 197,
		iconHairSecondaryColorGreen: 179,
		iconHairSecondaryColorBlue: 136
	},
	GameRomHorse00L:{
		horseType:Horse.TYPE_GIANT_BLACK,
		mane:hash('Horse_Link_Mane_00L'),
		saddles:hash('GameRomHorseSaddle_00L'),
		reins:hash('GameRomHorseReins_00L')
	},
	GameRomHorse01L:{
		horseType:Horse.TYPE_GIANT_WHITE,
		mane:hash('Horse_Link_Mane_01L'),
		saddles:hash('GameRomHorseSaddle_00L'),
		reins:hash('GameRomHorseReins_00L')
	},
	GameRomHorse00S:{
		//horseType:Horse.TYPE_DONKEY,
		horseType:Horse.TYPE_NORMAL,
		mane:hash('Horse_Link_Mane_00S'),
		saddles:hash('GameRomHorseSaddle_00S'),
		reins:hash('GameRomHorseReins_00S')
	},
	GameRomHorseBone:{
		horseType:Horse.TYPE_STALHORSE
	},
	GameRomHorseBone_AllDay:{
		horseType:Horse.TYPE_STALHORSE
	},
	GameRomHorseNushi:{
		horseType:Horse.TYPE_LORD
	}
}


/*Horse.ICON_PATTERNS=[
	{value:hash('00'), name:'00'},
	{value:hash('01'), name:'01'},
	{value:hash('02'), name:'02'},
	{value:hash('03'), name:'03'},
	{value:hash('04'), name:'04'},
	{value:hash('05'), name:'05 (Spotted?)'},
	{value:hash('06'), name:'06 (Special: Gold)'}
];*/
Horse.MANES=[
	{value:hash('None'), originalName:'None'},
	{value:hash('Horse_Link_Mane'), originalName:'Normal Mane'},
	{value:hash('Horse_Link_Mane_01'), originalName:'Mane 01'},
	{value:hash('Horse_Link_Mane_02'), originalName:'Mane 02'},
	{value:hash('Horse_Link_Mane_03'), originalName:'Mane 03'},
	{value:hash('Horse_Link_Mane_04'), originalName:'Mane 04'},
	{value:hash('Horse_Link_Mane_05'), originalName:'Mane 05'},
	{value:hash('Horse_Link_Mane_06'), originalName:'Mane 06'},
	{value:hash('Horse_Link_Mane_07'), originalName:'Mane 07'},
	{value:hash('Horse_Link_Mane_08'), originalName:'Mane 08'},
	{value:hash('Horse_Link_Mane_09'), originalName:'Mane 09'},
	{value:hash('Horse_Link_Mane_10'), originalName:'Mane 10'},
	{value:hash('Horse_Link_Mane_11'), originalName:'Mane 11'},
	{value:hash('Horse_Link_Mane_12'), originalName:'Mane 12'},
	{value:hash('Horse_Link_Mane_00L'), originalName:'Giant black mane'},
	{value:hash('Horse_Link_Mane_01L'), originalName:'Giant white mane'},
	{value:hash('Horse_Link_Mane_00S'), originalName:'*Donkey mane'}
];

Horse.SADDLES=[
	{value:hash('None'), originalName:'None'},
	{value:hash('GameRomHorseSaddle_00'), originalName:'GameRomHorseSaddle_00'},
	{value:hash('GameRomHorseSaddle_01'), originalName:'GameRomHorseSaddle_01'},
	{value:hash('GameRomHorseSaddle_02'), originalName:'GameRomHorseSaddle_02'},
	{value:hash('GameRomHorseSaddle_03'), originalName:'GameRomHorseSaddle_03'},
	{value:hash('GameRomHorseSaddle_04'), originalName:'GameRomHorseSaddle_04'},
	{value:hash('GameRomHorseSaddle_05'), originalName:'GameRomHorseSaddle_05'},
	{value:hash('GameRomHorseSaddle_06'), originalName:'GameRomHorseSaddle_06'},
	{value:hash('GameRomHorseSaddle_07'), originalName:'GameRomHorseSaddle_07'},
	{value:hash('GameRomHorseSaddle_00L'), originalName:'GameRomHorseSaddle_00L'},
	{value:hash('GameRomHorseSaddle_00S'), originalName:'GameRomHorseSaddle_00S'}
];
Horse.REINS=[
	{value:hash('None'), originalName:'None'},
	{value:hash('GameRomHorseReins_00'), originalName:'GameRomHorseReins_00'},
	{value:hash('GameRomHorseReins_01'), originalName:'GameRomHorseReins_01'},
	{value:hash('GameRomHorseReins_02'), originalName:'GameRomHorseReins_02'},
	{value:hash('GameRomHorseReins_03'), originalName:'GameRomHorseReins_03'},
	{value:hash('GameRomHorseReins_04'), originalName:'GameRomHorseReins_04'},
	{value:hash('GameRomHorseReins_05'), originalName:'GameRomHorseReins_05'},
	{value:hash('GameRomHorseReins_06'), originalName:'GameRomHorseReins_06'},
	{value:hash('GameRomHorseReins_00L'), originalName:'GameRomHorseReins_00L'},
	{value:hash('GameRomHorseReins_00S'), originalName:'GameRomHorseReins_00S'}
];

/* 根据当前 hash 值反查马具物品 ID（如 GameRomHorseSaddle_01），无匹配返回 null */
Horse.resolveTackId=function(enumTable, hashValue){
	if(typeof hashValue==='string')
		hashValue=hash(hashValue);
	for(var i=0; i<enumTable.length; i++){
		if(enumTable[i].value===hashValue)
			return enumTable[i].originalName;
	}
	return null;
};

/* 马匹选择了马鞍/缰绳后：
   1) 写入驿站自定义拥有旗标 OwnedCustomizableHorseTack_{Saddle|Reins}.<id>；
   2) 若关键物品袋（Key Items）中没有该马具，则自动加入对应物品行。
   返回本次新加入关键物品袋的 ID 数组。 */
Horse.syncTackToKeyPouch=function(horse, options){
	options=options||{};
	var addedIds=[];
	if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches || !SavegameEditor.pouches.key)
		return addedIds;
	if(typeof Variable==='undefined')
		return addedIds;

	var specs=[
		{property:'saddles', table:Horse.SADDLES, flagKind:'Saddle'},
		{property:'reins',  table:Horse.REINS,  flagKind:'Reins'}
	];

	specs.forEach(function(spec){
		var tackId=Horse.resolveTackId(spec.table, horse[spec.property]);
		if(!tackId || tackId==='None')
			return;

		/* 1) 拥有旗标（与 SavegameEditor.fixItemAvailabilityFlag 同一机制） */
		try{
			var flag=new Variable('OwnedCustomizableHorseTack_'+spec.flagKind+'.'+tackId, 'Bool');
			if(!flag.value){
				flag.value=true;
				flag.save();
			}
		}catch(e){}

		/* 2) 关键物品袋中自动补入对应物品 */
		var pouch=SavegameEditor.pouches.key;
		if(pouch.findItemById(tackId))
			return;
		if(pouch.isFull()){
			if(!options.silent && typeof UI!=='undefined' && UI.toast)
				UI.toast(_('Key items pouch is full'), 'warn');
			return;
		}
		var newItem=pouch.add({id:tackId});
		if(!newItem)
			return;
		/* 拥有旗标已在上面统一写入，无需再调 fixItemAvailabilityFlag */

		var row=Pouch.updateItemRow(newItem);
		var container=document.getElementById('container-key');
		if(container)
			container.appendChild(row);
		if(window.TOTK_Batch)
			TOTK_Batch.updateBar('key');
		addedIds.push(tackId);
	});

	if(addedIds.length && !options.silent && typeof UI!=='undefined' && UI.toast){
		var names=addedIds.map(function(id){ return _(id); }).join('、');
		UI.toast(_('Horse tack added to key items')+'：'+names, 'info');
	}
	return addedIds;
};

/* ================= 马具关联删除 / 清理 =================
 * 与「自动补入关键物品」对称的三条规则：
 * 1) 删除马匹后，其鞍/韁若不再被任何剩余马匹使用，则连带删除关键物品袋中的马具；
 * 2) 多匹马共用同一马具时，只要还有一匹在用就保留（按当前马匹引用实时计数）；
 * 3) 直接删除关键物品袋中的鞍/韁时，把所有引用它的马匹选择清空（马匹本身保留）。
 * 马具 ID 形如 GameRomHorseSaddle_01 / GameRomHorseReins_00L。 */
Horse.getTackKind=function(tackId){
	if(typeof tackId!=='string')
		return null;
	var m=tackId.match(/^GameRomHorse(Saddle|Reins)_/);
	return m?m[1]:null;
};
Horse._tackTableForKind=function(kind){
	return kind==='Saddle'?Horse.SADDLES:Horse.REINS;
};
Horse._tackPropForKind=function(kind){
	return kind==='Saddle'?'saddles':'reins';
};

/* 同步马具的驿站拥有旗标（与 syncTackToKeyPouch / fixItemAvailabilityFlag 同一变量） */
Horse.setTackOwnershipFlag=function(tackId, value){
	var kind=Horse.getTackKind(tackId);
	if(!kind || typeof Variable==='undefined')
		return;
	try{
		var flag=new Variable('OwnedCustomizableHorseTack_'+kind+'.'+tackId, 'Bool');
		if(!!flag.value!==!!value){
			flag.value=!!value;
			flag.save();
		}
	}catch(e){}
};

/* 当前所有马匹正在引用的马具计数：{马具ID: 引用它的马匹数} */
Horse.getReferencedTackIds=function(){
	var refs={};
	try{
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches || !SavegameEditor.pouches.horses)
			return refs;
		SavegameEditor.pouches.horses.items.forEach(function(h){
			var pairs=[['saddles',Horse.SADDLES],['reins',Horse.REINS]];
			pairs.forEach(function(pair){
				var tackId=Horse.resolveTackId(pair[1], h[pair[0]]);
				if(tackId && tackId!=='None')
					refs[tackId]=(refs[tackId]||0)+1;
			});
		});
	}catch(e){}
	return refs;
};

/* 关键物品袋中的某件鞍/韁被删除或改成其他物品后：同步所有马匹对该马具的选择（模型值+下拉显示）。
   newTackId 为空或类型不同时清空（设为 None），同类马具时替换为新马具；并同步拥有旗标。
   不触发 change 事件，避免反向再把马具加回来。返回受影响的马匹数。 */
Horse.replaceTackReferences=function(oldTackId, newTackId){
	var kind=Horse.getTackKind(oldTackId);
	if(!kind)
		return 0;
	var prop=Horse._tackPropForKind(kind);
	var table=Horse._tackTableForKind(kind);
	if(newTackId && Horse.getTackKind(newTackId)!==kind)
		newTackId=null;
	var newHash=hash(newTackId || 'None');
	var changed=0;
	try{
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches || !SavegameEditor.pouches.horses)
			return 0;
		SavegameEditor.pouches.horses.items.forEach(function(h){
			if(Horse.resolveTackId(table, h[prop])!==oldTackId)
				return;
			h[prop]=newHash;
			if(h._htmlInputs && h._htmlInputs[prop])
				h._htmlInputs[prop].value=String(newHash);
			changed++;
		});
	}catch(e){}
	if(!Horse.getReferencedTackIds()[oldTackId])
		Horse.setTackOwnershipFlag(oldTackId,false);
	if(newTackId)
		Horse.setTackOwnershipFlag(newTackId,true);
	return changed;
};
Horse.clearReferencesToTack=function(tackId){
	return Horse.replaceTackReferences(tackId, null);
};

/* 马匹已从 horses 袋移除后调用：删除不再被任何剩余马匹引用的马具关键物品。
   必须在 pouch.remove 完成之后调用（引用计数基于剩余马匹）。
   返回被连带删除的马具 ID 数组。 */
Horse.removeUnusedTackItems=function(){
	var removedIds=[];
	try{
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches || !SavegameEditor.pouches.key)
			return removedIds;
		var refs=Horse.getReferencedTackIds();
		var keyPouch=SavegameEditor.pouches.key;
		/* 先快照再删除，避免遍历中数组变化；_removeItem('key') 内部会走 key 钩子清旗标 */
		keyPouch.items.slice().forEach(function(item){
			if(Horse.getTackKind(item.id) && !refs[item.id]){
				SavegameEditor._removeItem('key', item);
				removedIds.push(item.id);
			}
		});
	}catch(e){}
	return removedIds;
};

/* 语言切换后，已渲染马匹行内的枚举下拉不会自动重建，这里按最新词条原地刷新 */
Horse.refreshSelectLabels=function(){
	if(!document.getElementById)
		return;
	try{ Horse.localizeOptionTables(); }catch(e){}
	var container=document.getElementById('container-horses');
	if(!container)
		return;
	var tableByProperty={mane:Horse.MANES, saddles:Horse.SADDLES, reins:Horse.REINS, statsStamina:Horse.OPTIONS_STATS_STAMINA};
	var selects=container.querySelectorAll('select');
	Array.prototype.forEach.call(selects, function(select){
		var prop=select.propertyName || select.getAttribute('property-name');
		var table=tableByProperty[prop];
		if(!table)
			return;
		Array.prototype.forEach.call(select.options, function(option){
			var entry=null;
			for(var i=0;i<table.length;i++){
				if(String(table[i].value)===String(option.value)){ entry=table[i]; break; }
			}
			if(entry){
				option.text=typeof entry.originalName==='string' ? _(entry.originalName) : entry.name;
			}
		});
	});
};
if(typeof document!=='undefined'){
	document.addEventListener('locale-applied', function(){
		try{ Horse.refreshSelectLabels(); }catch(e){}
	});
}