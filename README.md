# MatchAll

Party game for two or more players on separate browsers. The host creates a room and shares its code or invite link. Each player immediately receives three topics and nominates one. Once all nominations are in, the host starts a game with up to ten distinct topics in random order. The first round type is random; Match and Unique then alternate.

Everyone submits three different answers per round. Match awards one point for an answer shared with at least one other player; Unique awards one point if no other player wrote it. Results open after all submissions, or earlier at the host's discretion. Final standings use the total across rounds.

## Development

- `npm ci`
- `npm test`: rules, both modes, the ten-round limit, stale submissions, and a complete simulated match.
- `npm run build`: compile the production bundle.

## Hosting

Vercel runs the game and the server-side room API. The dedicated database stores room state for up to 12 hours. Configure MATCHALL_DATABASE_URL, MATCHALL_DATABASE_KEY, and MATCHALL_SERVER_TOKEN as server-only variables; do not use a NEXT_PUBLIC_ prefix. The database policy rejects requests without the server credential. The browser only gets the player's own topic choices and sees other players' answers after the round.

This party-game prototype is for up to 30 players per room.
