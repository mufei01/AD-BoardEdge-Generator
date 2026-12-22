# AD 板边生成器（AD Board Edge Generator）

[![GitHub release](https://img.shields.io/github/v/release/mufei01/AD-BoardEdge-Generator?color=0d7464&label=release)](https://github.com/mufei01/AD-BoardEdge-Generator/releases/latest)
[![Altium Designer](https://img.shields.io/badge/Altium%20Designer-16%2B-orange)](https://www.altium.com/)
[![Tests](https://img.shields.io/badge/tests-44%20passing-brightgreen)](docs/VERIFICATION.md)

[项目介绍](PROJECT_INTRO.md) · [English manual](README_EN.md) · [完整手册](docs/MANUAL.md) · [更新日志](CHANGELOG.md) · [Releases](https://github.com/mufei01/AD-BoardEdge-Generator/releases)

面向 Altium Designer 16+ 的纯脚本插件：给现有 PCB / 拼板外围自动生成**可掰断的圆角工艺边**和**圆形机器定位点**。参数实时预览，支持中文 / English 切换。

## 功能介绍

- **三种板边模式**：上下模式（上、下两条横向工艺边，**默认**）、左右模式（左、右两条竖向工艺边）、上下左右模式（四条边）。
- **板内尺寸输入**：填写工艺边内侧的板内长度 / 宽度，外框自动加上启用的工艺边。
- **每孔 X / Y 双向定位**：8 个定位点共 16 个独立内边距（左右 X / 上下 Y），可逐孔单独调整。
- **三层同心定位点**：Top Layer 铜点 + Top Solder 开窗 + Top Overlay 丝印环，不钻孔；定位点外径可调。
- **真实圆角外框**：AD 的 BoardOutline 使用真实圆弧。
- **可掰断边界线**：Mechanical 1 和 Keep-Out 两层绘制完整外框与工艺边内边界。
- **实时预览**：框外标外框长 / 宽，框内标板内长 / 宽；定位点用编号 1–8 标记，下方参数表列出各孔的 X / Y 内边距，避免文字遮挡。
- **点击定位点局部放大**：点击下方表格任一行、图中的编号或定位点，预览切换为该点的局部放大图，标出 X / Y 内边距并显示外径、中心坐标、所在工艺边及边宽等参数；点击放大区域以外（或参数卡外）任意位置即恢复全局预览。放大期间修改左侧参数，标注实时联动。
- **中英文切换**：界面、预览标注和校验提示均可一键切换。
- **重复生成**：再次生成自动替换上次的 `BE_TOOL_*` 定位点和带标记的边线，不会越积越多；每个板子记住上次参数。
- **参数校验**：孔超出外框、孔与孔重叠、孔径大于边宽等会报错；孔移出所属工艺边等情况给出黄色提示。

## 下载与使用

从 [Releases](https://github.com/mufei01/AD-BoardEdge-Generator/releases/latest) 下载 `AD-BoardEdge-Generator-v1.6.0.zip`，或克隆本仓库。

首次打开插件时默认：**中文**界面、**上下模式**、板内 110 × 60 mm、圆角 R2、定位点外径 2 mm、上/下边宽 6 mm、左/右边宽 6 mm；16 个内边距默认为
上边 5 / 3.5（左孔、右孔相同）、下边左孔 15 / 3.5、下边右孔 5 / 3.5、左边 3.5 / 5、右边 3.5 / 5、右下孔 3.5 / 15（X / Y）。

1. 在 Altium Designer 中打开 `.PcbDoc` 并保持激活。
2. `File > Open` 打开 `AD-BoardEdge-Generator.PrjScr`。
3. `File > Run Script...` → `BoardEdgeGenerator.js` → **`OpenBoardEdgeGenerator`**。
4. 选择板边模式，填写板内尺寸和内边距，预览确认后点击**生成到 PCB**，自行保存并运行 DRC。

## 三种模式速查

| 模式 | 启用的工艺边 | 定位点 |
|---|---|---:|
| 上下模式（默认） | 上、下两条横向工艺边 | 4 |
| 左右模式 | 左、右两条竖向工艺边 | 4 |
| 上下左右模式 | 四条边 | 8 |

## 更多文档

- [docs/MANUAL.md](docs/MANUAL.md) — 完整参数、坐标公式、校验规则与开发说明
- [README_EN.md](README_EN.md) — English manual
- [PROJECT_INTRO.md](PROJECT_INTRO.md) — 简短项目介绍
- [CHANGELOG.md](CHANGELOG.md) · [docs/VERIFICATION.md](docs/VERIFICATION.md) · [docs/RELEASE_NOTES_v1.6.0.md](docs/RELEASE_NOTES_v1.6.0.md)

## 兼容性

目标版本 **Altium Designer 16+**；v1.3 已在 AD21.2.0.30 实机验证，v1.4–v1.6 的新界面、尺寸语义与点击放大交互由 Node 自动化测试和离线 VCL mock 覆盖，尚未实机复测。

当前版本 **1.6.0**。
