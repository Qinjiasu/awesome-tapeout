# Writing code with the TapeRelay SDK

Every snippet here comes from code that ran on X Layer mainnet with `@taperelay/client@0.1.0-test.132` and
`@tapestore/client@0.1.0-test.132` (ES modules, Node.js ≥ 22.12, also browsers). Times are Unix **seconds**. If the
installed version differs, check the package README and `src/` before trusting a signature here.

```sh
npm install @taperelay/client @tapestore/client
```

## Contents

- [Keys and auth](#keys-and-auth)
- [Public files](#public-files)
- [Encrypted files and share links](#encrypted-files-and-share-links)
- [Video and the player](#video-and-the-player)
- [Free messaging layer](#free-messaging-layer)
- [Signed pointers](#signed-pointers)

## Keys and auth

```js
import { describeDeveloperKey, developerKeyAuth } from '@taperelay/client';
const key = process.env.TAPERELAY_KEY;                 // starts with trk1_
const info = describeDeveloperKey(key);                // throws a clear error if malformed
// info.account  -> '1.2.168.tape'   info.scopes -> ['objects', 'pointers', …]
// info.servers  -> nodes the key may use          info.primary -> preferred nodes
const auth = developerKeyAuth(key);
```

Check `info.scopes` before doing work, and tell the user which scope is missing.

## Public files

Simplest path, through TapeStore (copies to several nodes):

```js
import { createTapeStore } from '@tapestore/client';
const store = createTapeStore({ developerKey: key });
const f = await store.upload(bytes, { name: 'status.md', contentType: 'text/markdown; charset=utf-8' });
// f.manifest: 64-hex hash naming the file   f.stored: nodes that have it   f.pending: still syncing
```

Read a public file by its manifest (no key):

```js
import { createClient, readObject, parseManifest, readFile, MAX_MANIFEST } from '@taperelay/client';
const client = createClient();
const m = parseManifest(new TextDecoder().decode(await readObject(client, servers, manifestHash, { maxBytes: MAX_MANIFEST })));
const bytes = m.size > 0 ? await readFile(client, servers, m) : new Uint8Array();   // chunks verified by SHA-256
```

Deleting: `store.remove(manifest, { keep })` — read `pitfalls.md` first.

## Encrypted files and share links

```js
import { createClient, planEncryptedFile, uploadToServers, shareLink, publicKeyOf, fromHex } from '@taperelay/client';
const selfKey = publicKeyOf(fromHex(process.env.MY_FILE_SECRET));   // 64-hex secret kept by the owner
const plan = await planEncryptedFile(data, { name, contentType, from: info.account, selfKey });  // data: Blob or Uint8Array
const r = await uploadToServers(createClient(), info.primary.slice(0, 3), auth, null, {
  plan, onProgress: ({ server, done, total }) => {},
});
if (!r.stored) throw new Error(r.message);
const link = shareLink({ base: 'https://player.example.com', circuit: info.account,
  envelope: plan.envelope.sha256, fileKey: plan.fileKey, servers: r.ok });
await r.settled;      // background copies to the remaining nodes
plan.dispose();
```

In Node, pass `await fs.openAsBlob(path)` instead of reading big files into memory. Upload only sends chunks the node
lacks, so re-running resumes. Open with the key from a link:

```js
import { parseShareLink, openEncryptedFileWithKey, chunkedReader } from '@taperelay/client';
const { circuit, envelope, fileKey, servers } = parseShareLink(link);
const file = await openEncryptedFileWithKey(client, servers, envelope, fileKey);   // wrong key -> code 'commitment-mismatch'
const part = await chunkedReader(file).read(start, end);                             // ranged, verified, decrypted
file.close();
```

## Video and the player

```js
import { faststart, mountPlayer } from '@taperelay/client';
const { data, moved } = await faststart(blobOrBytes);    // MP4/MOV: moov moved to the front so playback starts at once
// …then planEncryptedFile(data, …) as above
const p = mountPlayer(document.getElementById('player'), { link: location.href }, { layout: 'cards', copyLink: true });
// or { circuit, envelope, fileKey }; options also accept { client, servers }. p.close() when done.
```

`mountPlayer` emits structure and class names only (`.trp`, `.card`, `.btn` …); the page supplies CSS. It streams
MP4/MOV/M4A/WebM with seeking, buffers other formats under about 200 MiB, and offers a download beyond that. Share
links expect the path `/f/<circuit>/<envelope>#k=…`; `http` bases are only accepted for `localhost`.

## Free messaging layer

No circuit, no chain reads, no gas. Identity = local signing key + encryption key pair on a chosen node.

```js
import { newSelfIdentity, selfAuth, generateKeyPair, publishSelfKey, fetchSelfKey,
  makeSelfNotice, signSelfNotice, submitSelfNotice, updateSenders, subscribeNotices } from '@taperelay/client';
const now = () => Math.floor(Date.now() / 1000);
const { privateKey, account } = newSelfIdentity({ host: 'relay1.taperelay.com:4246' });  // account = 'key:0x…@relay1…:4246'
const auth = selfAuth(privateKey, 'relay1.taperelay.com:4246');
const keyPair = generateKeyPair();
await publishSelfKey(fetch, auth, keyPair.publicKey, { now: now() });    // once, so others can encrypt to you

// send
const { key: recipientKey } = await fetchSelfKey(fetch, to);
const notice = makeSelfNotice({ from: account, to, message: 'hello', recipientKey, ownKey: keyPair.publicKey, createdAt: now() });
await submitSelfNotice(fetch, auth, await signSelfNotice(auth, notice), { now: now() });

// receive (recipient must first allow the sender)
await updateSenders(fetch, auth, { allow: [senderAccount], now: now() });
const stop = subscribeNotices(fetch, auth, { keyPair, now, onNotice: (n) => console.log(n.from, n.text), onError: console.warn });
```

Persist `privateKey` and `keyPair.secretKey` (hex via `hex()` / `fromHex()`), or the identity is lost. Messages are
about 4 KiB sealed (about 2,800 bytes of text). Deduplicate on `n.id`: reconnects can repeat a notice.

## Signed pointers

```js
import { createClient, createKernel, serversOf, chainOf, normalizeCircuitInput,
  makePointer, signPointer, publishPointer, readPointer } from '@taperelay/client';
const kernel = createKernel(), client = createClient();
const account = normalizeCircuitInput('1.2.168');                         // -> '1.2.168.tape'
const holder = (await kernel.resolve(account, { chainId: chainOf(account) })).holder;
const servers = await serversOf(kernel, account);

// read (anyone)
const r = await readPointer(client, servers, { account, name: 'status', holder });
// r.ok, r.pointer.{version,target,createdAt,kind}, r.signedBy ('holder' | 'session'), r.servers, r.behind, r.reason

// publish (holder, via a key with the 'pointers' scope)
const pointer = makePointer({ account, name: 'status', target: manifestHash, previous: r.ok ? r.pointer.version : 0, now: now() });
const res = await publishPointer(client, servers, auth, await signPointer(auth, pointer));
// res.stored, res.newer (nodes that already have a newer version), res.failed
```

`r.reason` is `not-found`, `unverifiable` (no pointer signed by the current holder) or `unreachable`. Pointers signed
by a developer key show `signedBy: 'session'`, which is expected. The holder check is what makes this safe: never
skip reading the holder from chain. For a ready-made version, use `lib/latest.mjs` from the pointer-status example.
