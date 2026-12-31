/*
	savegame-editor.js v20230729
	A library that lets you create easily a savegame editor. Made with vanilla JS.

	by Marc Robledo 2016-2023
	http://www.marcrobledo.com/license
*/

/* LIBRARIES */
/* MODDED VERSION OF MarcFile.js v20181020 - Marc Robledo 2014-2018 - http://www.marcrobledo.com/license */
function MarcFile(a,b){"object"==typeof a&&a.files&&(a=a.files[0]);var c=!1;if("object"==typeof a&&a.name&&a.size){if("function"!=typeof window.FileReader)throw new Error("Incompatible Browser");c=!0,this.fileName=a.name,this.fileType=a.type,this.fileSize=a.size}else if("number"==typeof a)this.fileName="file.bin",this.fileType="application/octet-stream",this.fileSize=a;else throw new Error("Invalid source");if(this.littleEndian=!1,c)this._fileReader=new FileReader,this._fileReader.marcFile=this,this._fileReader.addEventListener("load",function(){this.marcFile._u8array=new Uint8Array(this.result),this.marcFile._dataView=new DataView(this.result),b&&b.call(this.marcFile,null)},!1),this._fileReader.addEventListener("error",function(){b&&b.call(this.marcFile,new Error("Failed to read file"))},!1),this._fileReader.addEventListener("abort",function(){b&&b.call(this.marcFile,new Error("File read aborted"))},!1),this._fileReader.readAsArrayBuffer(a);else if(0<a){var d=new ArrayBuffer(a);this._u8array=new Uint8Array(d),this._dataView=new DataView(d),b&&b.call()}}MarcFile.prototype.IS_MACHINE_LITTLE_ENDIAN=function(){var a=new ArrayBuffer(2);return new DataView(a).setInt16(0,256,!0),256===new Int16Array(a)[0]}(),MarcFile.prototype.save=function(){var a;try{a=new Blob([this._u8array],{type:this.fileType})}catch(c){if(window.BlobBuilder=window.BlobBuilder||window.WebKitBlobBuilder||window.MozBlobBuilder||window.MSBlobBuilder,"InvalidStateError"===c.name&&window.BlobBuilder){var b=new BlobBuilder;b.append(this._u8array.buffer),a=b.getBlob(this.fileType)}else{throw new Error("Incompatible Browser")}}saveAs(a,this.fileName)},MarcFile.prototype.readU8=function(a){return this._u8array[a]},MarcFile.prototype.readU16=function(a){return this.littleEndian?this._u8array[a]+(this._u8array[a+1]<<8)>>>0:(this._u8array[a]<<8)+this._u8array[a+1]>>>0},MarcFile.prototype.readU24=function(a){return this.littleEndian?this._u8array[a]+(this._u8array[a+1]<<8)+(this._u8array[a+2]<<16)>>>0:(this._u8array[a]<<16)+(this._u8array[a+1]<<8)+this._u8array[a+2]>>>0},MarcFile.prototype.readU32=function(a){return this.littleEndian?this._u8array[a]+(this._u8array[a+1]<<8)+(this._u8array[a+2]<<16)+(this._u8array[a+3]<<24)>>>0:(this._u8array[a]<<24)+(this._u8array[a+1]<<16)+(this._u8array[a+2]<<8)+this._u8array[a+3]>>>0},MarcFile.prototype.readS8=function(a){return this._dataView.getInt8(a,this.littleEndian)},MarcFile.prototype.readS16=function(a){return this._dataView.getInt16(a,this.littleEndian)},MarcFile.prototype.readS32=function(a){return this._dataView.getInt32(a,this.littleEndian)},MarcFile.prototype.readF32=function(a){return this._dataView.getFloat32(a,this.littleEndian)},MarcFile.prototype.readF64=function(a){return this._dataView.getFloat64(a,this.littleEndian)},MarcFile.prototype.readBytes=function(a,b){for(var c=Array(b),d=0;d<b;d++)c[d]=this._u8array[a+d];return c},MarcFile.prototype.readString=function(a,b){for(var c="",d=0;d<b&&a+d<this.fileSize&&0<this._u8array[a+d];d++)c+=String.fromCharCode(this._u8array[a+d]);return c},MarcFile.prototype.writeU8=function(a,b){this._u8array[a]=b},MarcFile.prototype.writeU16=function(a,b){this.littleEndian?(this._u8array[a]=255&b,this._u8array[a+1]=b>>8):(this._u8array[a]=b>>8,this._u8array[a+1]=255&b)},MarcFile.prototype.writeU24=function(a,b){this.littleEndian?(this._u8array[a]=255&b,this._u8array[a+1]=(65280&b)>>8,this._u8array[a+2]=(16711680&b)>>16):(this._u8array[a]=(16711680&b)>>16,this._u8array[a+1]=(65280&b)>>8,this._u8array[a+2]=255&b)},MarcFile.prototype.writeU32=function(a,b){this.littleEndian?(this._u8array[a]=255&b,this._u8array[a+1]=(65280&b)>>8,this._u8array[a+2]=(16711680&b)>>16,this._u8array[a+3]=(4278190080&b)>>24):(this._u8array[a]=(4278190080&b)>>24,this._u8array[a+1]=(16711680&b)>>16,this._u8array[a+2]=(65280&b)>>8,this._u8array[a+3]=255&b)},MarcFile.prototype.writeS8=function(a,b){this._dataView.setInt8(a,b,this.littleEndian)},MarcFile.prototype.writeS16=function(a,b){this._dataView.setInt16(a,b,this.littleEndian)},MarcFile.prototype.writeS32=function(a,b){this._dataView.setInt32(a,b,this.littleEndian)},MarcFile.prototype.writeF32=function(a,b){this._dataView.setFloat32(a,b,this.littleEndian)},MarcFile.prototype.writeF64=function(a,b){this._dataView.setFloat64(a,b,this.littleEndian)},MarcFile.prototype.writeBytes=function(b,c){for(var a=0;a<c.length;a++)this._u8array[b+a]=c[a]},MarcFile.prototype.writeString=function(a,b,c){c=c||b.length;for(var d=0;d<b.length&&d<c;d++)this._u8array[a+d]=b.charCodeAt(d);for(;d<c;d++)this._u8array[a+d]=0};
/* implement U16 string in MarcFile (PROVISIONAL!) */
MarcFile.prototype.readU16String=function(pos,maxLength){
	var cs=new Array(maxLength);
	var str='';
	for(var i=0;i<maxLength && this.readU16(pos+i*2)!=0;i++)
		str+=String.fromCharCode(this.readU16(pos+i*2));
		//cs[i]=this.readU16(pos+i*2);
	return str
}
MarcFile.prototype.writeU16String=function(pos,maxLength,str){
	for(var i=0;i<str.length && i<maxLength-1;i++)
		this.writeU16(pos+i*2,str.charCodeAt(i));
	for(;i<maxLength;i++)
		this.writeU16(pos+i*2,0)
}




