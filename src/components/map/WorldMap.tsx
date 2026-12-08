/**
 * The explorable sect map (proposal-v2 §3): drag to pan, pinch / wheel / buttons
 * to zoom, gentle momentum, camera memory per page. Every place is tappable;
 * painted art replaces the SVG placeholders automatically.
 */
import { memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SvgArt, artUrl, hasArt } from "../../art";
import type { BuildingType, Category, CompanionId } from "../../game/types";
import { Decoration } from "../Decorations";
import { Cloud, INK, Terrain } from "./Terrain";
import { PlaceFallback } from "./PlaceArt";
import { SCENERY, SceneryArt, type SceneryItem } from "./Scenery";
import { ISLAND_ART_BOX, PLACES, PLACE_BY_ID, SLOTS, SLOT_WIDTH, WORLD, placeCenter, type PlaceDef, type PlaceId } from "./layout";
import { Wisps } from "./Wisps";
import type { Flow } from "../../fx/flows";
import type { Pt } from "./geometry";
import { LevelPips } from "./buildings";
import { WardrobeLayer } from "../WardrobeArt";
import { PerchedCranes } from "./PaperCrane";
import { GLOW_PLACES, MapLifeDefs, PlaceAmbience, PlaceGlow, Walker, WalkerGlows, walkers } from "./MapLife";

export type TimeOfDay = "day" | "dusk" | "night";

export function timeOfDay(hour: number): TimeOfDay {
  if (hour >= 6 && hour < 17) return "day";
  if (hour >= 17 && hour < 19) return "dusk";
  return "night";
}

export interface WorldMapProps {
  levels: Record<BuildingType, number>;
  /** slot → decoration item id */
  decorations: Record<number, string>;
  pending?: Partial<Record<"mine" | "array", number>>;
  time?: TimeOfDay;
  /** Habits already logged today (places for unlogged habits get a soft sparkle). */
  logged?: Partial<Record<Category, boolean>>;
  upgradable?: PlaceId[];
  onSelect?: (id: PlaceId) => void;
  /** Garden placement mode: slot markers become the only tappable things. */
  slotMode?: { onPick: (slot: number) => void };
  focus?: PlaceId | "slots" | "island";
  /** sessionStorage key to remember the camera between visits. */
  cameraKey?: string;
  className?: string;
  title?: string;
  /** Overlays (HUD chips, buttons) drawn on top of the map. */
  children?: ReactNode;
  showControls?: boolean;
  /** Where the zoom buttons sit (Tailwind position classes). */
  controlsClassName?: string;
  /** Starting zoom when focusing a place (default 0.9, phones 0.78). */
  zoom?: number;
  /** Background mode: no gestures, no controls, not focusable. */
  still?: boolean;
  /** Pulse a ring and bouncing arrow over this place (tutorial). */
  highlight?: PlaceId;
  /** Re-centre the camera on this place whenever it changes. */
  flyTo?: PlaceId;
  /** The player's companion, drawn beside the Companion Lodge (with any worn wardrobe items). */
  companion?: { kind: CompanionId; stage: number; worn?: string[] };
  /** Habits whose goal is met today: their places shimmer for the rest of the day. */
  met?: Partial<Record<Category, boolean>>;
  /** Reward wisps to play (habit place → Mine/Array); `onFlowDone` removes each when it lands. */
  flows?: Flow[];
  onFlowDone?: (id: number) => void;
  /** Paper cranes (blessings) received today, perched by the Companion Lodge (F8). */
  cranes?: number;
  /** Extra SVG drawn in world coordinates on top of the map (e.g. a crane in flight). */
  overlay?: ReactNode;
}

/** Where the companion stands beside the Companion Lodge (world units). */
export function companionSpot(): Pt {
  const lodge = PLACE_BY_ID.fox;
  return [lodge.anchor[0] + lodge.width * 0.55, lodge.anchor[1] + 40];
}

interface Cam {
  x: number;
  y: number;
  z: number;
}

const Z_MIN = 0.5;
const Z_MAX = 2.4;
/** World units visible vertically at zoom 1. */
const BASE_VIEW_H = 1500;

const SKY: Record<TimeOfDay, string> = {
  day: "linear-gradient(180deg,#a6d6f6 0%,#b1ddfb 50%,#c9e8f5 100%)",
  dusk: "linear-gradient(180deg,#f0a98a 0%,#f6cfae 50%,#f3e3cf 100%)",
  night: "linear-gradient(180deg,#1a2142 0%,#283058 55%,#3a3f62 100%)",
};

function focusCam(focus: WorldMapProps["focus"], size: { w: number; h: number }, zoom?: number): Cam {
  const fit = Math.max(size.h / BASE_VIEW_H, size.w / (WORLD.w + 100));
  if (focus === "island") {
    const z = Math.min(1.2, Math.max(Z_MIN, size.w / (fit * 2750), size.h / (fit * 1900)) );
    return { x: 1536, y: 1250, z: Math.min(z, size.w / (fit * 2750)) || 1 };
  }
  if (focus === "slots") return { x: 1640, y: 1430, z: Math.max(Z_MIN, Math.min(1.1, size.w / (fit * 1700))) };
  const p = focus ? PLACE_BY_ID[focus] : PLACE_BY_ID.training;
  const [x, y] = placeCenter(p);
  // phones start a little zoomed out so a few neighbours are visible too
  return { x, y: y - 60, z: zoom ?? (size.w < 640 ? 0.78 : 0.9) };
}

