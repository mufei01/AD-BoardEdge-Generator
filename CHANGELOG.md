# Changelog

## 1.6.0 — 2026-12-23

### Added

- **Interactive click-to-zoom local preview.** The live preview is now clickable:
  - Click any **inset-table row**, the numbered **badge** in the drawing, or a **positioning mark** → the same 640×694 preview switches to a local zoom centered on that mark, anchored to its nearest left/right and top/bottom outer-frame edges.
  - The zoom draws the selected mark at a larger scale with the gold outer frame, cyan dashed rail boundaries and both **X / Y inset dimension lines** (`X inset 5.00 mm`, `Y inset 3.50 mm`), plus a parameter card with the mark identity (`上边·左孔 / BE_TOOL_001`), X inset, Y inset, mark outer diameter, centre coordinates (bottom-left origin), owning process rail and rail width.
  - Click **anywhere outside the zoomed mark / parameter card** (viewport background, header, footer) → the global overview is restored. Clicking inside the parameter card or on the selected mark keeps the zoom; a visible mark of another hole in the same crop focuses that hole.
  - While zoomed, edits on the left (this mark's X / Y insets, diameter, board size, rail widths…) refresh both the zoomed drawing and the parameter card live. An invalid interim value (e.g. an empty field) shows the normal global “not ready” preview and keeps the selection, restoring the zoom once the value is valid again. If a mode change removes the selected mark, the selection is cleared and the overview stays.
  - Hovering a row / badge / mark highlights it (hand cursor); a hint is shown at the right of the inset-table title in both languages.
- New bilingual strings for the zoom header, hint, dimension labels and parameter card; the generated language module stays ASCII-only.

### Changed

- `BoardEdgeGenerator.dfm`: `imgPreview` now wires `OnClick`, `OnMouseDown` and `OnMouseMove` to the new preview interaction handlers.
- `tests/preview.test.js` (new, dependency-free Node + vm + recording VCL canvas/form mock): 10 checks covering hit targets, hover, row/badge/mark zoom, inside/outside clicks, live updates and invalid-value recovery, mode-change selection clearing, English labels, and no-overlap text layout for all 8 marks in all-four mode and single-column modes (zh/en). `npm test` now runs **28 core + 6 language + 10 preview = 44 checks**.
- Docs (README, README_EN, MANUAL) updated for the zoom interaction; README badges/test counts refreshed.

## 1.5.1 — 2026-12-23

### Changed

- **First-use defaults updated to the supplied screenshot values.**
  - Default UI language remains **中文** (fresh install; switching still persists per user).
  - Default edge layout is now **上下模式** (`edgeMode: "horizontal"`, combo index 0, top/bottom rails) instead of `all`.
  - Default rail widths: **Top/Bottom 6 mm** and **Left/Right 6 mm**.
  - Default hole insets (X left/right, Y top/bottom): top-left **5 / 3.5**, top-right **5 / 3.5**, bottom-left **15 / 3.5**, bottom-right **5 / 3.5**, left-top **3.5 / 5**, left-bottom **3.5 / 5**, right-top **3.5 / 5**, right-bottom **3.5 / 15** (mm).
  - Defaults that are unchanged: inner board 110 × 60, corner radius 2, positioning-mark outer diameter 2.
  - With these defaults the first-run plan is 4 marks (top/top/bottom/bottom), outer **110 × 72** mm.
- Omitted inset fields now always fall back to the fixed `DEFAULT_OPTIONS` values above; the old auto "half the rail width / centred" fallback was removed. Changing a rail width no longer moves holes automatically — set the X/Y insets explicitly if re-centring is desired.
- The dialog DFM defaults and `ItemIndex` now mirror the first-use defaults (both rail edits 6.000, all 16 inset edits, combo at 上下模式).
- Default-mode-aware fallback when reopening an already-generated board without saved settings subtracts only the rails enabled by the default mode.
- Node suite updated for the new defaults (28 core + 6 language checks still pass); docs updated.

## 1.5.0 — 2026-12-23

### Changed

- **Mode names now follow the sides that carry the rails.** 上下模式 (`edgeMode: "horizontal"`) enables the **top + bottom** horizontal rails; 左右模式 (`edgeMode: "vertical"`) enables the **left + right** vertical rails; 上下左右模式 (`all`) enables all four. This fixes the reversed 上下/左右 naming from v1.3/v1.4. `EDGE_MODES` order is now `["horizontal", "vertical", "all"]`, matching the combo order 上下 → 左右 → 全部. English captions are now `Top/Bottom rails` / `Left/Right rails` / `All four sides`.
- **`boardLength` / `boardWidth` now mean the INNER board clear size (板内长度 / 板内宽度), excluding rails.** The outer rounded frame written to the PCB is the inner size plus the rails enabled on each side:
  - 上下模式: outer = `boardLength` × (`boardWidth + 2 × tbRailWidth`);
  - 左右模式: outer = (`boardLength + 2 × lrRailWidth`) × `boardWidth`;
  - 上下左右模式: outer = (`boardLength + 2 × lrRailWidth`) × (`boardWidth + 2 × tbRailWidth`).
  - UI labels changed to `板内长度 (X)` / `板内宽度 (Y)` (`Inner board length/width`), section title to `板内尺寸（不含工艺边）` (`INNER BOARD SIZE`). Defaults are now inner 110 × 60 so the default outer footprint stays 120 × 70 with 5 mm rails.
  - The preview, ghost comparison, `frameSmaller` warning, BoardOutline writer and post-generate existing-size state all use the derived **outer** dimensions; hole coordinates are relative to the outer frame.
  - First-run initialization now treats the current PCB outline as the inner board (rails are added outside it). Reopen without saved settings subtracts the default rails from the existing outer outline.
  - Old "rail width leaves no usable inner area / too large for outer" errors are obsolete because rails grow the outer frame; corner-radius validation now uses the outer frame size.
- Settings schema is now **6**. Same-board schema 4/5 settings (outer sizes) are migrated on load by subtracting the active rails to obtain the new inner sizes; schema 4 additionally fills the new cross-rail insets with half the current rail width.
- Node suite grows to **28 core checks** (adds inner→outer dimension tests for all three modes and the mode enum/flags mapping).
- **Cleaner preview presentation.** The 16 per-mark dimension labels / leader lines around the frame are replaced by numbered mark badges **1–8** plus a compact **MARK INSETS** table below the drawing (one row per mark: label, X, Y). The table lives in its own reserved area, so values no longer overlap regardless of how small the insets or how large the outer frame is. The diagram still dimensions the outer length/width outside and the rail widths; it now also draws the **inner board length/width** with green dimension lines inside the frame. The old in-diagram radius callout and diameter leader were removed (radius is in the heading, outer diameter in the footer).
- Preview bitmap grew from 640×556 to **640×694** (same height as the settings panel) to make room for the table; form size is unchanged.

## 1.4.0 — 2026-12-23

### Added

- **Per-mark X and Y insets (16 independent fields).** Every one of the eight positioning marks now has both a left/right inset (`X`: centre to nearest left/right outer edge) and a top/bottom inset (`Y`: centre to nearest top/bottom outer edge). New fields: `topLeftYInset`, `topRightYInset`, `bottomLeftYInset`, `bottomRightYInset`, `leftTopXInset`, `leftBottomXInset`, `rightTopXInset`, `rightBottomXInset`; the historical eight inset keys remain the along-rail insets with unchanged meaning.
- Dialog: each mode shows its active rail family with 4 holes × X/Y inputs (8 fields); **上下左右模式** shows both families (16 fields). New column headers `X: left/right inset` / `Y: top/bottom inset` and bilingual group titles.
- Preview annotates **both** inset directions for every mark (along-rail dimension as before plus a cross-rail dimension); the mark-diameter callout now picks a free label spot instead of covering an inset label.
- New non-blocking warning when a mark is no longer fully inside its own process rail after a free X/Y move.

### Changed

- Cross-rail inset defaults: half the applicable rail width (centre of the rail) when omitted. Geometry/validation of the new fields and the per-mode ignoring of hidden groups are covered by the Node suite (now 26 core checks).
- Removed the four static "rail insets leave too little material" checks: with independent X/Y the two marks can be staggered, so overlap is now judged only by actual centre distance (`< D`).
- Dialog height grew to fit the 16 inset inputs; preview bitmap/drawing area is unchanged.
- Settings schema is now **5**. Same-board schema-4 settings are migrated: old insets kept, new cross-rail insets default to half the current rail width.

## 1.3.0 — 2026-12-23

### Changed

- Edge layout now follows the annotated direction convention: **上下模式** enables the left/right vertical rails (two marks per rail arranged up/down); **左右模式** enables the top/bottom horizontal rails (two marks per rail arranged left/right); **上下左右模式** enables all four.
- Mode-dependent controls: 上下模式 shows only Left/Right rail width plus the four **上下内边距** fields; 左右模式 shows only Top/Bottom rail width plus the four **左右内边距** fields; all-four shows both groups (8 inputs). Hidden values are preserved when switching modes.
- Replaced the two shared end-spacing values with **eight independent per-hole inset fields**: `topLeftInset`, `topRightInset`, `bottomLeftInset`, `bottomRightInset`, `leftTopInset`, `leftBottomInset`, `rightTopInset`, `rightBottomInset` (default 8 mm each, measured from hole centre to nearest outer panel edge).
- Preview now annotates every active hole's own inset (`左内/右内/上内/下内`) with independent dimension lines and per-hole values.
- Validation is per active rail and per hole (hole circle fit, rail-pair material, adjacent-hole overlap); inactive mode controls are ignored.
- Settings schema is now **4**; schema-3 and earlier settings are ignored safely. English Edge layout captions now describe rails explicitly (`Vertical rails (up/down holes)`, `Horizontal rails (left/right holes)`, `All four sides`).

## 1.2.0 — 2026-12-23

### Changed

- Restyled the rail positioning marks to match the supplied Altium reference image. Each mark is now three concentric features, **with no drilled hole**: Top Layer red copper dot (Ø0.312×D), Top Solder purple opening (Ø0.836×D), Top Overlay yellow silkscreen ring (outer Ø=D, line width 0.028×D). `holeDiameter` / “定位点外径” is the overall outer ring diameter.
- Marks are implemented as Top Layer SMD free pads plus manual solder-mask/paste cache values and 96 tagged Top Overlay track segments per ring; the overlay tracks are removed and rebuilt on every run.
- Manual negative Top Paste expansion collapses the paste aperture (not printed as solder paste).
- Preview now draws the same yellow ring / purple opening / red copper dot style as the PCB.
- UI, validation wording, preview legend and manuals describe positioning marks instead of NPTH holes.

## 1.1.0 — 2026-12-23

### Changed

- **Unified Edge layout selector with exactly three choices**: `Top / Bottom` (上下模式), `Left / Right` (左右模式), and `Top / Bottom / Left / Right` (上下左右模式). In Top/Bottom mode only the two horizontal rails, their four NPTH positioning holes and their boundary lines are generated; Left/Right mode is symmetric; All-sides mode generates all four rails / eight holes.
- Edge-layout choice is stored in settings schema 3 and shown in the preview mode summary. Settings from schema 2 are ignored safely (first open falls back to defaults).
- Inner rail-boundary lines now run along their full outer chord and meet the outer outline at both ends through the rounded-corner zones.
- The preview annotation subset and docs reflect the single mode control.

### Added

- Interactive Altium Designer script form with real-time, fully annotated preview and English/Chinese switching.
- Custom outer length, outer width, corner radius (true `BoardOutline` arcs), rail widths, per-axis end spacings, and NPTH positioning-hole diameter.
- Two circular non-plated positioning holes per active rail, centred through rail thickness.
- Edge artwork on both **Mechanical 1** and **Keep-Out Layer**; tagged tracks and pads are cleanly replaced on re-generation.
- Per-board last-used settings persistence.
- Geometry/validation core with 23 Node checks and 6 localization checks.
- Chinese and English manuals, actual AD21 screenshots and verification record.

### Verified

- Altium Designer 21.2.0.30 live dialog, real-time updates, language switching, generation read-back, custom geometry, modes and clean replacement.
- See `docs/VERIFICATION.md`; AD16–AD20 were not available for live execution in this environment.
