// Saves CalCup's latest Instagram posts for the "On Instagram" section of the CalCup home (src/components/InstagramFeed.astro).
// The deploy workflow runs it before every build. No dependencies: plain Node.
//
//   INSTAGRAM_TOKEN=... node scripts/fetch-instagram.mjs     (or put INSTAGRAM_TOKEN in .env and run `npm run instagram`)
//
// Writes src/generated/instagram/feed.json and one image per post (not committed; the workflow keeps them in its cache).
// It never stops the build: if Instagram can't be reached, the posts saved last time stay on the site.
//
// The access token lasts 60 days, so it is renewed weekly. The renewed token is kept in .instagram/token.enc, encrypted with a
// key made from the INSTAGRAM_TOKEN secret, so the secret itself only has to be set once.
import { createCipheriv, createDecipheriv, randomBytes, scryptSync } from 'node:crypto';
import { appendFile, mkdir, readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = process.env.INSTAGRAM_ROOT || fileURLToPath(new URL('..', import.meta.url));
const OUT = path.join(ROOT, 'src/generated/instagram');
const TOKEN_FILE = path.join(ROOT, '.instagram/token.enc');
const API = process.env.INSTAGRAM_API || 'https://graph.instagram.com';
const POSTS = 8;
const DAY = 24 * 60 * 60 * 1000;
const RENEW_AFTER = 7 * DAY;
const STALE_AFTER = DAY;
const secret = (process.env.INSTAGRAM_TOKEN || '').trim();

const readJson = async (file) => {
  try {
    return JSON.parse(await readFile(file, 'utf8'));
  } catch {
    return null;
  }
};

/** `connected`, `not-connected`, `retrying` (kept the last posts) or `failed` (no fresh posts for a day). */
async function report(status, message) {
  const level = { failed: '::error::', retrying: '::warning::' }[status] ?? '';
  console.log(`${process.env.GITHUB_ACTIONS ? level : ''}Instagram: ${message}`);
  if (process.env.GITHUB_OUTPUT) await appendFile(process.env.GITHUB_OUTPUT, `status=${status}\n`);
}

async function api(pathname, params) {
  const res = await fetch(`${API}${pathname}?${new URLSearchParams(params)}`, { signal: AbortSignal.timeout(20_000) });
  const body = await res.json().catch(() => ({}));
  // Only Instagram's own message is passed on: the request address contains the token.
  if (!res.ok || body.error) throw new Error(body.error?.message || `HTTP ${res.status}`);
  return body;
}

// ---- the renewed token ----
const key = (salt) => scryptSync(secret, salt, 32);

async function loadToken() {
  try {
    const raw = Buffer.from(await readFile(TOKEN_FILE, 'utf8'), 'base64');
    const [salt, iv, tag, data] = [raw.subarray(0, 16), raw.subarray(16, 28), raw.subarray(28, 44), raw.subarray(44)];
    const decipher = createDecipheriv('aes-256-gcm', key(salt), iv);
    decipher.setAuthTag(tag);
    return JSON.parse(Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8'));
  } catch {
    return null; // none yet, or the secret was replaced: start again from the secret
  }
}

async function saveToken(value) {
  const [salt, iv] = [randomBytes(16), randomBytes(12)];
  const cipher = createCipheriv('aes-256-gcm', key(salt), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()]);
  await mkdir(path.dirname(TOKEN_FILE), { recursive: true });
  await writeFile(TOKEN_FILE, Buffer.concat([salt, iv, cipher.getAuthTag(), data]).toString('base64'), { mode: 0o600 });
}

async function renew(token, saved) {
  if (saved && Date.now() - saved.renewedAt < RENEW_AFTER) return;
  try {
    const next = await api('/refresh_access_token', { grant_type: 'ig_refresh_token', access_token: token });
    if (next.access_token) await saveToken({ token: next.access_token, renewedAt: Date.now() });
    console.log('Instagram: access renewed.');
  } catch (e) {
    // Expected on the first day: a token must be 24 hours old before it can be renewed. The next run tries again.
    console.log(`Instagram: access not renewed yet (${e.message}).`);
  }
}

// ---- the posts ----
async function savePost(post) {
  const src = post.media_type === 'VIDEO' ? post.thumbnail_url : post.media_url;
  if (!src || !/^\d+$/.test(post.id) || !/^https:\/\/www\.instagram\.com\//.test(post.permalink ?? '')) return null;
  const image = `${post.id}.jpg`;
  if (!existsSync(path.join(OUT, image))) {
    const res = await fetch(src, { signal: AbortSignal.timeout(30_000) });
    if (!res.ok || !/^image\/jpe?g/.test(res.headers.get('content-type') ?? '')) return null;
    await writeFile(path.join(OUT, `${image}.part`), Buffer.from(await res.arrayBuffer()));
    await rename(path.join(OUT, `${image}.part`), path.join(OUT, image));
  }
  return {
    id: post.id,
    image,
    type: { VIDEO: 'video', CAROUSEL_ALBUM: 'album' }[post.media_type] ?? 'photo',
    url: post.permalink,
    caption: post.caption ?? '',
    date: post.timestamp,
  };
}

async function main() {
  if (!secret) return report('not-connected', 'not connected (no INSTAGRAM_TOKEN), so the section stays hidden.');
  await mkdir(OUT, { recursive: true });

  const saved = await loadToken();
  let media, token, failure;
  for (token of new Set([saved?.token, secret].filter(Boolean))) {
    try {
      media = await api('/me/media', {
        // A few spare posts, in case one has no usable picture.
        fields: 'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp',
        limit: String(POSTS + 4),
        access_token: token,
      });
      break;
    } catch (e) {
      failure = e;
    }
  }
  if (!Array.isArray(media?.data)) throw failure ?? new Error('unexpected answer');

  const posts = [];
  for (const item of media.data) {
    if (posts.length === POSTS) break;
    const post = await savePost(item).catch(() => null);
    if (post) posts.push(post);
  }
  if (media.data.length && !posts.length) throw new Error('no pictures could be saved');
  await writeFile(path.join(OUT, 'feed.json'), JSON.stringify({ updated: new Date().toISOString(), posts }, null, 2));
  const keep = new Set(['feed.json', ...posts.map((p) => p.image)]);
  for (const f of await readdir(OUT)) if (!keep.has(f)) await rm(path.join(OUT, f));
  await renew(token, saved);
  await report('connected', `${posts.length} posts saved.`);
}

main().catch(async (e) => {
  const last = await readJson(path.join(OUT, 'feed.json'));
  const old = !last || Date.now() - Date.parse(last.updated) > STALE_AFTER;
  await report(old ? 'failed' : 'retrying', `couldn't get the latest posts (${e.message}). ${last ? `Keeping the ones from ${last.updated}.` : 'The section stays hidden.'}`);
});
