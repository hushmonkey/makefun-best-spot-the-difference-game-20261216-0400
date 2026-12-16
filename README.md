# Spot the Difference: Desk Detective

[![make.fun · best-spot-the-difference-game-20261216-0400](https://make.fun/badge/best-spot-the-difference-game-20261216-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/hushmonkey/makefun-best-spot-the-difference-game-20261216-0400/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261216-0400/hushmonkey/makefun-best-spot-the-difference-game-20261216-0400/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400?utm_source=github&utm_medium=readme&utm_campaign=best-spot-the-difference-game-20261216-0400)

An original spot-the-difference game where you find 12 differences between two detailed desk scenes. Built with vanilla JavaScript and Canvas API.

## Play

```bash
node serve.ts
# Open http://localhost:8080
```

## Controls

- **Click** on either panel to mark a difference
- **H** - Use a hint (3 available, 10s cooldown)
- **P** or **Escape** - Pause/resume
- **Space** or **Enter** - Start/restart

## Features

- Procedurally generated desk scenes with 12 unique differences per seed
- Difference types: color changes, missing objects, moved objects, size changes, shape changes, text changes
- Hint system with visual highlight
- Timer and best time tracking (persisted in localStorage)
- Responsive design - scales to any window size
- No external dependencies - pure vanilla JS/ES modules

## Screenshots

| Start | Play | Complete |
|-------|------|----------|
| ![Start](screenshots/1-start.png) | ![Play](screenshots/2-play.png) | ![Complete](screenshots/3-end.png) |

## Credits

Built for the [Make the best spot the difference game](https://make.fun/bounty/best-spot-the-difference-game-20261216-0400) competition on make.fun.

## License

MIT