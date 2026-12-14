# 大观园 · 画稿与生成提示

使用内置 image_gen。肖像依据文字创作，正侧背定妆图使用相应的入选肖像作参考。未提供演员或真人参考照。人物的衣饰、器物、背景与神态属于美术构想。母版与提示中的摄影、胶片和玉雕描述均为画面方向。

## 人物与光

[三人肖像并观](build/Ink/M3/portraits.jpg) · [定妆对照](build/Ink/M3/studies.jpg) · [各院近景](build/Ink/M3/rooms.jpg)

三幅胸像同用窗棂、素纱、浅春日光和柔和的庭园虚景。光从左上方落下，发际留一线亮边，绫罗暗纹在明暗交界处显出。以黛玉的画法定整组的光和质感，另外两人的脸形、眉目与神态各自设计。以下链接中的 JSON 保存实际提示词和参考图顺序。

| 人物 | 从文字取神 | 肖像与正侧背 | 室内昼夜 |
|---|---|---|---|
| 林黛玉 | 约十二三岁的少女感。罥烟眉轻蹙，脸颊还带一点稚气。白花一枝，月白薄纱罩着竹青衣襟。 | [肖像](originals/prompts/daiyu_book.json) · [定妆](originals/prompts/xiao-study.json) | [春昼](originals/prompts/xiao_4_day.json) · [秋雨](originals/prompts/xiao_4_night.json) |
| 贾宝玉 | 清水素颜，舒展墨眉。抬眼刚认出一个亲近的人，眼里先有笑意。紫金小冠贯玉簪，鬓边碎发收进脑后长辫。 | [骨相稿](originals/iterations/baoyu_sole.json) · [浅笑定稿](originals/prompts/baoyu_book.json) · [定妆](originals/prompts/yi-study.json) | [春昼](originals/prompts/yi_4_day.json) · [夜宴](originals/prompts/yi_4_night.json) |
| 薛宝钗 | 脸若银盆，眼如水杏。颊线饱满，眉眼舒缓。浅蜜合衬藕荷，细金锁落在衣领下。 | [肖像](originals/prompts/baochai_book.json) · [定妆](originals/prompts/heng-study.json) | [清昼](originals/prompts/heng_4_day.json) · [雪夜](originals/prompts/heng_4_night.json) |

黛玉的读书镜头沿原有琴案、竹窗、书卷与灯位修年轻感，人物替换优先于整张原封不动。宝玉的镜面向身后斜转，画中只映肩背、发辫、陈设与花影。宝钗雪洞观书沿用原画，单幅近景与合观肖像的服饰细节可能有出入。旧图、旧声景和对应的[历史提示](originals/archive/PROMPTS.md)在归档目录。

## 舆图与长卷

[程序底图](build/guides/redology_master_guide.png) → [松烟墨玉春昼](originals/prompts/ink_day.json) → [省亲万灯夜](originals/prompts/ink_night.json)。山石压住北面，粉墙和房舍随地形起伏，主湖让出一片深青。外墙在云气中断续显露。灯沿廊檐铺开，照出南墙之外的荣府屋角。题签和朱印由页面排印。

三院第二幕各以本院原照居中，参考图为 1280 × 720 的中心和左右各 224 像素的待续区域。夜景续绘同时参考同院的白昼长卷。蘅芜苑采用以日景为首图重照的雪夜稿。[融合脚本](tools/panorama.py)按实测位置返贴原中心并拼合两翼。

| 院落 | 左右两翼 | 提示原文 |
|---|---|---|
| 潇湘馆 | 竹林、苔石与泉水，另一侧接廊柱和灯笼 | [昼](originals/prompts/xiao_2_day-wide.json) · [夜](originals/prompts/xiao_2_night-wide.json) |
| 怡红院 | 左侧花枝斜出，右侧芭蕉探向曲廊 | [昼](originals/prompts/yi_2_day-wide.json) · [夜](originals/prompts/yi_2_night-wide.json) |
| 蘅芜苑 | 藤萝下露出山石、香草和木格窗 | [昼](originals/prompts/heng_2_day-wide.json) · [夜](originals/prompts/heng_2_night-wide.json) |

