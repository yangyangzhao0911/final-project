import type { PetMood } from "../game/rules";
import { artUrl } from "../art";

const POSE: Record<PetMood, string> = {
  welcome: "fox/welcome",
  reminder: "fox/reminder",
  celebrate: "fox/celebrate",
  rest: "fox/sleep",
};

/** Painted fox: pose image plus (tails − 1) extra tail sprites fanned out behind it. */
function FoxArt({ url, mood, size, tails }: { url: string; mood: PetMood; size: number; tails: number }) {
  const tailUrl = artUrl("fox/tail");
  const extra = tailUrl && mood !== "rest" ? Math.max(0, Math.min(5, tails) - 1) : 0;
  return (
    <div className={`relative ${mood === "celebrate" ? "bounce" : ""}`} style={{ width: size, height: size }} role="img" aria-label="Spirit fox (小灵狐)">
      {Array.from({ length: extra }, (_, i) => (
        <img
          key={i}
          src={tailUrl!}
          alt=""
          draggable={false}
          className="wag absolute"
          style={{
            width: size * 0.42,
            left: "52%",
            bottom: "14%",
            transformOrigin: "8% 92%",
            transform: `rotate(${-50 + (i * 100) / Math.max(1, extra)}deg)`,
            animationDelay: `${i * 0.15}s`,
          }}
        />
      ))}
      <img src={url} alt="" draggable={false} className="relative h-full w-full object-contain" />
    </div>
  );
}

/** The little spirit fox (小灵狐). Expression and pose follow the day's mood. */
/**
 * `tails` grows with the player's realm (1–5), a nod to the fox-spirit legend
 * where a fox gains tails as it cultivates. Purely cosmetic.
 */
