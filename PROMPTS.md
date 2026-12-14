# 大观园 · 画稿与生成提示

人物取意于原著。摄影参考采用项目内的画稿，未使用演员、剧照或真人参考。独立画稿由内置 image_gen 生成，提示原文、引用图、各次续绘的分辨率和文件指纹见[制作记录](originals/prompts/)。

## 潇湘馆 · 秋雨送灯

以用户指定的[林黛玉图册原片](originals/archive/portraits/daiyu_book.png)为面容和年龄感的依据。下列镜头用内置 image_gen 绘制。[对稿](build/v5/rain/daiyu.jpg)从左至右为原片、初见箬笠、回眸打趣和逗鹦。原片、图册封面与临窗两季原画均保持原样，另构图的近景通过并排审片判断相似度。点击画名打开无字幕原图，制作记录含完整提示和参照文件。

| 画面 | 取意 | 制作记录 |
|---|---|---|
| [渔翁](originals/rain/arrival.png) | 含笑抬眼，蓑笠在前景 | [提示](originals/prompts/rain-arrival.json) |
| [遮灯](originals/rain/shelter.png) | 借宝玉的手挡住刺眼的亮光 | [提示](originals/prompts/rain-shelter.json) |
| [回眸](originals/rain/look.png) | 绣像的头部角度，笑意收在唇角 | [提示](originals/prompts/rain-look.json) |
| [玻璃绣球灯](originals/rain/glass.png) | 交接处留出两手与小烛的距离 | [提示](originals/prompts/rain-glass.json) |
| [出门](originals/rain/farewell.png) | 走远的灯影与雨路 | [提示](originals/prompts/rain-farewell.json) |
| [又一把伞](originals/rain/parcel.png) | 来人的笑容和红绳纸包 | [提示](originals/prompts/rain-parcel.json) |
| [帘下](originals/rain/after.png) | 灯暗，画中留空椅和纸包 | [提示](originals/prompts/rain-after.json) |
| [教鹦](originals/rain/parrot.png) | 白花珠簪、薄绢，鹦哥与人相望 | [提示](originals/prompts/rain-parrot.json) |

## 人物与光

[十三人合观](build/v5/portraits_13_audit.jpg) · [三人定妆](build/v5/studies.jpg) · [室内昼夜](build/v5/rooms_v5_audit.jpg)

以[林黛玉](originals/archive/portraits/daiyu_book.png)与[薛宝钗](originals/archive/portraits/baochai_book.png)的窗边逆光、自然肤质和丝绸暗纹定下全卷的光感。二人的原片均为 1122 × 1402。黛玉保留原片，宝钗只在三处限定区域合入玉簪、发丝和耳际的局部修图。宝玉、探春、妙玉和迎春保留[入选前的画稿](originals/archive/before_rain/)。以雨后天光调整各自的视线、眉目、姿势与衣料，另有[眉眼对照](build/v5/M3/faces.jpg)。每人独立续绘外缘，原尺寸合成 1536 × 2048。每张保留中间底片，两侧、上边与衣摆接缝渐隐。原片和各层见[底片目录](originals/negatives/)，面部与金锁的比对范围见[校验表](build/v5/portraits_13_audit.json)。

