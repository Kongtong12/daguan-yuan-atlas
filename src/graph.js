import { rooms, setup } from "./scenes.js";

// Paintings face the garden. Each tuple goes left to right in the atlas.
// Names in the two directions are independent. Crossings share a sound.
const paths = [
  ["xiao", "qinfang", "循竹径往", "循竹径往"],
  ["qinfang", "yi", "沿桃花岸赴", "穿花湾往"],
  ["qinfang", "ouxiang", "登舟赴", "循水路往", "oar"],
  ["qinfang", "fengjie", "出南门往", "过翠嶂赴"],
  ["ziling", "xiao", "循竹篱往", "沿曲径赴"],
  ["ziling", "qiushuang", "过花坞往", "循西岸赴"],
  ["daoxiang", "qiushuang", "沿西岸赴", "过杏林往"],
  ["qiushuang", "ouxiang", "泛舟赴", "泊舟往", "oar"],
  ["daoxiang", "daguan", "过花溆赴", "循香径往"],
  ["yi", "luxue", "转山脚往", "沿山脚赴"],
  ["daguan", "ouxiang", "登舟赴", "过莲浦往", "oar"],
  ["luxue", "longcui", "登阶乞梅往", "过苇径赴"],
  ["daguan", "heng", "循石径往", "过山门赴"],
  ["daguan", "taixu", "乘云入", "循梦回", "bell"],
  ["luxue", "ouxiang", "过竹桥往", "穿苇径赴"],
  ["luxue", "heng", "过石涧往", "沿雪堤赴"],
  ["heng", "longcui", "循东山往", "过石门赴"],
  ["heng", "nuanxiang", "沿东岸赴", "过石阶往"],
  ["longcui", "nuanxiang", "下山往", "登山赴"],
  ["ouxiang", "nuanxiang", "入夹道往", "过曲廊赴"],
  ["yi", "longcui", "登阶赴", "下山往"],
  ["fengjie", "yi", "入南门赴", "出南门往"],
];
export const graph = Object.fromEntries(
  Object.keys(rooms).map((key) => [key, []]),
);
for (const [a, b, east, west, cue = "step"] of paths) {
  graph[a].push({ to: b, way: east, side: 1, cue });
  graph[b].push({ to: a, way: west, side: -1, cue });
}
// The two shorelines can run north–south. Balance exits when many lead
// off the same bank, keeping the direction of the east/west crossings.
for (const [key, to] of [
  ["daguan", "ouxiang"],
  ["daguan", "taixu"],
  ["qinfang", "fengjie"],
  ["luxue", "ouxiang"],
  ["longcui", "heng"],
  ["heng", "nuanxiang"],
  ["daoxiang", "qiushuang"],
  ["nuanxiang", "longcui"],
  ["ouxiang", "daguan"],
  ["yi", "longcui"],
]) {
  const e = graph[key].find((r) => r.to === to);
  e.side *= -1;
}
for (const [key, edges] of Object.entries(graph)) {
  for (const edge of edges) {
    const bank = edges.filter((e) => e.side === edge.side);
    const ordinal = bank.indexOf(edge);
    const y = 0.54 + 0.14 * (ordinal - (bank.length - 1) / 2);
    const projectedX =
      0.5 + edge.side * (setup(rooms[key]).wide ? 0.393 : 0.439);
    edge.anchor = [projectedX, y];
    edge.order = ordinal - (bank.length - 1) / 2;
  }
}

// Only the subtitles are quotations. The order of the first two reels
// follows the visits, including the later meal opposite Ouxiang.
const lines = {
  qinfang: [[17, "绕堤柳借三篙翠，隔岸花分一脉香。"]],
  xiao: [
    [17, "一带粉垣，里面数楹修舍，有千百竿翠竹遮映。"],
    [17, "入门便是曲折游廊，阶下石子漫成甬路。"],
    [35, "雪雁，快掀帘子，姑娘来了。"],
    [45, "已觉秋窗秋不尽，那堪风雨助凄凉！"],
  ],
  yi: [
    [18, "对立东风里，主人应解怜。"],
    [18, "绿蜡春犹卷，红妆夜未眠。"],
    [17, "未进两层，便都迷了旧路。"],
    [41, "这别是我在镜子里头呢罢。"],
  ],
  heng: [
    [17, "忽迎面突出插天的大玲珑山石来。"],
    [17, "或有牵藤的，或有引蔓的，或垂山巅，或穿石隙。"],
    [17, "吟成豆蔻才犹艳，睡足酴醾梦也香。"],
    [40, "及进了房屋，雪洞一般，一色玩器全无。"],
  ],
  daguan: [[18, "衔山抱水建来精，多少工夫筑始成。"]],
  daoxiang: [[18, "杏帘招客饮，在望有山庄。"]],
  qiushuang: [[40, "探春素喜阔朗，这三间屋子并不曾隔断。"]],
  longcui: [[41, "这是五年前我在玄墓蟠香寺住着，收的梅花上的雪。"]],
  ouxiang: [[40, "就铺排在藕香榭的水亭子上，借着水音更好听。"]],
  nuanxiang: [[42, "该添的要添，该减的要减，该藏的要藏，该露的要露。"]],
  luxue: [[50, "一夜北风紧，开门雪尚飘。"]],
  ziling: [[79, "池塘一夜秋风冷，吹散芰荷红玉影。"]],
  fengjie: [[3, "我来迟了，不曾迎接远客！"]],
  taixu: [[5, "假作真时真亦假，无为有处有还无。"]],
};
function visit(key, night = false) {
  const room = rooms[key];
  return lines[key].map(([chapter, text], i) => ({
    room,
    act: i + 1,
    night,
    chapter,
    text,
    ms: setup(room, i + 1).wide ? 10400 : i === 3 ? 8500 : 6500,
  }));
}
export const tours = [
  {
    name: "十七回 · 试才题额路线",
    detail: "沁芳起笔，穿竹过杏林，题罢蘅芷，入怡红。",
    scenes: ["qinfang", "xiao", "daoxiang", "heng", "daguan", "yi"].flatMap(
      (k) => visit(k),
    ),
  },
  {
    name: "四十回 · 贾母两宴路线",
    detail: "缀锦阁下听曲，转看榭中奏乐。庵后随刘姥姥误入怡红院。",
    scenes: ["xiao", "qiushuang", "heng", "ouxiang", "longcui", "yi"].flatMap(
      (k) => visit(k),
    ),
  },
  {
    name: "四时闲游",
    detail: "杏帘春晓，莲浦晚风。看尽寒山新雪，灯火入梦。",
    scenes: [
      "fengjie",
      "qinfang",
      "xiao",
      "daoxiang",
      "yi",
      "nuanxiang",
      "ouxiang",
      "qiushuang",
      "ziling",
      "heng",
      "longcui",
      "luxue",
      "daguan",
      "taixu",
    ].flatMap((k, i) => visit(k, [6, 8, 11, 12, 13].includes(i))),
  },
];
