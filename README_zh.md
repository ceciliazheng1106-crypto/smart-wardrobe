<div align="center">

# Atelier · 智能电子衣橱与交互式虚拟试衣间 (PWA)

[English](./README.md) | **简体中文**

*一款移动端优先、隐私本地优先的私人电子衣橱与 2D 虚拟试衣工作台——左柜全品类实拍挂衣一目了然，右台零延迟无痛叠穿、自由调节上下装比例，结合实时城市气温与 7 套真实打卡地实景背景预览穿搭，一键沉淀专属 OOTD 搭配本。*

[![在线免安装体验](https://img.shields.io/badge/在线演示-点此立刻体验-2C2621?style=for-the-badge)](https://ceciliazheng1106-crypto.github.io/smart-wardrobe/)
[![零依赖后端](https://img.shields.io/badge/后端架构-Python_标准库_%2B_SQLite-3776AB?style=for-the-badge)](#项目结构)
[![支持手机 PWA](https://img.shields.io/badge/移动端-支持添加到主屏幕_PWA-C67C4E?style=for-the-badge)](#保姆级教程从零下载到上手使用)

<br />

<img src="./docs/screenshots/01_closet_studio.jpg" alt="Atelier 步入式衣橱与试衣间总览" width="88%" />

</div>

---

## 为什么做这个项目？

衣柜里的衣服越买越多，很多单品慢慢被遗忘在角落；每天出门前既要看当地天气冷暖、又要纠结配色和上下装比例，反复穿脱非常消耗精力——如果明天还要去咖啡馆、公园、海边或古建筑打卡拍照，更难提前判断穿搭和现场环境氛围到底搭不搭。

**Atelier** 围绕真实日常穿搭痛点打造了**左柜右台**的沉浸式体验：个人数据默认保存在本地保障隐私，同时自带零登录的公网在线体验版（内置 60 件真实抠图衣物、7 套实景打卡背景与中英双语一键切换）。

---

## 核心功能详解

### 1. 左柜自上而下全品类展示，右台零延迟无痛试穿
- 左侧还原真实步入式衣橱的 4 个空间分区：**顶层置物架**（帽子/包包/配饰）、**上层挂衣杆**（上衣/外套/连衣裙/围巾）、**下层裤裙杆**（裤子/半裙/短裤）与**底层鞋架**。
- 点击左侧任意单品，右侧试衣间**零延迟即时上身**，按头→上衣→下装→鞋自动排布，免去反复穿脱的精力消耗；首次打开即默认呈现一套搭配好的 **0–10℃ 冬季通勤 OOTD**。

### 2. 实时当地温度参考、上下装比例微调 & 7 套实景打卡地背景
- **全球任意城市实时气温**：接入免费免 Key 的 [Open-Meteo](https://open-meteo.com/) 天气接口，随时切换不同城市查看实时气温、今日温差与穿衣厚度建议，为次日穿搭提供真实外部环境参考。
- **自由调节大小与比例，还原真实穿搭感**：虽然系统会自动按从上到下顺序排布，但因为每张衣物原图抠出来尺寸并不完全一致，试衣间专门支持**四角拖拽缩放、位置微调、旋转、镜像与图层前后置**——比如可以把裤子腰部宽度调到和上衣下摆完全匹配，获得更贴近真人的穿搭比例。
- **内置 7 套真实打卡场景图 + 支持上传自定义地点照片**：内置 **极简摄影棚、温馨咖啡店、海边蓝天、公园绿地、城市街景、古堡庄园、中式古建筑** 7 套真实背景，也支持直接上传你明天要去的打卡地实拍图，提前对照环境氛围选衣服，并可调节背景虚化与柔光。
- **一键灵感搭配 + 实时配色解读**：没有穿搭思路时，点击**「🎲 灵感」**自动从已有衣橱组合新搭配，底部实时生成当前色卡与配色分析（如 *温柔大地美拉德*、*黑白灰高级感*、*三色黄金法则*）。

<div align="center">
<table>
  <tr>
    <td align="center" width="50%">
      <img src="./docs/screenshots/02_proportion_resize.jpg" alt="实时天气、上下装比例微调与配色解读" width="100%" /><br />
      <sub><b>实时天气、比例微调与配色解读</b><br />拖动四角精准对齐裤腰与上衣宽度，底部实时分析色系和谐度</sub>
    </td>
    <td align="center" width="50%">
      <img src="./docs/screenshots/03_real_cafe_scene.jpg" alt="真实咖啡店打卡地背景对照" width="100%" /><br />
      <sub><b>真实打卡地背景对照（温馨咖啡店）</b><br />内置 7 套实景背景并支持上传任意地点实拍图，提前预演次日出片氛围</sub>
    </td>
  </tr>
</table>
</div>

### 3. 全部单品全生命周期管理、批量/链接导入 & AI + 手动精修抠图
- **全部单品库**：按分类、季节、色系或中英文关键词快速检索，支持收藏、编辑信息、删除，以及对已入库单品随时**「✂️ 重新抠图 / 手动擦除」**。
- **便捷入库方式**：支持本地多张购物截图/实拍图拖拽批量上传，也支持在本地全栈版直接粘贴电商商品图片直链一键抓取导入。
- **AI + 手动双引擎抠图**：浏览器端自带秒级去白底、魔棒点选、**可调粗细的橡皮擦**、撤销/恢复原图与自动主色调识别；本地安装可选依赖后，一键开启 **AI 深度服装语义分割**（`rembg` `u2net_cloth_seg` + `isnet`），连全身模特图也能按分类精准分离出单件上衣或下装。

<div align="center">
  <img src="./docs/screenshots/04_all_items.jpg" alt="全部单品库" width="94%" />
  <br /><br />
  <table>
    <tr>
      <td align="center" width="52%">
        <img src="./docs/screenshots/05_cutout_eraser.jpg" alt="AI 与手动抠图工作台" width="100%" /><br />
        <sub><b>AI 深度抠图 & 手动橡皮擦精修</b><br />支持随时二次精修边缘、自动识别主色调并归类季节</sub>
      </td>
      <td align="center" width="48%">
        <img src="./docs/screenshots/06_batch_upload_url.jpg" alt="批量本地上传与商品图链接抓取" width="100%" /><br />
        <sub><b>本地批量上传 & 粘贴商品图片直链抓取</b><br />多种导入方式，快速把买过的衣服挂进电子衣橱</sub>
      </td>
    </tr>
  </table>
</div>

### 4. 按温度沉淀的 OOTD 搭配本、手机端顺滑挑衣 & 本地隐私设置
- **专属搭配本（OOTD）**：试衣间搭好的方案一键保存，按温度与场合分类沉淀——早上不知道穿什么的时候点开全是现成答案！更支持一键**「穿回试衣间」**，换上新的打卡背景，探索同一套穿搭在不同场景下的感觉。
- **手机端 PWA 原生体验**：电脑启动后，同 Wi-Fi 下手机浏览器打开即可上下滚动挑衣、双指捏合调大小，添加到主屏幕就像独立 App 一样好用。
- **真人底图 & 可插拔 AI 试穿**：内置面部脱敏真人模特，本地版可上传你自己的正面全身照，并在设置页按需接入阿里云通义万相（DashScope）、Replicate（IDM-VTON）或自定义 HTTP 试穿接口。

<div align="center">
  <img src="./docs/screenshots/07_lookbook_ootd.jpg" alt="OOTD 搭配本" width="94%" />
  <br /><br />
  <table>
    <tr>
      <td align="center" width="34%">
        <img src="./docs/screenshots/08_mobile_iphone.jpg" alt="iPhone 手机端体验" width="100%" /><br />
        <sub><b>手机端真机体验</b><br />上下流畅滚动挑衣，底部原生导航切换</sub>
      </td>
      <td align="center" width="66%">
        <img src="./docs/screenshots/09_models_pwa_settings.jpg" alt="模特管理、手机访问与 AI 试穿设置" width="100%" /><br />
        <sub><b>模特照管理、手机端局域网同步 & AI 试穿接口</b><br />支持一键导出 JSON 备份，数据隐私完全掌握在自己手里</sub>
      </td>
    </tr>
  </table>
</div>

---

## 保姆级教程：从零下载到上手使用

无论你懂不懂代码，按下面任意一种方式都能几分钟用起来：

### 方式一：零安装，点开网址直接体验
直接打开 **[在线互动演示版](https://ceciliazheng1106-crypto.github.io/smart-wardrobe/)**（右上角点击 **`中文 / EN`** 自由切换中英文）：
1. 默认已载入 60 件真实实拍衣物与一套 **0–10℃ 冬季通勤 OOTD**，点击左侧任意衣物即可零延迟换装。
2. 点击试衣间上方的 **`换城市`** 查实时温度，点 **`🖼️ 背景`** 体验 7 套真实打卡场景或上传自己的打卡地照片。
3. 点击右上角 **`＋ 抠图添新衣`**，拖入自己的商品图体验浏览器端秒级去白底与橡皮擦。
4. 在线演示的所有修改只保存在你自己的浏览器本地缓存（`localStorage`）中，安全私密。

---

### 方式二：在自己电脑运行私人本地版（建立你自己的真实衣橱 + 手机访问）

只需要 4 步，完全不需要懂编程：

#### 第 1 步：安装 Python（如电脑未安装）
1. 前往 Python 官网 [python.org/downloads](https://www.python.org/downloads/) 下载 **Python 3.10+** 安装包。
2. 安装时**务必勾选底部的 `Add Python to PATH`**，再点击 `Install Now` 完成安装。

#### 第 2 步：下载本项目
- **零命令行方式（推荐）**：回到本页顶部 → 点击绿色 **`<> Code`** 按钮 → 点击 **`Download ZIP`** → 下载后右键**解压**到任意文件夹（例如 `D:\smart-wardrobe`）。
- **Git 方式**：
  ```bash
  git clone https://github.com/ceciliazheng1106-crypto/smart-wardrobe.git
  cd smart-wardrobe
  ```

#### 第 3 步：一键启动本地服务
- **Windows 用户**：进入解压后的文件夹，直接双击 **`start.bat`**（保持弹出的黑色窗口开着即可）。
- **macOS / Linux 用户**：在项目目录打开终端运行：
  ```bash
  python3 -m backend.server 0.0.0.0 8000
  ```
- 启动后在浏览器打开 **`http://127.0.0.1:8000`** 即可开始整理你的私人衣橱！

#### 第 4 步：手机浏览器像 App 一样打开（PWA）
1. 让手机和电脑连接**同一个 Wi-Fi**。
2. 在电脑网页点顶部 **`⚙️ 真人照与设置`**，复制页面上显示的局域网地址（例如 `http://192.168.x.x:8000`）。
3. 用手机浏览器（Safari / Chrome）打开该地址，点击浏览器菜单里的 **「添加到主屏幕」**，即可像原生 App 一样全屏使用！

---

### 进阶可选：开启本地 AI 深度抠图 & AI 真人上身
- **本地 AI 服装语义分割**（拖入全身模特图也能自动去脸去背、精准单抠上衣或下装）：
  在项目根目录打开终端运行一次（首次抠图会自动下载模型）：
  ```bash
  pip install -r requirements-optional.txt
  ```
- **AI 真人上身试穿**：在 **`⚙️ 真人照与设置`** 中上传正面全身照，并填入阿里云通义万相（DashScope）、Replicate（IDM-VTON）或自建 HTTP 试穿接口的 API Key 即可一键启用。

---

## 项目结构

```text
smart-wardrobe/
├── frontend/                   # 前端静态 PWA（自动部署到 GitHub Pages / Vercel）
│   ├── index.html              # 左右分栏步入式衣橱 + 试衣间主界面
│   ├── css/styles.css          # 暖调视觉体系与移动端响应式样式
│   ├── assets/
│   │   ├── showcase/           # 60 张实拍衣物抠图 + 默认 0–10℃ OOTD 搭配预览
│   │   ├── scenes/             # 6 张真实高清打卡场景背景照
│   │   └── models/             # 面部脱敏真人模特底图
│   └── js/                     # app / api / canvas / matting / weather / scenes / i18n 等原生 ES 模块
├── backend/                    # 零依赖 Python 标准库后端 + SQLite 本地持久化
│   ├── server.py               # 静态文件托管 + REST API 服务
│   ├── database.py             # 衣物 / 模特 / 搭配本 / 设置 SQLite 存储
│   ├── matting.py              # 可选本地 rembg AI 服装语义分割 + 抗拦截图片抓取
│   └── tryon_service.py        # 可插拔 AI 虚拟试穿接口适配层
├── docs/screenshots/           # README 实拍功能截图
├── start.bat                   # Windows 一键启动脚本
└── requirements-optional.txt   # 可选本地 AI 抠图依赖包
```

---

## 数据与隐私安全

本地运行时，所有衣物照片、本人模特照、搭配本记录与 API 配置全部保存在本地 `data/` 目录（`data/wardrobe.db` 与 `data/uploads/`，已通过 `.gitignore` 严格排除），不上传任何第三方服务器；支持在设置页一键导出 JSON 备份。