## 各院原画与取景

[提示词目录](originals/prompts/)按画面名称查阅。下表为各景原始构图，潇湘馆第一至三幕逐幅文字附在文末。

| 所在 | 构图和用色 | 昼夜提示 |
|---|---|---|
| 怡红院 | 让柳影落在朱门前，门后太湖石遮住花树 | [一昼](originals/prompts/yi_1_day.json) · [一夜](originals/prompts/yi_1_night.json) |
| 怡红院 | 海棠与芭蕉分开两侧，石阶直入绛芸轩 | [二昼](originals/prompts/yi_2_day.json) · [二夜](originals/prompts/yi_2_night.json) |
| 怡红院 | [花罩构图习作](originals/iterations/yi_arch_study.json)和镜前少年共同约束远影 | [三昼](originals/prompts/yi_3_day.json) · [三夜](originals/prompts/yi_3_night.json) |
| 怡红院 | 用[宝玉肖像](originals/baoyu_book.png)定脸。镜中留窗格海棠，日光照出少年的素颜和笑意 | [四昼](originals/prompts/yi_4_day.json) · [四夜](originals/prompts/yi_4_night.json) |
| 蘅芜苑 | 叠石压住门景，右侧露小径 | [一昼](originals/prompts/heng_1_day.json) · [一夜](originals/prompts/heng_1_night.json) |
| 蘅芜苑 | 藤萝与素木清厦，庭中无艳花 | [二昼](originals/prompts/heng_2_day.json) · [二夜](originals/prompts/heng_2_night.json) |
| 蘅芜苑 | 青帘半掩，案后空出一面白墙 | [三昼](originals/prompts/heng_3_day.json) · [三夜](originals/prompts/heng_3_night.json) |
| 蘅芜苑 | 以[宝钗原定妆](originals/archive/portraits/baochai_book.png)为参考。水杏眼、温润颊线，黄菊与金锁遥相呼应 | [四昼](originals/prompts/heng_4_day.json) · [四夜](originals/prompts/heng_4_night.json) |
| 大观楼 | 汉白玉牌坊、丹墀、松影与灯海 | [昼](originals/prompts/daguan_day.json) · [夜](originals/prompts/daguan_night.json) |
| 沁芳亭 | 桃枝下的三孔桥与流水 | [昼](originals/prompts/qinfang_day.json) · [夜](originals/prompts/qinfang_night.json) |
| 秋爽斋 | 画轴、菊瓶与秋风穿堂 | [昼](originals/prompts/qiushuang_day.json) · [夜](originals/prompts/qiushuang_night.json) |
| 稻香村 | 杏枝间斜竹挑小青布酒幌，柴门外一畦新绿 | [昼](originals/prompts/daoxiang_day.json) · [夜](originals/prompts/daoxiang_night.json) |
| 藕香榭 | 竹桥和临水木榭，夏荷换雪芦 | [昼](originals/prompts/ouxiang_day.json) · [夜](originals/prompts/ouxiang_night.json) |
| 栊翠庵 | 红梅疏影映雪墙，茶烟出禅窗 | [昼](originals/prompts/longcui_day.json) · [夜](originals/prompts/longcui_night.json) |
| 暖香坞 | 半幅画绢，一窗真山水 | [昼](originals/prompts/nuanxiang_day.json) · [夜](originals/prompts/nuanxiang_night.json) |
| 紫菱洲 | 菱叶、柳丝、折栏、棋枰与鹅黄纱帘，清秋月下一盏孤灯 | [昼](originals/prompts/ziling_day.json) · [夜](originals/prompts/ziling_night.json) |
| 凤姐院 | 朱漆柱、锦帘和铜鹤香炉 | [昼](originals/prompts/fengjie_day.json) · [夜](originals/prompts/fengjie_night.json) |
| 太虚幻境 | 牌坊下云雾穿行，远处仙阁若隐若现 | [昼](originals/prompts/taixu_day.json) · [夜](originals/prompts/taixu_night.json) |

