/*
	The legend of Zelda: Breath of the wild v20260821
	by Marc Robledo 2017-2026
*/
var currentEditingItem=0;

/* 重要物品中可叠加、可修改数量的物品（其余如希卡之石、神兽之力、马具等为唯一物品） */
var BOTW_STACKABLE_KEY_ITEMS=['Obj_KorokNuts', 'Obj_DungeonClearSeal', 'KeySmall'];
var BOTW_ARROW_TYPES=['NormalArrow','FireArrow','IceArrow','ElectricArrow','BombArrow_A','AncientArrow'];

/* 英雄技能：原版与加强版互为一组，整组只能存在一项 */
var BOTW_CHAMPION_SKILLS=[
	{normal:'Obj_HeroSoul_Zora', plus:'Obj_DLC_HeroSoul_Zora'},
	{normal:'Obj_HeroSoul_Gerudo', plus:'Obj_DLC_HeroSoul_Gerudo'},
	{normal:'Obj_HeroSoul_Goron', plus:'Obj_DLC_HeroSoul_Goron'},
	{normal:'Obj_HeroSoul_Rito', plus:'Obj_DLC_HeroSoul_Rito'}
];

SavegameEditor={
	Name:'The legend of Zelda: Breath of the wild',
	Filename:'game_data.sav',
	Version:20250718,

	/* Constants */
	Constants:{
		MAX_ITEMS:420,
		STRING_SIZE:0x20,
		STRING64_SIZE:0x80,

		//missing versions: 1.1.1, 1.1.2 and 1.4.1
		VERSION:				['v1.0', 'v1.1', 'v1.2', 'v1.3', 'v1.3.1', 'Kiosk', 'v1.3.3','v1.3.4', 'v1.4',  'v1.5',  'v1.5*',  'v1.6',  'v1.6*', 'v1.6**','v1.6***','v1.8/v1.9'],
		FILESIZE:				[896976, 897160, 897112, 907824, 907824,  916576,  1020648, 1020648,   1027208, 1027208, 1027248, 1027216, 1027216, 1027216, 1027216, 1027248],
		HEADER:					[0x24e2, 0x24ee, 0x2588, 0x29c0, 0x2a46,  0x2f8e,  0x3ef8,  0x3ef9,    0x471a,  0x471b, 0x471b ,  0x471e, 0x0f423d, 0x0f423e,0x0f423f, 0x4730],

		ICON_TYPES:{SWORD: 27, BOW:28, SHIELD:29, POT:30, STAR:31, CHEST:32,SKULL:33,LEAF:34,TOWER:35}
	},

	/* Hashes */
	Hashes:[
		0x0bee9e46, 'MAP',
		0x0cbf052a, 'FLAGS_BOW',
		0x1e3fd294, 'FLAGSV_BOW',
		0x23149bf8, 'RUPEES',
		0x2906f327, 'MAX_HEARTS',
		0x333aa6e5, 'HORSE_SADDLES',
		0x3adff047, 'MAX_STAMINA',
		0x441b7231, 'DEFEATED_MOLDUGA_COUNTER',
		0x54679940, 'DEFEATED_HINOX_COUNTER',
		0x57ee221d, 'FLAGS_WEAPON',
		0x5f283289, 'ITEMS',
		0x6150c6be, 'HORSE_REINS',
		0x698266be, 'DEFEATED_TALUS_COUNTER',
		0x69f17e8a, 'FLAGSV_SHIELD',
		0x6a09fc59, 'ITEMS_QUANTITY',
		0x73c29681, 'PLAYTIME',
		0x7b74e117, 'HORSE_NAMES',
		0x8a94e07a, 'KOROK_SEED_COUNTER',
		0x9383490e, 'MapApp_MapIconNo',
		0x97f925c3, 'RELIC_GERUDO',
		0x982ba201, 'HORSE_POSITION',
		0x9c6cfd3f, 'HORSE_MANES',
		0xa40ba103, 'PLAYER_POSITION',
		0xa6d926bc, 'FLAGSV_WEAPON',
		0xc247b696, 'HORSE_TYPES',
		0xc5238d2b, 'FLAGS_SHIELD',
		0xc9328299, 'MOTORCYCLE', /* IsGet_Obj_Motorcycle */
		0xce7afed3, 'MONS',
		0xd913b769, 'MAPTYPE',
		0xe1a0ca54, 'HORSE_BONDS', /* max=0x3f80 */
		0xea9def3f, 'MapApp_MapIconPos',
		0xf1cf4807, 'RELIC_GORON',
		0xfda0cde4, 'RELIC_RITO'
	],


	/* private functions */
	_toHexInt:function(i){var s=i.toString(16);while(s.length<8)s='0'+s;return '0x'+s},
	_writeBoolean:function(offset,val,arrayIndex){if(arrayIndex)tempFile.writeU32(offset+8*arrayIndex,val?1:0);else tempFile.writeU32(offset,val?1:0)},
	_writeValue:function(offset,val,arrayIndex){if(arrayIndex)tempFile.writeU32(offset+8*arrayIndex,val);else tempFile.writeU32(offset,val)},
	_writeFloat32:function(offset,val,arrayIndex){if(arrayIndex)tempFile.writeF32(offset+8*arrayIndex,val);else tempFile.writeF32(offset,val)},
	_writeString:function(offset,str,len){
		len=len || 8;
		var bytes=new TextEncoder().encode(str);
		var byteLength=Math.min(bytes.length, len*4-1); // leave room for the null terminator
		// Do not split a UTF-8 character when truncating to the field size.
		while(byteLength>0 && byteLength<bytes.length && (bytes[byteLength]&0xc0)===0x80)
			byteLength--;
		for(var i=0; i<len; i++){
			tempFile.writeBytes(offset,[0,0,0,0]);
			for(var j=0; j<4 && i*4+j<byteLength; j++){
				tempFile.writeU8(offset+j, bytes[i*4+j]);
			}
			offset+=8;
		}
	},
	_writeString64:function(offset,str,arrayIndex){if(typeof arrayIndex==='number')offset+=this.Constants.STRING64_SIZE*arrayIndex;this._writeString(offset,str, 16);},
	_writeString256:function(offset,str){this._writeString(offset,str, 64);},

	_hashIndexFile:null,
	_hashOffsetMap:null,
	_buildHashIndex:function(){
		var map=Object.create(null);
		var u8=tempFile._u8array;
		var littleEndian=tempFile.littleEndian;
		for(var i=0x0c; i+8<=tempFile.fileSize; i+=8){
			var h=tempFile.readU32(i);
			if(!(h in map))
				map[h]=i;
		}
		this._hashOffsetMap=map;
		this._hashIndexFile=tempFile;
	},
	_searchHash:function(hash){
		if(!this._hashOffsetMap || this._hashIndexFile!==tempFile)
			this._buildHashIndex();
		var offset=this._hashOffsetMap[hash];
		return typeof offset==='number'? offset : false;
	},
	_readFromHash:function(hash){
		var offset=this._searchHash(hash);
		if(typeof offset === 'number')
			return tempFile.readU32(offset+4);
		return false;
	},
	_writeValueAtHash:function(hash,val){
		var offset=this._searchHash(hash);
		if(typeof offset==='number')
			this._writeValue(offset+4,val);
	},

	_getOffsets:function(){
		this.Offsets={};
		this.Headers={};
		if(!this._hashOffsetMap || this._hashIndexFile!==tempFile)
			this._buildHashIndex();
		for(var i=0; i<this.Hashes.length; i+=2){
			var j=this._hashOffsetMap[this.Hashes[i]];
			if(typeof j==='number'){
				this.Offsets[this.Hashes[i+1]]=j+4;
				this.Headers[this.Hashes[i+1]]=this.Hashes[i];
			}
		}
		/* 主编辑器与保存流程无条件依赖的哈希，缺失时显式拒绝存档，避免后续 undefined 偏移损坏文件 */
		var requiredOffsets=[
			'RUPEES','MONS','MAX_HEARTS','MAX_STAMINA',
			'RELIC_GERUDO','RELIC_GORON','RELIC_RITO',
			'KOROK_SEED_COUNTER','DEFEATED_HINOX_COUNTER','DEFEATED_TALUS_COUNTER','DEFEATED_MOLDUGA_COUNTER',
			'PLAYTIME','PLAYER_POSITION','MAP','MAPTYPE','HORSE_POSITION',
			'ITEMS','ITEMS_QUANTITY',
			'FLAGS_WEAPON','FLAGS_BOW','FLAGS_SHIELD',
			'FLAGSV_WEAPON','FLAGSV_BOW','FLAGSV_SHIELD',
			'HORSE_NAMES','HORSE_SADDLES','HORSE_REINS','HORSE_TYPES'
		];
		for(var k=0; k<requiredOffsets.length; k++){
			if(typeof this.Offsets[requiredOffsets[k]]!=='number')
				throw new Error('Required hash not found in savegame: '+requiredOffsets[k]);
		}
	},


	_getItemTranslation:function(itemId){
		for(var i=0; i<BOTW_Data.Translations.length; i++)
			if(BOTW_Data.Translations[i].items[itemId])
				return BOTW_Data.Translations[i].items[itemId];
		return itemId
	},
	_setItemNameText:function(el, itemId){
		var text=this._getItemTranslation(itemId);
		el.textContent=text;
		el.style.color=(text===itemId)? 'red' : '';
	},
	/* 数据表沿用原版把箭矢放在 bows 组中；编辑器将它们映射为独立 arrows 列表 */
	_isArrowId:function(itemId){
		return typeof itemId==='string' && itemId.indexOf('Weapon_')!==0
			&& BOTW_ARROW_TYPES.indexOf(itemId)!==-1;
	},
	_getItemCategory:function(itemId){
		if(this._isArrowId(itemId))
			return 'arrows';
		for(var i=0; i<BOTW_Data.Translations.length; i++)
			if(BOTW_Data.Translations[i].items[itemId])
				return BOTW_Data.Translations[i].id;
		return 'other'
	},
	/* 真正拥有耐久度和 FLAGS/FLAGSV 的装备。箭矢在数据表里归入 bows 分类，
	   但它们只有数量、没有附加属性，不能按分类名直接当作装备。 */
	_isEquipmentId:function(itemId){
		return typeof itemId==='string' && itemId.indexOf('Weapon_')===0;
	},
	_getEquipmentCategory:function(itemId){
		if(!this._isEquipmentId(itemId))
			return null;
		var cat=this._getItemCategory(itemId);
		return (cat==='weapons' || cat==='bows' || cat==='shields')? cat : null;
	},
	/* 某个装备行在其真实装备分类中的序号（忽略同页的箭矢行） */
	_getEquipmentPosition:function(cat,rowEl){
		var container=document.getElementById('container-'+cat);
		if(!container || !rowEl)
			return -1;
		var position=0;
		var rows=container.querySelectorAll('.row-items');
		for(var r=0; r<rows.length; r++){
			if(rows[r]===rowEl)
				return position;
			var nameEl=rows[r].querySelector('.item-name');
			if(!nameEl)
				continue;
			var rowItemIndex=parseInt(nameEl.id.replace('item-name',''),10);
			if(this._getEquipmentCategory(this._loadItemName(rowItemIndex))===cat)
				position++;
		}
		return -1;
	},

	_readString:function(offset, len){
		len=len || 8;
		var bytes=new Uint8Array(len*4);
		for(var j=0; j<len; j++){
			for(var k=0; k<4; k++)
				bytes[j*4+k]=tempFile.readU8(offset+k);
			offset+=8;
		}
		// Decode after joining the payloads: a UTF-8 character can span two records.
		var end=bytes.indexOf(0);
		return new TextDecoder('utf-8').decode(end===-1? bytes : bytes.subarray(0,end));
	},
	_readString64:function(offset,arrayIndex){
		if(typeof arrayIndex==='number')
			offset+=this.Constants.STRING64_SIZE*arrayIndex;
		return this._readString(offset, 16);
	},
	_readString256:function(offset,){
		return this._readString(offset, 64);
	},

	_loadItemName:function(i){
		return this._readString64(this.Offsets.ITEMS+i*0x80);
	},
	_writeItemName:function(i,newItemNameId){
		this._writeString64(this.Offsets.ITEMS, newItemNameId, i);
	},
	_getItemMaximumQuantity:function(itemId){
		var cat=this._getItemCategory(itemId);
		if(cat==='arrows' || itemId.endsWith('Arrow') || itemId.endsWith('Arrow_A') || cat==='materials' || cat==='food'){
			return 999;
		}else if(cat==='weapons' || cat==='bows' || cat==='shields'){
			return 6553500;
		}else if(itemId==='Obj_DungeonClearSeal'){
			return 120
		}else if(itemId==='Obj_KorokNuts'){
			return 900
		}else{
			return 0xffffffff;
		}
	},
	_getItemQuantityOffset:function(i){
		return this.Offsets.ITEMS_QUANTITY+i*0x08;
	},
	_getItemRow:function(i){
		return this._getItemRowElement(i);
	},
	_createItemRow:function(i,itemCat,isNewItem){
		var itemNameId=this._loadItemName(i);
		var isEquipment=!!this._getEquipmentCategory(itemNameId);
		var itemVal;
		if(isNewItem){
				/* 新增装备默认官方耐久度；箭矢默认最大 999；其余物品默认数量 1 */
				itemVal=isEquipment? this._getDefaultDurability(itemNameId)
					: (itemCat==='arrows'? this._getItemMaximumQuantity(itemNameId) : 1);
		}else{
			itemVal=tempFile.readU32(this._getItemQuantityOffset(i));
		}

		var img=new Image();
		img.id='icon'+i;
		img.src=BOTW_Icons.getBlankIcon();

		/*img.addEventListener('error', function(){
			img.src=BOTW_Icons.getBlankIcon();
		}, false);*/

		/* 列表连续序号列（实际序号由 CSS 计数器按显示顺序生成），悬停可见存档槽位号。
		   注意：这里不要自带 columns class，row() 会按尺寸参数再包一层 columns 列 */
		var indexCell=document.createElement('div');
		indexCell.className='row-index-cell';
		indexCell.title=_('存档槽位 #')+i;
		var indexNumber=document.createElement('span');
		indexNumber.className='row-index';
		indexCell.appendChild(indexNumber);

		var span=document.createElement('span');
		span.className='item-name clickable';
		span.id='item-name'+i;
		this._setItemNameText(span, itemNameId);
		span.addEventListener('click', function(){
			SavegameEditor.editItem(i);
		}, false);


		var input;
		if(itemCat && itemCat==='clothes'){
			input=select('item'+i, BOTW_Data.DYE_COLORS, function(){
				BOTW_Icons.setIcon(img, SavegameEditor._loadItemName(i), parseInt(this.value));
			});
			input.value=itemVal;

			BOTW_Icons.setIcon(img, itemNameId, itemVal);
		}else{
			input=inputNumber('item'+i, 0, this._getItemMaximumQuantity(itemNameId), itemVal);
			BOTW_Icons.setIcon(img, itemNameId);
		}

		var actions=document.createElement('div');
		actions.className='row-actions';
		var actionsHtml='<button type="button" class="row-actions-toggle" title="'+escapeHtml(_('管理'))+'" onclick="SavegameEditor.toggleRowMenu(event,'+i+')">&#8942;</button>'
			+'<div class="row-actions-menu" id="row-actions-menu'+i+'">';
		if(isEquipment){
			actionsHtml+='<button type="button" onclick="SavegameEditor.restoreItemDurability('+i+')">'+escapeHtml(_('修复耐久度'))+'</button>'
				+'<button type="button" onclick="SavegameEditor.setInfiniteDurability('+i+')">'+escapeHtml(_('无限耐久度'))+'</button>'
				+'<button type="button" onclick="SavegameEditor.duplicateItem('+i+')">'+escapeHtml(_('复制'))+'</button>';
		}
		actionsHtml+='<button type="button" onclick="SavegameEditor.deleteItem('+i+')">'+escapeHtml(_('删除'))+'</button>'
			+'</div>';
		actions.innerHTML=actionsHtml;

		var selectCell=document.createElement('div');
		selectCell.className='row-select-cell';
		selectCell.innerHTML='<input type="checkbox" class="row-select" onclick="SavegameEditor.onRowSelectChange(\''+String(itemCat).replace(/[^a-z]/gi, '')+'\')">';

		/* 右侧输入区：2x2 四格（附加属性 / 数值 / 耐久度） */
		var inputsBlock=document.createElement('div');
		inputsBlock.className='row-inputs';

		var modifierCell=document.createElement('div');
		modifierCell.className='row-inputs-cell row-modifier';
		var valueCell=document.createElement('div');
		valueCell.className='row-inputs-cell row-value';
		var primaryCell=document.createElement('div');
		primaryCell.className='row-inputs-cell row-primary';
		primaryCell.appendChild(input);

		if(isEquipment){
			inputsBlock.appendChild(modifierCell);
			inputsBlock.appendChild(valueCell);
		}else{
			primaryCell.className+=' span-2';
		}
		inputsBlock.appendChild(primaryCell);

		var r=row([1,1,1,5,4],
			indexCell,
			selectCell,
			img,
			span,
			inputsBlock
		);
		r.className+=' row-items';
		/* 管理按钮放在物品图标上方 */
		r.children[2].insertBefore(actions, r.children[2].firstChild);

		/* 英雄技能：在技能名称后提供升级/降级按钮（行尚未挂载，直接传入名称列） */
		this._syncChampionSkillButton(i, itemNameId, span.parentElement);
		return r;
	},
	/* 按当前物品刷新行内英雄技能升级/降级按钮（会显示在下拉选择框后面） */
	_syncChampionSkillButton:function(i, nameId, columnEl){
		var nameEl=document.getElementById('item-name'+i);
		var column=columnEl || (nameEl && nameEl.parentElement);
		if(!column)
			return;
		var oldButton=column.querySelector('.row-upgrade-skill');
		if(oldButton)
			column.removeChild(oldButton);
		var championSkill=this._getChampionSkill(nameId);
		if(championSkill)
			column.appendChild(this._createChampionSkillButton(i, nameId===championSkill.plus));
	},

	/* 物品下拉列表中同一名称只保留一项（Get_/x0 等重复数据被隐藏） */
	/* 存档中可能残留同名物品的其它内部 ID，编辑时临时补一个选项以保证可以正常写回 */
	_addTemporaryItemOption:function(itemId){
		var optGroup=this.selectItem.categories[this._getItemCategory(itemId)];
		var opt=document.createElement('option');
		opt.value=itemId;
		this._setItemNameText(opt, itemId);
		opt.temporary=true;
		optGroup.appendChild(opt);
		this.selectItem.value=itemId;
	},
	_removeTemporaryItemOptions:function(){
		var options=this.selectItem.options;
		for(var i=options.length-1; i>=0; i--)
			if(options[i].temporary)
				options[i].parentElement.removeChild(options[i]);
	},

	/* 一键把当前列表（武器/弓箭/盾牌）的耐久度修复为最高值 */
	/* 装备默认耐久度（查不到时回退为最大值） */
	_getDefaultDurability:function(itemId){
		if(typeof BOTW_DEFAULT_DURABILITY!=='undefined' && BOTW_DEFAULT_DURABILITY[itemId])
			return BOTW_DEFAULT_DURABILITY[itemId];
		return 6553500;
	},
	/* 当前列表中已勾选的行 */
	_getSelectedRows:function(cat){
		var container=document.getElementById('container-'+cat);
		if(!container)
			return [];
		return Array.prototype.filter.call(container.querySelectorAll('.row-items'), function(row){
			var checkbox=row.querySelector('input.row-select');
			return checkbox && checkbox.checked;
		});
	},
	/* 修复耐久度：在已强化的基础上修复，低于默认值时补到默认值，不会把最大化后的数值降回默认 */
	/* 修复耐久度：同时修复耐久度和数值。
	   数值为默认(0)时修复到默认耐久和数值 0；数值非 0（强化/最大化状态）时两者都修复到最大值 */
	restoreDurabilityAll:function(cat){
		cat=cat || currentTab;
		if(['weapons','bows','shields'].indexOf(cat)===-1)
			return;

		var container=document.getElementById('container-'+cat);
		if(!container)
			return;

		var rows=this._getSelectedRows(cat);
		var count=0;
		for(var i=0; i<rows.length; i++){
			var nameEl=rows[i].querySelector('.item-name');
			var input=rows[i].querySelector('input[id^="number-item"]');
			if(!input || !nameEl)
				continue;

			var itemIndex=parseInt(nameEl.id.replace('item-name',''));
			if(!this._getEquipmentCategory(this._loadItemName(itemIndex)))
				continue;
			var defaultDurability=this._getDefaultDurability(this._loadItemName(itemIndex));
			var modifierValue=rows[i].querySelector('input[id^="number-modifier-"]');
			var bonus=(modifierValue && !isNaN(parseInt(modifierValue.value)))? parseInt(modifierValue.value) : 0;
			var maxDurability=(typeof input.maxValue==='number')? input.maxValue : 6553500;

			/* 只修复耐久度输入框：修复目标为该物品支持的上限（默认耐久 + 页面数值，不超过最大值），
			   不修改数值输入框 */
			var target=Math.min(defaultDurability+bonus, maxDurability);

			/* 修复不会把已有的耐久度降低 */
			var currentDurability=parseInt(input.value);
			if(isNaN(currentDurability))
				currentDurability=0;
			if(currentDurability>target)
				target=currentDurability;

			if(String(input.value)!==String(target)){
				input.value=target;
				count++;
			}
		}

		this.showToast(_('已修复 ')+count+_(' 件装备的耐久度'));
	},
	/* 恢复默认耐久度：把装备耐久度和数值改回官方初始值 */
	restoreDefaultDurabilityAll:function(cat){
		cat=cat || currentTab;
		if(['weapons','bows','shields'].indexOf(cat)===-1)
			return;

		var container=document.getElementById('container-'+cat);
		if(!container)
			return;

		var rows=this._getSelectedRows(cat);
		var count=0;
		for(var i=0; i<rows.length; i++){
			var nameEl=rows[i].querySelector('.item-name');
			var input=rows[i].querySelector('input[id^="number-item"]');
			if(!input || !nameEl)
				continue;

			var itemIndex=parseInt(nameEl.id.replace('item-name',''));
			if(!this._getEquipmentCategory(this._loadItemName(itemIndex)))
				continue;
			var defaultDurability=this._getDefaultDurability(this._loadItemName(itemIndex));
			var modifierValue=rows[i].querySelector('input[id^="number-modifier-"]');

			var changed=false;
			if(String(input.value)!==String(defaultDurability)){
				input.value=defaultDurability;
				changed=true;
			}
			if(modifierValue && String(modifierValue.value)!=='0'){
				modifierValue.value=0;
				changed=true;
			}

			if(changed)
				count++;
		}

		this.showToast(count>0 ? (_('已将 ')+count+_(' 件装备恢复为默认耐久度')) : _('所选装备已是默认耐久度'));
	},
	/* 一键把当前列表装备的耐久度和数值都设为最大值 */
	maximizeDurabilityAll:function(cat){
		cat=cat || currentTab;
		if(['weapons','bows','shields'].indexOf(cat)===-1)
			return;

		var container=document.getElementById('container-'+cat);
		if(!container)
			return;

		var rows=this._getSelectedRows(cat);
		var count=0;
		for(var i=0; i<rows.length; i++){
			var changed=false;
			var nameEl=rows[i].querySelector('.item-name');
			var itemIndex=nameEl? parseInt(nameEl.id.replace('item-name','')) : NaN;
			if(isNaN(itemIndex) || !this._getEquipmentCategory(this._loadItemName(itemIndex)))
				continue;

			var input=rows[i].querySelector('input[id^="number-item"]');
			if(input && typeof input.maxValue==='number' && String(input.value)!==String(input.maxValue)){
				input.value=input.maxValue;
				changed=true;
			}

			var modifierValue=rows[i].querySelector('input[id^="number-modifier-"]');
			if(modifierValue && typeof modifierValue.maxValue==='number' && String(modifierValue.value)!==String(modifierValue.maxValue)){
				modifierValue.value=modifierValue.maxValue;
				changed=true;
			}

			if(changed)
				count++;
		}

		this.showToast(_('已将 ')+count+_(' 件装备的耐久度和数值设为最大值'));
	},

	/* 底部按钮组的「批量修改特性」下拉：选项与每行的附加属性下拉一致，只初始化一次 */
	initBatchModifierSelect:function(){
		var sel=document.getElementById('batch-modifier-select');
		if(!sel || sel.dataset.initialized)
			return;
		var placeholder=document.createElement('option');
		placeholder.value='';
		placeholder.textContent=_('批量修改特性…（先勾选）');
		sel.appendChild(placeholder);
		BOTW_Data.MODIFIERS.forEach(function(opt){
			var o=document.createElement('option');
			o.value=opt.value;
			o.textContent=opt.name;
			sel.appendChild(o);
		});
		sel.addEventListener('change', function(){
			var value=this.value;
			if(value==='')
				return;
			SavegameEditor.applyBatchModifier(value);
			this.value='';
		}, false);
		sel.dataset.initialized='1';
	},
	/* 把选中的特性批量应用到当前页已勾选的装备行。
	   只改行内特性下拉的 value，保存时 _flushToBuffer 按 select id 统一写回
	   （特性数组序号是容器内顺序，不能用物品槽位号直接算偏移） */
	applyBatchModifier:function(modifierValue){
		var cat=currentTab;
		if(['weapons','bows','shields'].indexOf(cat)===-1)
			return;

		var rows=this._getSelectedRows(cat);
		if(!rows.length){
			this.showToast(_('请先勾选要修改的装备'));
			return;
		}

		var count=0;
		for(var r=0; r<rows.length; r++){
			var row=rows[r];
			/* 加载存档的行特性下拉挂在输入列末尾，新增物品的行挂在 .row-modifier 格内，两种位置都兼容 */
			var modifierSelect=row.querySelector('select[id^="select-modifier-"]') || row.querySelector('.row-modifier select');
			if(!modifierSelect)
				continue;
			modifierSelect.value=modifierValue;
			count++;
		}

		if(count>0)
			this.showToast(_('已批量修改 ')+count+_(' 件装备的特性'));
	},

	/* ================= 防具：一键补齐 / 批量染色 ================= */

	/* 人工剔除的废案/未使用防具 ID（英文名带 ?），不进入补齐白名单 */
	ARMOR_WHITELIST_BLACKLIST:['Armor_140_Lower'],

	/* 官方染色店不可染色的系列种子 ID；会按同名系列自动覆盖全部星级。
	   依据：Kilton 面罩/暗夜套、格鲁德首饰、英杰服/雷神头盔、
	   amiibo 套装、大师试炼/英杰之诗 DLC、Switch T 恤、打捞员套 */
	ARMOR_NON_DYEABLE_SEEDS:[
		'Armor_022_Head','Armor_045_Head','Armor_055_Head','Armor_056_Head',
		'Armor_160_Head','Armor_160_Upper','Armor_160_Lower',
		'Armor_024_Head','Armor_025_Head','Armor_026_Head','Armor_027_Head','Armor_028_Head','Armor_029_Head',
		'Armor_115_Head','Armor_116_Upper',
		'Armor_200_Head','Armor_200_Upper','Armor_200_Lower',
		'Armor_205_Head','Armor_205_Upper','Armor_205_Lower',
		'Armor_210_Head','Armor_210_Upper','Armor_210_Lower',
		'Armor_215_Head','Armor_215_Upper','Armor_215_Lower',
		'Armor_230_Head','Armor_230_Upper','Armor_230_Lower',
		'Armor_225_Head','Armor_225_Upper','Armor_225_Lower','Armor_220_Head',
		'Armor_171_Head','Armor_171_Upper','Armor_171_Lower',
		'Armor_172_Head','Armor_173_Head','Armor_176_Head',
		'Armor_174_Head','Armor_174_Upper','Armor_174_Lower',
		'Armor_177_Head','Armor_178_Head',
		'Armor_179_Head','Armor_179_Upper','Armor_179_Lower',
		'Armor_180_Head','Armor_180_Upper','Armor_180_Lower','Armor_175_Upper',
		'Armor_170_Upper','Armor_185_Head','Armor_185_Upper','Armor_185_Lower'
	],

	/* 去掉版本后缀/星级/空白，得到系列名（与 _buildArmorUpgradeMap 同口径） */
	_normalizeArmorName:function(name){
		return String(name).replace(/\(v[\d.]+\)\s*$/,'').trim().replace(/★/g,'').replace(/\s+/g,'');
	},

	/* 按系列名分组全部防具 ID，返回 {groups, idToBase} */
	_buildArmorFamilies:function(){
		var groups={};
		var idToBase={};
		var items=BOTW_Data.Translations[3].items;
		var blacklist=this.ARMOR_WHITELIST_BLACKLIST;
		Object.keys(items).forEach(function(id){
			if(blacklist.indexOf(id)!==-1)
				return;
			var clean=String(items[id]).replace(/\(v[\d.]+\)\s*$/,'').trim();
			var stars=(clean.match(/★/g) || []).length;
			var base=SavegameEditor._normalizeArmorName(clean);
			if(!groups[base])
				groups[base]=[];
			groups[base].push({id:id, stars:stars});
			idToBase[id]=base;
		});
		return {groups:groups, idToBase:idToBase};
	},

	/* 每个系列只取最高星级 ID，得到补齐白名单（107 件口径） */
	_buildArmorWhitelist:function(){
		var built=this._buildArmorFamilies();
		var families=Object.keys(built.groups).map(function(base){
			var list=built.groups[base].slice().sort(function(a,b){return a.stars-b.stars;});
			return {base:base, ids:list.map(function(x){return x.id;}), top:list[list.length-1].id};
		});
		return {families:families, idToBase:built.idToBase};
	},

	/* 不可染色防具 ID 集合：种子所在系列的全部星级 ID */
	_buildNonDyeableArmorIds:function(){
		if(this._nonDyeableCache)
			return this._nonDyeableCache;
		var built=this._buildArmorFamilies();
		var seedBases={};
		this.ARMOR_NON_DYEABLE_SEEDS.forEach(function(seed){
			var base=built.idToBase[seed];
			if(base)
				seedBases[base]=true;
		});
		var set={};
		Object.keys(built.groups).forEach(function(base){
			if(!seedBases[base])
				return;
			built.groups[base].forEach(function(entry){ set[entry.id]=true; });
		});
		this._nonDyeableCache=set;
		return set;
	},

	/* 一键补齐全部非任务流程防具：每个系列仅最高级；已拥有该系列任意等级则跳过 */
	addAllClothes:function(){
		var self=this;
		try{
			this._flushToBuffer();

			var whitelist=this._buildArmorWhitelist();
			var owned={};
			for(var oi=0; oi<this.Constants.MAX_ITEMS; oi++){
				var ownedName=this._loadItemName(oi);
				if(ownedName)
					owned[ownedName]=true;
			}

			/* 第一个空槽（物品数组按紧凑顺序存储） */
			var slot=0;
			while(slot<this.Constants.MAX_ITEMS && this._loadItemName(slot)!=='')
				slot++;

			var added=0, skippedOwned=0, skippedCap=0;
			whitelist.families.forEach(function(family){
				var exists=false;
				for(var k=0; k<family.ids.length; k++){
					if(owned[family.ids[k]]){ exists=true; break; }
				}
				if(exists){ skippedOwned++; return; }
				if(slot>=self.Constants.MAX_ITEMS){ skippedCap++; return; }

				self._writeItemName(slot, family.top);
				/* 防具槽位的 U32 即染色值，新防具默认 0=默认色 */
				tempFile.writeU32(self._getItemQuantityOffset(slot), 0);
				owned[family.top]=true;
				slot++;
				added++;
			});

			var tab=currentTab;
			this.load();
			showTab(tab);
			this.showToast(_('防具补齐完成：新增 ')+added+_(' 件；已拥有跳过 ')+skippedOwned+_(' 个系列')
				+(skippedCap>0? _('；槽位已满跳过 ')+skippedCap+_(' 个系列'):''));
		}catch(e){
			MarcDialogs.alert(_('一键补齐防具失败：')+e.message);
		}
	},

	/* 底部「批量修改颜色」下拉初始化：选项值即行内染色下拉的颜色索引 */
	initBatchColorSelect:function(){
		var sel=document.getElementById('batch-color-select');
		if(!sel || sel.dataset.initialized)
			return;
		var placeholder=document.createElement('option');
		placeholder.value='';
		placeholder.textContent=_('批量修改颜色…（先勾选）');
		sel.appendChild(placeholder);
		/* DYE_COLORS 前 16 项为颜色字符串；末项「未解锁颜色」对象不提供给批量操作 */
		for(var i=0; i<BOTW_Data.DYE_COLORS.length; i++){
			var color=BOTW_Data.DYE_COLORS[i];
			if(typeof color!=='string')
				continue;
			var o=document.createElement('option');
			o.value=i;
			o.textContent=color;
			sel.appendChild(o);
		}
		sel.addEventListener('change', function(){
			var value=this.value;
			if(value==='')
				return;
			SavegameEditor.applyBatchDye(value);
			this.value='';
		}, false);
		sel.dataset.initialized='1';
	},

	/* 把颜色批量应用到勾选防具；官方不可染色的系列自动跳过 */
	applyBatchDye:function(colorIndex){
		var rows=this._getSelectedRows('clothes');
		if(!rows.length){
			this.showToast(_('请先勾选要修改的防具'));
			return;
		}
		var nonDyeable=this._buildNonDyeableArmorIds();
		var applied=0, skipped=0;
		for(var r=0; r<rows.length; r++){
			var row=rows[r];
			var nameEl=row.querySelector('.item-name');
			if(!nameEl)
				continue;
			var slotIndex=parseInt(nameEl.id.replace('item-name',''),10);
			if(isNaN(slotIndex))
				continue;
			var itemId=this._loadItemName(slotIndex);
			if(nonDyeable[itemId]){
				skipped++;
				continue;
			}
			var dyeSelect=document.getElementById('select-item'+slotIndex) || row.querySelector('.row-primary select');
			if(!dyeSelect)
				continue;
			dyeSelect.value=colorIndex;
			var icon=document.getElementById('icon'+slotIndex);
			if(icon && window.BOTW_Icons && BOTW_Icons.setIcon)
				BOTW_Icons.setIcon(icon, itemId, parseInt(colorIndex,10));
			applied++;
		}
		var msg=_('已染色 ')+applied+_(' 件防具');
		if(skipped>0)
			msg+=_('，')+skipped+_(' 件官方不可染色已跳过');
		this.showToast(msg);
	},

	/* ================= 材料：一键补齐 ================= */

	/* 材料白名单：材料表 200 个 ID 中存在大量同名别名（Get_ 前缀、_00 后缀、
	   Animal_/InsectGet 两套），与「添加物品」下拉同口径按名称去重，
	   保留第一个 ID，得到 149 种正规材料 */
	_buildMaterialWhitelist:function(){
		var items=BOTW_Data.Translations[4].items;
		var seenNames={};
		var list=[];
		Object.keys(items).forEach(function(id){
			var name=items[id];
			if(seenNames[name])
				return;
			seenNames[name]=true;
			list.push({id:id, name:name});
		});
		return list;
	},

	/* 一键补齐全部材料：缺失种直接给数量上限 999；
	   已拥有同名材料的任意别名 ID（如 Item_PlantGet_A）视为已拥有并跳过 */
	addAllMaterials:function(){
		var self=this;
		try{
			this._flushToBuffer();

			var whitelist=this._buildMaterialWhitelist();
			var materialItems=BOTW_Data.Translations[4].items;

			/* 收集存档中已拥有的材料名称（覆盖 Get_/_00 等别名 ID） */
			var ownedNames={};
			var ownedIds={};
			for(var oi=0; oi<this.Constants.MAX_ITEMS; oi++){
				var ownedId=this._loadItemName(oi);
				if(!ownedId)
					continue;
				ownedIds[ownedId]=true;
				var ownedName=materialItems[ownedId];
				if(ownedName)
					ownedNames[ownedName]=true;
			}

			/* 第一个空槽（物品数组紧凑存储） */
			var slot=0;
			while(slot<this.Constants.MAX_ITEMS && this._loadItemName(slot)!=='')
				slot++;

			var added=0, skippedOwned=0, skippedCap=0;
			whitelist.forEach(function(entry){
				if(ownedNames[entry.name] || ownedIds[entry.id]){
					skippedOwned++;
					return;
				}
				if(slot>=self.Constants.MAX_ITEMS){
					skippedCap++;
					return;
				}

				self._writeItemName(slot, entry.id);
				var maxQty=self._getItemMaximumQuantity(entry.id);
				tempFile.writeU32(self._getItemQuantityOffset(slot), maxQty);
				ownedNames[entry.name]=true;
				ownedIds[entry.id]=true;
				slot++;
				added++;
			});

			var tab=currentTab;
			this.load();
			showTab(tab);
			this.showToast(_('材料补齐完成：新增 ')+added+_(' 种；已拥有跳过 ')+skippedOwned+_(' 种')
				+(skippedCap>0? _('；物品槽位已满跳过 ')+skippedCap+_(' 种'):''));
		}catch(e){
			MarcDialogs.alert(_('一键补齐材料失败：')+e.message);
		}
	},

	/* ================= 料理：一键补齐「顶级」料理 ================= */

	/* 中文名带「顶级」的料理 ID（人工白名单，共 12 个 Gourmet 档；
	   不含「高级」Prime 档与材料表中的顶级生肉） */
	FOOD_TOP_IDS:[
		'Item_Roast_45','Item_Roast_46',
		'Item_Chilled_03','Item_Chilled_06',
		'Item_Cook_B_19','Item_Cook_D_06','Item_Cook_E_03','Item_Cook_G_09',
		'Item_Cook_J_08','Item_Cook_J_09','Item_Cook_K_05','Item_Cook_P_05'
	],

	/* 一键添加全部「顶级」料理：已存在同 ID 跳过，新添加数量给满 999 */
	addAllTopFoods:function(){
		var self=this;
		try{
			this._flushToBuffer();

			var ownedIds={};
			for(var oi=0; oi<this.Constants.MAX_ITEMS; oi++){
				var ownedId=this._loadItemName(oi);
				if(ownedId)
					ownedIds[ownedId]=true;
			}

			var slot=0;
			while(slot<this.Constants.MAX_ITEMS && this._loadItemName(slot)!=='')
				slot++;

			var added=0, skippedOwned=0, skippedCap=0;
			this.FOOD_TOP_IDS.forEach(function(id){
				if(ownedIds[id]){
					skippedOwned++;
					return;
				}
				if(slot>=self.Constants.MAX_ITEMS){
					skippedCap++;
					return;
				}

				self._writeItemName(slot, id);
				tempFile.writeU32(self._getItemQuantityOffset(slot), 999);
				ownedIds[id]=true;
				slot++;
				added++;
			});

			var tab=currentTab;
			this.load();
			showTab(tab);
			this.showToast(_('顶级料理补齐完成：新增 ')+added+_(' 份；已存在跳过 ')+skippedOwned+_(' 份')
				+(skippedCap>0? _('；物品槽位已满跳过 ')+skippedCap+_(' 份'):''));
		}catch(e){
			MarcDialogs.alert(_('一键补齐顶级料理失败：')+e.message);
		}
	},

	/* 按当前语言数据源重建物品下拉（同名物品只保留一个） */
	_buildItemOptions:function(){
		var selected=this.selectItem.value;
		this.selectItem.innerHTML='';
		this.selectItem.categories={};
		var usedNames={};
		for(var i=0; i<BOTW_Data.Translations.length; i++){
			var optGroup=document.createElement('optgroup');
			optGroup.label=BOTW_Data.Translations[i].label || BOTW_Data.Translations[i].id;
			var arrowGroup=null;

			for(var item in BOTW_Data.Translations[i].items){
				var itemName=BOTW_Data.Translations[i].items[item];
				/* 人工剔除的废案/未使用 ID（如 Armor_140_Lower，与真实 Armor_141_Lower
				   中文同名）不进入手动添加目录，避免同名去重时它抢占真实 ID 的代表项，
				   导致集齐判定/添加目标落到废案 ID 上 */
				if(this.ARMOR_WHITELIST_BLACKLIST && this.ARMOR_WHITELIST_BLACKLIST.indexOf(item)!==-1)
					continue;
				/* 同一物品存在多个内部 ID（Get_ 前缀、_00 后缀等），下拉列表中只保留一项 */
				if(usedNames[itemName])
					continue;
				usedNames[itemName]=true;

				var opt=document.createElement('option');
				opt.value=item;
				var itemCategory=this._getItemCategory(item);
				opt.group=itemCategory;
				opt.textContent=itemName;
				if(itemCategory==='arrows'){
					if(!arrowGroup){
						arrowGroup=document.createElement('optgroup');
						arrowGroup.label=_('箭矢');
					}
					arrowGroup.appendChild(opt);
				}else{
					optGroup.appendChild(opt);
				}
			}
			this.selectItem.appendChild(optGroup);
			this.selectItem.categories[BOTW_Data.Translations[i].id]=optGroup;
			if(arrowGroup){
				this.selectItem.appendChild(arrowGroup);
				this.selectItem.categories.arrows=arrowGroup;
			}
		}
		if(selected)
			this.selectItem.value=selected;
	},

	/* 用当前语言数据重建下拉选项，保留已选值 */
	_fillSelectWithData:function(selectEl, items){
		if(!selectEl || !items)
			return;
		var value=selectEl.value;
		selectEl.innerHTML='';
		for(var i=0; i<items.length; i++){
			var opt=document.createElement('option');
			if(typeof items[i]==='object'){
				opt.value=items[i].value;
				opt.textContent=items[i].name;
			}else{
				opt.value=i;
				opt.textContent=items[i];
			}
			selectEl.appendChild(opt);
		}
		selectEl.value=value;
	},

	/* 切换语言后刷新物品下拉、行内名称、附加属性与染色 */
	refreshLanguage:function(){
		if(!this.selectItem)
			return;

		/* 结束正在编辑的物品名下拉，避免重建时打断 */
		if(this.selectItem.parentElement){
			this.selectItem.parentElement.removeChild(this.selectItem);
			currentEditingItem=null;
		}

		this._buildItemOptions();
		if(this.selectItem.value==='' && this.selectItem.categories.clothes)
			this.selectItem.value=this.selectItem.categories.clothes.children[0].value;

		var i=0;
		while(document.getElementById('item-name'+i)){
			var nameEl=document.getElementById('item-name'+i);
			this._setItemNameText(nameEl, this._loadItemName(i));

			var dyeSelect=document.getElementById('select-item'+i);
			if(dyeSelect)
				this._fillSelectWithData(dyeSelect, BOTW_Data.DYE_COLORS);

			i++;
		}

		['weapons','bows','shields'].forEach(function(cat){
			var j=0;
			while(document.getElementById('select-modifier-'+cat+'-'+j)){
				SavegameEditor._fillSelectWithData(
					document.getElementById('select-modifier-'+cat+'-'+j),
					BOTW_Data.MODIFIERS
				);
				j++;
			}
		});

		/* 地图下拉选项文案随中/英语言切换，value 始终保持存档中的原始英文标识 */
		this._refreshMapOptionLabels();

		/* 马匹名称卡的品种名随语言数据包刷新 */
		if(typeof this.refreshAllHorseIdentity==='function')
			this.refreshAllHorseIdentity();
	},

	/* 地图下拉文案本地化：仅中文模式翻译显示名，不影响写入存档的原始 value */
	_mapOptionLabel:function(value){
		if(typeof BOTW_I18N==='undefined' || BOTW_I18N.get()!=='zh')
			return value;
		var labels={
			'?':'未知',
			'MainField':'主地图',
			'MainFieldDungeon':'主地图神庙',
			'RemainsElectric':'雷之神兽',
			'RemainsFire':'火之神兽',
			'RemainsWater':'水之神兽',
			'RemainsWind':'风之神兽'
		};
		if(labels[value])
			return labels[value];
		if(/^[A-J]-[1-8]$/.test(value))
			return value+' 区块';
		var dungeon=/^Dungeon(\d{3})$/.exec(value);
		if(dungeon)
			return '神庙 '+dungeon[1];
		return value;
	},
	_refreshMapOptionLabels:function(){
		['pos-maptype','pos-map'].forEach(function(id){
			var sel=document.getElementById('select-'+id);
			if(!sel)
				return;
			for(var i=0;i<sel.children.length;i++){
				var opt=sel.children[i];
				var unknown=/^\* .* \*$/.test(opt.textContent);
				opt.textContent=(unknown?'* ':'')+SavegameEditor._mapOptionLabel(opt.value)+(unknown?' *':'');
			}
		});
	},

	/* 六种箭矢各只允许一个物品槽，返回第一个尚未拥有的种类 */
	_findMissingArrowId:function(optGroup){
		var owned={};
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var itemName=this._loadItemName(i);
			if(!itemName)
				break;
			owned[itemName]=true;
		}
		for(var a=0; a<BOTW_ARROW_TYPES.length; a++){
			var arrowId=BOTW_ARROW_TYPES[a];
			if(!owned[arrowId] && optGroup.querySelector('option[value="'+arrowId+'"]'))
				return arrowId;
		}
		return null;
	},

	/* 一键补齐全部 6 种箭矢：每种一个槽位、数量按上限 999，已存在的种类跳过 */
	addAllArrows:function(){
		try{
			var optGroup=this.selectItem && this.selectItem.categories? this.selectItem.categories.arrows : null;
			if(!optGroup || !optGroup.children.length){
				MarcDialogs.alert(_('添加物品失败：当前分类（arrows）没有可选物品。'));
				return;
			}

			var owned={};
			for(var i=0; i<this.Constants.MAX_ITEMS; i++){
				var ownedName=this._loadItemName(i);
				if(!ownedName)
					break;
				owned[ownedName]=true;
			}

			var added=[];
			for(var a=0; a<BOTW_ARROW_TYPES.length; a++){
				var arrowId=BOTW_ARROW_TYPES[a];
				if(owned[arrowId])
					continue;
				if(!optGroup.querySelector('option[value="'+arrowId+'"]'))
					continue;

				/* 找下一个空槽（与 addItem 的槽位探测口径一致） */
				var slot=0;
				while(slot<this.Constants.MAX_ITEMS && (document.getElementById('number-item'+slot) || document.getElementById('select-item'+slot)))
					slot++;
				if(slot>=this.Constants.MAX_ITEMS){
					this.showToast(_('物品数量已达上限（')+this.Constants.MAX_ITEMS+_(' 个），无法继续添加。'));
					break;
				}

				this._writeItemName(slot, arrowId);
				var row=this._createItemRow(slot, 'arrows', true);
				document.getElementById('container-arrows').appendChild(row);
				owned[arrowId]=true;
				added.push(arrowId);
			}

			this.onRowSelectChange('arrows');
			this.refreshAddAllButtons();

			if(added.length){
				this.showToast(_('一键补齐箭矢：新增 %d 种，每种数量 999').replace('%d', added.length));
			}else{
				this.showToast(_('6 种箭矢均已存在，未添加新物品'));
			}
		}catch(e){
			MarcDialogs.alert(_('添加物品失败：')+e.message);
		}
	},

	/* 普通“添加物品”目录是否已全部拥有；按当前语言显示名判断，
	   因此同名别名（Get_ 前缀、x0 后缀等）不会被误判为缺失。 */
	_isItemCatalogComplete:function(cat,optGroup){
		if(!optGroup || !optGroup.children.length || typeof tempFile==='undefined' || !tempFile)
			return false;
		var ownedNames={};
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var itemName=this._loadItemName(i);
			if(!itemName)
				break;
			if(this._getItemCategory(itemName)===cat)
				ownedNames[this._getItemTranslation(itemName)]=true;
		}
		for(var o=0; o<optGroup.children.length; o++){
			var optionId=optGroup.children[o].value;
			if(!ownedNames[this._getItemTranslation(optionId)])
				return false;
		}
		return true;
	},

	/* 有限清单的添加按钮在全部拥有后禁用；删除任意物品后由 load/showTab 自动恢复 */
	refreshAddAllButtons:function(){
		if(typeof tempFile==='undefined' || !tempFile || !this.Offsets)
			return;
		var owned={}, ownedMaterialNames={}, materialItems=BOTW_Data.Translations[4].items;
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var itemName=this._loadItemName(i);
			if(!itemName)
				break;
			owned[itemName]=true;
			if(materialItems[itemName])
				ownedMaterialNames[materialItems[itemName]]=true;
		}

		var allArrows=BOTW_ARROW_TYPES.every(function(id){ return !!owned[id]; });
		var armorWhitelist=this._buildArmorWhitelist();
		var allArmors=armorWhitelist.families.every(function(family){
			return family.ids.some(function(id){ return !!owned[id]; });
		});
		var materialWhitelist=this._buildMaterialWhitelist();
		var allMaterials=materialWhitelist.every(function(entry){
			return !!owned[entry.id] || !!ownedMaterialNames[entry.name];
		});
		var allFoods=this.FOOD_TOP_IDS.every(function(id){ return !!owned[id]; });
		var allHorses=true;
		for(var h=0; h<5; h++){
			if(!this._readString64(this.Offsets.HORSE_TYPES, h)){
				allHorses=false;
				break;
			}
		}

		var completeTitle=_('已全部添加');
		var mainAddComplete=this._isItemCatalogComplete(currentTab,this.selectItem && this.selectItem.categories? this.selectItem.categories[currentTab] : null);
		[
			['add-item-main-button',mainAddComplete],
			['add-arrow-button',allArrows],
			['add-all-arrows-button',allArrows],
			['add-all-armor-button',allArmors],
			['add-all-materials-button',allMaterials],
			['add-all-food-button',allFoods],
			['button-add-giant-horse',allHorses]
		].forEach(function(rule){
			var button=document.getElementById(rule[0]);
			if(!button)
				return;
			button.disabled=!!rule[1];
			button.title=rule[1]? completeTitle : '';
		});
	},

	addItem:function(cat){
		try{
			cat=cat || currentTab;
			var i=0;
			while(document.getElementById('number-item'+i) || document.getElementById('select-item'+i)){
				i++;
			}
			if(i>=this.Constants.MAX_ITEMS){
				MarcDialogs.alert(_('物品数量已达上限（')+this.Constants.MAX_ITEMS+_(' 个），无法继续添加。'));
				return;
			}

			var optGroup=this.selectItem.categories[cat];
			if(!optGroup || !optGroup.children.length){
				MarcDialogs.alert(_('添加物品失败：当前分类（')+cat+_('）没有可选物品。'));
				return;
			}

			var itemNameId;
			if(cat==='arrows'){
				itemNameId=this._findMissingArrowId(optGroup);
				if(!itemNameId){
					this.showToast(_('6 种箭矢均已存在，未添加新物品'));
					return;
				}
				this.selectItem.value=itemNameId;
			}else{
				if(this._isItemCatalogComplete(cat,optGroup)){
					this.showToast(_('该分类已全部添加，未新增物品'));
					return;
				}
				if(this._getItemCategory(this.selectItem.value)===cat){
					this.selectItem.selectedIndex++;
					if(this._getItemCategory(this.selectItem.value)!==cat || this.selectItem.value==='')
						this.selectItem.value=optGroup.children[0].value;
				}else{
					this.selectItem.value=optGroup.children[0].value;
				}
				itemNameId=this.selectItem.value;
			}

			/* 重要物品唯一性：已有的不再重复添加（英雄技能原版/加强版整组跳过），自动跳到后面的物品 */
			var keyItemTries=0;
			while(keyItemTries++<optGroup.children.length){
				if(!this._isKeyItemConflict(itemNameId))
					break;
				itemNameId=this._advanceItemSelect(cat);
			}

			/* 遍历完整个分类仍只有已存在的物品，则不再添加 */
			if(this._isKeyItemConflict(itemNameId)){
				this.showToast(_('重要物品均已存在，未添加新物品'));
				return;
			}

			this._writeItemName(i,itemNameId);
			var row=this._createItemRow(i, this._getItemCategory(itemNameId), true);
			document.getElementById('container-'+this._getItemCategory(itemNameId)).appendChild(row);
			
			(row.previousElementSibling || row).scrollIntoView({block:'start', behavior:'smooth'});
			/* 箭矢直接以默认最大数量加入，不进入可改成已有种类的编辑下拉 */
			if(cat!=='arrows')
				this.editItem(i);

			// Add Modifier Select and Input if Weapon, Shield or Bow
			const equipmentCat = this._getEquipmentCategory(itemNameId)
			if(equipmentCat) {
				let cat = equipmentCat.slice(0, -1) // remove trailing s
				let item_num = this._getEquipmentPosition(equipmentCat, row)
				/* 新增装备的附加属性默认清空，数值为 0 */
				if(item_num>=0)
					this.addModifierFlagsToItem(item_num, cat, row, true)
			}

			/* 装备按官方默认数据填写，不沿用上一件的数量/耐久度/附加属性 */
			if(!equipmentCat && cat!=='arrows')
				this._applyPreviousItemSettings(i,cat);
			lastAddedItemIndex[cat]=i;
			this.onRowSelectChange(cat);
		}catch(e){
			MarcDialogs.alert(_('添加物品失败：')+e.message);
		}
	},

	_getItemRowElement:function(i){
		var nameEl=document.getElementById('item-name'+i);
		return nameEl? nameEl.parentElement.parentElement : null;
	},

	/* 读取上一次添加的那一行，把数值复制到新行；超出新物品上限时取上限 */
	_applyPreviousItemSettings:function(i,cat){
		cat=cat || currentTab;
		var prevIndex=lastAddedItemIndex[cat];
		if(typeof prevIndex!=='number' || prevIndex===i)
			return;
		/* bows 页同时包含弓与箭矢：不把弓的耐久度复制成箭矢数量，反之亦然 */
		if(this._getEquipmentCategory(this._loadItemName(prevIndex)) || this._getEquipmentCategory(this._loadItemName(i)))
			return;
		var prevRow=this._getItemRowElement(prevIndex);
		var newRow=this._getItemRowElement(i);
		if(!prevRow || !newRow)
			return;

		/* 主输入：数量 / 耐久度 / 染色 */
		var prevValue=prevRow.querySelector('.row-primary input, .row-primary select');
		var newValue=newRow.querySelector('.row-primary input, .row-primary select');
		if(prevValue && newValue && prevValue.value!==''){
			var value=prevValue.value;
			var numeric=parseInt(value);
			if(typeof newValue.maxValue==='number'){
				value=Math.min(isNaN(numeric)? 0 : numeric, newValue.maxValue);
			}
			newValue.value=value;
		}

		/* 附加属性类型 + 数值 */
		var prevMods=prevRow.querySelectorAll('.row-modifier select, .row-value input');
		var newMods=newRow.querySelectorAll('.row-modifier select, .row-value input');
		if(prevMods.length===2 && newMods.length===2){
			newMods[0].value=prevMods[0].value;
			var modValue=parseInt(prevMods[1].value);
			if(isNaN(modValue))
				modValue=0;
			if(typeof newMods[1].maxValue==='number')
				modValue=Math.min(modValue, newMods[1].maxValue);
			newMods[1].value=modValue;
		}
	},

    addModifierFlagsToItem: function(i, itemCat, row, resetFlags) {
        let col = itemCat
        let cat = col.toUpperCase()
        if(typeof this.Offsets[`FLAGS_${cat}`]!=='number' || typeof this.Offsets[`FLAGSV_${cat}`]!=='number')
            return;
        /* 新增装备：附加属性与数值恢复官方默认（无加成） */
        if(resetFlags){
            tempFile.writeU32(this.Offsets[`FLAGS_${cat}`]+i*8, 0);
            tempFile.writeU32(this.Offsets[`FLAGSV_${cat}`]+i*8, 0);
        }
        // Get Item Modifier by name and index
				var modifier = tempFile.readU32(this.Offsets[`FLAGS_${cat}`]+i*8);
				var modifierSelect = select('modifier-'+col+'s-'+i,
                                    BOTW_Data.MODIFIERS.concat({value:modifier,name:this._toHexInt(modifier)}));
				modifierSelect.value=modifier;
        // Grab 2nd child in row and append select and input
				var modifierCell=row.querySelector('.row-modifier');
				if(modifierCell)
					modifierCell.appendChild(modifierSelect);
				var modifierValueInput=inputNumber(
            'modifier-'+col+'s-value-'+i, 0, 0xffffffff,
            tempFile.readU32(this.Offsets[`FLAGSV_${cat}`]+i*8)
        );
				modifierValueInput.title=_('这里填写左侧「附加属性」的加成数值，不是攻击力或耐久度本身：攻击力提升=额外攻击力，耐久力提升=额外耐久度，五连发=每次射出的箭数；速射、狙击、投掷、盾防等属性一般填 0。0 表示无加成，4294967295 为可填写最大值');
				var valueCell=row.querySelector('.row-value');
				if(valueCell)
					valueCell.appendChild(modifierValueInput);
    },

	editItem:function(i){
		currentEditingItem=i;
		var itemNameId=this._loadItemName(i);
		this._removeTemporaryItemOptions();
		this.selectItem.value=itemNameId;
		if(this.selectItem.value!==itemNameId)
			this._addTemporaryItemOption(itemNameId);
		this.filterItems(this._getItemCategory(itemNameId));
		this._updateUniqueOptionStates(i);
		document.getElementById('item-name'+i).innerHTML='';
		document.getElementById('item-name'+i).parentElement.appendChild(this.selectItem);
		this.selectItem.focus();
		this.selectItem.click();
		/* 添加/编辑英雄技能时，升级按钮显示在下拉选择框后面 */
		this._syncChampionSkillButton(i, itemNameId);
	},
	editItem2:function(i,nameId){
		var oldNameId=this._loadItemName(i);
		var oldCat=this._getItemCategory(oldNameId);
		var newCat=this._getItemCategory(nameId);
		var rebuildArrowList=(oldCat!==newCat && (oldCat==='arrows' || newCat==='arrows'));

		if(oldCat!==newCat){
			var row=this._getItemRow(i);
			row.parentElement.removeChild(row);
			document.getElementById('container-'+newCat).appendChild(row);
			showTab(newCat==='arrows'? 'bows' : newCat);
			(row.previousElementSibling || row).scrollIntoView({block:'start', behavior:'smooth'});
		}
		this._writeItemName(i, nameId);
		/* 原鞍/韁被改成其他物品：同步更新马匹列表中的已选鞍/韁（换成新马具或清空） */
		if(this._isHorseTackId(oldNameId) && oldNameId!==nameId)
			this._replaceHorseTackRefs(oldNameId, this._isHorseTackId(nameId)? nameId : '');
		this._setItemNameText(document.getElementById('item-name'+i), nameId);
		BOTW_Icons.setIcon(document.getElementById('icon'+i), nameId);
		if(document.getElementById('number-item'+i))
			document.getElementById('number-item'+i).maxValue=this._getItemMaximumQuantity(nameId);
		/* 更换装备后同步为该物品的官方默认耐久度 */
		if(this._getEquipmentCategory(nameId)){
			var durabilityInput=document.getElementById('number-item'+i);
			if(durabilityInput)
				durabilityInput.value=this._getDefaultDurability(nameId);
		}

		/* 切换物品后同步英雄技能的升级/降级按钮 */
		this._syncChampionSkillButton(i, nameId);
		this.refreshAddAllButtons();

		/* 弓与箭矢行结构不同，换类后重建列表以生成正确的输入格和菜单 */
		if(rebuildArrowList){
			window.setTimeout(function(){
				SavegameEditor.load();
				showTab('bows');
			}, 0);
		}
	},
	/* 生成行内英雄技能升级/降级按钮 */
	_createChampionSkillButton:function(i, isPlus){
		var button=document.createElement('button');
		button.type='button';
		button.className='row-upgrade-skill';
		button.textContent=isPlus? _('降级') : _('升级');
		button.addEventListener('click', function(){
			SavegameEditor.toggleChampionSkill(i);
		}, false);
		return button;
	},
	
	filterItems:function(category){
		for (let key in this.selectItem.categories) {
			this.selectItem.categories[key].hidden = (category !== null && category !== key);
		}
	},

	_getModifierOffset1:function(type){
		if(type==='bows')
			return this.Offsets.FLAGS_BOW;
		else if(type==='shields')
			return this.Offsets.FLAGS_SHIELDS;
		else
			return this.Offsets.FLAGS_WEAPON;
	},
	_getModifierOffset2:function(type){
		if(type==='bows')
			return this.Offsets.FLAGSV_BOW;
		else if(type==='shields')
			return this.Offsets.FLAGSV_SHIELD;
		else
			return this.Offsets.FLAGSV_WEAPON;
	},

	editModifier2:function(type,i,modifier,val){
		tempFile.writeU32(this._getModifierOffset1(type)+i*0x08, modifier);
		tempFile.writeU32(this._getModifierOffset2(type)+i*0x08, val);
	},

	setHorseName:function(i,val){
		if(i<5){
			this._writeString64(this.Offsets.HORSE_NAMES, val, i);
			this.refreshHorseIdentity(i);
		}
	},
	setHorseSaddle:function(i,val){
		if(i<5){
			this._writeString64(this.Offsets.HORSE_SADDLES, val, i);
			/* 选中具体马鞍后，确保重要物品袋中拥有该马鞍 */
			if(this._isHorseTackId(val))
				this._ensureHorseTackItems([val]);
		}
	},
	setHorseReins:function(i,val){
		if(i<5){
			this._writeString64(this.Offsets.HORSE_REINS, val, i);
			/* 选中具体缰绳后，确保重要物品袋中拥有该缰绳 */
			if(this._isHorseTackId(val))
				this._ensureHorseTackItems([val]);
		}
	},
	setHorseType:function(i,val){
		if(i>=0 && i<6){
			this._writeString64(this.Offsets.HORSE_TYPES, val, i);
			/* fix mane */
			this._writeString64(this.Offsets.HORSE_MANES, (val==='GameRomHorse00L'?'Horse_Link_Mane_00L':'Horse_Link_Mane'), i);
		}
		this.refreshHorseIdentity(i);
	},

	/* ===== 马匹列表 UI（参考王国之泪马匹页） ===== */
	setHorseRowVisible:function(i,visible){
		var row=get('row-horse'+i);
		if(row) row.style.display=visible?'flex':'none';
	},
	getHorseBreedLabel:function(typeId){
		if(!typeId) return '';
		try{
			return (BOTW_Data.HORSE_LABELS && BOTW_Data.HORSE_LABELS[typeId])
				|| (BOTW_Data.Translations[6].items && BOTW_Data.Translations[6].items[typeId])
				|| typeId;
		}catch(e){ return typeId; }
	},
	/* 左侧名称卡：粗体=马的品种/类型名，下方蓝字=玩家自定义名 */
	refreshHorseIdentity:function(i){
		if(i>5) return;
		var typeId='';
		var typeSel=get('select-horse'+i+'-type');
		if(typeSel) typeId=typeSel.value || '';
		var breed=document.getElementById('horse-breed'+i);
		if(breed) breed.textContent=this.getHorseBreedLabel(typeId);
		if(i<5){
			var given=document.getElementById('horse-given'+i);
			var nameInput=get('input-horse'+i+'-name');
			var name=nameInput?nameInput.value:'';
			if(given){
				given.textContent=name||'';
				given.classList.toggle('has-name', !!name);
			}
		}
	},
	refreshAllHorseIdentity:function(){
		for(var i=0;i<5;i++) this.refreshHorseIdentity(i);
	},
	_resetHorseSelection:function(){
		var boxes=document.querySelectorAll('#tab-horses .horse-check');
		for(var i=0;i<boxes.length;i++) boxes[i].checked=false;
		var master=document.getElementById('horse-select-all');
		if(master){ master.checked=false; master.indeterminate=false; }
		this.syncHorseSelection();
	},
	/* 表头全选框 */
	toggleAllHorses:function(checked){
		var boxes=document.querySelectorAll('#tab-horses .horse-check');
		for(var i=0;i<boxes.length;i++){
			var row=boxes[i].closest('.horse-row');
			if(row && row.style.display==='none') continue;
			boxes[i].checked=!!checked;
		}
		this.syncHorseSelection();
	},
	/* 底部“全选”按钮：勾选所有已登记马 */
	selectAllHorses:function(){
		this.toggleAllHorses(true);
	},
	onHorseCheckChange:function(){
		this.syncHorseSelection();
	},
	/* 同步行高亮、表头全选框状态（含半选）、删除按钮可用性 */
	syncHorseSelection:function(){
		var boxes=document.querySelectorAll('#tab-horses .horse-check');
		var visibleCount=0, checkedCount=0;
		for(var i=0;i<boxes.length;i++){
			var row=boxes[i].closest('.horse-row');
			var visible=row && row.style.display!=='none';
			if(!visible){ boxes[i].checked=false; continue; }
			visibleCount++;
			if(boxes[i].checked){ checkedCount++; if(row) row.classList.add('selected'); }
			else if(row) row.classList.remove('selected');
		}
		var master=document.getElementById('horse-select-all');
		if(master){
			master.checked=visibleCount>0 && checkedCount===visibleCount;
			master.indeterminate=checkedCount>0 && checkedCount<visibleCount;
		}
		var del=document.getElementById('horse-delete-selected');
		if(del) del.disabled=(checkedCount===0);
	},
	/* 删除勾选的登记马：清空该槽类型/名字/鞍/缰/鬃毛（与“空槽”语义一致） */
	deleteSelectedHorses:function(){
		var slots=[];
		var boxes=document.querySelectorAll('#tab-horses .horse-check:checked');
		for(var i=0;i<boxes.length;i++){
			var idx=parseInt(boxes[i].closest('.horse-row').getAttribute('data-horse-slot'),10);
			if(!isNaN(idx) && idx<5 && slots.indexOf(idx)===-1) slots.push(idx);
		}
		if(slots.length===0){
			this.showToast(_('请先勾选要删除的马匹'));
			return;
		}
		MarcDialogs.confirm(_('确定删除所选的 ')+slots.length+_(' 匹马吗？'), function(){
			/* 公共库确认框的“接受”按钮只执行回调、不自动关闭，必须显式关闭（同物品删除流程） */
			MarcDialogs.close();
			for(var k=0;k<slots.length;k++){
				var s=slots[k];
				SavegameEditor._writeString64(SavegameEditor.Offsets.HORSE_TYPES,'',s);
				SavegameEditor._writeString64(SavegameEditor.Offsets.HORSE_NAMES,'',s);
				SavegameEditor._writeString64(SavegameEditor.Offsets.HORSE_SADDLES,'',s);
				SavegameEditor._writeString64(SavegameEditor.Offsets.HORSE_REINS,'',s);
				SavegameEditor._writeString64(SavegameEditor.Offsets.HORSE_MANES,'',s);
				setValue('horse'+s+'-type','');
				setValue('horse'+s+'-name','');
				setValue('horse'+s+'-saddles','');
				setValue('horse'+s+'-reins','');
				SavegameEditor.setHorseRowVisible(s,false);
				SavegameEditor.refreshHorseIdentity(s);
			}

			/* 级联：删除不再被任何剩余马匹引用的鞍/韁重要物品（多马共用则保留） */
			var cascadeCount=0;
			try{
				var refs=SavegameEditor._getHorseTackReferences();
				var unusedTack=[];
				for(var ii=0; ii<SavegameEditor.Constants.MAX_ITEMS; ii++){
					var itemName=SavegameEditor._loadItemName(ii);
					if(itemName==='')
						break;
					if(SavegameEditor._isHorseTackId(itemName) && !refs[itemName])
						unusedTack.push(itemName);
				}
				if(unusedTack.length){
					cascadeCount=SavegameEditor._removeItemsByNames(unusedTack);
					/* 物品数组已整体压缩，重建全部列表并停留在马匹页，保证重要物品页 DOM 同步 */
					SavegameEditor.load();
					showTab('horses');
				}
			}catch(e){ console.error('BOTW horse tack cascade error:', e); }

			SavegameEditor._resetHorseSelection();
			SavegameEditor.refreshAddAllButtons();
			var msg=_('已删除 ')+slots.length+_(' 匹马，请点击“保存更改”写回存档');
			if(cascadeCount)
				msg+=_('；已连带删除 ')+cascadeCount+_(' 件无马匹使用的鞍/韁');
			SavegameEditor.showToast(msg);
		});
	},

	/* 在第一个空的登记马匹栏（#1-#5）添加游戏中的巨大马（GameRomHorse00L），
	   并自动配齐巨马专用鬃毛与马鞍/缰绳；参考 TotK 的 addWhiteGiantHorse。 */
	addGiantHorse:function(){
		if(!tempFile || !this.Offsets || !this.Offsets.HORSE_TYPES){
			this.showToast(_('请先载入存档'));
			return;
		}
		var slot=-1;
		for(var i=0;i<5;i++){
			if(!this._readString64(this.Offsets.HORSE_TYPES, i)){ slot=i; break; }
		}
		if(slot===-1){
			this.showToast(_('5 个登记马匹栏位均已占用；可在某匹马的“类型”中直接改选为巨大马'));
			return;
		}

		var TYPE='GameRomHorse00L';
		var SADDLE='GameRomHorseSaddle_00L';
		var REINS='GameRomHorseReins_00L';
		this._writeString64(this.Offsets.HORSE_TYPES, TYPE, slot);
		this._writeString64(this.Offsets.HORSE_MANES, 'Horse_Link_Mane_00L', slot);
		this._writeString64(this.Offsets.HORSE_SADDLES, SADDLE, slot);
		this._writeString64(this.Offsets.HORSE_REINS, REINS, slot);
		/* 若该栏没有名字，给一个默认名，用户可自行修改 */
		if(!this._readString64(this.Offsets.HORSE_NAMES, slot))
			this._writeString64(this.Offsets.HORSE_NAMES, _('巨大马'), slot);

		/* 同步界面 */
		setValue('horse'+slot+'-type', TYPE);
		setValue('horse'+slot+'-saddles', SADDLE);
		setValue('horse'+slot+'-reins', REINS);
		setValue('horse'+slot+'-name', this._readString64(this.Offsets.HORSE_NAMES, slot));
		this.setHorseRowVisible(slot,true);
		this.refreshHorseIdentity(slot);
		this.syncHorseSelection();
		this.refreshAddAllButtons();

		/* 与 TOTK 一致：添加马时自动把其马鞍/缰绳补入重要物品袋（静默，提示合并到下方） */
		var addedTack=this._ensureHorseTackItems([SADDLE, REINS], {silent:true});

		var msg=_('已在马匹 #')+(slot+1)+_(' 添加巨大马，请点击“保存更改”写回存档');
		if(addedTack.length)
			msg+=_('；对应鞍/韁已自动加入重要物品');
		this.showToast(msg);
	},

	/* ===== 马鞍/缰绳 ↔ 重要物品关联（规则与王国之泪一致） =====
	   BOTW 的鞍/韁本身就是「重要物品」袋中的物品（GameRomHorseSaddle 系列、GameRomHorseReins 系列），
	   马匹槽 String64 字段存物品 ID；BOTW 没有 TOTK 的自定义拥有旗标，物品即拥有记录。
	   规则：选/加马具→自动补物品；删马→连带删无马使用的马具（多马共用则保留）；
	   删马具物品→清空马匹上的对应选择，马匹保留。 */
	_isHorseTackId:function(id){
		return typeof id==='string' && /^GameRomHorse(Saddle|Reins)_/.test(id);
	},
	/* 扫描 5 个登记马槽当前引用的全部鞍/韁，返回 {马具ID: 引用马匹数} */
	_getHorseTackReferences:function(){
		var refs={};
		for(var s=0;s<5;s++){
			['HORSE_SADDLES','HORSE_REINS'].forEach(function(offKey){
				var id=SavegameEditor._readString64(SavegameEditor.Offsets[offKey], s);
				if(SavegameEditor._isHorseTackId(id))
					refs[id]=(refs[id]||0)+1;
			});
		}
		return refs;
	},
	/* 确保重要物品袋中存在指定鞍/韁；缺失则在第一个空物品槽新增（数量 1）并补行。
	   返回本次新加入的 ID 数组。 */
	_ensureHorseTackItems:function(ids, options){
		options=options||{};
		var added=[];
		if(!tempFile || !this.Offsets || !ids || !ids.length)
			return added;
		try{ this._flushToBuffer(); }catch(e){}

		var existing={};
		for(var i=0;i<this.Constants.MAX_ITEMS;i++){
			var n=this._loadItemName(i);
			if(n==='') break;
			existing[n]=i;
		}
		var self=this;
		ids.forEach(function(tackId){
			if(!self._isHorseTackId(tackId) || existing[tackId]!==undefined)
				return;
			var slot=0;
			while(slot<self.Constants.MAX_ITEMS && self._loadItemName(slot)!=='')
				slot++;
			if(slot>=self.Constants.MAX_ITEMS){
				if(!options.silent && self.showToast)
					self.showToast(_('重要物品袋已满，无法自动加入马具'));
				return;
			}
			self._writeItemName(slot, tackId);
			tempFile.writeU32(self._getItemQuantityOffset(slot), 1);
			var row=self._createItemRow(slot, 'other', true);
			var container=document.getElementById('container-other');
			if(container) container.appendChild(row);
			existing[tackId]=slot;
			added.push(tackId);
		});

		if(added.length){
			try{ this.onRowSelectChange('other'); }catch(e){}
			if(!options.silent && this.showToast){
				var names=added.map(function(id){
					return (BOTW_Data.Translations[6] && BOTW_Data.Translations[6].items && BOTW_Data.Translations[6].items[id]) || id;
				}).join('、');
				this.showToast(_('马鞍/缰绳已自动加入重要物品')+'：'+names);
			}
		}
		return added;
	},
	/* 从共享物品数组中移除指定 ID 的物品，装备附加属性数组同步压缩（口径同 deleteSelected）。
	   只写内存缓冲，不重建 DOM，由调用方决定是否 load() 刷新。返回实际移除件数。 */
	_removeItemsByNames:function(names){
		if(!names || !names.length || !tempFile)
			return 0;
		var remove={};
		names.forEach(function(n){ if(n) remove[n]=true; });
		this._flushToBuffer();

		var flagKeys={weapons:'WEAPON', bows:'BOW', shields:'SHIELD'};
		var modifiers={weapons:[], bows:[], shields:[]};
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var equipmentName=this._loadItemName(i);
			if(equipmentName==='')
				break;
			var equipmentCat=this._getEquipmentCategory(equipmentName);
			if(!equipmentCat)
				continue;
			var key=flagKeys[equipmentCat];
			var p=modifiers[equipmentCat].length;
			modifiers[equipmentCat].push({
				flag:tempFile.readU32(this.Offsets['FLAGS_'+key]+p*8),
				value:tempFile.readU32(this.Offsets['FLAGSV_'+key]+p*8)
			});
		}

		var items=[], counters={weapons:0, bows:0, shields:0};
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var name=this._loadItemName(i);
			if(name==='')
				break;
			var item={
				name:name,
				quantity:tempFile.readU32(this._getItemQuantityOffset(i))
			};
			var equipmentCat=this._getEquipmentCategory(name);
			if(equipmentCat && modifiers[equipmentCat][counters[equipmentCat]]){
				item.flag=modifiers[equipmentCat][counters[equipmentCat]].flag;
				item.flagValue=modifiers[equipmentCat][counters[equipmentCat]].value;
			}
			if(equipmentCat)
				counters[equipmentCat]++;
			items.push(item);
		}

		var remaining=items.filter(function(it){ return !remove[it.name]; });
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			this._writeItemName(i, '');
			tempFile.writeU32(this._getItemQuantityOffset(i), 0);
		}
		['weapons','bows','shields'].forEach(function(cat){
			var fk=flagKeys[cat];
			for(var p=0; p<SavegameEditor.Constants.MAX_ITEMS; p++){
				tempFile.writeU32(SavegameEditor.Offsets['FLAGS_'+fk]+p*8, 0);
				tempFile.writeU32(SavegameEditor.Offsets['FLAGSV_'+fk]+p*8, 0);
			}
		});
		var positions={weapons:0, bows:0, shields:0};
		for(var i=0; i<remaining.length; i++){
			var it=remaining[i];
			this._writeItemName(i, it.name);
			tempFile.writeU32(this._getItemQuantityOffset(i), it.quantity);
			var ec=this._getEquipmentCategory(it.name);
			if(it.flag!==undefined && ec){
				var fk=flagKeys[ec];
				var pos=positions[ec]++;
				tempFile.writeU32(this.Offsets['FLAGS_'+fk]+pos*8, it.flag);
				tempFile.writeU32(this.Offsets['FLAGSV_'+fk]+pos*8, it.flagValue);
			}
		}
		return items.length-remaining.length;
	},
	/* 某件鞍/韁被删除后：清空 5 个马槽中对它的选择（缓冲字段+下拉），返回清空的槽位数 */
	_clearHorseRefsToTack:function(tackId){
		return this._replaceHorseTackRefs(tackId, '');
	},
	/* 把 5 个马槽中对旧鞍/韁的选择替换为新鞍/韁（类型不符或为空即清空），同步缓冲字段与下拉 */
	_replaceHorseTackRefs:function(oldTackId, newTackId){
		var changed=0;
		var patterns={HORSE_SADDLES:/^GameRomHorseSaddle_/, HORSE_REINS:/^GameRomHorseReins_/};
		for(var s=0;s<5;s++){
			[['HORSE_SADDLES','saddles'],['HORSE_REINS','reins']].forEach(function(m){
				if(SavegameEditor._readString64(SavegameEditor.Offsets[m[0]], s)===oldTackId){
					var replacement=(newTackId && patterns[m[0]].test(newTackId))? newTackId : '';
					SavegameEditor._writeString64(SavegameEditor.Offsets[m[0]], replacement, s);
					setValue('horse'+s+'-'+m[1], replacement);
					changed++;
				}
			});
		}
		return changed;
	},

	_arrayToSelectOpts:function(arr){
		var arr2=[];
		for(var i=0; i<arr.length; i++){
			var name=(BOTW_Data.HORSE_LABELS && BOTW_Data.HORSE_LABELS[arr[i]])
				|| BOTW_Data.Translations[6].items[arr[i]]
				|| arr[i];
			arr2.push({name:name, value:arr[i]});
		}
		return arr2;
	},

	/* check if savegame is valid */
	_checkValidSavegameByConsole:function(switchMode){
		var CONSOLE=switchMode?'Switch':'Wii U';
		tempFile.littleEndian=switchMode;
		for(var i=0; i<this.Constants.FILESIZE.length; i++){
			var versionHash=tempFile.readU32(0);

			if(tempFile.fileSize===this.Constants.FILESIZE[i] && versionHash===this.Constants.HEADER[i] && tempFile.readU32(4)===0xffffffff){
				this._getOffsets(i);
				setValue('version', this.Constants.VERSION[i]+' ('+CONSOLE+')');
				return true;
			}else if((tempFile.fileSize>=896976 && tempFile.fileSize<=1500000) && versionHash===this.Constants.HEADER[i] && tempFile.readU32(4)===0xffffffff){ /* check for mods, filesizes vary */
				this._getOffsets(i);
				setValue('version', this.Constants.VERSION[i]+'<small>mod</small> ('+CONSOLE+')');
				return true;			
			}
		}
		
		

		return false
	},
	checkValidSavegame:function(){
		return this._checkValidSavegameByConsole(false) || this._checkValidSavegameByConsole(true);
	},


	/* 首页「基本数值」每行「最大化 / 初始化」：按字段规格设置并触发 change 校验 */
	_basicStatSpecs:{
		'number-rupees':{max:999999, min:0},
		'number-mons':{max:999999, min:0},
		'number-relic-gerudo':{max:3, min:0},
		'number-relic-goron':{max:3, min:0},
		'number-relic-rito':{max:3, min:0},
		'select-max-hearts':{select:true, initValue:'12'},
		/* 最大化限定 3 圈；末项无限精力仅供手动选择 */
		'select-max-stamina':{select:true, maxValue:'1161527296'}
	},
	_setBasicStatField:function(id, maximize){
		var spec=this._basicStatSpecs[id];
		var field=document.getElementById(id);
		if(!spec || !field)
			return;
		var value;
		if(!maximize && typeof spec.initValue==='string')
			value=spec.initValue;
		else if(maximize && typeof spec.maxValue==='string')
			value=spec.maxValue;
		else if(spec.select){
			if(!field.options || !field.options.length)
				return;
			value=field.options[maximize? field.options.length-1 : 0].value;
		}else{
			value=maximize? spec.max : spec.min;
		}
		field.value=String(value);
		var evt;
		try{
			evt=new Event('change', {bubbles:true});
		}catch(e){
			evt=document.createEvent('HTMLEvents');
			evt.initEvent('change', true, false);
		}
		field.dispatchEvent(evt);
	},
	maximizeBasicStat:function(id){
		this._setBasicStatField(id, true);
	},
	initializeBasicStat:function(id){
		this._setBasicStatField(id, false);
	},

	preload:function(){
		this.selectItem=document.createElement('select');
		this.selectItem.addEventListener('blur', function(){
			//console.log('blur');
			if(currentEditingItem===null)
				return;
			SavegameEditor.editItem2(currentEditingItem, this.value);
			SavegameEditor._removeTemporaryItemOptions();
			this.parentElement.removeChild(this);
			currentEditingItem=null;
		}, false);

		setNumericRange('rupees', 0, 999999);
		setNumericRange('mons', 0, 999999);
		setNumericRange('relic-gerudo', 0, 99);
		setNumericRange('relic-goron', 0, 99);
		setNumericRange('relic-rito', 0, 99);
		setNumericRange('map-pins-to-add', 1, MAX_MAP_PINS);

		/* prepare edit item selector */
		this._buildItemOptions();
		this.selectItem.value='Armor_180_Lower';

		/* map position selectors */
		select(
			'pos-maptype',
			[
				{value:'?',name:this._mapOptionLabel('?')},
				{value:'MainField',name:this._mapOptionLabel('MainField')},
				{value:'MainFieldDungeon',name:this._mapOptionLabel('MainFieldDungeon')}
			],
			function(){
				if(this.value==='MainField'){
					setValue('pos-map','A-1');
				}else if(this.value==='MainFieldDungeon'){
					setValue('pos-map','RemainsElectric');
					fixDungeonCoordinates();
				}
			}
		);

		var maps=[{value:'?',name:this._mapOptionLabel('?')}];
		for(var i=0; i<10; i++){
			for(var j=0; j<8; j++){
				var map=(String.fromCharCode(65+i))+'-'+(j+1);
				maps.push({value:map,name:this._mapOptionLabel(map)});
			}
		}
		for(var i=0; i<120; i++){
			var map='Dungeon'
			if(i<100)
				map+='0';
			if(i<10)
				map+='0';
			map+=i;
			maps.push({value:map,name:this._mapOptionLabel(map)});
		}
		maps.push({value:'RemainsElectric',name:this._mapOptionLabel('RemainsElectric')});
		maps.push({value:'RemainsFire',name:this._mapOptionLabel('RemainsFire')});
		maps.push({value:'RemainsWater',name:this._mapOptionLabel('RemainsWater')});
		maps.push({value:'RemainsWind',name:this._mapOptionLabel('RemainsWind')});
		select('pos-map', maps, function(){
			if(/^.-\d$/.test(this.value)){
				setValue('pos-maptype','MainField');
			}else if(/^Remains/.test(this.value)){
				setValue('pos-maptype','MainFieldDungeon');
				fixDungeonCoordinates();
			}else if(/^Dungeon/.test(this.value)){
				setValue('pos-maptype','MainFieldDungeon');
			}
		});


		/* horses */
		for(var i=0; i<6; i++){
			if(i<5){
				get('input-horse'+i+'-name').horseIndex=i;
				get('input-horse'+i+'-name').addEventListener('change', function(){SavegameEditor.setHorseName(this.horseIndex, this.value)}, false);
				get('select-horse'+i+'-saddles').horseIndex=i;
				get('select-horse'+i+'-saddles').addEventListener('change', function(){SavegameEditor.setHorseSaddle(this.horseIndex, this.value)}, false);
				get('select-horse'+i+'-reins').horseIndex=i;
				get('select-horse'+i+'-reins').addEventListener('change', function(){SavegameEditor.setHorseReins(this.horseIndex, this.value)}, false);
			}
			get('select-horse'+i+'-type').horseIndex=i;
			get('select-horse'+i+'-type').addEventListener('change', function(){SavegameEditor.setHorseType(this.horseIndex, this.value)}, false);

			select('horse'+i+'-saddles', this._arrayToSelectOpts(BOTW_Data.HORSE_SADDLES));
			select('horse'+i+'-reins', this._arrayToSelectOpts(BOTW_Data.HORSE_REINS));
			select('horse'+i+'-type', this._arrayToSelectOpts(i===5?BOTW_Data.HORSE_TYPES.concat(BOTW_Data.HORSE_TYPES_UNTAMMED):BOTW_Data.HORSE_TYPES));
		}
		
		
		
		MarcTooltips.add('.tab-button',{className:'dark',fixed:true});
	},

	_timeToString:function(timeVal){
		var seconds=timeVal%60;
		if(seconds<10)seconds='0'+seconds;
		var minutes=parseInt(timeVal/60)%60;
		if(minutes<10)minutes='0'+minutes;
		return parseInt(timeVal/3600)+':'+minutes+':'+seconds;
	},

	/* load function */
	load:function(){
		tempFile.fileName='game_data.sav';

		/* 进入编辑界面后隐藏语言选择（只在载入存档的界面提供切换） */
		var languageBlock=document.getElementById('container-language');
		if(languageBlock)
			languageBlock.style.display='none';


		/* prepare editor */
		setValue('rupees', tempFile.readU32(this.Offsets.RUPEES));
		setValue('mons', tempFile.readU32(this.Offsets.MONS));
		/* 最大心最小约束为初始 3 颗心（value 12），低于该值的异常存档加载时抬升到下限 */
		setValue('max-hearts', Math.max(12, tempFile.readU32(this.Offsets.MAX_HEARTS)));
		setValue('max-stamina', tempFile.readU32(this.Offsets.MAX_STAMINA));

		setValue('relic-gerudo', tempFile.readU32(this.Offsets.RELIC_GERUDO));
		setValue('relic-goron', tempFile.readU32(this.Offsets.RELIC_GORON));
		setValue('relic-rito', tempFile.readU32(this.Offsets.RELIC_RITO));

		setValue('koroks', tempFile.readU32(this.Offsets.KOROK_SEED_COUNTER));
		setValue('defeated-hinox', tempFile.readU32(this.Offsets.DEFEATED_HINOX_COUNTER));
		setValue('defeated-talus', tempFile.readU32(this.Offsets.DEFEATED_TALUS_COUNTER));
		setValue('defeated-molduga', tempFile.readU32(this.Offsets.DEFEATED_MOLDUGA_COUNTER));
		setValue('playtime',this._timeToString(tempFile.readU32(this.Offsets.PLAYTIME)));


		/* 大师摩托：始终显示该行，若存档中没有对应标记则禁用勾选 */
		var motorcycleCheckbox=document.getElementById('checkbox-motorcycle');
		document.getElementById('row-motorcycle').style.display='flex';
		if(typeof this.Offsets.MOTORCYCLE==='number'){
			motorcycleCheckbox.disabled=false;
			motorcycleCheckbox.checked=!!tempFile.readU32(this.Offsets.MOTORCYCLE);
			motorcycleCheckbox.title='';
		}else{
			motorcycleCheckbox.disabled=true;
			motorcycleCheckbox.checked=false;
			motorcycleCheckbox.title=_('此存档中没有大师摩托数据（DLC2 未解锁）');
		}


		/* coordinates */
		setValue('pos-x', tempFile.readF32(this.Offsets.PLAYER_POSITION));
		setValue('pos-y', tempFile.readF32(this.Offsets.PLAYER_POSITION+8));
		setValue('pos-z', tempFile.readF32(this.Offsets.PLAYER_POSITION+16));

		var map=this._readString(this.Offsets.MAP);
		var mapType=this._readString(this.Offsets.MAPTYPE);
		getField('pos-map').children[0].value=map;
		getField('pos-map').children[0].textContent='* '+this._mapOptionLabel(map)+' *';
		getField('pos-maptype').children[0].value=mapType;
		getField('pos-maptype').children[0].textContent='* '+this._mapOptionLabel(mapType)+' *';
		setValue('pos-map',map)
		setValue('pos-maptype',mapType)

		setValue('pos-x-horse', tempFile.readF32(this.Offsets.HORSE_POSITION));
		setValue('pos-y-horse', tempFile.readF32(this.Offsets.HORSE_POSITION+8));
		setValue('pos-z-horse', tempFile.readF32(this.Offsets.HORSE_POSITION+16));


		/* map pins */
		loadMapPins();


		/* items */
		empty('container-weapons');
		empty('container-bows');
		empty('container-arrows');
		empty('container-shields');
		empty('container-clothes');
		empty('container-materials');
		empty('container-food');
		empty('container-other');

    let out_of_order = []
		var modifiersArray=[0,0,0];
		var modifierSlotMap={weapons:{},bows:{},shields:{}};
		this._modifierSlotMap=modifierSlotMap;
		var search=0; //0:weapons, 1:bows, 2:shields
		var emptyStreak=0;
		for(var i=0; i<this.Constants.MAX_ITEMS; i++){
			var itemNameId=this._loadItemName(i);
			if(itemNameId===''){
				/* 允许物品栏中间存在空洞（Mod 或第三方编辑器产生），只在连续大量空槽后停止 */
				if(++emptyStreak>=32)
					break;
				continue;
			}
			emptyStreak=0;

			var itemCat=this._getItemCategory(itemNameId);
			document.getElementById('container-'+itemCat).appendChild(
				this._createItemRow(i, itemCat)
			);

			if(search===0 && (itemCat==='bows' || itemCat==='arrows')){
				search=1;
			}else if(search===0 && itemCat==='shields'){
				search=2;
			}else if(search===1 && itemCat==='shields'){
				search=2;
			}else if(itemCat!=='weapons' && itemCat!=='bows' && itemCat!=='arrows' && itemCat!=='shields'){
				search=3;
			}

			if(itemCat==='weapons' && search===0){
				modifierSlotMap.weapons[i]=modifiersArray[0]++;
			}else if(itemCat==='bows' && search===1){
				modifierSlotMap.bows[i]=modifiersArray[1]++;
      }else if(itemCat==='arrows'){
			}else if(itemCat==='shields' && search===2){
				modifierSlotMap.shields[i]=modifiersArray[2]++;
			} else if(["weapons", "bows", "shields"].includes(itemCat )) {
          const el = document.getElementById(`container-${itemCat}`).lastChild
          out_of_order.push({itemCat, el})
      }
		}
		/* 只给耐久度输入框挂提示，数值输入框用自身的说明（见 addModifierFlagsToItem） */
		MarcTooltips.add('#container-weapons input[id^="number-item"]',{text:_('耐久度：装备可用的总耐久值'),position:'bottom',align:'right'});
		MarcTooltips.add('#container-bows input[id^="number-item"]',{text:_('耐久度：装备可用的总耐久值'),position:'bottom',align:'right'});
		MarcTooltips.add('#container-shields input[id^="number-item"]',{text:_('耐久度：装备可用的总耐久值'),position:'bottom',align:'right'});
		MarcTooltips.add('#container-arrows input[id^="number-item"]',{text:_('数量'),position:'bottom',align:'right'});
		BOTW_Icons.startLoadingIcons();

		/* modifier column */
		var modifierColumns=['weapon','bow','shield'];
		for(var j=0; j<3; j++){
			var modifierColumn=modifierColumns[j];
			var modifierSlots=Object.keys(modifierSlotMap[modifierColumn+'s']).map(Number).sort(function(a,b){return a-b;});
			for(var k=0; k<modifierSlots.length; k++){
				var i=modifierSlotMap[modifierColumn+'s'][modifierSlots[k]];
				var modifier=tempFile.readU32(this.Offsets['FLAGS_'+modifierColumn.toUpperCase()]+i*8);
				var modifierSelect=select('modifier-'+modifierColumn+'s-'+i, BOTW_Data.MODIFIERS.concat({value:modifier,name:this._toHexInt(modifier)}));
				modifierSelect.value=modifier;

				/* 输入列：不能再硬编码 children[3]——行首新增序号列后列索引会后移，
				   改为按 .row-inputs 找到其外层 columns 列（即原来的 children[3]） */
				var modifierRow=document.getElementById('container-'+modifierColumn+'s').children[i];
				var additional=modifierRow && modifierRow.querySelector('.row-inputs')? modifierRow.querySelector('.row-inputs').parentElement : null;
				if(!additional)
					continue;
				additional.appendChild(modifierSelect);
				var modifierValueInput=inputNumber('modifier-'+modifierColumn+'s-value-'+i, 0, 0xffffffff, tempFile.readU32(this.Offsets['FLAGSV_'+modifierColumn.toUpperCase()]+i*8));
				modifierValueInput.title=_('数值：附加属性的加成值，不是攻击力或耐久度本身。攻击力提升=额外攻击力，耐久力提升=额外耐久度，五连发=每次射出的箭数；0 表示无加成，4294967295 为最大值');
				additional.appendChild(modifierValueInput);
			}
		}

		var modifierValueTip=_('数值：附加属性的加成值，不是攻击力或耐久度本身。攻击力提升=额外攻击力，耐久力提升=额外耐久度，五连发=每次射出的箭数；0 表示无加成，4294967295 为最大值');
		MarcTooltips.add('#container-weapons input[id^="number-modifier-"]',{text:modifierValueTip,position:'bottom',align:'right'});
		MarcTooltips.add('#container-bows input[id^="number-modifier-"]',{text:modifierValueTip,position:'bottom',align:'right'});
		MarcTooltips.add('#container-shields input[id^="number-modifier-"]',{text:modifierValueTip,position:'bottom',align:'right'});

    for(const item of out_of_order) {
      let n = ["weapons", "bows","shields"].indexOf(item.itemCat)
      if(n < 0) { continue }
      let item_num = modifiersArray[n]
      modifiersArray[n] += 1
      let key = `container-${item.itemCat}`
      let cat = item.itemCat.slice(0, -1) // remove trailing 's'
      this.addModifierFlagsToItem(item_num, cat, item.el)
    }


		/* horses */
		for(var i=0; i<6; i++){
			if(i<5){
				setValue('horse'+i+'-name',this._readString64(this.Offsets.HORSE_NAMES, i));
				setValue('horse'+i+'-saddles',this._readString64(this.Offsets.HORSE_SADDLES, i));
				setValue('horse'+i+'-reins',this._readString64(this.Offsets.HORSE_REINS, i));
			}
			var horseType=this._readString64(this.Offsets.HORSE_TYPES, i);
			if(horseType){
				setValue('horse'+i+'-type',horseType);
				this.setHorseRowVisible(i,true);
			}else{
				this.setHorseRowVisible(i,false);
			}
			this.refreshHorseIdentity(i);
		}
		this._resetHorseSelection();


		showTab('home');

		/* scale score */
		setValue('scale-score', BOTWScoreCalculator.calculate());
		resetCompletionismUI();
		updateCompletionCounts();
	},

	/* save function：只把界面修改写回内存缓冲。
	   文件下载由公共 saveChanges() 统一调用 tempFile.save()；
	   此处不能再调一次，否则点一次“保存更改”会触发两次下载/两个保存框 */
	save:function(){
		this._flushToBuffer();
	},
	/* 把界面上的所有修改写入内存中的存档数据（不下载） */
	_flushToBuffer:function(){
		/* STATS */
		tempFile.writeU32(this.Offsets.RUPEES, getValue('rupees'));
		tempFile.writeU32(this.Offsets.MONS, getValue('mons'));
		tempFile.writeU32(this.Offsets.MAX_HEARTS, getValue('max-hearts'));
		tempFile.writeU32(this.Offsets.MAX_STAMINA, getValue('max-stamina'));

		tempFile.writeU32(this.Offsets.RELIC_GERUDO, getValue('relic-gerudo'));
		tempFile.writeU32(this.Offsets.RELIC_GORON, getValue('relic-goron'));
		tempFile.writeU32(this.Offsets.RELIC_RITO, getValue('relic-rito'));
		
		tempFile.writeU32(this.Offsets.KOROK_SEED_COUNTER, getValue('koroks'));
		tempFile.writeU32(this.Offsets.DEFEATED_HINOX_COUNTER, getValue('defeated-hinox'));
		tempFile.writeU32(this.Offsets.DEFEATED_TALUS_COUNTER, getValue('defeated-talus'));
		tempFile.writeU32(this.Offsets.DEFEATED_MOLDUGA_COUNTER, getValue('defeated-molduga'));
		

		/* MOTORCYCLE */
		if(this.Offsets.MOTORCYCLE){
			tempFile.writeU32(this.Offsets.MOTORCYCLE, getField('checkbox-motorcycle').checked?1:0);
		}



		/* COORDINATES */
		tempFile.writeF32(this.Offsets.PLAYER_POSITION, getValue('pos-x'));
		tempFile.writeF32(this.Offsets.PLAYER_POSITION+8, getValue('pos-y'));
		tempFile.writeF32(this.Offsets.PLAYER_POSITION+16, getValue('pos-z'));
		
		this._writeString(this.Offsets.MAP, getValue('pos-map'))
		this._writeString(this.Offsets.MAPTYPE, getValue('pos-maptype'))

		tempFile.writeF32(this.Offsets.HORSE_POSITION, getValue('pos-x-horse'));
		tempFile.writeF32(this.Offsets.HORSE_POSITION+8, getValue('pos-y-horse'));
		tempFile.writeF32(this.Offsets.HORSE_POSITION+16, getValue('pos-z-horse'));


		/* ITEMS */
		var quantityInputs=document.querySelectorAll('[id^="number-item"], [id^="select-item"]');
		for(var i=0; i<quantityInputs.length; i++){
			var itemIndex=parseInt(quantityInputs[i].id.replace(/^(number-item|select-item)/, ''));
			if(!isNaN(itemIndex))
				tempFile.writeU32(this._getItemQuantityOffset(itemIndex), getValue('item'+itemIndex));
		}

		/* modifiers */
		for(var i=0; document.getElementById('select-modifier-weapons-'+i); i++){
			tempFile.writeU32(this.Offsets.FLAGS_WEAPON+i*8, getValue('modifier-weapons-'+i));
			tempFile.writeU32(this.Offsets.FLAGSV_WEAPON+i*8, getValue('modifier-weapons-value-'+i));
		}
		for(var i=0; document.getElementById('select-modifier-bows-'+i); i++){
			tempFile.writeU32(this.Offsets.FLAGS_BOW+i*8, getValue('modifier-bows-'+i));
			tempFile.writeU32(this.Offsets.FLAGSV_BOW+i*8, getValue('modifier-bows-value-'+i));
		}
		for(var i=0; document.getElementById('select-modifier-shields-'+i); i++){
			tempFile.writeU32(this.Offsets.FLAGS_SHIELD+i*8, getValue('modifier-shields-'+i));
			tempFile.writeU32(this.Offsets.FLAGSV_SHIELD+i*8, getValue('modifier-shields-value-'+i));
		}
	},

	/* ---------- 批量选择 / 删除 ---------- */
	_getSelectedItemIndexes:function(cat){
		cat=cat || currentTab;
		var container=document.getElementById('container-'+cat);
		if(!container)
			return [];
		var indexes=[];
		var rows=container.querySelectorAll('.row-items');
		for(var i=0; i<rows.length; i++){
			var checkbox=rows[i].querySelector('input.row-select');
			var nameEl=rows[i].querySelector('.item-name');
			if(checkbox && checkbox.checked && nameEl)
				indexes.push(parseInt(nameEl.id.replace('item-name','')));
		}
		return indexes;
	},
	onRowSelectChange:function(cat){
		cat=cat || currentTab;
		var isArrows=(cat==='arrows');
		var container=document.getElementById('container-'+cat);
		var count=0;
		if(container){
			var rows=container.querySelectorAll('.row-items');
			for(var i=0; i<rows.length; i++){
				var checkbox=rows[i].querySelector('input.row-select');
				if(checkbox && checkbox.checked){
					count++;
					if(rows[i].className.indexOf('selected')===-1)
						rows[i].className+=' selected';
				}else{
					rows[i].className=rows[i].className.replace(' selected','');
				}
			}
		}

		var itemCount=0;
		if(container)
			itemCount=container.querySelectorAll('.row-items').length;

		/* 列表为空时不显示表头；马匹页与箭矢独立表头按各自容器维护 */
		var headerRow=isArrows? document.getElementById('header-arrows') : document.querySelector('#tab-'+cat+' .row-items-header');
		if(headerRow && cat!=='horses')
			headerRow.style.display=(itemCount===0)? 'none':'';
		else if(headerRow && cat==='horses')
			headerRow.style.display='';

		/* 空列表只保留「添加物品」与「一键补齐」：特性/染色下拉等修改类控件有物品后才出现 */
		if(!isArrows){
			var bulkGating={
				'batch-modifier-wrap':{tabs:['weapons','bows','shields'], needItems:true},
				'batch-color-wrap':{tabs:['clothes'], needItems:true},
				'add-all-armor-button':{tabs:['clothes'], needItems:false},
				'add-all-materials-button':{tabs:['materials'], needItems:false},
				'add-all-food-button':{tabs:['food'], needItems:false}
			};
			Object.keys(bulkGating).forEach(function(id){
				var el=document.getElementById(id);
				if(!el)
					return;
				var rule=bulkGating[id];
				var tabOk=rule.tabs.indexOf(cat)!==-1;
				el.style.display=(tabOk && (!rule.needItems || itemCount>0))? 'inline-block':'none';
			});
		}

		/* 全选按钮：列表为空时隐藏，全部勾选时显示「取消全选」 */
		var selectAllButton=document.getElementById(isArrows? 'arrow-select-all-button' : 'select-all-button');
		if(selectAllButton){
			var allSelected=(itemCount>0 && count===itemCount);
			selectAllButton.style.display=(itemCount===0)? 'none':'inline-block';
			selectAllButton.innerText=allSelected? _('取消全选') : _('全选');
		}

		var button=document.getElementById(isArrows? 'arrow-delete-button' : 'batch-delete-button');
		if(button){
			if(itemCount===0){
				button.style.display='none';
			}else{
				button.style.display='inline-block';
				button.disabled=(count===0);
				button.innerText=(count>0)? _('删除所选')+' ('+count+')' : _('删除所选');
			}
		}

		/* 数量类列表：有物品显示「最大化数量」，未勾选时禁用 */
		var maximizeButton=document.getElementById(isArrows? 'arrow-maximize-button' : 'batch-maximize-button');
		if(maximizeButton){
			var isQuantityTab=(isArrows || ['materials','food','other'].indexOf(cat)!==-1);
			if(!isQuantityTab || itemCount===0){
				maximizeButton.style.display='none';
				maximizeButton.disabled=true;
			}else{
				maximizeButton.style.display='inline-block';
				maximizeButton.disabled=(count===0);
			}
		}

		/* 防具列表：有物品显示「升级全部」，未勾选时禁用 */
		if(!isArrows){
			var upgradeButton=document.getElementById('upgrade-armor-button');
			if(upgradeButton){
				if(cat!=='clothes' || itemCount===0){
					upgradeButton.style.display='none';
					upgradeButton.disabled=true;
				}else{
					upgradeButton.style.display='inline-block';
					upgradeButton.disabled=(count===0);
				}
			}

			/* 耐久度按钮：列表为空隐藏，有物品但未勾选时禁用 */
			var isEquipmentTab=(['weapons','bows','shields'].indexOf(cat)!==-1);
			['repair-durability-button','default-durability-button','maximize-durability-button'].forEach(function(id){
				var durabilityButton=document.getElementById(id);
				if(!durabilityButton)
					return;
				if(!isEquipmentTab || itemCount===0){
					durabilityButton.style.display='none';
					durabilityButton.disabled=true;
				}else{
					durabilityButton.style.display='inline-block';
					durabilityButton.disabled=(count===0);
				}
			});
		}

		/* 全选框与行内勾选保持同步：列表为空或未全选时取消勾选 */
		var selectAllCheckbox=headerRow? headerRow.querySelector('.select-all-items') : null;
		if(selectAllCheckbox)
			selectAllCheckbox.checked=(itemCount>0 && count===itemCount);
		this.refreshAddAllButtons();
	},
	selectAllItems:function(checked,cat){
		cat=cat || currentTab;
		var container=document.getElementById('container-'+cat);
		if(!container)
			return;
		var rows=container.querySelectorAll('.row-items');
		for(var i=0; i<rows.length; i++){
			var checkbox=rows[i].querySelector('input.row-select');
			if(checkbox)
				checkbox.checked=!!checked;
		}
		this.onRowSelectChange(cat);
	},
	/* 重新载入列表后恢复之前的勾选状态 */
	_restoreItemSelection:function(indexes){
		var container=document.getElementById('container-'+currentTab);
		if(!container)
			return;
		var rows=container.querySelectorAll('.row-items');
		for(var i=0; i<rows.length; i++){
			var checkbox=rows[i].querySelector('input.row-select');
			var nameEl=rows[i].querySelector('.item-name');
			if(checkbox && nameEl)
				checkbox.checked=(indexes.indexOf(parseInt(nameEl.id.replace('item-name','')))!==-1);
		}
		this.onRowSelectChange();
	},
	/* 全选按钮：已全选时再次点击取消全选 */
	toggleSelectAllItems:function(cat){
		cat=cat || currentTab;
		var container=document.getElementById('container-'+cat);
		if(!container)
			return;
		var rows=container.querySelectorAll('.row-items');
		var allSelected=(rows.length>0);
		for(var i=0; i<rows.length; i++){
			var checkbox=rows[i].querySelector('input.row-select');
			if(checkbox && !checkbox.checked){
				allSelected=false;
				break;
			}
		}
		this.selectAllItems(!allSelected,cat);
	},
	/* 一键把所选物品的数量拉满 */
	maximizeSelectedQuantities:function(cat){
		cat=cat || currentTab;
		var container=document.getElementById('container-'+cat);
		if(!container)
			return;
		var rows=container.querySelectorAll('.row-items');
		var count=0;
		for(var i=0; i<rows.length; i++){
			var checkbox=rows[i].querySelector('input.row-select');
			if(!checkbox || !checkbox.checked)
				continue;

			/* 唯一样式的物品（希卡之石等）不修改数量 */
			var nameEl=rows[i].querySelector('.item-name');
			if(nameEl){
				var itemId=this._loadItemName(parseInt(nameEl.id.replace('item-name','')));
				if(cat==='other' && BOTW_STACKABLE_KEY_ITEMS.indexOf(itemId)===-1)
					continue;
			}

			var input=rows[i].querySelector('input[id^="number-item"]');
			if(input && typeof input.maxValue==='number' && String(input.value)!==String(input.maxValue)){
				input.value=input.maxValue;
				count++;
			}
		}
		if(count)
			this.showToast(_('已最大化 ')+count+_(' 件物品的数量'));
		else
			this.showToast(_('所选物品没有数量可修改'));
	},
	/* 重要物品唯一性：英雄技能整组、其它不可叠加的重要物品，已存在时视为冲突
	   skipItemIndex 用于编辑某一行时排除自身，避免当前物品被自己的排他规则禁用 */
	_isKeyItemConflict:function(itemId, skipItemIndex){
		var championSkill=this._getChampionSkill(itemId);
		if(championSkill)
			return this._existsChampionSkill(championSkill, skipItemIndex);
		if(!this._isUniqueKeyItem(itemId))
			return false;
		return this._existsKeyItem(itemId, skipItemIndex);
	},
	/* 刷新行内物品选择下拉的禁用状态：已添加的唯一重要物品与同组英雄技能不可再选 */
	_updateUniqueOptionStates:function(skipItemIndex){
		if(!this.selectItem || !this.selectItem.categories)
			return;
		var group=this.selectItem.categories.other;
		if(!group || !group.children)
			return;
		for(var i=0; i<group.children.length; i++){
			var opt=group.children[i];
			opt.disabled=!!this._isKeyItemConflict(opt.value, skipItemIndex);
		}
	},
	/* 是否为唯一（不可重复添加）的重要物品 */
	_isUniqueKeyItem:function(itemId){
		return this._getItemCategory(itemId)==='other' && BOTW_STACKABLE_KEY_ITEMS.indexOf(itemId)===-1;
	},
	/* 该重要物品是否已存在于列表中 */
	_existsKeyItem:function(itemId, skipItemIndex){
		var container=document.getElementById('container-other');
		if(!container)
			return false;
		var rows=container.querySelectorAll('.row-items');
		for(var i=0; i<rows.length; i++){
			var nameEl=rows[i].querySelector('.item-name');
			if(!nameEl)
				continue;
			var itemIndex=parseInt(nameEl.id.replace('item-name',''));
			if(typeof skipItemIndex==='number' && itemIndex===skipItemIndex)
				continue;
			if(this._loadItemName(itemIndex)===itemId)
				return true;
		}
		return false;
	},
	/* 返回物品所属的英雄技能组（原版/加强版），不是英雄技能则返回 null */
	_getChampionSkill:function(itemId){
		for(var i=0; i<BOTW_CHAMPION_SKILLS.length; i++){
			if(BOTW_CHAMPION_SKILLS[i].normal===itemId || BOTW_CHAMPION_SKILLS[i].plus===itemId)
				return BOTW_CHAMPION_SKILLS[i];
		}
		return null;
	},
	/* 该技能组是否已存在于重要物品列表（可跳过指定物品序号） */
	_existsChampionSkill:function(group, skipItemIndex){
		var container=document.getElementById('container-other');
		if(!container)
			return false;
		var rows=container.querySelectorAll('.row-items');
		for(var i=0; i<rows.length; i++){
			var nameEl=rows[i].querySelector('.item-name');
			if(!nameEl)
				continue;
			var itemIndex=parseInt(nameEl.id.replace('item-name',''));
			if(typeof skipItemIndex==='number' && itemIndex===skipItemIndex)
				continue;
			var itemId=this._loadItemName(itemIndex);
			if(itemId===group.normal || itemId===group.plus)
				return true;
		}
		return false;
	},
	/* 在当前分类的下拉列表中前进一项（到末尾后回到第一项） */
	_advanceItemSelect:function(cat){
		cat=cat || currentTab;
		var options=this.selectItem.options;
		var optGroup=this.selectItem.categories[cat];
		var groupStart=-1, groupEnd=-1;
		for(var i=0; i<options.length; i++){
			if(options[i].parentElement===optGroup){
				if(groupStart===-1)
					groupStart=i;
				groupEnd=i;
			}
		}
		if(groupStart===-1)
			return this.selectItem.value;

		var groupSize=groupEnd-groupStart+1;
		var offset=(this.selectItem.selectedIndex-groupStart+1)%groupSize;
		if(offset<0)
			offset+=groupSize;
		this.selectItem.value=options[groupStart+offset].value;
		return this.selectItem.value;
	},
	/* 英雄技能行内按钮：原版与加强版互相切换 */
	toggleChampionSkill:function(i){
		this._flushToBuffer();

		var currentId=this._loadItemName(i);
		var group=this._getChampionSkill(currentId);
		if(!group)
			return;
		var targetId=(currentId===group.plus)? group.normal : group.plus;
		/* 目标版本已存在时不再重复写入 */
		if(this._existsChampionSkill(group, i))
			return;

		var selectedIndexes=this._getSelectedItemIndexes('other');
		this._writeItemName(i, targetId);
		this.load();
		showTab('other');
		this._restoreItemSelection(selectedIndexes);
		this.showToast(targetId===group.plus ? (_('已升级 ')+1+_(' 个英雄技能')) : (_('已降级 ')+1+_(' 个英雄技能')));
	},
	/* 右下角提示 */
	showToast:function(msg){
		var container=document.getElementById('toasts-container');
		if(!container){
			container=document.createElement('div');
			container.id='toasts-container';
			document.body.appendChild(container);
		}
		var toast=document.createElement('div');
		toast.className='toast';
		toast.textContent=msg;
		container.appendChild(toast);
		window.setTimeout(function(){
			if(toast.parentElement)
				toast.parentElement.removeChild(toast);
		}, 3000);
	},
	/* 同名防具按 ★ 数量分组，返回「任意等级 → 最高等级」的物品 ID 映射 */
	_buildArmorUpgradeMap:function(){
		var groups={};
		BOTW_Data.Translations.forEach(function(group){
			if(group.id!=='clothes')
				return;
			Object.keys(group.items).forEach(function(itemId){
				var name=group.items[itemId].replace(/\(v[\d.]+\)\s*$/,'').trim();
				var stars=(name.match(/★/g) || []).length;
				var base=name.replace(/★/g,'').replace(/\s+/g,'');
				if(!groups[base])
					groups[base]=[];
				groups[base].push({id:itemId, stars:stars});
			});
		});

		var map={};
		Object.keys(groups).forEach(function(base){
			var list=groups[base].sort(function(a, b){ return a.stars-b.stars; });
			/* 只有一个等级（本身无法升级）的防具不参与升级 */
			if(list.length<2)
				return;
			var top=list[list.length-1].id;
			for(var i=0; i<list.length; i++)
				if(list[i].id!==top)
					map[list[i].id]=top;
		});
		return map;
	},
	/* 一键升级所选的防具（★ 等级 +1） */
	upgradeSelectedClothes:function(){
		var indexes=this._getSelectedItemIndexes('clothes');
		if(!indexes.length)
			return;

		var map=this._buildArmorUpgradeMap();
		this._flushToBuffer();

		var changed=0;
		for(var i=0; i<indexes.length; i++){
			var currentId=this._loadItemName(indexes[i]);
			var nextId=map[currentId];
			if(nextId && nextId!==currentId){
				this._writeItemName(indexes[i], nextId);
				changed++;
			}
		}

		var tab=currentTab;
		this.load();
		showTab(tab);
		this._restoreItemSelection(indexes);
		this.showToast(_('已升级 ')+changed+_(' 件防具'));
	},
	deleteSelected:function(cat){
		cat=cat || currentTab;
		var indexes=this._getSelectedItemIndexes(cat);
		if(!indexes.length)
			return;

		var self=this;
		MarcDialogs.confirm(_('确定删除所选的 ')+indexes.length+_(' 件物品吗？'), function(){
			self._flushToBuffer();

			var flagKeys={weapons:'WEAPON', bows:'BOW', shields:'SHIELD'};

			/* 读取附加属性（只统计真实装备；箭矢虽然位于 bows 页，但没有属性槽） */
			var modifiers={weapons:[], bows:[], shields:[]};
			for(var i=0; i<self.Constants.MAX_ITEMS; i++){
				var equipmentName=self._loadItemName(i);
				if(equipmentName==='')
					break;
				var equipmentCat=self._getEquipmentCategory(equipmentName);
				if(!equipmentCat)
					continue;
				var key=flagKeys[equipmentCat];
				var p=modifiers[equipmentCat].length;
				modifiers[equipmentCat].push({
					flag:tempFile.readU32(self.Offsets['FLAGS_'+key]+p*8),
					value:tempFile.readU32(self.Offsets['FLAGSV_'+key]+p*8)
				});
			}

			/* 收集物品（含附加属性） */
			var items=[], counters={weapons:0, bows:0, shields:0};
			for(var i=0; i<self.Constants.MAX_ITEMS; i++){
				var name=self._loadItemName(i);
				if(name==='')
					break;
				var item={
					name:name,
					quantity:tempFile.readU32(self._getItemQuantityOffset(i))
				};
				var equipmentCat=self._getEquipmentCategory(name);
				if(equipmentCat && modifiers[equipmentCat][counters[equipmentCat]]){
					item.flag=modifiers[equipmentCat][counters[equipmentCat]].flag;
					item.flagValue=modifiers[equipmentCat][counters[equipmentCat]].value;
				}
				if(equipmentCat)
					counters[equipmentCat]++;
				items.push(item);
			}

			/* 记录被删物品中的鞍/韁：删除后需清空马匹槽里的对应选择（马匹保留） */
			var removedTackNames=indexes.map(function(idx){
				return items[idx] && self._isHorseTackId(items[idx].name)? items[idx].name : null;
			}).filter(Boolean);

			var remaining=[];
			for(var i=0; i<items.length; i++){
				if(indexes.indexOf(i)===-1)
					remaining.push(items[i]);
			}

			/* 清空 */
			for(var i=0; i<self.Constants.MAX_ITEMS; i++){
				self._writeItemName(i, '');
				tempFile.writeU32(self._getItemQuantityOffset(i), 0);
			}
			['weapons','bows','shields'].forEach(function(cat){
				var key=flagKeys[cat];
				for(var p=0; p<self.Constants.MAX_ITEMS; p++){
					tempFile.writeU32(self.Offsets['FLAGS_'+key]+p*8, 0);
					tempFile.writeU32(self.Offsets['FLAGSV_'+key]+p*8, 0);
				}
			});

			/* 写回剩余物品 */
			var positions={weapons:0, bows:0, shields:0};
			for(var i=0; i<remaining.length; i++){
				var item=remaining[i];
				self._writeItemName(i, item.name);
				tempFile.writeU32(self._getItemQuantityOffset(i), item.quantity);

				var equipmentCat=self._getEquipmentCategory(item.name);
				if(item.flag!==undefined && equipmentCat){
					var key=flagKeys[equipmentCat];
					var p=positions[equipmentCat]++;
					tempFile.writeU32(self.Offsets['FLAGS_'+key]+p*8, item.flag);
					tempFile.writeU32(self.Offsets['FLAGSV_'+key]+p*8, item.flagValue);
				}
			}

			var tab=currentTab;
			MarcDialogs.close();
			self.load();
			showTab(tab);
				self.onRowSelectChange(cat);
			/* 鞍/韁物品被删：清空所有马匹上对它的选择（load 已重建，这里直接改缓冲+下拉） */
			removedTackNames.forEach(function(tackName){
				try{ self._clearHorseRefsToTack(tackName); }catch(e){ console.error(e); }
			});
		});
	},

	/* ---------- 每行独立管理 ---------- */
	_closeRowMenus:function(){
		var menus=document.querySelectorAll('.row-actions-menu.open');
		for(var i=0; i<menus.length; i++)
			menus[i].className=menus[i].className.replace(' open','');
	},
	toggleRowMenu:function(evt, i){
		if(evt)
			evt.stopPropagation();
		var menu=document.getElementById('row-actions-menu'+i);
		if(!menu)
			return;
		var isOpen=menu.className.indexOf('open')!==-1;
		this._closeRowMenus();
		if(!isOpen)
			menu.className+=' open';
	},
	_restoreRowValues:function(i){
		var rowEl=this._getItemRowElement(i);
		if(!rowEl || !this._getEquipmentCategory(this._loadItemName(i)))
			return;
		var durability=rowEl.querySelector('input[id^="number-item"]');
		if(durability)
			durability.value=this._getDefaultDurability(this._loadItemName(i));
		var modifierValue=rowEl.querySelector('input[id^="number-modifier-"]');
		if(modifierValue)
			modifierValue.value=0;
	},
	restoreItemDurability:function(i){
		this._closeRowMenus();
		this._restoreRowValues(i);
	},
	setInfiniteDurability:function(i){
		this._closeRowMenus();
		var itemNameId=this._loadItemName(i);
		var cat=this._getEquipmentCategory(itemNameId);
		if(!cat)
			return;
		var rowEl=this._getItemRowElement(i);
		if(!rowEl)
			return;

		var position=this._getEquipmentPosition(cat,rowEl);
		var modifierSelect=document.getElementById('select-modifier-'+cat+'-'+position);
		var modifierValue=rowEl.querySelector('input[id^="number-modifier-"]');
		var durability=rowEl.querySelector('input[id^="number-item"]');

		/* 耐久力提升 ★ + 极大数值，等价于无限耐久 */
		if(modifierSelect)
			modifierSelect.value=0x80000002;
		if(modifierValue)
			modifierValue.value=2100000000;
		if(durability && typeof durability.maxValue==='number')
			durability.value=durability.maxValue;
	},
	/* 复制武器/弓/盾：在物品数组末尾第一个空槽写入同名装备，
	   连同耐久值与该分类的附加属性（FLAGS/FLAGSV）一起拷贝，随后整体重载列表 */
	duplicateItem:function(i){
		this._closeRowMenus();
		var name=this._loadItemName(i);
		if(!name)
			return;
		var cat=this._getEquipmentCategory(name);
		var flagKey={weapons:'WEAPON', bows:'BOW', shields:'SHIELD'}[cat];
		if(!flagKey)
			return;

		/* 先把界面上尚未写回的修改（耐久/附加属性等）同步进内存 */
		this._flushToBuffer();

		/* 名称数组连续存放，第一个空槽即追加位置（游戏要求无空洞） */
		var total=0;
		while(total<this.Constants.MAX_ITEMS && this._loadItemName(total)!=='')
			total++;
		if(total>=this.Constants.MAX_ITEMS){
			this.showToast(_('物品栏已满，无法复制'));
			return;
		}

		/* 附加属性数组按分类各自顺序编号，序号=全局物品序列中该分类出现的次数 */
		var srcPos=0, dstPos=0;
		for(var j=0;j<total;j++){
			if(this._getEquipmentCategory(this._loadItemName(j))===cat){
				if(j<i)
					srcPos++;
				dstPos++;
			}
		}

		var dest=total;
		this._writeItemName(dest, name);
		tempFile.writeU32(this._getItemQuantityOffset(dest), tempFile.readU32(this._getItemQuantityOffset(i)));
		tempFile.writeU32(this.Offsets['FLAGS_'+flagKey]+dstPos*8, tempFile.readU32(this.Offsets['FLAGS_'+flagKey]+srcPos*8));
		tempFile.writeU32(this.Offsets['FLAGSV_'+flagKey]+dstPos*8, tempFile.readU32(this.Offsets['FLAGSV_'+flagKey]+srcPos*8));

		var tab=currentTab;
		this.load();
		showTab(tab);
		this.showToast(_('已复制装备，请点击“保存更改”写回存档'));
	},
	deleteItem:function(i){
		this._closeRowMenus();
		var self=this;
		MarcDialogs.confirm(_('确定删除这件物品吗？'), function(){
			self._flushToBuffer();

			var total=0;
			while(total<self.Constants.MAX_ITEMS && self._loadItemName(total)!=='')
				total++;
			if(total===0){
				MarcDialogs.close();
				return;
			}

			/* 先记录被删物品与其真实装备槽位；名称前移后再读取就变成后一件物品了 */
			var removedName=self._loadItemName(i);
			var removedCat=self._getEquipmentCategory(removedName);
			var flagKey={weapons:'WEAPON', bows:'BOW', shields:'SHIELD'}[removedCat];
			var rowEl=self._getItemRowElement(i);
			var equipmentPosition=-1, equipmentCount=0;
			if(flagKey && rowEl){
				var container=document.getElementById('container-'+removedCat);
				var rows=container? container.querySelectorAll('.row-items') : [];
				for(var r=0; r<rows.length; r++){
					var nameEl=rows[r].querySelector('.item-name');
					if(!nameEl)
						continue;
					var rowItemIndex=parseInt(nameEl.id.replace('item-name',''),10);
					if(self._getEquipmentCategory(self._loadItemName(rowItemIndex))!==removedCat)
						continue;
					if(rows[r]===rowEl)
						equipmentPosition=equipmentCount;
					equipmentCount++;
				}
			}

			/* 后面的物品依次前移，避免存档出现空位 */
			for(var j=i; j<total-1; j++){
				self._writeItemName(j, self._loadItemName(j+1));
				tempFile.writeU32(self._getItemQuantityOffset(j), tempFile.readU32(self._getItemQuantityOffset(j+1)));
			}
			if(flagKey && equipmentPosition>=0){
				for(var j=equipmentPosition; j<equipmentCount-1; j++){
					tempFile.writeU32(self.Offsets['FLAGS_'+flagKey]+j*8, tempFile.readU32(self.Offsets['FLAGS_'+flagKey]+(j+1)*8));
					tempFile.writeU32(self.Offsets['FLAGSV_'+flagKey]+j*8, tempFile.readU32(self.Offsets['FLAGSV_'+flagKey]+(j+1)*8));
				}
				tempFile.writeU32(self.Offsets['FLAGS_'+flagKey]+(equipmentCount-1)*8, 0);
				tempFile.writeU32(self.Offsets['FLAGSV_'+flagKey]+(equipmentCount-1)*8, 0);
			}

			self._writeItemName(total-1, '');
			tempFile.writeU32(self._getItemQuantityOffset(total-1), 0);

			var tab=currentTab;
			MarcDialogs.close();
			self.load();
			showTab(tab);
			/* 行内删除的是鞍/韁物品：清空马匹上的对应选择，马匹保留 */
			if(self._isHorseTackId(removedName)){
				try{ self._clearHorseRefsToTack(removedName); }catch(e){ console.error(e); }
			}
		});
	}
}





