import type { ErrorCode } from "./api/backend";
import type { BuildingType, Category, CompanionId, Resource } from "./game/types";
import type { PetMood } from "./game/rules";

/** Every label is an English/Chinese pair; the UI shows English first with Chinese in parentheses (see components/L.tsx). */
export type Bi = { zh: string; en: string };

export const APP_NAME: Bi = { zh: "万道仙宗", en: "Immortal Life" };
export const APP_TAGLINE: Bi = { zh: "现实修仙录", en: "Cultivate your real life" };

export const RESOURCE: Record<Resource, Bi> = {
  stone: { zh: "灵石", en: "Spirit Stone" },
  qi: { zh: "灵气", en: "Qi" },
  wen: { zh: "文心", en: "Scholar's Heart" },
};

export const BUILDING: Record<BuildingType | "pet" | "garden", Bi & { desc: Bi }> = {
  hall: {
    zh: "宗门大殿",
    en: "Sect Hall",
    desc: { zh: "决定宗门发展阶段；其他建筑最多比大殿高一级。", en: "Sets your sect's stage. Other buildings can be at most one level above it." },
  },
  mine: {
    zh: "灵石矿",
    en: "Spirit Stone Mine",
    desc: { zh: "收集运动与饮水带来的灵石。升级提高今后的灵石奖励。", en: "Collects stones from exercise and water. Upgrades boost future stone rewards." },
  },
  array: {
    zh: "聚灵阵",
    en: "Qi Gathering Array",
    desc: { zh: "收集饮食、睡眠与户外带来的灵气。升级提高今后的灵气奖励。", en: "Collects qi from meals, sleep and time outdoors. Upgrades boost future qi rewards." },
  },
  pet: { zh: "灵宠小屋", en: "Spirit Pet Lodge", desc: { zh: "小灵狐的家。", en: "Home of your little spirit fox." } },
  garden: { zh: "灵植园", en: "Spirit Garden", desc: { zh: "用文心购买花木，装点宗门。", en: "Spend Scholar's Heart on trees and flowers." } },
};

export const CATEGORY: Record<Category, Bi & { hint: Bi; icon: string }> = {
  diet: { zh: "饮食", en: "Meals", icon: "🍚", hint: { zh: "记录今天好好吃饭了", en: "Note that you ate today" } },
  exercise: { zh: "运动", en: "Exercise", icon: "🏃", hint: { zh: "任何让身体动起来的活动", en: "Anything that gets you moving" } },
  outdoor: { zh: "户外", en: "Outdoors", icon: "🌤️", hint: { zh: "白天在户外、晒晒自然光（注意防晒）", en: "Daylight time outside (mind the sun)" } },
  sleep: { zh: "睡眠", en: "Sleep", icon: "🌙", hint: { zh: "昨晚睡了多久", en: "How long you slept last night" } },
  water: { zh: "饮水", en: "Water", icon: "💧", hint: { zh: "今天喝了多少水", en: "How much water you drank today" } },
  study: { zh: "学习/阅读", en: "Study / Reading", icon: "📖", hint: { zh: "学习与阅读合并计算", en: "Study and reading count together" } },
};

export const UNIT: Record<string, Bi> = {
  min: { zh: "分钟", en: "min" },
  mL: { zh: "毫升", en: "mL" },
  h: { zh: "小时", en: "h" },
  "": { zh: "", en: "" },
};

export const DECORATION: Record<string, Bi> = {
  bamboo: { zh: "青竹", en: "Green Bamboo" },
  peach: { zh: "桃花树", en: "Peach Blossom Tree" },
  peony: { zh: "牡丹花圃", en: "Peony Bed" },
  spring: { zh: "灵泉小池", en: "Spirit Spring Pond" },
};

export const REALM: Record<string, Bi> = {
  qi_refining: { zh: "练气期", en: "Qi Refining" },
  foundation: { zh: "筑基期", en: "Foundation" },
  golden_core: { zh: "金丹期", en: "Golden Core" },
  nascent_soul: { zh: "元婴期", en: "Nascent Soul" },
  spirit_severing: { zh: "化神期", en: "Spirit Severing" },
};