| 人物 | 取神处 | 画稿记录 |
|---|---|---|
| 林黛玉 | 月白衣襟，纱窗一线竹青，薄颦含露 | [肖像](originals/prompts/daiyu_book.json) · [定妆](originals/prompts/xiao-study.json) |
| 贾宝玉 | 海棠开处回眸，五彩绦下只悬一枚雀卵形玉 | [肖像](originals/prompts/baoyu_book.json) · [定妆](originals/prompts/yi-study.json) |
| 薛宝钗 | 素簪金锁，藕荷映蜜合，白牡丹亦见于书衣 | [肖像](originals/prompts/baochai_book.json) · [定妆](originals/prompts/heng-study.json) |
| 贾元春 | 朱门榴花，凤冠下目光微动 | [肖像](originals/prompts/3.json) |
| 贾探春 | 修眉舒展，秋香衫，转身欲答 | [肖像](originals/prompts/4.json) |
| 史湘云 | 大红雪氅，笑声穿过竹篱 | [肖像](originals/prompts/5.json) |
| 妙玉 | 白墙疏梅，敛目看绿玉斗 | [肖像](originals/prompts/6.json) |
| 贾迎春 | 圆颊静听，浅鹅黄衬一池菱叶 | [肖像](originals/prompts/7.json) |
| 贾惜春 | 青带双髻，笔尖悬在未干的绢前 | [肖像](originals/prompts/8.json) |
| 王熙凤 | 眉梢微挑，帘边金翠 | [肖像](originals/prompts/9.json) |
| 巧姐 | 朱红双髻，淡靛小袄，窗边纺车 | [肖像](originals/prompts/10.json) |
| 李纨 | 素衣木簪，杏花窗下清兰 | [肖像](originals/prompts/11.json) |
| 秦可卿 | 烟紫回眸，花影玉栏 | [肖像](originals/prompts/12.json) |

## 舆图与长卷

**全园舆图**　[园中放样](src/garden.js)与[山水建筑底稿](tools/garden.cpp)确定山、水、院落、门与桥的位置。沿同一斜投影，使用内置 image_gen 分区绘制[二十幅相互交叠的原画和十八幅局部精稿](originals/atlas/)。[配准表](tools/plates.json)依次记录每张画稿的左、上、宽、高，以 2048 × 1152 为坐标系，末尾有 1 的为近景稿。下表记录绘制要求，分区稿未逐张保存提示原文。

| 局部 | 画稿与核对重点 |
|---|---|
| 东池 | [全幅](originals/atlas/lake.png) · [宴室](originals/atlas/hall.png) · [西廊](originals/atlas/westwalk.png) · [东廊](originals/atlas/eastwalk.png) · [后竹桥](originals/atlas/bridge.png) · [芦雪广](originals/atlas/reed.png)。窗后可设席，廊柱入水，看桥栏转入苇荡，东廊门槛通夹道。 |
| 山庵 | [山体](originals/atlas/abbey.png) · [庵院](originals/atlas/cloister.png)。主路从山脚绕行，登庵另有石阶，院墙里见红梅。 |
| 三院 | [潇湘馆](originals/atlas/bamboo.png)取竹径粉墙，[怡红院](originals/atlas/crabapple.png)以海棠芭蕉相映，[蘅芜苑](originals/atlas/vines.png)让山石与藤蔓挡在房前。 |
| 正门至北部殿宇 | [门](originals/atlas/doors.png) · [亭桥](originals/atlas/pavilion.png) · [殿楼](originals/atlas/tower.png)。障景拦住入园视线，三港桥上起亭，北部楼阁另按院落展开。 |

**初稿存档**　[程序底图](build/guides/redology_master_guide.png) → [松烟墨玉春昼](originals/prompts/ink_day.json) → [省亲万灯夜](originals/prompts/ink_night.json)。旧画保留供对照。现行分幅昼夜共用屋脊与岸线，题签和朱印由页面排印。

三院第二幕和五处大景各以本院原照居中，参考图为 1280 × 720 的中心和左右各 224 像素的待续区域。夜景续绘同时参考同院的白昼长卷。蘅芜苑夜景保留微潮的石路、卵石和攀藤。[融合脚本](tools/panorama.py)按实测位置返贴原中心并拼合两翼。遇到续绘局部尺度偏差时，在重叠区以双向匹配点估算分区位移，只调整两翼。沁芳亭的[昼](originals/prompts/roof-day.json)与[夜](originals/prompts/roof-night.json)另向上续绘，给宝顶留出天光。见[十六幅合观](build/v5/overviewp.jpg)与[配准数据](public/panoramas/sources.json)。