/* TABS */
var availableTabs=['home','weapons','bows','shields','clothes','materials','food','other','horses','master'];


var currentTab;
var lastAddedItemIndex={};
function showTab(newTab){
	currentTab=newTab;
	for(var i=0; i<availableTabs.length; i++){
		document.getElementById('tab-button-'+availableTabs[i]).className=currentTab===availableTabs[i]?'tab-button active':'tab-button';
		document.getElementById('tab-'+availableTabs[i]).style.display=currentTab===availableTabs[i]?'block':'none';
	}

	/* 弓与箭矢同页但分开管理：通用底部按钮条仅在弓列表下显示并限制在该 section 内 */
	var sharedToolbar=document.getElementById('add-item-button');
	var sharedAnchor=document.getElementById('item-toolbar-anchor');
	var bowsToolbarSlot=document.getElementById('bows-toolbar-slot');
	if(sharedToolbar){
		if(newTab==='bows' && bowsToolbarSlot)
			bowsToolbarSlot.appendChild(sharedToolbar);
		else if(sharedAnchor && sharedAnchor.parentNode)
			sharedAnchor.parentNode.insertBefore(sharedToolbar,sharedAnchor.nextSibling);
	}
	var mainAddButton=document.getElementById('add-item-main-button');
	if(mainAddButton)
		mainAddButton.innerText=(newTab==='bows')? _('添加弓') : _('添加物品');
	
	/* 可见时用 flex（与 zelda-botw.css 的 #add-item-button 一致），
	   否则内联 block 会覆盖 CSS flex，导致按钮 order 重排失效 */
	document.getElementById('add-item-button').style.display=(newTab==='home' || newTab==='horses' || newTab==='master')? 'none':'flex';

	/* 批量修改特性下拉仅武器/弓箭/盾牌页显示 */
	var batchModifierWrap=document.getElementById('batch-modifier-wrap');
	if(batchModifierWrap)
		batchModifierWrap.style.display=(newTab==='weapons' || newTab==='bows' || newTab==='shields')? 'inline-block':'none';

	/* 批量染色下拉与一键补齐防具按钮仅防具页显示 */
	var batchColorWrap=document.getElementById('batch-color-wrap');
	if(batchColorWrap)
		batchColorWrap.style.display=(newTab==='clothes')? 'inline-block':'none';
	var addAllArmorButton=document.getElementById('add-all-armor-button');
	if(addAllArmorButton)
		addAllArmorButton.style.display=(newTab==='clothes')? 'inline-block':'none';
	var addAllMaterialsButton=document.getElementById('add-all-materials-button');
	if(addAllMaterialsButton)
		addAllMaterialsButton.style.display=(newTab==='materials')? 'inline-block':'none';
	var addAllFoodButton=document.getElementById('add-all-food-button');
	if(addAllFoodButton)
		addAllFoodButton.style.display=(newTab==='food')? 'inline-block':'none';

	var repairButton=document.getElementById('repair-durability-button');
	if(repairButton)
		repairButton.style.display=(newTab==='weapons' || newTab==='bows' || newTab==='shields')? 'inline-block':'none';

	var maximizeDurabilityButton=document.getElementById('maximize-durability-button');
	if(maximizeDurabilityButton)
		maximizeDurabilityButton.style.display=(newTab==='weapons' || newTab==='bows' || newTab==='shields')? 'inline-block':'none';

	if(SavegameEditor.onRowSelectChange)
		SavegameEditor.onRowSelectChange();
	if(newTab==='bows' && SavegameEditor.onRowSelectChange)
		SavegameEditor.onRowSelectChange('arrows');

	if(newTab==='master'){
		if(BOTWMasterEditor.isLoaded())
			BOTWMasterEditor.refreshResults();
		else
			BOTWMasterEditor.loadHashes();
	}
}