/** Point a remembered camera (see `cameraKey`) at a place, keeping its zoom. */
export function centerCameraOn(cameraKey: string, id: PlaceId) {
  try {
    const raw = sessionStorage.getItem(`map-cam:${cameraKey}`);
    const prev = raw ? (JSON.parse(raw) as Cam) : null;
    const [x, y] = placeCenter(PLACE_BY_ID[id]);
    sessionStorage.setItem(`map-cam:${cameraKey}`, JSON.stringify({ x, y, z: prev?.z ?? 0.9 }));
  } catch {
    /* storage unavailable: the map just opens on its default view */
  }
}

export function WorldMap(props: WorldMapProps) {
  const { time = "day", cameraKey, focus = "hall", className = "", title, children, still = false, highlight, flyTo } = props;
  const showControls = (props.showControls ?? true) && !still;
  const ref = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [cam, setCam] = useState<Cam | null>(null);
  const camRef = useRef<Cam | null>(null);
  camRef.current = cam;

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    setSize({ w: el.clientWidth, h: el.clientHeight });
    return () => ro.disconnect();
  }, []);

  const fit = size.h ? Math.max(size.h / BASE_VIEW_H, size.w / (WORLD.w + 100)) : 1;

  const clamp = useCallback(
    (c: Cam): Cam => {
      const z = Math.min(Z_MAX, Math.max(Z_MIN, c.z));
      const vw = size.w / (fit * z);
      const vh = size.h / (fit * z);
      const margin = 260;
      const x = vw >= WORLD.w + 2 * margin ? WORLD.w / 2 : Math.min(WORLD.w + margin - vw / 2, Math.max(vw / 2 - margin, c.x));
      const y = vh >= WORLD.h + 2 * margin ? WORLD.h / 2 : Math.min(WORLD.h + margin - vh / 2, Math.max(vh / 2 - margin, c.y));
      return { x, y, z };
    },
    [size.w, size.h, fit],
  );

  // initial camera: remembered, else the requested focus
  useEffect(() => {
    if (!size.w || cam) return;
    let start: Cam | null = null;
    if (cameraKey) {
      try {
        const raw = sessionStorage.getItem(`map-cam:${cameraKey}`);
        if (raw) start = JSON.parse(raw) as Cam;
      } catch {
        /* storage unavailable */
      }
    }
    setCam(clamp(start ?? focusCam(focus, size, props.zoom)));
  }, [size, cam, cameraKey, focus, clamp]);

  // keep the camera valid when the container resizes
  useEffect(() => {
    if (cam) setCam((c) => (c ? clamp(c) : c));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [size.w, size.h]);

  const remember = useCallback(
    (c: Cam) => {
      if (!cameraKey) return;
      try {
        sessionStorage.setItem(`map-cam:${cameraKey}`, JSON.stringify(c));
      } catch {
        /* ignore */
      }
    },
    [cameraKey],
  );
  useEffect(() => {
    if (!cam) return;
    const t = setTimeout(() => remember(cam), 200);
    return () => clearTimeout(t);
  }, [cam, remember]);

  // ---------- gestures ----------
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const gesture = useRef({ moved: 0, vx: 0, vy: 0, lastT: 0, pinch: 0, suppress: false, raf: 0 });

  const zoomAt = useCallback(
    (factor: number, px: number, py: number) => {
      setCam((c) => {
        if (!c) return c;
        const z2 = Math.min(Z_MAX, Math.max(Z_MIN, c.z * factor));
        const wx = c.x + (px - size.w / 2) / (fit * c.z);
        const wy = c.y + (py - size.h / 2) / (fit * c.z);
        return clamp({ x: wx - (px - size.w / 2) / (fit * z2), y: wy - (py - size.h / 2) / (fit * z2), z: z2 });
      });
    },
    [size.w, size.h, fit, clamp],
  );

  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("[data-map-ui]")) return;
    cancelAnimationFrame(gesture.current.raf);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    gesture.current.moved = 0;
    gesture.current.vx = gesture.current.vy = 0;
    gesture.current.lastT = performance.now();
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      gesture.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
    const move = (ev: PointerEvent) => {
      const prev = pointers.current.get(ev.pointerId);
      if (!prev) return;
      const dx = ev.clientX - prev.x;
      const dy = ev.clientY - prev.y;
      pointers.current.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pointers.current.size === 2) {
        const [a, b] = [...pointers.current.values()];
        const d = Math.hypot(a.x - b.x, a.y - b.y);
        const rect = ref.current!.getBoundingClientRect();
        if (gesture.current.pinch > 0) zoomAt(d / gesture.current.pinch, (a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top);
        gesture.current.pinch = d;
        gesture.current.moved += 10;
        return;
      }
      gesture.current.moved += Math.abs(dx) + Math.abs(dy);
      const now = performance.now();
      const dt = Math.max(1, now - gesture.current.lastT);
      gesture.current.lastT = now;
      setCam((c) => {
        if (!c) return c;
        gesture.current.vx = (-dx / (fit * c.z) / dt) * 16;
        gesture.current.vy = (-dy / (fit * c.z) / dt) * 16;
        return clamp({ ...c, x: c.x - dx / (fit * c.z), y: c.y - dy / (fit * c.z) });
      });
    };
    const up = (ev: PointerEvent) => {
      pointers.current.delete(ev.pointerId);
      if (pointers.current.size < 2) gesture.current.pinch = 0;
      if (pointers.current.size === 0) {
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", up);
        if (gesture.current.moved > 8) gesture.current.suppress = true;
        // momentum
        const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        if (!reduce && Math.hypot(gesture.current.vx, gesture.current.vy) > 2) {
          const step = () => {
            gesture.current.vx *= 0.9;
            gesture.current.vy *= 0.9;
            setCam((c) => (c ? clamp({ ...c, x: c.x + gesture.current.vx, y: c.y + gesture.current.vy }) : c));
            if (Math.hypot(gesture.current.vx, gesture.current.vy) > 0.5) gesture.current.raf = requestAnimationFrame(step);
          };
          gesture.current.raf = requestAnimationFrame(step);
        }
      }
    };
    if (pointers.current.size === 1) {
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", up);
      window.addEventListener("pointercancel", up);
    }
  };

  // tutorial / deep links: glide to a place
  useEffect(() => {
    if (!flyTo || !size.w) return;
    const [x, y] = placeCenter(PLACE_BY_ID[flyTo]);
    setCam((c) => clamp({ x, y, z: c?.z ?? 0.9 }));
  }, [flyTo, size.w, size.h, clamp]);

  useEffect(() => {
    const el = ref.current;
    if (!el || still) return;
    const wheel = (e: WheelEvent) => {
      if ((e.target as Element).closest("[data-map-ui]")) return;
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - rect.left, e.clientY - rect.top);
    };
    el.addEventListener("wheel", wheel, { passive: false });
    return () => el.removeEventListener("wheel", wheel);
  }, [zoomAt, still]);

  const onClickCapture = (e: React.MouseEvent) => {
    if (gesture.current.suppress) {
      gesture.current.suppress = false;
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.target !== ref.current) return;
    const step = 140 / (cam?.z ?? 1);
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (moves[e.key]) {
      e.preventDefault();
      setCam((c) => (c ? clamp({ ...c, x: c.x + moves[e.key][0], y: c.y + moves[e.key][1] }) : c));
    } else if (e.key === "+" || e.key === "=") zoomAt(1.2, size.w / 2, size.h / 2);
    else if (e.key === "-") zoomAt(1 / 1.2, size.w / 2, size.h / 2);
  };

  const { onSelect } = props;
  const select = useCallback(
    (id: PlaceId) => {
      const c = camRef.current;
      if (c) {
        const [x, y] = placeCenter(PLACE_BY_ID[id]);
        remember({ ...c, x, y });
      }
      onSelect?.(id);
    },
    [onSelect, remember],
  );

  const world = useMemo(
    () => (
      <World
        levels={props.levels}
        decorations={props.decorations}
        pending={props.pending}
        time={time}
        logged={props.logged}
        upgradable={props.upgradable}
        onSelect={onSelect ? select : undefined}
        slotMode={props.slotMode}
        highlight={highlight}
        labels={!still}
        companion={props.companion}
        met={props.met}
        cranes={props.cranes}
      />
    ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [props.levels.hall, props.levels.mine, props.levels.array, JSON.stringify(props.decorations), JSON.stringify(props.pending), time, JSON.stringify(props.logged), JSON.stringify(props.upgradable), !!onSelect, select, props.slotMode, highlight, still, props.companion?.kind, props.companion?.stage, (props.companion?.worn ?? []).join(","), JSON.stringify(props.met), props.cranes],
  );

  const viewBox = cam && size.w ? (() => {
    const vw = size.w / (fit * cam.z);
    const vh = size.h / (fit * cam.z);
    return `${(cam.x - vw / 2).toFixed(1)} ${(cam.y - vh / 2).toFixed(1)} ${vw.toFixed(1)} ${vh.toFixed(1)}`;
  })() : `0 0 ${WORLD.w} ${WORLD.h}`;

  return (
    <div
      ref={ref}
      className={`relative select-none overflow-hidden outline-none ${still ? "map-still" : ""} ${className}`}
      style={{ background: SKY[time], touchAction: still ? "auto" : "none", cursor: still ? "default" : "grab" }}
      onPointerDown={still ? undefined : onPointerDown}
      onClickCapture={onClickCapture}
      onKeyDown={still ? undefined : onKeyDown}
      tabIndex={still ? -1 : 0}
      aria-hidden={still || undefined}
      aria-label={still ? undefined : `${title ?? "Sect map (宗门)"} — drag to explore, + and − to zoom`}
      data-world-map
    >
      {size.w > 0 && (
        <>
          {/* the sky stays put while the island (everything else) gently floats in front of it */}
          <svg viewBox={viewBox} width={size.w} height={size.h} className="absolute inset-0 block" aria-hidden="true">
            <WorldSky time={time} />
          </svg>
          <svg viewBox={viewBox} width={size.w} height={size.h} className={`absolute inset-0 block ${still ? "" : "island-float"}`} role="img" aria-label={title ?? "Sect map (宗门)"}>
            <MapDefs />
            {world}
            {!!props.flows?.length && <Wisps flows={props.flows} onDone={props.onFlowDone} />}
            {props.overlay}
          </svg>
        </>
      )}
      {showControls && (
        <div data-map-ui className={`absolute z-10 flex flex-col gap-1.5 ${props.controlsClassName ?? "bottom-3 right-3"}`}>
          <MapButton label="Zoom in (放大)" onClick={() => zoomAt(1.25, size.w / 2, size.h / 2)}>
            +
          </MapButton>
          <MapButton label="Zoom out (缩小)" onClick={() => zoomAt(1 / 1.25, size.w / 2, size.h / 2)}>
            −
          </MapButton>
          <MapButton label="Center (回到中心)" onClick={() => setCam(clamp(focusCam("island", size)))}>
            ⌖
          </MapButton>
        </div>
      )}
      {children && <div data-map-ui className="pointer-events-none absolute inset-0 z-10 [&>*]:pointer-events-auto">{children}</div>}
    </div>
  );
}

function MapButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid h-11 w-11 place-items-center rounded-full border-2 border-[#3b2a20] bg-paper-50/95 text-xl font-black text-ink-900 shadow-md hover:bg-white"
    >
      {children}
    </button>
  );
}

/** Sky in world space, so night shading can cover it evenly; sun/moon drawn on top. */
function WorldSky({ time }: { time: TimeOfDay }) {
  // with the painted island, the daytime sky matches the painting's own blue so the feathered edge disappears
  const painted = hasArt("map/island-base");
  const stops: Record<TimeOfDay, [string, string, string]> = {
    day: painted ? ["#a6d6f6", "#b1ddfb", "#bfe3fb"] : ["#9fd8ee", "#cdeaf2", "#e9f3ea"],
    dusk: ["#ee9f80", "#f6cfae", "#f3e3cf"],
    night: ["#3a4a8a", "#5a6aa8", "#7a82b0"],
  };
  const [a, b, c] = stops[time];
  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id={`sky-${time}`} gradientUnits="userSpaceOnUse" x1="0" y1="-700" x2="0" y2="2600">
          <stop offset="0" stopColor={a} />
          <stop offset="0.5" stopColor={b} />
          <stop offset="1" stopColor={c} />
        </linearGradient>
      </defs>
      <rect x={-4000} y={-4000} width={WORLD.w + 8000} height={WORLD.h + 8000} fill={`url(#sky-${time})`} />
      {time !== "night" && <circle cx={2820} cy={140} r={time === "dusk" ? 130 : 110} fill={time === "dusk" ? "#f08a5d" : "#fffbe6"} opacity={0.9} />}
      <g opacity={time === "night" ? 0.35 : 0.8} className="drift-slow">
        <Cloud x={420} y={150} s={1.3} />
        <Cloud x={2200} y={60} s={1.0} />
      </g>
    </g>
  );
}

