"use strict";

/*
 * Interactive preview tests (click-to-zoom) without a native Altium host.
 *
 * The real src/BoardEdgeGenerator.js is executed in a Node vm with:
 *   - the real BoardEdgeCore + BoardEdgeLanguage,
 *   - a minimal VCL form built from the real DFM control list,
 *   - a recording TCanvas mock (TextOut, Rectangle, Ellipse, MoveTo/LineTo).
 *
 * This exercises the actual hit-target registration, mouse handlers, state
 * transitions (global -> zoom -> global), live updates while zoomed and the
 * zoom rendering. The canvas only records drawing calls; it is not a pixel
 * renderer.
 */

const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const core = require(path.join(ROOT, "src", "BoardEdgeCore.js"));
const lang = require(path.join(ROOT, "src", "BoardEdgeLanguage.js"));
const generatorSource = fs.readFileSync(path.join(ROOT, "src", "BoardEdgeGenerator.js"), "utf8");
const dfmSource = fs.readFileSync(path.join(ROOT, "src", "BoardEdgeGenerator.dfm"), "utf8");

let passed = 0;
function test(name, fn) {
    try {
        fn();
        passed++;
        console.log("  PASS  " + name);
    } catch (error) {
        console.error("  FAIL  " + name);
        throw error;
    }
}

/* ------------------------------------------------------------------------- */
/* Recording VCL canvas / form mock                                          */
/* ------------------------------------------------------------------------- */

function textWidthApprox(value, size, bold) {
    const s = String(value);
    let width = 0;
    for (let i = 0; i < s.length; i++) {
        const code = s.charCodeAt(i);
        if (code === 32) {
            width += size * 0.35;
        } else if (code > 0x2e7f) {
            width += size * 1.33;
        } else {
            width += size * 0.62;
        }
    }
    if (bold) { width *= 1.04; }
    return Math.max(1, Math.ceil(width));
}

function textHeightApprox(size) {
    return Math.ceil(size * 1.34) + 3;
}

function makeCanvas() {
    const record = { texts: [], lines: [], rects: [], roundRects: [], ellipses: [], ops: [] };
    const state = {
        fontSize: 8, fontStyle: 0, fontColor: 0, fontName: "",
        penStyle: 0, penColor: 0, penWidth: 1,
        brushStyle: 0, brushColor: 0
    };
    let curX = 0;
    let curY = 0;
    const canvas = {
        record: record,
        Lock: false,
        Unlock: false,
        Font: {
            get Name() { return state.fontName; }, set Name(v) { state.fontName = v; },
            get Size() { return state.fontSize; }, set Size(v) { state.fontSize = v; },
            get Style() { return state.fontStyle; }, set Style(v) { state.fontStyle = v; },
            get Color() { return state.fontColor; }, set Color(v) { state.fontColor = v; }
        },
        Pen: {
            get Style() { return state.penStyle; }, set Style(v) { state.penStyle = v; },
            get Color() { return state.penColor; }, set Color(v) { state.penColor = v; },
            get Width() { return state.penWidth; }, set Width(v) { state.penWidth = v; }
        },
        Brush: {
            get Style() { return state.brushStyle; }, set Style(v) { state.brushStyle = v; },
            get Color() { return state.brushColor; }, set Color(v) { state.brushColor = v; }
        },
        TextWidth: function (s) { return textWidthApprox(s, state.fontSize, state.fontStyle & 1); },
        TextHeight: function () { return textHeightApprox(state.fontSize); },
        TextOut: function (x, y, s) {
            const value = String(s);
            const textRecord = {
                x: x, y: y, text: value, size: state.fontSize,
                bold: !!(state.fontStyle & 1), color: state.fontColor,
                width: textWidthApprox(value, state.fontSize, state.fontStyle & 1),
                height: textHeightApprox(state.fontSize)
            };
            record.texts.push(textRecord);
            record.ops.push(Object.assign({ op: "text" }, textRecord));
        },
        Rectangle: function (l, t, r, b) {
            record.rects.push({ l: l, t: t, r: r, b: b, brush: state.brushColor, pen: state.penColor, penWidth: state.penWidth });
            record.ops.push({ op: "rect", l: l, t: t, r: r, b: b, brush: state.brushColor, brushStyle: state.brushStyle, pen: state.penColor, penWidth: state.penWidth, penStyle: state.penStyle });
        },
        RoundRect: function (l, t, r, b, cx, cy) {
            record.roundRects.push({ l: l, t: t, r: r, b: b, brush: state.brushColor, pen: state.penColor, penWidth: state.penWidth });
            record.ops.push({ op: "roundrect", l: l, t: t, r: r, b: b, cx: cx, cy: cy, brush: state.brushColor, brushStyle: state.brushStyle, pen: state.penColor, penWidth: state.penWidth, penStyle: state.penStyle });
        },
        Ellipse: function (l, t, r, b) {
            record.ellipses.push({
                l: l, t: t, r: r, b: b,
                cx: (l + r) / 2, cy: (t + b) / 2, radius: (r - l) / 2,
                brush: state.brushColor, brushStyle: state.brushStyle,
                pen: state.penColor, penWidth: state.penWidth
            });
            record.ops.push({ op: "ellipse", l: l, t: t, r: r, b: b, brush: state.brushColor, brushStyle: state.brushStyle, pen: state.penColor, penWidth: state.penWidth, penStyle: state.penStyle });
        },
        MoveTo: function (x, y) { curX = x; curY = y; },
        LineTo: function (x, y) {
            record.lines.push({ x1: curX, y1: curY, x2: x, y2: y, color: state.penColor, width: state.penWidth, style: state.penStyle });
            record.ops.push({ op: "line", x1: curX, y1: curY, x2: x, y2: y, color: state.penColor, width: state.penWidth, style: state.penStyle });
            curX = x;
            curY = y;
        }
    };
    return canvas;
}

