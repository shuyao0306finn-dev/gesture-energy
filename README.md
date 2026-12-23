# TouchDesigner 手势能量场

# 手势能量场

已完成本机手部识别与 TouchDesigner 交互连接。特效显示在 TD 的 OUT_ENERGY 窗口，Safari 页面负责摄像头识别，不叠加特效到摄像头画面上。

## 再次打开

1. 双击 start.command，它会启动本地服务，并自动打开 TD 项目与 Safari。使用期间保留它打开的窗口。
2. 在 Safari 点击“开启摄像头”，如有权限提示请手动允许。
3. 在 TD 内进入 /project1/gesture_energy，右键 OUT_ENERGY 选择 View。确保底部时间线处于播放状态。

## 手势

- 单手放在摄像头前，掌心移动：牵引能量场。
- 拇指和食指捏合：光点聚拢，核心变亮。
- 松开捏合：向外释放冲击波。
- 张开手掌：扩大轨道。
- 没有检测到手：回到自动待机动画。

建议距离镜头 40–80 厘米，并保持整只手在画面内、光线充足。浏览器的识别页面保持开启。停止时点击页面“停止”释放摄像头；本地服务窗口按 Control+C 可结束服务。

## 文件

- GestureEnergy.toe：完整 TD 项目。
- GestureEnergy.tox：可以拖入其他 TD 工程的组件。
- 本目录中的脚本、着色器和模型是项目文件，请保留在一起。当前组件的 Statefile 参数使用本目录绝对路径；移动目录后需更新该参数。

识别采用 Google MediaPipe Hand Landmarker；运行库与模型已下载到 assets，之后无需联网。不安装 TD 第三方插件，不上传或存储摄像头画面，只传递本机坐标与手势数值。项目使用 Python 标准库启动本地服务，仅监听 127.0.0.1。

## 验证记录

已在 TD 创建并编译 960×600 特效（无着色器错误），验证了实时更新、摄像头识别数据传入，以及捏合值驱动 TD 参数。已修复原工程暂停导致更新停止的问题，并保存为播放状态。

官方参考：
- https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js
- https://derivative.ca/UserGuide/Write_a_GLSL_TOP

assets-manifest.json 记录固定版本、来源和文件校验值。