function NightSky() {
  return (
    <g pointerEvents="none">
      {Array.from({ length: 90 }, (_, i) => (
        <circle key={i} cx={-300 + ((i * 547) % 3700)} cy={-300 + ((i * 211) % 700)} r={i % 6 === 0 ? 6 : 3.5} fill="#fff" opacity={0.75} className={i % 5 === 0 ? "twinkle" : undefined} />
      ))}
      <circle cx={2820} cy={150} r={105} fill="#fbf3d5" />
      <circle cx={2862} cy={120} r={92} fill="#28305e" opacity={0.18} />
    </g>
  );
}

function MapDefs() {
  return (
    <defs>
      <MapLifeDefs />
      <radialGradient id="metGlow">
        <stop offset="0" stopColor="#fff7c8" stopOpacity="0.85" />
        <stop offset="0.6" stopColor="#ffe27a" stopOpacity="0.35" />
        <stop offset="1" stopColor="#ffd54a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="wispGlow">
        <stop offset="0" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="0.35" stopColor="#fff4b8" stopOpacity="0.95" />
        <stop offset="1" stopColor="#ffd54a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="glowJade">
        <stop offset="0" stopColor="#d8fff0" stopOpacity="0.95" />
        <stop offset="1" stopColor="#5fe0b0" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="glowGold">
        <stop offset="0" stopColor="#fff3c4" stopOpacity="0.9" />
        <stop offset="1" stopColor="#f3c34a" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lantern">
        <stop offset="0" stopColor="#ffe2a8" stopOpacity="0.9" />
        <stop offset="1" stopColor="#ff9a3c" stopOpacity="0" />
      </radialGradient>
      <radialGradient id="lanternGlow">
        <stop offset="0" stopColor="#ffe9b0" stopOpacity="0.95" />
        <stop offset="1" stopColor="#ffa040" stopOpacity="0" />
      </radialGradient>
    </defs>
  );
}