function makeBitmap() {
    let canvas = makeCanvas();
    let width = 0;
    let height = 0;
    const bmp = {};
    Object.defineProperty(bmp, "Width", {
        get: function () { return width; },
        set: function (v) { width = v; canvas = makeCanvas(); }
    });
    Object.defineProperty(bmp, "Height", {
        get: function () { return height; },
        set: function (v) { height = v; canvas = makeCanvas(); }
    });
    Object.defineProperty(bmp, "Canvas", { get: function () { return canvas; } });
    return bmp;
}

function parseDfmControls(text) {
    const controls = {};
    let current = null;
    let inStrings = false;
    for (const raw of text.split(/\r?\n/)) {
        if (inStrings) {
            if (/^\s*\)\s*$/.test(raw)) { inStrings = false; }
            continue;
        }
        const objectMatch = raw.match(/^\s*object\s+(\w+)\s*:\s*(\w+)/);
        if (objectMatch) {
            current = { name: objectMatch[1], type: objectMatch[2], props: {} };
            if (objectMatch[1] !== "frmBoardEdge") { controls[objectMatch[1]] = current; }
            continue;
        }
        if (current === null) { continue; }
        const propMatch = raw.match(/^\s*(\w+)\s*=\s*(.*)$/);
        if (!propMatch) { continue; }
        const key = propMatch[1];
        const val = propMatch[2];
        if (key === "Items.Strings" && val === "(") { inStrings = true; continue; }
        if (key === "Text" || key === "Caption") {
            let s = val;
            const quoted = s.match(/^'(.*)'$/);
            if (quoted) { s = quoted[1].replace(/''/g, "'"); }
            current.props[key] = s;
        } else if (key === "ItemIndex") {
            current.props[key] = parseInt(val, 10);
        }
    }
    return controls;
}

function makeItems() {
    const list = [];
    return {
        _list: list,
        Clear: function () { list.length = 0; },
        Add: function (v) { list.push(String(v)); },
        get Count() { return list.length; }
    };
}

