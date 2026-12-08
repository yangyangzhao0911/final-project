# Immortal Life (万道仙宗): Art Guide and Image Prompts

**For:** whoever generates the images (Codex or ChatGPT image generation, used by the project owner) and whoever wires them in.
**Goal:** a consistent set of art for the game and its reference sheets. The game detects optimized art automatically and uses SVG placeholders where applicable.
**Related:** the design is in [`proposal-v2.md`](proposal-v2.md); the code rules are in [`../HANDOFF.md`](../HANDOFF.md).

> **Mood reference (for people, not for prompts):** the owner's chosen look (Dec 2026) is a **cozy cartoon xianxia sect on a floating island**: chunky hand-painted shapes with clean dark-brown outlines, soft cel shading, bright jade roofs and red-lacquer pillars, turquoise water channels, layered rock cliffs, fluffy white-and-lavender clouds, and small cute characters, like the promo art of popular Chinese cultivation-management mobile games. Use that only as a feeling. **Never put a game's or artist's name in a prompt, never paste or trace someone else's screenshot as a reference, and never copy a specific existing building, character or map.** Every image must be original. Codex's approved A1 hall ("Autumn Lantern" set) already matches this look, so attach it as the style reference.

---

## 1. How to make one image (the loop)

1. Pick the next unticked asset in the [checklist](#13-checklist) (do them in the listed order, since later ones use earlier ones as references).
2. Copy the right **style block** (§2) + the asset's **prompt** (§5–12) into the image tool.
3. **Attach the reference images** listed for that asset (always `fox/sheet` for any fox image, and `buildings/hall-1` for any building or place).
4. Generate at the **generation size** given. Choose a transparent background for sprites (see §3 if transparency isn't available).
5. Check the result against the [quality checklist](#4-quality-checklist). Regenerate or edit if needed.
6. Save the PNG to `art-src/<asset-id>.png`, e.g. `art-src/buildings/mine-2.png`. (`art-src/` is git-ignored because source PNGs are large; only the optimized WebP in `src/assets/art/` is committed. Keep your own copy of the sources, e.g. in a cloud drive.)
7. Run `npm run art:optimize`. It resizes and compresses every new source into `src/assets/art/<asset-id>.webp` (and removes a key-color background, see §3). It prints each file's size and the overall coverage. `npm run art:check` prints the report without converting anything.
8. **That's it: the game picks the file up automatically.** There is no flag to flip, because an image counts as available as soon as its WebP exists. Anything still missing keeps its hand-drawn SVG placeholder. Check it in the game (Settings → **Art Gallery (美术图鉴)**, or open `#/art`) and on the sect map.
9. Tick the checklist box here and commit on a branch `codex/art-<group>`.

**Template for asking the Codex agent:**
> Read `docs/art-guide.md`. Generate asset `buildings/mine-2` using Style Block S + its prompt, with `src/assets/art/buildings/mine-1.webp` and `src/assets/art/buildings/hall-1.webp` as style references. Save the source to `art-src/buildings/mine-2.png` (transparent background), run `npm run art:optimize`, tick it in the checklist, run `npm test && npm run build`, and commit the new `.webp` plus the checklist on branch `codex/art-buildings`.

---

## 2. Style blocks (paste one at the start of every prompt)

**Style S: sprites (buildings, places, fox, decorations, icons)**
> Original artwork for a cozy Chinese xianxia (immortal cultivation) mobile game. Cute hand-painted cartoon style: chunky rounded shapes, clean confident dark-brown outlines, soft cel shading with gentle painterly gradients and a little texture; bright but soft colors: jade-green and teal glazed roofs, red-lacquer pillars, warm honey wood, cream plaster, grey stone, turquoise water, fresh grass green, pink blossoms, small gold trim; soft light from the upper left; a faint magical glow where relevant. Small creatures are round, chibi-proportioned and cute. Cheerful, cozy, hopeful mood. Isometric three-quarter view from the front-left, 2:1 ground ratio, as in a city-building game. Single object, centered, fully visible, nothing cropped, transparent background, no ground plane beyond the object's own small base, no cast shadow outside the base. No text, no letters, no calligraphy, no watermark, no logo, no signature, no photorealism, no modern objects.

**Style B: backgrounds (title, prologue, scenes, map)**
> Original background painting for a cozy Chinese xianxia (immortal cultivation) mobile game. Cute hand-painted cartoon style: chunky rounded shapes with clean dark-brown outlines, soft cel shading with painterly gradients; bright but soft palette of jade green, teal, turquoise water, warm wood, cream stone, pink blossoms and fluffy white-and-lavender clouds on a pale blue sky; gentle light and depth. Cheerful and cozy, clean and readable, not busy. No people unless described. No text, no letters, no calligraphy, no watermark, no logo, no signature, no photorealism, no modern objects.

**Style U: UI pieces (frames, buttons, badges)**
> Original user-interface artwork for a cozy cartoon Chinese xianxia mobile game: chunky rounded shapes with clean dark-brown outlines, warm wood and cream paper, cinnabar red lacquer and soft gold trim, small jade accents, soft cel shading. Flat front view, symmetrical, crisp clean edges, transparent background. No text, no letters, no watermark, no logo.

---

## 3. Technical specs

| Class | Generate at | Export (WebP) | Max file size | Background |
|---|---|---|---|---|
| Building / place sprite | 1024 × 1024 | 768 px wide | 300 KB | transparent |
| Fox poses | 1024 × 1024 | 512 px | 200 KB | transparent |
| Companion evolution sheets | 1536 × 1024 | 1536 px | 450 KB | transparent |
| Decorations | 1024 × 1024 | 384 px | 120 KB | transparent |
| Icons | 1024 × 1024 | 256 px | 40 KB | transparent |
| UI frames / buttons | 1024 × 1024 (or 1536 × 1024) | 512–768 px | 120 KB | transparent |
| Scene backgrounds | 1536 × 1024 | 1536 px | 450 KB | opaque |
| Title / prologue (landscape) | 1536 × 1024 | 1536 px | 450 KB | opaque |
| Title (phone) | 1024 × 1536 | 1024 px | 400 KB | opaque |
| Map base | 1536 × 1024 | 1536 px (shown at 2×) | 600 KB | opaque |
| Map disciples (A8) | 1024 × 1024 | 256 px | 40 KB | transparent |

- **Total budget:** about 12 MB for all art. The sizes, limits and budget live in `src/art/catalog.json`. `npm test` fails if a file is unknown or too large.
- **Isometric consistency:** every building and place is drawn from the same front-left, 2:1 three-quarter angle, with its **ground footprint touching the bottom edge** of the image (so the code can anchor it by its bottom center).
- **Scale reference:** sprite sizes on the map are set per place in `src/components/map/layout.ts` (`width`, in world units: Sect Hall 540, Mine/Array 380, Training Grounds 600, mid places 270–330, well/stele ~200, decorations 150). Draw every sprite to fill most of its canvas; the code scales it.
- **Palette (for checking colors):** jade `#2f9a6c` · teal `#3f7f7a` · cinnabar `#c8402b` · gold `#e9c25a` · paper `#f4eedf` · ink `#26221e` · misty blue `#b9cfc8`.
- **No text in images.** Names, numbers and labels are drawn by the game, so they stay sharp and translatable.
- **If transparency isn't available:** generate on a perfectly flat key-color background with no gradient or shadow, using a color that doesn't appear in the subject: **#FF00FF magenta** for most assets, or **#00C8FF cyan** for pink or red subjects (peach, peony, lantern, scarf). Name the file `…__key-ff00ff.png` (or `__key-00c8ff`), and the optimize script removes the key color.
- **Reference images:** generate `fox/sheet` and `buildings/hall-1` **first**. Attach them to every later prompt in the same family and add: *“Match the art style, line weight, palette and proportions of the attached reference.”*
- **Upgrades:** generate levels 2–4 of a building by **editing the previous level** (“the same building, now upgraded: …”) so they clearly stay the same building.

## 4. Quality checklist (every image)
- [ ] No text, letters, fake calligraphy, signatures or watermarks
- [ ] Sprites: transparent (or a clean key color), nothing cropped, the base touches the bottom, same isometric angle as `hall-1`
- [ ] Palette and line style match the references; not photoreal, not neon
- [ ] Fox: same face, forehead mark and colors as `fox/sheet`
- [ ] Backgrounds: a calm, low-detail area where the UI panel will sit (center or lower half for scenes)
- [ ] Under the size limit after `npm run art:optimize`

---

## 5. Screens (Style B)

**`title/key-art`** · 1536 × 1024 · refs: none (the first image; sets the mood)
> [Style B] A wide panoramic view of a small, elegant floating mountain sect at dawn: a jade-roofed hall with soft gold trim on a green island with waterfalls spilling into a vast sea of clouds; distant ink-wash peaks; a few white cranes flying; a tiny orange fox spirit sitting on a cliff edge in the lower right foreground, looking at the sect. Warm sunrise glow from the left, peach blossoms drifting. Leave the upper center sky calm and clear for a logo, and the lower center calm for a button.

**`title/key-art-mobile`** · 1024 × 1536 · refs: `title/key-art`
> [Style B] Vertical version of the attached key art: the floating sect in the middle third, the sea of clouds below, the small fox on a cliff in the lower foreground, cranes above. Calm clear sky at the top for a logo, calm clouds at the bottom for a button.

**`prologue/1-ruins`** · 1536 × 1024 · refs: `title/key-art`
> [Style B] The same floating sect long ago fallen quiet: faded roofs, moss on the steps, unlit lanterns, mist and pale moonlight, a sense of gentle sleep rather than ruin or danger. Muted blue-grey palette with a single tiny warm light far away. Calm lower third for text.

**`prologue/2-fox-finds-you`** · 1536 × 1024 · refs: `fox/sheet`, `title/key-art`
> [Style B] Close, warm moment: the small orange spirit fox (match the reference) sits on mossy stone steps looking up at the viewer with big gentle eyes, a soft glow around its tail, a single lit paper lantern beside it; misty sect gates softly out of focus behind. Calm lower third for text.

**`prologue/3-sect-awakens`** · 1536 × 1024 · refs: `title/key-art`, `prologue/1-ruins`
> [Style B] The same sect as the attached images, now waking at sunrise: one lantern after another glowing warm, light spreading across the roofs, mist lifting, peach blossoms opening, cranes taking flight. Hopeful and bright. Calm lower third for text.

**`dawn/bell`** · 1536 × 1024 · refs: `buildings/hall-1`
> [Style B] A small bronze bell hanging in a wooden bell frame with a red lacquer beam, on a terrace at sunrise, soft rays through mist, distant peaks, a few petals in the air. The bell is in the left third; the right two thirds are soft calm sky for a text card.

---

## 6. Map (Style B / S)

**`map/island-base`** · 1536 × 1024 · refs: **[`docs/map-layout-reference.png`](map-layout-reference.png)** (composition, required), `buildings/hall-1` (style)
> [Style B] A cute cartoon floating island for a xianxia sect, seen from above at a 3/4 isometric angle, filling the frame exactly like the attached layout reference: same outline, same proportions, same positions for every feature. A fresh green grassy plateau with layered brown rock cliffs and hanging vines underneath, fluffy white-and-lavender clouds around the base. At the back centre a tall round rock spire; in front of it a large raised stone terrace with grey stone retaining walls and a wide stair at the front. Back right: a tall round rock pillar with a zig-zag stone stair; back left: a low mossy knoll. In the centre a raised square stone plaza surrounded by a turquoise moat with four small red-railed wooden bridges. A stream runs from the moat to a waterfall that pours off the front edge. A small round pond at the right. Cream stone paths connect everything as in the reference. **Every numbered dashed area and every D1–D6 diamond in the reference must be an empty, flat clearing (grass or paving) — no buildings, trees or rocks on them.** Small trees, bamboo and rocks only along the outer rim. **No buildings, no characters, no labels, no numbers, no dashed lines, no text** — the reference's markings are guides only.

**Sky:** you may paint the sky (it's easier for image tools); `npm run art:optimize` removes everything sky-coloured that touches the image border, so the island sits on the game's own sky by day and night. Keep the clouds white/lavender (not sky-blue) so they stay.

After generating: compare with the reference (overlay at 50% opacity). If a clearing moved, nudge that place's `anchor` in `src/components/map/layout.ts` to sit on it, then run `npm test` (the layout test checks nothing overlaps).

**`map/cloud-fog`** · 1024 × 1024 · transparent · refs: `map/island-base`
> [Style S, without the isometric line] A soft, thick, rounded cloud bank in white and pale blue-grey ink-wash, puffy layered shapes, fading edges, seen from slightly above, usable to cover a locked area of a map. Transparent background.

### Disciples on the paths (A8) · Style S · refs: `buildings/hall-1`, `fox/sheet`, and `map/disciple-1` once it exists

Little sect disciples walk back and forth along the map's stone paths (`src/components/map/MapLife.tsx`). Until these exist the game draws simple SVG chibis; each painted file replaces its drawing automatically.

**Rules that the code depends on (all 11):**
- **Square, transparent, one figure.** Whole body visible, no ground patch, no cast shadow (the game draws a soft shadow).
- **Feet touch the bottom edge, centred left–right.** The game stands the image on the path by its bottom centre.
- **Facing right**, three-quarter view toward the front-right, caught mid-stride. The game flips the image when the disciple walks left and adds a little bob, so one pose is enough.
- **Size:** the figure fills about 85–90 % of the canvas height (chibi: head about one third of the height). On the map the image is 88 world units wide, so the figure reads at roughly the size of the Jade Spring Well's bucket.
- **The same character design for all 11:** same face, proportions and line weight; vary robe colour, sash, hairstyle and what they carry. Paint `map/disciple-1` first and attach it to every later prompt: *"The same chibi disciple design as the attached reference, now …"*
- **Night ones (`map/disciple-night-1..4`):** the disciple holds a glowing paper lantern out in front in the leading (right) hand, the **lantern's centre at about 75 % across and 50 % down the canvas**. The game draws the night glow there, above the darkness. Paint the figure in normal daylight colours (the game darkens the island at night); only the lantern itself glows.

| Asset | Prompt (after Style S, without the isometric line) |
|---|---|
| **`map/disciple-1`** | A tiny cute chibi xianxia sect disciple walking to the right, mid-stride: jade-green robe with a gold sash, black hair in a topknot with a jade ribbon, round friendly face, a rolled scroll tucked under one arm. |
| **`map/disciple-2`** | …in a cream-white robe with a cinnabar-red sash, hair in a low ponytail, carrying a small wooden water bucket by its rope handle. |
| **`map/disciple-3`** | …in a soft sky-blue robe with a white sash, two hair buns, hands tucked into wide sleeves, looking around happily. |
| **`map/disciple-4`** | …in a peach robe with a jade sash, a short bob haircut, holding a bamboo broom over one shoulder. |
| **`map/disciple-5`** | …in a cream-white robe with a jade sash and a small jade headband, carrying a stack of two thin books. |
| **`map/disciple-6`** | …an older senior disciple in a deep jade robe with a red sash and a little gold hairpin, hands clasped behind the back, calm smile. |
| **`map/disciple-7`** | …in a lilac robe with a gold sash, hair in two braids, carrying a small woven basket of glowing green spirit herbs. |
| **`map/disciple-night-1`** | `map/disciple-1`'s look (jade robe, gold sash, topknot), holding out a round red paper lantern with a warm glow. |
| **`map/disciple-night-2`** | `map/disciple-3`'s look (sky-blue robe, two buns), holding out a round red paper lantern with a warm glow. |
| **`map/disciple-night-3`** | `map/disciple-5`'s look (white robe, jade sash, headband), holding out a round red paper lantern with a warm glow. |
| **`map/disciple-night-4`** | `map/disciple-6`'s look (senior, deep jade robe), holding out a square paper lantern on a short pole with a warm glow. |

After optimizing, check them on the map (zoom in on the paths, day and night): feet on the path, not floating; walking left looks right too; the night glow sits on the painted lantern.

---

## 7. Buildings (Style S)

### Sect Hall (generate in order; each edits the previous)
**`buildings/hall-1`** · refs: none (**family reference: do this first**)
> [Style S] A modest small Chinese temple hall on a low grey stone platform with three steps: cream plaster walls, four red lacquer pillars on the front, a dark wooden door, a single hip-and-gable roof with jade-green glazed tiles, gently upturned eave corners with small gold tips, two small red paper lanterns hanging at the front corners. Simple, humble, tidy.

**`buildings/hall-2`** · refs: `hall-1`
> [Style S] The same hall as the reference, upgraded: the stone platform is wider, two small side wings with matching jade roofs are added left and right, a carved wooden plaque frame (blank, no text) over the door, a pair of small stone lion statues at the steps.

**`buildings/hall-3`** · refs: `hall-2`
> [Style S] The same hall upgraded again: the main hall now has a **second roof tier** above the first, more ornate gold trim along the eaves, a wide white stone terrace with balustrades, a bronze incense burner in front with a thin curl of smoke, banners in cinnabar red on poles.

**`buildings/hall-4`** · refs: `hall-3`
> [Style S] The same hall at its grandest: **three roof tiers** with roofs now glazed in warm gold, a soft golden halo of light above the top roof, floating motes of light, a grand stair of white jade, gentle auspicious clouds curling at the base. Majestic but still elegant and soft.

### Spirit Stone Mine
**`buildings/mine-1`** · refs: `hall-1`
> [Style S] A small spirit-stone mine: a mossy grey boulder outcrop with three short jade-green crystals poking out, a few loose pebbles, a soft glow from the crystals. Simple and small.

**`buildings/mine-2`** · refs: `mine-1`
> [Style S] The same mine upgraded: a timber-framed tunnel entrance built into the rock, a small wooden sign post (blank), more crystals of varied size, a pickaxe leaning on the frame.

**`buildings/mine-3`** · refs: `mine-2`
> [Style S] The same mine upgraded: short wooden rails leading out of the tunnel with a small wooden mine cart heaped with glowing green crystals, a hanging lantern at the entrance, a bigger crystal cluster on top of the rock.

**`buildings/mine-4`** · refs: `mine-3`
> [Style S] The same mine at its grandest: a giant glowing jade crystal rising from the top of the rock, smaller crystals spiraling around it, gentle light beams and sparkles, a gold-trimmed tunnel frame, two mine carts.

### Qi Gathering Array
**`buildings/array-1`** · refs: `hall-1`
> [Style S] A round flat stone platform seen in isometric view, a simple engraved circle and a small yin-yang (taiji) symbol carved in the center, faint jade-green glowing lines, two short stone pillars at the edge.

**`buildings/array-2`** · refs: `array-1`
> [Style S] The same array upgraded: four stone pillars around the edge, each topped with a small glowing jade orb, a ring of engraved rune patterns (abstract, not readable letters) glowing softly.

**`buildings/array-3`** · refs: `array-2`
> [Style S] The same array upgraded: six pillars with orbs, **two concentric rings** of glowing runes, one jade and one gold, wisps of qi light spiraling upward from the center.

**`buildings/array-4`** · refs: `array-3`
> [Style S] The same array at its grandest: eight pillars, three glowing rings, a radiant taiji orb floating above the center emitting a soft vertical column of jade light, small floating stones orbiting.

**`buildings/construction-overlay`** · refs: `hall-1`
> [Style S] Bamboo scaffolding lashed with rope forming a rough cube frame, a few hanging cloth sheets in cream, small puffs of white cloud and sparkles around it, as if a building is being transformed by magic. Transparent background; the center area is open so a building can show through.

---

## 8. Places (Style S) · refs for all: `hall-1`

| Asset | Prompt (after Style S) |
|---|---|
| **`places/training-grounds`** | Props for the centre of a stone plaza (the plaza itself is part of `map/island-base`): a low square stone altar with a bronze incense burner and a curl of pale smoke, two tall poles with red pennants on either side, a small drum on a stand. No floor beyond the altar's own base. |
| **`places/kitchen`** | A cozy small kitchen pavilion with an open front: a clay stove with a big round steaming pot, bamboo steamer baskets stacked, hanging garlic and dried peppers, a wooden table with bowls of rice and vegetables, warm light, a curl of steam rising. |
| **`places/jade-well`** | A round stone well with a jade-green rim and a small tiled roof on two red posts, a wooden bucket on a rope, a bamboo pipe trickling clear water into a stone basin, a calabash gourd hanging on the post, ferns around the base. |
| **`places/martial-plaza`** | A small open-air practice ground: three wooden training dummies, a stone lifting block, a rack with staves, a tall pole with a cinnabar pennant, sand-colored packed earth floor with a stone border. |
| **`places/cloud-terrace`** | A wooden viewing terrace jutting out over a cliff edge with a carved railing, a small open pavilion with a jade roof, a stone bench, a pine tree leaning over, clouds below. Sunny and airy. |
| **`places/moon-pavilion`** | A small elegant two-story pavilion with round moon windows, soft indigo and cream colors, a curved roof, paper lanterns glowing warm, a crescent-moon ornament on the roof ridge, a little bamboo grove behind. Peaceful and sleepy. |
| **`places/scripture-pavilion`** | A tall three-story library tower with jade roofs, windows glowing with warm candlelight, scroll racks visible inside the open ground floor, a stone lantern by the door, a few floating scrolls drifting around the top. |
| **`places/fox-den`** | A tiny round cottage built into a grassy mound with a round wooden door, a little curved roof of cinnabar tiles, a soft cushion and a small bowl at the entrance, a paper lantern, wildflowers around. Cute and cozy. |
| **`places/garden-gate`** | A white plaster wall section with a circular moon gate, a small jade-roof cap on the wall, flowering branches peeking over the wall, a stepping-stone path leading in. |
| **`places/sky-pier`** | A wooden pier on the cliff edge extending over clouds, red lacquer mooring posts with lanterns, and a small elegant flying boat moored alongside with a cream sail and a curved prow, floating gently. |
| **`places/ranking-stele`** | A tall upright stone stele on a turtle-shaped base, blank polished front face (no text) with a carved cloud border on top, a small incense stand in front, two short pine trees. |
| **`places/treasure-pavilion`** | A small ornate square pavilion with gold-trimmed jade roof, carved red lattice doors slightly open with a warm glow inside, display shelves with tiny treasures (jade discs, scrolls, a small vase) visible. |
| **`places/lotus-lake`** | Props to float on an existing round pond (the water is part of `map/island-base`): clusters of pink and white lotus flowers on large round leaves, a small curved wooden bridge with a red railing, a stone lantern on a rock, two koi. Transparent between the props. |
| **`places/summit-pagoda`** | A slender seven-tier pagoda on a rocky peak with jade-and-gold roofs, a bell hanging at each roof corner, clouds wrapping around its base, a glint of light at the top. |

---

## 9. Scene backgrounds (Style B) · 1536 × 1024 · main subject in the **top-centre box**, keep the rest calm for the UI panel

**How the game shows them (V5, built):** each place page draws its scene full-screen behind the content, cropped to fill (`object-cover`). The name plaque and paper-scroll panel then cover the middle and bottom.

**Measured crop** (place pages at 375–1920 px wide; source pixels of the 1536 × 1024 painting). See **[`scene-crop-guide.png`](scene-crop-guide.png)**, an exact overlay you can also give the image tool as a composition reference:

| Screen | Visible above the plaque and panel |
|---|---|
| Phones (375–430 wide, portrait) | **x 531–1005, y 0–318** (the top ~31%, middle ~31%) |
| Tablet (768) | x 384–1152, y 0–369 |
| Laptop / desktop / wide (1280–1920) | full width, y ≈ 32–380, plus side strips beside the panel (x < 170–370 and x > 1165–1365) down to the bottom |

- Put the **main subject** (the well, the stele, the stove…) inside **x 531–1005, y 60–318**. That is the only part every phone shows; the top ~60 px has the HUD chips in its corners.
- Let the scene **continue** across the full width of the top band for desktop.
- Keep the area **under the panel** (below y ≈ 320 in the middle) calm and low-detail, but still finished: players can now tap **View scene (观景)** on any painted place page to slide the panel away and see the whole painting.
- Until a scene exists, the page shows the sect map zoomed onto that place (`src/components/ScenePage.tsx`); the Summit Pagoda uses the map until `scenes/summit-pagoda` is painted.

| Asset | Prompt (after Style B) |
|---|---|
| **`scenes/sect-hall`** | Interior of a grand Chinese hall: red lacquer pillars, a raised dais with a carved screen at the back, a blank hanging scroll, incense smoke, warm light from tall lattice windows, polished stone floor. |
| **`scenes/training-grounds`** | The training courtyard at morning from eye level: stone floor with a taiji pattern, banners on poles, weapon racks at the sides, misty mountains beyond the low wall. |
| **`scenes/mine`** | Inside a softly glowing crystal cave: jade-green crystals in the walls, wooden support beams, a mine cart on rails at the side, warm lantern light mixing with green crystal glow. |
| **`scenes/array`** | Standing on the edge of a large glowing rune circle at twilight: pillars with glowing orbs, rings of light on the stone, qi wisps rising into a soft violet-blue sky. |
| **`scenes/kitchen`** | Warm kitchen interior: clay stove, steaming pot, bamboo steamers, shelves with jars and bowls, hanging herbs, window light, wooden table at the side. Cozy. |
| **`scenes/jade-well`** | A quiet courtyard with the jade-rimmed well under its little roof, a bamboo pipe trickling water into a basin, ferns and moss, soft green light filtering through bamboo. |
| **`scenes/martial-plaza`** | An open practice ground in fresh morning light: wooden dummies, packed sandy earth, pennants moving in the wind, pine trees and distant peaks. |
| **`scenes/cloud-terrace`** | View from the terrace railing over a vast sea of clouds in bright daylight, distant peaks, a pine branch framing the top corner, sunlight sparkling on the clouds. |
| **`scenes/moon-pavilion`** | Night interior of a calm bedroom pavilion: a low bed with soft quilts at the side, a round moon window showing a full moon and stars, paper lanterns glowing low, indigo and warm amber palette. |
| **`scenes/scripture-pavilion`** | Library interior: tall shelves of scrolls and bound books, a low desk with a brush, inkstone and an open book, a candle, golden-hour light through lattice windows, dust motes. |
| **`scenes/fox-den`** | Inside a tiny round cozy den: a woven cushion bed, a small bowl, dried flowers, a round window with a view of the garden, warm afternoon light. Leave the left third clear for the fox sprite. |
| **`scenes/garden`** | A walled Chinese garden: moon gate, winding stone path, pond with rocks, blossoming trees, bamboo, open flat beds in the middle ground. |
| **`scenes/sky-pier`** | Standing on the wooden pier: the flying boat moored at the side, lanterns on posts, a sea of clouds stretching to distant floating islands, warm sunset. |
| **`scenes/ranking-stele`** | A solemn stone courtyard with the tall blank stele in the background center, pine trees, soft morning mist, falling petals. Keep the stele face plain (no text). |
| **`scenes/treasure-pavilion`** | Treasure room interior: carved shelves with jade discs, small bronze vessels, scrolls in cases, silk cushions displaying ornaments, warm glow, a sense of wonder. |
| **`scenes/lotus-lake`** | A tranquil lotus lake at early evening: lotus flowers and leaves, a curved red bridge, a stone lantern, fireflies, reflections on still water. |
| **`scenes/summit-pagoda`** | *(added later; the page "The View from the Summit", opens at Sect Hall Lv4)* Standing on the top balcony of the tall pagoda at golden hour: a carved red-and-gold railing across the lower foreground, the sea of clouds far below, distant floating islands and peaks, a few cranes, warm sunlight. Keep the main view (sky, far islands) inside the crop-guide box; the railing can run along the bottom. |

---

## 10. Fox (Style S) · refs for all: `fox/sheet` · 1024 × 1024, transparent

**`fox/sheet`** · refs: none (**family reference: do this second**)
> [Style S] Character turnaround sheet of a small, round, cute orange spirit fox: cream-white chest and muzzle, cream inner ears with dark ear tips, a small cinnabar-red diamond mark on the forehead, big gentle dark eyes with a white highlight, small pink cheeks, short legs, and one large fluffy tail with a cream-white tip. Four views in a row: front, three-quarter, side, back. Neutral standing pose, consistent proportions, plain transparent background, no text.

| Asset | Prompt (after Style S + “the fox from the attached reference”) |
|---|---|
| **`fox/idle`** | sitting upright facing three-quarter front, tail curled around its paws, calm small smile. |
| **`fox/welcome`** | sitting and waving one front paw, ears up, happy open-mouth smile. |
| **`fox/reminder`** | sitting with its head tilted gently, one ear slightly lowered, curious friendly expression, holding a tiny rolled scroll in its mouth. |
| **`fox/celebrate`** | jumping joyfully in the air with all paws spread, eyes closed in happy arcs, small gold sparkles around. |
| **`fox/sleep`** | curled up in a round ball asleep, tail wrapped over its nose, eyes closed, peaceful. |
| **`fox/walk`** | walking to the right in side view, one paw raised mid-step, tail up. |
| **`fox/peek`** | peeking in from the left edge, only head and front paws visible, curious eyes (used at the edge of scene pages). |
| **`fox/tail`** | **only the tail**, by itself: one large fluffy orange tail with a cream-white tip, slightly curved, its base at the bottom center (the code places and fans out 1–5 copies behind the body). |
| | **How the game uses these (F4, built):** they are the **shop icons** on the Wardrobe card (64 px). The items worn *on* the four companions are drawn in code (`src/components/WardrobeArt.tsx`, positioned per form in `companionAnchors.ts`), so a painted icon never has to fit a body. Draw each item alone, centred, transparent. |
| **`fox/wardrobe-scarf`** | **only** a small knitted cinnabar-red scarf shaped to wrap a small fox's neck, front three-quarter view, no fox. |
| **`fox/wardrobe-lantern`** | **only** a tiny red paper lantern on a short bamboo stick, held at an angle, warm glow, no fox. |
| **`fox/wardrobe-straw-hat`** | **only** a small conical woven straw hat (douli) with a red cord, three-quarter view, no fox. |

### Companion evolution sheets (Style S)

These Art Gallery references show five forms from left to right across Qi Refining (练气), Foundation (筑基), Golden Core (金丹), Nascent Soul (元婴), and Spirit Severing (化神). Keep each companion recognizable at every stage and use the same three-quarter view across the row.

| Asset | Approved design |
|---|---|
| `pets/turtle-evolution` | **Sea Guardian Turtle (镇海玄龟)**. The gold ginkgo marks stay visible as the jade shell grows sea curls and mountain peaks. |
| `pets/fox-evolution` | **Autumn Lantern Fox (秋灯灵狐)**. The cinnabar forehead diamond stays visible as the fox grows from one to five cream-tipped ginkgo tails. |
| `pets/horse-evolution` | **Cloud-Striding Horse (踏云天骏)**. The chestnut pony keeps its ginkgo blaze and grows a fiery mane, clouds, and lightning. |
| `pets/rabbit-evolution` | **Moon Palace Rabbit (广寒玉兔)**. The bent ear and crescent fur mark stay visible as the rabbit gains osmanthus accents, frost-blue wisps, and a gold moon arc. |

**In the game (Dec 2026):** players **choose one of these four companions at founding**. `npm run art:optimize` cuts each sheet into five sprites, `companions/<id>-1` … `-5` (512 px, transparent, each form filling its frame, bottom-centred). The game shows the form for the player's realm on the map next to the Companion Lodge, in the speech bubble, on the Companion page (with the whole evolution path), on the Dawn Bell and in the tutorial. **To improve one form later**, generate a dedicated 1024 × 1024 transparent sprite of it (same view, figure filling the frame, feet near the bottom edge), save it as `art-src/companions/<id>-<n>.png` and run `npm run art:optimize`. It replaces the cut-out under the same key. Mood poses (welcome, celebrate, sleep) per companion would be a nice later addition.

---

## 11. Decorations (Style S) · refs: `buildings/hall-1` · 1024 × 1024, transparent, each standing on a small patch of its own ground

| Asset | Prompt (after Style S) |
|---|---|
| **`decorations/bamboo`** | A small cluster of five green bamboo stalks of different heights with leaves, on a little mossy mound. |
| **`decorations/peach`** | A small peach blossom tree with a twisting dark trunk and a full canopy of pink blossoms, a few petals falling. |
| **`decorations/peony`** | A low oval flower bed with a carved stone edge full of large pink, red and white peonies with green leaves. |
| **`decorations/spring`** | A small round spring pond edged with rocks, clear turquoise water with a faint glow, a lotus pad, a tiny stone lantern. |
| **`decorations/plum`** | A small plum tree with dark angular branches and white-pink plum blossoms. |
| **`decorations/maple`** | A small maple tree with a canopy of red and orange autumn leaves, a few leaves on the ground. |
| **`decorations/lotus`** | A small round lotus pot (glazed jade ceramic) with water, two lotus flowers and round leaves. |
| **`decorations/lantern-pair`** | Two tall red Chinese lanterns with gold tassels hanging from a small wooden frame (Spring Festival). |
| **`decorations/willow`** | A small weeping willow tree with long soft green hanging branches (Qingming). |
| **`decorations/dragon-boat`** | A small festive dragon boat with a carved dragon head and colorful scales on a patch of water (Dragon Boat Festival). |
| **`decorations/moon-stand`** | A low wooden moon-viewing table with a plate of round mooncakes, a teapot and a small rabbit-shaped lantern (Mid-Autumn). |
| **`decorations/snow-plum`** | A small wintersweet tree with yellow blossoms on bare branches, a light dusting of snow on the branches and ground (Winter Solstice). |

---

## 12. UI kit and icons

| Asset | Size → export | Prompt |
|---|---|---|
| **`ui/panel-scroll`** | 1024 × 1024 → 768 | [Style U] An empty unrolled horizontal paper scroll panel, cream rice paper with subtle texture, dark wooden rollers at the left and right ends with gold caps, a thin ink border line inside. Empty center. |
| **`ui/frame-jade`** | 1024 × 1024 → 512 | [Style U] An empty square decorative frame of carved pale jade with small cloud-scroll corners and a thin gold inner line, transparent center. |
| **`ui/button-lacquer`** | 1536 × 1024 → 512 | [Style U] A wide rounded rectangular button of glossy cinnabar red lacquer with a thin gold border and small cloud motifs at both ends, soft highlight on top. Empty center. |
| **`ui/plaque`** | 1536 × 1024 → 512 | [Style U] An empty horizontal wooden name plaque with a dark lacquer face and a carved gold border, small cloud ornaments at the corners. Empty face (no text). |
| **`ui/talisman-quicklog`** | 1024 × 1024 → 256 | [Style U] A single vertical yellow paper talisman with abstract red ink swirls (not readable characters), slightly curled, a faint magical glow around it. |
| **`ui/seal-stamp`** | 1024 × 1024 → 256 | [Style U] A square cinnabar-red seal-stamp impression with an irregular ink-press texture and an abstract carved pattern inside (no readable characters). |
| **`ui/badge-cloud`** | 1024 × 1024 → 128 | [Style U] A small round notification badge in cinnabar red lacquer with a thin gold rim and a tiny cloud curl on top. Empty center. |
| **`icons/stone`** | 1024 → 256 | [Style S] One faceted jade-green spirit stone crystal, glowing softly, as a game resource icon. |
| **`icons/qi`** | 1024 → 256 | [Style S] A swirling orb of pale cyan-white qi energy with small wisps, as a game resource icon. |
| **`icons/wen`** | 1024 → 256 | [Style S] A rolled paper scroll tied with a red cord with a soft golden glow, as a game resource icon. |
| **`icons/diet`** | 1024 → 256 | [Style S] A blue-and-white porcelain bowl of steaming rice with chopsticks resting on it. |
| **`icons/exercise`** | 1024 → 256 | [Style S] A wooden training staff crossed with a small red tasselled fan. |
| **`icons/outdoor`** | 1024 → 256 | [Style S] A soft sun peeking from behind a small cloud and a pine branch. |
| **`icons/sleep`** | 1024 → 256 | [Style S] A crescent moon resting on a small soft cloud with two tiny stars. |
| **`icons/water`** | 1024 → 256 | [Style S] A calabash gourd water bottle with a red cord and a single water drop. |
| **`icons/study`** | 1024 → 256 | [Style S] An open thread-bound book with a calligraphy brush lying across it. |
| **`icons/app`** | 1024 → 512 | [Style S, front view not isometric] App icon: the cute orange spirit fox's face (match `fox/sheet`) in front of a small jade-roofed hall silhouette, on a round cream background with a cinnabar border. Simple and bold enough to read at small size. |

### Achievement seals (Book of Fate), 16 × `achievements/<id>` · 1024 → 256 · refs: `ui/seal-stamp`
Template: **[Style U] A round cinnabar-and-gold achievement medallion with a cloud-pattern rim; in the center, a small painted emblem of: _{emblem}_. No text.**

| id | emblem |
|---|---|
| `first-step` | a single footprint on a stone step |
| `stone-gatherer` | three small jade crystals |
| `builder` | a tiny hall roof with a hammer |
| `full-day` | six small petals forming a circle |
| `seven-seals` | seven small red seals in an arc |
| `bookworm` | a stack of three books with a bookmark |
| `sunseeker` | a sun over mountains |
| `well-rested` | a crescent moon and a pillow |
| `hydrated` | a gourd with water drops |
| `gardener` | a sprouting seedling in a pot |
| `collector` | a small treasure chest |
| `kind-heart` | a paper crane carrying a blossom |
| `fellow-travelers` | two small boats side by side |
| `golden-core` | a glowing golden orb |
| `immortal-sect` | a three-tier golden roof |
| `deep-focus` | an incense stick with a curl of smoke |

---

## 13. Checklist

Order: **references first**, then screens and map, then buildings (they are the most visible), then places, fox, scenes, decorations, UI, achievements. Tick a box when its WebP is in `src/assets/art/` (made by `npm run art:optimize`). `npm test` checks that every file name is in the catalog and within its size limit.

**References**
- [x] `fox/sheet`
- [x] `buildings/hall-1`
- [x] `pets/turtle-evolution`
- [x] `pets/fox-evolution`
- [x] `pets/horse-evolution`
- [x] `pets/rabbit-evolution`

**Companion forms** (cut automatically from the sheets above; replace any with a dedicated sprite under the same key)
- [x] `companions/turtle-1` · [x] `companions/turtle-2` · [x] `companions/turtle-3` · [x] `companions/turtle-4` · [x] `companions/turtle-5`
- [x] `companions/fox-1` · [x] `companions/fox-2` · [x] `companions/fox-3` · [x] `companions/fox-4` · [x] `companions/fox-5`
- [x] `companions/horse-1` · [x] `companions/horse-2` · [x] `companions/horse-3` · [x] `companions/horse-4` · [x] `companions/horse-5`
- [x] `companions/rabbit-1` · [x] `companions/rabbit-2` · [x] `companions/rabbit-3` · [x] `companions/rabbit-4` · [x] `companions/rabbit-5`

**Screens and map**
- [x] `title/key-art` · [x] `title/key-art-mobile`
- [x] `prologue/1-ruins` · [x] `prologue/2-fox-finds-you` · [x] `prologue/3-sect-awakens`
- [x] `dawn/bell`
- [x] `map/island-base` · [x] `map/cloud-fog`

**Living map (A8)**
- [x] `map/disciple-1` · [x] `map/disciple-2` · [x] `map/disciple-3` · [x] `map/disciple-4` · [x] `map/disciple-5` · [x] `map/disciple-6` · [x] `map/disciple-7`
- [x] `map/disciple-night-1` · [x] `map/disciple-night-2` · [x] `map/disciple-night-3` · [x] `map/disciple-night-4`

**Buildings**
- [x] `buildings/hall-2` · [x] `buildings/hall-3` · [x] `buildings/hall-4`
- [x] `buildings/mine-1` · [x] `buildings/mine-2` · [x] `buildings/mine-3` · [x] `buildings/mine-4`
- [x] `buildings/array-1` · [x] `buildings/array-2` · [x] `buildings/array-3` · [x] `buildings/array-4`
- [x] `buildings/construction-overlay`

**Places**
- [x] `places/training-grounds` · [x] `places/kitchen` · [x] `places/jade-well` · [x] `places/martial-plaza`
- [x] `places/cloud-terrace` · [x] `places/moon-pavilion` · [x] `places/scripture-pavilion` · [x] `places/fox-den`
- [x] `places/garden-gate` · [x] `places/sky-pier` · [x] `places/ranking-stele`
- [x] `places/treasure-pavilion` · [x] `places/lotus-lake` · [x] `places/summit-pagoda`

**Fox**
- [ ] `fox/idle` · [ ] `fox/welcome` · [ ] `fox/reminder` · [ ] `fox/celebrate` · [ ] `fox/sleep`
- [ ] `fox/walk` · [ ] `fox/peek` · [ ] `fox/tail`
- [ ] `fox/wardrobe-scarf` · [ ] `fox/wardrobe-lantern` · [ ] `fox/wardrobe-straw-hat`

**Scenes**
- [x] `scenes/sect-hall` · [x] `scenes/training-grounds` · [x] `scenes/mine` · [x] `scenes/array`
- [x] `scenes/kitchen` · [x] `scenes/jade-well` · [x] `scenes/martial-plaza` · [x] `scenes/cloud-terrace`
- [x] `scenes/moon-pavilion` · [x] `scenes/scripture-pavilion` · [x] `scenes/fox-den` · [x] `scenes/garden`
- [x] `scenes/sky-pier` · [x] `scenes/ranking-stele` · [x] `scenes/treasure-pavilion` · [x] `scenes/lotus-lake`
- [x] `scenes/summit-pagoda` *(added for the Summit page)*

**Decorations**
- [x] `decorations/bamboo` · [x] `decorations/peach` · [x] `decorations/peony` · [x] `decorations/spring`
- [ ] `decorations/plum` · [ ] `decorations/maple` · [ ] `decorations/lotus`
- [ ] `decorations/lantern-pair` · [ ] `decorations/willow` · [ ] `decorations/dragon-boat` · [ ] `decorations/moon-stand` · [ ] `decorations/snow-plum`

**UI and icons**
- [ ] `ui/panel-scroll` · [ ] `ui/frame-jade` · [ ] `ui/button-lacquer` · [ ] `ui/plaque`
- [x] `ui/talisman-quicklog` · [ ] `ui/seal-stamp` · [ ] `ui/badge-cloud`
- [x] `icons/stone` · [x] `icons/qi` · [x] `icons/wen`
- [x] `icons/diet` · [x] `icons/exercise` · [x] `icons/outdoor` · [x] `icons/sleep` · [x] `icons/water` · [x] `icons/study`
- [ ] `icons/app`

**Achievements**
- [x] `first-step` · [x] `stone-gatherer` · [x] `builder` · [x] `full-day` · [x] `seven-seals` · [x] `bookworm` · [x] `sunseeker` · [x] `well-rested`
- [x] `hydrated` · [x] `gardener` · [x] `collector` · [x] `kind-heart` · [x] `fellow-travelers` · [x] `golden-core` · [x] `immortal-sect` · [x] `deep-focus`
