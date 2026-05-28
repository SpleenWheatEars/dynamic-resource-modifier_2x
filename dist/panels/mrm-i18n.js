"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mrmReadEditorI18nIsZh = mrmReadEditorI18nIsZh;
exports.mrmResolveZhLocaleForPanel = mrmResolveZhLocaleForPanel;
exports.mrmSetZhOverride = mrmSetZhOverride;
exports.mrmIsZhLocale = mrmIsZhLocale;
exports.mrmLoad = mrmLoad;
exports.mrmTPanel = mrmTPanel;
exports.mrmTMsg = mrmTMsg;
exports.mrmTMsgSub = mrmTMsgSub;
exports.mrmHeaderTitle = mrmHeaderTitle;
exports.mrmApplyDom = mrmApplyDom;
const path_1 = require("path");
/** 编译后为 dist/panels/，上两级为扩展根 */
const I18N_DIR = (0, path_1.join)(__dirname, '../../i18n');
/**
 * 与 confuse-co_2x 一致：优先 `Editor.lang` / `Editor.language`（zh|cn / en），再 `Editor.I18n.getLanguage()`。
 */
function mrmReadEditorI18nIsZh() {
    var _a, _b;
    try {
        const e = globalThis;
        const ed = e.Editor;
        if (ed) {
            const raw = ed.lang != null ? ed.lang : ed.language != null ? ed.language : '';
            const langStr = String(raw || '').trim();
            if (langStr && /^(zh|cn)/i.test(langStr))
                return true;
            if (langStr && /^en/i.test(langStr))
                return false;
        }
        const getLang = (_a = ed === null || ed === void 0 ? void 0 : ed.I18n) === null || _a === void 0 ? void 0 : _a.getLanguage;
        if (typeof getLang === 'function') {
            const lg = String((_b = getLang.call(ed.I18n)) !== null && _b !== void 0 ? _b : '').trim().toLowerCase();
            if (lg)
                return lg.startsWith('zh');
        }
        return null;
    }
    catch {
        return null;
    }
}
/**
 * 面板侧最终「是否中文」：与 confuse-co 相同先读 Editor.lang/language，再 I18n，最后才用 IPC 结果兜底。
 */
function mrmResolveZhLocaleForPanel(ipcLoc) {
    const fromEditor = mrmReadEditorI18nIsZh();
    if (fromEditor !== null)
        return fromEditor;
    if (ipcLoc && ipcLoc.ok === true && typeof ipcLoc.zh === 'boolean')
        return ipcLoc.zh;
    return null;
}
let gMrmZhOverride = null;
function mrmSetZhOverride(zh) {
    gMrmZhOverride = zh;
}
function mrmIsZhLocale() {
    if (gMrmZhOverride !== null)
        return gMrmZhOverride;
    const e = mrmReadEditorI18nIsZh();
    if (e !== null)
        return e;
    return false;
}
function tGet(root, path) {
    const parts = path.split('.').filter(Boolean);
    let o = root;
    for (const p of parts) {
        if (o == null || typeof o !== 'object')
            return path;
        o = o[p];
    }
    return typeof o === 'string' ? o : path;
}
function mrmLoad() {
    const file = mrmIsZhLocale() ? 'zh.js' : 'en.js';
    try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-var-requires
        return require((0, path_1.join)(I18N_DIR, file));
    }
    catch {
        return { panel: {}, msg: {} };
    }
}
function mrmTPanel(mod, path) {
    return tGet(mod.panel, path);
}
function mrmTMsg(mod, path) {
    return tGet(mod.msg, path);
}
function mrmTMsgSub(mod, path, repl) {
    let s = mrmTMsg(mod, path);
    for (const [k, v] of Object.entries(repl))
        s = s.split(`{${k}}`).join(String(v));
    return s;
}
function mrmHeaderTitle(mod) {
    const base = typeof mod.title === 'string' && mod.title.length ? mod.title : mrmIsZhLocale() ? '动态资源修改器' : 'magic_resource_modifier';
    return mrmIsZhLocale() ? '🪄 ' + base : base;
}
function patchDataMrmOnElement(el, mod) {
    const p = el.getAttribute('data-mrm');
    if (!p)
        return;
    const s = mrmTPanel(mod, p);
    if (el.hasAttribute('data-mrm-html'))
        el.innerHTML = s;
    else {
        el.textContent = s;
        if (el.tagName === 'OPTION') {
            try {
                el.label = s;
            }
            catch {
                /* */
            }
        }
    }
}
/**
 * confuse-co_2x `applySelectOptionsI18n`：2.x `ui-select` 常在 shadowRoot 内再挂一份 option，仅改 light DOM 时下拉仍显示模板中文。
 */
function mrmApplyUiSelectShadowDataMrm(mod, scope) {
    scope.querySelectorAll('ui-select').forEach((raw) => {
        const ui = raw;
        const sr = ui.shadowRoot;
        if (sr) {
            sr.querySelectorAll('[data-mrm]').forEach((n) => {
                patchDataMrmOnElement(n, mod);
            });
        }
        try {
            const v = ui.value;
            if (v !== undefined && v !== null && String(v) !== '')
                ui.value = String(v);
        }
        catch {
            /* */
        }
    });
}
/**
 * 对 `data-mrm` = 相对 `panel` 的 dot 路径；`data-mrm-html` 存在时用 innerHTML。
 * `root` 可为 `#mrm-panel` 或其所在的 ShadowRoot（Creator 2.x 面板多在 Shadow DOM 内）。
 * 2.x `Editor.Panel.extend` 下常传入整个 ShadowRoot：优先缩到 `#mrm-panel` 再 query，避免漏掉提示块。
 */
function mrmApplyDom(mod, root) {
    if (!root)
        return;
    let scope = root;
    if (root instanceof ShadowRoot) {
        const inner = root.querySelector('#mrm-panel');
        if (inner)
            scope = inner;
    }
    else if (root instanceof Element && root.id !== 'mrm-panel') {
        const inner = root.querySelector('#mrm-panel');
        if (inner)
            scope = inner;
    }
    scope.querySelectorAll('[data-mrm]').forEach((n) => {
        patchDataMrmOnElement(n, mod);
    });
    mrmApplyUiSelectShadowDataMrm(mod, scope);
    scope.querySelectorAll('[data-mrm-tt]').forEach((n) => {
        const el = n;
        const p = el.getAttribute('data-mrm-tt');
        if (!p)
            return;
        const t = mrmTPanel(mod, p);
        el.setAttribute('tooltip', t);
        el.setAttribute('title', t);
    });
    scope.querySelectorAll('[data-mrm-title]').forEach((n) => {
        const el = n;
        const p = el.getAttribute('data-mrm-title');
        if (p)
            el.setAttribute('title', mrmTPanel(mod, p));
    });
    scope.querySelectorAll('[data-mrm-ph]').forEach((n) => {
        const p = n.getAttribute('data-mrm-ph');
        if (!p)
            return;
        const s = mrmTPanel(mod, p);
        const tag = n.tagName;
        if (tag === 'TEXTAREA') {
            const ta = n;
            ta.setAttribute('placeholder', s);
            ta.placeholder = s;
            return;
        }
        if (tag === 'INPUT') {
            const ip = n;
            ip.setAttribute('placeholder', s);
            ip.placeholder = s;
            return;
        }
        const h = n;
        h.placeholder = s;
        h.setAttribute('placeholder', s);
        if (tag === 'UI-INPUT' || tag === 'UI-NUM-INPUT') {
            const inp = n.querySelector('input');
            if (inp)
                inp.setAttribute('placeholder', s);
        }
    });
}
