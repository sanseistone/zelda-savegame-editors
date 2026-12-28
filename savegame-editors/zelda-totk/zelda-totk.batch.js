/*
	The legend of Zelda: Tears of the Kingdom savegame editor - Batch selection helpers

	Adds a checkbox to every item row, a "select all" checkbox and a batch delete
	button for each item category, plus a legend with the attribute names shown
	next to every row.
*/

var TOTK_Batch=(function(){
	var QUANTITY_CATEGORIES=['materials','food','devices','key','arrows'];
	var BATCH_PLACEHOLDER='__placeholder__';

	/* 与 SavegameEditor.retranslateSelectOptions 相同的选项文案解析 */
	function _optionLabel(option){
		if(typeof option.name==='string')
			return option.name;
		if(typeof option.originalName==='string'){
			if(typeof option.originalNamePrefix==='string')
				return _(option.originalNamePrefix)+': '+_(option.originalName);
			return _(option.originalName);
		}
		return option.label || option.text || String(option.value);
	}

	/* 构建底部批量操作下拉（选择后立即应用到所有勾选项，再回到占位项） */
	function _createBatchSelect(category, kind, titleKey, source){
		var select=document.createElement('select');
		select.className='batch-select batch-'+kind+'-select';
		select.title=_(titleKey);
		select.dataset.category=category;
		select.dataset.kind=kind;
		select.disabled=true;

		var placeholder=document.createElement('option');
		placeholder.value=BATCH_PLACEHOLDER;
		var placeholderKey;
		if(kind==='modifier')
			placeholderKey='Batch modifier…';
		else if(kind==='dye')
			placeholderKey='Batch dye…';
		else if(kind==='hearts')
			placeholderKey='Batch hearts heal…';
		else if(kind==='foodEffect')
			placeholderKey='Batch food effect…';
		else
			placeholderKey='Batch fusion…';
		placeholder.textContent=_(placeholderKey);
		select.appendChild(placeholder);

		source.forEach(function(option){
			var o=document.createElement('option');
			o.value=option.value;
			o.textContent=_optionLabel(option);
			select.appendChild(o);
		});

		select.addEventListener('change', function(){
			if(this.value===BATCH_PLACEHOLDER)
				return;
			if(kind==='modifier')
				applyBatchModifier(category, this.value);
			else if(kind==='dye')
				applyBatchDye(category, this.value);
			else if(kind==='hearts')
				applyBatchHearts(category, this.value);
			else if(kind==='foodEffect')
				applyBatchFoodEffect(category, this.value);
			else
				applyBatchFusion(category, this.value);
			this.value=BATCH_PLACEHOLDER;
		}, false);

		return select;
	}

	function _warnNoSelection(){
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(_('Please select items first'), 'delete');
	}

	/* 批量修改特性：走与行内下拉完全相同的 item 属性 + Pouch.updateItemRow 链路 */
	function applyBatchModifier(category, rawValue){
		var selected=getSelectedItems(category);
		if(!selected.length){
			_warnNoSelection();
			return;
		}
		var value=parseInt(rawValue,10);
		if(isNaN(value))
			return;

		selected.forEach(function(item){
			item.lastInputChanged='modifier';
			item.modifier=value;
			Pouch.updateItemRow(item);
		});

		updateBar(category);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(_('Modifiers applied to %s item(s)').replace('%s', selected.length), 'maximize');
	}

	/* 批量修改余料：复用行内 fuseId 变更的副作用（余料耐久默认值等） */
	function applyBatchFusion(category, fuseId){
		var selected=getSelectedItems(category);
		if(!selected.length){
			_warnNoSelection();
			return;
		}

		selected.forEach(function(item){
			item.lastInputChanged='fuseId';
			item.fuseId=fuseId;
			Pouch.updateItemRow(item);
		});

		updateBar(category);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(_('Fusion applied to %s item(s)').replace('%s', selected.length), 'maximize');
	}

	/* 批量改防具颜色：INFO.dyeable=false 的首饰/面罩/DLC 套装等自动跳过 */
	function applyBatchDye(category, rawValue){
		var selected=getSelectedItems(category);
		if(!selected.length){
			_warnNoSelection();
			return;
		}
		var value=parseInt(rawValue,10);
		if(isNaN(value))
			return;

		var applied=0, skipped=0;
		selected.forEach(function(item){
			if(typeof item.canBeDyed==='function' && !item.canBeDyed()){
				skipped++;
				return;
			}
			item.lastInputChanged='dyeColor';
			item.dyeColor=value;
			Pouch.updateItemRow(item);
			applied++;
		});

		updateBar(category);
		var msg=_('Dye applied to %s armor piece(s)').replace('%s', applied);
		if(skipped>0)
			msg+=_('; %s non-dyeable skipped').replace('%s', skipped);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(msg, 'maximize');
	}

	/* 批量改料理恢复心数：下拉以「整心」标注（1-40 心），
	   但存档字段 heartsHeal 以四分之一心存储（1 心=4，40 心=160），
	   与主界面「最大心心」下拉的 label/value 映射完全一致 */
	function applyBatchHearts(category, rawValue){
		var selected=getSelectedItems(category);
		if(!selected.length){
			_warnNoSelection();
			return;
		}
		var value=parseInt(rawValue,10);
		if(isNaN(value))
			return;
		var hearts=Math.round(value/4);

		selected.forEach(function(item){
			item.lastInputChanged='heartsHeal';
			item.heartsHeal=value;
			Pouch.updateItemRow(item);
		});

		updateBar(category);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(_('Heart recovery set to %s heart(s) on %s dish(es) (field value %s)')
				.replace('%s', hearts).replace('%s', selected.length).replace('%s', value), 'maximize');
	}

	/* 批量改料理效果：选 None 时同步清空倍数与持续时间（与行内编辑同口径） */
	function applyBatchFoodEffect(category, rawValue){
		var selected=getSelectedItems(category);
		if(!selected.length){
			_warnNoSelection();
			return;
		}
		var value=parseInt(rawValue,10);
		if(isNaN(value))
			return;
		var noneHash=hash('None');

		selected.forEach(function(item){
			item.lastInputChanged='effect';
			item.effect=value;
			if(value===noneHash){
				item.effectMultiplier=0;
				item.effectTime=0;
			}
			Pouch.updateItemRow(item);
		});

		updateBar(category);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(_('Food effect set on %s dish(es)').replace('%s', selected.length), 'maximize');
	}

	/* 人工排除的内部/不可获得/非独立防具 ID */
	var ARMOR_EXCLUDED_IDS={
		'Armor_1150_Upper':true, /* *Tunic of memories (unobtainable) */
		'Armor_1501_Upper':true, /* *Restored Arm (ending) */
		'Armor_999_Head':true     /* *BotW Hairstyle (unused) */
	};
	/* 海利亚兜帽「脱下」状态整条升级链（Cece 裁缝店切换外观，非独立防具） */
	function _isExcludedArmorId(id){
		if(ARMOR_EXCLUDED_IDS[id])
			return true;
		return /^Armor_115[2-6]_(Head|Upper|Lower)$/.test(id);
	}

	/* 补齐白名单：升级链终端（upgradeable 为假）且不在排除名单，共 135 件 */
	function _getArmorTopIds(){
		var tops=[];
		Object.keys(Armor.INFO).forEach(function(id){
			var info=Armor.INFO[id];
			if(!info || info.upgradeable)
				return;
			if(_isExcludedArmorId(id))
				return;
			tops.push(id);
		});
		return tops;
	}

	/* 一键添加全部非任务流程防具的最高等级件；已拥有同系列任意等级则跳过 */
	function addAllArmors(){
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches || !SavegameEditor.pouches.armors)
			return;
		var pouch=SavegameEditor.pouches.armors;
		var container=document.getElementById('container-armors');

		/* 已拥有的系列（按 INFO.base 归并，任意星级都算） */
		var ownedBases={};
		pouch.items.forEach(function(item){
			var info=Armor.INFO[item.id];
			if(info)
				ownedBases[info.base]=true;
		});

		var added=0, skippedOwned=0, skippedCapacity=0;
		_getArmorTopIds().forEach(function(id){
			var base=Armor.INFO[id].base;
			if(ownedBases[base]){
				skippedOwned++;
				return;
			}
			if(pouch.isFull()){
				skippedCapacity++;
				return;
			}
			var newItem=pouch.add({id:id});
			if(!newItem){
				skippedCapacity++;
				return;
			}
			if(container)
				container.appendChild(Pouch.updateItemRow(newItem));
			ownedBases[base]=true;
			added++;
		});

		updateBar('armors');
		var msg=_('Armors added: %s; owned series skipped: %s')
			.replace('%s', added).replace('%s', skippedOwned);
		if(skippedCapacity>0)
			msg+=_('; capacity slots skipped: %s').replace('%s', skippedCapacity);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(msg, 'maximize');
	}

	/* 材料白名单排除规则：与英文语言包中以 * / ** 前缀标记的
	   不可获得/内部/NPC 物品完全一致（64 个 ID：农场临时/专属、
	   展示品、未使用变体、神殿内部物件、房屋房间件、依盖队 NPC 等） */
	var MATERIAL_EXCLUDED_RE=/(TemporaryOwnedByNpc|OwnedByNpc|Npc_Assassin|NoReaction|Kakariko008|GoronDisplay|_NA$|^Obj_LinkHouse_|^DgnObj_|^AssassinRockBall$|^OctObj_Stone_TBox$|^Obj_Cushion$)/;

	function _getMaterialWhitelist(){
		return Item.AVAILABILITY.materials.filter(function(id){
			return !MATERIAL_EXCLUDED_RE.test(id);
		});
	}

	function _getDeviceWhitelist(){
		return Item.AVAILABILITY.devices.slice();
	}

	/* 材料/左纳乌装置一键补齐：缺失 ID 直接按游戏上限给数量；
	   已存在同 ID 不重复添加、也不改已有堆叠数量；pouch 满则截断报告 */
	function addAllQuantityItems(category){
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches || !SavegameEditor.pouches[category])
			return;
		var pouch=SavegameEditor.pouches[category];
		var container=document.getElementById('container-'+category);
		var whitelist=category==='materials' ? _getMaterialWhitelist() : _getDeviceWhitelist();

		var owned={};
		pouch.items.forEach(function(item){ owned[item.id]=true; });

		var added=0, skippedOwned=0, skippedCapacity=0;
		whitelist.forEach(function(id){
			if(owned[id]){
				skippedOwned++;
				return;
			}
			if(pouch.isFull()){
				skippedCapacity++;
				return;
			}
			var quantity=Item.getMaximumQuantity(id);
			var newItem=pouch.add({id:id, quantity:quantity});
			if(!newItem){
				skippedCapacity++;
				return;
			}
			if(container)
				container.appendChild(Pouch.updateItemRow(newItem));
			owned[id]=true;
			added++;
		});

		updateBar(category);
		var msg=_(category==='materials' ? 'Materials added: %s; existing skipped: %s'
			: 'Zonai devices added: %s; existing skipped: %s')
			.replace('%s', added).replace('%s', skippedOwned);
		if(skippedCapacity>0)
			msg+=_('; capacity skipped: %s').replace('%s', skippedCapacity);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(msg, 'maximize');
	}

	function addAllMaterials(){
		addAllQuantityItems('materials');
	}

	function addAllDevices(){
		addAllQuantityItems('devices');
	}

	/* ================= 料理：顶级补齐 / 一键强化 / 批量心心·效果 ================= */

	/* 中文名带「顶级」的料理 ID（人工白名单，共 14 个；不含生的顶级兽肉/禽肉材料）。
	   其中 Item_Cook_R_08 / Item_Cook_S_04 是王国之泪新增料理 */
	var FOOD_TOP_IDS=[
		'Item_Chilled_03', 'Item_Chilled_06',
		'Item_Roast_45', 'Item_Roast_46',
		'Item_Cook_B_19', 'Item_Cook_D_06', 'Item_Cook_E_03', 'Item_Cook_G_09',
		'Item_Cook_J_08', 'Item_Cook_J_09', 'Item_Cook_K_05', 'Item_Cook_P_05',
		'Item_Cook_R_08', 'Item_Cook_S_04'
	];

	/* 一键补齐全部「顶级」料理：已存在同 ID 跳过，新添加数量给满 999 */
	function addAllTopFoods(){
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches || !SavegameEditor.pouches.food)
			return;
		var pouch=SavegameEditor.pouches.food;
		var container=document.getElementById('container-food');

		var owned={};
		pouch.items.forEach(function(item){ owned[item.id]=true; });

		var added=0, skippedOwned=0, skippedCapacity=0;
		FOOD_TOP_IDS.forEach(function(id){
			if(owned[id]){
				skippedOwned++;
				return;
			}
			if(pouch.isFull()){
				skippedCapacity++;
				return;
			}
			var newItem=pouch.add({id:id, quantity:Item.getMaximumQuantity(id)});
			if(!newItem){
				skippedCapacity++;
				return;
			}
			if(container)
				container.appendChild(Pouch.updateItemRow(newItem));
			owned[id]=true;
			added++;
		});

		updateBar('food');
		var msg=_('Top dishes added: %s; existing skipped: %s')
			.replace('%s', added).replace('%s', skippedOwned);
		if(skippedCapacity>0)
			msg+=_('; capacity skipped: %s').replace('%s', skippedCapacity);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(msg, 'maximize');
	}

	/* 一键强化全部料理：有效果（Effect 非 None）的料理把倍数/等级与持续时间
	   写到存档字段上限 250 / 59999 秒；无效果料理跳过（倍数/时间本就禁用） */
	function enhanceAllFood(){
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches || !SavegameEditor.pouches.food)
			return;
		var pouch=SavegameEditor.pouches.food;
		var noneHash=hash('None');
		var ENHANCED_LEVEL=250;
		var ENHANCED_TIME=59999;

		var enhanced=0, skipped=0;
		pouch.items.forEach(function(item){
			var effectText=null;
			try{ effectText=hashReverse(item.effect); }catch(err){ effectText=null; }
			if(item.effect===noneHash || !effectText || effectText==='None'){
				skipped++;
				return;
			}
			item.lastInputChanged='effectMultiplier';
			item.effectMultiplier=ENHANCED_LEVEL;
			item.effectTime=ENHANCED_TIME;
			Pouch.updateItemRow(item);
			enhanced++;
		});

		updateBar('food');
		var msg=_('Enhanced %s dish(es)').replace('%s', enhanced);
		if(skipped>0)
			msg+=_('; %s no-effect skipped').replace('%s', skipped);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(msg, 'maximize');
	}

	/* 恢复心数下拉数据源：选项按整心标注（1-40 心），value 为四分之一心字段值。
	   选项文案带单位，避免与行内原始字段值（如 20 心显示为 80）混淆 */
	function _getHeartsSource(){
		var list=[];
		for(var h=1; h<=40; h++)
			list.push({value:h*4, name:h+' '+_(h===1?'heart':'hearts')});
		return list;
	}

	/* 语言切换后重建批量下拉的文案 */
	function refreshBatchSelectLabels(){
		Array.prototype.forEach.call(document.querySelectorAll('select.batch-select'), function(select){
			var category=select.dataset.category;
			var kind=select.dataset.kind;
			var source;
			var placeholderKey;
			if(kind==='modifier'){
				source=Equipment.OPTIONS_MODIFIERS[category];
				placeholderKey='Batch modifier…';
			}else if(kind==='dye'){
				source=Armor.OPTIONS_DYE_COLORS;
				placeholderKey='Batch dye…';
			}else if(kind==='hearts'){
				source=_getHeartsSource();
				placeholderKey='Batch hearts heal…';
			}else if(kind==='foodEffect'){
				source=Item.FOOD_EFFECTS;
				placeholderKey='Batch food effect…';
			}else{
				source=Equipment.FUSABLE_ITEMS;
				placeholderKey='Batch fusion…';
			}
			if(!source)
				return;
			select.options[0].textContent=_(placeholderKey);
			for(var i=0;i<source.length && i+1<select.options.length;i++)
				select.options[i+1].textContent=_optionLabel(source[i]);
		});
	}

	function _hasQuantity(category){
		return QUANTITY_CATEGORIES.indexOf(category)!==-1;
	}
	function _getContainer(category){
		return document.getElementById('container-'+category);
	}
	function _getCheckboxes(category){
		var container=_getContainer(category);
		if(!container)
			return [];
		return Array.prototype.slice.call(container.querySelectorAll('input.item-select'));
	}
	function _countSelected(category){
		return _getCheckboxes(category).filter(function(checkbox){ return checkbox.checked; }).length;
	}
	function getSelectedItems(category){
		var pouch=(typeof SavegameEditor!=='undefined' && SavegameEditor.pouches)? SavegameEditor.pouches[category] : null;
		if(!pouch)
			return [];
		return pouch.items.filter(function(item){ return item._htmlCheckbox && item._htmlCheckbox.checked; });
	}
	/* 勾选物品中是否还存在「数量未到上限、可被最大化」的项。
	   与 maximizeSelected 的可最大化判定保持一致（重要物品仅 KEY_COUNTABLE 可计数）；
	   全部已达上限（或选中的都是不可计数唯一物品）时返回 false，
	   用于把「一键最大化数值」按钮置灰禁用。 */
	function _selectedHasMaximizable(category){
		var container=_getContainer(category);
		if(!container)
			return false;
		var hasMaximizable=false;
		Array.prototype.forEach.call(container.querySelectorAll('.row-item'), function(row){
			if(hasMaximizable)
				return;
			var checkbox=row.querySelector('input.item-select');
			if(!checkbox || !checkbox.checked)
				return;
			var quantityInput=row.querySelector('.row-item-right input');
			var item=quantityInput? quantityInput.item : null;
			if(!item || typeof quantityInput.maxValue!=='number')
				return;
			if(category==='key' && (typeof Item==='undefined' || Item.KEY_COUNTABLE.indexOf(item.id)===-1))
				return;
			if(item.quantity!==quantityInput.maxValue)
				hasMaximizable=true;
		});
		return hasMaximizable;
	}

	/* 在分类列表上方生成「全选」和属性名称说明 */
	function _buildTools(category, firstRow){
		var container=_getContainer(category);
		if(!container || !container.parentElement)
			return;
		if(container.parentElement.querySelector('.category-tools[data-category="'+category+'"]'))
			return;

		var tools=document.createElement('div');
		tools.className='category-tools';
		tools.setAttribute('data-category', category);

		var label=document.createElement('label');
		var selectAll=document.createElement('input');
		selectAll.type='checkbox';
		selectAll.className='item-select-all';
		selectAll.addEventListener('change', function(){
			TOTK_Batch.selectAll(category, selectAll.checked);
		}, false);
		label.appendChild(selectAll);
		var labelText=document.createElement('span');
		labelText.setAttribute('data-translate', 'Select all');
		labelText.innerText=_('Select all');
		label.appendChild(labelText);
		tools.appendChild(label);

		var legend=document.createElement('span');
		legend.className='row-legend';
		if(firstRow){
			var rightBox=firstRow.querySelector('.row-item-right');
			var lastColumn=rightBox? rightBox.firstElementChild : null;
			var labels=[];
			if(lastColumn){
				Array.prototype.forEach.call(lastColumn.children, function(input){
					if(input.title)
						labels.push(input.title);
				});
			}
			legend.innerText=labels.join(' / ');
		}
		tools.appendChild(legend);

		container.parentElement.insertBefore(tools, container);
	}

	/* 料理页专用单行工具条：全选 / 增加料理 / 补齐顶级料理 / 最大数量 /
	   批量改心数 / 批量改料理效果 / 一键强化 / 删除，顺序与文案按需求固定 */
	function _buildFoodBatchBar(container){
		var toolbar=container.nextElementSibling;
		if(!toolbar || toolbar.nodeType!==1 || toolbar.className.indexOf('text-center')===-1)
			return;

		var bar=document.createElement('span');
		bar.className='category-batch-bar food-action-bar';
		bar.setAttribute('data-category','food');

		/* 1. 全选 / 取消全选 */
		var buttonSelectAll=document.createElement('button');
		buttonSelectAll.type='button';
		buttonSelectAll.className='btn batch-select-all';
		buttonSelectAll.setAttribute('data-category','food');
		buttonSelectAll.setAttribute('data-translate','Select all');
		buttonSelectAll.innerText=_('Select all');
		buttonSelectAll.style.display='none';
		buttonSelectAll.addEventListener('click', function(){
			var itemCount=_getCheckboxes('food').length;
			var count=_countSelected('food');
			TOTK_Batch.selectAll('food', !(itemCount>0 && count===itemCount));
		}, false);
		bar.appendChild(buttonSelectAll);

		/* 2. 增加料理 */
		var buttonAdd=document.createElement('button');
		buttonAdd.type='button';
		buttonAdd.className='btn btn-manual-add food-add';
		buttonAdd.setAttribute('data-translate','Add food');
		buttonAdd.innerText=_('Add food');
		buttonAdd.addEventListener('click', function(){ SavegameEditor.addItem('food'); }, false);
		bar.appendChild(buttonAdd);

		/* 3. 补齐顶级料理 */
		var buttonTop=document.createElement('button');
		buttonTop.type='button';
		buttonTop.className='btn btn-add-all food-add-top';
		buttonTop.setAttribute('data-translate','Add all top dishes');
		buttonTop.innerText=_('Add all top dishes');
		buttonTop.addEventListener('click', function(){ TOTK_Batch.addAllTopFoods(); }, false);
		bar.appendChild(buttonTop);

		/* 4. 最大数量 */
		var buttonMaximize=document.createElement('button');
		buttonMaximize.type='button';
		buttonMaximize.className='btn batch-maximize food-maximize';
		buttonMaximize.setAttribute('data-translate','Max quantity');
		buttonMaximize.innerText=_('Max quantity');
		buttonMaximize.disabled=true;
		buttonMaximize.addEventListener('click', function(){ TOTK_Batch.maximizeSelected('food'); }, false);
		bar.appendChild(buttonMaximize);

		/* 5. 批量改心数（整心下拉，值为四分之一心字段值） */
		bar.appendChild(_createBatchSelect(
			'food', 'hearts',
			'Set heart recovery on selected dishes (1-40 hearts)',
			_getHeartsSource()
		));

		/* 6. 批量改料理效果 */
		bar.appendChild(_createBatchSelect(
			'food', 'foodEffect',
			'Set effect type on selected dishes',
			Item.FOOD_EFFECTS
		));

		/* 7. 一键强化 */
		var buttonEnhance=document.createElement('button');
		buttonEnhance.type='button';
		buttonEnhance.className='btn food-enhance';
		buttonEnhance.setAttribute('data-translate','Enhance all dishes');
		buttonEnhance.innerText=_('Enhance all dishes');
		buttonEnhance.addEventListener('click', function(){ TOTK_Batch.enhanceAllFood(); }, false);
		bar.appendChild(buttonEnhance);

		/* 8. 删除 */
		var buttonDelete=document.createElement('button');
		buttonDelete.type='button';
		buttonDelete.className='btn btn-danger batch-delete food-delete';
		buttonDelete.setAttribute('data-translate','Delete');
		buttonDelete.innerText=_('Delete');
		buttonDelete.disabled=true;
		buttonDelete.addEventListener('click', function(){ TOTK_Batch.deleteSelected('food'); }, false);
		bar.appendChild(buttonDelete);

		toolbar.appendChild(bar);
	}

	/* 在分类列表下方生成批量操作条 */
	function _buildBatchBar(category){
		var container=_getContainer(category);
		if(!container || !container.parentElement)
			return;
		if(container.parentElement.querySelector('.category-batch-bar[data-category="'+category+'"]'))
			return;

		/* 料理页使用固定顺序的专用单行工具条 */
		if(category==='food'){
			_buildFoodBatchBar(container);
			return;
		}

		var bar=document.createElement('span');
		bar.className='category-batch-bar';
		bar.setAttribute('data-category', category);

		/* 武器/弓/盾：批量特性下拉 */
		if(category==='weapons' || category==='bows' || category==='shields'){
			bar.appendChild(_createBatchSelect(
				category, 'modifier',
				'Apply modifier to selected items',
				Equipment.OPTIONS_MODIFIERS[category]
			));
		}
		/* 武器/盾：批量余料（融合材料）下拉，弓没有余料建造 */
		if(category==='weapons' || category==='shields'){
			bar.appendChild(_createBatchSelect(
				category, 'fuse',
				'Apply fusion material to selected items',
				Equipment.FUSABLE_ITEMS
			));
		}
		/* 防具：批量染色下拉（不可染的防具在应用时自动跳过） */
		if(category==='armors'){
			bar.appendChild(_createBatchSelect(
				category, 'dye',
				'Apply dye color to selected armors',
				Armor.OPTIONS_DYE_COLORS
			));
		}
		/* 料理：批量恢复心数（1-40 心）与批量效果下拉 */
		if(category==='food'){
			bar.appendChild(_createBatchSelect(
				category, 'hearts',
				'Set heart recovery on selected dishes (1-40 hearts)',
				_getHeartsSource()
			));
			bar.appendChild(_createBatchSelect(
				category, 'foodEffect',
				'Set effect type on selected dishes',
				Item.FOOD_EFFECTS
			));
		}

		/* 全选按钮：放在「增加物品」按钮前面，列表有内容时才显示 */
		if(!document.querySelector('.batch-select-all[data-category="'+category+'"]')){
			var buttonSelectAll=document.createElement('button');
			buttonSelectAll.className='btn batch-select-all';
			buttonSelectAll.setAttribute('data-category', category);
			buttonSelectAll.setAttribute('data-translate', 'Select all');
			buttonSelectAll.innerText=_('Select all');
			buttonSelectAll.style.display='none';
			buttonSelectAll.addEventListener('click', function(){
				var itemCount=_getCheckboxes(category).length;
				var count=_countSelected(category);
				TOTK_Batch.selectAll(category, !(itemCount>0 && count===itemCount));
			}, false);

			var addToolbar=container.nextElementSibling;
			if(addToolbar && addToolbar.className.indexOf('text-center')!==-1)
				addToolbar.insertBefore(buttonSelectAll, addToolbar.firstChild);
			else
				bar.appendChild(buttonSelectAll);
		}

		if(_hasQuantity(category)){
			var buttonMaximize=document.createElement('button');
			buttonMaximize.className='btn batch-maximize';
			buttonMaximize.setAttribute('data-translate', 'Maximize values');
			buttonMaximize.innerText=_('Maximize values');
			buttonMaximize.addEventListener('click', function(){ TOTK_Batch.maximizeSelected(category); }, false);
			bar.appendChild(buttonMaximize);
		}

		var buttonDelete=document.createElement('button');
		buttonDelete.className='btn btn-danger batch-delete';
		buttonDelete.setAttribute('data-translate', 'Delete selected');
		buttonDelete.innerText=_('Delete selected');
		buttonDelete.addEventListener('click', function(){ TOTK_Batch.deleteSelected(category); }, false);
		bar.appendChild(buttonDelete);

		/* 放进列表下方与「增加物品」同一行的按钮区 */
		var toolbar=container.nextElementSibling;
		if(toolbar && toolbar.className.indexOf('text-center')!==-1){
			toolbar.appendChild(bar);
		}else{
			bar.className+=' standalone';
			container.parentElement.insertBefore(bar, container.nextElementSibling);
		}
	}

	function _setFiniteAddButton(button, complete){
		if(!button)
			return;
		button.disabled=!!complete;
		button.title=complete? _('All items already added') : '';
	}
	function _ownsEveryId(pouch, ids){
		if(!pouch)
			return false;
		var owned={};
		pouch.items.forEach(function(item){ owned[item.id]=true; });
		return ids.every(function(id){ return !!owned[id]; });
	}
	/* 普通“添加物品”按钮使用各分类实际可手动添加的目录 */
	function _refreshManualAddButton(catId){
		var selectors={
			weapons:'#tab-weapons .btn-manual-add',
			bows:'#tab-bows .btn-manual-add',
			shields:'#tab-shields .btn-manual-add',
			armors:'#tab-armors .btn-manual-add',
			materials:'#tab-materials .btn-manual-add',
			food:'.food-add',
			devices:'#tab-devices .btn-manual-add',
			key:'#tab-key .btn-manual-add'
		};
		var selector=selectors[catId];
		var button=selector? document.querySelector(selector) : null;
		var pouch=SavegameEditor.pouches[catId];
		if(!button || !pouch)
			return;
		var complete=false;
		if(catId==='armors'){
			/* 手动“添加防具”按系列判断：每个系列已有任意等级即视为该系列已拥有 */
			var ownedBases={};
			pouch.items.forEach(function(item){
				var info=Armor.INFO[item.id];
				if(info)
					ownedBases[info.base]=true;
			});
			complete=_getArmorTopIds().every(function(id){
				return !!ownedBases[Armor.INFO[id].base];
			});
		}else if(catId==='materials'){
			complete=_ownsEveryId(pouch,_getMaterialWhitelist());
		}else if(catId==='devices'){
			complete=_ownsEveryId(pouch,_getDeviceWhitelist());
		}else{
			var catalog=SavegameEditor.getAvailableItems(catId) || [];
			complete=catalog.length>0 && _ownsEveryId(pouch,catalog);
		}
		_setFiniteAddButton(button,complete);
	}
	/* 有限清单的添加按钮在全部拥有后灰显禁用；删除物品后随 updateBar 自动恢复 */
	function _refreshFiniteAddButtons(catId){
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches)
			return;
		if(['weapons','bows','shields','armors','materials','food','devices','key','arrows','horses'].indexOf(catId)===-1)
			return;
		if(catId!=='arrows' && catId!=='horses')
			_refreshManualAddButton(catId);
		if(catId==='armors' && SavegameEditor.pouches.armors){
			var ownedBases={};
			SavegameEditor.pouches.armors.items.forEach(function(item){
				var info=Armor.INFO[item.id];
				if(info)
					ownedBases[info.base]=true;
			});
			var completeArmors=_getArmorTopIds().every(function(id){
				return !!ownedBases[Armor.INFO[id].base];
			});
			_setFiniteAddButton(document.getElementById('add-all-armors-button'),completeArmors);
		}else if(catId==='materials'){
			_setFiniteAddButton(document.getElementById('add-all-materials-button'),
				_ownsEveryId(SavegameEditor.pouches.materials,_getMaterialWhitelist()));
		}else if(catId==='devices'){
			_setFiniteAddButton(document.getElementById('add-all-devices-button'),
				_ownsEveryId(SavegameEditor.pouches.devices,_getDeviceWhitelist()));
		}else if(catId==='food'){
			_setFiniteAddButton(document.querySelector('.food-add-top'),
				_ownsEveryId(SavegameEditor.pouches.food,FOOD_TOP_IDS));
		}else if(catId==='arrows'){
			_setFiniteAddButton(document.getElementById('button-add-arrows'),
				SavegameEditor.pouches.arrows && SavegameEditor.pouches.arrows.items.length>0);
		}else if(catId==='horses'){
			var horsePouch=SavegameEditor.pouches.horses;
			_setFiniteAddButton(document.getElementById('add-horse-button'),horsePouch && horsePouch.isFull());
		}
	}

	function updateBar(category){
		var categories=category? [category] : Object.keys(SavegameEditor && SavegameEditor.pouches? SavegameEditor.pouches : {});
		categories.forEach(function(catId){
			var itemCount=_getCheckboxes(catId).length;
			var count=_countSelected(catId);
			_refreshFiniteAddButtons(catId);

			/* 同步工具条空列表状态：空时 CSS 只保留手动「添加」按钮 */
			var categoryContainer=_getContainer(catId);
			var categoryToolbar=categoryContainer? categoryContainer.nextElementSibling : null;
			if(categoryToolbar && categoryToolbar.nodeType===1 && categoryToolbar.className.indexOf('text-center')!==-1)
				categoryToolbar.setAttribute('data-empty', itemCount===0? 'true':'false');

			/* 耐久度相关按钮：无物品隐藏，未勾选时禁用 */
			['restore-decay','restore-durability','default-durability','max-durability','upgrade-armor'].forEach(function(prefix){
				var button=document.getElementById(prefix+'-'+catId);
				if(!button)
					return;
				button.style.display=(itemCount===0)? 'none':'';
				button.disabled=(count===0);
			});

			var bar=document.querySelector('.category-batch-bar[data-category="'+catId+'"]');
			if(!bar)
				return;

			/* 列表为空时整条批量按钮都不显示；料理页例外：工具条内有「增加料理」，需常驻 */
			bar.style.display=(itemCount===0 && catId!=='food')? 'none':'';

			var countEl=bar.querySelector('.batch-count');
			if(countEl)
				countEl.innerText=_('Selected: %s').replace('%s', count);
			var maximizeButton=bar.querySelector('.batch-maximize');
			if(maximizeButton){
				maximizeButton.innerText=(catId==='food')? _('Max quantity') : _('Maximize values');
				maximizeButton.style.display=(itemCount===0)? 'none':'';
				/* 未勾选，或勾选物品的数量均已到各自上限时，按钮灰色不可点 */
				maximizeButton.disabled=(count===0 || !_selectedHasMaximizable(catId));
				maximizeButton.title=maximizeButton.disabled && count>0? _('All selected quantities are already at maximum') : '';
			}
			var deleteButton=bar.querySelector('.batch-delete');
			if(deleteButton){
				/* 没有物品时不显示删除按钮；料理页按需求只显示「删除」不带计数 */
				deleteButton.style.display=(itemCount===0)? 'none':'';
				deleteButton.innerText=(catId==='food')? _('Delete') : _('Delete selected')+(count>0? ' ('+count+')':'');
				deleteButton.disabled=(count===0);
			}

			/* 批量下拉：未勾选任何物品时禁用 */
			Array.prototype.forEach.call(bar.querySelectorAll('select.batch-select'), function(select){
				select.disabled=(count===0);
			});

			/* 全选按钮：列表为空隐藏，全部勾选时显示「取消全选」 */
			var selectAllButton=document.querySelector('.batch-select-all[data-category="'+catId+'"]');
			if(selectAllButton){
				selectAllButton.style.display=(itemCount===0)? 'none':'';
				selectAllButton.disabled=(itemCount===0);
				selectAllButton.innerText=(itemCount>0 && count===itemCount)? _('Deselect all') : _('Select all');
			}

			/* 全选框与行内勾选保持同步：列表为空或未全选时取消勾选 */
			var tools=document.querySelector('.category-tools[data-category="'+catId+'"]');
			var selectAllCheckbox=tools? tools.querySelector('input.item-select-all') : null;
			if(selectAllCheckbox)
				selectAllCheckbox.checked=(itemCount>0 && count===itemCount);

			/* 列表为空时不显示「全选」栏 */
			if(tools)
				tools.style.display=(itemCount===0)? 'none':'';
		});
	}
	function attach(category, firstRow){
		_buildTools(category, firstRow);
		_buildBatchBar(category);
		updateBar(category);
	}
	function selectAll(category, checked){
		_getCheckboxes(category).forEach(function(checkbox){ checkbox.checked=checked; });
		updateBar(category);
	}
	function clearAll(category){
		selectAll(category, false);
	}
	function maximizeSelected(category){
		var container=_getContainer(category);
		if(!container)
			return;

		var count=0;
		Array.prototype.forEach.call(container.querySelectorAll('.row-item'), function(row){
			var checkbox=row.querySelector('input.item-select');
			if(!checkbox || !checkbox.checked)
				return;
			var quantityInput=row.querySelector('.row-item-right input');
			var item=quantityInput? quantityInput.item : null;
			if(!item || typeof quantityInput.maxValue!=='number')
				return;

			/* 重要物品只有可计数物品能改数量（普尔亚平板、四英杰技能等唯一物品保持原值） */
			if(category==='key' && (typeof Item==='undefined' || Item.KEY_COUNTABLE.indexOf(item.id)===-1))
				return;

			/* 已经是最大值的不计入修改数量 */
			if(item.quantity===quantityInput.maxValue)
				return;

			item.quantity=quantityInput.maxValue;
			Pouch.updateItemRow(item);
			count++;
		});

		updateBar(category);
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(_('Items maximized: %s').replace('%s', count), 'maximize');
	}
	function deleteSelected(category){
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches)
			return;

		var pouch=SavegameEditor.pouches[category];
		if(!pouch)
			return;

		var selected=pouch.items.filter(function(item){
			return item._htmlCheckbox && item._htmlCheckbox.checked;
		});
		if(!selected.length)
			return;

		/* 与旷野之息一致：删除前弹窗确认（按钮文案跟随当前语言） */
		if(typeof UI==='undefined' || !UI.confirm){
			_deleteItems(category, pouch, selected);
			return;
		}
		UI.confirm(_('Delete the selected %s item(s)?').replace('%s', selected.length), function(){
			_deleteItems(category, pouch, selected);
		});
	}
	function _deleteItems(category, pouch, selected){
		var total=0;
		var cascadeTack=[];
		selected.slice().forEach(function(item){
			var remainingBefore=pouch.items.length;
			var res=SavegameEditor._removeItem(category, item);
			if(pouch.items.length<remainingBefore)
				total++;
			if(res && res.cascadeTack && res.cascadeTack.length)
				res.cascadeTack.forEach(function(id){
					if(cascadeTack.indexOf(id)===-1) cascadeTack.push(id);
				});
		});

		updateBar(category);
		if(total>0 && typeof UI!=='undefined' && UI.toast)
			UI.toast(_('Items deleted: %s').replace('%s', total), 'delete');
		/* 删马连带清理的鞍/韁单独提示，让用户知道关键物品袋也被联动删除 */
		if(cascadeTack.length && typeof UI!=='undefined' && UI.toast){
			var names=cascadeTack.map(function(id){ return _(id); }).join('、');
			UI.toast(_('Unused horse tack removed with horses: %s').replace('%s', names), 'delete');
		}
	}

	function refreshLabels(){
		refreshBatchSelectLabels();

		Array.prototype.forEach.call(document.querySelectorAll('.category-tools label span'), function(span){
			span.innerText=_('Select all');
		});

		/* 装备行的输入框说明按当前语言重新生成 */
		Array.prototype.forEach.call(document.querySelectorAll('.row-item-help'), function(help){
			if(help.item && typeof Equipment!=='undefined' && Equipment.buildHelpText)
				help.innerText=Equipment.buildHelpText(help.item);
		});

		/* 属性名称说明按当前语言重新生成 */
		Array.prototype.forEach.call(document.querySelectorAll('.category-tools'), function(tools){
			var container=_getContainer(tools.getAttribute('data-category'));
			var row=container? container.querySelector('.row-item') : null;
			var legend=tools.querySelector('.row-legend');
			if(!row || !legend)
				return;
			var rightBox=row.querySelector('.row-item-right');
			var lastColumn=rightBox? rightBox.firstElementChild : null;
			var labels=[];
			if(lastColumn){
				Array.prototype.forEach.call(lastColumn.children, function(input){
					if(input.title)
						labels.push(_(input.title));
				});
			}
			legend.innerText=labels.join(' / ');
		});
		Object.keys(SavegameEditor && SavegameEditor.pouches? SavegameEditor.pouches : {}).forEach(function(catId){
			updateBar(catId);
		});
	}

	/* 添加一匹白色巨马（GameRomHorse01L，horseType=13）。
	   完整字段取自已知合法存档中的同名马记录（即用户截图框选的那匹）：
	   Giant white mane + 00L 巨马鞍/缰、全白配色、300/★★/无限精力/★★★挽力。 */
	function addWhiteGiantHorse(){
		if(typeof SavegameEditor==='undefined' || !SavegameEditor.pouches || !SavegameEditor.pouches.horses){
			return false;
		}
		var pouch=SavegameEditor.pouches.horses;
		if(pouch.isFull()){
			if(typeof UI!=='undefined' && UI.toast)
				UI.toast(_('Horse stable is full (%s horses max)').replace('%s', pouch.maxSize), 'horse-full');
			return false;
		}

		var data={
			id:'GameRomHorse01L',
			name:'Zelda',
			mane:hash('Horse_Link_Mane_01L'),
			saddles:hash('GameRomHorseSaddle_00L'),
			reins:hash('GameRomHorseReins_00L'),
			bond:0.67,
			bondChecked:false,
			statsStrength:300,
			statsSpeed:1,
			statsStamina:0,
			statsPull:2,
			horseType:13,
			colorType:0,
			footType:0,
			amiiboUidHash:'0',
			roomId:-1,
			iconPattern:'00',
			iconEyeColor:'Black',
			iconPrimaryColorRed:255,
			iconPrimaryColorGreen:255,
			iconPrimaryColorBlue:255,
			iconSecondaryColorRed:255,
			iconSecondaryColorGreen:255,
			iconSecondaryColorBlue:255,
			iconNoseColorRed:255,
			iconNoseColorGreen:255,
			iconNoseColorBlue:255,
			iconHairPrimaryColorRed:255,
			iconHairPrimaryColorGreen:255,
			iconHairPrimaryColorBlue:255,
			iconHairSecondaryColorRed:255,
			iconHairSecondaryColorGreen:255,
			iconHairSecondaryColorBlue:255
		};

		var horse=pouch.add(data);
		if(!horse)
			return false;

		var container=_getContainer('horses');
		var row=Pouch.updateItemRow(horse);
		if(container)
			container.appendChild(row);

		/* 巨马专属鞍/缰：写拥有旗标并自动补入关键物品袋 */
		try{ Horse.syncTackToKeyPouch(horse, {silent:true}); }catch(e){}

		updateBar('horses');
		try{ Pouch.scrollToItem(horse); }catch(e){}
		if(typeof UI!=='undefined' && UI.toast)
			UI.toast(_('White giant horse added'), 'add-horse');
		return true;
	}

	return {
		attach:attach,
		buildBar:_buildBatchBar,
		refreshLabels:refreshLabels,
		updateBar:updateBar,
		addWhiteGiantHorse:addWhiteGiantHorse,
		maximizeSelected:maximizeSelected,
		selectAll:selectAll,
		clearAll:clearAll,
		deleteSelected:deleteSelected,
		getSelectedItems:getSelectedItems,
		addAllArmors:addAllArmors,
		addAllMaterials:addAllMaterials,
		addAllDevices:addAllDevices,
		addAllTopFoods:addAllTopFoods,
		enhanceAllFood:enhanceAllFood
	};
})();