export const PET_LINES: Record<PetMood, Bi[]> = {
  welcome: [
    { zh: "道友早安！今天想从哪一项修行开始？", en: "Good day, fellow cultivator! Where shall we begin today?" },
    { zh: "新的一天，灵气正盛。随时记录都可以哦。", en: "A new day, the qi is fresh. Log whenever you're ready." },
  ],
  reminder: [
    { zh: "今天已经有进展啦！还有几项可以慢慢来。", en: "You've already made progress! The rest can come at your own pace." },
    { zh: "不急不急，想到了就来记一笔。", en: "No rush — jot it down whenever you remember." },
  ],
  celebrate: [
    { zh: "好耶！灵气在聚灵阵里闪闪发光～", en: "Yay! The array is sparkling with fresh qi~" },
    { zh: "修为又精进了一步，我为你骄傲！", en: "Another step forward. I'm so proud of you!" },
  ],
  rest: [
    { zh: "今日修行圆满，好好休息吧。", en: "Today's practice is complete. Time to rest well." },
    { zh: "功课都做完了，一起看看月亮吧。", en: "All done for today. Let's watch the moon together." },
  ],
};

/** Daily proverb from the fox (an extra idea): rotates by date. */
export const PROVERBS: Bi[] = [
  { zh: "千里之行，始于足下。", en: "A journey of a thousand li begins beneath one's feet." },
  { zh: "学而时习之，不亦说乎？", en: "To learn and practise it in time — is that not a joy?" },
  { zh: "水滴石穿，非一日之功。", en: "Dripping water wears through stone, but not in a day." },
  { zh: "饮水思源。", en: "When you drink water, remember its source." },
  { zh: "日出而作，日入而息。", en: "Work at sunrise, rest at sunset." },
  { zh: "不积跬步，无以至千里。", en: "Without small steps, there is no thousand-li journey." },
  { zh: "读书破万卷，下笔如有神。", en: "Read ten thousand books and your brush will flow." },
  { zh: "流水不腐，户枢不蠹。", en: "Running water never stales; a used hinge never rusts." },
  { zh: "宁静致远。", en: "Tranquility carries you far." },
  { zh: "知足者常乐。", en: "Contentment brings lasting joy." },
  { zh: "温故而知新。", en: "Review the old to understand the new." },
  { zh: "一张一弛，文武之道。", en: "Tension and rest in turn — the way of balance." },
];

// ---------------------------------------------------------------- first run (V3)

export const BEGIN: Bi = { en: "Begin", zh: "启程" };

/** Prologue panels: art key + one line each. */
export const PROLOGUE: { art: string; line: Bi }[] = [
  {
    art: "prologue/1-ruins",
    line: { en: "High above the sea of clouds stands an old sect. Its halls have long been quiet.", zh: "云海之上，有一座沉睡已久的仙宗。" },
  },
  {
    art: "prologue/2-fox-finds-you",
    line: { en: "A little spirit companion finds you. “Every day you care for yourself, the sect wakes a little more.”", zh: "一只小灵宠找到了你：“你每照顾好自己一天，仙宗就苏醒一分。”" },
  },
  {
    art: "prologue/3-sect-awakens",
    line: { en: "A single lantern begins to glow. Your journey starts here.", zh: "一盏灯笼亮了起来。你的修行之路，由此开始。" },
  },
];

export const SECT_NAME_SUGGESTIONS: Bi[] = [
  { en: "Azure Cloud Sect", zh: "青云宗" },
  { en: "Peach Spring Sect", zh: "桃源宗" },
  { en: "Moonlit Pine Sect", zh: "月松宗" },
  { en: "Jade Lotus Sect", zh: "玉莲宗" },
];

