# Vaultura

Run `npm ci` on a fresh checkout, then `npm run dev` in frontend. Vite proxies /api to http://localhost:5000 by default. Set API_TARGET in the frontend environment to change it. Run the existing backend separately for real requests.

Build with `npm run build`. Serve dist with SPA fallback to index.html and route /api to the backend on the same origin. The development proxy is not part of the static build.

After building, run `node smoke.mjs` with Microsoft Edge installed and port 4188 available. The test intercepts API traffic and checks desktop and mobile navigation, registration, login and expired-session handling.

Only appearance is saved locally. Reloading clears the profile and account list in memory. It does not invalidate the HTTP-only cookie. The API lacks session lookup, logout, account listing, balances and transaction history. Recharts is installed for future analytics. System funding remains inaccessible in the UI because login does not expose the system role.