// ---------------------------------------------------------------- world content

/** Painted island background when `map/island-base` exists, otherwise the code-drawn terrain. */
function IslandBase({ night }: { night: boolean }) {
  const url = artUrl("map/island-base");
  if (!url) return <Terrain night={night} />;
  const b = ISLAND_ART_BOX;
  // The painting is opaque with its own sky: feather all four edges so it melts into the world sky.
  return (
    <g pointerEvents="none">
      <defs>
        <linearGradient id="islandFadeX" x1="0" x2="1" y1="0" y2="0">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.08" stopColor="#fff" />
          <stop offset="0.92" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <linearGradient id="islandFadeY" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#000" />
          <stop offset="0.07" stopColor="#fff" />
          <stop offset="0.95" stopColor="#fff" />
          <stop offset="1" stopColor="#000" />
        </linearGradient>
        <mask id="islandMaskX" maskUnits="userSpaceOnUse" x={b.x} y={b.y} width={b.w} height={b.h}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="url(#islandFadeX)" />
        </mask>
        <mask id="islandMaskY" maskUnits="userSpaceOnUse" x={b.x} y={b.y} width={b.w} height={b.h}>
          <rect x={b.x} y={b.y} width={b.w} height={b.h} fill="url(#islandFadeY)" />
        </mask>
      </defs>
      <g mask="url(#islandMaskY)">
        <image href={url} x={b.x} y={b.y} width={b.w} height={b.h} preserveAspectRatio="none" mask="url(#islandMaskX)" data-island-art />
      </g>
    </g>
  );
}

type Item =
  | { y: number; kind: "place"; p: PlaceDef }
  | { y: number; kind: "slot"; slot: number }
  | { y: number; kind: "scenery"; s: SceneryItem }
  | { y: number; kind: "companion" }
  | { y: number; kind: "walker"; w: ReturnType<typeof walkers>[number] };

