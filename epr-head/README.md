# EPR 压力容器顶盖三维图谱

[下载离线版和源码 ZIP](https://github.com/1213953005/threeDemo/raw/refs/heads/main/epr-head-project.zip) · [单独下载离线 HTML](https://github.com/1213953005/threeDemo/raw/refs/heads/main/epr-head/offline/epr-head.html)

解压后双击 `offline/epr-head.html`，使用支持 WebGL 2 的新版 Edge 或 Chrome。模型、材质、脚本均内嵌，只有点击资料链接才需要联网。

![三维总览与五个教学标注](preview.jpg)

## 建议先看三个视角

1. 点击「只看顶盖本体」，切换到俯视。先找最外圈主螺柱，再看穹顶内部的银色驱动机构贯穿管和金色仪表贯穿管。这里保留主螺柱与贯穿件，隐藏教学附件。
2. 切换到仰视，再拖动拆解滑块。可以观察法兰下的两道密封、螺柱孔以及穹顶贯穿孔。拆解只展示层次，不表示实际拆装顺序。
3. 点击复位，选择任一测量要素定位，点「单独查看」观察对应组件。点击「显示全部」恢复周围结构。拖动旋转，滚轮缩放，右键拖动平移。手机支持单指旋转及双指缩放，窄屏编号对应下方列表。

## 资料能支持的范围

以 [英国 ONR 结构完整性评估图 1](https://www.onr.org.uk/media/llwnp4h0/ukepr-si-onr-gda-ar-11-027-r-rev-0.pdf#page=148) 的剖面比例及[第 849 段](https://www.onr.org.uk/media/llwnp4h0/ukepr-si-onr-gda-ar-11-027-r-rev-0.pdf#page=131)描述的参考设计为依据，建模 52 根主螺柱、89 根驱动机构贯穿管和 16 根仪表贯穿管。外观参考[制造厂照片](https://www.framatome.com/solutions-portfolio/product/a5556/)。颜色用于辨识。孔位、壁厚、紧固件外形及接口细节均为教学近似。

| 编号 | 公开依据 | 模型中的示意内容 |
|---|---|---|
| 01 MSTM 导向管 | [ONR 机械工程评估](https://www.onr.org.uk/media/fhth5o4t/ukepr-me-onr-gda-ar-11-026-r-rev-0.pdf#page=73)提到多螺柱拉伸机 | 缩写对应、导向形式、安装数量与位置待核实 |
| 02 垂直吊杆 | [通用压水堆一体化顶盖](https://www.framatome.com/solutions-portfolio/product/a0146/)可供类比 | 吊装用途、三臂框架、杆件、连接耳板及销轴为示意 |
| 03 AMS 桥架底座 | [Framatome AMS 资料](https://www.framatome.com/solutions-portfolio/product/a0708/)确认气动测量球系统原理 | 底座、支撑位置、桥架形状及承载物为示意 |
| 04 排气管线 | [IAEA ARIS 图 5](https://aris.iaea.org/api/DSR/Download?DSRRequestId=10#page=19)标注了顶盖排气 | 管口、弯头、走向和连接均按教学需要布置 |
| 05 顶盖本体基准面 | ONR 图 1 标有法兰结合面 | 用略低于法兰的蓝色参考环讲解平面。真实基准面应由适用图纸定义 |

本项目用于认识构造，不提供实测数据或安装、吊装、尺寸验收依据。

## 在 VS Code 中开发

用 VS Code 打开本目录。Node.js 22.12 或更新版本下运行 `npm ci` 后使用 `npm run dev` 启动开发环境。`npm run build` 生成网站目录 `dist/` 及独立文件 `offline/epr-head.html`。直接查看无需执行以上命令。

- `src/model.js` 生成曲面、孔口、实例化紧固件与分组。Delaunator 用于穹顶网格三角剖分。
- `src/studio.js` 生成用于金属反射的环境贴图。
- `src/main.js` 处理相机、拾取、标注、高亮和分层动画。
- `scripts/build.mjs` 将 Three.js、Delaunator、robust-predicates 依赖和许可文本打包进 HTML。