function createHost() {
    const dfmControls = parseDfmControls(dfmSource);
    const bitmap = makeBitmap();
    const controls = {};
    for (const name of Object.keys(dfmControls)) {
        const info = dfmControls[name];
        const c = {
            _type: info.type,
            Left: 0, Top: 0, Width: 0, Height: 0,
            Visible: true, Enabled: true,
            Caption: info.props.Caption || "",
            Text: info.props.Text || "",
            ItemIndex: typeof info.props.ItemIndex === "number" ? info.props.ItemIndex : 0,
            Font: { Color: 0, Size: 8, Name: "", Style: 0 },
            Color: 0,
            Items: makeItems(),
            Update: function () {},
            SetFocus: function () {},
            Repaint: function () {},
            Show: function () {},
            Close: function () {}
        };
        if (info.type === "TImage") {
            c.Picture = { Bitmap: bitmap };
            c.Cursor = 0;
        }
        controls[name] = c;
    }
    const form = {
        Caption: "", Color: 0, Font: {}, Visible: true, Cursor: 0,
        ClientWidth: 1120, ClientHeight: 830,
        Close: function () {}, Show: function () {}, Repaint: function () {}
    };
    Object.assign(form, controls);

    const sandbox = {
        BoardEdgeCore: core,
        BoardEdgeLanguage: lang,
        frmBoardEdge: form,
        console: console,
        ActiveXObject: undefined,
        ShowMessage: function () {}
    };
    vm.createContext(sandbox);
    vm.runInContext(generatorSource, sandbox, { filename: "BoardEdgeGenerator.js" });

    const host = {
        sandbox: sandbox,
        form: form,
        controls: controls,
        imgPreview: controls.imgPreview,
        record: function () { return controls.imgPreview.Picture.Bitmap.Canvas.record; },
        texts: function () { return this.record().texts.map(function (t) { return t.text; }); },
        hitTargets: function () { return sandbox.beState.previewHitTargets; },
        reset: function (overrides, language) {
            const options = Object.assign(core.defaultOptions(), overrides || {});
            sandbox.BE_LANG = language || "zh";
            sandbox.beState.boardAvailable = false;
            sandbox.beState.existingWidth = 0;
            sandbox.beState.existingHeight = 0;
            sandbox.beState.hoverKey = "";
            sandbox.beState.focusHoleKey = "";
            sandbox.beState.mouseX = null;
            sandbox.beState.mouseY = null;
            sandbox.beState.viewMode = "global";
            sandbox.bePopulateForm(options);
            return sandbox.beUpdateLivePreview();
        },
        move: function (x, y) { sandbox.BoardEdgePreviewMouseMove(null, 0, x, y); },
        click: function () { sandbox.BoardEdgePreviewClick(null); },
        clickAt: function (x, y) { this.move(x, y); this.click(); },
        update: function () { return sandbox.beUpdateLivePreview(); }
    };
    return host;
}

/* ------------------------------------------------------------------------- */
/* Hit-target helpers                                                        */
/* ------------------------------------------------------------------------- */

function targetsOfKind(host, kind, shape) {
    return Array.from(host.hitTargets()).filter(function (t) {
        return t.kind === kind && (shape === undefined || t.shape === shape);
    });
}

function allHoleTargets(host, key) {
    return targetsOfKind(host, "hole").filter(function (t) { return t.key === key; });
}

function centerOf(target) {
    if (target.shape === "circle") { return [target.cx, target.cy]; }
    return [(target.x1 + target.x2) / 2, (target.y1 + target.y2) / 2];
}

function rowTarget(host, key) {
    const rows = allHoleTargets(host, key).filter(function (t) { return t.shape === "rect"; });
    assert.ok(rows.length >= 1, "no inset-table row target for " + key);
    return rows[0];
}

function badgeTarget(host, key) {
    const badges = allHoleTargets(host, key).filter(function (t) {
        return t.shape === "circle" && Math.abs(t.r - 11) < 0.01;
    });
    assert.ok(badges.length >= 1, "no badge target for " + key);
    return badges[0];
}

