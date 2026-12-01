import { N8GAMES_REPO, N8GAMES_URL } from '.'
import { nickCredit } from './nick'

/**
 * The n8games page (/builds/n8games): the owner-approved preview's words and
 * order (round two, 2026-11-16), as data. The shelf of games is
 * data/n8games/games/; this is the rest. Facts are from
 * github.com/n8watkins/n8-party-games, main on 2026-11-16.
 */

const P = '/games/n8games/page'

export const HERO = {
  line: 'Party games for friends in one room, each on their own phone.',
  play: N8GAMES_URL,
  /**
   * Four scripted players in the live party room (2026-11-22), from its big screen, cropped to
   * the floor (no join code, QR code or address): the lights under Cork & Bell and Tin Derby.
   */
  clip: {
    alt: 'A loop from the real party room: on the bar floor, under the lights of the games you can play, a red pawn kicks a blue one over and it gets back up, a ghost points and laughs, and an orange pawn jumps.',
    /** The phone crop's poster, as a still elsewhere (the /games card). */
    posterAlt: 'The real party room: a red and a blue pawn in a pool of light on the bar floor, a white ghost pointing and laughing "HA HA", and an orange pawn jumping, each with its name tag.',
    /** From 760px: the wide strip of floor. */
    wide: { webm: `${P}/hero-wide.webm`, mp4: `${P}/hero-wide.mp4`, poster: `${P}/hero-wide-poster.webp`, width: 960, height: 408 },
    /** On a phone: a taller crop on the pieces. */
    tall: { webm: `${P}/hero-tall.webm`, mp4: `${P}/hero-tall.mp4`, poster: `${P}/hero-tall-poster.webp`, width: 640, height: 414 },
  },
}

export interface Piece {
  id: 'pawn' | 'ghost' | 'robot' | 'slime'
  name: string
  line: string
  /** The piece on its own, for the row under the stage. */
  face: string
  faceSize: { width: number; height: number }
  clip: { webm: string; mp4: string; poster: string }
  alt: string
}

/**
 * The pieces (owner, 2026-11-16: "all the pieces ... the four pieces on the bottom
 * with the carousel going through each piece. If you hover over the piece, it
 * shows that piece moving around."). All four can be picked in the live room.
 * Every clip is from a real party room: the pawn's kick and the ghost's fade from the
 * live site's painted bar (2026-11-22), the robot's and the slime's own moves from a
 * local Worker of the games site's main (4377a6a, 2026-11-30), drawn in software one frame
 * at a time (scripts/n8games-pieces/record.mjs).
 */
