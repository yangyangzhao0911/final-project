/**
 * Local-first backend: a single JSON "database" in localStorage holding all
 * accounts on this browser. It plays the role of the Supabase RPCs: every
 * mutation is one read-modify-write, serialized across tabs with the Web
 * Locks API, and replays of the same requestId return the stored result.
 *
 * Not secure — anyone with devtools can edit localStorage. It exists so the
 * whole game runs with zero setup; supabase/migrations holds the real server.
 */
import { GameError, type Backend, type SaveRecordInput, type UserSearchResult } from "./backend";
import {
  CATEGORIES,
  CATEGORY_RULES,
  DECORATION_CATALOG,
  DEFAULT_GOALS,
  SCALE,
  SLOT_COUNT,
  START_BALANCES,
  DEFAULT_COMPANION,
  isCompanion,
  TUTORIAL_DONE,
  WELCOME_GIFT_WEN,
  cleanName,
  baseReward,
  bonusPct,
  clampGoal,
  dailyScore,
  realmFor,
  rewardIncrement,
  scaledGain,
  sectScore,
  upgradeBlock,
  upgradeCost,
  REALMS,
  sealTier,
  validLevels,
  MISSION_REWARD_WEN,
  MISSION_WEEK_CAP_WEN,
  WARDROBE,
  AFFECTION_MAX,
  SECLUSION_MIN_LOG,
  isSeclusionLength,
  seclusionMinutes,
} from "../game/rules";
import { LEADERBOARD_TZ, addDays, daysBetween, localDate, weekDates, weekStart } from "../game/time";
import { ACHIEVEMENTS, achievementProgress, earnedNow, type AchievementFacts } from "../game/achievements";
import { MISSION_BY_ID, missionProgress, missionsForWeek, type MissionFacts } from "../game/missions";
import { buildChronicle, type ChronicleEvent } from "../game/chronicle";
import { BACKUP_FORMAT, BACKUP_VERSION, parseBackup, type BackupSummary } from "../game/backup";
import type {
  Balances,
  BuildingState,
  BuildingType,
  Category,
  CompanionId,
  DailyScore,
  DayRecord,
  FriendRequestView,
  FriendView,
  GameState,
  Goals,
  LeaderboardRow,
  Onboarding,
  SeclusionResult,
  PlacedDecoration,
  PublicSect,
  RecordResult,
} from "../game/types";

const DB_KEY = "immortal-life.db.v1";
const SESSION_KEY = "immortal-life.session";
const DAY_MS = 86_400_000;

interface UserRow {
  id: string;
  username: string;
  usernameLower: string;
  salt: string;
  passwordHash: string;
  timezone: string;
  createdAt: number;
  balances: Balances;
  buildings: Record<BuildingType, BuildingState>;
  decorations: PlacedDecoration[];
  isDemo?: boolean;
  // V3 first-run fields — optional so older saves keep loading (no DB version bump).
  sectName?: string;
  /** The companion's name (stored as foxName for saves made before companions existed). */
  foxName?: string;
  companion?: CompanionId;
  onboarding?: Onboarding;
  lastDawnBell?: string;
  // F1 Seclusion Timer — optional, defaults when missing
  seclusion?: { startedAt: number; minutes: number } | null;
  seclusionDone?: number;
  // F2 Book of Fate — seal id → local date earned (kept once earned), and the chosen title
  achievements?: Record<string, string>;
  title?: string | null;
  // F3 Sect Missions — week start → mission ids collected that week
  missionClaims?: Record<string, string[]>;
  // F4 Companion growth
  wardrobe?: { owned: string[]; worn: string[] };
  affection?: number;
  /** Cheat mode: points added to (or taken from) lifetime points to show another companion form. */
  cheatPoints?: number;
}

/** Accounts created before V3 have no onboarding record: treat them as founded and finished. */
function onboardingOf(u: UserRow): Onboarding {
  return u.onboarding ?? { founded: true, tutorialStep: TUTORIAL_DONE, giftClaimed: true };
}
function sectNameOf(u: UserRow): string {
  return u.sectName ?? `${u.username}'s Sect`;
}

interface GoalRow {
  effectiveDate: string;
  goals: Goals;
}

interface LedgerRow {
  id: string;
  userId: string;
  type: string;
  resource: string;
  amountScaled: number;
  requestId: string;
  at: number;
}

interface FriendRequestRow {
  id: string;
  senderId: string;
  receiverId: string;
  status: "pending" | "accepted" | "rejected";
  createdAt: number;
  /** When the request was answered (missing on saves from before the chronicle). */
  respondedAt?: number;
}

interface DB {
  version: 1;
  demoDayOffset: number;
  users: Record<string, UserRow>;
  goals: Record<string, GoalRow[]>;
  records: Record<string, Record<string, Partial<Record<Category, DayRecord>>>>;
  scores: Record<string, Record<string, DailyScore>>;
  ledger: LedgerRow[];
  processed: Record<string, Record<string, { at: number; result: unknown }>>;
  friendRequests: FriendRequestRow[];
  blessings: { from: string; to: string; date: string }[];
}

function emptyDB(): DB {
  return {
    version: 1,
    demoDayOffset: 0,
    users: {},
    goals: {},
    records: {},
    scores: {},
    ledger: [],
    processed: {},
    friendRequests: [],
    blessings: [],
  };
}

