# RAJA CHESS — රජ චෙස්
### සිංහල චෙස් අත්දැකීම | *සිංහලෙන් චෙස් ක්‍රීඩා කරමු.*

A production-quality, Sinhala-first chess platform built with **React**, **TypeScript**, **Vite**, **Tailwind CSS**, **chess.js**, and **Stockfish** (Web Worker + WASM). Designed to deploy cleanly as a static site on **GitHub Pages** without requiring any backend server.

---

## Features

- **Sinhala-First Interface (සිංහල / English)**: Natural Sinhala UI using *Noto Sans Sinhala* & *Noto Serif Sinhala*, with instant English toggle while keeping standard international algebraic notation (`e4`, `Nf3`, `Qxd5`, `O-O`).
- **Play Against Stockfish AI**: 5 calibrated difficulty tiers (*Beginner*, *Easy*, *Medium*, *Hard*, *Expert*) running Stockfish in a Web Worker so the UI never freezes, with natural response pacing and safe Stop/Restart controls.
- **Two Player Mode**: Pass-and-play on the same device with custom player names, board flipping, draw offers, resignation, undo, and time controls.
- **Complete FIDE Chess Rules (`chess.js`)**: Standard moves, check, checkmate, stalemate, kingside/queenside castling, en passant, pawn promotion (`Q`, `R`, `B`, `N`), threefold repetition, 50-move draw, insufficient material, plus FEN/PGN import & export.
- **Accurate Timestamp Chess Clocks**: Bullet (`1+0`, `2+1`), Blitz (`3+0`, `5+0`), Rapid (`10+0`, `15+10`), Classical (`30+0`), Unlimited, and Custom time controls—resistant to background tab throttling.
- **Premium Board Customization**: 6 board themes (*Midnight Dark*, *Classic Wood*, *Royal Gold*, *Marble*, *Forest*, *Ocean*) and 3 custom SVG piece styles (*Royal*, *Classic*, *Modern*).
- **Web Audio API Sound System**: Tactile wooden move, capture, check, promotion, checkmate, start, and end audio with mute & volume controls.
- **Sinhala Chess Academy**: 15 interactive lessons (8 Beginner + 7 Tactical) with verified legal positions.
- **Daily Chess Puzzles**: 12 curated, offline-bundled puzzles across Mate in 1, Mate in 2, Fork, Pin, Tactical Win, and Defense with hints and Sinhala explanations.
- **Local History & Statistics**: Automatic active-game resume, saved match history with PGN export, win percentage, and winning streaks stored privately in `localStorage`.

---

## Local Development

```bash
# 1. Install dependencies (automatically copies Stockfish worker files into public/stockfish/)
npm install

# 2. Run unit tests (Vitest)
npm run test

# 3. Start local dev server
npm run dev

# 4. Build production bundle
npm run build
```

---

## Uploading to GitHub

1. Create a new empty repository on GitHub (for example, `raja-chess`).
2. From inside the `raja-chess/` project folder, run:

```bash
git init
git add .
git commit -m "Initial commit: RAJA CHESS Sinhala chess platform"
git branch -M main
git remote add origin https://github.com/<YOUR_USERNAME>/<YOUR_REPO_NAME>.git
git push -u origin main
```

---

## Deploying to GitHub Pages

The repository already includes `.github/workflows/deploy.yml`, which dynamically sets `VITE_BASE_PATH` to `/<YOUR_REPO_NAME>/` (no hardcoded repository name needed!), runs the Vitest suite, builds the app, and deploys `dist/` to GitHub Pages.

1. Open your GitHub repository in the browser.
2. Go to **Settings → Pages**.
3. Under **Build and deployment → Source**, select **GitHub Actions**.
4. Push any commit to `main` (or open the **Actions** tab and run **Deploy RAJA CHESS to GitHub Pages** manually via *Run workflow*).
5. Once the workflow finishes, your live site will be published at:
   `https://<YOUR_USERNAME>.github.io/<YOUR_REPO_NAME>/`

---

## License

MIT License — see [LICENSE](./LICENSE).