| 院落 | 左右两翼 | 提示原文 |
|---|---|---|
| 潇湘馆 | 竹林、苔石与泉水，另一侧接廊柱和灯笼 | [昼](originals/prompts/xiao_2_day-wide.json) · [夜](originals/prompts/xiao_2_night-wide.json) |
| 怡红院 | 左侧花枝斜出，右侧芭蕉探向曲廊 | [昼](originals/prompts/yi_2_day-wide.json) · [夜](originals/prompts/yi_2_night-wide.json) |
| 蘅芜苑 | 藤萝下露出山石、香草和木格窗 | [昼](originals/prompts/heng_2_day-wide.json) · [夜](originals/prompts/heng_2_night-wide.json) |
| 大观楼 | 松干、山石和廊檐，夜里灯火在丹墀两侧相接 | [昼](originals/prompts/daguan_day-wide.json) · [夜](originals/prompts/daguan_night-wide.json) |
| 沁芳亭 | 石栏接远岸桃林，溪面留给水中落红 | [昼](originals/prompts/qinfang_day-wide.json) · [夜](originals/prompts/qinfang_night-wide.json) |
| 秋爽斋 | 烟雨图旁的书架与窗外梧叶 | [昼](originals/prompts/qiushuang_day-wide.json) · [夜](originals/prompts/qiushuang_night-wide.json) |
| 藕香榭 | 竹桥延入柳荫，荷塘另一端露出芦苇 | [昼](originals/prompts/ouxiang_day-wide.json) · [夜](originals/prompts/ouxiang_night-wide.json) |
| 稻香村 | 杏树下的溪涧与菜畦旁的夯土院墙 | [昼](originals/prompts/daoxiang_day-wide.json) · [夜](originals/prompts/daoxiang_night-wide.json) |

## 各院原画与取景

[提示词目录](originals/prompts/)按画面名称查阅。下表为各景原始构图，潇湘馆第一至三幕逐幅文字附在文末。

| 所在 | 构图和用色 | 昼夜提示 |
|---|---|---|
| 潇湘馆 | [黛玉](originals/daiyu_book.png)侧眸向竹，桌上琴、诗稿与白梨枝，夜里秋雨疏灯 | [四昼](originals/prompts/xiao_4_day.json) · [四夜](originals/prompts/xiao_4_night.json) |
| 怡红院 | 让柳影落在朱门前，门后太湖石遮住花树 | [一昼](originals/prompts/yi_1_day.json) · [一夜](originals/prompts/yi_1_night.json) |
| 怡红院 | 海棠与芭蕉分开两侧，石阶直入绛芸轩 | [二昼](originals/prompts/yi_2_day.json) · [二夜](originals/prompts/yi_2_night.json) |
| 怡红院 | [花罩构图习作](originals/iterations/yi_arch_study.json)和镜前少年共同约束远影 | [三昼](originals/prompts/yi_3_day.json) · [三夜](originals/prompts/yi_3_night.json) |
| 怡红院 | [宝玉](originals/baoyu_book.png)抚花罩，镜门映出发辫、衣背和枝头海棠 | [四昼](originals/prompts/yi_4_day.json) · [四夜](originals/prompts/yi_4_night.json) |
| 蘅芜苑 | 叠石压住门景，右侧露小径 | [一昼](originals/prompts/heng_1_day.json) · [一夜](originals/prompts/heng_1_night.json) |
| 蘅芜苑 | 藤萝与素木清厦，庭中无艳花 | [二昼](originals/prompts/heng_2_day.json) · [二夜](originals/prompts/heng_2_night.json) |
| 蘅芜苑 | 青帘半掩，案后空出一面白墙 | [三昼](originals/prompts/heng_3_day.json) · [三夜](originals/prompts/heng_3_night.json) |
| 蘅芜苑 | [宝钗](originals/baochai_book.png)伏案静读，雪白土壁留空，黄菊与金锁相映 | [四昼](originals/prompts/heng_4_day.json) · [四夜](originals/prompts/heng_4_night.json) |
| 大观楼 | 汉白玉牌坊、丹墀、松影与灯海 | [昼](originals/prompts/daguan_day.json) · [夜](originals/prompts/daguan_night.json) |
| 沁芳亭 | 低临溪面，越过白石栏，桥洞尽处露出远闸 | [昼](originals/prompts/qinfang_day.json) · [夜](originals/prompts/qinfang_night.json) |
| 秋爽斋 | 画轴、菊瓶与秋风穿堂 | [昼](originals/prompts/qiushuang_day.json) · [夜](originals/prompts/qiushuang_night.json) |
| 稻香村 | 杏枝间斜竹挑小青布酒幌，柴门外一畦新绿 | [昼](originals/prompts/daoxiang_day.json) · [夜](originals/prompts/daoxiang_night.json) |
| 藕香榭 | 竹桥和临水木榭，秋月照碧荷，灯影落水 | [昼](originals/prompts/ouxiang_day.json) · [夜](originals/prompts/ouxiang_night.json) |
| 芦雪广 | 茅檐土壁，芦花飞雪，门内红炉 | [昼](originals/prompts/luxue_day.json) · [夜](originals/prompts/luxue_night.json) |
| 栊翠庵 | 红梅疏影映雪墙，茶烟出禅窗 | [昼](originals/prompts/longcui_day.json) · [夜](originals/prompts/longcui_night.json) |
| 暖香坞 | 半幅画绢，一窗真山水 | [昼](originals/prompts/nuanxiang_day.json) · [夜](originals/prompts/nuanxiang_night.json) |
| 紫菱洲 | 菱叶、柳丝、折栏、棋枰与鹅黄纱帘，清秋月下一盏孤灯 | [昼](originals/prompts/ziling_day.json) · [夜](originals/prompts/ziling_night.json) |
| 凤姐院 | 朱漆柱、锦帘和铜鹤香炉 | [昼](originals/prompts/fengjie_day.json) · [夜](originals/prompts/fengjie_night.json) |
| 太虚幻境 | 牌坊下云雾穿行，远处仙阁若隐若现 | [昼](originals/prompts/taixu_day.json) · [夜](originals/prompts/taixu_night.json) |

