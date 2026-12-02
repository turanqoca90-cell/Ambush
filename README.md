# Project Ambush

Top-down 3v3 stealth hero team game for phones. The server is a single Node file with no npm dependencies.

## Files
- `index.html` - the whole game client (menus, game, art, shared rules)
- `server.js` - web server, WebSocket rooms, match loop
- `package.json` - start script for Node / Render
- `PROJECT_SUMMARY.md` - design and version notes

## Run locally
```
node server.js
```
Open http://localhost:3000

## Deploy on Render (free)
1. Push these files to the root of a GitHub repo.
2. New > Web Service > pick the repo.
3. Build command: leave empty (or `npm install`). Start command: `npm start`. Instance type: Free.
