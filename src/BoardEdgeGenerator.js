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
    noticeFailed: false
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
            beStrokeLine(c, 22, tableTopPx + 17, Wpx - 22, tableTopPx + 17, dimColor, 1, 0);
            var twoCols = n > 4;
            var rows = twoCols ? Math.ceil(n / 2) : n;
            for (var ti = 0; ti < n; ti++) {
                var hole = plan.holes[ti];
                var col = (twoCols && ti >= rows) ? 1 : 0;
                var row = (twoCols && ti >= rows) ? ti - rows : ti;
                var rowX = 22 + col * 302;
                var rowY = tableTopPx + 26 + row * 24;
                drawNumberBadge(rowX + 8, rowY + 8, hole.index, 7, 7);
                beSetCanvasFont(c, 8, false, text);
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