/* FileSaver.js by eligrey - https://github.com/eligrey/FileSaver.js */
var saveAs=saveAs||function(c){"use strict";if(!(void 0===c||"undefined"!=typeof navigator&&/MSIE [1-9]\./.test(navigator.userAgent))){var t=c.document,f=function(){return c.URL||c.webkitURL||c},s=t.createElementNS("http://www.w3.org/1999/xhtml","a"),d="download"in s,u=/constructor/i.test(c.HTMLElement)||c.safari,l=/CriOS\/[\d]+/.test(navigator.userAgent),p=c.setImmediate||c.setTimeout,v=function(t){p(function(){throw t},0)},w=function(t){setTimeout(function(){"string"==typeof t?f().revokeObjectURL(t):t.remove()},4e4)},m=function(t){return/^\s*(?:text\/\S*|application\/xml|\S*\/\S*\+xml)\s*;.*charset\s*=\s*utf-8/i.test(t.type)?new Blob([String.fromCharCode(65279),t],{type:t.type}):t},r=function(t,n,e){e||(t=m(t));var r,o=this,a="application/octet-stream"===t.type,i=function(){!function(t,e,n){for(var r=(e=[].concat(e)).length;r--;){var o=t["on"+e[r]];if("function"==typeof o)try{o.call(t,n||t)}catch(t){v(t)}}}(o,"writestart progress write writeend".split(" "))};if(o.readyState=o.INIT,d)return r=f().createObjectURL(t),void p(function(){var t,e;s.href=r,s.download=n,t=s,e=new MouseEvent("click"),t.dispatchEvent(e),i(),w(r),o.readyState=o.DONE},0);!function(){if((l||a&&u)&&c.FileReader){var e=new FileReader;return e.onloadend=function(){var t=l?e.result:e.result.replace(/^data:[^;]*;/,"data:attachment/file;");c.open(t,"_blank")||(c.location.href=t),t=void 0,o.readyState=o.DONE,i()},e.readAsDataURL(t),o.readyState=o.INIT}r||(r=f().createObjectURL(t)),a?c.location.href=r:c.open(r,"_blank")||(c.location.href=r);o.readyState=o.DONE,i(),w(r)}()},e=r.prototype;return"undefined"!=typeof navigator&&navigator.msSaveOrOpenBlob?function(t,e,n){return e=e||t.name||"download",n||(t=m(t)),navigator.msSaveOrOpenBlob(t,e)}:(e.abort=function(){},e.readyState=e.INIT=0,e.WRITING=1,e.DONE=2,e.error=e.onwritestart=e.onprogress=e.onwrite=e.onabort=e.onerror=e.onwriteend=null,function(t,e,n){return new r(t,e||t.name||"download",n)})}}("undefined"!=typeof self&&self||"undefined"!=typeof window&&window||this);
/* MarcDialogs.js v2016（行为与接口不变，改为可读实现并修复移动端 history 状态处理） */
MarcDialogs=(function(){
	var isIE8=/MSIE 8/.test(navigator.userAgent);
	var supportsHistory=!!(navigator.userAgent.match(/Android|webOS|iPhone|iPad|iPod|BlackBerry|Windows Phone/i) && typeof history.pushState==='function');
	var buttonLabels=['Cancel','Accept'];
	var currentDialog=null;
	var pendingHistoryBack=0;
	var dialogInHistory=false;
	var overlay=document.createElement('div');
	overlay.className='dialog-overlay';
	overlay.style.position='fixed';
	overlay.style.top='0';
	overlay.style.left='0';
	overlay.style.width='100%';
	overlay.style.height='100%';
	overlay.style.zIndex=8000;

	function addEvent(elem, evt, fn){
		if(isIE8)
			elem.attachEvent('on'+evt, fn);
		else
			elem.addEventListener(evt, fn, false);
	}
	function closeOverlay(){
		overlay.className='dialog-overlay';
		if(currentDialog){
			currentDialog.className=currentDialog.className.replace(/ active/g,'');
			currentDialog=null;
		}
	}
	function dialogHistoryKey(dialog){
		if(typeof dialog==='string')
			return dialog;
		if(dialog && typeof dialog.id==='string' && dialog.id)
			return dialog.id.replace(/^dialog-/, '');
		return null;
	}
	function close(){
		if(!currentDialog)
			return;
		if(supportsHistory && dialogInHistory){
			/* 先同步关闭界面再异步回退 history：若等 popstate 再关闭，回退完成前
			   立刻打开的新弹窗会被随后到达的 popstate 误关 */
			closeOverlay();
			dialogInHistory=false;
			pendingHistoryBack++;
			history.go(-1);
		}else{
			/* 桌面端，或移动端回退期间打开、尚未写入 history 记录的弹窗：直接关闭 */
			closeOverlay();
		}
	}
	function focusFirstElement(){
		if(!currentDialog)
			return false;
		for(var i=0; i<currentDialog.dialogElements.length; i++){
			var elem=currentDialog.dialogElements[i];
			if((elem.nodeName==='INPUT' && elem.type!=='hidden') || elem.nodeName!=='INPUT'){
				elem.focus();
				return true;
			}
		}
		return false;
	}
	function center(){
		if(!currentDialog)
			return;
		currentDialog.style.marginLeft='-'+currentDialog.offsetWidth/2+'px';
		currentDialog.style.marginTop='-'+currentDialog.offsetHeight/2-30+'px';
	}

	function showDialog(dialog){
		if(currentDialog)
			currentDialog.className=currentDialog.className.replace(/ active/g,'');
		currentDialog=(typeof dialog==='string')? document.getElementById('dialog-'+dialog) : dialog;
		if(!currentDialog)
			return false;
		overlay.className='dialog-overlay active';
		currentDialog.className+=' active';
		currentDialog.style.position='fixed';
		currentDialog.style.top='50%';
		currentDialog.style.left='50%';
		currentDialog.style.zIndex=8001;
		if(!currentDialog.dialogElements)
			currentDialog.dialogElements=currentDialog.querySelectorAll('input,textarea,select');
		focusFirstElement();
		center();
		return true;
	}

	addEvent(overlay, 'click', close);
	addEvent(window, 'load', function(){
		document.body.appendChild(overlay);
		/* 仅在尚无历史状态时写入基础记录，避免覆盖页面自身维护的 history.state */
		if(supportsHistory && !history.state)
			history.replaceState({myDialog:false}, null, null);
	});
	addEvent(window, 'resize', center);
	if(supportsHistory){
		addEvent(window, 'popstate', function(evt){
			var state=evt.state;
			if(pendingHistoryBack>0){
				/* 本次 popstate 对应 close() 发起的回退：期间若已打开新弹窗，
				   回退完成后再为它补写历史记录，保证之后按返回键仍可关闭它 */
				pendingHistoryBack--;
				if(currentDialog){
					var key=dialogHistoryKey(currentDialog);
					if(key){
						history.pushState({myDialog:key}, null, null);
						dialogInHistory=true;
					}
				}
				return;
			}
			if(state && state.myDialog){
				/* 前进回到弹窗记录：直接显示对应弹窗，不重复写入历史 */
				if(showDialog(state.myDialog))
					dialogInHistory=true;
			}else if(currentDialog && (!state || state.myDialog===false)){
				/* 浏览器回到无状态的历史项时 state 为 null，按关闭弹窗处理，避免读取 null.myDialog 抛错 */
				dialogInHistory=false;
				closeOverlay();
			}
		});
	}
	addEvent(document, 'keydown', function(evt){
		if(!currentDialog)
			return;
		if(evt.keyCode===27){
			if(evt.preventDefault) evt.preventDefault(); else evt.returnValue=false;
			close();
		}else if(evt.keyCode===9 && currentDialog.dialogElements[currentDialog.dialogElements.length-1]===document.activeElement){
			if(evt.preventDefault) evt.preventDefault(); else evt.returnValue=false;
			focusFirstElement();
		}
	});

	var alertDialog=null, confirmDialog=null, confirmCallback=null;
	return{
		open:function(dialog){
			var hadDialog=!!currentDialog;
			if(!showDialog(dialog))
				return;
			if(supportsHistory){
				if(!history.state && pendingHistoryBack===0)
					/* 先确保存在基础记录：首次打开发生在 load 之前时，返回键仍回到本页而非上一个站点 */
					history.replaceState({myDialog:false}, null, null);
				if(pendingHistoryBack>0){
					/* close() 触发的回退尚未完成：当前记录即将被移除，不能在其上写入弹窗状态，
					   留待 popstate 到达后补写 */
					dialogInHistory=false;
				}else if(hadDialog){
					var replaceKey=dialogHistoryKey(dialog);
					if(replaceKey){
						history.replaceState({myDialog:replaceKey}, null, null);
						dialogInHistory=true;
					}
				}else{
					var pushKey=dialogHistoryKey(dialog);
					if(pushKey){
						history.pushState({myDialog:pushKey}, null, null);
						dialogInHistory=true;
					}
				}
			}
		},
		close:close,
		alert:function(msg){
			if(!alertDialog){
				alertDialog=document.createElement('div');
				alertDialog.id='dialog-quick-alert';
				alertDialog.className='dialog';
				alertDialog.msg=document.createElement('div');
				alertDialog.msg.style.textAlign='center';
				alertDialog.appendChild(alertDialog.msg);
				alertDialog.buttons=document.createElement('div');
				alertDialog.buttons.className='buttons';
				var button=document.createElement('button');
				button.className='btn';
				button.innerHTML=buttonLabels[1];
				addEvent(button, 'click', close);
				alertDialog.buttons.appendChild(button);
				alertDialog.appendChild(alertDialog.buttons);
				document.body.appendChild(alertDialog);
			}
			alertDialog.msg.textContent=msg;
			MarcDialogs.open('quick-alert');
		},
		confirm:function(msg, callback){
			if(!confirmDialog){
				confirmDialog=document.createElement('div');
				confirmDialog.id='dialog-quick-confirm';
				confirmDialog.className='dialog';
				confirmDialog.msg=document.createElement('div');
				confirmDialog.msg.style.textAlign='center';
				confirmDialog.appendChild(confirmDialog.msg);
				confirmDialog.buttons=document.createElement('div');
				confirmDialog.buttons.className='buttons';
				var acceptButton=document.createElement('button');
				acceptButton.className='button colored blue with-icon icon9 btn';
				acceptButton.innerHTML=buttonLabels[1];
				addEvent(acceptButton, 'click', function(){
					if(typeof confirmCallback==='function')
						confirmCallback();
				});
				confirmDialog.buttons.appendChild(acceptButton);
				var cancelButton=document.createElement('button');
				cancelButton.className='button with-icon icon3 btn';
				cancelButton.innerHTML=buttonLabels[0];
				addEvent(cancelButton, 'click', close);
				confirmDialog.buttons.appendChild(cancelButton);
				confirmDialog.appendChild(confirmDialog.buttons);
				document.body.appendChild(confirmDialog);
			}
			confirmCallback=callback;
			confirmDialog.msg.textContent=msg;
			MarcDialogs.open('quick-confirm');
		}
	};
})();
/* MarcDragAndDrop.js v20170421 - Marc Robledo 2014-2017 - http://www.marcrobledo.com/license */
MarcDragAndDrop=(function(){
	function addEvent(e,t,f){if(/MSIE 8/.test(navigator.userAgent))e.attachEvent('on'+t,f);else e.addEventListener(t,f,false)}
	var no=function(e){if(typeof e.stopPropagation!=='undefined')e.stopPropagation();else e.cancelBubble=true;if(e.preventDefault)e.preventDefault();else e.returnValue=false}

	function checkIfHasFiles(e){
		if(e.dataTransfer.types)
			for(var i=0;i<e.dataTransfer.types.length;i++)
				if(e.dataTransfer.types[i]==='Files')
					return true;
		return false
	}

	function removeClass(){document.body.className=document.body.className.replace(' dragging-files','')}
	addEvent(document,'dragenter',function(e){
		if(checkIfHasFiles(e)){
			no(e);
			document.body.className+=' dragging-files'
		}
	});
	addEvent(document,'dragexit',function(e){
		//alert('exit');
		no(e);
		removeClass(); /* why!? */
		removeClass();
		removeClass();
		removeClass();
	});
	addEvent(document,'dragover',function(e){
		if(checkIfHasFiles(e))
			no(e)
	});

	var dropOutside=false;
	function enableDropOutside(){
		addEvent(document,'drop',function(e){
			removeClass();
			no(e);
		});
	}
	return{
		add:function(z,f){
			if(!dropOutside){
				enableDropOutside();
			}
			addEvent(document.getElementById(z),'drop',function(e){
				if(!checkIfHasFiles(e))
					return false;
				no(e);
				removeClass();
				f(e.dataTransfer.files)
			});
		},
		addGlobalZone:function(f,t){
			if(!dropOutside){
				enableDropOutside();
			}
			var div=document.createElement('div');
			div.id='drop-overlay';
			div.className='marc-drop-files';
			var span=document.createElement('span');
			if(t)
				span.innerHTML=t;
			else
				span.innerHTML='Drop files here';
			div.appendChild(span);
			document.body.appendChild(div);

			this.add('#drop-overlay',f);
		}
	}
}());







