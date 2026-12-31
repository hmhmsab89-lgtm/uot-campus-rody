# UOT Campus — Rody | Private social rooms

This module adds an optional **nonviolent virtual campus** social mode to the existing GitHub Pages site. Single-player remains unchanged. No physical GPS, maps, student identities, presence history or microphone recordings are collected. The room shares only virtual poses, nicknames and live chat with consenting participants who know the random room code. Chat is ephemeral. Avatars use stylized models, not photos.

## Deploy (Cloudflare Workers Free)

1. From this directory, use an authorized Cloudflare account and run `npx wrangler deploy --config wrangler.jsonc`. Alternatively, create a Worker via the official Cloudflare Git integration, set its selected branch to this feature branch and its root directory to `multiplayer` with deploy command `npx wrangler deploy --config wrangler.jsonc`. There is no build step. SQLite-backed Durable Object migrations are configured in `wrangler.jsonc`.
2. Verify the Worker HTTPS `/health` returns `ok`. Use the deployed `wss://<worker>.<account>.workers.dev` origin (no trailing room path) as `endpoint` in `public/multiplayer-config.json`. Do not put any API key, account token or secrets in that file.
3. Run `npm run build` at repository root. The config is copied into `docs`. Verify two browsers in a private room on the production GitHub Pages origin, then publish the tested branch to main.

Local development uses `npx wrangler dev --local --config multiplayer/wrangler.jsonc --var DEV_ORIGIN:http://localhost:23390`; use `ws://localhost:8787` as the local config and restore it before release. Only the personal GitHub Pages origin is permitted in production. 20 players per room; motion sends at most 5 messages/second and only when pose changes. 6 opt-in voice participants. Audio uses encrypted direct WebRTC with free public Cloudflare STUN; participants may learn each other's network addresses. No automatic microphone activation, recording, TURN, paid resources or server-side audio. Some networks may require a TURN service which is not provisioned.

Run `node tests/multiplayer.mjs` for relay validation. Actual voice on separate networks requires post-deployment testing. 
