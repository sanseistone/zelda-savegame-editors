/*
	The legend of Zelda: Breath of the wild - Master editor v20190625
	by Marc Robledo 2017-2019

	datamining by MrCheeze:
	https://raw.githubusercontent.com/MrCheeze/botw-tools/master/gamedata.json
*/

const BOOL=1;
const BOOL_ARRAY=2;
const S32=3;
const S32_ARRAY=4;
const F32=5;
const F32_ARRAY=6;
const VECTOR2F=7;
const VECTOR2F_ARRAY=8;
const VECTOR3F=9;
const VECTOR3F_ARRAY=10;
const VECTOR4F=11;
const VECTOR4F_ARRAY=12;
const STRING=13;
const STRING_ARRAY=14;
const STRING64=15;
const STRING64_ARRAY=16;
const STRING256=17;
const STRING256_ARRAY=18;








/* 在变量名单元格下追加灰色中文释义（原始键名保持不变） */
function appendMasterZh(cell, rawName){
	if(!window.MasterVarZh || !MasterVarZh.enabled())
		return;
	var zh=MasterVarZh.translate(rawName);
	if(!zh)
		return;
	var div=document.createElement('div');
	div.className='master-var-zh';
	div.textContent=zh;
	cell.appendChild(div);
}
function addEditorRow(container, left, right){
	var tr=document.createElement('tr');
	tr.appendChild(document.createElement('td'));
	tr.appendChild(document.createElement('td'));

	tr.children[1].className='text-right';
	if(right){
		tr.children[0].appendChild(label(right.id, left));
		appendMasterZh(tr.children[0], left);
		tr.children[1].appendChild(right);
	}else{
		tr.children[0].textContent=left;
		appendMasterZh(tr.children[0], left);
	}
	container.appendChild(tr);
}
function createHashInput(container, hashId, type, offset){
	if(type===BOOL){
		var c=checkbox(hashId);
		c.offset=offset+4;
		c.addEventListener('change', setBoolean);
		if(tempFile.readU32(offset+4))
			c.checked=true;
		addEditorRow(container, hashId, c);
		return 8;
	}else if(type===S32){
		var inp=inputNumber(hashId, -2147483648, 2147483647, tempFile.readS32(offset+4));
		inp.offset=offset+4;
		inp.addEventListener('change', setS32);
		addEditorRow(container, hashId, inp);
		return 8;
	}else if(type===F32){
		var inp=inputFloat(hashId, -2147483648, 2147483647, tempFile.readF32(offset+4));
		inp.offset=offset+4;
		inp.addEventListener('change', setF32);
		addEditorRow(container, hashId, inp);
		return 8;
	}else if(type===VECTOR2F){
		createHashInput(container, hashId+'[x]', F32, offset);
		createHashInput(container, hashId+'[y]', F32, offset+8);
		return 16;
	}else if(type===VECTOR3F){
		createHashInput(container, hashId+'[x]', F32, offset);
		createHashInput(container, hashId+'[y]', F32, offset+8);
		createHashInput(container, hashId+'[z]', F32, offset+16);
		return 24;
	}else if(type===VECTOR4F){
		createHashInput(container, hashId+'[x]', F32, offset);
		createHashInput(container, hashId+'[y]', F32, offset+8);
		createHashInput(container, hashId+'[z]', F32, offset+16);
		createHashInput(container, hashId+'[t]', F32, offset+24);
		return 32;
	}else if(type===STRING){
		/* STRING 哈希条目共 0x20 字节，载荷仅 4 个 8 字节槽（末尾留 null），必须按 len=4 读写 */
		var inp=input(hashId, SavegameEditor._readString(offset+4, 4));
		inp.offset=offset+4;
		inp.maxLength=15;
		inp.addEventListener('change', setString);
		addEditorRow(container, hashId, inp);
		return 0x20;
	}else if(type===STRING64){
		var inp=input(hashId, SavegameEditor._readString64(offset+4));
		inp.offset=offset+4;
		inp.maxLength=64;
		inp.addEventListener('change', setString64);
		addEditorRow(container, hashId, inp);
		return 0x80;
	}else if(type===STRING256){
		var inp=input(hashId, SavegameEditor._readString256(offset+4));
		inp.offset=offset+4;
		inp.maxLength=256;
		inp.addEventListener('change', setString256);
		addEditorRow(container, hashId, inp);
		return 0x0200;
	}else if(type && type%2===0){ /* array */
		var elementType=type-1;
		var elementSize=8;
		if(elementType===VECTOR2F) elementSize=16;
		else if(elementType===VECTOR3F) elementSize=24;
		else if(elementType===VECTOR4F) elementSize=32;
		else if(elementType===STRING) elementSize=0x20;
		else if(elementType===STRING64) elementSize=0x80;
		else if(elementType===STRING256) elementSize=0x200;

		var hash=tempFile.readU32(offset);
		var i=0;
		var maxElements=Math.floor(tempFile.fileSize/elementSize);
		while(i<maxElements){
			var elementOffset=offset+i*elementSize;
			if(elementOffset+elementSize>tempFile.fileSize || tempFile.readU32(elementOffset)!==hash)
				break;
			createHashInput(container, hashId+'['+i+']', elementType, elementOffset);
			i++;
		}
		return i*elementSize;
	}else{
		addEditorRow(container, hashId+' (unknown)');
	}
}




