'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const ROOT = path.resolve(__dirname, '..', 'savegame-editors');

function makeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(),
    style: {}, className: '', children: [], listeners: {}, dataset: {},
    classList: { add() {}, remove() {}, toggle() {}, contains() { return false; } },
    value: '', checked: false, id: '', title: '', src: '',
    parentElement: null,
    appendChild(c) { this.children.push(c); c.parentElement = this; return c; },
    insertBefore(c, ref) {
      const i = this.children.indexOf(ref);
      if (i < 0) this.children.push(c); else this.children.splice(i, 0, c);
      c.parentElement = this; return c;
    },
    removeChild(c) { this.children = this.children.filter(x => x !== c); c.parentElement = null; return c; },
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
    dispatch(t, evt) { (this.listeners[t] || []).forEach(f => f.call(this, evt || { target: this })); },
    querySelectorAll() { return []; },
    querySelector() { return null; },
    focus() {}, click() {}, scrollIntoView() {},
    get firstChild() { return this.children[0] || null; },
    get lastChild() { return this.children[this.children.length - 1] || null; },
    set innerHTML(v) { this._innerHTML = String(v); },
    get innerHTML() { return this._innerHTML || ''; },
    set textContent(v) { this._textContent = String(v); },
    get textContent() { return this._textContent || ''; }
  };
  return el;
}

function createSandbox() {
  const elements = {};
  const documentStub = {
    createElement: makeEl,
    createElementNS: () => makeEl('a'),
    getElementById: id => elements[id] || null,
    register: (id, tag) => {
      const el = makeEl(tag || 'div');
      el.id = id;
      elements[id] = el;
      return el;
    },
    body: makeEl('body'), head: makeEl('head'),
    addEventListener() {},
    querySelectorAll() { return []; },
    querySelector() { return null; }
  };
  class FakeFileReader {
    constructor() { this.listeners = {}; this.result = null; this.error = null; }
    addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); }
    readAsArrayBuffer(file) { this.result = file._buffer; this._emit('load'); }
    readAsText(file) { this.result = file._text; this._emit('load'); }
    _emit(t) { (this.listeners[t] || []).forEach(f => f.call(this, { target: this })); }
  }
  const revoked = [];
  const sandbox = {
    console: { log() {}, warn() {}, error() {} },
    addEventListener() {},
    history: { pushState() {}, replaceState() {}, go() {} },
    document: documentStub,
    location: { protocol: 'file:' },
    navigator: { userAgent: 'node' },
    localStorage: { getItem() { return null; }, setItem() {} },
    FileReader: FakeFileReader,
    Blob: function (parts) { this.parts = parts; },
    Image: function () {
      this.listeners = {};
      this.addEventListener = function (t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); };
      this.dispatch = function (t) { (this.listeners[t] || []).forEach(f => f.call(this, { target: this })); };
    },
    MouseEvent: function () {},
    TextEncoder, TextDecoder, Uint8Array, DataView, ArrayBuffer,
    setTimeout, clearTimeout, requestAnimationFrame: fn => fn(),
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL: url => revoked.push(url) },
    webkitURL: null,
    _revokedUrls: revoked,
    _elements: elements,
    _makeEl: makeEl,
    _FakeFileReader: FakeFileReader
  };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'savegame-editor.js'), 'utf8'), sandbox, { filename: 'savegame-editor.js' });
  sandbox._realSetValue = sandbox.setValue;
  sandbox.setValue = function () {};
  sandbox._ = text => text;
  sandbox.MarcDialogs = { alert(m) { sandbox._alert = m; }, confirm() {}, open() {}, close() {} };
  return sandbox;
}

function loadBuffer(relPath) {
  const b = fs.readFileSync(path.join(ROOT, relPath));
  const ab = b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
  const file = new sandboxlessMarcFile(ab.byteLength);
  return { ab, b, file };
}

let sandboxlessMarcFile;
function makeMarcFile(ab, littleEndian) {
  const f = new sandboxlessMarcFile(ab.byteLength);
  f._u8array = new Uint8Array(ab);
  f._dataView = new DataView(ab);
  f.littleEndian = !!littleEndian;
  return f;
}

function loadBOTW(sandbox) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.data.js'), 'utf8'), sandbox, { filename: 'zelda-botw.data.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.js'), 'utf8'), sandbox, { filename: 'zelda-botw.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.master.js'), 'utf8'), sandbox, { filename: 'zelda-botw.master.js' });
  sandbox.MarcDialogs = { alert(m) { sandbox._alert = m; }, confirm() {}, open() {}, close() {} };
  const { ab } = loadBuffer('zelda-botw/game_data.sav');
  /* 示例存档可能是 Wii U（大端）或 Switch（小端）版本，按哈希命中情况自动选择字节序 */
  sandbox.tempFile = makeMarcFile(ab, false);
  try {
    sandbox.SavegameEditor._getOffsets();
  } catch (e) {
    sandbox.tempFile = makeMarcFile(ab, true);
    sandbox.SavegameEditor._getOffsets();
  }
  return ab;
}

function loadTOTK(sandbox) {
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.hashes.js'), 'utf8'), sandbox, { filename: 'zelda-totk.hashes.js' });
  sandbox.murmurHash3 = { x86: { hash32: s => { let h = 0; for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h >>> 0; } } };
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.variables.js'), 'utf8'), sandbox, { filename: 'zelda-totk.variables.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8'), sandbox, { filename: 'zelda-totk.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.master.js'), 'utf8'), sandbox, { filename: 'zelda-totk.master.js' });
  sandbox.MarcDialogs = { alert(m) { sandbox._alert = m; }, confirm() {}, open() {}, close() {} };
  const { ab } = loadBuffer('zelda-totk/progress.sav');
  sandbox.tempFile = makeMarcFile(ab, true);
  sandbox.SavegameEditor.checkValidSavegame();
  return ab;
}

test('MarcFile 读写边界断言与数值解析', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  const f = makeMarcFile(new ArrayBuffer(16), false);
  f.writeU32(12, 0x11223344);
  assert.equal(f.readU32(12), 0x11223344);
  for (const [name, args] of [
    ['readU32', [13]], ['readU8', [16]], ['writeU32', [13, 1]], ['writeF32', [16, 1]],
    ['readU32', [undefined]], ['readU32', [NaN]], ['readU32', [-4]],
    ['writeF32', [0, NaN]], ['writeU32', [0, Infinity]],
    ['readBytes', [8, 9]], ['writeBytes', [14, [1, 2, 3]]],
    ['readString', [10, 10]], ['writeString', [14, 'abc', 4]],
    ['readU16String', [14, 2]], ['writeU16String', [14, 2, 'ab']]
  ]) {
    assert.throws(() => f[name](...args), /MarcFile:/, `${name}(${args})`);
  }
  function check(id, raw, min, max, expected) {
    const el = s._makeEl('input');
    el.id = id; el.value = raw; el.minValue = min; el.maxValue = max;
    s.fixNumericFieldValue(el);
    assert.equal(el.value, expected, `${id}: ${raw}`);
  }
  check('float-v', '-3.5', -2147483648, 2147483647, -3.5);
  check('float-v', '1-2.3.4', -2147483648, 2147483647, -2147483648);
  check('number-v', '-42', -2147483648, 2147483647, -42);
  check('number-v', '12.9', 0, 100, 0);

  // 下拉框/输入框的数值字符串必须兼容（旧版 DataView 写入会隐式转换）
  f.writeU32(12, '123');
  assert.equal(f.readU32(12), 123);
  f.writeF32(0, '1.5');
  assert.equal(f.readF32(0), 1.5);
  assert.throws(() => f.writeU32(12, 'not-a-number'), /MarcFile:/);
});

test('文件读取异常回调与异步加载竞态令牌', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  const readers = [];
  // 替换 FileReader 为可延迟触发的桩
  function DeferredReader() { this.listeners = {}; readers.push(this); }
  DeferredReader.prototype.addEventListener = function (t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); };
  DeferredReader.prototype.readAsArrayBuffer = function () {};
  DeferredReader.prototype._emit = function (t) { (this.listeners[t] || []).forEach(f => f.call(this, { target: this })); };
  s.FileReader = DeferredReader;
  s.window.FileReader = DeferredReader;
  s.SavegameEditor = {};
  s._alert = null;

  const f1 = { name: 'first.sav', size: 16, _buffer: new ArrayBuffer(16) };
  const f2 = { name: 'second.sav', size: 16, _buffer: new ArrayBuffer(16) };
  s._beginFileLoad(f1);
  s._beginFileLoad(f2);
  assert.equal(readers.length, 2);

  // 旧请求先失败，不得覆盖新请求的加载令牌
  readers[0].error = new Error('read failed');
  readers[0]._emit('error');
  assert.equal(s._alert, null);

  // 新请求失败时明确提示
  readers[1].error = new Error('read failed');
  readers[1]._emit('error');
  assert.equal(s._alert, 'Invalid savegame file');

  assert.equal(s.loadSavegameFromInput({ files: [] }), undefined);
});

test('BOTW 哈希索引、XSS 防护、Korok 保护与马匹类型写入', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  const ab = loadBOTW(s);
  const ed = s.SavegameEditor;

  // 索引与暴力扫描一致（同一哈希取首次出现位置）
  const firstSeen = new Map();
  for (let i = 0x0c; i + 8 <= ab.byteLength; i += 8) {
    const h = s.tempFile.readU32(i);
    if (!firstSeen.has(h)) firstSeen.set(h, i);
  }
  for (const [h, off] of Array.from(firstSeen.entries()).slice(0, 200)) {
    assert.equal(ed._searchHash(h), off, `hash ${h.toString(16)}`);
  }
  const t0 = Date.now();
  for (let k = 0; k < 900; k++) ed._searchHash(0x64622a86);
  assert.ok(Date.now() - t0 < 300, '900 次哈希查找应借助索引在 300ms 内完成');
  assert.equal(ed._searchHash(0xdeadbeef), false);

  // 未知物品名只作为纯文本写入，不生成 HTML
  const el = s._makeEl('span');
  ed._setItemNameText(el, '<img src=x onerror=alert(1)>');
  assert.equal(el._textContent, '<img src=x onerror=alert(1)>');
  assert.equal(el._innerHTML, undefined);
  assert.equal(el.style.color, 'red');
  assert.equal(ed._getItemTranslation('<b>bad</b>'), '<b>bad</b>');

  // STRING 写回不越界
  const strOff = ed._searchHash(2164689457);
  const nextHash = s.tempFile.readU32(strOff + 0x20);
  const container = s._makeEl('tbody');
  s.createHashInput(container, 'PlayerName', 13, strOff);
  const strInput = container.children[0].children[1].children[0];
  strInput.value = 'TEST_PLAYER';
  strInput.dispatch('change');
  assert.equal(s.tempFile.readU32(strOff + 0x20), nextHash);

  // Korok 哈希缺失保护
  const orig = ed._searchHash;
  ed._searchHash = h => h === 0x64622a86 ? false : orig.call(ed, h);
  const header = s.tempFile.readU32(4);
  s._alert = null;
  s.unlockKoroks();
  assert.equal(s.tempFile.readU32(4), header);
  assert.match(s._alert, /克洛格/);
  ed._searchHash = orig;

  // setHorseType 使用槽位参数 i 而非全局 currentEditingItem
  s.currentEditingItem = 99;
  const typesOff = ed.Offsets.HORSE_TYPES;
  const manesOff = ed.Offsets.HORSE_MANES;
  ed.setHorseType(2, 'GameRomHorse00L');
  assert.equal(ed._readString64(typesOff, 2), 'GameRomHorse00L');
  assert.equal(ed._readString64(manesOff, 2), 'Horse_Link_Mane_00L');
});

test('TOTK 变量层、哈希索引、caption 边界与 master CSV 去重', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  const ab = loadTOTK(s);
  const ed = s.SavegameEditor;

  // 数组标量写入正确索引
  const v = { value: [10, 20, 30], isArray: () => true };
  const inp = { value: '99', floatValue: false, minValue: 0, maxValue: 100, variable: v, arrayIndex: 1 };
  s.Variable._onChangeInputNumberFix.call(inp);
  assert.equal(v.value[1], 99);
  assert.equal(v.value['undefined'], undefined);

  // 字符串写回与数组边界
  const off = 0x1000;
  s.tempFile.writeString(off, 'AAAAAAAAAAAAAAAA', 0x40);
  s.Variable._save(off, 'String64', 'B');
  assert.equal(s.tempFile.readString(off, 0x40), 'B');
  assert.throws(() => s.Variable._assertArrayBounds(0xffffffff, 'Float', 4, 0x1000, 'FloatArray'), /Invalid FloatArray length/);
  assert.equal(s.hashReverseSafe(0xdeadbeef), null);

  // 哈希偏移索引与暴力扫描一致
  const brute = {};
  for (let i = 0x000028; i < s.Variable.hashTableEnd; i += 8) {
    const h = s.tempFile.readU32(i);
    if (h === 0xa3db7114) break;
    if (!(h in brute)) brute[h] = i + 4;
  }
  const sampleHashes = Object.keys(brute).slice(0, 100).map(Number);
  const indexed = ed._getOffsetsByHashes(sampleHashes);
  for (const h of sampleHashes) assert.equal(indexed[h], brute[h]);
  assert.equal(ed._hashIndexFile, s.tempFile);

  // caption 边界与 Blob URL 释放
  const captionBuf = new ArrayBuffer(0x200);
  const captionFile = makeMarcFile(captionBuf, true);
  captionFile.writeU32(0x28, 0x63696a32); // 图片偏移哈希
  captionFile.writeU32(0x2c, 0x100);      // 指向偏移 0x100
  captionFile.writeU32(0x100, 0x10);      // jpgSize=16
  s._revokedUrls.length = 0;
  const img = ed.makeImgFromCaption(captionFile);
  assert.ok(img);
  img.dispatch('load');
  assert.deepEqual(s._revokedUrls, ['blob:test']);
  captionFile.writeU32(0x100, 0x10000);   // 越界大小
  assert.throws(() => ed.makeImgFromCaption(captionFile), /Invalid caption image size/);

  // master CSV 初始化 + 正则元字符安全 + 重复导入不累积
  for (const id of ['master-editor-loading', 'master-editor-hidden', 'input-custom-filter',
    'button-hashes-import', 'input-file-hashes-import', 'custom-filter', 'table', 'select-page',
    'row-hashes-import']) {
    s.document.register(id, 'input');
  }
  s.TOTKMasterEditor.initialize();
  const before = s.TOTKMasterEditor.filterHashes(null).length;
  assert.ok(before > 1000, `应加载哈希条目，当前 ${before}`);
  s._elements['custom-filter'].value = '[invalid(';
  assert.doesNotThrow(() => s.TOTKMasterEditor.refreshResults());
  // 模拟重复导入同一批哈希 CSV（通过 input-file-hashes-import 的 change 事件）
  const importInput = s._elements['input-file-hashes-import'];
  importInput.files = [{ name: 'custom.csv', size: 64, _text: '12345678;Float;TestVar;测试\n87654321;UInt;AnotherVar;另一个\n' }];
  importInput.value = 'C:\\fakepath\\custom.csv';
  importInput.dispatch('change');
  assert.equal(importInput.value, '', '导入后清空 input 值，重复选择同一文件也能再次触发 change');
  const afterFirst = s.TOTKMasterEditor.filterHashes(null).length;
  assert.equal(afterFirst, before + 2, '新增 2 条唯一哈希');
  importInput.dispatch('change');
  assert.equal(s.TOTKMasterEditor.filterHashes(null).length, afterFirst, '再次导入同一批哈希不得累积');
});

test('合法示例存档加载与编辑往返', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  const ab = loadBOTW(s);
  assert.equal(s.SavegameEditor.checkValidSavegame(), true);
  const length = s.tempFile.fileSize;
  const off = s.SavegameEditor.Offsets.RUPEES;
  const original = s.tempFile.readU32(off);
  s.tempFile.writeU32(off, 123);
  assert.equal(s.tempFile.readU32(off), 123);
  assert.equal(s.SavegameEditor.checkValidSavegame(), true);
  assert.equal(s.tempFile.fileSize, length);
  s.tempFile.writeU32(off, original);
  assert.equal(s.tempFile.readU32(off), original);

  const t = createSandbox();
  sandboxlessMarcFile = t.MarcFile;
  loadTOTK(t);
  assert.equal(t.SavegameEditor.checkValidSavegame(), true);
  const totkLength = t.tempFile.fileSize;
  t.SavegameEditor._getOffsets();
  assert.ok(Object.keys(t.SavegameEditor.Offsets).length >= 18);
  t.SavegameEditor._getOffsetsByHashes([0x01020304]);
  assert.ok(Object.keys(t.SavegameEditor._hashOffsetMap).length > 1000);
  assert.equal(t.tempFile.fileSize, totkLength);
});

test('TOTK 公共弹窗中文化与按钮样式类', () => {
  const elements = {};
  const makeDialogEl = (tag) => {
    const el = makeEl(tag);
    el.querySelector = function (sel) {
      if (sel === '.buttons button') {
        const buttons = this.children.find(c => c.className === 'buttons');
        return buttons ? buttons.children.find(c => c.tagName === 'BUTTON') || null : null;
      }
      return null;
    };
    return el;
  };
  const documentStub = {
    createElement: makeDialogEl,
    createElementNS: () => makeDialogEl('a'),
    getElementById: id => elements[id] || documentStub.body.children.find(c => c.id === id) || null,
    register: (id, tag) => {
      const el = makeDialogEl(tag || 'div');
      el.id = id;
      elements[id] = el;
      return el;
    },
    body: makeDialogEl('body'), head: makeDialogEl('head'), title: '',
    addEventListener() {}, querySelectorAll() { return []; }, querySelector() { return null; }
  };
  const winListeners = {};
  const sb = {
    console: { log() {}, warn() {}, error() {} },
    document: documentStub,
    addEventListener(t, f) { (winListeners[t] = winListeners[t] || []).push(f); },
    fireWindow(t) { (winListeners[t] || []).forEach(f => f()); },
    navigator: { userAgent: 'Mozilla/5.0' },
    location: { protocol: 'file:' },
    localStorage: { getItem() { return null; }, setItem() {} },
    FileReader: function () {}, Blob: function () {}, Image: function () {}, MouseEvent: function () {},
    TextEncoder, TextDecoder, Uint8Array, DataView, ArrayBuffer, Math, Date,
    setTimeout, clearTimeout, requestAnimationFrame: fn => fn(),
    URL: { createObjectURL: () => 'blob:test', revokeObjectURL() {} },
    UI: { toast() {}, _attachEvents() {} },
    SavegameEditor: { loadSettings() {}, Settings: { lang: 'zh' }, Filename: ['progress.sav'] },
    $: function () { return { val() { return this; } }; },
    _: s => s
  };
  sb.window = sb;
  vm.createContext(sb);
  for (const f of [
    'savegame-editor.js', 'zelda-totk/zelda-totk.js',
    'zelda-totk/zelda-totk.locale.js', 'zelda-totk/locale/zelda-totk.locale.zh.js'
  ]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), sb, { filename: f });
  }
  vm.runInContext('UI={toast:function(){}, _attachEvents:function(){}};SavegameEditor={loadSettings:function(){}, Settings:{lang:"zh"}, Filename:["progress.sav"]};$=function(){return {val:function(){return this;}}};', sb);
  documentStub.register('select-language', 'select');
  documentStub.register('dragzone', 'div');
  sb.fireWindow('DOMContentLoaded');
  sb.fireWindow('load');

  sb.MarcDialogs.alert('Invalid savegame file');
  const dialog = documentStub.getElementById('dialog-quick-alert');
  assert.ok(dialog, 'alert 弹窗应已创建');
  assert.equal(dialog.msg.textContent, '存档文件无效');
  // 弹窗文案以纯文本写入，异常信息等动态内容中的 HTML 不会被解析
  sb.MarcDialogs.alert('<img src=x onerror=alert(1)>');
  assert.equal(dialog.msg.textContent, '<img src=x onerror=alert(1)>');
  assert.equal(dialog.msg.innerHTML, '', '不得通过 innerHTML 写入弹窗文案');
  const btn = dialog.querySelector('.buttons button');
  assert.ok(btn, '弹窗按钮应存在');
  assert.equal(btn.textContent, '接受');
  assert.match(btn.className, /(^|\s)btn(\s|$)/, '按钮应带 btn 类以对齐 TOTK 页面样式');
});

