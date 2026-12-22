/*
 * BoardEdgeCore.js
 * Pure geometry and validation for the AD Board Edge Generator.
 *
 * The generator adds breakaway process rails to an existing PCB/panel:
 *   - a rounded-rectangle outer outline = inner board size (boardLength x
 *     boardWidth) plus the selected rails on each side, with cornerRadius,
 *   - one rail of configurable width along each selected side,
 *   - two circular machine-positioning marks per active rail (one near each end):
 *     a round Top Layer copper dot, a larger Top Solder opening and a
 *     Top Overlay silkscreen ring (the reference "0" pad style, no drill),
 *   - rail-boundary geometry for documentation on Mechanical 1 and Keep-Out.
 *
 * No Altium dependencies: this module is shared by the Altium script,
 * offline preview page and Node.js tests.
 *
 * Units: millimetres. Coordinates: X right, Y up, origin at the outer
 * frame's bottom-left corner.
 */
var BoardEdgeCore = (function () {
    var U_PER_MM = 10000 / 0.0254;
    var EDGE_ORDER = ["top", "right", "bottom", "left"];
    /*
     * User-facing modes are named by the SIDES that carry the rails:
     *   horizontal = up/down mode: top + bottom rails, holes arranged left/right;
     *   vertical   = left/right mode: left + right rails, holes arranged up/down;
     *   all        = all four sides mode: all four rails.
     * EDGE_MODES order is also the dialog combo order: up/down, left/right, all.
     */
    var EDGE_MODES = ["horizontal", "vertical", "all"];
    var EDGE_TITLES = { top: "Top", right: "Right", bottom: "Bottom", left: "Left" };
    /*
     * A positioning mark now has TWO independent insets:
     *   X inset = hole centre to the nearest LEFT / RIGHT outer edge,
     *   Y inset = hole centre to the nearest TOP / BOTTOM outer edge.
     * The historical keys double as the "along-rail" inset (X for the
     * top/bottom rails, Y for the left/right rails); the perpendicular keys
     * (*YInset / *XInset) are new in v1.4 so every mark is freely placeable
     * in both X and Y.
     */
    var INSET_KEYS = [
        "topLeftInset", "topLeftYInset",
        "topRightInset", "topRightYInset",
        "bottomLeftInset", "bottomLeftYInset",
        "bottomRightInset", "bottomRightYInset",
        "leftTopInset", "leftTopXInset",
        "leftBottomInset", "leftBottomXInset",
        "rightTopInset", "rightTopXInset",
        "rightBottomInset", "rightBottomXInset"
    ];
    var INSET_LABELS = {
        "topLeftInset": "Top rail left-hole inset",
        "topLeftYInset": "Top rail left-hole top inset",
        "topRightInset": "Top rail right-hole inset",
        "topRightYInset": "Top rail right-hole top inset",
        "bottomLeftInset": "Bottom rail left-hole inset",
        "bottomLeftYInset": "Bottom rail left-hole bottom inset",
        "bottomRightInset": "Bottom rail right-hole inset",
        "bottomRightYInset": "Bottom rail right-hole bottom inset",
        "leftTopInset": "Left rail top-hole inset",
        "leftTopXInset": "Left rail top-hole left inset",
        "leftBottomInset": "Left rail bottom-hole inset",
        "leftBottomXInset": "Left rail bottom-hole left inset",
        "rightTopInset": "Right rail top-hole inset",
        "rightTopXInset": "Right rail top-hole right inset",
        "rightBottomInset": "Right rail bottom-hole inset",
        "rightBottomXInset": "Right rail bottom-hole right inset"
    };
    /*
     * The eight positioning marks in stable generation order (top, right,
     * bottom, left; start/end = reading order). xKey is always measured from
     * the left/right side named by xFromLeft; yKey is always measured from
     * the top/bottom side named by yFromTop.
     */
    var HOLE_SLOTS = [
        { key: "topLeft", edge: "top", endName: "start",
            xKey: "topLeftInset", yKey: "topLeftYInset", xFromLeft: true, yFromTop: true },
        { key: "topRight", edge: "top", endName: "end",
            xKey: "topRightInset", yKey: "topRightYInset", xFromLeft: false, yFromTop: true },
        { key: "rightTop", edge: "right", endName: "start",
            xKey: "rightTopXInset", yKey: "rightTopInset", xFromLeft: false, yFromTop: true },
        { key: "rightBottom", edge: "right", endName: "end",
            xKey: "rightBottomXInset", yKey: "rightBottomInset", xFromLeft: false, yFromTop: false },
        { key: "bottomLeft", edge: "bottom", endName: "start",
            xKey: "bottomLeftInset", yKey: "bottomLeftYInset", xFromLeft: true, yFromTop: false },
        { key: "bottomRight", edge: "bottom", endName: "end",
            xKey: "bottomRightInset", yKey: "bottomRightYInset", xFromLeft: false, yFromTop: false },
        { key: "leftTop", edge: "left", endName: "start",
            xKey: "leftTopXInset", yKey: "leftTopInset", xFromLeft: true, yFromTop: true },
        { key: "leftBottom", edge: "left", endName: "end",
            xKey: "leftBottomXInset", yKey: "leftBottomInset", xFromLeft: true, yFromTop: false }
    ];
    /*
     * boardLength / boardWidth are the INNER board clear sizes between the
     * rails (inner board length / inner board width). The rounded outer frame is the inner size
     * plus the rails that are enabled on each side. Defaults 110 x 60 keep the
     * old default outer footprint 120 x 70 with 5 mm rails.
     */
    var DEFAULT_OPTIONS = {
        boardLength: 110.0,
        boardWidth: 60.0,
        cornerRadius: 2.0,
        tbRailWidth: 5.0,
        lrRailWidth: 5.0,
        edgeMode: "all",
        holeDiameter: 2.0,
        topLeftInset: 8.0, topRightInset: 8.0,
        bottomLeftInset: 8.0, bottomRightInset: 8.0,
        leftTopInset: 8.0, leftBottomInset: 8.0,
        rightTopInset: 8.0, rightBottomInset: 8.0,
        topLeftYInset: 2.5, topRightYInset: 2.5,
        bottomLeftYInset: 2.5, bottomRightYInset: 2.5,
        leftTopXInset: 2.5, leftBottomXInset: 2.5,
        rightTopXInset: 2.5, rightBottomXInset: 2.5
    };
    /*
     * Reference style proportions measured from the supplied AD pad picture:
     *   overall outer silhouette = holeDiameter (the single UI diameter),
     *   purple solder-mask opening = 83.6% of it,
     *   red Top-Layer copper dot = 31.2% of it,
     *   yellow Top-Overlay ring line width = 2.8% of it.
     * All are concentric. The "holeDiameter" option therefore means the
     * overall outer diameter of the positioning mark, not a drilled hole.
     */
    var TOOL_STYLE = {
        copperRatio: 0.312,
        maskRatio: 0.836,
        ringWidthRatio: 0.028
    };
    var EPS = 1e-9;

    function defaultOptions() {
        var defaults = {
            boardLength: DEFAULT_OPTIONS.boardLength,
            boardWidth: DEFAULT_OPTIONS.boardWidth,
            cornerRadius: DEFAULT_OPTIONS.cornerRadius,
            tbRailWidth: DEFAULT_OPTIONS.tbRailWidth,
            lrRailWidth: DEFAULT_OPTIONS.lrRailWidth,
            edgeMode: DEFAULT_OPTIONS.edgeMode,
            holeDiameter: DEFAULT_OPTIONS.holeDiameter
        };
        for (var i = 0; i < INSET_KEYS.length; i++) {
            defaults[INSET_KEYS[i]] = DEFAULT_OPTIONS[INSET_KEYS[i]];
        }
        return defaults;
    }

    function trimText(value) {
        return String(value).replace(/^\s+|\s+$/g, "");
    }

    function parseFinite(value) {
        if (typeof value === "number") {
            return isFinite(value) ? value : NaN;
        }
        var s = trimText(value);
        if (!/^[+-]?(\d+(\.\d*)?|\.\d+)$/.test(s)) {
            return NaN;
        }
        return parseFloat(s);
    }

    function contains(list, value) {
        for (var i = 0; i < list.length; i++) {
            if (list[i] === value) {
                return true;
            }
        }
        return false;
    }

    function mmToCoord(mm) {
        return Math.round(mm * U_PER_MM);
    }

    function coordToMm(coord) {
        return coord / U_PER_MM;
    }

    function zeroPad(number, width) {
        var text = String(number);
        while (text.length < width) {
            text = "0" + text;
        }
        return text;
    }

    function normalizeOptions(raw) {
        raw = raw || {};
        var d = defaultOptions();
        var errors = [];
        var out = defaultOptions();
        /*
         * When the perpendicular insets are not supplied, default them to the
         * centre line of their rail (half the applicable rail width). The
         * explicit perpendicular keys then override that centre line.
         */
        var tbWidthForDefault = parseFinite(raw.tbRailWidth);
        if (isNaN(tbWidthForDefault) || tbWidthForDefault <= 0) {
            tbWidthForDefault = d.tbRailWidth;
        }
        var lrWidthForDefault = parseFinite(raw.lrRailWidth);
        if (isNaN(lrWidthForDefault) || lrWidthForDefault <= 0) {
            lrWidthForDefault = d.lrRailWidth;
        }
        d.topLeftYInset = d.topRightYInset = tbWidthForDefault / 2;
        d.bottomLeftYInset = d.bottomRightYInset = tbWidthForDefault / 2;
        d.leftTopXInset = d.leftBottomXInset = lrWidthForDefault / 2;
        d.rightTopXInset = d.rightBottomXInset = lrWidthForDefault / 2;
        var numberFields = [
            ["boardLength", "Inner board length"],
            ["boardWidth", "Inner board width"],
            ["cornerRadius", "Corner radius"],
            ["tbRailWidth", "Top/Bottom rail width"],
            ["lrRailWidth", "Left/Right rail width"],
            ["holeDiameter", "Hole diameter"]
        ];
        for (var insetFieldIndex = 0; insetFieldIndex < INSET_KEYS.length; insetFieldIndex++) {
            var insetFieldKey = INSET_KEYS[insetFieldIndex];
            numberFields.push([insetFieldKey, INSET_LABELS[insetFieldKey]]);
        }
        for (var i = 0; i < numberFields.length; i++) {
            var key = numberFields[i][0];
            var label = numberFields[i][1];
            if (raw[key] === undefined || raw[key] === null) {
                out[key] = d[key];
                continue;
            }
            var value = parseFinite(raw[key]);
            if (isNaN(value)) {
                errors.push(label + " must be a number.");
                out[key] = d[key];
            } else {
                out[key] = value;
            }
        }
        out.edgeMode = raw.edgeMode === undefined ? d.edgeMode : String(raw.edgeMode);
        if (!contains(EDGE_MODES, out.edgeMode)) {
            errors.push("Edge mode is not valid.");
            out.edgeMode = d.edgeMode;
        }
        return { options: out, errors: errors };
    }

    function modeFlags(options) {
        // up/down mode (horizontal) = top + bottom rails.
        // left/right mode (vertical) = left + right rails.
        var tbOn = options.edgeMode === "horizontal" || options.edgeMode === "all";
        var lrOn = options.edgeMode === "vertical" || options.edgeMode === "all";
        return {
            topOn: tbOn, bottomOn: tbOn, leftOn: lrOn, rightOn: lrOn,
            tbOn: tbOn, lrOn: lrOn
        };
    }

    /*
     * Outer frame = inner board size (boardLength / boardWidth) plus the rails
     * enabled on each side. Works on normalized numeric options (the host
     * calls it with plan.options); non-numeric rail widths contribute 0.
     */
    function outerDimensions(options) {
        var flags = modeFlags(options);
        var tb = parseFinite(options.tbRailWidth);
        var lr = parseFinite(options.lrRailWidth);
        if (isNaN(tb) || tb < 0) { tb = 0; }
        if (isNaN(lr) || lr < 0) { lr = 0; }
        var railLeft = flags.leftOn ? lr : 0;
        var railRight = flags.rightOn ? lr : 0;
        var railBottom = flags.bottomOn ? tb : 0;
        var railTop = flags.topOn ? tb : 0;
        return {
            innerWidth: options.boardLength,
            innerHeight: options.boardWidth,
            railLeft: railLeft,
            railRight: railRight,
            railTop: railTop,
            railBottom: railBottom,
            outerWidth: options.boardLength + railLeft + railRight,
            outerHeight: options.boardWidth + railTop + railBottom
        };
    }

    /*
     * Native rounded-rectangle outline as a counter-clockwise sequence of
     * line and quarter-arc segments. Lines hold their start vertex. Arcs are
     * specified by centre, radius and mathematical start/end angles.
     */
    function buildOutline(width, height, radius) {
        var limit = Math.min(width, height) / 2;
        var r = radius;
        if (r < 0) { r = 0; }
        if (r > limit) { r = limit; }
        var segs = [];
        var straightW = width - 2 * r;
        var straightH = height - 2 * r;
        if (r <= EPS) {
            if (width <= EPS || height <= EPS) {
                return [];
            }
            segs.push({ kind: "line", x: 0, y: 0 });
            segs.push({ kind: "line", x: width, y: 0 });
            segs.push({ kind: "line", x: width, y: height });
            segs.push({ kind: "line", x: 0, y: height });
            return segs;
        }
        if (straightW > EPS) {
            segs.push({ kind: "line", x: r, y: 0 });
        }
        segs.push({ kind: "arc", cx: width - r, cy: r, r: r, a1: 270, a2: 360 });
        if (straightH > EPS) {
            segs.push({ kind: "line", x: width, y: r });
        }
        segs.push({ kind: "arc", cx: width - r, cy: height - r, r: r, a1: 0, a2: 90 });
        if (straightW > EPS) {
            segs.push({ kind: "line", x: width - r, y: height });
        }
        segs.push({ kind: "arc", cx: r, cy: height - r, r: r, a1: 90, a2: 180 });
        if (straightH > EPS) {
            segs.push({ kind: "line", x: 0, y: height - r });
        }
        segs.push({ kind: "arc", cx: r, cy: r, r: r, a1: 180, a2: 270 });
        return segs;
    }

    /* Signed clearance from a rounded-rectangle boundary (positive = inside). */
    function roundedRectClearance(x, y, width, height, radius) {
        var r = radius;
        var qx = Math.abs(x - width / 2) - (width / 2 - r);
        var qy = Math.abs(y - height / 2) - (height / 2 - r);
        var ox = Math.max(qx, 0);
        var oy = Math.max(qy, 0);
        var outside = Math.sqrt(ox * ox + oy * oy);
        var inside = Math.min(Math.max(qx, qy), 0);
        return r - (outside + inside);
    }

    function insideRoundedRect(x, y, width, height, radius, tolerance) {
        return roundedRectClearance(x, y, width, height, radius) >= -(tolerance || 0);
    }

    function circleFitsRoundedRect(x, y, r, width, height, radius, tolerance) {
        return roundedRectClearance(x, y, width, height, radius) + (tolerance || 0) >= r;
    }

    /*
     * Full chord inside the rounded outer outline at a constant Y (or X).
     * The inner rail boundary is extended along this chord until it meets the
     * outer outline, including through the rounded corner zones.
     */
    function horizontalSpanAtY(width, height, radius, y) {
        if (y < -EPS || y > height + EPS) {
            return null;
        }
        var r = Math.min(Math.max(radius, 0), Math.min(width, height) / 2);
        if (r <= EPS || (y >= r - EPS && y <= height - r + EPS)) {
            return [0, width];
        }
        var dy = y > height - r ? y - (height - r) : r - y;
        if (dy > r + EPS) {
            return null;
        }
        if (dy > r) { dy = r; }
        var dx = Math.sqrt(Math.max(0, r * r - dy * dy));
        return [r - dx, width - r + dx];
    }

    function verticalSpanAtX(width, height, radius, x) {
        if (x < -EPS || x > width + EPS) {
            return null;
        }
        var r = Math.min(Math.max(radius, 0), Math.min(width, height) / 2);
        if (r <= EPS || (x >= r - EPS && x <= width - r + EPS)) {
            return [0, height];
        }
        var dx = x < r ? r - x : x - (width - r);
        if (dx > r + EPS) {
            return null;
        }
        if (dx > r) { dx = r; }
        var dy = Math.sqrt(Math.max(0, r * r - dx * dx));
        return [r - dy, height - r + dy];
    }

    /*
     * Build the full validation/geometry plan for the live preview and writer.
     * Every active rail receives exactly two tooling holes, one near each end.
     */
    function buildPlan(rawOptions) {
        var normalized = normalizeOptions(rawOptions);
        var o = normalized.options;
        var errors = normalized.errors.slice(0);
        var warnings = [];
        var plan = {
            ok: false,
            errors: errors,
            warnings: warnings,
            options: o,
            outline: [],
            holes: [],
            breakLines: [],
            edges: {},
            layout: null,
            outerWidth: 0,
            outerHeight: 0,
            stats: { total: 0, perEdge: { top: 0, right: 0, bottom: 0, left: 0 } }
        };
        for (var q = 0; q < EDGE_ORDER.length; q++) {
            plan.edges[EDGE_ORDER[q]] = {
                side: EDGE_ORDER[q], enabled: false, length: 0, railWidth: 0,
                count: 0
            };
        }

        // width / height are the INNER board clear sizes (between the rails).
        var width = o.boardLength;
        var height = o.boardWidth;
        var radius = o.cornerRadius;
        var flags = modeFlags(o);
        var tbW = Math.max(0, o.tbRailWidth);
        var lrW = Math.max(0, o.lrRailWidth);
        var railLeft = flags.leftOn ? lrW : 0;
        var railRight = flags.rightOn ? lrW : 0;
        var railBottom = flags.bottomOn ? tbW : 0;
        var railTop = flags.topOn ? tbW : 0;
        var outerWidth = width + railLeft + railRight;
        var outerHeight = height + railTop + railBottom;
        var dimensionsOk = width > 0 && height > 0;
        if (!dimensionsOk) {
            errors.push("Inner board length and inner board width must both be greater than zero.");
        }
        var maxRadius = dimensionsOk ? Math.min(outerWidth, outerHeight) / 2 : 0;
        if (radius < 0) {
            errors.push("Corner radius cannot be negative.");
        } else if (dimensionsOk && radius > maxRadius + EPS) {
            errors.push("Corner radius must not exceed half of the smaller outer dimension (" +
                maxRadius.toFixed(3) + " mm).");
        }
        if (o.tbRailWidth < 0) {
            errors.push("Top/Bottom rail width cannot be negative.");
        } else if (flags.tbOn && o.tbRailWidth <= 0) {
            errors.push("Top/Bottom rail width must be greater than zero when those rails are active.");
        }
        if (o.lrRailWidth < 0) {
            errors.push("Left/Right rail width cannot be negative.");
        } else if (flags.lrOn && o.lrRailWidth <= 0) {
            errors.push("Left/Right rail width must be greater than zero when those rails are active.");
        }
        if (o.holeDiameter <= 0) {
            errors.push("Hole diameter must be greater than zero.");
        }
        for (var slotIndex = 0; slotIndex < HOLE_SLOTS.length; slotIndex++) {
            var slotSpec = HOLE_SLOTS[slotIndex];
            var slotOn = (slotSpec.edge === "top" && flags.topOn) ||
                (slotSpec.edge === "bottom" && flags.bottomOn) ||
                (slotSpec.edge === "left" && flags.leftOn) ||
                (slotSpec.edge === "right" && flags.rightOn);
            if (!slotOn) {
                continue;   // hidden/unused mode groups are ignored
            }
            var slotInsetKeys = [slotSpec.xKey, slotSpec.yKey];
            for (var slotKeyIndex = 0; slotKeyIndex < slotInsetKeys.length; slotKeyIndex++) {
                var slotInsetKey = slotInsetKeys[slotKeyIndex];
                if (o[slotInsetKey] < 0) {
                    errors.push(INSET_LABELS[slotInsetKey] + " cannot be negative.");
                } else if (o[slotInsetKey] <= 0) {
                    errors.push(INSET_LABELS[slotInsetKey] +
                        " must be greater than zero when its rail is active.");
                }
            }
        }
        var useRadius = radius;
        if (dimensionsOk) {
            if (useRadius < 0) { useRadius = 0; }
            if (useRadius > maxRadius) { useRadius = maxRadius; }
            plan.outerWidth = outerWidth;
            plan.outerHeight = outerHeight;
            plan.outline = buildOutline(outerWidth, outerHeight, useRadius);
            var innerLeft = railLeft;
            var innerRight = railLeft + width;
            var innerBottom = railBottom;
            var innerTop = railBottom + height;
            var innerW = width;
            var innerH = height;
            plan.layout = {
                topOn: flags.topOn, bottomOn: flags.bottomOn,
                leftOn: flags.leftOn, rightOn: flags.rightOn,
                tbOn: flags.tbOn, lrOn: flags.lrOn,
                innerLeft: innerLeft, innerRight: innerRight,
                innerBottom: innerBottom, innerTop: innerTop,
                innerWidth: innerW, innerHeight: innerH,
                outerWidth: outerWidth, outerHeight: outerHeight,
                railLeft: railLeft, railRight: railRight,
                railTop: railTop, railBottom: railBottom
            };
            for (var e = 0; e < EDGE_ORDER.length; e++) {
                var side = EDGE_ORDER[e];
                var horiz = side === "top" || side === "bottom";
                var enabled = (side === "top" && flags.topOn) ||
                    (side === "bottom" && flags.bottomOn) ||
                    (side === "left" && flags.leftOn) ||
                    (side === "right" && flags.rightOn);
                plan.edges[side].enabled = enabled;
                plan.edges[side].length = horiz ? Math.max(0, innerW) : Math.max(0, innerH);
                plan.edges[side].railWidth = horiz ? tbW : lrW;
            }
            if (innerW > EPS && innerH > EPS) {
                var span;
                if (flags.topOn) {
                    span = horizontalSpanAtY(outerWidth, outerHeight, useRadius, innerTop);
                    if (span !== null) {
                        plan.breakLines.push({ edge: "top", x1: span[0], y1: innerTop, x2: span[1], y2: innerTop });
                    } else {
                        errors.push("Top rail boundary does not fit inside the outer outline. Reduce the Top/Bottom rail width.");
                    }
                }
                if (flags.rightOn) {
                    span = verticalSpanAtX(outerWidth, outerHeight, useRadius, innerRight);
                    if (span !== null) {
                        plan.breakLines.push({ edge: "right", x1: innerRight, y1: span[0], x2: innerRight, y2: span[1] });
                    } else {
                        errors.push("Right rail boundary does not fit inside the outer outline. Reduce the Left/Right rail width.");
                    }
                }
                if (flags.bottomOn) {
                    span = horizontalSpanAtY(outerWidth, outerHeight, useRadius, innerBottom);
                    if (span !== null) {
                        plan.breakLines.push({ edge: "bottom", x1: span[0], y1: innerBottom, x2: span[1], y2: innerBottom });
                    } else {
                        errors.push("Bottom rail boundary does not fit inside the outer outline. Reduce the Top/Bottom rail width.");
                    }
                }
                if (flags.leftOn) {
                    span = verticalSpanAtX(outerWidth, outerHeight, useRadius, innerLeft);
                    if (span !== null) {
                        plan.breakLines.push({ edge: "left", x1: innerLeft, y1: span[0], x2: innerLeft, y2: span[1] });
                    } else {
                        errors.push("Left rail boundary does not fit inside the outer outline. Reduce the Left/Right rail width.");
                    }
                }
                for (var b = 0; b < plan.breakLines.length; b++) {
                    var bl = plan.breakLines[b];
                    if (bl.edge === "top" || bl.edge === "bottom") {
                        plan.edges[bl.edge].length = Math.abs(bl.x2 - bl.x1);
                    } else {
                        plan.edges[bl.edge].length = Math.abs(bl.y2 - bl.y1);
                    }
                }
            }
        }

        /*
         * Tooling-hole checks run after the outer geometry has been described
         * so that the preview can still display the rails when a hole setting
         * is invalid.
         */
        if (errors.length === 0) {
            var tbW2 = Math.max(0, o.tbRailWidth);
            var lrW2 = Math.max(0, o.lrRailWidth);
            if (flags.tbOn && o.holeDiameter > tbW2 + 1e-9) {
                errors.push("Hole diameter must not exceed the Top/Bottom rail width so the positioning hole stays inside the rail.");
            }
            if (flags.lrOn && o.holeDiameter > lrW2 + 1e-9) {
                errors.push("Hole diameter must not exceed the Left/Right rail width so the positioning hole stays inside the rail.");
            }
            if (errors.length === 0) {
                var running = 0;
                for (var slotHoleIndex = 0; slotHoleIndex < HOLE_SLOTS.length; slotHoleIndex++) {
                    var holeSlot = HOLE_SLOTS[slotHoleIndex];
                    var holeSlotOn = (holeSlot.edge === "top" && flags.topOn) ||
                        (holeSlot.edge === "bottom" && flags.bottomOn) ||
                        (holeSlot.edge === "left" && flags.leftOn) ||
                        (holeSlot.edge === "right" && flags.rightOn);
                    if (!holeSlotOn) {
                        continue;
                    }
                    var slotX = holeSlot.xFromLeft ? o[holeSlot.xKey] : outerWidth - o[holeSlot.xKey];
                    var slotY = holeSlot.yFromTop ? outerHeight - o[holeSlot.yKey] : o[holeSlot.yKey];
                    running++;
                    plan.holes.push({
                        index: running,
                        name: "BE_TOOL_" + zeroPad(running, 3),
                        edge: holeSlot.edge,
                        endName: holeSlot.endName,
                        x: slotX,
                        y: slotY,
                        xInsetKey: holeSlot.xKey,
                        yInsetKey: holeSlot.yKey,
                        xFromLeft: holeSlot.xFromLeft,
                        yFromTop: holeSlot.yFromTop
                    });
                }
                var holeR = o.holeDiameter / 2;
                for (var h = 0; h < plan.holes.length; h++) {
                    if (!circleFitsRoundedRect(plan.holes[h].x, plan.holes[h].y, holeR,
                        outerWidth, outerHeight, useRadius, 1e-6)) {
                        errors.push("Positioning hole " + plan.holes[h].name +
                            " would not fit inside the rounded outer outline. Increase the affected hole inset, " +
                            "reduce the hole diameter, or reduce the corner radius.");
                        break;
                    }
                }
            }
        }

        if (errors.length === 0 && plan.holes.length > 1) {
            var overlap = false;
            for (var a = 0; a < plan.holes.length && !overlap; a++) {
                for (var b2 = a + 1; b2 < plan.holes.length; b2++) {
                    var dx = plan.holes[a].x - plan.holes[b2].x;
                    var dy = plan.holes[a].y - plan.holes[b2].y;
                    var distance = Math.sqrt(dx * dx + dy * dy);
                    if (distance < o.holeDiameter - 1e-7) {
                        errors.push("Positioning holes " + plan.holes[a].name + " and " +
                            plan.holes[b2].name + " overlap (center distance " + distance.toFixed(3) +
                            " mm is less than hole diameter " + o.holeDiameter.toFixed(3) + " mm). " +
                            "Increase the affected hole insets or reduce the hole diameter.");
                        overlap = true;
                        break;
                    }
                }
            }
        }

        if (errors.length === 0) {
            var minWall = null;
            if (flags.tbOn) {
                var wallTB = o.tbRailWidth - o.holeDiameter;
                minWall = wallTB;
            }
            if (flags.lrOn) {
                var wallLR = o.lrRailWidth - o.holeDiameter;
                if (minWall === null || wallLR < minWall) {
                    minWall = wallLR;
                }
            }
            if (minWall !== null && minWall < 0.5 - EPS) {
                warnings.push("Only " + minWall.toFixed(3) +
                    " mm of rail material remains around the positioning holes; 0.5 mm or more is recommended.");
            }
            /*
             * X/Y are now free per hole. A mark that drifts off its own rail
             * is still generated (it may be intentional) but is flagged so the
             * user can confirm the position.
             */
            var railCheckR = o.holeDiameter / 2;
            for (var railHoleIndex = 0; railHoleIndex < plan.holes.length; railHoleIndex++) {
                var railHole = plan.holes[railHoleIndex];
                var outsideOwnRail = false;
                if (railHole.edge === "top") {
                    outsideOwnRail = railHole.y - railCheckR < outerHeight - tbW2 - 1e-7;
                } else if (railHole.edge === "bottom") {
                    outsideOwnRail = railHole.y + railCheckR > tbW2 + 1e-7;
                } else if (railHole.edge === "left") {
                    outsideOwnRail = railHole.x + railCheckR > lrW2 + 1e-7;
                } else if (railHole.edge === "right") {
                    outsideOwnRail = railHole.x - railCheckR < outerWidth - lrW2 - 1e-7;
                }
                if (outsideOwnRail) {
                    warnings.push("Positioning mark " + railHole.name +
                        " is not fully inside its " + EDGE_TITLES[railHole.edge] +
                        " process rail; check its X/Y insets.");
                }
            }
            for (var h2 = 0; h2 < plan.holes.length; h2++) {
                plan.stats.perEdge[plan.holes[h2].edge]++;
            }
            plan.stats.total = plan.holes.length;
            for (var e2 = 0; e2 < EDGE_ORDER.length; e2++) {
                plan.edges[EDGE_ORDER[e2]].count = plan.stats.perEdge[EDGE_ORDER[e2]];
            }
        }
        plan.ok = errors.length === 0;
        return plan;
    }

    return {
        U_PER_MM: U_PER_MM,
        EDGE_ORDER: EDGE_ORDER,
        EDGE_MODES: EDGE_MODES,
        INSET_KEYS: INSET_KEYS,
        INSET_LABELS: INSET_LABELS,
        HOLE_SLOTS: HOLE_SLOTS,
        TOOL_STYLE: TOOL_STYLE,
        EDGE_TITLES: EDGE_TITLES,
        defaultOptions: defaultOptions,
        normalizeOptions: normalizeOptions,
        modeFlags: modeFlags,
        outerDimensions: outerDimensions,
        buildOutline: buildOutline,
        buildPlan: buildPlan,
        roundedRectClearance: roundedRectClearance,
        insideRoundedRect: insideRoundedRect,
        circleFitsRoundedRect: circleFitsRoundedRect,
        horizontalSpanAtY: horizontalSpanAtY,
        verticalSpanAtX: verticalSpanAtX,
        mmToCoord: mmToCoord,
        coordToMm: coordToMm,
        parseFinite: parseFinite,
        zeroPad: zeroPad
    };
})();

if (typeof module !== "undefined" && module.exports &&
    typeof process !== "undefined" && process.versions && process.versions.node) {
    module.exports = BoardEdgeCore;
}
