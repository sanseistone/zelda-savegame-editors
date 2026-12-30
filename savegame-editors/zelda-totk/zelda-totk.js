/*
	The legend of Zelda: Tears of the Kingdom savegame editor (last update 2025-06-13)

	by Marc Robledo 2023-2025
*/

var currentEditingItem;

/*
	Blueprint preview is provided by the third-party service blehditor.ssmvc.org.
	When the service is unreachable, directly navigating the popup leaves it hanging
	on about:blank. We instead write a self-contained loader page into the popup that
	probes the host and shows a fallback panel (retry / force open / download .cai).
*/
var BlueprintPreview={
	SERVICE_ORIGIN:'https://blehditor.ssmvc.org',
	HYRULE_URL:'https://www.hyruleworks.com/',
	PING_TIMEOUT:9000,

	texts:function(){
		var t=function(key, fallback){ return (typeof _==='function')? _(key) : fallback; };
		return {
			preparing:t('Preparing blueprint preview','Preparing blueprint preview...'),
			connecting:t('Connecting to blueprint preview','Connecting to third-party blueprint viewer...'),
			unavailable:t('Blueprint preview service unavailable','Blueprint preview service unavailable'),
			description:t('Preview service unreachable description','The third-party preview service blehditor.ssmvc.org is unreachable.'),
			retry:t('Retry','Retry'),
			openAnyway:t('Open preview directly','Open preview anyway'),
			downloadCai:t('Download .cai blueprint','Download .cai blueprint'),
			hyrule:t('Visit HyruleWorks','Visit HyruleWorks')
		};
	},

	waitingHtml:function(title){
		return '<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'
			+'<title>'+title.replace(/[<>&"]/g,'')+'</title>'
			+'<style>html,body{margin:0;height:100%;background:#14201c;color:#dfe8e3;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif}'
			+'.wrap{height:100%;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:18px}'
			+'.spin{width:42px;height:42px;border:4px solid rgba(255,255,255,.15);border-top-color:#6fc3a8;border-radius:50%;animation:bpspin 1s linear infinite}'
			+'@keyframes bpspin{to{transform:rotate(360deg)}}'
			+'p{margin:0;font-size:15px;opacity:.85}</style></head>'
			+'<body><div class="wrap"><div class="spin"></div><p>'+title+'</p></div></body></html>';
	},

	buildPage:function(cfg){
		var configJson=JSON.stringify({
			viewerUrl:cfg.viewerUrl,
			origin:cfg.origin,
			caiBase64:cfg.caiBase64||'',
			caiFileName:cfg.caiFileName||'blueprint.cai',
			pingTimeout:BlueprintPreview.PING_TIMEOUT,
			t:cfg.texts,
			hyruleUrl:BlueprintPreview.HYRULE_URL
		});
		return [
			'<!DOCTYPE html>',
			'<html lang="zh-CN"><head><meta charset="utf-8">',
			'<meta name="viewport" content="width=device-width,initial-scale=1">',
			'<title>Blueprint Preview</title>',
			'<style>',
			'html,body{margin:0;min-height:100%;background:#14201c;color:#dfe8e3;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"PingFang SC","Microsoft YaHei",sans-serif}',
			'body{display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box}',
			'.card{width:100%;max-width:560px;background:#1c2b25;border:1px solid rgba(255,255,255,.08);border-radius:14px;padding:30px 28px;box-shadow:0 18px 50px rgba(0,0,0,.45)}',
			'.spin{width:40px;height:40px;margin:0 auto 16px;border:4px solid rgba(255,255,255,.15);border-top-color:#6fc3a8;border-radius:50%;animation:bpspin 1s linear infinite}',
			'@keyframes bpspin{to{transform:rotate(360deg)}}',
			'h2{margin:0 0 10px;font-size:19px;text-align:center}',
			'.desc{margin:0 0 22px;font-size:14px;line-height:1.7;opacity:.82;text-align:center}',
			'.actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center}',
			'button,a.btn{appearance:none;border:1px solid rgba(255,255,255,.18);background:#263831;color:#eef5f1;font:inherit;font-size:14px;padding:10px 16px;border-radius:9px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;gap:6px}',
			'button:hover,a.btn:hover{background:#31473e}',
			'a.primary,button.primary{background:#2f7d63;border-color:#3f9b7c}',
			'a.primary:hover,button.primary:hover{background:#3a9175}',
			'.note{margin-top:18px;text-align:center;font-size:12px;opacity:.55;line-height:1.6}',
			'.note a{color:#8fd3bd}',
			'[hidden]{display:none!important}',
			'</style></head><body>',
			'<div class="card">',
			'  <div id="panel-loading">',
			'    <div class="spin"></div>',
			'    <h2 id="loading-title"></h2>',
			'    <p class="desc" id="loading-text"></p>',
			'  </div>',
			'  <div id="panel-error" hidden>',
			'    <h2 id="error-title"></h2>',
			'    <p class="desc" id="error-desc"></p>',
			'    <div class="actions">',
			'      <button id="btn-retry" type="button"></button>',
			'      <a id="btn-open" class="btn primary"></a>',
			'      <button id="btn-cai" class="primary" type="button"></button>',
			'      <a id="btn-hyrule" class="btn" target="_blank" rel="noopener"></a>',
			'    </div>',
			'    <div class="note">blehditor.ssmvc.org · SuperSpazzy</div>',
			'  </div>',
			'</div>',
			'<script>',
			'(function(){',
			'	var CFG='+configJson+';',
			'	var $=function(id){return document.getElementById(id);};',
			'	$("loading-title").textContent=CFG.t.connecting;',
			'	$("loading-text").textContent=CFG.origin;',
			'	$("error-title").textContent=CFG.t.unavailable;',
			'	$("error-desc").textContent=CFG.t.description;',
			'	$("btn-retry").textContent=CFG.t.retry;',
			'	$("btn-open").textContent=CFG.t.openAnyway;',
			'	$("btn-open").href=CFG.viewerUrl;',
			'	$("btn-cai").textContent=CFG.t.downloadCai;',
			'	$("btn-hyrule").textContent=CFG.t.hyrule;',
			'	$("btn-hyrule").href=CFG.hyruleUrl;',
			'	if(!CFG.caiBase64){ $("btn-cai").style.display="none"; }',
			'	var loading=$("panel-loading"), errorPanel=$("panel-error");',
			'	var finished=false, timer=null;',
			'	function showError(){ loading.hidden=true; errorPanel.hidden=false; }',
			'	function finish(ok){',
			'		if(finished) return; finished=true;',
			'		if(timer) clearTimeout(timer);',
			'		if(ok){ window.location.replace(CFG.viewerUrl); } else { showError(); }',
			'	}',
			'	function attempt(){',
			'		finished=false;',
			'		errorPanel.hidden=true; loading.hidden=false;',
			'		if(timer) clearTimeout(timer);',
			'		timer=setTimeout(function(){ finish(false); }, CFG.pingTimeout||9000);',
			'		if(!window.fetch){ finish(false); return; }',
			'		try{',
			'			var pingUrl=CFG.origin+"/?_ping="+Date.now();',
			'			fetch(pingUrl,{mode:"no-cors",cache:"no-store",credentials:"omit"})',
			'				.then(function(){ finish(true); })',
			'				.catch(function(){ finish(false); });',
			'		}catch(e){ finish(false); }',
			'	}',
			'	function b64ToBytes(b64){',
			'		var bin=atob(b64), len=bin.length, bytes=new Uint8Array(len);',
			'		for(var i=0;i<len;i++) bytes[i]=bin.charCodeAt(i);',
			'		return bytes;',
			'	}',
			'	$("btn-retry").addEventListener("click", attempt);',
			'	$("btn-cai").addEventListener("click", function(){',
			'		if(!CFG.caiBase64) return;',
			'		try{',
			'			var blob=new Blob([b64ToBytes(CFG.caiBase64)],{type:"application/octet-stream"});',
			'			var url=URL.createObjectURL(blob);',
			'			var a=document.createElement("a");',
			'			a.href=url; a.download=CFG.caiFileName;',
			'			document.body.appendChild(a); a.click();',
			'			setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 5000);',
			'		}catch(e){}',
			'	});',
			'	attempt();',
			'})();',
			'<\/script>',
			'</body></html>'
		].join('\n');
	}
};

SavegameEditor={
	Name:'The legend of Zelda: Tears of the Kingdom',
	Filename:['progress.sav','caption.sav'],
	Version:20250613,

	/* Settings */
	Settings:{
		lang:'en'
	},

	/* Constants */
	Constants:{
		GAME_VERSIONS:[
			{version:'v1.0', fileSize:2307552, header:0x0046c3c8, metaDataStart:0x0003c050},
			{version:'v1.1.x/v1.2.x', fileSize:2307656, header:0x0047e0f4, metaDataStart:0x0003c088},
			{version:'v1.4.x', fileSize:2307856 , header:0x0049e946, metaDataStart:0x0003c138}
		]
	},

	/* Hashes */
	Hashes:[
		0xfbe01da1, 'PlayerStatus.MaxLife', false,
		0xa77921d7, 'PlayerStatus.CurrentRupee', false,
		//0x31ab5580, 'PlayerStatus.Life',
		0xf9212c74, 'PlayerStatus.MaxStamina', false,
		0x15ec5858, 'HorseInnMemberPoint', false,
		0xe573f564, 'Playtime', false, //unknown key
		0xafd01d68, 'PlayerStatus.MaxEnergy', false,

		0xc884818d, 'PlayerStatus.SavePos', true, //Vector3F
		0x1d6189da, 'Sequence_CurrentBanc', true, //String64
		0xd7a3f6ba, 'Pouch.Weapon.ValidNum', true,
		0xc61785c2, 'Pouch.Bow.ValidNum', true,
		0x05271e7d, 'Pouch.Shield.ValidNum', true,

		0x14d7f4c4, 'MapData.IconData.StampData.Type', true,
		0xf24fc2e7, 'MapData.IconData.StampData.Pos', true,
		0xd2025694, 'MapData.IconData.StampData.Layer', true,

		0xd27f8651, 'AutoBuilder.Draft.Content.Index', true, //S32, array length=30
		0xa56722b6, 'AutoBuilder.Draft.Content.CombinedActorInfo', true, //binary data (size=6688)
		0xc5bf2815, 'AutoBuilder.Draft.Content.CameraPos', true, //Vector3F
		0xef74dca7, 'AutoBuilder.Draft.Content.CameraAt', true //Vector3F
	],


	/* read/write data */
	readU32:function(hashKey, arrayIndex){
		if(typeof arrayIndex==='number')
			return tempFile.readU32(SavegameEditor.Offsets[hashKey] + 0x04 + arrayIndex*0x04);
		return tempFile.readU32(SavegameEditor.Offsets[hashKey]);
	},
	readS32:function(hashKey, arrayIndex){
		if(typeof arrayIndex==='number')
			return tempFile.readS32(SavegameEditor.Offsets[hashKey] + 0x04 + arrayIndex*0x04);
		return tempFile.readS32(SavegameEditor.Offsets[hashKey]);
	},
	readF32:function(hashKey, arrayIndex){
		if(typeof arrayIndex==='number')
			return tempFile.readF32(SavegameEditor.Offsets[hashKey] + 0x04 + arrayIndex*0x04);
		return tempFile.readF32(SavegameEditor.Offsets[hashKey]);
	},
	readVector2F:function(hashKey, arrayIndex){
		if(typeof arrayIndex==='number'){
			return {
				x: tempFile.readF32(SavegameEditor.Offsets[hashKey] + 0x04 + arrayIndex*0x08),
				y: tempFile.readF32(SavegameEditor.Offsets[hashKey] + 0x04 + arrayIndex*0x08 + 0x04)
			}
		}
		return {
			x: tempFile.readF32(SavegameEditor.Offsets[hashKey]),
			y: tempFile.readF32(SavegameEditor.Offsets[hashKey] + 0x04)
		}
	},
	readVector3F:function(hashKey, arrayIndex){
		if(typeof arrayIndex==='number'){
			return {
				x: tempFile.readF32(SavegameEditor.Offsets[hashKey] + 0x04 + arrayIndex*0x0c),
				y: tempFile.readF32(SavegameEditor.Offsets[hashKey] + 0x04 + arrayIndex*0x0c + 0x04),
				z: tempFile.readF32(SavegameEditor.Offsets[hashKey] + 0x04 + arrayIndex*0x0c + 0x08)
			}
		}
		return {
			x: tempFile.readF32(SavegameEditor.Offsets[hashKey]),
			y: tempFile.readF32(SavegameEditor.Offsets[hashKey] + 0x04),
			z: tempFile.readF32(SavegameEditor.Offsets[hashKey] + 0x08)
		}
	},
	readString64:function(hashKey, arrayIndex){
		if(typeof arrayIndex==='number')
			return tempFile.readString(SavegameEditor.Offsets[hashKey] + 0x04 + arrayIndex*0x40, 0x40).replace(/\u0000+$/,'');
		return tempFile.readString(SavegameEditor.Offsets[hashKey], 0x40).replace(/\u0000+$/,'');
	},
	readStringUTF8:function(hashKey, arrayIndex){
		var offset=this.Offsets[hashKey];
		if(typeof arrayIndex==='number')
			offset+=0x04 + arrayIndex*0x20;
		var str='';
		for(var i=0; i<0x20; i+=2){
			var charCode=tempFile.readU16(offset);
			if(!charCode)
				break;
			str+=String.fromCharCode(charCode);
			offset+=2;
		}
		return str.replace(/\u0000+$/,'');
	},

	_readArray:function(hashKey, arrayIndex, callback){
		var arraySize=SavegameEditor.readU32(hashKey);
		if(typeof arrayIndex==='number'){
			if(arrayIndex>=0 && arrayIndex<arraySize)
				return callback(hashKey, arrayIndex);
			return null;
		}
		var elems=[];
		for(var i=0; i<arraySize; i++){
			elems.push(callback(hashKey, i));
		}
		return elems;
	},
	readU32Array:function(hashKey, arrayIndex){
		return this._readArray(hashKey, arrayIndex, this.readU32);
	},
	readS32Array:function(hashKey, arrayIndex){
		return this._readArray(hashKey, arrayIndex, this.readS32);
	},
	readVector3FArray:function(hashKey, arrayIndex){
		return this._readArray(hashKey, arrayIndex, this.readVector3F);
	},
	readString64Array:function(hashKey, arrayIndex){
		return this._readArray(hashKey, arrayIndex, this.readString64);
	},
	readStringUTF8Array:function(hashKey, arrayIndex){
		return this._readArray(hashKey, arrayIndex, this.readStringUTF8);
	},
	readBinaryArray:function(hashKey, arrayIndex){
		var allData=[];
		var offset=this.Offsets[hashKey];
		var max=tempFile.readU32(offset);
		offset+=4;
		for(var i=0; i<max; i++){
			var len=tempFile.readU32(offset);
			offset+=4;
			var data=tempFile.readBytes(offset, len);
			if(typeof arrayIndex==='number'){
				if(i===arrayIndex)
					return data;
			}else{
				allData.push(data);
			}
			offset+=len;
		}
		return allData;
	},

	writeU32:function(hashKey, arrayIndex, value){
		if(typeof arrayIndex==='number')
			tempFile.writeU32(this.Offsets[hashKey] + 0x04 + arrayIndex*0x04, value);
		else
			tempFile.writeU32(this.Offsets[hashKey], value);
	},
	writeS32:function(hashKey, arrayIndex, value){
		if(typeof arrayIndex==='number')
			tempFile.writeS32(this.Offsets[hashKey] + 0x04 + arrayIndex*0x04, value);
		else
			tempFile.writeS32(this.Offsets[hashKey], value);
	},
	writeString64:function(hashKey, arrayIndex, value){
		if(typeof arrayIndex==='number')
			tempFile.writeString(this.Offsets[hashKey] + 0x04 + arrayIndex*0x40, value, 0x40);
		else
			tempFile.writeString(this.Offsets[hashKey], value, 0x40);
	},
	writeStringUTF8:function(hashKey, arrayIndex, value){
		var bytes=new Array(0x20);
		for(var i=0; i<value.length; i++){
			var charCode=value.charCodeAt(i);
			bytes[i*2 + 0]=charCode & 0xff;
			bytes[i*2 + 1]=charCode >>> 8;
		}
		for(i=i*2; i<bytes.length; i++){
			bytes[i]=0;
		}

		if(typeof arrayIndex==='number')
			tempFile.writeBytes(this.Offsets[hashKey] + 0x04 + arrayIndex*0x20, bytes);
		else
			tempFile.writeBytes(this.Offsets[hashKey], bytes);
	},
	writeF32:function(hashKey, arrayIndex, value){
		if(typeof arrayIndex==='number')
			tempFile.writeF32(this.Offsets[hashKey] + 0x04 + arrayIndex*0x04, value);
		else
			tempFile.writeF32(this.Offsets[hashKey], value);
	},
	writeVector2F:function(hashKey, arrayIndex, vector){
		if(typeof arrayIndex==='number'){
			tempFile.writeF32(this.Offsets[hashKey] + 0x04 + arrayIndex*0x08, vector.x);
			tempFile.writeF32(this.Offsets[hashKey] + 0x04 + arrayIndex*0x08 + 0x04, vector.y);
		}else{
			tempFile.writeF32(this.Offsets[hashKey], vector.x);
			tempFile.writeF32(this.Offsets[hashKey] + 0x04, vector.y);
		}
	},
	writeVector3F:function(hashKey, arrayIndex, vector){
		var offset=tempFile.readF32(SavegameEditor.Offsets[hashKey]);
		if(typeof arrayIndex==='number'){
			tempFile.writeF32(this.Offsets[hashKey] + 0x04 + arrayIndex*0x0c, vector.x);
			tempFile.writeF32(this.Offsets[hashKey] + 0x04 + arrayIndex*0x0c + 0x04, vector.y);
			tempFile.writeF32(this.Offsets[hashKey] + 0x04 + arrayIndex*0x0c + 0x08, vector.z);
		}else{
			tempFile.writeF32(this.Offsets[hashKey], vector.x);
			tempFile.writeF32(this.Offsets[hashKey] + 0x04, vector.y);
			tempFile.writeF32(this.Offsets[hashKey] + 0x08, vector.z);
		}
	},
	writeBinary:function(hashKey, arrayIndex, data){
		var offset=this.Offsets[hashKey];
		var max=tempFile.readU32(offset);
		offset+=4;
		for(var i=0; i<max; i++){
			var len=tempFile.readU32(offset);
			offset+=4;
			if(arrayIndex===i){
				/* 安全护栏：目标条目现有长度必须容得下数据。
				   空槽 len=0，原地写会打断后续长度链、损坏存档；
				   新建槽必须走 AutoBuilder.insertIntoEmptySlot 整段插入。 */
				if(!data || data.length>len){
					console.error('writeBinary refused: target entry '+i+' len='+len+' < data '+(data?data.length:0)+' (use insertIntoEmptySlot for empty slots)');
					return false;
				}
				tempFile.writeBytes(offset, data);
				return true;
			}
			offset+=len;
		}
		return false;
	},


	/* settings */
	loadSettings:function(){
		try{
			if(typeof localStorage==='object' && localStorage.getItem('zelda-totk-sge-settings')){
				var loadedSettings=JSON.parse(localStorage.getItem('zelda-totk-sge-settings'));
				if(loadedSettings && typeof loadedSettings.lang==='string'){
					this.Settings.lang=loadedSettings.lang.toLowerCase().trim();
				}
			}
		}catch(e){
			console.warn('Failed to load settings:', e);
		}
	},
	saveSettings:function(){
		try{
			if(typeof localStorage==='object'){
				localStorage.setItem('zelda-totk-sge-settings', JSON.stringify(this.Settings));
			}
		}catch(e){
			console.warn('Failed to save settings:', e);
		}
	},



	/* private functions */
	_getOffsets:function(){
		var ret=true;
		this.Offsets={};
		for(var i=0x000028; i<Variable.hashTableEnd; i+=8){
			var hash=tempFile.readU32(i);
			var foundHashIndex=this.Hashes.indexOf(hash);
			if(hash===0xa3db7114){ //guidsArray
				this.guidsArrayOffset=tempFile.readU32(i+4);
				break;
			}else if(foundHashIndex!==-1){
				if(this.Hashes[foundHashIndex+2]) //isPointer
					this.Offsets[this.Hashes[foundHashIndex+1]]=tempFile.readU32(i+4);
				else
					this.Offsets[this.Hashes[foundHashIndex+1]]=i+4;
			}
		}
		for(var i=0; i<this.Hashes.length; i+=3){
			if(typeof this.Offsets[this.Hashes[i+1]] === 'undefined'){
				console.error('hash '+this.Hashes[i+1]+' not found');
				ret=false;
			}
		}
		this.guidsArray=[];
		for(var i=this.guidsArrayOffset; i<tempFile.fileSize; i+=8){
			var lower=tempFile.readU32(i);
			var upper=tempFile.readU32(i+4);
			if(lower===0 && upper===0){
				break;
			}
			lower=Variable.toHexString(lower).replace('0x','');
			upper=Variable.toHexString(upper);
			this.guidsArray.push(BigInt(upper+lower));
		}
		return ret;
	},
	_hashIndexFile:null,
	_hashOffsetMap:null,
	_buildHashIndex:function(){
		var map=Object.create(null);
		for(var i=0x000028; i<Variable.hashTableEnd; i+=8){
			var hash=tempFile.readU32(i);
			if(hash===0xa3db7114) //found MetaData.SaveTypeHash
				break;
			if(!(hash in map))
				map[hash]=i+4;
		}
		this._hashOffsetMap=map;
		this._hashIndexFile=tempFile;
	},
	_getOffsetsByHashes:function(hashes, single){
		if(!this._hashOffsetMap || this._hashIndexFile!==tempFile)
			this._buildHashIndex();
		if(single || typeof hashes==='number'){
			var onlyHash=typeof hashes==='number'? hashes : hashes[0];
			var singleOffset=this._hashOffsetMap[onlyHash];
			return typeof singleOffset==='number'? singleOffset : false;
		}
		var offsets={};
		for(var i=0; i<hashes.length; i++){
			var offset=this._hashOffsetMap[hashes[i]];
			if(typeof offset==='number')
				offsets[hashes[i]]=offset;
			else
				console.error('hash ['+i+']:'+hashes[i].toString(16)+' not found');
		}
		return offsets;
	},
	_findGuid:function(guid){
		if(typeof guid==='string')
			guid=BigInt(guid);
		else if(typeof guid!=='bigint')
			throw new Error('Invalid BigInt value');

		for(var i=0; i<this.guidsArray.length; i++){
			if(guid===this.guidsArray[i])
				return true;
		}
		return false;
	},
	_addGuid:function(guid){
		if(typeof guid==='string')
			guid=BigInt(guid);
		else if(typeof guid!=='bigint')
			throw new Error('Invalid BigInt value');

		this.guidsArray.push(guid);
	},
	_saveGuidsArray:function(){
		this.guidsArray.sort(function(a, b){
			if(a > b)
				return 1;
			else if(a < b)
				return -1;
			else
				return 0;
		});

		var offset=this.guidsArrayOffset;
		for(var i=0; i<this.guidsArray.length; i++){
			var split=Variable.splitUInt64(this.guidsArray[i]);
			tempFile.writeU32(offset, split[0]);
			tempFile.writeU32(offset+4, split[1]);
			offset+=8;
		}
		tempFile.writeU32(offset, 0x00000000);
		tempFile.writeU32(offset+4, 0x00000000);
	},
	_cacheStructOffsets:function(structInfo){
		var allCached=true;
		for(var i=0; i<structInfo.length; i++){
			if(typeof structInfo[i].hash==='string'){
				structInfo[i].hashText=structInfo[i].hash;
				structInfo[i].hash=hash(structInfo[i].hash);
			}

			if(!this.Offsets[structInfo[i].hash])
				allCached=false;
		}

		if(!allCached){
			var offsets=this._getOffsetsByHashes(structInfo.map(function(obj){
				return obj.hash;
			}))
			for(var i=0; i<structInfo.length; i++){
				if(/Array|Vector|String/.test(structInfo[i].type)){
					this.Offsets[structInfo[i].hash]=tempFile.readU32(offsets[structInfo[i].hash]);
				}else{
					this.Offsets[structInfo[i].hash]=offsets[structInfo[i].hash];
				}
			}
		}
	},
	_readStruct:function(structInfo){
		this._cacheStructOffsets(structInfo);

		var ret={};
		for(var i=0; i<structInfo.length; i++){
			var val;

			if(structInfo[i].type==='AnotherType'){
			}else{
				//type not defined, assuming Int/Bool
				val=tempFile.readS32(this.Offsets[structInfo[i].hash]);
			}
			ret[structInfo[i].hashText]=val;
		}
		return ret;
	},

	_removeItem:function(catId, itemToRemove){
		var pouch=this.pouches[catId];
		var removedItem=pouch.remove(itemToRemove);
		var cascadeTack=[];
		if(removedItem){
			/* 编程式级联删除（如删马连带删马具）可能发生在对应页签行尚未构建时，
			   _htmlRow 为空或已不在容器中，需空值保护 */
			var rowEl=removedItem._htmlRow;
			var containerEl=document.getElementById('container-'+catId);
			if(rowEl && containerEl && rowEl.parentNode===containerEl)
				containerEl.removeChild(rowEl);

			if(catId==='arrows')
				SavegameEditor.refreshAddArrowsButton();

			/* 马具关联清理（全部删除入口——行菜单/单删/批量删——都汇聚于此） */
			if(typeof Horse!=='undefined'){
				try{
					if(catId==='horses'){
						/* 马已移出袋：连带删除不再被剩余马匹使用的鞍/韁（多马共用则保留） */
						cascadeTack=Horse.removeUnusedTackItems();
					}else if(catId==='key' && Horse.getTackKind(removedItem.id)){
						/* 鞍/韁被直接删除：清空马匹上的对应选择，马匹保留 */
						Horse.clearReferencesToTack(removedItem.id);
					}
				}catch(e){ console.error('horse tack cascade error:', e); }
			}

			if(window.TOTK_Batch)
				TOTK_Batch.updateBar(catId);
		}
		/* cascadeTack 供批量删除聚合提示；行内单删调用方也可读取 */
		return {item:removedItem, cascadeTack:cascadeTack};
	},

	addItem:function(catId, itemId, quantity){
		var pouch=this.pouches[catId];


		if(typeof itemId==='string'){
			quantity=typeof quantity==='number' && quantity>0? quantity : 1;
			var foundItem=pouch.findItemById(itemId);
			if(foundItem){
				foundItem.quantity+=quantity;
				Pouch.updateItemRow(foundItem);
			}else if(!pouch.isFull()){
				var newItem=pouch.add({id:itemId, quantity:quantity});
				document.getElementById('container-'+catId).appendChild(Pouch.updateItemRow(newItem));
				if(window.TOTK_Batch)
					TOTK_Batch.updateBar(catId);
			}
			return quantity;
		}

		if(pouch.isFull()){
			console.warn('not enough space in '+catId);
			return false;
		}

		var lastItem=pouch.getLast();

		var itemListArray=this.getAvailableItems(catId);

		var newId;
		if(lastItem){
			var nextIndexId=itemListArray.indexOf(lastItem.id)+1;
			if(nextIndexId===itemListArray.length)
				nextIndexId=0;

			newId=itemListArray[nextIndexId];

			if(catId==='armors')
				while(Armor.INFO[newId].base !== newId){
					newId=itemListArray[nextIndexId++];
				}
		}else{
			newId=itemListArray[0];
		}

		var newItem;
		if(lastItem && ['weapons','bows','shields'].indexOf(catId)===-1){
			var newItemData=lastItem.export();
			newItemData.id=newId;
			newItem=pouch.add(newItemData);
		}else{
			/* 新增装备按官方默认数据创建（耐久度取该物品默认值、特性为空） */
			newItem=pouch.add({id:newId});
		}


		var row=Pouch.updateItemRow(newItem);
		document.getElementById('container-'+newItem.category).appendChild(row);
		if(window.TOTK_Batch)
			TOTK_Batch.updateBar(newItem.category);
		Pouch.scrollToItem(newItem);

		if(catId==='arrows'){
			var equipIndex=new Variable('Pouch.Arrow.EquipIndex', 'IntArray');
			if(equipIndex.value[0]===-1){
				equipIndex.value[0]=0;
				equipIndex.save();
				UI.toast(_('Fixed arrows equip index'));
			}
			this.refreshAddArrowsButton();
		}

		SavegameEditor.fixItemAvailabilityFlag(newItem);

		return true;
	},
	
	fixItemAvailabilityFlag:function(item){
		if(item.category==='key'){
			var variable;
			if(/^Obj_SubstituteCloth_/.test(item.id)){
				variable=new Variable('OwnedParasailPattern.'+item.id.replace('Obj_SubstituteCloth_','Pattern').replace('PatternDefault','Default'), 'Bool');
			}else if(/^GameRomHorseReins_/.test(item.id)){
				variable=new Variable('OwnedCustomizableHorseTack_Reins.'+item.id, 'Bool');
			}else if(/^GameRomHorseSaddle_/.test(item.id)){
				variable=new Variable('OwnedCustomizableHorseTack_Saddle.'+item.id, 'Bool');
			}else if(item.id==='Obj_Camera'){
				variable=new Variable('IsGet.Obj_Camera', 'Bool');
				var variable2=new Variable('IsGetAnyway.Obj_Camera', 'Bool');
				variable2.value=true;
				variable2.save();
			}else if(item.id==='Obj_WarpDLC'){
				variable=new Variable('IsGet.Obj_WarpDLC', 'Bool');
				var variable2=new Variable('IsGetAnyway.Obj_WarpDLC', 'Bool');
				variable2.value=true;
				variable2.save();
				variable2=new Variable('IsGet.Obj_Warp', 'Bool');
				variable2.value=true;
				variable2.save();
				variable2=new Variable('IsGetAnyway.Obj_Warp', 'Bool');
				variable2.value=true;
				variable2.save();
			}

			if(variable && !variable.value){
				variable.value=true;
				variable.save();
				UI.toastHtml(_('Fixed necessary usability flags for %s').replace('%s', '<strong>'+escapeHtml(_(item.getItemTranslation()))+'</strong>'), 'flags-fixed');
				return true;
			}
		}
		return false;
	},
	
	
	
	getAvailableItems:function(catId, query){
		var allItems;
		if(catId==='weapons' || catId==='bows' || catId==='shields')
			allItems=Equipment.AVAILABILITY[catId];
		else if(catId==='armors')
			allItems=Armor.AVAILABILITY;
		else if(catId==='arrows' || catId==='materials' || catId==='food' || catId==='devices' || catId==='key')
			allItems=Item.AVAILABILITY[catId];
		else if(catId==='horses')
			allItems=Horse.AVAILABILITY;
		else
			return null;

		if(query){
			query = query.slug();

			return allItems.filter(function(itemName){
				let nameSlug = SavegameEditor.nameMap.get(itemName);
				if(!nameSlug){
					nameSlug = _(itemName).slug();
					SavegameEditor.nameMap.set(itemName, nameSlug);
				}

				return nameSlug.includes(query)
			});
		}else{
			return allItems;
		}
	},
	/* 与旷野之息一致：重要物品中除可计数物品外均为唯一品，
	   同一件（以及英杰誓言原版/升级版同组）已存在时不可再选 */
	_isUniqueKeyItem:function(itemId){
		return Item.AVAILABILITY.key.indexOf(itemId)!==-1 && Item.KEY_COUNTABLE.indexOf(itemId)===-1;
	},
	_getSageVowGroup:function(itemId){
		var m=/^Obj_SageSoul(Plus)?_(\w+)$/.exec(itemId||'');
		return m? m[2] : null;
	},
	_isKeyItemConflict:function(itemId, skipItem){
		if(!itemId || !this.pouches || !this.pouches.key)
			return false;
		var group=this._getSageVowGroup(itemId);
		if(!group && !this._isUniqueKeyItem(itemId))
			return false;
		var items=this.pouches.key.items;
		for(var i=0; i<items.length; i++){
			var owned=items[i];
			if(owned===skipItem)
				continue;
			if(group && this._getSageVowGroup(owned.id)===group)
				return true;
			if(owned.id===itemId)
				return true;
		}
		return false;
	},
	editItem:function(item){
		currentEditingItem=item;

		/* prepare edit item selector */
		item._htmlItemId.style.display='none';
		item._htmlRow.children[0].appendChild(this.itemChangeDropdown);

		this.filterDropdownItems('');
		if(SavegameEditor.customItemDropdown){
			this.itemFilterInput.setAttribute('placeholder', _(item.id));
			this.itemFilterInput.value='';
			this.itemFilterInput.focus();
		}else{
			this.itemChangeDropdown.value=item.id;
			this.itemChangeDropdown.click();
			this.itemChangeDropdown.focus();
		}

		item.lastInputChanged='id';
		for(var prop in item._htmlInputs){
			item._htmlInputs[prop].disabled=true;
		}
	},
	/* 物品 ID 变更后的联动处理：马鞍/缰绳改写同步马匹选择 */
	_applyItemIdChange:function(item, oldId, newId){
		if(item.category==='key' && typeof Horse!=='undefined' && Horse.getTackKind(oldId)){
			try{ Horse.replaceTackReferences(oldId, newId); }
			catch(e){ console.error('horse tack replace error:', e); }
		}
		SavegameEditor.fixItemAvailabilityFlag(item);
	},
	editItemEnd:function(newId){
		if(currentEditingItem){
			for(var prop in currentEditingItem._htmlInputs){
				currentEditingItem._htmlInputs[prop].disabled=false;
			}

			if(newId && currentEditingItem.id!==newId){
				if(currentEditingItem.category==='key' && this._isKeyItemConflict(newId, currentEditingItem))
					return;
				var oldId=currentEditingItem.id;
				currentEditingItem.id=newId;
				/* 更换装备后同步为该物品的官方默认耐久度 */
				if(currentEditingItem.category==='weapons' || currentEditingItem.category==='bows' || currentEditingItem.category==='shields')
					currentEditingItem.durability=Equipment.DEFAULT_DURABILITY[newId] || 70;
				Pouch.updateItemIcon(currentEditingItem);
				Pouch.updateItemRow(currentEditingItem);
				this._applyItemIdChange(currentEditingItem, oldId, newId);
			}

			currentEditingItem._htmlItemId.style.display='inline';
		}

		this.itemFilterInput.parentElement.parentElement.removeChild(this.itemFilterInput.parentElement);

		currentEditingItem=null;
	},
	filterDropdownItems: function(query){
		var itemList=this.getAvailableItems(currentEditingItem.category, query);
		
		if(SavegameEditor.customItemDropdown){
			this.itemFilterResults.innerHTML='';
			var activeEl;

			itemList.forEach(el => {
				var option = document.createElement('div');
				var isDisabled=currentEditingItem.category==='key' && this._isKeyItemConflict(el, currentEditingItem);
				option.className = isDisabled? 'option disabled' : 'option';
				option.setAttribute('itemId',el);
				if(!isDisabled){
					option.addEventListener('mousedown', function(event){
						event.preventDefault();
						event.stopPropagation();
						SavegameEditor.editItemEnd(this.getAttribute('itemId'));
					});
				}
				if(el===currentEditingItem.id)
					activeEl=option;

				var itemIcon = new Image();
				itemIcon.className='item-icon';
				itemIcon.loading='lazy';
				itemIcon.onerror=function(){
					this.src=ICON_PATH+'unknown.png';
				}
				if(currentEditingItem instanceof Armor){
					itemIcon.src = Pouch.getItemIcon(new Armor(Object.assign({...currentEditingItem},{id:el})));
				} else {
					itemIcon.src = Pouch.getItemIcon(Object.assign({...currentEditingItem},{id:el}));
				}
				option.appendChild(itemIcon);

				var name = document.createElement('span');
				name.className='item-name';
				name.innerText = _(el);
				option.appendChild(name);

				this.itemFilterResults.appendChild(option);
			});

			if(!activeEl)
				activeEl=this.itemFilterResults.querySelector('.option:not(.disabled)');

			if(activeEl){
				activeEl.className+=' active';
				var optionOffsetTop = activeEl.offsetTop;

				this.itemFilterResults.scrollTo(0, optionOffsetTop - 8);
			}
		}else{ //prefer classic dropdown in devices with touch events for UX purposes
			if(this.itemChangeDropdown.lastCategory !== currentEditingItem.category){
				this.itemChangeDropdown.lastCategory=currentEditingItem.category;
				this.itemChangeDropdown.innerHTML='';

				for(var i=0; i<itemList.length; i++){
					var opt=document.createElement('option');
					opt.value=itemList[i];
					opt.innerHTML=_(itemList[i]);
					opt.disabled=currentEditingItem.category==='key' && this._isKeyItemConflict(itemList[i], currentEditingItem);
					this.itemChangeDropdown.appendChild(opt);
				}
			}
		}
	},



	restoreDurability:function(equipment){
		if(equipment.restoreDurability()){
			Pouch.updateItemRow(equipment);
			return true;
		}

		return false;
	},
	restoreDurabilityAll:function(catId){
		var nChanges=0;
		TOTK_Batch.getSelectedItems(catId).forEach(function(equipment){
			if(SavegameEditor.restoreDurability(equipment))
				nChanges++;
		});

		UI.toast(_('%s '+catId+' were restored').replace('%s', nChanges), 'restore-durability');
		return nChanges;
	},
	/* 恢复默认耐久度：把装备耐久度、特性和数值改回该物品的官方初始值
	   有余料建造时，余料耐久保持为该余料的默认最大值 */
	restoreDefaultDurabilityAll:function(catId){
		var nChanges=0;
		TOTK_Batch.getSelectedItems(catId).forEach(function(equipment){
			var defaultDurability=Equipment.DEFAULT_DURABILITY[equipment.id] || 70;
			var hasFuse=equipment.gainsFuseDurability() && !!equipment.fuseId;
			var fuseDefault=hasFuse? equipment.getMaximumRecordDurability() : null;

			var isDefault=equipment.durability===defaultDurability && equipment.modifier===hash('None') && !equipment.modifierValue
				&& (!hasFuse || (equipment.extraDurability===fuseDefault && equipment.recordExtraDurability===fuseDefault));
			if(isDefault)
				return;

			equipment.durability=defaultDurability;
			equipment.modifier=hash('None');
			equipment.modifierValue=0;
			if(equipment.gainsFuseDurability()){
				if(hasFuse){
					equipment.extraDurability=fuseDefault;
					equipment.recordExtraDurability=fuseDefault;
				}else{
					equipment.extraDurability=0;
					equipment.recordExtraDurability=-1;
				}
			}
			Pouch.updateItemRow(equipment);
			nChanges++;
		});

		UI.toast(_('%s '+catId+' were restored to default durability').replace('%s', nChanges), 'restore-durability');
		return nChanges;
	},
	restoreDecay:function(equipment){
		if(equipment.restoreDecay()){
			Pouch.updateItemIcon(equipment);
			return true;
		}
		return false;
	},
	restoreDecayAll:function(){
		var nChanges=0;
		TOTK_Batch.getSelectedItems('weapons').forEach(function(equipment){
			if(SavegameEditor.restoreDecay(equipment))
				nChanges++;
		});

		UI.toast(_('%s weapons were switched to pristine').replace('%s', nChanges), 'restore-decay');
		return nChanges;
	},
	setInfiniteDurability:function(equipment){
		if(equipment.setInfiniteDurability()){
			Pouch.updateItemRow(equipment);
			return true;
		}

		Pouch.updateItemRow(equipment);
		return false;
	},
	setInfiniteDurabilityAll:function(catId){
		var nChanges=0;
		this.pouches[catId].items.forEach(function(equipment, i){
			if(SavegameEditor.setInfiniteDurability(equipment))
				nChanges++;
		});

		UI.toast(_('%s '+catId+' have now infinite durability').replace('%s', nChanges), 'restore-durability');
		return nChanges;
	},
	upgradeArmor:function(armor){
		if(armor.upgrade()){
			Pouch.updateItemRow(armor);
			return true;
		}

		return false;
	},
	/* 一键把装备耐久度设为最大值（6553500，与旷野之息一致） */
	setMaxDurability:function(equipment){
		if(equipment.category!=='weapons' && equipment.category!=='bows' && equipment.category!=='shields')
			return false;

		var durabilityCap=6553500;
		var durabilityBonus=Math.max(1, durabilityCap-(Equipment.DEFAULT_DURABILITY[equipment.id] || 70));
		/* 有余料建造时，余料耐久同样拉满到上限 */
		var fuseDurabilityCap=6553500;
		var hasFuse=equipment.gainsFuseDurability() && !!equipment.fuseId;

		/* 已经是最大值时不再计入修改数量 */
		if(equipment.durability===durabilityCap && equipment.modifier===hash('DurabilityUpPlus') && equipment.modifierValue===durabilityBonus
			&& (!hasFuse || (equipment.extraDurability===fuseDurabilityCap && equipment.recordExtraDurability===fuseDurabilityCap)))
			return false;

		/* 需要耐久力提升词条，否则刷新行时会被上限裁剪；
		   数值取「上限 - 默认耐久」，保证修复耐久度时不会超过最大化的值 */
		equipment.modifier=hash('DurabilityUpPlus');
		equipment.modifierValue=durabilityBonus;
		equipment.durability=durabilityCap;
		/* 余料建造的额外耐久也一并拉满，避免随后「修复耐久度」再次变动 */
		if(equipment.gainsFuseDurability()){
			if(hasFuse){
				equipment.extraDurability=fuseDurabilityCap;
				equipment.recordExtraDurability=fuseDurabilityCap;
			}else{
				equipment.extraDurability=0;
				equipment.recordExtraDurability=-1;
			}
		}
		Pouch.updateItemRow(equipment);
		return true;
	},
	setMaxDurabilityAll:function(catId){
		var nChanges=0;
		TOTK_Batch.getSelectedItems(catId).forEach(function(equipment){
			if(SavegameEditor.setMaxDurability(equipment))
				nChanges++;
		});

		UI.toast(_('%s '+catId+' were set to max durability').replace('%s', nChanges), 'max-durability');
		return nChanges;
	},
	upgradeArmorAll:function(){
		var nChanges=0;
		TOTK_Batch.getSelectedItems('armors').forEach(function(armor){
			/* 与旷野之息一致：一键升到最高等级 */
			if(armor.upgradeToMax()){
				Pouch.updateItemRow(armor);
				nChanges++;
			}
		});

		UI.toast(_('%s armors were upgraded').replace('%s', nChanges), 'upgrade-armor');
		return nChanges;
	},

	clearAllMapPins:function(onlyIcon){
		var count=0;
		for(var i=0; i<this.mapPins.length; i++){
			if(this.mapPins[i].clear(onlyIcon))
				count++;
		}

		this.refreshCounterMapPins();
		UI.toast(_('%s map pins removed').replace('%s', count), 'map-pin-removed');
		return count;
	},
	addMapPin:function(icon, x, y, z){
		for(var i=0; i<this.mapPins.length; i++){
			if(this.mapPins[i].isFree() && !MapPin.find(this.mapPins, x, y, z)){
				this.mapPins[i].icon=icon;
				this.mapPins[i].coordinates={x:MapPin.formatFloat(x), y:MapPin.formatFloat(y)};
				//console.log(z);
				//console.log(hashReverse(MapPin.getMapByZ(z)));
				this.mapPins[i].map=MapPin.getMapByZ(z);
				return true;
			}
		}
		return false;
	},
	addLocationPins:function(flags, coordinates, icon, limit, valueFalse){
		var guidSearch=typeof flags[0]==='string';

		if(typeof icon==='string')
			icon=hash(icon);

		if(typeof valueFalse==='string')
			valueFalse=hash(valueFalse);
		else if(typeof valueFalse==='number')
			valueFalse=valueFalse;
		else
			valueFalse=0;

		if(typeof icon==='string')
			icon=hash(icon);

		var count=0;
		if(guidSearch){
			for(var i=0; i<flags.length; i++){
				if(!this._findGuid(flags[i]) && this.addMapPin(icon, coordinates[i][0], coordinates[i][2], coordinates[i][1])){ //vector3f is turned into a vector2f --> z->y
					count++;
					if(count===limit)
						break;
				}
			}
		}else{
			var offsets=this._getOffsetsByHashes(flags);
			for(var i=0; i<flags.length; i++){
				if(tempFile.readU32(offsets[flags[i]])===valueFalse && this.addMapPin(icon, coordinates[i][0], coordinates[i][2], coordinates[i][1])){ //vector3f is turned into a vector2f --> z->y
					count++;
					if(count===limit)
						break;
				}
			}
		}

		if(count){
			this.refreshCounterMapPins();
			UI.toastHtml(_('%s map pins added').replace('%s', '<strong>'+count+'</strong>'));
		}else{
			UI.toast(_('No map pins added'), 'map-pins-none');
		}

		return count;
	},
	/* 各"在地图上标记遗漏点"按钮对应的 addLocationPins 参数（延迟求值，
	   因为 CompletismHashes / Coordinates / MapPin 在本文件之后加载；
	   与实际添加共用此表，保证按钮显隐判定与真实标记行为一致） */
	getPinAddSpec:function(name){
		var specs={
			addPinsTowers:[CompletismHashes.TOWERS_FOUND, Coordinates.TOWERS, MapPin.ICON_CRYSTAL, 15],
			addPinsShrines:[CompletismHashes.SHRINES_FOUND, Coordinates.SHRINES, MapPin.ICON_CRYSTAL, 50],
			addPinsLightroots:[CompletismHashes.LIGHTROOTS_FOUND, Coordinates.LIGHTROOTS, MapPin.ICON_CRYSTAL, 50],
			addPinsKoroksHidden:[CompletismHashes.KOROKS_HIDDEN, Coordinates.KOROKS_HIDDEN, MapPin.ICON_LEAF, 50],
			addPinsKoroksCarry:[CompletismHashes.KOROKS_CARRY, Coordinates.KOROKS_CARRY, MapPin.ICON_LEAF, 25, 'NotClear'],
			addPinsBubbuls:[CompletismHashes.BUBBULS_GUIDS, Coordinates.LOCATION_BUBBULS, MapPin.ICON_HEART, 50],
			addPinsLocations:[CompletismHashes.LOCATIONS_VISITED, Coordinates.LOCATIONS, MapPin.ICON_DIAMOND, 50],
			addPinsLocationsCaves:[CompletismHashes.LOCATION_CAVES_VISITED2, Coordinates.LOCATION_CAVES, MapPin.ICON_DIAMOND, 50],
			addPinsLocationsWells:[CompletismHashes.LOCATION_WELLS_VISITED2, Coordinates.LOCATION_WELLS, MapPin.ICON_DIAMOND, 25],
			addPinsLocationsChasms:[CompletismHashes.LOCATION_CHASMS_VISITED2, Coordinates.LOCATION_CHASMS, MapPin.ICON_DIAMOND, 20],
			addPinsBossesHinox:[CompletismHashes.BOSSES_HINOXES_DEFEATED, Coordinates.BOSSES_HINOXES, MapPin.ICON_SKULL, 25],
			addPinsBossesTalus:[CompletismHashes.BOSSES_TALUSES_DEFEATED, Coordinates.BOSSES_TALUSES, MapPin.ICON_SKULL, 25],
			addPinsBossesMolduga:[CompletismHashes.BOSSES_MOLDUGAS_DEFEATED, Coordinates.BOSSES_MOLDUGAS, MapPin.ICON_SKULL],
			addPinsBossesFlux:[CompletismHashes.BOSSES_FLUX_CONSTRUCT_DEFEATED, Coordinates.BOSSES_FLUX_CONSTRUCT, MapPin.ICON_SKULL, 20],
			addPinsBossesFrox:[CompletismHashes.BOSSES_FROXS_DEFEATED, Coordinates.BOSSES_FROXS, MapPin.ICON_SKULL, 20],
			addPinsBossesGleeok:[CompletismHashes.BOSSES_GLEEOKS_DEFEATED, Coordinates.BOSSES_GLEEOKS, MapPin.ICON_SKULL, 5],
			addPinsSageWills:[CompletismHashes.SAGE_WILLS_FOUND, Coordinates.SAGE_WILLS, MapPin.ICON_CHEST],
			addPinsOldMaps:[CompletismHashes.TREASURE_MAPS_FOUND, Coordinates.TREASURE_MAPS, MapPin.ICON_CHEST],
			addPinsAddison:[CompletismHashes.ADDISON_COMPLETED, Coordinates.ADDISON, MapPin.ICON_HUMAN, 25],
			addPinsSchematicsStone:[CompletismHashes.SCHEMATICS_STONE_FOUND, Coordinates.SCHEMATICS_STONE, MapPin.ICON_CHEST],
			addPinsSchematicsYiga:[CompletismHashes.SCHEMATICS_YIGA_FOUND, Coordinates.SCHEMATICS_YIGA, MapPin.ICON_CHEST]
		};
		return specs[name];
	},
	/* 构建已标记地图坐标集合，供遗漏点判定复用 */
	_getPinnedCoordinateKeys:function(){
		var keys={};
		if(!this.mapPins)
			return keys;
		for(var i=0; i<this.mapPins.length; i++){
			var pin=this.mapPins[i];
			if(!pin.isFree() && pin.coordinates)
				keys[pin.coordinates.x+','+pin.coordinates.y+','+pin.map]=true;
		}
		return keys;
	},
	/* 判断某类"遗漏点"是否还有可新增的地图标记（未标记且存在空余标记槽） */
	_hasPinableMissing:function(specName, pinnedKeys){
		var spec=this.getPinAddSpec(specName);
		if(!spec || !this.mapPins || typeof tempFile==='undefined')
			return false;
		var flags=spec[0], coordinates=spec[1], valueFalse=spec[4];
		var guidSearch=typeof flags[0]==='string';
		if(typeof valueFalse==='string')
			valueFalse=hash(valueFalse);
		else if(typeof valueFalse!=='number')
			valueFalse=0;
		if(!pinnedKeys)
			pinnedKeys=this._getPinnedCoordinateKeys();

		var offsets=guidSearch? null : this._getOffsetsByHashes(flags);
		var unpinned=0;
		for(var i=0; i<flags.length && coordinates[i]; i++){
			var isMissing=guidSearch? !this._findGuid(flags[i]) : tempFile.readU32(offsets[flags[i]])===valueFalse;
			if(!isMissing)
				continue;
			var x=MapPin.formatFloat(coordinates[i][0]);
			var y=MapPin.formatFloat(coordinates[i][2]);
			var map=MapPin.getMapByZ(coordinates[i][1]);
			if(!pinnedKeys[x+','+y+','+map])
				unpinned++;
		}
		if(!unpinned)
			return false;
		for(var s=0; s<this.mapPins.length; s++){
			if(this.mapPins[s].isFree())
				return true;
		}
		return false;
	},
	/* 读取某项完成度进度是否已满 */
	_isCounterComplete:function(name){
		if(!name || typeof document==='undefined' || !document.getElementById)
			return false;
		var el=document.getElementById('span-'+name+'-counter');
		var m=el && el.textContent.match(/(\d+)\s*\/\s*(\d+)/);
		return !!m && parseInt(m[1],10)>=parseInt(m[2],10);
	},
	/* 双行分类（鸟望塔/神庙/树根）的每一行对应各自的完成条件与同一组坐标；
	   其余分类只有一个进度行，沿用原有 getPinAddSpec 参数 */
	getCompletionismRowSpecs:function(specName){
		var rows={
			addPinsTowers:[
				{counter:'towers-found', args:[CompletismHashes.TOWERS_FOUND, Coordinates.TOWERS, MapPin.ICON_CRYSTAL]},
				{counter:'towers-clear', args:[CompletismHashes.TOWERS_ACTIVATED, Coordinates.TOWERS, MapPin.ICON_CRYSTAL]}
			],
			addPinsShrines:[
				{counter:'shrines-found', args:[CompletismHashes.SHRINES_FOUND, Coordinates.SHRINES, MapPin.ICON_CRYSTAL]},
				{counter:'shrines-clear', args:[CompletismHashes.SHRINES_STATUS, Coordinates.SHRINES, MapPin.ICON_CRYSTAL, undefined, 'Clear']}
			],
			addPinsLightroots:[
				{counter:'lightroots-found', args:[CompletismHashes.LIGHTROOTS_FOUND, Coordinates.LIGHTROOTS, MapPin.ICON_CRYSTAL]},
				{counter:'lightroots-clear', args:[CompletismHashes.LIGHTROOTS_STATUS, Coordinates.LIGHTROOTS, MapPin.ICON_CRYSTAL, undefined, 'Open']}
			]
		};
		if(rows[specName])
			return rows[specName];
		var spec=this.getPinAddSpec(specName);
		return spec? [{counter:null, args:spec.slice()}] : [];
	},
	/* 完成度按钮状态：
	   - 成对文字按钮（解锁全部/初始化、在地图上标记/取消标记）默认各显示一个，由点击切换
	   - 任意进度行已完成（解锁全部后满额，或双行卡片任一行已有进度满额）时，
	     标记区保留占位，只把「在地图上标记」置为不可选，避免隐藏按钮导致卡片高度与排版跳动；
	     点击「解锁全部」时若此前已标记，会先撤销图钉并切回「在地图上标记」再置为不可选
	   - 激活/通过必然已发现：第一行三张卡片的「激活/通过」行完成后，上方「发现」行
	     同步视为已完成（按钮显示「初始化」并锁定不可选）；撤销激活/通过后恢复可选 */
	_IMPLIED_FOUND_GROUPS:[
		{derived:'Completism.setTowersAsFound()', source:'Completism.setTowersAsClear()', counter:'towers-clear'},
		{derived:'Completism.setShrinesAsFound()', source:'Completism.setShrinesAsClear()', counter:'shrines-clear'},
		{derived:'Completism.setLightrootsAsFound()', source:'Completism.setLightrootsAsClear()', counter:'lightroots-clear'}
	],
	/* 同步「激活/通过 ⇒ 已发现」的派生状态，返回各派生分组是否处于锁定（不可选） */
	_syncImpliedCompletionismStates:function(){
		if(!this._buttonToggled)
			this._buttonToggled={};
		var implied={};
		for(var i=0; i<this._IMPLIED_FOUND_GROUPS.length; i++){
			var pair=this._IMPLIED_FOUND_GROUPS[i];
			var locked=this._isCounterComplete(pair.counter);
			if(locked)
				this._buttonToggled[pair.derived]=true;
			implied[pair.derived]=locked;
		}
		return implied;
	},
	/* 找到成对状态按钮所在的进度行并返回其计数器名；底部标记按钮返回 null */
	_getCompletionismRowCounter:function(el){
		while(el && el!==document){
			if(el.getAttribute && el.className && /(^|\s)completionism-stat-line(\s|$)/.test(el.className))
				return el.getAttribute('data-counter');
			el=el.parentElement;
		}
		return null;
	},
	_refreshCompletionismButtons:function(){
		if(typeof document==='undefined' || !document.querySelectorAll)
			return;
		if(!this._buttonToggled)
			this._buttonToggled={};

		var impliedGroups=this._syncImpliedCompletionismStates();

		var cards=document.querySelectorAll('.container-counter[data-pin-group]');
		Array.prototype.forEach.call(cards, function(card){
			var actions=card.querySelector('.completionism-pin-actions');
			if(!actions)
				return;
			var lines=card.querySelectorAll('.completionism-stat-line');
			var anyComplete=false;
			for(var i=0; i<lines.length; i++){
				if(this._isCounterComplete(lines[i].getAttribute('data-counter'))){
					anyComplete=true;
					break;
				}
			}
			actions.classList.toggle('is-disabled', anyComplete);
			var actionButtons=actions.querySelectorAll('button');
			Array.prototype.forEach.call(actionButtons, function(btn){
				/* 已标记状态下保留「取消标记」可用，以便清理该分类图钉 */
				btn.disabled=anyComplete && btn.getAttribute('data-toggle-state')==='off';
			});
		}, this);

		var buttons=document.querySelectorAll('.container-counter button[data-toggle-group]');
		Array.prototype.forEach.call(buttons, function(btn){
			var group=btn.getAttribute('data-toggle-group');
			var state=btn.getAttribute('data-toggle-state')==='on';
			/* 进度已满额（含加载存档时即已完成）或已点击过解锁全部，均显示「初始化」 */
			var toggled=!!this._buttonToggled[group];
			var rowCounter=this._getCompletionismRowCounter(btn);
			if(rowCounter && this._isCounterComplete(rowCounter))
				toggled=true;
			btn.classList.toggle('is-complete', toggled!==state);
			if(Object.prototype.hasOwnProperty.call(impliedGroups, group))
				btn.disabled=!!impliedGroups[group];
		}, this);
	},

	/* 点击任意「解锁全部」后：该分类已全部完成，无需再保留遗漏点标记，
	   撤销此前添加的图钉并把标记按钮切回「在地图上标记」（随后由状态刷新置为不可选） */
	_onUnlockCategory:function(card){
		if(!card || typeof document==='undefined')
			return;
		var specName=card.getAttribute('data-pin-group');
		if(!specName)
			return;
		this._buttonToggled=this._buttonToggled||{};
		if(this._buttonToggled[specName]){
			this._buttonToggled[specName]=false;
			this.cancelPins(specName);
		}
	},
	/* 从按钮向上找到所属的完成度卡片 */
	_getCompletionismCard:function(el){
		while(el && el!==document){
			if(el.getAttribute && el.getAttribute('data-pin-group'))
				return el;
			el=el.parentElement;
		}
		return null;
	},

	/* 分类标记坐标集合（含图标），用于只清除该分类自己的图钉 */
	_getCategoryPinKeys:function(specName){
		var spec=this.getPinAddSpec(specName);
		if(!spec)
			return null;
		var coords=spec[1];
		var icon=typeof spec[2]==='string'? hash(spec[2]) : spec[2];
		var keys={};
		for(var i=0; i<coords.length; i++){
			var c=coords[i];
			keys[MapPin.formatFloat(c[0])+','+MapPin.formatFloat(c[2])+','+MapPin.getMapByZ(c[1])]=icon;
		}
		return keys;
	},
	_addPinsFor:function(specName){
		var rowSpecs=this.getCompletionismRowSpecs(specName);
		if(!rowSpecs.length)
			return 0;
		var rows=(typeof document!=='undefined' && document.querySelectorAll)?
			document.querySelectorAll('[data-pin-row^="'+specName+':"]') : null;
		var count=0, ran=false;
		if(rows && rows.length){
			for(var i=0; i<rows.length; i++){
				if(this._isCounterComplete(rows[i].getAttribute('data-counter')))
					continue; /* 略过已完成的进度行 */
				var idx=parseInt((rows[i].getAttribute('data-pin-row')||'').split(':')[1], 10);
				var rowSpec=rowSpecs[idx] || rowSpecs[0];
				var args=rowSpec.args.slice();
				args[3]=undefined; /* 一次点击标记该行全部遗漏点，仅受地图标记总槽位限制 */
				count+=this.addLocationPins.apply(this, args);
				ran=true;
			}
		}
		if(!ran){
			for(var j=0; j<rowSpecs.length; j++){
				if(rowSpecs[j].counter && this._isCounterComplete(rowSpecs[j].counter))
					continue;
				var fallback=rowSpecs[j].args.slice();
				fallback[3]=undefined;
				count+=this.addLocationPins.apply(this, fallback);
			}
		}
		if(count)
			this.refreshCounterMapPins();
		this._refreshCompletionismButtons();
		return count;
	},
	cancelPins:function(specName){
		var keys=this._getCategoryPinKeys(specName);
		if(!keys)
			return 0;
		var count=0;
		for(var i=0; i<this.mapPins.length; i++){
			var pin=this.mapPins[i];
			if(pin.isFree() || !pin.coordinates)
				continue;
			var key=pin.coordinates.x+','+pin.coordinates.y+','+pin.map;
			if(keys[key]!==undefined && keys[key]===pin.icon){
				pin.clear();
				count++;
			}
		}
		if(count){
			this.refreshCounterMapPins();
			UI.toast(_('%s map pins removed').replace('%s', count), 'map-pin-removed');
		}
		this._refreshCompletionismButtons();
		return count;
	},

	_refreshCounter:function(container, val, max){
		setValue(container+'-counter', val+'<small>/'+max+'</small>');
		
		var percentage=((val/max) * 100);
		var progressBar=document.createElement('div');
		progressBar.className='progress-bar';
		progressBar.title=Math.floor(percentage)+'%';
		var progress=document.createElement('div');
		if(percentage===100)
			progress.className='progress complete';
		else
			progress.className='progress';
		progress.style.width=percentage+'%';

		progressBar.appendChild(progress);
		getField(container+'-counter').appendChild(progressBar);
		this._refreshCompletionismButtons();
	},
	refreshCounterMapPins:function(){
		SavegameEditor._refreshCounter('pin', MapPin.count(SavegameEditor.mapPins), MapPin.MAX);
	},
	refreshCounterTowersFound:function(){
		this._refreshCounter('towers-found', Completism.countTowersFound(), CompletismHashes.TOWERS_FOUND.length);
	},
	refreshCounterTowersClear:function(){
		this._refreshCounter('towers-clear', Completism.countTowersClear(), CompletismHashes.TOWERS_ACTIVATED.length);
	},
	refreshCounterShrinesFound:function(){
		this._refreshCounter('shrines-found', Completism.countShrinesFound(), CompletismHashes.SHRINES_FOUND.length);
	},
	refreshCounterShrinesClear:function(){
		this._refreshCounter('shrines-clear', Completism.countShrinesClear(), CompletismHashes.SHRINES_STATUS.length);
	},
	refreshCounterLighrootsFound:function(){
		this._refreshCounter('lightroots-found', Completism.countLightrootsFound(), CompletismHashes.LIGHTROOTS_FOUND.length);
	},
	refreshCounterLighrootsClear:function(){
		this._refreshCounter('lightroots-clear', Completism.countLightrootsClear(), CompletismHashes.LIGHTROOTS_STATUS.length);
	},
	refreshCounterKoroksHidden:function(){
		this._refreshCounter('korok-hidden', Completism.countKoroksHidden(), CompletismHashes.KOROKS_HIDDEN.length);
	},
	refreshCounterKoroksCarry:function(){
		this._refreshCounter('korok-carry', Completism.countKoroksCarry(), CompletismHashes.KOROKS_CARRY.length);
	},
	refreshCounterBubbuls:function(){
		this._refreshCounter('bubbuls', Completism.countBubbuls(), CompletismHashes.BUBBULS_DEFEATED.length);
	},
	refreshCounterLocations:function(){
		this._refreshCounter('locations', Completism.countLocations(), CompletismHashes.LOCATIONS_VISITED.length);
	},
	refreshCounterLocationCaves:function(){
		this._refreshCounter('location-caves', Completism.countLocationCaves(), CompletismHashes.LOCATION_CAVES_VISITED.length);
	},
	refreshCounterLocationWells:function(){
		this._refreshCounter('location-wells', Completism.countLocationWells(), CompletismHashes.LOCATION_WELLS_VISITED.length);
	},
	refreshCounterLocationChasms:function(){
		this._refreshCounter('location-chasms', Completism.countLocationChasms(), CompletismHashes.LOCATION_CHASMS_VISITED.length);
	},
	refreshCounterBossesHinox:function(){
		this._refreshCounter('boss-hinox', Completism.countBossesHinox(), CompletismHashes.BOSSES_HINOXES_DEFEATED.length);
	},
	refreshCounterBossesTalus:function(){
		this._refreshCounter('boss-talus', Completism.countBossesTalus(), CompletismHashes.BOSSES_TALUSES_DEFEATED.length);
	},
	refreshCounterBossesMolduga:function(){
		this._refreshCounter('boss-molduga', Completism.countBossesMolduga(), CompletismHashes.BOSSES_MOLDUGAS_DEFEATED.length);
	},
	refreshCounterBossesFlux:function(){
		this._refreshCounter('boss-flux', Completism.countBossesFlux(), CompletismHashes.BOSSES_FLUX_CONSTRUCT_DEFEATED.length);
	},
	refreshCounterBossesFrox:function(){
		this._refreshCounter('boss-frox', Completism.countBossesFrox(), CompletismHashes.BOSSES_FROXS_DEFEATED.length);
	},
	refreshCounterBossesGleeok:function(){
		this._refreshCounter('boss-gleeok', Completism.countBossesGleeok(), CompletismHashes.BOSSES_GLEEOKS_DEFEATED.length);
	},
	refreshCounterSageWills:function(){
		this._refreshCounter('sage-wills', Completism.countSageWills(), CompletismHashes.SAGE_WILLS_FOUND.length);
	},
	refreshCounterOldMaps:function(){
		this._refreshCounter('old-maps', Completism.countOldMaps(), CompletismHashes.TREASURE_MAPS_FOUND.length);
	},
	refreshCounterAddison:function(){
		this._refreshCounter('addison', Completism.countAddison(), CompletismHashes.ADDISON_COMPLETED.length);
	},
	refreshCounterSchematicsStone:function(){
		this._refreshCounter('schematics-stone', Completism.countSchematicsStone(), CompletismHashes.SCHEMATICS_STONE_FOUND.length);
	},
	refreshCounterSchematicsYiga:function(){
		this._refreshCounter('schematics-yiga', Completism.countSchematicsYiga(), CompletismHashes.SCHEMATICS_YIGA_FOUND.length);
	},
	refreshCounterCompendium:function(){
		this._refreshCounter('compendium', Completism.countCompendium(), CompletismHashes.COMPENDIUM_STATUS.length);
	},
	refreshCounterPristineWeapons:function(){
		this._refreshCounter('pristine-weapons', ExperienceCalculator.countPristineWeapons(), ExperienceCalculator.BROKEN_WEAPON_HASHES.length);
	},
	refreshCounterAll:function(){
		this.refreshCounterTowersFound();
		this.refreshCounterTowersClear();
		this.refreshCounterShrinesFound();
		this.refreshCounterShrinesClear();
		this.refreshCounterLighrootsFound();
		this.refreshCounterLighrootsClear();
		this.refreshCounterKoroksHidden();
		this.refreshCounterKoroksCarry();
		this.refreshCounterBubbuls();
		this.refreshCounterLocations();
		this.refreshCounterLocationCaves();
		this.refreshCounterLocationWells();
		this.refreshCounterLocationChasms();
		this.refreshCounterBossesHinox();
		this.refreshCounterBossesTalus();
		this.refreshCounterBossesMolduga();
		this.refreshCounterBossesFlux();
		this.refreshCounterBossesFrox();
		this.refreshCounterBossesGleeok();
		this.refreshCounterSageWills();
		this.refreshCounterOldMaps();
		this.refreshCounterAddison();
		this.refreshCounterSchematicsStone();
		this.refreshCounterSchematicsYiga();
		this.refreshCounterCompendium();
		this.refreshCounterPristineWeapons();
		this.refreshMissingPristineWeapons();
	},


	experienceCalculate:function(){
		var totalExperience=ExperienceCalculator.calculate();
		setValue('span-experience', totalExperience);

		document.getElementById('experience-enemy-tiers').innerHTML='';
		ExperienceCalculator.getEnemyTiers(totalExperience).forEach(function(enemy, i){
			var span=document.createElement('span');
			span.innerHTML=_(enemy);
			span.className='text-center';
			span.style.display='inline-block';
			span.style.minWidth='33%';
			document.getElementById('experience-enemy-tiers').appendChild(span);
		});
	},
	refreshMissingPristineWeapons:function(){
		var missingPristineWeapons=ExperienceCalculator.getMissingPristineWeapons();
		
		$('#experience-pristine-weapons').empty();

		if(missingPristineWeapons.length){
			missingPristineWeapons.forEach(function(weaponId){
				var span=document.createElement('span');
				span.innerHTML=_(weaponId);
				span.className='text-center';
				span.style.display='inline-block';
				span.style.minWidth='33%';
				document.getElementById('experience-pristine-weapons').appendChild(span);
			});
		}else{
			$('<div></div>').addClass('text-center').html(_('None')).appendTo($('#experience-pristine-weapons'));
		}
	},


	refreshItemTab:function(catId){
		empty('container-'+catId);
		SavegameEditor.pouches[catId].items.forEach(function(item, j){
			Pouch.updateItemRow(item);
			document.getElementById('container-'+item.category).appendChild(item._htmlRow);
		});
		MarcTooltips.add('#container-'+catId+' select',{position:'left'});
		/* 勾选框没有说明文字，排除掉以免 hover 出现空白气泡 */
		MarcTooltips.add('#container-'+catId+' input:not([type="checkbox"])',{position:'left',align:'center'});
		if(window.TOTK_Batch)
			TOTK_Batch.updateBar(catId);
	},

	captionReadBoolByHash:function(marcFile, targetHash) {
		for(var i=0x000028; i<0x000001c0; i+=8){
			var hash=marcFile.readU32(i);
			if(hash===targetHash){
				return marcFile.readBytes(i+4, 1)[0] == 1;
			}
		}
		return false;
	},

	captionReadU32ByHash:function(marcFile, targetHash) {
		for(var i=0x000028; i<0x000001c0; i+=8){
			var hash=marcFile.readU32(i);
			if(hash===targetHash){
				return marcFile.readU32(i+4);
			}
		}
	},

	makeImgFromCaption:function(marcFile){
		if(!marcFile || !marcFile._u8array || !marcFile.fileSize)
			throw new Error('Invalid caption file');
		var jpgOffset=this.captionReadU32ByHash(marcFile, 0x63696a32);
		if(typeof jpgOffset!=='number' || jpgOffset+8>marcFile.fileSize)
			throw new Error('Invalid caption image offset');
		var jpgSize=marcFile.readU32(jpgOffset);
		if(jpgSize<3 || jpgSize>8*1024*1024 || jpgOffset+4+jpgSize>marcFile.fileSize)
			throw new Error('Invalid caption image size');

		var u8=marcFile._u8array;
		var arrayBuffer=u8.buffer.slice(u8.byteOffset+jpgOffset+4, u8.byteOffset+jpgOffset+4+jpgSize);
		var blob=new Blob([arrayBuffer], {type:'image/jpeg'});
		var urlApi=(window.URL || window.webkitURL);
		var imageUrl=urlApi.createObjectURL(blob);
		var img=new Image();
		var release=function(){
			urlApi.revokeObjectURL(imageUrl);
			img.onload=null;
			img.onerror=null;
		};
		img.addEventListener('load', release, {once:true});
		img.addEventListener('error', release, {once:true});
		img.src=imageUrl;
		return img;
	},

	/* check if savegame is valid */
	checkValidSavegame:function(){
		tempFile.littleEndian=true;
		//if(tempFile.fileName==='caption.sav'){
		if(/caption/.test(tempFile.fileName || '')){
			try{
				var img=this.makeImgFromCaption(tempFile);
				tempFile.isCaption=true;
				document.getElementById('dialog-caption').innerHTML='';
				document.getElementById('dialog-caption').appendChild(img);
				window.setTimeout(function(){
					MarcDialogs.open('caption')
				}, 100);
			}catch(e){
				console.error('Failed to parse caption:', e);
				return false;
			}
		}else if(tempFile.readU32(0)===0x01020304 && tempFile.fileSize>=2307552 && tempFile.fileSize<4194304){
			Variable.findHashTableEnd();
			var foundAllHashes=this._getOffsets();
			if(foundAllHashes){
				var header=tempFile.readU32(4);
				var metaDataStart=tempFile.readU32(8);
				var knownSavegameVersion=false;
				for(var i=0; i<this.Constants.GAME_VERSIONS.length; i++){
					if(tempFile.fileSize===this.Constants.GAME_VERSIONS[i].fileSize && header===this.Constants.GAME_VERSIONS[i].header && metaDataStart===this.Constants.GAME_VERSIONS[i].metaDataStart){
						knownSavegameVersion=this.Constants.GAME_VERSIONS[i].version;
						break;
					}
				}
				TOTKMasterEditor.gameMod=!knownSavegameVersion;
				setValue('version', knownSavegameVersion || '*Game mod*');
				return true;
			}
		}

		return false
	},

	showSavegameIndex:async function(droppedFiles) {
		var readMarcFile=function(file){
			return new Promise(function(resolve, reject){
				new MarcFile(file, function(err){
					if(err)
						reject(err);
					else
						resolve(this);
				});
			});
		};
		// Parse savegames into their respective slots
		var slotCaptionDate = [];
		var slotCaptionImg = [];
		var slotCaptionIsAutosave = [];
		var slotProgressMarcFile = [];
		for(var i=0; i<droppedFiles.length; i++) {
			var file = droppedFiles[i];
			var filePath = file.webkitRelativePath || ''; // non standard but supported everywhere
			var slotMatch = filePath.match(/slot_0([012345])/);
			if(!slotMatch || slotMatch.length != 2) {
				continue;
			}
			var slot_i = parseInt(slotMatch[1]);

			if(file.name == "caption.sav") {
				var marcFile = await readMarcFile(file);
				marcFile.littleEndian = true; // this gets hardcoded in checkValidSavegame too

				var year = this.captionReadU32ByHash(marcFile, 0x9811A3F7);
				var minute = this.captionReadU32ByHash(marcFile, 0x27853BF7);
				var hour = this.captionReadU32ByHash(marcFile, 0x23F3D75E);
				var month = this.captionReadU32ByHash(marcFile, 0xDFD840D3);
				var day = this.captionReadU32ByHash(marcFile, 0xBD46F485);
				var slotDate = new Date(year, month-1, day, hour, minute);
				slotCaptionDate[slot_i] = slotDate;

				var isAutosave = this.captionReadBoolByHash(marcFile, 0x25F03CAA);
				slotCaptionIsAutosave[slot_i] = isAutosave;
				//console.log(slot_i, slotDate, isAutosave);

				var img = this.makeImgFromCaption(marcFile);
				slotCaptionImg[slot_i] = img;
			} else if(file.name == "progress.sav") {
				var progressMarcFile = await readMarcFile(file);
				progressMarcFile.littleEndian = true; // this gets hardcoded in checkValidSavegame too
				slotProgressMarcFile[slot_i] = progressMarcFile;
			}
		}
		// Sort slot indexes by date descending, ranking hardsaves higher on tie
		var sortedSlots = Object.keys(slotCaptionDate).map(function(i){
			return [slotCaptionDate[i], Number(i)];
		}).sort((a,b) => {
			var cmp = b[0]-a[0];
			if (cmp) { return cmp; }
			return Boolean(slotCaptionIsAutosave[a[1]])-Boolean(slotCaptionIsAutosave[b[1]]);
		}).map(pair => pair[1]);

		// Show slot picker with caption.sav metadata
		$('#container-savegameslots').html('');
		for(let i=0; i<6; i++) {
			let slot_i = sortedSlots[i];
			var img = slotCaptionImg[slot_i];
			var progressMarcFile = slotProgressMarcFile[slot_i];

			var row = $('<div></div>').addClass('row row-item');
			var columnLeft = $('<div></div>').addClass('row-item-left');
			var columnRight = $('<div></div>').addClass('row-item-right');
			row.append(columnLeft, columnRight);

			if(img && slotProgressMarcFile[slot_i]){
				columnLeft.append(img);
				var button = $('<button></button>').addClass('btn').text(_('Open') + ' slot_0' + slot_i).on('click', (evt)=>{
					MarcDialogs.close();
					tempFile = slotProgressMarcFile[slot_i];
					_tempFileLoadFunction();
				});

				var slotDate = new Intl.DateTimeFormat(undefined, {
					dateStyle: 'short',
					timeStyle: 'short',
				}).format(slotCaptionDate[slot_i]);
				slotDate = $("<div></div>").text(slotDate);

				columnRight.append(slotDate, button);

				if(slotCaptionIsAutosave[slot_i]) {
					var autosaveTag = $("<div></div>").text(_("Autosave"));
					columnRight.append(autosaveTag);
				}
			}

			$('#container-savegameslots').append(row);
		}

		window.setTimeout(function(){
			MarcDialogs.open('savegameindex')
		}, 100);
	},

	preload:function(){
		/* implement String.slug for item searching purposes */
		String.prototype.slug=function(){
			return this.toLowerCase().trim()
				.replace(/[\xc0\xc1\xc2\xc4\xe0\xe1\xe2\xe4]/g, 'a')
				.replace(/[\xc8\xc9\xca\xcb\xe8\xe9\xea\xeb]/g, 'e')
				.replace(/[\xcc\xcd\xce\xcf\xec\xed\xee\xef]/g, 'i')
				.replace(/[\xd2\xd3\xd4\xd6\xf2\xf3\xf4\xf6]/g, 'o')
				.replace(/[\xd9\xda\xdb\xdc\xf9\xfa\xfb\xfc]/g, 'u')

				.replace(/[\xd1\xf1]/g, 'n')
				.replace(/[\xc7\xe7]/g, 'c')

				.replace(/[\(\)\*]/g, '')
				.replace(/[ _\-]+/g, ' ')
		}

		/* dropdown */
		$('#dropdown-item-button-pristine').on('click', function(evt){
			if(SavegameEditor.restoreDecay(currentEditingItem))
				Pouch.updateItemRow(currentEditingItem);
		});
		$('#dropdown-item-button-durability').on('click', function(evt){
			if(SavegameEditor.restoreDurability(currentEditingItem))
				Pouch.updateItemRow(currentEditingItem);
		});
		$('#dropdown-item-button-infinite').on('click', function(evt){
			if(SavegameEditor.setInfiniteDurability(currentEditingItem))
				Pouch.updateItemRow(currentEditingItem);
		});
		$('#dropdown-item-button-upgrade').on('click', function(evt){
			if(SavegameEditor.upgradeArmor(currentEditingItem))
				Pouch.updateItemRow(currentEditingItem);
		});
		$('#dropdown-item-button-duplicate').on('click', function(evt){
			var newItem=SavegameEditor.pouches[currentEditingItem.category].add(currentEditingItem);
			if(newItem){
				UI.toast(_('Item duplicated'), 'duplicate');
				document.getElementById('container-'+newItem.category).appendChild(Pouch.updateItemRow(newItem));
				if(window.TOTK_Batch)
					TOTK_Batch.updateBar(newItem.category);
				if(newItem.category==='horses' && typeof Horse!=='undefined' && Horse.syncTackToKeyPouch)
					Horse.syncTackToKeyPouch(newItem, {silent:true});
				Pouch.scrollToItem(newItem);
			}
		});
		$('#dropdown-item-button-export').on('click', function(evt){
			var myJson=currentEditingItem.export();
			var blob = new Blob([JSON.stringify(myJson, null, '\t')], {type: 'application/json;charset=utf-8'});
			var fileName='totk_'+currentEditingItem.category.replace(/s$/,'')+'_';
			if(currentEditingItem.category==='horses')
				fileName+=_(currentEditingItem.name);
			else
				fileName+=_(currentEditingItem.id);
			if(currentEditingItem.category==='weapons' || currentEditingItem.category==='bows' || currentEditingItem.category==='shields')
				fileName+='_'+myJson.modifier;

			saveAs(blob, fileName+'.json');
		});
		$('#dropdown-item-button-import').on('click', function(evt){
			$('#input-file-pouch-import').trigger('click');
		});
		$('#input-file-pouch-import').on('change', function(evt){
			var inputEl=this;
			var importFile=evt.target.files[0];
			/* 无论成功失败都清空 value，否则再次选择同一个 JSON 不会触发 change */
			inputEl.value='';
			if(!importFile || !currentEditingItem)
				return;
			var targetCategory=currentEditingItem.category;
			var fileReader=new FileReader();
			fileReader.onload=function(loadEvt){
				try{
					var jsonObject=JSON.parse(loadEvt.target.result);
					var pouch=SavegameEditor.pouches[targetCategory];
					var pouchItems=pouch.items;
					var index=pouchItems.indexOf(currentEditingItem);
					if(index===-1)
						index=pouchItems.length; /* 兜底：引用已失效时追加 */

					if(Pouch.getCategoryItemStructId(targetCategory)!==jsonObject.totkStruct){
						if(typeof UI!=='undefined' && UI.toast)
							UI.toast(_('Import failed: JSON type does not match this item'), 'import-error');
						console.warn('Import aborted: totkStruct mismatch', jsonObject.totkStruct, targetCategory);
						return;
					}

					var newItem;
					if(targetCategory==='weapons' || targetCategory==='bows' || targetCategory==='shields'){
						newItem=new Equipment(targetCategory, jsonObject);
					}else if(targetCategory==='armors'){
						newItem=new Armor(jsonObject);
					}else if(targetCategory==='horses'){
						newItem=new Horse(jsonObject);
					}else{
						newItem=new Item(targetCategory, jsonObject);
					}

					var oldRow=currentEditingItem._htmlRow;
					pouchItems[index]=newItem;
					var newRow=Pouch.updateItemRow(newItem);
					var container=document.getElementById('container-'+targetCategory);
					if(oldRow && oldRow.parentNode===container)
						container.replaceChild(newRow, oldRow);
					else if(container)
						container.appendChild(newRow);

					/* 后续导出/删除等操作必须指向新对象，不能再用被替换掉的旧引用 */
					currentEditingItem=newItem;
					if(window.TOTK_Batch)
						TOTK_Batch.updateBar(targetCategory);
					/* 导入的马若带马鞍/缰绳，同样自动补旗标与关键物品 */
					if(targetCategory==='horses' && typeof Horse!=='undefined' && Horse.syncTackToKeyPouch)
						Horse.syncTackToKeyPouch(newItem);
					if(typeof UI!=='undefined' && UI.toast)
						UI.toast(_('Item imported'), 'import');
				}catch(err){
					console.error('Item import failed:', err);
					if(typeof UI!=='undefined' && UI.toast)
						UI.toast(_('Import failed: invalid JSON'), 'import-error');
				}
			};
			fileReader.onerror=function(){
				if(typeof UI!=='undefined' && UI.toast)
					UI.toast(_('Import failed: cannot read file'), 'import-error');
			};
			fileReader.readAsText(importFile);
		});
		/* 行内单删马匹时，若连带删除了无人使用的鞍/韁，给出提示 */
		var notifyTackCascade=function(res){
			if(res && res.cascadeTack && res.cascadeTack.length && typeof UI!=='undefined' && UI.toast){
				var names=res.cascadeTack.map(function(id){ return _(id); }).join('、');
				UI.toast(_('Unused horse tack removed with horses: %s').replace('%s', names), 'delete');
			}
		};
		$('#dropdown-item-button-delete').on('click', function(evt){
			var showWarning=$('#checkbox-delete-item-warning').prop('checked');
			if(showWarning){
				$('#modal-delete-item-text').html(_('Are you sure you want to delete %s?').replace('%s', '<strong>'+escapeHtml(currentEditingItem.getItemTranslation())+'</strong>'))
				UI.modal('delete-item');
			}else{
				notifyTackCascade(SavegameEditor._removeItem(currentEditingItem.category, currentEditingItem));
			}
		});
		$('#btn-delete-item-confirm').on('click', function(evt){
			notifyTackCascade(SavegameEditor._removeItem(currentEditingItem.category, currentEditingItem));
		});








		/* filter item dropdown */
		SavegameEditor.nameMap=new Map();
		SavegameEditor.customItemDropdown='onmousedown' in window; //browser has mouse events

		if(SavegameEditor.customItemDropdown){
			this.itemChangeDropdown = document.createElement('div');
			this.itemChangeDropdown.className='dropdown-item-container';

			this.itemFilterInput = document.createElement('input');
			this.itemFilterInput.className='search-input';
			this.itemChangeDropdown.appendChild(this.itemFilterInput);

			this.itemFilterResults = document.createElement('div');
			this.itemFilterResults.className='search-filter';
			this.itemChangeDropdown.appendChild(this.itemFilterResults);

			this.itemChangeDropdown.addEventListener('keydown', (event)=>{
				var activeEl = this.itemFilterResults.querySelector('.option.active');

				if(activeEl){
					var changedEl;

					switch(event.keyCode){
						case 13:
							// enter
							if(activeEl){
								activeEl.dispatchEvent(new Event('mousedown'));
							}
							break;
						case 38:
							// up
							event.preventDefault();
							if(activeEl.previousElementSibling){
								changedEl=activeEl.previousElementSibling;
							} else {
								var enabledOptions=this.itemFilterResults.querySelectorAll('.option:not(.disabled)');
								changedEl=enabledOptions[enabledOptions.length-1];
							}
							break;
						case 40:
							// down
							event.preventDefault();
							if(activeEl.nextElementSibling){
								changedEl=activeEl.nextElementSibling;
							} else {
								changedEl=this.itemFilterResults.querySelector('.option:not(.disabled)');
							}
							break;
						case 33:
							// prevpage
							event.preventDefault();
							var allOptions=this.itemFilterResults.querySelectorAll('.option:not(.disabled)');
							var indexOf=[].indexOf.call(allOptions, activeEl);
							indexOf-=8;
							if(indexOf<0)
								indexOf=0;
							changedEl=allOptions[indexOf];
							break;
						case 34:
							// nextpage
							event.preventDefault();
							var allOptions=this.itemFilterResults.querySelectorAll('.option:not(.disabled)');
							var indexOf=[].indexOf.call(allOptions, activeEl);
							indexOf+=8;
							if(indexOf>=allOptions.length)
								indexOf=allOptions.length-1;
							changedEl=allOptions[indexOf];
							break;
						case 36:
							// start
							event.preventDefault();
							changedEl=this.itemFilterResults.querySelector('.option:not(.disabled)');
							break;
						case 35:
							// end
							event.preventDefault();
							var enabledOptions=this.itemFilterResults.querySelectorAll('.option:not(.disabled)');
								changedEl=enabledOptions[enabledOptions.length-1];
							break;
					}

					if(changedEl && changedEl !== activeEl){
						activeEl.classList.remove('active');
						changedEl.classList.add('active');

						// scrollOffset
						var optionOffsetTop = changedEl.offsetTop;
						var optionHeight = changedEl.offsetHeight;
						var optionOffsetBottom = optionOffsetTop + optionHeight;
						var filterScrollTop = this.itemFilterResults.scrollTop;
						var filterHeight = this.itemFilterResults.offsetHeight
						var filterScrollBottom = filterScrollTop + filterHeight;
						if(optionOffsetBottom > filterScrollBottom){
							this.itemFilterResults.scrollTo({
								top: optionOffsetBottom - filterHeight + 8,
								behavior: event.repeat ? 'instant' : 'smooth'
							})
						} else if(optionOffsetTop < filterScrollTop){
							this.itemFilterResults.scrollTo({
								top: optionOffsetTop - 8,
								behavior: event.repeat ? 'instant' : 'smooth'
							})
						}
					}
				}
			});

			this.itemFilterInput.addEventListener('blur', function(evt){
				if(currentEditingItem)
					SavegameEditor.editItemEnd(null);
			});

			this.itemFilterInput.addEventListener('input', function(evt){
				SavegameEditor.filterDropdownItems(this.value);
			});
		}else{
			this.itemChangeDropdown=document.createElement('select');
			this.itemChangeDropdown.addEventListener('change', function(){
				//console.log('change');
				var oldId=currentEditingItem.id;
				currentEditingItem.id=this.value;
				Pouch.updateItemIcon(currentEditingItem);
				SavegameEditor._applyItemIdChange(currentEditingItem, oldId, this.value);
			}, false);
			this.itemChangeDropdown.addEventListener('blur', function(){
				//console.log('blur');
				for(var prop in currentEditingItem._htmlInputs){
					currentEditingItem._htmlInputs[prop].disabled=false;
				}
				Pouch.updateItemRow(currentEditingItem);
				SavegameEditor.fixItemAvailabilityFlag(currentEditingItem);
				currentEditingItem._htmlItemId.style.display='inline';
				this.parentElement.removeChild(this);

				currentEditingItem=null;
			}, false);
		}

		setNumericRange('rupees', 0, 999999);
		setNumericRange('pony-points', 0, 999999);

		setNumericRange('pouch-size-swords', 9, 20);
		setNumericRange('pouch-size-bows', 5, 14);
		setNumericRange('pouch-size-shields', 4, 20);



		/* autobuilder */
		$('#select-autobuilder-index').on('change', function(){
			AutoBuilder.updateSelectedSummary();
		});
		$('#input-file-autobuilder-import').on('change', function(evt){
			var importInput=this;
			var importFile=importInput.files[0];
			if(!importFile)
				return;
			/* 清空 value，否则再次选择同一个 .cai 不会触发 change */
			try{ importInput.value=''; }catch(e){}
			autobuilderTempFile=new MarcFile(importFile, function(){
				var selectedIndex=parseInt(getValue('select-autobuilder-index'));
				var importedAutobuilder=AutoBuilder.fromFile(autobuilderTempFile);
				if(!importedAutobuilder){
					UI.toast(_('Invalid .cai file'), 'cai-import-invalid', 7000);
					return;
				}

				var autobuilderOld=AutoBuilder.readSingle(selectedIndex);
				if(autobuilderOld){
					/* 覆盖所选的已有蓝图栏 */
					importedAutobuilder._index=autobuilderOld._index;
					importedAutobuilder.index=autobuilderOld.index;
					importedAutobuilder.isFavorite=autobuilderOld.isFavorite;
					importedAutobuilder.save();
					UI.toast(_('Blueprint imported to slot N').replace('N', selectedIndex+1), 'cai-import-ok', 5000);
					try{ AutoBuilder.refreshOptionLabels(); }catch(e){}
					return;
				}

				/* 所选显示栏在存档中不存在（空槽）。
				   空槽的 CombinedActorInfo 条目 len=0、不占数据空间，绝不能用
				   writeBinary 原地写 6688 字节——会打断后续长度链，游戏无法读档。
				   必须做整段插入并平移修补哈希表指针，然后用变换后的缓冲重载编辑器。 */
				var freeSlot=AutoBuilder.findFreeSlot();
				if(freeSlot===-1){
					UI.toast(_('No free blueprint slot'), 'cai-import-full', 8000);
					return;
				}
				var insertResult=AutoBuilder.insertIntoEmptySlot(freeSlot, importedAutobuilder.combinedActorInfo);
				if(!insertResult || !insertResult.ok){
					console.error('create blueprint in empty slot failed', insertResult);
					UI.toast(_('Failed to create blueprint in empty slot; save was not modified')+(insertResult&&insertResult.reason?' ('+insertResult.reason+')':''), 'cai-import-error', 9000);
					return;
				}
				/* 逻辑编号与相机：这些数组位于插入点之前，偏移未变 */
				SavegameEditor.writeU32('AutoBuilder.Draft.Content.Index', freeSlot, selectedIndex);
				SavegameEditor.writeVector3F('AutoBuilder.Draft.Content.CameraPos', freeSlot, importedAutobuilder.cameraPos);
				SavegameEditor.writeVector3F('AutoBuilder.Draft.Content.CameraAt', freeSlot, importedAutobuilder.cameraAt);
				try{
					if(Variable.resetCache) Variable.resetCache();
					var favVar=new Variable('AutoBuilder.Draft.Content.IsFavorite','BoolArray');
					if(favVar.value && typeof favVar.value[freeSlot]==='boolean'){
						favVar.value[freeSlot]=false;
						favVar.save();
					}
				}catch(e){}
				/* 用新缓冲重建全部编辑器状态/偏移缓存，避免旧对象在后续保存时写旧偏移 */
				try{
					_tempFileLoadFunction();
				}catch(e){
					console.error('reload after cai insert failed', e);
				}
				UI.toast(_('Blueprint created in empty slot N').replace('N', selectedIndex+1), 'cai-import-new', 7000);
			});

		});
		$('#button-autobuilder-preview').on('click', function(evt){
			var selectedIndex=parseInt(getValue('select-autobuilder-index'));
			var autobuilder=AutoBuilder.readSingle(selectedIndex);
			if(!autobuilder){
				if(typeof UI!=='undefined' && UI.toast)
					UI.toast(_('Please select a blueprint'), 'warn');
				return;
			}

			/* 必须在点击手势内同步开窗；gzip 是异步的，回调里再 window.open 可能被拦截 */
			var popup=window.open('', 'totk_blueprint_preview', 'popup=yes,location=yes,height=680,width=780,scrollbars=yes,status=yes');
			if(!popup){
				if(typeof UI!=='undefined' && UI.toast)
					UI.toast(_('Popup blocked by browser'), 'warn');
				return;
			}
			try{
				popup.document.open();
				popup.document.write(BlueprintPreview.waitingHtml(BlueprintPreview.texts().preparing));
				popup.document.close();
			}catch(e){ /* 同名窗口正停在跨域页面时不可写，后面改用导航 */ }

			fflate.gzip(
				new Uint8Array(autobuilder.combinedActorInfo),
				{level: 6},
				function(err, data){
					if(err){
						console.error('fflate error: '+err);
						try{ if(popup && !popup.closed) popup.close(); }catch(e){}
						if(typeof UI!=='undefined' && UI.toast)
							UI.toast('fflate: '+err, 'error');
						return;
					}

					var charData = data.reduce((value, char) => value + String.fromCharCode(char), '');
					var base64String = btoa(charData);
					var viewerUrl=BlueprintPreview.SERVICE_ORIGIN+'?view=true&cai='+encodeURIComponent(base64String);

					/* 同时准备一份 .cai（含相机），供预览服务不可达时下载到本地使用 */
					var caiBase64='';
					try{
						var caiFile=autobuilder.export();
						var bytes=caiFile._u8array;
						if(bytes && bytes.length){
							var bin='';
							for(var i=0;i<bytes.length;i+=0x8000)
								bin+=String.fromCharCode.apply(null, bytes.subarray(i,i+0x8000));
							caiBase64=btoa(bin);
						}
					}catch(e){ console.error('cai export error: '+e); }

					var pageHtml=BlueprintPreview.buildPage({
						viewerUrl:viewerUrl,
						origin:BlueprintPreview.SERVICE_ORIGIN.replace(/\/$/,''),
						caiBase64:caiBase64,
						caiFileName:'my_autobuilder_'+(autobuilder.index+1)+'.cai',
						texts:BlueprintPreview.texts()
					});

					if(popup && !popup.closed){
						try{
							popup.document.open();
							popup.document.write(pageHtml);
							popup.document.close();
							return;
						}catch(e){ /* 跨域：直接让弹窗导航到预览地址 */ }
						try{ popup.location.href=viewerUrl; }catch(e2){ window.open(viewerUrl,'_blank'); }
					}else{
						window.open(viewerUrl,'_blank');
					}
				}
			);
		});
		$('#button-autobuilder-export').on('click', function(evt){
			var selectedIndex=parseInt(getValue('select-autobuilder-index'));
			var autobuilder=AutoBuilder.readSingle(selectedIndex);
			if(autobuilder)
				autobuilder.export().save();
		});
		$('#button-autobuilder-import').on('click', function(evt){
			$('#input-file-autobuilder-import').trigger('click');
		});
		$('#button-autobuilder-delete').on('click', function(evt){
			var selectedIndex=parseInt(getValue('select-autobuilder-index'));
			var autobuilder=AutoBuilder.readSingle(selectedIndex);
			if(!autobuilder){
				UI.toast(_('Blueprint slot N is empty').replace('N', selectedIndex+1), 'warn');
				return;
			}
			var slotNumber=selectedIndex+1;
			var doDelete=function(){
				var storageSlot=autobuilder._index;

				/* 安全压缩 CAI 条目并平移修补哈希指针；失败则存档未被修改 */
				var delResult=AutoBuilder.deleteStorageSlot(storageSlot);
				if(!delResult || !delResult.ok){
					console.error('delete blueprint failed', delResult);
					UI.toast(_('Failed to delete blueprint; save was not modified')+(delResult&&delResult.reason?' ('+delResult.reason+')':''), 'cai-delete-error', 9000);
					return;
				}

				/* Index 置 -1（S32 空标记）、相机清零、取消收藏；这些数组在插入点之前，偏移未变 */
				SavegameEditor.writeU32('AutoBuilder.Draft.Content.Index', storageSlot, 0xffffffff);
				var zeroVec={x:0,y:0,z:0};
				SavegameEditor.writeVector3F('AutoBuilder.Draft.Content.CameraPos', storageSlot, zeroVec);
				SavegameEditor.writeVector3F('AutoBuilder.Draft.Content.CameraAt', storageSlot, zeroVec);
				try{
					if(Variable.resetCache) Variable.resetCache();
					var favVar=new Variable('AutoBuilder.Draft.Content.IsFavorite','BoolArray');
					if(favVar.value && typeof favVar.value[storageSlot]==='boolean'){
						favVar.value[storageSlot]=false;
						favVar.save();
					}
				}catch(e){}

				/* 缓冲布局已变，必须完整重建编辑器状态/偏移缓存，避免后续保存写旧偏移 */
				try{
					_tempFileLoadFunction();
				}catch(e){
					console.error('reload after cai delete failed', e);
				}
				/* 明确把本次删除的逻辑栏位标为“空槽 · 已删除（尚未保存）”，避免误以为未删除 */
				try{ AutoBuilder.refreshOptionLabels(selectedIndex); }catch(e){}
				UI.toast(_('Blueprint #N deleted').replace('N', slotNumber), 'cai-delete-ok', 6000);
			};

			if(typeof UI==='undefined' || !UI.confirm){
				doDelete();
				return;
			}
			UI.confirm(_('Delete blueprint #N?').replace('N', slotNumber), doDelete);
		});

		/* experience */
		$('#map-pins-edit').on('click', function(){
			TOTKMasterEditor.mini(
				new Struct('mapPins', [
					{
						structArray:'markers',
						variablesInfo:[
							{hash:'MapData.IconData.MapPinData.Type', type:'EnumArray', label:'Marker color', propertyName:'color', enumValues:['Invalid','Red','Blue','Yellow','Green','Purple','LightBlue']},
							{hash:'MapData.IconData.MapPinData.Pos', type:'Vector3Array', label:'Marker position', propertyName:'position'}
						]
					},{
						structArray:'teleporters',
						variablesInfo:[
							{hash:'MapData.IconData.WarpMarkerData.Index', type:'IntArray', label:'Teleporter index', propertyName:'index'},
							{hash:'MapData.IconData.WarpMarkerData.Pos', type:'Vector3Array', label:'Teleporter position', propertyName:'position'},
							{hash:'MapData.IconData.WarpMarkerData.Rot', type:'Vector3Array', label:'Teleporter rotation', propertyName:'rotation'}
						]
					},{
						structArray:'pins',
						variablesInfo:[
							{hash:'MapData.IconData.StampData.Type', type:'EnumArray', label:'Pin icon', propertyName:'icon', enumValues:['Invalid','Sword','Pot','Human','Rhombus','Heart','Star','TreasureBox','Skull','Leaf','Ore']},
							{hash:'MapData.IconData.StampData.Layer', type:'EnumArray', label:'Pin map', propertyName:'layer', enumValues:['Sky','Ground','Underground']},
							{hash:'MapData.IconData.StampData.Pos', type:'Vector2Array', label:'Pin position', propertyName:'position'}
						]
					}
				]),
				null,
				_('Map pins editor'),
				function(){
					SavegameEditor.mapPins=MapPin.readAll();
					SavegameEditor.refreshCounterMapPins();
				}
			);
		});
		get('pristine-weapons-edit').addEventListener('click', function(){
			TOTKMasterEditor.mini(
				new Struct('brokenWeapons', Object.keys(Equipment.WEAPONS_DECAYED_TO_PRISTINE).map(function(weaponId){
					return {
						hash:'EquipmentDeathCount.'+weaponId,
						label:_('Broken times')+' '+_(weaponId),
						type:'Int'
					};
				})),
				[
					{label:'Unlock all', action:TOTKMasterEditor.miniSetAllToOneAtLeast},
					{
						label:'Reset ghost seeds', action:function(){
							var nChanges=ExperienceCalculator.resetGhostStatuesSeeds();
							if(nChanges)
								UI.alert(nChanges+' ghost seeds were reset');
						}
					},
				],
				_('Broken weapons editor'),
				function(){
					SavegameEditor.refreshCounterPristineWeapons();
					SavegameEditor.refreshMissingPristineWeapons();
				}
			);
		});
		get('span-experience-edit').addEventListener('click', function(){
			TOTKMasterEditor.mini(
				new Struct('experience', ExperienceCalculator.generateHashesTextAll().map(function(hashText){
					return {
						hash:hashText,
						label:ExperienceCalculator.getPrettifiedHashLabel(hashText),
						type:'Int'
					};
				})),
				[{label:'Reset', action:TOTKMasterEditor.miniResetAll}],
				_('Experience editor'),
				SavegameEditor.experienceCalculate
			);
		});

		/* abilities */
		Item.ABILITIES.forEach(function(abilityId){
			document.getElementById('key-abilities-'+abilityId).addEventListener('change', function(){
				var variable1=new Variable('IsGet.Obj_'+abilityId, 'Bool');
				var variable2=new Variable('IsGetAnyway.Obj_'+abilityId, 'Bool');
				variable1.value=this.checked;
				variable2.value=this.checked;
				variable1.save();
				variable2.save();
			});
		});

		/* master editor mini */
		$('#button-hash-editor-export').on('click', TOTKMasterEditor.miniExport);
		$('#button-hash-editor-import').on('click', function(evt){
			$('#input-file-hash-editor-import').trigger('click');
		});
		$('#input-file-hash-editor-import').on('change', function(evt){
			var fileReader=new FileReader();
			fileReader.onload=function(evt){
				try{
					var jsonObject=JSON.parse(evt.target.result);
					TOTKMasterEditor.miniImport(jsonObject);
				}catch(err){
					console.error(err);
				}
			};
			fileReader.readAsText(event.target.files[0]);
		});

		/* 完成度成对文字按钮：点击后切换为对应的「初始化」/「取消标记」；
		   点击任意「解锁全部」都会撤销该分类已有标记，随后标记按钮由状态刷新置为不可选 */
		document.addEventListener('click', function(evt){
			var btn=evt.target;
			if(!btn || btn.nodeName!=='BUTTON')
				return;
			var group=btn.getAttribute('data-toggle-group');
			if(!group)
				return;
			SavegameEditor._buttonToggled=SavegameEditor._buttonToggled||{};
			var off=btn.getAttribute('data-toggle-state')!=='on';
			SavegameEditor._buttonToggled[group]=off;
			if(off && group.indexOf('Completism.')===0)
				SavegameEditor._onUnlockCategory(SavegameEditor._getCompletionismCard(btn));
			SavegameEditor._refreshCompletionismButtons();
		});

		MarcTooltips.add('#nav button',{className:'dark',fixed:true});
	},

	_timeToString:function(timeVal){
		var seconds=timeVal%60;
		if(seconds<10)seconds='0'+seconds;
		var minutes=parseInt(timeVal/60)%60;
		if(minutes<10)minutes='0'+minutes;
		return parseInt(timeVal/3600)+':'+minutes+':'+seconds;
	},

	refreshAddArrowsButton:function(){
		document.getElementById('button-add-arrows').disabled=!!this.pouches.arrows.items.length;
	},

	/* 王国之泪游戏内只有一种箭矢（NormalArrow）：
	   点击「增加箭矢」直接以该物品数量上限（默认 999）新增，
	   若已存在则直接把数量补到上限。 */
	addArrow:function(){
		var catId='arrows';
		var pouch=this.pouches[catId];
		var arrowId=Item.AVAILABILITY[catId][0];
		var maxQuantity=Item.getMaximumQuantity(arrowId);
		var existing=pouch.findItemById(arrowId);
		var newItem;

		if(existing){
			existing.quantity=maxQuantity;
			Pouch.updateItemRow(existing);
			newItem=existing;
		}else{
			if(pouch.isFull()){
				console.warn('not enough space in '+catId);
				return false;
			}
			newItem=pouch.add({id:arrowId, quantity:maxQuantity});
			document.getElementById('container-'+catId).appendChild(Pouch.updateItemRow(newItem));
			if(window.TOTK_Batch)
				TOTK_Batch.updateBar(catId);
			Pouch.scrollToItem(newItem);
		}

		var equipIndex=new Variable('Pouch.Arrow.EquipIndex', 'IntArray');
		if(equipIndex.value[0]===-1){
			equipIndex.value[0]=0;
			equipIndex.save();
			UI.toast(_('Fixed arrows equip index'));
		}
		this.refreshAddArrowsButton();

		return maxQuantity;
	},
	
	retranslateSelectOptions:function(options){
		options.forEach(function(option){
			if(typeof option.originalName==='string'){
				if(typeof option.originalNamePrefix==='string'){
					option.name=_(option.originalNamePrefix)+': '+_(option.originalName);
				}else{
					option.name=_(option.originalName);
				}
			}
		});
	},

	/* 首页「最大化 / 初始化」：按现有下拉选项与数值范围一键设置，并触发 change 联动 */
	_statOptionValue:function(id, last){
		var el=document.getElementById(id);
		if(!el || !el.options || !el.options.length)
			return null;
		return el.options[last? el.options.length-1 : 0].value;
	},
	_numericBoundValue:function(id, maximize, fallback){
		var el=document.getElementById(id);
		if(el){
			var bound=maximize? el.maxValue : el.minValue;
			if(typeof bound==='number')
				return bound;
		}
		return fallback;
	},
	_setHomeFieldValue:function(id, value){
		if(value===null || value===undefined)
			return;
		var el=document.getElementById(id);
		if(!el)
			return;
		el.value=String(value);
		var evt;
		try{
			evt=new Event('change', {bubbles:true});
		}catch(e){
			evt=document.createEvent('HTMLEvents');
			evt.initEvent('change', true, false);
		}
		el.dispatchEvent(evt);
	},
	/* 首页每个数值字段的「最大化 / 初始化」范围：下拉取首尾选项，数值取上下限；
	   initValue 用于初始化不等于首项的字段（最大心初始化对应初始 3 颗心）；
	   maxValue 用于最大化不取末项的字段（最大精力最大化为 3 圈，末项无限精力仅手动选择） */
	_basicStatSpecs:{
		'number-rupees':{max:999999, min:0},
		'select-max-hearts':{select:true, initValue:'12'},
		'select-max-stamina':{select:true, maxValue:'1161527296'},
		'select-max-battery':{select:true},
		'number-pony-points':{max:999999, min:0},
		'number-pouch-size-swords':{max:20, min:9},
		'number-pouch-size-bows':{max:14, min:5},
		'number-pouch-size-shields':{max:20, min:4}
	},
	_setBasicStatField:function(id, maximize){
		var spec=this._basicStatSpecs[id];
		if(!spec)
			return;
		var value;
		if(!maximize && typeof spec.initValue==='string')
			value=spec.initValue;
		else if(maximize && typeof spec.maxValue==='string')
			value=spec.maxValue;
		else if(spec.select)
			value=this._statOptionValue(id, maximize);
		else
			value=this._numericBoundValue(id, maximize, maximize? spec.max : spec.min);
		this._setHomeFieldValue(id, value);
	},
	_setBasicStats:function(maximize){
		var self=this;
		Object.keys(this._basicStatSpecs).forEach(function(id){
			self._setBasicStatField(id, maximize);
		});
	},
	maximizeBasicStat:function(id){
		this._setBasicStatField(id, true);
	},
	initializeBasicStat:function(id){
		this._setBasicStatField(id, false);
	},
	maximizeBasicStats:function(){
		this._setBasicStats(true);
	},
	initializeBasicStats:function(){
		this._setBasicStats(false);
	},

	/* load function */
	load:function(){
		tempFile.fileName='progress.sav';

		$('#container-startup').hide();
		Variable.resetCache();
		UI.reset();
		this.retranslateSelectOptions(Equipment.OPTIONS_MODIFIERS.weapons);
		this.retranslateSelectOptions(Equipment.OPTIONS_MODIFIERS.bows);
		this.retranslateSelectOptions(Equipment.OPTIONS_MODIFIERS.shields);
		this.retranslateSelectOptions(Equipment.FUSABLE_ITEMS);
		this.retranslateSelectOptions(Armor.OPTIONS_DYE_COLORS);
		this.retranslateSelectOptions(Item.FOOD_EFFECTS);
		this.retranslateSelectOptions(Horse.OPTIONS_STATS_STAMINA);
		this.retranslateSelectOptions(Horse.MANES);
		this.retranslateSelectOptions(Horse.SADDLES);
		this.retranslateSelectOptions(Horse.REINS);

		this.itemChangeDropdown.lastCategory=null;


		/* prepare editor */
		setValue('playtime', this._timeToString(this.readU32('Playtime')));

		setValue('rupees', this.readU32('PlayerStatus.CurrentRupee'));
		/* 最大心最小约束为初始 3 颗心（value 12），低于该值的异常存档加载时抬升到下限 */
		setValue('max-hearts', Math.max(12, this.readU32('PlayerStatus.MaxLife')));
		setValue('max-stamina', this.readU32('PlayerStatus.MaxStamina'));
		setValue('max-battery', this.readF32('PlayerStatus.MaxEnergy'));
		setValue('pony-points', this.readU32('HorseInnMemberPoint'));

		setValue('number-pouch-size-swords', this.readU32Array('Pouch.Weapon.ValidNum', 0));
		setValue('number-pouch-size-bows', this.readU32Array('Pouch.Bow.ValidNum', 0));
		setValue('number-pouch-size-shields', this.readU32Array('Pouch.Shield.ValidNum', 0));


		/* parasail pattern */
		this.parasailPattern=new Variable('PlayerStatus.ParasailPattern', 'Enum', ['Default','Pattern00','Pattern01','Pattern02','Pattern03','Pattern04','Pattern05','Pattern06','Pattern07','Pattern08','Pattern09','Pattern10','Pattern11','Pattern12','Pattern13','Pattern14','Pattern15','Pattern16','Pattern17','Pattern18','Pattern19','Pattern20','Pattern21','Pattern22','Pattern23','Pattern24','Pattern25','Pattern26','Pattern27','Pattern28','Pattern29','Pattern30','Pattern31','Pattern32','Pattern33','Pattern34','Pattern35','Pattern36','Pattern37','Pattern38','Pattern39','Pattern40','Pattern41','Pattern43','Pattern45','Pattern46','Pattern48','Pattern49','Pattern51','Pattern52','Pattern53','Pattern55','Pattern56','Pattern57','Pattern58','Pattern59','Pattern60','Pattern61']);
		this._htmlSelectParasailPattern=this.parasailPattern.buildHtmlInputs(true);
		for(var i=1; i<this._htmlSelectParasailPattern.children.length; i++){
			$(this._htmlSelectParasailPattern.children[i]).html(_($(this._htmlSelectParasailPattern.children[i]).html().replace('Pattern', 'Obj_SubstituteCloth_')));
		}
		this._htmlSelectParasailPattern.className='full-width';
		this._htmlSelectParasailPattern.title=_('Fabric');
		$(this._htmlSelectParasailPattern).on('change', function(evt){
			//SavegameEditor.parasailPattern.value=hashReverse(parseInt(SavegameEditor.parasailPattern.value));
			var item=SavegameEditor.pouches.key.findItemById('Parasail');
			if(item)
				Pouch.updateItemIcon(item);
		});

		/* abilities */
		Item.ABILITIES.forEach(function(abilityId){
			var variable1=new Variable('IsGet.Obj_'+abilityId, 'Bool');
			var variable2=new Variable('IsGetAnyway.Obj_'+abilityId, 'Bool');
			document.getElementById('key-abilities-'+abilityId).checked=variable1.value && variable2.value;
		});

		/* read pouches */
		this.pouches={
			weapons:new Pouch('weapons'),
			bows:new Pouch('bows'),
			shields:new Pouch('shields'),
			armors:new Pouch('armors'),
			arrows:new Pouch('arrows'),
			materials:new Pouch('materials'),
			food:new Pouch('food'),
			devices:new Pouch('devices'),
			key:new Pouch('key'),
			horses:new Pouch('horses')
		}

		/* 驿站点数卡的数量即驿站点数（与主页「驿站点数」共用同一数据） */
		var ponyPointsCard=this.pouches.key.items.filter(function(item){ return item.id==='Obj_StableHostlePointCard'; })[0];
		if(ponyPointsCard)
			ponyPointsCard.quantity=this.readU32('HorseInnMemberPoint');

		/* 主页「驿站点数」修改后同步到点卡数量 */
		var ponyPointsInput=document.getElementById('number-pony-points');
		if(ponyPointsInput && !ponyPointsInput._ponyCardHooked){
			ponyPointsInput._ponyCardHooked=true;
			ponyPointsInput.addEventListener('change', function(){
				var points=parseInt(this.value);
				if(isNaN(points) || points<0)
					points=0;
				var card=SavegameEditor.pouches.key.items.filter(function(item){ return item.id==='Obj_StableHostlePointCard'; })[0];
				if(card){
					card.quantity=points;
					if(card._htmlInputs)
						card._htmlInputs.quantity.value=points;
				}
			}, false);
		}




		/* map pins */
		this._buttonToggled={};
		this.mapPins=MapPin.readAll();
		this.refreshCounterMapPins();



		/* coordinates */
		var playerPos=this.readVector3F('PlayerStatus.SavePos');
		setValue('pos-x', playerPos.x);
		setValue('pos-y', -playerPos.z);
		setValue('pos-z', playerPos.y-105);

		/* completionism */
		this.refreshCounterAll();

		/* experience */
		SavegameEditor.experienceCalculate();



		/* autobuilder 下拉：编号 + 收藏星 + 蓝图部件摘要/空槽标记 */
		try{
			AutoBuilder.refreshOptionLabels();
		}catch(e){
			console.error('autobuilder labels error: '+e);
		}








		if(TOTKMasterEditor.isLoaded())
			TOTKMasterEditor.forceFindOffsets=true;

		UI.showTab('home');
	},

	unload:function(){
		$('#container-startup').show();
	},

	/* save function */
	save:function(){
		if(UI.getCurrentTab()==='master')
			return false;

		/* STATS */
		this.writeU32('PlayerStatus.CurrentRupee', null, getValue('rupees'));
		this.writeU32('PlayerStatus.MaxLife', null, getValue('max-hearts'));
		this.writeU32('PlayerStatus.MaxStamina', null, getValue('max-stamina'));
		this.writeF32('PlayerStatus.MaxEnergy', null, getValue('max-battery'));
		this.writeU32('HorseInnMemberPoint', null, getValue('pony-points'));

		this.writeU32('Pouch.Weapon.ValidNum', 0, getValue('pouch-size-swords'));
		this.writeU32('Pouch.Bow.ValidNum', 0, getValue('pouch-size-bows'));
		this.writeU32('Pouch.Shield.ValidNum', 0, getValue('pouch-size-shields'));


		var playerPos={
			x:getValue('pos-x'),
			z:-getValue('pos-y'),
			y:getValue('pos-z')+105
		};
		this.writeVector3F('PlayerStatus.SavePos', null, playerPos);

		/* COORDINATES */
		/*this._writeString(this.Offsets.MAP, getValue('pos-map'))
		this._writeString(this.Offsets.MAPTYPE, getValue('pos-maptype'))*/


		/* save pouches */
		for(var pouchId in SavegameEditor.pouches){
			SavegameEditor.pouches[pouchId].save();
		};


		/* map pins */
		for(var i=0; i<SavegameEditor.mapPins.length; i++){
			SavegameEditor.mapPins[i].save();
		}
	}
}

/* 按 getPinAddSpec 表统一生成各完成度分类的「在地图上标记 / 取消标记」入口 */
;(function(){
	var pinSpecs=[
		'addPinsTowers','addPinsShrines','addPinsLightroots',
		'addPinsKoroksHidden','addPinsKoroksCarry','addPinsBubbuls',
		'addPinsLocations','addPinsLocationsCaves','addPinsLocationsWells','addPinsLocationsChasms',
		'addPinsBossesHinox','addPinsBossesTalus','addPinsBossesMolduga',
		'addPinsBossesFlux','addPinsBossesFrox','addPinsBossesGleeok',
		'addPinsSageWills','addPinsOldMaps','addPinsAddison',
		'addPinsSchematicsStone','addPinsSchematicsYiga'
	];
	pinSpecs.forEach(function(specName){
		SavegameEditor[specName]=function(){ return this._addPinsFor(specName); };
		SavegameEditor[specName.replace(/^addPins/, 'cancelPins')]=function(){ return this.cancelPins(specName); };
	});
})();








/* MarcTooltips.js v20200216 - Marc Robledo 2014-2020 - http://www.marcrobledo.com/license */
var MarcTooltips=function(){var n=/MSIE 8/.test(navigator.userAgent);function d(t,e,o){n?t.attachEvent("on"+e,o):t.addEventListener(e,o,!1)}function u(t){void 0!==t.stopPropagation?t.stopPropagation():t.cancelBubble=!0}function g(t){if(/^#[0-9a-zA-Z_\-]+$/.test(t))return[document.getElementById(t.replace("#",""))];var e=document.querySelectorAll(t);if(n){for(var o=[],i=0;i<e.length;i++)o.push(e[i]);return o}return Array.prototype.slice.call(e)}var h=function(t,e,o){t.className=t.className.replace(/position-\w+/,"position-"+e.position).replace(/align-\w+/,"align-"+e.align);var i=(window.pageXOffset||document.documentElement.scrollLeft)-(document.documentElement.clientLeft||0),n=(window.pageYOffset||document.documentElement.scrollTop)-(document.documentElement.clientTop||0);e.fixed&&(n=i=0);var l=t.attachedTo.getBoundingClientRect().left,a=t.attachedTo.getBoundingClientRect().top,s=t.attachedTo.offsetWidth,p=t.attachedTo.offsetHeight;if("up"===e.position?t.style.top=parseInt(a+n-t.offsetHeight)+"px":"down"===e.position?t.style.top=parseInt(a+n+p)+"px":"top"===e.align?t.style.top=parseInt(a+n)+"px":"bottom"===e.align?t.style.top=parseInt(a+n-(t.offsetHeight-p))+"px":t.style.top=parseInt(a+n-parseInt((t.offsetHeight-p)/2))+"px","up"===e.position||"down"===e.position?"left"===e.align?t.style.left=parseInt(l+i)+"px":"right"===e.align?t.style.left=parseInt(l+i-(t.offsetWidth-s))+"px":t.style.left=parseInt(l+i-parseInt((t.offsetWidth-s)/2))+"px":"left"===e.position?t.style.left=parseInt(l+i-t.offsetWidth)+"px":"right"===e.position&&(t.style.left=parseInt(l+i+s)+"px"),o){var r={position:e.position,align:e.align,fixed:e.fixed},c=parseInt(t.style.left.replace("px","")),f=parseInt(t.style.top.replace("px","")),d=c+t.offsetWidth,u=f+t.offsetHeight,g=(i=window.scrollX,n=window.scrollY,Math.max(document.documentElement.clientWidth,window.innerWidth||0)),m=Math.max(document.documentElement.clientHeight,window.innerHeight||0);"up"===e.position||"down"===e.position?(g<d?r.align="right":c<i&&(r.align="left"),f<n?r.position="down":n+m<u&&(r.position="up")):(m<u?r.align="bottom":f<n&&(r.align="top"),c<i?r.position="right":i+g<d&&(r.position="left")),h(t,r,!1)}},m={};d(window,"load",function(){d(n?document:window,"click",function(){for(key in m)/ visible$/.test(m[key].className)&&/:true:/.test(key)&&(m[key].className=m[key].className.replace(" visible",""))}),d(window,"resize",function(){for(key in m)/ visible$/.test(m[key].className)&&m[key].attachedTo&&h(m[key],m[key].tooltipInfo,!0)})});function y(t){var e=t.currentTarget||t.srcElement;e.title&&(e.setAttribute("data-tooltip",e.title),e.title=""),(e.tooltip.attachedTo=e).tooltip.textContent=e.getAttribute("data-tooltip"),e.tooltip.className+=" visible",h(e.tooltip,e.tooltip.tooltipInfo,!0)}function w(t){var e=t.currentTarget||t.srcElement;e.tooltip.className=e.tooltip.className.replace(" visible","")}return{add:function(t,e){var o="down",i="center",n=!1,l=!1,a=!1,s=!1,p=!1;e&&(e.position&&/^(up|down|left|right)$/i.test(e.position)&&(o=e.position.toLowerCase()),e.align&&/^(top|bottom|left|right)$/i.test(e.align)&&(("up"!==o&&"down"!==o||"left"!==e.align&&"right"!==e.align)&&("left"!==o&&"right"!==o||"top"!==e.align&&"bottom"!==e.align)||(i=e.align.toLowerCase())),l=e.clickable||e.onClick||e.onclick||!1,a=e.focusable||e.onFocus||e.onfocus||!1,s=e.fixed||e.positionFixed||!1,n=e.class||e.className||e.customClass||e.customClassName||!1,p=e.text||e.customText||!1);for(var r=function(t){if("string"==typeof t)return g(t);if(t.length){for(var e=[],o=0;o<t.length;o++)"string"==typeof t[o]?e=e.concat(g(t[o])):e.push(t[o]);return e}return[t]}(t),c=function(t,e,o,i,n){var l=t+":"+e+":"+o+":"+i;if(m[l])return m[l];var a=document.createElement("div");return a.className="tooltip position-"+t+" align-"+e,a.className+="left"===t||"right"===t?" position-horizontal":" position-vertical",i&&(a.className+=" "+i),a.style.position=n?"fixed":"absolute",a.style.zIndex="9000",a.style.top="0",a.style.left="0",a.attachedTo=null,a.tooltipInfo={position:t,align:e,fixed:n},o&&d(a,"click",u),m[l]=a,document.body.appendChild(a),a}(o,i,l||a,n,s),f=0;f<r.length;f++)p?r[f].setAttribute("data-tooltip",p):r[f].title&&r[f].setAttribute("data-tooltip",r[f].title),r[f].title="",r[f].tooltip=c,a?(d(r[f],"focus",y),d(r[f],"blur",w),d(r[f],"click",u)):l?(d(r[f],"click",y),d(r[f],"click",u)):(d(r[f],"mouseover",y),d(r[f],"mouseout",w))}}}();




window.addEventListener('DOMContentLoaded', function(){
	SavegameEditor.loadSettings();
	$('#select-language').val(SavegameEditor.Settings.lang);
	Locale.set(SavegameEditor.Settings.lang);

	/* 公共库提示文字与弹窗按钮跟随当前语言（与 BOTW 编辑器一致） */
	if(typeof MarcDialogs!=='undefined'){
		var _alert=MarcDialogs.alert, _confirm=MarcDialogs.confirm;
		var _localizeDialogButtons=function(){
			/* 公共库生成的存档风险提示弹窗（与旷野之息一致，文案与按钮跟随当前语言） */
			var warningDialog=document.getElementById('dialog-warning');
			if(warningDialog){
				if(warningDialog.firstChild && warningDialog.firstChild.nodeType===3)
					warningDialog.firstChild.nodeValue=_('Use this tool at your own risk. By using it, you are responsible of any data lost.');
				var understandButton=warningDialog.querySelector('.buttons button');
				if(understandButton){
					understandButton.textContent=_('I understand');
					understandButton.className='btn';
				}
			}
			var alertDialog=document.getElementById('dialog-quick-alert');
			if(alertDialog){
				var alertButton=alertDialog.querySelector('.buttons button');
				if(alertButton)
					alertButton.textContent=_('Accept');
			}
			var confirmDialog=document.getElementById('dialog-quick-confirm');
			if(confirmDialog){
				var confirmButtons=confirmDialog.querySelectorAll('.buttons button');
				if(confirmButtons[0])
					confirmButtons[0].textContent=_('Accept');
				if(confirmButtons[1])
					confirmButtons[1].textContent=_('Cancel');
			}
		};
		MarcDialogs.alert=function(msg){
			var result=_alert.call(MarcDialogs, _(msg));
			_localizeDialogButtons();
			return result;
		};
		MarcDialogs.confirm=function(msg, callback){
			var result=_confirm.call(MarcDialogs, _(msg), callback);
			_localizeDialogButtons();
			return result;
		};
		document.addEventListener('locale-applied', _localizeDialogButtons, false);
		/* 公共库在 load 时才创建风险提示弹窗，载入完成后再本地化一次 */
		window.addEventListener('load', _localizeDialogButtons, false);
	}

	UI._attachEvents();
});










var UI=(function(sge){
	var _attachedEvents=false;

	var REFRESHABLE_TABS=['weapons','bows','shields','armors','materials','food','devices','key','horses'];
	var tabCache;
	var currentTab;
	var _showTab=function (newTab){
		currentTab=newTab;
		$('#nav .nav-link').each(function(i, navLink){
			if(navLink.dataset.target===newTab){
				navLink.className='nav-link active';
				document.getElementById('tab-'+navLink.dataset.target).style.display='block';
			}else{
				navLink.className='nav-link';
				document.getElementById('tab-'+navLink.dataset.target).style.display='none';
			}
		});

		if(!tabCache[newTab] && REFRESHABLE_TABS.indexOf(newTab)!==-1){
			SavegameEditor.refreshItemTab(newTab);
			if(newTab==='bows'){
				SavegameEditor.refreshItemTab('arrows');
				SavegameEditor.refreshAddArrowsButton();
			}
			tabCache[newTab]=true;
		}else if(newTab==='master'){
			if(TOTKMasterEditor.isLoaded()){
				TOTKMasterEditor.toggleImportButton();
				if(TOTKMasterEditor.forceFindOffsets)
					TOTKMasterEditor.findOffsets();
				TOTKMasterEditor.focus();
			}else{
				TOTKMasterEditor.initialize();
			}
		}
	}





	var _setLockScroll=function(status){
		document.body.style.overflow=status? 'hidden':'';
	};
	var _closeMyModal=function(evt){
		$(this).closest('dialog.modal').get(0).close();
	};
	var _showDropdown=function(dropdownMenu){
		var trigger=dropdownMenu.attachedTo;
		var offset=$(trigger).offset();
		var gap=8;
		/* 先保证可见才能测量菜单高度（调用方需先 display:block；resize 时本就可见） */
		var menuHeight=dropdownMenu.offsetHeight || dropdownMenu.scrollHeight || 0;
		var menuWidth=dropdownMenu.offsetWidth || dropdownMenu.scrollWidth || 0;
		var scrollY=window.pageYOffset||document.documentElement.scrollTop||0;
		var scrollX=window.pageXOffset||document.documentElement.scrollLeft||0;
		var triggerTopViewport=offset.top-scrollY;
		var viewportH=window.innerHeight||document.documentElement.clientHeight;
		var viewportW=window.innerWidth||document.documentElement.clientWidth;
		/* 同 section 的底部工具条（sticky 吸底或停在 section 末尾）会遮挡菜单，
		   以其顶边作为菜单下边界；它在视口外时退回视口底边 */
		var limitBottom=viewportH;
		try{
			var section=trigger.closest? trigger.closest('.category-section') : null;
			var stickyBar=section? section.querySelector('.text-center') : null;
			if(stickyBar && stickyBar.offsetParent!==null){
				var barRect=stickyBar.getBoundingClientRect();
				if(barRect.bottom>0 && barRect.top<viewportH && barRect.top>triggerTopViewport)
					limitBottom=Math.min(limitBottom, barRect.top);
			}
		}catch(e){}
		var spaceBelow=limitBottom-triggerTopViewport-gap;
		/* 下方放不下且上方放得下时向上展开 */
		var openUp=menuHeight>0 && spaceBelow<menuHeight && (triggerTopViewport-menuHeight-gap >= 0);
		var top=openUp? offset.top-menuHeight-gap : offset.top+gap;
		/* 上下都放不下时，贴住可用下边界，尽量不被工具条遮住（菜单 z-index 已高于工具条） */
		if(!openUp && menuHeight>0 && triggerTopViewport+gap+menuHeight>limitBottom){
			var clampedViewportTop=Math.max(0, limitBottom-menuHeight);
			top=scrollY+clampedViewportTop;
		}
		var left=offset.left+gap;
		/* 右侧越界时向左收 */
		if(left+menuWidth > scrollX+viewportW-gap)
			left=Math.max(scrollX+gap, scrollX+viewportW-menuWidth-gap);
		$(dropdownMenu)
			.css('top', Math.floor(top)+'px')
			.css('left', Math.floor(left)+'px');
	};

	return{
		_attachEvents:function(){
			if(_attachedEvents)
				return;

			/* nav */
			$('#toolbar button.nav-link[data-target]').on('click', function(evt){
				_showTab(this.dataset.target);
			});

			/* modals */
			$('button[data-dismiss="modal"]').on('click', _closeMyModal);

			/* dropdowns */
			$(document.body).on('click', function(){
				$('.dropdown-menu').hide();
			});
			$(window).on('resize', function(){
				var dropdownMenus=document.querySelectorAll('.dropdown-menu');
				for(var i=0; i<dropdownMenus.length; i++){
					if(dropdownMenus[i].style.display==='block')
						_showDropdown(dropdownMenus[i]);
				}
			});

			/* language selector */
			$('#select-language').on('change', function(evt){
				SavegameEditor.Settings.lang=this.value;
				Locale.set(this.value);
				SavegameEditor.saveSettings();	
			});
			_attachedEvents=true;
		},
		reset:function(){
			tabCache={};
			$('#checkbox-delete-item-warning').prop('checked', true);
		},
		showTab:function(newTab){
			_showTab(newTab);
		},
		getCurrentTab:function(){
			return currentTab;
		},


		dropdown:function(dropdownId, attachTo){
			var dropdownMenu=document.getElementById('dropdown-'+dropdownId);
			dropdownMenu.attachedTo=attachTo;
			/* 先显示再定位，_showDropdown 才能测量真实高度做向上翻转判断 */
			dropdownMenu.style.display='block';
			_showDropdown(dropdownMenu);
		},
		toast:function(msg, id, timeoutClose){
			UI._showToast(msg, id, timeoutClose, false);
		},
		toastHtml:function(html, id, timeoutClose){
			UI._showToast(html, id, timeoutClose, true);
		},
		_showToast:function(msg, id, timeoutClose, asHtml){
			var toastId='toast-'+(id || (new Date()).getTime());
			var exists=document.getElementById(toastId);

			if(exists && exists.closeTimeout){
				window.clearTimeout(exists.closeTimeout);
			}

			var toast=exists || $('<div></div>').attr('id', toastId).addClass('toast').appendTo($('#toasts-container')).get(0);
			if(msg){
				if(asHtml)
					$(toast).html(msg);
				else
					$(toast).text(msg);
			}else{
				$(toast).remove();
			}
			

			if(typeof timeoutClose==='undefined')
				timeoutClose=3000;


			if(msg && timeoutClose){
				toast.closeTimeout=window.setTimeout(function(){
					$(toast).remove();
				}, timeoutClose)
			}
		},
		octicon:function(iconId){
			var img=new Image();
			img.src='assets/octicons/octicon_'+iconId+'.svg'
			img.className='octicon';
			return img;
		},
		modal:function(id){
			_setLockScroll(true);
			
			var dialog=document.getElementById('modal-'+id);
			if(!dialog.initialized){
				dialog.addEventListener('close', function(){
					_setLockScroll(false);
				});
				dialog.initialized=true;
			}
			dialog.showModal();
		},
		alert:function(text){
			$('<dialog></dialog>')
				.addClass('modal')
				.append($('<div></div>').addClass('modal-body text-center').text(text))
				.append(
					$('<div></div>')
						.addClass('modal-footer text-center')
						.append($('<button></button>').addClass('btn').html(_('Accept')).on('click', _closeMyModal))
				)
				.appendTo(document.body)
				.on('close', function(evt){
					$(this).remove();
				})
				.get(0).showModal();
		},
		confirm:function(text, onConfirm){
			$('<dialog></dialog>')
				.addClass('modal')
				.append($('<div></div>').addClass('modal-body text-center').text(text))
				.append(
					$('<div></div>')
						.addClass('modal-footer text-center')
						.append($('<button></button>').addClass('btn').html(_('Cancel')).on('click', _closeMyModal))
						.append($('<button></button>').addClass('btn btn-primary').html(_('Accept')).on('click', function(evt){
							_closeMyModal.call(this, evt);
							onConfirm.call();
						}))
				)
				.appendTo(document.body)
				.on('close', function(evt){
					$(this).remove();
				})
				.get(0).showModal();
		}
	}
}(SavegameEditor));

function getInternalCategoryId(catId){
	catId=catId.toLowerCase().replace(/s$/, '');
	if(catId==='device')
		return 'SpecialParts';
	else if(catId==='key')
		return 'KeyItem';
	
	
	
	//else: weapon,bow,arrow,armor,material,food
	return (catId.charAt(0).toUpperCase() + catId.substr(1)).replace(/s$/, '')
}