test('BOTW 完整加载流程与失败后界面恢复', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  const html = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map(m => m[1]));
  ids.add('dragzone');
  for (const id of ids) s.document.register(id, 'div');
  // 保留 createSandbox 的 register/getElementById 行为；所有页面元素已预注册

  loadBOTW(s);
  for (const f of [
    'zelda-botw.data.js', 'zelda-botw.data.en.js', 'zelda-botw.durability.js',
    'zelda-botw.locale.js', 'zelda-botw.locations.js', 'zelda-botw.icons.js',
    'master-var-zh.js', 'zelda-botw.score.js'
  ]) {
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-botw', f), 'utf8'), s, { filename: f });
  }
  assert.doesNotThrow(() => {
    s.SavegameEditor.preload();
    s.SavegameEditor.load();
  }, 'BOTW preload/load 不得因附加属性槽映射抛错');

  // 保存流程需接受 select-max-hearts 等下拉框的数值字符串值
  const heartOffset = s.SavegameEditor.Offsets.MAX_HEARTS;
  s._elements['select-max-hearts'].value = '20';
  let downloaded = false;
  s.tempFile.save = function () { downloaded = true; };
  s._alert = null;
  s.saveChanges();
  assert.equal(s._alert, null, 'BOTW 保存不得弹出 invalid savegame data');
  assert.equal(downloaded, true, 'BOTW 保存应触发存档下载');
  assert.equal(s.tempFile.readU32(heartOffset), 20);

  // 加载已在 hide("dragzone") 后失败时，必须恢复加载界面，避免确认弹窗后出现空白页
  s.document.getElementById('dragzone').style.display = 'none';
  s.document.getElementById('the-editor').style.display = 'block';
  s._failSavegameLoad(new Error('simulated failure'));
  assert.notEqual(s.document.getElementById('dragzone').style.display, 'none');
  assert.equal(s.document.getElementById('the-editor').style.display, 'none');
  assert.equal(s.tempFile, null);
});

test('setValue 保留预期的 <small> 标记并转义其它 HTML', () => {
  const s = createSandbox();
  const counter = s.document.register('span-pin-counter', 'span');
  s._realSetValue('pin-counter', '0<small>/300</small>');
  assert.equal(counter.innerHTML, '0<small>/300</small>');

  s._realSetValue('pin-counter', '<img src=x onerror=alert(1)><small onclick=evil()>/300</small>');
  assert.equal(
    counter.innerHTML,
    '&lt;img src=x onerror=alert(1)&gt;&lt;small onclick=evil()&gt;/300&lt;/small&gt;'
  );

  const input = s.document.register('float-pos-x', 'input');
  s._realSetValue('pos-x', 12.5);
  assert.equal(input.value, 12.5);
});

test('TOTK 保存流程接受下拉框数值字符串并写回存档', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadTOTK(s);
  const html = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  for (const id of html.matchAll(/id="([^"]+)"/g)) s.document.register(id[1], 'select');
  s.SavegameEditor.pouches = {};
  s.SavegameEditor.mapPins = [];
  s.UI = { getCurrentTab: () => 'home' };

  const heartOffset = s.SavegameEditor.Offsets['PlayerStatus.MaxLife'];
  const rupeeOffset = s.SavegameEditor.Offsets['PlayerStatus.CurrentRupee'];
  s._elements['select-max-hearts'].value = '20';
  s._elements['number-rupees'].value = '98765';
  let downloaded = false;
  s.tempFile.save = function () { downloaded = true; };
  s._alert = null;
  s.saveChanges();
  assert.equal(s._alert, null, 'TOTK 保存不得弹出 invalid savegame data');
  assert.equal(downloaded, true, 'TOTK 保存应触发存档下载');
  assert.equal(s.tempFile.readU32(heartOffset), 20);
  assert.equal(s.tempFile.readU32(rupeeOffset), 98765);
});

test('BotW 完成度按钮静默修改、唯一物品排他、马鞍联动与地图中文', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadBOTW(s);
  const SE = s.SavegameEditor;

  // 完成度按钮函数不再弹出确认框或结果提示
  for (const fn of ['clearKoroks', 'clearLocations', 'clearCompendium',
    'defeatAllHinox', 'defeatAllTalus', 'defeatAllMolduga', 'visitAllLocations',
    'unlockAllCompendium', 'setCompendiumToStock', 'clearMapPins']) {
    assert.doesNotMatch(s[fn].toString(), /MarcDialogs\.(alert|confirm)/, fn + ' 应静默修改');
  }
  assert.equal((s.unlockKoroks.toString().match(/MarcDialogs\.alert/g) || []).length, 1,
    'unlockKoroks 仅在缺少进度数据的错误分支提示');
  assert.doesNotMatch(s.addKoroksToMap.toString(), /alertMapPinsAdded/, '标记按钮应静默修改');

  // 唯一物品与英杰技能（含升级版）排他，编辑当前行时排除自身
  const container = s.document.register('container-other', 'div');
  const rows = [0, 1, 2].map(i => {
    const row = s._makeEl('div');
    const nameEl = s._makeEl('div');
    nameEl.id = 'item-name' + i;
    row.querySelector = sel => sel === '.item-name' ? nameEl : null;
    container.appendChild(row);
    return row;
  });
  container.querySelectorAll = () => rows;
  const owned = ['Obj_DRStone_Get', 'Obj_HeroSoul_Zora', 'Obj_DLC_HeroSoul_Goron'];
  const origLoad = SE._loadItemName;
  SE._loadItemName = i => owned[i] || '';
  assert.equal(SE._isKeyItemConflict('Obj_DRStone_Get', 0), false, '当前行自身不冲突');
  assert.equal(SE._isKeyItemConflict('Obj_DRStone_Get', 1), true, '已添加唯一物品冲突');
  assert.equal(SE._isKeyItemConflict('Obj_HeroSoul_Zora', 1), false, '当前技能行不冲突');
  assert.equal(SE._isKeyItemConflict('Obj_DLC_HeroSoul_Zora', 1), false, '切换当前技能版本不冲突');
  assert.equal(SE._isKeyItemConflict('Obj_DLC_HeroSoul_Zora', 0), true, '常规技能已有时升级版冲突');
  assert.equal(SE._isKeyItemConflict('Obj_HeroSoul_Goron', 0), true, '升级版已有时常规技能冲突');
  assert.equal(SE._isKeyItemConflict('Obj_KorokNuts', 0), false, '可叠加重要物品不排他');
  SE._loadItemName = origLoad;
  assert.equal(rows.length, 3);

  // 鞍/韁物品改为其他物品或同类马具时，同步马匹槽位
  s.document.register('select-horse0-saddles', 'select');
  s.document.register('select-horse0-reins', 'select');
  SE._writeString64(SE.Offsets.HORSE_SADDLES, 'GameRomHorseSaddle_00L', 0);
  SE._writeString64(SE.Offsets.HORSE_REINS, 'GameRomHorseReins_00L', 0);
  assert.equal(SE._clearHorseRefsToTack('GameRomHorseSaddle_00L'), 1);
  assert.equal(SE._readString64(SE.Offsets.HORSE_SADDLES, 0), '');
  SE._writeString64(SE.Offsets.HORSE_SADDLES, 'GameRomHorseSaddle_00L', 0);
  assert.equal(SE._replaceHorseTackRefs('GameRomHorseSaddle_00L', 'GameRomHorseSaddle_02'), 1);
  assert.equal(SE._readString64(SE.Offsets.HORSE_SADDLES, 0), 'GameRomHorseSaddle_02');
  assert.equal(SE._replaceHorseTackRefs('GameRomHorseSaddle_02', 'Obj_DRStone_Get'), 1);
  assert.equal(SE._readString64(SE.Offsets.HORSE_SADDLES, 0), '', '换成非马具时清空槽位');

  // 地图下拉中文翻译仅影响显示文案，value 保持原始标识
  s.BOTW_I18N = { get: () => 'zh' };
  assert.equal(SE._mapOptionLabel('MainField'), '主地图');
  assert.equal(SE._mapOptionLabel('D-6'), 'D-6 区块');
  assert.equal(SE._mapOptionLabel('Dungeon000'), '神庙 000');
  assert.equal(SE._mapOptionLabel('RemainsFire'), '火之神兽');
  s.BOTW_I18N = { get: () => 'en' };
  assert.equal(SE._mapOptionLabel('MainField'), 'MainField');
  assert.equal(SE._mapOptionLabel('D-6'), 'D-6');
  assert.equal(SE._mapOptionLabel('Dungeon000'), 'Dungeon000');

  // 坐标与地图两行间距与上方列表一致
  const html = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.css'), 'utf8');
  // 坐标行：3 个输入框与 2 个下拉框各自等分、总宽一致
  assert.match(html, /<div class="row mb-5 coord-row">\s*<div class="three columns"><label for="float-pos-x">/);
  assert.match(html, /<div class="row mb-5 coord-row">\s*<div class="three columns"><label for="select-pos-maptype">/);
  const coordRow = html.slice(html.indexOf('coord-row'), html.indexOf('<!-- MAP PINS -->'));
  assert.equal((coordRow.match(/<input id="float-pos-[xyz]"/g) || []).length, 3, '三个坐标输入框位于同一等分组');
  assert.equal((coordRow.match(/<select id="select-pos-[a-z]+"/g) || []).length, 2, '两个地图下拉框位于同一等分组');
  assert.match(coordRow, /class="coord-inputs">\s*<input id="float-pos-x"[\s\S]*?<input id="float-pos-z"/);
  assert.match(coordRow, /class="coord-inputs coord-inputs-2">\s*<select id="select-pos-maptype"[\s\S]*?<select id="select-pos-map"/);
  assert.match(css, /\.coord-row > \.columns\{[^}]*flex:0 0 24%/);
  assert.match(css, /\.coord-row\.coord-row-horse > \.columns\{[^}]*flex:0 0 32%/);
  assert.match(css, /\.coord-row\{[^}]*--coord-box-w:186px[^}]*--coord-group-w:calc\(var\(--coord-box-w\) \* 3 \+ 24px\)[^}]*justify-content:flex-start/, '坐标框按内容定宽：每个 186px，三框含间距总宽 582px，标签保持左对齐');
  assert.match(css, /\.coord-inputs\{[^}]*flex:0 0 var\(--coord-group-w\)[^}]*width:var\(--coord-group-w\)[^}]*margin-left:auto[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/, '三框与两下拉共用同一固定总宽并各自等分，控件组贴右、标签留左');
  assert.match(css, /\.coord-inputs\.coord-inputs-2\{[^}]*grid-template-columns:repeat\(2,minmax\(0,1fr\)\)/);
  // 马匹坐标行共用同一套等分布局
  assert.match(html, /class="row horse-coords-row coord-row coord-row-horse">\s*<div class="three columns"><label for="float-pos-x-horse">/);
  assert.match(html, /<input id="float-pos-x-horse"[\s\S]*?<input id="float-pos-z-horse"/);
});

test('TOTK 唯一物品排他、按钮完成态显隐与首页下拉本地化', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadTOTK(s);
  const SE = s.SavegameEditor;

  // 唯一重要物品与英杰誓言原版/升级版同组排他（与 BotW 一致）
  s.Item = {
    AVAILABILITY: { key: ['Obj_DRStone_Get', 'Obj_KorokNuts', 'Obj_SageSoul_Zora', 'Obj_SageSoulPlus_Zora', 'GameRomHorseSaddle_01'] },
    KEY_COUNTABLE: ['Obj_KorokNuts']
  };
  const purah = { id: 'Obj_DRStone_Get' };
  const other = { id: 'Parasail' };
  const sagePlus = { id: 'Obj_SageSoulPlus_Zora' };
  SE.pouches = { key: { items: [purah, other, sagePlus] } };
  assert.equal(SE._isUniqueKeyItem('Obj_DRStone_Get'), true);
  assert.equal(SE._isUniqueKeyItem('Obj_KorokNuts'), false);
  assert.equal(SE._isKeyItemConflict('Obj_DRStone_Get', purah), false, '当前行自身不冲突');
  assert.equal(SE._isKeyItemConflict('Obj_DRStone_Get', other), true, '已拥有唯一品不可再选');
  assert.equal(SE._isKeyItemConflict('Obj_KorokNuts', other), false, '可计数物品不排他');
  assert.equal(SE._isKeyItemConflict('Obj_SageSoul_Zora', other), true, '升级版已有时常规版不可选');
  assert.equal(SE._isKeyItemConflict('Obj_SageSoulPlus_Zora', sagePlus), false, '当前誓言行自身不冲突');
  assert.equal(SE._isKeyItemConflict('Parasail', purah), false, '未拥有的唯一品仍可选');

  // 完成度成对文字按钮（默认显示一个，点击切换），无完成度方式单选行
  const html = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.css'), 'utf8');
  assert.doesNotMatch(html, /input-radio-completionism/, '完成度方式单选行已删除');
  assert.match(html, /data-toggle-group="Completism\.setTowersAsFound\(\)" data-toggle-state="off"/);
  assert.match(html, /<button class="is-complete" data-toggle-group="Completism\.setTowersAsFound\(\)" data-toggle-state="on"/);
  assert.match(css, /\.completionism-pin-actions\.is-disabled button:disabled\{[^}]*opacity/, '卡片全完成时标记按钮置灰而非隐藏');
  assert.doesNotMatch(css, /\.completionism-pin-actions\.is-complete/, '标记区不再通过 display:none 隐藏');
  assert.match(css, /\.container-counter button\.is-complete\s*\{\s*display:none !important/, '成对按钮通过 is-complete 隐藏');
  assert.match(SE._refreshCompletionismButtons.toString(), /btn\.disabled=anyComplete/, '任一进度行完成后标记按钮进入不可选状态');
  assert.match(SE._refreshCompletionismButtons.toString(), /querySelectorAll\('\.completionism-stat-line'\)/, '按卡片内进度行判定');
  assert.match(SE._refreshCompletionismButtons.toString(), /anyComplete=true;\s*break/, '任一进度行满额即触发');
  assert.match(SE._refreshCompletionismButtons.toString(), /_buttonToggled\[group\]/, '按钮由点击状态控制');
  assert.match(SE._refreshCompletionismButtons.toString(), /_isCounterComplete\(rowCounter\)[\s\S]*?toggled=true/,
    '进度已满额（含存档加载即完成）时按钮显示初始化');
  assert.match(SE._getCompletionismRowCounter.toString(), /completionism-stat-line/,
    '仅进度行按钮派生完成状态，底部标记按钮不受影响');
  assert.match(SE.refreshCounterMapPins.toString(), /_refreshCounter/, '地图标记变化后刷新计数');

  // 首页最大心心 / 精力下拉本地化逻辑存在且不影响英文原文
  const locale = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.locale.js'), 'utf8');
  assert.match(locale, /_applyStatSelectOptions/, '本地化包含首页统计下拉处理');
  assert.match(locale, /_originalLabel/, '英文原文被缓存以保证切回英文不变');
});