const World = memo(function World({
  levels,
  decorations,
  pending = {},
  time,
  logged = {},
  upgradable = [],
  onSelect,
  slotMode,
  highlight,
  labels = true,
  companion,
  met = {},
  cranes = 0,
}: Omit<WorldMapProps, "focus" | "cameraKey" | "className" | "title" | "children" | "showControls" | "still" | "flyTo" | "controlsClassName" | "zoom" | "flows" | "onFlowDone" | "overlay"> & { time: TimeOfDay; labels?: boolean }) {
  const night = time === "night";
  const interactive = !!onSelect && !slotMode;
  const locked = (p: PlaceDef) => (p.unlockHall ?? 0) > levels.hall;
  // the living map (disciples, place effects) — not on still backdrops or during garden placement
  const life = labels && !slotMode;
  const glows = useRef(new Map<number, SVGGElement>());

  const companionAt = companionSpot();
  const items: Item[] = [
    ...(companion ? [{ y: companionAt[1], kind: "companion" as const }] : []),
    ...PLACES.map((p) => ({ y: p.anchor[1], kind: "place" as const, p })),
    ...Object.entries(SLOTS).map(([s, [, y]]) => ({ y, kind: "slot" as const, slot: Number(s) })),
    ...SCENERY.map((s) => ({ y: s.at[1], kind: "scenery" as const, s })),
    // the living map: disciples on the paths (not on still backdrops or during garden placement)
    ...(life ? walkers(night).map((w) => ({ y: w.z, kind: "walker" as const, w })) : []),
  ].sort((a, b) => a.y - b.y);

  const levelOf = (p: PlaceDef) => (p.id === "hall" || p.id === "mine" || p.id === "array" ? levels[p.id] : 1);

  return (
    <g>
      <IslandBase night={night} />

      {/* goal met today: a warm glow on the ground under that habit's place */}
      {PLACES.filter((p) => p.habit && met[p.habit] && !locked(p)).map((p) => (
        <ellipse
          key={`met-${p.id}`}
          cx={p.anchor[0]}
          cy={p.anchor[1] - p.width * 0.12}
          rx={p.width * 0.62}
          ry={p.width * 0.28}
          fill="url(#metGlow)"
          className="shimmer"
          pointerEvents="none"
          data-met={p.id}
        />
      ))}

      {items.map((it) => {
        if (it.kind === "companion" && companion)
          return (
            <g key="companion" pointerEvents="none" className={labels ? "stroll" : undefined} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }} data-companion={companion.kind}>
              <g className={labels ? "stroll-face" : undefined} style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }}>
                <g className="breathe" style={{ transformBox: "fill-box" }}>
                  <SvgArt id={`companions/${companion.kind}-${companion.stage}`} x={companionAt[0]} y={companionAt[1]} width={150} />
                  {companion.worn?.length ? (
                    <g transform={`translate(${companionAt[0] - 75} ${companionAt[1] - 150}) scale(1.5)`}>
                      <WardrobeLayer kind={companion.kind} stage={companion.stage} worn={companion.worn} />
                    </g>
                  ) : null}
                </g>
              </g>
            </g>
          );
        if (it.kind === "companion") return null;
        if (it.kind === "walker") return <Walker key={`w${it.w.i}-${night}`} pts={it.w.pts} i={it.w.i} look={it.w.look} art={it.w.art} glows={glows.current} />;
        if (it.kind === "scenery")
          return (
            <g key={`s${it.s.at.join(",")}`} pointerEvents="none">
              <SceneryArt item={it.s} night={night} />
            </g>
          );
        if (it.kind === "slot") {
          const [x, y] = SLOTS[it.slot];
          const item = decorations[it.slot];
          if (!item) return null;
          return (
            <g key={`d${it.slot}`} pointerEvents="none">
              <SvgArt
                id={`decorations/${item}`}
                x={x}
                y={y + 10}
                width={SLOT_WIDTH}
                fallback={
                  <g transform={`translate(${x} ${y}) scale(1.5)`}>
                    <Decoration itemId={item} x={0} y={0} />
                  </g>
                }
              />
            </g>
          );
        }
        const p = it.p;
        if (locked(p)) return null;
        const [x, y] = p.anchor;
        const level = levelOf(p);
        const key = p.art.startsWith("buildings/") ? `${p.art}-${level}` : p.art;
        const tap = () => onSelect?.(p.id);
        return (
          <g
            key={p.id}
            data-hotspot={p.id}
            className={interactive ? "hotspot" : undefined}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? `${p.name.en} (${p.name.zh})` : undefined}
            onClick={interactive ? tap : undefined}
            onKeyDown={interactive ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), tap()) : undefined}
            pointerEvents={interactive ? undefined : "none"}
          >
            <ellipse cx={x} cy={y - p.width * 0.33} rx={p.width * 0.48} ry={p.width * 0.4} fill="transparent" />
            {hasArt(key) ? (
              <g>
                <SvgArt id={key} x={x} y={y} width={p.width} />
                {(p.id === "hall" || p.id === "mine" || p.id === "array") && <g transform={`translate(${x} ${y - 6}) scale(2.2)`}><LevelPips x={0} y={0} level={level} /></g>}
                {/* by day a place's own light sits with the place, under disciples walking in front (at night it's drawn above the shade) */}
                {life && !night && <PlaceGlow id={p.id} levels={levels} night={false} />}
              </g>
            ) : (
              <g transform={`translate(${x} ${y})`}>
                <PlaceFallback id={p.id} level={level} width={p.width} night={night} />
              </g>
            )}
          </g>
        );
      })}

      {/* the living map: small effects on the places */}
      {life && <PlaceAmbience night={night} locked={(id) => locked(PLACE_BY_ID[id])} />}

      {night && <rect x={-4000} y={-4000} width={WORLD.w + 8000} height={WORLD.h + 8000} fill="#0f1738" opacity={0.48} pointerEvents="none" />}
      {time === "dusk" && <rect x={-4000} y={-4000} width={WORLD.w + 8000} height={WORLD.h + 8000} fill="#f08a5d" opacity={0.16} pointerEvents="none" />}
      {night && <NightSky />}
      {night &&
        SCENERY.filter((s) => s.kind === "lantern").map((s) => (
          <circle key={`g${s.at.join(",")}`} cx={s.at[0]} cy={s.at[1] - 52} r={46} fill="url(#lanternGlow)" pointerEvents="none" className="flicker" style={{ transformBox: "fill-box", transformOrigin: "50% 50%" }} />
        ))}
      {/* light sources shine through the night shade */}
      {life && night && GLOW_PLACES.filter((id) => !locked(PLACE_BY_ID[id])).map((id) => <PlaceGlow key={`glow-${id}`} id={id} levels={levels} night />)}
      {life && <WalkerGlows night={night} registry={glows.current} />}

      {/* clouds over areas the Sect Hall hasn't unlocked yet */}
      {PLACES.filter(locked).map((p) => {
        const [x, y] = p.anchor;
        const s = p.width / 260;
        return (
          <g key={`lock-${p.id}`} data-locked={p.id} onClick={interactive ? () => onSelect?.(p.id) : undefined} className={interactive ? "hotspot" : undefined} pointerEvents={interactive ? undefined : "none"}>
            {interactive && hasArt("map/cloud-fog") && (
              <ellipse cx={x} cy={y - 98 * s} rx={195 * s} ry={112 * s} fill="transparent" pointerEvents="all" />
            )}
            <SvgArt
              id="map/cloud-fog"
              x={x}
              y={y + 100 * s}
              width={400 * s}
              fallback={
                <>
                  <Cloud x={x - 60 * s} y={y - 120 * s} s={0.9 * s} />
                  <Cloud x={x + 70 * s} y={y - 70 * s} s={0.8 * s} />
                  <Cloud x={x} y={y - 10 * s} s={1.05 * s} />
                </>
              }
            />
          </g>
        );
      })}

      {/* goal met today: sparkles over the place */}
      {PLACES.filter((p) => p.habit && met[p.habit] && !locked(p)).map((p) => (
        <MetSparkles key={`ms-${p.id}`} p={p} />
      ))}

      {labels && !night && <Cranes />}
      {cranes > 0 && !slotMode && <PerchedCranes at={companionAt} count={cranes} />}

      {/* name plaques on top of everything */}
      {PLACES.map((p) => (
        <Plaque
          key={`pl-${p.id}`}
          p={p}
          night={night}
          locked={locked(p)}
          sparkle={!!p.habit && !logged[p.habit] && !locked(p)}
          upgrade={upgradable.includes(p.id)}
          onClick={interactive ? () => onSelect?.(p.id) : undefined}
          hidden={!!slotMode || !labels}
        />
      ))}

      {highlight && !slotMode && <Highlight p={PLACE_BY_ID[highlight]} />}

      {(["mine", "array"] as const).map((b) =>
        (pending[b] ?? 0) > 0 && !slotMode && labels ? <PendingBadge key={b} p={PLACE_BY_ID[b]} amount={pending[b]!} /> : null,
      )}

      {slotMode &&
        Object.entries(SLOTS).map(([s, [x, y]]) => {
          const slot = Number(s);
          const filled = !!decorations[slot];
          return (
            <g key={`sm${s}`} data-slot={s}>
              <g
                role="button"
                tabIndex={0}
                aria-label={`Spot ${slot} (位置 ${slot})`}
                className="hotspot"
                onClick={() => slotMode.onPick(slot)}
                onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && slotMode.onPick(slot)}
              >
                <ellipse cx={x} cy={y - 50} rx={100} ry={95} fill="transparent" />
                <polygon
                  points={`${x - 85},${y} ${x},${y - 42} ${x + 85},${y} ${x},${y + 42}`}
                  fill={filled ? "rgba(255,255,255,.2)" : "rgba(255,250,230,.65)"}
                  stroke={INK}
                  strokeWidth={5}
                  strokeDasharray={filled ? undefined : "14 10"}
                />
                <circle cx={x + 72} cy={y - 52} r={26} fill="#c8402b" stroke={INK} strokeWidth={4} />
                <text x={x + 72} y={y - 42} textAnchor="middle" fontSize="30" fontWeight="800" fill="#fff">
                  {slot}
                </text>
              </g>
            </g>
          );
        })}
    </g>
  );
});

