# AD Board Edge Generator

[![GitHub release](https://img.shields.io/github/v/release/mufei01/AD-BoardEdge-Generator?color=0d7464&label=release)](https://github.com/mufei01/AD-BoardEdge-Generator/releases/latest)
[![Altium Designer](https://img.shields.io/badge/Altium%20Designer-16%2B-orange)](https://www.altium.com/)
[![Tests](https://img.shields.io/badge/tests-44%20passing-brightgreen)](docs/VERIFICATION.md)

[Project intro (中文)](PROJECT_INTRO.md) · [中文简介](README.md) · [中文完整手册](docs/MANUAL.md) · [Changelog](CHANGELOG.md) · [Verification](docs/VERIFICATION.md) · [Releases](https://github.com/mufei01/AD-BoardEdge-Generator/releases)

An Altium Designer 16+ script plug-in that adds **rounded breakaway process rails** around the current PCB/panel and places **two circular machine-positioning marks on every active rail**. Parameters are annotated live on the preview; the UI switches between Chinese and English.

**Positioning-mark style from the supplied reference (no drill):** a red **Top Layer** copper dot, a purple **Top Solder** opening, and a yellow **Top Overlay** silkscreen ring — three concentric layers.

![Live preview](docs/screenshots/preview-en.png)

![Actual AD21 generated mark closeup](docs/screenshots/generated-mark-detail.png)

> The dialog screenshot above is from an early version and only illustrates the mark style / preview colours (the current preview uses numbered marks + an inset table to avoid overlapping text). Chinese manual: [docs/MANUAL.md](docs/MANUAL.md); Chinese intro: [README.md](README.md).

## Quick start

1. Open a `.PcbDoc` in Altium Designer and make it active.
2. Open `AD-BoardEdge-Generator.PrjScr` via **File > Open**.
3. Run **File > Run Script...** → script `BoardEdgeGenerator.js` → procedure `OpenBoardEdgeGenerator`.
4. Choose an **Edge layout**, enter the **inner board length / width** (the clear size between the rails), adjust the X (left/right) and Y (top/bottom) insets, watch the live preview.
5. Click **Generate on PCB**; save the PCB yourself.

No DLL, installation, administrator rights, or third-party runtime is needed.

## Edge layouts — named by the sides that carry the rails

The single **Edge layout** combo has three entries, in this order: **up/down mode → left/right mode → all four sides**.

| Choice | Active rails | Marks | Controls shown |
|---|---|---:|---|
| **Top/Bottom rails** (`上下模式`, `horizontal`, **default**) | **top + bottom horizontal rails**; holes arranged left/right | 4 | Top/Bottom rail width + X/Y insets for those 4 marks (8 fields; the along-rail distance is the top/bottom inset Y) |
| **Left/Right rails** (`左右模式`, `vertical`) | **left + right vertical rails**; holes arranged up/down | 4 | Left/Right rail width + X/Y insets for those 4 marks (8 fields; the along-rail distance is the left/right inset X) |
| **All four sides** (`上下左右模式`) | all four rails | 8 | both rail widths + all 16 inset fields |

A mode is determined by **which two sides have rails**: top/bottom = up/down mode, left/right = left/right mode. Inactive-side parameters are hidden and ignored (including range checks); switching modes preserves their entered values.

## Inner board size + rails = outer frame

`boardLength` / `boardWidth` are now the **inner board clear sizes** between the rails (the length / width of the board inside). The outer rounded frame written to the PCB is the inner size plus the rails enabled on each side. Let `OW` / `OH` be the outer frame total length / width:

| Mode | `OW` outer length | `OH` outer width |
|---|---|---|
| 上下模式 (`horizontal`) | `boardLength` | `boardWidth + 2 × tbRailWidth` |
| 左右模式 (`vertical`) | `boardLength + 2 × lrRailWidth` | `boardWidth` |
| 上下左右模式 (`all`) | `boardLength + 2 × lrRailWidth` | `boardWidth + 2 × tbRailWidth` |

Example: inner 152.4 × 101.6 with 5 mm rails → all-four outer 162.4 × 111.6; left/right mode → outer 162.4 × 101.6; top/bottom mode → outer 152.4 × 111.6.

First-use defaults: Chinese UI, **up/down mode**, inner 110 × 60, corner radius 2, mark diameter 2, top/bottom rail width 6, left/right rail width 6. Inset defaults (X / Y): top-left 5 / 3.5, top-right 5 / 3.5, bottom-left 15 / 3.5, bottom-right 5 / 3.5, left-top 3.5 / 5, left-bottom 3.5 / 5, right-top 3.5 / 5, right-bottom 3.5 / 15. Default outer frame in up/down mode is 110 × 72 (122 × 72 when all four sides are enabled).

All inset values are measured from the **outer frame edge** (rails included), i.e. against `OW` / `OH`.

## Independent per-mark X and Y insets — 16 fields

Every positioning mark has **two** independent inset fields:

- **Left/right inset (X)** — horizontal distance from the mark centre to the nearest left or right outer edge;
- **Top/bottom inset (Y)** — vertical distance from the mark centre to the nearest top or bottom outer edge.

8 marks × 2 directions = **16 independent values**. Changing one value moves only its own mark: a mark can be positioned freely in both X and Y, not just along the rail.

| Mark (rail) | X key (measured to) | Default | Y key (measured to) | Default |
|---|---|---:|---|---:|
| Top · left (top rail) | `topLeftInset` (left edge) | 5 | `topLeftYInset` (top edge) | 3.5 |
| Top · right (top rail) | `topRightInset` (right edge) | 5 | `topRightYInset` (top edge) | 3.5 |
| Bottom · left (bottom rail) | `bottomLeftInset` (left edge) | 15 | `bottomLeftYInset` (bottom edge) | 3.5 |
| Bottom · right (bottom rail) | `bottomRightInset` (right edge) | 5 | `bottomRightYInset` (bottom edge) | 3.5 |
| Left · top (left rail) | `leftTopXInset` (left edge) | 3.5 | `leftTopInset` (top edge) | 5 |
| Left · bottom (left rail) | `leftBottomXInset` (left edge) | 3.5 | `leftBottomInset` (bottom edge) | 5 |
| Right · top (right rail) | `rightTopXInset` (right edge) | 3.5 | `rightTopInset` (top edge) | 5 |
| Right · bottom (right rail) | `rightBottomXInset` (right edge) | 3.5 | `rightBottomInset` (bottom edge) | 15 |

- The eight historical `*Inset` keys are the **along-rail** insets (X for top/bottom-rail marks, Y for left/right-rail marks) and keep their v1.3 meaning, so old values remain valid.
- The eight new keys are the **cross-rail** insets: `*YInset` is measured from the top/bottom edge, `*XInset` from the left/right edge.
- Defaults are the fixed values in the table above (the first-use reference screenshot values); they are **not** auto-centred from the rail width any more. When the API omits fields the core uses `DEFAULT_OPTIONS`; the dialog fields hold explicit values, so after changing a rail width set the cross-rail insets to half of the new width if you want them centred.
- A mark may be moved off its own rail: as long as its full circle still fits inside the outer outline and does not overlap another mark, generation is allowed and an amber "not fully inside its process rail" warning is shown.

The preview uses a **numbered-mark + inset-table** layout instead of placing 16 dimension labels around the frame:

- outside the frame, dimension lines show the **outer length / outer width**, with the outer size and corner radius in the heading; small labels show the top/bottom and left/right rail widths;
- inside the frame, green dimension lines show the **inner board length / inner board width** (`INNER L 152.40 mm`, `INNER W 101.60 mm`);
- every active mark gets a circular number **1–8**; the **MARK INSETS** table below the drawing lists each mark's `X` (left/right inset) and `Y` (top/bottom inset) on its own row, so values never collide;
- **click any table row, numbered badge or mark to zoom in.** The preview switches to a local zoom anchored on the nearest outer-frame edges, dimensions the selected mark's X / Y insets in place, and shows a parameter card (name, X / Y insets, outer diameter, centre coordinates, rail and rail width). Any click outside the zoomed mark / parameter card — or on the header — restores the global preview. While zoomed, edits on the left refresh the zoom and its dimensions live; an invalid interim value falls back to the normal "not ready" view and restores the zoom when the value becomes valid again.
- the grey dashed rectangle shows the current outline before the change.

The numbers match `BE_TOOL_001..008` and the table rows. Fixed order: top · left, top · right, right · top, right · bottom, bottom · left, bottom · right, left · top, left · bottom (only active rails are numbered, consecutively).

### Coordinates (outer frame bottom-left origin, mm)

With `OW = outer frame length` and `OH = outer frame width` (inner + rails):

- top · left: `x = topLeftInset`, `y = OH − topLeftYInset`
- top · right: `x = OW − topRightInset`, `y = OH − topRightYInset`
- bottom · left: `x = bottomLeftInset`, `y = bottomLeftYInset`
- bottom · right: `x = OW − bottomRightInset`, `y = bottomRightYInset`
- left · top: `x = leftTopXInset`, `y = OH − leftTopInset`
- left · bottom: `x = leftBottomXInset`, `y = leftBottomInset`
- right · top: `x = OW − rightTopXInset`, `y = OH − rightTopInset`
- right · bottom: `x = OW − rightBottomXInset`, `y = rightBottomInset`

Example (inner 152.4 × 101.6, 5 mm rails on all sides → outer 162.4 × 111.6, R2, all-four layout):

```text
X insets (left/right): top-left 7 / top-right 9 / bottom-left 10 / bottom-right 6
                       left-top 2.2 / left-bottom 1.8 / right-top 2.4 / right-bottom 2.7
Y insets (top/bottom): top-left 2.2 / top-right 2.8 / bottom-left 1.8 / bottom-right 3.0
                       left-top 9 / left-bottom 7 / right-top 6 / right-bottom 10
```

The resulting centres (relative to the outer bottom-left) are:

| Mark | Edge | x | y |
|---|---|---:|---:|
| `BE_TOOL_001` | top · left | 7.000 | 109.400 |
| `BE_TOOL_002` | top · right | 153.400 | 108.800 |
| `BE_TOOL_003` | right · top | 160.000 | 105.600 |
| `BE_TOOL_004` | right · bottom | 159.700 | 10.000 |
| `BE_TOOL_005` | bottom · left | 10.000 | 1.800 |
| `BE_TOOL_006` | bottom · right | 156.400 | 3.000 |
| `BE_TOOL_007` | left · top | 2.200 | 102.600 |
| `BE_TOOL_008` | left · bottom | 1.800 | 7.000 |

## Other parameters (mm)

| UI | Internal key | Default | Meaning |
|---|---|---:|---|
| Inner board length (X) | `boardLength` | 110 | Clear board length between the left/right rails |
| Inner board width (Y) | `boardWidth` | 60 | Clear board width between the top/bottom rails |
| Corner radius | `cornerRadius` | 2 | 0 = square; limit is checked against the outer frame |
| Edge layout | `edgeMode` | `horizontal` | `horizontal` = top/bottom rails (default), `vertical` = left/right rails, `all` = `all` |
| Top/Bottom rail width (each) | `tbRailWidth` | 6 | Width of each top/bottom rail (added to outer height only when those rails are active) |
| Left/Right rail width (each) | `lrRailWidth` | 6 | Width of each left/right rail (added to outer width only when those rails are active) |
| Positioning mark outer diameter | `holeDiameter`* | 2 | Overall outer Ø of the yellow ring; two marks per active rail |

\* Internal key kept for source compatibility; it now means overall mark outer diameter, not a drill diameter.

## Positioning-mark style (reference proportions)

Let **D** be `holeDiameter`. All features are concentric:

| Layer / preview colour | Object written | Size | At D = 2.000 mm |
|---|---|---|---:|
| **Top Layer (red)** | Round SMD free pad `BE_TOOL_nnn`; no drill, no net | Ø `0.312 × D` | Ø **0.624 mm** copper dot |
| **Top Solder (purple)** | Manual solder-mask opening on the same pad, purple disc | Ø `0.836 × D` (expansion `0.262 × D`) | Ø **1.672 mm**, expansion 0.524 mm |
| **Top Paste** | Manual negative expansion collapses the aperture; no solder paste |
| **Top Overlay (yellow)** | Yellow ring, 96 short closed-loop track segments per mark | outer Ø D, line width `0.028 × D` | Ø **2.000 mm**, line 0.056 mm |

No drilled hole, no NPTH. Top Layer copper dot and solder-mask opening are one Top Layer free pad with manual `V7_PadCache`; the yellow Top Overlay ring is tagged (`MiscFlag1=True`) track geometry. Show Top Layer + Top Solder + Top Overlay in AD to see the same three-colour mark.

## Validation

- Inner board length and width must be > 0. The outer frame is derived (inner + active rails), so a larger rail width grows the outer frame instead of shrinking the board.
- Corner radius must not exceed half of the smaller **outer** frame dimension.
- Only the active layout's rails, holes and inset group are validated; hidden / inactive groups do not block generation.
- Insets must be >0. For every active mark the whole circle Ø D must fit inside the rounded outer outline (corner-adjacent marks may need larger insets).
- Any two active marks must not overlap: checked by actual centre distance `< D` (the old per-rail "sum of insets" rule is gone because X/Y can now be staggered freely).
- Whole-mark outer Ø D must not exceed the applicable rail width.
- Amber warnings (non-blocking): a mark is not fully inside its own process rail; rail material below 0.5 mm; the new **outer frame** is smaller than the current outline.
- Rail boundaries extend to the outer outline at both ends through rounded corners.

## What is written & regeneration

In one `PCBServer.PreProcess / PostProcess` batch:

1. BoardOutline is replaced by the rounded outer rectangle (inner board + active rails) centred on the old outline's bounding-box centre (true arcs).
2. Each active hole gets a Top Layer round SMD free pad (copper dot, no hole), manual Top Solder opening, collapsed Top Paste aperture, and a Top Overlay ring of 96 tagged track segments. Hole coordinates are relative to the outer frame bottom-left.
3. Mechanical 1 and Keep-Out Layer each receive the complete outer outline polyline + active inner rail boundaries (0.127 mm tracks, `MiscFlag1=True`).
4. Re-running removes old `BE_TOOL_*` free pads and old tagged tracks on Mechanical 1 / Keep-Out / Top Overlay before rewriting. Reserve that name prefix and flag.
5. Last-used settings and language are saved under `%APPDATA%\AD-BoardEdge-Generator`; settings load only for the same board path. Settings schema is now **6** (inner board size + 16 insets). Same-board schema 4/5 settings are migrated: their old outer sizes are reduced by the active rails to obtain the inner size; the old 8 insets are kept and — for schema 4 — the new 8 default to half the current rail width.

It does not drill holes, cut routing slots, auto-save, run DRC, or output Gerber/drill files. Review the grey ghost when shrinking the frame and run your normal DRC.

## Compatibility and tests

- Target **AD16+**; uses legacy JScript/VCL/PCB APIs. Live-verified on **AD21.2.0.30**; **AD16–AD20 were not available for live execution**.
- `node tests/core.test.js` (28 checks), `node tests/language.test.js` (6 checks) and `node tests/preview.test.js` (10 interactive-preview checks) pass. See [docs/VERIFICATION.md](docs/VERIFICATION.md).
- Deployable script is single merged `dist/BoardEdgeGenerator.js` + `.dfm`; do not add the three `src/` JS modules separately to the Altium project.

## Rebuild for developers

```powershell
python tools/build_language.py
python tools/build.py
node tests/core.test.js
node tests/language.test.js
node tests/preview.test.js
```

Version **1.6.0** · see [CHANGELOG.md](CHANGELOG.md) and the [v1.6.0 release notes](docs/RELEASE_NOTES_v1.6.0.md).
