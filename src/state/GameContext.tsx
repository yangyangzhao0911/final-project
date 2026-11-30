import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { Backend } from "../api/backend";
import type { GameState } from "../game/types";
import { errorText, type Bi } from "../i18n";

export interface Toast {
  id: number;
  kind: "success" | "error" | "info";
  text: Bi;
}

interface Ctx {
  backend: Backend;
  state: GameState | null;
  loading: boolean;
  signedIn: boolean;
  refresh: () => Promise<void>;
  /** Run a backend call, refresh state, and surface errors as toasts. Returns undefined on failure. */
  run: <T>(fn: () => Promise<T>, success?: (r: T) => Bi | null) => Promise<T | undefined>;
  toasts: Toast[];
  toast: (kind: Toast["kind"], text: Bi) => void;
  lastRecordAt: number;
  markRecorded: () => void;
}

const GameCtx = createContext<Ctx | null>(null);

export function GameProvider({ backend, children }: { backend: Backend; children: ReactNode }) {
  const [state, setState] = useState<GameState | null>(null);
  const [loading, setLoading] = useState(true);
  const [signedIn, setSignedIn] = useState(() => backend.currentUserId() !== null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [lastRecordAt, setLastRecordAt] = useState(0);
  const toastId = useRef(0);

  const toast = useCallback((kind: Toast["kind"], text: Bi) => {
    const id = ++toastId.current;
    setToasts((t) => [...t.slice(-2), { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200);
  }, []);

  const refresh = useCallback(async () => {
    const id = backend.currentUserId();
    setSignedIn(id !== null);
    if (!id) {
      setState(null);
      setLoading(false);
      return;
    }
    try {
      setState(await backend.getState());
    } catch {
      setState(null);
      setSignedIn(false);
    } finally {
      setLoading(false);
    }
  }, [backend]);

  useEffect(() => {
    void refresh();
    const unsub = backend.subscribe(() => void refresh());
    // The day can roll over while the tab is open.
    const timer = setInterval(() => void refresh(), 60_000);
    return () => {
      unsub();
      clearInterval(timer);
    };
  }, [backend, refresh]);

  const run = useCallback<Ctx["run"]>(
    async (fn, success) => {
      try {
        const r = await fn();
        await refresh();
        const msg = success?.(r);
        if (msg) toast("success", msg);
        return r;
      } catch (e) {
        toast("error", errorText(e));
        await refresh();
        return undefined;
      }
    },
    [refresh, toast],
  );

  const value = useMemo<Ctx>(
    () => ({
      backend,
      state,
      loading,
      signedIn,
      refresh,
      run,
      toasts,
      toast,
      lastRecordAt,
      markRecorded: () => setLastRecordAt(Date.now()),
    }),
    [backend, state, loading, signedIn, refresh, run, toasts, toast, lastRecordAt],
  );
  return <GameCtx.Provider value={value}>{children}</GameCtx.Provider>;
}

export function useGame(): Ctx {
  const c = useContext(GameCtx);
  if (!c) throw new Error("useGame outside GameProvider");
  return c;
}

/** Narrowed hook for pages that only render when signed in. */
export function useGameState(): Ctx & { state: GameState } {
  const c = useGame();
  if (!c.state) throw new Error("state not loaded");
  return c as Ctx & { state: GameState };
}
