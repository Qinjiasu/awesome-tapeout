# Examples in awesome-tapeout

Three small, independent Node.js projects under `examples/` in https://github.com/spongemochi/awesome-tapeout.
All were run on X Layer mainnet with `@taperelay/client@0.1.0-test.132`. Each has a bilingual README, a
`.env.example`, and an offline `npm test` that needs no network or keys.

Fetch one: `bash scripts/get-example.sh notify-bot my-alerts` (copies only that folder). Then:

```sh
cd my-alerts && npm install && npm test      # Node.js ≥ 22.12
```

## notify-bot: gas-free encrypted notifications

Watches a contract on X Layer and pushes end-to-end encrypted notices to subscribers over TapeRelay's free
messaging layer. **No circuit, no wallet, no gas**: an identity is a local key pair, written
`key:0x<address>@<node>:<port>`.

```sh
npm run listen                      # subscriber: prints its address
npm run whoami                      # bot: prints its address
npm run listen -- --allow <bot>     # subscriber approves the bot (recipients must allow senders)
npm run send -- <subscriber> "hi"   # one-off test
cp .env.example .env                # set WATCH_ADDRESS (and optional WATCH_TOPIC0, WATCH_LABEL)
npm run watch                       # watch the chain and push
```

Adapt it:

| To | Change |
|---|---|
| Watch another event | `WATCH_TOPIC0` in `.env`; formatting in `formatLog` in `lib/chain.mjs` |
| Send from your own code (chat, alerts, webhooks) | import `sendText(id, to, text)` from `lib/notify.mjs` and `loadOrCreateIdentity` from `lib/identity.mjs` |
| Receive in your own app | copy the `subscribeNotices` call in `listen.mjs` |
| Subscribers | one address per line in `subscribers.txt` (re-read live) |

Receiving is a long-running process (`listen.mjs` or your own `subscribeNotices` call); there is no phone push in
the example yet. For a phone, run the receiver somewhere always-on and forward from there, and tell the user that
forwarding to a third-party service ends the end-to-end encryption at that point.

Identities and progress live in `.data/` (git-ignored; back it up: losing it means a new identity). A message is at
most about 2,800 bytes of text. Changing `TAPERELAY_HOST` creates a different identity.

## pointer-status: fixed address, updatable content

A signed pointer makes `<circuit>/<name>` (for example `1.2.168/status`) point at the latest version of a file.
Readers ask every node, verify locally that the signer is the circuit's current holder, and take the highest version,
so a node cannot hide, forge or redirect updates. Needs a circuit and a developer key with `objects` and `pointers`.

```sh
cp .env.example .env                                   # TAPERELAY_KEY=trk1_…
npm run publish:status -- status.example.md            # upload and point "status" at it
npm run publish:status -- --text "All good" --name status
npm run publish:status -- --target <old-manifest>      # roll back without re-uploading
node read.mjs <circuit> status                         # anyone can read; no key
npm run web                                            # http://127.0.0.1:8290/?c=<circuit>&n=status
```

Use it for: release or version manifests (the strongest fit: the publisher also writes the client, so the check
really runs), metadata or file catalogs (point at a JSON index of manifests), remote config and feature flags,
status pages, changelogs.

Adapt it:

| To | Change |
|---|---|
| Read the latest content in your app (browser or Node) | `readLatest({ circuit, name })` from `lib/latest.mjs` returns `{ pointer, bytes, manifest, servers, behind, marks }` |
| Publish from your own code | the three steps in `publish.mjs`: upload with `createTapeStore().upload`, `makePointer` with the previous version, `signPointer` + `publishPointer` |
| A JSON catalog | publish a `.json` file; readers `JSON.parse(new TextDecoder().decode(bytes))` |

Pointer names are 1–21 characters of `a-z 0-9 -`. Publishing many versions within minutes can push the version ahead
of the clock and nodes refuse it; wait a few minutes.

## video-share: encrypted video, plays from a link

Uploads a video encrypted (about 1 MiB chunks, random key) to three nodes and prints a share link. The key sits after
`#`, which browsers never send to servers. The player fetches only the chunks it needs, verifies each by SHA-256,
decrypts and streams with seeking. MP4/MOV are faststarted before upload. Needs a developer key with `objects`.

```sh
cp .env.example .env                       # TAPERELAY_KEY=trk1_…
npm run upload -- movie.mp4                # prints the share link; a file secret is created in .data/
npm run player                             # serves the player at http://localhost:8291
npm run upload -- movie.mp4 --base https://video.example.com   # once the player is deployed
```

Adapt it:

| To | Change |
|---|---|
| Upload from a web page | `prepareVideo(blob, { name, circuit, selfKey })` and `linkFor(...)` in `lib/prepare.mjs` run in browsers too; pair with `uploadToServers` |
| Deploy the player | static `web/player.html` + `web/player.css`; serve `player.html` for `/f/*` and fix the import map paths |
| Embed in any page | `mountPlayer(el, { link: location.href }, { layout: 'compact' })` |

Anyone with the link can watch; a shared link cannot be revoked for one person (only the file can be deleted).
Share links and the file secret are kept in `.data/` (git-ignored).