## 动态镜头

[镜头表](tools/shots.py)保留各段正负提示词，[制片数据](public/movies/credits.json)列出原画指纹、模型、种子、推理参数、FFmpeg 滤镜和实测帧数。生成层只提供明暗变化，实际可见范围由[遮罩](tools/mattes.py)和[合成器](src/cinema.js)共同限定。对照 [M2 校样](build/Ink/M2/) 中的金色区域可逐一检查。正侧背和图册独立于院内的静止保护。图册的呼吸、发丝和光线由[深度网格](tools/portrait.cpp)计算，[统一编码](tools/seamless.py)将尾部与开头交叠。

## 元春、探春、湘云、妙玉、迎春、惜春

[原图](originals/album1.png)

Use case historical-scene. One high-resolution landscape 5:4 photographic contact sheet of exactly SIX separate portraits. Perfect regular grid of THREE COLUMNS and TWO ROWS of vertical portraits touching each other seamlessly. Equal width equal height edge-to-edge, zero gaps or borders, no margin, no words, no labels. Portrait gallery from the same Chinese historical movie set in the late Ming dynasty. Six stunningly beautiful DIFFERENT young Chinese women, original faces with distinct personalities. Dreamlike quality of masterfully restored 1980s period cinema shot in luminous spring and winter window light on delicate Fuji 35mm film. Lifelike, soft and radiant. Head and shoulders closeups, entire head and pins in frame, expressive affectionate intelligent eyes, varied angles and gaze. Elegant real silk texture, authentic small looped coiled black hairstyles of late Ming Han women with hairpins. A beautiful fleeting poetic moment in each. No contemporary makeup, no sharp pointed chins, no internet idol styling, no Qing headdresses, no modern details, no text.
Exact TOP row from left to right: 1. Jia Yuanchun, dignified young imperial consort with a beautiful oval face, small ornate gold phoenix crown with pendants, dark crimson gold embroidered ceremonial crossed robe, majestic but wistfully lonely against sunlit red palace. 2. Jia Tanchun, a strikingly bright young Chinese woman in sunny autumn yellow and delicate red, long arched brows and a bold self-possessed look at us, one long white jade hairpin, scroll painting behind. 3. Shi Xiangyun, joyful youthful dimpled laughing beauty looking sideways with her teeth showing in a scarlet cloak with white fur collar under falling snow. 
Exact BOTTOM row left to right: 1. Miaoyu, stunning austere slender young nun with an angular cold face in simple ink grey robes with white collar, black hair in a plain bun, red plum flowers in snowy garden, eyes turned away. 2. Jia Yingchun, very gentle demure round-cheeked quiet young woman in pale lilac and butter yellow silk, small yellow flowers in hair, lowered gaze in warm light. 3. Jia Xichun, reserved young teenage girl with a cool undisturbed expression holding a bamboo paintbrush, in very pale blue-grey robe, two little side hair loops, white wall of a painting studio. Exact 3x2 layout.

## 熙凤、巧姐、李纨、可卿

[原图](originals/album2.png)