export const PIECES: Piece[] = [
  {
    id: 'pawn',
    name: 'Pawn',
    line: 'The bump. Wind up, kick, and a friend goes sliding out of their light.',
    face: `${P}/fl-pawn.webp`,
    faceSize: { width: 180, height: 179 },
    clip: { webm: `${P}/piece-pawn.webm`, mp4: `${P}/piece-pawn.mp4`, poster: `${P}/piece-pawn-poster.webp` },
    alt: 'In the party room, a red pawn steps up and kicks a blue pawn, which flies back, lands on its side and gets up; the blue one walks back and kicks the red one the other way, and both walk back to where they started.',
  },
  {
    id: 'ghost',
    name: 'Ghost',
    line: 'The fade. It turns see-through for a moment: kick a faded ghost and it scares you off, and if it drifts through you, you get spooked.',
    face: `${P}/fl-ghost.webp`,
    faceSize: { width: 180, height: 192 },
    clip: { webm: `${P}/piece-ghost.webm`, mp4: `${P}/piece-ghost.mp4`, poster: `${P}/piece-ghost-poster.webp` },
    alt: 'In the party room, a white ghost turns see-through; a red pawn kicks at it, the kick goes straight through, and the pawn goes pale, freezes and scurries off, then walks back as the ghost turns solid again.',
  },
  {
    id: 'robot',
    name: 'Robot',
    line: 'The hook. It throws a hook on a chain, and whoever it catches is pulled across the floor to the robot. Its jump is stilts: up on its legs, a kick swings through under it.',
    face: `${P}/fl-robot.webp`,
    faceSize: { width: 180, height: 191 },
    clip: { webm: `${P}/piece-robot.webm`, mp4: `${P}/piece-robot.mp4`, poster: `${P}/piece-robot-poster.webp` },
    alt: 'In the party room, a teal robot throws a hook on a chain at a red pawn and pulls it across the floor to its side; then the robot shoots up on its legs, the pawn kicks and the kick swings through under it, and the pawn walks back.',
  },
  {
    id: 'slime',
    name: 'Slime',
    line: 'Hard or soft. Hard, a kick bounces off and a hook clangs off; soft, a hook sticks in it and drags the robot over. And it shoves whatever is in its way.',
    face: `${P}/fl-slime.webp`,
    faceSize: { width: 180, height: 108 },
    clip: { webm: `${P}/piece-slime.webm`, mp4: `${P}/piece-slime.mp4`, poster: `${P}/piece-slime-poster.webp` },
    alt: 'In the party room, a yellow slime turns hard and a red pawn kicks it, bounces off and is knocked back; the slime walks into the pawn and shoves it along the floor; then the slime goes soft, a teal robot throws its hook at it, the hook sticks and the robot is dragged over to the slime.',
  },
]

/**
 * The robot's and the slime's own moves, live in the room (n8-party-games #69, the
 * counters #95 and #97; lobby/shared/robot.js, slime.js and counters.js, main on 2026-11-30).
 */
export const MOVES = {
  title: "The robot's and the slime's own moves",
  image: { src: `${P}/piece-robot-poster.webp`, width: 640, height: 400, alt: 'In the party room, a teal robot up on its long legs while a red pawn kicks and the kick swings through under it.' },
  moves: [
    { piece: 'Robot', name: 'Hook', line: 'It throws a hook on a chain, and whoever it catches is pulled across the floor to the robot.' },
    { piece: 'Robot', name: 'Stilts', line: 'It shoots up on its legs. A kick swings through under it, and a hook that lands drags the thrower to the robot instead.' },
    { piece: 'Slime', name: 'Harden', line: 'It turns hard. A kick bounces off and knocks the kicker back, and a hook clangs off.' },
    { piece: 'Slime', name: 'Absorb', line: 'It goes soft. A hook sticks in it and drags the robot over, and a hard slime walking into a soft one gets swallowed.' },
    { piece: 'Slime', name: 'Shove', line: 'It shoves the piece in front of it away.' },
  ],
  counters: 'And the counters: ride the hook (a pawn being pulled kicks in mid-air), cut the line, cannonball, tug of war and steal.',
}

/**
 * The rooms a party can be in today, in the picker's order (ROOMS in lobby/shared/rooms.js,
 * main on 2026-11-30). Each picture is the live site's posed room (/lobby/look3d/still.html,
 * shot=vote), taken 2026-11-30 and cropped clear of its join code.
 */
export const ROOMS = {
  title: 'Seven rooms',
  line: 'The host picks the room, and the whole party moves there together.',
  rooms: [
    { id: 'bar', name: 'The bar', alt: 'The bar: four pawns on a wooden floor under red lamps, the game posters in small frames, a chalkboard and a jukebox.' },
    { id: 'ship', name: 'The star lounge', alt: 'The star lounge: four pawns on a white deck, the game posters against a starry window, and a glowing globe.' },
    { id: 'arcade', name: 'The arcade', alt: 'The arcade: four pawns on a confetti carpet, the game posters in neon frames, and a claw machine.' },
    { id: 'camp', name: 'The campfire', alt: 'The campfire: four pawns on a forest floor under paper lanterns, with a tent and a fire.' },
    { id: 'roof', name: 'The rooftop', alt: 'The rooftop: four pawns on a roof at night, the game posters against the city lights, and a fan box.' },
    { id: 'navy', name: 'The studio', alt: 'The studio: four pawns on a blue grid floor under spotlights, and a prize wheel.' },
    { id: 'fair', name: 'The pier fair', alt: 'The pier fair: four pawns on a boardwalk under bunting, before teal stripes, and a strength tester.' },
  ].map((r) => ({ ...r, src: `${P}/room-${r.id}.webp`, width: 720, height: 405 })),
}

