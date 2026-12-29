import { appendFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildSnapshot,
  encodeTag,
  formatDateInTimezone,
  hasRealSnapshotForDate,
  normalizeTag,
  upsertHistory,
} from './lib/progression.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'config', 'tracker.config.json');
const DATA_DIR = path.join(ROOT, 'public', 'data');
const LATEST_PATH = path.join(DATA_DIR, 'latest.json');
const HISTORY_PATH = path.join(DATA_DIR, 'history.json');

async function loadConfig() {
  const raw = await readFile(CONFIG_PATH, 'utf8');
  return JSON.parse(raw);
}

async function fetchJsonWithRetry(url, token, { retries = 2 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/json',
        },
      });
      if (res.ok) {
        return await res.json();
      }
      const bodyText = await res.text().catch(() => '');
      if (res.status === 403) {
        throw new Error(
          `HTTP 403 Forbidden from ${url}. Check CR_API_TOKEN validity and ensure IP 45.79.218.79 (proxy.royaleapi.dev) is whitelisted in the Supercell Developer Portal. Details: ${bodyText.slice(0, 200)}`,
        );
      }
      if (res.status === 404) {
        throw new Error(`HTTP 404 Not Found from ${url}. Verify PLAYER_TAG is valid. Details: ${bodyText.slice(0, 200)}`);
      }
      if (res.status === 429 || res.status >= 500) {
        lastError = new Error(`HTTP ${res.status} from ${url}: ${bodyText.slice(0, 200)}`);
        if (attempt < retries) {
          const waitMs = 1500 * (attempt + 1);
          console.warn(`[fetch] transient error (${res.status}), retrying in ${waitMs}ms...`);
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
      } else {
        throw new Error(`HTTP ${res.status} from ${url}: ${bodyText.slice(0, 200)}`);
      }
    } catch (err) {
      lastError = err;
      if (attempt < retries && !/HTTP 40[34]/.test(String(err?.message))) {
        const waitMs = 1500 * (attempt + 1);
        console.warn(`[fetch] network error, retrying in ${waitMs}ms...`, err.message);
        await new Promise((r) => setTimeout(r, waitMs));
        continue;
      }
      throw err;
    }
  }
  throw lastError;
}

async function readExistingLatest() {
  try {
    const raw = await readFile(LATEST_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

async function readExistingHistory() {
  try {
    const raw = await readFile(HISTORY_PATH, 'utf8');
    return JSON.parse(raw);
  } catch {
    return { schemaVersion: 1, updatedAt: null, entries: [] };
  }
}

async function writeGithubOutput(key, value) {
  const outputPath = (process.env.GITHUB_OUTPUT || '').trim();
  if (!outputPath) return;
  await appendFile(outputPath, `${key}=${value}\n`, 'utf8');
}

async function main() {
  const config = await loadConfig();
  const playerTag = normalizeTag(process.env.PLAYER_TAG || config.playerTag);
  const apiBaseUrl = (process.env.CR_API_BASE_URL || config.apiBaseUrl || 'https://proxy.royaleapi.dev/v1').replace(/\/$/, '');
  const timeZone = config.timezone || 'Asia/Shanghai';
  const skipIfTodayExists =
    process.argv.includes('--skip-if-today-exists') ||
    /^(1|true|yes)$/i.test((process.env.SKIP_IF_TODAY_EXISTS || '').trim());
  const todayDateKey = formatDateInTimezone(new Date(), timeZone);

  const [existingLatest, existingHistory] = await Promise.all([
    readExistingLatest(),
    readExistingHistory(),
  ]);

  if (
    skipIfTodayExists &&
    hasRealSnapshotForDate(existingLatest, existingHistory, { playerTag, dateKey: todayDateKey })
  ) {
    console.log(
      `[fetch] Real snapshot for ${playerTag} on ${todayDateKey} (${timeZone}) already exists; skipping fetch.`,
    );
    await writeGithubOutput('skipped', 'true');
    await writeGithubOutput('date_key', todayDateKey);
    return;
  }

  const token = (process.env.CR_API_TOKEN || '').trim();
  if (!token) {
    throw new Error('Missing required CR_API_TOKEN environment variable.');
  }

  console.log(`[fetch] Fetching player ${playerTag} via ${apiBaseUrl}`);
  const [playerRaw, catalogRaw] = await Promise.all([
    fetchJsonWithRetry(`${apiBaseUrl}/players/${encodeTag(playerTag)}`, token),
    fetchJsonWithRetry(`${apiBaseUrl}/cards`, token),
  ]);

  const snapshot = buildSnapshot(playerRaw, catalogRaw, {
    fetchedAt: new Date().toISOString(),
    timeZone,
    isDemo: false,
  });

  const nextHistory = upsertHistory(existingHistory, snapshot);

  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(LATEST_PATH, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
  await writeFile(HISTORY_PATH, `${JSON.stringify(nextHistory, null, 2)}\n`, 'utf8');
  await writeGithubOutput('skipped', 'false');
  await writeGithubOutput('date_key', snapshot.dateKey);

  console.log(
    `[fetch] Saved ${snapshot.player.name} (${snapshot.player.tag}) — ` +
      `unlocked=${snapshot.summary.unlockedCount}, maxed=${snapshot.summary.maxedCount}, ` +
      `goldNeeded=${snapshot.summary.goldNeededToMax.toLocaleString()}, ` +
      `cardsNeeded=${snapshot.summary.cardsNeededToMax.toLocaleString()}, ` +
      `historyEntries=${nextHistory.entries.length}`,
  );
}

main().catch((err) => {
  console.error('[fetch] Failed:', err.message);
  process.exit(1);
});
