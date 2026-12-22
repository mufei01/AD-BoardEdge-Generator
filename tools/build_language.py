#!/usr/bin/env python3
"""Generate src/BoardEdgeLanguage.js with ASCII-only Unicode escapes.

The generated file is loaded by Altium Designer. Keeping all non-ASCII text
as \\uXXXX escapes avoids source-encoding differences between AD16 and AD25.
Usage:  python tools/build_language.py
"""
from pathlib import Path
import json

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "src" / "BoardEdgeLanguage.js"

EN = {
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
    "topLeftInsetLabel": "Top · left",
    "topRightInsetLabel": "Top · right",
    "bottomLeftInsetLabel": "Bottom · left",
    "bottomRightInsetLabel": "Bottom · right",
    "leftTopInsetLabel": "Left · top",
    "leftBottomInsetLabel": "Left · bottom",
    "rightTopInsetLabel": "Right · top",
    "rightBottomInsetLabel": "Right · bottom",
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
    "zoomFooter": "Live zoom \u00d7{1}  \u00b7  {2} px/mm  \u00b7  changes on the left update this view instantly",
}

ZH = {
    "windowTitle": "AD \u677f\u8fb9\u751f\u6210\u5668",
    "title": "AD \u677f\u8fb9\u751f\u6210\u5668",
    "subtitle": "拼板工艺边 · 圆形机器定位点（铜点/开窗/丝印环）  |  适配 Altium Designer 16+  |  单位 mm",
    "badge": "\u5b9e\u65f6\u9884\u89c8   /   \u62fc\u677f\u5de5\u827a\u8fb9\u751f\u6210\u5668",
    "languageSwitch": "English",
    "generate": "\u751f\u6210\u5230 PCB",
    "close": "\u5173\u95ed",
    "secOuter": "\u677f\u5185\u5c3a\u5bf8\uff08\u4e0d\u542b\u5de5\u827a\u8fb9\uff09",
    "outerLength": "\u677f\u5185\u957f\u5ea6 (X)",
    "outerWidth": "\u677f\u5185\u5bbd\u5ea6 (Y)",
    "cornerRadius": "\u5916\u6846\u5706\u89d2\u534a\u5f84",
    "secRails": "工艺边与内边距",
    "edgeMode": "\u677f\u8fb9\u6a21\u5f0f",
    "modeTB": "\u4e0a\u4e0b\u6a21\u5f0f",
    "modeLR": "\u5de6\u53f3\u6a21\u5f0f",
    "modeAll": "\u4e0a\u4e0b\u5de6\u53f3\u6a21\u5f0f",
    "tbRailWidth": "\u4e0a/\u4e0b\u8fb9\u5bbd\u5ea6\uff08\u5355\u4fa7\uff09",
    "lrRailWidth": "\u5de6/\u53f3\u8fb9\u5bbd\u5ea6\uff08\u5355\u4fa7\uff09",
    "tbMarkInsetsTitle": "上/下边定位点内边距（X 左右，Y 上下，mm）",
    "lrMarkInsetsTitle": "左/右边定位点内边距（X 左右，Y 上下，mm）",
    "insetXHeader": "X 左右内边距",
    "insetYHeader": "Y 上下内边距",
    "topLeftInsetLabel": "上边·左孔",
    "topRightInsetLabel": "上边·右孔",
    "bottomLeftInsetLabel": "下边·左孔",
    "bottomRightInsetLabel": "下边·右孔",
    "leftTopInsetLabel": "左边·上孔",
    "leftBottomInsetLabel": "左边·下孔",
    "rightTopInsetLabel": "右边·上孔",
    "rightBottomInsetLabel": "右边·下孔",
    "secHoles": "定位点",
    "holeDiameter": "定位点外径",
    "footnote": "每条启用工艺边两端各放 1 个圆形定位点（不钻孔）：Top 铜点 + Top Solder 开窗 + Top Overlay 丝印环。每个定位点可分别设置 X（左右）和 Y（上下）内边距。板边线绘于机械层 1 和 Keep-Out 层；再次生成会替换 BE_TOOL_* 定位点与带标记的板边线，请先备份。",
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
    "ready": "就绪 - 将在以下工艺边上放置 {1} 个圆形定位点：{2}。参数已直接标注在预览图上。",
    "notePrefix": "  \u63d0\u793a\uff1a{1}",
    "applied": "已应用：外框已更新；写入 {1} 个圆形定位点（铜点＋阻焊开窗＋丝印环）及 {2} 条板边线（机械层1/Keep-Out）。可按 Ctrl+Z 撤销。",
    "generationStopped": "\u751f\u6210\u4e2d\u65ad\uff1a{1}\u3002\u8bf7\u68c0\u67e5 PCB\uff0c\u5fc5\u8981\u65f6\u64a4\u9500\u3002",
    "generationFailed": "\u751f\u6210\u5931\u8d25\uff1a{1}",
    "derivedLine1": "定位点：{1} 个    |    外径：{2} mm",
    "derivedLine2": "\u5f53\u524d PCB \u5916\u6846\uff1a{1} \u00d7 {2} mm",
    "frameSmaller": "\u65b0\u5916\u6846\uff08{1} \u00d7 {2} mm\uff09\u5c0f\u4e8e\u5f53\u524d PCB \u5916\u6846\uff08{3} \u00d7 {4} mm\uff09\u3002\u8bf7\u5bf9\u7167\u7070\u8272\u865a\u7ebf\u8303\u56f4\uff0c\u6216\u589e\u5927\u677f\u5185\u957f\u5ea6/\u5bbd\u5ea6\uff08\u6216\u51cf\u5c0f\u8fb9\u5bbd\uff09\u3002",
    "previewTitle": "\u5b9e\u65f6\u9884\u89c8",
    "previewFrame": "\u5916\u6846 {1} \u00d7 {2} mm   \u5706\u89d2 R{3}",
    "previewLegend": "金色：外框板边    |    青色虚线：工艺边内边界    |    灰色：当前范围",
    "previewLegend2": "定位点：黄环 Top Overlay / 紫区 Top Solder 开窗 / 红点 Top Layer 铜点",
    "previewModes": "\u6a21\u5f0f  {1}",
    "previewNoDims": "\u8bf7\u8f93\u5165\u5927\u4e8e 0 \u7684\u677f\u5185\u957f\u5ea6\u548c\u5bbd\u5ea6\u4ee5\u9884\u89c8\u3002",
    "previewNotReady": "\u6682\u4e0d\u53ef\u751f\u6210 - {1}",
    "previewFooter": "定位点 {1} 个    |    外径 {2} mm    |    各孔 X/Y 内边距独立    |    {3} px/mm",
    "previewWarn": "\u63d0\u793a\uff1a{1}",
    "edgeTop": "上边  {1} 点",
    "edgeRight": "右边  {1} 点",
    "edgeBottom": "下边  {1} 点",
    "edgeLeft": "左边  {1} 点",
    "dimLength": "\u957f {1} mm",
    "dimWidth": "\u5bbd {1} mm",
    "dimInnerLength": "\u677f\u5185\u957f {1} mm",
    "dimInnerWidth": "\u677f\u5185\u5bbd {1} mm",
    "insetTableTitle": "\u5b9a\u4f4d\u70b9\u5185\u8fb9\u8ddd - X \u5de6\u53f3\uff0cY \u4e0a\u4e0b\uff08mm\uff09",
    "insetLeftShort": "左内 {1}",
    "insetRightShort": "右内 {1}",
    "insetTopShort": "上内 {1}",
    "insetBottomShort": "下内 {1}",
    "dimRadius": "\u5706\u89d2 R{1}",
    "railWidthTB": "\u4e0a/\u4e0b\u8fb9\u5bbd {1} mm",
    "railWidthLR": "\u5de6/\u53f3\u8fb9\u5bbd {1} mm",
    "holeDiaCallout": "定位点 Ø{1} mm",
    "previewHoleLegend": "黄环 / 紫区 / 红点 = 定位点（不钻孔）",
    "insetTableHint": "点击编号或行局部放大",
    "zoomBadge": "局部放大  ·  定位点 {1} / {2}",
    "zoomHint": "点击放大区域以外任意位置，恢复全局预览。",
    "zoomHint2": "X = 定位点中心到最近左/右外框边    |    Y = 定位点中心到最近上/下外框边",
    "zoomInfo": "放大 ×{1}    |    {2}    |    外框 {3} × {4} mm",
    "zoomDimX": "X 内边距 {1} mm",
    "zoomDimY": "Y 内边距 {1} mm",
    "zoomCardTitle": "定位点参数",
    "zoomParamXLabel": "X 内边距  ·  距{1}",
    "zoomParamYLabel": "Y 内边距  ·  距{1}",
    "zoomParamDiaLabel": "定位点外径",
    "zoomParamCenterLabel": "中心坐标（左下角为原点）",
    "zoomCenterValue": "X {1}    Y {2} mm",
    "zoomRailInfo": "所在工艺边：{1}    |    边宽 {2} mm",
    "zoomFooter": "局部放大 ×{1}  ·  {2} px/mm  ·  修改左侧参数即时联动",
}

