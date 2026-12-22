"use strict";

const assert = require("assert");
const path = require("path");
const core = require(path.join(__dirname, "..", "src", "BoardEdgeCore.js"));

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

function almost(actual, expected, tolerance) {
    tolerance = tolerance === undefined ? 1e-7 : tolerance;
    assert.ok(Math.abs(actual - expected) <= tolerance,
        "expected " + expected + ", got " + actual);
}

function holesOn(plan, edge) {
    return plan.holes.filter(function (hole) { return hole.edge === edge; });
}

// Full four-side fixture with the old centred 5 mm rails, used by the
// geometry/validation tests that exercise all 8 marks.
const FULL_BASE = Object.assign({}, core.defaultOptions(), {
    edgeMode: "all",
    tbRailWidth: 5, lrRailWidth: 5,
    topLeftInset: 8, topRightInset: 8, bottomLeftInset: 8, bottomRightInset: 8,
    leftTopInset: 8, leftBottomInset: 8, rightTopInset: 8, rightBottomInset: 8,
    topLeftYInset: 2.5, topRightYInset: 2.5,
    bottomLeftYInset: 2.5, bottomRightYInset: 2.5,
    leftTopXInset: 2.5, leftBottomXInset: 2.5,
    rightTopXInset: 2.5, rightBottomXInset: 2.5
});
function withAll(extra) {
    return Object.assign({}, FULL_BASE, extra || {});
}

console.log("BoardEdgeCore tests (process-rail tooling-hole model)");

test("first-use defaults: 上下模式, 6 mm rails and the supplied inset values (4 marks)", function () {
    const plan = core.buildPlan(core.defaultOptions());
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    assert.deepStrictEqual(core.defaultOptions(), {
        boardLength: 110, boardWidth: 60, cornerRadius: 2,
        tbRailWidth: 6, lrRailWidth: 6, edgeMode: "horizontal",
        holeDiameter: 2,
        topLeftInset: 5, topRightInset: 5, bottomLeftInset: 15, bottomRightInset: 5,
        leftTopInset: 5, leftBottomInset: 5, rightTopInset: 5, rightBottomInset: 15,
        topLeftYInset: 3.5, topRightYInset: 3.5,
        bottomLeftYInset: 3.5, bottomRightYInset: 3.5,
        leftTopXInset: 3.5, leftBottomXInset: 3.5,
        rightTopXInset: 3.5, rightBottomXInset: 3.5
    });
    assert.strictEqual(core.INSET_KEYS.length, 16);
    assert.strictEqual(plan.options.edgeMode, "horizontal");
    assert.strictEqual(plan.holes.length, 4);
    assert.deepStrictEqual(plan.stats.perEdge, { top: 2, right: 0, bottom: 2, left: 0 });
    // 上下模式: outer 110 x (60 + 2*6) = 110 x 72; the hidden 6 mm lr rail is ignored.
    almost(plan.outerWidth, 110);
    almost(plan.outerHeight, 72);
    almost(plan.layout.outerWidth, 110);
    almost(plan.layout.outerHeight, 72);
    almost(plan.layout.innerLeft, 0);
    almost(plan.layout.innerRight, 110);
    almost(plan.layout.innerBottom, 6);
    almost(plan.layout.innerTop, 66);
    almost(plan.layout.innerWidth, 110);
    almost(plan.layout.innerHeight, 60);
    // Supplied asymmetric defaults: top 5/3.5, bottom-left 15/3.5, bottom-right 5/3.5.
    almost(holesOn(plan, "top")[0].x, 5); almost(holesOn(plan, "top")[0].y, 68.5);
    almost(holesOn(plan, "top")[1].x, 105); almost(holesOn(plan, "top")[1].y, 68.5);
    almost(holesOn(plan, "bottom")[0].x, 15); almost(holesOn(plan, "bottom")[0].y, 3.5);
    almost(holesOn(plan, "bottom")[1].x, 105); almost(holesOn(plan, "bottom")[1].y, 3.5);
    almost(plan.edges.top.length, 110);
    assert.strictEqual(plan.warnings.length, 0);
});

