/*
 * AD Board Edge Generator -- GENERATED DEPLOYMENT FILE.
 * Assembled from src/BoardEdgeCore.js + src/BoardEdgeLanguage.js +
 * src/BoardEdgeGenerator.js by tools/build.py. Edit the sources, not this file.
 * Altium Designer 16+ scripting plug-in (JScript, ASCII source).
 */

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
     * plus the rails that are enabled on each side. First-use defaults:
     * 110 x 60 inner board, 6 mm top/bottom and left/right rails, up/down
     * mode (edgeMode "horizontal") and the asymmetric inset values from the
     * supplied reference screenshot. Default outer footprint in up/down mode
     * is therefore 110 x 72.
     */
    var DEFAULT_OPTIONS = {
        boardLength: 110.0,
        boardWidth: 60.0,
        cornerRadius: 2.0,
        tbRailWidth: 6.0,
        lrRailWidth: 6.0,
        edgeMode: "horizontal",
        holeDiameter: 2.0,
        topLeftInset: 5.0, topRightInset: 5.0,
        bottomLeftInset: 15.0, bottomRightInset: 5.0,
        leftTopInset: 5.0, leftBottomInset: 5.0,
        rightTopInset: 5.0, rightBottomInset: 15.0,
        topLeftYInset: 3.5, topRightYInset: 3.5,
        bottomLeftYInset: 3.5, bottomRightYInset: 3.5,
        leftTopXInset: 3.5, leftBottomXInset: 3.5,
        rightTopXInset: 3.5, rightBottomXInset: 3.5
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


/*
 * BoardEdgeLanguage.js -- generated by tools/build_language.py.
 * ASCII-only source (Chinese strings are \\uXXXX escapes). Do not edit by hand.
 */
var BoardEdgeLanguage = (function () {
    var texts = {
        en: {
            "windowTitle": "AD Board Edge Generator",
            "title": "AD Board Edge Generator",
            "subtitle": "Breakaway process rails with circular positioning marks  |  Altium Designer 16+  |  mm",
            "badge": "LIVE PREVIEW   /   PROCESS-RAIL GENERATOR",
            "languageSwitch": "\u4e2d\u6587",
            "generate": "Generate on PCB",
            "close": "Close",
            "secOuter": "INNER BOARD SIZE  (rails are added outside)",
            "outerLength": "Inner board length (X)",
            "outerWidth": "Inner board width (Y)",
            "cornerRadius": "Corner radius",
            "secRails": "PROCESS RAILS",
            "edgeMode": "Edge layout",
            "modeTB": "Top/Bottom rails",
            "modeLR": "Left/Right rails",
            "modeAll": "All four sides",
            "tbRailWidth": "Top/Bottom rail width (each)",
            "lrRailWidth": "Left/Right rail width (each)",
            "tbMarkInsetsTitle": "TOP/BOTTOM MARK INSETS (X: left/right, Y: top/bottom, mm)",
            "lrMarkInsetsTitle": "LEFT/RIGHT MARK INSETS (X: left/right, Y: top/bottom, mm)",
            "insetXHeader": "X: left/right inset",
            "insetYHeader": "Y: top/bottom inset",
            "topLeftInsetLabel": "Top \u00b7 left",
            "topRightInsetLabel": "Top \u00b7 right",
            "bottomLeftInsetLabel": "Bottom \u00b7 left",
            "bottomRightInsetLabel": "Bottom \u00b7 right",
            "leftTopInsetLabel": "Left \u00b7 top",
            "leftBottomInsetLabel": "Left \u00b7 bottom",
            "rightTopInsetLabel": "Right \u00b7 top",
            "rightBottomInsetLabel": "Right \u00b7 bottom",
            "secHoles": "POSITIONING MARKS",
            "holeDiameter": "Positioning mark outer diameter",
            "footnote": "Each active rail gets two circular positioning marks (no drill): Top copper dot + Top Solder opening + Top Overlay ring. Every mark has its own X (left/right) and Y (top/bottom) inset. Edges are drawn on Mechanical 1 + Keep-Out; reruns replace BE_TOOL_* marks and tagged edges - save a copy first.",
            "railTop": "Top",
            "railRight": "Right",
            "railBottom": "Bottom",
            "railLeft": "Left",
            "noBoard": "Open and activate a PCB document (.PcbDoc), then run OpenBoardEdgeGenerator again.",
            "openMessage": "Open and activate a PCB document (.PcbDoc) first, then run OpenBoardEdgeGenerator.",
            "openFailed": "AD Board Edge Generator could not open: {1}",
            "dialogInitError": "Dialog initialisation error: {1}",
            "previewError": "Preview error: {1}",
            "cannotGenerate": "Cannot generate: {1}{2}",
            "moreIssues": "  (+{1} more validation issue{2})",
            "readyNoRails": "Ready - only the outer outline will be generated (no process rails selected). Parameters are drawn on the preview.",
            "ready": "Ready - {1} circular positioning marks will be placed on: {2}. Parameters are drawn on the preview.",
            "notePrefix": "  Note: {1}",
            "applied": "Applied: outer outline updated; {1} circular positioning marks (copper + mask opening + silk ring) and {2} edge tracks written on Mechanical 1 + Keep-Out. Press Ctrl+Z to undo.",
            "generationStopped": "Generation stopped: {1}. Check the PCB and use Undo if needed.",
            "generationFailed": "Generation failed: {1}",
            "derivedLine1": "Positioning marks: {1}    |    Outer diameter: {2} mm",
            "derivedLine2": "Current PCB outline: {1} x {2} mm",
            "frameSmaller": "New outer frame ({1} x {2} mm) is smaller than the current PCB outline ({3} x {4} mm). Check the grey ghost outline or increase the inner board length/width (or reduce the rail widths).",
            "previewTitle": "LIVE PREVIEW",
            "previewFrame": "OUTER  {1} x {2} mm   R {3}",
            "previewLegend": "Gold: panel edge    |    Cyan dashed: rail boundary    |    Grey: current extents",
            "previewLegend2": "Positioning mark: yellow ring (Top Overlay) / purple opening (Top Solder) / red copper dot (Top Layer)",
            "previewModes": "MODE  {1}",
            "previewNoDims": "Enter positive inner board length and width to preview.",
            "previewNotReady": "NOT READY - {1}",
            "previewFooter": "Positioning marks {1}    |    Outer dia {2} mm    |    X/Y insets per mark    |    {3} px/mm",
            "previewWarn": "Note: {1}",
            "edgeTop": "TOP  {1} marks",
            "edgeRight": "RIGHT  {1} marks",
            "edgeBottom": "BOTTOM  {1} marks",
            "edgeLeft": "LEFT  {1} marks",
            "dimLength": "L  {1} mm",
            "dimWidth": "W  {1} mm",
            "dimInnerLength": "INNER L  {1} mm",
            "dimInnerWidth": "INNER W  {1} mm",
            "insetTableTitle": "MARK INSETS  -  X: left/right, Y: top/bottom (mm)",
            "insetLeftShort": "L-in {1}",
            "insetRightShort": "R-in {1}",
            "insetTopShort": "T-in {1}",
            "insetBottomShort": "B-in {1}",
            "dimRadius": "R {1} mm",
            "railWidthTB": "T/B rail {1} mm",
            "railWidthLR": "L/R rail {1} mm",
            "holeDiaCallout": "Mark \u00d8{1} mm",
            "previewHoleLegend": "Yellow ring / purple opening / red copper dot = positioning mark (no drill)",
            "insetTableHint": "Click a row or badge to zoom in",
            "zoomBadge": "ZOOM  \u00b7  MARK {1} / {2}",
            "zoomHint": "Click anywhere outside the zoomed mark to return to the global preview.",
            "zoomHint2": "X = mark center to nearest left/right outer edge    |    Y = mark center to nearest top/bottom outer edge",
            "zoomInfo": "ZOOM \u00d7{1}    |    {2}    |    OUTER {3} \u00d7 {4} mm",
            "zoomDimX": "X inset {1} mm",
            "zoomDimY": "Y inset {1} mm",
            "zoomCardTitle": "MARK PARAMETERS",
            "zoomParamXLabel": "X inset  \u00b7  to {1} edge",
            "zoomParamYLabel": "Y inset  \u00b7  to {1} edge",
            "zoomParamDiaLabel": "Mark outer diameter",
            "zoomParamCenterLabel": "Center (origin: bottom-left)",
            "zoomCenterValue": "X {1}    Y {2} mm",
            "zoomRailInfo": "Process rail: {1}    |    rail width {2} mm",
            "zoomFooter": "Live zoom \u00d7{1}  \u00b7  {2} px/mm  \u00b7  changes on the left update this view instantly"
        },
        zh: {
            "windowTitle": "AD \u677f\u8fb9\u751f\u6210\u5668",
            "title": "AD \u677f\u8fb9\u751f\u6210\u5668",
            "subtitle": "\u62fc\u677f\u5de5\u827a\u8fb9 \u00b7 \u5706\u5f62\u673a\u5668\u5b9a\u4f4d\u70b9\uff08\u94dc\u70b9/\u5f00\u7a97/\u4e1d\u5370\u73af\uff09  |  \u9002\u914d Altium Designer 16+  |  \u5355\u4f4d mm",
            "badge": "\u5b9e\u65f6\u9884\u89c8   /   \u62fc\u677f\u5de5\u827a\u8fb9\u751f\u6210\u5668",
            "languageSwitch": "English",
            "generate": "\u751f\u6210\u5230 PCB",
            "close": "\u5173\u95ed",
            "secOuter": "\u677f\u5185\u5c3a\u5bf8\uff08\u4e0d\u542b\u5de5\u827a\u8fb9\uff09",
            "outerLength": "\u677f\u5185\u957f\u5ea6 (X)",
            "outerWidth": "\u677f\u5185\u5bbd\u5ea6 (Y)",
            "cornerRadius": "\u5916\u6846\u5706\u89d2\u534a\u5f84",
            "secRails": "\u5de5\u827a\u8fb9\u4e0e\u5185\u8fb9\u8ddd",
            "edgeMode": "\u677f\u8fb9\u6a21\u5f0f",
            "modeTB": "\u4e0a\u4e0b\u6a21\u5f0f",
            "modeLR": "\u5de6\u53f3\u6a21\u5f0f",
            "modeAll": "\u4e0a\u4e0b\u5de6\u53f3\u6a21\u5f0f",
            "tbRailWidth": "\u4e0a/\u4e0b\u8fb9\u5bbd\u5ea6\uff08\u5355\u4fa7\uff09",
            "lrRailWidth": "\u5de6/\u53f3\u8fb9\u5bbd\u5ea6\uff08\u5355\u4fa7\uff09",
            "tbMarkInsetsTitle": "\u4e0a/\u4e0b\u8fb9\u5b9a\u4f4d\u70b9\u5185\u8fb9\u8ddd\uff08X \u5de6\u53f3\uff0cY \u4e0a\u4e0b\uff0cmm\uff09",
            "lrMarkInsetsTitle": "\u5de6/\u53f3\u8fb9\u5b9a\u4f4d\u70b9\u5185\u8fb9\u8ddd\uff08X \u5de6\u53f3\uff0cY \u4e0a\u4e0b\uff0cmm\uff09",
            "insetXHeader": "X \u5de6\u53f3\u5185\u8fb9\u8ddd",
            "insetYHeader": "Y \u4e0a\u4e0b\u5185\u8fb9\u8ddd",
            "topLeftInsetLabel": "\u4e0a\u8fb9\u00b7\u5de6\u5b54",
            "topRightInsetLabel": "\u4e0a\u8fb9\u00b7\u53f3\u5b54",
            "bottomLeftInsetLabel": "\u4e0b\u8fb9\u00b7\u5de6\u5b54",
            "bottomRightInsetLabel": "\u4e0b\u8fb9\u00b7\u53f3\u5b54",
            "leftTopInsetLabel": "\u5de6\u8fb9\u00b7\u4e0a\u5b54",
            "leftBottomInsetLabel": "\u5de6\u8fb9\u00b7\u4e0b\u5b54",
            "rightTopInsetLabel": "\u53f3\u8fb9\u00b7\u4e0a\u5b54",
            "rightBottomInsetLabel": "\u53f3\u8fb9\u00b7\u4e0b\u5b54",
            "secHoles": "\u5b9a\u4f4d\u70b9",
            "holeDiameter": "\u5b9a\u4f4d\u70b9\u5916\u5f84",
            "footnote": "\u6bcf\u6761\u542f\u7528\u5de5\u827a\u8fb9\u4e24\u7aef\u5404\u653e 1 \u4e2a\u5706\u5f62\u5b9a\u4f4d\u70b9\uff08\u4e0d\u94bb\u5b54\uff09\uff1aTop \u94dc\u70b9 + Top Solder \u5f00\u7a97 + Top Overlay \u4e1d\u5370\u73af\u3002\u6bcf\u4e2a\u5b9a\u4f4d\u70b9\u53ef\u5206\u522b\u8bbe\u7f6e X\uff08\u5de6\u53f3\uff09\u548c Y\uff08\u4e0a\u4e0b\uff09\u5185\u8fb9\u8ddd\u3002\u677f\u8fb9\u7ebf\u7ed8\u4e8e\u673a\u68b0\u5c42 1 \u548c Keep-Out \u5c42\uff1b\u518d\u6b21\u751f\u6210\u4f1a\u66ff\u6362 BE_TOOL_* \u5b9a\u4f4d\u70b9\u4e0e\u5e26\u6807\u8bb0\u7684\u677f\u8fb9\u7ebf\uff0c\u8bf7\u5148\u5907\u4efd\u3002",
            "railTop": "\u4e0a\u8fb9",
            "railRight": "\u53f3\u8fb9",
            "railBottom": "\u4e0b\u8fb9",
            "railLeft": "\u5de6\u8fb9",
            "noBoard": "\u8bf7\u5148\u6253\u5f00\u5e76\u6fc0\u6d3b PCB \u6587\u6863\uff08.PcbDoc\uff09\uff0c\u518d\u8fd0\u884c OpenBoardEdgeGenerator\u3002",
            "openMessage": "\u8bf7\u5148\u6253\u5f00\u5e76\u6fc0\u6d3b PCB \u6587\u6863\uff08.PcbDoc\uff09\uff0c\u7136\u540e\u8fd0\u884c OpenBoardEdgeGenerator\u3002",
            "openFailed": "AD \u677f\u8fb9\u751f\u6210\u5668\u65e0\u6cd5\u6253\u5f00\uff1a{1}",
            "dialogInitError": "\u5bf9\u8bdd\u6846\u521d\u59cb\u5316\u51fa\u9519\uff1a{1}",
            "previewError": "\u9884\u89c8\u51fa\u9519\uff1a{1}",
            "cannotGenerate": "\u65e0\u6cd5\u751f\u6210\uff1a{1}{2}",
            "moreIssues": "\uff08\u53e6\u6709 {1} \u9879\u6821\u9a8c\u95ee\u9898\uff09",
            "readyNoRails": "\u5c31\u7eea - \u672a\u9009\u62e9\u5de5\u827a\u8fb9\uff0c\u5c06\u53ea\u751f\u6210\u5916\u6846\u8f6e\u5ed3\u3002\u53c2\u6570\u5df2\u76f4\u63a5\u6807\u6ce8\u5728\u9884\u89c8\u56fe\u4e0a\u3002",
            "ready": "\u5c31\u7eea - \u5c06\u5728\u4ee5\u4e0b\u5de5\u827a\u8fb9\u4e0a\u653e\u7f6e {1} \u4e2a\u5706\u5f62\u5b9a\u4f4d\u70b9\uff1a{2}\u3002\u53c2\u6570\u5df2\u76f4\u63a5\u6807\u6ce8\u5728\u9884\u89c8\u56fe\u4e0a\u3002",
            "notePrefix": "  \u63d0\u793a\uff1a{1}",
            "applied": "\u5df2\u5e94\u7528\uff1a\u5916\u6846\u5df2\u66f4\u65b0\uff1b\u5199\u5165 {1} \u4e2a\u5706\u5f62\u5b9a\u4f4d\u70b9\uff08\u94dc\u70b9\uff0b\u963b\u710a\u5f00\u7a97\uff0b\u4e1d\u5370\u73af\uff09\u53ca {2} \u6761\u677f\u8fb9\u7ebf\uff08\u673a\u68b0\u5c421/Keep-Out\uff09\u3002\u53ef\u6309 Ctrl+Z \u64a4\u9500\u3002",
            "generationStopped": "\u751f\u6210\u4e2d\u65ad\uff1a{1}\u3002\u8bf7\u68c0\u67e5 PCB\uff0c\u5fc5\u8981\u65f6\u64a4\u9500\u3002",
            "generationFailed": "\u751f\u6210\u5931\u8d25\uff1a{1}",
            "derivedLine1": "\u5b9a\u4f4d\u70b9\uff1a{1} \u4e2a    |    \u5916\u5f84\uff1a{2} mm",
            "derivedLine2": "\u5f53\u524d PCB \u5916\u6846\uff1a{1} \u00d7 {2} mm",
            "frameSmaller": "\u65b0\u5916\u6846\uff08{1} \u00d7 {2} mm\uff09\u5c0f\u4e8e\u5f53\u524d PCB \u5916\u6846\uff08{3} \u00d7 {4} mm\uff09\u3002\u8bf7\u5bf9\u7167\u7070\u8272\u865a\u7ebf\u8303\u56f4\uff0c\u6216\u589e\u5927\u677f\u5185\u957f\u5ea6/\u5bbd\u5ea6\uff08\u6216\u51cf\u5c0f\u8fb9\u5bbd\uff09\u3002",
            "previewTitle": "\u5b9e\u65f6\u9884\u89c8",
            "previewFrame": "\u5916\u6846 {1} \u00d7 {2} mm   \u5706\u89d2 R{3}",
            "previewLegend": "\u91d1\u8272\uff1a\u5916\u6846\u677f\u8fb9    |    \u9752\u8272\u865a\u7ebf\uff1a\u5de5\u827a\u8fb9\u5185\u8fb9\u754c    |    \u7070\u8272\uff1a\u5f53\u524d\u8303\u56f4",
            "previewLegend2": "\u5b9a\u4f4d\u70b9\uff1a\u9ec4\u73af Top Overlay / \u7d2b\u533a Top Solder \u5f00\u7a97 / \u7ea2\u70b9 Top Layer \u94dc\u70b9",
            "previewModes": "\u6a21\u5f0f  {1}",
            "previewNoDims": "\u8bf7\u8f93\u5165\u5927\u4e8e 0 \u7684\u677f\u5185\u957f\u5ea6\u548c\u5bbd\u5ea6\u4ee5\u9884\u89c8\u3002",
            "previewNotReady": "\u6682\u4e0d\u53ef\u751f\u6210 - {1}",
            "previewFooter": "\u5b9a\u4f4d\u70b9 {1} \u4e2a    |    \u5916\u5f84 {2} mm    |    \u5404\u5b54 X/Y \u5185\u8fb9\u8ddd\u72ec\u7acb    |    {3} px/mm",
            "previewWarn": "\u63d0\u793a\uff1a{1}",
            "edgeTop": "\u4e0a\u8fb9  {1} \u70b9",
            "edgeRight": "\u53f3\u8fb9  {1} \u70b9",
            "edgeBottom": "\u4e0b\u8fb9  {1} \u70b9",
            "edgeLeft": "\u5de6\u8fb9  {1} \u70b9",
            "dimLength": "\u957f {1} mm",
            "dimWidth": "\u5bbd {1} mm",
            "dimInnerLength": "\u677f\u5185\u957f {1} mm",
            "dimInnerWidth": "\u677f\u5185\u5bbd {1} mm",
            "insetTableTitle": "\u5b9a\u4f4d\u70b9\u5185\u8fb9\u8ddd - X \u5de6\u53f3\uff0cY \u4e0a\u4e0b\uff08mm\uff09",
            "insetLeftShort": "\u5de6\u5185 {1}",
            "insetRightShort": "\u53f3\u5185 {1}",
            "insetTopShort": "\u4e0a\u5185 {1}",
            "insetBottomShort": "\u4e0b\u5185 {1}",
            "dimRadius": "\u5706\u89d2 R{1}",
            "railWidthTB": "\u4e0a/\u4e0b\u8fb9\u5bbd {1} mm",
            "railWidthLR": "\u5de6/\u53f3\u8fb9\u5bbd {1} mm",
            "holeDiaCallout": "\u5b9a\u4f4d\u70b9 \u00d8{1} mm",
            "previewHoleLegend": "\u9ec4\u73af / \u7d2b\u533a / \u7ea2\u70b9 = \u5b9a\u4f4d\u70b9\uff08\u4e0d\u94bb\u5b54\uff09",
            "insetTableHint": "\u70b9\u51fb\u7f16\u53f7\u6216\u884c\u5c40\u90e8\u653e\u5927",
            "zoomBadge": "\u5c40\u90e8\u653e\u5927  \u00b7  \u5b9a\u4f4d\u70b9 {1} / {2}",
            "zoomHint": "\u70b9\u51fb\u653e\u5927\u533a\u57df\u4ee5\u5916\u4efb\u610f\u4f4d\u7f6e\uff0c\u6062\u590d\u5168\u5c40\u9884\u89c8\u3002",
            "zoomHint2": "X = \u5b9a\u4f4d\u70b9\u4e2d\u5fc3\u5230\u6700\u8fd1\u5de6/\u53f3\u5916\u6846\u8fb9    |    Y = \u5b9a\u4f4d\u70b9\u4e2d\u5fc3\u5230\u6700\u8fd1\u4e0a/\u4e0b\u5916\u6846\u8fb9",
            "zoomInfo": "\u653e\u5927 \u00d7{1}    |    {2}    |    \u5916\u6846 {3} \u00d7 {4} mm",
            "zoomDimX": "X \u5185\u8fb9\u8ddd {1} mm",
            "zoomDimY": "Y \u5185\u8fb9\u8ddd {1} mm",
            "zoomCardTitle": "\u5b9a\u4f4d\u70b9\u53c2\u6570",
            "zoomParamXLabel": "X \u5185\u8fb9\u8ddd  \u00b7  \u8ddd{1}",
            "zoomParamYLabel": "Y \u5185\u8fb9\u8ddd  \u00b7  \u8ddd{1}",
            "zoomParamDiaLabel": "\u5b9a\u4f4d\u70b9\u5916\u5f84",
            "zoomParamCenterLabel": "\u4e2d\u5fc3\u5750\u6807\uff08\u5de6\u4e0b\u89d2\u4e3a\u539f\u70b9\uff09",
            "zoomCenterValue": "X {1}    Y {2} mm",
            "zoomRailInfo": "\u6240\u5728\u5de5\u827a\u8fb9\uff1a{1}    |    \u8fb9\u5bbd {2} mm",
            "zoomFooter": "\u5c40\u90e8\u653e\u5927 \u00d7{1}  \u00b7  {2} px/mm  \u00b7  \u4fee\u6539\u5de6\u4fa7\u53c2\u6570\u5373\u65f6\u8054\u52a8"
        }
    };

    function T(lang, key, args) {
        var table = texts[lang] || texts.en;
        var value = table[key];
        if (value === undefined) value = texts.en[key];
        if (value === undefined) return key;
        if (args) {
            for (var i = 0; i < args.length; i++) {
                value = value.split("{" + (i + 1) + "}").join(String(args[i]));
            }
        }
        return value;
    }

    function localizeCore(text, lang) {
        var s = String(text);
        if (lang !== "zh") {
            return s;
        }
        var fieldMap = [
            ["Inner board length", "\u677f\u5185\u957f\u5ea6"],
            ["Inner board width", "\u677f\u5185\u5bbd\u5ea6"],
            ["Corner radius", "\u5916\u6846\u5706\u89d2\u534a\u5f84"],
            ["Top/Bottom rail width", "\u4e0a/\u4e0b\u8fb9\u5bbd\u5ea6"],
            ["Left/Right rail width", "\u5de6/\u53f3\u8fb9\u5bbd\u5ea6"],
            ["Hole diameter", "\u5b9a\u4f4d\u70b9\u76f4\u5f84"],
            ["Top rail left-hole inset", "\u4e0a\u8fb9\u5de6\u5b54\u5185\u8fb9\u8ddd"],
            ["Top rail left-hole top inset", "\u4e0a\u8fb9\u5de6\u5b54\u4e0a\u5185\u8fb9\u8ddd"],
            ["Top rail right-hole inset", "\u4e0a\u8fb9\u53f3\u5b54\u5185\u8fb9\u8ddd"],
            ["Top rail right-hole top inset", "\u4e0a\u8fb9\u53f3\u5b54\u4e0a\u5185\u8fb9\u8ddd"],
            ["Bottom rail left-hole inset", "\u4e0b\u8fb9\u5de6\u5b54\u5185\u8fb9\u8ddd"],
            ["Bottom rail left-hole bottom inset", "\u4e0b\u8fb9\u5de6\u5b54\u4e0b\u5185\u8fb9\u8ddd"],
            ["Bottom rail right-hole inset", "\u4e0b\u8fb9\u53f3\u5b54\u5185\u8fb9\u8ddd"],
            ["Bottom rail right-hole bottom inset", "\u4e0b\u8fb9\u53f3\u5b54\u4e0b\u5185\u8fb9\u8ddd"],
            ["Left rail top-hole inset", "\u5de6\u8fb9\u4e0a\u5b54\u5185\u8fb9\u8ddd"],
            ["Left rail top-hole left inset", "\u5de6\u8fb9\u4e0a\u5b54\u5de6\u5185\u8fb9\u8ddd"],
            ["Left rail bottom-hole inset", "\u5de6\u8fb9\u4e0b\u5b54\u5185\u8fb9\u8ddd"],
            ["Left rail bottom-hole left inset", "\u5de6\u8fb9\u4e0b\u5b54\u5de6\u5185\u8fb9\u8ddd"],
            ["Right rail top-hole inset", "\u53f3\u8fb9\u4e0a\u5b54\u5185\u8fb9\u8ddd"],
            ["Right rail top-hole right inset", "\u53f3\u8fb9\u4e0a\u5b54\u53f3\u5185\u8fb9\u8ddd"],
            ["Right rail bottom-hole inset", "\u53f3\u8fb9\u4e0b\u5b54\u5185\u8fb9\u8ddd"],
            ["Right rail bottom-hole right inset", "\u53f3\u8fb9\u4e0b\u5b54\u53f3\u5185\u8fb9\u8ddd"]
        ];
        function labelZh(name) {
            for (var fi = 0; fi < fieldMap.length; fi++) {
                if (fieldMap[fi][0] === name) {
                    return fieldMap[fi][1];
                }
            }
            return name;
        }
        var m;
        m = s.match(/^(.+) must be a number\.$/);
        if (m) {
            if (labelZh(m[1]) !== m[1]) return labelZh(m[1]) + "\u5fc5\u987b\u4e3a\u6570\u5b57\u3002";
            return m[1] + " \u5fc5\u987b\u4e3a\u6570\u5b57\u3002";
        }
        m = s.match(/^(.+) cannot be negative\.$/);
        if (m && labelZh(m[1]) !== m[1]) {
            return labelZh(m[1]) + "\u4e0d\u80fd\u4e3a\u8d1f\u6570\u3002";
        }
        m = s.match(/^(.+) must be greater than zero when its rail is active\.$/);
        if (m && labelZh(m[1]) !== m[1]) {
            return "\u542f\u7528\u8be5\u5b54\u6240\u5728\u5de5\u827a\u8fb9\u65f6\uff0c" + labelZh(m[1]) + "\u5fc5\u987b\u5927\u4e8e 0\u3002";
        }
        if (s === "Inner board length and inner board width must both be greater than zero.") return "\u677f\u5185\u957f\u5ea6\u548c\u677f\u5185\u5bbd\u5ea6\u90fd\u5fc5\u987b\u5927\u4e8e 0\u3002";
        if (s === "Corner radius cannot be negative.") return "\u5916\u6846\u5706\u89d2\u534a\u5f84\u4e0d\u80fd\u4e3a\u8d1f\u6570\u3002";
        m = s.match(/^Corner radius must not exceed half of the smaller outer dimension \(([^)]+)\)\.$/);
        if (m) return "\u5916\u6846\u5706\u89d2\u534a\u5f84\u4e0d\u80fd\u8d85\u8fc7\u8f83\u5c0f\u5916\u6846\u5c3a\u5bf8\u7684\u4e00\u534a\uff08" + m[1] + " mm\uff09\u3002";
        if (s === "Top/Bottom rail width cannot be negative.") return "\u4e0a/\u4e0b\u8fb9\u5bbd\u5ea6\u4e0d\u80fd\u4e3a\u8d1f\u6570\u3002";
        if (s === "Top/Bottom rail width must be greater than zero when those rails are active.") return "\u542f\u7528\u4e0a/\u4e0b\u5de5\u827a\u8fb9\u65f6\uff0c\u5176\u5bbd\u5ea6\u5fc5\u987b\u5927\u4e8e 0\u3002";
        if (s === "Left/Right rail width cannot be negative.") return "\u5de6/\u53f3\u8fb9\u5bbd\u5ea6\u4e0d\u80fd\u4e3a\u8d1f\u6570\u3002";
        if (s === "Left/Right rail width must be greater than zero when those rails are active.") return "\u542f\u7528\u5de6/\u53f3\u5de5\u827a\u8fb9\u65f6\uff0c\u5176\u5bbd\u5ea6\u5fc5\u987b\u5927\u4e8e 0\u3002";
        if (s === "Hole diameter must be greater than zero.") return "\u5b9a\u4f4d\u70b9\u76f4\u5f84\u5fc5\u987b\u5927\u4e8e 0\u3002";
        if (s === "Top/Bottom end spacing cannot be negative.") return "\u4e0a/\u4e0b\u8fb9\u4e24\u4fa7\u95f4\u8ddd\u4e0d\u80fd\u4e3a\u8d1f\u6570\u3002";
        if (s === "Top/Bottom end spacing must be greater than zero when those rails are active.") return "\u542f\u7528\u4e0a/\u4e0b\u5de5\u827a\u8fb9\u65f6\uff0c\u4e24\u4fa7\u95f4\u8ddd\u5fc5\u987b\u5927\u4e8e 0\u3002";
        if (s === "Left/Right end spacing cannot be negative.") return "\u5de6/\u53f3\u8fb9\u4e24\u4fa7\u95f4\u8ddd\u4e0d\u80fd\u4e3a\u8d1f\u6570\u3002";
        if (s === "Left/Right end spacing must be greater than zero when those rails are active.") return "\u542f\u7528\u5de6/\u53f3\u5de5\u827a\u8fb9\u65f6\uff0c\u4e24\u4fa7\u95f4\u8ddd\u5fc5\u987b\u5927\u4e8e 0\u3002";
        if (s === "No process rails are selected; only the outer board outline will be generated.") return "\u672a\u9009\u62e9\u4efb\u4f55\u5de5\u827a\u8fb9\uff0c\u5c06\u53ea\u751f\u6210\u5916\u6846\u8f6e\u5ed3\u3002";
        if (s === "Top/Bottom mode is not valid.") return "\u4e0a\u4e0b\u6a21\u5f0f\u65e0\u6548\u3002";
        if (s === "Left/Right mode is not valid.") return "\u5de6\u53f3\u6a21\u5f0f\u65e0\u6548\u3002";
        if (s === "Edge mode is not valid.") return "\u677f\u8fb9\u6a21\u5f0f\u65e0\u6548\u3002";
        if (s === "Left/Right rail widths leave no usable width for the Top/Bottom rails.") return "\u5de6/\u53f3\u5de5\u827a\u8fb9\u5bbd\u5ea6\u8fc7\u5927\uff0c\u4e0a/\u4e0b\u5de5\u827a\u8fb9\u6ca1\u6709\u53ef\u7528\u5bbd\u5ea6\u3002";
        if (s === "Top/Bottom rail widths leave no usable height for the Left/Right rails.") return "\u4e0a/\u4e0b\u5de5\u827a\u8fb9\u5bbd\u5ea6\u8fc7\u5927\uff0c\u5de6/\u53f3\u5de5\u827a\u8fb9\u6ca1\u6709\u53ef\u7528\u9ad8\u5ea6\u3002";
        if (s === "Top/Bottom rail width is too large for the outer height. Reduce the Top/Bottom rail width.") return "\u4e0a/\u4e0b\u8fb9\u5bbd\u5ea6\u76f8\u5bf9\u4e8e\u5916\u6846\u9ad8\u5ea6\u8fc7\u5927\u3002\u8bf7\u51cf\u5c0f\u4e0a/\u4e0b\u8fb9\u5bbd\u5ea6\u3002";
        if (s === "Left/Right rail width is too large for the outer width. Reduce the Left/Right rail width.") return "\u5de6/\u53f3\u8fb9\u5bbd\u5ea6\u76f8\u5bf9\u4e8e\u5916\u6846\u5bbd\u5ea6\u8fc7\u5927\u3002\u8bf7\u51cf\u5c0f\u5de6/\u53f3\u8fb9\u5bbd\u5ea6\u3002";
        m = s.match(/^The rounded outer corner clips the (.+) rail boundary\. Reduce the corner radius or increase the rail width\.$/);
        if (m) {
            var sideMap = { Top: "\u4e0a\u8fb9", Right: "\u53f3\u8fb9", Bottom: "\u4e0b\u8fb9", Left: "\u5de6\u8fb9" };
            return "\u5916\u6846\u5706\u89d2\u4e0e" + (sideMap[m[1]] || m[1]) + "\u5de5\u827a\u8fb9\u5185\u8fb9\u754c\u76f8\u4ea4\u3002\u8bf7\u51cf\u5c0f\u5706\u89d2\u534a\u5f84\u6216\u589e\u5927\u8fb9\u6761\u5bbd\u5ea6\u3002";
        }
        if (s === "Hole diameter must not exceed the Top/Bottom rail width so the positioning hole stays inside the rail.") return "\u5b9a\u4f4d\u70b9\u76f4\u5f84\u4e0d\u80fd\u5927\u4e8e\u4e0a/\u4e0b\u8fb9\u5bbd\u5ea6\uff0c\u5426\u5219\u5b9a\u4f4d\u70b9\u65e0\u6cd5\u5b8c\u5168\u843d\u5728\u5de5\u827a\u8fb9\u5185\u3002";
        if (s === "Hole diameter must not exceed the Left/Right rail width so the positioning hole stays inside the rail.") return "\u5b9a\u4f4d\u70b9\u76f4\u5f84\u4e0d\u80fd\u5927\u4e8e\u5de6/\u53f3\u8fb9\u5bbd\u5ea6\uff0c\u5426\u5219\u5b9a\u4f4d\u70b9\u65e0\u6cd5\u5b8c\u5168\u843d\u5728\u5de5\u827a\u8fb9\u5185\u3002";
        if (s === "Top/Bottom end spacing leaves too little material between the two positioning holes. Reduce the end spacing or the hole diameter.") return "\u4e0a/\u4e0b\u8fb9\u7684\u4e24\u4fa7\u95f4\u8ddd\u592a\u5c0f\uff0c\u4e24\u7aef\u7684\u5b9a\u4f4d\u70b9\u4e4b\u95f4\u677f\u6750\u4e0d\u8db3\u3002\u8bf7\u51cf\u5c0f\u4e24\u4fa7\u95f4\u8ddd\u6216\u5916\u5f84\u3002";
        if (s === "Left/Right end spacing leaves too little material between the two positioning holes. Reduce the end spacing or the hole diameter.") return "\u5de6/\u53f3\u8fb9\u7684\u4e24\u4fa7\u95f4\u8ddd\u592a\u5c0f\uff0c\u4e24\u7aef\u7684\u5b9a\u4f4d\u70b9\u4e4b\u95f4\u677f\u6750\u4e0d\u8db3\u3002\u8bf7\u51cf\u5c0f\u4e24\u4fa7\u95f4\u8ddd\u6216\u5916\u5f84\u3002";
        m = s.match(/^Positioning mark (BE_TOOL_\d+) is not fully inside its (Top|Right|Bottom|Left) process rail; check its X\/Y insets\.$/);
        if (m) {
            var railSideMap = { Top: "\u4e0a\u8fb9", Right: "\u53f3\u8fb9", Bottom: "\u4e0b\u8fb9", Left: "\u5de6\u8fb9" };
            return "\u5b9a\u4f4d\u70b9 " + m[1] + " \u6ca1\u6709\u5b8c\u5168\u843d\u5728" + (railSideMap[m[2]] || m[2]) + "\u5de5\u827a\u8fb9\u5185\uff0c\u8bf7\u68c0\u67e5\u5176 X/Y \u5185\u8fb9\u8ddd\u3002";
        }
        m = s.match(/^Positioning hole (BE_TOOL_\d+) would not fit inside the rounded outer outline\. Increase the affected hole inset, reduce the hole diameter, or reduce the corner radius\.$/);
        if (m) return "\u5b9a\u4f4d\u70b9 " + m[1] + " \u65e0\u6cd5\u5b8c\u5168\u843d\u5728\u5706\u89d2\u5916\u6846\u5185\u3002\u8bf7\u589e\u5927\u8be5\u5b54\u7684\u5185\u8fb9\u8ddd\u3001\u51cf\u5c0f\u5b9a\u4f4d\u70b9\u5916\u5f84\u6216\u51cf\u5c0f\u5706\u89d2\u534a\u5f84\u3002";
        m = s.match(/^Positioning holes (BE_TOOL_\d+) and (BE_TOOL_\d+) overlap \(center distance (.+) mm is less than hole diameter (.+) mm\)\. Increase the affected hole insets or reduce the hole diameter\.$/);
        if (m) return "\u5b9a\u4f4d\u70b9 " + m[1] + " \u4e0e " + m[2] + " \u91cd\u53e0\uff08\u4e2d\u5fc3\u8ddd " + m[3] + " mm \u5c0f\u4e8e\u5916\u5f84 " + m[4] + " mm\uff09\u3002\u8bf7\u589e\u5927\u76f8\u5173\u5b9a\u4f4d\u5b54\u7684\u5185\u8fb9\u8ddd\u6216\u51cf\u5c0f\u5b9a\u4f4d\u70b9\u5916\u5f84\u3002";
        m = s.match(/^Only (.+) mm of rail material remains around the positioning holes; 0\.5 mm or more is recommended\.$/);
        if (m) return "\u5b9a\u4f4d\u70b9\u5468\u56f4\u7684\u8fb9\u6761\u4f59\u6599\u4ec5 " + m[1] + " mm\uff1b\u5efa\u8bae\u4fdd\u7559\u81f3\u5c11 0.5 mm\u3002";
        return s;
    }


    return { texts: texts, T: T, localizeCore: localizeCore };
})();

