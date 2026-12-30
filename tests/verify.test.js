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
  assert.match(html, /<div class="row mb-5">\s*<div class="six columns"><label for="float-pos-x">/);
  assert.match(html, /<div class="row mb-5">\s*<div class="six columns"><label for="select-pos-maptype">/);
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
  assert.match(html, /onclick="clearMapPins\(\)">移除所有地图标记<\/button>/);
  assert.match(html, /id="number-map-pins-to-add"/);
  assert.match(fs.readFileSync(path.join(ROOT, 'zelda-botw/zelda-botw.locale.js'), 'utf8'), /"移除所有地图标记",\s*"Remove all map pins"/);

  // 3. 完成度每行与地图标记两行间距均为 mb-5
  const compSection = html.slice(compHeading, html.indexOf('<!-- 履历', compHeading));
  const compRows = compSection.match(/<div class="row[^"]*">/g) || [];
  assert.equal(compRows.length, 6);
  assert.ok(compRows.every(r => r === '<div class="row mb-5">'), '完成度每行都带 mb-5');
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

  // 首页「最大化 / 初始化」下划线文字按钮，覆盖状态数值与袋子大小
  assert.match(html, /class="text-button" onclick="SavegameEditor\.maximizeBasicStats\(\)"/);
  assert.match(html, /class="text-button" onclick="SavegameEditor\.initializeBasicStats\(\)"/);
  assert.match(css, /\.text-button\{[^}]*text-decoration:underline/);
  assert.match(SE._setBasicStats.toString(), /number-pouch-size-swords/);
  assert.match(SE._setBasicStats.toString(), /select-max-stamina/);

  // 完成度：第一行发现/激活各一行 + 每卡片底部标记区常驻
  assert.equal((html.match(/class="completionism-stat-line"/g) || []).length, 25);
  assert.equal((html.match(/class="completionism-row-actions"/g) || []).length, 25);
  assert.equal((html.match(/class="completionism-pin-actions"/g) || []).length, 21, '21 个有坐标的分类有标记区，图鉴无坐标');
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
