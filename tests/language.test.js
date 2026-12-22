"use strict";

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const lang = require(path.join(__dirname, "..", "src", "BoardEdgeLanguage.js"));
const core = require(path.join(__dirname, "..", "src", "BoardEdgeCore.js"));

console.log("BoardEdgeLanguage tests");
let passed = 0;
function test(name, fn) {
    fn();
    passed++;
    console.log("  PASS  " + name);
}

test("English and Chinese dictionaries contain the same keys", function () {
    const en = Object.keys(lang.texts.en).sort();
    const zh = Object.keys(lang.texts.zh).sort();
    assert.deepStrictEqual(zh, en);
    assert.ok(en.length > 50);
    for (const key of en) {
        assert.ok(lang.texts.en[key].length > 0, key);
        assert.ok(lang.texts.zh[key].length > 0, key);
    }
});

test("all non-ASCII text in the generated module is escaped", function () {
    const source = fs.readFileSync(path.join(__dirname, "..", "src", "BoardEdgeLanguage.js"));
    for (const byte of source) {
        assert.ok(byte < 128, "found raw non-ASCII byte " + byte);
    }
});

test("T substitutes named placeholders and falls back to English", function () {
    assert.strictEqual(lang.T("en", "generate", []), "Generate on PCB");
    assert.strictEqual(lang.T("zh", "generate", []), "生成到 PCB");
    assert.strictEqual(lang.T("zh", "applied", [72, 110]).indexOf("72") !== -1, true);
    assert.ok(lang.T("zh", "applied", [72, 110]).indexOf("110") !== -1);
    assert.strictEqual(lang.T("zh", "missing-key", []), "missing-key");
    assert.strictEqual(lang.T("xx", "close", []), "Close");
});

test("Chinese core localizer translates the major validation and warning families", function () {
    const samples = [
        core.buildPlan({ holeDiameter: 0 }).errors[0],
        core.buildPlan({ tbRailWidth: 0 }).errors[0],
        core.buildPlan({ topLeftInset: 59.5, topRightInset: 49.5 }).errors[0],
        core.buildPlan({ topLeftInset: -1 }).errors[0],
        core.buildPlan({ topRightInset: 0 }).errors[0],
        core.buildPlan({ holeDiameter: 5.1, tbRailWidth: 5, lrRailWidth: 5 }).errors[0],
        core.buildPlan({ holeDiameter: 4.7, tbRailWidth: 5, lrRailWidth: 5 }).warnings[0],
        core.buildPlan({ topLeftYInset: 10 }).warnings[0],
        core.buildPlan({ edgeMode: "vertical", leftTopXInset: 0 }).errors[0],
        core.buildPlan({ edgeMode: "diagonal" }).errors[0],
        core.buildPlan({ cornerRadius: 50, boardLength: 120, boardWidth: 70 }).errors[0],
        core.buildPlan({ boardLength: 80, boardWidth: 60, cornerRadius: 5,
            tbRailWidth: 5, lrRailWidth: 5, edgeMode: "horizontal",
            holeDiameter: 4,
            topLeftInset: 2, topRightInset: 2, bottomLeftInset: 2, bottomRightInset: 2 }).errors[0],
        core.buildPlan({
            boardLength: 30, boardWidth: 30, cornerRadius: 0, edgeMode: "all",
            tbRailWidth: 8, lrRailWidth: 8, holeDiameter: 4,
            topLeftInset: 4, topRightInset: 4, bottomLeftInset: 4, bottomRightInset: 4,
            leftTopInset: 4, leftBottomInset: 4, rightTopInset: 4, rightBottomInset: 4,
            topLeftYInset: 4, topRightYInset: 4, bottomLeftYInset: 4, bottomRightYInset: 4,
            leftTopXInset: 4, leftBottomXInset: 4, rightTopXInset: 4, rightBottomXInset: 4
        }).errors[0]
    ];
    for (const sample of samples) {
        assert.ok(sample && sample.length > 10);
        const zh = lang.localizeCore(sample, "zh");
        assert.notStrictEqual(zh, sample, "not translated: " + sample);
        assert.ok(/[\u4e00-\u9fff]/.test(zh), "no CJK text: " + zh);
        assert.strictEqual(lang.localizeCore(sample, "en"), sample);
    }
});

test("Chinese localizer preserves numbers and hole IDs", function () {
    const msg = core.buildPlan({
        boardLength: 30, boardWidth: 30, cornerRadius: 0, edgeMode: "all",
        tbRailWidth: 8, lrRailWidth: 8, holeDiameter: 4,
        topLeftInset: 4, topRightInset: 4, bottomLeftInset: 4, bottomRightInset: 4,
        leftTopInset: 4, leftBottomInset: 4, rightTopInset: 4, rightBottomInset: 4,
        topLeftYInset: 4, topRightYInset: 4, bottomLeftYInset: 4, bottomRightYInset: 4,
        leftTopXInset: 4, leftBottomXInset: 4, rightTopXInset: 4, rightBottomXInset: 4
    }).errors[0];
    const zh = lang.localizeCore(msg, "zh");
    const id = msg.match(/BE_TOOL_\d+/g);
    assert.ok(id && id.length === 2);
    assert.ok(zh.indexOf(id[0]) !== -1 && zh.indexOf(id[1]) !== -1);
    assert.ok(zh.indexOf("4.000") !== -1);
});

test("all numeric fields have Chinese number-format errors", function () {
    const keys = ["boardLength", "boardWidth", "cornerRadius", "tbRailWidth", "lrRailWidth",
        "holeDiameter"].concat(core.INSET_KEYS);
    for (const key of keys) {
        const raw = core.defaultOptions();
        raw[key] = "";
        const message = core.normalizeOptions(raw).errors[0];
        const zh = lang.localizeCore(message, "zh");
        assert.ok(zh.indexOf("必须为数字") !== -1, key + ": " + zh);
    }
});

console.log("\n" + passed + " tests passed.");