if (typeof module !== "undefined" && module.exports &&
    typeof process !== "undefined" && process.versions && process.versions.node) {
    module.exports = BoardEdgeLanguage;
}


/*
 * AD Board Edge Generator
 * Altium Designer 16+ scripting plug-in (JScript).
 *
 * Entry point: OpenBoardEdgeGenerator()
 *
 * The plug-in adds breakaway process rails around the current PCB/panel:
 *   - rewrites the board outline as a rounded rectangle of the requested
 *     outer length, outer width and corner radius,
 *   - places two circular positioning marks per active rail, in the supplied
 *     reference style: a Top Layer copper dot, an enlarged Top Solder mask
 *     opening and a Top Overlay silkscreen ring (no drilled hole),
 *   - writes the outer outline and active rail boundaries on BOTH
 *     Mechanical 1 and the Keep-Out layer (tagged with MiscFlag1=true),
 *   - provides a native, parameter-driven live preview.
 *
 * Geometry/validation: BoardEdgeCore.js. UI strings: BoardEdgeLanguage.js.
 */

var BE_TOOL_PREFIX = "BE_TOOL_";
var BE_EDGE_TRACK_WIDTH = 50000;       // 0.127 mm in internal units (10,000 / mil)
var BE_ARC_STEPS = 12;            // polyline steps per 90 degree outer corner (per layer)
var BE_MARK_RING_SEGMENTS = 96;   // smooth polyline steps for each Top Overlay mark ring
var BE_IMAGE_WIDTH = 640;
var BE_IMAGE_HEIGHT = 694;
var beTracePath = "";
var BE_LANG = "zh";
var beLanguageLoaded = false;
var beKeepOutLayerId = -1;
var beState = {
    plan: null,
    boardAvailable: false,
    populating: false,
    generating: false,
    existingWidth: 0,
    existingHeight: 0,
    existingPadCount: 0,
    existingEdgeTrackCount: 0,
    notice: "",
    noticeFailed: false,
    viewMode: "global",
    focusHoleKey: "",
    hoverKey: "",
    previewHitTargets: [],
    mouseX: null,
    mouseY: null
};

