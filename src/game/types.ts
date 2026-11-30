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
  wellness: number;
  study: number;
  sect: number;
}

export interface PublicSect {
  username: string;
  realm: string;
  buildings: Record<BuildingType, number>;
  decorations: { itemId: string; slot: number }[];
  blessingsReceivedToday: number;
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

export interface GameState {
  user: { id: string; username: string; timezone: string; createdAt: number };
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
}
