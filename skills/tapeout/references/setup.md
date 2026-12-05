# Setup: tools, circuits, keys

## Tools

- Node.js ≥ 22.12 for the TapeRelay examples, OpenYouTape and Spool; TapeAPI needs Node.js ≥ 24. Check with `node -v`.
- Git.
- For anything the holder signs in a browser (OpenYouTape admin, the console): a wallet extension with X Layer, such
  as OKX Wallet, holding a little OKB.

## What needs what

| Task | Needs |
|---|---|
| Free messaging (notify-bot, chat) | nothing: no circuit, wallet or gas |
| Reading public files, pointers, share links | nothing |
| Spool free test key | nothing (from spoolhq.xyz) |
| Uploading files, publishing pointers | a circuit + developer key |
| Publishing a DeWEB site | a circuit + the holder wallet, paid in OKB |

## Circuit and developer key (the user does this)

1. Open https://www.taperelay.com/console/, connect the wallet on X Layer, create a circuit. Opening one cost about
   0.08 OKB plus gas in December 2026. Note its number, for example `1.2.168`.
2. Create a developer key for that circuit with only the scopes the task needs:
   - `objects`: upload and read files (video-share, uploads in general)
   - `pointers`: publish signed pointers (pointer-status, catalogs, manifests)
   - `release`: delete files. Leave it off unless the app deletes; a leaked key with it can delete the user's data.
3. Copy the key. It already starts with `trk1_`.
4. Put it in a `.env` file next to the project, never in code or chat:

```sh
printf 'TAPERELAY_KEY=%s\n' 'trk1_paste_here' > .env     # or open .env in an editor and paste
```

Check `.env` is git-ignored (`git check-ignore -v .env`). If a key leaks, revoke it in the console and make a new one.

To check a key without printing it, run `describeDeveloperKey(process.env.TAPERELAY_KEY)` and show only `account`,
`scopes` and `expires` (Unix seconds). Keys expire; when they do, make a new one.

## Names

`<#ID>.<processor>.tape` on BNB Chain, `<#ID>.<area>.<processor>.tape` on other chains (area 2 = X Layer, 3 = Base).
The SDK accepts `1.2.168` and normalizes it to `1.2.168.tape`. Gateways write the name with dashes:
`https://1-2-168.tapekit.org/`.
