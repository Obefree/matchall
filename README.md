# MatchAll

Party game for two or more players on separate browsers. The host creates a room and shares its code or invite link. Each player immediately receives three topics and nominates one. Once all nominations are in, the host starts a game with up to ten distinct topics in random order. The first round type is random; Match and Unique then alternate.

Everyone submits three different answers per round. Match awards one point for an answer shared with at least one other player; Unique awards one point if no other player wrote it. Results open after all submissions, or earlier at the host's discretion. Final standings use the total across rounds.

## Development

- `npm ci`
- `npm test`: rules, both modes, the ten-round limit, stale submissions, and a complete simulated match.
- `npm run build`: compile the production bundle.

For a two-browser rehearsal, run a Firestore emulator on 127.0.0.1:8080 for the existing Firebase project and run `NEXT_PUBLIC_MATCHALL_EMULATOR=1 npm run dev`. Use separate browser profiles/incognito contexts. The emulator flag is development-only; don't install permissive emulator rules to a live project.

This is a prototype for trusted groups. Production readiness still requires checking Firebase rules, access control, and server-side handling of secret answers. The UI reveals responses after the round, but the prototype's shared room document is not a security boundary.
