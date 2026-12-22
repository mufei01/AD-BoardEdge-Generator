# AD 板边生成器 v1.5.1

> 本次更新：把**首次打开插件时的默认状态和默认参数**改成指定值。

## 更新内容

### 首次使用默认

- 默认界面语言：**中文**
- 默认板边模式：**上下模式**（上、下两条横向工艺边，`edgeMode: "horizontal"`，下拉框第一项）
- 默认板内尺寸：110 × 60 mm
- 默认圆角：R2
- 默认定位点外径：2 mm
- 默认边宽：**上/下边宽 6 mm**、**左/右边宽 6 mm**

### 默认定位点内边距（X 左右 / Y 上下，mm）

| 孔 | X | Y |
|---|---:|---:|
| 上边·左孔 | 5 | 3.5 |
| 上边·右孔 | 5 | 3.5 |
| 下边·左孔 | 15 | 3.5 |
| 下边·右孔 | 5 | 3.5 |
| 左边·上孔 | 3.5 | 5 |
| 左边·下孔 | 3.5 | 5 |
| 右边·上孔 | 3.5 | 5 |
| 右边·下孔 | 3.5 | 15 |

按这组默认值，首次打开的预览是上下模式 4 个定位点，外框 110 × 72 mm。

### 其他调整

- 省略的内边距字段现在使用上述固定默认值，不再按“边宽的一半自动居中”计算；改边宽不会自动移动孔位，需要居中时手动把对应内边距设为边宽的一半。
- 对话框初始默认值（两个边宽输入框、16 个内边距输入框、模式下拉框）已同步更新。
- 自动化测试与文档已同步更新：`tests/core.test.js` 28 项、`tests/language.test.js` 6 项全部通过。

> 如果你之前打开过某个板并保存过参数（`%APPDATA%\AD-BoardEdge-Generator\last-settings.txt`），该板会继续读取上次保存的设置；要看到新的首次默认，请换一块板或删除该设置文件。

## 安装与使用

1. 下载下方 Asset 中的 `AD-BoardEdge-Generator-v1.5.1.zip` 并解压（或克隆本仓库）。
2. 在 Altium Designer 中打开 `.PcbDoc` 并保持激活。
3. `File > Open` → 打开 `AD-BoardEdge-Generator.PrjScr`。
4. `File > Run Script...` → `BoardEdgeGenerator.js` → **`OpenBoardEdgeGenerator`**。
5. 预览确认后点击“生成到 PCB”，自行保存并运行 DRC。

完整功能与参数见 [README.md](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/README.md) 与 [docs/MANUAL.md](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/docs/MANUAL.md)。

## 验证

- Node：`tests/core.test.js` 28 / 28、`tests/language.test.js` 6 / 6 通过。
- 离线 host/DFM mock：默认中文、默认上下模式（combo index 0）、默认字段值与截图一致、预览 0 文字重叠。
- 实机 AD21 验证基线仍是 v1.3；v1.4 / v1.5.x 的新界面与尺寸语义尚未实机复测。
