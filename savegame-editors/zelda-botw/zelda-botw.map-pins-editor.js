/*
	旷野之息 - 地图标记编辑器（逐项列表弹窗，参考王国之泪的地图标记编辑器）
	直接读写 MapApp_MapIconNo（图标 U32）与 MapApp_MapIconPos（XYZ F32，每标记 3 个槽位）
*/
var BOTWMapPinsEditor=(function(){
	var INVALID_ICON=0xffffffff;
	var EMPTY_POS=-100000;

	var ICON_TYPES=[
		{key:'Invalid', value:INVALID_ICON, zh:'无效', en:'Invalid'},
		{key:'Sword',   value:27, zh:'剑',       en:'Sword'},
		{key:'Bow',     value:28, zh:'弓',       en:'Bow'},
		{key:'Shield',  value:29, zh:'盾',       en:'Shield'},
		{key:'Pot',     value:30, zh:'锅',       en:'Pot'},
		{key:'Star',    value:31, zh:'星',       en:'Star'},
		{key:'Chest',   value:32, zh:'宝箱',     en:'Chest'},
		{key:'Skull',   value:33, zh:'骷髅',     en:'Skull'},
		{key:'Leaf',    value:34, zh:'克洛格叶', en:'Leaf'},
		{key:'Tower',   value:35, zh:'希卡之塔', en:'Tower'}
	];

	var state=null;
	var eventsBound=false;

	function t(zh, en){
		return (typeof BOTW_I18N!=='undefined' && BOTW_I18N.get && BOTW_I18N.get()==='en')? en : zh;
	}

	function getDialog(){
		return document.getElementById('modal-map-pins-editor');
	}

	function getBody(){
		return document.getElementById('modal-map-pins-editor-body');
	}

	function readSlots(){
		var icons=[], positions=[];
		iterateMapPins(function(val, offset){
			icons.push({value:val, offset:offset});
			return true;
		});
		iterateMapPinLocations(function(val, offset){
			positions.push({value:val, offset:offset});
			return true;
		});
		return {icons:icons, positions:positions};
	}

	function iconEntry(value){
		for(var i=0; i<ICON_TYPES.length; i++){
			if(ICON_TYPES[i].value===value)
				return ICON_TYPES[i];
		}
		return null;
	}

	function iconKey(value){
		var entry=iconEntry(value);
		return entry? entry.key : String(value>>>0);
	}

	function parseIcon(raw){
		if(raw==='Invalid' || raw===null || raw===undefined || raw==='')
			return INVALID_ICON;
		for(var i=0; i<ICON_TYPES.length; i++){
			if(ICON_TYPES[i].key===raw)
				return ICON_TYPES[i].value;
		}
		var n=Number(raw);
		return isFinite(n)? (n>>>0) : INVALID_ICON;
	}

	function createIconSelect(index, value){
		var select=document.createElement('select');
		select.setAttribute('data-pin-icon', String(index));
		var known=iconEntry(value);
		var entries=ICON_TYPES.slice();
		if(!known)
			entries.push({key:String(value>>>0), value:value>>>0, zh:'未知('+(value>>>0)+')', en:'Unknown('+(value>>>0)+')'});

		for(var i=0; i<entries.length; i++){
			var option=document.createElement('option');
			option.value=entries[i].key;
			option.textContent=t(entries[i].zh, entries[i].en);
			if(entries[i].value===value)
				option.selected=true;
			select.appendChild(option);
		}
		return select;
	}

	function createRow(label, control){
		var row=document.createElement('div');
		row.className='map-pin-editor-row';
		var span=document.createElement('span');
		span.className='map-pin-editor-label';
		span.textContent=label;
		row.appendChild(span);
		row.appendChild(control);
		return row;
	}

	function render(override){
		if(!state)
			return;
		var body=getBody();
		if(!body)
			return;
		body.textContent='';
		var icons=state.icons, positions=state.positions, n=state.count;
		var overrideIcons=override && override.icons;
		var overridePositions=override && override.positions;
		var frag=document.createDocumentFragment();

		for(var i=0; i<n; i++){
			var iconValue=overrideIcons? parseIcon(overrideIcons[i]) : icons[i].value;
			frag.appendChild(createRow('['+i+'] '+t('标记图标','Pin icon'), createIconSelect(i, iconValue)));

			var posBox=document.createElement('div');
			posBox.className='map-pin-editor-pos';
			for(var axis=0; axis<3; axis++){
				var posValue=overridePositions? overridePositions[i*3+axis] : positions[i*3+axis].value;
				var input=document.createElement('input');
				input.type='text';
				input.setAttribute('data-pin-pos', String(i));
				input.setAttribute('data-axis', String(axis));
				input.value=String(posValue);
				if(override && override.changed && override.changed[i])
					input.className='changed';
				posBox.appendChild(input);
			}
			frag.appendChild(createRow('['+i+'] '+t('标记位置','Pin position'), posBox));
		}
		body.appendChild(frag);
		if(override && override.changed){
			var selects=body.querySelectorAll('select[data-pin-icon]');
			for(var k=0; k<selects.length; k++){
				var selectIdx=parseInt(selects[k].getAttribute('data-pin-icon'), 10);
				if(selectIdx>=0 && override.changed[selectIdx])
					selects[k].className='changed';
			}
		}
	}

	function readForm(){
		if(!state)
			return null;
		var body=getBody();
		if(!body)
			return null;
		var icons=new Array(state.count), positions=new Array(state.count*3);
		var changed=new Array(state.count).fill(false);
		var selects=body.querySelectorAll('select[data-pin-icon]');
		for(var i=0; i<selects.length; i++){
			var idx=parseInt(selects[i].getAttribute('data-pin-icon'), 10);
			if(idx>=0 && idx<state.count){
				icons[idx]=parseIcon(selects[i].value);
				if(selects[i].classList && selects[i].classList.contains('changed'))
					changed[idx]=true;
			}
		}
		var inputs=body.querySelectorAll('input[data-pin-pos]');
		for(var j=0; j<inputs.length; j++){
			var p=parseInt(inputs[j].getAttribute('data-pin-pos'), 10);
			var axis=parseInt(inputs[j].getAttribute('data-axis'), 10);
			if(p>=0 && p<state.count && axis>=0 && axis<3){
				var num=Number(inputs[j].value);
				positions[p*3+axis]=isFinite(num) && inputs[j].value.trim()!=='' ? num : state.positions[p*3+axis].value;
				if(inputs[j].classList && inputs[j].classList.contains('changed'))
					changed[p]=true;
			}
		}
		return {icons:icons, positions:positions, changed:changed};
	}

	function isOpen(){
		var dlg=getDialog();
		return !!dlg && dlg.hasAttribute('open');
	}

	function bindEvents(){
		if(eventsBound)
			return;
		var dlg=getDialog();
		var exportBtn=document.getElementById('button-map-pins-export');
		var importBtn=document.getElementById('button-map-pins-import');
		var importInput=document.getElementById('input-file-map-pins-import');
		if(!dlg || !exportBtn || !importBtn || !importInput)
			return;
		eventsBound=true;

		/* 记录用户实际编辑过的控件：保存时只写回这些槽位，未改动的槽位保持存档原值 */
		var body=getBody();
		if(body){
			var markChanged=function(evt){
				var target=evt.target;
				if(target && target.classList && (target.hasAttribute('data-pin-icon') || target.hasAttribute('data-pin-pos')))
					target.classList.add('changed');
			};
			body.addEventListener('change', markChanged);
			body.addEventListener('input', markChanged);
		}

		exportBtn.addEventListener('click', function(){ BOTWMapPinsEditor.exportJson(); });
		importBtn.addEventListener('click', function(){ importInput.click(); });
		importInput.addEventListener('change', function(){
			var file=importInput.files && importInput.files[0];
			if(!file)
				return;
			var reader=new FileReader();
			reader.onload=function(){
				try{
					BOTWMapPinsEditor.importJson(JSON.parse(reader.result));
				}catch(err){
					console.error(err);
					if(typeof MarcDialogs!=='undefined' && MarcDialogs.alert)
						MarcDialogs.alert(_('Invalid savegame file'));
				}
			};
			reader.onerror=function(){
				console.error(reader.error);
				if(typeof MarcDialogs!=='undefined' && MarcDialogs.alert)
					MarcDialogs.alert(_('Invalid savegame file'));
			};
			reader.readAsText(file);
			importInput.value='';
		});

		/* 按 Esc 等在浏览器原生关闭弹窗时同步清空编辑状态 */
		dlg.addEventListener('close', function(){ state=null; });

		document.addEventListener('botw-lang-changed', function(){
			if(!isOpen())
				return;
			var values=readForm();
			render(values);
		});
	}

	return{
		ICON_TYPES:ICON_TYPES,
		INVALID_ICON:INVALID_ICON,
		EMPTY_POS:EMPTY_POS,
		open:function(){
			/* 存档重新加载期间 tempFile 是先于读取完成的空实例（_u8array 尚未就绪），此时不得读取槽位 */
			if(typeof tempFile==='undefined' || !tempFile || !tempFile._u8array || typeof iterateMapPins!=='function')
				return;
			var dlg=getDialog();
			if(!dlg || isOpen())
				return;
			var slots=readSlots();
			var count=Math.min(slots.icons.length, Math.floor(slots.positions.length/3));
			if(!count)
				return;
			state={icons:slots.icons, positions:slots.positions, count:count};
			render();
			if(typeof dlg.showModal==='function'){
				try{
					dlg.showModal();
				}catch(err){
					dlg.setAttribute('open','');
				}
			}else{
				dlg.setAttribute('open','');
			}
			bindEvents();
		},
		close:function(){
			var dlg=getDialog();
			if(!dlg)
				return;
			/* 必须先调用原生 close()：直接移除 open 属性不会让顶层模态退出，
			   页面会保留 inert 状态，导致关闭后首页所有链接与按钮失效 */
			if(typeof dlg.close==='function' && (dlg.open || dlg.hasAttribute('open'))){
				try{
					dlg.close();
				}catch(err){
					dlg.removeAttribute('open');
				}
			}else{
				dlg.removeAttribute('open');
			}
			state=null;
		},
		save:function(){
			if(!state)
				return;
			var values=readForm();
			if(!values)
				return;
			/* 只写回被改动（含 JSON 导入）的槽位，未改动的槽位不动存档原值 */
			for(var i=0; i<state.count; i++){
				if(!values.changed[i])
					continue;
				tempFile.writeU32(state.icons[i].offset, values.icons[i]);
				for(var axis=0; axis<3; axis++){
					tempFile.writeF32(state.positions[i*3+axis].offset, values.positions[i*3+axis]);
				}
			}
			this.close();
			loadMapPins();
			updateCompletionCounts();
		},
		exportJson:function(){
			var values=readForm();
			if(!values || !state)
				return null;
			var pins=[];
			for(var i=0; i<state.count; i++){
				pins.push({
					icon:iconKey(values.icons[i]),
					position:[values.positions[i*3], values.positions[i*3+1], values.positions[i*3+2]]
				});
			}
			var data={botwStruct:'mapPins', pins:pins};
			try{
				var blob=new Blob([JSON.stringify(data, null, '\t')], {type:'application/json;charset=utf-8'});
				saveAs(blob, 'botw_map_pins.json');
			}catch(err){
				console.error(err);
			}
			return data;
		},
		importJson:function(data){
			if(!state || !data || data.botwStruct!=='mapPins' || !Array.isArray(data.pins))
				throw new Error('Invalid map pins JSON');
			var body=getBody();
			var changed=new Array(state.count).fill(false);
			var limit=Math.min(data.pins.length, state.count);
			for(var i=0; i<limit; i++){
				var entry=data.pins[i] || {};
				var iconSelect=body.querySelector('select[data-pin-icon="'+i+'"]');
				if(iconSelect){
					iconSelect.value=iconKey(parseIcon(entry.icon));
					/* 导入的图标若在选项列表中不存在，补一个保留项 */
					if(iconSelect.selectedIndex<0){
						var val=parseIcon(entry.icon);
						var option=document.createElement('option');
						option.value=String(val>>>0);
						option.textContent='未知('+(val>>>0)+')';
						iconSelect.appendChild(option);
						iconSelect.value=option.value;
					}
					iconSelect.className='changed';
					changed[i]=true;
				}
				var pos=Array.isArray(entry.position)? entry.position : [];
				for(var axis=0; axis<3; axis++){
					var input=body.querySelector('input[data-pin-pos="'+i+'"][data-axis="'+axis+'"]');
					if(input){
						input.value=String(pos.length>axis && isFinite(Number(pos[axis]))? Number(pos[axis]) : EMPTY_POS);
						input.className='changed';
					}
				}
			}
			return limit;
		}
	};
})();
