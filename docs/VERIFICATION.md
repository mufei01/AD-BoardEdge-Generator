# Verification record — v1.6.0

Date: 2026-12-23 (Asia/Shanghai)

## v1.6.0 addendum — interactive click-to-zoom preview

`tests/preview.test.js` (new, **10 / 10 pass**, dependency-free Node) runs the real
`src/BoardEdgeGenerator.js` inside a Node `vm` with the real core/language modules, a mock
VCL form built from the real DFM control list, and a recording `TCanvas`
(`TextOut`/`Rectangle`/`RoundRect`/`Ellipse`/`MoveTo`/`LineTo`). It does not replace a
native AD21 run; no new native run was made for v1.6.0.

- Global preview emits the click hint, and registers row rectangles + badge circles +
  mark circles for all 4 marks. Hit areas lie inside the 640×694 bitmap.
- Hover (MouseMove) highlights the matching row/mark and sets `Cursor = -21`
  (`crHandPoint`; 0 = default outside). MouseDown alone is enough to capture click
  coordinates even without a preceding MouseMove.
- Clicking a row / badge switches `viewMode` to `zoom` for that mark; the zoom header,
  both in-place dimension labels and all parameter-card values are asserted for
  `上边·左孔 / BE_TOOL_001` (5.00 / 3.50 mm, Ø 2.00 mm, centre X 5.00 Y 68.50 mm, top rail
  6.00 mm) and for `下边·右孔 / BE_TOOL_004` (clicked via its numbered badge; nearest
  edges right/bottom).
- Inside the zoom: clicking the parameter card or the selected mark keeps zoom; clicking
  the viewport background or header restores the global preview and clears the
  selection. The global table/legend is not drawn while zoomed.
- Live update while zoomed: editing `edtTopLeftInset` to 8.000 refreshes the zoom
  dimension/card to `X inset 8.00 mm` and centre X 8.00; an empty (invalid) value falls
  back to the global not-ready view while retaining the selection, then restores the
  zoom when valid again. Switching to 左右模式 (vertical) clears the vanished top-rail
  selection and stays in the global preview.
- English zoom labels are asserted (`ZOOM · MARK 1 / 4`, `MARK PARAMETERS`,
  `X inset 5.00 mm`, `Process rail: Top | rail width 6.00 mm`, …).
- A conservative text-box overlap audit (CJK width = 1.33 × font points, ASCII = 0.62 ×,
  height = 1.34 × + 3 px) reports **0 overlapping labels** for the global view and for
  the zoom view of every mark in all-four mode (zh and en, default and a wide custom
  200×140 board), and for both single-column modes (横向/纵向, zh and en). All recorded
  zoom text is inside the 640×694 bitmap.
- A one-off fuzz pass over zero/max corner radius, small boards, Ø 6 mm marks in a 10 mm
  rail, deep insets, thin-rail warnings and off-rail warnings (zh/en) also produced no
  exceptions, no text-box overlaps and no text outside the bitmap for valid plans.
- The recording canvas was additionally serialized and rendered to a scratch PNG (Pillow
  scratch renderer, not part of the repo) to eyeball the zoom layout: clipped rounded
  outer outline, dashed rail boundary, 3-layer mark, inset dimension lines and parameter
  card are all visible and legible.

Run: `node tests/preview.test.js` (or `npm test` → 28 core + 6 language + 10 preview = **44**).

## Environment

- Altium Designer **21.2.0.30**, Windows x64, installed at `E:\WorkTools\Altium\AD21`.
- Node.js 24.22.1 for dependency-free logic tests; Python 3.14 for build helpers.
- For v1.4–v1.5.1, the desktop Computer Use bridge did not grant access to the Altium
  process (`APP_ACCESS_TIMED_OUT` on the app consent request), so **no new native AD21
  run was performed for v1.4/v1.5**. The native checks at the end are the last live run,
  made for v1.3; the sections that are new are covered by Node + an offline VCL/DFM
  mock as stated.

## Automated tests (Node) — v1.5.1