/*
function setValueByHash(hash, val){
	var offset=SavegameEditor._searchHash(hash);
	if(offset){
		if(val.length && val.length===3){
			SavegameEditor._writeValue(offset, val[0]);
			SavegameEditor._writeValue(offset, val[1], 1);
			SavegameEditor._writeValue(offset, val[2], 2);
		}else if(typeof val==='string'){
			SavegameEditor._writeString64(offset, val);
		}else{
			SavegameEditor._writeValue(offset, val);
		}
	}else{
		alert('invalid hash '+SavegameEditor._toHexInt(hash));
	}
}*/

function setBooleans(hashTable, counterElement){
	var counter=0;
	for(var i=0;i<hashTable.length; i++){
		var offset=SavegameEditor._searchHash(hashTable[i]);
		if(offset && !tempFile.readU32(offset+4)){
			tempFile.writeU32(offset+4, 1);
			counter++;
		}
	}

	if(counterElement)
		setValue(counterElement, parseInt(getValue(counterElement))+counter);
	return counter;
}

/* 统计布尔型标记中已完成的条目数 */
function countBooleans(hashTable){
	var count=0;
	for(var i=0;i<hashTable.length; i++){
		var offset=SavegameEditor._searchHash(hashTable[i]);
		if(typeof offset==='number' && tempFile.readU32(offset+4))
			count++;
	}
	return count;
}
/* 统计海拉鲁图鉴：已解锁条目数 / 存档中实际存在的条目数
   0xffffffff 表示官方照片，同样计入已解锁 */
