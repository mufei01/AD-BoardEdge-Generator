# AD 板边生成器 v1.6.0

> 本次更新：**实时预览支持点击定位点局部放大**。

## 新增：点击局部放大

- 点击预览下方**定位点内边距表的任意一行**、图中任意**圆形编号**，或直接点击**定位点**，实时预览切换为该点的局部放大图。
- 放大图按该定位点最近的左/右、上/下外框边裁切，保留真实圆角外框、青色虚线工艺边边界和三层定位点样式，并在原位标注该点的 **X 内边距 / Y 内边距** 尺寸线。
- 放大图下方显示**参数卡**：定位点编号与名称（如 `① 上边·左孔 · BE_TOOL_001`）、X 内边距、Y 内边距、定位点外径、中心坐标（左下角为原点）、所在工艺边与边宽。
- **点击放大区域以外任意位置**（参数卡与所选定位点之外，包括预览标题区），立即恢复全局预览。
- 放大状态下修改左侧参数（该点的 X / Y 内边距、外径、板内尺寸、板边模式等），放大图、尺寸线和参数卡**实时联动**。
- 输入暂时无效（例如把字段删空）时先显示全局的“暂不可生成”提示，有效后自动恢复刚才的放大视图；切换模式后若该点已不存在，则清除选择回到全局预览。
- 鼠标悬停在表格行 / 编号 / 定位点时有高亮与手形光标，表格标题右侧有“点击编号或行局部放大”的中英文提示。

## 其他

- 新增 `tests/preview.test.js`（10 项，离线 VCL 表单 + 记录画布模拟），覆盖命中区域、悬停、点击行/编号/定位点放大、点击放大区内外切换、放大时实时修改、无效输入恢复、模式切换清除选择、英文标签与多尺寸/多模式下文字不重叠。
- 测试总数 44 项（28 核心 + 6 语言 + 10 预览），`npm test` 全部通过。
- 仍为纯脚本单文件部署；`dist/BoardEdgeGenerator.js` 与 `dist/BoardEdgeGenerator.dfm` 已同步重建。

## 兼容性

- 目标 **Altium Designer 16+**；本次交互新增的 VCL 事件（`OnClick` / `OnMouseDown` / `OnMouseMove`）与绘制逻辑由离线 mock 覆盖，**尚未在 AD21 实机复测**。
- v1.3 的实机验证记录与 v1.4–v1.6 的离线验证细节见 [VERIFICATION.md](VERIFICATION.md)。

## 安装与使用

1. 下载下方 Asset 中的 `AD-BoardEdge-Generator-v1.6.0.zip` 并解压（或克隆本仓库）。
2. 在 Altium Designer 中打开 `.PcbDoc` 并保持激活。
3. `File > Open` → 打开 `AD-BoardEdge-Generator.PrjScr`。
4. `File > Run Script...` → `BoardEdgeGenerator.js` → **`OpenBoardEdgeGenerator`**。
5. 点击预览下方参数表的任意一行、图中编号或定位点，查看局部放大与参数；点放大区外恢复全局预览；预览确认后点击“生成到 PCB”，自行保存并运行 DRC。

完整功能与参数见 [README.md](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/README.md) 与 [docs/MANUAL.md](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/docs/MANUAL.md)。

## 验证

- Node：`tests/core.test.js` 28 / 28、`tests/language.test.js` 6 / 6、`tests/preview.test.js` 10 / 10 通过。
- 离线 VCL/DFM mock：点击行/编号/定位点放大、放大区内/外点击切换、放大时实时修改与无效输入恢复、模式切换清除选择、中英文与多尺寸下预览文字 0 重叠。
- 实机 AD21 验证基线仍是 v1.3；v1.4–v1.6 的新界面、尺寸语义与点击放大交互尚未实机复测。