test("each active rail gets exactly two round holes, centred in the rail, one per end", function () {
    const plan = core.buildPlan(FULL_BASE);
    const top = holesOn(plan, "top");
    assert.strictEqual(top.length, 2);
    almost(top[0].x, 8);
    almost(top[0].y, 67.5);
    almost(top[1].x, 112);
    almost(top[1].y, 67.5);
    const right = holesOn(plan, "right");
    almost(right[0].x, 117.5);
    almost(right[0].y, 62);
    almost(right[1].x, 117.5);
    almost(right[1].y, 8);
    const bottom = holesOn(plan, "bottom");
    almost(bottom[0].x, 8);
    almost(bottom[0].y, 2.5);
    almost(bottom[1].x, 112);
    almost(bottom[1].y, 2.5);
    const left = holesOn(plan, "left");
    almost(left[0].x, 2.5);
    almost(left[0].y, 62);
    almost(left[1].x, 2.5);
    almost(left[1].y, 8);
});

test("tooling hole names are stable and ordered top, right, bottom, left", function () {
    const plan = core.buildPlan(FULL_BASE);
    assert.strictEqual(plan.holes[0].name, "BE_TOOL_001");
    assert.strictEqual(plan.holes[0].edge, "top");
    assert.strictEqual(plan.holes[0].endName, "start");
    assert.strictEqual(plan.holes[1].name, "BE_TOOL_002");
    assert.strictEqual(plan.holes[1].endName, "end");
    assert.strictEqual(plan.holes[2].edge, "right");
    assert.strictEqual(plan.holes[4].edge, "bottom");
    assert.strictEqual(plan.holes[6].edge, "left");
    assert.strictEqual(plan.holes[7].name, "BE_TOOL_008");
});

test("guide lines describe active rail boundaries only", function () {
    const plan = core.buildPlan(FULL_BASE);
    assert.deepStrictEqual(plan.breakLines, [
        { edge: "top", x1: 0, y1: 65, x2: 120, y2: 65 },
        { edge: "right", x1: 115, y1: 0, x2: 115, y2: 70 },
        { edge: "bottom", x1: 0, y1: 5, x2: 120, y2: 5 },
        { edge: "left", x1: 5, y1: 0, x2: 5, y2: 70 }
    ]);
    const horizontalOnly = core.buildPlan({ edgeMode: "horizontal" });
    assert.deepStrictEqual(horizontalOnly.breakLines, [
        { edge: "top", x1: 0, y1: 66, x2: 110, y2: 66 },
        { edge: "bottom", x1: 0, y1: 6, x2: 110, y2: 6 }
    ]);
});

test("上下模式 (edgeMode horizontal) enables exactly top + bottom rails (4 marks)", function () {
    const plan = core.buildPlan({ edgeMode: "horizontal" });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    assert.strictEqual(plan.options.edgeMode, "horizontal");
    assert.strictEqual(plan.holes.length, 4);
    assert.deepStrictEqual(plan.stats.perEdge, { top: 2, right: 0, bottom: 2, left: 0 });
    assert.strictEqual(plan.edges.top.enabled, true);
    assert.strictEqual(plan.edges.bottom.enabled, true);
    assert.strictEqual(plan.edges.left.enabled, false);
    assert.strictEqual(plan.edges.right.enabled, false);
    assert.strictEqual(plan.breakLines.length, 2);
    almost(plan.layout.innerLeft, 0);
    almost(plan.layout.innerRight, 110);
    almost(plan.layout.innerTop, 66);
    almost(plan.layout.innerBottom, 6);
    // No left/right rails in this mode, so outer width = inner length (110);
    // outer height = inner width (60) + two 6 mm rails = 72.
    almost(plan.outerWidth, 110);
    almost(plan.outerHeight, 72);
    almost(holesOn(plan, "top")[0].y, 68.5);
    almost(holesOn(plan, "bottom")[0].y, 3.5);
});

