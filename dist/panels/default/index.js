'use strict';

/**
 * Cocos Creator 2.4.x 面板入口：必须使用 Editor.Panel.extend（与 confuse-co_2x 一致）。
 * 本文件为手工维护源；勿用 tsc 从 src/panels/default/index.ts 覆盖（已在 tsconfig 中排除）。
 */

const fs = require('fs');
const path = require('path');
const {
    mrmTMsg,
    mrmTMsgSub,
    mrmLoad,
    mrmSetZhOverride,
    mrmResolveZhLocaleForPanel,
    mrmApplyDom,
    mrmTPanel,
    mrmHeaderTitle,
} = require('../mrm-i18n');
const { parseBuilderSaltXml } = require('../../salt/parse-builder-salt-xml');

const PKG = 'dynamic-resource-modifier_2x';
const STATIC_DIR = path.join(__dirname, '../../../static');
const PKG_JSON = path.join(__dirname, '../../../package.json');

let gI18n = null;

function mMsg(k) {
    return mrmTMsg(gI18n || { panel: {}, msg: {} }, k);
}
function mMsgSub(k, repl) {
    return mrmTMsgSub(gI18n || { panel: {}, msg: {} }, k, repl);
}

/** 2.x `ui-input` 常在 ShadowRoot 内，需同时写宿主与内部 input 才稳定显示。 */
function nativeInputInUiField(el) {
    if (!el)
        return null;
    if (el instanceof HTMLInputElement)
        return el;
    const q = el.querySelector('input');
    if (q)
        return q;
    const sr = el.shadowRoot;
    if (sr) {
        const i = sr.querySelector('input');
        if (i)
            return i;
    }
    return null;
}
function getVal(el) {
    return el ? String(el.value != null ? el.value : '') : '';
}
function setVal(el, v) {
    if (el)
        el.value = v != null ? v : '';
}
/** 路径类控件（ui-input / 原生 input）：LTR、左起书写，滚到最右显示路径末尾；证书路径等同理 */
function setPathVal(el, v) {
    if (!el)
        return;
    const str = v != null ? v : '';
    el.value = str;
    try {
        el.setAttribute('value', str);
    }
    catch {
        /* */
    }
    const inp = nativeInputInUiField(el);
    if (!inp)
        return;
    inp.value = str;
    try {
        inp.setAttribute('value', str);
    }
    catch {
        /* */
    }
    try {
        inp.style.setProperty('text-align', 'start', 'important');
        inp.style.setProperty('direction', 'ltr', 'important');
    }
    catch {
        inp.style.textAlign = 'left';
        inp.style.direction = 'ltr';
    }
    try {
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        inp.dispatchEvent(new Event('change', { bubbles: true }));
    }
    catch {
        /* */
    }
    requestAnimationFrame(() => {
        requestAnimationFrame(() => {
            try {
                inp.style.setProperty('text-overflow', 'clip', 'important');
            }
            catch {
                /* */
            }
            try {
                const max = Math.max(0, inp.scrollWidth - inp.clientWidth);
                inp.scrollLeft = max;
            }
            catch {
                /* */
            }
        });
    });
}
/** 通用·目标目录：绝对路径；与 setPathVal 相同的路径显示策略（原生 input + wrap） */
function setCommonDirVal(el, v) {
    if (!el)
        return;
    const str = v != null ? v : '';
    const host = el;
    el.value = str;
    try {
        el.setAttribute('value', str);
    }
    catch {
        /* */
    }
    const inp = nativeInputInUiField(host);
    if (inp) {
        inp.value = str;
        try {
            inp.setAttribute('value', str);
        }
        catch {
            /* */
        }
        try {
            inp.style.setProperty('text-align', 'start', 'important');
            inp.style.setProperty('direction', 'ltr', 'important');
        }
        catch {
            inp.style.textAlign = 'left';
            inp.style.direction = 'ltr';
        }
        try {
            inp.dispatchEvent(new Event('input', { bubbles: true }));
            inp.dispatchEvent(new Event('change', { bubbles: true }));
        }
        catch {
            /* */
        }
        requestAnimationFrame(() => {
            requestAnimationFrame(() => {
                try {
                    const max = Math.max(0, inp.scrollWidth - inp.clientWidth);
                    inp.scrollLeft = max;
                }
                catch {
                    /* */
                }
            });
        });
    }
}
function projectAssetsPathFromPanel() {
    try {
        const E = Editor;
        const pick = (p) => (typeof p === 'string' ? p.trim() : '');
        let root = '';
        if (E.Project && typeof E.Project.path === 'string')
            root = pick(E.Project.path);
        else if (E.project && typeof E.project.path === 'string')
            root = pick(E.project.path);
        else if (typeof E.projectPath === 'string')
            root = pick(E.projectPath);
        else if (E.remote) {
            if (typeof E.remote.projectPath === 'string')
                root = pick(E.remote.projectPath);
            else if (E.remote.Project && typeof E.remote.Project.path === 'string')
                root = pick(E.remote.Project.path);
        }
        return root ? path.join(root, 'assets') : '';
    }
    catch {
        return '';
    }
}
function projectAssetsPathFromPackageLayout() {
    try {
        const p = path.normalize(path.join(__dirname, '..', '..', '..', '..', '..', 'assets'));
        return fs.existsSync(p) ? p : '';
    }
    catch {
        return '';
    }
}
function getNum(el) {
    return el ? parseFloat(String(el.value)) || 0 : 0;
}
function getCheck(el) {
    if (!el)
        return false;
    const v = el.value;
    if (typeof v === 'boolean')
        return v;
    if (typeof v === 'number')
        return v === 1;
    if (v === 'true' || v === '1')
        return true;
    if (v === 'false' || v === '0')
        return false;
    try {
        const sr = el.shadowRoot;
        if (sr) {
            const si = sr.querySelector('input[type="checkbox"]') || sr.querySelector('input');
            if (si && 'checked' in si)
                return si.checked;
        }
    }
    catch {
        /* */
    }
    try {
        const qi = el.querySelector && el.querySelector('input');
        if (qi && 'checked' in qi)
            return qi.checked;
    }
    catch {
        /* */
    }
    try {
        return el.hasAttribute('checked');
    }
    catch {
        /* */
    }
    return false;
}
/**
 * 2.x Editor.Panel.extend：模板多在 `panel.element.shadowRoot` 内；`panel.shadowRoot` 常为 undefined。
 * 若 `$.mrmPanel` 偶发未就绪，用已绑定的 `$.panelTitle` 等 `closest('#mrm-panel')` 兜底（对齐 3.x 单根 apply 行为）。
 */