export function Fox({ mood, size = 220, tails = 1 }: { mood: PetMood; size?: number; tails?: number }) {
  const poseUrl = artUrl(POSE[mood]) ?? (mood === "rest" ? null : artUrl("fox/idle"));
  if (poseUrl) return <FoxArt url={poseUrl} mood={mood} size={size} tails={tails} />;
  const sleeping = mood === "rest";
  const happy = mood === "celebrate";
  return (
    <svg viewBox="0 0 240 220" width={size} height={size * (220 / 240)} role="img" aria-label="Spirit fox (小灵狐)" className={happy ? "bounce" : undefined}>
      <defs>
        <radialGradient id="foxAura">
          <stop offset="0" stopColor="#fff3c4" stopOpacity="0.9" />
          <stop offset="1" stopColor="#f3c34a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="120" rx="110" ry="96" fill="url(#foxAura)" opacity={happy ? 1 : 0.5} />
      <ellipse cx="120" cy="200" rx="70" ry="10" fill="rgba(60,40,20,.15)" />

      {/* tails — fanned out behind the body */}
      {Array.from({ length: Math.max(1, Math.min(5, tails)) }, (_, i) => i).map((i, _, arr) => {
        const spread = arr.length === 1 ? 0 : -40 + (i * 80) / (arr.length - 1);
        return (
          <g key={i} transform={`rotate(${-spread} 150 170)`}>
            <g className={sleeping ? undefined : "wag"} style={{ transformOrigin: "150px 170px", animationDelay: `${i * 0.15}s` }}>
              <path d="M150,175 C200,180 222,140 206,100 C198,82 182,80 178,92 C190,118 180,150 146,158 Z" fill="#f08a3c" stroke="#a5521f" strokeWidth="2" />
              <path d="M206,100 C198,82 182,80 178,92 C184,98 190,100 200,112 Z" fill="#fff8ee" />
            </g>
          </g>
        );
      })}

      {/* body */}
      <path d="M78,196 C70,150 86,118 120,116 C154,118 170,150 162,196 Z" fill="#f08a3c" stroke="#a5521f" strokeWidth="2" />
      <path d="M100,196 C98,160 108,138 120,136 C132,138 142,160 140,196 Z" fill="#fff8ee" />
      <ellipse cx="98" cy="196" rx="14" ry="7" fill="#f6a85f" stroke="#a5521f" strokeWidth="1.5" />
      <ellipse cx="142" cy="196" rx="14" ry="7" fill="#f6a85f" stroke="#a5521f" strokeWidth="1.5" />

      {/* head (tilted when reminding) */}
      <g transform={mood === "reminder" ? "rotate(-8 120 90)" : sleeping ? "translate(0 10)" : undefined}>
        <path d="M78,50 L70,8 L104,36 Z" fill="#f08a3c" stroke="#a5521f" strokeWidth="2" />
        <path d="M162,50 L170,8 L136,36 Z" fill="#f08a3c" stroke="#a5521f" strokeWidth="2" />
        <path d="M80,42 L76,20 L96,36 Z" fill="#3a2a1c" />
        <path d="M160,42 L164,20 L144,36 Z" fill="#3a2a1c" />
        <path d="M66,80 C66,46 92,30 120,30 C148,30 174,46 174,80 C174,108 150,124 120,124 C90,124 66,108 66,80 Z" fill="#f08a3c" stroke="#a5521f" strokeWidth="2" />
        <path d="M74,88 C88,92 104,104 120,122 C136,104 152,92 166,88 C164,110 144,124 120,124 C96,124 76,110 74,88 Z" fill="#fff8ee" />
        {/* forehead mark */}
        <path d="M120,44 l6,10 l-6,8 l-6,-8 z" fill="#c8402b" />
        {/* eyes */}
        {sleeping ? (
          <>
            <path d="M92,84 q8,6 16,0" stroke="#3a2a1c" strokeWidth="3" fill="none" strokeLinecap="round" />
            <path d="M132,84 q8,6 16,0" stroke="#3a2a1c" strokeWidth="3" fill="none" strokeLinecap="round" />
          </>
        ) : happy ? (
          <>
            <path d="M92,86 q8,-10 16,0" stroke="#3a2a1c" strokeWidth="3.5" fill="none" strokeLinecap="round" />
            <path d="M132,86 q8,-10 16,0" stroke="#3a2a1c" strokeWidth="3.5" fill="none" strokeLinecap="round" />
          </>
        ) : (
          <>
            <ellipse cx="100" cy="82" rx="7" ry="9" fill="#3a2a1c" />
            <ellipse cx="140" cy="82" rx="7" ry="9" fill="#3a2a1c" />
            <circle cx="102" cy="79" r="2.5" fill="#fff" />
            <circle cx="142" cy="79" r="2.5" fill="#fff" />
          </>
        )}
        <ellipse cx="86" cy="98" rx="8" ry="5" fill="#f7a1a1" opacity="0.6" />
        <ellipse cx="154" cy="98" rx="8" ry="5" fill="#f7a1a1" opacity="0.6" />
        <ellipse cx="120" cy="100" rx="5" ry="3.5" fill="#3a2a1c" />
        {sleeping ? (
          <path d="M114,110 q6,3 12,0" stroke="#3a2a1c" strokeWidth="2" fill="none" strokeLinecap="round" />
        ) : (
          <path d={happy ? "M110,106 q10,12 20,0" : "M112,107 q4,4 8,0 q4,4 8,0"} stroke="#3a2a1c" strokeWidth="2.2" fill={happy ? "#e25b5b" : "none"} strokeLinecap="round" />
        )}
      </g>

      {sleeping && (
        <g fill="#6b5b4a" fontWeight="700" className="font-serif">
          <text x="180" y="50" fontSize="22" className="float">Z</text>
          <text x="198" y="30" fontSize="16" className="float" style={{ animationDelay: ".8s" }}>z</text>
        </g>
      )}
      {happy &&
        [[40, 40], [200, 60], [30, 140], [210, 150]].map(([x, y], i) => (
          <path key={i} d={`M${x},${y - 9} L${x + 3},${y - 3} L${x + 9},${y} L${x + 3},${y + 3} L${x},${y + 9} L${x - 3},${y + 3} L${x - 9},${y} L${x - 3},${y - 3} Z`} fill="#e9c25a" className="twinkle" style={{ animationDelay: `${i * 0.3}s` }} />
        ))}
      {mood === "welcome" && (
        <path d="M60,150 q-14,-20 -4,-36 q8,6 10,14" fill="#f08a3c" stroke="#a5521f" strokeWidth="2" className="wave" style={{ transformOrigin: "66px 150px" }} />
      )}
    </svg>
  );
}