test("左右模式 (edgeMode vertical) enables exactly left + right rails (4 marks)", function () {
    const plan = core.buildPlan({ edgeMode: "vertical" });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    assert.strictEqual(plan.options.edgeMode, "vertical");
    assert.strictEqual(plan.holes.length, 4);
    assert.deepStrictEqual(plan.stats.perEdge, { top: 0, right: 2, bottom: 0, left: 2 });
    assert.strictEqual(plan.edges.top.enabled, false);
    assert.strictEqual(plan.edges.bottom.enabled, false);
    assert.strictEqual(plan.edges.left.enabled, true);
    assert.strictEqual(plan.edges.right.enabled, true);
    assert.deepStrictEqual(plan.breakLines, [
        { edge: "right", x1: 116, y1: 0, x2: 116, y2: 60 },
        { edge: "left", x1: 6, y1: 0, x2: 6, y2: 60 }
    ]);
    almost(plan.layout.innerLeft, 6);
    almost(plan.layout.innerRight, 116);
    almost(plan.layout.innerTop, 60);
    almost(plan.layout.innerBottom, 0);
    // Outer width = inner length (110) + two 6 mm rails = 122; outer height = inner width (60).
    almost(plan.outerWidth, 122);
    almost(plan.outerHeight, 60);
    almost(holesOn(plan, "right")[0].x, 118.5);
    almost(holesOn(plan, "left")[0].x, 3.5);
});

test("edgeMode 'all' enables all four rails (8 holes total)", function () {
    const plan = core.buildPlan({ edgeMode: "all" });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    assert.strictEqual(plan.holes.length, 8);
    assert.deepStrictEqual(plan.stats.perEdge, { top: 2, right: 2, bottom: 2, left: 2 });
    assert.strictEqual(plan.breakLines.length, 4);
});

test("rail widths change the rail strips and outer frame; explicit insets stay fixed", function () {
    const plan = core.buildPlan(withAll({ tbRailWidth: 8, lrRailWidth: 4 }));
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    assert.deepStrictEqual(plan.layout.innerLeft, 4);
    assert.deepStrictEqual(plan.layout.innerRight, 114);
    assert.deepStrictEqual(plan.layout.innerBottom, 8);
    assert.deepStrictEqual(plan.layout.innerTop, 68);
    almost(plan.outerWidth, 118);
    almost(plan.outerHeight, 76);
    almost(holesOn(plan, "top")[0].y, 73.5);   // 76 - fixed 2.5 inset
    almost(holesOn(plan, "right")[0].x, 115.5); // 118 - fixed 2.5 inset
    assert.strictEqual(plan.holes.length, 8);
});

test("all eight hole-to-board-edge insets are independently adjustable", function () {
    const plan = core.buildPlan(withAll({
        topLeftInset: 7, topRightInset: 9,
        bottomLeftInset: 10, bottomRightInset: 6,
        leftTopInset: 9, leftBottomInset: 7,
        rightTopInset: 6, rightBottomInset: 10
    }));
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    // top: x = left inset, W - right inset
    almost(holesOn(plan, "top")[0].x, 7);
    almost(holesOn(plan, "top")[1].x, 111);
    // bottom: its own left/right insets, different from top
    almost(holesOn(plan, "bottom")[0].x, 10);
    almost(holesOn(plan, "bottom")[1].x, 114);
    // right: y = H - top inset, bottom inset
    almost(holesOn(plan, "right")[0].y, 64);
    almost(holesOn(plan, "right")[1].y, 10);
    // left: its own top/bottom insets
    almost(holesOn(plan, "left")[0].y, 61);
    almost(holesOn(plan, "left")[1].y, 7);
});

