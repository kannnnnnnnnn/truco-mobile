# Truco mobile — engineering review

Source snapshot f4050a6d7e509e322679a9b199cbf65a8cf3e3f5. This export has one new Git commit. It excludes the original Sites project binding and deployment history. The bot harness defaults to localhost and npm test runs both included rules suites. Game files are unchanged.

## Run locally

Use Node.js 24. From the repository root run

    npm ci
    npm test
    npm start

Open http://127.0.0.1:5191/ in separate browser profiles for separate seats. Stop other servers on that port first. Local SQLite rooms disappear when the process exits. No production credentials are needed.

With Google Chrome installed and the local server running, run these from another terminal

    node check-lounge.cjs
    node check-online.cjs
    node check-ffa.cjs

For manual QA create a local room and run node test-seats.mjs ROOMCODE with its seven-character code. The three automated clients join as ordinary players. Use disposable test rooms.

## Deployment assessment

The existing preview is hosted at https://truco-rezonasaur.rezona-8606.chatgpt.site/ . The team should provision a separate staging environment. No production room data is included.

- Serve dist/client at the origin root over HTTPS. This contains editable browser JS, CSS, art, recorded assets, fonts and service worker. No frontend compilation or audio regeneration is required. Keep dist tracked.
- Route POST /api/room on the same origin to dist/server/index.js, an ES module Worker. Bind DB to a new D1 database and apply drizzle/0000_rooms.sql once. Bind ASSETS if the Worker handles static requests. Supply your own hosting config and deployment credentials. A static host alone cannot run multiplayer.
- rooms.mjs is the local equivalent of the deployed Worker. Keep both copies identical. serve-online.mjs is a local harness only. For another backend, adapt the DB interface and preserve conditional revision writes, room expiration, private-hand filtering and server-side rules.
- Clients poll room state. Check request and write volume at target concurrency. Room codes and browser-held seat keys support invites and reconnects. Solo progress is stored on the device. Avoid logging request bodies or persisted room state.
- Bump dist/client/sw.js cache version with client releases. Verify both fresh loads and upgrades on phones. Exercise reconnects, simultaneous actions, host transfer, 2v2, free-for-all, rematches, seat swaps and all three languages. Check audio after a user gesture.
- Before public launch review abuse controls, limits, data retention, observability, backup and rollback, and rights for all art, music, voices and dependencies. See dist/client/audio-credits.txt and font notices. The package license field alone does not establish asset rights.

## Preliminary effort

Planning range for one engineer familiar with Workers and D1, assuming an existing account, access to DNS and CI, modest traffic, and no new identity system or platform migration.

| Work | Engineer-days |
|---|---:|
| Reproduce locally and review architecture | 0.5 |
| Provision staging, database, routing and deployment pipeline | 0.5–1 |
| Mobile, multiplayer, offline upgrade and concurrency QA | 1–2 |
| Production controls, monitoring, rollback and launch | 1–2 |
| Total | 3–5.5 |

Allow about 1–1.5 days of that total for a staging proof of concept. Re-estimate after confirming traffic, hosting constraints, service objectives and required reviews. Excludes external approvals, migration to a different database, and remediation of significant findings.