function textRects(host) {
    return host.record().texts.map(function (t) {
        return { text: t.text, x1: t.x, y1: t.y, x2: t.x + t.width, y2: t.y + t.height };
    });
}

function textOverlaps(host, ignore) {
    const rects = textRects(host);
    const overlaps = [];
    for (let i = 0; i < rects.length; i++) {
        for (let j = i + 1; j < rects.length; j++) {
            const a = rects[i];
            const b = rects[j];
            if (ignore && (ignore(a.text) || ignore(b.text))) { continue; }
            const w = Math.min(a.x2, b.x2) - Math.max(a.x1, b.x1);
            const h = Math.min(a.y2, b.y2) - Math.max(a.y1, b.y1);
            if (w > 1 && h > 1) {
                overlaps.push(a.text + " <> " + b.text + " [" + w.toFixed(1) + "x" + h.toFixed(1) + "]");
            }
        }
    }
    return overlaps;
}

const IGNORE_BADGE_DIGITS = function (text) { return /^[1-8]$/.test(text.trim()); };

/* ------------------------------------------------------------------------- */
/* Tests                                                                     */
/* ------------------------------------------------------------------------- */

console.log("Interactive preview tests (click-to-zoom)");

test("global preview draws the click hint and registers rows, badges and marks as hit targets", function () {
    const host = createHost();
    const plan = host.reset();
    assert.strictEqual(plan.ok, true);
    const texts = host.texts();
    assert.ok(texts.indexOf(lang.T("zh", "insetTableTitle", [])) !== -1);
    assert.ok(texts.indexOf("点击编号或行局部放大") !== -1);
    assert.strictEqual(host.sandbox.beState.viewMode, "global");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "");
    const holes = targetsOfKind(host, "hole");
    const keys = ["top:start", "top:end", "bottom:start", "bottom:end"];
    for (const key of keys) {
        const own = allHoleTargets(host, key);
        assert.ok(own.some(function (t) { return t.shape === "rect"; }), "row target " + key);
        assert.ok(own.some(function (t) { return t.shape === "circle" && Math.abs(t.r - 11) < 0.01; }), "badge target " + key);
        assert.ok(own.some(function (t) { return t.shape === "circle" && Math.abs(t.r - 10) < 0.01; }), "mark target " + key);
    }
    assert.strictEqual(targetsOfKind(host, "card").length, 0);
    // All hit targets lie inside the 640 x 694 preview bitmap.
    for (const t of Array.from(holes)) {
        if (t.shape === "circle") {
            assert.ok(t.cx - t.r >= 0 && t.cx + t.r <= 640 && t.cy - t.r >= 0 && t.cy + t.r <= 694);
        } else {
            assert.ok(t.x1 >= 0 && t.x2 <= 640 && t.y1 >= 0 && t.y2 <= 694);
        }
    }
});

test("hover highlights a mark, changes the cursor to a hand, and clears outside", function () {
    const host = createHost();
    host.reset();
    const row = rowTarget(host, "top:start");
    host.move(row.x1 + 20, (row.y1 + row.y2) / 2);
    assert.strictEqual(host.sandbox.beState.hoverKey, "top:start");
    assert.strictEqual(host.imgPreview.Cursor, -21);
    // The hovered row gets a highlighted backing plate.
    assert.ok(host.record().roundRects.length > 0);
    host.move(2, 2);
    assert.strictEqual(host.sandbox.beState.hoverKey, "");
    assert.strictEqual(host.imgPreview.Cursor, 0);
    // Clicking empty space in the global preview does nothing.
    host.click();
    assert.strictEqual(host.sandbox.beState.viewMode, "global");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "");
});

test("MouseDown remembers coordinates even when no MouseMove preceded the click", function () {
    const host = createHost();
    host.reset();
    const row = rowTarget(host, "bottom:start");
    host.sandbox.BoardEdgePreviewMouseDown(null, 0, 0, row.x1 + 40, row.y1 + 8);
    assert.strictEqual(host.sandbox.beState.mouseX, row.x1 + 40);
    assert.strictEqual(host.sandbox.beState.mouseY, row.y1 + 8);
    host.click();
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "bottom:start");
});

