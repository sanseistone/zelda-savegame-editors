/*
	The legend of Zelda: Tears of the Kingdom savegame editor - Autobuilder class (last update 2023-08-02)

	by Marc Robledo 2023
	thanks to SuperSpazzy's hash crack
*/
function AutoBuilder(_index, index, combinedActorInfo, cameraPos, cameraAt){
	this._index=_index;
	this.index=index;
	this.combinedActorInfo=combinedActorInfo;
	this.cameraPos=cameraPos;
	this.cameraAt=cameraAt;
}
AutoBuilder.prototype.export=function(){
	var file=new MarcFile(AutoBuilder.CAI_EDITOR_SIZE);
	file.fileName='my_autobuilder_'+(this.index+1)+'.cai';
	file.littleEndian=true;
	file.writeBytes(0, this.combinedActorInfo);
	file.writeF32(AutoBuilder.CAI_SIZE+0, this.cameraPos.x);
	file.writeF32(AutoBuilder.CAI_SIZE+4, this.cameraPos.y);
	file.writeF32(AutoBuilder.CAI_SIZE+8, this.cameraPos.z);
	file.writeF32(AutoBuilder.CAI_SIZE+12, this.cameraAt.x);
	file.writeF32(AutoBuilder.CAI_SIZE+16, this.cameraAt.y);
	file.writeF32(AutoBuilder.CAI_SIZE+20, this.cameraAt.z);

	return file;
}
AutoBuilder.prototype.save=function(){
	SavegameEditor.writeU32('AutoBuilder.Draft.Content.Index', this._index, this.index);
	SavegameEditor.writeBinary('AutoBuilder.Draft.Content.CombinedActorInfo', this._index, this.combinedActorInfo);
	SavegameEditor.writeVector3F('AutoBuilder.Draft.Content.CameraPos', this._index, this.cameraPos);
	SavegameEditor.writeVector3F('AutoBuilder.Draft.Content.CameraAt', this._index, this.cameraAt);
}

AutoBuilder.CAI_HEADER='CmbAct';
AutoBuilder.CAI_SIZE=6688;
AutoBuilder.CAI_DRAFT_SIZE=AutoBuilder.CAI_SIZE + 1152; //yiga schematic + schema stones internal files
AutoBuilder.CAI_EDITOR_SIZE=AutoBuilder.CAI_SIZE + 12 + 12; //cameraPos + cameraAt


AutoBuilder.readSingle=function(autobuilderIndex){
	var _index=AutoBuilder.getIndexByAutobuilderIndex(autobuilderIndex);
	if(_index===-1)
		return null;
	var index=SavegameEditor.readU32Array('AutoBuilder.Draft.Content.Index', _index);
	var combinedActorInfo=SavegameEditor.readBinaryArray('AutoBuilder.Draft.Content.CombinedActorInfo', _index);
	var cameraPos=SavegameEditor.readVector3FArray('AutoBuilder.Draft.Content.CameraPos', _index);
	var cameraAt=SavegameEditor.readVector3FArray('AutoBuilder.Draft.Content.CameraAt', _index);

	return new AutoBuilder(
		_index,
		index,
		combinedActorInfo,
		cameraPos,
		cameraAt
	);
}
AutoBuilder.fromFile=function(file){
	file.littleEndian=true;
	if((file.fileSize===AutoBuilder.CAI_SIZE || file.fileSize===AutoBuilder.CAI_DRAFT_SIZE || file.fileSize===AutoBuilder.CAI_EDITOR_SIZE) && file.readString(0, 6)===AutoBuilder.CAI_HEADER){
		var cameraPos={x:0,y:0,z:0};
		var cameraAt={x:0,y:0,z:0};
		var caiData=file.readBytes(0, AutoBuilder.CAI_SIZE);
		
		if(file.fileSize===AutoBuilder.CAI_EDITOR_SIZE){
			cameraPos={
				x:file.readF32(AutoBuilder.CAI_SIZE+0),
				y:file.readF32(AutoBuilder.CAI_SIZE+4),
				z:file.readF32(AutoBuilder.CAI_SIZE+8),
			}
			cameraAt={
				x:file.readF32(AutoBuilder.CAI_SIZE+12),
				y:file.readF32(AutoBuilder.CAI_SIZE+16),
				z:file.readF32(AutoBuilder.CAI_SIZE+20),
			}
		}

		return new AutoBuilder(
			null,
			null,
			caiData,
			cameraPos,
			cameraAt
		);
	}
	return null;
}
AutoBuilder.getIndexByAutobuilderIndex=function(autobuilderIndex){
	return SavegameEditor.readU32Array('AutoBuilder.Draft.Content.Index').indexOf(autobuilderIndex);
}
/* 30 个固定存储槽；空槽的 Index 为 -1（S32）。返回第一个可用于新建蓝图的存储槽，没有则 -1 */
AutoBuilder.findFreeSlot=function(){
	var indexes;
	try{
		indexes=SavegameEditor.readS32Array('AutoBuilder.Draft.Content.Index');
	}catch(e){
		return -1;
	}
	if(!indexes || !indexes.length)
		return -1;
	for(var s=0;s<indexes.length;s++){
		var logical=indexes[s];
		if(logical<0 || logical>=30)
			return s;
	}
	return -1;
}

