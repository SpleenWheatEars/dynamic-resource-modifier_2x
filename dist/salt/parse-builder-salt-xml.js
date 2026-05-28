"use strict";
/**
 * 解析 BuilderRunner 管线导出的主盐 / 平台 XML（*_mainsalt.xml、*_platform_*.xml 等）。
 * 结构参照 project → MainSalt、project → plantform（原文档拼写）→ 各平台块。
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.parseBuilderSaltXml = parseBuilderSaltXml;
function stripBom(s) {
    if (!s || s.charCodeAt(0) !== 0xfeff)
        return s;
    return s.slice(1);
}
function stripXmlComments(s) {
    return s.replace(/<!--[\s\S]*?-->/g, '');
}
function extractFirstBlock(xml, tag) {
    const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
    const m = xml.match(re);
    return m ? m[1] : null;
}
function pickText(block, tag) {
    const re = new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`, 'i');
    const m = block.match(re);
    if (!m)
        return undefined;
    return m[1].trim();
}
/** 非空才返回，避免把空标签写进面板 */
function pickTextNonEmpty(block, tag) {
    const v = pickText(block, tag);
    if (v === undefined || v === '')
        return undefined;
    return v;
}
function parseBoolRaw(raw) {
    if (raw === undefined)
        return undefined;
    const s = raw.trim().toLowerCase();
    if (s === '' || s === 'false' || s === '0' || s === 'no')
        return false;
    if (s === 'true' || s === '1' || s === 'yes')
        return true;
    return undefined;
}
/** `<project saltProductUuid="...">` 等 */
function pickProjectAttr(xml, attr) {
    const re = new RegExp(`<project\\s[^>]*\\b${attr}\\s*=\\s*["']([^"']*)["']`, 'i');
    const m = xml.match(re);
    if (!m)
        return undefined;
    const v = m[1].trim();
    return v === '' ? undefined : v;
}
/** 全文第一个非空 saltProductUuid 标签（兜底） */
function pickFirstSaltProductUuidInDocument(xml) {
    const re = /<saltProductUuid\b[^>]*>([\s\S]*?)<\/saltProductUuid>/gi;
    let m;
    while ((m = re.exec(xml)) !== null) {
        const v = (m[1] || '').trim();
        if (v)
            return v;
    }
    return undefined;
}
/** 解析 plantform 下一层子节点（各平台块），假设子块内不再嵌套同名闭合标签。 */
function listDirectChildBlocks(containerInner) {
    const map = new Map();
    const re = /<(\w+)\b[^>]*>([\s\S]*?)<\/\1>/gi;
    let m;
    while ((m = re.exec(containerInner)) !== null) {
        const key = m[1].toLowerCase();
        if (!map.has(key))
            map.set(key, m[2]);
    }
    return map;
}
function pickPlatformBlock(blocks, platformHint) {
    const hint = (platformHint || '').trim().toLowerCase();
    if (hint && blocks.has(hint)) {
        return { key: hint, inner: blocks.get(hint) };
    }
    if (hint) {
        for (const k of blocks.keys()) {
            if (k.includes(hint) || hint.includes(k)) {
                return { key: k, inner: blocks.get(k) };
            }
        }
    }
    if (blocks.size === 1) {
        const k = Array.from(blocks.keys())[0];
        return { key: k, inner: blocks.get(k) };
    }
    if (blocks.size > 0) {
        const k = Array.from(blocks.keys())[0];
        return { key: k, inner: blocks.get(k) };
    }
    return null;
}
/**
 * @param xmlText 文件全文 UTF-8
 * @param platformHint 当前面板「平台类型」，用于在 XML 多平台并存时选中对应块（如 wechatgame、h5）
 */
function parseBuilderSaltXml(xmlText, platformHint) {
    var _a, _b, _c, _d, _e, _f, _g;
    const text = stripXmlComments(stripBom(String(xmlText || '')));
    const fields = {};
    let resolvedPlatform;
    const mainInner = extractFirstBlock(text, 'MainSalt');
    if (mainInner) {
        const cer = (_c = (_b = (_a = pickTextNonEmpty(mainInner, 'saltCerPath')) !== null && _a !== void 0 ? _a : pickTextNonEmpty(mainInner, 'cerPath')) !== null && _b !== void 0 ? _b : pickTextNonEmpty(mainInner, 'saltCer')) !== null && _c !== void 0 ? _c : pickTextNonEmpty(mainInner, 'cer');
        const name = pickTextNonEmpty(mainInner, 'saltProductName');
        const uuid = pickTextNonEmpty(mainInner, 'saltProductUuid');
        if (cer !== undefined)
            fields.saltCerPath = cer;
        if (name !== undefined)
            fields.saltProductName = name;
        if (uuid !== undefined)
            fields.saltProductUuid = uuid;
    }
    const plantInner = (_d = extractFirstBlock(text, 'plantform')) !== null && _d !== void 0 ? _d : extractFirstBlock(text, 'platform');
    if (plantInner) {
        const blocks = listDirectChildBlocks(plantInner);
        const picked = pickPlatformBlock(blocks, platformHint || '');
        if (picked) {
            const inner = picked.inner;
            resolvedPlatform = picked.key;
            fields.saltPlatformType = picked.key;
            const av = (_e = pickText(inner, 'appVer')) !== null && _e !== void 0 ? _e : pickText(inner, 'saltAppVersion');
            const nonce = pickText(inner, 'saltBuildNonce');
            const rand = parseBoolRaw(pickText(inner, 'saltBuildNonceRandom'));
            if (av !== undefined)
                fields.saltAppVersion = av;
            if (nonce !== undefined)
                fields.saltBuildNonce = nonce;
            if (rand !== undefined)
                fields.saltBuildNonceRandom = rand;
            const uuidPlat = (_f = pickTextNonEmpty(inner, 'saltProductUuid')) !== null && _f !== void 0 ? _f : pickTextNonEmpty(inner, 'productUuid');
            if (uuidPlat !== undefined && fields.saltProductUuid === undefined) {
                fields.saltProductUuid = uuidPlat;
            }
        }
    }
    if (fields.saltProductUuid === undefined) {
        const fromProj = (_g = pickProjectAttr(text, 'saltProductUuid')) !== null && _g !== void 0 ? _g : pickProjectAttr(text, 'productUuid');
        if (fromProj !== undefined)
            fields.saltProductUuid = fromProj;
    }
    if (fields.saltProductUuid === undefined) {
        const g = pickFirstSaltProductUuidInDocument(text);
        if (g !== undefined)
            fields.saltProductUuid = g;
    }
    if (Object.keys(fields).length === 0) {
        return { ok: false, error: '未解析到 MainSalt 或 plantform/platform 下的有效字段' };
    }
    return { ok: true, fields, resolvedPlatform };
}