/* ------------------------------------------------------------------------- */
/* Small utilities                                                           */
/* ------------------------------------------------------------------------- */

function beColor(r, g, b) {
    return r + g * 256 + b * 65536;
}

function beFormat(value, decimals) {
    var number = Number(value);
    if (!isFinite(number)) {
        return "--";
    }
    return number.toFixed(decimals);
}

function beTrace(line) {
    if (beTracePath === "") {
        return;
    }
    try {
        var fso = new ActiveXObject("Scripting.FileSystemObject");
        var f = fso.OpenTextFile(beTracePath, 8, true);
        f.WriteLine(String(line));
        f.Close();
    } catch (ignore) {
    }
}

function beTrim(text) {
    return String(text).replace(/^\s+|\s+$/g, "");
}

function beArrayLength(value) {
    return value === null || value === undefined ? 0 : value.length;
}

function beIsFiniteNumber(value) {
    return typeof value === "number" && isFinite(value);
}

function beIndexOf(list, value) {
    for (var i = 0; i < list.length; i++) {
        if (list[i] === value) {
            return i;
        }
    }
    return -1;
}

function beT(key, args) {
    return BoardEdgeLanguage.T(BE_LANG, key, args);
}

function beEdgeModeText(mode) {
    // up/down mode = top/bottom rails (horizontal); left/right mode = left/right rails.
    if (mode === "horizontal") { return beT("modeTB"); }
    if (mode === "vertical") { return beT("modeLR"); }
    if (mode === "all") { return beT("modeAll"); }
    return String(mode);
}

function beEnsureLanguage() {
    if (beLanguageLoaded) {
        return;
    }
    beLanguageLoaded = true;
    beTrace("beEnsureLanguage start");
    try {
        var settings = beSettingsFilePath();
        if (settings === "") {
            return;
        }
        var languageFile = settings.substring(0, settings.lastIndexOf("\\") + 1) + "language.txt";
        var fso = new ActiveXObject("Scripting.FileSystemObject");
        if (fso.FileExists(languageFile)) {
            var file = fso.OpenTextFile(languageFile, 1, false);
            var saved = beTrim(file.ReadAll());
            file.Close();
            if (saved === "en" || saved === "zh") {
                BE_LANG = saved;
            }
        }
    } catch (e) {
        beTrace("beEnsureLanguage: " + e.message);
    }
    beTrace("beEnsureLanguage end lang=" + BE_LANG);
}

function beSaveLanguagePreference() {
    try {
        var settings = beSettingsFilePath();
        if (settings === "") {
            return;
        }
        var languageFile = settings.substring(0, settings.lastIndexOf("\\") + 1) + "language.txt";
        var fso = new ActiveXObject("Scripting.FileSystemObject");
        var file = fso.CreateTextFile(languageFile, true, false);
        file.Write(BE_LANG);
        file.Close();
    } catch (e) {
        beTrace("beSaveLanguagePreference: " + e.message);
    }
}

function beGetKeepOutLayer() {
    if (beKeepOutLayerId < 0) {
        beKeepOutLayerId = String2Layer("Keep Out Layer");
    }
    return beKeepOutLayerId;
}

function beIsEdgeLayer(layer) {
    return layer === eMechanical1 || layer === beGetKeepOutLayer();
}

/* ------------------------------------------------------------------------- */
/* PCB access and generated-object discovery                                 */
/* ------------------------------------------------------------------------- */

function beGetActiveBoard() {
    if (typeof PCBServer === "undefined" || PCBServer === null) {
        return null;
    }
    try {
        return PCBServer.GetCurrentPCBBoard();
    } catch (e) {
        beTrace("beGetActiveBoard: " + e.message);
        return null;
    }
}

function beCollectGeneratedPads(board) {
    var result = [];
    var iterator = board.BoardIterator_Create;
    iterator.AddFilter_ObjectSet(MkSet(ePadObject));
    iterator.AddFilter_AllLayers();
    iterator.AddFilter_Method(eProcessAll);
    var object = iterator.FirstPCBObject;
    while (object !== null) {
        try {
            var name = String(object.Name);
            if (object.IsFreePrimitive && name.indexOf(BE_TOOL_PREFIX) === 0) {
                result.push(object);
            }
        } catch (e) {
            beTrace("beCollectGeneratedPads item: " + e.message);
        }
        object = iterator.NextPCBObject;
    }
    board.BoardIterator_Destroy(iterator);
    return result;
}

function beCollectEdgeTracks(board) {
    var result = [];
    var iterator = board.BoardIterator_Create;
    iterator.AddFilter_ObjectSet(MkSet(eTrackObject));
    iterator.AddFilter_AllLayers();
    iterator.AddFilter_Method(eProcessAll);
    var object = iterator.FirstPCBObject;
    while (object !== null) {
        try {
            if ((beIsEdgeLayer(object.Layer) || object.Layer === eTopOverlay) &&
                object.IsFreePrimitive &&
                object.MiscFlag1 === true) {
                result.push(object);
            }
        } catch (e2) {
            beTrace("beCollectEdgeTracks item: " + e2.message);
        }
        object = iterator.NextPCBObject;
    }
    board.BoardIterator_Destroy(iterator);
    return result;
}

function beReadBoardInfo(board) {
    var br = board.BoardOutline.BoundingRectangle;
    return {
        width: BoardEdgeCore.coordToMm(br.Right - br.Left),
        height: BoardEdgeCore.coordToMm(br.Top - br.Bottom),
        padCount: beCollectGeneratedPads(board).length,
        edgeTrackCount: beCollectEdgeTracks(board).length,
        path: String(board.FileName)
    };
}

/* ------------------------------------------------------------------------- */
/* Per-board settings persistence (best effort)                              */
/* ------------------------------------------------------------------------- */

function beSettingsFilePath() {
    var shell = new ActiveXObject("WScript.Shell");
    var appData = shell.ExpandEnvironmentStrings("%APPDATA%");
    if (appData === "" || appData === "%APPDATA%") {
        return "";
    }
    var fso = new ActiveXObject("Scripting.FileSystemObject");
    var folder = appData + "\\AD-BoardEdge-Generator";
    if (!fso.FolderExists(folder)) {
        fso.CreateFolder(folder);
    }
    return folder + "\\last-settings.txt";
}

function beSaveSettings(board, options) {
    try {
        var path = beSettingsFilePath();
        if (path === "") {
            return;
        }
        var fso = new ActiveXObject("Scripting.FileSystemObject");
        var file = fso.CreateTextFile(path, true, true);
        // schema 6: boardLength / boardWidth are the INNER board size and all
        // 16 per-mark X/Y insets are stored. (schema 5 stored outer sizes.)
        file.WriteLine("schema=6");
        file.WriteLine("boardPath=" + String(board.FileName));
        file.WriteLine("boardLength=" + options.boardLength);
        file.WriteLine("boardWidth=" + options.boardWidth);
        file.WriteLine("cornerRadius=" + options.cornerRadius);
        file.WriteLine("tbRailWidth=" + options.tbRailWidth);
        file.WriteLine("lrRailWidth=" + options.lrRailWidth);
        file.WriteLine("edgeMode=" + options.edgeMode);
        file.WriteLine("holeDiameter=" + options.holeDiameter);
        for (var insetIndex = 0; insetIndex < BoardEdgeCore.INSET_KEYS.length; insetIndex++) {
            var insetKey = BoardEdgeCore.INSET_KEYS[insetIndex];
            file.WriteLine(insetKey + "=" + options[insetKey]);
        }
        file.Close();
    } catch (e) {
        beTrace("beSaveSettings: " + e.message);
    }
}