test("every mark has independent X and Y insets (16 values, 8 distinct positions)", function () {
    const plan = core.buildPlan(withAll({
        topLeftInset: 7, topLeftYInset: 2.4,
        topRightInset: 9, topRightYInset: 2.6,
        bottomLeftInset: 10, bottomLeftYInset: 2.2,
        bottomRightInset: 6, bottomRightYInset: 2.8,
        leftTopXInset: 2.3, leftTopInset: 9,
        leftBottomXInset: 1.8, leftBottomInset: 7,
        rightTopXInset: 2.2, rightTopInset: 6,
        rightBottomXInset: 2.7, rightBottomInset: 10
    }));
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    assert.ok(plan.warnings.every(function (w) { return w.indexOf("process rail") === -1; }),
        plan.warnings.join("\n"));
    // top rail: X from left/right edge, Y from top edge
    almost(plan.holes[0].x, 7); almost(plan.holes[0].y, 67.6);
    almost(plan.holes[1].x, 111); almost(plan.holes[1].y, 67.4);
    // right rail: X from right edge, Y from top/bottom edge
    almost(plan.holes[2].x, 117.8); almost(plan.holes[2].y, 64);
    almost(plan.holes[3].x, 117.3); almost(plan.holes[3].y, 10);
    // bottom rail: X from left/right edge, Y from bottom edge
    almost(plan.holes[4].x, 10); almost(plan.holes[4].y, 2.2);
    almost(plan.holes[5].x, 114); almost(plan.holes[5].y, 2.8);
    // left rail: X from left edge, Y from top/bottom edge
    almost(plan.holes[6].x, 2.3); almost(plan.holes[6].y, 61);
    almost(plan.holes[7].x, 1.8); almost(plan.holes[7].y, 7);

    assert.deepStrictEqual(plan.holes.map(function (h) {
        return [h.xInsetKey, h.yInsetKey, h.xFromLeft, h.yFromTop];
    }), [
        ["topLeftInset", "topLeftYInset", true, true],
        ["topRightInset", "topRightYInset", false, true],
        ["rightTopXInset", "rightTopInset", false, true],
        ["rightBottomXInset", "rightBottomInset", false, false],
        ["bottomLeftInset", "bottomLeftYInset", true, false],
        ["bottomRightInset", "bottomRightYInset", false, false],
        ["leftTopXInset", "leftTopInset", true, true],
        ["leftBottomXInset", "leftBottomInset", true, false]
    ]);
});

test("omitted insets use the fixed screenshot defaults (3.5), not a rail-centre calculation", function () {
    const defaults = core.buildPlan({});
    assert.strictEqual(defaults.ok, true, defaults.errors.join("\n"));
    almost(defaults.options.topLeftYInset, 3.5);
    almost(defaults.options.leftTopXInset, 3.5);
    almost(defaults.options.bottomLeftInset, 15);
    almost(defaults.options.bottomRightYInset, 3.5);
    almost(defaults.options.rightBottomInset, 15);

    // Changing the rail width no longer auto-recentres the cross-rail insets.
    const wider = core.buildPlan({ tbRailWidth: 8, lrRailWidth: 4 });
    assert.strictEqual(wider.ok, true, wider.errors.join("\n"));
    almost(wider.options.topLeftYInset, 3.5);
    almost(wider.options.topLeftInset, 5);
    almost(wider.outerWidth, 110);           // 上下模式: no left/right rails
    almost(wider.outerHeight, 76);           // 60 + 2*8
    almost(holesOn(wider, "top")[0].y, 72.5); // 76 - 3.5

    const custom = core.buildPlan({ topLeftYInset: 1.5, topRightInset: 7 });
    assert.strictEqual(custom.ok, true, custom.errors.join("\n"));
    almost(holesOn(custom, "top")[0].x, 5);
    almost(holesOn(custom, "top")[0].y, 70.5); // 72 - 1.5
    almost(holesOn(custom, "top")[1].x, 103);
    almost(holesOn(custom, "top")[1].y, 68.5); // default 3.5
});

