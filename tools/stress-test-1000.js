#!/usr/bin/env node
'use strict';

/**
 * EarFlow Pha B — Comprehensive Stress, Fuzz, Security & State-Machine QA Suite
 * Runs >= 1,100 independent real tests using Node.js built-ins (vm, fs, path, assert, child_process, node:sqlite).
 * Does NOT modify any application source file.
 */

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { DatabaseSync } = require('node:sqlite');

const ROOT = path.resolve(__dirname, '..');
const REPORT_PATH = path.join(__dirname, 'qa-report.json');

// ===== Read project files once for static checks & VM bootstrap =====
const INDEX_HTML = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const STYLES_CSS = fs.readFileSync(path.join(ROOT, 'styles.css'), 'utf8');
const VOCAB_PACK_JS = fs.readFileSync(path.join(ROOT, 'data', 'vocab-pack.js'), 'utf8');
const VOCAB_PACK_JSON_RAW = fs.readFileSync(path.join(ROOT, 'data', 'vocab-pack.json'), 'utf8');
const ENGINE_JS = fs.readFileSync(path.join(ROOT, 'translator-engine.js'), 'utf8');
const APP_JS = fs.readFileSync(path.join(ROOT, 'app.js'), 'utf8');
const SW_JS = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
const MANIFEST_RAW = fs.readFileSync(path.join(ROOT, 'manifest.webmanifest'), 'utf8');
const ICON_SVG = fs.readFileSync(path.join(ROOT, 'icons', 'icon.svg'), 'utf8');
const SQLITE_PATH = path.join(ROOT, 'data', 'earflow-vocab.sqlite');

// Precompile scripts once for fast isolated VM execution across 500+ harnesses
const VOCAB_PACK_SCRIPT = new vm.Script(VOCAB_PACK_JS, { filename: 'data/vocab-pack.js' });
const ENGINE_SCRIPT = new vm.Script(ENGINE_JS, { filename: 'translator-engine.js' });
const APP_SCRIPT = new vm.Script(APP_JS, { filename: 'app.js' });
let INDEX_BODY_TOKENS = null;

// ===== Test Runner & Reporter =====
const suiteStats = {};
const failures = [];
let totalTests = 0;
let totalPass = 0;
let totalFail = 0;

function ensureSuite(name) {
  if (!suiteStats[name]) {
    suiteStats[name] = { pass: 0, fail: 0, total: 0 };
  }
  return suiteStats[name];
}

function recordResult(suite, name, ok, err, meta = {}) {
  const s = ensureSuite(suite);
  s.total++;
  totalTests++;
  if (ok) {
    s.pass++;
    totalPass++;
  } else {
    s.fail++;
    totalFail++;
    failures.push({
      suite,
      name,
      error: err && err.message ? err.message : String(err),
      expected: meta.expected || undefined,
      actual: meta.actual || undefined,
      suspect: meta.suspect || undefined,
      owner: meta.owner || 'Unassigned',
      input: meta.input !== undefined ? String(meta.input).slice(0, 220) : undefined
    });
  }
}

function test(suite, name, fn, meta = {}) {
  try {
    fn();
    recordResult(suite, name, true);
  } catch (err) {
    recordResult(suite, name, false, err, meta);
  }
}

async function testAsync(suite, name, fn, meta = {}) {
  try {
    await fn();
    recordResult(suite, name, true);
  } catch (err) {
    recordResult(suite, name, false, err, meta);
  }
}

// ===== Seeded PRNG (Mulberry32) =====
function createRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function pick(rng, arr) {
  return arr[Math.floor(rng() * arr.length)];
}

// ===== Minimal HTML Entity Decoder & Parser (for DOM tree + XSS auditing) =====
const ENTITY_RE = /&(#x[0-9a-fA-F]+|#\d+|amp|lt|gt|quot|apos|#39);/g;
const ATTR_RE = /([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function decodeHtmlEntities(str) {
  if (!str) return '';
  const s = typeof str === 'string' ? str : String(str);
  if (s.indexOf('&') === -1) return s;
  return s.replace(ENTITY_RE, (_, ent) => {
    if (ent === 'amp') return '&';
    if (ent === 'lt') return '<';
    if (ent === 'gt') return '>';
    if (ent === 'quot') return '"';
    if (ent === 'apos' || ent === '#39') return "'";
    if (ent.startsWith('#x')) return String.fromCodePoint(parseInt(ent.slice(2), 16));
    if (ent.startsWith('#')) return String.fromCodePoint(parseInt(ent.slice(1), 10));
    return `&${ent};`;
  });
}

function escapeHtmlText(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

const VOID_TAGS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr'
]);

const FORBIDDEN_XSS_TAGS = new Set([
  'script', 'img', 'iframe', 'svg', 'object', 'embed', 'style', 'link', 'meta', 'base', 'form', 'math', 'video', 'audio', 'body', 'frame', 'frameset'
]);

function parseAttributes(attrStr) {
  if (!attrStr) return {};
  const attrs = {};
  ATTR_RE.lastIndex = 0;
  let m;
  while ((m = ATTR_RE.exec(attrStr)) !== null) {
    const name = m[1].toLowerCase();
    const rawVal = m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3] : m[4] !== undefined ? m[4] : '';
    attrs[name] = rawVal.indexOf('&') === -1 ? rawVal : decodeHtmlEntities(rawVal);
  }
  return attrs;
}

function kebabToCamel(str) {
  return str.replace(/-([a-z])/g, (_, ch) => ch.toUpperCase());
}

function camelToKebab(str) {
  return str.replace(/[A-Z]/g, ch => `-${ch.toLowerCase()}`);
}

function tokenizeHtml(html) {
  const tokens = [];
  let i = 0;
  const s = String(html || '');
  while (i < s.length) {
    const lt = s.indexOf('<', i);
    if (lt === -1) {
      if (i < s.length) tokens.push({ type: 'text', value: s.slice(i) });
      break;
    }
    if (lt > i) {
      tokens.push({ type: 'text', value: s.slice(i, lt) });
    }
    if (s.startsWith('<!--', lt)) {
      const end = s.indexOf('-->', lt + 4);
      i = end === -1 ? s.length : end + 3;
      continue;
    }
    if (s.startsWith('<!', lt)) {
      const end = s.indexOf('>', lt + 2);
      i = end === -1 ? s.length : end + 1;
      continue;
    }
    // Find closing '>', respecting quoted attribute values
    let j = lt + 1;
    let quote = null;
    while (j < s.length) {
      const ch = s[j];
      if (quote) {
        if (ch === quote) quote = null;
      } else if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '>') {
        break;
      }
      j++;
    }
    if (j >= s.length) {
      tokens.push({ type: 'text', value: s.slice(lt) });
      break;
    }
    const raw = s.slice(lt + 1, j).trim();
    i = j + 1;
    if (!raw) continue;
    if (raw.startsWith('/')) {
      const tagName = raw.slice(1).trim().toLowerCase().split(/\s+/)[0];
      tokens.push({ type: 'close', tag: tagName });
    } else {
      const selfClosing = raw.endsWith('/');
      const body = selfClosing ? raw.slice(0, -1).trim() : raw;
      const spaceIdx = body.search(/\s/);
      const tagName = (spaceIdx === -1 ? body : body.slice(0, spaceIdx)).toLowerCase();
      const attrPart = spaceIdx === -1 ? '' : body.slice(spaceIdx + 1);
      tokens.push({
        type: 'open',
        tag: tagName,
        attrs: parseAttributes(attrPart),
        selfClosing: selfClosing || VOID_TAGS.has(tagName)
      });
    }
  }
  return tokens;
}

function auditHtmlForXss(html, contextLabel) {
  const tokens = tokenizeHtml(html);
  for (const tok of tokens) {
    if (tok.type === 'open') {
      if (FORBIDDEN_XSS_TAGS.has(tok.tag)) {
        throw new Error(`XSS detected in ${contextLabel}: unescaped <${tok.tag}> element`);
      }
      for (const [k, v] of Object.entries(tok.attrs)) {
        if (/^on[a-z]+$/i.test(k)) {
          throw new Error(`XSS detected in ${contextLabel}: inline handler ${k}="${v}" on <${tok.tag}>`);
        }
        if (['href', 'src', 'action', 'formaction', 'xlink:href'].includes(k)) {
          const norm = String(v || '').replace(/[\s\u0000-\u001f]+/g, '').toLowerCase();
          if (norm.startsWith('javascript:') || norm.startsWith('vbscript:') || norm.startsWith('data:text/html')) {
            throw new Error(`XSS detected in ${contextLabel}: dangerous ${k}="${v}"`);
          }
        }
      }
    }
  }
}

// ===== Faithful Mock DOM =====
function parseSelectorPart(part) {
  const info = { tag: null, id: null, classes: [], attrs: [] };
  let rest = part.trim();
  const attrRe = /\[([^\s\]=~|^$*]+)(?:="([^"]*)"|='([^']*)'|=([^\]]+))?\]/g;
  rest = rest.replace(attrRe, (_, name, v1, v2, v3) => {
    const hasVal = v1 !== undefined || v2 !== undefined || v3 !== undefined;
    info.attrs.push({ name: name.toLowerCase(), value: hasVal ? (v1 ?? v2 ?? v3) : null });
    return '';
  });
  const idRe = /#([a-zA-Z0-9_-]+)/g;
  rest = rest.replace(idRe, (_, id) => {
    info.id = id;
    return '';
  });
  const clsRe = /\.([a-zA-Z0-9_-]+)/g;
  rest = rest.replace(clsRe, (_, cls) => {
    info.classes.push(cls);
    return '';
  });
  rest = rest.trim();
  if (rest && rest !== '*') info.tag = rest.toLowerCase();
  return info;
}

function matchesSimple(el, part) {
  if (!el || el.nodeType !== 1) return false;
  if (part.tag && el.tagName.toLowerCase() !== part.tag) return false;
  if (part.id && el.id !== part.id) return false;
  for (const c of part.classes) {
    if (!el.classList.contains(c)) return false;
  }
  for (const a of part.attrs) {
    if (!el.hasAttribute(a.name)) return false;
    if (a.value !== null && el.getAttribute(a.name) !== a.value) return false;
  }
  return true;
}

function splitSelectorCombinators(grp) {
  const parts = [];
  let cur = '';
  let quote = null;
  for (let i = 0; i < grp.length; i++) {
    const ch = grp[i];
    if (quote) {
      cur += ch;
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (/\s/.test(ch)) {
      if (cur) {
        parts.push(cur);
        cur = '';
      }
    } else {
      cur += ch;
    }
  }
  if (cur) parts.push(cur);
  return parts;
}

function matchesSelector(el, selector) {
  const groups = String(selector || '').split(',').map(s => s.trim()).filter(Boolean);
  for (const grp of groups) {
    const parts = splitSelectorCombinators(grp).map(parseSelectorPart);
    if (!parts.length) continue;
    if (!matchesSimple(el, parts[parts.length - 1])) continue;
    let cur = el.parentNode;
    let idx = parts.length - 2;
    while (idx >= 0 && cur) {
      if (matchesSimple(cur, parts[idx])) idx--;
      cur = cur.parentNode;
    }
    if (idx < 0) return true;
  }
  return false;
}

class MockEvent {
  constructor(type, options = {}) {
    this.type = type;
    this.bubbles = options.bubbles !== false;
    this.cancelable = options.cancelable !== false;
    this.defaultPrevented = false;
    this.propagationStopped = false;
    this.target = null;
    this.currentTarget = null;
    this.key = options.key || '';
    this.files = options.files || undefined;
  }
  preventDefault() {
    this.defaultPrevented = true;
  }
  stopPropagation() {
    this.propagationStopped = true;
  }
}

class MockClassList {
  constructor(el) {
    this._el = el;
  }
  _getSet() {
    const raw = this._el._attrs.class || '';
    return new Set(raw.split(/\s+/).filter(Boolean));
  }
  _save(set) {
    this._el._attrs.class = Array.from(set).join(' ');
  }
  add(...tokens) {
    const s = this._getSet();
    for (const t of tokens) if (t) s.add(t);
    this._save(s);
  }
  remove(...tokens) {
    const s = this._getSet();
    for (const t of tokens) s.delete(t);
    this._save(s);
  }
  toggle(token, force) {
    const s = this._getSet();
    const shouldAdd = force === undefined ? !s.has(token) : Boolean(force);
    if (shouldAdd) s.add(token);
    else s.delete(token);
    this._save(s);
    return shouldAdd;
  }
  contains(token) {
    return this._getSet().has(token);
  }
}

class MockTextNode {
  constructor(text) {
    this.nodeType = 3;
    this._text = decodeHtmlEntities(text);
    this.parentNode = null;
  }
  get textContent() {
    return this._text;
  }
  set textContent(v) {
    this._text = String(v == null ? '' : v);
  }
}

class MockElement {
  constructor(tagName, attrs = {}, ownerDocument = null) {
    this.nodeType = 1;
    this.tagName = String(tagName || 'div').toUpperCase();
    this._attrs = { ...attrs };
    this._listeners = null;
    this.childNodes = [];
    this.parentNode = null;
    this.ownerDocument = ownerDocument;
    this.style = {};
    this._value = attrs.value !== undefined ? attrs.value : '';
    this._checked = Object.prototype.hasOwnProperty.call(attrs, 'checked');
    this._disabled = Object.prototype.hasOwnProperty.call(attrs, 'disabled');
    this._files = [];
    this._rawInnerHtml = '';
    this._classList = null;
    this._dataset = null;
  }
  get classList() {
    if (!this._classList) this._classList = new MockClassList(this);
    return this._classList;
  }
  get dataset() {
    if (!this._dataset) {
      this._dataset = new Proxy(this, {
        get(target, prop) {
          if (typeof prop !== 'string') return undefined;
          return target._attrs[`data-${camelToKebab(prop)}`];
        },
        set(target, prop, value) {
          target._attrs[`data-${camelToKebab(prop)}`] = String(value);
          return true;
        }
      });
    }
    return this._dataset;
  }
  get id() {
    return this._attrs.id || '';
  }
  set id(v) {
    this._attrs.id = String(v);
  }
  get className() {
    return this._attrs.class || '';
  }
  set className(v) {
    this._attrs.class = String(v);
  }
  get type() {
    return this._attrs.type || '';
  }
  set type(v) {
    this._attrs.type = String(v);
  }
  get placeholder() {
    return this._attrs.placeholder || '';
  }
  set placeholder(v) {
    this._attrs.placeholder = String(v);
  }
  get title() {
    return this._attrs.title || '';
  }
  set title(v) {
    this._attrs.title = String(v);
  }
  get value() {
    return this._value;
  }
  set value(v) {
    this._value = String(v == null ? '' : v);
  }
  get checked() {
    return this._checked;
  }
  set checked(v) {
    this._checked = Boolean(v);
    if (this._checked) this._attrs.checked = '';
    else delete this._attrs.checked;
  }
  get disabled() {
    return this._disabled;
  }
  set disabled(v) {
    this._disabled = Boolean(v);
    if (this._disabled) this._attrs.disabled = '';
    else delete this._attrs.disabled;
  }
  get files() {
    return this._files;
  }
  set files(v) {
    this._files = v || [];
  }
  get children() {
    return this.childNodes.filter(n => n.nodeType === 1);
  }
  hasAttribute(name) {
    return Object.prototype.hasOwnProperty.call(this._attrs, String(name).toLowerCase());
  }
  getAttribute(name) {
    const k = String(name).toLowerCase();
    return Object.prototype.hasOwnProperty.call(this._attrs, k) ? this._attrs[k] : null;
  }
  setAttribute(name, val) {
    this._attrs[String(name).toLowerCase()] = String(val);
  }
  appendChild(child) {
    if (!child) return child;
    if (child.parentNode) {
      const idx = child.parentNode.childNodes.indexOf(child);
      if (idx >= 0) child.parentNode.childNodes.splice(idx, 1);
    }
    child.parentNode = this;
    this.childNodes.push(child);
    if (this.ownerDocument) this.ownerDocument._indexSubtree(child);
    return child;
  }
  remove() {
    if (!this.parentNode) return;
    const idx = this.parentNode.childNodes.indexOf(this);
    if (idx >= 0) this.parentNode.childNodes.splice(idx, 1);
    this.parentNode = null;
  }
  get textContent() {
    return this.childNodes.map(c => c.textContent).join('');
  }
  set textContent(v) {
    this.childNodes = [];
    const str = String(v == null ? '' : v);
    if (str.length) {
      const tn = new MockTextNode('');
      tn._text = str;
      tn.parentNode = this;
      this.childNodes.push(tn);
    }
    this._rawInnerHtml = escapeHtmlText(str);
  }
  get innerHTML() {
    return this._rawInnerHtml;
  }
  set innerHTML(html) {
    const str = String(html == null ? '' : html);
    this._rawInnerHtml = str;
    this.childNodes = [];
    const doc = this.ownerDocument;
    if (doc) doc._populateFromHtml(this, str);
  }
  addEventListener(type, fn) {
    if (!this._listeners) this._listeners = new Map();
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    this._listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    if (!this._listeners) return;
    const list = this._listeners.get(type);
    if (!list) return;
    const idx = list.indexOf(fn);
    if (idx >= 0) list.splice(idx, 1);
  }
  dispatchEvent(evt) {
    const event = evt instanceof MockEvent ? evt : new MockEvent(String(evt));
    if (!event.target) event.target = this;
    let cur = this;
    while (cur && !event.propagationStopped) {
      event.currentTarget = cur;
      const list = cur._listeners && cur._listeners.get(event.type);
      if (list) {
        for (const fn of [...list]) {
          fn.call(cur, event);
        }
      }
      if (!event.bubbles) break;
      cur = cur.parentNode;
    }
    return !event.defaultPrevented;
  }
  click() {
    if (this.disabled) return;
    this.dispatchEvent(new MockEvent('click', { bubbles: true }));
  }
  focus() {
    if (this.ownerDocument) this.ownerDocument.activeElement = this;
  }
  matches(selector) {
    return matchesSelector(this, selector);
  }
  closest(selector) {
    let cur = this;
    while (cur && cur.nodeType === 1) {
      if (cur.matches(selector)) return cur;
      cur = cur.parentNode;
    }
    return null;
  }
  querySelectorAll(selector) {
    const out = [];
    const walk = node => {
      for (const child of node.childNodes) {
        if (child.nodeType === 1) {
          if (child.matches(selector)) out.push(child);
          walk(child);
        }
      }
    };
    walk(this);
    return out;
  }
  querySelector(selector) {
    return this.querySelectorAll(selector)[0] || null;
  }
}

class MockDocument {
  constructor(html) {
    this.nodeType = 9;
    this._listeners = new Map();
    this._idMap = new Map();
    this.visibilityState = 'visible';
    this.activeElement = null;
    this.parentNode = null;
    this.childNodes = [];
    this.body = new MockElement('body', {}, this);
    this.body.parentNode = this;
    this.documentElement = new MockElement('html', {}, this);
    this.documentElement.parentNode = this;
    this.documentElement.appendChild(this.body);
    this.childNodes.push(this.documentElement);
    if (!INDEX_BODY_TOKENS) INDEX_BODY_TOKENS = tokenizeHtml(extractBodyInner(html));
    this._populateFromTokens(this.body, INDEX_BODY_TOKENS);
  }
  _indexSubtree(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.id) this._idMap.set(node.id, node);
    for (const c of node.childNodes) this._indexSubtree(c);
  }
  _populateFromTokens(container, tokens) {
    const stack = [container];
    for (let i = 0; i < tokens.length; i++) {
      const tok = tokens[i];
      const parent = stack[stack.length - 1];
      if (tok.type === 'text') {
        const tn = new MockTextNode(tok.value);
        tn.parentNode = parent;
        parent.childNodes.push(tn);
      } else if (tok.type === 'open') {
        const el = new MockElement(tok.tag, tok.attrs, this);
        el.parentNode = parent;
        parent.childNodes.push(el);
        if (el._attrs.id) this._idMap.set(el._attrs.id, el);
        if (!tok.selfClosing) stack.push(el);
      } else if (tok.type === 'close') {
        for (let s = stack.length - 1; s >= 1; s--) {
          if (stack[s].tagName.toLowerCase() === tok.tag) {
            stack.length = s;
            break;
          }
        }
      }
    }
  }
  _populateFromHtml(container, html) {
    this._populateFromTokens(container, tokenizeHtml(html));
  }
  createElement(tag) {
    return new MockElement(tag, {}, this);
  }
  getElementById(id) {
    const cached = this._idMap.get(id);
    if (cached && cached.id === id) return cached;
    return this.body.querySelector(`#${id}`);
  }
  querySelectorAll(selector) {
    return this.body.querySelectorAll(selector);
  }
  querySelector(selector) {
    return this.body.querySelector(selector);
  }
  addEventListener(type, fn) {
    if (!this._listeners) this._listeners = new Map();
    if (!this._listeners.has(type)) this._listeners.set(type, []);
    this._listeners.get(type).push(fn);
  }
  removeEventListener(type, fn) {
    if (!this._listeners) return;
    const list = this._listeners.get(type);
    if (!list) return;
    const idx = list.indexOf(fn);
    if (idx >= 0) list.splice(idx, 1);
  }
  dispatchEvent(evt) {
    const event = evt instanceof MockEvent ? evt : new MockEvent(String(evt));
    if (!event.target) event.target = this;
    event.currentTarget = this;
    const list = this._listeners.get(event.type);
    if (list) for (const fn of [...list]) fn.call(this, event);
    return !event.defaultPrevented;
  }
}