/* savegame load/save */
var tempFile,hasBeenLoaded=false,loadRequestToken=0;
var MAX_SAVEGAME_FILE_SIZE=32*1024*1024;

function _failSavegameLoad(e){
	console.error('Failed to load savegame:', e);
	tempFile=null;
	if(typeof SavegameEditor.unload==='function'){
		try{ SavegameEditor.unload(); }catch(_){}
	}
	/* 加载可能在 hide('dragzone') 之后失败，必须显式恢复加载界面，避免确认弹窗后出现空白页 */
	if(document.getElementById('dragzone')) show('dragzone');
	if(document.getElementById('the-editor')) hide('the-editor');
	if(document.getElementById('toolbar')) hide('toolbar');
	MarcDialogs.alert('Invalid savegame file');
}

function _tempFileLoadFunction(err){
	if(err){
		_failSavegameLoad(err);
		return;
	}
	try{
		if(SavegameEditor.checkValidSavegame()){
			hide('dragzone');

			if(SavegameEditor.preload && !hasBeenLoaded){
				SavegameEditor.preload();
				hasBeenLoaded=true;
			}
			SavegameEditor.load();
			show('the-editor');
			show('toolbar');
		}else if(!(tempFile && tempFile.isCaption)){
			_failSavegameLoad(new Error('Invalid savegame file'));
		}
	}catch(e){
		_failSavegameLoad(e);
	}
}