test("a mark can be placed off its own rail in X/Y (warning, still generated)", function () {
    const plan = core.buildPlan({ topLeftYInset: 10 });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    almost(plan.holes[0].x, 5);
    almost(plan.holes[0].y, 62);
    assert.ok(plan.warnings.some(function (w) {
        return w.indexOf("BE_TOOL_001") !== -1 && w.indexOf("not fully inside its Top process rail") !== -1;
    }), plan.warnings.join("\n"));
});

test("hole diameter is independent of rail width and valid sizes are accepted", function () {
    const plan = core.buildPlan(withAll({ holeDiameter: 3.2 }));
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    assert.strictEqual(plan.holes.length, 8);
    almost(plan.options.holeDiameter, 3.2);
    assert.strictEqual(plan.warnings.length, 0);
});

test("hole larger than its rail is rejected at the rail-size boundary", function () {
    let plan = core.buildPlan({ holeDiameter: 5.01, tbRailWidth: 5, lrRailWidth: 5 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("must not exceed") !== -1; }));
    assert.strictEqual(plan.holes.length, 0);

    plan = core.buildPlan({ holeDiameter: 5, tbRailWidth: 5, lrRailWidth: 5 });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    // Exactly touching the rail edges is valid but worth a manufacturing warning.
    assert.ok(plan.warnings.some(function (w) { return w.indexOf("rail material") !== -1; }));
});

test("too-small rail wall around a tooling hole produces a warning, not an error", function () {
    const plan = core.buildPlan({ holeDiameter: 4.7, tbRailWidth: 5, lrRailWidth: 5 });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    assert.ok(plan.warnings.some(function (w) { return w.indexOf("0.300") !== -1; }));
});

test("insets that collide the two marks on a rail are rejected", function () {
    let plan = core.buildPlan(withAll({ topLeftInset: 59.5, topRightInset: 59.5 }));
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("overlap") !== -1; }));
    assert.strictEqual(plan.holes.length, 8);

    plan = core.buildPlan(withAll({ topLeftInset: 60, topRightInset: 60 }));
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("overlap") !== -1; }));

    // In 上下模式 outer width = inner length (120); 120 - 59 - 59 = 2 mm
    // centre distance: equal to a 2 mm outer diameter is tangent and passes.
    plan = core.buildPlan({ boardLength: 120, topLeftInset: 59, topRightInset: 59, edgeMode: "horizontal" });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    almost(plan.holes[0].x, 59);
    almost(plan.holes[1].x, 61);

    // The same close X insets no longer collide when the Y insets separate
    // the two marks (free X/Y placement).
    plan = core.buildPlan(withAll({ topLeftInset: 59.5, topRightInset: 59.5, topRightYInset: 20 }));
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    almost(plan.holes[0].x, 59.5);
    almost(plan.holes[1].x, 60.5);
    almost(plan.holes[0].y, 67.5);
    almost(plan.holes[1].y, 50);
});

test("insets that bring two marks too close are rejected by distance, including larger marks", function () {
    const plan = core.buildPlan(withAll({ topLeftInset: 59.2, topRightInset: 59.2,
        holeDiameter: 2.5 }));
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("overlap") !== -1; }));
});

test("holes that would cross the rounded outer corner are rejected geometrically", function () {
    const plan = core.buildPlan({
        boardLength: 80, boardWidth: 60, cornerRadius: 5,
        tbRailWidth: 5, lrRailWidth: 5, edgeMode: "horizontal",
        holeDiameter: 4,
        topLeftInset: 2, topRightInset: 2, bottomLeftInset: 2, bottomRightInset: 2
    });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("would not fit") !== -1; }));
});

test("holes on adjacent rails that overlap each other are rejected", function () {
    const plan = core.buildPlan({
        boardLength: 30, boardWidth: 30, cornerRadius: 0,
        tbRailWidth: 8, lrRailWidth: 8, edgeMode: "all",
        holeDiameter: 4,
        topLeftInset: 4, topRightInset: 4, bottomLeftInset: 4, bottomRightInset: 4,
        leftTopInset: 4, leftBottomInset: 4, rightTopInset: 4, rightBottomInset: 4,
        topLeftYInset: 4, topRightYInset: 4, bottomLeftYInset: 4, bottomRightYInset: 4,
        leftTopXInset: 4, leftBottomXInset: 4, rightTopXInset: 4, rightBottomXInset: 4
    });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("overlap") !== -1; }));
});