function countCompendiumEntries(){
	var unlocked=0, total=0;
	for(var i=0;i<BOTW_Data.PICTURE_BOOK_SIZE.length; i++){
		var offset=SavegameEditor._searchHash(BOTW_Data.PICTURE_BOOK_SIZE[i]);
		if(typeof offset!=='number')
			continue;
		total++;
		if(tempFile.readU32(offset+4)!==0)
			unlocked++;
	}
	return {unlocked:unlocked, total:total};
}
function _setSpanText(id, text){
	var elem=document.getElementById(id);
	if(elem)
		elem.textContent=text;
}
/* ===== 完成度卡片交互（参考王国之泪编辑器） ===== */
var botwCompletionState={
	unlocked:{}, /* 分类 -> true：显示「初始化」 */
	pinned:{}    /* 分类 -> true：显示「取消标记」 */
};
function resetCompletionismUI(){
	botwCompletionState.unlocked={};
	botwCompletionState.pinned={};
}
/* 渲染一项完成度计数与进度条（span-<category>-counter） */
function _refreshCompletionCounter(category, val, max){
	var field=document.getElementById('span-'+category+'-counter');
	if(!field)
		return;
	val=parseInt(val,10) || 0;
	max=parseInt(max,10) || 0;
	field.innerHTML=val+'<small>/'+max+'</small>';
	var percentage=max>0? Math.min(100, Math.max(0, Math.round(val/max*100))) : 0;
	var progressBar=document.createElement('div');
	progressBar.className='progress-bar';
	progressBar.title=percentage+'%';
	var progress=document.createElement('div');
	progress.className=percentage>=100? 'progress complete' : 'progress';
	progress.style.width=percentage+'%';
	progressBar.appendChild(progress);
	field.appendChild(progressBar);
}
/* 读取某一完成度分类是否已全部完成 */
function _isCompletionCategoryComplete(category){
	var el=document.getElementById('span-'+category+'-counter');
	if(!el)
		return false;
	var m=(el.textContent || '').replace(/\s+/g,'').match(/(\d+)\/(\d+)/);
	return !!m && parseInt(m[1],10)>=parseInt(m[2],10);
}
/* 刷新完成度卡片的成对按钮显隐与禁用态 */
function refreshCompletionismButtons(){
	if(typeof document==='undefined' || !document.querySelectorAll)
		return;
	var cards=document.querySelectorAll('[data-completion-card]');
	for(var i=0; i<cards.length; i++){
		var card=cards[i];
		var category=card.getAttribute('data-completion-card');
		var complete=_isCompletionCategoryComplete(category);
		/* 进度已满额（含加载存档时即已完成）或已点击过解锁全部，均显示「初始化」 */
		var unlocked=!!botwCompletionState.unlocked[category] || complete;
		var rowButtons=card.querySelectorAll('[data-completion-unlock]');
		for(var j=0; j<rowButtons.length; j++){
			var b=rowButtons[j];
			var isOn=b.getAttribute('data-toggle-state')==='on';
			b.classList.toggle('is-complete', unlocked!==isOn);
		}
		var pinActions=card.querySelector('.completionism-pin-actions');
		if(!pinActions)
			continue;
		var pinned=!!botwCompletionState.pinned[category];
		/* 仅处理成对状态按钮；底部静态功能按钮（如图鉴的「自拍换官方照」）不参与显隐与禁用 */
		var pinButtons=pinActions.querySelectorAll('button[data-toggle-state]');
		if(pinButtons.length)
			pinActions.classList.toggle('is-disabled', complete);
		for(var k=0; k<pinButtons.length; k++){
			var pb=pinButtons[k];
			var pbOn=pb.getAttribute('data-toggle-state')==='on';
			pb.classList.toggle('is-complete', pinned!==pbOn);
			/* 该分类全部完成后「在地图上标记」不可选；已标记时保留「取消标记」以便清理 */
			pb.disabled=complete && !pbOn;
		}
	}
}
/* 按分类清除该分类添加的地图图钉 */
function clearCompletionCategoryPins(category){
	var ICONS=SavegameEditor.Constants.ICON_TYPES;
	switch(category){
		case 'koroks':
			return clearCategoryMapPins(BOTW_Data.KOROKS, ICONS.LEAF);
		case 'hinox':
			return clearCategoryMapPins(BOTW_Data.DEFEATED_HINOX, ICONS.SKULL);
		case 'talus':
			return clearCategoryMapPins(BOTW_Data.DEFEATED_TALUS, ICONS.SHIELD);
		case 'molduga':
			return clearCategoryMapPins(BOTW_Data.DEFEATED_MOLDUGA, ICONS.CHEST);
		case 'locations':
			return clearCategoryMapPins(BOTW_Data.LOCATIONS, ICONS.STAR);
	}
	return 0;
}
/* 点击成对文字按钮：解锁/初始化按钮先由行内 onclick 执行实际操作，
   事件冒泡到 document 时再切换显示状态；点击「解锁全部」会撤销该分类已有标记 */