test("clicking a table row zooms into that mark and shows its live parameters", function () {
    const host = createHost();
    host.reset();
    const row = rowTarget(host, "top:start");
    host.clickAt(row.x1 + 30, row.y1 + 10);
    const st = host.sandbox.beState;
    assert.strictEqual(st.viewMode, "zoom");
    assert.strictEqual(st.focusHoleKey, "top:start");
    assert.strictEqual(st.hoverKey, "");
    const texts = host.texts();
    const mustContain = [
        "局部放大  ·  定位点 1 / 4",
        "点击放大区域以外任意位置，恢复全局预览。",
        "放大 ×4.3    |    上边·左孔 · BE_TOOL_001    |    外框 110.00 × 72.00 mm",
        "上边·左孔",
        "BE_TOOL_001",
        "定位点参数",
        "X 内边距  ·  距左边",
        "X 内边距 5.00 mm",
        "Y 内边距  ·  距上边",
        "Y 内边距 3.50 mm",
        "定位点外径",
        "2.00 mm",
        "中心坐标（左下角为原点）",
        "X 5.00    Y 68.50 mm",
        "所在工艺边：上边    |    边宽 6.00 mm",
        "局部放大 ×4.3  ·  18.75 px/mm  ·  修改左侧参数即时联动"
    ];
    for (const expected of mustContain) {
        assert.ok(texts.indexOf(expected) !== -1, "missing zoom text: " + expected + "\n" + texts.join("\n"));
    }
    // The global overview table/legend is not drawn in zoom mode.
    assert.ok(texts.indexOf("点击编号或行局部放大") === -1);
    assert.ok(texts.indexOf("定位点内边距 - X 左右，Y 上下（mm）") === -1);
    assert.ok(texts.indexOf("金色：外框板边    |    青色虚线：工艺边内边界    |    灰色：当前范围") === -1);
    // The mark itself is rendered much larger than in the overview.
    const maxRadius = Math.max.apply(null, host.record().ellipses.map(function (e) { return e.radius; }));
    assert.ok(maxRadius > 15, "expected zoomed mark, max ellipse radius = " + maxRadius);
    // Zoom hit targets: the selected mark and the parameter card.
    assert.ok(targetsOfKind(host, "hole", "circle").some(function (t) { return t.key === "top:start"; }));
    assert.strictEqual(targetsOfKind(host, "card", "rect").length, 1);
});

test("inside the zoom (card or selected mark) keeps zoom; clicking outside restores the global preview", function () {
    const host = createHost();
    host.reset();
    host.clickAt.apply(host, centerOf(rowTarget(host, "top:start")));
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");

    const card = targetsOfKind(host, "card", "rect")[0];
    host.clickAt.apply(host, centerOf(card));
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "top:start");

    const markTarget = targetsOfKind(host, "hole", "circle").filter(function (t) {
        return t.key === "top:start";
    })[0];
    host.clickAt(markTarget.cx, markTarget.cy);
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "top:start");

    // Empty viewport background, outside the mark and card.
    host.clickAt(600, 200);
    assert.strictEqual(host.sandbox.beState.viewMode, "global");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "");
    assert.ok(host.texts().indexOf("点击编号或行局部放大") !== -1);
    assert.ok(host.texts().indexOf("定位点内边距 - X 左右，Y 上下（mm）") !== -1);

    // Clicking the header (also outside the mark/card) leaves zoom as well.
    host.clickAt.apply(host, centerOf(rowTarget(host, "top:end")));
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");
    host.clickAt(320, 20);
    assert.strictEqual(host.sandbox.beState.viewMode, "global");
});