## 动态镜头

[镜头表](tools/shots.py)保留各段正负提示词，[制片数据](public/movies/credits.json)列出原画指纹、模型、种子、推理参数、FFmpeg 滤镜和实测帧数。生成层只提供明暗变化，实际可见范围由[遮罩](tools/mattes.py)和[合成器](src/cinema.js)共同限定。[局部权限表](build/v5/M2/permissions.json)与[首尾审片](build/v5/M2/)可逐段查阅。正侧背和图册独立于院内的静止保护。图册的呼吸、发丝和光线由[深度网格](tools/portrait.cpp)计算，[统一编码](tools/seamless.py)将尾部与开头交叠。

## 行走、器物与声音

门上的三幅匾由马善政字体右起书写，随原画板面做透视和受光处理。[题匾校样](build/v5/tablets.jpg)与[器物局部](build/v5/macro.jpg)可逐一核对。画中只留萤光，原著引文和画意放在笺上。镜面点击时短暂漾开水纹，平时保留背影。书琴、瓷器、画绢和水榭各用不同触发声。

慢游沿[镜头表](src/graph.js)推焦，宽景缓摇，字幕依场景选自不同回目。四时卷将月下藕香榭和雪夜芦雪广分开。声景用[本机合成脚本](tools/sound_forge.py)制作，长音首尾叠接，古琴、笛、磬、脚步与门轴各自起落。转头时由听者朝向决定左右声像。

## 太虚津渡背景

[原图](originals/mist.png)

Use case: stylized-concept. A wide LANDSCAPE 16:9 pure background for a refined Chinese classical literary landscape interactive experience. A silk handscroll, warm very pale cream ivory xuan paper, highly accomplished traditional Chinese shan shui ink wash brush painting. The composition has VAST NEGATIVE SPACE. Keep the middle 72 percent width almost completely empty and light, only the softest luminous mist. Far receding layered muted sage blue grey and palest jade mountain peaks dissolving into haze along the distant upper horizon, on the far left edge and far right edge. A tiny faded peach vermilion morning sun at 73 percent width and 16 percent height, five fine ink swifts in flight. In the far bottom left corner one finely painted dark pine branch lightly reaching into the frame, and distant misty hillside with fine pine trees in the far right corner. Barest hints of reflective ripples at the very bottom. Exquisite delicate hand-painted classical Song literati painting, soft muted ink, fading to warm almost-white toward the center, airy breathing space. Absolutely NO buildings, NO central island, NO people, no lettering, no seal, no text, no border, no title, no graphics.