test("invalid dimensions, radii, widths, spacings and numbers are rejected", function () {
    let plan = core.buildPlan({ boardLength: 0 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("greater than zero") !== -1; }));

    plan = core.buildPlan({ cornerRadius: -1 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("cannot be negative") !== -1; }));

    // 上下模式 outer frame here is 40 x (30 + 2*6) = 40 x 42, max radius 21
    plan = core.buildPlan({ boardLength: 40, boardWidth: 30, cornerRadius: 22 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("smaller outer dimension") !== -1; }));

    plan = core.buildPlan({ holeDiameter: 0 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("Hole diameter must be greater than zero") !== -1; }));

    plan = core.buildPlan({ tbRailWidth: 0 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("rail width must be greater") !== -1; }));

    // Wide rails simply grow the outer frame (inner size stays 110 x 60).
    plan = core.buildPlan({ tbRailWidth: 50 });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    almost(plan.outerWidth, 110);
    almost(plan.outerHeight, 160);

    plan = core.buildPlan({ topLeftInset: 0 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("inset must be greater") !== -1; }));

    plan = core.buildPlan({ edgeMode: "all", leftTopInset: -1 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("cannot be negative") !== -1; }));

    plan = core.buildPlan({ topLeftYInset: 0 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) {
        return e.indexOf("Top rail left-hole top inset must be greater than zero") !== -1;
    }));

    plan = core.buildPlan({ edgeMode: "all", leftTopXInset: -1 });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) {
        return e.indexOf("Left rail top-hole left inset cannot be negative") !== -1;
    }));

    // Inactive mode groups keep their hidden values: a zero perpendicular
    // inset on the disabled top/bottom rail does not block 左右模式 (vertical).
    plan = core.buildPlan({ edgeMode: "vertical", topLeftYInset: 0 });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    plan = core.buildPlan({ edgeMode: "vertical", topLeftYInset: -1 });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));

    plan = core.buildPlan({ holeDiameter: "abc" });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("Hole diameter must be a number") !== -1; }));

    plan = core.buildPlan({ topRightInset: "" });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("Top rail right-hole inset must be a number") !== -1; }));
});

test("invalid mode is rejected", function () {
    const plan = core.buildPlan({ edgeMode: "diagonal" });
    assert.strictEqual(plan.ok, false);
    assert.ok(plan.errors.some(function (e) { return e.indexOf("Edge mode is not valid") !== -1; }));
});

test("outer outline uses true rounded corners; maximum radius removes zero-length sides", function () {
    const square = core.buildOutline(120, 70, 0);
    assert.strictEqual(square.length, 4);
    assert.ok(square.every(function (s) { return s.kind === "line"; }));
    assert.deepStrictEqual(square[1], { kind: "line", x: 120, y: 0 });

    const rounded = core.buildOutline(120, 70, 5);
    assert.strictEqual(rounded.length, 8);
    almost(rounded[0].x, 5);
    almost(rounded[0].y, 0);
    assert.deepStrictEqual(rounded[1],
        { kind: "arc", cx: 115, cy: 5, r: 5, a1: 270, a2: 360 });
    assert.strictEqual(rounded[3].a1, 0);
    assert.strictEqual(rounded[3].a2, 90);
    assert.strictEqual(rounded[5].a1, 90);
    assert.strictEqual(rounded[5].a2, 180);
    assert.strictEqual(rounded[7].a1, 180);
    assert.strictEqual(rounded[7].a2, 270);
    assert.strictEqual(core.buildOutline(70, 70, 35).length, 4);
    assert.strictEqual(core.buildOutline(120, 70, 500).length, 6);
});