function setBoolean(){
	SavegameEditor._writeBoolean(this.offset, this.checked, 0);
}
function setS32(){
	var val=parseInt(this.value,10);
	if(!isFinite(val))
		throw new Error('Invalid signed 32-bit integer value');
	SavegameEditor._writeValue(this.offset, val, 0);
}
function setF32(){
	var val=parseFloat(this.value);
	if(!isFinite(val))
		throw new Error('Invalid floating point value');
	SavegameEditor._writeFloat32(this.offset, val, 0);
}
function setString(){
	SavegameEditor._writeString(this.offset, this.value, 4);
}
function setString64(){
	SavegameEditor._writeString64(this.offset, this.value);
}
function setString256(){
	SavegameEditor._writeString256(this.offset, this.value);
}

var BOTWMasterEditor=(function(){
	var HASHES_PER_PAGE=100;
	var loaded=false;
	
	var HASHES=[];

	var parseHashFile=function(responseText){
		var lines=responseText.split('\n');

		for(var i=0; i<lines.length; i++){
			var data=lines[i].split(';');
			HASHES[parseInt(data[0])]=[
				parseInt(data[1]),
				data[2]
			];
		}

		document.getElementById('master-editor-loading').style.display='none';
		document.getElementById('master-editor-hidden').style.display='block';

		BOTWMasterEditor.refreshResults();
	};

	return{
		isLoaded:function(){
			return loaded;
		},
		loadHashes:function(){
			/* 本地以 file:// 打开时，浏览器会拦截 fetch/XHR 读取同目录的 .csv，
			   这时改用 <script> 加载打包好的哈希数据（zelda-botw.hashes.js） */
			var loadFromScript=function(){
				if(window.ZELDA_HASHES_CSV){
					parseHashFile(window.ZELDA_HASHES_CSV);
					return;
				}
				var script=document.createElement('script');
				script.src='./zelda-botw.hashes.js';
				script.onload=function(){
					if(window.ZELDA_HASHES_CSV)
						parseHashFile(window.ZELDA_HASHES_CSV);
					else
						MarcDialogs.alert(_('出错了：无法下载哈希文件'));
				};
				script.onerror=function(){
					MarcDialogs.alert(_('出错了：无法下载哈希文件'));
				};
				document.head.appendChild(script);
			};

			if(typeof window.fetch==='function'){
				fetch('./zelda-botw.hashes.csv')
					.then(function(res){
						if(!res.ok)
							throw new Error('http '+res.status);
						return res.text();
					})
					.then(function(responseText){
						parseHashFile(responseText);
					})
					.catch(loadFromScript);
			}else{
				loadFromScript();
			}
		},

		filterHashes:function(regexFilter){
			var findHashesIn;
			empty('table');
			this.filteredHashes=[];

			if(regexFilter){
				findHashesIn={};
				for(var hash in HASHES){
					var hashName=HASHES[hash][1];
					var zhName=window.MasterVarZh ? MasterVarZh.translate(hashName) : null;
					if(regexFilter.test(hashName) || (zhName && regexFilter.test(zhName))){
						findHashesIn[hash]=true;
					}
				}
			}else{
				findHashesIn=HASHES;
			}

			var previousHashValue=0;
			for(var i=0x0c; i+8<=tempFile.fileSize; i+=8){
				var hashValue=tempFile.readU32(i);

				if(hashValue===previousHashValue)
					continue;
				previousHashValue=hashValue;

				if(findHashesIn[hashValue]){
					this.filteredHashes.push({
						type:HASHES[hashValue][0],
						id:HASHES[hashValue][1],
						offset:i
					});
				}else if(regexFilter===-1){
					this.filteredHashes.push({
						id:'* '+this._toHexInt(hashValue)
					});
				}
			}
			this.filteredHashes.sort(function(a,b){
				if(a.id<b.id)return -1;
				if(a.id>b.id)return 1;
				return 0;
			});
			
			this.currentPage=0;
			this.nPages=parseInt(this.filteredHashes.length/HASHES_PER_PAGE);
			if(this.filteredHashes.length%HASHES_PER_PAGE!==0){
				this.nPages++;
			}

			empty('select-page');
			for(var i=0; i<this.nPages; i++){
				var option=document.createElement('option');
				option.textContent=String(i+1);
				document.getElementById('select-page').appendChild(option);
			}
			this.setPage(0);

			return this.filteredHashes;
		},

		setPage:function(newPage){
			if(newPage>=0 && newPage<this.nPages){
				document.getElementById('select-page').selectedIndex=newPage;
				this.currentPage=newPage;

				var filteredHashes=this.filteredHashes.slice(this.currentPage*HASHES_PER_PAGE, HASHES_PER_PAGE+this.currentPage*HASHES_PER_PAGE);
				empty('table');
				var container=document.createElement('tbody');
				for(var i=0; i<filteredHashes.length; i++){
					var hash=filteredHashes[i];

					if(hash.type){
						createHashInput(container, hash.id, hash.type, hash.offset)
					}else{
						addEditorRow(container, hash.id);
					}
				}
				get('table').appendChild(container);
			}			
		},
		prevPage:function(){this.setPage(this.currentPage-1);},
		nextPage:function(){this.setPage(this.currentPage+1);},
		
		refreshResults:function(){
			var filter=getValue('filters').trim();
			var customFilter=getValue('custom-filter').trim();
			var buildRegex=function(pattern, flags){
				try{
					return new RegExp(pattern, flags);
				}catch(e){
					/* 非法的正则表达式（如未闭合的括号）按普通文本转义后搜索，避免筛选事件抛错失效 */
					return new RegExp(String(pattern).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags);
				}
			};
			if(filter){
				this.filterHashes(buildRegex(filter));
			}else if(customFilter){
				this.filterHashes(buildRegex(customFilter, 'i'));
			}else{
				this.filterHashes(null);
			}
		}
	}
}());

/* 切换中/英文后，若列表已生成则重绘当前页，刷新中文释义行 */
document.addEventListener('botw-lang-changed', function(){
	if(window.BOTWMasterEditor && BOTWMasterEditor.filteredHashes && BOTWMasterEditor.nPages){
		BOTWMasterEditor.setPage(BOTWMasterEditor.currentPage || 0);
	}
});