## 器物画稿

### [objects](originals/studies/objects.png)

One perfectly regular 3 columns by 3 rows contact sheet, square, of NINE ISOLATED realistic ancient Chinese objects on a seamless uniformly pure white background for separate image-to-3D modeling, no text, no borders. Each object is centered inside its own equal square with 14% clean white space at all edges, consistent front three-quarter view from slightly above, all fully visible, no props, soft studio light, no cast shadows. Row one from left to right: one beautiful slender grey Taihu scholar's rock full of organic holes on no base, one horizontal broad monumental craggy Taihu limestone mountain rockery with dramatic see-through perforations and fissures in the stone like a natural grotto, one white squat rough-glazed ceramic Ding vase with a narrow neck and round body without pattern, bearing 3 yellow autumn chrysanthemum flowers. Row two: one elegantly curved long Chinese guqin zither of dark polished wood, with a single silk string and white inlaid small round dots placed diagonally, one pale celadon Ru kiln double gourd vase, one beautiful jade green Chinese bi disc on a small dark wooden stand. Row three: one dark green patinated antique bronze round three-legged Chinese ding incense censer with two handles, one elegant antique Chinese porcelain trumpet gu vase with fine blue-and-white floral pattern, one copper openwork spherical incense cage with perforated lattice, low foot. Objects separated. No captions, no grids or separators, no people.

## 晨雾构图习作与潇湘馆前三幕

内置 image_gen 单幅生成。每幕先入选春昼，再依该幕原图重绘秋夜。夜景均有独立原画。下列为逐次传入的完整提示词及参考图顺序。

### [garden_aerial](originals/scenes/garden_aerial.png)

独立新绘的早期构图习作，仅归档，网页总图采用上方的松烟青绿长卷。

Use case: historical-scene. A real high oblique 45-degree aerial TELEPHOTO photograph of an entire vast, secluded Chinese aristocratic garden at dawn, as though a crane could see over the trees. No horizon or sky. Top edge layered wooded hills with an ensemble of warm ochre yellow glazed tile palace roofs and red columns glimpsed amidst dark pines at top center. The eye travels across a wide silvery muted jade lake open in the center of this frame, a small lakeside wooden pavilion over the water, one exquisitely slim white arched stone bridge crosses a narrow part of lake, two meandering creeks coming towards bottom of frame. Around the water see many DISTINCT separated tiny courtyard compounds with dark grey sweeping tiled roofs among mature green foliage. Lower left bank a cluster of white walls amidst a sea of bamboo. Bottom towards center a garden encircled by vermilion galleries nestled in pink spring blossom. Right bank a restrained grey hall among sculptural limestone rocks. Upper right a tiny hillside nunnery among red plum trees. Extremely credible real Suzhou garden ecology and architecture in a royal park in Beijing, broad asymmetrical landscape, clear, serene and expansive. Wisps of pale morning mist nestle between distant treetops and softly skirt the far edges of frame, low warm sun from upper left gilding ridges, long diagonal shadows. Keep the center clear, with finely resolved leaf and tile detail. No labels, no tourists, no city beyond, no miniature tilt shift.
One immersive full-bleed horizontal 16:9 frame, highest available detail, aim 2560x1440. A remarkably beautiful live-action historical art film still, A Dream of Red Mansions, shot on location, late imperial Chinese literati taste, exquisite authenticity. Cinematography on 35mm Fuji film, carefully composed unhurried observational long take, lyrical stillness, soft directional natural light, luminous highlights, deep translucent shadows, subtle fine grain. Tangible texture, muted nuanced mineral greens, naturally aged nanmu wood with dark patina, real weathering, moist stone, optically crisp telling details. No graphic design, no titles, absolutely NO visible letters or symbols, no watermark, no border, no modern elements, no Manchu headdress, no CGI, no fantasy glow, no illustration, no overprocessed HDR.

