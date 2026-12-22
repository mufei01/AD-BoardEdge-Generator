# AD 板边生成器 · 完整使用手册

> 这是完整使用手册（参数公式、校验、开发与测试）；快速项目介绍见 [README.md](../README.md)。

[![GitHub release](https://img.shields.io/github/v/release/mufei01/AD-BoardEdge-Generator?color=0d7464&label=release)](https://github.com/mufei01/AD-BoardEdge-Generator/releases/latest)
[![Altium Designer](https://img.shields.io/badge/Altium%20Designer-16%2B-orange)](https://www.altium.com/)
[![Tests](https://img.shields.io/badge/tests-28%20core%20%2B%206%20language-brightgreen)](VERIFICATION.md)

[项目介绍](../PROJECT_INTRO.md) · [English manual](../README_EN.md) · [更新日志](../CHANGELOG.md) · [验证记录](VERIFICATION.md) · [Releases](https://github.com/mufei01/AD-BoardEdge-Generator/releases)

面向 Altium Designer 16 及以上版本的脚本插件：在现有 PCB / 拼板外围生成**可掰断的圆角工艺边**，并在每条启用工艺边上放置 **2 个圆形机器定位点**。所有参数实时标注在预览图上，支持中文 / English 一键切换。

**定位点样式按参考图生成（不钻孔）：** 红色 Top Layer 圆形铜点 + 紫色 Top Solder 阻焊开窗 + 黄色 Top Overlay 丝印环，三层同心。

![中文实时预览](screenshots/preview-zh.png)

![AD21 实机生成的定位点样式](screenshots/generated-mark-detail.png)

> 英文版说明见 [README_EN.md](../README_EN.md)。上面的对话框截图来自早期版本（仅示意定位点样式与预览配色；当前预览已改为“编号定位点 + 参数表”布局，避免文字遮挡）；字段含义以正文为准。

## 1. 功能

- 自定义**板内长度、板内宽度、外框圆角半径**；AD 的 `BoardOutline` 使用真实直线 + 圆弧。
  - `boardLength` / `boardWidth` 是**工艺边内侧的板内净尺寸**（板里面的长度 / 宽度）。
  - **外框 = 板内尺寸 + 已启用的工艺边**：启用左/右边时左右各加 `lrRailWidth`，启用上/下边时上下各加 `tbRailWidth`。
- **板边模式按“工艺边在哪两边”命名**（`edgeMode`）：
  - **上下模式**（`horizontal`，**默认**）：启用**上、下两条横向工艺边**，每边两个定位点左右排列；外框宽度 = 板内宽度 + 上下两条边宽（外框长度 = 板内长度）。距离输入为这 4 个孔的**上下内边距 Y**，同时提供左右内边距 X 用于 X/Y 双向定位。
  - **左右模式**（`vertical`）：启用**左、右两条竖向工艺边**，每边两个定位点上下排列；外框长度 = 板内长度 + 左右两条边宽（外框宽度 = 板内宽度）。距离输入为这 4 个孔的**左右内边距 X**，同时提供上下内边距 Y。
  - **上下左右模式**（`all`）：四条边全部启用；**上下左右四向内边距都显示**，8 个孔共 16 个输入框。
  - 下拉框顺序：**上下模式 → 左右模式 → 上下左右模式**。
- **定位孔位置 X、Y 双向自定义**：每个定位点都有两个互相独立的内边距输入：
  - **左右内边距 X**：孔心到最近的左 / 右板边外沿的水平距离；
  - **上下内边距 Y**：孔心到最近的上 / 下板边外沿的垂直距离。
  - 8 个定位点 × 2 个方向 = **16 个独立字段**，改动任意一个只移动对应的那一个孔。首次默认值按参考图（见第 4 节）；可以改成任意正值，把孔放到工艺边内外任何合法位置。
- 每条启用工艺边 **2 个定位点**；每个孔的 X / Y 都可以单独设置，不再只沿工艺边一个方向移动。
- 定位点外径可调；样式为参考图同款三层同心 Mark：**Top Layer 铜点 / Top Solder 开窗 / Top Overlay 丝印环，不钻孔**（比例见第 4 节）。
- **实时预览（编号定位点 + 参数表，避免文字遮挡）**：
  - 修改任意输入框或模式立即刷新；预览按**外框实际尺寸（板内 + 工艺边）**绘制；
  - 框外尺寸线标出**外框长 / 外框宽**，标题行给出外框尺寸与圆角；边条标出上/下、左/右边宽；
  - 框内用绿色尺寸线标出**板内长度 / 板内宽度**（`板内长 152.40 mm`、`板内宽 101.60 mm`）；
  - 每个定位点旁用圆形编号 **1–8** 标记，预览下方的**定位点内边距表**逐行列出该孔的 `X`（左右内边距）与 `Y`（上下内边距），不再把 16 个值全堆在孔边造成遮挡；
  - **点击局部放大**：点击参数表的任意一行、图中任意圆形编号或定位点，预览切换为该定位点的局部放大图（按最近的左/右、上/下外框边裁切），在原位尺寸线标出该孔的 `X` / `Y` 内边距，并在下方参数卡显示定位点名称/编号、X 内边距、Y 内边距、外径、中心坐标、所在工艺边与边宽。**点击放大区域以外任意位置**（参数卡和所选定位点本身以外，包括标题区）即恢复全局预览；在放大状态下修改左侧的参数（如该孔的 X / Y 内边距、外径、板内尺寸），放大图与参数卡实时更新。若输入暂时无效（如把数字删空），会先回到原来的“暂不可生成”全局提示，有效后自动恢复该点的放大视图；切换模式后若该点已不存在，则回到全局并清除选择。
  - 灰色虚线表示改动前的当前板框范围。
- **模式相关控件自动切换**：上下模式只显示上/下边宽与上、下边 4 个孔的 X/Y 内边距；左右模式只显示左/右边宽与左、右边 4 个孔的 X/Y 内边距；上下左右模式两组共 16 个内边距全部显示。
- **中英文切换**：右上角 `中文 / English` 按钮即时切换全部界面、标注、提示和校验信息，并记住语言选择。
- **重复生成**：自动移除上次生成的 `BE_TOOL_*` 定位点以及 Mechanical 1 / Keep-Out / Top Overlay 上带 `MiscFlag1` 的线，不会越积越多。
- 板边内边界线延伸到外框圆角轮廓的交点，不再只停在内矩形拐角。

## 2. 运行环境

- Windows 上的 Altium Designer，目标版本 **AD16 及以上**。
- 本次实际运行验证：**Altium Designer 21.2.0.30**。本机没有 AD16，**AD16–AD20 未做实机运行验证**；请在目标版本先用测试板确认。
- 纯脚本，无 DLL / 安装程序 / 管理员权限 / 第三方依赖。

## 3. 安装与运行

1. 保留整个 `AD-BoardEdge-Generator` 文件夹，在 AD 打开工程期间不要移动。
2. 在 Altium Designer 中打开 `.PcbDoc` 并保持激活。
3. `File > Open` 打开本目录的 `AD-BoardEdge-Generator.PrjScr`。
4. `File > Run Script...` → 脚本 `BoardEdgeGenerator.js` → 过程 **`OpenBoardEdgeGenerator`** → OK（也可设为启动过程后按 F9）。
5. 在对话框内：
   - 选“板边模式”——界面只显示该模式需要的边宽与内边距输入；
   - 填入**板内长度 / 板内宽度**（工艺边内侧的净尺寸，不含工艺边）；
   - 逐个修改当前显示的 X（左右）/ Y（上下）内边距，预览立即更新；
   - 想看某个定位点的细节：点击下方参数表的对应行、图中圆形编号或定位点即可局部放大并查看该点的全部参数；点放大区外面回到全局预览；
   - 点击 **`生成到 PCB` / `Generate on PCB`**；
   - 插件不自动保存，请自行保存 `.PcbDoc`。

## 4. 参数说明

所有长度单位 **mm**，小数请使用小数点。

### 通用参数

| 中文界面 | English UI | 内部字段 | 默认 | 说明 |
|---|---|---|---:|---|
| 板内长度 (X) | Inner board length (X) | `boardLength` | 110 | 工艺边内侧的板长（不含左右工艺边） |
| 板内宽度 (Y) | Inner board width (Y) | `boardWidth` | 60 | 工艺边内侧的板宽（不含上下工艺边） |
| 外框圆角半径 | Corner radius | `cornerRadius` | 2 | 0 为方角；按外框尺寸校验上限 |
| 板边模式 | Edge layout | `edgeMode` | 上下模式 | `horizontal`=上下模式、`vertical`=左右模式、`all`=上下左右模式 |
| 上/下边宽度（单侧） | Top/Bottom rail width (each) | `tbRailWidth` | 6 | 每条上/下工艺边宽度，只在上/下边启用时计入外框 |
| 左/右边宽度（单侧） | Left/Right rail width (each) | `lrRailWidth` | 6 | 每条左/右工艺边宽度，只在左/右边启用时计入外框 |
| 定位点外径 | Positioning mark outer diameter | `holeDiameter`* | 2 | 整个圆圈（黄色丝印环）外径，每条边 2 个点 |

\* 内部字段名保留 `holeDiameter` 以兼容历史源码，但它表示**整个定位点的外接圆直径**，不是钻孔直径。

### 外框尺寸 = 板内尺寸 + 工艺边

记 `OW`、`OH` 为写入 PCB 的外框总长、总宽（也是定位孔内边距的量取基准）：

| 模式 | `OW` 外框长度 | `OH` 外框宽度 |
|---|---|---|
| 上下模式 (`horizontal`) | `boardLength` | `boardWidth + 2 × tbRailWidth` |
| 左右模式 (`vertical`) | `boardLength + 2 × lrRailWidth` | `boardWidth` |
| 上下左右模式 (`all`) | `boardLength + 2 × lrRailWidth` | `boardWidth + 2 × tbRailWidth` |

例：板内 152.4 × 101.6、上/下边宽 5、左/右边宽 5、上下左右模式 → 外框 162.4 × 111.6；同样的板内尺寸选左右模式 → 外框 162.4 × 101.6，选上下模式 → 外框 152.4 × 111.6。默认 110 × 60 板内 + 默认 6 mm 四边、上下模式 → 外框 110 × 72（四边全启用时 122 × 72）。

### 每个定位点的 X / Y 内边距（16 个独立字段）

每个定位点都有**左右内边距（X）**和**上下内边距（Y）**两个值；“内边距”= 孔心到对应板边外沿的垂直距离。8 个孔共 16 个字段，全部互不联动。

| 孔（所属工艺边） | 左右内边距 X 字段（量到哪条边） | 默认 | 上下内边距 Y 字段（量到哪条边） | 默认 |
|---|---|---:|---|---:|
| 上边·左孔（上边） | `topLeftInset`（左板边） | 5 | `topLeftYInset`（上板边） | 3.5 |
| 上边·右孔（上边） | `topRightInset`（右板边） | 5 | `topRightYInset`（上板边） | 3.5 |
| 下边·左孔（下边） | `bottomLeftInset`（左板边） | 15 | `bottomLeftYInset`（下板边） | 3.5 |
| 下边·右孔（下边） | `bottomRightInset`（右板边） | 5 | `bottomRightYInset`（下板边） | 3.5 |
| 左边·上孔（左边） | `leftTopXInset`（左板边） | 3.5 | `leftTopInset`（上板边） | 5 |
| 左边·下孔（左边） | `leftBottomXInset`（左板边） | 3.5 | `leftBottomInset`（下板边） | 5 |
| 右边·上孔（右边） | `rightTopXInset`（右板边） | 3.5 | `rightTopInset`（上板边） | 5 |
| 右边·下孔（右边） | `rightBottomXInset`（右板边） | 3.5 | `rightBottomInset`（下板边） | 15 |

说明：

- 表格中带 `Inset` 的历史 8 个字段是**沿工艺边方向**的内边距（上/下边孔是 X，左/右边孔是 Y），含义与 v1.3 相同，旧设置可继续使用。
- 新增的 8 个字段是**跨工艺边方向**的内边距：`*YInset` 以板宽方向（上/下板边）为基准，`*XInset` 以板长方向（左/右板边）为基准。
- 默认值以上表为准（首次打开的参考图默认值，**不再**按边宽自动取中）。通过 API 调用时如果省略字段，核心使用 `DEFAULT_OPTIONS` 的这组固定值；对话框里的数值框是显式值，改边宽不会自动改写内边距，如需居中请手动设为边宽的一半。
- 所有内边距都从**外框（含工艺边）的最外沿**量取，与 `OW`/`OH` 配套使用。
- 即使把孔移到所属工艺边之外，只要整圆仍在外框内且不与其它孔重叠，仍可生成；状态栏会给出“未完全落在工艺边内”的黄色提示。
- 预览中每个定位点旁的圆形编号（1–8）与 `BE_TOOL_001..008` 及下方**定位点内边距表**的行一一对应；编号顺序固定为：上边·左孔、上边·右孔、右边·上孔、右边·下孔、下边·左孔、下边·右孔、左边·上孔、左边·下孔（只启用的边会按此顺序连续编号）。

### 三种板边模式

| 选择 | 启用工艺边 | 定位点数 | 显示的输入 | 预览 |
|---|---|---:|---|---|
| **上下模式** (`horizontal`，默认) | **上、下两条横向工艺边** | 4 | 上/下边宽；上、下边 4 个孔的 X/Y 内边距（8 个字段，沿边距离为上下内边距 Y） | [旧版截图](screenshots/mode-zh-vertical.png)（早期界面） |
| **左右模式** (`vertical`) | **左、右两条竖向工艺边** | 4 | 左/右边宽；左、右边 4 个孔的 X/Y 内边距（8 个字段，沿边距离为左右内边距 X） | [旧版截图](screenshots/mode-zh-horizontal.png)（早期界面） |
| **上下左右模式** (`all`) | 四条边 | 8 | 全部边宽；8 个孔的左右内边距 X 组 + 上下内边距 Y 组（16 个字段） | [全边预览](screenshots/preview-zh.png)（早期界面） |

**模式看工艺边在哪两边**：上、下两边有板边 = 上下模式；左、右两边有板边 = 左右模式。未启用边不生成任何点、边条线或边界线，也不计入外框尺寸、不参与校验；切换模式时已输入的隐藏字段值保留，回到该模式可继续用。

### 孔位坐标（全部独立）

以外框（含工艺边）左下角为 `(0,0)`，记 `OW = 外框总长`，`OH = 外框总宽`：

- **上边·左孔**：`x = topLeftInset`，`y = OH − topLeftYInset`
- **上边·右孔**：`x = OW − topRightInset`，`y = OH − topRightYInset`
- **下边·左孔**：`x = bottomLeftInset`，`y = bottomLeftYInset`
- **下边·右孔**：`x = OW − bottomRightInset`，`y = bottomRightYInset`
- **左边·上孔**：`x = leftTopXInset`，`y = OH − leftTopInset`
- **左边·下孔**：`x = leftBottomXInset`，`y = leftBottomInset`
- **右边·上孔**：`x = OW − rightTopXInset`，`y = OH − rightTopInset`
- **右边·下孔**：`x = OW − rightBottomXInset`，`y = rightBottomInset`

**独立 X/Y 样例**（板内 152.4 × 101.6，四边各 5 → 外框 162.4 × 111.6，R2，上下左右模式）：

```text
X 方向（左右内边距）：上左 7 / 上右 9 / 下左 10 / 下右 6
                     左孔上 2.2 / 左孔下 1.8 / 右孔上 2.4 / 右孔下 2.7
Y 方向（上下内边距）：上左 2.2 / 上右 2.8 / 下左 1.8 / 下右 3.0
                     左孔上 9 / 左孔下 7 / 右孔上 6 / 右孔下 10
```

按上述公式算出的 8 个定位点中心（mm，相对外框左下角）：

| 点 | 边 | x | y |
|---|---|---:|---:|
| `BE_TOOL_001` | 上·左 | 7.000 | 109.400 |
| `BE_TOOL_002` | 上·右 | 153.400 | 108.800 |
| `BE_TOOL_003` | 右·上 | 160.000 | 105.600 |
| `BE_TOOL_004` | 右·下 | 159.700 | 10.000 |
| `BE_TOOL_005` | 下·左 | 10.000 | 1.800 |
| `BE_TOOL_006` | 下·右 | 156.400 | 3.000 |
| `BE_TOOL_007` | 左·上 | 2.200 | 102.600 |
| `BE_TOOL_008` | 左·下 | 1.800 | 7.000 |

### 定位点样式（按参考图比例）

令 `定位点外径 = D`（默认 2.000 mm）：

| 层 / 预览色 | 实际对象 | 尺寸 | D=2 时 |
|---|---|---|---:|
| **Top Layer（红）** | 圆形 SMD 自由 Pad，名 `BE_TOOL_nnn`；`HoleSize=0`、`Plated=False`、无网络 | Ø `0.312 × D` | Ø **0.624 mm** 铜点 |
| **Top Solder（紫）** | 同一个 Pad 的手动阻焊开窗，紫色圆盘 | Ø `0.836 × D`；扩窗 `0.262 × D` | Ø **1.672 mm**，扩窗 0.524 mm |
| **Top Paste** | 手动负扩孔闭合，避免在定位点上印锡膏 | 负扩孔 ≈ −0.156 × D | −0.312 mm，无钢网开孔 |
| **Top Overlay（黄）** | 围绕铜点/开窗的丝印圆环；每个点用 96 段细线轨迹闭合 | 外径 D，线宽 `0.028 × D` | 外径 **2.000 mm**，线宽 **0.056 mm** |

铜点/阻焊开窗来自同一个 Top Layer 自由 Pad 和它的 `V7_PadCache`；黄色环是 `MiscFlag1=True` 的 Top Overlay 轨迹。在 AD 中同时显示 Top Layer + Top Solder + Top Overlay 即与参考图一致。**无钻孔、无 NPTH、无铜环孔。**

### 校验规则

- 板内长度、板内宽度必须 > 0；外框尺寸按“板内 + 启用边宽”自动计算，因此边宽增大不会压缩板内区域（外框会向外变大）。
- 圆角 ≥ 0 且不超过**外框**较小尺寸的一半。
- 只校验当前模式启用的那组工艺边及其 4 个孔；隐藏 / 未启用组的数值不参与当前生成。负数或 0 等值在未启用组里不会阻止生成，切换回该模式时再校验。
- 启用的边宽、定位点外径必须 > 0；`D`（整个 Mark 外接圆）不能大于对应边宽。
- **对每个启用孔**：X、Y 内边距都必须 > 0；整圆必须完整落在圆角外框内（靠圆角的孔可能需要更大的内边距）。
- **任意两个启用孔**：外接圆不能重叠（按实际中心距 < D 判定，不再按 X 或 Y 单方向求和）。
- **黄色警告（不阻止生成）**：整圆没有完全落在其所属工艺边内；边条余料 `< 0.5 mm`；**新外框**小于当前板框外轮廓。
- 旧版“同边两个内边距之和 ≥ D”的静态材料校验已移除：X/Y 可独立后，两孔错开就不会重叠，因此改为按实际中心距判断。

若只想移动某个孔，只改它自己的一个 X 或 Y 输入框，其他 15 个值保持不变。

## 5. 写入 PCB 的内容

一次 `PCBServer.PreProcess / PostProcess` 事务中：

1. 以当前 `BoardOutline` 包围盒中心为中心，把 BoardOutline 改为新的**外框**（板内尺寸 + 启用工艺边，真圆弧）。
2. 对每个启用孔写（孔坐标按外框左下角 + 位移换算）：
   - 一个 Top Layer 圆形 SMD 自由 Pad（红色铜点 Ø0.312D，`HoleSize=0`、`Plated=False`，Name=`BE_TOOL_nnn`）；
   - 手动 Top Solder 扩窗（Ø0.836D）和手动负 Top Paste 扩窗（闭合）；
   - 96 段 Top Overlay 轨迹组成的黄色丝印环（外径 D、线宽0.028D，`MiscFlag1=True`）。
3. 在 **Mechanical 1 + Keep-Out Layer** 两层绘制完整外框轮廓及启用的内边界线（0.127 mm、`MiscFlag1=True`，延伸到外框轮廓交点）。
4. 再次生成先删除所有自由 Pad 名以 `BE_TOOL_` 开头的旧定位点，以及 Mechanical 1 / Keep-Out / Top Overlay 上 `MiscFlag1=True` 的旧线，再写入新对象；请勿把该前缀/标记用于自己的对象。
5. 不改网络、器件、走线；不删除未标记图元。

实测外框 162.4×111.6（v1.3 时代的默认全边）读回：8 个 Top Layer 定位点（铜点0.624、外径2.000）、Top Solder 开窗扩孔0.524、Top Paste 扩孔−0.312、Top Overlay 768条环轨迹、Mechanical1 56条、Keep-Out 56条；重跑后仍为 880 条带标记轨迹，不累积。

> 说明：内部仍使用历史字段名 `holeDiameter` 和 Pad 名 `BE_TOOL_*`，实际对象是参考图的无钻孔 Mark 式定位点，不是钻孔。

### 没有做的事

- 不生成钻孔、Board Cutout / CNC 锣槽、额外 Mark 点、V-Cut 或阵列排版。
- 不自动运行 DRC、不自动保存、不生成 Gerber/钻孔文件。

## 6. 兼容性与验证

- 目标 **AD16+**；只使用旧版 JScript/VCL/PCB API。实际运行验证 **AD21.2.0.30**；**AD16–AD20 未实机验证**。
- v1.3 已实测：单文件部署、实时预览、三模式切换与控件显隐、独立内边距写入读回、Mark 样式（Top Layer/Solder/Paste/Overlay）读回、重跑清理、English/中文。
- v1.4–v1.6 的 X/Y 双侧内边距、板内尺寸到外框尺寸的换算、模式对应关系和点击局部放大交互由 Node 自动化覆盖；对话框与预览由离线 VCL mock 覆盖；实机 AD21 复测情况见 [VERIFICATION.md](VERIFICATION.md)。
- 自动化：`tests/core.test.js` **28 项**、`tests/language.test.js` **6 项**、`tests/preview.test.js` **10 项**（离线 VCL 模拟：点击定位点/行/编号放大、放大区内外点击切换、放大状态下实时更新与模式切换、中英文与多尺寸文字无重叠），全部通过。
- 部署：`dist/BoardEdgeGenerator.js` + 同名 `.dfm` 是合并后的单脚本；不要改为在 AD 工程中分别加载三个 `src` JS 文档（本次 AD21 曾因此脚本宿主崩溃）。
- 设置格式升级为 **schema 6**（板内尺寸 + 16 个内边距）。读取时会迁移同一板子的 schema 4 / 5 设置：旧格式里的外框尺寸会减去已启用工艺边，换算成板内尺寸；旧 8 个内边距保持不变，schema 4 缺少的新 8 个用固定的 3.5 默认值补齐。

## 7. 目录结构

```
AD-BoardEdge-Generator/
├─ AD-BoardEdge-Generator.PrjScr   # Altium script project -> dist
├─ dist/                          # runnable merged BoardEdgeGenerator.js + .dfm
├─ src/                           # BoardEdgeCore.js / BoardEdgeLanguage.js / host / dfm
├─ tools/                         # build_language.py, build.py (Python)
├─ tests/                         # core.test.js, language.test.js, preview.test.js (Node, no deps)
├─ docs/screenshots/              # real AD21 screenshots
├─ docs/VERIFICATION.md
├─ package.json
├─ CHANGELOG.md
├─ README.md / README_EN.md
```

## 8. 开发与测试

```powershell
python tools/build_language.py   # after editing language source
python tools/build.py            # merge src -> dist
node tests/core.test.js
node tests/language.test.js
node tests/preview.test.js
```

## 9. 版本

当前版本 **1.6.0**。完整变更见 [CHANGELOG.md](../CHANGELOG.md)，本版 Release 说明见 [RELEASE_NOTES_v1.6.0.md](RELEASE_NOTES_v1.6.0.md)。
