# AD 板边生成器 · 项目介绍

> 面向 **Altium Designer 16+** 的纯脚本插件：围绕现有 PCB / 拼板自动生成**可掰断的圆角工艺边**和**圆形机器定位点**，所有参数实时预览，中文 / English 一键切换。

[![GitHub release](https://img.shields.io/github/v/release/mufei01/AD-BoardEdge-Generator?color=0d7464&label=release)](https://github.com/mufei01/AD-BoardEdge-Generator/releases/latest)
[![Altium Designer](https://img.shields.io/badge/Altium%20Designer-16%2B-orange)](https://www.altium.com/)
[![Tests](https://img.shields.io/badge/tests-28%20core%20%2B%206%20language-brightgreen)](docs/VERIFICATION.md)

完整使用手册见 [README.md](README.md)，英文版见 [README_EN.md](README_EN.md)。

## 为什么做这个项目

拼板、过炉或小批量打样时，经常需要临时给光板 / 单板加一圈工艺边，并在每条边上放机器定位点。手工操作要在 AD 里逐个画圆角外框、内边界线、焊盘、阻焊开窗和丝印环，改一次尺寸就要重来一遍，还很容易把内外尺寸算错。

这个插件把这件事变成**填几个数、看一眼预览、点一次生成**：

- 以现有 PCB / 拼板的尺寸作为**板内尺寸**，工艺边向外自动加上；
- 每条启用的工艺边自动生成 2 个三层同心定位点（铜点 + 阻焊开窗 + 丝印环，不钻孔）；
- 可掰断的内边界线同时画到 Mechanical 1 与 Keep-Out 层；
- 再次生成会自动替换上一次生成的 `BE_TOOL_*` 定位点和带标记的线，不会越积越多。

![中文预览（早期界面截图）](docs/screenshots/preview-zh.png)

![AD21 实机生成的定位点样式](docs/screenshots/generated-mark-detail.png)

> 截图来自早期版本，仅示意定位点样式与预览配色。当前预览已经升级为“**编号定位点 + 底部参数表 + 绿色板内尺寸线**”布局（详见下文）。

## 核心特性

### 1. 三种板边模式，按“工艺边在哪两边”命名

| 模式 | `edgeMode` | 启用的工艺边 | 定位点 | 外框尺寸 |
|---|---|---|---:|---|
| **上下模式** | `horizontal` | 上、下两条横向工艺边 | 4 | `boardLength × (boardWidth + 2×tbRailWidth)` |
| **左右模式** | `vertical` | 左、右两条竖向工艺边 | 4 | `(boardLength + 2×lrRailWidth) × boardWidth` |
| **上下左右模式**（默认） | `all` | 四条边 | 8 | `(boardLength + 2×lrRailWidth) × (boardWidth + 2×tbRailWidth)` |

### 2. 板内尺寸输入，外框自动加边

`boardLength` / `boardWidth` 是**工艺边内侧的板内净尺寸**，不是含工艺边的总尺寸。
外框（写入 AD 的 `BoardOutline`）由“板内尺寸 + 已启用的工艺边”自动得到；没启用的边不计入外框、也不参与校验。

### 3. 每个定位孔都有独立的 X、Y 内边距

8 个孔 × 2 个方向 = **16 个独立输入**，互不联动：

- **左右内边距 X**：孔心到最近的左 / 右板边外沿的水平距离；
- **上下内边距 Y**：孔心到最近的上 / 下板边外沿的垂直距离。

跨工艺边方向默认取边宽的一半（居中于工艺边），也可以改成任意正值自由放置孔位。移动孔位后若整圆超出所属工艺边，会给出黄色提醒，但不阻止生成。

### 4. 参考图同款三层同心定位点（无钻孔）

| 层 | 对象 | 尺寸（D = 定位点外径，默认 2 mm） |
|---|---|---:|
| Top Layer（红） | 圆形 SMD 自由 Pad `BE_TOOL_nnn`，`HoleSize=0` | Ø 0.312 × D = 0.624 mm |
| Top Solder（紫） | 手动阻焊开窗 | Ø 0.836 × D = 1.672 mm |
| Top Paste | 手动负扩孔，闭合（不印锡膏） | 无钢网开孔 |
| Top Overlay（黄） | 96 段闭合轨迹组成的丝印环 | 外径 D = 2.000 mm，线宽 0.028 × D |

### 5. 实时预览：编号定位点 + 参数表

- 框外标注**外框长 / 宽**、上/下与左/右边宽，标题行给出外框尺寸与圆角；
- 框内用绿色尺寸线标注**板内长 / 板内宽**；
- 每个定位点旁有圆形编号 **1–8**，底部“定位点内边距”表逐行列出孔名、`X`、`Y`；
- 所有参数都有独立位置，不再把 16 个尺寸标签堆在孔边互相遮挡；
- 灰色虚线显示改动前的原有板框范围，方便确认工艺边是向外加的。

### 6. 其他

- 中英文即时切换（界面、预览标注、校验提示全部本地化）；
- 每个板子单独保存上次参数；schema 4/5 旧设置会自动迁移为新的板内尺寸 + schema 6；
- 纯脚本：无 DLL、无安装包、无第三方依赖；
- 重复生成自动清理旧对象；不改网络、器件、走线。

## 快速开始

1. 在 Altium Designer 中打开 `.PcbDoc` 并保持激活。
2. `File > Open` 打开 [AD-BoardEdge-Generator.PrjScr](AD-BoardEdge-Generator.PrjScr)。
3. `File > Run Script...` → 脚本 `BoardEdgeGenerator.js` → 过程 **`OpenBoardEdgeGenerator`**。
4. 选择板边模式，填板内长度 / 宽度，调整 X / Y 内边距，看实时预览。
5. 点击“生成到 PCB”；插件不会自动保存，请自行保存 `.PcbDoc` 并跑一次 DRC。

也可以直接使用 [dist](dist) 里的合并部署文件：`BoardEdgeGenerator.js` + `BoardEdgeGenerator.dfm`。

## 项目结构

```
AD-BoardEdge-Generator/
├─ AD-BoardEdge-Generator.PrjScr   # Altium 脚本工程
├─ dist/                            # 可直接部署的合并脚本 + 对话框
├─ src/                             # 核心几何 / 中英文语言包 / AD 宿主 / DFM
├─ tests/                           # Node 无依赖自动化测试
├─ tools/                           # 语言生成与合并构建脚本
├─ docs/                            # 验证记录与 AD21 截图
├─ README.md / README_EN.md         # 完整使用手册
├─ PROJECT_INTRO.md                 # 本文件
└─ CHANGELOG.md
```

## 质量验证

- **28** 项核心几何/校验测试 + **6** 项语言/本地化测试全部通过（`npm test`）。
- 离线 host/DFM mock 冒烟：验证三模式控件显隐、板内→外框尺寸换算、预览文字不重叠。
- v1.3 在 **Altium Designer 21.2.0.30** 上做过实机验证（生成、读回、重跑清理、样式）；v1.4/v1.5 的界面与尺寸语义改动由 Node 自动化 + 离线 mock 覆盖，尚未实机复测（详见 [docs/VERIFICATION.md](docs/VERIFICATION.md)）。
- 目标版本 **AD16+**；AD16–AD20 未做实机验证。

## 适用人群

- 需要在 AD 里快速给样品板 / 拼板加临时工艺边的硬件工程师；
- 需要固定位置机器定位点（无钻孔光学 Mark）的 SMT / 测试治具场景；
- 想用一个可读、可改、可自动构建的纯脚本方案，而不是装一堆插件的人。

## 版本

当前版本 **1.5.0**。完整变更见 [CHANGELOG.md](CHANGELOG.md)，发布包见 [Releases](https://github.com/mufei01/AD-BoardEdge-Generator/releases)。