function _completionismDocumentClick(evt){
	var btn=evt.target;
	if(!btn || btn.nodeName!=='BUTTON')
		return;
	var unlockCategory=btn.getAttribute('data-completion-unlock');
	if(unlockCategory){
		var initClicked=btn.getAttribute('data-toggle-state')==='on';
		if(initClicked){
			botwCompletionState.unlocked[unlockCategory]=false;
			botwCompletionState.pinned[unlockCategory]=false;
		}else{
			botwCompletionState.unlocked[unlockCategory]=true;
			if(botwCompletionState.pinned[unlockCategory]){
				botwCompletionState.pinned[unlockCategory]=false;
				clearCompletionCategoryPins(unlockCategory);
				loadMapPins();
				updateCompletionCounts();
			}
		}
		refreshCompletionismButtons();
		return;
	}
	var pinCategory=btn.getAttribute('data-completion-pin');
	if(pinCategory){
		var cancelClicked=btn.getAttribute('data-toggle-state')==='on';
		botwCompletionState.pinned[pinCategory]=!cancelClicked;
		refreshCompletionismButtons();
	}
}
if(typeof document!=='undefined' && document.addEventListener)
	document.addEventListener('click', _completionismDocumentClick, false);

/* 刷新首页「完成度」与「履历」中的进度数值 */
function updateCompletionCounts(){
	var koroks=parseInt(getValue('koroks')) || 0;
	var hinox=parseInt(getValue('defeated-hinox')) || 0;
	var talus=parseInt(getValue('defeated-talus')) || 0;
	var molduga=parseInt(getValue('defeated-molduga')) || 0;
	var locations=countBooleans(BOTW_Data.LOCATIONS);
	var compendium=countCompendiumEntries();

	_refreshCompletionCounter('koroks', koroks, BOTW_Data.KOROKS.length);
	_refreshCompletionCounter('hinox', hinox, BOTW_Data.DEFEATED_HINOX.length);
	_refreshCompletionCounter('talus', talus, BOTW_Data.DEFEATED_TALUS.length);
	_refreshCompletionCounter('molduga', molduga, BOTW_Data.DEFEATED_MOLDUGA.length);
	_refreshCompletionCounter('locations', locations, BOTW_Data.LOCATIONS.length);
	_refreshCompletionCounter('compendium', compendium.unlocked, compendium.total);
	_setSpanText('count-map-pins', (typeof mapPinCount==='number'? mapPinCount:0)+'/'+MAX_MAP_PINS);

	refreshCompletionismButtons();

	/* 履历：难度评分 + 击败统计（王国之泪的履历积分在旷野之息中对应难度评分） */
	_setSpanText('history-score', BOTWScoreCalculator.calculate());
	_setSpanText('history-enemies', hinox+talus+molduga);
	_setSpanText('history-compendium', compendium.unlocked+'/'+compendium.total);
	_setSpanText('history-locations', locations+'/'+BOTW_Data.LOCATIONS.length);
}