| Suite | Result | Coverage |
|---|---|---|
| `tests/core.test.js` | **28 / 28 pass** | **first-use defaults: 上下模式 (`horizontal`), inner 110×60, both rails 6 mm, screenshot inset values → outer 110×72, 4 marks**; two marks per active rail, names/order, **上下模式 = horizontal = top/bottom rails**, **左右模式 = vertical = left/right rails**, all-three mode flags + `EDGE_MODES` combo order, **inner board size → outer frame for all modes** (rails added only on active sides), rail widths growing outer while explicit insets stay fixed, all 16 X/Y inset fields independently applied (8 distinct marks), omitted insets use the fixed 3.5 defaults (not rail-centred), explicit override, free placement off the rail warns but generates, hidden mode groups ignored, per-hole rounded-corner fit, actual centre-distance overlap (X/Y staggered marks allowed), outer diameters/warnings, invalid values incl. new inner-size messages, true-arc outline, full-chord boundary extension, helpers |
| `tests/language.test.js` | **6 / 6 pass** | EN/ZH dictionary key parity (77 keys), ASCII-only generated language module, placeholder/fallback, Chinese validation for the new per-mark messages, number/ID preservation, number-format errors for all numeric fields (6 + 16 insets) |

```powershell
node tests/core.test.js
node tests/language.test.js
```

## Offline host / dialog smoke — v1.5.1

`src/BoardEdgeGenerator.js` and `src/BoardEdgeGenerator.dfm` were exercised in a Node `vm`
with a mock VCL form built from the real DFM control list and a recording canvas
(not committed; a temporary verification script):

- `beStyleDialog`, `beApplyLanguage`, and `beInitializeDialog` run without exceptions.
- Combo items after `beApplyLanguage` are `上下模式 | 左右模式 | 上下左右模式`; in English
  `Top/Bottom rails | Left/Right rails | All four sides`.
- v1.5.1 first-use smoke: after `beApplyLanguage` + `beInitializeDialog` on a fresh mock,
  `BE_LANG` is `zh`, combo items are `上下模式 | 左右模式 | 上下左右模式` with index **0**
  (上下模式 / `horizontal`) selected. Fields populate exactly: TB rail **6.000**, LR rail
  **6.000**, top-left X/Y **5.000/3.500**, top-right **5.000/3.500**, bottom-left
  **15.000/3.500**, bottom-right **5.000/3.500**, left-top **3.500/5.000**, left-bottom
  **3.500/5.000**, right-top **3.500/5.000**, right-bottom **3.500/15.000**.
  Only the Top/Bottom rail width and the TB inset group are visible (`groupA=true`,
  `groupB=false`).
- Fresh/default plan: `ok=true`, mode `horizontal`, **4 marks**, outer **110×72**,
  0 warnings, holes 1/top `(5, 68.5)`, 2/top `(105, 68.5)`, 3/bottom `(15, 3.5)`,
  4/bottom `(105, 3.5)`. Preview emits 24 TextOut calls including
  `板内长 110.00 mm` and `板内宽 60.00 mm`; text-box collision audit **0**.
- Mode-switch logic (checked with the new defaults via core): `上下模式` (combo 0,
  `horizontal`) 4 marks / outer 110×72; `左右模式` (combo 1, `vertical`) 4 marks / outer
  122×60; `上下左右模式` (combo 2, `all`) 8 marks / outer 122×72. The mock control
  visibility assertions from v1.5 still apply (TB group only for 上下, LR group only for
  左右, both for all).
- Screenshot-like case (inner 162.4×111.6, rail 6):
  - `上下模式`: only top/bottom rails → 4 marks on top/top/bottom/bottom, outer 162.4×123.6;
  - `左右模式`: only left/right rails → 4 marks on right/right/left/left, outer 174.4×111.6.