### [xiao_1_day](originals/scenes/xiao_1_day.png)

独立新绘。

Use case: historical-scene. Through a deep, lush grove of tall green bamboo, a slightly winding path of large rain-wet irregular blue stone slabs leads into a secluded small scholar's garden in old China, Xiaoxiang retreat. Eye-level long shot straight towards a HALF OPEN, dark old brown wooden double courtyard gate beneath graceful small curved grey tile eaves set in timeworn chalk white plaster wall with mossy foot. Gateway in center, fills middle third horizontally, opening reveals secret fern green garden within. No sign, NO plaque, no writing of any kind, just beautiful old wooden lintel. Countless slim natural bamboo trunks recede on both sides, arching overhead in organic layers, individual leaves dripping with dew, a few very close foreground leaves framing softly at edges. Rain has stopped. Beautiful luminous fresh spring morning sunlight broken through the canopy casts exquisitely mottled soft bamboo shadows across white wall and flashes on wet paving. A hushed, inviting, human-scaled secret threshold; nobody in frame, no extraneous decoration.
One immersive full-bleed horizontal 16:9 frame, highest available detail, aim 2560x1440. A remarkably beautiful live-action historical art film still, A Dream of Red Mansions, shot on location, late imperial Chinese literati taste, exquisite authenticity. Cinematography on 35mm Fuji film, carefully composed unhurried observational long take, lyrical stillness, soft directional natural light, luminous highlights, deep translucent shadows, subtle fine grain. Tangible texture, muted nuanced mineral greens, naturally aged nanmu wood with dark patina, real weathering, moist stone, optically crisp telling details. No graphic design, no titles, absolutely NO visible letters or symbols, no watermark, no border, no modern elements, no Manchu headdress, no CGI, no fantasy glow, no illustration, no overprocessed HDR.

### [xiao_1_night](originals/scenes/xiao_1_night.png)

按顺序传入 [`scenes/xiao_1_day.png`](originals/scenes/xiao_1_day.png)。

Use case: lighting-weather. EDIT the first input image IN PLACE as the autumn night exposure of the exact same physical film frame. This is for direct optical superposition: keep Image 1's exact pixel coordinates, framing, proportions, untouched perspective, identical resolution and crop. Relight ONLY. LOCK all architecture, count and spacing of every wood member and tile, exact position and silhouette of every object, every leaf, stone and human. No camera movement, no change of lens, no recomposition, no zoom, no new objects. After dark in a fine autumn rain. Deep translucent midnight-blue natural sky illumination on wet bamboo and moist surfaces, silver-blue rain highlights, soft warm candlelight as the only contrast. Painterly subtlety of real photographed light, shadows keep visible detail, refined color separation without neon. Fine rain only outdoors. Preserve high-frequency detail. Only a faint warm orange amber glow shining through the half-open gate from deep inside the courtyard in the center, reflected very delicately along wet flagstones. All sunlight has gone. No signs or lanterns on wall. No people.
One immersive full-bleed horizontal 16:9 frame, highest available detail, aim 2560x1440. A remarkably beautiful live-action historical art film still, A Dream of Red Mansions, shot on location, late imperial Chinese literati taste, exquisite authenticity. Cinematography on 35mm Fuji film, carefully composed unhurried observational long take, lyrical stillness, soft directional natural light, luminous highlights, deep translucent shadows, subtle fine grain. Tangible texture, muted nuanced mineral greens, naturally aged nanmu wood with dark patina, real weathering, moist stone, optically crisp telling details. No graphic design, no titles, absolutely NO visible letters or symbols, no watermark, no border, no modern elements, no Manchu headdress, no CGI, no fantasy glow, no illustration, no overprocessed HDR.

### [xiao_2_day](originals/scenes/xiao_2_day.png)