function resolveMrmApplyRoot(panel) {
    if (!panel)
        return null;
    const $ = panel.$;
    try {
        if ($ && $.mrmPanel)
            return $.mrmPanel;
        const anchorEarly = $ && ($.panelTitle || $.panelVersion || $.statusMsg);
        if (anchorEarly && typeof anchorEarly.closest === 'function') {
            const c = anchorEarly.closest('#mrm-panel');
            if (c)
                return c;
        }
        const host = panel.element || panel.$el;
        if (host && host.shadowRoot) {
            const inner = host.shadowRoot.querySelector('#mrm-panel');
            if (inner)
                return inner;
        }
        if (panel.shadowRoot) {
            const inner = panel.shadowRoot.querySelector('#mrm-panel');
            if (inner)
                return inner;
        }
        const anchor = $ && ($.panelTitle ||
            $.statusMsg ||
            $.commonDir ||
            $.resultBox);
        if (anchor) {
            const rn = anchor.getRootNode();
            if (rn instanceof ShadowRoot) {
                const inner = rn.querySelector('#mrm-panel');
                if (inner)
                    return inner;
                return rn;
            }
            if (rn === document || rn instanceof Document) {
                const inner = rn.getElementById('mrm-panel');
                if (inner)
                    return inner;
            }
        }
        if (host && typeof host.querySelector === 'function') {
            const q = host.querySelector('#mrm-panel');
            if (q)
                return q;
        }
    }
    catch {
        /* */
    }
    return null;
}
/**
 * 部分 2.x 环境下 `Editor.Panel.extend` 的 `this.$` 对原生 `<button>` 等未正确映射，监听从未挂上（与 confuse-co 预设按钮 document 根查询失败同类问题）。
 * 在已解析的 `#mrm-panel`（或 ShadowRoot）上 querySelector 兜底。
 */
function mrmQueryPanel(panel, selector) {
    if (!panel || !selector)
        return null;
    try {
        let root = resolveMrmApplyRoot(panel);
        if (!root) {
            const host = panel.element || panel.$el;
            if (host && host.shadowRoot)
                root = host.shadowRoot.querySelector('#mrm-panel') || host.shadowRoot;
            else if (panel.shadowRoot)
                root = panel.shadowRoot.querySelector('#mrm-panel') || panel.shadowRoot;
        }
        if (root && typeof root.querySelector === 'function') {
            const hit = root.querySelector(selector);
            if (hit)
                return hit;
        }
        /** `$` 未映射或单根解析失败时，与 i18n 相同遍历所有可能的 `#mrm-panel` 挂载点 */
        for (const r of iterMrmPanelRoots(panel)) {
            if (r && typeof r.querySelector === 'function') {
                const hit = r.querySelector(selector);
                if (hit)
                    return hit;
            }
        }
    }
    catch {
        /* */
    }
    return null;
}
function resolveMrmRoot(panel) {
    return resolveMrmApplyRoot(panel) || document;
}

/** 对依赖 innerHTML 的提示块再写一次（2.x 下偶发 query 不到或时序导致漏填，尤其「批量改名」summary 紧后的 .section-tip） */
function syncDeclaredHtmlTips(panel, mod) {
    if (!mod || !mod.panel)
        return;
    const root = resolveMrmApplyRoot(panel) || (panel.$ && panel.$.mrmPanel);
    if (!root || typeof root.querySelector !== 'function')
        return;
    const pairs = [
        ['mrm-rename-tip', 'rename.tip'],
        ['mrm-folder-tip', 'folder.tip'],
        ['mrm-uuid-tip-main', 'uuid.tipMain'],
        ['mrm-uuid-call-warn', 'uuid.callWarn'],
        ['mrm-uuid-call-info', 'uuid.callInfo'],
        ['mrm-uuid-salt-tip', 'uuid.saltTip'],
        ['mrm-uuid-salt-xml-tip', 'uuid.saltXmlTip'],
        ['mrm-md5-tips', 'md5.tips'],
    ];
    for (const [id, key] of pairs) {
        const el = root.querySelector('#' + id);
        if (!el)
            continue;
        const s = mrmTPanel(mod, key);
        if (typeof s !== 'string' || !s.length || s === key)
            continue;
        el.innerHTML = s;
    }
}
/**
 * 收集 `#mrm-panel` 挂载根。默认 **skipDocumentScan=true** 跳过 `document.querySelectorAll('*')`（曾导致首帧多次 i18n/填路径时卡顿数秒）。
 * 仅当确有必要时再传 `skipDocumentScan=false` 做全文档 Shadow 扫描。
 */