/* 把每个物品容器与其正下方的按钮条包进独立 section：
   按钮条 sticky 吸底的生效范围被限制在本列表 section 内，
   避免同一页多个列表（如弓箭页的弓/箭）的吸底按钮条互相重叠。 */
function _wrapCategorySections(){
	var containers=document.querySelectorAll('div[id^="container-"]');
	Array.prototype.forEach.call(containers, function(container){
		var toolbar=container.nextElementSibling;
		if(!toolbar || toolbar.nodeType!==1)
			return;
		if(toolbar.className.indexOf('text-center')===-1)
			return;
		if(toolbar.parentElement && toolbar.parentElement.classList && toolbar.parentElement.classList.contains('category-section'))
			return;

		var section=document.createElement('section');
		section.className='category-section';
		container.parentNode.insertBefore(section, container);
		section.appendChild(container);
		section.appendChild(toolbar);
	});
}
/* 注意：本 IIFE 在上面已结束，此处只能通过 window.TOTK_Batch 公共 API 调用 */
function _initFoodBar(){
	if(window.TOTK_Batch){
		/* 料理页工具条含「增加料理」，即使列表为空也要在启动时构建 */
		TOTK_Batch.buildBar('food');
		TOTK_Batch.updateBar('food');
	}
}
if(document.readyState==='loading')
	document.addEventListener('DOMContentLoaded', function(){
		_wrapCategorySections();
		_initFoodBar();
	}, false);
else{
	_wrapCategorySections();
	_initFoodBar();
}

document.addEventListener('change', function(evt){
	if(evt.target && evt.target.id==='select-language'){
		setTimeout(function(){
			if(window.TOTK_Batch)
				TOTK_Batch.refreshLabels();
		}, 800);
	}
}, false);

/* 语言包异步加载完成后会广播 locale-applied：重建下拉选项等动态文案 */
document.addEventListener('locale-applied', function(){
	if(window.TOTK_Batch){
		try{ TOTK_Batch.refreshLabels(); }catch(e){}
	}
}, false);