/* 清除布尔型标记（写 0 表示恢复为未完成状态） */
function clearBooleans(hashTable){
	var count=0;
	for(var i=0;i<hashTable.length; i++){
		var offset=SavegameEditor._searchHash(hashTable[i]);
		if(typeof offset==='number' && tempFile.readU32(offset+4)){
			tempFile.writeU32(offset+4, 0);
			count++;
		}
	}
	return count;
}
/* 清除某一完成度分类在地图上添加的图钉：按图标类型 + 坐标匹配，避免误删手动放置的标记 */
function clearCategoryMapPins(hashTable, icon){
	if(!BOTW_Data.COORDS || typeof SavegameEditor.Offsets.MapApp_MapIconNo!=='number' || typeof SavegameEditor.Offsets.MapApp_MapIconPos!=='number')
		return 0;
	var coords=[];
	for(var h=0; h<hashTable.length; h++){
		var l=BOTW_Data.COORDS[hashTable[h]];
		if(l)
			coords.push(l);
	}
	if(!coords.length)
		return 0;

	/* 每个图钉占 1 个图标槽（8 字节）与 3 个坐标槽（3×8=24 字节） */
	var cleared=0;
	var iconBase=SavegameEditor.Offsets.MapApp_MapIconNo-4;
	var posBase=SavegameEditor.Offsets.MapApp_MapIconPos-4;
	for(var i=0;; i++){
		var iconOffset=iconBase+8*i;
		if(tempFile.readU32(iconOffset)!==SavegameEditor.Headers.MapApp_MapIconNo)
			break;
		var posOffset=posBase+24*i;
		if(tempFile.readU32(iconOffset+4)!==icon || tempFile.readU32(posOffset)!==SavegameEditor.Headers.MapApp_MapIconPos)
			continue;
		var x=tempFile.readF32(posOffset+4);
		var y=tempFile.readF32(posOffset+12);
		var z=tempFile.readF32(posOffset+20);
		for(var c=0; c<coords.length; c++){
			var pt=coords[c];
			if(Math.abs(x-pt[0])<0.01 && Math.abs(y-pt[1])<0.01 && Math.abs(z-pt[2])<0.01){
				tempFile.writeU32(iconOffset+4, 0xffffffff);
				tempFile.writeF32(posOffset+4, -100000);
				tempFile.writeF32(posOffset+12, 0);
				tempFile.writeF32(posOffset+20, 0);
				cleared++;
				break;
			}
		}
	}
	if(cleared)
		loadMapPins();
	return cleared;
}
/* 首页完成度操作统一写入内存存档并弹右下角提示（与王国之泪编辑器一致），不弹确认框 */
function _showCompletionToast(message){
	if(typeof SavegameEditor!=='undefined' && SavegameEditor.showToast)
		SavegameEditor.showToast(message);
}
/* 清除克洛格的果实进度：果实数量、克洛格标记一起归零 */
function clearKoroks(){
	var cleared=clearBooleans(BOTW_Data.KOROKS);
	clearCategoryMapPins(BOTW_Data.KOROKS, SavegameEditor.Constants.ICON_TYPES.LEAF);
	var offset=SavegameEditor._searchHash(0x64622a86); //HiddenKorok_Complete
	if(typeof offset==='number')
		tempFile.writeU32(offset+4, 0);
	setValue('koroks', 0);
	botwCompletionState.pinned.koroks=false;
	updateCompletionCounts();
	_showCompletionToast(_('已清除 ')+cleared+_(' 个克洛格的果实'));
}
/* 清除讨伐记录：标记、计数器与地图图钉一起归零 */
function _clearDefeated(hashTable, counterId, icon, label){
	var cleared=clearBooleans(hashTable);
	clearCategoryMapPins(hashTable, icon);
	setValue(counterId, 0);
	botwCompletionState.pinned[counterId.replace(/^defeated-/,'')]=false;
	updateCompletionCounts();
	_showCompletionToast(_('已清除 ')+cleared+_(label));
}
function clearDefeatedHinox(){
	_clearDefeated(BOTW_Data.DEFEATED_HINOX, 'defeated-hinox', SavegameEditor.Constants.ICON_TYPES.SKULL, ' 只西诺克斯');
}
function clearDefeatedTalus(){
	_clearDefeated(BOTW_Data.DEFEATED_TALUS, 'defeated-talus', SavegameEditor.Constants.ICON_TYPES.SHIELD, ' 只岩石巨人');
}
function clearDefeatedMolduga(){
	_clearDefeated(BOTW_Data.DEFEATED_MOLDUGA, 'defeated-molduga', SavegameEditor.Constants.ICON_TYPES.CHEST, ' 只莫尔德拉吉克');
}
/* 清除已探索地点及对应的地图图钉 */
function clearLocations(){
	var cleared=clearBooleans(BOTW_Data.LOCATIONS);
	clearCategoryMapPins(BOTW_Data.LOCATIONS, SavegameEditor.Constants.ICON_TYPES.STAR);
	botwCompletionState.pinned.locations=false;
	updateCompletionCounts();
	_showCompletionToast(_('已清除 ')+cleared+_(' 个已探索地点'));
}
/* 清除海拉鲁图鉴：所有条目写入 0 表示未登记 */
function clearCompendium(){
	var cleared=0;
	for(var i=0;i<BOTW_Data.PICTURE_BOOK_SIZE.length; i++){
		var offset=SavegameEditor._searchHash(BOTW_Data.PICTURE_BOOK_SIZE[i]);
		if(typeof offset==='number' && tempFile.readU32(offset+4)!==0){
			tempFile.writeU32(offset+4, 0);
			cleared++;
		}
	}
	botwCompletionState.pinned.compendium=false;
	updateCompletionCounts();
	_showCompletionToast(_('已清除 ')+cleared+_(' 个图鉴条目'));
}