- v1.5 preview-layout smoke (with the v1.5 title-block values and custom values) remains
  valid for the table/heading/dimension layout: default all-four emitted
  `板内长 110.00 mm`, `板内宽 60.00 mm`, `定位点内边距 - X 左右，Y 上下（mm）`, eight
  `上边·左孔    X 8.00    Y 2.50`-style rows, and the 8 badge digits next to the marks.
  A simple text-box collision audit over the recorded TextOut rectangles found
  **0 overlapping labels** for: default all-four, 上下模式, 左右模式, wide custom all-four
  (inner 162.4×111.6 + 6 mm rails → outer 174.4×123.6), wide 上下模式 and 左右模式, the
  English UI, and the user's screenshot values (上下模式, 162.4×111.6 inner, 6 mm rail,
  X=3.5 for all four marks, Y=5/5/5/15). Badge placement was changed to slide along the
  rail (top/bottom holes) or along the side (left/right holes) so the two badges at each
  corner (e.g. 1 and 7) no longer overlap; the audit now reports 0.
  The preview bitmap is 640×694; the table has its own reserved band (title y≈468,
  4 rows per column, 2 columns for >4 marks) above the footer (y≈667).
  The old per-hole dimension labels, diameter leader callout and radius callout are gone:
  radius is in the heading (`圆角 R2.00`), diameter in the footer (`外径 2.00 mm`).
- DFM sanity: 66 `object` / 66 `end` lines, unique `TabOrder` 0–22 inside `pnlSettings`;
  controls stay inside the 440 × 694 panel and the 1120 × 830 client area. Initial DFM
  captions / defaults mirror the new inner-size labels (110.000 / 60.000), both rail
  widths 6.000, combo `ItemIndex=0`, and all 16 screenshot inset defaults.
- Schema 6 save field list is driven by `BoardEdgeCore.INSET_KEYS` (16 keys). The schema
  4/5 → 6 migration arithmetic was reviewed: old outer length/width are reduced by the
  rails that the old `edgeMode` enabled (schema 4 also fills the new cross-rail insets from
  the rail centre). The FSO round trip itself was not executed by the mock (no ActiveX).

## Native Altium Designer 21 checks — last live run (v1.3 baseline)

These results are retained from the actual v1.3 run. Mark style, outline writing, rail
boundary logic and the PCB writer are unchanged; hole coordinate and outer/inner sizing
logic changed in the core and are covered by the Node tests above. The v1.5 dialog itself
has not been opened in AD21 here.

**Naming note:** v1.3/v1.4 labels were reversed relative to the current convention. Below,
"v1.3 上下模式 (left/right rails)" is today's **左右模式**; "v1.3 左右模式 (top/bottom
rails)" is today's **上下模式**. The underlying edgeMode strings are unchanged
(`vertical` = left/right rails, `horizontal` = top/bottom rails).

Test PCB: fresh blank `.PcbDoc`, 152.4 × 101.6 mm outline. Plug-in opened via
`File > Run Script...` → `BoardEdgeGenerator.js > OpenBoardEdgeGenerator`.

### 1. Mode-dependent inputs (v1.3)

- Default dialog in all-four mode: eight editable fields in two groups:
  **左右内边距** (`topLeftInset`, `topRightInset`, `bottomLeftInset`, `bottomRightInset`)
  and **上下内边距** (`leftTopInset`, `leftBottomInset`, `rightTopInset`, `rightBottomInset`);
  all started at 8.000 mm. Set them to eight different values via native `WM_SETTEXT`;
  the preview immediately showed eight distinct labels and moved each mark independently.
- v1.3 上下模式 (today 左右模式): left/right rails, 4 marks, Left/Right rail width and
  the four 上下内边距 fields. Screenshot: [mode-zh-vertical.png](screenshots/mode-zh-vertical.png).
- v1.3 左右模式 (today 上下模式): top/bottom rails, 4 marks, Top/Bottom rail width and
  the four 左右内边距 fields. Screenshot: [mode-zh-horizontal.png](screenshots/mode-zh-horizontal.png).
- All-four restored all 8 fields / 8 marks. English UI was toggled and captured:
  [preview-en.png](screenshots/preview-en.png), [applied-en.png](screenshots/applied-en.png);
  Chinese: [preview-zh.png](screenshots/preview-zh.png).

### 2. Native generation with eight independent insets (v1.3)

