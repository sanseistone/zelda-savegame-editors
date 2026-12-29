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
  sandbox.tempFile = makeMarcFile(ab, false);
  sandbox.SavegameEditor._getOffsets();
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
  importInput.dispatch('change');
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
  assert.equal(dialog.msg.innerHTML, '存档文件无效');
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