export interface KV {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export interface LocalBackendOptions {
  storage?: KV;
  /** Real clock in ms (tests inject a fake). */
  clock?: () => number;
  /** Override for tests: do not use the shared session key, keep session in memory. */
  memorySession?: boolean;
}

const USERNAME_RE = /^[\p{L}\p{N}_]{3,20}$/u;

function uid(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const data = new TextEncoder().encode(salt + ":" + password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function freshBuildings(): Record<BuildingType, BuildingState> {
  return {
    hall: { level: 1, pendingScaled: 0 },
    mine: { level: 1, pendingScaled: 0 },
    array: { level: 1, pendingScaled: 0 },
  };
}

export class LocalBackend implements Backend {
  readonly kind = "local" as const;
  private storage: KV;
  private clock: () => number;
  private memorySession: boolean;
  private sessionUser: string | null = null;
  private listeners = new Set<() => void>();

  constructor(opts: LocalBackendOptions = {}) {
    this.storage = opts.storage ?? window.localStorage;
    this.clock = opts.clock ?? (() => Date.now());
    this.memorySession = opts.memorySession ?? false;
    if (typeof window !== "undefined" && !opts.storage) {
      window.addEventListener("storage", (e) => {
        if (e.key === DB_KEY || e.key === SESSION_KEY) this.listeners.forEach((l) => l());
      });
    }
  }

  // ---------- infrastructure ----------

  private load(): DB {
    const raw = this.storage.getItem(DB_KEY);
    if (!raw) return emptyDB();
    try {
      const db = JSON.parse(raw) as DB;
      return db.version === 1 ? { ...emptyDB(), ...db } : emptyDB();
    } catch {
      return emptyDB();
    }
  }

  private save(db: DB) {
    if (db.ledger.length > 3000) db.ledger = db.ledger.slice(-3000);
    this.storage.setItem(DB_KEY, JSON.stringify(db));
  }

  private now(db: DB): number {
    return this.clock() + db.demoDayOffset * DAY_MS;
  }

  private today(db: DB, user: UserRow): string {
    return localDate(this.now(db), user.timezone);
  }

  /** Serialize across tabs where the Web Locks API exists. */
  private async locked<T>(fn: () => T): Promise<T> {
    const locks = typeof navigator !== "undefined" ? (navigator as Navigator & { locks?: LockManager }).locks : undefined;
    if (locks) return locks.request("immortal-life-db", async () => fn());
    return fn();
  }

  /** Run a mutation for the signed-in user inside the lock; replays of requestId return the first result. */
  private async mutate<T>(requestId: string | null, fn: (db: DB, user: UserRow) => T): Promise<T> {
    return this.locked(() => {
      const db = this.load();
      const user = this.requireUser(db);
      const seen = (db.processed[user.id] ??= {});
      if (requestId && seen[requestId]) return seen[requestId].result as T;
      const result = fn(db, user);
      this.syncAchievements(db, user);
      if (requestId) {
        seen[requestId] = { at: this.clock(), result };
        const keys = Object.keys(seen);
        if (keys.length > 300) {
          keys.sort((a, b) => seen[a].at - seen[b].at).slice(0, keys.length - 300).forEach((k) => delete seen[k]);
        }
      }
      this.save(db);
      return result;
    });
  }

  // ---------- Book of Fate (F2) ----------

  /** Counts of days and actions the 16 seals are judged on (never amounts, C5). */
  private achievementFacts(db: DB, user: UserRow): AchievementFacts {
    const days = db.records[user.id] ?? {};
    const f: AchievementFacts = {
      loggedDays: 0,
      mineClaims: 0,
      upgrades: user.buildings.hall.level + user.buildings.mine.level + user.buildings.array.level - 3,
      fullDays: 0,
      bestSealWeek: 0,
      studyDays: 0,
      outdoorDays: 0,
      sleepDays: 0,
      waterGoalDays: 0,
      placedDecorations: user.decorations.filter((d) => d.slot !== null).length,
      ownedKinds: new Set(user.decorations.map((d) => d.itemId)).size,
      blessingsSent: db.blessings.filter((b) => b.from === user.id).length,
      friends: this.friendIds(db, user.id).length,
      realmIndex: Math.max(0, REALMS.findIndex((r) => r.id === realmFor(this.lifetimePoints(db, user.id)))),
      hallLevel: user.buildings.hall.level,
      seclusionDone: user.seclusionDone ?? 0,
    };
    for (const [date, recs] of Object.entries(days)) {
      const v = (c: Category) => recs[c]?.value ?? 0;
      if (CATEGORIES.some((c) => v(c) > 0)) f.loggedDays++;
      if (CATEGORIES.every((c) => v(c) > 0)) f.fullDays++;
      if (v("study") > 0) f.studyDays++;
      if (v("outdoor") > 0) f.outdoorDays++;
      if (v("sleep") > 0) f.sleepDays++;
      if (v("water") > 0 && v("water") >= this.goalsFor(db, user.id, date).water) f.waterGoalDays++;
    }
    const weeks: Record<string, number> = {};
    for (const [date, s] of Object.entries(db.scores[user.id] ?? {})) {
      if (sealTier(s.wellness + s.study) > 0) weeks[weekStart(date)] = (weeks[weekStart(date)] ?? 0) + 1;
    }
    f.bestSealWeek = Math.max(0, ...Object.values(weeks));
    f.mineClaims = db.ledger.filter((l) => l.userId === user.id && l.type === "claim:mine").length;
    return f;
  }

  /** After every action: write down newly earned seals with today's date (they stay earned). */
  private syncAchievements(db: DB, user: UserRow) {
    const earned = (user.achievements ??= {});
    const today = this.today(db, user);
    for (const id of earnedNow(this.achievementFacts(db, user))) earned[id] ??= today;
  }

  private achievementViews(db: DB, user: UserRow) {
    const progress = achievementProgress(this.achievementFacts(db, user));
    const today = this.today(db, user);
    const saved = user.achievements ?? {};
    return ACHIEVEMENTS.map((a) => ({
      id: a.id,
      progress: saved[a.id] ? a.target : progress[a.id],
      target: a.target,
      earnedOn: saved[a.id] ?? (progress[a.id] >= a.target ? today : null),
    }));
  }

  // ---------- Companion growth (F4) ----------

  async buyWardrobe(requestId: string, itemId: string): Promise<void> {
    const item = WARDROBE.find((w) => w.id === itemId);
    if (!item) throw new GameError("not_found");
    return this.mutate(requestId, (db, user) => {
      const w = (user.wardrobe ??= { owned: [], worn: [] });
      if (w.owned.includes(itemId)) throw new GameError("already_owned");
      if (user.balances.wen < item.cost) throw new GameError("insufficient");
      user.balances.wen -= item.cost;
      w.owned.push(itemId);
      if (!w.worn.includes(itemId)) w.worn.push(itemId);
      this.ledger(db, user, "wardrobe:" + itemId, "wen", -item.cost * SCALE, requestId);
    });
  }

  async setWorn(itemId: string, wear: boolean): Promise<void> {
    return this.mutate(null, (_db, user) => {
      const w = (user.wardrobe ??= { owned: [], worn: [] });
      if (!w.owned.includes(itemId)) throw new GameError("not_found");
      w.worn = w.worn.filter((i) => i !== itemId);
      if (wear) w.worn.push(itemId);
    });
  }

  async petCompanion(): Promise<{ affection: number }> {
    return this.mutate(null, (_db, user) => {
      user.affection = Math.min(AFFECTION_MAX, (user.affection ?? 0) + 1);
      return { affection: user.affection };
    });
  }

  async renameCompanion(name: string): Promise<void> {
    const clean = cleanName(name);
    if (!clean) throw new GameError("name_invalid");
    return this.mutate(null, (_db, user) => {
      user.foxName = clean;
    });
  }

  // ---------- Sect Chronicle (F6) ----------

  async getChronicle(): Promise<ChronicleEvent[]> {
    const db = this.load();
    const user = this.requireUser(db);
    const day = (at: number) => localDate(at, user.timezone);
    const records = db.records[user.id] ?? {};
    return buildChronicle({
      createdDate: day(user.createdAt),
      ledger: db.ledger
        .filter((l) => l.userId === user.id)
        .sort((a, b) => a.at - b.at)
        .map((l) => ({ type: l.type, date: day(l.at), amount: l.amountScaled, requestId: l.requestId })),
      scores: db.scores[user.id] ?? {},
      loggedDays: Object.keys(records).filter((d) => Object.values(records[d]).some((r) => (r?.value ?? 0) > 0)),
      achievements: { ...(user.achievements ?? {}) },
      friends: db.friendRequests
        .filter((r) => r.status === "accepted" && (r.senderId === user.id || r.receiverId === user.id))
        .map((r) => ({ other: db.users[r.senderId === user.id ? r.receiverId : r.senderId], at: r.respondedAt ?? r.createdAt }))
        .filter((f) => f.other)
        .map((f) => ({ name: f.other.username, date: day(f.at) })),
    });
  }

  // ---------- Sect Missions (F3) ----------

  /** This week's counts (Monday to today in the player's timezone): days and actions only. */
  private missionFacts(db: DB, user: UserRow): MissionFacts {
    const today = this.today(db, user);
    const week = weekDates(today).filter((d) => d <= today);
    const days = db.records[user.id] ?? {};
    const count = (pred: (recs: Partial<Record<Category, DayRecord>>) => boolean) => week.filter((d) => pred(days[d] ?? {})).length;
    const has = (c: Category) => (recs: Partial<Record<Category, DayRecord>>) => (recs[c]?.value ?? 0) > 0;
    const inWeek = (at: number) => {
      const d = localDate(at, user.timezone);
      return d >= week[0] && d <= today;
    };
    const mine = db.ledger.filter((l) => l.userId === user.id && inWeek(l.at));
    return {
      studyDays: count(has("study")),
      outdoorDays: count(has("outdoor")),
      waterDays: count(has("water")),
      exerciseDays: count(has("exercise")),
      sleepDays: count(has("sleep")),
      mealDays: count(has("diet")),
      fullDays: count((recs) => CATEGORIES.every((c) => (recs[c]?.value ?? 0) > 0)),
      plantsBought: mine.filter((l) => l.type.startsWith("buy:")).length,
      seclusions: mine.filter((l) => l.type === "seclusion:done").length,
      claims: mine.filter((l) => l.type.startsWith("claim:")).length,
    };
  }

  private missionsView(db: DB, user: UserRow) {
    const ws = weekStart(this.today(db, user));
    const facts = this.missionFacts(db, user);
    const claimed = user.missionClaims?.[ws] ?? [];
    return {
      weekStart: ws,
      earnedWen: Math.min(MISSION_WEEK_CAP_WEN, claimed.length * MISSION_REWARD_WEN),
      items: missionsForWeek(user.id, ws).map((id) => ({
        id,
        progress: missionProgress(id, facts),
        target: MISSION_BY_ID[id].target,
        claimed: claimed.includes(id),
      })),
    };
  }

  async claimMission(requestId: string, missionId: string): Promise<{ wen: number }> {
    return this.mutate(requestId, (db, user) => {
      const view = this.missionsView(db, user);
      const m = view.items.find((i) => i.id === missionId);
      if (!m) throw new GameError("not_found");
      if (m.claimed) throw new GameError("mission_claimed");
      if (m.progress < m.target) throw new GameError("mission_not_ready");
      const wen = Math.max(0, Math.min(MISSION_REWARD_WEN, MISSION_WEEK_CAP_WEN - view.earnedWen));
      const claims = (user.missionClaims ??= {});
      (claims[view.weekStart] ??= []).push(missionId);
      // keep only recent weeks
      for (const w of Object.keys(claims).sort().slice(0, -8)) delete claims[w];
      if (wen > 0) {
        user.balances.wen += wen;
        this.ledger(db, user, "mission:" + missionId, "wen", wen * SCALE, requestId);
      }
      return { wen };
    });
  }

  async setTitle(achievementId: string | null): Promise<void> {
    return this.mutate(null, (db, user) => {
      if (achievementId === null) {
        user.title = null;
        return;
      }
      const earned = this.achievementViews(db, user).find((a) => a.id === achievementId)?.earnedOn;
      if (!earned) throw new GameError("invalid_input");
      user.title = achievementId;
    });
  }

  private requireUser(db: DB): UserRow {
    const id = this.currentUserId();
    const user = id ? db.users[id] : undefined;
    if (!user) throw new GameError("not_signed_in");
    return user;
  }

  private ledger(db: DB, user: UserRow, type: string, resource: string, amountScaled: number, requestId: string) {
    db.ledger.push({ id: uid(), userId: user.id, type, resource, amountScaled, requestId, at: this.now(db) });
  }

  private goalsFor(db: DB, userId: string, date: string): Goals {
    const rows = db.goals[userId] ?? [];
    let goals = DEFAULT_GOALS;
    for (const row of rows) if (row.effectiveDate <= date) goals = row.goals;
    return { ...DEFAULT_GOALS, ...goals };
  }

  private friendIds(db: DB, userId: string): string[] {
    return db.friendRequests
      .filter((r) => r.status === "accepted" && (r.senderId === userId || r.receiverId === userId))
      .map((r) => (r.senderId === userId ? r.receiverId : r.senderId))
      .filter((id) => db.users[id]);
  }

  /** Points from real practice (daily scores). */
  private realPoints(db: DB, userId: string): number {
    return Object.values(db.scores[userId] ?? {}).reduce((s, d) => s + d.wellness + d.study, 0);
  }

  /** Points that set the realm: real practice plus any cheat-mode offset. */
  private lifetimePoints(db: DB, userId: string): number {
    return Math.max(0, this.realPoints(db, userId) + (db.users[userId]?.cheatPoints ?? 0));
  }

  private leaderboardWeek(db: DB): string[] {
    return weekDates(localDate(this.now(db), LEADERBOARD_TZ));
  }

  // ---------- auth ----------

  currentUserId(): string | null {
    if (this.memorySession) return this.sessionUser;
    return this.storage.getItem(SESSION_KEY);
  }

  private setSession(id: string | null) {
    if (this.memorySession) this.sessionUser = id;
    else if (id) this.storage.setItem(SESSION_KEY, id);
    else this.storage.removeItem(SESSION_KEY);
  }

  async signUp(username: string, password: string, timezone: string): Promise<void> {
    const name = username.trim();
    if (!USERNAME_RE.test(name)) throw new GameError("username_invalid");
    if (password.length < 6) throw new GameError("password_short");
    const salt = uid();
    const passwordHash = await hashPassword(password, salt);
    const id = await this.locked(() => {
      const db = this.load();
      const lower = name.toLowerCase();
      if (Object.values(db.users).some((u) => u.usernameLower === lower)) throw new GameError("username_taken");
      const user: UserRow = {
        id: uid(),
        username: name,
        usernameLower: lower,
        salt,
        passwordHash,
        timezone: timezone || "UTC",
        createdAt: this.now(db),
        balances: { ...START_BALANCES },
        buildings: freshBuildings(),
        decorations: [],
        onboarding: { founded: false, tutorialStep: 0, giftClaimed: false },
      };
      db.users[user.id] = user;
      db.goals[user.id] = [{ effectiveDate: "0000-01-01", goals: { ...DEFAULT_GOALS } }];
      this.save(db);
      return user.id;
    });
    this.setSession(id);
    this.listeners.forEach((l) => l());
  }

  async signIn(username: string, password: string): Promise<void> {
    const db = this.load();
    const user = Object.values(db.users).find((u) => u.usernameLower === username.trim().toLowerCase());
    if (!user || user.isDemo) throw new GameError("bad_credentials");
    if ((await hashPassword(password, user.salt)) !== user.passwordHash) throw new GameError("bad_credentials");
    this.setSession(user.id);
    this.listeners.forEach((l) => l());
  }

  async signOut(): Promise<void> {
    this.setSession(null);
    this.listeners.forEach((l) => l());
  }

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  // ---------- reads ----------

  async getState(): Promise<GameState> {
    const db = this.load();
    const user = this.requireUser(db);
    const today = this.today(db, user);
    const tomorrow = addDays(today, 1);
    const goalsToday = this.goalsFor(db, user.id, today);
    const goalsTomorrow = this.goalsFor(db, user.id, tomorrow);
    const changed = CATEGORIES.some((c) => goalsToday[c] !== goalsTomorrow[c]);
    const records = db.records[user.id]?.[today] ?? {};
    const scores = db.scores[user.id] ?? {};
    const lifetime = this.lifetimePoints(db, user.id);
    const ob = onboardingOf(user);
    const yesterday = addDays(today, -1);
    const loggedDays = Object.entries(db.records[user.id] ?? {})
      .filter(([, recs]) => Object.values(recs).some((r) => (r?.value ?? 0) > 0))
      .map(([d]) => d)
      .sort();
    const lastLog = loggedDays[loggedDays.length - 1];
    return {
      user: { id: user.id, username: user.username, timezone: user.timezone, createdAt: user.createdAt },
      sectName: sectNameOf(user),
      companion: user.companion ?? DEFAULT_COMPANION,
      companionName: user.foxName ?? "Mochi",
      onboarding: { ...ob },
      dawnBellDue: ob.founded && ob.tutorialStep >= TUTORIAL_DONE && user.lastDawnBell !== today,
      yesterdayScore: scores[yesterday] ?? { wellness: 0, study: 0 },
      blessingsYesterday: db.blessings.filter((b) => b.to === user.id && b.date === yesterday).length,
      daysSinceLastLog: lastLog ? daysBetween(lastLog, today) : null,
      today,
      balances: { ...user.balances },
      buildings: structuredClone(user.buildings),
      goalsToday,
      goalsNext: changed ? goalsTomorrow : null,
      records: structuredClone(records),
      decorations: user.decorations.map((d) => ({ ...d })),
      todayScore: dailyScore(records, goalsToday),
      weekScores: weekDates(today).map((date) => ({ date, score: scores[date] ?? { wellness: 0, study: 0 } })),
      lifetimePoints: lifetime,
      realm: realmFor(lifetime),
      blessingsToday: db.blessings.filter((b) => b.to === user.id && b.date === today).length,
      demoDayOffset: db.demoDayOffset,
      seclusion: user.seclusion ? { ...user.seclusion } : null,
      serverNow: this.now(db),
      seclusionDone: user.seclusionDone ?? 0,
      achievements: this.achievementViews(db, user),
      title: user.title ?? null,
      missions: this.missionsView(db, user),
      wardrobe: { owned: [...(user.wardrobe?.owned ?? [])], worn: [...(user.wardrobe?.worn ?? [])] },
      affection: user.affection ?? 0,
      realmCheated: !!user.cheatPoints,
      daysLogged: loggedDays.length,
    };
  }

  // ---------- daily practice ----------

  async saveDailyRecord(input: SaveRecordInput): Promise<RecordResult> {
    const { category, mode, amount, requestId } = input;
    const rule = CATEGORY_RULES[category];
    if (!rule || !Number.isFinite(amount) || amount < 0) throw new GameError("invalid_input");
    return this.mutate(requestId, (db, user) => this.applyRecord(db, user, category, mode, amount, requestId));
  }

  /** The one place a habit record is written and rewarded (manual logs and the Seclusion Timer). */
  private applyRecord(db: DB, user: UserRow, category: Category, mode: "add" | "set", amount: number, requestId: string): RecordResult {
    const rule = CATEGORY_RULES[category];
    const today = this.today(db, user);
    const dayRecords = ((db.records[user.id] ??= {})[today] ??= {});
    const prev = dayRecords[category] ?? { value: 0, creditedBase: 0, updatedAt: 0 };
    let value = mode === "add" ? prev.value + amount : amount;
    if (rule.kind === "once" && category === "diet") value = value > 0 ? 1 : 0;
    value = Math.min(rule.maxValue, Math.max(0, Math.round(value * 10) / 10));

    const goals = this.goalsFor(db, user.id, today);
    const newBase = baseReward(category, value, goals[category]);
    const inc = rewardIncrement(prev.creditedBase, newBase);
    const record: DayRecord = { value, creditedBase: Math.max(prev.creditedBase, newBase), updatedAt: this.now(db) };
    dayRecords[category] = record;

    let gainedScaled = 0;
    if (inc > 0) {
      if (rule.destination === "wallet") {
        gainedScaled = inc * SCALE;
        user.balances.wen += inc;
      } else {
        const b = user.buildings[rule.destination];
        gainedScaled = scaledGain(inc, bonusPct(rule.destination, b.level));
        b.pendingScaled += gainedScaled;
      }
      this.ledger(db, user, "record:" + category, rule.resource, gainedScaled, requestId);
    }

    ((db.scores[user.id] ??= {})[today] = dailyScore(dayRecords, goals));
    return {
      category,
      value,
      baseIncrement: inc,
      gainedScaled,
      resource: rule.resource,
      destination: rule.destination,
    };
  }

  // ---------- Seclusion Timer (F1) ----------

  async startSeclusion(minutes: number): Promise<{ startedAt: number; minutes: number }> {
    if (!isSeclusionLength(minutes)) throw new GameError("invalid_input");
    return this.mutate(null, (db, user) => {
      if (user.seclusion) throw new GameError("seclusion_active");
      user.seclusion = { startedAt: this.now(db), minutes };
      return { ...user.seclusion };
    });
  }

  async finishSeclusion(requestId: string): Promise<SeclusionResult> {
    return this.mutate(requestId, (db, user) => {
      const s = user.seclusion;
      if (!s) throw new GameError("not_found");
      user.seclusion = null;
      const { minutes, complete } = seclusionMinutes(this.now(db) - s.startedAt, s.minutes);
      if (complete) {
        user.seclusionDone = (user.seclusionDone ?? 0) + 1;
        this.ledger(db, user, "seclusion:done", "none", 0, requestId); // dated, for weekly missions
      }
      if (minutes < SECLUSION_MIN_LOG) return { minutes: 0, complete, record: null };
      const record = this.applyRecord(db, user, "study", "add", minutes, requestId);
      return { minutes, complete, record };
    });
  }

  async cancelSeclusion(): Promise<void> {
    return this.mutate(null, (_db, user) => {
      user.seclusion = null;
    });
  }

  async setGoals(goals: Goals): Promise<{ effectiveDate: string }> {
    return this.mutate(null, (db, user) => {
      const effectiveDate = addDays(this.today(db, user), 1);
      const clean = Object.fromEntries(CATEGORIES.map((c) => [c, clampGoal(c, goals[c])])) as Goals;
      const rows = (db.goals[user.id] ??= []).filter((r) => r.effectiveDate < effectiveDate);
      rows.push({ effectiveDate, goals: clean });
      db.goals[user.id] = rows;
      return { effectiveDate };
    });
  }

  // ---------- buildings ----------

  async claimBuildingRewards(requestId: string, building: "mine" | "array"): Promise<{ claimed: number }> {
    if (building !== "mine" && building !== "array") throw new GameError("invalid_input");
    return this.mutate(requestId, (db, user) => {
      const b = user.buildings[building];
      const whole = Math.floor(b.pendingScaled / SCALE);
      if (whole <= 0) return { claimed: 0 };
      b.pendingScaled -= whole * SCALE; // fractional remainder stays in storage
      const resource = building === "mine" ? "stone" : "qi";
      user.balances[resource] += whole;
      this.ledger(db, user, "claim:" + building, resource, whole * SCALE, requestId);
      return { claimed: whole };
    });
  }

  async upgradeBuilding(requestId: string, building: BuildingType): Promise<{ level: number }> {
    if (!["hall", "mine", "array"].includes(building)) throw new GameError("not_upgradable");
    return this.mutate(requestId, (db, user) => {
      const levels = {
        hall: user.buildings.hall.level,
        mine: user.buildings.mine.level,
        array: user.buildings.array.level,
      };
      const block = upgradeBlock(building, levels, user.balances);
      if (block) throw new GameError(block);
      const cost = upgradeCost(building, levels[building])!;
      user.balances.stone -= cost.stone;
      user.balances.qi -= cost.qi;
      user.buildings[building].level += 1;
      if (cost.stone) this.ledger(db, user, "upgrade:" + building, "stone", -cost.stone * SCALE, requestId);
      if (cost.qi) this.ledger(db, user, "upgrade:" + building, "qi", -cost.qi * SCALE, requestId);
      this.ledger(db, user, "level:" + building, "level", user.buildings[building].level, requestId); // for the chronicle
      return { level: user.buildings[building].level };
    });
  }

  // ---------- first run (V3) ----------

  async completeFounding(input: { sectName: string; companion: CompanionId; companionName: string; goals: Goals }): Promise<void> {
    const sectName = cleanName(input.sectName);
    const foxName = cleanName(input.companionName);
    if (!sectName || !foxName) throw new GameError("name_invalid");
    if (!isCompanion(input.companion)) throw new GameError("invalid_input");
    return this.mutate(null, (db, user) => {
      const ob = onboardingOf(user);
      if (ob.founded) return; // founding happens once; later changes go through settings
      const clean = Object.fromEntries(CATEGORIES.map((c) => [c, clampGoal(c, input.goals[c])])) as Goals;
      // First goals apply today (nothing has been logged yet); later changes start tomorrow.
      db.goals[user.id] = [{ effectiveDate: "0000-01-01", goals: clean }];
      user.sectName = sectName;
      user.foxName = foxName;
      user.companion = input.companion;
      user.onboarding = { ...ob, founded: true, tutorialStep: Math.max(ob.tutorialStep, 1) };
      user.lastDawnBell = this.today(db, user); // no Dawn Bell on founding day
    });
  }

  async advanceTutorial(step: number): Promise<void> {
    if (!Number.isInteger(step) || step < 0 || step > TUTORIAL_DONE) throw new GameError("invalid_input");
    return this.mutate(null, (_db, user) => {
      const ob = onboardingOf(user);
      if (step > ob.tutorialStep) user.onboarding = { ...ob, tutorialStep: step };
    });
  }

  async claimWelcomeGift(requestId: string): Promise<{ wen: number }> {
    return this.mutate(requestId, (db, user) => {
      const ob = onboardingOf(user);
      user.onboarding = { ...ob, tutorialStep: TUTORIAL_DONE, giftClaimed: true };
      if (ob.giftClaimed) return { wen: 0 };
      user.balances.wen += WELCOME_GIFT_WEN;
      this.ledger(db, user, "gift:welcome", "wen", WELCOME_GIFT_WEN * SCALE, requestId);
      return { wen: WELCOME_GIFT_WEN };
    });
  }

  async ringDawnBell(): Promise<void> {
    return this.mutate(null, (db, user) => {
      user.lastDawnBell = this.today(db, user);
    });
  }

  // ---------- garden ----------

  async buyDecoration(requestId: string, itemId: string): Promise<PlacedDecoration> {
    const item = DECORATION_CATALOG.find((d) => d.id === itemId);
    if (!item) throw new GameError("not_found");
    return this.mutate(requestId, (db, user) => {
      if (user.balances.wen < item.cost) throw new GameError("insufficient");
      user.balances.wen -= item.cost;
      const deco: PlacedDecoration = { id: uid(), itemId, slot: null };
      user.decorations.push(deco);
      this.ledger(db, user, "buy:" + itemId, "wen", -item.cost * SCALE, requestId);
      return { ...deco };
    });
  }

  async placeDecoration(decorationId: string, slot: number | null): Promise<void> {
    if (slot !== null && (!Number.isInteger(slot) || slot < 1 || slot > SLOT_COUNT)) throw new GameError("slot_invalid");
    return this.mutate(null, (_db, user) => {
      const deco = user.decorations.find((d) => d.id === decorationId);
      if (!deco) throw new GameError("not_found");
      if (slot !== null && user.decorations.some((d) => d.slot === slot && d.id !== decorationId)) {
        throw new GameError("slot_taken");
      }
      deco.slot = slot;
    });
  }

  // ---------- friends ----------

  async searchUsers(query: string): Promise<UserSearchResult[]> {
    const db = this.load();
    const me = this.requireUser(db);
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const friends = new Set(this.friendIds(db, me.id));
    return Object.values(db.users)
      .filter((u) => u.id !== me.id && u.usernameLower.includes(q))
      .slice(0, 20)
      .map((u) => {
        const pending = db.friendRequests.find(
          (r) => r.status === "pending" && ((r.senderId === me.id && r.receiverId === u.id) || (r.senderId === u.id && r.receiverId === me.id)),
        );
        const relation: UserSearchResult["relation"] = friends.has(u.id)
          ? "friend"
          : pending
            ? pending.senderId === me.id
              ? "outgoing"
              : "incoming"
            : "none";
        return { userId: u.id, username: u.username, relation };
      });
  }

  async sendFriendRequest(userId: string): Promise<void> {
    return this.mutate(null, (db, me) => {
      if (userId === me.id) throw new GameError("self_request");
      if (!db.users[userId]) throw new GameError("not_found");
      if (this.friendIds(db, me.id).includes(userId)) throw new GameError("already_friends");
      const pending = db.friendRequests.find(
        (r) => r.status === "pending" && ((r.senderId === me.id && r.receiverId === userId) || (r.senderId === userId && r.receiverId === me.id)),
      );
      if (pending) throw new GameError(pending.senderId === me.id ? "already_requested" : "incoming_exists");
      db.friendRequests.push({ id: uid(), senderId: me.id, receiverId: userId, status: "pending", createdAt: this.now(db) });
    });
  }

  async respondFriendRequest(requestId: string, accept: boolean): Promise<void> {
    return this.mutate(null, (db, me) => {
      const req = db.friendRequests.find((r) => r.id === requestId && r.receiverId === me.id && r.status === "pending");
      if (!req) throw new GameError("not_found");
      req.status = accept ? "accepted" : "rejected";
      req.respondedAt = this.now(db);
    });
  }

  async listFriends(): Promise<{ friends: FriendView[]; requests: FriendRequestView[] }> {
    const db = this.load();
    const me = this.requireUser(db);
    const today = this.today(db, me);
    const friends = this.friendIds(db, me.id).map((id) => ({
      userId: id,
      username: db.users[id].username,
      hallLevel: db.users[id].buildings.hall.level,
      blessedToday: db.blessings.some((b) => b.from === me.id && b.to === id && b.date === today),
    }));
    const requests = db.friendRequests
      .filter((r) => r.status === "pending" && (r.senderId === me.id || r.receiverId === me.id))
      .map((r) => {
        const other = r.senderId === me.id ? r.receiverId : r.senderId;
        return {
          id: r.id,
          otherUserId: other,
          otherUsername: db.users[other]?.username ?? "?",
          direction: r.senderId === me.id ? ("outgoing" as const) : ("incoming" as const),
          status: r.status,
        };
      })
      .filter((r) => db.users[r.otherUserId]);
    return { friends, requests };
  }

  async getFriendLeaderboard(): Promise<{ weekStart: string; rows: LeaderboardRow[] }> {
    const db = this.load();
    const me = this.requireUser(db);
    const week = this.leaderboardWeek(db);
    const ids = [me.id, ...this.friendIds(db, me.id)];
    const rows: LeaderboardRow[] = ids.map((id) => {
      const u = db.users[id];
      const scores = db.scores[id] ?? {};
      let wellness = 0;
      let study = 0;
      for (const d of week) {
        wellness += scores[d]?.wellness ?? 0;
        study += scores[d]?.study ?? 0;
      }
      const levels = { hall: u.buildings.hall.level, mine: u.buildings.mine.level, array: u.buildings.array.level };
      // Only game points leave this function — never raw sleep/diet/water/exercise values.
      return {
        userId: id,
        username: u.username,
        isMe: id === me.id,
        hallLevel: u.buildings.hall.level,
        realm: realmFor(this.lifetimePoints(db, id)),
        title: u.title ?? null,
        wellness,
        study,
        sect: sectScore(levels, u.decorations.filter((d) => d.slot !== null).length),
      };
    });
    rows.sort((a, b) => b.wellness + b.study - (a.wellness + a.study) || b.sect - a.sect);
    return { weekStart: weekStart(week[0]), rows };
  }

  async getPublicSect(userId: string): Promise<PublicSect> {
    const db = this.load();
    const me = this.requireUser(db);
    if (userId !== me.id && !this.friendIds(db, me.id).includes(userId)) throw new GameError("not_friends");
    const u = db.users[userId];
    if (!u) throw new GameError("not_found");
    const today = this.today(db, u);
    return {
      username: u.username,
      sectName: sectNameOf(u),
      companion: u.companion ?? DEFAULT_COMPANION,
      companionName: u.foxName ?? "Mochi",
      realm: realmFor(this.lifetimePoints(db, userId)),
      buildings: { hall: u.buildings.hall.level, mine: u.buildings.mine.level, array: u.buildings.array.level },
      decorations: u.decorations.filter((d) => d.slot !== null).map((d) => ({ itemId: d.itemId, slot: d.slot! })),
      blessingsReceivedToday: db.blessings.filter((b) => b.to === userId && b.date === today).length,
      title: u.title ?? null,
      worn: [...(u.wardrobe?.worn ?? [])],
      blessedByMeToday: userId !== me.id && db.blessings.some((b) => b.from === me.id && b.to === userId && b.date === this.today(db, me)),
    };
  }

  /** A friendly gesture with no resource value, so it can't be farmed. */
  async sendBlessing(userId: string): Promise<void> {
    return this.mutate(null, (db, me) => {
      if (!this.friendIds(db, me.id).includes(userId)) throw new GameError("not_friends");
      const today = this.today(db, me);
      if (db.blessings.some((b) => b.from === me.id && b.to === userId && b.date === today)) {
        throw new GameError("already_blessed");
      }
      db.blessings.push({ from: me.id, to: userId, date: today });
    });
  }

  // ---------- privacy ----------

  async importBackup(requestId: string, data: unknown): Promise<BackupSummary> {
    const check = parseBackup(data);
    if (!check.ok) throw new GameError("backup_invalid", check.reason.en);
    const { backup, summary } = check;
    return this.mutate(requestId, (db, user) => {
      const s = backup.sect;
      Object.assign(user, {
        sectName: s.sectName,
        foxName: s.companionName,
        companion: s.companion,
        createdAt: s.createdAt,
        balances: { ...s.balances },
        buildings: structuredClone(s.buildings),
        decorations: s.decorations.map((d) => ({ ...d, id: uid() })),
        onboarding: { ...s.onboarding },
        lastDawnBell: s.lastDawnBell,
        seclusion: null,
        seclusionDone: s.seclusionDone,
        achievements: { ...s.achievements },
        title: s.title,
        missionClaims: structuredClone(s.missionClaims),
        wardrobe: { owned: [...s.wardrobe.owned], worn: [...s.wardrobe.worn] },
        affection: s.affection,
      });
      if (s.cheatPoints) user.cheatPoints = s.cheatPoints;
      else delete user.cheatPoints;
      db.goals[user.id] = structuredClone(backup.goals);
      db.records[user.id] = structuredClone(backup.records);
      db.scores[user.id] = structuredClone(backup.scores);
      db.ledger = db.ledger.filter((l) => l.userId !== user.id);
      for (const l of backup.ledger) db.ledger.push({ id: uid(), userId: user.id, ...l });
      this.ledger(db, user, "import:backup", "none", 0, requestId);
      return summary;
    });
  }

  async exportMyData(): Promise<unknown> {
    const db = this.load();
    const me = this.requireUser(db);
    const { passwordHash: _h, salt: _s, ...profile } = me;
    return {
      format: BACKUP_FORMAT,
      version: BACKUP_VERSION,
      exportedAt: new Date(this.now(db)).toISOString(),
      profile,
      goals: db.goals[me.id] ?? [],
      dailyRecords: db.records[me.id] ?? {},
      dailyScores: db.scores[me.id] ?? {},
      ledger: db.ledger.filter((l) => l.userId === me.id),
      friendRequests: db.friendRequests.filter((r) => r.senderId === me.id || r.receiverId === me.id),
    };
  }

  async deleteAccount(password: string): Promise<void> {
    const db0 = this.load();
    const me0 = this.requireUser(db0);
    if ((await hashPassword(password, me0.salt)) !== me0.passwordHash) throw new GameError("bad_credentials");
    await this.locked(() => {
      const db = this.load();
      const id = me0.id;
      delete db.users[id];
      delete db.goals[id];
      delete db.records[id];
      delete db.scores[id];
      delete db.processed[id];
      db.ledger = db.ledger.filter((l) => l.userId !== id);
      db.friendRequests = db.friendRequests.filter((r) => r.senderId !== id && r.receiverId !== id);
      db.blessings = db.blessings.filter((b) => b.from !== id && b.to !== id);
      this.save(db);
    });
    await this.signOut();
  }

  // ---------- demo helpers ----------

  demo = {
    /** Cheat mode for demos: set building levels directly, free. Logged in the ledger as "cheat:<building>". */
    setBuildingLevels: async (levels: Record<BuildingType, number>): Promise<void> => {
      if (!levels || !validLevels(levels)) throw new GameError("invalid_input");
      await this.mutate(null, (db, user) => {
        for (const b of ["hall", "mine", "array"] as const) {
          if (user.buildings[b].level !== levels[b]) {
            user.buildings[b].level = levels[b];
            this.ledger(db, user, "cheat:" + b, "level", levels[b], "cheat");
          }
        }
      });
    },

    /** Cheat mode for demos: show a companion form by moving the realm (lifetime points offset). Logged as "cheat:realm". */
    setCompanionForm: async (form: number | null): Promise<void> => {
      if (form !== null && !(Number.isInteger(form) && form >= 1 && form <= REALMS.length)) throw new GameError("invalid_input");
      await this.mutate(null, (db, user) => {
        if (form === null) {
          delete user.cheatPoints;
          this.ledger(db, user, "cheat:realm", "realm", 0, "cheat");
          return;
        }
        user.cheatPoints = REALMS[form - 1].min - this.realPoints(db, user.id);
        if (!user.cheatPoints) delete user.cheatPoints;
        this.ledger(db, user, "cheat:realm", "realm", form, "cheat");
      });
    },

    /** Moves the simulated clock (for the whole browser) so graders can test "next day" rules. */
    advanceDays: async (days: number): Promise<void> => {
      await this.locked(() => {
        const db = this.load();
        db.demoDayOffset = Math.max(0, db.demoDayOffset + days);
        this.save(db);
      });
      this.listeners.forEach((l) => l());
    },

    /** Creates a bot cultivator with some practice this week and befriends the current user. */
    createDemoFriend: async (): Promise<string> => {
      const names = ["BambooHermit", "CloudWanderer", "CraneChild", "BreezeSage", "MoonlitImmortal", "RainListener"];
      return this.locked(() => {
        const db = this.load();
        const me = this.requireUser(db);
        const taken = new Set(Object.values(db.users).map((u) => u.usernameLower));
        let name = names[Math.floor(Math.random() * names.length)];
        for (let i = 2; taken.has(name.toLowerCase()); i++) name = names[i % names.length] + i;
        const levels = { hall: 1 + Math.floor(Math.random() * 3), mine: 1, array: 1 };
        levels.mine = Math.min(4, levels.hall + Math.floor(Math.random() * 2));
        levels.array = Math.min(4, levels.hall + Math.floor(Math.random() * 2));
        const bot: UserRow = {
          id: uid(),
          username: name,
          usernameLower: name.toLowerCase(),
          salt: "",
          passwordHash: "!",
          timezone: LEADERBOARD_TZ,
          createdAt: this.now(db),
          balances: { stone: 80, qi: 60, wen: 10 },
          buildings: {
            hall: { level: levels.hall, pendingScaled: 0 },
            mine: { level: levels.mine, pendingScaled: 0 },
            array: { level: levels.array, pendingScaled: 0 },
          },
          decorations: DECORATION_CATALOG.slice(0, 1 + Math.floor(Math.random() * 4)).map((d, i) => ({
            id: uid(),
            itemId: d.id,
            slot: i + 1,
          })),
          isDemo: true,
          sectName: `${name}'s Sect`,
          foxName: ["Pebble", "Mochi", "Comet", "Moonbeam"][Math.floor(Math.random() * 4)],
          companion: (["turtle", "fox", "horse", "rabbit"] as CompanionId[])[Math.floor(Math.random() * 4)],
        };
        db.users[bot.id] = bot;
        const today = localDate(this.now(db), LEADERBOARD_TZ);
        const scores: Record<string, DailyScore> = {};
        for (const d of weekDates(today)) {
          if (d > today) break;
          scores[d] = { wellness: 20 + Math.floor(Math.random() * 31), study: Math.floor(Math.random() * 11) };
        }
        db.scores[bot.id] = scores;
        db.friendRequests.push({ id: uid(), senderId: bot.id, receiverId: me.id, status: "accepted", createdAt: this.now(db) });
        this.save(db);
        return name;
      });
    },
  };
}
