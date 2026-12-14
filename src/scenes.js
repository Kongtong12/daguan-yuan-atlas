import { people } from "./book.js";
import { sites, stops } from "./stops.js";

// Each plane has its own framing for upright screens. The final coordinate
// in an approach is the actual opening, measured on the daytime artwork.
function court(id, frames) {
  const { key, site, plaque, day, night } = people[id];
  return {
    key,
    title: site,
    subtitle: plaque,
    visitors: [id],
    day,
    night,
    frames,
  };
}
function place(key, id, subtitle, day, night, verse, aim, options = {}) {
  return {
    key,
    title: sites[id][0],
    subtitle,
    day,
    night,
    visitors: [id],
    frames: [[subtitle, verse, aim]],
    ...options,
  };
}
export const spaces = [
  court(0, [
    [...stops[0], [0.531, 0.57]],
    [...stops[1], [0.454, 0.47]],
    [...stops[2], [0.499, 0.49]],
    [...stops[3].slice(0, 2), 0.608],
  ]),
  court(1, [
    ["柳下朱门", "柳丝垂到门环，石后漏出一枝春色。", 0.526, [0.534, 0.57]],
    ["怡红快绿", "绿蜡春犹卷，红妆夜未眠。", 0.475, [0.51, 0.47]],
    ["玲珑花罩", "穿过这重花罩，镜里还有一重。", 0.397, [0.506, 0.632]],
    ["宝玉镜前", "一面西洋镜，照见半庭海棠。", 0.575],
  ]),
  court(2, [
    ["叠石藏门", "迎面一山，行到石尽处才见小径。", 0.702, [0.773, 0.63]],
    ["芳藤垂廊", "蘅芷阶通萝薜门。", 0.5, [0.5, 0.565]],
    ["青帘半卷", "竹影隔窗，帘里是一室雪白。", 0.49, [0.541, 0.526]],
    ["宝钗观书", "淡极始知花更艳。", 0.657],
  ]),
  place(
    "daguan",
    3,
    "省亲正楼",
    "春昼朱门",
    "元宵省亲",
    "衔山抱水建来精，多少工夫筑始成。",
    0.5,
    { moon: true },
  ),
  place(
    "qinfang",
    15,
    "葬花桃花湾",
    "桃花流水",
    "桃花夜渡",
    "绕堤柳借三篙翠，隔岸花分一脉香。",
    0.552,
    { visitors: [0, 1] },
  ),
  place(
    "qiushuang",
    4,
    "晓翠堂",
    "高梧秋色",
    "廊灯照菊",
    "案上铺开烟雨，帘外正是秋晴。",
    0.403,
  ),
  place(
    "daoxiang",
    11,
    "杏帘在望",
    "桑榆晓色",
    "村居暮霭",
    "一畦春韭绿，十里稻花香。",
    0.398,
  ),
  place(
    "ouxiang",
    16,
    "水榭听戏",
    "荷风蟹宴",
    "秋月听箫",
    "水上曲廊灯影动，箫声隔岸到窗前。",
    0.61,
    { visitors: [5], moon: true },
  ),
  place(
    "luxue",
    5,
    "琉璃世界",
    "踏雪联诗",
    "雪夜红炉",
    "一夜北风紧，开门雪尚飘。",
    0.55,
    { moon: true },
  ),
  place(
    "longcui",
    6,
    "东山禅院",
    "踏雪寻梅",
    "佛灯照雪",
    "不求大士瓶中露，为乞孀娥槛外梅。",
    0.623,
  ),
  place(
    "nuanxiang",
    8,
    "蓼风轩",
    "临水展绢",
    "寒塘孤烛",
    "一园秋色，尚有半幅未成。",
    0.55,
  ),
  place(
    "ziling",
    7,
    "缀锦楼",
    "柳荫棋局",
    "清秋孤灯",
    "菱叶浮波，疏帘半卷，一局棋还没收。",
    0.673,
  ),
  place(
    "fengjie",
    9,
    "荣府锦绣堂",
    "朱廊鹤烟",
    "红灯理事",
    "隔帘一声笑，人还在廊外。",
    0.37,
    { visitors: [9, 10] },
  ),
  place(
    "taixu",
    12,
    "薄命司",
    "云海初开",
    "梦入星河",
    "假作真时真亦假，无为有处有还无。",
    0.5,
  ),
];
export const roomFor = (id) =>
  id === 16
    ? rooms.ouxiang
    : id === 15
      ? rooms.qinfang
      : spaces.find(
          (space) =>
            space.key !== "ouxiang" &&
            space.key !== "qinfang" &&
            space.visitors.includes(id),
        );
export const rooms = Object.fromEntries(spaces.map((s) => [s.key, s]));
export const panoramas = [
  "xiao_2",
  "yi_2",
  "heng_2",
  "qinfang",
  "daguan",
  "qiushuang",
  "ouxiang",
  "daoxiang",
];
export function setup(room, act = 1) {
  if (!room) return { act: 0, key: "ink", name: "ink", loops: [] };
  const { key, frames, moon } = room;
  const multi = frames.length > 1;
  const name = multi ? key + "_" + act : key;
  const [title, verse, aim, gate] = frames[act - 1];
  const wide = panoramas.includes(name);
  const loops =
    act === 4
      ? [name + "_day_loop", name + "_night_loop"]
      : moon
        ? [null, name + "_loop"]
        : [name + "_loop", null];
  return {
    room,
    act,
    key,
    name,
    title,
    verse,
    aim,
    wide,
    gate:
      wide && gate ? [0.5 + ((gate[0] - 0.5) * 2560) / 3456, gate[1]] : gate,
    loops,
  };
}
