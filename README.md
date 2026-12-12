# ⚡ MathQuest

A Duolingo-style daily math trainer. One round of 20 questions per day. Fractions, powers, roots, decimals, percentages — all generated fresh each time.

**[▶ Live Demo](https://soroushosouli.github.io/MathQuest/)**

---

## 🧩 Built With

| | |
|---|---|
| **HTML** | [`index.html`](index.html) — app shell + MathJax config |
| **CSS** | [`css/style.css`](css/style.css) — Duolingo-style UI |
| **JS** | [`js/app.js`](js/app.js) — screens, quiz loop, stats |
| **JS** | [`js/questions.js`](js/questions.js) — question generator |
| **JS** | [`js/icons.js`](js/icons.js) — inline SVG icons |

---

## ✨ Features

- **20 questions per round**, once per day
- **5 difficulty tiers** — Easy → Medium → Hard → Very Hard → Expert
- **Adaptive** — rounds get harder if you're accurate, easier if you're not
- **Math types**: `+ − × ÷`, fractions `3/4 ÷ 2/5`, powers `7³`, roots `√144`, percentages `25% of 80`, parentheses `8 × (7 − 3)`, decimals `1.75 ÷ 0.5`
- **3 verdicts**: ✅ correct · 🟡 close (within 5%) · ❌ wrong
- **Per-question timer** with color feedback
- **Hints** on wrong answers
- **Streaks** + full stats page
- **Confetti** on good rounds
- Answers accepted as `42`, `3.5`, `7/2`, or `1,5`

---

## 📚 Libraries

- [MathJax 3](https://www.mathjax.org/) — math rendering (CHTML)
- [Nunito](https://fonts.google.com/specimen/Nunito) — font via Google Fonts

No build step. No backend. Saves to `localStorage`.

---

## 📄 License

[MIT](https://opensource.org/licenses/MIT)