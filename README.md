# Senja Duel — Two-Player Fighting Game

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dikafebrianyanto-a11y/best-two-player-fighting-game-01/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/dikafebrianyanto-a11y/best-two-player-fighting-game-01/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

The sun is going down over the temple arena, and two fighters settle it the old way.
**Senja Duel** is a complete two-player fighting game for one keyboard: Raka, the Ember
Brawler, against Sinta, the Wind Dancer — best of three rounds, 60 seconds a round, first
to two rounds takes the dusk.

An entry for the [make.fun](https://make.fun) bounty
[best-two-player-fighting-game-20261129-1200](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200)
— $100, top 50 share the prize.

## Run it

```sh
node serve.ts        # serves game/ at http://127.0.0.1:8080/
```

Or open `game/index.html` directly in a desktop browser. No build step, no network
requests, no assets to download — the game is static files and synthesized WebAudio sound.

## How to play

| Player | Move | Jump | Block | Punch | Kick | Special |
| --- | --- | --- | --- | --- | --- | --- |
| **Raka** (P1) | A / D | W | S or hold back | F | G | H — Ember Wave |
| **Sinta** (P2) | ← / → | ↑ | ↓ or hold back | J | K | L — Wind Blade |

- **Rounds:** best of 3, 60-second timer. Higher health wins on time; a draw replays the round.
- **Blocking:** hold back (away from your opponent) or crouch-block with S / ↓. Blocks take
  1 chip damage and no knockback.
- **Meter:** landing hits and taking hits builds meter. At 50+, your special fires a
  projectile across the arena — Ember Wave for Raka, Wind Blade for Sinta. Projectiles
  cancel each other out when they collide.
- **The fighters play differently:** Raka hits harder and walks slower; Sinta is faster,
  reaches further with her kicks, and her Wind Blade flies faster.
- **Pause:** P or Esc. **Restart:** Enter on the title or results screen.

## The details

- Hit-stop, screen shake, hit sparks, dust, drifting embers, torchlight, and a crowd that
  never sits still.
- Synthesized sound: thuds, blocks, specials, the K.O. boom, and a win jingle — no audio files.
- Seeded matches: `?seed=N` fixes the random stream, and `?shot=title|fight|special|ko`
  stages a screenshot scene from the real rules, so every screenshot is a frame the game
  itself produced.