function _checkLoadableFile(file){
	if(!file || !(file.size>0) || file.size>MAX_SAVEGAME_FILE_SIZE){
		MarcDialogs.alert('Invalid savegame file');
		return false;
	}
	return true;
}

function _beginFileLoad(file){
	if(!_checkLoadableFile(file))
		return null;
	var token=++loadRequestToken;
	return new MarcFile(file, function(err){
		if(token!==loadRequestToken)
			return;
		_tempFileLoadFunction(err);
	});
}

function _loadSavegameFromArrayBuffer(ab, fileName, token){
	if(token!==loadRequestToken)
		return;
	if(!ab || !ab.byteLength || ab.byteLength>MAX_SAVEGAME_FILE_SIZE){
		_failSavegameLoad(new Error('Invalid savegame file size'));
		return;
	}
	tempFile=new MarcFile(ab.byteLength);
	tempFile.fileName=fileName;
	tempFile._u8array=new Uint8Array(ab);
	tempFile._dataView=new DataView(ab);
	_tempFileLoadFunction();
}

function loadSavegameFromInput(input){
	if(!input.files || !input.files.length){
		MarcDialogs.alert('Invalid savegame file');
		return;
	}
	var file=input.files[0];
	/* 先清空 input 的值再加载：否则关闭存档回到载入界面后，再次选择同一个存档时
	   浏览器不会触发 change 事件，导致无法重新载入（Safari 尤为明显） */
	try{ input.value=''; }catch(e){}
	tempFile=_beginFileLoad(file);
}