test("clicking a numbered badge in the drawing zooms into that mark (bottom-right, nearest edges right/bottom)", function () {
    const host = createHost();
    host.reset();
    const badge = badgeTarget(host, "bottom:end");
    host.clickAt(badge.cx, badge.cy);
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "bottom:end");
    const texts = host.texts();
    for (const expected of [
        "局部放大  ·  定位点 4 / 4",
        "下边·右孔",
        "BE_TOOL_004",
        "X 内边距  ·  距右边",
        "X 内边距 5.00 mm",
        "Y 内边距  ·  距下边",
        "Y 内边距 3.50 mm",
        "X 105.00    Y 3.50 mm",
        "所在工艺边：下边    |    边宽 6.00 mm"
    ]) {
        assert.ok(texts.indexOf(expected) !== -1, "missing zoom text: " + expected + "\n" + texts.join("\n"));
    }
});

test("live edits refresh the zoomed view; an invalid interim value keeps the selection for recovery", function () {
    const host = createHost();
    host.reset();
    host.clickAt.apply(host, centerOf(rowTarget(host, "top:start")));
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");

    host.form.edtTopLeftInset.Text = "8.000";
    const p2 = host.update();
    assert.strictEqual(p2.ok, true);
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "top:start");
    assert.ok(host.texts().indexOf("X 内边距 8.00 mm") !== -1);
    assert.ok(host.texts().indexOf("X 8.00    Y 68.50 mm") !== -1);

    // While typing, the field may be empty -> validation error -> the preview
    // falls back to the global "not ready" view without losing the selection.
    host.form.edtTopLeftInset.Text = "";
    const bad = host.update();
    assert.strictEqual(bad.ok, false);
    assert.strictEqual(host.sandbox.beState.viewMode, "global");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "top:start");
    assert.ok(host.texts().some(function (t) { return t.indexOf("暂不可生成") !== -1; }));

    host.form.edtTopLeftInset.Text = "5.000";
    host.update();
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "top:start");

    // Switching to a mode that no longer contains the mark returns to the
    // global preview and forgets the stale selection.
    host.form.cbEdgeMode.ItemIndex = 1; // 左右模式 = vertical
    host.update();
    assert.strictEqual(host.sandbox.beState.viewMode, "global");
    assert.strictEqual(host.sandbox.beState.focusHoleKey, "");
    assert.ok(host.texts().indexOf("点击编号或行局部放大") !== -1);

    // Switching back does not resurrect the old zoom.
    host.form.cbEdgeMode.ItemIndex = 0;
    host.update();
    assert.strictEqual(host.sandbox.beState.viewMode, "global");
});

test("English zoom uses the English labels and parameters", function () {
    const host = createHost();
    host.reset({}, "en");
    assert.ok(host.texts().indexOf("Click a row or badge to zoom in") !== -1);
    host.clickAt.apply(host, centerOf(rowTarget(host, "top:start")));
    const texts = host.texts();
    assert.strictEqual(host.sandbox.beState.viewMode, "zoom");
    for (const expected of [
        "ZOOM  ·  MARK 1 / 4",
        "Click anywhere outside the zoomed mark to return to the global preview.",
        "Top · left",
        "BE_TOOL_001",
        "MARK PARAMETERS",
        "X inset  ·  to Left edge",
        "X inset 5.00 mm",
        "Y inset  ·  to Top edge",
        "Y inset 3.50 mm",
        "Mark outer diameter",
        "Center (origin: bottom-left)",
        "X 5.00    Y 68.50 mm",
        "Process rail: Top    |    rail width 6.00 mm"
    ]) {
        assert.ok(texts.indexOf(expected) !== -1, "missing English zoom text: " + expected + "\n" + texts.join("\n"));
    }
});