function beLoadSettings(board) {
    try {
        var path = beSettingsFilePath();
        if (path === "") {
            return null;
        }
        var fso = new ActiveXObject("Scripting.FileSystemObject");
        if (!fso.FileExists(path)) {
            return null;
        }
        // Format -1 (TristateTrue) is required: SaveSettings writes Unicode.
        var file = fso.OpenTextFile(path, 1, false, -1);
        var text = file.ReadAll();
        file.Close();
        // FSO's ReadAll can retain the UTF-16 BOM; remove it before parsing
        // the first "boardPath" key.
        text = text.replace(/^\uFEFF/, "");
        var lines = text.split(/\r?\n/);
        var map = {};
        for (var i = 0; i < lines.length; i++) {
            var line = lines[i];
            var pos = line.indexOf("=");
            if (pos > 0) {
                map[beTrim(line.substring(0, pos))] = line.substring(pos + 1);
            }
        }
        // schema 6 = inner board size. Schema 4/5 stored the OUTER frame size
        // (rails included) and are migrated below. Schema 4 also lacks the
        // perpendicular insets; they fall back to the rail centre in normalize.
        if ((map.schema !== "6" && map.schema !== "5" && map.schema !== "4") ||
            String(map.boardPath || "").toLowerCase() !== String(board.FileName).toLowerCase()) {
            return null;
        }
        var raw = {
            boardLength: map.boardLength,
            boardWidth: map.boardWidth,
            cornerRadius: map.cornerRadius,
            tbRailWidth: map.tbRailWidth,
            lrRailWidth: map.lrRailWidth,
            edgeMode: map.edgeMode,
            holeDiameter: map.holeDiameter
        };
        for (var loadInsetIndex = 0; loadInsetIndex < BoardEdgeCore.INSET_KEYS.length; loadInsetIndex++) {
            var loadInsetKey = BoardEdgeCore.INSET_KEYS[loadInsetIndex];
            raw[loadInsetKey] = map[loadInsetKey];
        }
        if (map.schema === "4" || map.schema === "5") {
            // Old outer size -> new inner size: subtract both rails on the axes
            // that the old mode enabled.
            var oldFlags = BoardEdgeCore.modeFlags({ edgeMode: map.edgeMode });
            var oldLength = BoardEdgeCore.parseFinite(map.boardLength);
            var oldWidth = BoardEdgeCore.parseFinite(map.boardWidth);
            var oldLR = BoardEdgeCore.parseFinite(map.lrRailWidth);
            var oldTB = BoardEdgeCore.parseFinite(map.tbRailWidth);
            if (!isNaN(oldLength) && !isNaN(oldWidth) && !isNaN(oldLR) && !isNaN(oldTB)) {
                raw.boardLength = oldLength - (oldFlags.lrOn ? 2 * oldLR : 0);
                raw.boardWidth = oldWidth - (oldFlags.tbOn ? 2 * oldTB : 0);
            }
        }
        var normalized = BoardEdgeCore.normalizeOptions(raw);
        if (normalized.errors.length > 0) {
            return null;
        }
        return normalized.options;
    } catch (e2) {
        beTrace("beLoadSettings: " + e2.message);
        return null;
    }
}

/* ------------------------------------------------------------------------- */
/* Dialog setup                                                              */
/* ------------------------------------------------------------------------- */

function beStyleDialog() {
    var f = frmBoardEdge;
    f.Color = beColor(241, 245, 249);
    f.pnlHeader.Color = beColor(15, 23, 42);
    f.pnlSettings.Color = beColor(248, 250, 252);
    f.lblTitle.Font.Color = beColor(248, 250, 252);
    f.lblSubtitle.Font.Color = beColor(203, 213, 225);
    f.lblBadge.Font.Color = beColor(125, 211, 252);

    f.lblOuterSection.Font.Color = beColor(13, 116, 100);
    f.lblRailSection.Font.Color = beColor(13, 116, 100);
    f.lblTBInsetSection.Font.Color = beColor(13, 116, 100);
    f.lblLRInsetSection.Font.Color = beColor(13, 116, 100);
    f.lblTBInsetXHeader.Font.Color = beColor(100, 116, 139);
    f.lblTBInsetYHeader.Font.Color = beColor(100, 116, 139);
    f.lblLRInsetXHeader.Font.Color = beColor(100, 116, 139);
    f.lblLRInsetYHeader.Font.Color = beColor(100, 116, 139);
    f.lblHoleSection.Font.Color = beColor(13, 116, 100);
    f.lblDerived.Font.Color = beColor(51, 65, 85);
    f.lblFootnote.Font.Color = beColor(100, 116, 139);
}

function beApplyLanguage() {
    var f = frmBoardEdge;
    var wasPopulating = beState.populating;
    beState.populating = true;
    try {
        f.Caption = beT("windowTitle");
        f.lblTitle.Caption = beT("title");
        f.lblSubtitle.Caption = beT("subtitle");
        f.lblBadge.Caption = beT("badge");
        f.lblOuterSection.Caption = beT("secOuter");
        f.lblLength.Caption = beT("outerLength");
        f.lblWidth.Caption = beT("outerWidth");
        f.lblRadius.Caption = beT("cornerRadius");
        f.lblRailSection.Caption = beT("secRails");
        f.lblEdgeMode.Caption = beT("edgeMode");
        f.lblTBRailWidth.Caption = beT("tbRailWidth");
        f.lblLRRailWidth.Caption = beT("lrRailWidth");
        f.lblTBInsetSection.Caption = beT("tbMarkInsetsTitle");
        f.lblLRInsetSection.Caption = beT("lrMarkInsetsTitle");
        f.lblTBInsetXHeader.Caption = beT("insetXHeader");
        f.lblTBInsetYHeader.Caption = beT("insetYHeader");
        f.lblLRInsetXHeader.Caption = beT("insetXHeader");
        f.lblLRInsetYHeader.Caption = beT("insetYHeader");
        f.lblTopLeftInset.Caption = beT("topLeftInsetLabel");
        f.lblTopRightInset.Caption = beT("topRightInsetLabel");
        f.lblBottomLeftInset.Caption = beT("bottomLeftInsetLabel");
        f.lblBottomRightInset.Caption = beT("bottomRightInsetLabel");
        f.lblLeftTopInset.Caption = beT("leftTopInsetLabel");
        f.lblLeftBottomInset.Caption = beT("leftBottomInsetLabel");
        f.lblRightTopInset.Caption = beT("rightTopInsetLabel");
        f.lblRightBottomInset.Caption = beT("rightBottomInsetLabel");
        f.lblHoleSection.Caption = beT("secHoles");
        f.lblHoleDiameter.Caption = beT("holeDiameter");
        f.lblFootnote.Caption = beT("footnote");
        f.btnGenerate.Caption = beT("generate");
        f.btnClose.Caption = beT("close");
        f.btnLanguage.Caption = beT("languageSwitch");

        var modeIndex = f.cbEdgeMode.ItemIndex;
        if (modeIndex < 0) { modeIndex = 0; }
        f.cbEdgeMode.Items.Clear();
        f.cbEdgeMode.Items.Add(beT("modeTB"));
        f.cbEdgeMode.Items.Add(beT("modeLR"));
        f.cbEdgeMode.Items.Add(beT("modeAll"));
        f.cbEdgeMode.ItemIndex = modeIndex;
    } catch (e) {
        beTrace("beApplyLanguage: " + e.message);
    } finally {
        beState.populating = wasPopulating;
    }
}

function BoardEdgeLanguageClick(Sender) {
    try {
        beEnsureLanguage();
        BE_LANG = BE_LANG === "zh" ? "en" : "zh";
        beSaveLanguagePreference();
        beApplyLanguage();
        beState.notice = "";
        beState.noticeFailed = false;
        beUpdateLivePreview();
    } catch (e) {
        beTrace("BoardEdgeLanguageClick: " + e.message);
    }
}

function bePopulateForm(options) {
    var f = frmBoardEdge;
    beState.populating = true;
    try {
        f.edtLength.Text = beFormat(options.boardLength, 3);
        f.edtWidth.Text = beFormat(options.boardWidth, 3);
        f.edtRadius.Text = beFormat(options.cornerRadius, 3);
        f.edtTBRailWidth.Text = beFormat(options.tbRailWidth, 3);
        f.edtLRRailWidth.Text = beFormat(options.lrRailWidth, 3);
        f.edtTopLeftInset.Text = beFormat(options.topLeftInset, 3);
        f.edtTopLeftYInset.Text = beFormat(options.topLeftYInset, 3);
        f.edtTopRightInset.Text = beFormat(options.topRightInset, 3);
        f.edtTopRightYInset.Text = beFormat(options.topRightYInset, 3);
        f.edtBottomLeftInset.Text = beFormat(options.bottomLeftInset, 3);
        f.edtBottomLeftYInset.Text = beFormat(options.bottomLeftYInset, 3);
        f.edtBottomRightInset.Text = beFormat(options.bottomRightInset, 3);
        f.edtBottomRightYInset.Text = beFormat(options.bottomRightYInset, 3);
        f.edtLeftTopXInset.Text = beFormat(options.leftTopXInset, 3);
        f.edtLeftTopInset.Text = beFormat(options.leftTopInset, 3);
        f.edtLeftBottomXInset.Text = beFormat(options.leftBottomXInset, 3);
        f.edtLeftBottomInset.Text = beFormat(options.leftBottomInset, 3);
        f.edtRightTopXInset.Text = beFormat(options.rightTopXInset, 3);
        f.edtRightTopInset.Text = beFormat(options.rightTopInset, 3);
        f.edtRightBottomXInset.Text = beFormat(options.rightBottomXInset, 3);
        f.edtRightBottomInset.Text = beFormat(options.rightBottomInset, 3);
        f.edtHoleDiameter.Text = beFormat(options.holeDiameter, 3);
        f.cbEdgeMode.ItemIndex = beIndexOf(BoardEdgeCore.EDGE_MODES, options.edgeMode);
    } finally {
        beState.populating = false;
    }
}

function beReadOptionsFromForm() {
    var f = frmBoardEdge;
    var edgeMode = f.cbEdgeMode.ItemIndex >= 0 && f.cbEdgeMode.ItemIndex < BoardEdgeCore.EDGE_MODES.length ?
        BoardEdgeCore.EDGE_MODES[f.cbEdgeMode.ItemIndex] : "__invalid__";
    return {
        boardLength: f.edtLength.Text,
        boardWidth: f.edtWidth.Text,
        cornerRadius: f.edtRadius.Text,
        tbRailWidth: f.edtTBRailWidth.Text,
        lrRailWidth: f.edtLRRailWidth.Text,
        edgeMode: edgeMode,
        holeDiameter: f.edtHoleDiameter.Text,
        topLeftInset: f.edtTopLeftInset.Text,
        topLeftYInset: f.edtTopLeftYInset.Text,
        topRightInset: f.edtTopRightInset.Text,
        topRightYInset: f.edtTopRightYInset.Text,
        bottomLeftInset: f.edtBottomLeftInset.Text,
        bottomLeftYInset: f.edtBottomLeftYInset.Text,
        bottomRightInset: f.edtBottomRightInset.Text,
        bottomRightYInset: f.edtBottomRightYInset.Text,
        leftTopXInset: f.edtLeftTopXInset.Text,
        leftTopInset: f.edtLeftTopInset.Text,
        leftBottomXInset: f.edtLeftBottomXInset.Text,
        leftBottomInset: f.edtLeftBottomInset.Text,
        rightTopXInset: f.edtRightTopXInset.Text,
        rightTopInset: f.edtRightTopInset.Text,
        rightBottomXInset: f.edtRightBottomXInset.Text,
        rightBottomInset: f.edtRightBottomInset.Text
    };
}

var BE_HORIZONTAL_MODE_CONTROLS = [
    "lblTBRailWidth", "edtTBRailWidth", "lblTBRailWidthUnit",
    "lblTBInsetSection", "lblTBInsetXHeader", "lblTBInsetYHeader",
    "lblTopLeftInset", "edtTopLeftInset", "edtTopLeftYInset",
    "lblTopRightInset", "edtTopRightInset", "edtTopRightYInset",
    "lblBottomLeftInset", "edtBottomLeftInset", "edtBottomLeftYInset",
    "lblBottomRightInset", "edtBottomRightInset", "edtBottomRightYInset"
];
var BE_VERTICAL_MODE_CONTROLS = [
    "lblLRRailWidth", "edtLRRailWidth", "lblLRRailWidthUnit",
    "lblLRInsetSection", "lblLRInsetXHeader", "lblLRInsetYHeader",
    "lblLeftTopInset", "edtLeftTopXInset", "edtLeftTopInset",
    "lblLeftBottomInset", "edtLeftBottomXInset", "edtLeftBottomInset",
    "lblRightTopInset", "edtRightTopXInset", "edtRightTopInset",
    "lblRightBottomInset", "edtRightBottomXInset", "edtRightBottomInset"
];

function beSetFormControlsVisible(names, visible) {
    var f = frmBoardEdge;
    for (var i = 0; i < names.length; i++) {
        try {
            f[names[i]].Visible = visible;
        } catch (e) {
            beTrace("visibility " + names[i] + ": " + e.message);
        }
    }
}

function beUpdateModeVisibility(edgeMode) {
    // up/down mode (horizontal): top/bottom rails + the four top/bottom-rail marks.
    // left/right mode (vertical): left/right rails + the four left/right-rail marks.
    var showHorizontal = edgeMode === "horizontal" || edgeMode === "all";
    var showVertical = edgeMode === "vertical" || edgeMode === "all";
    beSetFormControlsVisible(BE_HORIZONTAL_MODE_CONTROLS, showHorizontal);
    beSetFormControlsVisible(BE_VERTICAL_MODE_CONTROLS, showVertical);
}

function beInitializeDialog() {
    beTrace("beInitializeDialog start");
    var board = beGetActiveBoard();
    var defaults = BoardEdgeCore.defaultOptions();
    beState.notice = "";
    beState.noticeFailed = false;
    beState.populating = false;
    beState.generating = false;
    beState.viewMode = "global";
    beState.focusHoleKey = "";
    beState.hoverKey = "";
    beState.previewHitTargets = [];
    beState.mouseX = null;
    beState.mouseY = null;

    if (board === null) {
        beState.boardAvailable = false;
        beState.existingWidth = 0;
        beState.existingHeight = 0;
        beState.existingPadCount = 0;
        beState.existingEdgeTrackCount = 0;
        bePopulateForm(defaults);
        beTrace("populated defaults no board");
        beUpdateLivePreview();
        beTrace("updated preview no board");
        return;
    }

    var info = beReadBoardInfo(board);
    beState.boardAvailable = true;
    beState.existingWidth = info.width;
    beState.existingHeight = info.height;
    beState.existingPadCount = info.padCount;
    beState.existingEdgeTrackCount = info.edgeTrackCount;
    beTrace("init board=" + info.path + " size=" + info.width + "x" + info.height +
        " pads=" + info.padCount + " guides=" + info.edgeTrackCount);

    var options = beLoadSettings(board);
    if (options === null) {
        options = BoardEdgeCore.defaultOptions();
        if (info.padCount > 0 || info.edgeTrackCount > 0) {
            // The current outline already includes generated rails. Do not
            // expand it a second time when the dialog is reopened: the new
            // inputs are the INNER board size, so subtract the rails that the
            // default mode enables from the existing (outer) outline.
            var defaultFlags = BoardEdgeCore.modeFlags(options);
            options.boardLength = info.width -
                (defaultFlags.lrOn ? 2 * options.lrRailWidth : 0);
            options.boardWidth = info.height -
                (defaultFlags.tbOn ? 2 * options.tbRailWidth : 0);
            if (options.boardLength <= 0) { options.boardLength = info.width; }
            if (options.boardWidth <= 0) { options.boardWidth = info.height; }
        } else {
            // First run: the existing PCB/array is the inner board; the
            // default rails are added OUTSIDE it (outer = inner + rails).
            options.boardLength = info.width;
            options.boardWidth = info.height;
        }
    }
    bePopulateForm(options);
    beTrace("populated form");
    beUpdateLivePreview();
    beTrace("updated preview");
}

/* ------------------------------------------------------------------------- */
/* Preview rendering (native VCL TCanvas on a TImage bitmap)                */
/* ------------------------------------------------------------------------- */

function beFillRect(canvas, x1, y1, x2, y2, color) {
    canvas.Brush.Style = 0;
    canvas.Brush.Color = color;
    canvas.Pen.Style = 0;
    canvas.Pen.Color = color;
    canvas.Pen.Width = 1;
    canvas.Rectangle(Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2));
}