function iterMrmPanelRoots(panel, skipDocumentScan) {
    const out = [];
    if (!panel)
        return out;
    const skip = skipDocumentScan !== false;
    const seen = new Set();
    const push = (n) => {
        if (!n || seen.has(n))
            return;
        seen.add(n);
        out.push(n);
    };
    push(resolveMrmApplyRoot(panel));
    if (panel.$)
        push(panel.$.mrmPanel);
    const shadows = [
        panel.element && panel.element.shadowRoot,
        panel.$el && panel.$el.shadowRoot,
        panel.shadowRoot,
    ];
    for (const sr of shadows) {
        if (!sr)
            continue;
        const inner = sr.querySelector('#mrm-panel');
        push(inner || sr);
    }
    if (!skip) {
        try {
            const tree = document.querySelectorAll('*');
            const cap = Math.min(tree.length, 1000);
            for (let i = 0; i < cap; i++) {
                const sr = tree[i].shadowRoot;
                if (!sr)
                    continue;
                if (sr.querySelector('#mrm-panel'))
                    push(sr.querySelector('#mrm-panel'));
            }
        }
        catch {
            /* */
        }
    }
    const docEl = document.getElementById('mrm-panel');
    if (docEl)
        push(docEl);
    return out;
}
function pickPkgVersionSync() {
    try {
        return String(JSON.parse(fs.readFileSync(PKG_JSON, 'utf8')).version || '');
    }
    catch {
        return '';
    }
}
function syncPanelHeader(panel, mod, ver) {
    if (!mod)
        return;
    const title = mrmHeaderTitle(mod);
    const vLabel = ver ? (ver.startsWith('v') ? ver : `v${ver}`) : '';
    for (const root of iterMrmPanelRoots(panel)) {
        const te = root.querySelector('#panel-title');
        const ve = root.querySelector('#panel-version');
        if (te)
            te.textContent = title;
        if (ve && vLabel)
            ve.textContent = vLabel;
    }
}
function setUiCheckboxOn(el, on) {
    if (!el)
        return;
    try {
        el.value = on;
        el.setAttribute('value', on ? 'true' : 'false');
        if (on)
            el.setAttribute('checked', '');
        else
            el.removeAttribute('checked');
        const inp = el.querySelector('input');
        if (inp && 'checked' in inp)
            inp.checked = on;
    }
    catch {
        /* */
    }
}
/** 主盐模式：勾选「随机 hex」时灰化并禁用「构建随机数」手动输入 */
function setBuildNonceManualMuted(panel, muted) {
    const label = mrmQueryPanel(panel, '#uuid-salt-nonce-label');
    const inp = mrmMapGet(panel, 'uuidSaltNonce') || mrmQueryPanel(panel, '#uuid-salt-nonce');
    if (label) {
        if (muted)
            label.classList.add('mrm-control-muted');
        else
            label.classList.remove('mrm-control-muted');
    }
    if (inp) {
        if (muted)
            inp.classList.add('mrm-control-muted');
        else
            inp.classList.remove('mrm-control-muted');
        try {
            inp.disabled = muted;
        }
        catch {
            /* */
        }
        try {
            if (muted)
                inp.setAttribute('disabled', '');
            else
                inp.removeAttribute('disabled');
        }
        catch {
            /* */
        }
        const ni = nativeInputInUiField(inp);
        if (ni) {
            ni.disabled = muted;
            try {
                if (muted)
                    ni.setAttribute('disabled', '');
                else
                    ni.removeAttribute('disabled');
            }
            catch {
                /* */
            }
        }
    }
}
function syncBuildNonceHexMuted(panel) {
    if (!panel)
        return;
    const mode = getVal(mrmMapGet(panel, 'uuidGenMode') || mrmQueryPanel(panel, '#uuid-gen-mode')) || 'random-v4';
    const cb = mrmMapGet(panel, 'uuidSaltNonceRandom') || mrmQueryPanel(panel, '#uuid-salt-nonce-random');
    const muted = mode === 'salt-v4' && cb != null && getCheck(cb);
    setBuildNonceManualMuted(panel, muted);
}
function syncUuidSaltXmlChosen(panel) {
    const nameEl = mrmMapGet(panel, 'uuidSaltXmlName') || mrmQueryPanel(panel, '#uuid-salt-xml-name');
    const inp = mrmMapGet(panel, 'uuidSaltXmlInput') || mrmQueryPanel(panel, '#uuid-salt-xml-input');
    if (!nameEl)
        return;
    if (inp && inp.files && inp.files.length)
        nameEl.textContent = inp.files[0].name || '';
    else
        nameEl.textContent = mrmTPanel(gI18n || { panel: {}, msg: {} }, 'uuid.saltXmlNone');
}
function applySkipExtDefault(panel) {
    if (panel && panel.$)
        setUiCheckboxOn(panel.$.mrmSkipExtEnabled, true);
    for (const root of iterMrmPanelRoots(panel)) {
        const cb = root.querySelector('#mrm-skip-ext-enabled');
        if (cb)
            setUiCheckboxOn(cb, true);
    }
}
/** 批量改名「递归子目录」「同步文件名引用」、UUID「同步替换引用」「引用替换含 settings」默认勾选（2.x ui-checkbox 需 attribute + 内部 input） */
function applyRecommendedCheckboxDefaults(panel) {
    const ids = ['rn-recursive', 'rn-sync-filename-refs', 'uuid-update-refs', 'uuid-include-sp'];
    if (panel && panel.$) {
        setUiCheckboxOn(panel.$.rnRecursive, true);
        setUiCheckboxOn(panel.$.rnSyncFilenameRefs, true);
        setUiCheckboxOn(panel.$.uuidUpdateRefs, true);
        setUiCheckboxOn(panel.$.uuidIncludeSp, true);
    }
    for (const root of iterMrmPanelRoots(panel)) {
        for (const id of ids) {
            const el = root.querySelector('#' + id);
            if (el)
                setUiCheckboxOn(el, true);
        }
    }
}
function getCommonDirVal(panel) {
    const v = getVal(mrmMapGet(panel, 'commonDir'));
    if (v.trim())
        return v;
    for (const root of iterMrmPanelRoots(panel)) {
        const el = root.querySelector('#common-dir');
        if (el) {
            const ni = nativeInputInUiField(el);
            if (ni && ni.value.trim())
                return ni.value;
        }
    }
    return '';
}
/** 仅用 Editor / 包布局解析路径，不经过 IPC；用于首帧尽快写入「目标目录」 */
function ensureDefaultAssetsDirSync(panel) {
    if (!panel || getCommonDirVal(panel).trim())
        return;
    let pathStr = projectAssetsPathFromPanel();
    if (!pathStr)
        pathStr = projectAssetsPathFromPackageLayout();
    if (!pathStr)
        return;
    if (panel.$ && panel.$.commonDir) {
        setCommonDirVal(panel.$.commonDir, pathStr);
        return;
    }
    for (const root of iterMrmPanelRoots(panel)) {
        const inp = root.querySelector('#common-dir');
        if (inp) {
            setCommonDirVal(inp, pathStr);
            return;
        }
    }
}
/**
 * 2.x：扩展主进程里 `dialog.showOpenDialog` 常无宿主窗口，对话框不显示。
 * 在面板（渲染进程）用 `electron.remote` / `@electron/remote` 附着当前窗口打开；返回 null 表示不可用，应再试 IPC。
 */
