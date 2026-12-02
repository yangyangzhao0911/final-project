/**
 * The 24 solar terms (二十四节气). Start dates vary by ±1 day year to year;
 * these fixed approximations are fine for a flavour banner.
 */
export interface SolarTerm {
  month: number; // 1-12
  day: number;
  zh: string;
  en: string;
  tipZh: string;
  tipEn: string;
}

export const SOLAR_TERMS: SolarTerm[] = [
  { month: 1, day: 6, zh: "小寒", en: "Minor Cold", tipZh: "天寒，多喝温水。", tipEn: "Cold days — warm water helps." },
  { month: 1, day: 20, zh: "大寒", en: "Major Cold", tipZh: "最冷的时节，室内也能动一动。", tipEn: "The coldest stretch; indoor movement counts too." },
  { month: 2, day: 4, zh: "立春", en: "Start of Spring", tipZh: "万物始生，适合立个小目标。", tipEn: "Things begin to grow — a good time for a small goal." },
  { month: 2, day: 19, zh: "雨水", en: "Rain Water", tipZh: "春雨润物，读几页书吧。", tipEn: "Spring rain — read a few pages." },
  { month: 3, day: 6, zh: "惊蛰", en: "Awakening of Insects", tipZh: "春雷惊醒万物，出门走走。", tipEn: "Spring thunder wakes the world; take a walk." },
  { month: 3, day: 20, zh: "春分", en: "Spring Equinox", tipZh: "昼夜平分，作息也求平衡。", tipEn: "Day equals night — balance your rest too." },
  { month: 4, day: 5, zh: "清明", en: "Clear and Bright", tipZh: "天清气明，适合踏青。", tipEn: "Clear skies — perfect for a spring outing." },
  { month: 4, day: 20, zh: "谷雨", en: "Grain Rain", tipZh: "雨生百谷，好好吃饭。", tipEn: "Rain nourishes grain; eat well." },
  { month: 5, day: 5, zh: "立夏", en: "Start of Summer", tipZh: "入夏了，记得补水。", tipEn: "Summer begins; remember to hydrate." },
  { month: 5, day: 21, zh: "小满", en: "Grain Buds", tipZh: "小满未满，进步刚刚好。", tipEn: "Not yet full — steady progress is just right." },
  { month: 6, day: 5, zh: "芒种", en: "Grain in Ear", tipZh: "忙碌时节，也别忘了休息。", tipEn: "A busy season; don't forget to rest." },
  { month: 6, day: 21, zh: "夏至", en: "Summer Solstice", tipZh: "白昼最长，避开正午烈日。", tipEn: "Longest day — avoid the midday sun." },
  { month: 7, day: 7, zh: "小暑", en: "Minor Heat", tipZh: "天渐热，清晨或傍晚运动更舒服。", tipEn: "Heat builds; exercise early or late." },
  { month: 7, day: 22, zh: "大暑", en: "Major Heat", tipZh: "最热的时候，量力而行。", tipEn: "Peak heat — go easy on yourself." },
  { month: 8, day: 7, zh: "立秋", en: "Start of Autumn", tipZh: "秋意初来，读书正好。", tipEn: "Autumn arrives — a fine time to read." },
  { month: 8, day: 23, zh: "处暑", en: "End of Heat", tipZh: "暑气渐消，早睡早起。", tipEn: "The heat fades; early to bed, early to rise." },
  { month: 9, day: 7, zh: "白露", en: "White Dew", tipZh: "露凝而白，早晚添衣。", tipEn: "Dew turns white; layer up mornings and evenings." },
  { month: 9, day: 23, zh: "秋分", en: "Autumn Equinox", tipZh: "昼夜再次平分，回顾一下本季吧。", tipEn: "Day equals night again — review your season." },
  { month: 10, day: 8, zh: "寒露", en: "Cold Dew", tipZh: "秋高气爽，适合户外。", tipEn: "Crisp autumn air — great for outdoors." },
  { month: 10, day: 23, zh: "霜降", en: "Frost's Descent", tipZh: "初霜将至，注意保暖。", tipEn: "First frost nears; keep warm." },
  { month: 11, day: 7, zh: "立冬", en: "Start of Winter", tipZh: "冬藏之始，规律作息。", tipEn: "Winter begins — keep a steady routine." },
  { month: 11, day: 22, zh: "小雪", en: "Minor Snow", tipZh: "小雪时节，静心读书。", tipEn: "Light snow — settle in with a book." },
  { month: 12, day: 7, zh: "大雪", en: "Major Snow", tipZh: "瑞雪兆丰年，室内也要动起来。", tipEn: "Heavy snow; keep moving indoors." },
  { month: 12, day: 21, zh: "冬至", en: "Winter Solstice", tipZh: "冬至一阳生，吃顿暖和的。", tipEn: "Light returns after the solstice — have a warm meal." },
];

/** The term in effect on a YYYY-MM-DD date. */
export function solarTermFor(date: string): SolarTerm {
  const [, m, d] = date.split("-").map(Number);
  const key = m * 100 + d;
  let current = SOLAR_TERMS[SOLAR_TERMS.length - 1]; // 冬至 carries over into early January
  for (const t of SOLAR_TERMS) if (t.month * 100 + t.day <= key) current = t;
  return current;
}

export type Season = "spring" | "summer" | "autumn" | "winter";

/** Season by the four "start of" terms: 立春 Feb 4, 立夏 May 5, 立秋 Aug 7, 立冬 Nov 7. */
export function seasonFor(date: string): Season {
  const [, m, d] = date.split("-").map(Number);
  const key = m * 100 + d;
  if (key >= 1107 || key < 204) return "winter";
  if (key < 505) return "spring";
  if (key < 807) return "summer";
  return "autumn";
}
