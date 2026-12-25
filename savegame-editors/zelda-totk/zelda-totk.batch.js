/*
	The legend of Zelda: Tears of the Kingdom savegame editor - Batch selection helpers

	Adds a checkbox to every item row, a "select all" checkbox and a batch delete
	button for each item category, plus a legend with the attribute names shown
	next to every row.
*/

var TOTK_Batch=(function(){
	var QUANTITY_CATEGORIES=['materials','food','devices','key','arrows'];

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

	/* 在分类列表下方生成批量操作条 */
	function _buildBatchBar(category){
		var container=_getContainer(category);
		if(!container || !container.parentElement)
			return;
		if(container.parentElement.querySelector('.category-batch-bar[data-category="'+category+'"]'))
			return;

		var bar=document.createElement('span');
		bar.className='category-batch-bar';
		bar.setAttribute('data-category', category);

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

	function updateBar(category){
		var categories=category? [category] : Object.keys(SavegameEditor && SavegameEditor.pouches? SavegameEditor.pouches : {});
		categories.forEach(function(catId){
			var itemCount=_getCheckboxes(catId).length;
			var count=_countSelected(catId);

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

			/* 列表为空时整条批量按钮都不显示（只剩「增加」按钮） */
			bar.style.display=(itemCount===0)? 'none':'';

			var countEl=bar.querySelector('.batch-count');
			if(countEl)
				countEl.innerText=_('Selected: %s').replace('%s', count);
			var maximizeButton=bar.querySelector('.batch-maximize');
			if(maximizeButton){
				maximizeButton.innerText=_('Maximize values');
				maximizeButton.style.display=(itemCount===0)? 'none':'';
				maximizeButton.disabled=(count===0);
			}
			var deleteButton=bar.querySelector('.batch-delete');
			if(deleteButton){
				/* 没有物品时不显示删除按钮 */
				deleteButton.style.display=(itemCount===0)? 'none':'';
				deleteButton.innerText=_('Delete selected')+(count>0? ' ('+count+')':'');
				deleteButton.disabled=(count===0);
			}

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
		selected.slice().forEach(function(item){
			var remainingBefore=pouch.items.length;
			SavegameEditor._removeItem(category, item);
			if(pouch.items.length<remainingBefore)
				total++;
		});

		updateBar(category);
		if(total>0 && typeof UI!=='undefined' && UI.toast)
			UI.toast(_('Items deleted: %s').replace('%s', total), 'delete');
	}

	function refreshLabels(){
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

	return {
		attach:attach,
		refreshLabels:refreshLabels,
		updateBar:updateBar,
		maximizeSelected:maximizeSelected,
		selectAll:selectAll,
		clearAll:clearAll,
		deleteSelected:deleteSelected,
		getSelectedItems:getSelectedItems
	};
})();

document.addEventListener('change', function(evt){
	if(evt.target && evt.target.id==='select-language'){
		setTimeout(function(){
			if(window.TOTK_Batch)
				TOTK_Batch.refreshLabels();
		}, 800);
	}
}, false);
