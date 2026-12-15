# MathQuest

A browser-based daily math trainer. Complete one 45-question round each day, improve your accuracy, and build a streak.

**[Live Demo](https://soroushosouli.github.io/MathQuest/)**

## Features

- 45 generated questions per daily round.
- Five difficulty levels: Easy, Medium, Hard, Very Hard, and Expert.
- Adaptive question mix based on overall and per-level accuracy.
- Arithmetic, fractions, powers, roots, percentages, parentheses, and decimals.
- Per-question timer, answer feedback, and hints.
- Daily streaks, personal statistics, and round history.
- Offline weekly leaderboard with nine generated opponents and one player.
- Weekly opponents, names, scores, and avatars stay consistent during each week.
- POWER score: 80% accuracy and 20% answer speed.
- Integer, decimal, fraction, and decimal-comma answers.

## Project Structure

```text
MathQuest/
├── index.html
├── css/
│   └── style.css
└── js/
    ├── app.js
    ├── questions.js
    ├── leaderboard.js
    └── icons.js
```

Profile pictures are loaded from `pfp/1.jpg` through `pfp/20.jpg`. If a JPG is missing, the app tries the matching JPEG file before showing an initial.

## Run Locally

Open `index.html` in a browser or use any static file server.

MathQuest uses vanilla HTML, CSS, and JavaScript. MathJax and Nunito load from CDNs. Progress is saved in browser `localStorage`; there is no account system or backend.

## License

MIT