/**
 * Where this is going: what is really planned. Flood and Fox Trouble hang on the room's
 * wall as "Coming soon" and are "Planned" in the party games README's credit table; the three
 * rooms are concepts on the live rooms page (/lobby/look3d/rooms/), not in the picker.
 */
export const NEXT = {
  games: {
    title: 'Two more games',
    line: 'Flood: climb before the water rises. Fox Trouble: solve the room together, and cause trouble. Both hang on the wall already, as coming soon.',
  },
  rooms: {
    title: 'Three more rooms',
    line: 'Still drawings, not in the room picker yet.',
    images: [
      { src: `${P}/room-alley.webp`, width: 560, height: 289, alt: 'The party room drawn as a night alley: two pawns on the dark cobbles, a black cat and a steaming food stall.', caption: 'An alley' },
      { src: `${P}/room-submarine.webp`, width: 560, height: 289, alt: 'The party room drawn inside a submarine: two pawns on a green grid floor under a brass porthole.', caption: 'A submarine' },
      { src: `${P}/room-train.webp`, width: 560, height: 289, alt: 'The party room drawn as a night train carriage: two pawns on a red carpet, a door, and lit windows going by.', caption: 'A night train' },
    ],
  },
}

export const MAKE = {
  heading: 'Want to make a game?',
  lines: [
    'You can. A game is its own little project that tells the room its name, its players and its rules.',
    "Games hang on the room's wall with a lamp over each, and the party votes by standing in its light.",
    'The README says how a game gets in.',
  ],
  readme: `${N8GAMES_REPO}#how-a-game-gets-in`,
  note: 'Open source, MIT License.',
}

/** Nick Saraev, as the party games README credits him (its "Credit" section), in the same card as the game pages (./nick.ts). */
export const NICK = nickCredit({
  lines: [
    'The party games started from build prompts by Nick Saraev, published with two of his Claude Fable 5.2 videos. Each of his prompts is a single-player build; each game here takes one and remakes it for friends playing together on their phones.',
  ],
})