function Plaque({
  p,
  night,
  locked,
  sparkle,
  upgrade,
  onClick,
  hidden,
}: {
  p: PlaceDef;
  night: boolean;
  locked: boolean;
  sparkle: boolean;
  upgrade: boolean;
  onClick?: () => void;
  hidden: boolean;
}) {
  if (hidden) return null;
  const [x, ay] = p.anchor;
  const y = ay + 26;
  const sub = locked ? `🔒 Hall Lv.${p.unlockHall}` : `(${p.name.zh})`;
  const w = Math.max(p.name.en.length * 17 + 44, sub.length * 20 + 40);
  return (
    <g onClick={onClick} className={onClick ? "hotspot" : undefined} pointerEvents={onClick ? undefined : "none"} data-plaque={p.id}>
      <rect x={x - w / 2} y={y} width={w} height={74} rx={14} fill={night ? "#2b2118" : "#5a3a24"} stroke={INK} strokeWidth={5} />
      <rect x={x - w / 2 + 6} y={y + 6} width={w - 12} height={62} rx={10} fill="none" stroke="#e9c25a" strokeWidth={2.5} opacity={0.9} />
      <text x={x} y={y + 36} textAnchor="middle" fontSize="31" fontWeight="800" fill="#fff4d6" className="font-serif">
        {p.name.en}
      </text>
      <text x={x} y={y + 62} textAnchor="middle" fontSize="21" fill="#f3d98b" lang="zh">
        {sub}
      </text>
      {sparkle && (
        <g className="pulse">
          <circle cx={x + w / 2 - 4} cy={y + 4} r={18} fill="#fff7d6" stroke={INK} strokeWidth={4} />
          <text x={x + w / 2 - 4} y={y + 13} textAnchor="middle" fontSize="24" fill="#c99a2e">
            ✦
          </text>
        </g>
      )}
      {upgrade && (
        <g>
          <circle cx={x - w / 2 + 4} cy={y + 4} r={18} fill="#2f9a6c" stroke={INK} strokeWidth={4} />
          <text x={x - w / 2 + 4} y={y + 13} textAnchor="middle" fontSize="24" fontWeight="900" fill="#fff">
            ↑
          </text>
        </g>
      )}
    </g>
  );
}