CORE_ZH = r'''
    function localizeCore(text, lang) {
        var s = String(text);
        if (lang !== "zh") {
            return s;
        }
        var fieldMap = [
            ["Inner board length", "板内长度"],
            ["Inner board width", "板内宽度"],
            ["Corner radius", "外框圆角半径"],
            ["Top/Bottom rail width", "上/下边宽度"],
            ["Left/Right rail width", "左/右边宽度"],
            ["Hole diameter", "定位点直径"],
            ["Top rail left-hole inset", "上边左孔内边距"],
            ["Top rail left-hole top inset", "上边左孔上内边距"],
            ["Top rail right-hole inset", "上边右孔内边距"],
            ["Top rail right-hole top inset", "上边右孔上内边距"],
            ["Bottom rail left-hole inset", "下边左孔内边距"],
            ["Bottom rail left-hole bottom inset", "下边左孔下内边距"],
            ["Bottom rail right-hole inset", "下边右孔内边距"],
            ["Bottom rail right-hole bottom inset", "下边右孔下内边距"],
            ["Left rail top-hole inset", "左边上孔内边距"],
            ["Left rail top-hole left inset", "左边上孔左内边距"],
            ["Left rail bottom-hole inset", "左边下孔内边距"],
            ["Left rail bottom-hole left inset", "左边下孔左内边距"],
            ["Right rail top-hole inset", "右边上孔内边距"],
            ["Right rail top-hole right inset", "右边上孔右内边距"],
            ["Right rail bottom-hole inset", "右边下孔内边距"],
            ["Right rail bottom-hole right inset", "右边下孔右内边距"]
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
            if (labelZh(m[1]) !== m[1]) return labelZh(m[1]) + "必须为数字。";
            return m[1] + " 必须为数字。";
        }
        m = s.match(/^(.+) cannot be negative\.$/);
        if (m && labelZh(m[1]) !== m[1]) {
            return labelZh(m[1]) + "不能为负数。";
        }
        m = s.match(/^(.+) must be greater than zero when its rail is active\.$/);
        if (m && labelZh(m[1]) !== m[1]) {
            return "启用该孔所在工艺边时，" + labelZh(m[1]) + "必须大于 0。";
        }
        if (s === "Inner board length and inner board width must both be greater than zero.") return "板内长度和板内宽度都必须大于 0。";
        if (s === "Corner radius cannot be negative.") return "外框圆角半径不能为负数。";
        m = s.match(/^Corner radius must not exceed half of the smaller outer dimension \(([^)]+)\)\.$/);
        if (m) return "外框圆角半径不能超过较小外框尺寸的一半（" + m[1] + " mm）。";
        if (s === "Top/Bottom rail width cannot be negative.") return "上/下边宽度不能为负数。";
        if (s === "Top/Bottom rail width must be greater than zero when those rails are active.") return "启用上/下工艺边时，其宽度必须大于 0。";
        if (s === "Left/Right rail width cannot be negative.") return "左/右边宽度不能为负数。";
        if (s === "Left/Right rail width must be greater than zero when those rails are active.") return "启用左/右工艺边时，其宽度必须大于 0。";
        if (s === "Hole diameter must be greater than zero.") return "定位点直径必须大于 0。";
        if (s === "Top/Bottom end spacing cannot be negative.") return "上/下边两侧间距不能为负数。";
        if (s === "Top/Bottom end spacing must be greater than zero when those rails are active.") return "启用上/下工艺边时，两侧间距必须大于 0。";
        if (s === "Left/Right end spacing cannot be negative.") return "左/右边两侧间距不能为负数。";
        if (s === "Left/Right end spacing must be greater than zero when those rails are active.") return "启用左/右工艺边时，两侧间距必须大于 0。";
        if (s === "No process rails are selected; only the outer board outline will be generated.") return "未选择任何工艺边，将只生成外框轮廓。";
        if (s === "Top/Bottom mode is not valid.") return "上下模式无效。";
        if (s === "Left/Right mode is not valid.") return "左右模式无效。";
        if (s === "Edge mode is not valid.") return "板边模式无效。";
        if (s === "Left/Right rail widths leave no usable width for the Top/Bottom rails.") return "左/右工艺边宽度过大，上/下工艺边没有可用宽度。";
        if (s === "Top/Bottom rail widths leave no usable height for the Left/Right rails.") return "上/下工艺边宽度过大，左/右工艺边没有可用高度。";
        if (s === "Top/Bottom rail width is too large for the outer height. Reduce the Top/Bottom rail width.") return "上/下边宽度相对于外框高度过大。请减小上/下边宽度。";
        if (s === "Left/Right rail width is too large for the outer width. Reduce the Left/Right rail width.") return "左/右边宽度相对于外框宽度过大。请减小左/右边宽度。";
        m = s.match(/^The rounded outer corner clips the (.+) rail boundary\. Reduce the corner radius or increase the rail width\.$/);
        if (m) {
            var sideMap = { Top: "上边", Right: "右边", Bottom: "下边", Left: "左边" };
            return "外框圆角与" + (sideMap[m[1]] || m[1]) + "工艺边内边界相交。请减小圆角半径或增大边条宽度。";
        }
        if (s === "Hole diameter must not exceed the Top/Bottom rail width so the positioning hole stays inside the rail.") return "定位点直径不能大于上/下边宽度，否则定位点无法完全落在工艺边内。";
        if (s === "Hole diameter must not exceed the Left/Right rail width so the positioning hole stays inside the rail.") return "定位点直径不能大于左/右边宽度，否则定位点无法完全落在工艺边内。";
        if (s === "Top/Bottom end spacing leaves too little material between the two positioning holes. Reduce the end spacing or the hole diameter.") return "上/下边的两侧间距太小，两端的定位点之间板材不足。请减小两侧间距或外径。";
        if (s === "Left/Right end spacing leaves too little material between the two positioning holes. Reduce the end spacing or the hole diameter.") return "左/右边的两侧间距太小，两端的定位点之间板材不足。请减小两侧间距或外径。";
        m = s.match(/^Positioning mark (BE_TOOL_\d+) is not fully inside its (Top|Right|Bottom|Left) process rail; check its X\/Y insets\.$/);
        if (m) {
            var railSideMap = { Top: "上边", Right: "右边", Bottom: "下边", Left: "左边" };
            return "定位点 " + m[1] + " 没有完全落在" + (railSideMap[m[2]] || m[2]) + "工艺边内，请检查其 X/Y 内边距。";
        }
        m = s.match(/^Positioning hole (BE_TOOL_\d+) would not fit inside the rounded outer outline\. Increase the affected hole inset, reduce the hole diameter, or reduce the corner radius\.$/);
        if (m) return "定位点 " + m[1] + " 无法完全落在圆角外框内。请增大该孔的内边距、减小定位点外径或减小圆角半径。";
        m = s.match(/^Positioning holes (BE_TOOL_\d+) and (BE_TOOL_\d+) overlap \(center distance (.+) mm is less than hole diameter (.+) mm\)\. Increase the affected hole insets or reduce the hole diameter\.$/);
        if (m) return "定位点 " + m[1] + " 与 " + m[2] + " 重叠（中心距 " + m[3] + " mm 小于外径 " + m[4] + " mm）。请增大相关定位孔的内边距或减小定位点外径。";
        m = s.match(/^Only (.+) mm of rail material remains around the positioning holes; 0\.5 mm or more is recommended\.$/);
        if (m) return "定位点周围的边条余料仅 " + m[1] + " mm；建议保留至少 0.5 mm。";
        return s;
    }
'''


def js(value):
    return json.dumps(value, ensure_ascii=True)


def dict_js(d):
    return ",\n".join("            %s: %s" % (js(k), js(v)) for k, v in d.items())


core_ascii = CORE_ZH.encode("ascii", "backslashreplace").decode("ascii")
body = """/*
 * BoardEdgeLanguage.js -- generated by tools/build_language.py.
 * ASCII-only source (Chinese strings are \\\\uXXXX escapes). Do not edit by hand.
 */
var BoardEdgeLanguage = (function () {
    var texts = {
        en: {
%s
        },
        zh: {
%s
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
%s

    return { texts: texts, T: T, localizeCore: localizeCore };
})();

if (typeof module !== "undefined" && module.exports &&
    typeof process !== "undefined" && process.versions && process.versions.node) {
    module.exports = BoardEdgeLanguage;
}
""" % (dict_js(EN), dict_js(ZH), core_ascii)

OUT.write_text(body, encoding="ascii", newline="\n")
print("Wrote", OUT, "(%d bytes)" % len(body.encode("ascii")))
