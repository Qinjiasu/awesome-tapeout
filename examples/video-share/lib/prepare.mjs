// 把一个视频准备成「加密、可边下边播」的上传计划，并生成分享链接。不联网，浏览器和 Node.js 都能用。
// Turn a video into an encrypted, streamable upload plan and build its share link. No network; browser or Node.js.
import { faststart, planEncryptedFile, shareLink, publicKeyOf, fromHex } from '@taperelay/client';

const TYPES = {
  mp4: 'video/mp4', m4v: 'video/x-m4v', mov: 'video/quicktime', webm: 'video/webm', mkv: 'video/x-matroska',
  m4a: 'audio/mp4', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', flac: 'audio/flac',
};
export const contentTypeFor = (name) => TYPES[String(name).toLowerCase().split('.').pop()] ?? 'application/octet-stream';

/** 自己的加密公钥（由 64 位十六进制的文件密钥算出）。Own encryption public key from a 64-hex secret. */
export function selfKeyFromSecret(secretHex) {
  if (!/^[0-9a-f]{64}$/i.test(String(secretHex ?? ''))) throw Object.assign(new Error('MY_FILE_SECRET 要是 64 位十六进制 / must be 64 hex chars'), { code: 'bad-secret' });
  return publicKeyOf(fromHex(secretHex.toLowerCase()));
}

/**
 * 1. MP4/MOV 把目录（moov）挪到开头，打开链接就能播，不用先取文件末尾；
 * 2. 整个文件按 1 MiB 一块用随机钥匙加密，算出所有对象的哈希。
 * 1. Move the MP4/MOV index (moov) to the front so playback starts at once;
 * 2. Encrypt in ~1 MiB chunks under a random file key and hash every object.
 * input: Blob（Node 里用 fs.openAsBlob，不把整个文件读进内存）或 Uint8Array。
 */
export async function prepareVideo(input, { name, contentType = contentTypeFor(name), circuit, selfKey }) {
  const { data, moved } = await faststart(input);
  const plan = await planEncryptedFile(data, { name, contentType, from: circuit, selfKey });
  return { plan, data, moved, contentType };
}

/**
 * 分享链接：钥匙在 # 后面，浏览器不会把它发给任何服务器；拿到链接的人才能看。
 * Share link: the key sits after #, which browsers never send to any server.
 */
export function linkFor({ base, circuit, plan, servers = null }) {
  return shareLink({ base, circuit, envelope: plan.envelope.sha256, fileKey: plan.fileKey, servers });
}