/** The four spirit companions (art by Codex: pets/*-evolution, cut into companions/<id>-1..5). */
export const COMPANION: Record<CompanionId, Bi & { emoji: string; blurb: Bi; names: Bi[] }> = {
  turtle: {
    en: "Sea Guardian Turtle",
    zh: "镇海玄龟",
    emoji: "🐢",
    blurb: { en: "Calm and steady. Its jade shell grows sea curls and mountain peaks.", zh: "沉稳可靠，玉色龟壳会渐渐长出浪花与山峰。" },
    names: [
      { en: "Pebble", zh: "小石" },
      { en: "Jade", zh: "翡翠" },
      { en: "Bao", zh: "阿宝" },
    ],
  },
  fox: {
    en: "Autumn Lantern Fox",
    zh: "秋灯灵狐",
    emoji: "🦊",
    blurb: { en: "Warm and playful. It grows a new ginkgo tail with every realm, up to five.", zh: "温暖活泼，每提升一个境界就多一条银杏尾巴，最多五条。" },
    names: [
      { en: "Mochi", zh: "麻薯" },
      { en: "Tangyuan", zh: "汤圆" },
      { en: "Ember", zh: "小焰" },
    ],
  },
  horse: {
    en: "Cloud-Striding Horse",
    zh: "踏云天骏",
    emoji: "🐴",
    blurb: { en: "Bold and lively. Its fiery mane grows until it gallops on clouds.", zh: "勇敢活泼，火红鬃毛越长越盛，终能踏云而行。" },
    names: [
      { en: "Comet", zh: "流星" },
      { en: "Chestnut", zh: "栗子" },
      { en: "Breeze", zh: "清风" },
    ],
  },
  rabbit: {
    en: "Moon Palace Rabbit",
    zh: "广寒玉兔",
    emoji: "🐰",
    blurb: { en: "Gentle and dreamy. Osmanthus and moonlight gather around it as it grows.", zh: "温柔恬静，成长中会被桂花与月光环绕。" },
    names: [
      { en: "Moonbeam", zh: "月光" },
      { en: "Osmanthus", zh: "桂花" },
      { en: "Snowball", zh: "雪团" },
    ],
  },
};
export const COMPANION_LABEL: Bi = { en: "Companion", zh: "灵宠" };

/** Tutorial lines; {fox} and {sect} are replaced with the player's names. */
export const TUTORIAL: Record<number, Bi> = {
  1: { en: "Welcome to {sect}! Tap the Training Grounds in the middle to begin your practice.", zh: "欢迎来到{sect}！点击中央的修炼场开始修行。" },
  2: { en: "Log any habit — try +250 mL at the Water card. Rewards fly to your buildings.", zh: "记录任意一项——试试饮水 +250 毫升。奖励会飞进你的建筑。" },
  3: { en: "Rewards are waiting in your building. Return to the sect and tap it to collect!", zh: "奖励已在建筑中等候。回到宗门，点击建筑领取！" },
  4: { en: "Now make it stronger: tap Upgrade. Upgrades boost all future rewards.", zh: "现在升级它吧：点击“升级”。升级会提高之后的奖励。" },
  5: { en: "Well done! Here's a welcome gift of 30 Scholar's Heart. Study earns more — let's plant something.", zh: "做得好！送你 30 文心作为见面礼。学习还能赚更多——去种点花木吧。" },
};
export const TUTORIAL_CLAIM_HERE: Bi = { en: "Here they are! Tap Claim to collect your rewards.", zh: "奖励就在这里！点击“领取”收下吧。" };
export const TUTORIAL_STUDY_TIP: Bi = {
  en: "Study fills your wallet directly. Try Water or Exercise to fill the Mine.",
  zh: "学习的奖励直接进入背包。试试饮水或运动来充实灵石矿。",
};

export const DAWN_BELL: Bi = { en: "Dawn Bell", zh: "晨钟" };
export const ENTER_SECT: Bi = { en: "Enter the Sect", zh: "入宗" };
export const WELCOME_BACK: Bi = { en: "Welcome back! The sect kept your place warm.", zh: "欢迎回来！宗门一直为你留着位置。" };

