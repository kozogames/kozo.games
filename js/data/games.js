/**
 * kozo - 21 Games Master Catalog
 * Clean data structure with metadata, device controls, and categories
 */

const GAMES_DATA = [
  {
    id: 'snake',
    title: 'Snake',
    thumbnail: 'assets/thumbnails/snake.png',
    category: 'Arcade',
    badge: 'Popular',
    rating: 4.9,
    plays: '48.2K',
    difficulty: 'Easy',
    orientation: 'Any',
    accentColor: '#10b981',
    description: 'Smooth 60fps classic Snake! Eat red apples to boost your score, dodge scattered bombs in advanced stages, and set a new high score.',
    tags: ['Score Only', 'Touch Friendly', 'Smooth 60fps', 'Apple & Bombs'],
    controls: {
      keyboard: 'Arrow Keys or W/A/S/D to turn • Space to pause',
      touch: 'Swipe Up/Down/Left/Right or use on-screen D-Pad',
      mouse: 'Click directional arrows on screen'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a4 4 0 0 0-4 4v4a4 4 0 0 1-4 4 4 4 0 0 0 0 8h8a4 4 0 0 0 4-4v-4a4 4 0 0 1 4-4 4 4 0 0 0 0-8h-8z"/><circle cx="12" cy="6" r="1" fill="currentColor"/></svg>`
  },
  {
    id: '2048',
    title: '3D Harvest Valley',
    thumbnail: 'assets/thumbnails/2048.png',
    category: 'Simulation',
    badge: '3D Sim',
    rating: 4.9,
    plays: '74.2K',
    difficulty: 'Medium',
    orientation: 'Landscape',
    accentColor: '#76C84D',
    description: 'Drive your stylized red harvester across vibrant low-poly fenced fields! Cut regrowing Wheat, Corn, Tomatoes, and Pumpkins, unload into the metallic Barn Silo for coins and XP, upgrade cutter blade width, speed, cargo, and yield, unlock new land plots, and deploy automated helper drones.',
    tags: ['3D Low-Poly', 'Farm Sim', '4 Crop Plots', 'Helper Drones'],
    controls: {
      keyboard: 'WASD / Arrow Keys to drive • E for Upgrades • C for 3D Camera',
      touch: 'Drag virtual joystick anywhere on screen to drive',
      mouse: 'Click & drag soft joystick or use WASD / Arrow keys'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 17h18M5 17v-4a2 2 0 0 1 2-2h4v6M11 11h4a2 2 0 0 1 2 2v4"/><circle cx="7" cy="17" r="2.5"/><circle cx="17" cy="17" r="2.5"/><path d="M14 6l-2 5h4z"/><path d="M3 13h2M19 13h2"/></svg>`
  },
  {
    id: 'flappy-bird',
    title: 'Cyber Flap',
    thumbnail: 'assets/thumbnails/flappy-bird.png',
    category: 'Arcade',
    badge: 'Addictive',
    rating: 4.7,
    plays: '55.1K',
    difficulty: 'Hard',
    orientation: 'Portrait',
    accentColor: '#06b6d4',
    description: 'Fly your ball through a lush forest, slipping between real trees! Reach the mid-stage checkpoint flag to save your progress, earn 10 gold coins per stage, and unlock 15 ball skins.',
    tags: ['Forest Adventure', 'Checkpoint Flag', '10 Coins/Stage', '15 Ball Skins'],
    controls: {
      keyboard: 'Spacebar or Up Arrow to flap thrusters',
      touch: 'Tap anywhere on the screen',
      mouse: 'Left Click anywhere on the screen'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 13c3-3 6-3 9 0 3-3 6-3 9 0"/><circle cx="17" cy="8" r="3"/><path d="M4 14l3-3m5 3l3-3m5 3l2-2"/></svg>`
  },
  {
    id: 'tetris',
    title: 'Tetro Stack',
    thumbnail: 'assets/thumbnails/tetris.png',
    category: 'Puzzle',
    badge: 'Pro Arcade',
    rating: 4.9,
    plays: '71.0K',
    difficulty: 'Medium',
    orientation: 'Portrait',
    accentColor: '#f97316',
    description: 'Fast-paced beveled crystal tetrominoes with 3-piece queue, Hold slot, ghost landing guide, combos, and escalating stage challenges.',
    tags: ['Fast Paced', 'Combos', 'Hold & Hard Drop', 'Progressive Levels'],
    controls: {
      keyboard: 'Left/Right to move • Up to rotate • Down soft drop • Space hard drop • C to hold • P pause',
      touch: 'Swipe to move/drop • Tap to rotate • Virtual controller',
      mouse: 'Click virtual controller or drag/click stage'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="10" y="3" width="7" height="7" rx="1"/><rect x="10" y="10" width="7" height="7" rx="1"/><rect x="17" y="10" width="7" height="7" rx="1"/></svg>`
  },
  {
    id: 'pong',
    title: 'Ping Pong',
    thumbnail: 'assets/thumbnails/pong.png',
    category: 'Arcade',
    badge: 'Pro Match',
    rating: 4.7,
    plays: '33.9K',
    difficulty: 'Easy',
    orientation: 'Landscape',
    accentColor: '#10b981',
    description: 'High-definition tournament table tennis! First to 3 goals wins 50 coins and leaderboard points. Unlock 7 table colors & shapes, customize paddles, and beat progressively stronger AI.',
    tags: ['First to 3 Goals', '7 Tables & Paddles', 'Global Ranks', 'Mouse & Touch'],
    controls: {
      keyboard: 'W/S for Player 1 • Up/Down for Player 2',
      touch: 'Drag paddle vertically with your finger',
      mouse: 'Move mouse vertically to steer paddle'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="4" y1="6" x2="4" y2="18"/><line x1="20" y1="8" x2="20" y2="16"/><circle cx="12" cy="12" r="2"/></svg>`
  },
  {
    id: 'memory-match',
    title: 'Quantum Memory',
    thumbnail: 'assets/thumbnails/memory-match.png',
    category: 'Puzzle',
    badge: 'Brain Booster',
    rating: 4.7,
    plays: '28.3K',
    difficulty: 'Medium',
    orientation: 'Any',
    accentColor: '#3b82f6',
    description: 'Flip large, crisp cards in Solo mode or challenge a friend in 2-Player Turn-Based Memory across 16, 22, or 30 cards!',
    tags: ['Memory', '1P / 2P Turn-Based', 'Tap Friendly', 'Multiple Grid Sizes'],
    controls: {
      keyboard: 'Number keys or Tab + Enter to flip cards',
      touch: 'Tap any card to flip',
      mouse: 'Click cards with mouse cursor'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><rect x="13" y="13" width="8" height="8" rx="2"/></svg>`
  },
  {
    id: 'tic-tac-toe',
    title: 'Tic-Tac-Toe Neo',
    thumbnail: 'assets/thumbnails/tic-tac-toe.png',
    category: 'Strategy',
    badge: 'Quick Play',
    rating: 4.5,
    plays: '39.8K',
    difficulty: 'Easy',
    orientation: 'Any',
    accentColor: '#14b8a6',
    description: 'Childhood pen-and-paper X/O! Challenge the balanced AI (X vs O) or play against friends pass-and-play on the same device.',
    tags: ['Turn-based', 'Same-Device Friends', 'AI Opponent', 'Paper & Pen'],
    controls: {
      keyboard: '1-9 numpad keys to place marker',
      touch: 'Tap any open grid cell',
      mouse: 'Click target cell'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/></svg>`
  },
  {
    id: 'brick-breaker',
    title: 'Voxel Breakout',
    thumbnail: 'assets/thumbnails/brick-breaker.png',
    category: 'Arcade',
    badge: 'Power-ups',
    rating: 4.8,
    plays: '44.3K',
    difficulty: 'Medium',
    orientation: 'Portrait',
    accentColor: '#ef4444',
    description: 'Shatter faceted gemstone crystals across progressive stages! Unlock multi-ball prism crystals from Stage 2+, defend your 3 hearts (revive for 50 coins or an ad), and earn 15 gold coins per cleared stage.',
    tags: ['Crystal Bricks', 'Multi-Ball (Stage 2+)', '3 Hearts', '15 Coins/Stage'],
    controls: {
      keyboard: 'Left/Right or A/D to move paddle • Space to launch ball',
      touch: 'Drag finger along bottom of screen',
      mouse: 'Move mouse cursor horizontally'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="4" height="2"/><rect x="9" y="3" width="4" height="2"/><rect x="15" y="3" width="6" height="2"/><rect x="7" y="20" width="10" height="2" rx="1"/><circle cx="12" cy="15" r="2"/></svg>`
  },
  {
    id: 'space-invaders',
    title: 'Galaxy Defender',
    thumbnail: 'assets/thumbnails/space-invaders.png',
    category: 'Action',
    badge: 'Action Packed',
    rating: 4.9,
    plays: '58.7K',
    difficulty: 'Hard',
    orientation: 'Portrait',
    accentColor: '#a855f7',
    description: 'Pilot your starfighter through dense asteroid belts, blast boulders to clear a path and collect 1 coin per rock, and cross the Finish Line to unlock longer stages.',
    tags: ['Asteroid Shooter', 'Space Runner', 'Coin Counter', 'Progressive Stages'],
    controls: {
      keyboard: 'Arrow Keys / WASD to steer • Space to fire',
      touch: 'Touch & drag ship anywhere (auto-fire active while holding)',
      mouse: 'Click & drag ship to dodge and fire plasma shots'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2l3 5H9l3-5z"/><path d="M6 10l6-3 6 3v7l-6 3-6-3v-7z"/><circle cx="12" cy="12" r="2"/></svg>`
  },
  {
    id: 'slice-master',
    title: 'Slice Master',
    thumbnail: 'assets/thumbnails/slice-master.png',
    category: 'Action',
    badge: 'Skill Hit',
    rating: 4.8,
    plays: '36.2K',
    difficulty: 'Medium',
    orientation: 'Any',
    accentColor: '#f97316',
    description: 'Tap or press Space to flip your blade under bright blue skies, slice colorful 3D targets in half with crisp knife audio, dodge spikes, and stick the finish-line multiplier tower.',
    tags: ['One-Button Physics', 'Blue Sky 3D', 'Checkpoint Continue', 'Tap Friendly'],
    controls: {
      keyboard: 'Space, Up Arrow, or W to flip the knife',
      touch: 'Tap anywhere to flip and slice',
      mouse: 'Click to flip through targets'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6"/><path d="M16 16l4 4"/><path d="M19 21l2-2"/></svg>`
  },
  {
    id: 'minesweeper',
    title: 'Classic Sudoku',
    thumbnail: 'assets/thumbnails/minesweeper.png',
    category: 'Puzzle',
    badge: 'Brain Logic',
    rating: 4.8,
    plays: '44.5K',
    difficulty: 'Medium',
    orientation: 'Any',
    accentColor: '#2563eb',
    description: 'Fill the classic 9x9 grid so every row, column, and 3x3 box contains digits 1 to 9. Includes Easy/Medium/Hard puzzles, pencil notes, undo & hints.',
    tags: ['Classic 9x9', 'Notes Mode', '3 Difficulties', 'Unique Solution'],
    controls: {
      keyboard: 'Arrows to select cell • 1-9 to enter digit • N for Notes • Z Undo',
      touch: 'Tap cell then tap number on keypad',
      mouse: 'Click cell and select digit or use keyboard'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/></svg>`
  },
  {
    id: 'water-sort',
    title: 'Water Color Sort',
    thumbnail: 'assets/thumbnails/water-sort.png',
    category: 'Puzzle',
    badge: 'Brain Teaser',
    rating: 4.9,
    plays: '81.4K',
    difficulty: 'Medium',
    orientation: 'Portrait',
    accentColor: '#38bdf8',
    description: 'Pour and match vibrant colored liquids across transparent glass tubes until every bottle holds four matching layers. Features animated pours, cork locks, and undo.',
    tags: ['Liquid Physics', 'Logic Puzzle', 'ASMR Audio', 'Solvable Levels'],
    controls: {
      keyboard: 'Z / U to Undo • R to Restart level',
      touch: 'Tap a tube to select, tap another to pour matching layers',
      mouse: 'Click glass tubes to lift & pour smoothly'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6"/><path d="M10 3v11.5a2 2 0 1 0 4 0V3"/><path d="M10 10h4"/><path d="M10 13h4"/></svg>`
  },
  {
    id: 'connect-four',
    title: 'Solitaire Ultimate',
    thumbnail: 'assets/thumbnails/connect-four.png',
    category: 'Puzzle',
    badge: 'Klondike',
    rating: 4.9,
    plays: '48.2K',
    difficulty: 'Medium',
    orientation: 'Landscape',
    accentColor: '#10b981',
    description: 'Classic 52-card Klondike Solitaire! Build ascending Ace-to-King suit foundations, unlock 5 matching table & card themes, earn +10 coins per stage, and use Undo & Smart Hint.',
    tags: ['Klondike', 'Draw 1 & 3', '5 Table Themes', 'Smart Hint'],
    controls: {
      keyboard: 'Space/D to Draw • Z/U to Undo • H for Hint',
      touch: 'Drag & Drop or Tap card to smart-move (Double-tap for Foundation)',
      mouse: 'Drag & Drop, Click to smart-move, Double-Click to Foundation'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="3" width="12" height="16" rx="2"/><path d="M8 7h8a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8"/><path d="M10 10c1.5-2 3.5-2 3.5 0 0 1.5-2 2.5-3.5 3.5-1.5-1-3.5-2-3.5-3.5 0-2 2-2 3.5 0z"/></svg>`
  },
  {
    id: 'hole-io',
    title: 'Hole.io 3D',
    thumbnail: 'assets/thumbnails/hole-io.png',
    category: 'Arcade',
    badge: '3D Physics',
    rating: 4.9,
    plays: '94.2K',
    difficulty: 'Medium',
    orientation: 'Landscape',
    accentColor: '#06b6d4',
    description: 'Swallow pedestrians, cars, trees, rival holes, and towering skyscrapers in a living 3D city across Classic, Battle Royale, and Solo modes.',
    tags: ['3D WebGL', 'Real Physics', 'AI Rivals', '10 Skins'],
    controls: {
      keyboard: 'WASD or Arrow Keys to steer the black hole',
      touch: 'Drag virtual joystick anywhere on screen',
      mouse: 'Move cursor inside arena to steer smoothly'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="5" ry="3" fill="currentColor"/></svg>`
  },
  {
    id: 'crossy-road',
    title: 'Crossy Hopper',
    thumbnail: 'assets/thumbnails/crossy-road.png',
    category: 'Arcade',
    badge: 'Endless Fun',
    rating: 4.8,
    plays: '52.3K',
    difficulty: 'Medium',
    orientation: 'Portrait',
    accentColor: '#84cc16',
    description: 'Cross progressively wider highways from 5 up to 8 lanes with a central safe sidewalk, dodge ultra-fast speeders from Stage 6+, and watch an ad to resume at the median.',
    tags: ['5 to 8 Lanes', 'Median Sidewalk', 'Speeders (Lvl 6+)', 'Stage Progression'],
    controls: {
      keyboard: 'Arrow Keys or W/A/S/D to hop forward, back, left, right',
      touch: 'Swipe or tap forward to hop',
      mouse: 'Click ahead to hop or use on-screen D-Pad'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v20M2 12h20"/><circle cx="12" cy="12" r="3"/></svg>`
  },
  {
    id: 'sliding-puzzle',
    title: '15-Tile Slide',
    thumbnail: 'assets/thumbnails/sliding-puzzle.png',
    category: 'Puzzle',
    badge: 'Brain Bender',
    rating: 4.4,
    plays: '22.1K',
    difficulty: 'Hard',
    orientation: 'Any',
    accentColor: '#d946ef',
    description: 'Handcrafted wooden sliding puzzle with direct wood-count selection (9, 12, or 15 tiles), side goal reference, and per-board elapsed & last solve timer.',
    tags: ['Wooden Craft', '9 / 12 / 15 Tiles', 'Reference Guide', 'Last Time Timer'],
    controls: {
      keyboard: 'Arrow keys to slide adjacent tile into empty space',
      touch: 'Tap adjacent tile to slide into open space',
      mouse: 'Click tile to slide'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="9" y1="3" x2="9" y2="21"/><line x1="15" y1="3" x2="15" y2="21"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/></svg>`
  },
  {
    id: 'endless-runner',
    title: 'Chrome Dinosaur',
    thumbnail: 'assets/thumbnails/endless-runner.png',
    category: 'Action',
    badge: 'Fast Paced',
    rating: 4.8,
    plays: '49.6K',
    difficulty: 'Medium',
    orientation: 'Landscape',
    accentColor: '#f43f5e',
    description: 'Classic Chrome Dino endless runner! Leap over desert cacti, duck under flying pterodactyls, survive day-night cycles, and chase the high score.',
    tags: ['Dino Runner', 'Pixel Art', 'Day & Night', 'Arcade'],
    controls: {
      keyboard: 'Space / Up Arrow to Jump • Hold Down Arrow to Duck / Fast-Fall',
      touch: 'Tap to Jump • Swipe Down or Hold Duck button',
      mouse: 'Click canvas or Jump/Duck buttons'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 4v6m0 0l3 5m-3-5l-4 4m6 3l2 4m-8-2l-3 4"/><circle cx="13" cy="2" r="1.5"/></svg>`
  },
  {
    id: 'target-knife',
    title: 'Blade Master 3D',
    thumbnail: 'assets/thumbnails/target-knife.png',
    category: 'Casual',
    badge: 'Precision',
    rating: 4.7,
    plays: '38.0K',
    difficulty: 'Medium',
    orientation: 'Portrait',
    accentColor: '#0ea5e9',
    description: 'Hurl crisp 3D-shaded throwing knives into rotating forest bullseye targets! Progress smoothly across deeper stages for +10 coins each, or spend 50 coins / watch an ad to retry a missed throw.',
    tags: ['Forest Range', '3D Target', '10 Coins/Stage', 'Gradual Difficulty'],
    controls: {
      keyboard: 'Spacebar to throw blade',
      touch: 'Tap anywhere on screen to throw blade',
      mouse: 'Left Click to throw blade'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><line x1="12" y1="21" x2="12" y2="15"/><line x1="12" y1="9" x2="12" y2="3"/></svg>`
  },
  {
    id: 'tower-stacker',
    title: 'Tower Stacker',
    thumbnail: 'assets/thumbnails/tower-stacker.png',
    category: 'Casual',
    badge: 'Precision Timing',
    rating: 4.7,
    plays: '43.2K',
    difficulty: 'Easy',
    orientation: 'Portrait',
    accentColor: '#fbbf24',
    description: 'Stack oscillating 3D cosmic slabs across a wide-angle galaxy skybox! End any run for +10 coins, or pay 40 coins / watch an ad to continue your climb from your last slab.',
    tags: ['3D Tower', 'Galaxy Skybox', '10 Coins/Stage', 'Precision Timing'],
    controls: {
      keyboard: 'Spacebar to drop current slab',
      touch: 'Tap screen to drop slab',
      mouse: 'Left Click to drop slab'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="16" width="16" height="4" rx="1"/><rect x="6" y="11" width="12" height="4" rx="1"/><rect x="8" y="6" width="8" height="4" rx="1"/></svg>`
  },
  {
    id: 'bubble-shooter',
    title: 'Bubble Nebula',
    thumbnail: 'assets/thumbnails/bubble-shooter.png',
    category: 'Casual',
    badge: 'Relaxing',
    rating: 4.8,
    plays: '59.3K',
    difficulty: 'Easy',
    orientation: 'Portrait',
    accentColor: '#a78bfa',
    description: 'Aim your particle cannon and fire colorful energy spheres. Match three or more matching spheres to trigger chain pops and clears.',
    tags: ['Bubble Pop', 'Aim Trajectory', 'Color Match', 'Puzzle Arcade'],
    controls: {
      keyboard: 'Left/Right to aim angle • Space or Up Arrow to shoot',
      touch: 'Drag finger to aim laser trajectory, release to shoot',
      mouse: 'Aim with mouse pointer and click to shoot'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="7" cy="7" r="4"/><circle cx="17" cy="7" r="4"/><circle cx="12" cy="14" r="4"/><circle cx="12" cy="21" r="2"/></svg>`
  },
  {
    id: 'red-ball',
    title: 'Red Ball Adventure',
    thumbnail: 'assets/thumbnails/red-ball-adventure.png',
    category: 'Action',
    badge: 'Physics Hit',
    rating: 4.9,
    plays: '61.5K',
    difficulty: 'Medium',
    orientation: 'Landscape',
    accentColor: '#f97316',
    description: 'Roll, bounce, and jump as the Red Ball across 3 scenic worlds and 60 open stages (Meadows, Jungle, Ice & Castles)! Unlock 10 ball colors by clearing stages, push crates, ride seesaws, stomp patrolling enemies, and reach the flag.',
    tags: ['3 Worlds · 60 Stages', '10 Ball Skins', 'Physics Platformer', 'All Stages Open'],
    controls: {
      keyboard: 'Arrow Keys or A/D to Roll • Space, Up Arrow, or W to Jump • P to Pause',
      touch: 'On-screen Left / Right / Jump touch controls',
      mouse: 'Click Level Select or use keyboard controls'
    },
    icon: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><circle cx="9.5" cy="10" r="1" fill="currentColor"/><circle cx="14.5" cy="10" r="1" fill="currentColor"/><path d="M9 14.5c1.5 1.5 4.5 1.5 6 0"/></svg>`
  }
];

if (typeof window !== 'undefined') {
  window.GAMES_DATA = GAMES_DATA;
}
