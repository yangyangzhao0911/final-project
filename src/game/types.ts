/** The four spirit companions a player can choose at founding (art: pets/*-evolution, companions/*). */
export type CompanionId = "turtle" | "fox" | "horse" | "rabbit";

export type Category = "diet" | "exercise" | "outdoor" | "sleep" | "water" | "study";
export type Resource = "stone" | "qi" | "wen";
export type BuildingType = "hall" | "mine" | "array";
export type Goals = Record<Category, number>;

export interface Balances {
  stone: number;
  qi: number;
  wen: number;
}

export interface BuildingState {
  level: number;
  /** Unclaimed reward in centi-units (1 resource = 100). Only mine/array receive rewards. */
  pendingScaled: number;
}

export interface DayRecord {
  /** Cumulative amount for the day (minutes, mL, hours, or 1 for diet). */
  value: number;
  /** Base (pre-bonus) resources already credited today — the anti-farming high-water mark. */
  creditedBase: number;
  updatedAt: number;
}

export interface PlacedDecoration {
  id: string;
  itemId: string;
  /** 1–6, or null when the item is in the inventory. */
  slot: number | null;
}

export interface DailyScore {
  wellness: number;
  study: number;
}

export interface RecordResult {
  category: Category;
  value: number;
  /** Base increment (pre-bonus). */
  baseIncrement: number;
  /** Actual resource gained, in centi-units. */
  gainedScaled: number;
  resource: Resource;
  destination: "mine" | "array" | "wallet";
}

export interface LeaderboardRow {
  userId: string;
  username: string;
  isMe: boolean;
  hallLevel: number;
  realm: string;
  /** Book of Fate seal shown as a title (cosmetic), or null. */
  title: string | null;
  wellness: number;
  study: number;
  sect: number;
}

export interface PublicSect {
  username: string;
  sectName: string;
  companion: CompanionId;
  companionName: string;
  realm: string;
  buildings: Record<BuildingType, number>;
  decorations: { itemId: string; slot: number }[];
  blessingsReceivedToday: number;
  title: string | null;
  /** Wardrobe items the friend's companion is wearing. */
  worn: string[];
  /** The visitor already sent this sect a paper crane (blessing) today. */
  blessedByMeToday: boolean;
}

export interface AchievementView {
  id: string;
  /** Progress toward the target (capped). */
  progress: number;
  target: number;
  /** Local date the seal was earned, or null while still open. */
  earnedOn: string | null;
}

export interface FriendRequestView {
  id: string;
  otherUserId: string;
  otherUsername: string;
  direction: "incoming" | "outgoing";
  status: "pending" | "accepted" | "rejected";
}

export interface FriendView {
  userId: string;
  username: string;
  hallLevel: number;
  blessedToday: boolean;
}

/** First-run progress. Accounts created before V3 count as founded and finished. */
export interface Onboarding {
  founded: boolean;
  /** 0 = not started … TUTORIAL_DONE = finished (see rules.ts). */
  tutorialStep: number;
  giftClaimed: boolean;
}

export interface GameState {
  user: { id: string; username: string; timezone: string; createdAt: number };
  sectName: string;
  companion: CompanionId;
  /** The name the player gave their companion. */
  companionName: string;
  onboarding: Onboarding;
  /** First open of a new local day (after the tutorial): show the Dawn Bell. */
  dawnBellDue: boolean;
  yesterdayScore: DailyScore;
  blessingsYesterday: number;
  /** Days since the last day with any log; null if the player never logged. */
  daysSinceLastLog: number | null;
  today: string;
  balances: Balances;
  buildings: Record<BuildingType, BuildingState>;
  goalsToday: Goals;
  /** Goals saved today that take effect tomorrow. */
  goalsNext: Goals | null;
  records: Partial<Record<Category, DayRecord>>;
  decorations: PlacedDecoration[];
  todayScore: DailyScore;
  weekScores: { date: string; score: DailyScore }[];
  lifetimePoints: number;
  realm: string;
  blessingsToday: number;
  demoDayOffset: number;
  /** A running Seclusion Timer session (F1), or null. `startedAt` is backend time (ms). */
  seclusion: { startedAt: number; minutes: number } | null;
  /** Backend clock when this state was read, so the client can count down without clock skew. */
  serverNow: number;
  /** Full Seclusion sessions finished, ever. */
  seclusionDone: number;
  /** Book of Fate (F2): all 16 seals with progress. */
  achievements: AchievementView[];
  /** The seal the player shows as a title, or null. */
  title: string | null;
  /** Sect Missions (F3): this week's three missions. */
  missions: MissionsView;
  /** Companion growth (F4): wardrobe items owned and worn. */
  wardrobe: { owned: string[]; worn: string[] };
  /** How many times the companion has been petted (just for fun). */
  affection: number;
  /** Cheat mode moved the realm away from real progress (lifetime points include an offset). */
  realmCheated: boolean;
  /** Days with at least one habit logged, ever. */
  daysLogged: number;
}

export interface MissionView {
  id: string;
  progress: number;
  target: number;
  claimed: boolean;
}

export interface MissionsView {
  /** Monday of this week in the player's timezone. */
  weekStart: string;
  /** Scholar's Heart already earned from missions this week. */
  earnedWen: number;
  items: MissionView[];
}

export interface SeclusionResult {
  /** Minutes logged as study (0 if the session was too short). */
  minutes: number;
  /** The full planned time passed. */
  complete: boolean;
  record: RecordResult | null;
}