export const ERRORS: Record<ErrorCode, Bi> = {
  not_signed_in: { zh: "请先登录", en: "Please sign in first" },
  username_invalid: { zh: "道号需 3–20 个字（字母、数字、汉字或下划线）", en: "Username must be 3–20 letters, digits, CJK or _" },
  username_taken: { zh: "此道号已被使用", en: "That username is taken" },
  name_invalid: { zh: "名字需 1–24 个字", en: "Names need 1–24 characters" },
  password_short: { zh: "密码至少 6 位", en: "Password must be at least 6 characters" },
  bad_credentials: { zh: "道号或密码不正确", en: "Wrong username or password" },
  invalid_input: { zh: "输入无效", en: "Invalid input" },
  insufficient: { zh: "资源不足", en: "Not enough resources" },
  max_level: { zh: "已达最高等级", en: "Already at max level" },
  hall_cap: { zh: "需先升级宗门大殿", en: "Upgrade the Sect Hall first" },
  not_upgradable: { zh: "此建筑不可升级", en: "This building can't be upgraded" },
  slot_taken: { zh: "该位置已有布置", en: "That spot is already taken" },
  slot_invalid: { zh: "位置无效", en: "Invalid spot" },
  not_found: { zh: "未找到", en: "Not found" },
  self_request: { zh: "不能添加自己为仙友", en: "You can't befriend yourself" },
  already_friends: { zh: "已经是仙友了", en: "Already friends" },
  already_requested: { zh: "已发送过申请", en: "Request already sent" },
  incoming_exists: { zh: "对方已向你发出申请，请在申请列表中接受", en: "They already sent you a request — accept it below" },
  not_friends: { zh: "仅仙友可见", en: "Visible to friends only" },
  already_blessed: { zh: "今天已经送过祝福了", en: "Already blessed today" },
  seclusion_active: { zh: "已经在闭关中了", en: "A seclusion session is already running" },
  mission_not_ready: { zh: "任务还没有完成", en: "That mission isn't finished yet" },
  mission_claimed: { zh: "本周已领取过这个任务", en: "Already collected this week" },
  already_owned: { zh: "已经拥有了", en: "You already have this" },
  backup_invalid: { zh: "这个备份无法使用", en: "This backup can't be used" },
  unknown: { zh: "出错了，请重试", en: "Something went wrong, please retry" },
};

export function errorText(e: unknown): Bi {
  const code = (e as { code?: ErrorCode })?.code;
  return (code && ERRORS[code]) || ERRORS.unknown;
}

/** Label order for the whole app (see components/L.tsx). A future setting may flip it. */
export const LABEL_ORDER = "en-first" as const;

/** "a Rising Sect" / "an Immortal Sect". */
export const withA = (s: string) => (/^[aeiou]/i.test(s) ? "an " : "a ") + s;
/** "the Treasure Pavilion" but just "Lotus Lake" (a lake's name takes no article). */
export const withThe = (s: string) => (/ Lake$/.test(s) ? s : "the " + s);

/** Plain-text label: "English (中文)". Use <L> in JSX for styled output. */
export function label(b: Bi): string {
  return b.zh ? `${b.en} (${b.zh})` : b.en;
}

/** @deprecated use label() */
export const bi = label;

// ---------------------------------------------------------------- places & HUD (V5)

export const RETURN_TO_SECT: Bi = { en: "Return to Sect", zh: "回宗门" };
export const QUICK_LOG: Bi = { en: "Quick Log", zh: "速记符" };
export const PLACES_LABEL: Bi = { en: "Places", zh: "地点" };
export const VIEW_SCENE: Bi = { en: "View scene", zh: "观景" };
export const BACK_TO_PANEL: Bi = { en: "Back", zh: "返回" };
export const OPEN_TRAINING: Bi = { en: "All six habits at the Training Grounds", zh: "去修炼场查看全部六项" };