function tryShowOpenDialogInPanel(properties, title, defaultPath) {
    return new Promise((resolve) => {
        const opts = { title: title || '', properties: properties || ['openFile'] };
        if (defaultPath)
            opts.defaultPath = defaultPath;
        const finishOk = (p) => resolve({ ok: true, path: p });
        const finishCancel = () => resolve({ ok: false });
        const finishErr = (e) => resolve({ ok: false, message: String(e && e.message ? e.message : e) });
        const handleResult = (result) => {
            if (result && !result.canceled && result.filePaths && result.filePaths.length)
                finishOk(result.filePaths[0]);
            else
                finishCancel();
        };
        function run(rem) {
            if (!rem || !rem.dialog)
                return false;
            let win = null;
            try {
                win = typeof rem.getCurrentWindow === 'function' ? rem.getCurrentWindow() : null;
            }
            catch {
                /* */
            }
            try {
                const ret = rem.dialog.showOpenDialog(win, opts);
                if (ret && typeof ret.then === 'function') {
                    ret.then(handleResult).catch(finishErr);
                    return true;
                }
                if (Array.isArray(ret) && ret.length) {
                    finishOk(ret[0]);
                    return true;
                }
                if (ret && ret.filePaths && ret.filePaths.length && !ret.canceled) {
                    finishOk(ret.filePaths[0]);
                    return true;
                }
            }
            catch {
                /* 旧版 Electron：仅支持 callback */
            }
            try {
                rem.dialog.showOpenDialog(win, opts, (paths) => {
                    if (paths && paths.length)
                        finishOk(paths[0]);
                    else
                        finishCancel();
                });
                return true;
            }
            catch (e) {
                finishErr(e);
                return true;
            }
        }
        try {
            const electron = require('electron');
            if (electron.remote && run(electron.remote))
                return;
        }
        catch {
            /* */
        }
        try {
            const er = require('@electron/remote');
            if (run(er))
                return;
        }
        catch {
            /* */
        }
        resolve(null);
    });
}
async function pickDirectoryWithPanelOrIpc(preferredPath) {
    const pref = preferredPath && String(preferredPath).trim();
    const def = pref || projectAssetsPathFromPanel() || projectAssetsPathFromPackageLayout() || '';
    let r = await tryShowOpenDialogInPanel(['openDirectory'], mMsg('pickDir'), def || undefined);
    if (r == null)
        r = await reqMsg('pick-directory', pref ? { cwd: pref } : undefined);
    return r;
}
async function pickFileWithPanelOrIpc(cwd) {
    const def = (cwd && String(cwd).trim()) || projectAssetsPathFromPanel() || projectAssetsPathFromPackageLayout() || '';
    let r = await tryShowOpenDialogInPanel(['openFile'], mMsg('pickFile'), def || undefined);
    if (r == null)
        r = await reqMsg('pick-file', { cwd: cwd || '' });
    return r;
}
function reqMsg(name, payload) {
    return new Promise((resolve) => {
        try {
            const Ipc = Editor.Ipc;
            const ch = PKG + ':' + name;
            /**
             * 2.x：部分版本 IPC 回调为 Node 式 (err, result)，部分仅回传单一 result。
             * 若只传一个对象，旧实现取第二参会得到 undefined → 面板永远收不到 pick-directory 等结果。
             */
            const cb = function (a, b) {
                let out = null;
                if (arguments.length >= 2)
                    out = a ? null : (b != null ? b : null);
                else
                    out = a != null ? a : null;
                resolve(out);
            };
            if (payload === undefined) {
                Ipc && Ipc.sendToMain(ch, cb);
            }
            else {
                Ipc && Ipc.sendToMain(ch, payload, cb);
            }
        }
        catch {
            resolve(null);
        }
    });
}
async function applyUuidBuilderSaltXml(panel, xmlText, platformXmlPath) {
    const platEl = mrmMapGet(panel, 'uuidSaltPlatform') || mrmQueryPanel(panel, '#uuid-salt-platform');
    const hint = (getVal(platEl) || '').trim() || 'h5';
    const parsed = parseBuilderSaltXml(xmlText, hint);
    if (!parsed.ok) {
        panel.showStatus(mMsg('saltXmlErr') + parsed.error, 'error');
        return;
    }
    let fields = Object.assign({}, parsed.fields || {});
    if (platformXmlPath && String(platformXmlPath).trim()) {
        try {
            const er = await reqMsg('enrich-salt-mainsalt-sibling', {
                platformXmlPath: String(platformXmlPath).trim(),
            });
            if (er && er.ok && er.fields && Object.keys(er.fields).length)
                fields = Object.assign({}, er.fields, fields);
        }
        catch {
            /* */
        }
    }
    if (fields.saltCerPath != null)
        setPathVal(mrmMapGet(panel, 'uuidSaltCer') || mrmQueryPanel(panel, '#uuid-salt-cer'), String(fields.saltCerPath));
    if (fields.saltProductName != null)
        setVal(mrmMapGet(panel, 'uuidSaltProduct') || mrmQueryPanel(panel, '#uuid-salt-product'), String(fields.saltProductName));
    if (fields.saltAppVersion != null)
        setVal(mrmMapGet(panel, 'uuidSaltVersion') || mrmQueryPanel(panel, '#uuid-salt-version'), String(fields.saltAppVersion));
    if (fields.saltPlatformType != null)
        setVal(mrmMapGet(panel, 'uuidSaltPlatform') || mrmQueryPanel(panel, '#uuid-salt-platform'), String(fields.saltPlatformType));
    if (fields.saltProductUuid != null)
        setVal(mrmMapGet(panel, 'uuidSaltProductUuid') || mrmQueryPanel(panel, '#uuid-salt-product-uuid'), String(fields.saltProductUuid));
    if (fields.saltBuildNonce != null)
        setVal(mrmMapGet(panel, 'uuidSaltNonce') || mrmQueryPanel(panel, '#uuid-salt-nonce'), String(fields.saltBuildNonce));
    if (fields.saltBuildNonceRandom === true || fields.saltBuildNonceRandom === false) {
        const ncb = mrmMapGet(panel, 'uuidSaltNonceRandom') || mrmQueryPanel(panel, '#uuid-salt-nonce-random');
        if (ncb)
            setUiCheckboxOn(ncb, fields.saltBuildNonceRandom);
    }
    const modeEl = mrmMapGet(panel, 'uuidGenMode') || mrmQueryPanel(panel, '#uuid-gen-mode');
    if (modeEl)
        setVal(modeEl, 'salt-v4');
    panel.updateUuidSaltVisibility();
    syncBuildNonceHexMuted(panel);
    const plat = (parsed.resolvedPlatform || fields.saltPlatformType || '').toString().trim();
    const msg = plat ? mMsgSub('saltXmlOkPlat', { plat: plat }) : mMsg('saltXmlOk');
    panel.showStatus(msg, 'success');
}
async function ensureDefaultAssetsDir(panel) {
    ensureDefaultAssetsDirSync(panel);
    if (getCommonDirVal(panel).trim())
        return;
    const r = await reqMsg('get-default-directory');
    const pathStr = r && r.ok && r.path ? String(r.path) : '';
    if (!pathStr)
        return;
    if (getCommonDirVal(panel).trim())
        return;
    if (panel && panel.$ && panel.$.commonDir) {
        setCommonDirVal(panel.$.commonDir, pathStr);
        return;
    }
    for (const root of iterMrmPanelRoots(panel)) {
        const inp = root.querySelector('#common-dir');
        if (inp) {
            setCommonDirVal(inp, pathStr);
            return;
        }
    }
}
function htmlToPlainLine(html) {
    const tmp = document.createElement('div');
    tmp.innerHTML = html;
    return (tmp.innerText || tmp.textContent || '').replace(/\r\n/g, '\n').trim();
}
/**
 * 2.x：扩展在 `packages/` 等路径时，`ready` 被调用瞬间 `panel.$` 往往尚未注入，若立即 return 会导致从未绑定按钮。
 * 短暂轮询直至 `$` 可用或已能解析到 `#mrm-panel`。
 */
function hasUsablePanelRefs(panel) {
    if (!panel)
        return false;
    if (panel.$) {
        const $ = panel.$;
        if ($.mrmPanel || $.panelTitle || $.commonDir || $.resultBox || $.statusMsg || $.btnPickCommonDir)
            return true;
    }
    const host = panel.element || panel.$el;
    if (host && host.shadowRoot && host.shadowRoot.querySelector('#mrm-panel'))
        return true;
    return false;
}
function mrmAwaitPanelRefs(panel, timeoutMs) {
    const ms = timeoutMs != null ? timeoutMs : 5000;
    const deadline = Date.now() + ms;
    return new Promise(function (resolve) {
        function tick() {
            if (hasUsablePanelRefs(panel)) {
                resolve(true);
                return;
            }
            if (Date.now() >= deadline) {
                resolve(false);
                return;
            }
            requestAnimationFrame(tick);
        }
        tick();
    });
}
/** 避免 `panel.$` 未就绪时读 `panel.$.xxx` 抛错 */
function mrmMapGet(panel, key) {
    try {
        if (panel && panel.$)
            return panel.$[key];
    }
    catch {
        /* */
    }
    return undefined;
}
/**
 * 通用设置「选择目录 / 重置」：`ready` 瞬间 `panel.$` 可能仍为空对象快照，须在多帧后重试 querySelector 才能挂上监听。
 */
function mrmInstallCommonDirButtons(panel) {
    if (!panel)
        return;
    const pickCommonDirEl = () => mrmMapGet(panel, 'commonDir') || mrmQueryPanel(panel, '#common-dir');
    const btnPick = mrmMapGet(panel, 'btnPickCommonDir') || mrmQueryPanel(panel, '#btn-pick-common-dir');
    if (btnPick && !btnPick._mrmPickCommonBound) {
        btnPick._mrmPickCommonBound = true;
        const onPickCommonDir = async () => {
            const r = await pickDirectoryWithPanelOrIpc('');
            if (r && r.ok && r.path) {
                setCommonDirVal(pickCommonDirEl(), String(r.path));
                panel.showStatus(mMsg('pickDirOk'), 'success');
            }
            else if (!r)
                panel.showStatus(mMsg('pickFail') + ' IPC', 'error');
            else if (!r.ok && r.message)
                panel.showStatus(mMsg('pickFail') + String(r.message), 'error');
        };
        btnPick.addEventListener('confirm', () => { void onPickCommonDir(); });
        if (String(btnPick.tagName || '').toUpperCase() !== 'UI-BUTTON')
            btnPick.addEventListener('click', () => { void onPickCommonDir(); });
    }
    const btnReset = mrmMapGet(panel, 'btnResetCommonDir') || mrmQueryPanel(panel, '#btn-reset-common-dir');
    if (btnReset && !btnReset._mrmResetCommonBound) {
        btnReset._mrmResetCommonBound = true;
        const onResetCommonDir = async () => {
            let p = projectAssetsPathFromPanel();
            if (!p)
                p = projectAssetsPathFromPackageLayout();
            if (!p) {
                const r = await reqMsg('get-default-directory');
                p = r && r.ok && r.path ? String(r.path) : '';
            }
            if (p)
                setCommonDirVal(pickCommonDirEl(), p);
        };
        btnReset.addEventListener('confirm', () => { void onResetCommonDir(); });
        if (String(btnReset.tagName || '').toUpperCase() !== 'UI-BUTTON')
            btnReset.addEventListener('click', () => { void onResetCommonDir(); });
    }
}