test("inner rail boundaries extend through corner zones to the outer outline", function () {
    const plan = core.buildPlan({
        boardLength: 120, boardWidth: 70, cornerRadius: 20,
        tbRailWidth: 8, lrRailWidth: 8, edgeMode: "horizontal",
        holeDiameter: 2,
        topLeftInset: 20, topRightInset: 20, bottomLeftInset: 20, bottomRightInset: 20
    });
    assert.strictEqual(plan.ok, true, plan.errors.join("\n"));
    // Inner board 120 x 70 with only top/bottom rails -> outer 120 x 86.
    // Top boundary y = 8 + 70 = 78 (in the top arc zone). Circle R=20, centre (60,43):
    // dx = sqrt(20^2 - (78-66)^2) = 16, so the full chord is x = 4 .. 116.
    assert.deepStrictEqual(plan.breakLines, [
        { edge: "top", x1: 4, y1: 78, x2: 116, y2: 78 },
        { edge: "bottom", x1: 4, y1: 8, x2: 116, y2: 8 }
    ]);
    almost(plan.edges.top.length, 112);
    almost(plan.edges.bottom.length, 112);

    // A single top rail with R=5, width=5 is valid now that the boundary is
    // trimmed to the outer outline instead of stopping at the inner rectangle.
    const square = core.buildPlan({
        boardLength: 120, boardWidth: 70, cornerRadius: 5,
        tbRailWidth: 5, lrRailWidth: 5, edgeMode: "horizontal",
        holeDiameter: 2,
        topLeftInset: 8, topRightInset: 8, bottomLeftInset: 8, bottomRightInset: 8
    });
    assert.strictEqual(square.ok, true, square.errors.join("\n"));
    assert.deepStrictEqual(square.breakLines, [
        { edge: "top", x1: 0, y1: 75, x2: 120, y2: 75 },
        { edge: "bottom", x1: 0, y1: 5, x2: 120, y2: 5 }
    ]);

    // Very wide rails still produce a valid outer frame because the inner
    // board size does not shrink; the outer height grows to 70 + 2*80 = 230.
    const tall = core.buildPlan({
        boardLength: 120, boardWidth: 70, cornerRadius: 2,
        tbRailWidth: 80, lrRailWidth: 5, edgeMode: "horizontal",
        holeDiameter: 2,
        topLeftInset: 8, topRightInset: 8, bottomLeftInset: 8, bottomRightInset: 8
    });
    assert.strictEqual(tall.ok, true, tall.errors.join("\n"));
    almost(tall.outerHeight, 230);
    assert.deepStrictEqual(tall.breakLines, [
        { edge: "top", x1: 0, y1: 150, x2: 120, y2: 150 },
        { edge: "bottom", x1: 0, y1: 80, x2: 120, y2: 80 }
    ]);
});

test("normalization accepts numeric strings and independent defaults", function () {
    const raw = {
        boardLength: "100", boardWidth: "60", cornerRadius: "3.5",
        tbRailWidth: "6", lrRailWidth: "4", holeDiameter: "2.2",
        topLeftInset: "9", topRightInset: "10", bottomLeftInset: "11", bottomRightInset: "12",
        leftTopInset: "7", leftBottomInset: "6", rightTopInset: "5", rightBottomInset: "4"
    };
    const n = core.normalizeOptions(raw);
    assert.deepStrictEqual(n.errors, []);
    assert.strictEqual(n.options.boardLength, 100);
    assert.strictEqual(n.options.cornerRadius, 3.5);
    assert.strictEqual(n.options.holeDiameter, 2.2);
    assert.strictEqual(n.options.topLeftInset, 9);
    assert.strictEqual(n.options.rightBottomInset, 4);
    // Perpendicular insets omitted: fixed screenshot defaults (3.5), not rail-derived.
    assert.strictEqual(n.options.topLeftYInset, 3.5);
    assert.strictEqual(n.options.rightBottomXInset, 3.5);
    assert.strictEqual(n.options.leftTopXInset, 3.5);
    const a = core.defaultOptions();
    const b = core.defaultOptions();
    a.boardLength = 1;
    assert.strictEqual(b.boardLength, 110);
});