test('BOTW 地图标记独立区块、分类清除与英杰技能按钮常驻', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadBOTW(s);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.locations.js'), 'utf8'), s, { filename: 'zelda-botw.locations.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.score.js'), 'utf8'), s, { filename: 'zelda-botw.score.js' });
  const SE = s.SavegameEditor;
  const html = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');

  // 1. 地图标记独立成块并位于完成度之前
  const mapHeading = html.indexOf('<h3 class="border-blue">地图标记</h3>');
  const compHeading = html.indexOf('<h3 class="border-red">完成度</h3>');
  assert.ok(mapHeading > 0 && compHeading > mapHeading, '地图标记区块在完成度之前');
  assert.match(html, /id="map-pins-edit"[\s\S]*?id="count-map-pins"/);
  assert.match(html, /onclick="clearMapPins\(\)"><img [^>]*octicon_pin_slash\.svg[^>]*\/> 移除所有地图标记<\/button>/);
  assert.match(html, /id="number-map-pins-to-add"/);
  assert.match(fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.locale.js'), 'utf8'), /"移除所有地图标记",\s*"Remove all map pins"/);

  // 3. 完成度改为参考王国之泪的卡片式布局：6 张卡片、5 个地图标记区、成对文字按钮
  const compSection = html.slice(compHeading, html.indexOf('<!-- 履历', compHeading));
  assert.equal((compSection.match(/class="container-counter completionism-card"/g) || []).length, 6);
  assert.equal((compSection.match(/class="completionism-stat-line"/g) || []).length, 6);
  assert.equal((compSection.match(/class="completionism-pin-actions"/g) || []).length, 6,
    '6 张卡片底部均有操作区（图鉴为自拍换官方照），高度对齐');
  assert.ok(compSection.indexOf('data-completion-card="locations"') < compSection.indexOf('data-completion-card="compendium"'),
    '已探索地点排在图鉴之前');
  for (const cat of ['koroks', 'hinox', 'talus', 'molduga', 'compendium', 'locations']) {
    assert.ok(compSection.includes(`data-completion-card="${cat}"`));
    assert.ok(compSection.includes(`id="span-${cat}-counter"`));
  }
  for (const id of ['number-koroks', 'number-defeated-hinox', 'number-defeated-talus', 'number-defeated-molduga'])
    assert.match(compSection, new RegExp(`<input type="hidden" id="${id}"`));
  assert.equal((compSection.match(/data-completion-unlock="/g) || []).length, 12, '每个分类成对解锁/初始化按钮');
  assert.equal((compSection.match(/data-completion-pin="/g) || []).length, 10, '5 个分类成对标记/取消标记按钮');
  const botwCss = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.css'), 'utf8');
  assert.match(botwCss, /\.completionism-grid\{[^}]*display:grid[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/,
    '完成度卡片 3 列等宽网格铺满页面宽度');
  assert.match(botwCss, /\.container-counter\.completionism-card\{[^}]*width:auto[^}]*margin:0/,
    '卡片不再使用固定宽度与左右外边距');
  assert.doesNotMatch(botwCss, /\.container-counter\.completionism-card\{[^}]*width:286px/);
  assert.match(botwCss, /@media only screen and \(max-width:721px\)\{[\s\S]*?\.completionism-grid\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.match(botwCss, /@media only screen and \(max-width:481px\)\{[\s\S]*?\.completionism-grid\{grid-template-columns:minmax\(0,1fr\)\}/);
  assert.match(botwCss, /\.progress-bar\{/);
  assert.match(botwCss, /\.progress\.complete\{[^}]*#2ba46b/);
  assert.match(botwCss, /\.completionism-pin-actions\.is-disabled button:disabled\{[^}]*opacity/);
  assert.match(botwCss, /\.container-counter button\.is-complete\{\s*display:none !important/);
  assert.match(html, /<div class="row mb-5">\s*<div class="five columns">\s*<div id="map-pins-edit"/);

  // 2. 分类清除同步移除该分类的地图图钉（坐标按每图钉 24 字节布局）
  for (const id of ['number-koroks', 'number-defeated-hinox', 'number-defeated-talus', 'number-defeated-molduga'])
    s.document.register(id, 'input');
  const korokHash = s.BOTW_Data.KOROKS.find(h => s.BOTW_Data.COORDS[h]);
  const otherHash = s.BOTW_Data.LOCATIONS.find(h => s.BOTW_Data.COORDS[h] && h !== korokHash);
  assert.ok(korokHash && otherHash);
  s.clearMapPins();
  const iconBase = SE.Offsets.MapApp_MapIconNo - 4;
  const posBase = SE.Offsets.MapApp_MapIconPos - 4;
  const putPin = (idx, icon, coords) => {
    s.tempFile.writeU32(iconBase + 8 * idx, SE.Headers.MapApp_MapIconNo);
    s.tempFile.writeU32(iconBase + 8 * idx + 4, icon);
    s.tempFile.writeU32(posBase + 24 * idx, SE.Headers.MapApp_MapIconPos);
    s.tempFile.writeF32(posBase + 24 * idx + 4, coords[0]);
    s.tempFile.writeF32(posBase + 24 * idx + 12, coords[1]);
    s.tempFile.writeF32(posBase + 24 * idx + 20, coords[2]);
  };
  putPin(0, SE.Constants.ICON_TYPES.LEAF, s.BOTW_Data.COORDS[korokHash]);
  putPin(1, SE.Constants.ICON_TYPES.STAR, s.BOTW_Data.COORDS[otherHash]);
  s.loadMapPins();
  assert.equal(s.mapPinCount, 2);
  s.clearKoroks();
  assert.equal(s.tempFile.readU32(iconBase + 4), 0xffffffff, '克洛格图钉已清除');
  assert.equal(s.tempFile.readU32(iconBase + 12), SE.Constants.ICON_TYPES.STAR, '其他分类图钉保留');
  assert.equal(s.mapPinCount, 1, '地图标记计数同步递减');
  assert.match(s.clearKoroks.toString(), /clearCategoryMapPins/);
  assert.match(s.clearLocations.toString(), /clearCategoryMapPins/);
  assert.match(s.addToMap.toString(), /updateCompletionCounts/);
  assert.match(s.loadMapPins.toString(), /if \(val == 0xffffffff\)\{\s*return true;/, '图钉空洞不应中断计数');

  // 4. 英杰技能升级/降级按钮在行挂载前也能生成，并随 load 常驻
  assert.match(SE._createItemRow.toString(), /_syncChampionSkillButton\(i, itemNameId, span\.parentElement\)/);
  assert.match(SE._syncChampionSkillButton.toString(), /columnEl \|\| \(nameEl && nameEl\.parentElement\)/);
  assert.match(SE._createChampionSkillButton.toString(), /button\.textContent=/);
  const col = s._makeEl('div');
  col.querySelector = sel => col.children.find(c => (sel === '.' + c.className)) || null;
  SE._syncChampionSkillButton(0, 'Obj_HeroSoul_Zora', col);
  assert.equal(col.children.length, 1);
  assert.equal(col.children[0].className, 'row-upgrade-skill');
  SE._syncChampionSkillButton(0, 'Obj_DLC_HeroSoul_Zora', col);
  assert.equal(col.children.length, 1, '切换版本时复用同一按钮位置');
});

test('TOTK 首页数值快捷操作与完成度全项解锁/初始化/标记按钮', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadTOTK(s);
  const SE = s.SavegameEditor;
  const html = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.css'), 'utf8');
  const completism = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.completism.js'), 'utf8');
  const zh = fs.readFileSync(path.join(ROOT, 'zelda-totk/locale/zelda-totk.locale.zh.js'), 'utf8');

  // 首页每个数值行各带一组「最大化 / 初始化」下划线文字按钮，取代原先顶部的全局按钮
  const statIds = ['number-rupees', 'select-max-hearts', 'select-max-stamina', 'select-max-battery',
    'number-pony-points', 'number-pouch-size-swords', 'number-pouch-size-bows', 'number-pouch-size-shields'];
  assert.doesNotMatch(html, /stat-quick-actions-row/);
  assert.doesNotMatch(html, /onclick="SavegameEditor\.(?:maximize|initialize)BasicStats\(\)"/, '顶部全局按钮已移除');
  statIds.forEach(id => {
    assert.match(html, new RegExp(`class="text-button" onclick="SavegameEditor\\.maximizeBasicStat\\('${id}'\\)"`), `缺少 ${id} 最大化按钮`);
    assert.match(html, new RegExp(`class="text-button" onclick="SavegameEditor\\.initializeBasicStat\\('${id}'\\)"`), `缺少 ${id} 初始化按钮`);
    assert.match(html, new RegExp(`id="${id}"`), `缺少 ${id} 输入元素`);
  });
  assert.equal((html.match(/class="stat-row-actions"/g) || []).length, 8, '8 个数值行各有一组按钮');
  assert.match(css, /\.text-button\{[^}]*text-decoration:underline/);
  assert.match(css, /\.stat-row-actions\{[^}]*white-space:nowrap/);
  assert.equal((html.match(/class="row(?: mb-5)? stat-row"/g) || []).length, 8, '8 个数值行标记为 stat-row');
  assert.match(css, /\.stat-row \.col-right\{[^}]*flex:0 0 144px[^}]*max-width:144px/, '数值行右侧列固定 144px（与旷野之息一致），文本框与下拉框左右对齐');
  // 坐标行：3 个 XYZ 输入框等分加宽
  assert.match(html, /<div class="row mb-10 coord-row">\s*<div class="coord-label"><label for="float-pos-x"/);
  const totkCoordRow = html.slice(html.indexOf('coord-row'), html.indexOf('<!-- <div class="row">', html.indexOf('coord-row')));
  assert.equal((totkCoordRow.match(/<input id="float-pos-[xyz]"/g) || []).length, 3, '三个坐标输入框位于同一等分组');
  assert.equal((totkCoordRow.match(/class="medium"/g) || []).length, 0, '坐标输入框改用 full-width 填满等分列');
  assert.match(css, /\.coord-row\{[^}]*--coord-box-w:186px[^}]*justify-content:flex-start/, '标签保持左对齐');
  assert.match(css, /\.coord-inputs\{[^}]*margin-left:auto/, '坐标控件组右对齐，右缘与数值输入框一致');
  assert.match(css, /\.coord-inputs\{[^}]*flex:0 0 var\(--coord-group-w\)[^}]*grid-template-columns:repeat\(3,minmax\(0,1fr\)\)/);
  assert.match(css, /\.coord-inputs input\[type=text\]\{[^}]*width:100%/);
  assert.match(SE._setBasicStats.toString(), /_basicStatSpecs/);
  assert.match(SE.maximizeBasicStat.toString(), /_setBasicStatField\(id, true\)/);
  assert.match(SE.initializeBasicStat.toString(), /_setBasicStatField\(id, false\)/);
  Object.keys(SE._basicStatSpecs).forEach(id => assert.ok(statIds.includes(id), `未预期的字段 ${id}`));
  assert.equal(Object.keys(SE._basicStatSpecs).length, statIds.length, '规格表覆盖全部 8 个数值字段；每行独立生效');

  // 最大心下拉最小约束为 3 颗心：删除 1/2 颗心选项，加载异常低值时抬升到下限
  const totkHeartsSelect = html.slice(html.indexOf('<select id="select-max-hearts"'), html.indexOf('</select>', html.indexOf('<select id="select-max-hearts"')));
  assert.match(totkHeartsSelect, /<select id="select-max-hearts"[^>]*>\s*<option value="12">3 hearts<\/option>/);
  assert.doesNotMatch(totkHeartsSelect, /value="(?:4|8)"/, '不存在 1/2 颗心选项');
  assert.match(SE.load.toString(), /Math\.max\(12, this\.readU32\('PlayerStatus\.MaxLife'\)\)/);

  // 每行按钮只改对应字段，并触发 change 联动；不影响其它行
  s.Event = function (type, opts) { this.type = type; this.bubbles = !!(opts && opts.bubbles); };
  const rupeesEl = s._elements['number-rupees'] = s._makeEl('input');
  const heartsEl = s._elements['select-max-hearts'] = s._makeEl('select');
  heartsEl.options = [{ value: '12' }, { value: '160' }];
  const changed = [];
  [rupeesEl, heartsEl].forEach(el => {
    el.dispatchEvent = function (evt) { this.dispatch(evt.type, evt); };
  });
  rupeesEl.addEventListener('change', () => changed.push('rupees'));
  heartsEl.addEventListener('change', () => changed.push('hearts'));
  SE.maximizeBasicStat('number-rupees');
  assert.equal(rupeesEl.value, '999999');
  assert.equal(heartsEl.value, '', '未点击的最大心心行保持不变');
  assert.deepEqual(changed, ['rupees'], '仅触发对应字段的 change');
  SE.initializeBasicStat('number-rupees');
  assert.equal(rupeesEl.value, '0');
  SE.maximizeBasicStat('select-max-hearts');
  assert.equal(heartsEl.value, '160', '下拉字段最大化取末项（40 颗心）');
  SE.initializeBasicStat('select-max-hearts');
  assert.equal(heartsEl.value, '12', '最大心初始化回到初始 3 颗心（value 12）');
  assert.deepEqual(changed, ['rupees', 'rupees', 'hearts', 'hearts']);

  // 最大精力：最大化限定 3 圈，末项无限精力保留为手动可选，不参与最大化
  assert.equal(SE._basicStatSpecs['select-max-stamina'].maxValue, '1161527296', '最大精力最大化上限为 3 圈');
  const totkStaminaSelect = html.slice(html.indexOf('<select id="select-max-stamina"'), html.indexOf('</select>', html.indexOf('<select id="select-max-stamina"')));
  assert.match(totkStaminaSelect, /<option value="1161527296">3 wheels<\/option>\s*<option value="1342177279">\*Infinite<\/option>/, '无限精力保留为手动可选下拉项');
  const staminaEl = s._elements['select-max-stamina'] = s._makeEl('select');
  staminaEl.options = [{ value: '1148846080' }, { value: '1150681088' }, { value: '1161527296' }, { value: '1342177279' }];
  staminaEl.dispatchEvent = function (evt) { this.dispatch(evt.type, evt); };
  SE.maximizeBasicStat('select-max-stamina');
  assert.equal(staminaEl.value, '1161527296', '最大精力最大化限定 3 圈，不选末项无限精力');
  SE.initializeBasicStat('select-max-stamina');
  assert.equal(staminaEl.value, '1148846080', '最大精力初始化 1 圈');
  staminaEl.value = '1342177279';
  assert.equal(staminaEl.value, '1342177279', '无限精力可手动选取');
  assert.match(SE._setBasicStatField.toString(), /maximize && typeof spec\.maxValue==='string'/, '最大化优先采用 maxValue 规格');

  // 完成度：第一行发现/激活各一行 + 每卡片底部标记区常驻
  assert.equal((html.match(/class="completionism-stat-line"/g) || []).length, 25);
  assert.equal((html.match(/class="completionism-row-actions"/g) || []).length, 25);
  assert.equal((html.match(/class="completionism-pin-actions"/g) || []).length, 22, '21 个有坐标的分类有标记区，图鉴底部为官方照静态操作区');
  assert.match(html, /<div class="completionism-pin-actions"><button onclick="Completism\.setCompendiumAsStockCurrentOnly\(\)"[^>]*>Set current to stock<\/button><\/div>/,
    '图鉴「已激活的图鉴使用官方照片」移至底部操作区，与其它卡片高度对齐');
  assert.doesNotMatch(html, /completionism-row-actions"><button onclick="Completism\.setCompendiumAsStockCurrentOnly\(\)"/,
    '图鉴进度行仅保留解锁全部/初始化');
  assert.match(css, /\.completionism-pin-actions\{[^}]*border-top/);
  assert.doesNotMatch(html, /class="completionism-actions-map"/);

  // 每个解锁全部入口都有对应初始化实现
  const unlocks = [...new Set((html.match(/onclick="Completism\.(?:set|defeat|visit)\w+\(\)"/g) || [])
    .map(x => x.replace(/^onclick="Completism\.|\(\)"$/g, '')))]
    .filter(name => name !== 'setCompendiumAsStockCurrentOnly');
  const resets = [...new Set((completism.match(/^\t(reset\w+):function/gm) || [])
    .map(x => x.match(/^\t(\w+):function/)[1]))].sort();
  const htmlResets = [...new Set((html.match(/onclick="Completism\.reset\w+\(\)"/g) || [])
    .map(x => x.replace(/^onclick="Completism\.|\(\)"$/g, '')))].sort();
  assert.ok(unlocks.length >= 25, '完成度解锁按钮齐全');
  assert.deepEqual(htmlResets, resets, 'HTML 初始化按钮与方法一一对应');
  unlocks.forEach(name => {
    const expected = 'reset' + name.replace(/^(?:set|defeat|visit)/, '').replace(/AsBought$/, '');
    assert.ok(resets.includes(expected), name + ' 缺少 ' + expected);
  });

  // 分类标记：略过已完成进度行，取消标记只清除该分类图钉；与解锁按钮解耦
  assert.match(SE._addPinsFor.toString(), /_isCounterComplete\(rows\[i\]\.getAttribute\('data-counter'\)\)/);
  assert.match(SE._addPinsFor.toString(), /args\[3\]=undefined/);
  assert.match(SE.getCompletionismRowSpecs.toString(), /SHRINES_STATUS/);
  assert.match(SE.cancelPins.toString(), /keys\[key\]!==undefined && keys\[key\]===pin\.icon/);
  assert.match(SE._refreshCompletionismButtons.toString(), /_buttonToggled/);
  assert.doesNotMatch(SE._refreshCompletionismButtons.toString(), /_completionismMarked/);

  // 点击「解锁全部」时撤销该分类已有标记并把按钮切回不可选状态
  const totkJs = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');
  assert.match(SE._onUnlockCategory.toString(), /_buttonToggled\[specName\]=false/);
  assert.match(SE._onUnlockCategory.toString(), /this\.cancelPins\(specName\)/);
  assert.match(SE._getCompletionismCard.toString(), /data-pin-group/);
  assert.match(totkJs, /_onUnlockCategory\(SavegameEditor\._getCompletionismCard\(btn\)\)/,
    '任意解锁全部点击都撤销该分类已有标记');
  assert.match(totkJs, /if\(off && group\.indexOf\('Completism\.'\)===0\)[\s\S]*?_onUnlockCategory/,
    '仅解锁全部按钮触发取消标记');
  assert.doesNotMatch(totkJs, /_MAP_LIT_COUNTERS|_MAP_LIT_UNLOCK_GROUPS/, '已移除仅限地图点亮分类的白名单');

  // 激活/通过 ⇒ 已发现：第一行三张卡片的「发现」行跟随「激活/通过」进入已完成并锁定
  assert.deepEqual(JSON.parse(JSON.stringify(SE._IMPLIED_FOUND_GROUPS)), [
    {derived: 'Completism.setTowersAsFound()', source: 'Completism.setTowersAsClear()', counter: 'towers-clear'},
    {derived: 'Completism.setShrinesAsFound()', source: 'Completism.setShrinesAsClear()', counter: 'shrines-clear'},
    {derived: 'Completism.setLightrootsAsFound()', source: 'Completism.setLightrootsAsClear()', counter: 'lightroots-clear'}
  ], '激活/通过完成时对应发现行同步完成');
  for (const pair of SE._IMPLIED_FOUND_GROUPS) {
    for (const group of [pair.derived, pair.source])
      assert.ok(html.includes(`data-toggle-group="${group}"`), `HTML 缺少联动分组 ${group}`);
    assert.ok(html.includes(`data-counter="${pair.counter}"`), `HTML 缺少进度行 ${pair.counter}`);
  }
  assert.match(SE._syncImpliedCompletionismStates.toString(), /_isCounterComplete\(pair\.counter\)/);
  assert.match(SE._syncImpliedCompletionismStates.toString(), /_buttonToggled\[pair\.derived\]=true/);
  assert.match(SE._refreshCompletionismButtons.toString(), /_syncImpliedCompletionismStates\(\)/, '刷新按钮前先同步派生状态');
  assert.match(SE._refreshCompletionismButtons.toString(), /impliedGroups, group\)\)\s*btn\.disabled=/, '派生行按钮锁定不可选');
  assert.match(css, /\.completionism-row-actions button:disabled\{[^}]*opacity/, '锁定后的行按钮置灰');

  // 激活/通过时同步写入「发现」标志，保证地图图标点亮并可传送
  assert.match(completism, /setTowersAsClear:function\(limit\)\{[\s\S]*?this\._set\(CompletismHashes\.TOWERS_FOUND, limit\)/);
  assert.match(completism, /setShrinesAsClear:function\(limit\)\{[\s\S]*?this\._set\(CompletismHashes\.SHRINES_FOUND, limit\)/);
  assert.match(completism, /setLightrootsAsClear:function\(limit\)\{[\s\S]*?this\._set\(CompletismHashes\.LIGHTROOTS_FOUND, limit\)/);

  // 克洛格「解锁全部」不受原版 421 半程限制，可解锁全部 800 个隐藏克洛格
  assert.doesNotMatch(completism, /currentKorokCount<421/, '已移除原版 421 半程限制');
  assert.doesNotMatch(completism, /var half=false/, '已移除未使用的 half 残留变量');
  assert.match(completism, /setKoroksAsFound:function\(limit\)\{[\s\S]*?this\._set\(CompletismHashes\.KOROKS_HIDDEN, limit\)/,
    '解锁全部直接写入全部 IsAppearKorok 标志');
  assert.equal((completism.match(/KOROKS_HIDDEN:\[([\s\S]*?)\],/)[1].match(/0x[0-9a-f]+/g) || []).length, 800,
    '隐藏克洛格共 800 个');
  assert.match(zh, /'Maximize':'最大化'/);
  assert.match(zh, /'Initialize':'初始化'/);
  assert.match(zh, /'Unlock all \(button\)':'解锁全部'/);
  assert.match(zh, /'Remove pins':'取消标记'/);
});

test('BOTW 地图标记逐项编辑器弹窗与导入导出', () => {
  const html = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.css'), 'utf8');
  const editor = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.map-pins-editor.js'), 'utf8');
  const locale = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.locale.js'), 'utf8');

  assert.match(html, /id="map-pins-edit"[^>]*onclick="BOTWMapPinsEditor\.open\(\)"/);
  assert.match(html, /<dialog id="modal-map-pins-editor" class="modal">/);
  assert.match(html, /id="modal-map-pins-editor-body"/);
  assert.match(html, /id="button-map-pins-export"/);
  assert.match(html, /id="button-map-pins-import"/);
  assert.match(html, /src="\.\/zelda-botw\.map-pins-editor\.js/);
  assert.match(css, /#modal-map-pins-editor-body/);
  const historySection = html.slice(html.indexOf('<!-- 履历'), html.indexOf('<!-- TAB: WEAPONS -->'));
  assert.equal((historySection.match(/<div class="row mb-5">/g) || []).length, 4,
    '履历四行均使用 mb-5 行距');
  assert.match(css, /\.hide\{display:none\}/, '导入文件输入框隐藏');
  assert.match(css, /#modal-map-pins-editor\{\s*width:780px;/, '弹窗加宽避免横向滚动条');
  assert.match(css, /#modal-map-pins-editor-body\{[^}]*overflow-x:hidden/, '弹窗列表禁止横向滚动');
  const closeBody = editor.slice(editor.indexOf('close:function()'), editor.indexOf('save:function()'));
  assert.ok(closeBody.indexOf('dlg.close()') < closeBody.indexOf('dlg.removeAttribute'),
    '关闭弹窗时先调用原生 close() 释放顶层模态状态');
  assert.match(locale, /"地图标记编辑器","Map pins editor"/);
  assert.match(locale, /"标记图标","Pin icon"/);
  assert.match(locale, /"标记位置","Pin position"/);
  assert.match(editor, /iterateMapPins/);
  assert.match(editor, /iterateMapPinLocations/);
  assert.match(editor, /botwStruct:'mapPins'/);
  assert.match(editor, /loadMapPins\(\);/);
});

test('BOTW 图鉴官方照片替换语义与操作反馈', () => {
  const html = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.js'), 'utf8');
  const locale = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.locale.js'), 'utf8');

  assert.match(html, /onclick="setCompendiumToStock\(\)" title="[^"]*不会解锁未登记条目">自拍换官方照</);
  const stockFn = js.slice(js.indexOf('function setCompendiumToStock()'), js.indexOf('var mapPinCount'));
  assert.match(stockFn, /if\(val && val!==0xffffffff\)/, '仅替换玩家自拍条目');
  assert.match(stockFn, /showToast/, '替换结果给出非阻塞反馈');
  assert.match(stockFn, /没有需要替换的自拍照片/, '全为官方照片时明确提示无操作');
  const unlockFn = js.slice(js.indexOf('function unlockAllCompendium()'), js.indexOf('function setCompendiumToStock()'));
  assert.match(unlockFn, /readU32\(offset\+4\)===0/, '一键解锁仅填充未登记条目');
  assert.match(unlockFn, /海拉鲁图鉴已全部解锁/, '全部解锁时提示无需修改');
  assert.match(locale, /"自拍换官方照"\s*,\s*"Use stock photos"/);
  assert.match(locale, /"没有需要替换的自拍照片"\s*,\s*"No custom photos to replace"/);
});

test('BOTW 完成度卡片交互与王国之泪一致', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadBOTW(s);
  const html = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.css'), 'utf8');
  const locale = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.locale.js'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.js'), 'utf8');

  // 进度条渲染与非空保护
  assert.match(s._refreshCompletionCounter.toString(), /span-'\+category\+'-counter/);
  assert.match(s._refreshCompletionCounter.toString(), /'progress complete'/);
  assert.match(s._isCompletionCategoryComplete.toString(), /parseInt\(m\[1\],10\)>=parseInt\(m\[2\],10\)/);
  assert.match(s.updateCompletionCounts.toString(), /_refreshCompletionCounter\('koroks'/);
  assert.match(s.updateCompletionCounts.toString(), /refreshCompletionismButtons\(\)/);

  // 成对按钮切换与禁用态
  assert.match(s.refreshCompletionismButtons.toString(), /data-completion-unlock/);
  assert.match(s.refreshCompletionismButtons.toString(), /botwCompletionState\.unlocked\[category\] \|\| complete/,
    '进度已满额（含存档加载即完成）时按钮显示初始化');
  assert.match(s.refreshCompletionismButtons.toString(), /is-disabled/);
  assert.match(s.refreshCompletionismButtons.toString(), /pb\.disabled=complete && !pbOn/);
  assert.match(s._completionismDocumentClick.toString(), /data-completion-unlock/);
  assert.match(s._completionismDocumentClick.toString(), /data-completion-pin/);
  assert.match(s._completionismDocumentClick.toString(), /clearCompletionCategoryPins/);
  assert.match(s.clearCompletionCategoryPins.toString(), /BOTW_Data\.KOROKS/);
  assert.match(s.clearCompletionCategoryPins.toString(), /BOTW_Data\.DEFEATED_HINOX/);
  assert.match(s.clearCompletionCategoryPins.toString(), /BOTW_Data\.DEFEATED_TALUS/);
  assert.match(s.clearCompletionCategoryPins.toString(), /BOTW_Data\.DEFEATED_MOLDUGA/);
  assert.match(s.clearCompletionCategoryPins.toString(), /BOTW_Data\.LOCATIONS/);
  assert.match(s.resetCompletionismUI.toString(), /unlocked=\{\}/);
  assert.match(js, /resetCompletionismUI\(\);\s*updateCompletionCounts\(\);\s*\},\s*\/\* save function/,
    '载入存档时重置完成度按钮状态');

  // 取消标记只清图钉不改进度
  for (const [fn, hash] of [
    ['removeKoroksMapPins', 'KOROKS'],
    ['removeHinoxMapPins', 'DEFEATED_HINOX'],
    ['removeTalusMapPins', 'DEFEATED_TALUS'],
    ['removeMoldugaMapPins', 'DEFEATED_MOLDUGA'],
    ['removeLocationsMapPins', 'LOCATIONS']
  ]) {
    assert.match(s[fn].toString(), new RegExp('clearCategoryMapPins\\(BOTW_Data\\.' + hash));
    assert.match(s[fn].toString(), /updateCompletionCounts\(\)/);
    assert.match(html, new RegExp(`onclick="${fn}\\(\\)"`));
    assert.doesNotMatch(s[fn].toString(), /MarcDialogs\.(alert|confirm)/, fn + ' 静默执行');
  }

  // 进度值改为隐藏域承载，兼容保存与清空逻辑
  assert.doesNotMatch(html, /<input type="text" id="number-koroks"/);
  assert.match(js, /setValue\('koroks', tempFile\.readU32/);
  assert.match(js, /tempFile\.writeU32\(this\.Offsets\.KOROK_SEED_COUNTER, getValue\('koroks'\)\)/);

  // 图鉴卡片保留「自拍换官方照」并加入成对解锁/初始化
  assert.match(html, /data-completion-card="compendium"/);
  assert.match(html, /onclick="unlockAllCompendium\(\)"[^>]*>解锁全部<\/button>/);
  assert.match(html, /class="is-complete" data-completion-unlock="compendium"[^>]*onclick="clearCompendium\(\)">初始化<\/button>/);
  // 图鉴「自拍换官方照」移到底部操作区，与其它卡片「在地图上标记」同一行高度
  assert.match(html, /<div class="completionism-pin-actions">\s*<button onclick="setCompendiumToStock\(\)"/);
  assert.doesNotMatch(html, /completionism-row-actions">\s*<button onclick="setCompendiumToStock\(\)"/);
  assert.match(s.refreshCompletionismButtons.toString(), /button\[data-toggle-state\]/,
    '底部静态按钮不参与成对状态显隐与禁用');

  // 中英文词条
  assert.match(locale, /"解锁全部",\s*\n?"Unlock all"/);
  assert.match(locale, /"初始化",\s*\n?"Initialize"/);
  assert.match(locale, /"取消标记",\s*\n?"Remove pins"/);
  assert.match(css, /\.completionism-card button:disabled|\.completionism-row-actions button:disabled\{[^}]*opacity/);
});

test('BOTW 首页基本数值按行添加最大化/初始化按钮', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadBOTW(s);
  const SE = s.SavegameEditor;
  const html = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.css'), 'utf8');

  const statIds = ['number-rupees', 'number-mons', 'number-relic-gerudo', 'number-relic-goron',
    'number-relic-rito', 'select-max-hearts', 'select-max-stamina'];
  assert.equal((html.match(/class="ten columns stat-label-with-actions"/g) || []).length, 7, '7 个数值行各带按钮组');
  statIds.forEach(id => {
    assert.match(html, new RegExp(`onclick="SavegameEditor\\.maximizeBasicStat\\('${id}'\\)"`), `缺少 ${id} 最大化按钮`);
    assert.match(html, new RegExp(`onclick="SavegameEditor\\.initializeBasicStat\\('${id}'\\)"`), `缺少 ${id} 初始化按钮`);
    assert.match(html, new RegExp(`id="${id}"`), `缺少 ${id} 输入元素`);
  });
  assert.deepEqual(Object.keys(SE._basicStatSpecs).sort(), statIds.slice().sort(), '规格表恰好覆盖 7 个可编辑字段');
  assert.doesNotMatch(html, /maximizeBasicStat\('number-playtime'\)/, '只读游玩时长与复选框不添加按钮');
  // 游玩时长与王国之泪一致：纯数值显示（span），不再使用只读输入框，并移至游戏版本下方
  assert.doesNotMatch(html, /id="number-playtime"/, '游玩时长不再使用只读输入框');
  assert.match(html, /<div class="ten columns"><label>游玩时长<\/label><\/div>\s*<div class="two columns text-right"><span id="span-playtime"><\/span><\/div>/);
  const versionPos = html.indexOf('id="span-version"');
  const playtimePos = html.indexOf('id="span-playtime"');
  const rupeesPos = html.indexOf('id="number-rupees"');
  assert.ok(versionPos > 0 && playtimePos > versionPos && playtimePos < rupeesPos,
    '游玩时长紧随游戏版本之后、位于卢比之前');
  const botwJs = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.js'), 'utf8');
  assert.match(botwJs, /setValue\('playtime',this\._timeToString\(tempFile\.readU32\(this\.Offsets\.PLAYTIME\)\)\)/,
    '读档通过 span-playtime 写入格式化时长');
  assert.match(css, /\.stat-label-with-actions\{[^}]*justify-content:space-between/);
  assert.match(css, /\.stat-row-actions \.text-button\{[^}]*text-decoration:underline/);
  ['relic-gerudo', 'relic-goron', 'relic-rito'].forEach(id => {
    assert.match(html, new RegExp(`<div class="two columns"><input id="number-${id}" class="full-width" type="text" /></div>`),
      id + ' 采用与其他数值框一致的宽度列，不再使用 small');
  });

  // 最大心下拉最小约束为 3 颗心：删除 1/2 颗心选项，加载异常低值时抬升到下限
  const botwHeartsSelect = html.slice(html.indexOf('<select id="select-max-hearts"'), html.indexOf('</select>', html.indexOf('<select id="select-max-hearts"')));
  assert.match(botwHeartsSelect, /<select id="select-max-hearts"[^>]*>\s*<option value="12">3 颗心<\/option>/);
  assert.doesNotMatch(botwHeartsSelect, /value="(?:4|8)"/, '不存在 1/2 颗心选项');
  assert.match(SE.load.toString(), /Math\.max\(12, tempFile\.readU32\(this\.Offsets\.MAX_HEARTS\)\)/);

  // 逐项交互：输入框与下拉框各自独立生效
  s.Event = function (type, opts) { this.type = type; this.bubbles = !!(opts && opts.bubbles); };
  const elements = {};
  statIds.forEach(id => {
    const el = s._makeEl(id.startsWith('select-') ? 'select' : 'input');
    el.dispatchEvent = function (evt) { this.dispatch(evt.type, evt); };
    elements[id] = el;
    s._elements[id] = el;
  });
  elements['select-max-hearts'].options = [{ value: '12' }, { value: '120' }];
  elements['select-max-stamina'].options = [
    { value: '1148846080' }, { value: '1161527296' }, { value: '1342177279' }
  ];
  const changed = [];
  statIds.forEach(id => elements[id].addEventListener('change', () => changed.push(id)));

  SE.maximizeBasicStat('number-rupees');
  assert.equal(elements['number-rupees'].value, '999999');
  assert.equal(elements['number-mons'].value, '', '未点击行不受影响');
  assert.deepEqual(changed, ['number-rupees'], '仅触发对应字段 change');
  SE.initializeBasicStat('number-rupees');
  assert.equal(elements['number-rupees'].value, '0');

  SE.maximizeBasicStat('number-mons');
  assert.equal(elements['number-mons'].value, '999999');
  SE.initializeBasicStat('number-mons');
  assert.equal(elements['number-mons'].value, '0');

  ['number-relic-gerudo', 'number-relic-goron', 'number-relic-rito'].forEach(id => {
    SE.maximizeBasicStat(id);
    assert.equal(elements[id].value, '3', id + ' 最大化为正常上限 3 次');
    SE.initializeBasicStat(id);
    assert.equal(elements[id].value, '0', id + ' 初始化为未获得技能的 0 次');
  });

  SE.maximizeBasicStat('select-max-hearts');
  assert.equal(elements['select-max-hearts'].value, '120', '最大心最大化 30 颗心');
  SE.initializeBasicStat('select-max-hearts');
  assert.equal(elements['select-max-hearts'].value, '12', '最大心初始化 3 颗心');
  // 最大精力：无限精力作为手动可选项，最大化仍限定 3 圈
  const botwStaminaSelect = html.slice(html.indexOf('<select id="select-max-stamina"'), html.indexOf('</select>', html.indexOf('<select id="select-max-stamina"')));
  assert.match(botwStaminaSelect, /<option value="1161527296">3 圈<\/option>\s*<option value="1342177279">\*无限<\/option>/, '无限精力位于 3 圈之后作为手动可选项');
  assert.match(fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.locale.js'), 'utf8'), /\[\s*"\*无限",\s*"\*Infinite"\s*\]/, '无限精力英文文案为 *Infinite');
  assert.equal(SE._basicStatSpecs['select-max-stamina'].maxValue, '1161527296', '最大精力最大化上限为 3 圈');
  assert.match(SE._setBasicStatField.toString(), /maximize && typeof spec\.maxValue==='string'/, '最大化优先采用 maxValue 规格');
  SE.maximizeBasicStat('select-max-stamina');
  assert.equal(elements['select-max-stamina'].value, '1161527296', '最大精力最大化 3 圈，不选末项无限精力');
  SE.initializeBasicStat('select-max-stamina');
  assert.equal(elements['select-max-stamina'].value, '1148846080', '最大精力初始化 1 圈');
  elements['select-max-stamina'].value = '1342177279';
  assert.equal(elements['select-max-stamina'].value, '1342177279', '无限精力可手动选取');
});

test('BOTW 完成度操作与地图标记弹出右下角提示', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadBOTW(s);
  const SE = s.SavegameEditor;
  const js = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.css'), 'utf8');
  const toasts = [];
  s._ = m => m;
  s.BOTWScoreCalculator = { calculate() { return 0; } };
  SE.showToast = m => toasts.push(String(m));
  ['koroks', 'defeated-hinox', 'defeated-talus', 'defeated-molduga'].forEach(name => {
    const el = s.document.register('number-' + name, 'input');
    el.value = '0';
  });

  s.visitAllLocations();
  assert.match(toasts.pop(), /^已探索 \d+ 个未知地点$/, '解锁全部地点给出数量提示');
  s.clearLocations();
  assert.match(toasts.pop(), /^已清除 \d+ 个已探索地点$/, '初始化地点给出清除数量提示');
  s.defeatAllHinox();
  assert.match(toasts.pop(), /^已击败 \d+ 只西诺克斯$/, '解锁全部西诺克斯给出提示');
  s.clearDefeatedHinox();
  assert.match(toasts.pop(), /^已清除 \d+ 只西诺克斯$/, '初始化西诺克斯给出提示');
  s.defeatAllTalus();
  assert.match(toasts.pop(), /^已击败 \d+ 只岩石巨人$/);
  s.clearDefeatedTalus();
  assert.match(toasts.pop(), /^已清除 \d+ 只岩石巨人$/);
  s.defeatAllMolduga();
  assert.match(toasts.pop(), /^已击败 \d+ 只莫尔德拉吉克$/);
  s.clearDefeatedMolduga();
  assert.match(toasts.pop(), /^已清除 \d+ 只莫尔德拉吉克$/);
  s.unlockAllCompendium();
  assert.ok(toasts.length && /图鉴/.test(toasts.pop()), '解锁全部图鉴给出提示');
  s.clearCompendium();
  assert.match(toasts.pop(), /^已清除 \d+ 个图鉴条目$/, '初始化图鉴给出清除数量提示');
  s.clearMapPins();
  assert.match(toasts.pop(), /^已移除 \d+ 个地图标记$/, '移除所有地图标记给出提示');

  // 克洛格与标记操作同样调用统一提示入口
  for (const fn of ['unlockKoroks', 'clearKoroks', 'addKoroksToMap', 'addHinoxToMap', 'addTalusToMap',
    'addMoldugaToMap', 'addLocationsToMap', 'removeKoroksMapPins', 'removeHinoxMapPins',
    'removeTalusMapPins', 'removeMoldugaMapPins', 'removeLocationsMapPins']) {
    assert.match(js, new RegExp('function ' + fn + '\\([^)]*\\)\\{[\\s\\S]*?_showCompletionToast|function ' + fn + '\\([^)]*\\)\\{[\\s\\S]*?addToMap'),
      fn + ' 应给出提示');
  }
  assert.match(js, /function _showCompletionToast\(message\)\{[\s\S]*?SavegameEditor\.showToast\(message\)/);
  assert.match(js, /function _toastMapPinsAdded\(n, what\)\{[\s\S]*?地图标记数量已达上限/);
  assert.match(css, /#toasts-container\{position:fixed;bottom:10px;right:10px/);

  // 「移除所有地图标记」按钮同步王国之泪的移除标记图标
  const html = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  assert.match(html, /<button class="small" onclick="clearMapPins\(\)"><img src="assets\/octicons\/octicon_pin_slash\.svg" loading="lazy" class="octicon"[^>]*\/> 移除所有地图标记<\/button>/);
  assert.ok(fs.existsSync(path.join(ROOT, 'zelda-botw/assets/octicons/octicon_pin_slash.svg')), '图标资源已同步到 BOTW');
  assert.match(css, /\.octicon\{[^}]*vertical-align:middle[^}]*max-height:24px/);
});

test('TOTK 存档风险提示弹窗中文文案与按钮风格', () => {
  const shared = fs.readFileSync(path.join(ROOT, 'savegame-editor.js'), 'utf8');
  const js = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');
  const zh = fs.readFileSync(path.join(ROOT, 'zelda-totk/locale/zelda-totk.locale.zh.js'), 'utf8');
  const css = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.css'), 'utf8');
  const html = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');

  // 公共库生成的提示按钮带 .btn 类，TOTK 中呈现与其它按钮一致的样式（BOTW 全局 button 样式不受影响）
  assert.match(shared, /understandButton\.className='btn'/, '提示按钮使用统一的 btn 样式类');
  assert.match(css, /\.btn\{[^}]*min-width:120px[^}]*padding:6px 12px/);
  // TOTK 按当前语言本地化风险提示文案与按钮，并在公共库 load 创建弹窗后再次应用
  const localize = js.slice(js.indexOf('var _localizeDialogButtons=function(){'), js.indexOf('MarcDialogs.alert=function'));
  assert.match(localize, /getElementById\('dialog-warning'\)/, '定位公共库风险提示弹窗');
  assert.match(localize, /warningDialog\.firstChild\.nodeValue=_\([^)]*Use this tool at your own risk/);
  assert.match(localize, /understandButton\.textContent=_\([^)]*I understand/);
  assert.match(localize, /understandButton\.className='btn'/);
  assert.match(js, /window\.addEventListener\('load', _localizeDialogButtons/);
  // 中文文案与旷野之息一致
  assert.match(zh, /'Use this tool at your own risk\. By using it, you are responsible of any data lost\.':'本工具使用风险自负。使用即表示你需自行承担任何数据丢失的责任。'/);
  assert.match(zh, /'I understand':'我明白了'/);
  assert.match(html, /savegame-editor\.js\?version=8/);
});

test('BOTW 自定义新增功能中英字库完整（英文版不再残留中文）', () => {
  const dir = path.join(ROOT, 'zelda-botw');
  const code = fs.readFileSync(path.join(dir, 'zelda-botw.locale.js'), 'utf8');
  const doc = {
    readyState: 'loading', title: '', documentElement: { setAttribute() {} }, body: null,
    addEventListener() {}, getElementById() { return null; }, querySelectorAll() { return []; },
    createElement() {
      return {
        style: {}, setAttribute() {}, addEventListener() {},
        querySelector() { return { addEventListener() {}, value: 'en' }; },
        innerHTML: ''
      };
    },
    createTreeWalker() { return { nextNode() { return null; } }; }
  };
  const ctx = {
    window: { addEventListener() {}, localStorage: { getItem() { return null; }, setItem() {} } },
    document: doc,
    NodeFilter: { SHOW_TEXT: 4 },
    localStorage: { getItem() { return null; }, setItem() {} },
    console: { log() {}, warn() {}, error() {} },
    CustomEvent: function () {}
  };
  ctx.window.document = doc;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  ctx.BOTW_I18N.set('en');
  const t = ctx.BOTW_I18N.t;

  // 首页每行的「最大化 / 初始化」按钮与列表提示等均应译成英文
  assert.equal(t('最大化'), 'Maximize');
  assert.equal(t('初始化'), 'Initialize');
  assert.equal(t('存档槽位 #'), 'Save slot #');
  assert.equal(t('批量修改特性…（先勾选）'), 'Batch change modifier... (select first)');
  assert.equal(t(' 件官方不可染色已跳过'), ' non-dyeable armor pieces skipped');
  // 英文切回中文同样有效
  ctx.BOTW_I18N.set('zh');
  assert.equal(ctx.BOTW_I18N.t('Maximize'), '最大化');
  assert.equal(ctx.BOTW_I18N.t('Initialize'), '初始化');
  ctx.BOTW_I18N.set('en');

  // 全量扫描：自定义 JS 里所有中文 _() 文案、HTML 静态文本与属性都必须有英文译文
  const zhRe = /[\u4e00-\u9fff]/;
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.js') &&
    !/locale|master-var-zh|\.data|icons|locations|durability|hashes|score/.test(f));
  const missing = new Set();
  for (const f of files) {
    let s = fs.readFileSync(path.join(dir, f), 'utf8');
    s = s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
    for (const m of s.matchAll(/_\(\s*(["'])((?:(?!\1|\n).)*)\1\s*\)/g)) {
      const k = m[2];
      if (zhRe.test(k) && t(k) === k) missing.add(k);
    }
  }
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  for (const m of html.matchAll(/>([^<>]+)</g)) {
    const k = m[1].trim();
    if (!zhRe.test(k)) continue;
    const dec = k.replace(/&ndash;/g, '–');
    if (t(dec) === dec && t(k) === k) missing.add(k);
  }
  for (const m of html.matchAll(/(?:placeholder|title|alt|data-tooltip)="([^"]*)"/g)) {
    const k = m[1].trim();
    if (zhRe.test(k) && t(k) === k) missing.add(k);
  }
  assert.deepEqual([...missing], [], '以下中文文案缺少英文译词：' + [...missing].join(' | '));
  // indexCell 标题走词典，不硬编码中文
  const js = fs.readFileSync(path.join(dir, 'zelda-botw.js'), 'utf8');
  assert.match(js, /indexCell\.title=_\(['"]存档槽位 #['"]\)\+i/);
  const locale = fs.readFileSync(path.join(dir, 'zelda-botw.locale.js'), 'utf8');
  assert.match(locale, /\["最大化","Maximize"\]/);
  assert.ok(fs.readFileSync(path.join(dir, 'index.html'), 'utf8').includes('zelda-botw.locale.js?v=2026123104'));
});

test('TOTK 自定义新增字库中英文分开维护且键一一对应', () => {
  const dir = path.join(ROOT, 'zelda-totk');
  function loadLocale(file) {
    const res = {};
    const ctx = { Locale: { add(lang, obj) { res[lang] = obj; } }, console: { log() {}, warn() {}, error() {} } };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(dir, file), 'utf8'), ctx);
    return res;
  }
  const zhAll = loadLocale('locale/zelda-totk.locale.zh.js');
  const enAll = loadLocale('locale/zelda-totk.locale.en.js');
  const zh = zhAll.zh, en = enAll.en;
  assert.ok(zh && en, 'zh 与 en 各为独立语言对象');

  // 中文字库中的每个键都必须在英文字库中显式存在（不能依赖回退），且英文值不含中文
  const missingInEn = Object.keys(zh).filter(k => !(k in en));
  assert.deepEqual(missingInEn, [], '英文字库缺少键：' + missingInEn.slice(0, 20).join(' | '));
  const cjk = Object.entries(en).filter(([, v]) => /[\u4e00-\u9fff]/.test(v));
  assert.deepEqual(cjk.map(([k]) => k), [], '英文字库值残留中文');

  // 自定义新增功能关键文案在中英两库中都存在
  for (const k of ['Maximize', 'Initialize', '%s map pins added', '%s koroks set as found',
    'Select save slot to edit', 'I understand', 'Link\'s position', 'Maximize durability']) {
    assert.ok(k in zh, 'zh 含 ' + k);
    assert.ok(k in en, 'en 含 ' + k);
  }
  assert.equal(zh['Maximize'], '最大化');
  assert.equal(en['Maximize'], 'Maximize');
  // 缓存版本已提升，确保加载新语言包
  assert.match(fs.readFileSync(path.join(dir, 'index.html'), 'utf8'), /zelda-totk\.locale\.js\?version=23/);
  assert.match(fs.readFileSync(path.join(dir, 'zelda-totk.locale.js'), 'utf8'), /\?v=2026123104/);
});

test('两款编辑器列表页与大师编辑器输入框/下拉框统一为材料列表页尺寸', () => {
  const botwDir = path.join(ROOT, 'zelda-botw');
  const totkDir = path.join(ROOT, 'zelda-totk');
  const botwCss = fs.readFileSync(path.join(botwDir, 'zelda-botw.css'), 'utf8');
  const totkCss = fs.readFileSync(path.join(totkDir, 'zelda-totk.css'), 'utf8');
  const botwHtml = fs.readFileSync(path.join(botwDir, 'index.html'), 'utf8');
  const totkHtml = fs.readFileSync(path.join(totkDir, 'index.html'), 'utf8');

  // 基准：旷野之息材料列表页数量框 = 142.5px 宽（两列网格 291px、列间距 6px）
  const botwRowRule = botwCss.match(/\.row-items \.columns\.c4,\s*\n\.row-items-header \.columns\.c4\{([^}]*)\}/);
  assert.ok(botwRowRule, 'BOTW 列表行右侧编辑列固定宽度规则存在');
  assert.match(botwRowRule[1], /flex:0 0 291px/);
  assert.match(botwRowRule[1], /width:291px/);
  // BOTW 未驯服马匹单字段同样落在右列（142.5px），不跨整行拉宽
  assert.match(botwCss, /\.horse-row-untamed \.horse-untamed-inputs \.row-inputs-cell\{grid-column:2 \/ 3\}/);
  // BOTW 大师编辑器筛选/搜索/翻页与表格输入框统一 142.5px
  const botwMaster = botwCss.match(/#tab-master input\[type=text\],\s*\n#tab-master input\[type=number\],\s*\n#tab-master select\{([^}]*)\}/);
  assert.ok(botwMaster, 'BOTW 大师编辑器控件尺寸规则存在');
  assert.match(botwMaster[1], /width:142\.5px !important/);
  assert.match(botwMaster[1], /max-width:142\.5px !important/);
  // BOTW 批量特性/染色下拉统一尺寸
  assert.match(botwCss, /#add-item-button \.batch-modifier-select\{[^}]*width:142\.5px;[^}]*min-width:142\.5px;[^}]*max-width:142\.5px/);

  // TOTK 列表行右侧编辑区固定 291px（两列各 142.5px），不再按内容 186/147/129 自适应
  const totkRow = totkCss.match(/\.row-item-right\{([^}]*)\}/);
  assert.ok(totkRow, 'TOTK 列表行右侧编辑区规则存在');
  assert.match(totkRow[1], /flex:0 0 291px/);
  assert.match(totkRow[1], /width:291px/);
  assert.doesNotMatch(totkCss, /\.row-item-right\{[^}]*max-width:300px/);
  assert.doesNotMatch(totkCss, /\.row-item-right\.row-item-right-horses\{[^}]*max-width:430px/);
  // 单字段行落在右列（与旷野之息材料列表页数量框一致），不再跨满两列 291px
  assert.match(totkCss, /\.row-item-right>div>\*:only-child\{\s*grid-column:2 \/ 3\s*\}/);
  // TOTK 大师编辑器（含 inline 400px / 160px 覆盖）统一 142.5px
  const totkMaster = totkCss.match(/#tab-master input\[type=text\],\s*\n#tab-master input\[type=number\],\s*\n#tab-master select\{([^}]*)\}/);
  assert.ok(totkMaster, 'TOTK 大师编辑器控件尺寸规则存在');
  assert.match(totkMaster[1], /width:142\.5px !important/);
  assert.match(totkMaster[1], /max-width:142\.5px !important/);
  assert.doesNotMatch(totkHtml, /id="input-custom-filter"[^>]*style="width:400px"/);
  // TOTK 批量下拉（特性/余料/料理等）统一 142.5px，覆盖原 104–150px 的紧凑尺寸
  assert.match(totkCss, /\.category-batch-bar select\.batch-select\{[^}]*width:142\.5px;[^}]*min-width:142\.5px;[^}]*max-width:142\.5px/);
  assert.match(totkCss, /\.category-section>\.text-center select\.batch-select\{[^}]*width:142\.5px;[^}]*font-size:100%/);

  // 资源版本号已提升，确保浏览器加载新样式
  assert.match(botwHtml, /zelda-botw\.css\?v=2026123104/);
  assert.match(totkHtml, /zelda-totk\.css\?version=25/);
});

test('TOTK 简体中文覆盖全部下拉物品 ID，英文名称不再残留', () => {
  const dir = path.join(ROOT, 'zelda-totk');
  function loadLocale(file) {
    const res = {};
    const ctx = { Locale: { add(lang, obj) { res[lang] = obj; } } };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(dir, file), 'utf8'), ctx);
    return res;
  }
  const zh = loadLocale('locale/zelda-totk.locale.zh.js').zh;
  const en = loadLocale('locale/zelda-totk.locale.en.js').en;
  assert.ok(zh && en);

  /* 收集各分类下拉列表的数据源 ID */
  const catalogIds = new Set();
  for (const file of ['zelda-totk.class.equipment.js', 'zelda-totk.class.armor.js',
    'zelda-totk.class.item.js', 'zelda-totk.class.horse.js']) {
    const lines = fs.readFileSync(path.join(dir, file), 'utf8').split('\n');
    let inAvailability = false, inList = false;
    for (const line of lines) {
      if (/(?:Equipment|Item)\.AVAILABILITY\s*=\s*\{/.test(line)) { inAvailability = true; continue; }
      if (/^(?:Armor|Horse)\.AVAILABILITY\s*=\s*\[/.test(line)) { inList = true; continue; }
      if (inAvailability && /^\s*'(\w+)'\s*:\s*\[/.test(line)) { inList = true; continue; }
      if (inAvailability && /^\s*\}/.test(line)) { inAvailability = false; inList = false; continue; }
      if (!inList) continue;
      const code = line.split('//')[0];
      for (const m of code.matchAll(/['"]([A-Za-z0-9_]+)['"]/g)) catalogIds.add(m[1]);
      if (/^\s*\]/.test(code)) inList = false;
    }
  }
  assert.ok(catalogIds.size > 1400, '已收集完整物品目录');
  const untranslated = [...catalogIds].filter(id => !zh[id] || zh[id] === id);
  assert.deepEqual(untranslated, [], '简体中文仍缺失：' + untranslated.slice(0, 20).join(' | '));

  /* 新增中文字库键在英文字库中均有对应条目，保持中英键一一对应 */
  const missingInEn = Object.keys(zh).filter(k => !(k in en));
  assert.deepEqual(missingInEn, [], '英文字库缺少键：' + missingInEn.slice(0, 20).join(' | '));

  /* 截图中出现的代表性未译 ID 逐项核对 */
  assert.equal(zh['Weapon_Sword_071'], '*大师之剑 (剧情版)');
  assert.equal(zh['Demo910_Torch'], '*塞尔达的火炬 (替代版)');
  assert.equal(zh['Weapon_Bow_016_Event'], '*飞燕弓 (剧情版)');
  assert.equal(zh['Weapon_Shield_001_NoBurned'], '*木盾 (丝菜米的小屋)');
  assert.equal(zh['DgnObj_BeamDevice_Static'], '*神庙光束发射器');
  assert.equal(zh['Armor_1036_Lower'], '*古代勇者之魂·裤子 (无法获取)');
  assert.equal(zh['BoarMeat'], '*敌人营地肉');
  assert.equal(zh['Obj_SubstituteCloth_57'], '*新增布料 (v1.4-1)');
  assert.equal(zh['Obj_Album'], '相册');
  assert.equal(zh['GameRomHorse'], '*默认马匹');
  assert.match(fs.readFileSync(path.join(dir, 'zelda-totk.locale.js'), 'utf8'), /\?v=2026123104/);
});

test('关闭存档后可再次载入同一文件（清空 file 输入值，修复 Safari 二次加载失效）', () => {
  const s = createSandbox();
  const dragzone = s.document.register('dragzone', 'div');
  const editor = s.document.register('the-editor', 'div');
  const toolbar = s.document.register('toolbar', 'div');
  const fileInput = s.document.register('file-load', 'input');
  editor.style.display = 'block';
  dragzone.style.display = 'none';
  fileInput.value = 'C:\\fakepath\\game_data.sav';

  let received = null, valueAtBegin = null;
  s._beginFileLoad = file => { received = file; valueAtBegin = fakeInput.value; return {}; };
  const file = { name: 'game_data.sav', size: 1024 };
  var fakeInput = {
    value: 'C:\\fakepath\\game_data.sav',
    files: [file]
  };
  s.loadSavegameFromInput(fakeInput);
  assert.equal(received, file, '应把捕获到的文件对象传给加载流程');
  assert.equal(valueAtBegin, '', '调用加载前 input 值已被清空');
  assert.equal(fakeInput.value, '', '选择同一文件后再次触发 change 的关键');

  // 关闭存档时也清空 file 输入并恢复载入界面
  let unloaded = false;
  s.SavegameEditor = { unload() { unloaded = true; } };
  fileInput.value = 'C:\\fakepath\\game_data.sav';
  s.closeFile();
  assert.equal(fileInput.value, '');
  assert.equal(dragzone.style.display, 'block');
  assert.equal(editor.style.display, 'none');
  assert.equal(toolbar.style.display, 'none');
  assert.equal(unloaded, true);

  // 两个页面的共享库版本已递增（强制刷新缓存）
  const fs2 = fs;
  const botwHtml = fs2.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  const totkHtml = fs2.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  assert.match(botwHtml, /savegame-editor\.js\?v=2026123105/);
  assert.match(totkHtml, /savegame-editor\.js\?version=8/);
});

test('代码审查修复：重要物品冲突回退清理、触屏下拉重建与资源版本号', () => {
  const totk = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');
  const totkHtml = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  const botwHtml = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  const pins = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.map-pins-editor.js'), 'utf8');

  // editItemEnd 冲突时不得提前 return：弹层、标签与 currentEditingItem 必须统一回收
  const editEnd = totk.match(/editItemEnd:function\(newId\)\{([\s\S]*?)\n\t\},\n\tfilterDropdownItems/);
  assert.ok(editEnd, '应能定位 editItemEnd');
  assert.doesNotMatch(editEnd[1], /\breturn\s*;/, '冲突分支不得提前 return');
  assert.match(editEnd[1], /_isKeyItemConflict\(newId, currentEditingItem\)/);
  assert.match(editEnd[1], /removeChild\(this\.itemFilterInput\.parentElement\)/);
  assert.match(editEnd[1], /currentEditingItem=null;/);

  // 触屏原生 select：重要物品每次重建选项；change 校验冲突；blur 对空 currentEditingItem 保护
  assert.match(totk, /var mustRebuild=this\.itemChangeDropdown\.lastCategory!==currentEditingItem\.category\s*\n\s*\|\| currentEditingItem\.category==='key';/);
  assert.match(totk, /if\(oldId!==this\.value && currentEditingItem\.category==='key' && SavegameEditor\._isKeyItemConflict\(this\.value, currentEditingItem\)\)\{\s*\n\s*this\.value=oldId;/);
  assert.match(totk, /this\.itemChangeDropdown\.addEventListener\('blur', function\(\)\{(?:(?!\}\);)[\s\S])*?if\(!currentEditingItem\)\s*\n\s*return;/);

  // 资源版本号：completism / horse / zelda-totk / 地图标记弹窗
  assert.match(totkHtml, /zelda-totk\.js\?version=44/);
  assert.match(totkHtml, /zelda-totk\.class\.horse\.js\?version=5/);
  assert.match(totkHtml, /zelda-totk\.completism\.js\?version=4/);
  assert.match(botwHtml, /zelda-botw\.map-pins-editor\.js\?v=2026123103/);

  // 地图标记弹窗：导入读取失败提示 + 语言切换保留已修改高亮
  assert.match(pins, /reader\.onerror=function\(\)\{/);
  assert.match(pins, /changed=new Array\(state\.count\)\.fill\(false\)/);
  assert.match(pins, /return \{icons:icons, positions:positions, changed:changed\};/);
});


test('TOTK 神庙初始化同步扣除通关证与 GUID 容错', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadTOTK(s);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.completism.js'), 'utf8'), s, { filename: 'zelda-totk.completism.js' });

  const C = s.Completism;
  const hashes = s.CompletismHashes.SHRINES_STATUS;
  const offsets = s.SavegameEditor._getOffsetsByHashes(hashes);
  assert.equal(typeof offsets[hashes[0]], 'number', '示例存档应能定位神庙状态哈希');
  const hidden = s.hash('Hidden');
  const clear = s.hash('Clear');
  // 统一置为 Hidden 后构造 3 个已通关神庙与 5 个通关证
  hashes.forEach(h => s.tempFile.writeU32(offsets[h], hidden));
  for (let i = 0; i < 3; i++) s.tempFile.writeU32(offsets[hashes[i]], clear);
  assert.equal(C.countShrinesClear(), 3);

  const seal = { id: 'Obj_DungeonClearSeal', quantity: 5 };
  let rowUpdated = 0;
  s.Pouch = { updateItemRow() { rowUpdated++; } };
  const keyBag = {
    items: [seal],
    findItemById(id) { return this.items.find(it => it.id === id) || null; }
  };
  s.SavegameEditor.pouches = { key: keyBag };
  s.SavegameEditor.refreshCounterShrinesFound = () => {};
  s.SavegameEditor.refreshCounterShrinesClear = () => {};
  s.UI = { toast() {} };

  C.resetShrinesAsFound();
  assert.equal(C.countShrinesClear(), 0, '已通关神庙全部复位为 Hidden');
  for (let i = 0; i < 3; i++) assert.equal(s.tempFile.readU32(offsets[hashes[i]]), hidden);
  assert.equal(seal.quantity, 2, '按复位前 Clear 数量扣除 3 个通关证');
  assert.equal(rowUpdated, 1, '通关证仍有剩余时刷新背包行');
  assert.equal(s.tempFile.readU32(offsets[hashes[3]]), hidden, '原本未通关的神庙保持 Hidden');

  // 通关证不足时扣至 0 并从背包移除，不出现负数
  hashes.forEach(h => s.tempFile.writeU32(offsets[h], hidden));
  s.tempFile.writeU32(offsets[hashes[0]], clear);
  const seal2 = { id: 'Obj_DungeonClearSeal', quantity: 1 };
  keyBag.items = [seal2];
  let removedItem = null;
  s.SavegameEditor._removeItem = (cat, item) => {
    removedItem = { cat, item };
    keyBag.items = keyBag.items.filter(it => it !== item);
  };
  C.resetShrinesAsFound();
  assert.equal(seal2.quantity, 0);
  assert.ok(removedItem && removedItem.cat === 'key' && removedItem.item === seal2, '数量归零后从背包移除');

  // GUID 容错：非法字符串跳过并记录错误，不影响有效 GUID 的移除与计数
  s.SavegameEditor.guidsArray = [BigInt(123), BigInt(456)];
  let saved = 0;
  s.SavegameEditor._saveGuidsArray = () => { saved++; };
  s.SavegameEditor._findGuid = g => g === BigInt(123);
  assert.doesNotThrow(() => C._removeGuids(['not-a-guid', '123']));
  assert.deepEqual(s.SavegameEditor.guidsArray, [BigInt(456)]);
  assert.equal(saved, 1);
  assert.equal(C._countGuids(['bad-guid', '123']), 1);
});

test('BOTW 重复英文译文在中英往返切换后保持各自原文案', () => {
  const makeTextNode = value => ({ nodeValue: value, parentElement: { nodeName: 'SPAN' } });
  const nodes = [makeTextNode('已在地图上添加'), makeTextNode('已添加')];
  const attrs = { title: '已在地图上添加 ', placeholder: '已添加 ' };
  const attrEl = {
    getAttribute(name) { return name in attrs ? attrs[name] : null; },
    setAttribute(name, value) { attrs[name] = value; }
  };
  const doc = {
    readyState: 'loading',
    title: '已在地图上添加',
    documentElement: { setAttribute() {} },
    body: {},
    addEventListener() {},
    getElementById() { return null; },
    querySelectorAll() { return [attrEl]; },
    createElement() {
      return {
        style: {}, setAttribute() {}, addEventListener() {},
        querySelector() { return { addEventListener() {}, value: 'en' }; },
        innerHTML: ''
      };
    },
    createTreeWalker() {
      let i = 0;
      return { nextNode() { return i < nodes.length ? nodes[i++] : null; } };
    }
  };
  const ctx = {
    window: { addEventListener() {}, localStorage: { getItem() { return null; }, setItem() {} } },
    document: doc,
    NodeFilter: { SHOW_TEXT: 4 },
    localStorage: { getItem() { return null; }, setItem() {} },
    console: { log() {}, warn() {}, error() {} },
    CustomEvent: function () {}
  };
  ctx.window.document = doc;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.locale.js'), 'utf8'), ctx);

  ctx.BOTW_I18N.set('en');
  assert.equal(nodes[0].nodeValue, 'Added');
  assert.equal(nodes[1].nodeValue, 'Added');
  assert.equal(doc.title, 'Added');
  assert.equal(attrs.title, 'Added ');
  assert.equal(attrs.placeholder, 'Added ');

  ctx.BOTW_I18N.set('zh');
  assert.equal(nodes[0].nodeValue, '已在地图上添加', '多对一重复译文切回中文时恢复各节点原词');
  assert.equal(nodes[1].nodeValue, '已添加');
  assert.equal(doc.title, '已在地图上添加');
  assert.equal(attrs.title, '已在地图上添加 ', '属性中的尾随空格与原文案同样保留');
  assert.equal(attrs.placeholder, '已添加 ');

  ctx.BOTW_I18N.set('en');
  assert.equal(nodes[0].nodeValue, 'Added');
  assert.equal(doc.title, 'Added');

  // 外部脚本更新文本节点后，再切换语言应基于新内容翻译而不是旧缓存
  nodes[0].nodeValue = '最大化';
  ctx.BOTW_I18N.set('zh');
  assert.equal(nodes[0].nodeValue, '最大化');
  ctx.BOTW_I18N.set('en');
  assert.equal(nodes[0].nodeValue, 'Maximize');
});

test('代码审查第二轮修复：弹窗纯文本、窄屏布局与蓝图预览隐私说明', () => {
  const shared = fs.readFileSync(path.join(ROOT, 'savegame-editor.js'), 'utf8');
  const botwCss = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.css'), 'utf8');
  const totkCss = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.css'), 'utf8');
  const botwHtml = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');
  const totkHtml = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  const totkZh = fs.readFileSync(path.join(ROOT, 'zelda-totk/locale/zelda-totk.locale.zh.js'), 'utf8');
  const totkEn = fs.readFileSync(path.join(ROOT, 'zelda-totk/locale/zelda-totk.locale.en.js'), 'utf8');
  const completism = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.completism.js'), 'utf8');

  // 公共弹窗改为纯文本写入，避免拼接的异常信息触发 HTML 注入
  assert.match(shared, /alertDialog\.msg\.textContent=msg/);
  assert.match(shared, /confirmDialog\.msg\.textContent=msg/);
  assert.doesNotMatch(shared, /msg\.innerHTML=/);

  // 窄屏布局：坐标组可收缩、TOTK 地图标记行折行、BOTW 大师表格容器内横向滚动
  assert.match(botwCss, /@media only screen and \(max-width:961px\) and \(min-width:722px\)\{\s*\.coord-inputs\{flex:0 1 var\(--coord-group-w\)\}/);
  assert.match(totkCss, /@media only screen and \(max-width:961px\) and \(min-width:722px\)\{\s*\.coord-inputs\{flex:0 1 var\(--coord-group-w\)\}/);
  assert.match(totkHtml, /<div class="row mb-10 map-pins-row">/);
  assert.match(totkCss, /@media only screen and \(max-width:481px\)\{[\s\S]*?\.map-pins-row\{flex-wrap:wrap;justify-content:center;gap:8px\}/);
  assert.match(botwCss, /\.master-table-wrap\{[^}]*overflow-x:auto/);
  assert.match(botwHtml, /<div class="master-table-wrap">\s*<table id="table"><\/table>\s*<\/div>/);

  assert.match(botwCss, /@media only screen and \(max-width:400px\)\{\s*\.dialog\{min-width:0;width:calc\(100vw - 20px\);box-sizing:border-box\}/);
  assert.match(totkCss, /@media only screen and \(max-width:400px\)\{\s*\.dialog\{min-width:0;width:calc\(100vw - 20px\);box-sizing:border-box\}/);

  // 蓝图预览隐私说明：界面明示数据会发送到第三方服务，中英文案齐全
  const note = 'Preview sends the selected blueprint data to the third-party service blehditor.ssmvc.org.';
  assert.ok(totkHtml.includes('data-translate="' + note + '"'), '界面添加蓝图预览外发说明');
  assert.ok(totkZh.includes("'" + note + "':'预览会将所选蓝图数据发送至第三方服务 blehditor.ssmvc.org。'"), '中文字库含隐私说明');
  assert.ok(totkEn.includes("'" + note + "':'" + note + "'"), '英文字库含隐私说明');

  // 地图标记弹窗在存档重新加载（tempFile 尚无数据）期间安全跳过
  const pinsSrc = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.map-pins-editor.js'), 'utf8');
  assert.match(pinsSrc, /!tempFile \|\| !tempFile\._u8array \|\| typeof iterateMapPins!=='function'/);

  // 神庙初始化扣除通关证与 GUID 容错实现
  assert.match(completism, /_normalizeGuid:function\(guid\)\{/);
  assert.match(completism, /var cleared=this\._reset\(CompletismHashes\.SHRINES_STATUS, 'Hidden', 'Clear'\);/);
  assert.match(completism, /this\._removeItemQuantity\('Obj_DungeonClearSeal', cleared\);/);
});

test('代码审查第三轮修复：BOTW 属性数组越界写保护、大师编辑器同步与筛选容错', () => {
  const botw = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.js'), 'utf8');
  const master = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.master.js'), 'utf8');
  const shared = fs.readFileSync(path.join(ROOT, 'savegame-editor.js'), 'utf8');
  const totk = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');

  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadBOTW(s);
  const ed = s.SavegameEditor;
  assert.equal(JSON.stringify(ed.Constants.EQUIPMENT_CAPACITY), JSON.stringify({ weapons: 20, bows: 14, shields: 20 }));
  assert.match(botw, /EQUIPMENT_CAPACITY:\{weapons:20, bows:14, shields:20\}/);
  // 清零与写回不得再按 MAX_ITEMS 遍历 FLAGS/FLAGSV 数组
  assert.doesNotMatch(botw, /for\(var p=0; p<(?:self|SavegameEditor)\.Constants\.MAX_ITEMS; p\+\+\)\{\s*\n\s*tempFile\.writeU32\((?:self|SavegameEditor)\.Offsets\['FLAGS_/);

  const flagKeys = ['FLAGS_WEAPON', 'FLAGS_BOW', 'FLAGS_SHIELD', 'FLAGSV_WEAPON', 'FLAGSV_BOW', 'FLAGSV_SHIELD'];
  const capByFlag = {
    FLAGS_WEAPON: 'weapons', FLAGSV_WEAPON: 'weapons',
    FLAGS_BOW: 'bows', FLAGSV_BOW: 'bows',
    FLAGS_SHIELD: 'shields', FLAGSV_SHIELD: 'shields'
  };
  const allowed = [
    [ed.Offsets.ITEMS, ed.Offsets.ITEMS + ed.Constants.MAX_ITEMS * 0x80],
    [ed.Offsets.ITEMS_QUANTITY, ed.Offsets.ITEMS_QUANTITY + ed.Constants.MAX_ITEMS * 8]
  ];
  for (const f of flagKeys)
    allowed.push([ed.Offsets[f], ed.Offsets[f] + ed.Constants.EQUIPMENT_CAPACITY[capByFlag[f]] * 8]);
  const firstDiffOutside = (a, b) => {
    assert.equal(a.length, b.length);
    for (let i = 0; i < a.length; i++) {
      if (a[i] === b[i]) continue;
      if (allowed.some(([start, end]) => i >= start && i < end)) continue;
      return i;
    }
    return -1;
  };

  // 按名称删除不存在的物品：除物品/数量/装备属性区外不得改动任何字节（越界清零会覆盖其它哈希变量）
  ed._flushToBuffer = function () {};
  const beforeRemove = Buffer.from(s.tempFile._u8array);
  assert.equal(ed._removeItemsByNames(['__NoSuchItem__']), 0);
  const afterRemove = Buffer.from(s.tempFile._u8array);
  assert.equal(firstDiffOutside(beforeRemove, afterRemove), -1, '不得越界清零 FLAGS/FLAGSV 之后的其它变量');

  // 批量删除（deleteSelected）：同样只允许改动物品、数量与容量内的属性槽位
  s.MarcDialogs.confirm = (msg, cb) => cb();
  ed._getSelectedItemIndexes = () => [0];
  ed.load = () => {};
  ed.onRowSelectChange = () => {};
  ed._clearHorseRefsToTack = () => {};
  s.showTab = () => {};
  const beforeDelete = Buffer.from(s.tempFile._u8array);
  ed.deleteSelected('weapons');
  const afterDelete = Buffer.from(s.tempFile._u8array);
  assert.equal(firstDiffOutside(beforeDelete, afterDelete), -1, '批量删除不得越界清零属性数组之外的变量');

  // 大师编辑器切换：进入前 flush 主界面，离开后按缓冲重载主界面
  assert.match(botw, /if\(newTab==='master' && previousTab && previousTab!=='master'[\s\S]{0,400}?SavegameEditor\._flushToBuffer\(\)/);
  assert.match(botw, /if\(previousTab==='master' && newTab!=='master'[\s\S]{0,600}?SavegameEditor\.load\(\)/);

  // 大师编辑器非法正则按普通文本转义搜索，不再抛 SyntaxError
  const s2 = createSandbox();
  sandboxlessMarcFile = s2.MarcFile;
  loadBOTW(s2);
  s2.document.register('select-filters', 'select');
  s2.document.register('input-custom-filter', 'input').value = '[invalid(';
  let capturedRegex = null;
  s2.BOTWMasterEditor.filterHashes = function (rx) { capturedRegex = rx; };
  assert.doesNotThrow(() => s2.BOTWMasterEditor.refreshResults());
  assert.ok(capturedRegex, '应把非法正则转义后交给 filterHashes');
  assert.equal(Object.prototype.toString.call(capturedRegex), '[object RegExp]');
  assert.equal(capturedRegex.source, '\\[invalid\\(');

  // 原生 alert 统一为站内本地化弹窗，调试日志已清理
  assert.doesNotMatch(shared, /(?<![\w.])alert\('Unexpected error: can/);
  assert.match(shared, /MarcDialogs\.alert\(typeof _==='function'\? _\('Unexpected error: can\\'t download example savegame'\)/);
  assert.doesNotMatch(shared, /console\.log\("a"\)/);
  assert.doesNotMatch(master, /(?<![\w.])alert\('出错了：无法下载哈希文件'\)/);
  assert.match(master, /MarcDialogs\.alert\(_\('出错了：无法下载哈希文件'\)\)/);

  // TotK 大师页签保存不再丢失主界面修改；死代码已移除
  assert.match(totk, /_flushUiToBuffer:function\(\)\{/);
  assert.match(totk, /save:function\(\)\{\s*\n\s*if\(UI\.getCurrentTab\(\)==='master'\)\s*\n\s*return;\s*\n\s*this\._flushUiToBuffer\(\);/);
  assert.match(totk, /if\(newTab==='master' && previousTab && previousTab!=='master'[\s\S]{0,500}?sge\._flushUiToBuffer\(\)/);
  assert.match(totk, /if\(previousTab==='master' && newTab!=='master'[\s\S]{0,600}?sge\.load\(\)/);
  assert.doesNotMatch(totk, /showSavegameIndex/);
});

test('代码审查第三轮修复：TOTK 缺哈希完成度容错、主界面缓冲刷新与 Pouch/变量防御', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadTOTK(s);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.completism.js'), 'utf8'), s, { filename: 'zelda-totk.completism.js' });
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.class.pouch.js'), 'utf8'), s, { filename: 'zelda-totk.class.pouch.js' });

  // 完成度统计/置位遇缺失哈希时跳过而不是抛错
  const origGetOffsets = s.SavegameEditor._getOffsetsByHashes;
  s.SavegameEditor._getOffsetsByHashes = () => ({});
  assert.doesNotThrow(() => s.Completism._count([0xdeadbeef]));
  assert.equal(s.Completism._count([0xdeadbeef]), 0);
  assert.equal(s.Completism._set([0xdeadbeef]), 0);
  s.SavegameEditor._getOffsetsByHashes = origGetOffsets;

  // 主界面数值可写入缓冲（进入 master 前与 save 共用同一实现）
  const ed = s.SavegameEditor;
  ed._getOffsets();
  s.getValue = field => ({
    'rupees': 777, 'max-hearts': 40, 'max-stamina': 100, 'max-battery': 3, 'pony-points': 5,
    'pouch-size-swords': 20, 'pouch-size-bows': 14, 'pouch-size-shields': 20,
    'pos-x': 1.5, 'pos-y': 2.5, 'pos-z': 3.5
  })[field];
  let pouchSaved = 0;
  let pinsSaved = 0;
  ed.pouches = { key: { save() { pouchSaved++; } }, weapons: { save() {} } };
  ed.mapPins = [{ save() { pinsSaved++; } }];
  ed._flushUiToBuffer();
  assert.equal(s.tempFile.readU32(ed.Offsets['PlayerStatus.CurrentRupee']), 777);
  assert.equal(s.tempFile.readU32(ed.Offsets['PlayerStatus.MaxLife']), 40);
  assert.equal(pouchSaved, 1);
  assert.equal(pinsSaved, 1);

  // Pouch.remove 拦截负索引/非整数/undefined
  const fakePouch = { items: [{ id: 'a' }, { id: 'b' }], category: 'test' };
  for (const bad of [-1, 1.5, undefined, NaN, 2]) {
    assert.equal(s.Pouch.prototype.remove.call(fakePouch, bad), false, `非法索引 ${String(bad)} 应返回 false`);
  }
  assert.equal(fakePouch.items.length, 2, '非法索引不得误删任何物品');
  assert.equal(s.Pouch.prototype.remove.call(fakePouch, 0).id, 'a');
  assert.equal(fakePouch.items.length, 1);

  // 其他低风险修复与缓存版本
  const pouchSrc = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.class.pouch.js'), 'utf8');
  assert.match(pouchSrc, /if\(type==='UInt'\)\{/);
  assert.doesNotMatch(pouchSrc, /type==='Uint'/);
  const vars = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.variables.js'), 'utf8');
  assert.doesNotMatch(vars, /\.val\(this\.value\)/);
  const master = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.master.js'), 'utf8');
  assert.doesNotMatch(master, /(?<![\w.])alert\('Unexpected error: can/);
  assert.match(master, /this\.value='';/);
  const totkHtml = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  assert.match(totkHtml, /lib\/fflate\.min\.js\?version=1/);
});

test('TOTK 料理页删除按钮与其他分类页统一：文案「删除所选」并显示已选数量', () => {
  const batch = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.batch.js'), 'utf8');
  const totkHtml = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  const zh = fs.readFileSync(path.join(ROOT, 'zelda-totk/locale/zelda-totk.locale.zh.js'), 'utf8');

  // 料理页专用工具条不再为删除按钮使用单独的文案/类名
  assert.doesNotMatch(batch, /food-delete/);
  assert.doesNotMatch(batch, /catId==='food'\)\? _\('Delete'\)/);
  assert.equal((batch.match(/buttonDelete\.className='btn btn-danger batch-delete';/g) || []).length, 2,
    '料理页与通用工具条的删除按钮类名应完全一致');
  assert.equal((batch.match(/buttonDelete\.setAttribute\('data-translate', 'Delete selected'\);/g) || []).length, 2);
  assert.equal((batch.match(/buttonDelete\.innerText=_+\('Delete selected'\);/g) || []).length, 2);

  // 刷新时统一显示「删除所选 (N)」，不再对料理页特殊处理
  assert.match(batch, /deleteButton\.innerText=_+\('Delete selected'\)\+\(count>0\? ' \('\+count\+'\)':''\);/);
  assert.ok(zh.includes("'Delete selected':'删除所选'"), '中文字库需包含删除所选文案');

  // 资源缓存版本已随脚本更新
  assert.match(totkHtml, /zelda-totk\.batch\.js\?version=40/);
});

test('BOTW 马匹页删除所选按钮显示已选数量', () => {
  const s = createSandbox();
  loadBOTW(s);
  const SE = s.SavegameEditor;

  const boxes = [true, true, false].map(checked => {
    const row = s._makeEl('div');
    row.style.display = '';
    const box = s._makeEl('input');
    box.checked = checked;
    box.closest = sel => sel === '.horse-row' ? row : null;
    return box;
  });
  s.document.querySelectorAll = sel => sel === '#tab-horses .horse-check' ? boxes : [];
  const master = s.document.register('horse-select-all', 'input');
  const del = s.document.register('horse-delete-selected', 'button');

  SE.syncHorseSelection();
  assert.equal(del.innerText, '删除所选 (2)');
  assert.equal(del.disabled, false);
  assert.equal(master.indeterminate, true);

  boxes[0].checked = false;
  boxes[1].checked = false;
  SE.syncHorseSelection();
  assert.equal(del.innerText, '删除所选');
  assert.equal(del.disabled, true);
  assert.equal(master.indeterminate, false);

  // 全选后恢复计数
  SE.selectAllHorses();
  assert.equal(del.innerText, '删除所选 (3)');
});

test('两款编辑器右下角提示层级为页面最高', () => {
  const targets = [
    ['savegame-editors/zelda-botw/zelda-botw.css', 'zelda-botw/index.html', /zelda-botw\.css\?v=(\d+)/],
    ['savegame-editors/zelda-totk/zelda-totk.css', 'zelda-totk/index.html', /zelda-totk\.css\?version=(\d+)/]
  ];
  for (const [cssPath, htmlPath, linkRe] of targets) {
    const css = fs.readFileSync(path.join(__dirname, '..', cssPath), 'utf8');
    const containerRule = css.match(/#toasts-container\{([^}]*)\}/);
    assert.ok(containerRule, cssPath + ' 缺少 #toasts-container 规则');
    assert.match(containerRule[1], /position:\s*fixed/, cssPath + ' 的提示容器必须固定定位');
    const zMatch = containerRule[1].match(/z-index:\s*(\d+)/);
    assert.ok(zMatch, cssPath + ' 的 #toasts-container 必须显式设置 z-index');
    const toastZ = Number(zMatch[1]);

    // 页面中所有其它 z-index 都必须低于提示容器（提示显示在对话框、菜单、工具条之上）
    const others = [...css.matchAll(/z-index:\s*(\d+)/g)]
      .map(m => Number(m[1]))
      .filter(v => v !== toastZ);
    for (const v of others) {
      assert.ok(v < toastZ, `${cssPath} 存在 z-index:${v} 高于提示容器 z-index:${toastZ}`);
    }
    // Toast 子元素自身不再设置 z-index（非定位元素上的 z-index 无效，层级由容器统一承担）
    const toastRule = css.match(/#toasts-container\s+\.toast\{([^}]*)\}/);
    assert.ok(toastRule, cssPath + ' 缺少 .toast 规则');
    assert.doesNotMatch(toastRule[1], /z-index/, cssPath + ' 的 .toast 不应单独设置 z-index');

    // 静态资源引用带缓存版本号
    const html = fs.readFileSync(path.join(__dirname, '..', 'savegame-editors', htmlPath), 'utf8');
    assert.match(html, linkRe);
  }
});

test('BOTW 大师编辑器页签保存时不回写主界面旧值', () => {
  const s = createSandbox();
  loadBOTW(s);
  const SE = s.SavegameEditor;

  let flushed = 0;
  SE._flushToBuffer = function () { flushed++; };

  const off = SE.Offsets.RUPEES;
  /* 模拟大师编辑器直接把哈希值写入内存缓冲 */
  s.tempFile.writeU32(off, 123456);

  /* 大师页签保存：跳过主界面 DOM 回写，保留缓冲区里的大师修改 */
  s.currentTab = 'master';
  SE.save();
  assert.equal(flushed, 0, 'master 页签下 save() 不得调用 _flushToBuffer');
  assert.equal(s.tempFile.readU32(off), 123456);

  /* 主界面页签保存：仍需正常回写 */
  s.currentTab = 'home';
  SE.save();
  assert.equal(flushed, 1);

  /* 静态资源引用带缓存版本号 */
  const html = fs.readFileSync(path.join(__dirname, '..', 'savegame-editors/zelda-botw/index.html'), 'utf8');
  assert.match(html, /zelda-botw\.js\?v=2026123107/);
});

test('本地化文本改走纯文本写入，语言包不含 HTML 标记或字符实体', () => {
  const totkLoader = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.locale.js'), 'utf8');
  const totkJs = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');
  const totkVars = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.variables.js'), 'utf8');
  const totkMaster = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.master.js'), 'utf8');
  const botwJs = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.js'), 'utf8');
  const botwLocale = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.locale.js'), 'utf8');
  const botwMaster = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.master.js'), 'utf8');

  // TotK：data-translate 与启动页文案只写纯文本；结构 HTML 中的译文片段经过转义
  assert.match(totkLoader, /elem\.textContent=Locale\._\(elem\.getAttribute\('data-translate'\)\)/);
  assert.doesNotMatch(totkLoader, /elem\.innerHTML=Locale\._\(/);
  assert.doesNotMatch(totkLoader, /h1\.innerHTML=Locale\._/);
  assert.doesNotMatch(totkLoader, /label\.innerHTML=Locale\._/);
  assert.match(totkLoader, /_escapeHtml\(Locale\._\('Troubleshooting'\)\)/);
  assert.match(totkLoader, /browseButton\.appendChild\(document\.createTextNode\(' '\+Locale\._\('Browse'\)/);
  assert.match(totkLoader, /demoUnderline\.textContent=Locale\._\('Try an example savegame'\)/);
  assert.doesNotMatch(totkLoader, /innerHTML='<button class="close" onclick=/);
  // TotK 主脚本 / 变量 / 大师编辑器：翻译文本不再经 innerHTML 或 .html() 写入
  assert.doesNotMatch(totkJs, /\.innerHTML=_\(/);
  assert.doesNotMatch(totkJs, /\.html\(_\(/);
  assert.match(totkJs, /opt\.textContent=_\(itemList\[i\]\)/);
  assert.match(totkJs, /escapeHtml\(_\(['"]Are you sure you want to delete %s\?['"]\)\)\.replace\('%s'/);
  assert.match(totkJs, /escapeHtml\(_\(['"]Fixed necessary usability flags for %s['"]\)\)\.replace\('%s'/);
  assert.match(totkJs, /escapeHtml\(_\(['"]%s map pins added['"]\)\)\.replace\('%s'/);
  assert.match(totkJs, /\.text\(_\(['"]Accept['"]\)\)\.on\('click', _closeMyModal\)/);
  assert.match(totkJs, /\.text\(_\(['"]Cancel['"]\)\)\.on\('click', _closeMyModal\)/);
  assert.match(totkVars, /\.text\(\(typeof Locale!=='undefined' && typeof Locale\._==='function'\)\? Locale\._\(enumValues\[i\]\) : enumValues\[i\]\)/);
  assert.doesNotMatch(totkVars, /\.html\(\(typeof Locale/);
  assert.match(totkMaster, /\.text\(Locale\._\('Cancel'\)\)/);
  assert.match(totkMaster, /\.text\(Locale\._\(buttons\[i\]\.label\)\)/);
  assert.match(totkMaster, /\.text\(Locale\._\('Save'\)\)/);
  assert.match(totkMaster, /\$\('#modal-hash-editor-header'\)\.text\(modalTitle\)/);
  assert.doesNotMatch(totkMaster, /\.html\(Locale\._\(/);
  // BotW：启动文案用 DOM 节点拼接，按钮用 textContent；语言选择器同样用 DOM 搭建
  assert.match(botwJs, /browseButton\.appendChild\(document\.createTextNode\(' '\+_\(['"]浏览['"]\)\+' '\+getSavegameAllNames\(\)\)\)/);
  assert.match(botwJs, /demoUnderline\.textContent=_\(['"]使用示例存档['"]\)/);
  assert.match(botwJs, /understandButton\.textContent=_\(['"]我明白了['"]\)/);
  assert.match(botwJs, /button\.textContent=_\(['"]接受['"]\)/);
  assert.match(botwJs, /buttons\[0\]\.textContent=_\(['"]接受['"]\)/);
  assert.match(botwJs, /buttons\[1\]\.textContent=_\(['"]取消['"]\)/);
  assert.doesNotMatch(botwJs, /\.innerHTML=_\(['"](浏览|或将文件拖到这里|想试试看吗|我明白了|接受|取消)/);
  assert.doesNotMatch(botwJs, /demoMessage\.innerHTML|dragMessage\.innerHTML/);
  assert.match(botwLocale, /langLabel\.textContent=_translate\(['"]语言['"]\)/);
  assert.match(botwLocale, /optZh\.textContent=_translate\(['"]中文（简体）['"]\)/);
  assert.doesNotMatch(botwLocale, /block\.innerHTML='<label/);
  assert.match(botwMaster, /option\.textContent=String\(i\+1\)/);
  assert.doesNotMatch(botwMaster, /option\.innerHTML=i\+1/);

  // 全部 TotK 语言包：译文不含 HTML 标签或字符实体，走 textContent 不会丢字形或被解析
  const localeDir = path.join(ROOT, 'zelda-totk/locale');
  for (const file of fs.readdirSync(localeDir).filter(f => f.endsWith('.js'))) {
    const res = {};
    const ctx = { Locale: { add(lang, obj) { res[lang] = obj; } }, console: { log() {}, warn() {}, error() {} } };
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(localeDir, file), 'utf8'), ctx);
    for (const [lang, dict] of Object.entries(res)) {
      for (const [k, v] of Object.entries(dict)) {
        if (typeof v !== 'string') continue;
        assert.doesNotMatch(v, /[<>]/, file + '[' + lang + '] ' + k + ' 含 HTML 标记');
        assert.doesNotMatch(v, /&(?:[a-zA-Z][a-zA-Z0-9]*|#\d+|#x[0-9a-fA-F]+);/, file + '[' + lang + '] ' + k + ' 含 HTML 实体');
      }
    }
  }
});

test('MarcDialogs 移动端 history 基础状态与 popstate 容错', () => {
  const shared = fs.readFileSync(path.join(ROOT, 'savegame-editor.js'), 'utf8');
  function makeCtx(ua) {
    const elements = {}, winListeners = {}, docListeners = {}, historyLog = [];
    function el(tag) {
      const e = {
        nodeName: (tag || 'div').toUpperCase(), style: {}, className: '', children: [], listeners: {}, id: '', type: '',
        appendChild(c) { this.children.push(c); c.parentElement = this; if (c.id) elements[c.id] = c; return c; },
        removeChild(c) { this.children = this.children.filter(x => x !== c); return c; },
        addEventListener(t, f) { (this.listeners[t] = this.listeners[t] || []).push(f); },
        attachEvent() {}, querySelectorAll() { return []; }, querySelector() { return null; },
        getElementsByTagName() { return []; }, setAttribute() {}, removeAttribute() {}, focus() { this.focused = true; },
        getBoundingClientRect() { return { left: 0, top: 0 }; }
      };
      return e;
    }
    const history = {
      state: null,
      replaceState(st) { historyLog.push(['replace', st]); this.state = st; },
      pushState(st) { historyLog.push(['push', st]); this.state = st; },
      go(n) { historyLog.push(['go', n]); }
    };
    const documentStub = {
      body: el('body'), head: el('head'), documentElement: { clientLeft: 0, clientTop: 0, clientWidth: 800, clientHeight: 600, scrollLeft: 0, scrollTop: 0, setAttribute() {} },
      createElement: el, createElementNS: () => el('a'),
      getElementById(id) { return elements[id] || null; },
      addEventListener(t, f) { (docListeners[t] = docListeners[t] || []).push(f); },
      querySelectorAll() { return []; }, querySelector() { return null; }, setAttribute() {}
    };
    const windowStub = {
      addEventListener(t, f) { (winListeners[t] = winListeners[t] || []).push(f); },
      document: documentStub, history, location: { protocol: 'file:' }, pageXOffset: 0, pageYOffset: 0
    };
    const ctx = {
      window: windowStub, document: documentStub, history, navigator: { userAgent: ua || 'Mozilla/5.0 (Linux; Android 13)' },
      console: { log() {}, warn() {}, error() {} },
      Uint8Array, DataView, ArrayBuffer, TextEncoder, TextDecoder, setTimeout, clearTimeout, requestAnimationFrame: fn => fn(),
      Blob: function (parts) { this.parts = parts; }, FileReader: function () {}, MouseEvent: function () {},
      Image: function () {}, URL: { createObjectURL() { return 'blob:x'; }, revokeObjectURL() {} }, webkitURL: null,
      localStorage: { getItem() { return null; }, setItem() {} },
      addEventListener(t, f) { (winListeners[t] = winListeners[t] || []).push(f); },
      SavegameEditor: { Filename: 'game_data.sav' },
      _elements: elements, _winListeners: winListeners, _docListeners: docListeners, _historyLog: historyLog
    };
    ctx.self = ctx;
    vm.createContext(ctx);
    vm.runInContext(shared, ctx, { filename: 'savegame-editor.js' });
    return ctx;
  }

  // 首次打开发生在 load 之前（history.state 为 null）：先写入基础记录再 push
  const ctx = makeCtx();
  const MD = ctx.MarcDialogs;
  assert.ok(MD && typeof MD.open === 'function' && typeof MD.close === 'function');
  MD.alert('first');
  assert.equal(JSON.stringify(ctx._historyLog.slice(0, 2)), JSON.stringify([['replace', { myDialog: false }], ['push', { myDialog: 'quick-alert' }]]));
  const alertDialog = ctx._elements['dialog-quick-alert'];
  assert.ok(alertDialog, '应创建 quick-alert 弹窗');
  assert.equal(alertDialog.msg.textContent, 'first');
  assert.match(alertDialog.className, /active/);

  // popstate 收到 null 状态不得抛错，并按关闭处理
  ctx.history.state = null;
  assert.doesNotThrow(() => ctx._winListeners.popstate.forEach(fn => fn({ state: null })));
  assert.doesNotMatch(alertDialog.className, /active/);
  // 回到基础记录（myDialog:false）同样关闭当前弹窗
  MD.alert('second');
  ctx._winListeners.popstate.forEach(fn => fn({ state: { myDialog: false } }));
  assert.doesNotMatch(alertDialog.className, /active/);

  // load 后已有基础状态时不重复 replace；打开弹窗仅 push，关闭按钮走 history.go(-1)
  const ctx2 = makeCtx();
  ctx2._winListeners.load.forEach(fn => fn());
  assert.equal(JSON.stringify(ctx2._historyLog), JSON.stringify([['replace', { myDialog: false }]]));
  ctx2.MarcDialogs.alert('x');
  assert.equal(JSON.stringify(ctx2._historyLog[ctx2._historyLog.length - 1]), JSON.stringify(['push', { myDialog: 'quick-alert' }]));
  const dialog2 = ctx2._elements['dialog-quick-alert'];
  dialog2.buttons.children[0].listeners.click[0]();
  assert.equal(JSON.stringify(ctx2._historyLog[ctx2._historyLog.length - 1]), JSON.stringify(['go', -1]));
  assert.doesNotMatch(dialog2.className, /active/, '移动端关闭应同步隐藏弹窗，不等异步 popstate');

  // 移动端：关闭后立即打开新弹窗，异步到达的 popstate 不得把新弹窗误关
  const ctx4 = makeCtx();
  ctx4._winListeners.load.forEach(fn => fn());
  const firePop = state => {
    ctx4.history.state = state;
    ctx4._winListeners.popstate.forEach(fn => fn({ state }));
  };
  ctx4.MarcDialogs.alert('A');
  const dialogA = ctx4._elements['dialog-quick-alert'];
  assert.match(dialogA.className, /active/);
  ctx4.MarcDialogs.close(); // 同步隐藏 + 发起异步 history.go(-1)
  assert.doesNotMatch(dialogA.className, /active/);
  assert.equal(JSON.stringify(ctx4._historyLog[ctx4._historyLog.length - 1]), JSON.stringify(['go', -1]));
  const logAfterClose = ctx4._historyLog.length;

  ctx4.MarcDialogs.alert('B'); // 回退尚未完成时立即打开新弹窗：不得写入即将被移除的记录
  assert.equal(ctx4._historyLog.length, logAfterClose, '回退期间打开新弹窗不得立即写入 history');
  const dialogB = ctx4._elements['dialog-quick-alert'];
  assert.equal(dialogB.msg.textContent, 'B');
  assert.match(dialogB.className, /active/);

  firePop({ myDialog: false }); // 之前 close() 的 history.go(-1) 此时才到达
  assert.match(dialogB.className, /active/, '迟到的 popstate 不得关闭回退期间新打开的弹窗');
  assert.equal(JSON.stringify(ctx4._historyLog[ctx4._historyLog.length - 1]), JSON.stringify(['push', { myDialog: 'quick-alert' }]),
    '回退完成后应为新弹窗补写历史记录');

  // 关闭新弹窗后到达的 popstate 不应再补写历史
  ctx4.MarcDialogs.close();
  assert.doesNotMatch(dialogB.className, /active/);
  const logBeforeFinalPop = ctx4._historyLog.length;
  firePop({ myDialog: false });
  assert.equal(ctx4._historyLog.length, logBeforeFinalPop, '无弹窗时回退到达不得补写历史');

  // 回退期间打开又关闭：不再发起多余的 history.go(-1)（否则会离开本页）
  ctx4.MarcDialogs.alert('C');
  ctx4.MarcDialogs.close();
  const logBeforeReopen = ctx4._historyLog.length;
  ctx4.MarcDialogs.alert('D');
  const dialogD = ctx4._elements['dialog-quick-alert'];
  assert.match(dialogD.className, /active/);
  ctx4.MarcDialogs.close();
  assert.doesNotMatch(dialogD.className, /active/);
  assert.equal(ctx4._historyLog.length, logBeforeReopen, '回退期间打开又关闭的弹窗不得额外发起 history.go(-1)');
  firePop({ myDialog: false });
  assert.doesNotMatch(dialogD.className, /active/);

  // 桌面端（不支持 history 模式）：不写历史状态，关闭时直接移除 active
  const ctx3 = makeCtx('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0)');
  ctx3.MarcDialogs.alert('desktop');
  const dialog3 = ctx3._elements['dialog-quick-alert'];
  assert.match(dialog3.className, /active/);
  assert.equal(ctx3._historyLog.length, 0);
  ctx3.MarcDialogs.close();
  assert.doesNotMatch(dialog3.className, /active/);
});

test('AutoBuilder 按需读取存储槽生成摘要，结果与完整读取一致', () => {
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadTOTK(s);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.class.autobuilder.js'), 'utf8'), s, { filename: 'zelda-totk.class.autobuilder.js' });
  const ab = s.AutoBuilder;
  assert.equal(typeof ab.describeStorageSlot, 'function');
  const indexes = s.SavegameEditor.readU32Array('AutoBuilder.Draft.Content.Index');
  assert.ok(indexes.length > 0);
  for (let storage = 0; storage < indexes.length; storage++) {
    const logical = indexes[storage];
    if (logical >= 30) continue; // 空槽为 -1（U32 读出为 0xFFFFFFFF）
    const expected = JSON.stringify(ab.describeCai(s.SavegameEditor.readBinaryArray('AutoBuilder.Draft.Content.CombinedActorInfo', storage)));
    assert.equal(JSON.stringify(ab.describeStorageSlot(storage)), expected, 'storage ' + storage);
    assert.equal(JSON.stringify(ab.describeLogical(logical)), expected, 'logical ' + logical);
  }
  assert.equal(ab.describeStorageSlot(-1), null);
  assert.equal(ab.describeStorageSlot(NaN), null);
  assert.equal(ab.describeLogical(999), null);

  // 不再经过 readSingle/readBinaryArray/readVector3FArray 读取整个槽位
  let heavyReads = 0;
  s.SavegameEditor.readBinaryArray = () => { heavyReads++; return []; };
  s.SavegameEditor.readVector3FArray = () => { heavyReads++; return []; };
  ab.describeStorageSlot(0);
  ab.describeLogical(0);
  assert.equal(heavyReads, 0);

  // 界面刷新改用轻量摘要读取
  const src = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.class.autobuilder.js'), 'utf8');
  assert.match(src, /var desc=storage!==-1\? AutoBuilder\.describeStorageSlot\(storage\) : null;/);
  assert.match(src, /var desc=\(storage!==-1\)\? AutoBuilder\.describeStorageSlot\(storage\) : null;/);
});

test('TOTK 经验统计循环变量局部化；两款编辑器大师页签保存语义一致', () => {
  const exp = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.exp-calculator.js'), 'utf8');
  assert.equal((exp.match(/for\(var actorName in this\.SCALING_DATA\)/g) || []).length, 2);
  assert.doesNotMatch(exp, /for\(actorName in/);

  const totk = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');
  const botw = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.js'), 'utf8');
  const shared = fs.readFileSync(path.join(ROOT, 'savegame-editor.js'), 'utf8');
  assert.match(totk, /if\(UI\.getCurrentTab\(\)==='master'\)\s*\n\s*return;\s*\n\s*this\._flushUiToBuffer\(\);/);
  assert.doesNotMatch(totk, /if\(UI\.getCurrentTab\(\)==='master'\)\s*\n\s*return false;/);
  assert.match(botw, /save:function\(\)\{\s*\n\s*if\(currentTab==='master'\)\s*\n\s*return;\s*\n\s*this\._flushToBuffer\(\);/);
  // 公共保存流程不依赖 save() 返回值：两款在 master 页签跳过主界面回写后，缓冲仍会被导出
  assert.match(shared, /SavegameEditor\.save\(\);\s*\n\s*tempFile\.save\(\);/);
});

test('BotW 字面量翻译键均有对应词条（含全角标点）', () => {
  const dir = path.join(ROOT, 'zelda-botw');
  const src = fs.readFileSync(path.join(dir, 'zelda-botw.locale.js'), 'utf8');
  const doc = {
    readyState: 'loading', title: '', documentElement: { setAttribute() {} }, body: null,
    addEventListener() {}, getElementById() { return null; }, querySelectorAll() { return []; },
    createElement() {
      return {
        style: {}, setAttribute() {}, addEventListener() {},
        querySelector() { return { addEventListener() {}, value: 'en' }; }, innerHTML: ''
      };
    },
    createTreeWalker() { return { nextNode() { return null; } }; }
  };
  const ctx = {
    window: { addEventListener() {}, localStorage: { getItem() { return null; }, setItem() {} } },
    document: doc, NodeFilter: { SHOW_TEXT: 4 }, localStorage: { getItem() { return null; }, setItem() {} },
    console: { log() {}, warn() {}, error() {} }, CustomEvent: function () {}
  };
  ctx.window.document = doc;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  ctx.BOTW_I18N.set('en');
  assert.equal(ctx.BOTW_I18N.t('，'), ', ');

  const keys = new Set();
  const files = ['zelda-botw.js', 'zelda-botw.master.js', 'zelda-botw.map-pins-editor.js', 'zelda-botw.locale.js'];
  for (const f of files) {
    let code = fs.readFileSync(path.join(dir, f), 'utf8');
    code = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/[^\n]*/g, '$1');
    for (const re of [/_\(\s*(["'])((?:(?!\1|\n).)*)\1\s*\)/g, /_translate\(\s*(["'])((?:(?!\1|\n).)*)\1\s*\)/g]) {
      for (const m of code.matchAll(re)) {
        if (/[\u4e00-\u9fff]/.test(m[2])) keys.add(m[2]);
      }
    }
  }
  assert.ok(keys.size > 100, '应收集到全部中文字面量文案');
  const missing = [...keys].filter(k => !ctx.BOTW_I18N.hasPair(k));
  assert.deepEqual(missing, [], '以下源码文案在 PAIRS 中没有对应词条：' + missing.slice(0, 20).join(' | '));
});

test('清理残留存档槽 UI，地图标记保存只写改动槽位', () => {
  const totkHtml = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  const totkCss = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.css'), 'utf8');
  const totkJs = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');
  assert.doesNotMatch(totkHtml, /dialog-savegameindex|container-savegameslots/);
  assert.doesNotMatch(totkCss, /container-savegameslots/);
  assert.doesNotMatch(totkJs, /pos-map|pos-maptype/);
  assert.match(totkJs, /_flushUiToBuffer:function\(\)\{[\s\S]*?PlayerStatus\.SavePos/);

  const pins = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.map-pins-editor.js'), 'utf8');
  assert.match(pins, /body\.addEventListener\('change', markChanged\);/);
  assert.match(pins, /body\.addEventListener\('input', markChanged\);/);
  assert.match(pins, /if\(!values\.changed\[i\]\)\s*\n\s*continue;/);
  assert.match(pins, /var selectIdx=parseInt\(selects\[k\]\.getAttribute\('data-pin-icon'\), 10\);/);
});


test('TOTK 地图标记子编辑器不再覆盖主界面未保存的标记修改', () => {
  const totk = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');
  const clickHead = totk.indexOf("$('#map-pins-edit').on('click', function(){");
  const miniCall = totk.indexOf('TOTKMasterEditor.mini(', clickHead);
  assert.ok(clickHead !== -1 && miniCall !== -1);
  const between = totk.slice(clickHead, miniCall);
  assert.match(between, /SavegameEditor\._flushUiToBuffer\(\)/, '打开地图标记子编辑器前必须先把主界面内存修改写回缓冲');
  const onSaveStart = totk.indexOf("_('Map pins editor'),");
  assert.ok(onSaveStart !== -1);
  const onSaveBlock = totk.slice(onSaveStart, onSaveStart + 420);
  assert.match(onSaveBlock, /SavegameEditor\.refreshCounterMapPins\(\)/);
  assert.doesNotMatch(onSaveBlock, /SavegameEditor\.mapPins\s*=\s*MapPin\.readAll\(\)/, '子编辑器保存回调不得用旧缓冲覆盖内存中的地图标记');
  const html = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  assert.match(html, /zelda-totk\.js\?version=44/);

  // 行为：主界面添加/清除标记后 flush，再按缓冲重读仍保持一致
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadTOTK(s);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.coordinates.js'), 'utf8'), s, { filename: 'zelda-totk.coordinates.js' });
  const htmlSrc = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  for (const id of htmlSrc.matchAll(/id="([^"]+)"/g)) s.document.register(id[1], 'select');
  s.SavegameEditor.pouches = {};
  s.UI = { getCurrentTab: () => 'home', toast() {} };
  s.tempFile.save = function () {};
  s.SavegameEditor.mapPins = s.MapPin.readAll();
  const before = s.MapPin.count(s.SavegameEditor.mapPins);

  let added = false;
  for (let i = 0; i < 60 && !added; i++) {
    added = s.SavegameEditor.addMapPin(s.MapPin.ICON_STAR, 5000 + i * 7.5, 3000 + i * 3.25, 10);
  }
  assert.equal(added, true, '示例存档应存在空闲地图标记槽位');
  assert.equal(s.MapPin.count(s.SavegameEditor.mapPins), before + 1);

  // 打开子编辑器前的 flush 必须把新增标记写入缓冲
  s.SavegameEditor._flushUiToBuffer();
  assert.equal(s.MapPin.count(s.MapPin.readAll()), before + 1, 'flush 后缓冲中的地图标记应与内存一致');

  // 清除全部标记后 flush，缓冲同步清空
  s.SavegameEditor.clearAllMapPins();
  assert.equal(s.MapPin.count(s.SavegameEditor.mapPins), 0);
  s.SavegameEditor._flushUiToBuffer();
  assert.equal(s.MapPin.count(s.MapPin.readAll()), 0, '清除后的地图标记应写回缓冲');
});

test('蓝图原地重载保留当前页签且不触发二次 load；清理料理批量死代码', () => {
  const totk = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');
  const batch = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.batch.js'), 'utf8');
  const totkHtml = fs.readFileSync(path.join(ROOT, 'zelda-totk/index.html'), 'utf8');
  const botwHtml = fs.readFileSync(path.join(ROOT, 'zelda-botw/index.html'), 'utf8');

  // 原地重建辅助函数：置标志后复用共享库载入流程，结束后（含异常）清除标志
  assert.ok(totk.includes(
    "var _keepTabOnReload=false;\n" +
    "function _reloadTempFileKeepingTab(){\n" +
    "\t_keepTabOnReload=true;\n" +
    "\ttry{\n" +
    "\t\t_tempFileLoadFunction();\n" +
    "\t}finally{\n" +
    "\t\t_keepTabOnReload=false;\n" +
    "\t}\n" +
    "}"
  ), '应提供保留页签的原地重建辅助函数');
  // 仅蓝图插入空槽、删除蓝图两处调用原地重建；不再直接调用 _tempFileLoadFunction
  assert.equal((totk.match(/_reloadTempFileKeepingTab\(\);/g) || []).length, 2, '两处蓝图整段修改均应走保留页签的重建');
  assert.equal((totk.match(/_tempFileLoadFunction\(\)/g) || []).length, 1, '只在重建辅助函数里调用一次 _tempFileLoadFunction');

  // load() 在 UI.reset() 之前记录重载前页签，末尾改走 reloadFromBuffer，不再无条件 showTab('home')
  const loadStart = totk.indexOf('\tload:function(){');
  const loadEnd = totk.indexOf('\tunload:function(){');
  assert.ok(loadStart !== -1 && loadEnd > loadStart, '应能定位 load');
  const loadBody = totk.slice(loadStart, loadEnd);
  assert.ok(loadBody.includes("var targetTab=_keepTabOnReload? UI.getCurrentTab() : null;\n\t\t_keepTabOnReload=false;"), '应读取并清除保留页签标志');
  assert.ok(loadBody.indexOf('var targetTab=') < loadBody.indexOf('UI.reset();'), '页签需在 UI.reset() 之前读取');
  assert.ok(loadBody.includes("UI.reloadFromBuffer(targetTab || 'home');"), 'load() 末尾应由 reloadFromBuffer 显示目标页签');
  assert.ok(!loadBody.includes("UI.showTab('home')"), 'load() 不得再硬编码跳回首页');

  // reloadFromBuffer 清空 currentTab，避免进入「离开大师编辑器重新载入」分支造成二次 load
  assert.ok(totk.includes(
    "reloadFromBuffer:function(newTab){\n" +
    "\t\t\tcurrentTab=null;\n" +
    "\t\t\t_showTab(newTab || 'home');\n" +
    "\t\t},"
  ), 'reloadFromBuffer 应先清空 currentTab 再切换目标页签');

  // 料理批量工具条已由 _buildFoodBatchBar 单独构建：_buildBatchBar 中不再保留不可达的 food 分支
  const genericStart = batch.indexOf('function _buildBatchBar(category){');
  const genericEnd = batch.indexOf('function _setFiniteAddButton');
  assert.ok(genericStart !== -1 && genericEnd > genericStart, '应能定位 _buildBatchBar');
  const genericBar = batch.slice(genericStart, genericEnd);
  assert.equal((genericBar.match(/category==='food'/g) || []).length, 1, '仅保留 _buildBatchBar 开头对料理页的提前分派');
  assert.doesNotMatch(genericBar, /'hearts'|'foodEffect'|Set heart recovery on selected dishes/);
  assert.equal((batch.match(/Set heart recovery on selected dishes/g) || []).length, 1, '料理心数下拉仅由专用工具条创建一次');

  // 改动资源的缓存版本已递增
  assert.match(totkHtml, /zelda-totk\.js\?version=44/);
  assert.match(totkHtml, /zelda-totk\.batch\.js\?version=40/);
  assert.match(totkHtml, /savegame-editor\.js\?version=8/);
  assert.match(botwHtml, /savegame-editor\.js\?v=2026123105/);
});

test('代码审查第四轮修复：BOTW 空洞物品栏删除/复制错位、TOTK 遗漏标记方向与马匹编辑回退', () => {
  // ===== BOTW：物品数组中间存在空洞时，删除/复制/按名移除不得错位改坏其它槽位 =====
  const s = createSandbox();
  sandboxlessMarcFile = s.MarcFile;
  loadBOTW(s);
  const ed = s.SavegameEditor;
  ed._flushToBuffer = () => {};
  ed._closeRowMenus = () => {};
  ed.load = () => {};
  ed.onRowSelectChange = () => {};
  ed._clearHorseRefsToTack = () => {};
  s.showTab = () => {};
  s.MarcDialogs.confirm = (msg, cb) => cb();
  s.MarcDialogs.close = () => {};
  assert.equal(ed._getEquipmentCategory('Weapon_Sword_001'), 'weapons');
  assert.equal(ed._getEquipmentCategory('Weapon_Sword_002'), 'weapons');
  const setFlag = (idx, f, v) => {
    s.tempFile.writeU32(ed.Offsets.FLAGS_WEAPON + idx * 8, f);
    s.tempFile.writeU32(ed.Offsets.FLAGSV_WEAPON + idx * 8, v);
  };
  const getFlag = (offset, idx) => s.tempFile.readU32(offset + idx * 8);
  function setupHole() {
    for (let i = 0; i < 6; i++) {
      ed._writeItemName(i, '');
      s.tempFile.writeU32(ed._getItemQuantityOffset(i), 0);
    }
    ed._writeItemName(0, 'Weapon_Sword_001');
    s.tempFile.writeU32(ed._getItemQuantityOffset(0), 10);
    ed._writeItemName(2, 'Weapon_Sword_002'); /* 槽位 1 保留为空，模拟 Mod/第三方编辑器产生的空洞 */
    s.tempFile.writeU32(ed._getItemQuantityOffset(2), 20);
    for (let i = 0; i < 4; i++) setFlag(i, 0, 0);
    setFlag(0, 0x1111, 0x2222);
    setFlag(1, 0x3333, 0x4444);
  }
  function assertSlot0Kept() {
    assert.equal(ed._loadItemName(0), 'Weapon_Sword_001');
    assert.equal(s.tempFile.readU32(ed._getItemQuantityOffset(0)), 10);
    assert.equal(getFlag(ed.Offsets.FLAGS_WEAPON, 0), 0x1111);
    assert.equal(getFlag(ed.Offsets.FLAGSV_WEAPON, 0), 0x2222);
  }

  // 单项删除空洞之后的槽位 2：旧实现会误清空槽位 1（空洞前最后一件物品）
  setupHole();
  ed.deleteItem(2);
  assertSlot0Kept();
  assert.equal(ed._loadItemName(2), '');
  assert.equal(s.tempFile.readU32(ed._getItemQuantityOffset(2)), 0);
  assert.equal(getFlag(ed.Offsets.FLAGS_WEAPON, 1), 0);

  // 批量删除：选中槽位 2（DOM 行号即槽位号）
  setupHole();
  ed._getSelectedItemIndexes = () => [2];
  ed.deleteSelected('weapons');
  assertSlot0Kept();
  assert.equal(ed._loadItemName(2), '');

  // 复制空洞之后的槽位 2：追加到末尾且附加属性序号正确
  setupHole();
  ed.duplicateItem(2);
  assert.equal(ed._loadItemName(0), 'Weapon_Sword_001');
  assert.equal(ed._loadItemName(1), 'Weapon_Sword_002');
  assert.equal(ed._loadItemName(2), 'Weapon_Sword_002');
  assert.equal(s.tempFile.readU32(ed._getItemQuantityOffset(0)), 10);
  assert.equal(s.tempFile.readU32(ed._getItemQuantityOffset(1)), 20);
  assert.equal(s.tempFile.readU32(ed._getItemQuantityOffset(2)), 20);
  assert.equal(getFlag(ed.Offsets.FLAGS_WEAPON, 0), 0x1111);
  assert.equal(getFlag(ed.Offsets.FLAGS_WEAPON, 1), 0x3333);
  assert.equal(getFlag(ed.Offsets.FLAGS_WEAPON, 2), 0x3333);
  assert.equal(getFlag(ed.Offsets.FLAGSV_WEAPON, 2), 0x4444);
  assert.equal(getFlag(ed.Offsets.FLAGS_WEAPON, 3), 0);

  // 按名称移除空洞之后的武器：槽位 0 必须保留
  setupHole();
  assert.equal(ed._removeItemsByNames(['Weapon_Sword_002']), 1);
  assertSlot0Kept();
  assert.equal(ed._loadItemName(1), '');

  // 一键补齐在空洞后跳过已占用槽位，不覆盖原有物品
  const botwSrc = fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.js'), 'utf8');
  assert.ok((botwSrc.match(/while\(slot<self\.Constants\.MAX_ITEMS && self\._loadItemName\(slot\)!==''\)/g) || []).length >= 4);
  assert.match(botwSrc, /_collectItemsSnapshot:function\(\)\{/);
  assert.match(botwSrc, /_rewriteItems:function\(items\)\{/);

  // ===== TOTK：神庙/树根「尚未通关/点亮」的遗漏点标记方向 =====
  const t = createSandbox();
  sandboxlessMarcFile = t.MarcFile;
  loadTOTK(t);
  for (const f of ['zelda-totk.coordinates.js', 'zelda-totk.completism.js', 'zelda-totk.class.pouch.js'])
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/' + f), 'utf8'), t, { filename: f });
  const ted = t.SavegameEditor;
  const th = t.hash;
  const flagHashes = [0x11111111, 0x22222222, 0x33333333];
  const offs = {};
  offs[flagHashes[0]] = 2048;
  offs[flagHashes[1]] = 2052;
  offs[flagHashes[2]] = 2056;
  ted._getOffsetsByHashes = () => offs;
  t.tempFile.writeU32(offs[flagHashes[0]], th('Clear'));
  t.tempFile.writeU32(offs[flagHashes[1]], th('Hidden'));
  t.tempFile.writeU32(offs[flagHashes[2]], th('Open'));
  const addedX = [];
  ted.addMapPin = function (icon, x, y, z) { addedX.push(x); return true; };
  t.UI = { toast() {}, toastHtml() {} };
  ted.refreshCounterMapPins = () => {};
  const coords = [[1, 2, 3], [4, 5, 6], [7, 8, 9]];
  assert.equal(ted.addLocationPins(flagHashes, coords, 123, undefined, '!Clear'), 2);
  assert.deepEqual(addedX, [4, 7], '!Clear 只应标记未通关（状态 != Clear）的遗漏点');
  addedX.length = 0;
  t.tempFile.writeU32(offs[flagHashes[0]], th('NotClear'));
  t.tempFile.writeU32(offs[flagHashes[1]], th('Clear'));
  t.tempFile.writeU32(offs[flagHashes[2]], th('NotClear'));
  assert.equal(ted.addLocationPins(flagHashes, coords, 123, undefined, 'NotClear'), 2);
  assert.deepEqual(addedX, [1, 7], '不带 ! 的旧语义保持为等于该值才标记');
  assert.equal(ted.getCompletionismRowSpecs('addPinsShrines')[1].args[4], '!Clear');
  assert.equal(ted.getCompletionismRowSpecs('addPinsLightroots')[1].args[4], '!Open');

  // ===== TOTK：马匹编辑任意字段不得被默认值覆盖，仅在切换马匹 ID 时套用默认值 =====
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.class.horse.js'), 'utf8'), t, { filename: 'zelda-totk.class.horse.js' });
  const horse = Object.create(t.Horse.prototype);
  Object.assign(horse, {
    id: 'GameRomHorseEpona', horseType: 4, mane: 11, saddles: 22, reins: 33,
    colorType: 0, footType: 0, lastInputChanged: 'saddles',
    _htmlInputs: { colorType: {}, footType: {} }
  });
  horse.refreshHtmlInputs(true);
  assert.equal(horse.saddles, 22, '编辑马鞍后刷新不得把马鞍改回默认值');
  assert.equal(horse.mane, 11);
  assert.equal(horse.reins, 33);
  assert.equal(horse.horseType, 4);
  horse.lastInputChanged = 'id';
  horse.refreshHtmlInputs(true);
  assert.equal(horse.saddles, th('GameRomHorseSaddle_06'), '切换马匹 ID 时仍应套用该品种默认马具');
  assert.equal(horse.mane, th('Horse_Link_Mane'));
  assert.equal(horse.reins, th('GameRomHorseReins_06'));

  // 导入兜底追加不得越过袋子容量
  const totkSrc = fs.readFileSync(path.join(ROOT, 'zelda-totk/zelda-totk.js'), 'utf8');
  assert.match(totkSrc, /if\(index>=pouch\.maxSize\)\{/);
});