function beStrokeRect(canvas, x1, y1, x2, y2, color, width, style) {
    canvas.Brush.Style = 1;
    canvas.Pen.Style = style || 0;
    canvas.Pen.Color = color;
    canvas.Pen.Width = width;
    canvas.Rectangle(Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2));
    canvas.Pen.Style = 0;
}

function beStrokeLine(canvas, x1, y1, x2, y2, color, width, style) {
    canvas.Pen.Style = style || 0;
    canvas.Pen.Color = color;
    canvas.Pen.Width = width;
    canvas.MoveTo(Math.round(x1), Math.round(y1));
    canvas.LineTo(Math.round(x2), Math.round(y2));
    canvas.Pen.Style = 0;
}

function beFillCircle(canvas, cx, cy, radius, fillColor, penColor, penWidth) {
    canvas.Brush.Style = 0;
    canvas.Brush.Color = fillColor;
    canvas.Pen.Style = 0;
    canvas.Pen.Color = penColor;
    canvas.Pen.Width = penWidth || 1;
    canvas.Ellipse(Math.round(cx - radius), Math.round(cy - radius),
        Math.round(cx + radius), Math.round(cy + radius));
}

function beStrokeCircle(canvas, cx, cy, radius, color, width) {
    canvas.Brush.Style = 1;
    canvas.Pen.Style = 0;
    canvas.Pen.Color = color;
    canvas.Pen.Width = width;
    canvas.Ellipse(Math.round(cx - radius), Math.round(cy - radius),
        Math.round(cx + radius), Math.round(cy + radius));
}

function beSetCanvasFont(canvas, size, bold, color) {
    canvas.Font.Name = BE_LANG === "zh" ? "Microsoft YaHei UI" : "Segoe UI";
    canvas.Font.Size = size;
    canvas.Font.Style = bold ? 1 : 0;
    canvas.Font.Color = color;
    // Make TextOut transparent; labels that need a backing fill draw it first.
    canvas.Brush.Style = 1;
}

/*
 * Interactive preview support.
 *
 * Every draw records the clickable regions it just painted (holes, the inset
 * table rows and, while zoomed, the parameter card). Mouse handling then
 * hit-tests the pixels that are actually on screen instead of duplicating
 * the layout geometry. A clicked hole switches the same preview bitmap to a
 * zoomed local view; clicking anywhere outside that local view returns to
 * the global preview.
 */
function beHoleKey(hole) {
    return hole.edge + ":" + hole.endName;
}

function beHoleLabelKey(hole) {
    if (hole.edge === "top") {
        return hole.endName === "start" ? "topLeftInsetLabel" : "topRightInsetLabel";
    }
    if (hole.edge === "bottom") {
        return hole.endName === "start" ? "bottomLeftInsetLabel" : "bottomRightInsetLabel";
    }
    if (hole.edge === "left") {
        return hole.endName === "start" ? "leftTopInsetLabel" : "leftBottomInsetLabel";
    }
    return hole.endName === "start" ? "rightTopInsetLabel" : "rightBottomInsetLabel";
}

function beFindHoleByKey(plan, key) {
    for (var i = 0; i < plan.holes.length; i++) {
        if (beHoleKey(plan.holes[i]) === key) {
            return plan.holes[i];
        }
    }
    return null;
}

function beAddHitTarget(target) {
    beState.previewHitTargets.push(target);
}

function beHitTestPreview(x, y) {
    var targets = beState.previewHitTargets;
    for (var i = targets.length - 1; i >= 0; i--) {
        var t = targets[i];
        if (t.shape === "circle") {
            var dx = x - t.cx;
            var dy = y - t.cy;
            if (dx * dx + dy * dy <= t.r * t.r) {
                return t;
            }
        } else if (x >= t.x1 && x <= t.x2 && y >= t.y1 && y <= t.y2) {
            return t;
        }
    }
    return null;
}

/*
 * Clip a pixel-space line segment against an axis-aligned rectangle using
 * Liang-Barsky. Returns [x1, y1, x2, y2] or null when nothing is visible.
 * The zoomed view uses this instead of canvas clipping so it works with the
 * plain VCL TCanvas available in Altium Designer 16+ script forms.
 */
function beClipLineSegment(x1, y1, x2, y2, minX, minY, maxX, maxY) {
    var dx = x2 - x1;
    var dy = y2 - y1;
    var t0 = 0;
    var t1 = 1;
    var p = [-dx, dx, -dy, dy];
    var q = [x1 - minX, maxX - x1, y1 - minY, maxY - y1];
    for (var i = 0; i < 4; i++) {
        if (p[i] === 0) {
            if (q[i] < 0) {
                return null;
            }
        } else {
            var r = q[i] / p[i];
            if (p[i] < 0) {
                if (r > t1) { return null; }
                if (r > t0) { t0 = r; }
            } else {
                if (r < t0) { return null; }
                if (r < t1) { t1 = r; }
            }
        }
    }
    return [x1 + t0 * dx, y1 + t0 * dy, x1 + t1 * dx, y1 + t1 * dy];
}

function beDrawPreview(plan) {
    var f = frmBoardEdge;
    var bmp = f.imgPreview.Picture.Bitmap;
    bmp.Width = BE_IMAGE_WIDTH;
    bmp.Height = BE_IMAGE_HEIGHT;
    var c = bmp.Canvas;
    var o = plan.options;
    // Draw the real OUTER frame: inner board size + active rails.
    var W = plan.outerWidth;
    var H = plan.outerHeight;
    var Wpx = BE_IMAGE_WIDTH;
    var Hpx = BE_IMAGE_HEIGHT;

    var bg = beColor(11, 18, 32);
    var text = beColor(226, 232, 240);
    var muted = beColor(148, 163, 184);
    var accent = beColor(125, 211, 252);
    var gold = beColor(246, 196, 83);
    var white = beColor(248, 250, 252);
    var railFill = beColor(23, 75, 65);
    var innerFill = beColor(10, 42, 37);
    var boardFill = beColor(14, 52, 45);
    var ghost = beColor(100, 116, 139);
    var dimColor = beColor(125, 145, 170);
    var danger = beColor(248, 113, 113);
    var tagBg = bg;
    // Reference positioning-mark colors: Top Layer copper is red, Top Solder
    // opening is purple, Top Overlay ring is yellow (Altium default palette).
    var markCopper = beColor(255, 0, 0);
    var markMask = beColor(128, 0, 128);
    var markSilk = beColor(255, 255, 0);

    c.Lock;
    try {
        beFillRect(c, 0, 0, Wpx, Hpx, bg);

        // This draw starts a new interactive snapshot. While a hole is
        // selected and still exists in a valid plan, render the zoomed local
        // view instead of the global overview (same bitmap, same heading).
        beState.previewHitTargets = [];
        var zoomHole = null;
        if (plan.ok && beState.focusHoleKey !== "") {
            zoomHole = beFindHoleByKey(plan, beState.focusHoleKey);
            if (zoomHole === null) {
                // The active mode no longer contains this mark: go back to
                // the global preview and forget the stale selection.
                beState.focusHoleKey = "";
                beState.hoverKey = "";
            }
        }
        if (zoomHole !== null) {
            beState.viewMode = "zoom";
            beDrawZoomPreview(c, plan, zoomHole);
            return;
        }
        beState.viewMode = "global";

        // In-preview heading.
        beSetCanvasFont(c, 11, true, text);
        c.TextOut(22, 14, beT("previewTitle"));
        beSetCanvasFont(c, 8, false, muted);
        var headingRight = beT("previewFrame", [beFormat(W, 2), beFormat(H, 2),
            beFormat(o.cornerRadius, 2)]) + "   |   M1 + KO";
        c.TextOut(Wpx - 22 - c.TextWidth(headingRight), 18, headingRight);
        c.TextOut(22, 38, beT("previewLegend"));
        c.TextOut(22, 54, beT("previewLegend2"));
        c.TextOut(22, 70, beT("previewModes", [beEdgeModeText(o.edgeMode)]));

        if (W <= 0 || H <= 0 || plan.outline.length === 0) {
            beSetCanvasFont(c, 14, false, muted);
            c.TextOut(160, 260, beT("previewNoDims"));
            return;
        }

        var R = o.cornerRadius;
        if (R < 0) { R = 0; }
        if (R > Math.min(W, H) / 2) { R = Math.min(W, H) / 2; }

        // Keep room above and to the right for real dimension lines.
        var areaLeft = 64;
        var areaTop = 118;
        var areaWidth = 478;
        var areaHeight = 342;
        var scale = Math.min(areaWidth / W, areaHeight / H);
        var frameW = W * scale;
        var frameH = H * scale;
        var ox = areaLeft + (areaWidth - frameW) / 2;
        var oy = areaTop + (areaHeight - frameH) / 2;
        var radiusPx = R * scale;
        var rightEdge = ox + frameW;
        var bottomEdge = oy + frameH;
        var midX = ox + frameW / 2;
        var midY = oy + frameH / 2;
        var flags = BoardEdgeCore.modeFlags(o);
        var L = plan.layout;

        function sx(mm) { return ox + mm * scale; }
        function sy(mm) { return oy + (H - mm) * scale; }

        function drawTagCentered(cx, cy, value, color, noFill, fontSize) {
            beSetCanvasFont(c, fontSize || 8, false, color);
            var tw = c.TextWidth(value);
            var th = c.TextHeight(value);
            if (th < 8) { th = 13; }
            var x = Math.round(cx - tw / 2);
            var y = Math.round(cy - th / 2);
            if (!noFill) {
                beFillRect(c, x - 3, y - 1, x + tw + 3, y + th + 1, tagBg);
            }
            c.Brush.Style = 1;
            c.Font.Color = color;
            c.TextOut(x, y, value);
            return tw;
        }

        function drawTagRightAligned(rightBound, cy, value, color) {
            beSetCanvasFont(c, 8, false, color);
            var tw = c.TextWidth(value);
            drawTagLeft(rightBound - tw, cy, value, color);
        }

        function drawTagLeft(x, cy, value, color) {
            beSetCanvasFont(c, 8, false, color);
            var tw = c.TextWidth(value);
            var th = c.TextHeight(value);
            if (th < 8) { th = 13; }
            var y = Math.round(cy - th / 2);
            beFillRect(c, x - 3, y - 1, x + tw + 3, y + th + 1, tagBg);
            c.Brush.Style = 1;
            c.Font.Color = color;
            c.TextOut(Math.round(x), y, value);
            return tw;
        }

        function tick(x, y, color) {
            beStrokeLine(c, x - 3, y + 3, x + 3, y - 3, color || dimColor, 1, 0);
        }

        function drawOuterDimensions() {
            // Outer length: dimension line above the rounded frame.
            var dimY = oy - 32;
            beStrokeLine(c, ox, oy - 5, ox, dimY - 3, dimColor, 1, 0);
            beStrokeLine(c, rightEdge, oy - 5, rightEdge, dimY - 3, dimColor, 1, 0);
            beStrokeLine(c, ox, dimY, rightEdge, dimY, dimColor, 1, 0);
            tick(ox, dimY);
            tick(rightEdge, dimY);
            drawTagCentered(midX, dimY, beT("dimLength", [beFormat(W, 2)]), accent);

            // Outer width: vertical line to the right, horizontal text.
            var dimX = rightEdge + 17;
            beStrokeLine(c, rightEdge + 5, oy, dimX + 4, oy, dimColor, 1, 0);
            beStrokeLine(c, rightEdge + 5, bottomEdge, dimX + 4, bottomEdge, dimColor, 1, 0);
            beStrokeLine(c, dimX, oy, dimX, bottomEdge, dimColor, 1, 0);
            tick(dimX, oy);
            tick(dimX, bottomEdge);
            var widthText = beT("dimWidth", [beFormat(H, 2)]);
            beSetCanvasFont(c, 8, false, accent);
            var widthTextW = c.TextWidth(widthText);
            var tx = dimX + 7;
            if (tx + widthTextW > Wpx - 3) {
                tx = Wpx - 3 - widthTextW;
            }
            drawTagLeft(tx, midY, widthText, accent);
        }

        function drawRailWidthLabels() {
            var tbWpx = Math.max(0, o.tbRailWidth) * scale;
            var lrWpx = Math.max(0, o.lrRailWidth) * scale;
            if (flags.tbOn && o.tbRailWidth > 0) {
                var tbY = flags.topOn ? oy + tbWpx / 2 : bottomEdge - tbWpx / 2;
                drawTagCentered(midX, tbY, beT("railWidthTB", [beFormat(o.tbRailWidth, 2)]), text, true, 7);
            }
            if (flags.lrOn && o.lrRailWidth > 0) {
                var lrY = bottomEdge - (flags.bottomOn ? tbWpx : 0) - 17;
                drawTagCentered(midX, lrY, beT("railWidthLR", [beFormat(o.lrRailWidth, 2)]), text, true, 7);
            }
        }

        /*
         * Inner board length / width: dimension lines across the clear board
         * area (between the rails). Outer length / width are dimensioned
         * outside the frame by drawOuterDimensions().
         */
        function drawInnerDimensions() {
            if (!L) {
                return;
            }
            var innerColor = beColor(134, 239, 172);
            var ix1 = sx(L.innerLeft);
            var ix2 = sx(L.innerRight);
            var iyTop = sy(L.innerTop);
            var iyBottom = sy(L.innerBottom);
            var ixMid = (ix1 + ix2) / 2;
            var iyMid = (iyTop + iyBottom) / 2;
            if (ix2 - ix1 > 8) {
                beStrokeLine(c, ix1, iyMid, ix2, iyMid, innerColor, 1, 0);
                tick(ix1, iyMid, innerColor);
                tick(ix2, iyMid, innerColor);
                drawTagCentered(ixMid, iyMid,
                    beT("dimInnerLength", [beFormat(o.boardLength, 2)]), innerColor);
            }
            if (iyBottom - iyTop > 8) {
                beStrokeLine(c, ixMid, iyTop, ixMid, iyBottom, innerColor, 1, 0);
                tick(ixMid, iyTop, innerColor);
                tick(ixMid, iyBottom, innerColor);
                drawTagLeft(ixMid + 8, iyMid - 22,
                    beT("dimInnerWidth", [beFormat(o.boardWidth, 2)]), innerColor);
            }
        }

        /*
         * Instead of 16 dimension labels around the frame (which collide for
         * many sizes), every mark gets a numbered badge and a compact inset
         * table below the drawing lists its X (left/right) and Y (top/bottom)
         * values. The layout is deterministic and does not overlap anywhere.
         */
        function drawNumberBadge(cx, cy, number, radius, fontSize) {
            beFillCircle(c, cx, cy, radius, accent, accent, 1);
            beSetCanvasFont(c, fontSize, true, bg);
            var s = String(number);
            var nw = c.TextWidth(s);
            var nh = c.TextHeight(s);
            if (nh < 8) { nh = 10; }
            c.TextOut(Math.round(cx - nw / 2), Math.round(cy - nh / 2), s);
        }

        function drawHoleBadges(holeRadiusPx) {
            if (!isFinite(holeRadiusPx) || holeRadiusPx < 0) {
                holeRadiusPx = 0;
            }
            var badgeR = 8;
            for (var hb = 0; hb < plan.holes.length; hb++) {
                var hole = plan.holes[hb];
                var hx = sx(hole.x);
                var hy = sy(hole.y);
                var bx = hx;
                var by = hy;
                if (hole.edge === "top" || hole.edge === "bottom") {
                    // Slide the badge along the rail toward the middle so the
                    // two badges in a corner (top-rail + side-rail) never meet.
                    bx = hole.xFromLeft ? hx + holeRadiusPx + 12 : hx - holeRadiusPx - 12;
                } else {
                    by = hole.yFromTop ? hy + holeRadiusPx + 12 : hy - holeRadiusPx - 12;
                }
                drawNumberBadge(bx, by, hole.index, badgeR, 7);
                var badgeKey = beHoleKey(hole);
                if (beState.hoverKey === badgeKey) {
                    beStrokeCircle(c, bx, by, badgeR + 3, accent, 2);
                }
                beAddHitTarget({
                    kind: "hole", key: badgeKey, shape: "circle",
                    cx: bx, cy: by, r: badgeR + 3
                });
            }
        }

        function drawInsetTable() {
            var n = plan.holes.length;
            if (n === 0) {
                return;
            }
            var tableTopPx = 468;
            beSetCanvasFont(c, 8, true, accent);
            c.TextOut(22, tableTopPx, beT("insetTableTitle"));
            // Click affordance: right-aligned hint on the table title line.
            var tableHint = beT("insetTableHint");
            beSetCanvasFont(c, 8, false, accent);
            c.TextOut(Wpx - 22 - c.TextWidth(tableHint), tableTopPx, tableHint);
            beStrokeLine(c, 22, tableTopPx + 17, Wpx - 22, tableTopPx + 17, dimColor, 1, 0);
            var twoCols = n > 4;
            var rows = twoCols ? Math.ceil(n / 2) : n;
            for (var ti = 0; ti < n; ti++) {
                var hole = plan.holes[ti];
                var col = (twoCols && ti >= rows) ? 1 : 0;
                var row = (twoCols && ti >= rows) ? ti - rows : ti;
                var rowX = 22 + col * 302;
                var rowY = tableTopPx + 26 + row * 24;
                var rowKey = beHoleKey(hole);
                var rowHover = beState.hoverKey === rowKey;
                var rowWidth = twoCols ? 292 : 594;
                if (rowHover) {
                    beFillRoundShape(c, rowX - 4, rowY - 5, rowX - 4 + rowWidth,
                        rowY + 19, 4, true, beColor(30, 45, 68));
                }
                beAddHitTarget({
                    kind: "hole", key: rowKey, shape: "rect",
                    x1: rowX - 4, y1: rowY - 5, x2: rowX - 4 + rowWidth, y2: rowY + 19
                });
                drawNumberBadge(rowX + 8, rowY + 8, hole.index, 7, 7);
                beSetCanvasFont(c, 8, false, rowHover ? white : text);
                var lineText = beT(beHoleLabelKey(hole)) +
                    "    X " + beFormat(o[hole.xInsetKey], 2) +
                    "    Y " + beFormat(o[hole.yInsetKey], 2);
                c.TextOut(rowX + 21, rowY, lineText);
            }
        }

        // Previous outline extents (centred reference frame), shown as a ghost.
        if (beState.boardAvailable && beState.existingWidth > 0 && beState.existingHeight > 0) {
            var ghostLeft = (W - beState.existingWidth) / 2;
            var ghostBottom = (H - beState.existingHeight) / 2;
            var gx1 = ox + ghostLeft * scale;
            var gx2 = ox + (ghostLeft + beState.existingWidth) * scale;
            var gy1 = oy + (H - (ghostBottom + beState.existingHeight)) * scale;
            var gy2 = oy + (H - ghostBottom) * scale;
            if (gx1 >= 2 && gy1 >= 57 && gx2 <= Wpx - 2 && gy2 <= areaTop + areaHeight + 30 &&
                (Math.abs(gx1 - ox) > 0.5 || Math.abs(gy1 - oy) > 0.5 ||
                    Math.abs(gx2 - rightEdge) > 0.5 || Math.abs(gy2 - bottomEdge) > 0.5)) {
                beStrokeRect(c, gx1, gy1, gx2, gy2, ghost, 1, 2);
            }
        }

        // Outer panel body and, when safely inside, the darker working area.
        beFillRoundShape(c, ox, oy, rightEdge, bottomEdge, radiusPx, R > 0, railFill);
        var overlayInner = false;
        if (L !== null && L !== undefined && L.tbOn && L.lrOn &&
            L.topOn && L.bottomOn && L.leftOn && L.rightOn) {
            var minMargin = Math.min(L.innerLeft, W - L.innerRight, L.innerBottom, H - L.innerTop);
            if (minMargin > 0.001 && R <= minMargin + 0.0001) {
                overlayInner = true;
            }
        }
        if (overlayInner) {
            beFillRect(c, sx(L.innerLeft), sy(L.innerTop), sx(L.innerRight), sy(L.innerBottom), innerFill);
        } else {
            beFillRoundShape(c, ox, oy, rightEdge, bottomEdge, radiusPx, R > 0, boardFill);
        }

        // Gold outer edge and cyan dashed inner rail boundaries.
        beStrokeRoundShape(c, ox, oy, rightEdge, bottomEdge, radiusPx, R > 0, gold, 3);
        for (var b = 0; b < plan.breakLines.length; b++) {
            var bl = plan.breakLines[b];
            beStrokeLine(c, sx(bl.x1), sy(bl.y1), sx(bl.x2), sy(bl.y2), accent, 2, 2);
        }

        // Engineering dimensions and parameter labels drawn directly on the drawing.
        drawOuterDimensions();
        drawRailWidthLabels();
        drawInnerDimensions();

        // Positioning marks in the supplied reference style: yellow Top
        // Overlay ring / purple Top Solder opening / red Top Layer copper dot.
        var holeRadiusPx = o.holeDiameter / 2 * scale;
        if (holeRadiusPx > 0.3 && isFinite(holeRadiusPx)) {
            var markStyle = BoardEdgeCore.TOOL_STYLE;
            var markWidthPx = Math.max(1, Math.round(holeRadiusPx * 2 * markStyle.ringWidthRatio));
            for (var h = 0; h < plan.holes.length; h++) {
                var markX = sx(plan.holes[h].x);
                var markY = sy(plan.holes[h].y);
                beFillCircle(c, markX, markY, holeRadiusPx * markStyle.maskRatio,
                    markMask, markMask, 1);
                beFillCircle(c, markX, markY, holeRadiusPx * markStyle.copperRatio,
                    markCopper, markCopper, 1);
                beStrokeCircle(c, markX, markY, Math.max(0, holeRadiusPx - markWidthPx / 2),
                    markSilk, markWidthPx);
                var markKey = beHoleKey(plan.holes[h]);
                if (beState.hoverKey === markKey) {
                    beStrokeCircle(c, markX, markY, holeRadiusPx + 5.5, accent, 2);
                }
                // Generous invisible hit radius so even a 2 mm mark is easy
                // to click in the overview.
                beAddHitTarget({
                    kind: "hole", key: markKey, shape: "circle",
                    cx: markX, cy: markY, r: Math.max(10, holeRadiusPx * 1.25)
                });
            }
        }

        drawHoleBadges(holeRadiusPx);
        drawInsetTable();

        // Footer: live values and optional warning/error text.
        var footerY = (plan.warnings.length > 0 && plan.ok) ? Hpx - 47 : Hpx - 27;
        beSetCanvasFont(c, 8, false, muted);
        if (!plan.ok) {
            beSetCanvasFont(c, 8, false, danger);
            var errorText = beT("previewNotReady", [plan.errors[0]]);
            if (errorText.length > 112) {
                errorText = errorText.substring(0, 109) + "...";
            }
            c.TextOut(22, footerY, errorText);
        } else {
            var footer = beT("previewFooter", [
                plan.holes.length, beFormat(o.holeDiameter, 2),
                beFormat(scale, 2)
            ]);
            c.TextOut(22, footerY, footer);
        }
        if (plan.warnings.length > 0 && plan.ok) {
            beSetCanvasFont(c, 8, false, beColor(251, 191, 36));
            var warnText = beT("previewWarn", [plan.warnings[0]]);
            if (warnText.length > 112) {
                warnText = warnText.substring(0, 109) + "...";
            }
            c.TextOut(22, footerY + 18, warnText);
        }
    } finally {
        c.Unlock;
        f.imgPreview.Repaint();
    }
}