/* 哈希表只保存 hash 和值，不保存类型；数组、向量、字符串、UInt64 的值才是指针，
   Bool/Int/UInt/Enum/Float 等标量直接内联在哈希表中。类型来源为
   zelda-totk.hashes.csv（运行前由 zelda-totk.hashes.js 提供）。
   类型表未加载时中止操作；未收录的后续版本/Mod hash 按标量保留，避免误改，
   不阻断自建/导入蓝图的删除。 */
AutoBuilder._pointerHashSet=null;
AutoBuilder._knownHashSet=null;
AutoBuilder._getPointerHashSet=function(){
	if(this._pointerHashSet)
		return this._pointerHashSet;
	if(typeof window==='undefined' || typeof window.ZELDA_HASHES_CSV!=='string')
		return null;

	var set={}, known={};
	/* MetaData.SaveTypeHash 标记项本身保存的是元数据区指针，CSV 中不包含它 */
	set[0xa3db7114]=true;
	known[0xa3db7114]=true;
	var lines=window.ZELDA_HASHES_CSV.split(/\r?\n/);
	for(var i=0;i<lines.length;i++){
		/* 哈希表中的部分 v1.4/扩展字段在 CSV 里以 "# hash;Type;名称" 注释保存，
		   它们仍是合法存档字段，类型信息必须一并纳入指针判断。 */
		var m=/^(?:#\s*)?([0-9a-fA-F]{8});([^;]+);/.exec(lines[i]);
		if(m){
			var hash=parseInt(m[1],16)>>>0;
			known[hash]=true;
			if(/Array|Vector|String|UInt64/.test(m[2]))
				set[hash]=true;
		}
	}
	this._pointerHashSet=set;
	this._knownHashSet=known;
	return set;
};
/* 收集需要随数据平移而修改的顶层指针。
   mode='insert'：dataPos 之后的数据右移 shift，丢弃末尾 shift 字节；
   mode='delete'：dataPos 开始的 shift 字节被移除，其后数据左移。 */
AutoBuilder._collectPointerPatches=function(dataPos,N,mode,shift){
	var pointerHashes=this._getPointerHashSet();
	if(!pointerHashes)
		return {ok:false,reason:'no-hash-types'};
	var tableEnd=Variable.findHashTableEnd();
	if(!tableEnd)
		return {ok:false,reason:'no-hash-table-end'};

	var patches=[];
	var ignoredUnknown=0;
	for(var ti=0x28; ti<tableEnd; ti+=8){
		var hash=tempFile.readU32(ti)>>>0;
		var v=tempFile.readU32(ti+4)>>>0;
		if(!pointerHashes[hash]){
			/* 标量值即使碰巧落在地址区间也不能修改。未知 hash 不属于类型表收录的
			   指针字段，保持原值（可能是后续版本/Mod 的计数器碰巧等于文件偏移）。 */
			if(!this._knownHashSet[hash] && v>=dataPos && v<N && (v&3)===0)
				ignoredUnknown++;
			continue;
		}
		if(v<dataPos || v>=N)
			continue;
		if((v&3)!==0)
			return {ok:false,reason:'pointer-not-aligned',hash:hash};

		if(mode==='insert'){
			if(v>=N-shift)
				return {ok:false,reason:'pointer-in-dropped-tail',hash:hash};
			patches.push({pos:ti+4,old:v,delta:shift});
		}else{
			if(v<dataPos+shift)
				return {ok:false,reason:'pointer-in-deleted-window',hash:hash};
			patches.push({pos:ti+4,old:v,delta:-shift});
		}
	}
	return {ok:true,patches:patches,ignoredUnknown:ignoredUnknown};
};

/* 在空存储槽新建蓝图（危险操作，必须做整段插入）。
   CombinedActorInfo 的序列化是 u32 count + 每条 (u32 len, bytes)；
   空槽 len=0、不占数据空间。旧代码直接在 len=0 处原地 write 6688 字节，
   会覆盖后续所有条目的长度前缀，游戏解析长度链时拿到 ~1GB 的假长度，
   表现为存档损坏、游戏无法读档。正确做法：在该槽长度前缀之后插入
   CAI_SIZE 字节、平移其后全部数据，并修补哈希表中所有越过插入点的
   绝对偏移指针（与游戏自身序列化新蓝图时的行为一致）。
   文件总大小保持不变（消耗尾部零填充）。
   成功返回 {ok:true,...}；任何前置条件不满足都返回 {ok:false,reason}，
   且保证不改动 tempFile。 */
AutoBuilder.insertIntoEmptySlot=function(storageSlot, caiBytes){
	var fail=function(reason){ return {ok:false,reason:reason}; };
	try{
		if(typeof tempFile==='undefined' || !tempFile || !tempFile._u8array)
			return fail('no-save');
		var u8=tempFile._u8array;
		var N=u8.length;
		var INS=AutoBuilder.CAI_SIZE;
		if(!caiBytes || caiBytes.length!==INS)
			return fail('bad-cai-size');

		var co=SavegameEditor.Offsets['AutoBuilder.Draft.Content.CombinedActorInfo'];
		if(!co) return fail('no-offset');
		var count=tempFile.readU32(co);
		if(count>0x10000) return fail('bad-count');
		var p=co+4, target=null;
		for(var i=0;i<count;i++){
			var lenPos=p;
			if(lenPos+4>N) return fail('bad-length-chain');
			var len=tempFile.readU32(lenPos);
			if(len>N-lenPos-4) return fail('bad-length-chain');
			if(i===storageSlot){
				target={lenPos:lenPos,dataPos:lenPos+4,len:len};
				break;
			}
			p=lenPos+4+len;
		}
		if(!target) return fail('slot-out-of-range');
		if(target.len!==0) return fail('slot-not-empty');

		var dataPos=target.dataPos;
		/* 定长插入会丢弃文件末尾最后 INS 字节，它们必须是零填充 */
		for(var z=N-INS;z<N;z++){
			if(u8[z]!==0) return fail('no-tail-slack');
		}

		/* 只平移类型表确认过的指针；标量不得因数值碰巧落在地址区间而被修改 */
		var scan=AutoBuilder._collectPointerPatches(dataPos,N,'insert',INS);
		if(!scan.ok)
			return fail(scan.reason);
		var patches=scan.patches;

		/* 构建新缓冲（等长）：前缀 + 新 CAI + 平移后的旧尾部（去掉末尾 INS 零字节） */
		var neu=new Uint8Array(N);
		neu.set(u8.subarray(0,dataPos),0);
		neu.set(caiBytes,dataPos);
		neu.set(u8.subarray(dataPos,N-INS),dataPos+INS);
		var dv=new DataView(neu.buffer);
		dv.setUint32(target.lenPos,INS,true);
		for(var k=0;k<patches.length;k++)
			dv.setUint32(patches[k].pos,patches[k].old+patches[k].delta,true);

		/* 一次性切换缓冲；此后所有读取都基于新布局 */
		tempFile._u8array=neu;
		tempFile._dataView=dv;
		if(typeof Variable!=='undefined' && Variable.resetCache)
			Variable.resetCache();
		return {ok:true,dataPos:dataPos,patched:patches.length};
	}catch(e){
		console.error('insertIntoEmptySlot error',e);
		return {ok:false,reason:'exception',error:String(e && e.message || e)};
	}
};

/* 删除已填充的蓝图存储槽（insertIntoEmptySlot 的逆操作）。
   把该条目 (u32 len, len bytes) 中的数据段整体移除：目标槽 len 前缀置 0，
   其后所有字节左移 len，文件末尾补 len 个零字节（总长度不变），
   并把哈希表中所有越过删除窗口的绝对偏移指针 -len。
   绝不能只把 len 改成 0 而保留数据——解析器会从 dataPos 读下一个条目的
   长度前缀（正好落在旧 CAI 数据上），长度链立刻断裂。
   成功返回 {ok:true,compacted:...}；前置条件不满足返回 {ok:false,reason}，
   且保证不改动 tempFile。 */
AutoBuilder.deleteStorageSlot=function(storageSlot){
	var fail=function(reason){ return {ok:false,reason:reason}; };
	try{
		if(typeof tempFile==='undefined' || !tempFile || !tempFile._u8array)
			return fail('no-save');
		var u8=tempFile._u8array;
		var N=u8.length;

		var co=SavegameEditor.Offsets['AutoBuilder.Draft.Content.CombinedActorInfo'];
		if(!co) return fail('no-offset');
		var count=tempFile.readU32(co);
		if(count>0x10000) return fail('bad-count');
		var p=co+4, target=null;
		for(var i=0;i<count;i++){
			var lenPos=p;
			if(lenPos+4>N) return fail('bad-length-chain');
			var len=tempFile.readU32(lenPos);
			if(len>N-lenPos-4) return fail('bad-length-chain');
			if(i===storageSlot){
				target={lenPos:lenPos,dataPos:lenPos+4,len:len};
				break;
			}
			p=lenPos+4+len;
		}
		if(!target) return fail('slot-out-of-range');

		/* 本来就是空槽：无需压缩数据，只把长度前缀确保为 0 */
		if(target.len===0){
			return {ok:true,compacted:false,storageSlot:storageSlot};
		}
		var len=target.len;
		var dataPos=target.dataPos;

		/* 只平移类型表确认过的指针，并拒绝指向被删窗口或未知类型的疑似指针 */
		var scan=AutoBuilder._collectPointerPatches(dataPos,N,'delete',len);
		if(!scan.ok)
			return fail(scan.reason);
		var patches=scan.patches;

		/* 等长新缓冲：前缀 + 左移后的旧尾部，末尾留 len 个零字节 */
		var neu=new Uint8Array(N);
		neu.set(u8.subarray(0,dataPos),0);
		neu.set(u8.subarray(dataPos+len,N),dataPos);
		var dv=new DataView(neu.buffer);
		dv.setUint32(target.lenPos,0,true);
		for(var k=0;k<patches.length;k++)
			dv.setUint32(patches[k].pos,patches[k].old+patches[k].delta,true);

		tempFile._u8array=neu;
		tempFile._dataView=dv;
		if(typeof Variable!=='undefined' && Variable.resetCache)
			Variable.resetCache();
		return {ok:true,compacted:true,dataPos:dataPos,removed:len,patched:patches.length};
	}catch(e){
		console.error('deleteStorageSlot error',e);
		return {ok:false,reason:'exception',error:String(e && e.message || e)};
	}
};

/* CAI 结构（参考 combined-actor-info 解析）：
   0x00 'CmbAct'，0x09=entryCount(真实部件数，最多21)，0x0A=bondCount；
   0x0C 起每条记录固定 280 字节：3×48 矩阵 + f32 + u32 + name[64] + subName[64]。
   注意固定表里 entryCount 之后的槽位可能残留上一个蓝图的旧名字，
   所以绝不能全文件正则，必须只解析前 entryCount 条。 */
AutoBuilder.CAI_ENTRY_SIZE=280;
AutoBuilder.CAI_NAME_OFFSET=0x0c + 152; /* 相对块首：12(头)+144(矩阵)+4+4 */
AutoBuilder.describeCai=function(bytes){
	if(!bytes || bytes.length<12)
		return null;
	var magic='';
	for(var mi=0;mi<6;mi++)
		magic+=String.fromCharCode(bytes[mi] & 0xff);
	if(magic!=='CmbAct')
		return {total:0, named:0, distinct:0, entries:[]};
	var entryCount=bytes[0x09] || 0;
	var counts={}, order=[];
	for(var k=0;k<entryCount && k<21;k++){
		var p=AutoBuilder.CAI_NAME_OFFSET + k*AutoBuilder.CAI_ENTRY_SIZE;
		if(p>=bytes.length)
			break;
		var end=p;
		while(end<bytes.length && bytes[end]!==0)
			end++;
		var name='';
		for(var q=p;q<end;q++)
			name+=String.fromCharCode(bytes[q] & 0xff);
		if(name){
			if(!counts[name]){ counts[name]=0; order.push(name); }
			counts[name]++;
		}
	}
	var entries=order.map(function(id){ return {id:id, count:counts[id]}; });
	/* 数量多的排前面，同数量保持首次出现顺序 */
	entries.sort(function(a,b){ return b.count-a.count; });
	return {total:entryCount, named:order.reduce(function(n,id){ return n+counts[id]; },0), distinct:entries.length, entries:entries};
};

/* 常见建筑材料/构件的简中译名（左纳乌装置优先走语言包的 _Capsule_ 词条） */
AutoBuilder.PART_ZH={
	'WoodRectangle':'木板','WoodRectangle_A':'木板',
	'WoodStick':'木棍','WoodStick_A':'木棍',
	'WoodBlock':'木块','WoodBoard':'木板','WoodLog':'原木',
	'WoodBeam':'木梁','WoodPillar':'木柱',
	'WhiteWoodRectangle':'白木板','WhiteWoodRectangle_A':'白木板',
	'WhiteWoodStick':'白木棍','WhiteWoodStick_A':'白木棍',
	'WoodSquare':'方木','WoodSquare_A':'方木',
	'MetalRectangle':'金属板','MetalRectangle_A':'金属板',
	'StoneSquare':'石方块','StoneSquare_A':'石方块','StoneSquare_B':'石方块',
	'Assassin_Chassis3w':'依盖队三轮底盘',
	'SwitchWheel':'车轮','SwitchWheel_B':'车轮',
	'ZonauContainer':'左纳乌容器','ZonauContainer_A':'左纳乌容器'
};

AutoBuilder._isZh=function(){
	try{
		var sel=document.getElementById('select-language');
		var v=sel? sel.value : (SavegameEditor.Settings && SavegameEditor.Settings.lang);
		return !v || String(v).toLowerCase().indexOf('zh')===0;
	}catch(e){ return true; }
};

AutoBuilder.actorLabel=function(id){
	var translate=function(key){ return (typeof _==='function')? _(key) : key; };
	/* 收集可能的词典键：原名 / Obj↔SpObj 互换 / _Capsule_ 形态 */
	var candidates=[id];
	if(/^Obj_/.test(id))
		candidates.push('Sp'+id);
	var capsule=id.replace(/^((?:SpObj|AsbObj|Obj)_[A-Za-z0-9]+?)_([AB])_(\d+)$/, '$1_Capsule_$2_$3');
	if(capsule!==id)
		candidates.push(capsule);
	if(/^Obj_/.test(capsule))
		candidates.push('Sp'+capsule);
	if(/_[A-Za-z0-9]+$/.test(id) && !/_\d+$/.test(id))
		candidates.push(id+'_Capsule_A_01');
	for(var ci=0;ci<candidates.length;ci++){
		var t=translate(candidates[ci]);
		if(t!==candidates[ci])
			return t;
	}
	/* 本地材料/构件表仅中文界面启用 */
	if(AutoBuilder._isZh()){
		if(AutoBuilder.PART_ZH[id])
			return AutoBuilder.PART_ZH[id];
		var base=id
			.replace(/^(?:AsbObj|SpObj|Obj)_/, '')
			.replace(/_Capsule/g, '')
			.replace(/_(?:LL|[ABM])_\d+$/, '');
		if(AutoBuilder.PART_ZH[base])
			return AutoBuilder.PART_ZH[base];
	}
	/* 兜底：WindGenerator -> Wind Generator */
	var fallback=id
		.replace(/^(?:AsbObj|SpObj|Obj)_/, '')
		.replace(/_Capsule/g, '')
		.replace(/_(?:LL|[ABM])_\d+$/, '');
	return fallback.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/_/g, ' ');
};