/** Tutorial pointer: a pulsing gold ring on the ground and a bouncing arrow above. */
function Highlight({ p }: { p: PlaceDef }) {
  const [x, y] = p.anchor;
  const top = y - p.width * (p.tall ?? 0.95) - 130;
  return (
    <g pointerEvents="none" data-highlight={p.id}>
      <ellipse cx={x} cy={y - p.width * 0.12} rx={p.width * 0.55} ry={p.width * 0.26} fill="none" stroke="#ffd54a" strokeWidth={14} className="pulse" />
      <ellipse cx={x} cy={y - p.width * 0.12} rx={p.width * 0.55} ry={p.width * 0.26} fill="none" stroke={INK} strokeWidth={4} strokeDasharray="20 16" />
      <g className="bob">
        <path d={`M${x - 46},${top} L${x + 46},${top} L${x + 46},${top + 44} L${x + 80},${top + 44} L${x},${top + 110} L${x - 80},${top + 44} L${x - 46},${top + 44} Z`} fill="#ffd54a" stroke={INK} strokeWidth={6} strokeLinejoin="round" />
      </g>
    </g>
  );
}

function PendingBadge({ p, amount }: { p: PlaceDef; amount: number }) {
  const [x, ay] = p.anchor;
  const y = ay - p.width * 0.92;
  const text = `+${amount}`;
  const w = 90 + text.length * 22;
  return (
    <g className="bob" pointerEvents="none" data-badge={p.id} style={{ transformBox: "fill-box", transformOrigin: "50% 100%" }}>
      <rect x={x - w / 2} y={y} width={w} height={64} rx={32} fill="#c8402b" stroke={INK} strokeWidth={5} />
      {artUrl(`icons/${p.id === "mine" ? "stone" : "qi"}`) ? (
        <image href={artUrl(`icons/${p.id === "mine" ? "stone" : "qi"}`)!} x={x - w / 2 + 16} y={y + 10} width={44} height={44} preserveAspectRatio="xMidYMid meet" />
      ) : (
        <text x={x - w / 2 + 38} y={y + 44} textAnchor="middle" fontSize="34">
          {p.id === "mine" ? "💎" : "✨"}
        </text>
      )}
      <text x={x + 22} y={y + 45} textAnchor="middle" fontSize="36" fontWeight="900" fill="#fff">
        {text}
      </text>
      <path d={`M${x - 14},${y + 62} L${x},${y + 82} L${x + 14},${y + 62}`} fill="#c8402b" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
    </g>
  );
}

/** Three twinkling stars over a place whose habit goal is met today. */
function MetSparkles({ p }: { p: PlaceDef }) {
  const [x, ay] = p.anchor;
  const top = ay - p.width * (p.tall ?? 0.95);
  const star = (cx: number, cy: number, r: number) =>
    `M${cx},${cy - r} L${cx + r * 0.28},${cy - r * 0.28} L${cx + r},${cy} L${cx + r * 0.28},${cy + r * 0.28} L${cx},${cy + r} L${cx - r * 0.28},${cy + r * 0.28} L${cx - r},${cy} L${cx - r * 0.28},${cy - r * 0.28} Z`;
  return (
    <g pointerEvents="none" fill="#fff6c2" stroke="#e9c25a" strokeWidth={3}>
      <path d={star(x - p.width * 0.32, top + 40, 22)} className="twinkle" />
      <path d={star(x + p.width * 0.3, top + 10, 28)} className="twinkle" style={{ animationDelay: "0.7s" }} />
      <path d={star(x + p.width * 0.05, top - 30, 18)} className="twinkle" style={{ animationDelay: "1.4s" }} />
    </g>
  );
}

/** A pair of red-crowned cranes crosses the sky every so often (CSS, paused when the map is still). */
function Cranes() {
  const crane = (dx: number, dy: number, s: number, delay: string) => (
    <g transform={`translate(${dx} ${dy}) scale(${s})`}>
      <g className="crane-flap" style={{ animationDelay: delay }}>
        <path d="M-70,0 Q-34,-34 0,-4 Q34,-34 70,0 Q34,-14 0,6 Q-34,-14 -70,0 Z" fill="#fbfbf7" stroke={INK} strokeWidth={4} strokeLinejoin="round" />
        <path d="M-70,0 Q-60,-8 -48,-10 L-56,2 Z M70,0 Q60,-8 48,-10 L56,2 Z" fill={INK} />
      </g>
      <path d="M0,4 L44,-8" stroke={INK} strokeWidth={5} strokeLinecap="round" />
      <circle cx={46} cy={-9} r={6} fill="#c8402b" stroke={INK} strokeWidth={2.5} />
      <path d="M0,6 L-48,14" stroke={INK} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
  return (
    <g pointerEvents="none" className="crane-cross" data-cranes>
      {crane(0, 0, 1, "0s")}
      {crane(-150, 70, 0.8, "0.35s")}
    </g>
  );
}