/*
 * Local zoom view for one positioning mark (same 640x694 preview bitmap).
 *
 * The crop is anchored to the outer-frame edges nearest to the selected mark
 * (left/right and top/bottom) so the X/Y inset dimensions are visible together
 * with the mark itself. Fills, outlines and rail boundaries are clipped to the
 * zoom viewport geometrically, and a parameter card below the viewport repeats
 * every live value for the selected mark.
 */
function beDrawZoomPreview(c, plan, hole) {
    var Wpx = BE_IMAGE_WIDTH;
    var Hpx = BE_IMAGE_HEIGHT;
    var o = plan.options;
    var W = plan.outerWidth;
    var H = plan.outerHeight;
    var L = plan.layout;
    var text = beColor(226, 232, 240);
    var muted = beColor(148, 163, 184);
    var accent = beColor(125, 211, 252);
    var gold = beColor(246, 196, 83);
    var green = beColor(134, 239, 172);
    var white = beColor(248, 250, 252);
    var bg = beColor(11, 18, 32);
    var zoomBg = beColor(8, 14, 25);
    var railFill = beColor(23, 75, 65);
    var innerFill = beColor(10, 42, 37);
    var boardFill = beColor(14, 52, 45);
    var markCopper = beColor(255, 0, 0);
    var markMask = beColor(128, 0, 128);
    var markSilk = beColor(255, 255, 0);
    var cardBg = beColor(17, 29, 47);
    var cardBorder = beColor(51, 65, 85);
    var tileBg = beColor(24, 39, 61);
    var tileBorder = beColor(38, 55, 80);

    var R = o.cornerRadius;
    if (R < 0) { R = 0; }
    if (R > Math.min(W, H) / 2) { R = Math.min(W, H) / 2; }
    var d = o.holeDiameter;
    var rMm = d / 2;
    var holeK = beHoleKey(hole);
    var holeLabel = beT(beHoleLabelKey(hole));
    var insetX = hole.xFromLeft ? hole.x : W - hole.x;
    var insetY = hole.yFromTop ? H - hole.y : hole.y;
    var xSideName = hole.xFromLeft ? beT("railLeft") : beT("railRight");
    var ySideName = hole.yFromTop ? beT("railTop") : beT("railBottom");
    var ownRailWidth = plan.edges[hole.edge].railWidth;
    var ownRailName = hole.edge === "top" ? beT("railTop") :
        hole.edge === "bottom" ? beT("railBottom") :
        hole.edge === "left" ? beT("railLeft") : beT("railRight");

    /* ---- Choose the local crop and map millimetres to viewport pixels ---- */
    var vpLeft = 22;
    var vpTop = 96;
    var vpWidth = 596;
    var vpHeight = 372;
    var vpRight = vpLeft + vpWidth;
    var vpBottom = vpTop + vpHeight;
    // Keep the selected mark at ~62% of the crop (measured from its nearest
    // outer edge) with enough room on the interior side for its dimension
    // labels. This keeps the zoom factor roughly constant for small insets
    // while still following a mark that was moved deep into the board.
    var spanX = Math.max(22, insetX + Math.max(insetX * 0.6, d * 2 + 6),
        d * 5, R * 2 + d * 2);
    var spanY = Math.max(16, insetY + Math.max(insetY * 0.6, d * 2 + 6),
        d * 5, R * 2 + d * 2);
    if (hole.edge === "top" || hole.edge === "bottom") {
        spanY = Math.max(spanY, ownRailWidth + d * 2 + 2);
    } else {
        spanX = Math.max(spanX, ownRailWidth + d * 2 + 2);
    }
    if (spanX > W) { spanX = W; }
    if (spanY > H) { spanY = H; }
    var padX = 46;
    var padY = 36;
    var scale = Math.min((vpWidth - 2 * padX) / spanX, (vpHeight - 2 * padY) / spanY);
    var usedW = spanX * scale;
    var usedH = spanY * scale;
    var regionLeft = hole.xFromLeft ? 0 : W - spanX;
    var regionTop = hole.yFromTop ? H : spanY;
    var originX = vpLeft + (vpWidth - usedW) / 2;
    var originY = vpTop + (vpHeight - usedH) / 2;
    var globalScale = Math.min(478 / W, 342 / H);
    var factor = globalScale > 0 ? scale / globalScale : 0;

    function zx(mm) { return originX + (mm - regionLeft) * scale; }
    function zy(mm) { return originY + (regionTop - mm) * scale; }

    function tickZ(x, y, color) {
        beStrokeLine(c, x - 3, y + 3, x + 3, y - 3, color, 1, 0);
    }

    function zTag(x, y, value, color, size, bold, align) {
        beSetCanvasFont(c, size || 8, !!bold, color);
        var tw = c.TextWidth(value);
        var th = c.TextHeight(value);
        if (th < 8) { th = 13; }
        if (align === "center") { x = x - tw / 2; }
        else if (align === "right") { x = x - tw; }
        x = Math.round(x);
        y = Math.round(y);
        // Tag backgrounds use the viewport colour so they cleanly mask the
        // lines running underneath the dimension text.
        beFillRect(c, x - 3, y - 1, x + tw + 3, y + th + 1, zoomBg);
        c.Brush.Style = 1;
        c.Font.Color = color;
        c.TextOut(x, y, value);
        return tw;
    }

    /* ---- Zoom header (replaces the global legend lines) ---- */
    beSetCanvasFont(c, 11, true, text);
    c.TextOut(22, 14, beT("previewTitle"));
    beSetCanvasFont(c, 8, false, accent);
    var zoomBadgeText = beT("zoomBadge", [hole.index, plan.holes.length]);
    c.TextOut(Wpx - 22 - c.TextWidth(zoomBadgeText), 18, zoomBadgeText);
    c.TextOut(22, 38, beT("zoomHint"));
    beSetCanvasFont(c, 8, false, muted);
    c.TextOut(22, 54, beT("zoomHint2"));
    c.TextOut(22, 70, beT("zoomInfo", [
        beFormat(factor, 1), holeLabel + " \u00b7 " + hole.name,
        beFormat(W, 2), beFormat(H, 2)
    ]));

    /* ---- Viewport background and clipped panel fills ---- */
    beFillRect(c, vpLeft, vpTop, vpRight, vpBottom, zoomBg);
    var overlayInner = false;
    if (L !== null && L !== undefined && L.tbOn && L.lrOn &&
        L.topOn && L.bottomOn && L.leftOn && L.rightOn) {
        var minMargin = Math.min(L.innerLeft, W - L.innerRight, L.innerBottom, H - L.innerTop);
        if (minMargin > 0.001 && R <= minMargin + 0.0001) {
            overlayInner = true;
        }
    }
    var panelFill = overlayInner ? railFill : boardFill;
    // Rounded outer silhouette, painted row by row inside the viewport only.
    for (var py = vpTop; py < vpBottom; py++) {
        var yMm = regionTop - (py + 0.5 - originY) / scale;
        if (yMm < 0 || yMm > H) { continue; }
        var span = BoardEdgeCore.horizontalSpanAtY(W, H, R, yMm);
        if (span === null) { continue; }
        var fxA = zx(span[0]);
        var fxB = zx(span[1]);
        if (fxA < vpLeft) { fxA = vpLeft; }
        if (fxB > vpRight) { fxB = vpRight; }
        if (fxB > fxA) {
            beFillRect(c, fxA, py, fxB, py + 1, panelFill);
        }
    }
    if (overlayInner && L !== null && L !== undefined) {
        var bx1 = zx(L.innerLeft);
        var bx2 = zx(L.innerRight);
        var by1 = zy(L.innerTop);
        var by2 = zy(L.innerBottom);
        if (bx1 < vpLeft) { bx1 = vpLeft; }
        if (bx2 > vpRight) { bx2 = vpRight; }
        if (by1 < vpTop) { by1 = vpTop; }
        if (by2 > vpBottom) { by2 = vpBottom; }
        if (bx2 > bx1 && by2 > by1) {
            beFillRect(c, bx1, by1, bx2, by2, innerFill);
        }
    }

    /* ---- Gold outer outline and cyan dashed rail boundaries ---- */
    var outline = plan.outline;
    var ozPoints = [];
    for (var q = 0; q < outline.length; q++) {
        var oseg = outline[q];
        if (oseg.kind === "line") {
            ozPoints.push([oseg.x, oseg.y]);
        } else {
            var ospan = oseg.a2 - oseg.a1;
            var osteps = Math.max(4, Math.ceil(Math.abs(ospan) / (90 / 24)));
            for (var ok = 0; ok < osteps; ok++) {
                var oangle = (oseg.a1 + ospan * ok / osteps) * Math.PI / 180;
                ozPoints.push([
                    oseg.cx + oseg.r * Math.cos(oangle),
                    oseg.cy + oseg.r * Math.sin(oangle)
                ]);
            }
        }
    }
    for (var oi = 0; oi < ozPoints.length; oi++) {
        var op1 = ozPoints[oi];
        var op2 = ozPoints[(oi + 1) % ozPoints.length];
        var oclip = beClipLineSegment(zx(op1[0]), zy(op1[1]), zx(op2[0]), zy(op2[1]),
            vpLeft + 1, vpTop + 1, vpRight - 1, vpBottom - 1);
        if (oclip !== null) {
            beStrokeLine(c, oclip[0], oclip[1], oclip[2], oclip[3], gold, 3, 0);
        }
    }
    for (var b = 0; b < plan.breakLines.length; b++) {
        var bl = plan.breakLines[b];
        var bclip = beClipLineSegment(zx(bl.x1), zy(bl.y1), zx(bl.x2), zy(bl.y2),
            vpLeft + 1, vpTop + 1, vpRight - 1, vpBottom - 1);
        if (bclip !== null) {
            beStrokeLine(c, bclip[0], bclip[1], bclip[2], bclip[3], accent, 2, 2);
        }
    }

    /* ---- Positioning marks (zoomed, same three-layer reference style) ---- */
    var holeRadiusPx = rMm * scale;
    var markStyle = BoardEdgeCore.TOOL_STYLE;
    var markWidthPx = Math.max(2, Math.round(holeRadiusPx * 2 * markStyle.ringWidthRatio));
    var hitR = Math.max(14, holeRadiusPx + 6);
    var h;
    var markX;
    var markY;
    var mk;
    for (h = 0; h < plan.holes.length; h++) {
        markX = zx(plan.holes[h].x);
        markY = zy(plan.holes[h].y);
        if (markX - holeRadiusPx < vpLeft || markX + holeRadiusPx > vpRight ||
            markY - holeRadiusPx < vpTop || markY + holeRadiusPx > vpBottom) {
            continue;
        }
        mk = beHoleKey(plan.holes[h]);
        beFillCircle(c, markX, markY, holeRadiusPx * markStyle.maskRatio,
            markMask, markMask, 1);
        beFillCircle(c, markX, markY, holeRadiusPx * markStyle.copperRatio,
            markCopper, markCopper, 1);
        beStrokeCircle(c, markX, markY, Math.max(0, holeRadiusPx - markWidthPx / 2),
            markSilk, markWidthPx);
        if (mk === holeK) {
            beStrokeCircle(c, markX, markY, holeRadiusPx + 7, accent, 2);
        }
        beAddHitTarget({
            kind: "hole", key: mk, shape: "circle",
            cx: markX, cy: markY, r: mk === holeK ? Math.max(hitR, holeRadiusPx + 10) : hitR
        });
    }

    /* ---- Local X / Y inset dimensions for the selected mark ---- */
    var offForX = Math.min(Math.max(rMm + 3.2, d * 1.6), spanY * 0.30);
    var offForY = Math.min(Math.max(rMm + 3.2, d * 1.6), spanX * 0.30);
    if (offForX < rMm + 1.0) { offForX = rMm + 1.0; }
    if (offForY < rMm + 1.0) { offForY = rMm + 1.0; }
    var edgeX = hole.xFromLeft ? 0 : W;
    var edgeY = hole.yFromTop ? H : 0;
    var edgeXPx = zx(edgeX);
    var edgeYPx = zy(edgeY);
    var holeXPx = zx(hole.x);
    var holeYPx = zy(hole.y);

    // X inset: horizontal dimension from the nearest left/right frame edge.
    var yDim = hole.yFromTop ? hole.y - offForX : hole.y + offForX;
    var yDimPx = zy(yDim);
    var yBeyondPx = yDimPx + (hole.yFromTop ? 5 : -5);
    beStrokeLine(c, edgeXPx, edgeYPx, edgeXPx, yBeyondPx, accent, 1, 0);
    beStrokeLine(c, holeXPx, holeYPx + (hole.yFromTop ? 1 : -1) * (holeRadiusPx + 4),
        holeXPx, yBeyondPx, accent, 1, 0);
    beStrokeLine(c, edgeXPx, yDimPx, holeXPx, yDimPx, accent, 1, 0);
    tickZ(edgeXPx, yDimPx, accent);
    tickZ(holeXPx, yDimPx, accent);
    zTag((edgeXPx + holeXPx) / 2, yDimPx - 21,
        beT("zoomDimX", [beFormat(insetX, 2)]), accent, 8, true, "center");

    // Y inset: vertical dimension from the nearest top/bottom frame edge.
    var xDim = hole.xFromLeft ? hole.x + offForY : hole.x - offForY;
    var xDimPx = zx(xDim);
    var xBeyondPx = xDimPx + (hole.xFromLeft ? 5 : -5);
    beStrokeLine(c, edgeXPx, edgeYPx, xBeyondPx, edgeYPx, green, 1, 0);
    beStrokeLine(c, holeXPx + (hole.xFromLeft ? 1 : -1) * (holeRadiusPx + 4), holeYPx,
        xBeyondPx, holeYPx, green, 1, 0);
    beStrokeLine(c, xDimPx, edgeYPx, xDimPx, holeYPx, green, 1, 0);
    tickZ(xDimPx, edgeYPx, green);
    tickZ(xDimPx, holeYPx, green);
    var dimYText = beT("zoomDimY", [beFormat(insetY, 2)]);
    beSetCanvasFont(c, 8, true, green);
    var dimYW = c.TextWidth(dimYText);
    var dimYLabelX = hole.xFromLeft ? xDimPx + 8 : xDimPx - 8 - dimYW;
    zTag(dimYLabelX, (edgeYPx + holeYPx) / 2 - 9, dimYText, green, 8, true, "left");

    /* ---- Parameter card below the viewport ---- */
    var cardLeft = 22;
    var cardTop = 480;
    var cardRight = 618;
    var cardBottom = 654;
    beFillRoundShape(c, cardLeft, cardTop, cardRight, cardBottom, 12, true, cardBg);
    beStrokeRoundShape(c, cardLeft, cardTop, cardRight, cardBottom, 12, true, cardBorder, 1);
    beAddHitTarget({
        kind: "card", shape: "rect",
        x1: cardLeft - 4, y1: cardTop - 4, x2: cardRight + 4, y2: cardBottom + 4
    });

    var cardBadgeX = 44;
    var cardBadgeY = 500;
    beFillCircle(c, cardBadgeX, cardBadgeY, 10, accent, accent, 1);
    beSetCanvasFont(c, 8, true, bg);
    var cardBadgeStr = String(hole.index);
    var cardBadgeW = c.TextWidth(cardBadgeStr);
    var cardBadgeH = c.TextHeight(cardBadgeStr);
    if (cardBadgeH < 8) { cardBadgeH = 10; }
    c.TextOut(Math.round(cardBadgeX - cardBadgeW / 2),
        Math.round(cardBadgeY - cardBadgeH / 2), cardBadgeStr);
    beSetCanvasFont(c, 11, true, white);
    var cardTitleW = c.TextWidth(holeLabel);
    c.TextOut(62, 488, holeLabel);
    beSetCanvasFont(c, 8, false, muted);
    c.TextOut(62 + cardTitleW + 10, 494, hole.name);
    beSetCanvasFont(c, 8, true, accent);
    var cardCaption = beT("zoomCardTitle");
    c.TextOut(cardRight - 22 - c.TextWidth(cardCaption), 494, cardCaption);
    beStrokeLine(c, 36, 519, cardRight - 14, 519, cardBorder, 1, 0);

    var tileLabels = [
        beT("zoomParamXLabel", [xSideName]),
        beT("zoomParamYLabel", [ySideName]),
        beT("zoomParamDiaLabel"),
        beT("zoomParamCenterLabel")
    ];
    var tileValues = [
        beFormat(insetX, 2) + " mm",
        beFormat(insetY, 2) + " mm",
        beFormat(d, 2) + " mm",
        beT("zoomCenterValue", [beFormat(hole.x, 2), beFormat(hole.y, 2)])
    ];
    var tileColors = [accent, green, gold, white];
    for (var ti = 0; ti < 4; ti++) {
        var tcol = ti % 2;
        var trow = ti < 2 ? 0 : 1;
        var tx = 36 + tcol * 287;
        var ty = 530 + trow * 52;
        var tw = 281;
        var th = 44;
        beFillRoundShape(c, tx, ty, tx + tw, ty + th, 6, true, tileBg);
        beStrokeRoundShape(c, tx, ty, tx + tw, ty + th, 6, true, tileBorder, 1);
        beSetCanvasFont(c, 8, false, muted);
        c.TextOut(tx + 12, ty + 5, tileLabels[ti]);
        beSetCanvasFont(c, 10, true, tileColors[ti]);
        c.TextOut(tx + 12, ty + 20, tileValues[ti]);
    }
    beSetCanvasFont(c, 8, false, muted);
    c.TextOut(40, 636, beT("zoomRailInfo", [ownRailName, beFormat(ownRailWidth, 2)]));

    // Viewport border and zoom footer.
    beStrokeRect(c, vpLeft, vpTop, vpRight, vpBottom, cardBorder, 1, 0);
    beSetCanvasFont(c, 8, false, muted);
    c.TextOut(22, Hpx - 27, beT("zoomFooter", [beFormat(factor, 1), beFormat(scale, 2)]));

}