AutoBuilder._t=function(key, fallback){
	if(typeof _!=='function')
		return fallback;
	var v=_(key);
	return (v===key || v==null || v==='')? fallback : v;
};

/* 只按需读取目标存储槽的 CombinedActorInfo 并解析摘要：
   不读取 Index/CameraPos/CameraAt 等无关数组，也不为每个槽位重复遍历整段二进制数组 */
AutoBuilder.describeStorageSlot=function(storageIndex){
	if(typeof storageIndex!=='number' || storageIndex<0 || isNaN(storageIndex))
		return null;
	try{
		var offset=SavegameEditor.Offsets && SavegameEditor.Offsets['AutoBuilder.Draft.Content.CombinedActorInfo'];
		if(typeof offset!=='number')
			return null;
		var entryCount=tempFile.readU32(offset);
		offset+=4;
		for(var i=0; i<entryCount; i++){
			var len=tempFile.readU32(offset);
			offset+=4;
			if(i===storageIndex)
				return AutoBuilder.describeCai(tempFile.readBytes(offset, len));
			offset+=len;
		}
	}catch(e){}
	return null;
};
/* 某逻辑编号(0-based)的摘要；不存在返回 null */
AutoBuilder.describeLogical=function(logicalIndex){
	var storageIndex=AutoBuilder.getIndexByAutobuilderIndex(logicalIndex);
	if(storageIndex===-1)
		return null;
	return AutoBuilder.describeStorageSlot(storageIndex);
};