test("zoom works for every mark in all-four mode (all corners, both languages) and text stays overlap-free", function () {
    const cases = [
        { name: "zh-all-defaults", overrides: { edgeMode: "all" }, language: "zh" },
        {
            name: "zh-all-wide", language: "zh",
            overrides: {
                edgeMode: "all", boardLength: 162.4, boardWidth: 111.6, cornerRadius: 3,
                tbRailWidth: 8, lrRailWidth: 8, holeDiameter: 2.4,
                topLeftInset: 9, topRightInset: 11, bottomLeftInset: 13, bottomRightInset: 7,
                leftTopInset: 10, leftBottomInset: 12, rightTopInset: 14, rightBottomInset: 8,
                topLeftYInset: 4, topRightYInset: 4.2, bottomLeftYInset: 4.4, bottomRightYInset: 4.1,
                leftTopXInset: 4.3, leftBottomXInset: 4.5, rightTopXInset: 4.2, rightBottomXInset: 4.6
            }
        },
        { name: "en-all-defaults", overrides: { edgeMode: "all" }, language: "en" },
        {
            name: "en-all-wide", language: "en",
            overrides: {
                edgeMode: "all", boardLength: 200, boardWidth: 140, cornerRadius: 4,
                tbRailWidth: 7, lrRailWidth: 7, holeDiameter: 2.2,
                topLeftInset: 10, topRightInset: 10, bottomLeftInset: 20, bottomRightInset: 12,
                leftTopInset: 12, leftBottomInset: 12, rightTopInset: 10, rightBottomInset: 18,
                topLeftYInset: 3.5, topRightYInset: 3.5, bottomLeftYInset: 3.5, bottomRightYInset: 3.5,
                leftTopXInset: 3.5, leftBottomXInset: 3.5, rightTopXInset: 3.5, rightBottomXInset: 3.5
            }
        }
    ];
    for (const c of cases) {
        const host = createHost();
        const plan = host.reset(c.overrides, c.language);
        assert.strictEqual(plan.ok, true, c.name + ": " + plan.errors.join(" | "));
        assert.strictEqual(plan.holes.length, 8);
        const globalOverlaps = textOverlaps(host, function (text) { return /^[1-8]$/.test(text.trim()); });
        assert.deepStrictEqual(globalOverlaps, [], c.name + " global overlaps:\n" + globalOverlaps.join("\n"));
        for (const hole of plan.holes) {
            const key = hole.edge + ":" + hole.endName;
            host.clickAt.apply(host, centerOf(rowTarget(host, key)));
            assert.strictEqual(host.sandbox.beState.viewMode, "zoom", c.name + " / " + key);
            assert.strictEqual(host.sandbox.beState.focusHoleKey, key, c.name + " / " + key);
            const overlaps = textOverlaps(host, IGNORE_BADGE_DIGITS);
            assert.deepStrictEqual(overlaps, [], c.name + " / " + key + " zoom overlaps:\n" + overlaps.join("\n"));
            host.clickAt(320, 20); // outside -> back to overview for the next mark
            assert.strictEqual(host.sandbox.beState.viewMode, "global", c.name + " / " + key + " back");
        }
    }
});

test("English and Chinese single-column zoom layouts stay overlap-free at the first-use defaults", function () {
    for (const language of ["zh", "en"]) {
        for (const mode of ["horizontal", "vertical"]) {
            const host = createHost();
            const plan = host.reset({ edgeMode: mode }, language).ok;
            assert.strictEqual(plan, true);
            const globalOverlaps = textOverlaps(host, function (text) { return /^[1-8]$/.test(text.trim()); });
            assert.deepStrictEqual(globalOverlaps, [], language + " mode " + mode + " global:\n" + globalOverlaps.join("\n"));
            for (const hole of host.sandbox.beState.plan.holes) {
                const key = hole.edge + ":" + hole.endName;
                host.clickAt.apply(host, centerOf(rowTarget(host, key)));
                assert.strictEqual(host.sandbox.beState.viewMode, "zoom");
                const overlaps = textOverlaps(host, IGNORE_BADGE_DIGITS);
                assert.deepStrictEqual(overlaps, [], language + " mode " + mode + " / " + key + ":\n" + overlaps.join("\n"));
                host.clickAt(2, 2);
                assert.strictEqual(host.sandbox.beState.viewMode, "global");
            }
        }
    }
});

console.log("\n" + passed + " tests passed.");

module.exports = {
    createHost: createHost,
    targetsOfKind: targetsOfKind,
    rowTarget: rowTarget,
    badgeTarget: badgeTarget,
    centerOf: centerOf,
    textOverlaps: textOverlaps
};
