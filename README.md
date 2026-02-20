# TETRIS by Shaun

A classic Tetris game built with HTML, CSS, and JavaScript.

## How to Play

1. **Start**: Press Enter or click the Play button
2. **Move**: ← → Arrow keys
3. **Rotate**: ↑ Arrow key
4. **Soft drop** (move down faster): ↓ Arrow key
5. **Hard drop** (instant drop): Spacebar
6. **Hold piece**: Shift key
7. **Pause**: Enter (during game)

## Scoring

- Soft drop: 1 point per cell
- Hard drop: 2 points per cell
- Line clear: 100 (1), 300 (2), 500 (3), 800 (4 lines) × level
- Level increases every 10 lines cleared (speed increases)

## Run Locally

```bash
npm start
```

Or open `index.html` directly in a browser.

## Deploy to a URL

Deploy to get a playable URL (e.g. `https://tetris-by-shaun.vercel.app`):

### Option 1: Vercel (recommended)

1. Install Vercel CLI: `npm i -g vercel`
2. Run `vercel` in the project folder
3. Follow the prompts — you'll get a URL like `https://tetris-by-shaun.vercel.app`

Or connect your GitHub repo at [vercel.com](https://vercel.com) for auto-deploy.

### Option 2: Netlify

1. Run `npx netlify-cli deploy --prod` in the project folder
2. Or drag the project folder to [app.netlify.com/drop](https://app.netlify.com/drop)

### Option 3: GitHub Pages

1. Push to GitHub
2. Settings → Pages → Source: deploy from main branch
3. Game will be at `https://<username>.github.io/<repo-name>/`
