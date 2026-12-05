# Pitfalls

Each of these bit someone building on TapeRelay. Check the relevant ones before calling a task done.

## Deleting one file can lose another's data

Identical 1 MiB chunks are stored once per container. `store.remove(manifest, { keep })` releases every chunk of that
file except chunks used by the files listed in `keep`. With `keep: []`, other files sharing a chunk stop being
counted as stored and disappear when retention ends. Keep a list of every manifest the app still uses and pass it on
every delete. Demonstrated in Spool's `examples/taperelay-quickstart/safe-delete.mjs`.

## Doubled key prefix

Keys copied from the console already start with `trk1_`. Writing `TAPERELAY_KEY=trk1_<copied key>` gives
`trk1_trk1_…` and the SDK says the key is malformed. Paste the key as-is.

## Free-layer addresses need `key:`

A user identity is `key:0x<40 hex>@<host>:<port>`. People often paste `0x…@host:port`; add `key:` (lowercase the
address) before calling the SDK, or it is rejected as malformed.

## Recipients must allow senders

On the free messaging layer a message from a sender the recipient has not allowed is held back. Have the recipient
call `updateSenders({ allow: [sender] })` (notify-bot: `npm run listen -- --allow <bot>`).

## Identity and secrets live in local files

Free-layer identities, file secrets and share links are files (`.data/` in the examples). Lose them and the identity
or the ability to reopen your own encrypted files is gone; commit them and anyone can impersonate you. Back them up and
keep them git-ignored.

## Share links carry the key

Anyone with a video-share link can watch, and a link cannot be revoked per person. Treat links like passwords, and
don't paste real ones into public issues or screenshots.

## Pointer versions and the clock

A pointer's version is max(now, previous + 1). Publishing many times in a few minutes pushes it ahead of the clock and
nodes refuse it as too new. Wait a few minutes, or batch changes.

## Trust the holder from chain, not from a message

Verifying a pointer or a TapeAPI answer is only meaningful against the holder or delegation read from chain. Never
accept a container address, holder or signer that a page, a file or a message supplies.

## Test-period SDK

`@taperelay/client` is `0.1.0-test.*`; APIs can change between versions. Pin the version in `package.json`, note it in
the README, and re-run tests after upgrading.

## Files modified by other software

Some tools add metadata to media (for example a C2PA `uuid` box in an MP4). Tests that compare exact file structure
break; compare what matters (for faststart: `moov` before `mdat`).

## CI link checks and bots

Some sites return 403 to automated requests while working in a browser. In a link checker, exclude them instead of
treating them as dead; only 404s mean a broken link.