function beFillRoundShape(canvas, x1, y1, x2, y2, radius, rounded, color) {
    canvas.Brush.Style = 0;
    canvas.Brush.Color = color;
    canvas.Pen.Style = 0;
    canvas.Pen.Color = color;
    canvas.Pen.Width = 1;
    if (rounded && radius > 0.5) {
        canvas.RoundRect(Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2),
            Math.round(radius * 2), Math.round(radius * 2));
    } else {
        canvas.Rectangle(Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2));
    }
}

function beStrokeRoundShape(canvas, x1, y1, x2, y2, radius, rounded, color, width) {
    canvas.Brush.Style = 1;
    canvas.Pen.Style = 0;
    canvas.Pen.Color = color;
    canvas.Pen.Width = width;
    if (rounded && radius > 0.5) {
        canvas.RoundRect(Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2),
            Math.round(radius * 2), Math.round(radius * 2));
    } else {
        canvas.Rectangle(Math.round(x1), Math.round(y1), Math.round(x2), Math.round(y2));
    }
}

/* ------------------------------------------------------------------------- */
/* Live validation/status                                                    */
/* ------------------------------------------------------------------------- */

function beSetStatus(text, color) {
    try {
        frmBoardEdge.lblStatus.Caption = text;
        frmBoardEdge.lblStatus.Font.Color = color;
        frmBoardEdge.lblStatus.Update();
    } catch (e) {
        beTrace("beSetStatus: " + e.message);
    }
}

function beDescribeRails(plan) {
    var parts = [];
    if (plan.edges.top.enabled) { parts.push(beT("railTop")); }
    if (plan.edges.right.enabled) { parts.push(beT("railRight")); }
    if (plan.edges.bottom.enabled) { parts.push(beT("railBottom")); }
    if (plan.edges.left.enabled) { parts.push(beT("railLeft")); }
    return parts.join(", ");
}

function beUpdateDerived(plan) {
    var o = plan.options;
    var line1 = beT("derivedLine1", [plan.holes.length, beFormat(o.holeDiameter, 3)]);
    var line2 = beT("derivedLine2", [beFormat(beState.existingWidth, 2),
        beFormat(beState.existingHeight, 2)]);
    frmBoardEdge.lblDerived.Caption = line1 + "\n" + line2;
}

function beUpdateLivePreview() {
    try {
        var plan = BoardEdgeCore.buildPlan(beReadOptionsFromForm());
        beUpdateModeVisibility(plan.options.edgeMode);
        if (beState.boardAvailable && plan.options) {
            // Compare the generated OUTER frame (inner board + rails) against
            // the current PCB outline from the board bounding box.
            if (beIsFiniteNumber(plan.outerWidth) && beIsFiniteNumber(plan.outerHeight) &&
                plan.outerWidth > 0 && plan.outerHeight > 0 &&
                (plan.outerWidth + 1e-6 < beState.existingWidth ||
                    plan.outerHeight + 1e-6 < beState.existingHeight)) {
                plan.warnings.push(beT("frameSmaller", [
                    beFormat(plan.outerWidth, 2), beFormat(plan.outerHeight, 2),
                    beFormat(beState.existingWidth, 2), beFormat(beState.existingHeight, 2)
                ]));
            }
        }
        if (BE_LANG === "zh") {
            for (var ei = 0; ei < plan.errors.length; ei++) {
                plan.errors[ei] = BoardEdgeLanguage.localizeCore(plan.errors[ei], BE_LANG);
            }
            for (var wi = 0; wi < plan.warnings.length; wi++) {
                plan.warnings[wi] = BoardEdgeLanguage.localizeCore(plan.warnings[wi], BE_LANG);
            }
        }
        beState.plan = plan;
        beDrawPreview(plan);
        beUpdateDerived(plan);
        frmBoardEdge.btnGenerate.Enabled = plan.ok && beState.boardAvailable;
        var green = beColor(21, 128, 61);
        var red = beColor(185, 28, 28);
        var amber = beColor(180, 83, 9);
        if (!beState.boardAvailable) {
            beSetStatus(beT("noBoard"), beColor(71, 85, 105));
            return plan;
        }
        if (!plan.ok) {
            var more = plan.errors.length > 1 ?
                beT("moreIssues", [plan.errors.length - 1, plan.errors.length > 2 ? "s" : ""]) : "";
            beSetStatus(beT("cannotGenerate", [plan.errors[0], more]), red);
            return plan;
        }
        if (beState.notice !== "") {
            beSetStatus(beState.notice, beState.noticeFailed ? red : green);
            return plan;
        }
        var railText = beDescribeRails(plan);
        var message = railText === "" ?
            beT("readyNoRails", [plan.holes.length]) :
            beT("ready", [plan.holes.length, railText]);
        if (plan.warnings.length > 0) {
            message += beT("notePrefix", [plan.warnings[0]]);
            beSetStatus(message, amber);
        } else {
            beSetStatus(message, green);
        }
        return plan;
    } catch (e) {
        beTrace("beUpdateLivePreview error: " + e.message);
        beSetStatus(beT("previewError", [e.message]), beColor(185, 28, 28));
        frmBoardEdge.btnGenerate.Enabled = false;
        return null;
    }
}

/* ------------------------------------------------------------------------- */
/* Form event handlers                                                       */
/* ------------------------------------------------------------------------- */

function BoardEdgeDialogShow(Sender) {
    try {
        beEnsureLanguage();
        beStyleDialog();
        beApplyLanguage();
        beInitializeDialog();
    } catch (e) {
        beTrace("BoardEdgeDialogShow error: " + e.message);
        beSetStatus(beT("dialogInitError", [e.message]), beColor(185, 28, 28));
    }
}

function BoardEdgeFieldChange(Sender) {
    if (beState.populating || beState.generating) {
        return;
    }
    beState.notice = "";
    beState.noticeFailed = false;
    beUpdateLivePreview();
}

function BoardEdgeCloseClick(Sender) {
    try {
        frmBoardEdge.Close();
    } catch (e) {
        beTrace("BoardEdgeCloseClick: " + e.message);
    }
}

/*
 * Preview interaction handlers (wired in the DFM to imgPreview).
 *
 * OnMouseMove remembers the cursor position and highlights the mark under
 * the pointer so the table rows / numbered badges / marks read as clickable.
 * OnClick toggles the local zoom: in the global view a click on any mark
 * zooms into it; in the zoomed view a click on the parameter card or the
 * selected mark keeps the zoom, while any other click restores the overview.
 */
function BoardEdgePreviewMouseDown(Sender, Button, Shift, X, Y) {
    // Remember the click position even if no MouseMove preceded this press
    // (for example when the dialog opens with the pointer already over the
    // preview). OnClick then uses these coordinates.
    try {
        var mx = Number(X);
        var my = Number(Y);
        if (isFinite(mx) && isFinite(my)) {
            beState.mouseX = mx;
            beState.mouseY = my;
        }
    } catch (e) {
        beTrace("BoardEdgePreviewMouseDown: " + e.message);
    }
}