/** Sect rank by Sect Hall level 1–4 (proposal-v2 §3.3), shown in the hall and to friends. */
export const SECT_RANKS: Bi[] = [
  { en: "Humble Hermitage", zh: "草庐" },
  { en: "Rising Sect", zh: "新兴之宗" },
  { en: "Renowned Sect", zh: "名门" },
  { en: "Immortal Sect", zh: "仙门" },
];

/** A gentle tip on each habit's own place page. Never pushes past the goal. */
export const HABIT_TIPS: Record<Category, Bi> = {
  diet: {
    en: "Meals are never scored by amount or type. Eating at all today is what counts.",
    zh: "饮食从不按分量或种类打分，今天好好吃了饭就算。",
  },
  exercise: {
    en: "Short bursts add up: three 10-minute walks are as good as one 30-minute one here.",
    zh: "零碎的运动也算：三次 10 分钟散步和一次 30 分钟一样。",
  },
  outdoor: {
    en: "Morning light is lovely. Mind the sun at midday, and wear a hat if it's strong.",
    zh: "清晨的阳光最舒服。正午注意防晒，阳光强时戴顶帽子。",
  },
  sleep: {
    en: "Log last night's sleep once each morning. Going past your goal earns nothing extra.",
    zh: "每天早上记录一次昨晚的睡眠。超过目标不会额外加分。",
  },
  water: {
    en: "Keep a cup where you work. Sips through the day beat drinking it all at once.",
    zh: "在手边放一杯水，全天慢慢喝，比一次喝很多更好。",
  },
  study: {
    en: "Reading for fun counts too. Study pays Scholar's Heart straight into your wallet.",
    zh: "闲书也算。学习的文心直接进入背包。",
  },
};

export const LOCKED_PLACE = (level: number): Bi => ({
  en: `Clouds hide this place. They part when your Sect Hall reaches Lv.${level}.`,
  zh: `云雾缭绕。宗门大殿升至 ${level} 级时云开雾散。`,
});

// ---------------------------------------------------------------- game feel (V6)

export const REVEAL_TITLE: Bi = { en: "Construction complete!", zh: "营造完成！" };
export const CONTINUE: Bi = { en: "Continue", zh: "继续" };
export const SOUND_LABEL: Bi = { en: "Sound & vibration", zh: "声音与振动" };
export const SOUND_HINT: Bi = {
  en: "Soft plucks, chimes and a bell, made in your browser. Off by default; saved on this device only.",
  zh: "由浏览器合成的琴音、风铃与钟声。默认关闭，只保存在本设备。",
};
export const ALL_DONE: Bi = { en: "Today complete", zh: "圆满" };

export const revealBonus = (pct: number): Bi => ({ en: `+${pct}% on future rewards`, zh: `之后的奖励 +${pct}%` });
export const revealRank = (rank: Bi): Bi => ({ en: `New sect rank: ${rank.en}`, zh: `宗门新名号：${rank.zh}` });
export const revealCap = (level: number): Bi => ({ en: `The Mine and Array can now reach Lv.${level}.`, zh: `灵石矿与聚灵阵最高可到 ${level} 级。` });
export const revealUnlock = (place: Bi): Bi => ({ en: `The clouds part over ${withThe(place.en)}!`, zh: `${place.zh}上空云开雾散！` });

// ---------------------------------------------------------------- Seclusion Timer (F1)

