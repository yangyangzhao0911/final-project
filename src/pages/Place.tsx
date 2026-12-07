import { Navigate, useLocation, useParams, useSearchParams } from "react-router-dom";
import { ScenePage } from "../components/ScenePage";
import { PLACE_BY_ID } from "../components/map/layout";
import { SCENES, isPlaceId, legacyTarget, unlockLevel } from "../components/map/places";
import { useGameState } from "../state/GameContext";
import { HabitContent, PracticeContent } from "./Practice";
import { CompanionContent } from "./Pet";
import { GardenContent } from "./Garden";
import { FriendsContent, LeaderboardContent } from "./Friends";
import { BuildingContent, LockedContent, SectHallContent, SoonContent } from "./PlaceContent";
import { FateContent } from "../components/Achievements";
import { MissionBoard } from "../components/Missions";
import { MISSIONS } from "../i18n";

/** `#/place/<id>`: the scene page for one place on the map. */
export function PlacePage() {
  const { id } = useParams();
  const { state } = useGameState();
  if (!isPlaceId(id)) return <Navigate to="/" replace />;
  const locked = unlockLevel(id) > state.buildings.hall.level;
  const kind = SCENES[id].kind;
  const habit = PLACE_BY_ID[id].habit;

  let content;
  if (locked) content = <LockedContent id={id} />;
  else if (kind === "practice") content = <PracticeContent />;
  else if (kind === "habit" && habit) content = <HabitContent category={habit} />;
  else if (kind === "hall") content = <SectHallContent />;
  else if (kind === "building") content = <BuildingContent building={id as "mine" | "array"} />;
  else if (kind === "companion") content = <CompanionContent />;
  else if (kind === "garden") content = <GardenContent />;
  else if (kind === "friends") content = <FriendsContent />;
  else if (kind === "leaderboard") content = <LeaderboardContent />;
  else if (kind === "fate") content = <FateContent />;
  else if (kind === "missions") content = <MissionBoard note={MISSIONS.festivalsSoon} />;
  else content = <SoonContent id={id} />;

  // key: a fresh scene (and cloud wipe) when moving from one place to another
  return (
    <ScenePage key={id} id={id}>
      {content}
    </ScenePage>
  );
}

/** Old tab routes (/practice, /pet, /garden, /friends) open the matching place. */
export function LegacyRedirect() {
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  return <Navigate to={legacyTarget(pathname, params.get("focus"))} replace />;
}
