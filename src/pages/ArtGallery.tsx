import { Link } from "react-router-dom";
import { ART_BUDGET_KB, ART_CATALOG, artUrl, availableArtKeys } from "../art";
import { Card } from "../components/ui";

const GROUPS: Record<string, string> = {
  A1: "A1 · References (参考图)",
  A2: "A2 · Screens & map (画面与地图)",
  A3: "A3 · Buildings (建筑)",
  A4: "A4 · Places (地点)",
  A5: "A5 · Fox (灵狐)",
  A6: "A6 · Scene backgrounds (场景)",
  A7: "A7 · Decorations, UI & icons (装饰、界面与图标)",
  A8: "A8 · Living map: disciples (灵动地图·弟子)",
};

/** Shows every planned image and which ones exist yet (docs/art-guide.md). */
export function ArtGalleryPage() {
  const ready = new Set(availableArtKeys());
  const entries = Object.entries(ART_CATALOG);
  const byGroup = Object.keys(GROUPS).map((g) => ({ g, items: entries.filter(([, e]) => e.group === g) }));
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="font-serif text-2xl font-black">
            Art Gallery <span className="font-sans text-base font-medium opacity-70">(美术图鉴)</span>
          </h1>
          <p className="text-sm text-ink-700">
            {ready.size} / {entries.length} images ready · budget {Math.round(ART_BUDGET_KB / 1024)} MB · prompts in <code>docs/art-guide.md</code>
          </p>
        </div>
        <Link to="/" className="rounded-xl bg-paper-50 px-3 py-2 text-sm font-semibold hover:bg-paper-200">
          ← Return to Sect (回宗门)
        </Link>
      </div>
      {byGroup.map(({ g, items }) => {
        const done = items.filter(([k]) => ready.has(k)).length;
        return (
          <Card key={g}>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-serif text-lg font-bold">{GROUPS[g]}</h2>
              <span className={`text-xs font-semibold ${done === items.length ? "text-jade-700" : "text-ink-700"}`}>
                {done}/{items.length}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-7">
              {items.map(([key, e]) => {
                const url = artUrl(key);
                return (
                  <figure key={key} className="flex flex-col gap-1" data-art={key}>
                    <div
                      className={`grid aspect-square place-items-center overflow-hidden rounded-xl ${
                        url ? "art-checker border border-paper-200" : "border-2 border-dashed border-paper-200 bg-paper-100"
                      }`}
                    >
                      {url ? (
                        <img src={url} alt={key} loading="lazy" className={`h-full w-full ${e.kind === "background" ? "object-cover" : "object-contain"}`} />
                      ) : (
                        <span className="px-1 text-center text-[10px] text-ink-700/60">not yet (未完成)</span>
                      )}
                    </div>
                    <figcaption className="truncate text-[10px] text-ink-700" title={key}>
                      {key}
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </Card>
        );
      })}
    </div>
  );
}
