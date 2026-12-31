/*
	The legend of Zelda: Tears of the Kingdom Savegame Editor i18n v20230605

	by Marc Robledo 2023
	translated item names compiled by tingod
*/

var Locale=(function(ui){
	const VALID_LOCALES=['en','fr','fr_alt','de','it','es','es_alt','nl','ru','ja','ko','zh','zh_alt'];
	var _currentLocale=null;
	var _currentLocaleAlt=null;
	var _cachedLocales={};

	var _troubleshootingLinkUrl=null;
	/* 翻译文本拼入 HTML 前统一转义，避免词条里的 & < > 被当作标记解析 */
	var _escapeHtml=function(value){
		return String(value==null? '' : value).replace(/[&<>"']/g, function(c){
			return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];
		});
	};
	/* 启动界面（标题、提示、语言选择、拖放区）的静态文案 */
	var _applyStartup=function(){
		/* 浏览器标签页标题随语言切换。注意 <title> 里的 &ndash; 被解码为真实 – 字符，
		   词条键必须使用真实 en-dash（U+2013），否则匹配不上 */
		if(document.title)
			document.title=Locale._('Savegame Editor – The legend of Zelda: Tears of the Kingdom');

		var h1=document.querySelector('#header-top h1');
		if(h1)
			h1.textContent=Locale._('Savegame Editor for The legend of Zelda: TOTK');

		var label=document.querySelector('#container-language label[for="select-language"]');
		if(label)
			label.textContent=Locale._('Select your language');

		var alert=document.getElementById('alert-troubleshooting');
		if(alert){
			if(!_troubleshootingLinkUrl){
				var link=alert.querySelector('a');
				_troubleshootingLinkUrl=link? link.href : 'https://github.com/marcrobledo/savegame-editors/wiki/TOTK-known-issues-&-FAQ';
			}
			alert.innerHTML='<p><strong>'+_escapeHtml(Locale._('Troubleshooting'))+'</strong>: '+_escapeHtml(Locale._('Please read the'))+' <a href="'+_escapeHtml(_troubleshootingLinkUrl)+'" target="_blank">'+_escapeHtml(Locale._('list of known issues'))+'</a>'+_escapeHtml(Locale._(' if you are having problems when loading/saving your edited savegame.'))+'</p>'
				+'<p class="alert-danger"><strong>'+_escapeHtml(Locale._('Always remember to make backups of your savegames before editing. Use this savegame editor at your own risk. By using it, you are responsible of any data lost.'))+'</strong></p>';
		}

		var dragMessage=document.getElementById('dragzone-message');
		if(dragMessage && typeof getSavegameAllNames==='function'){
			dragMessage.textContent='';
			var browseButton=document.createElement('button');
			browseButton.className='close';
			browseButton.addEventListener('click', function(){
				var fileInput=document.getElementById('file-load');
				if(fileInput)
					fileInput.click();
			}, false);
			var diskIcon=document.createElement('i');
			diskIcon.className='icon disk';
			browseButton.appendChild(diskIcon);
			browseButton.appendChild(document.createTextNode(' '+Locale._('Browse')+' '+getSavegameAllNames().replace(/ or /g, ' '+Locale._('or')+' ')));
			dragMessage.appendChild(browseButton);
			dragMessage.appendChild(document.createTextNode(' '+Locale._('or drop it here')));
		}

		var demoMessage=document.getElementById('demo');
		if(demoMessage){
			demoMessage.textContent='';
			demoMessage.appendChild(document.createTextNode(Locale._('Do you want to try it out?')+' '));
			var demoUnderline=document.createElement('u');
			demoUnderline.textContent=Locale._('Try an example savegame');
			demoMessage.appendChild(demoUnderline);
		}
	};

	var _setSelectLanguageStatus=function(status){
		if(document.getElementById('select-language'))
			document.getElementById('select-language').disabled=!status;	
	};
	/* 首页"最大心心 / 最大精力"下拉选项：中文模式下翻译显示文案，
	   英文及其他语言恢复 HTML 原始英文文案；option.value 保持不变 */
	var _applyStatSelectOptions=function(langCode){
		var isZh=/^zh/.test(langCode||'');
		var hearts=document.getElementById('select-max-hearts');
		if(hearts){
			Array.prototype.forEach.call(hearts.options, function(opt){
				if(!opt._originalLabel)
					opt._originalLabel=opt.textContent;
				var n=parseInt(opt.value, 10)/4;
				opt.textContent=isZh ? (n+' 颗心') : opt._originalLabel;
			});
		}
		var stamina=document.getElementById('select-max-stamina');
		if(stamina){
			Array.prototype.forEach.call(stamina.options, function(opt){
				if(!opt._originalLabel)
					opt._originalLabel=opt.textContent;
				if(!isZh){
					opt.textContent=opt._originalLabel;
					return;
				}
				var m=opt._originalLabel.match(/^(\d+) wheel(s?)(?:\+(\d\/5))?$/);
				if(m){
					opt.textContent=m[1]+' 圈'+(m[3]? ' + '+m[3] : '');
				}else if(/^\*Infinite/.test(opt._originalLabel)){
					opt.textContent='*'+Locale._('Infinite');
				}else{
					opt.textContent=Locale._(opt._originalLabel);
				}
			});
		}
	};
	var _setLocale=function(langCode){
		_currentLocale=_cachedLocales[langCode];
		if(/_alt$/.test(langCode)){
			_currentLocaleAlt=_cachedLocales[langCode.replace('_alt','')];
		}else{
			_currentLocaleAlt=null;
		}

		document.querySelectorAll('*[data-translate-title]')
			.forEach(function(elem){
				elem.setAttribute('title','');
				elem.setAttribute('data-tooltip', Locale._(elem.getAttribute('data-translate-title')));
			});
		
		document.querySelectorAll('*[data-translate]')
			.forEach(function(elem){
				elem.textContent=Locale._(elem.getAttribute('data-translate'));
			});

		_applyStartup();
		_applyStatSelectOptions(langCode);

		/* 通知动态生成、不走 data-translate 扫描的控件（如批量下拉选项）重建文案 */
		try{
			document.dispatchEvent(new CustomEvent('locale-applied', {detail:{lang:langCode}}));
		}catch(e){}
	}

	/* 公共库在页面 load 时才生成拖放区与示例存档按钮，载入完成后再应用一次启动页文案 */
	window.addEventListener('load', _applyStartup, false);

	return{
		_:function(str){
			if(_currentLocale && _currentLocale[str])
				return _currentLocale[str];
			else if(_currentLocaleAlt && _currentLocaleAlt[str])
				return _currentLocaleAlt[str];
			return str;
		},
		set:function(langCode){
			if(_cachedLocales[langCode]){
				_setLocale(langCode);
			}else if(VALID_LOCALES.indexOf(langCode)!==-1){
				var langCodeAll=langCode.replace('_alt','');

				ui.toast('Loading '+langCodeAll.toUpperCase()+' translation...', 'locale');
				_setSelectLanguageStatus(false);

				var script=document.createElement('script');
				script.type='text/javascript';
				script.onload=function(){
					ui.toast(false, 'locale');
					_setSelectLanguageStatus(true);
					_setLocale(langCode);
				}
				script.onerror=function(){
					ui.toast('Unexpected error: can\'t download locale file', 'locale');
					_setSelectLanguageStatus(true);
				}
				script.src='./locale/zelda-totk.locale.'+langCodeAll+'.js?v=2026123104';
				document.head.appendChild(script);
			}
		},
		add:function(langCode, strings){
			_cachedLocales[langCode]=strings;
		}
	}
}(UI));


function _(str){
	return Locale._(str);
}