export const SECLUSION = {
  title: { en: "Seclusion Timer", zh: "闭关修炼" } as Bi,
  intro: {
    en: "Pick a length, put your phone face down and study. When the candle burns down, the minutes are logged as study — the same rewards as logging by hand.",
    zh: "选好时长，放下手机专心学习。烛火燃尽时，时长会记为学习，奖励与手动记录相同。",
  } as Bi,
  begin: { en: "Begin seclusion", zh: "开始闭关" } as Bi,
  enter: { en: "Return to the candle", zh: "回到烛前" } as Bi,
  hide: { en: "Hide", zh: "收起" } as Bi,
  leave: { en: "Leave early", zh: "提前出关" } as Bi,
  keep: { en: "Keep going", zh: "继续闭关" } as Bi,
  dontLog: { en: "Don't log", zh: "不记录" } as Bi,
  leaveNow: { en: "Leave now", zh: "现在出关" } as Bi,
  quiet: { en: "Studying quietly…", zh: "静心修学中……" } as Bi,
  chip: { en: "Seclusion", zh: "闭关" } as Bi,
  tooShort: { en: "Leave now? Less than 5 minutes isn't logged.", zh: "现在出关？不足 5 分钟不会记录。" } as Bi,
  done: { en: "Seclusion complete!", zh: "闭关圆满！" } as Bi,
  back: { en: "Come out of seclusion", zh: "出关" } as Bi,
};
export const seclusionAsk = (min: number): Bi => ({ en: `Log the ${min} minutes you studied?`, zh: `记录已学习的 ${min} 分钟？` });
export const seclusionLog = (min: number): Bi => ({ en: `Log ${min} min`, zh: `记录 ${min} 分钟` });
export const seclusionLogged = (min: number): Bi => ({ en: `${min} minutes logged as study.`, zh: `已记录 ${min} 分钟学习。` });

// ---------------------------------------------------------------- Book of Fate (F2)

export const FATE = {
  title: { en: "Book of Fate", zh: "仙缘录" } as Bi,
  intro: {
    en: "Seals for the small things you keep doing. They count days and actions, never bigger amounts, and they're only for fun — show one as your title.",
    zh: "为你坚持的小事盖上的印。只计天数与次数，不比多少，纯属趣味——可以选一枚作为称号。",
  } as Bi,
  yourTitle: { en: "Your title", zh: "称号" } as Bi,
  noTitle: { en: "No title", zh: "不显示" } as Bi,
  titleHint: { en: "Friends see it on the Heaven Ranking Stele and when they visit.", zh: "仙友会在天榜碑和参观时看到。" } as Bi,
  sealsLabel: { en: "seals", zh: "枚印" } as Bi,
};
export const fateEarned = (date: string): Bi => ({ en: `Earned ${date}`, zh: `${date} 获得` });
export const newSeal = (name: Bi, open: boolean): Bi =>
  open
    ? { en: `New seal: ${name.en}! See it in the Book of Fate.`, zh: `新印：${name.zh}！去仙缘录看看。` }
    : { en: `New seal: ${name.en}! The Book of Fate opens with the Treasure Pavilion (Hall Lv.2).`, zh: `新印：${name.zh}！大殿 2 级开启珍宝阁后可在仙缘录查看。` };

// ---------------------------------------------------------------- Cheat mode + building level path

export const CHEAT = {
  button: { en: "Cheat", zh: "作弊" } as Bi,
  title: { en: "Cheat mode", zh: "作弊模式" } as Bi,
  intro: {
    en: "For demos and trying things out: change building levels and your companion's form instantly, for free. It changes your real save, and seals based on levels or realm (Builder, Immortal Sect, Golden Core) will count.",
    zh: "用于演示和体验：立即免费修改建筑等级和灵宠形态。会修改你的真实存档，按等级或境界计算的印（筑基、仙门、金丹）也会计入。",
  } as Bi,
  maxAll: { en: "Max out every building", zh: "全部升到满级" } as Bi,
  resetAll: { en: "Reset all to Lv.1", zh: "全部重置为 1 级" } as Bi,
  pick: { en: "Tap a level to set it. The Mine and Array stay at most one level above the Sect Hall.", zh: "点击等级即可设置。灵石矿与聚灵阵最多比大殿高一级。" } as Bi,
  buildings: { en: "Buildings", zh: "建筑" } as Bi,
  companion: { en: "Companion form", zh: "灵宠形态" } as Bi,
  companionHint: { en: "Tap a form to jump to its realm. Real practice keeps adding points on top.", zh: "点击形态即跳到对应境界。之后的真实修行仍会继续累积。" } as Bi,
  realProgress: { en: "Back to real progress", zh: "恢复真实进度" } as Bi,
};
export const LEVEL_PATH: Bi = { en: "Level Path", zh: "升级之路" };
export const levelsSet: Bi = { en: "Building levels changed", zh: "建筑等级已修改" };