function unlockKoroks(){
	var offset=SavegameEditor._searchHash(0x64622a86); //HiddenKorok_Complete
	if(typeof offset!=='number'){
		MarcDialogs.alert(_('存档中缺少克洛格进度数据，无法执行此操作'));
		return;
	}
	var unlockedKoroks=setBooleans(BOTW_Data.KOROKS,'koroks');
	tempFile.writeU32(offset+4, 1);

	//search korok seeds in inventory
	for(var i=0; i<SavegameEditor.Constants.MAX_ITEMS; i++){
		if(SavegameEditor._loadItemName(i)==='Obj_KorokNuts'){
			setValue('item'+i, parseInt(getValue('item'+i))+unlockedKoroks);
			break;
		}
	}
	updateCompletionCounts();
	_showCompletionToast(_('已添加 ')+unlockedKoroks+_(' 个克洛格的果实'));
}

function defeatAllHinox(){
	var changes=setBooleans(BOTW_Data.DEFEATED_HINOX,'defeated-hinox');
	updateCompletionCounts();
	_showCompletionToast(_('已击败 ')+changes+_(' 只西诺克斯'));
}
function defeatAllTalus(){
	var changes=setBooleans(BOTW_Data.DEFEATED_TALUS,'defeated-talus');
	updateCompletionCounts();
	_showCompletionToast(_('已击败 ')+changes+_(' 只岩石巨人'));
}
function defeatAllMolduga(){
	var changes=setBooleans(BOTW_Data.DEFEATED_MOLDUGA,'defeated-molduga');
	updateCompletionCounts();
	_showCompletionToast(_('已击败 ')+changes+_(' 只莫尔德拉吉克'));
}
function visitAllLocations(){
	var changes=setBooleans(BOTW_Data.LOCATIONS);
	updateCompletionCounts();
	_showCompletionToast(_('已探索 ')+changes+_(' 个未知地点'));
}
/* 一键解锁海拉鲁图鉴：未登记的条目写入官方照片，已拍摄的照片保持不变 */
function unlockAllCompendium(){
	var changes=0;
	for(var i=0;i<BOTW_Data.PICTURE_BOOK_SIZE.length; i++){
		var offset=SavegameEditor._searchHash(BOTW_Data.PICTURE_BOOK_SIZE[i]);
		if(typeof offset==='number' && tempFile.readU32(offset+4)===0){
			tempFile.writeU32(offset+4, 0xffffffff);
			changes++;
		}
	}
	updateCompletionCounts();
	if(typeof SavegameEditor!=='undefined' && SavegameEditor.showToast)
		SavegameEditor.showToast(changes? _('已解锁 ')+changes+_(' 个图鉴条目') : _('海拉鲁图鉴已全部解锁'));
}
/* 仅把玩家自拍的条目替换为官方照片（0xffffffff），未登记条目保持未解锁 */
function setCompendiumToStock(){
	var changes=0;
	for(var i=0; i<BOTW_Data.PICTURE_BOOK_SIZE.length; i++){
		var offset=SavegameEditor._searchHash(BOTW_Data.PICTURE_BOOK_SIZE[i]);
		if(typeof offset === 'number'){
			var val=tempFile.readU32(offset+4);
			if(val && val!==0xffffffff){
				tempFile.writeU32(offset+4, 0xffffffff);
				changes++;
			}
		}
	}
	updateCompletionCounts();
	if(typeof SavegameEditor!=='undefined' && SavegameEditor.showToast)
		SavegameEditor.showToast(changes? _('自拍已替换 ')+changes+_(' 张为官方照片') : _('没有需要替换的自拍照片'));
}

