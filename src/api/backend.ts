import type { BuildingType, Category, CompanionId, FriendRequestView, FriendView, GameState, Goals, LeaderboardRow, PlacedDecoration, PublicSect, RecordResult, SeclusionResult } from "../game/types";

import type { ChronicleEvent } from "../game/chronicle";
import type { BackupSummary } from "../game/backup";

export type ErrorCode =
  | "not_signed_in"
  | "username_invalid"
  | "name_invalid"
  | "username_taken"
  | "password_short"
  | "bad_credentials"
  | "invalid_input"
  | "insufficient"
  | "max_level"
  | "hall_cap"
  | "not_upgradable"
  | "slot_taken"
  | "slot_invalid"
  | "not_found"
  | "self_request"
  | "already_friends"
  | "already_requested"
  | "incoming_exists"
  | "not_friends"
  | "already_blessed"
  | "seclusion_active"
  | "mission_not_ready"
  | "mission_claimed"
  | "already_owned"
  | "backup_invalid"
  | "unknown";

export class GameError extends Error {
  constructor(public code: ErrorCode, message?: string) {
    super(message ?? code);
    this.name = "GameError";
  }
}

export interface SaveRecordInput {
  requestId: string;
  category: Category;
  /** "add" for cumulative quick buttons, "set" for sleep hours / diet. */
  mode: "add" | "set";
  amount: number;
}

export interface UserSearchResult {
  userId: string;
  username: string;
  relation: "none" | "friend" | "outgoing" | "incoming";
}

/**
 * Every method mirrors one server-side operation from the handoff doc (§6).
 * The UI only talks to this interface; balances, levels and scores are never
 * written by the client directly.
 */
export interface Backend {
  readonly kind: "local" | "supabase";
  currentUserId(): string | null;
  signUp(username: string, password: string, timezone: string): Promise<void>;
  signIn(username: string, password: string): Promise<void>;
  signOut(): Promise<void>;

  getState(): Promise<GameState>;
  saveDailyRecord(input: SaveRecordInput): Promise<RecordResult>;
  claimBuildingRewards(requestId: string, building: "mine" | "array"): Promise<{ claimed: number }>;
  upgradeBuilding(requestId: string, building: BuildingType): Promise<{ level: number }>;
  setGoals(goals: Goals): Promise<{ effectiveDate: string }>;

  buyDecoration(requestId: string, itemId: string): Promise<PlacedDecoration>;
  placeDecoration(decorationId: string, slot: number | null): Promise<void>;

  searchUsers(query: string): Promise<UserSearchResult[]>;
  sendFriendRequest(userId: string): Promise<void>;
  respondFriendRequest(requestId: string, accept: boolean): Promise<void>;
  listFriends(): Promise<{ friends: FriendView[]; requests: FriendRequestView[] }>;
  getFriendLeaderboard(): Promise<{ weekStart: string; rows: LeaderboardRow[] }>;
  getPublicSect(userId: string): Promise<PublicSect>;
  sendBlessing(userId: string): Promise<void>;

  exportMyData(): Promise<unknown>;
  /** Replace this account's sect with a backup file's (F7). Keeps the login; friends are not imported. */
  importBackup(requestId: string, data: unknown): Promise<BackupSummary>;
  deleteAccount(password: string): Promise<void>;

  // ---- Seclusion Timer (F1) ----
  /** Begin a 15/25/50-minute session. One at a time. */
  startSeclusion(minutes: number): Promise<{ startedAt: number; minutes: number }>;
  /** End the running session and log its minutes as study (whole minutes, ≥ SECLUSION_MIN_LOG, never more than planned). */
  finishSeclusion(requestId: string): Promise<SeclusionResult>;
  /** End the running session without logging anything. */
  cancelSeclusion(): Promise<void>;

  // ---- Book of Fate (F2) ----
  /** Show an earned seal as your title (friends see it), or null for none. */
  setTitle(achievementId: string | null): Promise<void>;

  // ---- Sect Missions (F3) ----
  /** Collect a finished mission's reward (+MISSION_REWARD_WEN, at most MISSION_WEEK_CAP_WEN a week). */
  claimMission(requestId: string, missionId: string): Promise<{ wen: number }>;

  // ---- Sect Chronicle (F6) ----
  /** The sect's milestones, oldest first (read-only; no raw health numbers). */
  getChronicle(): Promise<ChronicleEvent[]>;

  // ---- Companion growth (F4) ----
  /** Buy a wardrobe item (once) with Scholar's Heart; it is worn straight away. */
  buyWardrobe(requestId: string, itemId: string): Promise<void>;
  /** Put an owned item on or take it off. */
  setWorn(itemId: string, wear: boolean): Promise<void>;
  /** Pet the companion: +1 affection (a counter just for fun). */
  petCompanion(): Promise<{ affection: number }>;
  /** Give the companion a new name (1–24 characters). */
  renameCompanion(name: string): Promise<void>;

  // ---- first run (V3) ----
  /** Name the sect and fox and set first goals (effective today). Only while not yet founded. */
  completeFounding(input: { sectName: string; companion: CompanionId; companionName: string; goals: Goals }): Promise<void>;
  /** Move the tutorial forward (never backward). */
  advanceTutorial(step: number): Promise<void>;
  /** One-time Scholar's Heart gift; also finishes the tutorial. */
  claimWelcomeGift(requestId: string): Promise<{ wen: number }>;
  /** Mark today's Dawn Bell as seen. */
  ringDawnBell(): Promise<void>;

  /** Called when data changes in another tab. */
  subscribe(cb: () => void): () => void;

  /** Local-mode helpers for demos and grading. */
  demo?: {
    advanceDays(days: number): Promise<void>;
    createDemoFriend(): Promise<string>;
    /** Cheat mode: set building levels directly (no cost). Must satisfy validLevels(). */
    setBuildingLevels(levels: Record<BuildingType, number>): Promise<void>;
    /** Cheat mode: jump to a companion form 1–5 (sets the realm by shifting lifetime points), or null for real progress. */
    setCompanionForm(form: number | null): Promise<void>;
  };
}

export function newRequestId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}