// ---------------------------------------------------------------- Sect Missions (F3)

export const MISSIONS = {
  title: { en: "Sect Missions", zh: "宗门任务" } as Bi,
  intro: {
    en: "Three gentle missions each week. Finish one and collect +10 Scholar's Heart. Unfinished ones simply end on Sunday: no penalty, new ones on Monday.",
    zh: "每周三个轻松的任务，完成一个可领取 10 文心。没完成也没关系：周日结束，周一换新，不会受罚。",
  } as Bi,
  collect: { en: "Collect", zh: "领取" } as Bi,
  collected: { en: "Collected", zh: "已领取" } as Bi,
  movesToLake: { en: "The mission board moves to Lotus Lake when the clouds part there (Sect Hall Lv.3).", zh: "大殿 3 级时莲湖云开，任务榜会移到莲湖。" } as Bi,
};
export const missionWeek = (earned: number, cap: number): Bi => ({ en: `This week: ${earned}/${cap} Scholar's Heart`, zh: `本周：${earned}/${cap} 文心` });
export const missionDone = (name: Bi, where: Bi): Bi => ({ en: `Mission complete: ${name.en}! Collect +10 at ${withThe(where.en)}.`, zh: `任务完成：${name.zh}！去${where.zh}领取 10 文心。` });

// ---------------------------------------------------------------- Sect Chronicle (F6)

export const CHRONICLE = {
  title: { en: "Sect Chronicle", zh: "宗门志" } as Bi,
  intro: { en: "The story of your sect so far: milestones only, never your health numbers.", zh: "宗门至今的故事：只记里程碑，从不记录健康数据。" } as Bi,
  older: { en: "Show older", zh: "更早" } as Bi,
};

// ---------------------------------------------------------------- Companion growth (F4)

export const WARDROBE_NAMES: Record<string, Bi> = {
  scarf: { en: "Red Scarf", zh: "红围巾" },
  lantern: { en: "Paper Lantern", zh: "纸灯笼" },
  "straw-hat": { en: "Straw Hat", zh: "斗笠" },
};
export const GROWTH = {
  wardrobe: { en: "Wardrobe", zh: "衣橱" } as Bi,
  wardrobeIntro: { en: "Dress up your companion with Scholar's Heart. Just for looks; friends see it when they visit.", zh: "用文心为灵宠添置衣饰。只为好看，仙友参观时也能看到。" } as Bi,
  wear: { en: "Wear", zh: "穿戴" } as Bi,
  takeOff: { en: "Take off", zh: "取下" } as Bi,
  buy: { en: "Buy", zh: "购买" } as Bi,
  affection: { en: "Affection", zh: "亲密度" } as Bi,
  petHint: { en: "Tap your companion to pet it.", zh: "点一点灵宠，摸摸它。" } as Bi,
  rename: { en: "Rename", zh: "改名" } as Bi,
  save: { en: "Save", zh: "保存" } as Bi,
  cancel: { en: "Cancel", zh: "取消" } as Bi,
  evolved: { en: "A new form!", zh: "新的形态！" } as Bi,
};
export const evolvedLine = (name: string, stage: number, realm: Bi): Bi => ({
  en: `${name} grew into its ${["", "first", "second", "third", "fourth", "fifth"][stage]} form as you reached ${realm.en}.`,
  zh: `你修为达到${realm.zh}，${name}成长到了第${["", "一", "二", "三", "四", "五"][stage]}形态。`,
});
export const needMore = (n: number): Bi => ({ en: `Need ${n} more`, zh: `还差 ${n}` });