/** The room's sounds, from lobby/public/sounds/CREDITS.txt (main, 2026-11-16): Kenney's packs, then one recording page per Freesound recordist. */
export const SOUNDS = {
  body: "Every sound in the room was made from a recording its maker gave to the public domain (CC0). Most come from Kenney's sound packs.",
  kenney: [
    { label: 'Kenney: Interface Sounds', href: 'https://kenney.nl/assets/interface-sounds' },
    { label: 'Impact Sounds', href: 'https://kenney.nl/assets/impact-sounds' },
    { label: 'RPG Audio', href: 'https://kenney.nl/assets/rpg-audio' },
    { label: 'Casino Audio', href: 'https://kenney.nl/assets/casino-audio' },
  ],
  recordists: [
    { name: 'Breviceps', href: 'https://freesound.org/people/Breviceps/sounds/462362/' },
    { name: 'connerdrake98', href: 'https://freesound.org/people/connerdrake98/sounds/701175/' },
    { name: 'DavidJGurney', href: 'https://freesound.org/people/DavidJGurney/sounds/275802/' },
    { name: 'DeezSoundzTho', href: 'https://freesound.org/people/DeezSoundzTho/sounds/407428/' },
    { name: 'dr_skitz', href: 'https://freesound.org/people/dr_skitz/sounds/353925/' },
    { name: 'esperar', href: 'https://freesound.org/people/esperar/sounds/170768/' },
    { name: 'florianreichelt', href: 'https://freesound.org/people/florianreichelt/sounds/683101/' },
    { name: 'kaydinhamby', href: 'https://freesound.org/people/kaydinhamby/sounds/382637/' },
    { name: 'keweldog', href: 'https://freesound.org/people/keweldog/sounds/181718/' },
    { name: 'qubodup', href: 'https://freesound.org/people/qubodup/sounds/60013/' },
    { name: 'Raventhornn', href: 'https://freesound.org/people/Raventhornn/sounds/181189/' },
    { name: 'sammy214', href: 'https://freesound.org/people/sammy214/sounds/316926/' },
    { name: 'schots', href: 'https://freesound.org/people/schots/sounds/452749/' },
    { name: 'semccab', href: 'https://freesound.org/people/semccab/sounds/154399/' },
    { name: 'simkiott', href: 'https://freesound.org/people/simkiott/sounds/43404/' },
    { name: 'skymary', href: 'https://freesound.org/people/skymary/sounds/412017/' },
    { name: 'SpliceSound', href: 'https://freesound.org/people/SpliceSound/sounds/218318/' },
    { name: 'Streety', href: 'https://freesound.org/people/Streety/sounds/26349/' },
    { name: 'tonmayster', href: 'https://freesound.org/people/tonmayster/sounds/685111/' },
  ],
  file: 'https://github.com/n8watkins/n8-party-games/blob/main/lobby/public/sounds/CREDITS.txt',
}

/** "How it works", folded, for the curious. */
export const HOW = [
  'One Cloudflare Worker serves the site, the party room and every game.',
  'Each party is one Durable Object. It sleeps between moves, so a room nobody touches costs nothing.',
  'The room is drawn in three.js, with a flat drawing for devices that cannot do 3D.',
  'No framework: the browser loads plain modules.',
]

/**
 * The things that drift behind the page: picture, width in px, where it rests
 * (x over 50 hugs the right edge, under 50 the left; y as % of the page), how
 * far it drifts (px), how long a drift and a bob take (s), its lean. The "chill"
 * mood of the preview: ten of them.
 */
export const FLOATERS = [
  // Not a car: the hero's red car drives off at this edge, about this height.
  { img: 'trophy', w: 50, x: 94, y: 12, dx: -30, dy: 16, drift: 30, bob: 4.0, r: 6 },
  { img: 'mask-jester', w: 62, x: 5, y: 26, dx: 26, dy: 22, drift: 27, bob: 4.8, r: -7 },
  { img: 'key', w: 50, x: 95, y: 40, dx: -24, dy: 26, drift: 25, bob: 4.4, r: -10 },
  { img: 'trophy', w: 50, x: 4, y: 53, dx: 22, dy: -24, drift: 26, bob: 3.9, r: -5 },
  { img: 'mask-moon', w: 58, x: 95, y: 67, dx: -26, dy: 22, drift: 28, bob: 4.7, r: -6 },
  { img: 'flag', w: 46, x: 5, y: 81, dx: 24, dy: -26, drift: 24, bob: 3.7, r: 8 },
  { img: 'card', w: 38, x: 90, y: 27, dx: -26, dy: 24, drift: 25, bob: 4.5, r: -12 },
  { img: 'car-teal', w: 78, x: 6, y: 38, dx: 44, dy: -8, drift: 30, bob: 4.3, r: -2 },
  { img: 'mask-fox', w: 58, x: 94, y: 55, dx: -30, dy: 24, drift: 29, bob: 5.2, r: 6 },
  { img: 'card', w: 36, x: 8, y: 68, dx: 30, dy: -28, drift: 23, bob: 4.1, r: 9 },
] as const

export const floaterSrc = (img: string) => `${P}/fl-${img}.webp`
