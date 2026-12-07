import { useCallback, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { titleName } from "../components/Achievements";
import { BoatVoyage } from "../components/FlyingBoat";
import { Companion } from "../components/Companion";
import { L } from "../components/L";
import { PLACE_BY_ID, placeCenter } from "../components/map/layout";
import { CraneFlight, PERCH_SPOTS } from "../components/map/PaperCrane";
import { placePath } from "../components/map/places";
import { WorldMap, companionSpot, timeOfDay } from "../components/map/WorldMap";
import { Button } from "../components/ui";
import { chime } from "../fx/sound";
import { companionStage } from "../game/rules";
import type { PublicSect } from "../game/types";
import { useHour } from "../hooks";
import { REALM, SECT_RANKS, VISIT, craneFlies, cranesToday, errorText, label, visitWelcome } from "../i18n";
import { useGameState } from "../state/GameContext";
import type { Pt } from "../components/map/geometry";

/**
 * Visiting a friend's sect (F8, proposal-v2 §5.8): the ferry sails over, you can
 * look around their island (read-only), and send a paper crane — today's
 * blessing — that flies across to their Companion Lodge.
 */
export function VisitPage() {
  const { id = "" } = useParams();
  const { state, backend, run, toast } = useGameState();
  const navigate = useNavigate();
  const hour = useHour(state.user.timezone);
  const [sect, setSect] = useState<PublicSect | null>(null);
  const [flight, setFlight] = useState<{ from: Pt; to: Pt } | null>(null);

  const load = useCallback(
    () =>
      backend.getPublicSect(id).then(setSect, (e) => {
        toast("error", errorText(e));
        navigate(placePath("pier"), { replace: true });
      }),
    [backend, id, navigate, toast],
  );
  useEffect(() => {
    void load();
  }, [load]);

  const sendCrane = async () => {
    if (!sect) return;
    const ok = await run(async () => {
      await backend.sendBlessing(id);
      return true;
    }, () => craneFlies(sect.username));
    if (!ok) return;
    const at = companionSpot();
    const [dx, dy] = PERCH_SPOTS[Math.min(PERCH_SPOTS.length - 1, sect.blessingsReceivedToday)];
    setFlight({ from: placeCenter(PLACE_BY_ID.pier), to: [at[0] + dx, at[1] + dy] });
  };
  const landed = () => {
    setFlight(null);
    chime();
    void load();
  };

  const rank = sect ? SECT_RANKS[sect.buildings.hall - 1] : null;
  const title = sect ? titleName(sect.title) : null;
  const sent = !!sect?.blessedByMeToday || !!flight;

  return (
    <div className="relative" data-visit={id}>
      <BoatVoyage to={sect?.sectName ?? "…"} />
      {sect && (
        <WorldMap
          className="h-[100dvh] w-full"
          controlsClassName="bottom-[6.25rem] right-3"
          levels={sect.buildings}
          decorations={Object.fromEntries(sect.decorations.map((d) => [d.slot, d.itemId]))}
          time={timeOfDay(hour)}
          companion={{ kind: sect.companion, stage: companionStage(sect.realm), worn: sect.worn }}
          cranes={sect.blessingsReceivedToday}
          overlay={flight ? <CraneFlight from={flight.from} to={flight.to} onDone={landed} /> : null}
          focus="island"
          title={`${sect.sectName} (${sect.username})`}
        >
          {/* top-left, under the HUD: whose sect this is */}
          <div className="absolute left-2 top-[3.9rem] max-w-[calc(100%-9rem)] rounded-2xl border-2 border-[#3b2a20] bg-paper-50/95 px-3 py-2 shadow-md sm:left-3 sm:top-[4.4rem] sm:max-w-sm" data-visit-card>
            <div className="font-serif text-lg font-black leading-tight">{sect.sectName}</div>
            <div className="text-xs text-ink-700">
              {sect.username} · {rank && label(rank)} · <L t={REALM[sect.realm]} />
            </div>
            {title && <div className="text-xs font-semibold text-cinnabar-600">🏅 {label(title)}</div>}
            {sect.blessingsReceivedToday > 0 && <L className="text-xs text-ink-700" t={cranesToday(sect.blessingsReceivedToday)} />}
            <L block className="mt-1 text-[11px] text-ink-700/80" zhClassName="hidden sm:block" t={VISIT.dragHint} />
          </div>

          {/* bottom-left: their companion greets you; send a paper crane */}
          <div className="absolute bottom-3 left-3 flex max-w-[calc(100%-6rem)] items-end gap-1">
            <span className="shrink-0">
              <Companion kind={sect.companion} stage={companionStage(sect.realm)} mood={flight ? "celebrate" : "welcome"} size={64} worn={sect.worn} />
            </span>
            <div className="mb-2 rounded-2xl border-2 border-[#3b2a20] bg-white/95 px-3 py-2 text-xs shadow-md">
              <L block className="font-semibold" zhClassName="hidden font-normal text-ink-700 sm:block" t={visitWelcome(sect.companionName, sect.sectName)} />
              <Button kind={sent ? "ghost" : "primary"} className="mt-2 min-h-[38px] w-full !whitespace-normal px-3 py-1 text-xs" disabled={sent} onClick={() => void sendCrane()} data-send-crane>
                🕊 <L t={sent ? VISIT.sent : VISIT.sendCrane} zhClassName="text-[10px]" />
                {sent && " ✓"}
              </Button>
              <L block className="mt-1 text-[10px] text-ink-700/80" zhClassName="hidden" t={VISIT.hint} />
            </div>
          </div>
        </WorldMap>
      )}
    </div>
  );
}