// ---------------------------------------------------------------- Backup & restore (F7)

export const BACKUP = {
  importButton: { en: "Import backup", zh: "导入备份" } as Bi,
  hint: {
    en: "Moving to another phone or computer? Export here, sign up there, then Import the file. Friends stay in the old browser.",
    zh: "换手机或电脑？在这里导出，到新设备注册后导入文件。仙友关系留在原来的浏览器。",
  } as Bi,
  previewTitle: { en: "Restore this sect?", zh: "恢复这个宗门？" } as Bi,
  warning: {
    en: "This replaces everything in this account (buildings, garden, companion, records, seals) with the backup. Your login and friends stay. It can't be undone, so Export first if you want to keep the current sect.",
    zh: "会用备份替换本账号的全部内容（建筑、花园、灵宠、记录、印）。登录信息和仙友保留。此操作无法撤销，如需保留当前宗门请先导出。",
  } as Bi,
  confirm: { en: "Replace with this backup", zh: "用备份替换" } as Bi,
  cancel: { en: "Cancel", zh: "取消" } as Bi,
};
export const restored = (sect: string): Bi => ({ en: `Restored ${sect} from the backup`, zh: `已从备份恢复${sect}` });

// ---------------------------------------------------------------- Friend visits (F8)

export const VISIT = {
  back: { en: "Back to the Pier", zh: "回仙舟渡" } as Bi,
  backShort: { en: "Pier", zh: "仙舟渡" } as Bi,
  sendCrane: { en: "Send a paper crane", zh: "送一只纸鹤" } as Bi,
  sent: { en: "Paper crane sent today", zh: "今日已送纸鹤" } as Bi,
  hint: { en: "A paper crane is today's blessing: it flies to their Companion Lodge. One a day.", zh: "纸鹤就是今天的祝福，会飞到对方的灵宠居。每天一只。" } as Bi,
  dragHint: { en: "Drag to look around their island.", zh: "拖动地图，参观对方的仙岛。" } as Bi,
};
export const visitWelcome = (companion: string, sect: string): Bi => ({ en: `${companion}: “Welcome to ${sect}!”`, zh: `${companion}：“欢迎来到${sect}！”` });
export const cranesToday = (n: number): Bi => ({ en: `🕊 ${n} paper crane${n === 1 ? "" : "s"} today`, zh: `🕊 今日收到 ${n} 只纸鹤` });
export const craneFlies = (name: string): Bi => ({ en: `Your paper crane flies to ${name}'s Companion Lodge`, zh: `你的纸鹤飞向${name}的灵宠居` });

// ---------------------------------------------------------------- Summit Pagoda

export const SUMMIT = {
  title: { en: "The View from the Summit", zh: "凌霄远眺" } as Bi,
  intro: { en: "Only an Immortal Sect reaches the summit. Drag to look over everything your practice has built.", zh: "唯有仙门方能登顶。拖动地图，俯瞰修行所建的一切。" } as Bi,
  journey: { en: "Your Sect's Journey", zh: "宗门历程" } as Bi,
  days: { en: "Days of practice", zh: "修行天数" } as Bi,
  points: { en: "Lifetime points", zh: "累计积分" } as Bi,
  form: { en: "Companion form", zh: "灵宠形态" } as Bi,
  seals: { en: "Seals in the Book of Fate", zh: "仙缘录之印" } as Bi,
  plants: { en: "Garden spots planted", zh: "已种花木位" } as Bi,
  seclusions: { en: "Seclusion sessions", zh: "闭关次数" } as Bi,
  rank: { en: "Sect rank", zh: "宗门名号" } as Bi,
  realm: { en: "Realm", zh: "境界" } as Bi,
  closing: { en: "Every building, plant and seal here grew from ordinary days of looking after yourself.", zh: "这里的每座建筑、每株花木、每枚印，都来自照顾好自己的平凡日子。" } as Bi,
};