独立新绘。

Use case: historical-scene. Eye level cinematic wide view within the secret bamboo garden of Xiaoxiang retreat, spring morning after a shower. The beautiful intimate courtyard of a Chinese poet. A very clear shallow rivulet gushes out between bamboo roots and mossy perforated Taihu rocks at left of center, ripples threading between pebbles into the immediate lower center foreground. At right a winding covered walkway in patinated chestnut-brown old wood over stone steps, slender posts, curved grey fired clay tiled roofs, low carved railings curves towards a graceful three bay study in the center background with lattice casements. A single intricately woven little bamboo parrot cage suspended from the near eave. Unlit pale silk lanterns hanging further down. In a corner white pear blossoms and broad green banana leaves. Layered vertical grove of brilliant real green bamboo on left recedes to shade; light breaks between stalks from back left. Intense feeling of being right there hearing the spring, dotted reflected light flickers across aged wood. Beautiful lived-in authentic location, perfectly restrained, no people or signage.
One immersive full-bleed horizontal 16:9 frame, highest available detail, aim 2560x1440. A remarkably beautiful live-action historical art film still, A Dream of Red Mansions, shot on location, late imperial Chinese literati taste, exquisite authenticity. Cinematography on 35mm Fuji film, carefully composed unhurried observational long take, lyrical stillness, soft directional natural light, luminous highlights, deep translucent shadows, subtle fine grain. Tangible texture, muted nuanced mineral greens, naturally aged nanmu wood with dark patina, real weathering, moist stone, optically crisp telling details. No graphic design, no titles, absolutely NO visible letters or symbols, no watermark, no border, no modern elements, no Manchu headdress, no CGI, no fantasy glow, no illustration, no overprocessed HDR.

### [xiao_2_night](originals/scenes/xiao_2_night.png)

按顺序传入 [`scenes/xiao_2_day.png`](originals/scenes/xiao_2_day.png)。

Use case: lighting-weather. EDIT the first input image IN PLACE as the autumn night exposure of the exact same physical film frame. This is for direct optical superposition: keep Image 1's exact pixel coordinates, framing, proportions, untouched perspective, identical resolution and crop. Relight ONLY. LOCK all architecture, count and spacing of every wood member and tile, exact position and silhouette of every object, every leaf, stone and human. No camera movement, no change of lens, no recomposition, no zoom, no new objects. After dark in a fine autumn rain. Deep translucent midnight-blue natural sky illumination on wet bamboo and moist surfaces, silver-blue rain highlights, soft warm candlelight as the only contrast. Painterly subtlety of real photographed light, shadows keep visible detail, refined color separation without neon. Fine rain only outdoors. Preserve high-frequency detail. The two existing gauze lanterns under the gallery at right now glow warm amber, reflected softly on wet wood, the study windows emit faint yellow candle light. The cage remains unlit and empty. Silver rain glints in fine stream and over mossy stones. Strong lyrical nocturnal atmosphere, complete darkness of night beyond, no people.
One immersive full-bleed horizontal 16:9 frame, highest available detail, aim 2560x1440. A remarkably beautiful live-action historical art film still, A Dream of Red Mansions, shot on location, late imperial Chinese literati taste, exquisite authenticity. Cinematography on 35mm Fuji film, carefully composed unhurried observational long take, lyrical stillness, soft directional natural light, luminous highlights, deep translucent shadows, subtle fine grain. Tangible texture, muted nuanced mineral greens, naturally aged nanmu wood with dark patina, real weathering, moist stone, optically crisp telling details. No graphic design, no titles, absolutely NO visible letters or symbols, no watermark, no border, no modern elements, no Manchu headdress, no CGI, no fantasy glow, no illustration, no overprocessed HDR.

### [xiao_3_day](originals/scenes/xiao_3_day.png)

按顺序传入 [`daiyu_book.png`](originals/daiyu_book.png)。

