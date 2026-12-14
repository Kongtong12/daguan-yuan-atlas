# 大观园 · 红楼梦游园图

这是独立的本地 Git 项目。在仓库根目录首次运行 `npm ci`、`npm run build`、`npm start`，再打开[大观园](http://127.0.0.1:4319/)。制图所需的系统依赖见[构建与验收](#构建与验收)。

[![全园春昼](build/atlas/map-1920.jpg)](http://127.0.0.1:4319/)

[打开大观园](http://127.0.0.1:4319/) · [春昼全图 16K](build/atlas/大观园·春昼-16K.jpg) · [灯夜全图 16K](build/atlas/大观园·灯夜-16K.jpg) · [考据与布局方案](build/garden-study/大观园舆图考据与重绘提案.pdf)

从南门绕过山石，先到沁芳亭。桥西是黛玉的竹窗，隔水是宝玉的海棠。往北走，藤蔓下才露出宝钗的素室。**十四处独立实景，十六枚题签**。曲径通幽与入水闸是两处图上解说，分别引向题额路和水脉。连同舆图，共有二十四组昼夜画面、二十六段局部活景和十三幅微动肖像。本站独立运行，不读写求职工作台、文学文库或个人记录。

[东池至山庵 · 春昼](build/atlas/东池至山庵·春昼.jpg) · [同景灯夜](build/atlas/东池至山庵·灯夜.jpg) · [八倍看藕香榭](build/atlas/detail-16-1920.jpg) · [八倍看栊翠庵](build/atlas/detail-6-1920.jpg) · [试才题额](build/atlas/walk-1-1920.jpg) · [两宴](build/atlas/walk-2-1920.jpg) · [雪中访梅](build/atlas/walk-4-1920.jpg) · [中秋夜](build/atlas/walk-5-1920.jpg)

[手机竖屏](build/atlas/map-390.jpg) · [八景环视](build/v5/M4/pans.jpg) · [宝黛钗合观](http://127.0.0.1:4319/#trio) · [正侧背定妆](build/v5/studies.jpg) · [窗前与镜前](build/v5/rooms_v5_audit.jpg) · [逐幕审片](build/v5/M5/)

[离线翻看十二组画稿](build/大观园-画稿对照.html) · [三院近看](build/v5/M3/near.jpg) · [临水路引](build/v5/M3/lanes.jpg) · [十二钗眉目](build/v5/M3/faces.jpg) · [场景对照](build/v5/M3/comparison.jpg) · [绣像对照](build/v5/M3/portraits-comparison.jpg)（各组左为旧稿，右为定稿）

## 潇湘馆 · 一窗三景

[打开独立读本](build/潇湘馆·秋雨送灯.html)可在离线浏览器中看三篇、听声景，无需安装。只有点原著链接需要联网。

[![图册、相见、灯下、听鹦](build/v5/rain/daiyu.jpg)](build/v5/rain/eight.jpg)

[秋雨送灯](http://127.0.0.1:4319/#rain)　·　[竹窗听鹦](http://127.0.0.1:4319/#spring)　·　[寻梦](http://127.0.0.1:4319/#memory)　·　[八幅原画](originals/rain/)　·　[画面依据](PROMPTS.md#潇湘馆--秋雨送灯)

从舆图点「入戏」，跟着雨声穿过竹径。进潇湘馆后，日间点「竹窗听鹦」，夜里点「秋雨送灯」。右上可开关声景。轻点画面净览，再点恢复。左右轻扫、按方向键或拖动下方的细线选幕，停下细看，点「连播」继续。「游园」回到来处，也可以按 Esc。每一幕可单独收藏，直接打开链接时会等你点「连播」。

- **日常**　四幕，约 50 秒。取意[第三十五回](https://zh.wikisource.org/wiki/紅樓夢/第035回)，鹦哥叫门，黛玉隔窗教诗。
- **入戏**　十四幕，连播约 3 分 31 秒。取意[第四十五回](https://zh.wikisource.org/wiki/紅樓夢/第045回)。[雨中相见](http://127.0.0.1:4319/#rain-5)、[遮灯](http://127.0.0.1:4319/#rain-6)、[回眸](http://127.0.0.1:4319/#rain-7)、[送灯](http://127.0.0.1:4319/#rain-9)和[蘅芜苑来人](http://127.0.0.1:4319/#rain-12)均可直接看。对白节自书中，旁述及场面调度为改编。
- **寻梦**　点书案上的诗稿，窗景仍在。按春昼、秋夜、更深切换，点「续读」换一联。春昼的《葬花吟》是借景读诗。夜阑空案是同夜收束的画面想象。

本篇用独立静帧、叠化、程序雨景、灯光构图与方位声讲故事。动作以分镜表现。初次进入只预读相邻画面。片中「声景」不含人物配音。桌面、横竖屏取景与连播检查见[分镜验收](build/v5/rain/proof.json)。

## 打开与游园

已有 `dist/` 的本地工作目录或完整项目包可直接执行 `npm start`。默认只监听本机回环地址，可用环境变量 `PORT` 改端口。请经 HTTP 打开。

| 入口 | 画中景 |
|---|---|
| [全园舆图](http://127.0.0.1:4319/) | 观水脉、循游线、辨亲疏、夜观省亲灯火 |
| [潇湘馆](http://127.0.0.1:4319/#xiao-1-day) | 竹径院门、竹泉回廊、隔纱窥影、[黛玉临窗](http://127.0.0.1:4319/#xiao-4-night) |
| [怡红院](http://127.0.0.1:4319/#yi-1-day) | 柳下朱门、怡红快绿、玲珑花罩、[宝玉镜前](http://127.0.0.1:4319/#yi-4-day) |
| [蘅芜苑](http://127.0.0.1:4319/#heng-1-day) | 叠石藏门、芳藤垂廊、青帘半卷、[宝钗观书](http://127.0.0.1:4319/#heng-4-day) |
| [大观楼](http://127.0.0.1:4319/#daguan-night) · [沁芳亭](http://127.0.0.1:4319/#qinfang-day) · [秋爽斋](http://127.0.0.1:4319/#qiushuang-day) | 省亲灯火、桥畔桃花、晓翠堂秋色 |
| [稻香村](http://127.0.0.1:4319/#daoxiang-day) · [藕香榭](http://127.0.0.1:4319/#ouxiang-night) · [芦雪广](http://127.0.0.1:4319/#luxue-night) · [栊翠庵](http://127.0.0.1:4319/#longcui-day) | 杏帘、清秋水戏、雪中联诗、红梅 |
| [暖香坞](http://127.0.0.1:4319/#nuanxiang-day) · [紫菱洲](http://127.0.0.1:4319/#ziling-day) · [凤姐院](http://127.0.0.1:4319/#fengjie-day) · [太虚幻境](http://127.0.0.1:4319/#taixu-day) | 惜春的画案在东岸，迎春的棋枰在西岸，王熙凤与巧姐同在荣府，薄命司可翻正册，钗黛同页 |
| [金陵图册](http://127.0.0.1:4319/#album) · [宝黛钗合观](http://127.0.0.1:4319/#trio) | 也可用 [黛玉](http://127.0.0.1:4319/#daiyu)、[宝玉](http://127.0.0.1:4319/#baoyu)、[宝钗](http://127.0.0.1:4319/#baochai) 直达绣像 |

- **观园**　拖动看两岸，滚轮或双指最多放大八倍。近看时出现小地名，点按或拖动小地图可越过远处的山水，点罗盘归位。竖屏先见中轴，向左右拖开可看两岸。「循游线」可切换题额、两宴、访梅和中秋。点亮的图层再点一次可收起。
- **移步**　进三院后，向上滚动、按上键、向上轻扫或点门窗微光，依次前行。向下回望。三院第二幕和大观楼、沁芳亭、秋爽斋、藕香榭、稻香村可横拖或按左右键环视，Home 回正。手机也能在室内横拖看窗、镜和书案，细线显示当前视野。点「全景」看完整画幅，再点「近看」回到原来角度。点下方小圆点可跳幕。右上角换时令、开声景、全屏或净览。净览时点画面恢复。Esc 合册或回园。
- **读人**　黛玉案头可读《葬花吟》节选。点「赏像」看绣像和判词，再点肖像放大。点「定格」可暂停微动。宝黛钗另有正侧背定妆页。

- **过院**　点画面两侧的路引，可沿 [22 条双向小路](src/graph.js)连走全园。三院的路引在第一幕。点幕次中的第一点可回门前。两岸间有舟楫，跨院保留昼夜。手机的路引分列在画幅上沿。下方回程键标明上一处，点它或按退格键可按原路退回，保留当时的时令与朝向。点「归舆图」结束这次游览。
- **随卷慢游**　选「十七回 · 试才题额路线」「四十回 · 贾母两宴路线」或「四时闲游」。镜头停留约 6.5 至 10.4 秒，三卷各有 15、15、23 个镜头。轻点、滚动、空格或 Esc 留在当下。前两卷按书中行程取景，字幕另选相关回目。两宴卷在蘅芜苑后听水戏，续至第四十一回。
- **探物**　点画中轻亮的萤光看[十九处器物](src/artifacts.js)。潇湘馆第二幕向右看鹦架，书斋点琴弦、诗稿。怡红院第三幕赏宝格，第四幕看镜门。暖香坞的画绢可再放大。薄命司按[第五回](https://zh.wikisource.org/wiki/紅樓夢/第005回)收十一则正册判词，十二人钗黛合页。用左右键翻页。人物图册另附宝玉。

初入无声。点「声景」或首次选择路引、器物、慢游时由浏览器解码本地音轨。手动静音后尊重静音选择。倾斜感应取决于设备和浏览器权限。系统开启减少动态效果时以高清静帧游览，绣像可手动播放。缺少 VP9 时保留静帧，缺少 WebGL 2 时使用 Canvas 2D，浮雕高光和环境特效受限。

## 太虚津渡

[入口预览](http://127.0.0.1:4319/ferry.html) 与子站可分开使用。将[独立站](build/大观园-独立站.zip)解压到静态服务目录，保留 `atlas/`、`scenes/`、`movies/`、`audio/`，支持 WebM 字节范围请求、Ogg Opus、WebP、WOFF2、JS 及二进制 R8。若部署到 `/daguan/`，可在「镜海孤岛」渡口处嵌入以下内容。省略 href 会使用脚本所在目录。

```html
<script defer src="/daguan/ferry.js"></script>
<taixu-ferry href="/daguan/"></taixu-ferry>
```

[完整项目](build/大观园-完整项目.zip)含源码、原画、成品站、制片脚本、测试和审片记录。权重、依赖和未采用的制片缓存不随包分发。未向外部主页写入或发布公网。

## 画意与原著

本图按[考据提案](build/garden-study/大观园舆图考据与重绘提案.pdf)的甲案绘制。沿用旧园作为尺度基准，宽、高分别乘以 √10，平面面积约为十倍。这个比例用于图中坐标，与清代园林实测尺寸无关。山石、建筑与道路按斜投影绘制，局部为便于读图而夸大。下列回目可以与[游线及逐站说明](src/book.js)对照。

- **书中依据**　[第十六回](https://zh.wikisource.org/wiki/紅樓夢/第016回)写造园，[第十七回](https://zh.wikisource.org/wiki/紅樓夢/第017回)的障景、桥亭、竹馆、田庄与石山是游线依据。[第十八回](https://zh.wikisource.org/wiki/紅樓夢/第018回)写省亲，[第二十三回](https://zh.wikisource.org/wiki/紅樓夢/第023回)写入住与桃花随水出闸。[第四十回](https://zh.wikisource.org/wiki/紅樓夢/第040回)与[第四十一回](https://zh.wikisource.org/wiki/紅樓夢/第041回)分写两宴、吃茶与误入。[第七十四回](https://zh.wikisource.org/wiki/紅樓夢/第074回)可参看入园与夜查的行止。[第七十九回](https://zh.wikisource.org/wiki/紅樓夢/第079回)为紫菱洲秋夜取意。
- **方位推演**　取北上南下、潇湘在西、怡红在东，两院由沁芳一带相连。参考葛真[《大观园平面图的研究》上篇转载](https://m.sanzang5.net/redmansion/hongloumenga/29/4455-755.html)对大路与水路的梳理。欧丽娟[《大观园与皇家园林再探》第 50 至 53 页](https://www.cuhk.edu.hk/ics/journal/articles/v79p029.pdf#page=22)另有怡红在西南的解释。此图选择保留宝玉向东到山脚的行程。凤姐院置于南墙外，太虚牌坊置于北山云外。
- **三院与田庄**　按第十七回与第四十回分别画竹径粉垣和穿墙小泉、海棠芭蕉和柳荫、先见山石后见清厦的蘅芜苑，以及杏林、田畦和黄泥矮墙。植物分院配置也参考陈旦妮等[《基于植物分布统计的大观园主要院落植物造景》摘要](https://zlxb.zafu.edu.cn/article/doi/10.11833/j.issn.2095-0756.2016.01.020)。具体株位取拟。正殿、牌坊、大观楼在游线中分开标记。
- **栊翠庵**　[第四十一回](https://zh.wikisource.org/wiki/紅樓夢/第041回)写到山前入庵吃茶，[第四十九回](https://zh.wikisource.org/wiki/紅樓夢/第049回)可核转过山脚后望见红梅，[第五十回](https://zh.wikisource.org/wiki/紅樓夢/第050回)写乞梅。图中把庵院安在东南山台，单设登山石阶。去芦雪广的人从山脚绕过，金色点线标回望方向。山台的高度、石阶走向和山的方位依此推演。
- **藕香榭与芦雪广**　[第三十八回](https://zh.wikisource.org/wiki/紅樓夢/第038回)写池中有窗的宴室、两侧跨水曲廊与后竹桥，榭内三桌，廊上另两桌。图中厅、廊、桥各自成形，竹桥转入苇径，通向第四十九回临山河滩的茅屋。所引本作「芦雪庵」。两宴线用金色点线表示缀锦阁下隔水听乐，入庵喝茶后把贾母与刘姥姥的去向分画。
- **中秋两景**　[第七十五回](https://zh.wikisource.org/wiki/紅樓夢/第075回)与[第七十六回](https://zh.wikisource.org/wiki/紅樓夢/第076回)分读。凸碧山庄临山脊，凹晶溪馆在山下池边，竹栏路径接藕香榭。由溪馆赴庵的折返点取拟。
- **题匾与镜门**　「有凤来仪」见[第十七回](https://zh.wikisource.org/wiki/紅樓夢/第017回)，「省亲别墅」「顾恩思义」见[第十八回](https://zh.wikisource.org/wiki/紅樓夢/第018回)。[昼夜题匾](build/v5/tablets.jpg)用马善政书法字按右起横排投到原画。怡红院雕空镜壁取自[第四十一回](https://zh.wikisource.org/wiki/紅樓夢/第041回)，宝玉抚花罩是据此想象的情景。
- **水脉读法**　第十七回东北引水处，宝玉拟题「沁芳闸」，贾政未取。第二十三回另见闸桥。图中以功能命名，将东北入水闸、近正门的沁芳亭桥、南墙出水口分开。西南支流、东池、出墙处和汇流点都是画面推演。
- **人物**　依[第三回](https://zh.wikisource.org/wiki/紅樓夢/第003回)和[第八回](https://zh.wikisource.org/wiki/紅樓夢/第008回)的文字分别处理眉眼、脸形、服色与姿态。[十三张竖幅](build/v5/portraits_13_audit.jpg)保留黛玉、宝钗的面部底片。宝玉在海棠下闻声回首，到了镜前低眉抚花。探春转身接话，妙玉凝神看茶，迎春在水边静听。三院白昼取雨霁窗光，夜里分别用纸灯、烛影和窗外的雪。没有使用演员照片。西洋镜画出斜后方的发辫和肩背，镜内景物随底图固定。

## 画面与声音

| 层次 | 实现和边界 |
|---|---|
| 舆图 | [放样](src/garden.js)统一山路、水系、朱印和游线。[分区原画](originals/atlas/)共 20 张，另有 18 张近景稿。依据[画幅位置](tools/plates.json)叠合，用局部互相关对齐细节。[合成器](tools/mosaic.h)按林木与水岸选取接缝、羽化交界。[母图](tools/garden.cpp)同版生成昼夜光色。16,384 × 9,216 为合成输出尺寸，原画局部经过重采样，远水、林梢和院内精稿的细度各异。 |
| 分幅浏览 | 首屏底图 2,560 × 1,440，按视窗载入 4K、8K、16K 三级，昼夜合计 1,520 张。每片净宽 512 像素，四边各留 2 像素。WebGL 2 使用纹理数组，缺少 WebGL 2 时用 Canvas 2D。保留题签、朱印和可点按的小地图。整体为固定视角，入院另有独立场景。 |
| 三院 | 各四幕。0.85 秒内朝门窗从 1 倍推到 1.065 倍，柔焦与雾气叠化。脚步、木扇、雨、泉、鸟鸣等由本地音轨混合。时令沿用到下一幕。 |
| 长卷 | [八景昼夜对照](build/v5/overviewp.jpg)。以原画为中心，分别续绘两翼。双向特征跟踪、稳健相似变换和六层拉普拉斯金字塔融合，输出 3456 × 1440。中心 2272 列在 WebP 编码前逐像素保留。水平拖动控制弧面视角、门点反投影和 HRTF 听者朝向。路引在画面两侧固定，转头时淡下，停稳后恢复诗句和器物。沁芳亭另有 144 像素天光，入景时与长卷拼合。镜头沿固定视点转动，属于有限视域的 2.5D 长卷。 |
| 声场 | [声景脚本](tools/sound_forge.py)在本机制作 48 kHz 双声道 Opus，四条 22 秒环境循环、十三条短声。雨檐、溪流、风过竹梢、炭炉由分层滤波和瞬态声合成。琴弦用 Karplus–Strong 延迟反馈，钟磬用衰减振型。[浏览器混音](src/audio.js)使用 HRTF 定位、立体声直达声和卷积混响。全套约 2.07 MB，均为合成，无实地采样或杜比认证。 |
| 独立院景 | 生成源图实际为 1671 或 1672 × 941。普通画面用 Lanczos 重采样到 2560 × 1440，WebP 质量 96。第四幕停稳后锁定采样坐标。每个动态遮罩的红通道限定可动范围，绿通道记录平均亮度。仅叠加范围内的亮度变化与光雨，视频分辨率不决定人像清晰度。 |
| 活景 | 26 段场景影片由本机 LTX-Video 0.9.5 推理，832 × 480 原始帧制为 1280 × 720 VP9。第四幕昼夜各有独立影片。其余单季影片只在所属时令播放，另一时令用独立底图与局部着色效果。十三段肖像另用深度网格离线渲染为 768 × 1024、每段四秒。全部 39 段经过 24 fps、1.2 秒 xfade，重叠量取整为 29 帧。 |

## 构建与验收

Git 保存源码、原画、运行资产、依赖锁文件、考据资料和测试所需的基准文件。依赖目录、制片缓存、构建出的站点、16K 全图、浏览器实拍和压缩包留在本机。新克隆中，指向这些成品的链接在相应的构建、导出或验收命令运行后可用。

首次制图需 Linux、支持 C++17 和 OpenMP 的 g++、libcairo.so.2 及项目依赖 sharp。后续构建按源稿与放样内容缓存母图。复测浏览器需要本机 Playwright Chromium。画面证明和本地压缩包写入 `build/`。

```sh
npm ci
npm run build
npm test
npm run format:check
node tests/atlas-seams.mjs
node tests/atlas.mjs
node tools/export-atlas.mjs
npm run test:labels
npm run test:browser
npm run test:tour
npm run volume
npm run test:rain
npm run test:media
npm run test:sharpness
node tools/rooms-proof.mjs --native
npm run test:proofs
python tools/screening.py
python tools/package.py
```

- [母稿覆盖](tests/geometry.test.mjs)逐列核对二十张分区稿是否铺满全园，并检查近景稿的源图密度和地标覆盖。以放样宽度 2,048 为基准，分区原画每格约有 2.2 至 5.0 个源像素，近景稿约有 5.9 至 9.9 个。全图输出每格 8 个像素。不可据 16K 文件尺寸推断各处都达到同一细度。
- [分幅拼接](build/atlas/seams.json)逐条比较昼夜三级 2,864 条共边重叠区的像素差。该项检查切片编码接缝。[八倍视窗](build/atlas/browser.json)记录三种视口中实际载入的分幅数、层级与后端。整幅 JPEG 从交付的 16K 切片合成，无地名及浏览器光效。
- **独立看图复核**　以[东池](build/atlas/detail-16-1920.jpg)和[庵院](build/atlas/detail-6-1920.jpg)为重点，按原尺寸抽看廊檐、竹桥栏杆、石础、墙面与红梅，交叉对照[灯夜](build/atlas/moon-1920.jpg)。另核对[手机题额线](build/atlas/walk-1-390.jpg)的罗盘与[两宴分支](build/atlas/walk-2-1920.jpg)。东廊夹道墙、远水与沁芳亭北侧弯岸的笔触相对偏软。独立院景取自各自画稿，与总图的细部和取景有差别。
- [桌面](build/v5/M5/desktop.json)与[手机](build/v5/M5/mobile.json)记录逐签进入、两季切镜、八景左右转头、影片解码和上传、页面与 HTTP 错误。使用 Chromium SwiftShader，桌面 1920 × 1080，模拟触控 390 × 844。可单跑 `npm run test:browser -- mobile`。模拟结果只覆盖这些视口与浏览器。
- [连续移动测试](build/v5/M1/motion.json)在手机视口每步拖动 4 像素，依次往返总图、大观楼和秋爽斋。测量地名相对朱印的位移、路引的屏幕位移和停手后的漂移，另验跨院回程与全景复位。
- [锐度记录](build/v5/M5/sharpness.json)取 2560 × 1440 WebGL 帧缓冲，在实际播放期间与浏览器使用的同尺寸 WebP 比较。六帧共 32 处，包含面部发丝、手与书、镜框、镜中背影和窗格。对照图左为底图，右为合成画面。检验覆盖交付画面的细节保持程度，无法增加生成源图中没有的细节。
- [循环记录](build/v5/M2/motion-report.json)逐帧解码。全帧差统一在 320 × 180 比较三通道均值，39 段首尾平均绝对差为 0.3579 至 1.4542 个 8 位色阶。另测可动区亮度，首尾差不超过片内相邻差第 95 百分位再加一个色阶。每段附末三帧与首三帧的拼图。播放流畅度仍取决于设备和解码器。
- [题签间距](build/v5/M1/survey.json)以浏览器排版后的文字边界为准，竖屏平移覆盖全园。另测[步行](build/v5/M3/walk.json)、[器物](build/v5/M3/objects.json)、[声像和解码](build/v5/M5/decode.json)与[整卷慢游](build/v5/M3/cinema.json)。整卷顺序检查加快浏览器帧时钟，另以实际计时检查开场与接管。景物位置、人物神态与观感还需看图判断。
- [原始指纹](build/Ink/baseline.sha256)逐条核验 96 个文件。换用新稿的旧画、旧图册微动与声景源码保留在 [originals/archive](originals/archive/)。压缩包按当前发行清单生成，逐文件比对。

## 离线重制

运行网站无需模型。制片需 Python、fontTools、NumPy、OpenCV、Pillow、PyTorch、Transformers、Diffusers、Accelerate、safetensors、SciPy、SentencePiece、Protobuf 和支持 libopus、xfade 与 libvpx 的 FFmpeg。可设置 `FFMPEG` 指向二进制文件，或安装 `imageio-ffmpeg`。深度推理可用 CPU，视频生成需可用的 CUDA bf16、LTX 权重与 FP8 T5。权重按各自许可使用。本机已完成的生成使用 RTX 4070 Ti SUPER。场景、绣像的生成提示及舆图的分幅说明见 [PROMPTS.md](PROMPTS.md)。

```sh
python tools/inscriptions.py
python tools/map_guide.py
python tools/scene_depth.py /path/to/Depth-Anything-V2-Small-hf
python tools/registration.py
python tools/panorama.py
python tools/sound_forge.py
python tools/video_forge.py all --model-dir /path/to/ltx --replay public/movies/credits.json
python tools/mattes.py
node tools/portrait-master.mjs rebuild
node tools/cast-proof.mjs
node tools/assets.mjs
node tools/studies.mjs
python tools/depth.py /path/to/Depth-Anything-V2-Small-hf
node tools/films.mjs
python tools/seamless.py portraits
python tools/screening.py --cast
```

制片工具默认复用指纹一致的影片。如需重制单条，可在工作副本将 `all` 换为 `yi_4_night_loop` 并加 `--replace`。已有无压缩制片帧时也可用 `python tools/seamless.py yi_4_night_loop` 单独交叉编码。换图后重新生成相应深度、配准、影片和遮罩，再构建和验收。肖像源图变化时先执行 `node tools/assets.mjs`。新字补集用 `python tools/typeface.py`，字体许可见 [licenses.txt](dist/licenses.txt)。