var mapPinCount = 0;
var MAX_MAP_PINS = 100;
function loadMapPins(){
	// Read Pin Types
	var count = 0;
	iterateMapPins(function(val){
		if (val == 0xffffffff){
			return true;
		}
		count++;
		//console.log(count, val)
		return true;
	})
	// to debug saved locations
	// var i = 0;
	// iterateMapPinLocations(function(val, offset){
	// 	if (i % 3 == 0){
	// 		console.log("-----")
	// 		if (val == -100000){
	// 			return false;
	// 		}
	// 	}
	// 	i++
	// 	console.log(val)
	// 	return true
	// })
	mapPinCount = count;
	setValue('number-map-pins', count);
}

function guessMainFieldGrid() {
	if (getValue('pos-maptype') == "MainField")
		setValue("pos-map",guessMainFieldGridInternal(getValue("pos-x"), getValue("pos-z")))
}

function fixDungeonCoordinates() {
	var dungeon = getValue('pos-map')
	if (dungeon == "RemainsFire") {
		setValue('pos-x', 0)
		setValue('pos-y',16.8)
		setValue('pos-z',69.5)
	} else if (dungeon == "RemainsWater") {
		setValue('pos-x',47.7)
		setValue('pos-y',6.05)
		setValue('pos-z',6.3)
	} else if (dungeon == "RemainsWind") {
		setValue('pos-x',0)
		setValue('pos-y',3.4)
		setValue('pos-z',-77.7)
	} else if (dungeon == "RemainsElectric") {
		setValue('pos-x',0)
		setValue('pos-y',71.9)
		setValue('pos-z',3.7)
	} else if (dungeon == "FinalTrial") {
		setValue('pos-x',0)
		setValue('pos-y',-0.4)
		setValue('pos-z',64.5)
	}
}

function guessMainFieldGridInternal(xpos, zpos) {
	// A1 = -4974.629, -3974.629
	// J8 =  4974.629,  3974.629
	// X and letter part of grid: west/east
	// Z and number part of grid: north/south

	// grid also visible at https://mrcheeze.github.io/botw-object-map/

	// idea: Take position fraction out of the whole grid and divide equally.

	var gridvalX = Math.min(10, Math.max(1, Math.trunc((xpos + 4974.629) / 9949.258 * 10 + 1)))
	var gridvalZ = Math.min( 8, Math.max(1, Math.trunc((zpos + 3974.629) / 7949.258 * 8  + 1)))

	return String.fromCharCode(64 + gridvalX) + '-' + gridvalZ
}

function clearMapPins(){
	// types
	var count = 0;
	iterateMapPins(function(val,offset){
		if (val != 0xffffffff){
			count++;
			tempFile.writeU32(offset, 0xffffffff)
		}
		return true;
	})

	var count2 =0; 
	var i = 0;
	iterateMapPinLocations(function(val, offset){
		var expect = i % 3 == 0 ? -100000 : 0;
		i++;
		if (val != expect){
			count2++
			tempFile.writeF32(offset, expect)
		}
		return true
	})
	if (count2 / 3 > count){
		count = count2 / 3
	}
	mapPinCount = 0;
	setValue('number-map-pins', 0);
	resetCompletionismUI();
	updateCompletionCounts();
	_showCompletionToast(_('已移除 ')+count+_(' 个地图标记'));
}

function iterateMapPins(f){
	var offset = SavegameEditor.Offsets.MapApp_MapIconNo-4;
	for (var i = 0;; i++){
		var base = offset + (8 * i)
		var hdr = tempFile.readU32(base)
		var val = tempFile.readU32(base + 4)
		//if (hdr != SavegameEditor.Constants.MAP_ICONS){
		if (hdr != SavegameEditor.Headers.MapApp_MapIconNo){
			break
		}
		if (!f(val,base+4)){
			break
		}
	}
}
function iterateMapPinLocations(f){
	var offset = SavegameEditor.Offsets.MapApp_MapIconPos-4;
	for (var i = 0;; i++){
		var base = offset + (8 * i)
		var hdr = tempFile.readU32(base)
		var val = tempFile.readF32(base + 4)
		if (hdr != SavegameEditor.Headers.MapApp_MapIconPos){
			break
		}
		if(!f(val,base+4)){
			break
		}
	}
}

function dist(px,py,pz,l){
	// 2d seems to work better than 3d
	return Math.sqrt((Math.pow(l[0]-px,2))+(Math.pow(l[2]-pz,2)))
}



function addToMap(data, icon){
	var px=tempFile.readF32(SavegameEditor.Offsets.PLAYER_POSITION);
	var py=tempFile.readF32(SavegameEditor.Offsets.PLAYER_POSITION+8);
	var pz=tempFile.readF32(SavegameEditor.Offsets.PLAYER_POSITION+16);

	var points = [];
	for (var i = 0; i<data.length; i++){
		var l = BOTW_Data.COORDS[data[i]]
		if (l){
		   points.push({H:data[i], L:l})
		}
	}
	// fill closest first
	points.sort(function(a,b){
		aDist = dist(px,py,pz,a.L);
		bDist = dist(px,py,pz,b.L);
		return aDist - bDist
	})
	// how many pins the user asked to add (clamped to 1-MAX_MAP_PINS by setNumericRange)
	var requested = getValue('map-pins-to-add');
	var count = 0;
	for (var i = 0; i<points.length && count<requested && mapPinCount<MAX_MAP_PINS; i++){
		var pt = points[i]
		var hash = pt.H;
		var offset=SavegameEditor._searchHash(hash);
		if(offset && !tempFile.readU32(offset + 4)){
			addMapPin(icon, pt.L)
			count++;
			mapPinCount++;
		}
	}
	setValue('number-map-pins', mapPinCount);
	updateCompletionCounts();
	return count;
}

function addMapPin(icon, location){
	// add pin to next availible location.
	iterateMapPins(function(val,offset){
		if (val == 0xffffffff){
			tempFile.writeU32(offset, icon)
			return false
		}
		return true;
	})
	var i = 0;
	var added = false;
	iterateMapPinLocations(function(val, offset){
		if (i%3 != 0){
			i++
			return true;
		}
		i++
		if (val == -100000){
			added = true;
			tempFile.writeF32(offset,location[0])
			tempFile.writeF32(offset+8,location[1])
			tempFile.writeF32(offset+16,location[2])
			return false;
		}
		return true;
	})
}

/* 地图标记操作结果提示（与王国之泪编辑器一致，显示在右下角） */
function _toastMapPinsAdded(n, what){
	var message=_('已在地图上添加 ')+n+_(' 个未标记的')+_(what);
	if(mapPinCount>=MAX_MAP_PINS && n<getValue('map-pins-to-add'))
		message+=' '+_('地图标记数量已达上限 (')+MAX_MAP_PINS+_(')，请先清除地图标记。');
	_showCompletionToast(message);
}
function addKoroksToMap(){
	var n=addToMap(BOTW_Data.KOROKS, SavegameEditor.Constants.ICON_TYPES.LEAF);
	_toastMapPinsAdded(n, '克洛格的果实');
}

function addHinoxToMap(){
	var n=addToMap(BOTW_Data.DEFEATED_HINOX, SavegameEditor.Constants.ICON_TYPES.SKULL);
	_toastMapPinsAdded(n, '西诺克斯');
}

function addTalusToMap(){
	var n=addToMap(BOTW_Data.DEFEATED_TALUS, SavegameEditor.Constants.ICON_TYPES.SHIELD);
	_toastMapPinsAdded(n, '岩石巨人');
}

function addMoldugaToMap(){
	var n=addToMap(BOTW_Data.DEFEATED_MOLDUGA, SavegameEditor.Constants.ICON_TYPES.CHEST);
	_toastMapPinsAdded(n, '莫尔德拉吉克');
}

function addLocationsToMap(){
	var n=addToMap(BOTW_Data.LOCATIONS, SavegameEditor.Constants.ICON_TYPES.STAR);
	_toastMapPinsAdded(n, '地点');
}

/* 取消标记：仅移除该分类的地图图钉，不改动完成度进度 */
function removeKoroksMapPins(){
	botwCompletionState.pinned.koroks=false;
	var count=clearCategoryMapPins(BOTW_Data.KOROKS, SavegameEditor.Constants.ICON_TYPES.LEAF);
	updateCompletionCounts();
	if(count) _showCompletionToast(_('已移除 ')+count+_(' 个地图标记'));
}
function removeHinoxMapPins(){
	botwCompletionState.pinned.hinox=false;
	var count=clearCategoryMapPins(BOTW_Data.DEFEATED_HINOX, SavegameEditor.Constants.ICON_TYPES.SKULL);
	updateCompletionCounts();
	if(count) _showCompletionToast(_('已移除 ')+count+_(' 个地图标记'));
}
function removeTalusMapPins(){
	botwCompletionState.pinned.talus=false;
	var count=clearCategoryMapPins(BOTW_Data.DEFEATED_TALUS, SavegameEditor.Constants.ICON_TYPES.SHIELD);
	updateCompletionCounts();
	if(count) _showCompletionToast(_('已移除 ')+count+_(' 个地图标记'));
}
function removeMoldugaMapPins(){
	botwCompletionState.pinned.molduga=false;
	var count=clearCategoryMapPins(BOTW_Data.DEFEATED_MOLDUGA, SavegameEditor.Constants.ICON_TYPES.CHEST);
	updateCompletionCounts();
	if(count) _showCompletionToast(_('已移除 ')+count+_(' 个地图标记'));
}
function removeLocationsMapPins(){
	botwCompletionState.pinned.locations=false;
	var count=clearCategoryMapPins(BOTW_Data.LOCATIONS, SavegameEditor.Constants.ICON_TYPES.STAR);
	updateCompletionCounts();
	if(count) _showCompletionToast(_('已移除 ')+count+_(' 个地图标记'));
}


/* MarcTooltips.js v20200216 - Marc Robledo 2014-2020 - http://www.marcrobledo.com/license */
var MarcTooltips=function(){var n=/MSIE 8/.test(navigator.userAgent);function d(t,e,o){n?t.attachEvent("on"+e,o):t.addEventListener(e,o,!1)}function u(t){void 0!==t.stopPropagation?t.stopPropagation():t.cancelBubble=!0}function g(t){if(/^#[0-9a-zA-Z_\-]+$/.test(t))return[document.getElementById(t.replace("#",""))];var e=document.querySelectorAll(t);if(n){for(var o=[],i=0;i<e.length;i++)o.push(e[i]);return o}return Array.prototype.slice.call(e)}var h=function(t,e,o){t.className=t.className.replace(/position-\w+/,"position-"+e.position).replace(/align-\w+/,"align-"+e.align);var i=(window.pageXOffset||document.documentElement.scrollLeft)-(document.documentElement.clientLeft||0),n=(window.pageYOffset||document.documentElement.scrollTop)-(document.documentElement.clientTop||0);e.fixed&&(n=i=0);var l=t.attachedTo.getBoundingClientRect().left,a=t.attachedTo.getBoundingClientRect().top,s=t.attachedTo.offsetWidth,p=t.attachedTo.offsetHeight;if("up"===e.position?t.style.top=parseInt(a+n-t.offsetHeight)+"px":"down"===e.position?t.style.top=parseInt(a+n+p)+"px":"top"===e.align?t.style.top=parseInt(a+n)+"px":"bottom"===e.align?t.style.top=parseInt(a+n-(t.offsetHeight-p))+"px":t.style.top=parseInt(a+n-parseInt((t.offsetHeight-p)/2))+"px","up"===e.position||"down"===e.position?"left"===e.align?t.style.left=parseInt(l+i)+"px":"right"===e.align?t.style.left=parseInt(l+i-(t.offsetWidth-s))+"px":t.style.left=parseInt(l+i-parseInt((t.offsetWidth-s)/2))+"px":"left"===e.position?t.style.left=parseInt(l+i-t.offsetWidth)+"px":"right"===e.position&&(t.style.left=parseInt(l+i+s)+"px"),o){var r={position:e.position,align:e.align,fixed:e.fixed},c=parseInt(t.style.left.replace("px","")),f=parseInt(t.style.top.replace("px","")),d=c+t.offsetWidth,u=f+t.offsetHeight,g=(i=window.scrollX,n=window.scrollY,Math.max(document.documentElement.clientWidth,window.innerWidth||0)),m=Math.max(document.documentElement.clientHeight,window.innerHeight||0);"up"===e.position||"down"===e.position?(g<d?r.align="right":c<i&&(r.align="left"),f<n?r.position="down":n+m<u&&(r.position="up")):(m<u?r.align="bottom":f<n&&(r.align="top"),c<i?r.position="right":i+g<d&&(r.position="left")),h(t,r,!1)}},m={};d(window,"load",function(){d(n?document:window,"click",function(){for(key in m)/ visible$/.test(m[key].className)&&/:true:/.test(key)&&(m[key].className=m[key].className.replace(" visible",""))}),d(window,"resize",function(){for(key in m)/ visible$/.test(m[key].className)&&m[key].attachedTo&&h(m[key],m[key].tooltipInfo,!0)})});function y(t){var e=t.currentTarget||t.srcElement;e.title&&(e.setAttribute("data-tooltip",e.title),e.title=""),(e.tooltip.attachedTo=e).tooltip.textContent=e.getAttribute("data-tooltip"),e.tooltip.className+=" visible",h(e.tooltip,e.tooltip.tooltipInfo,!0)}function w(t){var e=t.currentTarget||t.srcElement;e.tooltip.className=e.tooltip.className.replace(" visible","")}return{add:function(t,e){var o="down",i="center",n=!1,l=!1,a=!1,s=!1,p=!1;e&&(e.position&&/^(up|down|left|right)$/i.test(e.position)&&(o=e.position.toLowerCase()),e.align&&/^(top|bottom|left|right)$/i.test(e.align)&&(("up"!==o&&"down"!==o||"left"!==e.align&&"right"!==e.align)&&("left"!==o&&"right"!==o||"top"!==e.align&&"bottom"!==e.align)||(i=e.align.toLowerCase())),l=e.clickable||e.onClick||e.onclick||!1,a=e.focusable||e.onFocus||e.onfocus||!1,s=e.fixed||e.positionFixed||!1,n=e.class||e.className||e.customClass||e.customClassName||!1,p=e.text||e.customText||!1);for(var r=function(t){if("string"==typeof t)return g(t);if(t.length){for(var e=[],o=0;o<t.length;o++)"string"==typeof t[o]?e=e.concat(g(t[o])):e.push(t[o]);return e}return[t]}(t),c=function(t,e,o,i,n){var l=t+":"+e+":"+o+":"+i;if(m[l])return m[l];var a=document.createElement("div");return a.className="tooltip position-"+t+" align-"+e,a.className+="left"===t||"right"===t?" position-horizontal":" position-vertical",i&&(a.className+=" "+i),a.style.position=n?"fixed":"absolute",a.style.zIndex="9000",a.style.top="0",a.style.left="0",a.attachedTo=null,a.tooltipInfo={position:t,align:e,fixed:n},o&&d(a,"click",u),m[l]=a,document.body.appendChild(a),a}(o,i,l||a,n,s),f=0;f<r.length;f++)p?r[f].setAttribute("data-tooltip",p):r[f].title&&r[f].setAttribute("data-tooltip",r[f].title),r[f].title="",r[f].tooltip=c,a?(d(r[f],"focus",y),d(r[f],"blur",w),d(r[f],"click",u)):l?(d(r[f],"click",y),d(r[f],"click",u)):(d(r[f],"mouseover",y),d(r[f],"mouseout",w))}}}();

function onScroll(){
	var h=document.getElementById('header-top').getBoundingClientRect().height;
	if(window.scrollY>h){
		document.getElementById('header').style.position='fixed';
		document.getElementById('header').style.top='-'+h+'px';
	}else{
		document.getElementById('header').style.position='absolute';
		document.getElementById('header').style.top='0px';
	}
}
window.addEventListener('scroll', onScroll, false);

if(typeof String.prototype.endsWith==='undefined'){
	String.prototype.endsWith=function(search){
        return (new RegExp(search+'$')).test(this)
    };
}
if(typeof String.prototype.startsWith==='undefined'){
	String.prototype.startsWith=function(search){
        return (new RegExp('^'+search)).test(this)
    };
}










var masterModeLoaded=false;
function loadMasterMode(){
	if(!masterModeLoaded){
		var script=document.createElement('script');
		script.type='text/javascript';
		script.src='./zelda-botw.master.js';
		script.onload=function(){
			masterModeLoaded=true;
			document.getElementById('tab-button-master').disabled=false;
			//BOTWMasterEditor.prepare();
		};
		document.getElementsByTagName('head')[0].appendChild(script);
	}
}


/* 界面语言：公共库动态生成的界面元素与弹窗文案 */
function applySharedLibraryStrings(){
	var dragMessage=document.getElementById('dragzone-message');
	if(dragMessage)
		dragMessage.innerHTML='<button class="close" onclick="document.getElementById(\'file-load\').click()"><i class="icon disk"></i> '+_('浏览')+' '+getSavegameAllNames()+'</button> '+_('或将文件拖到这里');

	var demoMessage=document.getElementById('demo');
	if(demoMessage)
		demoMessage.innerHTML=_('想试试看吗？')+'<u>'+_('使用示例存档')+'</u>';

	var warningDialog=document.getElementById('dialog-warning');
	if(warningDialog){
		if(warningDialog.firstChild && warningDialog.firstChild.nodeType===3)
			warningDialog.firstChild.nodeValue=_('本工具使用风险自负。使用即表示你需自行承担任何数据丢失的责任。');
		var understandButton=warningDialog.getElementsByTagName('button')[0];
		if(understandButton)
			understandButton.innerHTML=_('我明白了');
	}
}

window.addEventListener('load', function(){
	applySharedLibraryStrings();

	/* 构建底部「批量修改特性」下拉选项 */
	if(typeof SavegameEditor!=='undefined' && SavegameEditor.initBatchModifierSelect)
		SavegameEditor.initBatchModifierSelect();
	if(typeof SavegameEditor!=='undefined' && SavegameEditor.initBatchColorSelect)
		SavegameEditor.initBatchColorSelect();

	/* 点击页面其它位置时收起行内操作菜单 */
	document.addEventListener('click', function(){
		if(typeof SavegameEditor!=='undefined' && SavegameEditor._closeRowMenus)
			SavegameEditor._closeRowMenus();
	}, false);

	/* 公共库提示文字跟随当前语言 */
	if(typeof MarcDialogs!=='undefined'){
		var _alert=MarcDialogs.alert, _confirm=MarcDialogs.confirm;
		MarcDialogs.alert=function(msg){
			var result=_alert.call(MarcDialogs, _(msg));

			/* 弹窗按钮文字跟随当前语言 */
			var dialog=document.getElementById('dialog-quick-alert');
			if(dialog){
				var button=dialog.querySelector('.buttons button');
				if(button)
					button.innerHTML=_('接受');
			}
			return result;
		};
		MarcDialogs.confirm=function(msg, callback){
			var result=_confirm.call(MarcDialogs, _(msg), callback);

			/* 弹窗按钮文字跟随当前语言 */
			var dialog=document.getElementById('dialog-quick-confirm');
			if(dialog){
				var buttons=dialog.querySelectorAll('.buttons button');
				if(buttons[0])
					buttons[0].innerHTML=_('接受');
				if(buttons[1])
					buttons[1].innerHTML=_('取消');
			}
			return result;
		};
	}
}, false);