/* 重建 30 个下拉选项文本：编号 + 收藏星 + 部件摘要 / 空槽标记 */
AutoBuilder.refreshOptionLabels=function(justDeletedLogical){
	var sel=document.getElementById('select-autobuilder-index');
	if(!sel || !SavegameEditor.Offsets)
		return;
	var favs=null, indexes=null;
	try{
		favs=new Variable('AutoBuilder.Draft.Content.IsFavorite','BoolArray').value;
		indexes=SavegameEditor.readU32Array('AutoBuilder.Draft.Content.Index');
	}catch(e){ return; }
	var emptyText=AutoBuilder._t('Empty slot','empty');
	var partsUnit=AutoBuilder._t('parts unit','parts');
	var etcText=AutoBuilder._t('etc','etc');
	var deletedText=AutoBuilder._t('Deleted, not saved yet','deleted, not saved yet');
	Array.prototype.forEach.call(sel.options, function(opt, i){
		var num=(i<9?'0':'')+(i+1);
		var storage=indexes.indexOf(i);
		var text=num;
		if(storage!==-1 && favs && favs[storage])
			text+=' ★';
		var desc=storage!==-1? AutoBuilder.describeStorageSlot(storage) : null;
		if(desc && desc.total>0){
			var top=desc.entries.slice(0,2).map(function(e){
				return AutoBuilder.actorLabel(e.id)+'×'+e.count;
			}).join(' ');
			text+=' · '+desc.total+' '+partsUnit+' '+top+(desc.distinct>2?' '+etcText:'');
			opt.title=num+' ★'.replace(' ★','')+' · '+desc.total+' '+partsUnit+'\n'+desc.entries.map(function(e){
				return AutoBuilder.actorLabel(e.id)+' ×'+e.count+' ('+e.id+')';
			}).join('\n');
		}else{
				text+=' · '+emptyText;
				if(justDeletedLogical===i){
					text+=' · '+deletedText;
					opt.title=deletedText;
				}else{
					opt.title='';
				}
		}
		opt.textContent=text;
	});
		AutoBuilder.updateSelectedSummary(justDeletedLogical);
};