function _hasHideWarningCookie(){
	try{
		return decodeURIComponent(document.cookie).indexOf('hideWarningMessage=1')>=0;
	}catch(e){
		return document.cookie.indexOf('hideWarningMessage=1')>=0;
	}
}

function saveChanges(){
	try{
		if(!tempFile || !tempFile._u8array)
			throw new Error('No savegame loaded');
		if(_hasHideWarningCookie() || location.protocol==='file:'){ /* chrome does not write cookies in local, so skip warning message in that case */
			SavegameEditor.save();
			tempFile.save();
		}else{
			MarcDialogs.open('warning');
		}
	}catch(e){
		console.error('Failed to save savegame:', e);
		var saveError='Unable to save: invalid savegame data';
		MarcDialogs.alert(typeof _==='function'? _(saveError) : saveError);
	}
}

function closeFileConfirm(){
	MarcDialogs.confirm('All changes will be lost.', function(){
		closeFile();
		MarcDialogs.close()
	});
}
function closeFile(){
	/* 清空已选文件，保证关闭存档后重新选择同一文件也能触发 change 再次载入 */
	var fileInput=document.getElementById('file-load');
	if(fileInput){ try{ fileInput.value=''; }catch(e){} }
	show('dragzone');
	hide('the-editor');
	hide('toolbar');
	if(typeof SavegameEditor.unload==='function')
		SavegameEditor.unload();
}