test("boardLength / boardWidth are inner sizes: outer frame grows by the active rails only", function () {
    const all = core.buildPlan({ boardLength: 100, boardWidth: 60, tbRailWidth: 6, lrRailWidth: 4, edgeMode: "all" });
    assert.strictEqual(all.ok, true, all.errors.join("\n"));
    almost(all.outerWidth, 108);
    almost(all.outerHeight, 72);
    almost(all.layout.innerLeft, 4);
    almost(all.layout.innerRight, 104);
    almost(all.layout.innerBottom, 6);
    almost(all.layout.innerTop, 66);
    almost(all.layout.innerWidth, 100);
    almost(all.layout.innerHeight, 60);
    // Insets stay at their fixed 3.5 defaults even though the rail width changed.
    almost(holesOn(all, "top")[0].y, 72 - 3.5);
    almost(holesOn(all, "left")[0].x, 3.5);

    const tb = core.buildPlan({ boardLength: 100, boardWidth: 60, tbRailWidth: 6, edgeMode: "horizontal" });
    assert.strictEqual(tb.ok, true, tb.errors.join("\n"));
    almost(tb.outerWidth, 100);     // no left/right rails: length stays the inner length
    almost(tb.outerHeight, 72);     // inner width 60 + top/bottom 6 each
    almost(tb.layout.innerRight, 100);
    almost(tb.layout.innerTop, 66);
    almost(tb.layout.innerBottom, 6);

    const lr = core.buildPlan({ boardLength: 100, boardWidth: 60, lrRailWidth: 4, edgeMode: "vertical" });
    assert.strictEqual(lr.ok, true, lr.errors.join("\n"));
    almost(lr.outerWidth, 108);     // inner length 100 + left/right 4 each
    almost(lr.outerHeight, 60);     // no top/bottom rails: width stays the inner width
    almost(lr.layout.innerLeft, 4);
    almost(lr.layout.innerRight, 104);
    almost(lr.layout.innerTop, 60);
    almost(lr.layout.innerBottom, 0);
});

test("mode enum order matches the UI: 上下模式=horizontal(top/bottom), 左右模式=vertical(left/right)", function () {
    assert.deepStrictEqual(core.EDGE_MODES, ["horizontal", "vertical", "all"]);
    assert.deepStrictEqual(core.modeFlags({ edgeMode: "horizontal" }),
        { topOn: true, bottomOn: true, leftOn: false, rightOn: false, tbOn: true, lrOn: false });
    assert.deepStrictEqual(core.modeFlags({ edgeMode: "vertical" }),
        { topOn: false, bottomOn: false, leftOn: true, rightOn: true, tbOn: false, lrOn: true });
    assert.deepStrictEqual(core.modeFlags({ edgeMode: "all" }),
        { topOn: true, bottomOn: true, leftOn: true, rightOn: true, tbOn: true, lrOn: true });
});

test("rounded rectangle clearance handles square corners and arcs", function () {
    almost(core.roundedRectClearance(5, 5, 10, 10, 0), 5, 1e-6);
    almost(core.roundedRectClearance(1, 1, 10, 10, 2), 2 - Math.sqrt(2), 1e-6);
    almost(core.roundedRectClearance(2, 2, 10, 10, 2), 2, 1e-6);
    assert.ok(core.circleFitsRoundedRect(5, 5, 4, 10, 10, 2));
    assert.ok(!core.circleFitsRoundedRect(1, 1, 1, 10, 10, 2));
    assert.ok(!core.insideRoundedRect(-0.1, 5, 10, 10, 2));
});

test("millimetre/internal-unit conversion round-trips", function () {
    almost(core.coordToMm(core.mmToCoord(1.27)), 1.27, 1e-6);
    almost(core.mmToCoord(1.0), 393701, 0.001);
    almost(core.mmToCoord(25.4), 10000000, 0.001);
});

console.log("\n" + passed + " tests passed.");
