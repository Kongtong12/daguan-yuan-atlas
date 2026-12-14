// Framing on a narrow screen is per shot. Width is the minimum visible
// fraction of the original plate. Max height lets the top bar clear the hair.
export const plates = {
  gate: ["xiao_1_night", 0.53, 0.38, "竹径尽头，门内一线灯火"],
  court: ["xiao_2_night", 0.48, 0.34, "竹根下的溪流和亮着灯的曲廊"],
  window: ["xiao_3_night", 0.5, 0.39, "窗纱间，黛玉在灯下读书"],
  desk: ["xiao_4_night", 0.64, 0.5, "听见脚步，黛玉从书上抬眼"],
  arrival: ["arrival", 0.48, 0.65, "宝玉披蓑戴笠，黛玉望着他忍俊不禁"],
  shelter: ["shelter", 0.49, 0.605, "宝玉举灯，以手掩住直照黛玉的光"],
  look: ["look", 0.565, 0.445, "白花簪在鬓边，黛玉眼里带着笑意"],
  glass: ["glass", 0.5, 0.55, "青白的袖口递过玻璃绣球灯，红袖从下方来接"],
  farewell: ["farewell", 0.56, 0.52, "两点灯火，映在走远的雨路上"],
  parcel: ["parcel", 0.5, 0.47, "蘅芜苑的婆子打着伞，手里捧着两包东西"],
  after: ["after", 0.64, 0.5, "纱帘垂下，空椅旁留着两包燕窝和糖"],
  sunGate: ["xiao_1_day", 0.53, 0.44, "一径竹影，苔痕浓淡"],
  sunCourt: ["xiao_2_day", 0.77, 0.36, "竹荫下的游廊和鸟架"],
  day: ["xiao_4_day", 0.64, 0.5, "阳光里的书案，黛玉坐在窗边"],
  parrot: ["parrot", 0.5, 0.57, "鹦哥歪头听着，黛玉在窗内教它念诗"],
};
export const imagePath = (key) => {
  const [stem] = plates[key];
  return (
    "./" + (stem.startsWith("xiao_") ? "scenes/" : "rain/") + stem + ".webp"
  );
};
// Captions in quotation marks are dialogue from the novel (simplified).
// The rest are stage directions. The original prose remains one tap away.
function beat(key, where, line, advance, seconds, cue = "", aside = "") {
  return { key, where, line, advance, seconds, cue, aside };
}
export const books = {
  rain: {
    title: "秋雨送灯",
    chapter: 45,
    steps: [
      beat("gate", "潇湘馆", "日头还没落，竹径里先下起了雨。", "循竹径", 13),
      beat(
        "court",
        "廊下",
        "竹梢上的雨，一阵密，一阵疏。",
        "近前听",
        14,
        "step",
      ),
      beat(
        "window",
        "窗外",
        "谁家秋院无风入？何处秋窗无雨声？",
        "隔窗看",
        15,
        "paper",
        "秋窗风雨夕",
      ),
      beat(
        "desk",
        "灯下",
        "黛玉才搁下笔，外头有人来报。",
        "听门响",
        13,
        "step",
        "宝二爷来了。",
      ),
      beat(
        "arrival",
        "黛玉",
        "「哪里来的渔翁！」",
        "看他摘笠",
        16,
        "door",
        "箬笠还在滴水，她先笑了。",
      ),
      beat("shelter", "宝玉", "「今儿气色好了些。」", "听她打趣", 16),
      beat(
        "look",
        "黛玉",
        "「上头怕雨，底下这鞋袜子是不怕雨的？」",
        "听雨",
        16,
        "",
        "原来还有一双棠木屐，脱在廊檐上了。",
      ),
      beat(
        "window",
        "夜深",
        "宝玉告辞，走出门，又折回来问她明早想吃什么。",
        "送到门边",
        14,
        "step",
      ),
      beat(
        "glass",
        "黛玉",
        "「跌了灯值钱，跌了人值钱？」",
        "接过灯",
        18,
        "jade",
        "她从书架上取下玻璃绣球灯。",
      ),
      beat(
        "farewell",
        "雨路",
        "灯影跟着脚步，一径远了。",
        "再等一等",
        17,
        "step",
      ),
      beat("gate", "院门", "竹径里，又响起了脚步声。", "开门", 11, "step"),
      beat(
        "parcel",
        "蘅芜苑来人",
        "「姑娘先吃着，完了再送来。」",
        "请她坐坐",
        15,
        "door",
        "宝钗打发人冒雨送来了燕窝和糖。",
      ),
      beat(
        "look",
        "黛玉",
        "「难为你。误了你发财，冒雨送来。」",
        "放下帘子",
        15,
        "silver",
        "听说她还赶着去凑夜局，黛玉笑着叫人拿钱给她买酒。",
      ),
      beat(
        "after",
        "四更将阑",
        "紫鹃放下帘子，黛玉还在想着宝钗。",
        "寻梦",
        18,
        "paper",
      ),
    ],
  },
  spring: {
    title: "竹窗听鹦",
    chapter: 35,
    steps: [
      beat(
        "sunGate",
        "竹径",
        "一地竹影，忽然扑棱棱一声。",
        "往廊下",
        10,
        "bird",
      ),
      beat(
        "sunCourt",
        "鹦哥",
        "「雪雁，快掀帘子，姑娘来了。」",
        "听它学舌",
        12,
        "bird",
        "鹦哥飞回架上，竟替她叫起门来。",
      ),
      beat(
        "day",
        "窗内",
        "它学着黛玉叹了一口气，接着，连她的诗也背出来了。",
        "教它一句",
        13,
        "paper",
        "黛玉和紫鹃都笑了起来。",
      ),
      beat(
        "parrot",
        "竹窗",
        "满屋阴阴翠润。黛玉又教了鹦哥几句。",
        "去听秋雨",
        15,
        "bird",
      ),
    ],
  },
  memory: {
    title: "一窗三景",
    chapter: 45,
    steps: [
      beat(
        "day",
        "葬花吟",
        "花谢花飞花满天，红消香断有谁怜？",
        "秋夜",
        0,
        "bird",
      ),
      beat(
        "desk",
        "秋窗风雨夕",
        "已觉秋窗秋不尽，那堪风雨助凄凉！",
        "更深",
        0,
        "paper",
      ),
      beat("after", "夜阑", "灯还亮着。", "回到春昼", 0),
    ],
  },
};
export const startAt = (hash) => {
  const match = /^#(rain|spring|memory)(?:-(\d+))?$/.exec(hash);
  if (!match) return;
  const mode = match[1],
    index = Number(match[2] || 1) - 1;
  if (books[mode].steps[index]) return { mode, index };
};