Editor.Panel.extend({
    template: fs.readFileSync(path.join(STATIC_DIR, 'default.html'), 'utf8'),
    style: fs.readFileSync(path.join(STATIC_DIR, 'default.css'), 'utf8'),

    $: {
        statusMsg: '#status-msg',
        panelVersion: '#panel-version',
        commonDir: '#common-dir',
        btnPickCommonDir: '#btn-pick-common-dir',
        btnResetCommonDir: '#btn-reset-common-dir',
        mrmPathInclude: '#mrm-path-include',
        mrmPathExclude: '#mrm-path-exclude',
        mrmPathSkipExt: '#mrm-path-skip-ext',
        mrmSkipExtEnabled: '#mrm-skip-ext-enabled',
        rnMode: '#rn-mode',
        rnReplaceFrom: '#rn-replace-from',
        rnReplaceTo: '#rn-replace-to',
        rnReplaceIgnoreCase: '#rn-replace-ignore-case',
        rnPrefixText: '#rn-prefix-text',
        rnSuffixText: '#rn-suffix-text',
        rnSeqBase: '#rn-seq-base',
        rnSeqStart: '#rn-seq-start',
        rnSeqPad: '#rn-seq-pad',
        rnSeqKeep: '#rn-seq-keep',
        rnRegexPattern: '#rn-regex-pattern',
        rnRegexFlags: '#rn-regex-flags',
        rnRegexReplace: '#rn-regex-replace',
        rnExtFilter: '#rn-ext-filter',
        rnRecursive: '#rn-recursive',
        rnSyncFilenameRefs: '#rn-sync-filename-refs',
        btnRnPreview: '#btn-rn-preview',
        btnRnRun: '#btn-rn-run',
        rnPreviewBox: '#rn-preview-box',
        frNewName: '#fr-new-name',
        btnFrRun: '#btn-fr-run',
        uuidScope: '#uuid-scope',
        uuidGenMode: '#uuid-gen-mode',
        uuidSaltFields: '#uuid-salt-fields',
        uuidSaltCer: '#uuid-salt-cer',
        uuidSaltProduct: '#uuid-salt-product',
        uuidSaltVersion: '#uuid-salt-version',
        uuidSaltPlatform: '#uuid-salt-platform',
        uuidSaltProductUuid: '#uuid-salt-product-uuid',
        uuidSaltXmlInput: '#uuid-salt-xml-input',
        btnUuidSaltXml: '#btn-uuid-salt-xml',
        uuidSaltXmlName: '#uuid-salt-xml-name',
        uuidSaltNonce: '#uuid-salt-nonce',
        uuidSaltNonceRandom: '#uuid-salt-nonce-random',
        uuidMergeSecrets: '#uuid-merge-secrets',
        btnUuidPickCer: '#btn-uuid-pick-cer',
        uuidTarget: '#uuid-target',
        btnUuidPickFile: '#btn-uuid-pick-file',
        btnUuidPickDir: '#btn-uuid-pick-dir',
        uuidUpdateRefs: '#uuid-update-refs',
        uuidIncludeDirUuid: '#uuid-include-dir-uuid',
        uuidIncludeSp: '#uuid-include-sp',
        btnUuidRun: '#btn-uuid-run',
        md5Scope: '#md5-scope',
        md5Mode: '#md5-mode',
        md5ExtFilter: '#md5-ext-filter',
        md5Target: '#md5-target',
        btnMd5PickFile: '#btn-md5-pick-file',
        btnMd5PickDir: '#btn-md5-pick-dir',
        btnMd5Run: '#btn-md5-run',
        resultBox: '#result-box',
        btnClearResult: '#btn-clear-result',
        mrmPanel: '#mrm-panel',
        panelTitle: '#panel-title',
    },

    showStatus(msg, type) {
        const t = type != null ? type : 'info';
        const el = mrmMapGet(this, 'statusMsg') || mrmQueryPanel(this, '#status-msg');
        if (!el)
            return;
        el.textContent = msg;
        el.className = 'status-msg ' + t;
        clearTimeout(this._statusTimer);
        this._statusTimer = setTimeout(() => {
            el.textContent = '';
            el.className = 'status-msg';
        }, 4000);
    },

    appendResult(html) {
        const box = mrmMapGet(this, 'resultBox') || mrmQueryPanel(this, '#result-box');
        if (!box)
            return;
        if (box.textContent === mMsg('resultEmpty'))
            box.innerHTML = '';
        const div = document.createElement('div');
        div.innerHTML = html;
        box.appendChild(div);
        box.scrollTop = box.scrollHeight;
        const plain = htmlToPlainLine(html);
        if (plain) {
            reqMsg('append-result-log', { line: plain }).catch(() => { });
        }
    },

    escapeHtml(s) {
        return String(s == null ? '' : s)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    },

    currentRule() {
        const $r = (k, sel) => mrmMapGet(this, k) || mrmQueryPanel(this, sel);
        const refEl = $r('rnSyncFilenameRefs', '#rn-sync-filename-refs');
        const mode = getVal($r('rnMode', '#rn-mode')) || 'replace';
        const params = {};
        switch (mode) {
            case 'replace':
                params.from = getVal($r('rnReplaceFrom', '#rn-replace-from'));
                params.to = getVal($r('rnReplaceTo', '#rn-replace-to'));
                params.ignoreCase = getCheck($r('rnReplaceIgnoreCase', '#rn-replace-ignore-case'));
                break;
            case 'prefix':
                params.text = getVal($r('rnPrefixText', '#rn-prefix-text'));
                break;
            case 'suffix':
                params.text = getVal($r('rnSuffixText', '#rn-suffix-text'));
                break;
            case 'sequence':
                params.base = getVal($r('rnSeqBase', '#rn-seq-base')) || 'asset_';
                params.start = getNum($r('rnSeqStart', '#rn-seq-start'));
                params.pad = getNum($r('rnSeqPad', '#rn-seq-pad')) || 3;
                params.keepOriginal = getCheck($r('rnSeqKeep', '#rn-seq-keep'));
                break;
            case 'regex':
                params.pattern = getVal($r('rnRegexPattern', '#rn-regex-pattern'));
                params.flags = getVal($r('rnRegexFlags', '#rn-regex-flags')) || 'g';
                params.replace = getVal($r('rnRegexReplace', '#rn-regex-replace'));
                break;
        }
        return {
            mode,
            params,
            extFilter: getVal($r('rnExtFilter', '#rn-ext-filter')),
            recursive: getCheck($r('rnRecursive', '#rn-recursive')),
            updateFilenameReferences: refEl == null ? true : getCheck(refEl),
            ...this.pathFilterFromPanel(),
        };
    },

    pathFilterFromPanel() {
        const inc = mrmMapGet(this, 'mrmPathInclude') || mrmQueryPanel(this, '#mrm-path-include');
        const exc = mrmMapGet(this, 'mrmPathExclude') || mrmQueryPanel(this, '#mrm-path-exclude');
        const skip = mrmMapGet(this, 'mrmPathSkipExt') || mrmQueryPanel(this, '#mrm-path-skip-ext');
        const skipEn = mrmMapGet(this, 'mrmSkipExtEnabled') || mrmQueryPanel(this, '#mrm-skip-ext-enabled');
        return {
            pathIncludePatterns: getVal(inc),
            pathExcludePatterns: getVal(exc),
            pathSkipExt: getVal(skip),
            pathSkipExtEnabled: skipEn == null ? true : getCheck(skipEn),
        };
    },

    updateModeVisibility() {
        const mode = getVal(mrmMapGet(this, 'rnMode') || mrmQueryPanel(this, '#rn-mode')) || 'replace';
        const root = resolveMrmRoot(this) || document;
        root.querySelectorAll('.rn-params').forEach((el) => {
            const m = el.getAttribute('data-mode');
            if (m === mode)
                el.classList.remove('hidden');
            else
                el.classList.add('hidden');
        });
    },

    updateUuidSaltVisibility() {
        const mode = getVal(mrmMapGet(this, 'uuidGenMode') || mrmQueryPanel(this, '#uuid-gen-mode')) || 'random-v4';
        const box = mrmMapGet(this, 'uuidSaltFields') || mrmQueryPanel(this, '#uuid-salt-fields');
        if (!box)
            return;
        if (mode === 'salt-v4')
            box.classList.remove('hidden');
        else
            box.classList.add('hidden');
        syncBuildNonceHexMuted(this);
    },

    getCommonDir() {
        return getCommonDirVal(this) || '';
    },

    async ready() {
        /** 须在首个 await 之前固定面板实例：部分 2.x 下 async 恢复执行后 `this` 不再是 extend 对象 */
        const panel = this;
        if (!panel) {
            try {
                console.warn('[dynamic-resource-modifier_2x] ready: this 为空');
            }
            catch {
                /* */
            }
            return;
        }
        const locPromise = reqMsg('get-mrm-locale');
        const dollarOk = await mrmAwaitPanelRefs(panel, 1200);
        if (!dollarOk) {
            try {
                console.warn('[dynamic-resource-modifier_2x] ready: panel.$ 等待超时，将仅用 Shadow/querySelector 兜底');
            }
            catch {
                /* */
            }
        }
        try {
            const loc = await locPromise;
            mrmSetZhOverride(mrmResolveZhLocaleForPanel(loc && loc.ok === true ? loc : null));
        }
        catch {
            mrmSetZhOverride(mrmResolveZhLocaleForPanel(null));
        }
        gI18n = mrmLoad();
        let pkgVer = pickPkgVersionSync();
        /** 不等待 IPC，首帧即用项目 assets 路径填满「目标目录」（慢主要曾来自多次全文档扫描 + 重复 ensure） */
        ensureDefaultAssetsDirSync(panel);
        const applyI18nToDom = () => {
            if (!gI18n || !panel)
                return;
            for (const root of iterMrmPanelRoots(panel)) {
                mrmApplyDom(gI18n, root);
            }
            syncDeclaredHtmlTips(panel, gI18n);
            syncPanelHeader(panel, gI18n, pkgVer || '0.0.0');
            applySkipExtDefault(panel);
            applyRecommendedCheckboxDefaults(panel);
            syncUuidSaltXmlChosen(panel);
        };
        applyI18nToDom();
        setTimeout(applyI18nToDom, 0);
        requestAnimationFrame(applyI18nToDom);
        setTimeout(applyI18nToDom, 100);
        setTimeout(applyI18nToDom, 350);
        if (!pkgVer) {
            void reqMsg('get-panel-version').then((r) => {
                if (r && r.ok && typeof r.version === 'string') {
                    pkgVer = r.version;
                    syncPanelHeader(panel, gI18n, pkgVer);
                }
            });
        }
        /** `$` 在 packages 等场景下可能晚于 ready 首行才挂载；用空对象避免读 undefined 抛错，控件由 mrmQueryPanel 兜底 */
        const $ = panel.$ || {};
        if ($.resultBox)
            $.resultBox.textContent = mMsg('resultEmpty');
        const fillAssets = () => {
            ensureDefaultAssetsDirSync(panel);
            void ensureDefaultAssetsDir(panel);
        };
        fillAssets();
        setTimeout(fillAssets, 200);
        setTimeout(fillAssets, 600);
        if ($.uuidMergeSecrets)
            $.uuidMergeSecrets.value = true;
        applySkipExtDefault(panel);
        applyRecommendedCheckboxDefaults(panel);
        setVal($.rnMode, 'replace');
        setVal($.uuidScope, 'single');
        setVal($.uuidGenMode, 'random-v4');
        setVal($.md5Scope, 'single');
        setVal($.md5Mode, 'both');
        const rnModeEl = $.rnMode || mrmQueryPanel(panel, '#rn-mode');
        if (rnModeEl) {
            const onChange = () => panel.updateModeVisibility();
            rnModeEl.addEventListener('change', onChange);
            rnModeEl.addEventListener('confirm', onChange);
        }
        panel.updateModeVisibility();
        const uuidGenEl = $.uuidGenMode || mrmQueryPanel(panel, '#uuid-gen-mode');
        if (uuidGenEl) {
            const onUuidMode = () => panel.updateUuidSaltVisibility();
            uuidGenEl.addEventListener('change', onUuidMode);
            uuidGenEl.addEventListener('confirm', onUuidMode);
        }
        panel.updateUuidSaltVisibility();
        const nonceRandEl = $.uuidSaltNonceRandom || mrmQueryPanel(panel, '#uuid-salt-nonce-random');
        if (nonceRandEl) {
            const onNonceRand = () => syncBuildNonceHexMuted(panel);
            nonceRandEl.addEventListener('change', onNonceRand);
            nonceRandEl.addEventListener('confirm', onNonceRand);
        }
        syncBuildNonceHexMuted(panel);
        /** `setVal` 触发 ui-select 重绘时可能仍用选项旧文案；默认赋值后再跑一次 i18n + mrmApplyDom 内对 ui-select 的 value 同步 */
        applyI18nToDom();
        setTimeout(applyI18nToDom, 0);

        const pickCommonDirEl = () => mrmMapGet(panel, 'commonDir') || mrmQueryPanel(panel, '#common-dir');
        const pickRnPreviewBox = () => mrmMapGet(panel, 'rnPreviewBox') || mrmQueryPanel(panel, '#rn-preview-box');
        const pickResultBox = () => mrmMapGet(panel, 'resultBox') || mrmQueryPanel(panel, '#result-box');
        mrmInstallCommonDirButtons(panel);
        for (const ms of [0, 50, 120, 300, 700, 1500, 2800])
            setTimeout(function () { mrmInstallCommonDirButtons(panel); }, ms);
        if ($.btnRnPreview || mrmQueryPanel(panel, '#btn-rn-preview')) {
            const btn = $.btnRnPreview || mrmQueryPanel(panel, '#btn-rn-preview');
            btn.addEventListener('click', async () => {
                const rule = panel.currentRule();
                const targetDir = panel.getCommonDir();
                const r = await reqMsg('preview-batch-rename', { targetDir, rule });
                const box = pickRnPreviewBox();
                if (!box)
                    return;
                box.classList.remove('hidden');
                if (!r || !r.ok) {
                    box.innerHTML = `<span class="err">${mMsg('previewErrPrefix')}${panel.escapeHtml(r && r.message)}</span>`;
                    panel.showStatus(mMsg('previewFailed'), 'error');
                    return;
                }
                const truncPart = r.truncated ? mMsg('previewTrunc') : mMsg('previewEmptyTrunc');
                const head = mMsgSub('previewHead', { total: r.total, changed: r.changed, trunc: truncPart });
                const lines = r.preview
                    .map((x) => `<span class="info">${panel.escapeHtml(x.oldName)}</span> → <span class="ok">${panel.escapeHtml(x.newName)}</span>`)
                    .join('\n');
                box.innerHTML = head + '\n\n' + lines;
                panel.showStatus(mMsgSub('previewOk', { a: r.changed, b: r.total }), 'success');
            });
        }
        if ($.btnRnRun || mrmQueryPanel(panel, '#btn-rn-run')) {
            const btn = $.btnRnRun || mrmQueryPanel(panel, '#btn-rn-run');
            btn.addEventListener('click', async () => {
                const rule = panel.currentRule();
                const targetDir = panel.getCommonDir();
                const r = await reqMsg('run-batch-rename', { targetDir, rule });
                if (!r || !r.ok) {
                    panel.appendResult(`<span class="err">${mMsg('batchErrPrefix')}${panel.escapeHtml(r && r.message)}</span>`);
                    panel.showStatus(mMsg('batchFailed'), 'error');
                    return;
                }
                const res = r.result;
                panel.appendResult(`<span class="ok">${mMsg('batchOkStatus')}</span>${mMsg('resultLineSep')}` +
                    mMsgSub('batchResultDetail', { success: res.success, failed: res.failed, total: res.total }) +
                    (res.refFiles != null && res.refHits != null && res.refFiles > 0
                        ? '\n' + mMsgSub('batchRefLine', { a: res.refFiles, b: res.refHits })
                        : '') +
                    (res.errors.length
                        ? '\n' +
                            res.errors
                                .slice(0, 20)
                                .map((e) => `<span class="err">  · ${panel.escapeHtml(e.path)}: ${panel.escapeHtml(e.message)}</span>`)
                                .join('\n')
                        : ''));
                panel.showStatus(mMsg('batchOkStatus'), 'success');
            });
        }
        if ($.btnFrRun || mrmQueryPanel(panel, '#btn-fr-run')) {
            const btn = $.btnFrRun || mrmQueryPanel(panel, '#btn-fr-run');
            btn.addEventListener('click', async () => {
                const targetDir = panel.getCommonDir();
                const newName = getVal(mrmMapGet(panel, 'frNewName') || mrmQueryPanel(panel, '#fr-new-name')).trim();
                if (!newName) {
                    panel.showStatus(mMsg('folderNeedName'), 'error');
                    return;
                }
                const r = await reqMsg('run-folder-rename', { targetDir, newName });
                if (!r || !r.ok) {
                    panel.appendResult(`<span class="err">${mMsg('folderErrPrefix')}${panel.escapeHtml(r && r.message)}</span>`);
                    panel.showStatus(mMsg('folderFailed'), 'error');
                    return;
                }
                const result = r.result;
                const newPath = result && result.newDir;
                if (newPath)
                    setCommonDirVal(pickCommonDirEl(), newPath);
                panel.appendResult(`<span class="ok">${mMsg('folderOkStatus')}</span>${mMsg('resultLineSep')}${panel.escapeHtml(newPath || mMsg('folderSame'))}`);
                panel.showStatus(mMsg('folderOkStatus'), 'success');
            });
        }
        if ($.btnUuidPickFile || mrmQueryPanel(panel, '#btn-uuid-pick-file')) {
            const btn = $.btnUuidPickFile || mrmQueryPanel(panel, '#btn-uuid-pick-file');
            btn.addEventListener('click', async () => {
                const r = await pickFileWithPanelOrIpc(panel.getCommonDir());
                if (r && r.ok && r.path)
                    setPathVal(mrmMapGet(panel, 'uuidTarget') || mrmQueryPanel(panel, '#uuid-target'), String(r.path));
                else if (r && !r.ok && r.message)
                    panel.showStatus(mMsg('pickFail') + String(r.message), 'error');
            });
        }
        if ($.btnUuidPickDir || mrmQueryPanel(panel, '#btn-uuid-pick-dir')) {
            const btn = $.btnUuidPickDir || mrmQueryPanel(panel, '#btn-uuid-pick-dir');
            btn.addEventListener('click', async () => {
                const r = await pickDirectoryWithPanelOrIpc(panel.getCommonDir());
                if (r && r.ok && r.path)
                    setPathVal(mrmMapGet(panel, 'uuidTarget') || mrmQueryPanel(panel, '#uuid-target'), String(r.path));
            });
        }
        if ($.btnUuidPickCer || mrmQueryPanel(panel, '#btn-uuid-pick-cer')) {
            const btn = $.btnUuidPickCer || mrmQueryPanel(panel, '#btn-uuid-pick-cer');
            btn.addEventListener('click', async () => {
                const r = await pickFileWithPanelOrIpc(panel.getCommonDir());
                if (r && r.ok && r.path)
                    setPathVal(mrmMapGet(panel, 'uuidSaltCer') || mrmQueryPanel(panel, '#uuid-salt-cer'), String(r.path));
                else if (r && !r.ok && r.message)
                    panel.showStatus(mMsg('pickFail') + String(r.message), 'error');
            });
        }
        const btnXml = $.btnUuidSaltXml || mrmQueryPanel(panel, '#btn-uuid-salt-xml');
        const inpXml = $.uuidSaltXmlInput || mrmQueryPanel(panel, '#uuid-salt-xml-input');
        if (btnXml && inpXml) {
            btnXml.addEventListener('click', () => {
                inpXml.click();
            });
            inpXml.addEventListener('change', () => {
                syncUuidSaltXmlChosen(panel);
                const f = inpXml.files && inpXml.files[0];
                if (!f)
                    return;
                inpXml.value = '';
                syncUuidSaltXmlChosen(panel);
                const reader = new FileReader();
                reader.onload = () => {
                    const text = typeof reader.result === 'string' ? reader.result : '';
                    if (!text) {
                        panel.showStatus(mMsg('saltXmlErr') + 'empty', 'error');
                        return;
                    }
                    const fp = f.path;
                    void applyUuidBuilderSaltXml(panel, text, fp);
                };
                reader.onerror = () => {
                    panel.showStatus(mMsg('saltXmlErr') + 'read', 'error');
                };
                reader.readAsText(f, 'UTF-8');
            });
        }
        syncUuidSaltXmlChosen(panel);
        if ($.btnUuidRun || mrmQueryPanel(panel, '#btn-uuid-run')) {
            const btn = $.btnUuidRun || mrmQueryPanel(panel, '#btn-uuid-run');
            btn.addEventListener('click', async () => {
                const target = getVal(mrmMapGet(panel, 'uuidTarget') || mrmQueryPanel(panel, '#uuid-target'));
                const scope = getVal(mrmMapGet(panel, 'uuidScope') || mrmQueryPanel(panel, '#uuid-scope')) || 'single';
                const uuidGenMode = getVal(mrmMapGet(panel, 'uuidGenMode') || mrmQueryPanel(panel, '#uuid-gen-mode')) || 'random-v4';
                const updateReferences = getCheck(mrmMapGet(panel, 'uuidUpdateRefs') || mrmQueryPanel(panel, '#uuid-update-refs'));
                const includeDirectoryUuids = getCheck(mrmMapGet(panel, 'uuidIncludeDirUuid') || mrmQueryPanel(panel, '#uuid-include-dir-uuid'));
                const _uis = mrmMapGet(panel, 'uuidIncludeSp');
                const includeSettingsProfiles = _uis == null ? true : getCheck(_uis);
                const _ums = mrmMapGet(panel, 'uuidMergeSecrets');
                const mergeObfuscateSecrets = _ums == null ? true : getCheck(_ums);
                if (!target) {
                    panel.showStatus(mMsg('needTarget'), 'error');
                    return;
                }
                const r = await reqMsg('run-uuid-modify', {
                    target,
                    scope,
                    uuidGenMode,
                    updateReferences,
                    includeDirectoryUuids,
                    includeSettingsProfiles,
                    mergeObfuscateSecrets,
                    saltCerPath: getVal(mrmMapGet(panel, 'uuidSaltCer') || mrmQueryPanel(panel, '#uuid-salt-cer')),
                    saltProductName: getVal(mrmMapGet(panel, 'uuidSaltProduct') || mrmQueryPanel(panel, '#uuid-salt-product')),
                    saltAppVersion: getVal(mrmMapGet(panel, 'uuidSaltVersion') || mrmQueryPanel(panel, '#uuid-salt-version')),
                    saltPlatformType: getVal(mrmMapGet(panel, 'uuidSaltPlatform') || mrmQueryPanel(panel, '#uuid-salt-platform')),
                    saltProductUuid: getVal(mrmMapGet(panel, 'uuidSaltProductUuid') || mrmQueryPanel(panel, '#uuid-salt-product-uuid')),
                    saltBuildNonce: getVal(mrmMapGet(panel, 'uuidSaltNonce') || mrmQueryPanel(panel, '#uuid-salt-nonce')),
                    saltBuildNonceRandom: getCheck(mrmMapGet(panel, 'uuidSaltNonceRandom') || mrmQueryPanel(panel, '#uuid-salt-nonce-random')),
                    ...panel.pathFilterFromPanel(),
                });
                if (!r || !r.ok) {
                    panel.appendResult(`<span class="err">${mMsg('uuidErrPrefix')}${panel.escapeHtml(r && r.message)}</span>`);
                    panel.showStatus(mMsg('uuidFailed'), 'error');
                    return;
                }
                const res = r.result;
                panel.appendResult(`<span class="ok">${mMsg('uuidOk')}</span>${mMsg('resultLineSep')}` +
                    mMsgSub('uuidOkDetail', {
                        a: res.success,
                        b: res.failed,
                        c: res.refFiles || 0,
                        d: res.refHits || 0,
                    }) +
                    (res.errors && res.errors.length
                        ? '\n' +
                            res.errors
                                .slice(0, 20)
                                .map((e) => `<span class="err">  · ${panel.escapeHtml(e.path)}: ${panel.escapeHtml(e.message)}</span>`)
                                .join('\n')
                        : ''));
                panel.showStatus(mMsg('uuidOk'), 'success');
            });
        }
        if ($.btnMd5PickFile || mrmQueryPanel(panel, '#btn-md5-pick-file')) {
            const btn = $.btnMd5PickFile || mrmQueryPanel(panel, '#btn-md5-pick-file');
            btn.addEventListener('click', async () => {
                const r = await pickFileWithPanelOrIpc(panel.getCommonDir());
                if (r && r.ok && r.path)
                    setPathVal(mrmMapGet(panel, 'md5Target') || mrmQueryPanel(panel, '#md5-target'), String(r.path));
                else if (r && !r.ok && r.message)
                    panel.showStatus(mMsg('pickFail') + String(r.message), 'error');
            });
        }
        if ($.btnMd5PickDir || mrmQueryPanel(panel, '#btn-md5-pick-dir')) {
            const btn = $.btnMd5PickDir || mrmQueryPanel(panel, '#btn-md5-pick-dir');
            btn.addEventListener('click', async () => {
                const r = await pickDirectoryWithPanelOrIpc(panel.getCommonDir());
                if (r && r.ok && r.path)
                    setPathVal(mrmMapGet(panel, 'md5Target') || mrmQueryPanel(panel, '#md5-target'), String(r.path));
            });
        }
        if ($.btnMd5Run || mrmQueryPanel(panel, '#btn-md5-run')) {
            const btn = $.btnMd5Run || mrmQueryPanel(panel, '#btn-md5-run');
            btn.addEventListener('click', async () => {
                const target = getVal(mrmMapGet(panel, 'md5Target') || mrmQueryPanel(panel, '#md5-target'));
                const scope = getVal(mrmMapGet(panel, 'md5Scope') || mrmQueryPanel(panel, '#md5-scope')) || 'single';
                const mode = getVal(mrmMapGet(panel, 'md5Mode') || mrmQueryPanel(panel, '#md5-mode')) || 'both';
                const extFilter = getVal(mrmMapGet(panel, 'md5ExtFilter') || mrmQueryPanel(panel, '#md5-ext-filter'));
                if (!target) {
                    panel.showStatus(mMsg('needTarget'), 'error');
                    return;
                }
                const r = await reqMsg('run-md5-modify', { target, scope, mode, extFilter });
                if (!r || !r.ok) {
                    panel.appendResult(`<span class="err">${mMsg('md5ErrPrefix')}${panel.escapeHtml(r && r.message)}</span>`);
                    panel.showStatus(mMsg('md5Failed'), 'error');
                    return;
                }
                const res = r.result;
                panel.appendResult(`<span class="ok">${mMsg('md5Ok')}</span>${mMsg('resultLineSep')}` +
                    mMsgSub('md5Detail', { a: res.success, b: res.failed, c: res.total }) +
                    (res.details && res.details.length
                        ? '\n' +
                            res.details
                                .slice(0, 10)
                                .map((d) => `<span class="info">  · ${panel.escapeHtml(d.file)}: ${panel.escapeHtml(d.md5Before && d.md5Before.slice(0, 8))} → ${panel.escapeHtml(d.md5After && d.md5After.slice(0, 8))}</span>`)
                                .join('\n')
                        : ''));
                panel.showStatus(mMsg('md5Ok'), 'success');
            });
        }
        if ($.btnClearResult || mrmQueryPanel(panel, '#btn-clear-result')) {
            const btn = $.btnClearResult || mrmQueryPanel(panel, '#btn-clear-result');
            btn.addEventListener('click', () => {
                const box = pickResultBox();
                if (box)
                    box.textContent = mMsg('resultEmpty');
            });
        }
    },

    close() {
        /* 无需保存 */
    },
});