Use case: historical-scene. Image 1 is a reference ONLY for the costume and hair of the VERY SMALL distant reader. A wide and poetic exterior film shot, perpendicular to the front wall of a traditional Chinese study. Symmetrical frame within frame. Viewer is standing on old wet blue stone steps OUTSIDE looking straight at a whole wall of five beautifully patinated dark nanmu lattice windows. Close detailed large carved geometric lattice panels covered by fine translucent muted pale jade green silk gauze with beautiful cast shadows of real bamboo leaves over the gauze, dappled spring morning. The middle window panel is hinged and propped up outward, casting shade like a tiny canopy. Through the small open RECTANGULAR gap precisely in the middle of the picture, we glimpse a deep dark room far inside, an old wooden desk with guqin and one little unlit pale green silk candle lamp. Beyond it one single tiny distant half-seen figure of a young Chinese woman in a moon-white robe with lake-blue edging reading an open book in profile, hair up with pale pearl ornament. Her face is distant and indistinct, just her delicate silhouette, NO CLOSEUP, head only 5% of image height, a narrow golden rim of light on her shoulder. The whole point of this particular shot is a fleeting glimpse from the garden, the WINDOW lattice and jade gauze are the main subjects, a suspenseful hush. A few soft real bamboo sprays frame at the edges in foreground. NO other people, no signboard.
One immersive full-bleed horizontal 16:9 frame, highest available detail, aim 2560x1440. A remarkably beautiful live-action historical art film still, A Dream of Red Mansions, shot on location, late imperial Chinese literati taste, exquisite authenticity. Cinematography on 35mm Fuji film, carefully composed unhurried observational long take, lyrical stillness, soft directional natural light, luminous highlights, deep translucent shadows, subtle fine grain. Tangible texture, muted nuanced mineral greens, naturally aged nanmu wood with dark patina, real weathering, moist stone, optically crisp telling details. No graphic design, no titles, absolutely NO visible letters or symbols, no watermark, no border, no modern elements, no Manchu headdress, no CGI, no fantasy glow, no illustration, no overprocessed HDR.

### [xiao_3_night](originals/scenes/xiao_3_night.png)

按顺序传入 [`scenes/xiao_3_day.png`](originals/scenes/xiao_3_day.png)。

Use case: lighting-weather. EDIT the first input image IN PLACE as the autumn night exposure of the exact same physical film frame. This is for direct optical superposition: keep Image 1's exact pixel coordinates, framing, proportions, untouched perspective, identical resolution and crop. Relight ONLY. LOCK all architecture, count and spacing of every wood member and tile, exact position and silhouette of every object, every leaf, stone and human. No camera movement, no change of lens, no recomposition, no zoom, no new objects. After dark in a fine autumn rain. Deep translucent midnight-blue natural sky illumination on wet bamboo and moist surfaces, silver-blue rain highlights, soft warm candlelight as the only contrast. Painterly subtlety of real photographed light, shadows keep visible detail, refined color separation without neon. Fine rain only outdoors. Preserve high-frequency detail. A jewel-like amber green inner glow now diffused through all panels of soft celadon silk gauze, blue night bamboo shadows outside, warm candlelight illuminating exactly the existing little lamp and the exact same distant tiny reader in profile through the central gap. Keep the reader far away and tiny, lock her pose, clothing, hands, face, size and position exactly as in reference. Rain in front of window only, glistening on dark wood and stone, a quietly poetic ancient Chinese film still.
One immersive full-bleed horizontal 16:9 frame, highest available detail, aim 2560x1440. A remarkably beautiful live-action historical art film still, A Dream of Red Mansions, shot on location, late imperial Chinese literati taste, exquisite authenticity. Cinematography on 35mm Fuji film, carefully composed unhurried observational long take, lyrical stillness, soft directional natural light, luminous highlights, deep translucent shadows, subtle fine grain. Tangible texture, muted nuanced mineral greens, naturally aged nanmu wood with dark patina, real weathering, moist stone, optically crisp telling details. No graphic design, no titles, absolutely NO visible letters or symbols, no watermark, no border, no modern elements, no Manchu headdress, no CGI, no fantasy glow, no illustration, no overprocessed HDR.
