# AD 板边生成器 v1.5.0

> 首个公开版本 · 面向 Altium Designer 16+ 的纯脚本工艺边 / 定位点生成器。

在现有 PCB 或拼板外围一键生成**可掰断的圆角工艺边**，并在每条启用边上放置 **2 个三层同心圆形机器定位点**（Top Layer 铜点 + Top Solder 开窗 + Top Overlay 丝印环，**不钻孔**）。所有参数实时预览，中英文一键切换。

## 本次亮点

- **三种板边模式按工艺边所在边命名**（修复了早期版本中上下 / 左右模式反了的问题）
  - **上下模式**（`horizontal`）：上、下两条横向工艺边；
  - **左右模式**（`vertical`）：左、右两条竖向工艺边；
  - **上下左右模式**（`all`，默认）：四条边。
- **板内尺寸输入，外框自动加边**
  - `boardLength` / `boardWidth` 现在是**工艺边内侧的板内净尺寸**；
  - 外框 = 板内尺寸 + 已启用的工艺边：上下模式加 `2×tbRailWidth` 到宽度，左右模式加 `2×lrRailWidth` 到长度，全边模式两者都加。
- **每个定位孔的 X / Y 双向独立内边距**
  - 8 个孔 × 2 个方向 = **16 个独立字段**；
  - `X` = 孔心到最近左 / 右板边外沿；`Y` = 孔心到最近上 / 下板边外沿；
  - 跨工艺边方向默认取边宽的一半（居中于工艺边），可任意改为正值；移出所属工艺边只给黄色提示。
- **全新的实时预览展示方式**
  - 不再把 16 个尺寸标签叠在孔边；
  - 框内用绿色尺寸线标出**板内长 / 板内宽**，框外标出**外框长 / 宽**与边宽；
  - 每个孔旁用圆形编号 **1–8** 标记，下方**定位点内边距参数表**逐行列出孔名、`X`、`Y`；
  - 预览图为 640×694，和参数面板等高。
- 保留/沿用：三层同心无钻孔定位点、真圆弧 BoardOutline、Mechanical 1 + Keep-Out 板边线、重复生成自动替换旧对象、中文 / English 即时切换、每板保存参数。
- **设置格式升级为 schema 6**：同一板子的 schema 4/5 旧设置会自动把旧外框尺寸减去已启用工艺边，迁移为板内尺寸；旧内边距保持原值（schema 4 缺少的跨边方向按边宽一半补齐）。

## 安装与运行

1. 下载下方 Assets 里的 **`AD-BoardEdge-Generator-v1.5.0.zip`** 并解压（或克隆本仓库）。
2. 在 Altium Designer 中打开要处理的 `.PcbDoc` 并保持激活。
3. `File > Open` → 打开 `AD-BoardEdge-Generator.PrjScr`。
4. `File > Run Script...` → 脚本 `BoardEdgeGenerator.js` → 过程 **`OpenBoardEdgeGenerator`** → OK。
5. 选择模式、填**板内长度 / 宽度**、调 X/Y 内边距，确认预览后点“生成到 PCB”。
6. 插件**不自动保存**，请自行保存 `.PcbDoc` 并运行常规 DRC。

也可以直接把 `dist/BoardEdgeGenerator.js` 与 `dist/BoardEdgeGenerator.dfm` 放到同一目录使用。

## 验证

- `node tests/core.test.js`：**28 / 28 通过**（几何、模式、板内→外框尺寸、16 个 X/Y 内边距、校验）
- `node tests/language.test.js`：**6 / 6 通过**（中英文文案、本地化校验）
- 离线 host / DFM mock：三模式控件显隐、板内尺寸换算、自定义 X/Y、英文界面与多种尺寸下预览文字 **0 重叠**。
- 实机基线：v1.3 已在 **Altium Designer 21.2.0.30** 上验证生成 / 读回 / 重跑清理 / 定位点样式；v1.4 / v1.5 的界面与尺寸语义改动由 Node 自动化 + 离线 mock 覆盖，**尚未实机复测**。目标版本 AD16+，AD16–AD20 未实机验证。

## 文档

- [README（项目简介）](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/README.md)
- [docs/MANUAL.md（中文完整手册）](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/docs/MANUAL.md)
- [README_EN](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/README_EN.md)
- [项目介绍](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/PROJECT_INTRO.md)
- [CHANGELOG](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/CHANGELOG.md)
- [验证记录](https://github.com/mufei01/AD-BoardEdge-Generator/blob/main/docs/VERIFICATION.md)

## 注意

- 本脚本会修改当前 PCB：建议先备份或另存一份；可撤销但不能自动恢复保存状态。
- 再次生成会删除所有名称以 `BE_TOOL_` 开头的自由 Pad，以及 Mechanical 1 / Keep-Out / Top Overlay 上 `MiscFlag1=True` 的线，请勿把自己的对象设成这两个标记。
- 不生成钻孔、V-Cut、阵列排版，不输出 Gerber / 钻孔文件，也不代替 DRC。
- 旧版预览截图（`docs/screenshots/`）来自早期界面，仅示意定位点样式与配色。