function getSavegameDefaultName(){
	if(typeof SavegameEditor.Filename==='string')
		return SavegameEditor.Filename;
	return SavegameEditor.Filename[0]
}
function getSavegameAllNames(){
	if(typeof SavegameEditor.Filename==='string')
		return SavegameEditor.Filename;
	else{
		var s='';
		for(var i=0; i<SavegameEditor.Filename.length; i++){
			if(i){
				if(i===(SavegameEditor.Filename.length-1))
					s+=' or ';
				else
					s+=', ';
			}
			s+=SavegameEditor.Filename[i];
		}
		return s
	}
}


window.addEventListener('load', function(){
	var dragZone=document.createElement('div');
	dragZone.id='dragzone';
	dragZone.className='wrapper';
	var dragMessage=document.createElement('div');
	dragMessage.id='dragzone-message';
	dragMessage.innerHTML='<button class="close" onclick="document.getElementById(\'file-load\').click()"><i class=\"icon disk\"></i> Browse '+getSavegameAllNames()+'</button> or drop it here';

	var inputFile=document.createElement('input');
	inputFile.type='file';
	inputFile.className='hidden';
	inputFile.id='file-load';
	inputFile.addEventListener('change', function(){
		loadSavegameFromInput(this);
	}, false);

	dragZone.appendChild(dragMessage);
	dragZone.appendChild(inputFile);
	document.body.appendChild(dragZone);


	if(!SavegameEditor.noDemo){
		var demoMessage=document.createElement('button');
		demoMessage.id='demo';
		demoMessage.innerHTML='Do you want to try it out? <u>Try an example savegame</u>';
		demoMessage.addEventListener('click', function(){
			var filename=getSavegameDefaultName();
			var token=++loadRequestToken;
			if(typeof window.fetch==='function'){
				fetch(filename)
					.then(function(res){
						if(!res.ok)
							throw new Error('HTTP '+res.status);
						return res.arrayBuffer();
					}) // Gets the response and returns it as a blob
					.then(function(ab){
						_loadSavegameFromArrayBuffer(ab, filename, token);
					})
					.catch(function(){
						if(token===loadRequestToken)
							MarcDialogs.alert(typeof _==='function'? _('Unexpected error: can\'t download example savegame') : 'Unexpected error: can\'t download example savegame');
					});
			}else{
				var oReq=new XMLHttpRequest();
				oReq.open('GET', filename, true);
				oReq.responseType='arraybuffer';

				oReq.onload=function(oEvent){
					if(this.status===200 && oReq.response) {
						_loadSavegameFromArrayBuffer(oReq.response, filename, token);
					}else if(token===loadRequestToken){
						MarcDialogs.alert(typeof _==='function'? _('Unexpected error: can\'t download example savegame') : 'Unexpected error: can\'t download example savegame');
					}
				};

				oReq.onerror=function(oEvent){
					if(token===loadRequestToken)
						MarcDialogs.alert(typeof _==='function'? _('Unexpected error: can\'t download example savegame') : 'Unexpected error: can\'t download example savegame');
				};

				oReq.send(null);
			}
		}, false);
		dragZone.appendChild(demoMessage);
	}


	MarcDragAndDrop.add('dragzone', function(droppedFiles){
		if(!droppedFiles || !droppedFiles.length){
			MarcDialogs.alert('Invalid savegame file');
			return;
		}
		tempFile=_beginFileLoad(droppedFiles[0]);
	});


	var warningDialog=document.createElement('div');
	warningDialog.className='dialog';
	warningDialog.id='dialog-warning';
	warningDialog.innerHTML='Use this tool at your own risk. By using it, you are responsible of any data lost.';
	var divButtons=document.createElement('div');
	divButtons.className='buttons';
	var understandButton=document.createElement('button');
	understandButton.className='btn';
	understandButton.innerHTML='I understand';
	understandButton.addEventListener('click',function(){
		var EXPIRE_DAYS=3;
		var d=new Date();
		d.setTime(d.getTime()+(EXPIRE_DAYS*24*60*60*1000));
		document.cookie="hideWarningMessage=1;expires="+d.toUTCString();//+";path=./";
		MarcDialogs.close();
		saveChanges();
	}, false);
	divButtons.appendChild(understandButton);
	warningDialog.appendChild(divButtons);
	document.body.appendChild(warningDialog);
}, false);




/* binary and other helpers */
function compareBytes(offset,a2){
	var a1=tempFile.readBytes(offset, a2.length);

	for(var i=0;i<a1.length;i++)
		if(a1[i]!=a2[i])
			return false;
	return true
}
function intToHex(i){var s=i.toString(16);while(s.length%2!=0)s='0'+s;return '0x'+s}
function genRange(min,max){var a=[];for(var i=min;i<=max;i++)a.push(i);return a}
function escapeHtml(value){
	return String(value==null? '' : value).replace(/[&<>"']/g, function(c){
		return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
	});
}


