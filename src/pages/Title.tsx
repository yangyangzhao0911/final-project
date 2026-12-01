import { ArtImg } from "../art";
import { WorldMap } from "../components/map/WorldMap";
import { Petals } from "../components/Petals";
import { APP_NAME, APP_TAGLINE, BEGIN } from "../i18n";
import { useMediaQuery } from "../hooks";

const PREVIEW_LEVELS = { hall: 3, mine: 3, array: 3 };
const PREVIEW_DECOR = { 1: "peach", 2: "bamboo", 3: "spring", 4: "peony", 5: "bamboo", 6: "peach" };

/** Shown when the app opens: key art, logo and a glowing Begin button. */
export function TitleScreen({ username, onBegin }: { username: string | null; onBegin: () => void }) {
  const narrow = useMediaQuery("(max-width: 700px)");
  const art = narrow ? "title/key-art-mobile" : "title/key-art";
  return (
    <div className="relative h-[100dvh] w-full overflow-hidden bg-[#f6cfae]">
      <div className="absolute inset-0">
        <ArtImg
          id={art}
          className="h-full w-full object-cover"
          fallback={<WorldMap still className="h-full w-full" levels={PREVIEW_LEVELS} decorations={PREVIEW_DECOR} time="dusk" focus="island" />}
        />
      </div>
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_40%,rgba(38,24,14,.45)_100%)]" />
      <Petals />

      <div className="relative z-10 flex h-full flex-col items-center justify-between px-6 py-10 text-center">
        <div className="title-rise mt-[3vh] rounded-[2rem] border-4 border-[#3b2a20] bg-[#fbf3df]/90 px-8 py-5 shadow-[0_8px_0_rgba(59,42,32,.35)] backdrop-blur-sm">
          <h1 className="font-serif text-4xl font-black tracking-wide text-ink-900 sm:text-6xl">{APP_NAME.en}</h1>
          <div lang="zh" className="mt-1 font-serif text-xl font-bold text-cinnabar-600 sm:text-2xl">
            ({APP_NAME.zh})
          </div>
          <p className="mt-2 text-sm text-ink-700">
            {APP_TAGLINE.en} <span lang="zh">({APP_TAGLINE.zh})</span>
          </p>
        </div>

        <div className="mb-[6vh] flex flex-col items-center gap-3">
          <button
            type="button"
            onClick={onBegin}
            autoFocus
            className="begin-glow min-h-[64px] rounded-full border-4 border-[#3b2a20] bg-cinnabar-500 px-12 font-serif text-3xl font-black text-[#fff6dc] shadow-[0_6px_0_#3b2a20] transition active:translate-y-1 active:shadow-[0_2px_0_#3b2a20]"
          >
            {BEGIN.en} <span lang="zh" className="text-xl">({BEGIN.zh})</span>
          </button>
          <p className="rounded-full bg-[#3b2a20]/55 px-3 py-1 text-xs text-[#fff6dc]">
            {username ? `Continue as ${username}` : "Tap to enter the sect"}
          </p>
        </div>
      </div>
    </div>
  );
}
