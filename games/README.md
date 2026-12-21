# ArcadeNexus - 20 Games Development Blueprint

This directory houses the standalone modules for each of the 20 games in the ArcadeNexus suite.

## Universal Architecture Guidelines

To maintain clean code separation and cross-platform compatibility across Desktop, Laptop, Tablets, and Smartphones, each game module follows these unified patterns:

### 1. File Structure per Game
```
games/01-snake/
├── index.html       # Game viewport & canvas definition
├── css/
│   └── game.css     # Game-specific styling, UI overlays, touch indicators
└── js/
    ├── engine.js    # Canvas rendering loop, physics, state machine
    ├── input.js     # Unified input handler (Keyboard, Touch Swipes, Mouse)
    └── audio.js     # Web Audio API sound fx synthesizer (zero external audio files)
```

### 2. Cross-Device Input Abstraction
Each game receives normalized input events from a single listener:
- `UP`, `DOWN`, `LEFT`, `RIGHT`
- `ACTION_A` (Primary: Shoot / Jump / Select)
- `ACTION_B` (Secondary: Pause / Restart / Special)
- `POINTER_MOVE(x, y)` and `POINTER_DOWN(x, y)`

### 3. Responsive Retina Canvas Scaling
```javascript
function resizeCanvas(canvas, targetAspect = 16/9) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  canvas.width = rect.width * dpr;
  canvas.height = rect.height * dpr;
  const ctx = canvas.getContext('2d');
  ctx.scale(dpr, dpr);
}
```

## The 20 Games Roster

| # | Game Title | Category | Primary Mechanics | Controls |
|---|------------|----------|-------------------|----------|
| 1 | **Snake** | Arcade | Smooth 60fps steering, apples & scattered stage bombs, tail/wall collision | Arrow Keys / Touch Swipes |
| 2 | **2048 Fusion** | Puzzle | Tile sliding, number doubling grid | Arrow Keys / Swipes |
| 3 | **Cyber Flap** | Arcade | One-tap gravity flapping, laser obstacle evasion | Space / Screen Tap |
| 4 | **Tetro Stack** | Puzzle | Falling tetromino rotation, row clearing combos | Keys / Virtual D-Pad |
| 5 | **Ping Pong** | Arcade | High-speed paddle deflect, single & 2P AI match | Mouse Drag / Finger Slide |
| 6 | **Quantum Memory**| Puzzle | Card pair memorization, countdown timer | Click / Tap |
| 7 | **Tic-Tac-Toe Neo**| Strategy | Minimax unbeatable AI, 3x3 and 5x5 Gomoku | Click / Tap |
| 8 | **Voxel Breakout** | Arcade | Paddle bounce, brick destruction, power-ups | Mouse / Touch Drag |
| 9 | **Galaxy Defender**| Action | Forward-flying asteroid shooter, coin counter, finish line & stages | Mouse / Touch / Arrows + Space |
| 10| **Cyber Mole Whack**| Action | 3x3 reflex target hitting, speed ramping | Numpad / Screen Tap |
| 11| **Classic Sudoku**| Puzzle| Unique-solution 9x9 Sudoku (Easy/Medium/Hard), notes, undo & hints | Click / Arrows / 1-9 |
| 12| **Water Color Sort**| Puzzle | Liquid color sorting tubes, pouring physics & undo | Click / Tap Tube |
| 13| **Solitaire Ultimate**| Puzzle | Classic 52-card Klondike Solitaire (Draw 1/3, winnable deals, themes, auto-complete) | Drag / Tap / Space |
| 14| **Hole.io 3D** | Arcade | 3D physics black-hole city devourer, AI bots, 3 modes, skins | Mouse / WASD / Virtual Joystick |
| 15| **Crossy Hopper** | Arcade | Voxel hopping across lanes of traffic & logs | Arrows / Swipes |
| 16| **15-Tile Slide** | Puzzle | Sliding number tiles into sequential order | Click / Swipe Adjacent Tile |
| 17| **Chrome Dinosaur**| Action | Classic Chrome T-Rex runner, cacti, pterodactyls & day/night cycle | Space (Jump) / Down (Duck) |
| 18| **Blade Master 3D** | Casual | Precision knife throws into revolving target | Space / Tap |
| 19| **Tower Stacker** | Casual | Oscillating block dropping, precision slicing | Space / Tap |
| 20| **Bubble Nebula** | Casual | Angle trajectory particle cannon color clustering | Mouse Aim / Touch Aim |