function BoardEdgePreviewMouseMove(Sender, Shift, X, Y) {
    try {
        var plan = beState.plan;
        if (plan === null || plan === undefined) {
            return;
        }
        var mx = Number(X);
        var my = Number(Y);
        if (!isFinite(mx) || !isFinite(my)) {
            return;
        }
        beState.mouseX = mx;
        beState.mouseY = my;
        var hit = beHitTestPreview(mx, my);
        var hover = (hit !== null && hit.kind === "hole") ? hit.key : "";
        try {
            // VCL crHandPoint = -21, crDefault = 0.
            frmBoardEdge.imgPreview.Cursor = (hit !== null && hit.kind === "hole") ? -21 : 0;
        } catch (cursorError) {
        }
        if (beState.viewMode === "global" && hover !== beState.hoverKey) {
            beState.hoverKey = hover;
            beDrawPreview(plan);
        }
    } catch (e) {
        beTrace("BoardEdgePreviewMouseMove: " + e.message);
    }
}

function BoardEdgePreviewClick(Sender) {
    try {
        var plan = beState.plan;
        if (plan === null || plan === undefined) {
            return;
        }
        if (beState.mouseX === null || beState.mouseY === null) {
            return;
        }
        var hit = beHitTestPreview(beState.mouseX, beState.mouseY);
        if (beState.viewMode === "zoom") {
            if (hit !== null && hit.kind === "hole") {
                if (hit.key !== beState.focusHoleKey) {
                    beState.focusHoleKey = hit.key;
                    beState.hoverKey = "";
                    beDrawPreview(plan);
                }
                return;
            }
            if (hit !== null && hit.kind === "card") {
                return;
            }
            // Anything else (including the "back" areas around the zoomed
            // mark and the parameter card) restores the global preview.
            beState.focusHoleKey = "";
            beState.hoverKey = "";
            beDrawPreview(plan);
            return;
        }
        if (hit !== null && hit.kind === "hole") {
            beState.focusHoleKey = hit.key;
            beState.hoverKey = "";
            try {
                frmBoardEdge.imgPreview.Cursor = -21;
            } catch (cursorError) {
            }
            beDrawPreview(plan);
        }
    } catch (e) {
        beTrace("BoardEdgePreviewClick: " + e.message);
    }
}

/* ------------------------------------------------------------------------- */
/* Writing to Altium Designer                                                */
/* ------------------------------------------------------------------------- */

function beWriteBoardOutline(board, left, bottom, widthCoord, heightCoord, radiusMm) {
    var outline = board.BoardOutline;
    var widthMm = BoardEdgeCore.coordToMm(widthCoord);
    var heightMm = BoardEdgeCore.coordToMm(heightCoord);
    var segments = BoardEdgeCore.buildOutline(widthMm, heightMm, radiusMm);
    if (segments.length === 0) {
        throw new Error("The outer outline has no usable dimensions.");
    }
    outline.PointCount = segments.length;
    for (var i = 0; i < segments.length; i++) {
        var s = segments[i];
        var seg = outline.Segments(i);
        if (s.kind === "line") {
            seg.Kind = ePolySegmentLine;
            seg.Vx = left + BoardEdgeCore.mmToCoord(s.x);
            seg.Vy = bottom + BoardEdgeCore.mmToCoord(s.y);
        } else {
            var cxI = left + BoardEdgeCore.mmToCoord(s.cx);
            var cyI = bottom + BoardEdgeCore.mmToCoord(s.cy);
            var rI = BoardEdgeCore.mmToCoord(s.r);
            seg.Kind = ePolySegmentArc;
            seg.Cx = cxI;
            seg.Cy = cyI;
            seg.Radius = rI;
            seg.Angle1 = s.a1;
            seg.Angle2 = s.a2;
            seg.Vx = Math.round(cxI + rI * Math.cos(s.a1 * Math.PI / 180));
            seg.Vy = Math.round(cyI + rI * Math.sin(s.a1 * Math.PI / 180));
        }
        outline.Segments(i) = seg;
    }
    outline.SetState_XSizeYSize();
    outline.Invalidate();
    board.UpdateBoardOutline();
}

function beCreateToolingHole(board, xCoord, yCoord, holeDiameter, name) {
    var style = BoardEdgeCore.TOOL_STYLE;
    var outerCoord = BoardEdgeCore.mmToCoord(holeDiameter);
    var copperCoord = Math.round(outerCoord * style.copperRatio);
    var pad = PCBServer.PCBObjectFactory(ePadObject, eNoDimension, eCreate_Default);
    if (pad === null) {
        throw new Error("PCBServer could not create a positioning-mark pad object.");
    }
    pad.X = Math.round(xCoord);
    pad.Y = Math.round(yCoord);
    pad.Mode = ePadMode_Simple;
    // Reference style: a round Top Layer copper dot, not a drilled hole.
    // Its solder-mask opening is enlarged below; the yellow ring is added on
    // Top Overlay as a smooth closed set of short tracks by beCreateMarkRing.
    pad.Layer = eTopLayer;
    pad.TopShape = 1;             // eShapeCircle
    pad.TopXSize = copperCoord;
    pad.TopYSize = copperCoord;
    pad.HoleSize = 0;
    pad.Plated = false;
    pad.Name = name;
    pad.MiscFlag1 = true;
    board.AddPCBObject(pad);

    // Enlarge the Top Solder opening around the copper dot, and suppress the
    // paste aperture: this is an optical positioning mark, not an assembly pad.
    var maskRadius = BoardEdgeCore.mmToCoord(holeDiameter * style.maskRatio) / 2;
    var expansion = Math.round(maskRadius - copperCoord / 2);
    try {
        var cache = pad.GetState_Cache();
        cache.UseSeparateExpansions = true;
        cache.SolderMaskExpansionValid = 2;   // eCacheManual
        cache.SolderMaskExpansion = expansion;
        cache.SolderMaskBottomExpansion = 0;
        // Collapse the Top Paste aperture: an optical positioning mark should
        // not receive solder paste. The negative expansion is stored manually.
        cache.PasteMaskExpansionValid = 2;
        cache.PasteMaskExpansion = -Math.floor(copperCoord / 2) - 1;
        pad.SetState_Cache(cache);
    } catch (cacheError) {
        beTrace("mark solder-mask cache: " + cacheError.message);
    }
    try {
        if (typeof pad.SetState_IsTopPasteEnabled === "function") {
            pad.SetState_IsTopPasteEnabled(false);
        } else if (typeof pad.IsTopPasteEnabled !== "undefined") {
            pad.IsTopPasteEnabled = false;
        }
    } catch (pasteError) {
        beTrace("mark paste-mask toggle: " + pasteError.message);
    }
    try {
        // Fallback / legacy alias present in older AD builds. If the aperture
        // becomes fully collapsed, no Top Paste shape is generated.
        if (typeof pad.TopPasteMaskExpansion !== "undefined") {
            pad.TopPasteMaskExpansion = -Math.round(copperCoord / 2);
        }
    } catch (pasteExpansionError) {
        beTrace("mark paste-mask expansion: " + pasteExpansionError.message);
    }
    PCBServer.SendMessageToRobots(board.I_ObjectAddress, c_Broadcast,
        PCBM_BoardRegisteration, pad.I_ObjectAddress);

    beCreateMarkRing(board, Math.round(xCoord), Math.round(yCoord), holeDiameter);
    return pad;
}

function beCreateMarkRing(board, centerX, centerY, diameter) {
    var style = BoardEdgeCore.TOOL_STYLE;
    var ringWidth = Math.round(BoardEdgeCore.mmToCoord(diameter * style.ringWidthRatio));
    if (ringWidth < 1) {
        ringWidth = 1;
    }
    // holeDiameter is the outer silhouette of the whole mark, so the track
    // centreline sits half a track width inside that silhouette.
    var radius = BoardEdgeCore.mmToCoord(diameter) / 2 - ringWidth / 2;
    if (radius <= 0) {
        return;
    }
    var steps = Math.max(12, BE_MARK_RING_SEGMENTS);
    for (var k = 0; k < steps; k++) {
        var a1 = 2 * Math.PI * k / steps;
        var a2 = 2 * Math.PI * (k + 1) / steps;
        beCreateEdgeTrack(board, eTopOverlay,
            centerX + Math.cos(a1) * radius, centerY + Math.sin(a1) * radius,
            centerX + Math.cos(a2) * radius, centerY + Math.sin(a2) * radius,
            ringWidth);
    }
}

/*
 * Return a closed polyline approximation of a core outline. The true
 * BoardOutline still uses real arcs; the polyline is only for the Mechanical 1
 * and Keep-Out layer artwork (Altium arcs are avoided there for AD16+ safety).
 */
function beOutlinePolyline(segments) {
    var points = [];
    for (var i = 0; i < segments.length; i++) {
        var s = segments[i];
        if (s.kind === "line") {
            points.push([s.x, s.y]);
        } else {
            var span = s.a2 - s.a1;
            var steps = Math.max(2, Math.ceil(span / (90 / BE_ARC_STEPS)));
            if (steps < 2) {
                steps = 2;
            }
            for (var k = 0; k < steps; k++) {
                var angle = (s.a1 + span * k / steps) * Math.PI / 180;
                points.push([s.cx + s.r * Math.cos(angle), s.cy + s.r * Math.sin(angle)]);
            }
        }
    }
    return points;
}

function beCreateEdgeTrack(board, layer, x1, y1, x2, y2, width) {
    if (Math.round(x1) === Math.round(x2) && Math.round(y1) === Math.round(y2)) {
        return null;
    }
    var track = PCBServer.PCBObjectFactory(eTrackObject, eNoDimension, eCreate_Default);
    if (track === null) {
        throw new Error("PCBServer could not create an edge track.");
    }
    track.X1 = Math.round(x1);
    track.Y1 = Math.round(y1);
    track.X2 = Math.round(x2);
    track.Y2 = Math.round(y2);
    track.Width = (width === undefined ? BE_EDGE_TRACK_WIDTH : width);
    track.Layer = layer;
    track.Net = null;
    track.MiscFlag1 = true;       // custom marker: created by this generator
    board.AddPCBObject(track);
    PCBServer.SendMessageToRobots(board.I_ObjectAddress, c_Broadcast,
        PCBM_BoardRegisteration, track.I_ObjectAddress);
    return track;
}

function beRemoveObject(board, object) {
    board.RemovePCBObject(object);
    PCBServer.SendMessageToRobots(board.I_ObjectAddress, c_Broadcast,
        PCBM_BoardRegisteration, object.I_ObjectAddress);
}

function BoardEdgeGenerateClick(Sender) {
    if (!beState.boardAvailable || beState.generating) {
        return;
    }
    var plan = beUpdateLivePreview();
    if (plan === null || !plan.ok) {
        return;
    }
    beState.generating = true;
    var fatal = null;
    var writtenPads = 0;
    var writtenTracks = 0;
    try {
        var board = beGetActiveBoard();
        if (board === null) {
            throw new Error("The active document is not a PCB document.");
        }
        var o = plan.options;
        var br = board.BoardOutline.BoundingRectangle;
        var oldCenterX = (br.Left + br.Right) / 2;
        var oldCenterY = (br.Bottom + br.Top) / 2;
        // The written BoardOutline is the OUTER frame (inner size + active rails).
        var outerW = plan.outerWidth;
        var outerH = plan.outerHeight;
        var widthCoord = BoardEdgeCore.mmToCoord(outerW);
        var heightCoord = BoardEdgeCore.mmToCoord(outerH);
        var newLeft = Math.round(oldCenterX - widthCoord / 2);
        var newBottom = Math.round(oldCenterY - heightCoord / 2);

        beTrace("generate begin, oldbbox=" + br.Left + "," + br.Bottom + "," + br.Right + "," + br.Top +
            " newLeft=" + newLeft + " newBottom=" + newBottom + " w=" + widthCoord + " h=" + heightCoord +
            " holes=" + plan.holes.length);

        PCBServer.PreProcess();
        try {
            var oldPads = beCollectGeneratedPads(board);
            var oldEdges = beCollectEdgeTracks(board);
            beTrace("removing pads=" + oldPads.length + " edges=" + oldEdges.length);

            beWriteBoardOutline(board, newLeft, newBottom, widthCoord, heightCoord, o.cornerRadius);
            var nb = board.BoardOutline.BoundingRectangle;
            beTrace("outline written, newbbox=" + nb.Left + "," + nb.Bottom + "," + nb.Right + "," + nb.Top);

            var i;
            for (i = 0; i < oldPads.length; i++) {
                beRemoveObject(board, oldPads[i]);
            }
            for (i = 0; i < oldEdges.length; i++) {
                beRemoveObject(board, oldEdges[i]);
            }

            var originLeft = nb.Left;
            var originBottom = nb.Bottom;
            for (i = 0; i < plan.holes.length; i++) {
                var hole = plan.holes[i];
                beCreateToolingHole(board,
                    originLeft + BoardEdgeCore.mmToCoord(hole.x),
                    originBottom + BoardEdgeCore.mmToCoord(hole.y),
                    o.holeDiameter, hole.name);
                writtenPads++;
            }
            // Edge artwork on both requested documentation layers. Each level
            // gets the complete outer rounded outline plus active rail boundaries.
            var edgeLayers = [eMechanical1, beGetKeepOutLayer()];
            var polyline = beOutlinePolyline(plan.outline);
            for (var li = 0; li < edgeLayers.length; li++) {
                var edgeLayer = edgeLayers[li];
                for (i = 0; i < polyline.length; i++) {
                    var p1 = polyline[i];
                    var p2 = polyline[(i + 1) % polyline.length];
                    var made = beCreateEdgeTrack(board, edgeLayer,
                        originLeft + BoardEdgeCore.mmToCoord(p1[0]),
                        originBottom + BoardEdgeCore.mmToCoord(p1[1]),
                        originLeft + BoardEdgeCore.mmToCoord(p2[0]),
                        originBottom + BoardEdgeCore.mmToCoord(p2[1]));
                    if (made !== null) {
                        writtenTracks++;
                    }
                }
                for (i = 0; i < plan.breakLines.length; i++) {
                    var line = plan.breakLines[i];
                    beCreateEdgeTrack(board, edgeLayer,
                        originLeft + BoardEdgeCore.mmToCoord(line.x1),
                        originBottom + BoardEdgeCore.mmToCoord(line.y1),
                        originLeft + BoardEdgeCore.mmToCoord(line.x2),
                        originBottom + BoardEdgeCore.mmToCoord(line.y2));
                    writtenTracks++;
                }
            }
        } catch (inner) {
            fatal = inner;
            beTrace("generate inner error: " + inner.message);
        } finally {
            PCBServer.PostProcess();
        }

        beState.generating = false;
        if (fatal !== null) {
            beState.notice = beT("generationStopped", [fatal.message]);
            beState.noticeFailed = true;
        } else {
            beSaveSettings(board, o);
            beState.existingWidth = outerW;
            beState.existingHeight = outerH;
            beState.existingPadCount = writtenPads;
            beState.existingEdgeTrackCount = writtenTracks;
            beState.notice = beT("applied", [writtenPads, writtenTracks]);
            beState.noticeFailed = false;
            beTrace("generate success pads=" + writtenPads + " edgeTracks=" + writtenTracks);
        }
        beUpdateLivePreview();
    } catch (outer) {
        beState.generating = false;
        beTrace("generate outer error: " + outer.message);
        beState.notice = beT("generationFailed", [outer.message]);
        beState.noticeFailed = true;
        beUpdateLivePreview();
    }
}

/* ------------------------------------------------------------------------- */
/* Entry point and small hooks for diagnostics                              */
/* ------------------------------------------------------------------------- */

function OpenBoardEdgeGenerator() {
    try {
        beTrace("OpenBoardEdgeGenerator start");
        beEnsureLanguage();
        beTrace("ensure lang done");
        var board = beGetActiveBoard();
        beTrace("get board done: " + (board === null ? "null" : "ok"));
        if (board === null) {
            ShowMessage(beT("openMessage"));
            return;
        }
        beStyleDialog();
        beTrace("style done");
        beApplyLanguage();
        beTrace("language applied");
        beInitializeDialog();
        beTrace("dialog initialized");
        // The script-form host does not allow ShowModal after the form has
        // received its initial OnShow notification. A normal non-modal Show
        // is the pattern used by working Altium script forms and keeps all
        // OnChange handlers pumping while the dialog is open.
        frmBoardEdge.Show();
        beTrace("show done");
    } catch (e) {
        beTrace("OpenBoardEdgeGenerator error: " + e.message);
        ShowMessage(beT("openFailed", [e.message]));
    }
}

function BoardEdgeSetTracePath(path) {
    beTracePath = String(path);
}
