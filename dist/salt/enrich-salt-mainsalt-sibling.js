"use strict";
/**
 * 与 `*_platform_*.xml` 同目录的 `{前缀}_mainsalt.xml` 合并读入，用于平台 XML 未带 UUID 时补全 MainSalt。
 */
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
exports.enrichSaltFieldsFromMainsaltSibling = enrichSaltFieldsFromMainsaltSibling;
const fs = __importStar(require("fs"));
const path = __importStar(require("path"));
const parse_builder_salt_xml_1 = require("./parse-builder-salt-xml");
function enrichSaltFieldsFromMainsaltSibling(platformXmlPath) {
    const p = (platformXmlPath || '').trim();
    if (!p || !fs.existsSync(p))
        return {};
    const dir = path.dirname(p);
    const stem = path.basename(p, path.extname(p));
    const m = /^(.+?)_platform_.+$/i.exec(stem);
    if (!m)
        return {};
    const mainsaltPath = path.join(dir, `${m[1]}_mainsalt.xml`);
    if (!fs.existsSync(mainsaltPath))
        return {};
    try {
        const raw = fs.readFileSync(mainsaltPath, 'utf8');
        const parsed = (0, parse_builder_salt_xml_1.parseBuilderSaltXml)(raw, '');
        if (parsed.ok === false)
            return {};
        return parsed.fields || {};
    }
    catch {
        return {};
    }
}