/* 下拉下方的完整部件清单 */
AutoBuilder.updateSelectedSummary=function(justDeletedLogical){
	var box=document.getElementById('autobuilder-summary');
	if(!box)
		return;
	var sel=document.getElementById('select-autobuilder-index');
	if(!sel)
		return;
	var i=parseInt(sel.value);
	var num=(i<9?'0':'')+(i+1);
	var storage=-1;
	try{
		storage=SavegameEditor.readU32Array('AutoBuilder.Draft.Content.Index').indexOf(i);
	}catch(e){}
	var desc=(storage!==-1)? AutoBuilder.describeStorageSlot(storage) : null;
	box.textContent='';
	if(!desc || desc.total===0){
		box.textContent='# '+num+' · '+AutoBuilder._t('Empty slot','empty');
		if(justDeletedLogical===i)
			box.textContent+=' · '+AutoBuilder._t('Deleted, not saved yet','deleted, not saved yet');
		return;
	}
	var partsUnit=AutoBuilder._t('parts unit','parts');
	var spanTotal=document.createElement('span');
	spanTotal.textContent='# '+num+' · '+desc.total+' '+partsUnit+'：';
	box.appendChild(spanTotal);
	desc.entries.forEach(function(e, idx){
		if(idx>0)
			box.appendChild(document.createTextNode('、'));
		var span=document.createElement('span');
		span.textContent=AutoBuilder.actorLabel(e.id)+' ×'+e.count;
		span.title=e.id;
		box.appendChild(span);
	});
};

document.addEventListener('locale-applied', function(){
	try{ AutoBuilder.refreshOptionLabels(); }catch(e){}
});