/* DOM manipulation */
function show(e,p){document.getElementById(e).style.display=p||'block'}
function hide(e){document.getElementById(e).style.display='none'}
function empty(e){var el=document.getElementById(e);while(el.firstChild)el.removeChild(el.firstChild)}

function row(sizes){
	var r=document.createElement('div');
	r.className='row';
	for(var i=0;i<sizes.length;i++)
		r.appendChild(col(sizes[i], arguments[i+1]));
	return r
}
function col(size,inner){
	var c=document.createElement('div');
	c.className='columns c'+size;
	c.appendChild(inner);
	return c
}



function fixNumericFieldValue(field){
	var isFloat=/^float-/.test(field.id);
	var raw=String(field.value).trim();
	var val;
	if(isFloat){
		val=/^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?$/.test(raw)? parseFloat(raw) : NaN;
	}else{
		val=/^[+-]?\d+$/.test(raw)? parseInt(raw,10) : NaN;
	}

	var hasMin=typeof field.minValue==='number' && isFinite(field.minValue);
	var hasMax=typeof field.maxValue==='number' && isFinite(field.maxValue);
	if(isNaN(val)){
		val=hasMin? field.minValue : 0;
	}else{
		if(hasMin && val<field.minValue)
			val=field.minValue;
		if(hasMax && val>field.maxValue)
			val=field.maxValue;
	}
	if(val===0)
		val=0; /* avoid negative zero */
	field.value=val;
}
function fixNumericFieldValueFromEvent(){fixNumericFieldValue(this)}


function inputNumber(id,min,max,def){
	var input=document.createElement('input');
	input.id='number-'+id;
	input.className='full-width text-right';
	input.type='text'; /* type='number' validation breaks getting input value when it's not valid */
	input.minValue=min;
	input.maxValue=max;
	input.value=def;
	input.addEventListener('change', fixNumericFieldValueFromEvent, false);
	return input;
}
function inputFloat(id,min,max,def){
	var input=document.createElement('input');
	input.id='float-'+id;
	input.className='full-width text-right';
	input.type='text';
	input.minValue=min;
	input.maxValue=max;
	input.value=def;
	input.addEventListener('change', fixNumericFieldValueFromEvent, false);
	return input
}
function input(id,def){
	var input=document.createElement('input');
	input.id='input-'+id;
	input.className='full-width';
	input.type='text';
	input.value=def;
	return input
}
function checkbox(id,val){
	var input=document.createElement('input');
	input.id='checkbox-'+id;
	input.type='checkbox';
	if(val)
		input.value=val;
	return input
}
function select(id,options,func,def){
	var select;
	if(document.getElementById('select-'+id)){
		select=document.getElementById('select-'+id);
	}else{
		select=document.createElement('select');
		select.id='select-'+id;
		select.className='full-width';
	}
	var unknownValue=typeof def!=='undefined';
	if(options){
		for(var i=0; i<options.length; i++){
			if(typeof options[i] === 'number'){
				var option=document.createElement('option');
				option.value=options[i];
				option.textContent=options[i];
				select.appendChild(option);
			}else if(typeof options[i] === 'string'){
				var option=document.createElement('option');
				option.value=i;
				option.textContent=options[i];
				select.appendChild(option);
			}else if(typeof options[i] === 'object' && typeof options[i].value!=='undefined' && typeof options[i].name!=='undefined'){
				var option=document.createElement('option');
				option.value=options[i].value;
				option.textContent=options[i].name;
				select.appendChild(option);
			}else if(typeof options[i] === 'object'){
				select.appendChild(options[i]);
			}

			if(unknownValue && options[i].value==def){
				unknownValue=false;
			}
		}
	}

	if(func)
		select.addEventListener('change',func,false);

	if(unknownValue){
		var option=document.createElement('option');
		option.value=def;
		option.textContent='['+(typeof def==='number'? def.toString(16) : def)+']';
		select.appendChild(option);
	}

	if(typeof def!=='undefined')
		select.value=def;

	return select
}

