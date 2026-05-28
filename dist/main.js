"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.methods = exports.messages = void 0;
exports.load = load;
exports.unload = unload;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const mod = __importStar(require("./resource-modifier"));
const mrm_i18n_1 = require("./panels/mrm-i18n");
const enrich_salt_mainsalt_sibling_1 = require("./salt/enrich-salt-mainsalt-sibling");
const PKG_NAME = 'dynamic-resource-modifier_2x';
/** 扩展根目录（main 在 dist/ 下，上一级为插件根） */
function getPluginRoot() {
    return path.join(__dirname, '..');
}
function getLogDir() {
    return path.join(getPluginRoot(), 'log');
}
function localDateStr(d = new Date()) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}
function localTimeStr(d = new Date()) {
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const ss = String(d.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
}
const DETAIL_LOG_MAX_CHARS = 16000;
function truncateForLog(s, max) {
    if (s.length <= max)
        return s;
    return `${s.slice(0, max)}\n... [已截断，原文 ${s.length} 字符]`;
}
function writeOperationDetailLog(sectionTitle, body) {
    try {
        const dir = getLogDir();
        fs.mkdirSync(dir, { recursive: true });
        const fileName = `detail-${localDateStr()}.log`;
        const filePath = path.join(dir, fileName);
        const now = new Date();
        const sep = '\n' + '='.repeat(64) + '\n';
        const head = `[${localDateStr(now)} ${localTimeStr(now)}] ${sectionTitle}`;
        fs.appendFileSync(filePath, `${sep}${head}\n${body}\n`, 'utf8');
    }
    catch (e) {
        err('写入详情日志失败: ' + String(e instanceof Error ? e.message : e));
    }
}
function formatBatchRenameDetail(targetDir, res) {
    var _a, _b, _c;
    const lines = [];
    lines.push(`目标目录: ${targetDir}`);
    lines.push(`统计: 成功 ${res.success} / 失败 ${res.failed} / 计划 ${res.total}`);
    if (res.refFiles != null && res.refHits != null) {
        lines.push(`其它文件内文件名引用替换: ${res.refFiles} 个文件 / ${res.refHits} 处`);
    }
    lines.push('');
    lines.push('--- 每个文件（含同名 .meta 若存在则一并改名）---');
    const details = res.details;
    for (const d of details) {
        lines.push(`自: ${(_a = d.from) !== null && _a !== void 0 ? _a : ''}`);
        lines.push(`至: ${(_b = d.to) !== null && _b !== void 0 ? _b : ''}`);
        if (d.ok === false)
            lines.push(`错误: ${(_c = d.message) !== null && _c !== void 0 ? _c : ''}`);
        lines.push('');
    }
    if (res.refChangedDetails && res.refChangedDetails.length) {
        lines.push('--- 其它文件内「文件名.扩展名」引用替换（摘要）---');
        for (const r of res.refChangedDetails) {
            lines.push(`文件: ${r.path}`);
            lines.push(`  替换处数: ${r.hits}`);
            lines.push('');
        }
    }
    if (res.errors.length) {
        lines.push('--- 错误列表 ---');
        for (const e of res.errors) {
            lines.push(`${e.path}: ${e.message}`);
        }
    }
    return lines.join('\n');
}
function formatFolderRenameDetail(targetDir, newName, r) {
    const lines = [
        `原目录: ${targetDir}`,
        `新目录名: ${newName}`,
        `结果: ${r.skipped ? '跳过（同名）' : r.newDir ? `已重命名为 → ${r.newDir}` : JSON.stringify(r)}`,
    ];
    if (r.newDir) {
        lines.push('');
        lines.push('写入说明: 目录及目录 .meta 已随路径迁移。');
    }
    return lines.join('\n');
}
function formatUuidDetail(res) {
    var _a;
    const lines = [];
    lines.push(`统计: 成功 ${res.success} / 失败 ${res.failed} / 目标 .meta 数 ${res.total}`);
    lines.push(`引用替换: ${res.refFiles} 个文件 / ${res.refHits} 处`);
    lines.push('');
    if (res.uuidMapping && Object.keys(res.uuidMapping).length) {
        lines.push('--- UUID 映射（旧 -> 新）---');
        for (const [oldU, newU] of Object.entries(res.uuidMapping)) {
            lines.push(`  ${oldU} -> ${newU}`);
        }
        lines.push('');
    }
    lines.push('--- 目标 .meta（写入后的 JSON 内容）---');
    const details = res.details;
    for (const d of details) {
        if (!d.meta)
            continue;
        lines.push(`文件: ${d.meta}`);
        if ((_a = d.uuidChanges) === null || _a === void 0 ? void 0 : _a.length) {
            for (const c of d.uuidChanges) {
                lines.push(`  UUID: ${c.oldUuid} -> ${c.newUuid}`);
            }
        }
        if (typeof d.jsonContent === 'string') {
            lines.push('内容:');
            lines.push(truncateForLog(d.jsonContent, DETAIL_LOG_MAX_CHARS));
        }
        lines.push('');
    }
    if (res.refChangedDetails && res.refChangedDetails.length) {
        lines.push('--- 项目内引用替换（文本文件，内容为全文件替换 UUID 串后的结果）---');
        for (const ref of res.refChangedDetails) {
            lines.push(`文件: ${ref.path}`);
            lines.push(`  本文件内替换次数: ${ref.hits}`);
            lines.push('');
        }
    }
    if (res.errors.length) {
        lines.push('--- 错误 ---');
        for (const e of res.errors) {
            lines.push(`${e.path}: ${e.message}`);
        }
    }
    return lines.join('\n');
}
function formatMd5Detail(res) {
    var _a;
    const lines = [];
    lines.push(`统计: 成功 ${res.success} / 失败 ${res.failed} / 共 ${res.total}`);
    lines.push('');
    for (const d of res.details) {
        lines.push(`文件: ${d.file}`);
        lines.push(`  MD5: ${d.md5Before} -> ${(_a = d.md5After) !== null && _a !== void 0 ? _a : '(未计)'}`);
        if (d.ver)
            lines.push(`  .meta ver: ${d.ver.oldVer} -> ${d.ver.newVer}`);
        if (d.touch)
            lines.push(`  touch: ${JSON.stringify(d.touch)}`);
        lines.push('');
    }
    if (res.errors.length) {
        lines.push('--- 错误 ---');
        for (const e of res.errors) {
            lines.push(`${e.path}: ${e.message}`);
        }
    }
    return lines.join('\n');
}
/** Cocos Creator 2.x 项目路径（主进程；与官方 Editor.Project.path 及个别环境的 remote 兜底一致） */
function getProjectPath() {
    try {
        const e = Editor;
        const fromProj = (p) => (typeof p === 'string' ? p.trim() : '');
        if (e.Project && typeof e.Project.path === 'string') {
            const s = fromProj(e.Project.path);
            if (s)
                return s;
        }
        if (e.project && typeof e.project.path === 'string') {
            const s = fromProj(e.project.path);
            if (s)
                return s;
        }
        if (typeof e.projectPath === 'string') {
            const s = fromProj(e.projectPath);
            if (s)
                return s;
        }
        const r = e.remote;
        if (r) {
            if (typeof r.projectPath === 'string') {
                const s = fromProj(r.projectPath);
                if (s)
                    return s;
            }
            if (r.Project && typeof r.Project.path === 'string') {
                const s = fromProj(r.Project.path);
                if (s)
                    return s;
            }
        }
        return '';
    }
    catch {
        return '';
    }
}
function getProjectAssetsPath() {
    const proj = getProjectPath();
    return proj ? path.join(proj, 'assets') : '';
}
/** 面板「目标目录」：空为项目 assets；绝对路径原样；否则相对项目根（如 assets/） */
function resolvePanelCommonDir(raw) {
    const t = (raw !== null && raw !== void 0 ? raw : '').trim();
    if (!t)
        return getProjectAssetsPath();
    if (path.isAbsolute(t))
        return path.normalize(t);
    const proj = getProjectPath();
    if (!proj)
        return path.normalize(t);
    const rel = t.replace(/^\.\//, '').replace(/\/+$/, '');
    if (!rel)
        return getProjectAssetsPath();
    return path.normalize(path.join(proj, rel));
}
function getProjectExtraScanRoots() {
    const proj = getProjectPath();
    if (!proj)
        return [];
    return [path.join(proj, 'settings')];
}
function sameProjectPath(a, b) {
    const x = path.normalize(a).replace(/\\/g, '/').toLowerCase();
    const y = path.normalize(b).replace(/\\/g, '/').toLowerCase();
    return x === y;
}
function log(msg) {
    console.log(`[${PKG_NAME}] ${msg}`);
}
function warn(msg) {
    console.warn(`[${PKG_NAME}] ${msg}`);
}
function err(msg) {
    console.error(`[${PKG_NAME}] ${msg}`);
}
/** Cocos Creator 2.x 刷新资源数据库 */
function refreshAssetDB() {
    return new Promise((resolve) => {
        try {
            const assetdb = Editor.assetdb;
            if (assetdb) {
                assetdb.refresh('db://assets', () => resolve());
            }
            else {
                resolve();
            }
        }
        catch (e) {
            warn('refresh assetdb 失败: ' + (e instanceof Error ? e.message : String(e)));
            resolve();
        }
    });
}
function replyAsync(event, fn) {
    fn().then((r) => event.reply(null, r)).catch((e) => {
        event.reply(null, { ok: false, message: String(e instanceof Error ? e.message : e) });
    });
}
/** 2.x：仅 getFocusedWindow 时常为 null，对话框不弹出；再尝试可见窗口或任意 BrowserWindow */
function resolveDialogParentWindow() {
    try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const { BrowserWindow } = require('electron');
        const focused = BrowserWindow.getFocusedWindow();
        if (focused)
            return focused;
        const all = BrowserWindow.getAllWindows();
        if (!all || !all.length)
            return undefined;
        for (const w of all) {
            try {
                if (w && typeof w.isDestroyed === 'function' && w.isDestroyed())
                    continue;
                if (w && typeof w.isVisible === 'function' && w.isVisible())
                    return w;
            }
            catch {
                /* */
            }
        }
        return all[0];
    }
    catch {
        return undefined;
    }
}
/**
 * Cocos Creator 2.4.x：`contributions.menu` + `i18n:menu.project` 常无法落到「项目」子菜单。
 * 参考 confuse-co_2x：用 Electron 在「项目 / Project」下插入一项，紧贴「构建发布」之前。
 */
function injectProjectMenuItem() {
    const attempt = () => {
        try {
            const electron = require('electron');
            const appMenu = electron.Menu.getApplicationMenu();
            if (!appMenu)
                return;
            for (let i = 0; i < appMenu.items.length; i++) {
                const top = appMenu.items[i];
                if (!top || !top.submenu)
                    continue;
                const topLab = (top.label || '').replace(/\(&[A-Za-z0-9]\)/g, '').trim();
                if (!/^Project$/i.test(topLab) && topLab !== '项目')
                    continue;
                const sub = top.submenu;
                const itemLabel = topLab === '项目' ? '动态资源修改器' : 'Dynamic Resource Modifier';
                for (let j = 0; j < sub.items.length; j++) {
                    if ((sub.items[j].label || '') === itemLabel)
                        return;
                }
                let insertAt = -1;
                for (let j = 0; j < sub.items.length; j++) {
                    const lab = sub.items[j].label || '';
                    if (/构建发布/.test(lab) || (/^Build/i.test(lab) && /\.\.\.|…/.test(lab))) {
                        insertAt = j;
                        break;
                    }
                }
                if (insertAt < 0)
                    insertAt = 0;
                sub.insert(insertAt, new electron.MenuItem({
                    label: itemLabel,
                    click: () => {
                        try {
                            Editor.Panel.open(PKG_NAME);
                        }
                        catch (e) {
                            warn('打开面板失败: ' + String(e));
                        }
                    },
                }));
                log(`[menu-inject] 已插入「${itemLabel}」于项目菜单 index=${insertAt}`);
                return;
            }
            warn('[menu-inject] 未找到「项目 / Project」菜单，请重启编辑器后再试。');
        }
        catch (e) {
            warn('[menu-inject] 异常: ' + String(e instanceof Error ? e.message : e));
        }
    };
    setTimeout(attempt, 500);
    setTimeout(attempt, 2000);
}
// IPC 消息处理器：面板通过 Editor.Ipc.sendToMain('dynamic-resource-modifier_2x:xxx', payload, cb) 调用
exports.messages = {
    'open-panel'(event) {
        try {
            Editor.Panel.open(PKG_NAME);
        }
        catch (e) {
            warn('打开面板失败: ' + String(e));
        }
        event.reply(null, { ok: true });
    },
    'get-mrm-locale'(event) {
        const zh = (0, mrm_i18n_1.mrmReadEditorI18nIsZh)();
        event.reply(null, { ok: true, zh: zh === true });
    },
    'get-panel-version'(event) {
        try {
            const pkgPath = path.join(getPluginRoot(), 'package.json');
            const raw = fs.readFileSync(pkgPath, 'utf8');
            const ver = JSON.parse(raw).version;
            event.reply(null, { ok: true, version: String(ver || '0.0.0') });
        }
        catch {
            event.reply(null, { ok: false, version: '0.0.0' });
        }
    },
    'get-default-directory'(event) {
        event.reply(null, { ok: true, path: getProjectAssetsPath() });
    },
    'pick-directory'(event, payload) {
        replyAsync(event, async () => {
            try {
                // eslint-disable-next-line @typescript-eslint/no-require-imports
                const { dialog } = require('electron');
                const parent = resolveDialogParentWindow();
                const i18n = (0, mrm_i18n_1.mrmLoad)();
                const result = await dialog.showOpenDialog(parent || undefined, {
                    title: (0, mrm_i18n_1.mrmTMsg)(i18n, 'pickDir'),
                    defaultPath: resolvePanelCommonDir(payload && payload.cwd) || getProjectAssetsPath() || undefined,
                    properties: ['openDirectory'],
                });
                if (!result.canceled && result.filePaths && result.filePaths.length) {
                    return { ok: true, path: result.filePaths[0] };
                }
                return { ok: false };
            }
            catch (e) {
                return { ok: false, message: String(e instanceof Error ? e.message : e) };
            }
        });
    },
    'pick-file'(event, payload) {
        replyAsync(event, async () => {
            try {
                // eslint-disable-next-line @typescript-eslint/no-require-imports
                const { dialog } = require('electron');
                const parent = resolveDialogParentWindow();
                const i18n = (0, mrm_i18n_1.mrmLoad)();
                const result = await dialog.showOpenDialog(parent || undefined, {
                    title: (0, mrm_i18n_1.mrmTMsg)(i18n, 'pickFile'),
                    defaultPath: resolvePanelCommonDir(payload && payload.cwd) || getProjectAssetsPath() || undefined,
                    properties: ['openFile'],
                });
                if (!result.canceled && result.filePaths && result.filePaths.length) {
                    return { ok: true, path: result.filePaths[0] };
                }
                return { ok: false };
            }
            catch (e) {
                return { ok: false, message: String(e instanceof Error ? e.message : e) };
            }
        });
    },
    'append-result-log'(event, payload) {
        try {
            const line = (payload && typeof payload.line === 'string' ? payload.line : '').replace(/\r\n/g, '\n').trim();
            if (!line) {
                event.reply(null, { ok: true });
                return;
            }
            const dir = getLogDir();
            fs.mkdirSync(dir, { recursive: true });
            const fileName = `result-${localDateStr()}.log`;
            const filePath = path.join(dir, fileName);
            const now = new Date();
            const header = `[${localDateStr(now)} ${localTimeStr(now)}] `;
            fs.appendFileSync(filePath, header + line.replace(/\n/g, '\n' + ' '.repeat(header.length)) + '\n', 'utf8');
            event.reply(null, { ok: true, path: filePath });
        }
        catch (e) {
            const message = String(e instanceof Error ? e.message : e);
            err('写入执行结果日志失败: ' + message);
            event.reply(null, { ok: false, message });
        }
    },
    'preview-batch-rename'(event, payload) {
        replyAsync(event, async () => {
            try {
                const { targetDir, rule } = payload || {};
                const dir = resolvePanelCommonDir(targetDir);
                const list = mod.collectRenameTargets(dir, rule || { mode: 'replace' });
                const changed = list.filter((x) => x.changed);
                const limited = changed.slice(0, 200);
                return {
                    ok: true,
                    total: list.length,
                    changed: changed.length,
                    preview: limited,
                    truncated: changed.length > limited.length,
                };
            }
            catch (e) {
                return { ok: false, message: String(e instanceof Error ? e.message : e) };
            }
        });
    },
    'run-batch-rename'(event, payload) {
        replyAsync(event, async () => {
            try {
                const { targetDir, rule } = payload || {};
                const dir = resolvePanelCommonDir(targetDir);
                const assets = getProjectAssetsPath();
                log(`批量改名开始: ${dir}`);
                const res = mod.batchRenameFiles(dir, rule || { mode: 'replace' }, assets);
                const refLog = res.refFiles != null && res.refHits != null
                    ? `；文件名引用 ${res.refFiles} 文件 / ${res.refHits} 处`
                    : '';
                log(`批量改名完成: 成功 ${res.success} / 失败 ${res.failed} / 共 ${res.total}${refLog}`);
                writeOperationDetailLog('批量修改资源名称', formatBatchRenameDetail(dir, res));
                await refreshAssetDB();
                return { ok: true, result: res };
            }
            catch (e) {
                const msg = String(e instanceof Error ? e.message : e);
                err('批量改名失败: ' + msg);
                writeOperationDetailLog('批量修改资源名称 [失败]', msg);
                return { ok: false, message: msg };
            }
        });
    },
    'run-folder-rename'(event, payload) {
        replyAsync(event, async () => {
            try {
                const { targetDir, newName } = payload || {};
                const dir = resolvePanelCommonDir(targetDir);
                if (!dir || !newName)
                    throw new Error('目标目录或新名称为空');
                log(`目录改名: ${dir} -> ${newName}`);
                const r = mod.renameFolder(dir, newName);
                writeOperationDetailLog('修改资源目录名称', formatFolderRenameDetail(dir, newName, r));
                await refreshAssetDB();
                return { ok: true, result: r };
            }
            catch (e) {
                const msg = String(e instanceof Error ? e.message : e);
                err('目录改名失败: ' + msg);
                writeOperationDetailLog('修改资源目录名称 [失败]', msg);
                return { ok: false, message: msg };
            }
        });
    },
    'run-uuid-modify'(event, payload) {
        replyAsync(event, async () => {
            try {
                const { target, scope, updateReferences, includeSettingsProfiles, uuidGenMode, mergeObfuscateSecrets, saltCerPath, saltProductName, saltAppVersion, saltBuildNonce, saltBuildNonceRandom, saltPlatformType, saltProductUuid, pathIncludePatterns, pathExcludePatterns, pathSkipExt, pathSkipExtEnabled, includeDirectoryUuids, } = payload || {};
                if (!target)
                    throw new Error('目标为空');
                const assetsRoot = getProjectAssetsPath();
                const includeSP = includeSettingsProfiles !== false;
                const extraRoots = includeSP ? getProjectExtraScanRoots() : [];
                const projectRoot = getProjectPath();
                if ((scope || 'single') === 'dir-all' && assetsRoot && sameProjectPath(assetsRoot, target)) {
                    warn('正在对整库 assets 做「目录下递归全部」UUID 修改，请务必已备份。');
                }
                const genMode = (uuidGenMode || 'random-v4');
                const includeDirUuids = includeDirectoryUuids === true;
                log(`UUID 修改: mode=${genMode}, scope=${scope}, target=${target}, updateRefs=${updateReferences !== false}, 更改目录UUID=${includeDirUuids}`);
                const res = mod.modifyUuid(assetsRoot, target, (scope || 'single'), {
                    updateReferences: updateReferences !== false,
                    extraRoots,
                    uuidGenMode: genMode,
                    projectRoot: projectRoot || undefined,
                    includeDirectoryUuids: includeDirUuids,
                    salt: genMode === 'salt-v4'
                        ? {
                            saltCerPath: saltCerPath || '',
                            saltProductName: saltProductName || '',
                            saltAppVersion: saltAppVersion || '',
                            saltBuildNonce: saltBuildNonce || '',
                            saltBuildNonceRandom: saltBuildNonceRandom === true,
                            saltPlatformType: saltPlatformType || '',
                            saltProductUuid: saltProductUuid || '',
                            mergeObfuscateSecrets: mergeObfuscateSecrets !== false,
                        }
                        : undefined,
                    pathIncludePatterns,
                    pathExcludePatterns,
                    pathSkipExt,
                    pathSkipExtEnabled,
                });
                log(`UUID 修改完成: 成功 ${res.success} / 失败 ${res.failed}；引用替换 ${res.refFiles} 文件 / ${res.refHits} 处`);
                const scopeLine = (includeSP
                    ? '引用扫描根目录: assets、settings 下的可解析文本'
                    : '引用扫描根目录: 仅项目 assets（未扫 settings）') + '\n\n';
                writeOperationDetailLog('修改资源 UUID', scopeLine + formatUuidDetail(res));
                await refreshAssetDB();
                return { ok: true, result: res };
            }
            catch (e) {
                const msg = String(e instanceof Error ? e.message : e);
                err('UUID 修改失败: ' + msg);
                writeOperationDetailLog('修改资源 UUID [失败]', msg);
                return { ok: false, message: msg };
            }
        });
    },
    'run-md5-modify'(event, payload) {
        replyAsync(event, async () => {
            try {
                const { target, scope, mode, extFilter } = payload || {};
                if (!target)
                    throw new Error('目标为空');
                log(`MD5 修改: scope=${scope}, mode=${mode}, target=${target}`);
                const res = mod.modifyMd5(target, (scope || 'single'), mode || 'both', { extFilter });
                log(`MD5 修改完成: 成功 ${res.success} / 失败 ${res.failed} / 共 ${res.total}`);
                writeOperationDetailLog('修改资源 MD5', formatMd5Detail(res));
                await refreshAssetDB();
                return { ok: true, result: res };
            }
            catch (e) {
                const msg = String(e instanceof Error ? e.message : e);
                err('MD5 修改失败: ' + msg);
                writeOperationDetailLog('修改资源 MD5 [失败]', msg);
                return { ok: false, message: msg };
            }
        });
    },
    'enrich-salt-mainsalt-sibling'(event, payload) {
        try {
            const raw = payload && typeof payload.platformXmlPath === 'string'
                ? String(payload.platformXmlPath).trim()
                : '';
            if (!raw) {
                event.reply(null, { ok: true, fields: {} });
                return;
            }
            const fields = (0, enrich_salt_mainsalt_sibling_1.enrichSaltFieldsFromMainsaltSibling)(raw);
            event.reply(null, { ok: true, fields: { ...fields } });
        }
        catch (e) {
            event.reply(null, {
                ok: false,
                error: String(e instanceof Error ? e.message : e),
            });
        }
    },
};
// contributions.messages 方法（package.json 中 methods 数组指向此处）
exports.methods = {
    openPanel() {
        Editor.Panel.open(PKG_NAME);
    },
    getMrmLocale() {
        const zh = (0, mrm_i18n_1.mrmReadEditorI18nIsZh)();
        return { ok: true, zh: zh === true };
    },
    getPanelVersion() {
        try {
            const pkgPath = path.join(getPluginRoot(), 'package.json');
            const ver = JSON.parse(fs.readFileSync(pkgPath, 'utf8')).version;
            return { ok: true, version: String(ver || '0.0.0') };
        }
        catch {
            return { ok: false, version: '0.0.0' };
        }
    },
    /** 与 package.json `get-default-directory` → methods 对齐；面板亦通过 messages 的 event.reply 取路径 */
    getDefaultDirectory() {
        return { ok: true, path: getProjectAssetsPath() };
    },
    enrichSaltMainsaltSibling(arg) {
        try {
            const p = arg && typeof arg.platformXmlPath === 'string' ? arg.platformXmlPath.trim() : '';
            if (!p)
                return { ok: true, fields: {} };
            const fields = (0, enrich_salt_mainsalt_sibling_1.enrichSaltFieldsFromMainsaltSibling)(p);
            return { ok: true, fields: { ...fields } };
        }
        catch (e) {
            return { ok: false, error: String(e instanceof Error ? e.message : e) };
        }
    },
};
function load() {
    log('插件已启用');
    injectProjectMenuItem();
}
function unload() {
    log('插件已卸载');
}