function extractBodyInner(html) {
  const m = html.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (!m) return html;
  return m[1].replace(/<script[\s\S]*?<\/script>/gi, '');
}

class MockStorage {
  constructor(shouldThrow = false) {
    this._map = new Map();
    this._throw = shouldThrow;
  }
  getItem(k) {
    if (this._throw) throw new Error('SecurityError: storage blocked');
    return this._map.has(k) ? this._map.get(k) : null;
  }
  setItem(k, v) {
    if (this._throw) throw new Error('SecurityError: storage blocked');
    this._map.set(k, String(v));
  }
  removeItem(k) {
    if (this._throw) throw new Error('SecurityError: storage blocked');
    this._map.delete(k);
  }
  clear() {
    if (this._throw) throw new Error('SecurityError: storage blocked');
    this._map.clear();
  }
}

// ===== Harness Factory: Spins up full real EarFlow app inside VM =====
function createEarFlowHarness(opts = {}) {
  const uncaughtErrors = [];
  const consoleErrors = [];
  const capturedBlobs = new Map();
  let blobSeq = 0;
  const swRegistrations = [];
  const spawnedRecognitions = [];
  const spokenUtterances = [];
  let audioCtxInstances = 0;
  let tracksStopped = 0;
  let getUserMediaCalls = [];
  let wakeLockRequests = 0;
  let wakeLockReleases = 0;
  let activeWakeLock = null;
  let notifRequests = 0;
  let storagePersistCalls = 0;

  // Fake timers to prevent open handles and inspect timer leaks
  let timerSeq = 1;
  const timeouts = new Map();
  const intervals = new Map();
  let fakeNow = Date.parse('2026-12-22T08:00:00Z');

  const fakeSetTimeout = (fn, ms = 0, ...args) => {
    const id = timerSeq++;
    timeouts.set(id, { fn, at: fakeNow + Number(ms || 0), ms: Number(ms || 0), args });
    return id;
  };
  const fakeClearTimeout = id => {
    timeouts.delete(id);
  };
  const fakeSetInterval = (fn, ms = 1000, ...args) => {
    const id = timerSeq++;
    intervals.set(id, { fn, nextAt: fakeNow + Number(ms || 1000), ms: Number(ms || 1000), args });
    return id;
  };
  const fakeClearInterval = id => {
    intervals.delete(id);
  };

  function advanceTimers(ms, maxSteps = 200) {
    const target = fakeNow + ms;
    let steps = 0;
    while (steps < maxSteps) {
      let earliest = null;
      for (const [id, t] of timeouts.entries()) {
        if (t.at <= target && (!earliest || t.at < earliest.at)) earliest = { kind: 'timeout', id, at: t.at, item: t };
      }
      for (const [id, t] of intervals.entries()) {
        if (t.nextAt <= target && (!earliest || t.nextAt < earliest.at)) earliest = { kind: 'interval', id, at: t.nextAt, item: t };
      }
      if (!earliest) break;
      fakeNow = earliest.at;
      steps++;
      if (earliest.kind === 'timeout') {
        timeouts.delete(earliest.id);
        try {
          earliest.item.fn(...earliest.item.args);
        } catch (err) {
          uncaughtErrors.push(err);
        }
      } else {
        earliest.item.nextAt = fakeNow + Math.max(1, earliest.item.ms);
        try {
          earliest.item.fn(...earliest.item.args);
        } catch (err) {
          uncaughtErrors.push(err);
        }
      }
    }
    fakeNow = target;
  }

  const document = new MockDocument(INDEX_HTML);
  const localStorage = new MockStorage(Boolean(opts.throwStorage));
  const sessionStorage = new MockStorage(Boolean(opts.throwStorage));

  if (opts.seedLocalStorage) {
    for (const [k, v] of Object.entries(opts.seedLocalStorage)) {
      localStorage._map.set(k, v);
    }
  }

  // Configurable permissions & device state
  const permState = {
    microphone: opts.micPerm || 'granted',
    'screen-wake-lock': opts.wakePerm || 'granted',
    'persistent-storage': opts.storagePerm || 'granted',
    notifications: opts.notifPerm || 'granted'
  };
  const permObjects = new Map();
  const deviceChangeListeners = [];
  let deviceList = opts.devices || [
    { deviceId: 'in-1', groupId: 'g1', kind: 'audioinput', label: 'MacBook Pro Microphone' },
    { deviceId: 'out-1', groupId: 'g2', kind: 'audiooutput', label: 'AirPods Pro' },
    { deviceId: 'out-2', groupId: 'g3', kind: 'audiooutput', label: 'Phone speaker' },
    { deviceId: 'out-3', groupId: 'g4', kind: 'audiooutput', label: 'Wired headphones' }
  ];

  const navigator = {
    onLine: opts.onLine !== false,
    userAgent: 'EarFlowQA/1.0'
  };

  if (opts.hasPermissions !== false) {
    navigator.permissions = {
      async query({ name }) {
        if (opts.permissionsThrow) throw new Error('Permissions query unsupported');
        if (!permObjects.has(name)) {
          permObjects.set(name, { name, state: permState[name] || 'prompt', onchange: null });
        }
        const st = permObjects.get(name);
        st.state = permState[name] || 'prompt';
        return st;
      }
    };
  }

  if (opts.hasMediaDevices !== false) {
    navigator.mediaDevices = {
      async getUserMedia(constraints) {
        getUserMediaCalls.push(constraints);
        if (opts.getUserMediaFn) {
          const res = await opts.getUserMediaFn(constraints, getUserMediaCalls.length);
          if (res && res._wrapTrack) return res;
          if (res) return res;
        }
        return {
          getTracks() {
            return [{ stop() { tracksStopped++; } }];
          }
        };
      },
      async enumerateDevices() {
        if (opts.enumerateThrow) throw new Error('enumerate failed');
        return deviceList;
      },
      addEventListener(type, fn) {
        if (type === 'devicechange') deviceChangeListeners.push(fn);
      },
      removeEventListener(type, fn) {
        const idx = deviceChangeListeners.indexOf(fn);
        if (idx >= 0) deviceChangeListeners.splice(idx, 1);
      }
    };
  }

  if (opts.hasWakeLock !== false) {
    navigator.wakeLock = {
      async request(type) {
        wakeLockRequests++;
        if (opts.wakeLockThrow) throw new Error('WakeLock denied');
        const listeners = [];
        const sentinel = {
          type,
          released: false,
          addEventListener(ev, fn) {
            if (ev === 'release') listeners.push(fn);
          },
          async release() {
            if (this.released) return;
            this.released = true;
            wakeLockReleases++;
            for (const fn of listeners) fn();
          }
        };
        activeWakeLock = sentinel;
        return sentinel;
      }
    };
  }

  if (opts.hasStorageApi !== false) {
    let persisted = Boolean(opts.initialPersisted);
    navigator.storage = {
      async persisted() {
        if (opts.storagePersistedThrow) throw new Error('storage.persisted failed');
        return persisted;
      },
      async persist() {
        storagePersistCalls++;
        if (opts.storagePersistThrow) throw new Error('storage.persist failed');
        if (opts.storagePersistResult === false) return false;
        persisted = true;
        return true;
      }
    };
  }

  if (opts.hasServiceWorker !== false) {
    navigator.serviceWorker = {
      async register(url) {
        swRegistrations.push(url);
        return { scope: './' };
      }
    };
  }

  class MockSpeechRecognition {
    constructor() {
      this.continuous = false;
      this.interimResults = false;
      this.maxAlternatives = 1;
      this.lang = 'en-US';
      this.onstart = null;
      this.onresult = null;
      this.onerror = null;
      this.onend = null;
      this.started = false;
      this.aborted = false;
      this.stopped = false;
      spawnedRecognitions.push(this);
    }
    start() {
      if (opts.speechStartThrow) throw new Error(opts.speechStartThrow);
      this.started = true;
      if (typeof this.onstart === 'function') this.onstart();
    }
    stop() {
      this.stopped = true;
      if (typeof this.onend === 'function') this.onend();
    }
    abort() {
      this.aborted = true;
      if (typeof this.onend === 'function') this.onend();
    }
  }

  class MockSpeechSynthesisUtterance {
    constructor(text) {
      this.text = text;
      this.lang = '';
      this.rate = 1;
      this.voice = null;
      this.onstart = null;
      this.onend = null;
      this.onerror = null;
    }
  }

  const speechSynthesis = {
    _voices: opts.voices || [
      { name: 'Google Tiếng Việt', lang: 'vi-VN', localService: false, default: false },
      { name: 'Google US English', lang: 'en-US', localService: false, default: true }
    ],
    getVoices() {
      return this._voices;
    },
    addEventListener() {},
    cancel() {},
    speak(utterance) {
      spokenUtterances.push(utterance);
      if (typeof utterance.onstart === 'function') utterance.onstart();
      if (!opts.holdTtsOpen && typeof utterance.onend === 'function') {
        fakeSetTimeout(() => utterance.onend(), 10);
      }
    }
  };

  class MockAudioContext {
    constructor() {
      audioCtxInstances++;
      if (opts.audioCtxThrow) throw new Error('AudioContext blocked');
      this.state = opts.audioCtxInitialState || 'suspended';
    }
    async resume() {
      if (opts.audioCtxResumeThrow) throw new Error('resume blocked');
      this.state = 'running';
    }
  }

  class MockNotification {
    static get permission() {
      return MockNotification._perm;
    }
    static set permission(v) {
      MockNotification._perm = v;
    }
    static async requestPermission() {
      notifRequests++;
      if (opts.notifThrow) throw new Error('Notification blocked');
      MockNotification._perm = opts.notifRequestResult || 'granted';
      return MockNotification._perm;
    }
  }
  MockNotification._perm = opts.notifApiPerm || 'default';

  class MockBlob {
    constructor(parts, options = {}) {
      this.parts = parts;
      this.type = options.type || '';
      this.textContent = parts.map(p => String(p)).join('');
    }
  }

  const MockURL = {
    createObjectURL(blob) {
      const url = `blob:earflow-qa-${++blobSeq}`;
      capturedBlobs.set(url, blob);
      return url;
    },
    revokeObjectURL() {}
  };

  class MockFileReader {
    constructor() {
      this.result = null;
      this.onload = null;
    }
    readAsText(file) {
      this.result = typeof file.content === 'string' ? file.content : '';
      if (typeof this.onload === 'function') {
        this.onload({ target: this });
      }
    }
  }

  const windowListeners = new Map();
  const protocol = opts.protocol || 'https:';
  const windowObj = {
    document,
    navigator,
    localStorage,
    sessionStorage,
    location: {
      protocol,
      href: `${protocol}//earflow.local/index.html`,
      origin: protocol === 'file:' ? 'null' : `${protocol}//earflow.local`
    },
    scrollTo() {},
    addEventListener(type, fn) {
      if (!windowListeners.has(type)) windowListeners.set(type, []);
      windowListeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const list = windowListeners.get(type);
      if (!list) return;
      const idx = list.indexOf(fn);
      if (idx >= 0) list.splice(idx, 1);
    },
    dispatchEvent(evt) {
      const event = evt instanceof MockEvent ? evt : new MockEvent(String(evt));
      const list = windowListeners.get(event.type);
      if (list) for (const fn of [...list]) fn.call(windowObj, event);
    },
    setTimeout: fakeSetTimeout,
    clearTimeout: fakeClearTimeout,
    setInterval: fakeSetInterval,
    clearInterval: fakeClearInterval,
    Blob: MockBlob,
    URL: MockURL,
    FileReader: MockFileReader,
    AbortController,
    fetch: opts.fetch || (async () => {
      throw new TypeError('Network disabled in QA default harness');
    }),
    console: {
      log() {},
      warn() {},
      error(...args) {
        consoleErrors.push(args.map(String).join(' '));
      }
    }
  };

  if (opts.hasSpeechRecognition !== false) {
    windowObj.SpeechRecognition = MockSpeechRecognition;
  }
  if (opts.hasSpeechSynthesis !== false) {
    windowObj.speechSynthesis = speechSynthesis;
    windowObj.SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
  }
  if (opts.hasAudioContext !== false) {
    windowObj.AudioContext = MockAudioContext;
  }
  if (opts.hasNotification !== false) {
    windowObj.Notification = MockNotification;
  }
  if (opts.translatorApi) {
    windowObj.Translator = opts.translatorApi;
  }
  if (opts.legacyAiTranslator) {
    windowObj.ai = { translator: opts.legacyAiTranslator };
  }

  windowObj.window = windowObj;
  windowObj.self = windowObj;
  windowObj.globalThis = windowObj;

  // Bind top-level DOM globals inside VM context
  const origDocDispatch = document.dispatchEvent.bind(document);
  // Make body parentNode delegate bubbling to document & window
  document.documentElement.parentNode = document;
  document.parentNode = {
    _listeners: windowListeners,
    parentNode: null
  };

  const sandbox = vm.createContext(Object.assign({}, windowObj, {
    Date: Object.assign(function FakeDate(...args) {
      return args.length ? new Date(...args) : new Date(fakeNow);
    }, Date, { now: () => fakeNow }),
    Array, Object, String, Number, Boolean, RegExp, Math, JSON, Map, Set, Promise, Error, TypeError, RangeError, Symbol, Proxy, Reflect, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent
  }));
  sandbox.window = sandbox;
  sandbox.self = sandbox;
  sandbox.globalThis = sandbox;
  sandbox.document = document;
  sandbox.navigator = navigator;
  sandbox.localStorage = localStorage;
  sandbox.sessionStorage = sessionStorage;
  sandbox.location = windowObj.location;
  sandbox.addEventListener = windowObj.addEventListener;
  sandbox.removeEventListener = windowObj.removeEventListener;
  sandbox.dispatchEvent = windowObj.dispatchEvent;
  sandbox.scrollTo = windowObj.scrollTo;
  sandbox.setTimeout = fakeSetTimeout;
  sandbox.clearTimeout = fakeClearTimeout;
  sandbox.setInterval = fakeSetInterval;
  sandbox.clearInterval = fakeClearInterval;
  sandbox.Blob = MockBlob;
  sandbox.URL = MockURL;
  sandbox.FileReader = MockFileReader;
  sandbox.AbortController = AbortController;
  sandbox.fetch = windowObj.fetch;
  sandbox.console = windowObj.console;
  if (opts.hasSpeechRecognition !== false) sandbox.SpeechRecognition = MockSpeechRecognition;
  if (opts.hasSpeechSynthesis !== false) {
    sandbox.speechSynthesis = speechSynthesis;
    sandbox.SpeechSynthesisUtterance = MockSpeechSynthesisUtterance;
  }
  if (opts.hasAudioContext !== false) sandbox.AudioContext = MockAudioContext;
  if (opts.hasNotification !== false) sandbox.Notification = MockNotification;
  if (opts.translatorApi) sandbox.Translator = opts.translatorApi;
  if (opts.legacyAiTranslator) sandbox.ai = { translator: opts.legacyAiTranslator };

  // Also ensure document's window-level dispatch uses sandbox window listeners
  const origDocAdd = document.addEventListener.bind(document);
  document.addEventListener = origDocAdd;
  document.dispatchEvent = origDocDispatch;

  // Capture downloadable blobs when app creates <a> and calls click()
  const downloads = [];
  const origCreate = document.createElement.bind(document);
  document.createElement = tag => {
    const el = origCreate(tag);
    if (String(tag).toLowerCase() === 'a') {
      const origClick = el.click.bind(el);
      el.click = () => {
        if (el.href && capturedBlobs.has(el.href)) {
          downloads.push({
            filename: el.download || '',
            blob: capturedBlobs.get(el.href),
            content: capturedBlobs.get(el.href).textContent
          });
        }
        origClick();
      };
    }
    return el;
  };

  if (opts.loadVocabPack !== false) {
    VOCAB_PACK_SCRIPT.runInContext(sandbox);
  }
  ENGINE_SCRIPT.runInContext(sandbox);
  if (opts.loadApp !== false) {
    APP_SCRIPT.runInContext(sandbox);
  }

  return {
    sandbox,
    document,
    window: sandbox,
    navigator,
    localStorage,
    sessionStorage,
    Engine: sandbox.EarFlowEngine,
    vocabPack: sandbox.EARFLOW_VOCAB_PACK,
    uncaughtErrors,
    consoleErrors,
    downloads,
    swRegistrations,
    spawnedRecognitions,
    spokenUtterances,
    timeouts,
    intervals,
    advanceTimers,
    setDevices(next) {
      deviceList = next;
    },
    async fireDeviceChange() {
      for (const fn of [...deviceChangeListeners]) {
        await fn();
      }
    },
    setPerm(name, state) {
      permState[name] = state;
      if (permObjects.has(name)) {
        const st = permObjects.get(name);
        st.state = state;
        if (typeof st.onchange === 'function') st.onchange();
      }
    },
    setNotificationPermission(p) {
      MockNotification._perm = p;
    },
    fireLoad() {
      windowObj.dispatchEvent(new MockEvent('load'));
    },
    fireVisibility(state) {
      document.visibilityState = state;
      document.dispatchEvent(new MockEvent('visibilitychange'));
    },
    fireEscape() {
      windowObj.dispatchEvent(new MockEvent('keydown', { key: 'Escape' }));
    },
    getStats() {
      return {
        getUserMediaCalls,
        tracksStopped,
        audioCtxInstances,
        wakeLockRequests,
        wakeLockReleases,
        activeWakeLock,
        notifRequests,
        storagePersistCalls,
        activeTimeouts: timeouts.size,
        activeIntervals: intervals.size
      };
    },
    importFile(name, content) {
      const input = document.getElementById('importVocabInput');
      input.files = [{ name, content }];
      input.dispatchEvent(new MockEvent('change', { bubbles: true }));
    },
    async flushMicrotasks(n = 8) {
      for (let i = 0; i < n; i++) await Promise.resolve();
    }
  };
}