All-four layout at 162.4 × 111.6 mm, R2, rail widths 5, mark outer Ø2:

```text
topLeftInset=7, topRightInset=9, bottomLeftInset=10, bottomRightInset=6
leftTopInset=9, leftBottomInset=7, rightTopInset=6, rightBottomInset=10
```

Read-back after Generate on PCB (mm from outer bottom-left):

| Mark | Edge | x | y |
|---|---|---:|---:|
| BE_TOOL_001 | top left | 7.000 | 109.100 |
| BE_TOOL_002 | top right | 153.400 | 109.100 |
| BE_TOOL_003 | right top | 159.900 | 105.600 |
| BE_TOOL_004 | right bottom | 159.900 | 10.000 |
| BE_TOOL_005 | bottom left | 10.000 | 2.500 |
| BE_TOOL_006 | bottom right | 156.400 | 2.500 |
| BE_TOOL_007 | left top | 2.500 | 102.600 |
| BE_TOOL_008 | left bottom | 2.500 | 7.000 |

Tagged object read-back in this all-four run: **8 pads + 880 tagged tracks** =
**768 Top Overlay** ring segments + **56 Mechanical 1** + **56 Keep-Out**. Pad
Layer=Top Layer (id 1), `HoleSize=0`, plated=false, pad Ø0.624 mm, solder-mask
valid=manual with expansion 0.524 mm (mask Ø1.672), paste valid=manual with −0.312 mm
expansion (closed aperture), 96 ring segments/mark.

### 3. Native mode read-back and replacement (v1.3)

1. v1.3 左右模式 (top/bottom rails, today 上下模式) with the four horizontal insets 7/9/10/6:
   4 pads only — top (7,109.1), (153.4,109.1); bottom (10,2.5), (156.4,2.5);
   492 tagged tracks = 384 Top Overlay + 54 Mechanical 1 + 54 Keep-Out;
   saved `schema=4 edgeMode=horizontal`.
2. Switched to all-four and generated: 8 pads; 880 tagged tracks; old 4-pad / 492-track
   set removed fully.
3. Switched to v1.3 上下模式 (left/right rails, today 左右模式) and generated: 4 pads —
   right (159.9,105.6), (159.9,10.0); left (2.5,102.6), (2.5,7.0); 492 tagged tracks;
   saved `schema=4 edgeMode=vertical`.
4. Switched back to all-four in English and generated again: 8 pads / 880 tagged tracks.
   These successive generations confirm old marks/rings/edges are replaced, not accumulated.

### 4. Positioning-mark style (v1.2/v1.3, unchanged)

Actual PCB close-up: [generated-mark-detail.png](screenshots/generated-mark-detail.png);
full AD21 board window: [generated-board-en.png](screenshots/generated-board-en.png).
Top Layer copper / Top Solder opening / Top Overlay ring appear in AD with the same
red-purple-yellow concentric look as the supplied reference crop.

### 5. Earlier environment findings retained

- Settings are UTF-16 and read with FSO format −1.
- Non-modal `Show()` is used (AD21 rejects this host's `.ShowModal()` path).
- One merged `dist/BoardEdgeGenerator.js` is required; three separate JS docs caused a
  script-host crash in AD21.
- Canvas `TextOut` must set `Brush.Style = bsClear` for transparent annotations.

## Not exercised here

- **v1.5 live AD21 dialog** (inner-size fields, reversed/reordered mode combo, new X/Y
  edits, schema-6 save/load round-trip, native generation with inner size + rails):
  desktop access for the Altium process was not granted in this session, so these remain
  to be manually spot-checked in AD21. The Node core, build, DFM consistency and mock host
  run all pass.
- AD16–AD20 live environments (not installed). Compatibility is based on legacy API
  usage, not an executed test on those versions.
- Undo via Ctrl+Z was not pressed by the automated audit in either version; generation is
  wrapped in `PCBServer.PreProcess/PostProcess`. Back up important designs.
- Fabrication DRC/Gerber/drill/assembly output was not run. The plug-in writes PCB
  primitives only; review marks and clearances in your fabrication flow.