function dialog(id){
	var dialog=document.createElement('div');
	dialog.className='dialog';
	dialog.id='dialog-'+id;
	for(var i=1; i<arguments.length; i++)
		dialog.appendChild(arguments[i]);
	document.getElementById('the-editor').appendChild(dialog);
	return dialog
}
function div(className){
	var div=document.createElement('div');
	var elementsStart=0;
	if(typeof arguments[0]==='string'){
		div.className=arguments[0];
		elementsStart++;
	}
	for(var i=elementsStart; i<arguments.length; i++)
		div.appendChild(arguments[i]);
	return div
}
function button(text, className, func){
	var button=document.createElement('button');
	button.textContent=text;
	if(typeof className === 'string')
		button.className=className;
	button.addEventListener('click', func, false);
	return button
}
function label(forId,text){
	var label=document.createElement('label');
	label.htmlFor=forId;
	label.textContent=text;
	return label
}
function span(text){
	var span=document.createElement('span');
	span.textContent=text;
	return span
}
function hr(){return document.createElement('hr')}





	
function getValue(f){
	var field=getField(f);
	if(/^number-/.test(field.id)){
		fixNumericFieldValue(field);
		return parseInt(field.value);

	}else if(/^float-/.test(field.id)){
		fixNumericFieldValue(field);
		return parseFloat(field.value);

	}else if(/^input-/.test(field.id) || /^select-/.test(field.id)){
		return field.value
	}else if(/^span-/.test(field.id)){
		return field.innerHTML
	}
}
function get(e){return document.getElementById(e)}
function getField(field){
	return document.getElementById('input-'+field) || document.getElementById('number-'+field) || document.getElementById('float-'+field) || document.getElementById('checkbox-'+field) || document.getElementById('select-'+field) || document.getElementById('span-'+field) || document.getElementById(field)
}
/* 转义 HTML 特殊字符，避免存档中的任意文本被当作标记解析 */
function escapeHTMLText(s){
	return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}
function setValue(f,val){
	var field=getField(f);
	if(/^span-/.test(field.id)){
		/* 仅放行计数器与版本号使用的成对 <small>...</small> 标记，其余内容一律转义 */
		field.innerHTML=escapeHTMLText(val).replace(/&lt;small&gt;([\s\S]*?)&lt;\/small&gt;/g,'<small>$1</small>');
	}else{
		field.value=val;
	}
}

function setNumericRange(f,min,max){
	var field=getField(f);
	field.className+=' text-right';
	field.minValue=min;
	field.maxValue=max;
	field.addEventListener('change', fixNumericFieldValueFromEvent, false);
	fixNumericFieldValue(field);
}


/* 所有 MarcFile 读写操作强制边界检查：杜绝越界读写与 undefined 偏移造成的存档损坏 */
(function(){
	function assertRange(file, offset, size, method){
		var buf=file && file._u8array;
		if(!buf)
			throw new Error('MarcFile: data not loaded ('+method+')');
		if(typeof offset!=='number' || offset<0 || Math.floor(offset)!==offset ||
			typeof size!=='number' || size<0 || Math.floor(size)!==size ||
			offset+size>buf.length)
			throw new Error('MarcFile: out-of-bounds '+method+' at offset '+offset+' (size '+size+', fileSize '+buf.length+')');
	}

	/* DOM 下拉框/输入框的值常为数字字符串（例如 select-max-hearts 的 "12"），
	   旧版 DataView.setUint32/setFloat32 会隐式转数字；保留该兼容性，仅拒绝非有限数值 */
	function toFiniteNumber(value, name){
		if(typeof value==='string')
			value=Number(value.trim()===''? 0 : value);
		if(typeof value!=='number' || !isFinite(value))
			throw new Error('MarcFile: invalid numeric value for '+name);
		return value;
	}

	var fixedSizeMethods={
		readU8:1, readU16:2, readU24:3, readU32:4, readS8:1, readS16:2, readS32:4,
		readF32:4, readF64:8,
		writeU8:1, writeU16:2, writeU24:3, writeU32:4, writeS8:1, writeS16:2, writeS32:4,
		writeF32:4, writeF64:8
	};
	Object.keys(fixedSizeMethods).forEach(function(name){
		var original=MarcFile.prototype[name];
		if(typeof original!=='function')
			return;
		var size=fixedSizeMethods[name];
		var isWrite=/^write/.test(name);
		MarcFile.prototype[name]=function(offset, value){
			assertRange(this, offset, size, name);
			if(isWrite)
				value=toFiniteNumber(value, name);
			return original.call(this, offset, value);
		};
	});

	function wrapVariableLength(name, getSize, checkNumericArg, normalizeNumericArg){
		var original=MarcFile.prototype[name];
		if(typeof original!=='function')
			return;
		MarcFile.prototype[name]=function(offset, arg1, arg2){
			if(checkNumericArg)
				arg1=toFiniteNumber(arg1, name);
			if(normalizeNumericArg && typeof arg2==='string')
				arg2=toFiniteNumber(arg2, name);
			assertRange(this, offset, getSize(arg1, arg2), name);
			return original.call(this, offset, arg1, arg2);
		};
	}
	wrapVariableLength('readBytes', function(length){return length;}, true);
	wrapVariableLength('writeBytes', function(bytes){return bytes? bytes.length : 0;});
	wrapVariableLength('readString', function(length){return length;}, true);
	wrapVariableLength('writeString', function(str, length){return typeof length==='number'? length : (str? str.length : 0);}, false, true);
	wrapVariableLength('readU16String', function(maxLength){return maxLength*2;}, true);
	wrapVariableLength('writeU16String', function(maxLength){return maxLength*2;}, true);
}());
