import { useMemo, useRef, useState } from "react";
import { newRequestId } from "../api/backend";
import { DecorationIcon } from "../components/Decorations";
import { WorldMap } from "../components/map/WorldMap";
import { Button, Card, L, SectionTitle } from "../components/ui";
import { DECORATION_CATALOG, SLOT_COUNT } from "../game/rules";
import { DECORATION } from "../i18n";
import { useGameState } from "../state/GameContext";

export function GardenPage() {
  const { state, backend, run, toast } = useGameState();
  const [selected, setSelected] = useState<string | null>(null); // decoration instance id
  const inventory = state.decorations.filter((d) => d.slot === null);
  const placed = state.decorations.filter((d) => d.slot !== null).sort((a, b) => a.slot! - b.slot!);
  const slots: Record<number, string> = {};
  for (const d of placed) slots[d.slot!] = d.itemId;
  const selectedItem = state.decorations.find((d) => d.id === selected);
  // stable identity so the map doesn't redraw on every render
  const pickRef = useRef<(slot: number) => void>(() => {});
  const slotMode = useMemo(() => ({ onPick: (slot: number) => pickRef.current(slot) }), []);

  const pickSlot = async (slot: number) => {
    if (!selected) return;
    if (slots[slot]) {
      toast("error", { en: "That spot is taken — remove its item first", zh: "该位置已有布置，请先收回" });
      return;
    }
    const ok = await run(
      async () => {
        await backend.placeDecoration(selected, slot);
        return true;
      },
      () => ({ en: `Placed in spot ${slot}`, zh: `已摆放在 ${slot} 号位` }),
    );
    if (ok) setSelected(null);
  };
  pickRef.current = pickSlot;

  return (
    <div className="grid gap-4">
      <div>
        <h1 className="font-serif text-2xl font-black">
          <L t={{ en: "Spirit Garden", zh: "灵植园" }} zhClassName="font-sans text-base font-medium" />
        </h1>
        <p className="text-sm text-ink-700">
          Study and reading earn 📜 Scholar's Heart; spend it on plants.{" "}
          <span lang="zh" className="opacity-70">
            (学习与阅读带来文心，用它种下花木。)
          </span>{" "}
          Balance: <b>{state.balances.wen}</b>
        </p>
      </div>

      <Card>
        <SectionTitle t={{ en: "Shop", zh: "花木商店" }} />
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {DECORATION_CATALOG.map((item) => {
            const owned = state.decorations.filter((d) => d.itemId === item.id).length;
            const afford = state.balances.wen >= item.cost;
            return (
              <div key={item.id} className="flex flex-col items-center rounded-2xl bg-paper-100 p-3 text-center">
                <DecorationIcon itemId={item.id} size={88} />
                <div className="font-serif font-bold">{DECORATION[item.id].en}</div>
                <div lang="zh" className="text-xs text-ink-700">
                  ({DECORATION[item.id].zh})
                </div>
                <div className="my-1 text-sm font-semibold">📜 {item.cost}</div>
                <Button
                  kind={afford ? "primary" : "ghost"}
                  className="w-full"
                  disabled={!afford}
                  onClick={() =>
                    run(
                      () => backend.buyDecoration(newRequestId(), item.id),
                      (d) => {
                        setSelected(d.id);
                        return { en: `Bought ${DECORATION[item.id].en} — pick a spot`, zh: `购得 ${DECORATION[item.id].zh}，选个位置吧` };
                      },
                    )
                  }
                >
                  {afford ? "Buy (购买)" : `Need ${item.cost - state.balances.wen} more`}
                </Button>
                {owned > 0 && <div className="mt-1 text-[11px] text-ink-700/70">Owned ×{owned} (已拥有)</div>}
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <SectionTitle
          t={{ en: "Arrange Your Sect", zh: "布置宗门" }}
          right={
            <span className="text-xs text-ink-700">
              {placed.length}/{SLOT_COUNT} placed
            </span>
          }
        />
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">
            <L t={{ en: "Inventory", zh: "背包" }} />:
          </span>
          {inventory.length === 0 && <span className="text-sm text-ink-700/70">empty (空)</span>}
          {inventory.map((d) => (
            <button
              key={d.id}
              onClick={() => setSelected(selected === d.id ? null : d.id)}
              className={`flex items-center gap-1 rounded-xl border px-2 py-1 text-sm ${selected === d.id ? "border-cinnabar-500 bg-cinnabar-400/10" : "border-paper-200 bg-white"}`}
              aria-pressed={selected === d.id}
            >
              <DecorationIcon itemId={d.itemId} size={36} />
              {DECORATION[d.itemId].en}
            </button>
          ))}
        </div>
        <p className="mb-2 text-xs text-cinnabar-600" aria-live="polite">
          {selectedItem ? (
            <L t={{ en: `${DECORATION[selectedItem.itemId].en} selected — now tap an empty spot on the map`, zh: "点击地图上的空位摆放" }} />
          ) : (
            <L t={{ en: "Pick an item from your inventory first", zh: "先在背包中选择一件花木" }} />
          )}
        </p>
        <div className="overflow-hidden rounded-2xl border-2 border-[#3b2a20]">
          <WorldMap
            className="h-[62vh] min-h-[340px] w-full"
            levels={{ hall: state.buildings.hall.level, mine: state.buildings.mine.level, array: state.buildings.array.level }}
            decorations={slots}
            slotMode={slotMode}
            focus="slots"
            cameraKey="garden"
            title="Garden placement"
          />
        </div>
        {placed.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {placed.map((d) => (
              <li key={d.id} className="flex items-center gap-1 rounded-xl bg-paper-100 py-1 pl-2 pr-1 text-sm">
                <span className="grid h-5 w-5 place-items-center rounded-full bg-cinnabar-500 text-[11px] font-bold text-white">{d.slot}</span>
                {DECORATION[d.itemId].en}
                <button
                  className="ml-1 min-h-[32px] rounded-lg px-2 text-xs text-ink-700 hover:bg-paper-200"
                  onClick={() => run(() => backend.placeDecoration(d.id, null), () => ({ en: "Moved back to inventory", zh: "已收回背包" }))}
                >
                  Remove (收回)
                </button>
              </li>
            ))}
          </ul>
        )}
        <L
          block
          className="mt-2 text-xs text-ink-700/70"
          t={{ en: "Decorations are cosmetic only; friends can see your layout.", zh: "装饰只改变外观，不提供资源加成；仙友可以看到你的布置。" }}
        />
      </Card>
    </div>
  );
}