Use case historical-scene. One high-resolution portrait 4:5 photographic contact sheet of exactly FOUR separate portraits. Perfect regular grid of TWO COLUMNS and TWO ROWS of vertical portraits touching each other seamlessly. Equal width equal height edge-to-edge, zero gaps or borders, no margin, no words, no labels. Portrait gallery from the same Chinese historical movie set in the late Ming dynasty with original faces and distinct personalities. Dreamlike quality of masterfully restored 1980s period cinema shot in luminous spring window light on delicate Fuji 35mm film. Lifelike, soft and radiant. Head and shoulders closeups, entire head and pins in frame, expressive intelligent eyes, varied angles and gaze. Elegant real silk textures, authentic small looped coiled black hairstyles of late Ming Han women with hairpins. A beautiful fleeting moment in each. No contemporary makeup, no sharp pointed chins, no internet idol styling, no Qing headdresses, no modern details, no text.
Exact TOP row from left to right: 1. Wang Xifeng, dazzlingly beautiful young Chinese matron age 23, a commanding presence, bright keen phoenix eyes, eyebrows arched and raised like willow leaves, a sharp sparkling irreverent smile directed at us. Elaborate gold filigree and pearl pins in a high black coiled bun like a dark cloud with jade drops, rich red brocade embroidered with tiny butterflies, emerald green collar, vibrant. 2. Qiaojie, an innocent little six-year-old Chinese child girl in rustic indigo cotton robe with red edging and twin little buns tied in red with rural village background in soft warm sunlight, shy sweet smile. 
Exact BOTTOM row from left to right: 1. Li Wan, beautiful kind Chinese widow in mid twenties, gentle understated beauty of an elder sister in plain ivory grey crossed robe, black hair in low neat coiled bun without jewels or ornament, tender compassionate smile and wistful downward gaze beside rice paper window and a dried bamboo branch. 2. Qin Keqing, breathtakingly beautiful elegant young Chinese woman with misty mysterious eyes, full rose petal lips and delicate features, pearl pins and slender gold drops, smoke lavender and muted gold silk robes among soft swirling wisps of incense in a dreamy chamber, looking pensively into the distance. Exact 2x2 layout.

## 太虚津渡背景

[原图](originals/mist.png)

Use case: stylized-concept. A wide LANDSCAPE 16:9 pure background for a refined Chinese classical literary landscape interactive experience. A silk handscroll, warm very pale cream ivory xuan paper, highly accomplished traditional Chinese shan shui ink wash brush painting. The composition has VAST NEGATIVE SPACE. Keep the middle 72 percent width almost completely empty and light, only the softest luminous mist. Far receding layered muted sage blue grey and palest jade mountain peaks dissolving into haze along the distant upper horizon, on the far left edge and far right edge. A tiny faded peach vermilion morning sun at 73 percent width and 16 percent height, five fine ink swifts in flight. In the far bottom left corner one finely painted dark pine branch lightly reaching into the frame, and distant misty hillside with fine pine trees in the far right corner. Barest hints of reflective ripples at the very bottom. Exquisite delicate hand-painted classical Song literati painting, soft muted ink, fading to warm almost-white toward the center, airy breathing space. Absolutely NO buildings, NO central island, NO people, no lettering, no seal, no text, no border, no title, no graphics.

## 器物画稿

### [objects](originals/studies/objects.png)

One perfectly regular 3 columns by 3 rows contact sheet, square, of NINE ISOLATED realistic ancient Chinese objects on a seamless uniformly pure white background for separate image-to-3D modeling, no text, no borders. Each object is centered inside its own equal square with 14% clean white space at all edges, consistent front three-quarter view from slightly above, all fully visible, no props, soft studio light, no cast shadows. Row one from left to right: one beautiful slender grey Taihu scholar's rock full of organic holes on no base, one horizontal broad monumental craggy Taihu limestone mountain rockery with dramatic see-through perforations and fissures in the stone like a natural grotto, one white squat rough-glazed ceramic Ding vase with a narrow neck and round body without pattern, bearing 3 yellow autumn chrysanthemum flowers. Row two: one elegantly curved long Chinese guqin zither of dark polished wood, with a single silk string and white inlaid small round dots placed diagonally, one pale celadon Ru kiln double gourd vase, one beautiful jade green Chinese bi disc on a small dark wooden stand. Row three: one dark green patinated antique bronze round three-legged Chinese ding incense censer with two handles, one elegant antique Chinese porcelain trumpet gu vase with fine blue-and-white floral pattern, one copper openwork spherical incense cage with perforated lattice, low foot. Objects separated. No captions, no grids or separators, no people.

## 晨雾构图习作与潇湘馆前三幕

内置 image_gen 单幅生成。每幕先入选春昼，再依该幕原图重绘秋夜。夜景均有独立原画。下列为逐次传入的完整提示词及参考图顺序。

### [garden_aerial](originals/scenes/garden_aerial.png)

独立新绘的早期构图习作，仅归档，网页总图采用上方的薄青绿浮雕。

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