// =========================================================================
// SUITE 1 — Static, Syntax, UTF-8, DOM IDs, CSS Classes & PWA Audit
// =========================================================================
function runSuite1() {
  const S = 'Suite 1: Static/Syntax/UTF-8/DOM/CSS/PWA';

  // 1a. node --check for all JS files
  const jsFiles = [
    { rel: 'data/vocab-pack.js', owner: 'Agent 1' },
    { rel: 'translator-engine.js', owner: 'Agent 3' },
    { rel: 'app.js', owner: 'Agent 3' },
    { rel: 'sw.js', owner: 'Agent 4' },
    { rel: 'tools/build-vocab.js', owner: 'Agent 1' }
  ];
  for (const f of jsFiles) {
    test(S, `node --check ${f.rel}`, () => {
      execFileSync(process.execPath, ['--check', path.join(ROOT, f.rel)], { stdio: 'pipe' });
    }, { owner: f.owner, suspect: f.rel });
  }

  // 1b. UTF-8 replacement character \uFFFD check across all text files
  const textExts = new Set(['.md', '.js', '.html', '.css', '.json', '.webmanifest', '.svg']);
  function walkFiles(dir) {
    const out = [];
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) out.push(...walkFiles(full));
      else if (textExts.has(path.extname(entry.name).toLowerCase())) out.push(full);
    }
    return out;
  }
  const allTextFiles = walkFiles(ROOT).filter(p => path.basename(p) !== 'stress-test-1000.js' && path.basename(p) !== 'qa-report.json');
  for (const full of allTextFiles) {
    const rel = path.relative(ROOT, full).replace(/\\/g, '/');
    test(S, `UTF-8 clean (0 U+FFFD): ${rel}`, () => {
      const content = fs.readFileSync(full, 'utf8');
      const idx = content.indexOf('\uFFFD');
      assert.equal(idx, -1, `Found U+FFFD at index ${idx} in ${rel}`);
    }, { owner: rel.startsWith('data/') || rel.startsWith('tools/') ? 'Agent 1' : rel.startsWith('docs/') || rel === 'styles.css' || rel === 'khung.md' ? 'Agent 2' : rel === 'sw.js' || rel === 'manifest.webmanifest' || rel === 'README.md' || rel.startsWith('icons/') ? 'Agent 4' : 'Agent 3', suspect: rel });
  }

  // 1c. HTML duplicate IDs
  const htmlIds = [];
  for (const m of INDEX_HTML.matchAll(/\bid\s*=\s*"([^"]+)"/g)) {
    htmlIds.push(m[1]);
  }
  const htmlIdSet = new Set();
  const dupIds = [];
  for (const id of htmlIds) {
    if (htmlIdSet.has(id)) dupIds.push(id);
    htmlIdSet.add(id);
  }
  test(S, 'index.html has no duplicate id attributes', () => {
    assert.deepEqual(dupIds, [], `Duplicate IDs: ${dupIds.join(', ')}`);
  }, { owner: 'Agent 3', suspect: 'index.html' });

  // 1d. All DOM IDs queried via $(...) or getElementById(...) in app.js & translator-engine.js exist in index.html
  const referencedIds = new Set();
  for (const m of APP_JS.matchAll(/\$\(\s*['"]([a-zA-Z0-9_-]+)['"]\s*\)/g)) referencedIds.add(m[1]);
  for (const m of APP_JS.matchAll(/getElementById\(\s*['"]([a-zA-Z0-9_-]+)['"]\s*\)/g)) referencedIds.add(m[1]);
  for (const m of ENGINE_JS.matchAll(/getElementById\(\s*['"]([a-zA-Z0-9_-]+)['"]\s*\)/g)) referencedIds.add(m[1]);
  // Also dynamic navigate targets from data-page
  for (const m of INDEX_HTML.matchAll(/data-page\s*=\s*"([^"]+)"/g)) referencedIds.add(m[1]);

  test(S, 'At least 50 DOM IDs referenced by app.js exist', () => {
    assert.ok(referencedIds.size >= 50, `Only found ${referencedIds.size} IDs`);
  }, { owner: 'Agent 3', suspect: 'app.js' });

  for (const id of Array.from(referencedIds).sort()) {
    test(S, `DOM ID exists in index.html: #${id}`, () => {
      assert.ok(htmlIdSet.has(id), `Missing #${id} in index.html`);
    }, { owner: 'Agent 3', suspect: 'index.html / app.js' });
  }

  // 1e. Contract B & Device Permission CSS classes defined in styles.css
  const requiredCssClasses = [
    '.input-mode-switch', '.input-mode-btn', '.direction-btn', '.stop-btn',
    '.echo-banner', '.live-transcript-feed', '.feed-item', '.feed-meta',
    '.vocab-actions', '.vocab-row', '.vocab-main', '.vocab-ipa', '.vocab-example',
    '.vocab-badges', '.cefr-badge', '.cat-badge', '.vocab-row-actions',
    '.icon-mini', '.speak-word-btn', '.star-btn', '.review-btn', '.delete-word-btn',
    '.empty-state', '.word-modal', '.flashcard-modal', '.flashcard-meta',
    '.flashcard-box', '.flashcard-term', '.flashcard-meaning', '.flashcard-example',
    '.flashcard-controls', '.history-toolbar', '.history-item', '.history-item-head',
    '.history-phrases', '.history-phrase-row', '.speed-pills', '.speed-pill', '.danger-btn',
    '.perm-card', '.perm-list', '.perm-item', '.perm-badge',
    '.perm-granted', '.perm-prompt', '.perm-denied', '.perm-unsupported', '.device-tag'
  ];
  for (const cls of requiredCssClasses) {
    test(S, `CSS class defined in styles.css: ${cls}`, () => {
      const escaped = cls.replace(/\./g, '\\.');
      assert.ok(new RegExp(`${escaped}(?![a-zA-Z0-9_-])`).test(STYLES_CSS), `Missing CSS selector ${cls}`);
    }, { owner: 'Agent 2', suspect: 'styles.css' });
  }

  // 1f. Script order, manifest link, icon link, PWA audit
  test(S, 'Script order: vocab-pack.js -> translator-engine.js -> app.js', () => {
    const i1 = INDEX_HTML.indexOf('data/vocab-pack.js');
    const i2 = INDEX_HTML.indexOf('translator-engine.js');
    const i3 = INDEX_HTML.indexOf('app.js');
    assert.ok(i1 > 0 && i2 > i1 && i3 > i2, `Bad script order: ${i1}, ${i2}, ${i3}`);
  }, { owner: 'Agent 3', suspect: 'index.html' });

  test(S, 'index.html links manifest.webmanifest', () => {
    assert.ok(/<link[^>]+rel=["']manifest["'][^>]+href=["']manifest\.webmanifest["']/.test(INDEX_HTML));
  }, { owner: 'Agent 3', suspect: 'index.html' });

  test(S, 'index.html links icons/icon.svg', () => {
    assert.ok(/<link[^>]+rel=["']icon["'][^>]+href=["']icons\/icon\.svg["']/.test(INDEX_HTML));
  }, { owner: 'Agent 3', suspect: 'index.html' });

  let manifest = null;
  test(S, 'manifest.webmanifest parses as valid JSON with required fields', () => {
    manifest = JSON.parse(MANIFEST_RAW);
    for (const k of ['name', 'short_name', 'start_url', 'scope', 'display', 'background_color', 'theme_color', 'lang', 'icons']) {
      assert.ok(k in manifest, `Missing manifest key: ${k}`);
    }
    assert.equal(manifest.display, 'standalone');
    assert.equal(manifest.theme_color, '#116b51');
    assert.equal(manifest.icons[0].purpose, 'any maskable');
  }, { owner: 'Agent 4', suspect: 'manifest.webmanifest' });

  test(S, 'icons/icon.svg is 512x512 with #116b51 and #e5f5e9', () => {
    assert.ok(ICON_SVG.includes('viewBox="0 0 512 512"'));
    assert.ok(ICON_SVG.includes('#116b51'));
    assert.ok(ICON_SVG.includes('#e5f5e9'));
  }, { owner: 'Agent 4', suspect: 'icons/icon.svg' });

  const precacheMatch = SW_JS.match(/PRECACHE_ASSETS\s*=\s*\[([\s\S]*?)\]/);
  const precacheAssets = precacheMatch ? [...precacheMatch[1].matchAll(/'([^']+)'/g)].map(m => m[1]) : [];
  test(S, 'sw.js declares 9 PRECACHE_ASSETS', () => {
    assert.equal(precacheAssets.length, 9, `Found ${precacheAssets.length} assets`);
  }, { owner: 'Agent 4', suspect: 'sw.js' });

  for (const asset of precacheAssets) {
    test(S, `sw.js precache asset exists on disk: ${asset}`, () => {
      const target = path.join(ROOT, asset === './' ? 'index.html' : asset);
      assert.ok(fs.existsSync(target), `Missing asset: ${asset}`);
    }, { owner: 'Agent 4', suspect: 'sw.js' });
  }

  test(S, 'sw.js bypasses non-GET and external AI API hosts', () => {
    assert.ok(SW_JS.includes("request.method !== 'GET'"));
    assert.ok(SW_JS.includes('generativelanguage.googleapis.com'));
    assert.ok(SW_JS.includes('api.groq.com'));
    assert.ok(SW_JS.includes('api.openai.com'));
    assert.ok(SW_JS.includes('url.origin !== self.location.origin'));
    assert.ok(!precacheAssets.some(a => /^https?:\/\//.test(a)));
  }, { owner: 'Agent 4', suspect: 'sw.js' });

  // 1g. Zero 'Cambridge' in executable/runtime files & SQLite
  const noCambridgeFiles = [
    { rel: 'index.html', content: INDEX_HTML, owner: 'Agent 3' },
    { rel: 'app.js', content: APP_JS, owner: 'Agent 3' },
    { rel: 'translator-engine.js', content: ENGINE_JS, owner: 'Agent 3' },
    { rel: 'data/vocab-pack.js', content: VOCAB_PACK_JS, owner: 'Agent 1' },
    { rel: 'data/vocab-pack.json', content: VOCAB_PACK_JSON_RAW, owner: 'Agent 1' }
  ];
  for (const f of noCambridgeFiles) {
    test(S, `Zero "Cambridge" in runtime file: ${f.rel}`, () => {
      assert.ok(!/cambridge/i.test(f.content), `Found Cambridge label in ${f.rel}`);
    }, { owner: f.owner, suspect: f.rel });
  }

  test(S, 'Zero "Cambridge" inside data/earflow-vocab.sqlite', () => {
    const db = new DatabaseSync(SQLITE_PATH, { readOnly: true });
    try {
      const cnt = db.prepare("SELECT COUNT(*) AS c FROM base_dictionary WHERE lower(source) LIKE '%cambridge%' OR lower(license) LIKE '%cambridge%'").get();
      assert.equal(cnt.c, 0);
    } finally {
      db.close();
    }
  }, { owner: 'Agent 1', suspect: 'data/earflow-vocab.sqlite' });

  // 1h. #aiPromptBanner preservation
  test(S, '#aiPromptBanner retains exact Vietnamese prompt question', () => {
    assert.ok(INDEX_HTML.includes('Bạn có muốn kết nối AI để tăng khả năng không?'));
  }, { owner: 'Agent 3', suspect: 'index.html' });

  test(S, '#aiPromptBanner retains all 3 action buttons', () => {
    assert.ok(INDEX_HTML.includes('id="openAiModalBannerBtn"'));
    assert.ok(INDEX_HTML.includes('id="snoozeAiBannerBtn"'));
    assert.ok(INDEX_HTML.includes('id="dismissAiBannerBtn"'));
  }, { owner: 'Agent 3', suspect: 'index.html' });

  test(S, 'index.html does not leak placeholder API keys', () => {
    assert.ok(!/AIzaSy[0-9A-Za-z_-]{20,}/.test(INDEX_HTML));
    assert.ok(!/sk-[0-9A-Za-z_-]{20,}/.test(INDEX_HTML));
  }, { owner: 'Agent 3', suspect: 'index.html' });
}

// =========================================================================
// SUITE 2 — Vocabulary Dataset & node:sqlite Stress & Injection (>= 200)
// =========================================================================
function runSuite2() {
  const S = 'Suite 2: Vocab Dataset & SQLite Stress';
  const packJson = JSON.parse(VOCAB_PACK_JSON_RAW);
  const entries = packJson.entries || [];

  test(S, 'vocab-pack.json has >= 220 entries', () => {
    assert.ok(entries.length >= 220, `Only ${entries.length} entries`);
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  test(S, 'vocab-pack.json meta.totalEntries matches entries.length', () => {
    assert.equal(packJson.meta.totalEntries, entries.length);
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  test(S, 'Zero duplicate `en` (case-insensitive) in vocab-pack.json', () => {
    const seen = new Set();
    const dups = [];
    for (const e of entries) {
      const k = String(e.en || '').trim().toLowerCase();
      if (seen.has(k)) dups.push(k);
      seen.add(k);
    }
    assert.deepEqual(dups, [], `Duplicate en terms: ${dups.slice(0, 10).join(', ')}`);
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  test(S, 'Zero duplicate `id` in vocab-pack.json', () => {
    const seen = new Set();
    const dups = [];
    for (const e of entries) {
      if (seen.has(e.id)) dups.push(e.id);
      seen.add(e.id);
    }
    assert.deepEqual(dups, []);
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  test(S, 'All entries have non-empty required fields (id,en,vi,ipa,pos,cefr,category,exampleEn,exampleVi,source,license)', () => {
    const req = ['id', 'en', 'vi', 'ipa', 'pos', 'cefr', 'category', 'exampleEn', 'exampleVi', 'source', 'license'];
    for (const e of entries) {
      for (const k of req) {
        assert.ok(e[k] && String(e[k]).trim().length > 0, `Entry ${e.id} missing ${k}`);
      }
    }
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  test(S, 'All IPA fields match /.../ format', () => {
    const bad = entries.filter(e => !/^\/[^/]+\/$/.test(String(e.ipa).trim()));
    assert.equal(bad.length, 0, `Bad IPA entries: ${bad.slice(0, 5).map(x => `${x.en}:${x.ipa}`).join(', ')}`);
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  const validCefr = new Set(['A1', 'A2', 'B1', 'B2', 'C1', 'C2']);
  test(S, 'All CEFR values valid (A1..C2)', () => {
    const bad = entries.filter(e => !validCefr.has(e.cefr));
    assert.equal(bad.length, 0, `Invalid CEFR: ${bad.map(x => x.cefr).join(', ')}`);
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  const validPos = new Set(['noun', 'verb', 'adj', 'adv', 'adjective', 'adverb', 'phrase', 'noun phrase', 'phrasal verb', 'idiom', 'prep', 'conj', 'pronoun', 'interjection', 'collocation', 'expression', 'verb phrase', 'prepositional phrase', 'adverb phrase']);
  test(S, 'All pos values valid', () => {
    const bad = entries.filter(e => !validPos.has(String(e.pos).toLowerCase()));
    assert.equal(bad.length, 0, `Invalid pos: ${Array.from(new Set(bad.map(x => x.pos))).join(', ')}`);
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  test(S, 'All categories valid & non-empty', () => {
    const cats = new Set(entries.map(e => e.category));
    assert.ok(cats.size >= 4, `Too few categories: ${Array.from(cats).join(', ')}`);
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  test(S, 'All licenses are open CC BY-SA 4.0', () => {
    const bad = entries.filter(e => !/CC BY-SA/i.test(e.license));
    assert.equal(bad.length, 0, `Unexpected licenses: ${bad.map(x => x.license).join(', ')}`);
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.json' });

  // Load vocab-pack.js inside VM and compare parity with JSON & SQLite
  const h = createEarFlowHarness();
  test(S, 'vocab-pack.js VM load matches vocab-pack.json exactly', () => {
    assert.ok(h.vocabPack && Array.isArray(h.vocabPack.entries));
    assert.equal(h.vocabPack.entries.length, entries.length);
    for (let i = 0; i < entries.length; i++) {
      assert.equal(h.vocabPack.entries[i].id, entries[i].id);
      assert.equal(h.vocabPack.entries[i].en, entries[i].en);
      assert.equal(h.vocabPack.entries[i].vi, entries[i].vi);
      assert.equal(h.vocabPack.entries[i].ipa, entries[i].ipa);
      assert.equal(h.vocabPack.entries[i].source, entries[i].source);
      assert.equal(h.vocabPack.entries[i].license, entries[i].license);
    }
  }, { owner: 'Agent 1', suspect: 'data/vocab-pack.js' });

  // SQLite schema & parity tests
  const db = new DatabaseSync(SQLITE_PATH, { readOnly: true });
  let sqliteRows = [];
  try {
    test(S, 'SQLite has base_dictionary and user_vocabulary tables', () => {
      const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(r => r.name);
      assert.ok(tables.includes('base_dictionary'), `Missing base_dictionary: ${tables}`);
      assert.ok(tables.includes('user_vocabulary'), `Missing user_vocabulary: ${tables}`);
    }, { owner: 'Agent 1', suspect: 'data/earflow-vocab.sqlite' });

    test(S, 'SQLite has expected indexes on both tables', () => {
      const idxs = db.prepare("SELECT name FROM sqlite_master WHERE type='index'").all().map(r => r.name);
      for (const name of ['idx_base_dictionary_en', 'idx_base_dictionary_category', 'idx_base_dictionary_cefr', 'idx_user_vocabulary_en', 'idx_user_vocabulary_review']) {
        assert.ok(idxs.includes(name), `Missing index ${name}; got ${idxs.join(', ')}`);
      }
    }, { owner: 'Agent 1', suspect: 'data/earflow-vocab.sqlite' });

    test(S, 'SQLite user_vocabulary table starts empty (0 rows) and writable schema intact', () => {
      const cols = db.prepare('PRAGMA table_info(user_vocabulary)').all().map(c => c.name);
      for (const col of ['id', 'en', 'vi', 'ipa', 'category', 'example_en', 'example_vi', 'saved', 'needs_review', 'source', 'created_at']) {
        assert.ok(cols.includes(col), `Missing user_vocabulary col: ${col}`);
      }
      const c = db.prepare('SELECT COUNT(*) AS c FROM user_vocabulary').get();
      assert.equal(c.c, 0);
    }, { owner: 'Agent 1', suspect: 'data/earflow-vocab.sqlite' });

    sqliteRows = db.prepare('SELECT * FROM base_dictionary ORDER BY id ASC').all();
    test(S, 'SQLite base_dictionary row count === vocab-pack.json === vocab-pack.js', () => {
      assert.equal(sqliteRows.length, entries.length);
      assert.equal(sqliteRows.length, h.vocabPack.entries.length);
    }, { owner: 'Agent 1', suspect: 'data/earflow-vocab.sqlite' });

    // Spot-check every row parity between JSON and SQLite
    test(S, 'SQLite base_dictionary matches every entry field from vocab-pack.json', () => {
      const mapJson = new Map(entries.map(e => [e.id, e]));
      for (const r of sqliteRows) {
        const j = mapJson.get(r.id);
        assert.ok(j, `Extra SQLite row ${r.id}`);
        assert.equal(r.en, j.en);
        assert.equal(r.vi, j.vi);
        assert.equal(r.ipa, j.ipa);
        assert.equal(r.pos, j.pos);
        assert.equal(r.cefr, j.cefr);
        assert.equal(r.category, j.category);
        assert.equal(r.example_en, j.exampleEn);
        assert.equal(r.example_vi, j.exampleVi);
        assert.equal(r.source, j.source);
        assert.equal(r.license, j.license);
      }
    }, { owner: 'Agent 1', suspect: 'data/earflow-vocab.sqlite' });

    // Check category filter alignment with UI filters
    const filterBuckets = ['Work', 'Academic', 'Idioms'];
    for (const f of filterBuckets) {
      test(S, `UI vocab filter "${f}" matches >= 10 entries in vocab-pack`, () => {
        const btn = h.document.querySelector(`#vocabFilters button[data-filter="${f}"]`);
        assert.ok(btn, `Missing filter button ${f}`);
        const count = Number(btn.querySelector('b').textContent);
        assert.ok(count >= 10, `Filter "${f}" only matched ${count} entries`);
      }, { owner: 'Agent 3', suspect: 'app.js matchesCategoryFilter / data/vocab-pack.json' });
    }

    // 190 Search / Filter / SQLi / Unicode / Regex stress queries against BOTH SQLite & app.js #vocabSearch
    const searchInput = h.document.getElementById('vocabSearch');
    const rng = createRng(20261222);
    const fixedQueries = [
      "'; DROP TABLE base_dictionary; --",
      "' OR '1'='1",
      '" OR ""="',
      '1; DELETE FROM user_vocabulary; --',
      "' UNION SELECT * FROM sqlite_master --",
      '%', '_', '%%', '__', '%_%', '\\', '\\\\',
      '[.*+?^${}()|[]]', '(a+)+$', '.*?', '^test$', '{1,9999}',
      'A'.repeat(2000),
      'định hướng', 'dinh huong',
      'định hướng'.normalize('NFD'),
      'CHIẾN LƯỢC', 'MILESTONE', '  clear   direction  ',
      '🔥🚀🎉', '\u0000\u0007\t\r\n', '', '   ', '\uFEFFmilestone',
      'c++', 'a/b', 'trade-off', "let's", '“quote”',
      'dự án'.normalize('NFC'), 'dự án'.normalize('NFD'),
      'bằng chứng thực nghiệm'.normalize('NFD'),
      'phương pháp luận'.normalize('NFD'),
      'hội thảo', 'tiến độ', 'hiệu suất', 'rủi ro'
    ];
    const filters = ['all', 'saved', 'review', 'Work', 'Academic', 'Idioms'];
    const stmt = db.prepare('SELECT COUNT(*) AS c FROM base_dictionary WHERE en LIKE ? ESCAPE \'\\\' OR vi LIKE ? ESCAPE \'\\\'');
    for (let i = 0; i < 190; i++) {
      let q;
      if (i < fixedQueries.length) {
        q = fixedQueries[i];
      } else if (i % 3 === 0) {
        // Random substring from real entry (sometimes upper, sometimes NFD)
        const e = pick(rng, entries);
        const raw = rng() > 0.5 ? e.en : e.vi;
        const start = Math.floor(rng() * Math.max(1, raw.length - 2));
        q = raw.slice(start, start + 2 + Math.floor(rng() * 6));
        if (rng() > 0.65) q = q.toUpperCase();
        if (rng() > 0.75) q = q.normalize('NFD');
      } else if (i % 3 === 1) {
        // Random fuzz mix of quotes, regex, SQLi tokens
        const pool = ["'", '"', ';', '--', '%', '_', '[', ']', '(', ')', '*', '+', '?', '^', '$', '\\', 'OR', 'DROP', 'đ', 'ă', 'ơ', '🔥', '\n', ' '];
        q = Array.from({ length: 1 + Math.floor(rng() * 14) }, () => pick(rng, pool)).join('');
      } else {
        const e = pick(rng, entries);
        q = e.ipa.slice(0, 4 + Math.floor(rng() * 6));
      }
      const f = pick(rng, filters);
      const isNfdVi = i < fixedQueries.length && q === 'định hướng'.normalize('NFD') || q === 'dự án'.normalize('NFD') || q === 'bằng chứng thực nghiệm'.normalize('NFD') || q === 'phương pháp luận'.normalize('NFD');

      test(S, `Search/Filter/SQLi #${i + 1} (${f}): ${JSON.stringify(q).slice(0, 32)}`, () => {
        // 1. Parameterized SQLite query must never throw or drop table
        const escapedLike = `%${q.replace(/[\\%_]/g, m => `\\${m}`)}%`;
        const row = stmt.get(escapedLike, escapedLike);
        assert.ok(typeof row.c === 'number' && row.c >= 0);

        // 2. Real app.js UI search + filter must not throw
        const fBtn = h.document.querySelector(`#vocabFilters button[data-filter="${f}"]`);
        fBtn.click();
        searchInput.value = q;
        searchInput.dispatchEvent(new MockEvent('input', { bubbles: true }));
        const table = h.document.getElementById('vocabTable');
        assert.ok(table.innerHTML.length > 0);

        // If specifically testing NFD Vietnamese search, check whether it finds the NFC entry!
        if (isNfdVi) {
          h.document.querySelector('#vocabFilters button[data-filter="all"]').click();
          searchInput.value = q;
          searchInput.dispatchEvent(new MockEvent('input', { bubbles: true }));
          const nfcQuery = q.normalize('NFC');
          const shouldMatch = entries.some(e => e.vi.toLowerCase().includes(nfcQuery.toLowerCase()));
          const actualEmpty = table.innerHTML.includes('empty-state');
          if (shouldMatch && actualEmpty) {
            throw new Error(`NFD Vietnamese search "${nfcQuery}" failed to match NFC dictionary entry`);
          }
        }
      }, {
        owner: 'Agent 3',
        suspect: isNfdVi ? 'app.js:442 getFilteredVocab (missing .normalize("NFC"))' : 'app.js / sqlite',
        input: q,
        expected: isNfdVi ? 'Matches NFC entry regardless of NFD/NFC input form' : 'No crash, table intact',
        actual: isNfdVi ? 'Returns empty state for NFD input' : undefined
      });
    }

    // Final SQLite integrity check after all 190 injection queries
    test(S, 'SQLite base_dictionary still intact with exact row count after SQLi storm', () => {
      const c = db.prepare('SELECT COUNT(*) AS c FROM base_dictionary').get();
      assert.equal(c.c, entries.length);
    }, { owner: 'Agent 1', suspect: 'data/earflow-vocab.sqlite' });
  } finally {
    db.close();
  }
}

// =========================================================================
// SUITE 3 — XSS Fuzzing (125) & Export/Import Round-Trip Fuzzing (125)
// =========================================================================
async function runSuite3() {
  const S_XSS = 'Suite 3A: XSS/Malicious Input Fuzzing';
  const S_IO = 'Suite 3B: CSV/JSON Export-Import Fuzzing';

  const xssPayloads = [
    '<script>alert(1)</script>',
    '<SCRIPT SRC=http://evil.example/x.js></SCRIPT>',
    '<img src=x onerror=alert(1)>',
    '"><img src=x onerror=alert(1)>',
    "'><img src=x onerror=alert(1)>",
    '<svg/onload=alert(1)>',
    '<svg><script>alert(1)</script></svg>',
    '<iframe src="javascript:alert(1)"></iframe>',
    '<body onload=alert(1)>',
    '<input onfocus=alert(1) autofocus>',
    '<a href="javascript:alert(1)">click</a>',
    '<a href="JaVaScRiPt:alert(1)">click</a>',
    '<div onclick="alert(1)">x</div>',
    '<details open ontoggle=alert(1)>',
    '<math><mtext><table><mglyph><style><img src=x onerror=alert(1)>',
    '<object data="javascript:alert(1)">',
    '<embed src="data:text/html,<script>alert(1)</script>">',
    'javascript:alert(document.cookie)',
    'data:text/html;base64,PHNjcmlwdD5hbGVydCgxKTwvc2NyaXB0Pg==',
    '{{constructor.constructor("alert(1)")()}}',
    '${alert(1)}',
    '&lt;img src=x onerror=alert(1)&gt;',
    '\\"; alert(1); //',
    'test" data-action="delete" data-id="x',
    "test' onmouseover='alert(1)",
    '\uFEFF<script>alert(1)</script>',
    'A\r\n<img src=x onerror=alert(1)>',
    'Xin chào <script>alert("vi")</script> thế giới',
    'dự án'.normalize('NFD') + ' <img src=1 onerror=alert(2)>',
    '😀🔥🎧<svg onload=alert(1)>',
    'X'.repeat(3200),
    ' ',
    '\t\r\n',
    '__proto__',
    'constructor',
    'toString',
    '=CMD|\' /C calc\'!A0',
    '+SUM(1,1)',
    '@SUM(1+1)*cmd|\' /C calc\'!A0',
    '-2+3+cmd|\' /C calc\'!A0',
    '\t=1+1',
    '\r=1+1',
    '"><button onclick=alert(1)>evil</button>',
    '<!-- <script>alert(1)</script> -->',
    '<style>body{display:none}</style>',
    '<link rel=stylesheet href=http://evil.example/a.css>',
    '<meta http-equiv="refresh" content="0;url=javascript:alert(1)">',
    '<video><source onerror="alert(1)"></video>',
    '<audio src=x onerror=alert(1)>',
    'word\u0000<script>alert(1)</script>'
  ];

  const channels = ['addWord', 'vocabSearch', 'savePhrase', 'deviceLabel', 'aiModal', 'speechInterimFinal', 'historyRender'];
  const hXss = createEarFlowHarness({ protocol: 'https:' });
  await hXss.flushMicrotasks();

  for (let i = 0; i < 125; i++) {
    const payload = i < xssPayloads.length
      ? xssPayloads[i]
      : `${xssPayloads[i % xssPayloads.length]} #${i}`;
    const channel = channels[i % channels.length];

    await testAsync(S_XSS, `XSS fuzz #${i + 1} via ${channel}`, async () => {
      if (channel === 'addWord') {
        hXss.document.getElementById('addWordBtn').click();
        hXss.document.getElementById('wordEnInput').value = payload;
        hXss.document.getElementById('wordViInput').value = `nghĩa ${payload}`;
        hXss.document.getElementById('wordIpaInput').value = `/${payload}/`;
        hXss.document.getElementById('wordExampleInput').value = `Example ${payload}`;
        hXss.document.getElementById('saveWordBtn').click();
        auditHtmlForXss(hXss.document.getElementById('vocabTable').innerHTML, 'vocabTable');
        auditHtmlForXss(hXss.document.getElementById('sessionGlossaryList').innerHTML, 'sessionGlossaryList');
        hXss.document.getElementById('openFlashcardBtn').click();
        auditHtmlForXss(hXss.document.getElementById('flashcardTerm').innerHTML, 'flashcardTerm');
        hXss.document.getElementById('closeFlashcardModal').click();
      } else if (channel === 'vocabSearch') {
        const s = hXss.document.getElementById('vocabSearch');
        s.value = payload;
        s.dispatchEvent(new MockEvent('input', { bubbles: true }));
        auditHtmlForXss(hXss.document.getElementById('vocabTable').innerHTML, 'vocabTable(search)');
        s.value = '';
        s.dispatchEvent(new MockEvent('input', { bubbles: true }));
      } else if (channel === 'deviceLabel') {
        hXss.setDevices([
          { deviceId: `dev-${i}`, groupId: 'g', kind: 'audiooutput', label: payload },
          { deviceId: `in-${i}`, groupId: 'g', kind: 'audioinput', label: `Mic ${payload}` }
        ]);
        await hXss.fireDeviceChange();
        await hXss.flushMicrotasks();
        auditHtmlForXss(hXss.document.getElementById('deviceList').innerHTML, 'deviceList');
        auditHtmlForXss(hXss.document.getElementById('permList').innerHTML, 'permList');
      } else if (channel === 'aiModal') {
        hXss.document.getElementById('openAiModalSettingsBtn').click();
        hXss.document.querySelector('#aiProviders button[data-provider="custom"]').click();
        hXss.document.getElementById('aiEndpointInput').value = payload;
        hXss.document.getElementById('aiKeyInput').value = payload;
        hXss.document.getElementById('saveAiBtn').click();
        auditHtmlForXss(hXss.document.getElementById('aiSettingDesc').innerHTML, 'aiSettingDesc');
        auditHtmlForXss(hXss.document.getElementById('toast').innerHTML, 'toast');
        hXss.document.getElementById('closeAiModal').click();
      } else if (channel === 'speechInterimFinal') {
        hXss.document.getElementById('modeMicBtn').click();
        hXss.document.getElementById('startBtn').click();
        await hXss.flushMicrotasks(12);
        const rec = hXss.spawnedRecognitions[hXss.spawnedRecognitions.length - 1];
        if (rec && rec.onresult) {
          rec.onresult({
            resultIndex: 0,
            results: [{ isFinal: false, 0: { transcript: payload, confidence: 0.9 } }]
          });
          rec.onresult({
            resultIndex: 0,
            results: [{ isFinal: true, 0: { transcript: payload, confidence: 0.95 } }]
          });
          await hXss.flushMicrotasks(10);
        }
        auditHtmlForXss(hXss.document.getElementById('sourceText').innerHTML, 'sourceText');
        auditHtmlForXss(hXss.document.getElementById('translationText').innerHTML, 'translationText');
        auditHtmlForXss(hXss.document.getElementById('liveFeedList').innerHTML, 'liveFeedList');
        hXss.document.getElementById('stopBtn').click();
      } else if (channel === 'savePhrase') {
        hXss.document.getElementById('savePhrase').click();
        auditHtmlForXss(hXss.document.getElementById('vocabTable').innerHTML, 'vocabTable(savePhrase)');
      } else if (channel === 'historyRender') {
        hXss.document.querySelector('.nav-item[data-page="history"]').click();
        auditHtmlForXss(hXss.document.getElementById('historyList').innerHTML, 'historyList');
      }
      assert.equal(hXss.uncaughtErrors.length, 0, `Uncaught error: ${hXss.uncaughtErrors[0]}`);
    }, { owner: 'Agent 3', suspect: `app.js (${channel})`, input: payload });
  }

  // ===== 3B: 125 Export/Import CSV & JSON Round-Trip Fuzz Tests =====
  const rng = createRng(42069);

  // Specifically add 1 test checking CSV Formula Injection sanitization on export
  await testAsync(S_IO, 'CSV Export neutralizes formula injection (=CMD, +SUM, @SUM, -2+3)', async () => {
    const h = createEarFlowHarness();
    h.document.getElementById('addWordBtn').click();
    h.document.getElementById('wordEnInput').value = "=CMD|' /C calc'!A0";
    h.document.getElementById('wordViInput').value = '+SUM(1,1)';
    h.document.getElementById('wordExampleInput').value = '@SUM(1+1)';
    h.document.getElementById('saveWordBtn').click();
    h.document.getElementById('exportCsvBtn').click();
    const csv = h.downloads[h.downloads.length - 1].content;
    const firstDataLine = csv.replace(/^\uFEFF/, '').split(/\r?\n/)[1] || '';
    if (/(^|,)"?[=+\-@]/.test(firstDataLine)) {
      throw new Error(`CSV formula injection not neutralized in exported row: ${firstDataLine}`);
    }
  }, {
    owner: 'Agent 3',
    suspect: 'app.js:1325 csvCell()',
    expected: 'Leading =, +, -, @ characters escaped/prefixed (e.g., single quote) in exported CSV',
    actual: 'Raw =CMD / +SUM / @SUM written directly into CSV cells'
  });

  // Malformed & edge-case import tests (35 tests)
  const badImports = [
    { name: 'broken.json', content: '{bad json' },
    { name: 'null.json', content: 'null' },
    { name: 'str.json', content: '"just a string"' },
    { name: 'num.json', content: '12345' },
    { name: 'bool.json', content: 'true' },
    { name: 'emptyobj.json', content: '{}' },
    { name: 'wrongschema.json', content: '{"entries": "not-array"}' },
    { name: 'missingfields.json', content: '[{"en":"onlyen"},{"vi":"onlyvi"},null,{}]' },
    { name: 'empty.csv', content: '' },
    { name: 'headeronly.csv', content: '\uFEFFen,vi,ipa,category\r\n' },
    { name: 'spacesonly.csv', content: '   \r\n  \n' },
    { name: 'unclosedquote.csv', content: 'en,vi\n"hello,"xin chào\nunclosed,"world' },
    { name: 'bracketstart.csv', content: '[not json]\nen,vi\nalpha,an-pha' },
    { name: 'onecol.csv', content: 'en\nhello\nworld' },
    { name: 'extracols.csv', content: 'en,vi,extra1,extra2\n"fuzz-extra","nghĩa mở rộng",a,b' },
    { name: 'reversed.csv', content: 'vi,en\n"xin chào test","hello-rev-1"\n"tạm biệt test","bye-rev-1"' },
    { name: 'crlf_bom.csv', content: '\uFEFFen,vi,ipa\r\n"bom-word-1","từ có BOM","/bɒm/"\r\n' },
    { name: 'dupinfile.csv', content: 'en,vi\n"dup-x","nghĩa 1"\n"DUP-X","nghĩa 2"' },
    { name: 'dupinfile.json', content: '[{"en":"dup-j","vi":"một"},{"en":"DUP-J","vi":"hai"}]' },
    { name: 'proto.json', content: '{"entries":[{"en":"safe-p","vi":"an toàn"}],"flags":{"__proto__":{"polluted":true}}}' },
    { name: 'emptyarray.json', content: '[]' },
    { name: 'dupbase.csv', content: 'en,vi\n"milestone","cột mốc trùng base"' },
    { name: 'dupbase.json', content: '[{"en":"clear direction","vi":"trùng gốc"}]' },
    { name: 'noheader_valid.csv', content: 'custom1,nghĩa 1\ncustom2,nghĩa 2' },
    { name: 'bom_json.json', content: '\uFEFF[{"en":"bomjson","vi":"từ BOM JSON"}]' }
  ];

  // Add 10 extra BOM / whitespace / huge JSON edge cases
  for (let k = 0; k < 10; k++) {
    badImports.push({
      name: `edge-${k}.json`,
      content: k % 2 === 0
        ? JSON.stringify([{ en: `edge-en-${k}`, vi: `nghĩa ${k} "nháy" , dấu phẩy\r\nline2`, ipa: `/e${k}/`, exampleEn: `Ex ${k} 😀` }])
        : `{"userEntries":[{"en":"u-edge-${k}","vi":"tiếng Việt ${k}"}],"flags":{"u-${k}":{"saved":true}}}`
    });
  }

  for (let i = 0; i < badImports.length; i++) {
    const tc = badImports[i];
    test(S_IO, `Import edge/malformed #${i + 1}: ${tc.name}`, () => {
      const h = createEarFlowHarness();
      // Seed 1 existing personal word that MUST survive any bad import!
      h.document.getElementById('addWordBtn').click();
      h.document.getElementById('wordEnInput').value = 'survivor-word';
      h.document.getElementById('wordViInput').value = 'từ sống sót';
      h.document.getElementById('saveWordBtn').click();
      const beforeCount = Number(h.document.getElementById('vocabNavCount').textContent);

      h.importFile(tc.name, tc.content);

      const afterCount = Number(h.document.getElementById('vocabNavCount').textContent);
      assert.ok(afterCount >= beforeCount, `Lost entries on import ${tc.name}: ${beforeCount} -> ${afterCount}`);
      assert.ok(h.document.getElementById('vocabTable').innerHTML.includes('survivor-word'), 'Survivor word disappeared');
      assert.equal(({}).polluted, undefined, 'Prototype polluted!');

      // Flag specific real bugs honestly
      if (tc.name === 'bracketstart.csv') {
        const added = afterCount > beforeCount;
        if (!added) throw new Error('CSV file starting with "[" was misclassified as JSON and failed to import');
      }
      if (tc.name === 'bom_json.json') {
        const added = afterCount > beforeCount;
        if (!added) throw new Error('UTF-8 BOM before JSON array caused JSON.parse failure');
      }
    }, {
      owner: 'Agent 3',
      suspect: tc.name === 'bracketstart.csv' || tc.name === 'bom_json.json' ? 'app.js:1406 handleImportFile()' : 'app.js:1400',
      input: `${tc.name}: ${tc.content}`,
      expected: tc.name === 'bom_json.json' ? 'Strips UTF-8 BOM before JSON.parse' : tc.name === 'bracketstart.csv' ? 'Uses .csv extension instead of sniffing "["' : 'Preserves existing vocab without crash'
    });
  }

  // 89 randomized JSON & CSV Export -> Import Round-Trip fuzz tests
  const specialSnippets = [
    'comma, inside',
    'quote "double" test',
    'nested ""quotes"" here',
    'line1\r\nline2',
    'line1\nline2',
    'tiếng Việt đầy đủ dấu ăâđêôơư',
    'NFD ' + 'việc học tập'.normalize('NFD'),
    'emoji 🎧🚀✨',
    'tabs\tand\tspaces',
    'a/b; c, d',
    'very-long-' + 'x'.repeat(180),
    'slash \\ backslash'
  ];

  for (let i = 0; i < 89; i++) {
    const isCsv = i % 2 === 0;
    const label = isCsv ? 'CSV' : 'JSON';
    test(S_IO, `Export→Import ${label} round-trip fuzz #${i + 1}`, () => {
      const h1 = createEarFlowHarness();
      const batchSize = 1 + (i % 4);
      const expected = [];
      for (let b = 0; b < batchSize; b++) {
        const en = `rt-${i}-${b} ${pick(rng, specialSnippets).replace(/[\r\n]/g, isCsv ? ' ' : ' ')}`;
        const vi = `vi-${i}-${b} ${pick(rng, specialSnippets)}`;
        const ipa = `/rt${i}${b}/`;
        const example = `Ex ${i}-${b}: ${pick(rng, specialSnippets)}`;
        h1.document.getElementById('addWordBtn').click();
        h1.document.getElementById('wordEnInput').value = en;
        h1.document.getElementById('wordViInput').value = vi;
        h1.document.getElementById('wordIpaInput').value = ipa;
        h1.document.getElementById('wordExampleInput').value = example;
        h1.document.getElementById('saveWordBtn').click();
        expected.push({ en: en.trim(), vi: vi.trim(), ipa: ipa.trim(), exampleEn: example.trim() });
      }

      h1.document.getElementById(isCsv ? 'exportCsvBtn' : 'exportJsonBtn').click();
      assert.ok(h1.downloads.length >= 1, 'No download triggered');
      const exported = h1.downloads[h1.downloads.length - 1];
      if (isCsv) {
        assert.ok(exported.content.startsWith('\uFEFF'), 'CSV missing UTF-8 BOM');
      } else {
        const parsed = JSON.parse(exported.content);
        assert.equal(parsed.app, 'EarFlow');
        assert.ok(Array.isArray(parsed.userEntries));
      }

      // Import into fresh VM
      const h2 = createEarFlowHarness();
      const baseCount = Number(h2.document.getElementById('vocabNavCount').textContent);
      h2.importFile(exported.filename, exported.content);
      const afterCount = Number(h2.document.getElementById('vocabNavCount').textContent);
      assert.equal(afterCount, baseCount + expected.length, `Expected ${baseCount + expected.length} entries, got ${afterCount}`);

      const stored = JSON.parse(h2.localStorage.getItem('earflow_user_vocab') || '[]');
      for (const exp of expected) {
        const found = stored.find(x => x.en === exp.en);
        assert.ok(found, `Missing round-tripped entry: ${exp.en}`);
        assert.equal(found.vi, exp.vi, `Mismatch vi for ${exp.en}`);
        assert.equal(found.ipa, exp.ipa, `Mismatch ipa for ${exp.en}`);
        assert.equal(found.exampleEn, exp.exampleEn, `Mismatch exampleEn for ${exp.en}`);
      }
    }, { owner: 'Agent 3', suspect: isCsv ? 'app.js:1325 csvCell / parseCsv' : 'app.js:1311 exportVocabularyJson' });
  }
}

// =========================================================================
// SUITE 4 — Auto-Device-Permissions, Overconstrained, devicechange,
//           WakeLock, Echo Guard & SW Registration (>= 150 tests)
// =========================================================================
async function runSuite4() {
  const S = 'Suite 4: Permissions/Devices/WakeLock/Echo/SW';

  // 4a. Full granted (5/5)
  await testAsync(S, 'requestAllDevicePermissions full 5/5 granted', async () => {
    const h = createEarFlowHarness();
    await h.flushMicrotasks();
    const res = await h.Engine.requestAllDevicePermissions({ captureProfile: 'clean', forceEchoCancel: false });
    const stats = h.getStats();
    assert.equal(res.hasRealDevices, true);
    assert.equal(res.audioContextState, 'running');
    assert.equal(res.wakeLockActive, true);
    assert.ok(stats.tracksStopped >= 1, 'Mic tracks must be stopped immediately');
    assert.ok(stats.storagePersistCalls >= 1);
    assert.ok(stats.notifRequests >= 1);
    for (const k of ['microphone', 'devices', 'wakeLock', 'storage', 'notifications']) {
      assert.equal(res.permissions[k].state, 'granted', `Permission ${k} should be granted`);
    }
    assert.ok(res.summary.includes('5/5'));
  }, { owner: 'Agent 3', suspect: 'translator-engine.js:1892' });

  // 4b. OverconstrainedError / TypeError / NotSupportedError fallback to { audio: true }
  for (const errName of ['OverconstrainedError', 'TypeError', 'NotSupportedError']) {
    await testAsync(S, `getUserMedia ${errName} falls back to { audio: true } & stops tracks`, async () => {
      let stopped = 0;
      const h = createEarFlowHarness({
        async getUserMediaFn(constraints, attempt) {
          if (attempt === 1) {
            const e = new Error(errName);
            e.name = errName;
            throw e;
          }
          assert.equal(constraints && constraints.audio, true);
          assert.equal(Object.keys(constraints).length, 1);
          return { getTracks: () => [{ stop() { stopped++; } }] };
        }
      });
      const res = await h.Engine.requestAllDevicePermissions();
      assert.equal(h.getStats().getUserMediaCalls.length, 2);
      assert.equal(stopped, 1);
      assert.equal(res.permissions.microphone.state, 'granted');
    }, { owner: 'Agent 3', suspect: 'translator-engine.js:1905' });
  }

  // 4c. Individual permission denials & throws
  const denialCases = [
    { name: 'NotAllowedError', opts: { micPerm: 'denied', getUserMediaFn: async () => { const e = new Error('no'); e.name = 'NotAllowedError'; throw e; } }, check: r => r.permissions.microphone.state === 'denied' },
    { name: 'PermissionDeniedError', opts: { micPerm: 'prompt', getUserMediaFn: async () => { const e = new Error('no'); e.name = 'PermissionDeniedError'; throw e; } }, check: r => r.permissions.microphone.state === 'prompt' || r.permissions.microphone.state === 'denied' },
    { name: 'Notification denied', opts: { notifApiPerm: 'denied', notifPerm: 'denied' }, check: r => r.permissions.notifications.state === 'denied' },
    { name: 'Notification throws', opts: { notifThrow: true, notifPerm: 'prompt' }, check: r => typeof r.permissions.notifications.state === 'string' },
    { name: 'storage.persist returns false', opts: { storagePersistResult: false, storagePerm: 'denied' }, check: r => r.permissions.storage.state === 'denied' },
    { name: 'storage.persisted throws', opts: { storagePersistedThrow: true, storagePersistResult: false, storagePerm: 'prompt' }, check: r => typeof r.permissions.storage.state === 'string' },
    { name: 'wakeLock throws', opts: { wakeLockThrow: true, wakePerm: 'denied' }, check: r => r.wakeLockActive === false && r.permissions.wakeLock.state === 'denied' },
    { name: 'AudioContext throws', opts: { audioCtxThrow: true }, check: r => r.audioContextState === 'error' },
    { name: 'AudioContext resume throws', opts: { audioCtxResumeThrow: true }, check: r => r.audioContextState === 'error' },
    { name: 'enumerateDevices throws', opts: { enumerateThrow: true }, check: r => r.hasRealDevices === false && r.audioOutputs.length === 0 },
    { name: 'permissions.query throws', opts: { permissionsThrow: true }, check: r => typeof r.permissions.microphone.state === 'string' },
    { name: 'throwStorage (file:// restricted localStorage)', opts: { throwStorage: true }, check: r => Boolean(r.permissions) }
  ];
  for (const dc of denialCases) {
    await testAsync(S, `Permission edge case: ${dc.name}`, async () => {
      const h = createEarFlowHarness(dc.opts);
      const res = await h.Engine.requestAllDevicePermissions();
      assert.ok(dc.check(res), `Check failed for ${dc.name}: ${JSON.stringify(res.permissions)}`);
    }, { owner: 'Agent 3', suspect: 'translator-engine.js:1892' });
  }

  // 4d. Missing browser API combinations (64 combinations via 6-bit mask!)
  const apiFlags = ['hasPermissions', 'hasMediaDevices', 'hasWakeLock', 'hasStorageApi', 'hasNotification', 'hasAudioContext'];
  for (let mask = 0; mask < 64; mask++) {
    const opts = {};
    const labelParts = [];
    for (let b = 0; b < apiFlags.length; b++) {
      const enabled = (mask & (1 << b)) !== 0;
      opts[apiFlags[b]] = enabled;
      if (!enabled) labelParts.push(apiFlags[b].replace('has', ''));
    }
    const label = labelParts.length ? `missing [${labelParts.join(',')}]` : 'all APIs present';
    await testAsync(S, `Legacy browser matrix #${mask + 1}: ${label}`, async () => {
      const h = createEarFlowHarness(opts);
      await h.flushMicrotasks();
      const q = await h.Engine.queryAllDevicePermissions();
      const r = await h.Engine.requestAllDevicePermissions();
      assert.ok(q && r && r.permissions);
      if (!opts.hasMediaDevices) assert.equal(r.permissions.microphone.state, 'unsupported');
      if (!opts.hasWakeLock) assert.equal(r.permissions.wakeLock.state, 'unsupported');
      if (!opts.hasStorageApi) assert.equal(r.permissions.storage.state, 'unsupported');
      if (!opts.hasNotification) assert.equal(r.permissions.notifications.state, 'unsupported');
      assert.equal(h.uncaughtErrors.length, 0);
    }, { owner: 'Agent 3', suspect: 'translator-engine.js / app.js' });
  }

  // 4e. Rapid devicechange storms (25 cycles) & REAL DEVICE / BLUETOOTH / FALLBACK tags
  const devicePools = [
    [
      { deviceId: 'bt1', kind: 'audiooutput', label: 'AirPods Pro 2' },
      { deviceId: 'sp1', kind: 'audiooutput', label: 'Phone speaker' }
    ],
    [
      { deviceId: 'bt2', kind: 'audiooutput', label: 'Sony WH-1000XM5 Wireless' },
      { deviceId: 'bt3', kind: 'audiooutput', label: 'Samsung Galaxy Buds2' }
    ],
    [
      { deviceId: 'wd1', kind: 'audiooutput', label: 'USB-C DAC Headphones' },
      { deviceId: 'in1', kind: 'audioinput', label: 'USB Condenser Mic' }
    ],
    [
      { deviceId: 'default', kind: 'audiooutput', label: '' }
    ],
    [
      { deviceId: 'bt4', kind: 'audiooutput', label: 'Jabra Bluetooth Headset' },
      { deviceId: 'sp2', kind: 'audiooutput', label: 'Internal Speakers' }
    ]
  ];
  const hDev = createEarFlowHarness();
  await hDev.flushMicrotasks();
  for (let i = 0; i < 25; i++) {
    await testAsync(S, `devicechange storm #${i + 1}`, async () => {
      const pool = devicePools[i % devicePools.length];
      hDev.setDevices(pool);
      await hDev.fireDeviceChange();
      await hDev.flushMicrotasks();
      const html = hDev.document.getElementById('deviceList').innerHTML;
      if (i % 5 === 0) assert.ok(html.includes('BLUETOOTH'), 'Expected BLUETOOTH tag');
      if (i % 5 === 2) assert.ok(html.includes('REAL DEVICE'), 'Expected REAL DEVICE tag');
      if (i % 5 === 3) assert.ok(html.includes('FALLBACK'), 'Expected FALLBACK tag when no real labels');
      assert.equal(hDev.uncaughtErrors.length, 0);
    }, { owner: 'Agent 3', suspect: 'app.js:742 / translator-engine.js:1673' });
  }

  // 4f. Echo Guard device name matrix (30 tests)
  const speakerMatrix = [
    ['Phone speaker', true],
    ['Internal Speakers', true],
    ['Loa điện thoại', true],
    ['Built-in output', true],
    ['MacBook Pro Speakers', true],
    ['External Speaker', true],
    ['Loa ngoài Bluetooth', true],
    ['USB Speakerphone', true], // tricky compound word!
    ['AirPods Pro', false],
    ['Wired headphones', false],
    ['Galaxy Buds', false],
    ['Sony WH-1000XM5', false],
    ['3.5mm Earphones', false],
    ['USB-C DAC', false],
    ['', false],
    ['Headset earpiece', false],
    ['Bluetooth audio', false],
    ['iPhone Receiver', false],
    ['Desk speakers (Realtek)', true],
    ['Loa máy tính', true]
  ];
  const hEcho = createEarFlowHarness();
  for (let i = 0; i < speakerMatrix.length; i++) {
    const [devName, expected] = speakerMatrix[i];
    test(S, `isSpeakerOutput("${devName}") === ${expected}`, () => {
      assert.equal(hEcho.Engine.isSpeakerOutput(devName), expected);
    }, {
      owner: 'Agent 3',
      suspect: 'translator-engine.js:1625 SPEAKER_RE',
      expected: String(expected),
      actual: String(!expected)
    });
  }

  // UI Echo banner toggle & mid-TTS Echo Guard tests (10 tests)
  for (let i = 0; i < 10; i++) {
    await testAsync(S, `Echo Guard UI + WakeLock + mid-TTS toggle #${i + 1}`, async () => {
      const h = createEarFlowHarness({ protocol: 'https:', holdTtsOpen: true });
      await h.flushMicrotasks(25);
      if (i % 2 === 0) {
        // Choose Phone speaker -> #echoBanner visible
        h.document.getElementById('routeBtn').click();
        const spBtn = h.document.querySelector('#deviceList button[data-device="Phone speaker"]');
        assert.ok(spBtn);
        spBtn.click();
        assert.equal(h.document.getElementById('echoBanner').classList.contains('hidden'), false);
        // Start mic session and play translation -> speech listener pausedForEcho
        h.document.getElementById('modeMicBtn').click();
        h.document.getElementById('startBtn').click();
        await h.flushMicrotasks(40);
        h.document.getElementById('speakBtn').click();
        const utt = h.spokenUtterances[h.spokenUtterances.length - 1];
        assert.ok(utt, 'Expected utterance spoken');
        assert.ok(h.document.getElementById('sourceClarity').textContent.includes('Echo Guard'));
        // Finish TTS -> advance 260ms cooldown -> resumes listening
        if (utt.onend) utt.onend();
        h.advanceTimers(300);
        assert.ok(h.spawnedRecognitions.length >= 2, 'Mic should resume after cooldown');
        h.document.getElementById('stopBtn').click();
      } else {
        // Choose AirPods Pro -> #echoBanner hidden
        h.document.getElementById('routeBtn').click();
        const apBtn = h.document.querySelector('#deviceList button[data-device="AirPods Pro"]');
        assert.ok(apBtn);
        apBtn.click();
        assert.equal(h.document.getElementById('echoBanner').classList.contains('hidden'), true);
      }
    }, { owner: 'Agent 3', suspect: 'app.js:849 playWithEchoGuard' });
  }

  // 4g. visibilitychange WakeLock behavior (running vs stopped)
  await testAsync(S, 'visibilitychange re-acquires WakeLock when running', async () => {
    const h = createEarFlowHarness();
    h.document.getElementById('modeDemoBtn').click();
    h.document.getElementById('startBtn').click();
    await h.flushMicrotasks(10);
    await h.Engine.releaseWakeLock();
    assert.equal(h.Engine.isWakeLockActive(), false);
    const beforeReq = h.getStats().wakeLockRequests;
    h.fireVisibility('visible');
    await h.flushMicrotasks(10);
    assert.ok(h.getStats().wakeLockRequests > beforeReq, 'Expected wakeLock re-acquire when running');
    h.document.getElementById('stopBtn').click();
  }, { owner: 'Agent 3', suspect: 'app.js:2196' });

  await testAsync(S, 'visibilitychange does NOT acquire WakeLock when stopped', async () => {
    const h = createEarFlowHarness();
    await h.flushMicrotasks();
    const beforeReq = h.getStats().wakeLockRequests;
    h.fireVisibility('visible');
    await h.flushMicrotasks(10);
    assert.equal(h.getStats().wakeLockRequests, beforeReq);
  }, { owner: 'Agent 3', suspect: 'app.js:2196' });

  // 4h. SW registration protocol gating (file:// vs http:// vs https://)
  for (const proto of ['file:', 'http:', 'https:']) {
    test(S, `Service Worker registration on ${proto}`, () => {
      const h = createEarFlowHarness({ protocol: proto });
      h.fireLoad();
      if (proto === 'file:') {
        assert.equal(h.swRegistrations.length, 0, 'Must NOT register SW on file://');
      } else {
        assert.deepEqual(h.swRegistrations, ['sw.js']);
      }
    }, { owner: 'Agent 3', suspect: 'app.js:2208' });
  }

  // 4i. Race condition test: start(mic) -> stop -> start(mic) while permission promise pending
  await testAsync(S, 'Async race: start(mic) -> stop -> start(mic) does not double-spawn SpeechListener', async () => {
    let releasePerm;
    const gate = new Promise(resolve => { releasePerm = resolve; });
    const h = createEarFlowHarness({
      async getUserMediaFn() {
        await gate;
        return { getTracks: () => [{ stop() {} }] };
      }
    });
    await h.flushMicrotasks(35);
    h.document.getElementById('modeMicBtn').click();
    h.document.getElementById('startBtn').click(); // pending #1
    h.document.getElementById('stopBtn').click();  // stops
    h.document.getElementById('startBtn').click(); // pending #2
    releasePerm();
    await h.flushMicrotasks(50);
    h.document.getElementById('stopBtn').click();
    // If both startSession calls resumed, spawnedRecognitions > 1 and the first could leak
    if (h.spawnedRecognitions.length > 1) {
      throw new Error(`Double SpeechRecognition spawned (${h.spawnedRecognitions.length}) due to missing session token check after await grantAllPermissionsInteractive`);
    }
  }, { owner: 'Agent 3', suspect: 'app.js:1122 startSession()' });

  // 4j. Additional UI button wiring check: #grantAllPermsBtn
  await testAsync(S, '#grantAllPermsBtn updates permList and summary text', async () => {
    const h = createEarFlowHarness({ micPerm: 'prompt', notifApiPerm: 'default', notifPerm: 'prompt' });
    await h.flushMicrotasks();
    h.document.getElementById('grantAllPermsBtn').click();
    await h.flushMicrotasks(20);
    assert.ok(h.document.getElementById('permList').innerHTML.includes('perm-granted'));
    assert.ok(h.document.getElementById('permSummaryText').textContent.includes('5/5') || h.document.getElementById('permSummaryText').textContent.includes('Đã cấp'));
  }, { owner: 'Agent 3', suspect: 'app.js:679 grantAllPermissionsInteractive' });

  // Extra 10 voice-picker & TTS queue depth tests
  for (let r = 0; r < 10; r++) {
    test(S, `TTS queue rate & voice selection #${r + 1}`, () => {
      const h = createEarFlowHarness({ holdTtsOpen: true });
      const vVi = h.Engine.getBestVoice('vi');
      const vEn = h.Engine.getBestVoice('en');
      assert.ok(vVi && vVi.lang.startsWith('vi'));
      assert.ok(vEn && vEn.lang.startsWith('en'));
      const first = h.Engine.speakText('Câu thứ nhất ' + r, 'vi', r % 2 === 0 ? 'auto' : '1.15');
      const second = h.Engine.speakText('Câu thứ hai ' + r, 'vi', 'auto');
      assert.ok(first.rate >= 0.9 && first.rate <= 1.2);
      assert.equal(second.rate, 1.2, 'Auto speed-up should accelerate to 1.2x when queue depth > 1');
      h.Engine.stopSpeaking();
      assert.equal(h.Engine.getTtsQueueLength(), 0);
    }, { owner: 'Agent 3', suspect: 'translator-engine.js:1500' });
  }
}

// =========================================================================
// SUITE 5 — Translation Engine, detectLanguage, Glossary & 4-Provider Chaos
// =========================================================================
async function runSuite5() {
  const S = 'Suite 5: Translation Engine & 4-Provider Chaos';
  const h = createEarFlowHarness();
  const Engine = h.Engine;
  const vocab = h.vocabPack.entries;

  // 5a. 55 detectLanguage tests (EN, VI NFC, VI NFD, VI unaccented, code-switching, numbers/URLs/empty)
  const langCases = [
    ['When you start a new project, you need a clear direction.', 'en'],
    ['The quick brown fox jumps over the lazy dog.', 'en'],
    ['We should review the quarterly metrics before lunch.', 'en'],
    ['Could you please send me the API documentation?', 'en'],
    ['Machine learning models require clean empirical data.', 'en'],
    ['Hello, how are you today?', 'en'],
    ['What is the price of this ticket?', 'en'],
    ['Let us align on the next milestone.', 'en'],
    ['Please turn on the microphone.', 'en'],
    ['There is a trade-off between speed and quality.', 'en'],
    ['Xin chào, hôm nay bạn khỏe không?', 'vi'],
    ['Chúng ta cần thống nhất về tiến độ dự án.', 'vi'],
    ['Hôm nay bài giảng rất hay và dễ hiểu.', 'vi'],
    ['Làm ơn nói chậm lại một chút nhé.', 'vi'],
    ['Cảm ơn bạn đã hỗ trợ rất nhiệt tình.', 'vi'],
    ['Tôi muốn hỏi đường ra nhà ga gần nhất.', 'vi'],
    ['Đây là bước ngoặt lớn trong nghiên cứu này.', 'vi'],
    ['Kiểm tra chất lượng âm thanh trên tai nghe.', 'vi'],
    ['Đã lưu từ mới vào kho cá nhân.', 'vi'],
    ['Ứng dụng hoạt động ngay cả khi mất mạng.', 'vi'],
    // NFD decomposed Vietnamese (real macOS/iOS paste & IME output!)
    ['Xin chào, hôm nay bạn khỏe không?'.normalize('NFD'), 'vi'],
    ['Dự án mới cần định hướng rõ ràng.'.normalize('NFD'), 'vi'],
    ['Cảm ơn rất nhiều'.normalize('NFD'), 'vi'],
    ['bộ lọc âm thanh'.normalize('NFD'), 'vi'],
    ['đi học'.normalize('NFD'), 'vi'],
    ['đẹp quá'.normalize('NFD'), 'vi'],
    // Unaccented Vietnamese
    ['xin chao moi nguoi hom nay', 'vi'],
    ['cam on ban rat nhieu', 'vi'],
    ['chung ta can hop truoc khi lam viec', 'vi'],
    ['khong duoc dau ban oi', 'vi'],
    // Code-switching EN-VI
    ['Hôm nay team mình cần review lại roadmap và KPI quý tới.', 'vi'],
    ['Em sẽ push code lên branch staging sau meeting.', 'vi'],
    ['We will meet at quán phở Hà Nội tomorrow morning.', 'vi'],
    ['Please check bug ở trang Settings giúp mình.', 'vi'],
    ['Cái feature này bị bottleneck ở khâu QA rồi.', 'vi'],
    // Edge strings (empty, numbers, URLs, emoji)
    ['', 'en'],
    ['   ', 'en'],
    ['1234567890', 'en'],
    ['$1,250.99 €500 ¥3000', 'en'],
    ['https://earflow.example.com/docs?v=1', 'en'],
    ['😀🎧✨', 'en'],
    ['OK', 'en'],
    ['API', 'en'],
    ['VND 500,000', 'en'],
    ['tại', 'vi'],
    ['ổn', 'vi'],
    ['đi', 'vi'],
    ['ờ', 'vi'],
    ['mở', 'vi'],
    ['đủ', 'vi'],
    ['We are ready to deploy the new version.', 'en'],
    ['Anh ấy đã hoàn thành báo cáo tuần.', 'vi'],
    ['Phiên dịch liên tục không cần mạng.', 'vi'],
    ['Please wrap up the call in five minutes.', 'en'],
    ['Let me know if you have any questions.', 'en']
  ];
  for (let i = 0; i < langCases.length; i++) {
    const [text, expected] = langCases[i];
    const isNfd = text !== text.normalize('NFC');
    test(S, `detectLanguage #${i + 1}${isNfd ? ' (NFD)' : ''}: "${text.slice(0, 32)}" -> ${expected}`, () => {
      assert.equal(Engine.detectLanguage(text), expected);
    }, {
      owner: 'Agent 3',
      suspect: isNfd ? 'translator-engine.js:649 detectLanguage (missing .normalize("NFC"))' : 'translator-engine.js:649',
      input: text,
      expected,
      actual: Engine.detectLanguage(text)
    });
  }

  // 5b. 45 findGlossaryHits tests (longest match, no mid-word substring, plurals/past, custom priority, regex terms)
  const customGloss = [
    { id: 'u1', en: 'on the same page', vi: 'cùng nhịp hiểu (custom)', category: 'Personal' },
    { id: 'u2', en: 'page', vi: 'trang giấy', category: 'Core' },
    { id: 'u3', en: 'c++', vi: 'ngôn ngữ C++', category: 'Work' },
    { id: 'u4', en: 'stakeholder', vi: 'bên liên quan', category: 'Work' },
    { id: 'u5', en: 'art', vi: 'nghệ thuật', category: 'Core' },
    { id: 'u6', en: 'milestone', vi: 'cột mốc', category: 'Work' },
    { id: 'u7', en: 'bottleneck', vi: 'điểm nghẽn', category: 'Work' },
    { id: 'u8', en: 'a+b (test)', vi: 'biểu thức thử', category: 'Work' },
    ...vocab
  ];
  test(S, 'findGlossaryHits prioritizes longer phrase ("on the same page" over "page")', () => {
    const hits = Engine.findGlossaryHits('Let us stay on the same page today.', customGloss);
    assert.ok(hits.some(x => x.en === 'on the same page'));
    assert.ok(!hits.some(x => x.en === 'page'));
  }, { owner: 'Agent 3', suspect: 'translator-engine.js:719' });

  test(S, 'findGlossaryHits does NOT match mid-word substring ("art" inside "starting")', () => {
    const hits = Engine.findGlossaryHits('We are starting a smart partition.', [{ id: 't1', en: 'art', vi: 'nghệ thuật' }]);
    assert.equal(hits.length, 0);
  }, { owner: 'Agent 3', suspect: 'translator-engine.js:672' });

  test(S, 'findGlossaryHits matches English plurals/inflections (milestones, stakeholders, bottlenecks)', () => {
    const hits = Engine.findGlossaryHits('All stakeholders hit their milestones and fixed bottlenecks.', customGloss);
    const ens = hits.map(x => x.en);
    assert.ok(ens.includes('stakeholder'));
    assert.ok(ens.includes('milestone'));
    assert.ok(ens.includes('bottleneck'));
  }, { owner: 'Agent 3', suspect: 'translator-engine.js:676' });

  test(S, 'findGlossaryHits safely handles regex metacharacters ("c++", "a+b (test)")', () => {
    const hits = Engine.findGlossaryHits('Learning c++ and a+b (test) together.', customGloss);
    assert.ok(hits.some(x => x.en === 'a+b (test)'));
  }, { owner: 'Agent 3', suspect: 'translator-engine.js:645' });

  for (let i = 0; i < 41; i++) {
    const entry = vocab[i * 5 % vocab.length];
    test(S, `findGlossaryHits real pack entry #${i + 1}: "${entry.en}"`, () => {
      const sentence = i % 2 === 0 ? entry.exampleEn : `Hôm nay chúng ta cần nhớ nghĩa ${entry.vi.split(/[\/;,]/)[0].trim()} nhé.`;
      const hits = Engine.findGlossaryHits(sentence, vocab);
      assert.ok(Array.isArray(hits));
      if (i % 2 === 0 && entry.exampleEn.toLowerCase().includes(entry.en.toLowerCase())) {
        assert.ok(hits.length >= 1, `Expected hit in "${sentence}" for "${entry.en}"`);
      }
    }, { owner: 'Agent 3', suspect: 'translator-engine.js:682' });
  }

  // 5c. 105 translateSegment Chaos tests across all 4 providers (gemini, groq, openai, custom)
  const providers = ['gemini', 'groq', 'openai', 'custom'];
  const chaosCases = [
    { name: 'ok', fn: p => ({ ok: true, status: 200, json: async () => p === 'gemini' ? { candidates: [{ content: { parts: [{ text: 'Bản dịch AI chuẩn' }] } }] } : { choices: [{ message: { content: 'Bản dịch AI chuẩn' } }] } }) },
    { name: 'http-400', fn: () => ({ ok: false, status: 400, json: async () => ({}) }) },
    { name: 'http-401', fn: () => ({ ok: false, status: 401, json: async () => ({}) }) },
    { name: 'http-403', fn: () => ({ ok: false, status: 403, json: async () => ({}) }) },
    { name: 'http-404', fn: () => ({ ok: false, status: 404, json: async () => ({}) }) },
    { name: 'http-429', fn: () => ({ ok: false, status: 429, json: async () => ({}) }) },
    { name: 'http-500', fn: () => ({ ok: false, status: 500, json: async () => ({}) }) },
    { name: 'http-502', fn: () => ({ ok: false, status: 502, json: async () => ({}) }) },
    { name: 'http-503', fn: () => ({ ok: false, status: 503, json: async () => ({}) }) },
    { name: 'network-typeerror', fn: () => { throw new TypeError('Failed to fetch'); } },
    { name: 'abort-error', fn: () => { const e = new Error('aborted'); e.name = 'AbortError'; throw e; } },
    { name: 'corrupt-json', fn: () => ({ ok: true, status: 200, json: async () => { throw new SyntaxError('Unexpected token'); } }) },
    { name: 'empty-obj', fn: () => ({ ok: true, status: 200, json: async () => ({}) }) }
  ];

  let chaosIdx = 0;
  for (const prov of providers) {
    for (const cc of chaosCases) {
      for (const autoFallback of [true, false]) {
        chaosIdx++;
        await testAsync(S, `Chaos #${chaosIdx}: ${prov} / ${cc.name} / fallback=${autoFallback}`, async () => {
          const ch = createEarFlowHarness({
            loadApp: false,
            fetch: async () => cc.fn(prov)
          });
          const res = await ch.Engine.translateSegment({
            text: 'When you start a new project, the first thing you need is a clear direction.',
            sourceLang: 'en',
            targetLang: 'vi',
            aiConfig: {
              connected: true,
              provider: prov,
              endpoint: prov === 'custom' ? 'https://custom.example/v1/chat/completions' : '',
              rawKey: 'test-valid-key-123456',
              style: 'work',
              autoFallback
            },
            vocabList: vocab,
            mode: 'Conversation'
          });
          assert.equal(ch.timeouts.size, 0, 'AbortController timeout leaked!');
          if (cc.name === 'ok') {
            assert.equal(res.tier, 'ai');
            assert.equal(res.translatedText, 'Bản dịch AI chuẩn');
            assert.equal(res.usedFallback, false);
          } else if (autoFallback) {
            assert.equal(res.usedFallback, true);
            assert.equal(res.tier, 'offline-glossary');
            assert.ok(res.translatedText.length > 0);
            assert.ok(res.fallbackReason && res.fallbackReason.length > 0);
          } else {
            assert.equal(res.tier, 'ai-error');
            assert.equal(res.error, true);
          }
        }, { owner: 'Agent 3', suspect: 'translator-engine.js:979 callByoAiTranslate' });
      }
    }
  }

  // Extra 1 test (total 104 + 1 = 105): Chrome Translator API & offline & invalid custom URL
  await testAsync(S, 'translateSegment extra: Chrome Translator API available, unavailable, throws & short key', async () => {
    const hT1 = createEarFlowHarness({
      loadApp: false,
      translatorApi: {
        async availability() { return 'readily'; },
        async create() { return { async translate() { return 'Dịch bởi Chrome On-device'; } }; }
      }
    });
    const r1 = await hT1.Engine.translateSegment({ text: 'Hello world', vocabList: vocab });
    assert.equal(r1.tier, 'browser-on-device');
    assert.equal(r1.translatedText, 'Dịch bởi Chrome On-device');

    const hT2 = createEarFlowHarness({
      loadApp: false,
      onLine: false,
      fetch: async () => { throw new Error('Should not fetch when offline'); }
    });
    const r2 = await hT2.Engine.translateSegment({
      text: 'Hello',
      aiConfig: { connected: true, provider: 'gemini', rawKey: 'valid-key-123456', autoFallback: true },
      vocabList: vocab
    });
    assert.equal(r2.usedFallback, true);
    assert.equal(r2.tier, 'offline-glossary');

    const hT3 = createEarFlowHarness({ loadApp: false });
    const r3 = await hT3.Engine.translateSegment({
      text: 'Hello',
      aiConfig: { connected: true, provider: 'custom', endpoint: 'ftp://bad-url', rawKey: 'valid-key-123456', autoFallback: false },
      vocabList: vocab
    });
    assert.equal(r3.tier, 'ai-error');

    const r4 = await hT3.Engine.translateSegment({
      text: 'Hello',
      aiConfig: { connected: true, provider: 'gemini', rawKey: 'short', autoFallback: true },
      vocabList: vocab
    });
    assert.equal(r4.usedFallback, true);

    const hT5 = createEarFlowHarness({
      loadApp: false,
      legacyAiTranslator: {
        async create() { return { async translate() { return 'Legacy AI Translator OK'; } }; }
      }
    });
    const r5 = await hT5.Engine.translateSegment({ text: 'Hello', vocabList: vocab });
    assert.equal(r5.tier, 'browser-on-device');
    assert.equal(r5.translatedText, 'Legacy AI Translator OK');

    // Empty text
    const r6 = await hT3.Engine.translateSegment({ text: '   ', vocabList: vocab });
    assert.equal(r6.translatedText, '');

    // Empty candidates / empty choices content
    const hT7 = createEarFlowHarness({
      loadApp: false,
      fetch: async () => ({ ok: true, status: 200, json: async () => ({ candidates: [] }) })
    });
    const r7 = await hT7.Engine.translateSegment({
      text: 'Thank you',
      aiConfig: { connected: true, provider: 'gemini', rawKey: 'valid-key-123456', autoFallback: true },
      vocabList: vocab
    });
    assert.equal(r7.usedFallback, true);
  }, { owner: 'Agent 3', suspect: 'translator-engine.js:886 / 1092' });
}

// =========================================================================
// SUITE 6 — Seeded PRNG State-Machine Monkey Testing (200 seeds × 25 steps
//           = 5,000 transitions) + 5 Targeted Regression Probes
// =========================================================================
async function runSuite6() {
  const S = 'Suite 6: Seeded Monkey Testing & Regressions';
  let totalSteps = 0;

  // Audit HTML only if changed since last check (same full tokenization security check, zero wasted re-parses)
  const lastAuditedHtml = new Map();
  function auditIfChanged(key, html, label) {
    if (lastAuditedHtml.get(key) === html) return;
    auditHtmlForXss(html, label);
    lastAuditedHtml.set(key, html);
  }

  for (let seed = 1; seed <= 200; seed++) {
    lastAuditedHtml.clear();
    await testAsync(S, `Monkey seed=${seed} (25 state transitions)`, async () => {
      const rng = createRng(seed * 9973 + 17);
      const h = createEarFlowHarness({
        protocol: 'https:',
        fetch: async () => {
          const r = rng();
          if (r < 0.5) return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: `AI-${seed}` }] } }], choices: [{ message: { content: `AI-${seed}` } }] }) };
          if (r < 0.8) return { ok: false, status: 429, json: async () => ({}) };
          throw new TypeError('offline');
        }
      });
      await h.flushMicrotasks();

      let aiConnected = false;
      let isRunning = false;
      const baseCount = h.vocabPack.entries.length;
      const actions = [
        'nav', 'modal', 'escape', 'banner', 'startStop', 'inputMode', 'presetMode',
        'direction', 'aiToggle', 'speechEvent', 'savePhrase', 'searchVocab',
        'filterVocab', 'addWord', 'vocabAction', 'flashcard', 'history', 'ttsSpeed',
        'grantPerms', 'resetData', 'deviceSwitch'
      ];

      const $ = id => h.document.getElementById(id);
      for (let step = 0; step < 25; step++) {
        totalSteps++;
        const act = pick(rng, actions);

        if (act === 'nav') {
          const page = pick(rng, ['live', 'vocabulary', 'history', 'settings']);
          const nav = h.document.querySelector(`.nav-item[data-page="${page}"]`);
          if (nav) nav.click();
        } else if (act === 'modal') {
          const m = pick(rng, ['routeBtn', 'openAiModalSettingsBtn', 'addWordBtn', 'openFlashcardBtn']);
          $(m).click();
        } else if (act === 'escape') {
          h.fireEscape();
        } else if (act === 'banner') {
          const b = pick(rng, ['snoozeAiBannerBtn', 'dismissAiBannerBtn', 'openAiModalBannerBtn']);
          $(b).click();
        } else if (act === 'startStop') {
          if (!isRunning) {
            $('startBtn').click();
            await h.flushMicrotasks(10);
            isRunning = true;
          } else {
            $('stopBtn').click();
            isRunning = false;
          }
        } else if (act === 'inputMode') {
          $(rng() > 0.5 ? 'modeMicBtn' : 'modeDemoBtn').click();
        } else if (act === 'presetMode') {
          const btn = h.document.querySelector(`.modes .mode[data-mode="${pick(rng, ['Conversation', 'Lecture', 'Media'])}"]`);
          if (btn) btn.click();
        } else if (act === 'direction') {
          $('directionBtn').click();
        } else if (act === 'aiToggle') {
          $('openAiModalSettingsBtn').click();
          if (!aiConnected || rng() > 0.4) {
            const prov = pick(rng, ['gemini', 'groq', 'openai', 'custom']);
            h.document.querySelector(`#aiProviders .ai-provider[data-provider="${prov}"]`).click();
            $('aiEndpointInput').value = prov === 'custom' ? (rng() > 0.2 ? 'https://custom.local/v1/chat/completions' : 'bad-url') : '';
            $('aiKeyInput').value = rng() > 0.15 ? `key-seed-${seed}-${step}` : 'short';
            $('saveAiBtn').click();
            if (!$('aiModal').classList.contains('hidden')) {
              $('closeAiModal').click();
            } else {
              aiConnected = true;
            }
          } else {
            $('disconnectAiBtn').click();
            aiConnected = false;
          }
        } else if (act === 'speechEvent') {
          const rec = h.spawnedRecognitions[h.spawnedRecognitions.length - 1];
          if (rec) {
            const ev = pick(rng, ['interim', 'final', 'no-speech', 'network', 'not-allowed', 'onend']);
            if (ev === 'interim' && rec.onresult) {
              rec.onresult({ resultIndex: 0, results: [{ isFinal: false, 0: { transcript: `interim ${step}`, confidence: 0.8 } }] });
            } else if (ev === 'final' && rec.onresult) {
              rec.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: `We hit a milestone <img src=x> ${step}`, confidence: 0.9 } }] });
              await h.flushMicrotasks(8);
            } else if (ev === 'onend' && rec.onend) {
              rec.onend();
              h.advanceTimers(250);
            } else if (rec.onerror) {
              rec.onerror({ error: ev });
              if (ev === 'not-allowed') isRunning = !$('startBtn').disabled ? false : isRunning;
            }
          }
        } else if (act === 'savePhrase') {
          $('savePhrase').click();
        } else if (act === 'searchVocab') {
          const s = $('vocabSearch');
          s.value = pick(rng, ['', 'milestone', 'định hướng', '<script>', "' OR 1=1"]);
          s.dispatchEvent(new MockEvent('input', { bubbles: true }));
        } else if (act === 'filterVocab') {
          const f = pick(rng, ['all', 'saved', 'review', 'Work', 'Academic', 'Idioms']);
          const btn = h.document.querySelector(`#vocabFilters button[data-filter="${f}"]`);
          if (btn) btn.click();
        } else if (act === 'addWord') {
          $('addWordBtn').click();
          $('wordEnInput').value = `mw-${seed}-${step}`;
          $('wordViInput').value = `nghĩa ${step}`;
          $('saveWordBtn').click();
        } else if (act === 'vocabAction') {
          const btns = h.document.querySelectorAll('#vocabTable button[data-action]');
          if (btns.length) pick(rng, btns).click();
        } else if (act === 'flashcard') {
          if ($('flashcardModal').classList.contains('hidden')) {
            $('openFlashcardBtn').click();
          } else {
            const fb = pick(rng, ['flashcardFlipBtn', 'flashcardSpeakBtn', 'flashcardKnownBtn', 'flashcardReviewBtn', 'flashcardNextBtn', 'closeFlashcardModal']);
            $(fb).click();
          }
        } else if (act === 'history') {
          if (rng() > 0.5) $('clearHistoryBtn').click();
          const t = h.document.querySelector('#historyList button[data-toggle-session]');
          if (t) t.click();
        } else if (act === 'ttsSpeed') {
          const sp = pick(rng, ['0.9', '1.0', '1.15', 'auto']);
          const b = h.document.querySelector(`#speedPills .speed-pill[data-speed="${sp}"]`);
          if (b) b.click();
        } else if (act === 'grantPerms') {
          $('grantAllPermsBtn').click();
          await h.flushMicrotasks(10);
        } else if (act === 'resetData') {
          $('resetLocalDataBtn').click();
          if (rng() > 0.5) $('resetLocalDataBtn').click();
        } else if (act === 'deviceSwitch') {
          $('routeBtn').click();
          const dBtns = h.document.querySelectorAll('#deviceList button[data-device]');
          if (dBtns.length) pick(rng, dBtns).click();
        }

        // Advance fake clock slightly on some steps
        if (step % 4 === 0) h.advanceTimers(1000);

        // ===== Invariants verified after EVERY SINGLE STEP =====
        assert.equal(h.uncaughtErrors.length, 0, `Uncaught error at step ${step} (${act}): ${h.uncaughtErrors[0]}`);
        const userList = JSON.parse(h.localStorage.getItem('earflow_user_vocab') || '[]');
        const navCount = Number($('vocabNavCount').textContent);
        assert.equal(navCount, baseCount + userList.length, `vocabNavCount mismatch at step ${step} (${act}): DOM=${navCount} vs expected=${baseCount + userList.length}`);

        if (aiConnected) {
          assert.ok($('aiPromptBanner').classList.contains('hidden'), `#aiPromptBanner visible while AI connected at step ${step}`);
        }

        const timeTxt = $('sessionTime').textContent;
        assert.ok(/^\d{2,}:\d{2}$/.test(timeTxt), `Invalid sessionTime format: "${timeTxt}"`);

        const feedCount = h.document.querySelectorAll('#liveFeedList .feed-item').length;
        assert.ok(feedCount <= 5, `liveFeedList exceeded 5 items: ${feedCount}`);

        const actuallyRunning = !$('stopBtn').classList.contains('hidden');
        if (!actuallyRunning) {
          assert.equal($('startBtn').disabled, false, `startBtn stuck disabled when stopped at step ${step}`);
          assert.equal(h.intervals.size, 0, `Leaked setInterval after stop at step ${step}: ${h.intervals.size}`);
        }

        // Spot XSS audit on dynamic containers (only re-tokenize when HTML actually changed)
        auditIfChanged('vocabTable', $('vocabTable').innerHTML, `monkey:${seed}:${step}:vocabTable`);
        auditIfChanged('liveFeedList', $('liveFeedList').innerHTML, `monkey:${seed}:${step}:liveFeedList`);
        auditIfChanged('historyList', $('historyList').innerHTML, `monkey:${seed}:${step}:historyList`);
        auditIfChanged('deviceList', $('deviceList').innerHTML, `monkey:${seed}:${step}:deviceList`);
      }

      // Clean stop
      if (!$('stopBtn').classList.contains('hidden')) $('stopBtn').click();
      assert.equal(h.intervals.size, 0, 'Clock interval leaked after final stop');
    }, { owner: 'Agent 3', suspect: 'app.js state machine', input: `seed=${seed}` });
  }

  // ===== 5 Targeted Deep Regression Probes =====
  // Probe 1: Rapid SpeechRecognition onend loop (infinite restart without backoff/cap?)
  test(S, 'Regression probe: SpeechRecognition rapid onend loop has backoff or cap', () => {
    const h = createEarFlowHarness({ loadApp: false });
    const listener = h.Engine.createSpeechListener({ direction: 'en-vi' });
    listener.start();
    for (let i = 0; i < 30; i++) {
      const rec = h.spawnedRecognitions[h.spawnedRecognitions.length - 1];
      if (rec && rec.onend) rec.onend();
      h.advanceTimers(250);
    }
    listener.stop();
    if (h.spawnedRecognitions.length >= 25) {
      throw new Error(`SpeechRecognition restarted ${h.spawnedRecognitions.length} times in 7.5s with no exponential backoff or retry cap`);
    }
  }, {
    owner: 'Agent 3',
    suspect: 'translator-engine.js:1329 recognition.onend',
    expected: 'Backoff/cap stops runaway restart storms',
    actual: 'Restarts unconditionally every 220ms forever'
  });

  // Probe 2: Out-of-order async AI translation overwrites newer result while session is running
  await testAsync(S, 'Regression probe: stale slow translation does not overwrite newer phrase while running', async () => {
    const resolvers = [];
    const h = createEarFlowHarness({
      fetch: async () => new Promise(resolve => { resolvers.push(resolve); })
    });
    await h.flushMicrotasks();
    // Connect AI
    h.document.getElementById('openAiModalSettingsBtn').click();
    h.document.getElementById('aiKeyInput').value = 'valid-key-12345678';
    h.document.getElementById('saveAiBtn').click();

    h.document.getElementById('modeMicBtn').click();
    h.document.getElementById('startBtn').click();
    await h.flushMicrotasks(45);
    const rec = h.spawnedRecognitions[h.spawnedRecognitions.length - 1];
    rec.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'OLD slow sentence', confidence: 0.9 } }] });
    rec.onresult({ resultIndex: 0, results: [{ isFinal: true, 0: { transcript: 'NEW fast sentence', confidence: 0.9 } }] });
    await h.flushMicrotasks(6);
    assert.equal(resolvers.length, 2);
    // NEW resolves first
    resolvers[1]({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'NEW TRANSLATION' }] } }] }) });
    await h.flushMicrotasks(10);
    // OLD resolves second
    resolvers[0]({ ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'STALE OLD TRANSLATION' }] } }] }) });
    await h.flushMicrotasks(10);
    h.document.getElementById('stopBtn').click();

    const displayed = h.document.getElementById('translationText').textContent;
    if (displayed === 'STALE OLD TRANSLATION') {
      throw new Error('Stale older async translation overwrote newer #translationText while running');
    }
  }, {
    owner: 'Agent 3',
    suspect: 'app.js:919 processUtterance() (`if (mySeq !== processSeq && !running) return;` should guard stale UI write)',
    expected: 'Displays "NEW TRANSLATION"',
    actual: 'Overwritten by "STALE OLD TRANSLATION"'
  });

  // Probe 3: Flashcard deck after #resetLocalDataBtn clears personal words
  test(S, 'Regression probe: #resetLocalDataBtn clears deleted personal card from open flashcardDeck', () => {
    const h = createEarFlowHarness();
    h.document.getElementById('addWordBtn').click();
    h.document.getElementById('wordEnInput').value = 'ephemeral-card';
    h.document.getElementById('wordViInput').value = 'thẻ tạm thời';
    h.document.getElementById('saveWordBtn').click();
    h.document.getElementById('openFlashcardBtn').click();
    assert.ok(h.document.getElementById('flashcardTerm').textContent.includes('ephemeral-card'));
    h.document.getElementById('resetLocalDataBtn').click();
    h.document.getElementById('resetLocalDataBtn').click();
    const stillShown = h.document.getElementById('flashcardTerm').textContent.includes('ephemeral-card');
    if (stillShown) {
      throw new Error('Deleted personal word remained active inside flashcardModal after resetLocalDataBtn');
    }
  }, {
    owner: 'Agent 3',
    suspect: 'app.js:2140 resetLocalDataBtn handler (does not reset flashcardDeck)',
    expected: 'Open flashcard modal refreshes or closes when local data is wiped',
    actual: 'Stale deleted card remains displayed'
  });

  // Probe 4: Reset button clears live sessionFeed / sessionGlossary? No — check #saveHistoryToggle off does NOT save history
  await testAsync(S, 'Regression probe: saveHistoryToggle=false prevents session saving to History', async () => {
    const h = createEarFlowHarness();
    const toggle = h.document.getElementById('saveHistoryToggle');
    toggle.checked = false;
    toggle.dispatchEvent(new MockEvent('change', { bubbles: true }));
    h.document.getElementById('modeDemoBtn').click();
    h.document.getElementById('startBtn').click();
    await h.flushMicrotasks(12);
    h.document.getElementById('stopBtn').click();
    const hist = JSON.parse(h.localStorage.getItem('earflow_history') || '[]');
    assert.equal(hist.length, 0);
  }, { owner: 'Agent 3', suspect: 'app.js:1162' });

  // Probe 5: Duplicate personal word check with leading/trailing spaces & mixed case
  test(S, 'Regression probe: addPersonalEntry deduplicates case-insensitively and marks ★ Saved', () => {
    const h = createEarFlowHarness();
    const baseCount = Number(h.document.getElementById('vocabNavCount').textContent);
    h.document.getElementById('addWordBtn').click();
    h.document.getElementById('wordEnInput').value = '  MILESTONE  ';
    h.document.getElementById('wordViInput').value = 'cột mốc';
    h.document.getElementById('saveWordBtn').click();
    assert.equal(Number(h.document.getElementById('vocabNavCount').textContent), baseCount);
    const savedCount = Number(h.document.querySelector('#vocabFilters button[data-filter="saved"] b').textContent);
    assert.ok(savedCount >= 1);
  }, { owner: 'Agent 3', suspect: 'app.js:1187' });

  return totalSteps;
}

// =========================================================================
// Main Entrypoint
// =========================================================================
(async () => {
  const start = Date.now();
  const mark = (label, t0) => console.log(`[TIMING] ${label}: ${Date.now() - t0} ms`);
  let t = Date.now(); runSuite1(); mark('Suite 1', t);
  t = Date.now(); runSuite2(); mark('Suite 2', t);
  t = Date.now(); await runSuite3(); mark('Suite 3', t);
  t = Date.now(); await runSuite4(); mark('Suite 4', t);
  t = Date.now(); await runSuite5(); mark('Suite 5', t);
  t = Date.now(); const monkeyTransitions = await runSuite6(); mark('Suite 6', t);
  const durationMs = Date.now() - start;

  const report = {
    generatedAt: new Date().toISOString(),
    nodeVersion: process.version,
    durationMs,
    totalTests,
    totalPass,
    totalFail,
    monkeyTransitions,
    suites: suiteStats,
    failures
  };

  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

  console.log('==========================================================');
  console.log(`EarFlow QA Stress Suite — Node ${process.version} (${durationMs} ms)`);
  console.log('==========================================================');
  for (const [name, s] of Object.entries(suiteStats)) {
    console.log(`${s.fail === 0 ? 'PASS' : 'FAIL'} | ${name}: ${s.pass}/${s.total} passed (${s.fail} failed)`);
  }
  console.log('----------------------------------------------------------');
  console.log(`TOTAL: ${totalPass}/${totalTests} passed | ${totalFail} failed | ${monkeyTransitions} monkey transitions`);
  console.log(`Report written: ${REPORT_PATH}`);
  if (failures.length > 0) {
    console.log('\n--- FAILURES DETAIL ---');
    failures.forEach((f, idx) => {
      console.log(`[${idx + 1}] (${f.owner}) ${f.suite} :: ${f.name}`);
      console.log(`    Error:   ${f.error}`);
      if (f.suspect) console.log(`    Suspect: ${f.suspect}`);
    });
    process.exitCode = 1;
  }
})();
