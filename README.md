# Casa Verde backend (play-money / admin-credit build, no crypto yet)

Node 20+, Express, SQLite (better-sqlite3), Argon2id.

## Run
    npm install
    node scripts/create-admin.js you@example.com 'A-long-password-12+'   # prints the TOTP secret for your authenticator app
    NODE_ENV=production BASE_URL=https://your-domain.com npm start
    npm test                                                              # 38 end-to-end checks (accounts, wallet, boxes, admin)
    node test2.js                                                         # 32 checks: every game + 200k-round RTP simulations

Player site: `/`   Admin portal: `/admin.html` (password + authenticator code required)

Copy `.env.example` and set SMTP_URL (verification and reset emails) and the Google keys. Without SMTP_URL, links are printed in the server log.
Run behind HTTPS (cookies are Secure in production). Use a process manager and back up the SQLite file.

## What exists
- Register (Argon2id), email verification, login, logout, password reset, Google OAuth route, server-side sessions (HttpOnly, SameSite=Strict, rotated per login), session list and revoke
- Wallet + append-only ledger in integer cents; the ONLY ways to add withdrawable cash are admin credits (and crypto later). Registration gives $0.00
- Caja de Inicio: 3 boxes per verified account, server-side CSPRNG, odds 1% / 45% / 54%, atomic and single-open
- Admin: MFA login, dashboard, user search + profile + notes, wallet credit/deduct with confirmation + idempotency, bans (24h/7d/30d/90d/permanent), starter box stats and rule, RTP config, audit log
- Games, all server-side and settled through the same wallet/ledger: slots, blackjack, baccarat, dice, limbo, mines, crash (auto cash-out), plinko, keno, flip, wheel, cases. Outcomes come from HMAC-SHA256(serverSeed, clientSeed:nonce:block); mines and blackjack hold their state on the server
- Provably fair: committed server-seed hash, client seed, nonce, seed rotation with reveal, verifier. Dice is the server-side game
- Responsible gaming: breaks and daily wager limit

## UI v2 (this update)
- User button (avatar + name) top-right with a dropdown: Account, History, Provably Fair, Log out
- Glow/aura, icons and hover effects on tabs and buttons
- Dice: full-width slider bar with win/lose zones, live multiplier / win chance / payout, last-rolls chips
- Plinko: animated board, drop 1 to 100 balls per click (each ball is its own provably fair round), Stop button, live totals, bucket multipliers by risk
- Keno: clickable 1-40 grid; the multiplier (and payout) for every possible hit count updates with each number you pick
- New read-only endpoint `GET /api/game-info` (dice RTP, keno pay tables, plinko bucket multipliers) so the UI shows the same numbers the server pays

## UI v3: Turbo / Instant and more UI
- Speed switch **Normal / Turbo / Instant** (remembered in the browser) on Dice, Limbo, Crash, Plinko, Keno and Mines. Turbo shortens animations, Instant skips them
- Dice, Limbo, Crash: **Auto rounds** (1 to 100) with live totals and a Stop button
- Plinko: Turbo drops several balls in parallel and falls faster; Instant settles all balls immediately (100 balls in about a second)
- Keno: Turbo draws quickly, Instant shows the whole draw at once
- Mines: **Quick play** (start, reveal N random gems, cash out) plus a Random tile button
- Quick bet buttons Min / half / double / Max on every wager, sound toggle in the header, balance flash on win/loss, confetti on big wins, recent-result chips, animated accents
- Every round is still a normal server round (own nonce, own ledger entries): speed modes only change how fast the browser plays and shows them

## Not built yet
Crypto deposits/withdrawals and price feeds (waiting for your addresses and provider), case battles, blackjack split/insurance/side bets, live (real-time) crash, email-change flow, IP allowlist and login alerts for admins, promotion versioning UI, charts.
