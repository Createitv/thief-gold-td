import type { SqlJsDatabase } from 'sql.js';

export type LeaderboardSort = 'score' | 'wave';
export type LeaderboardEngineMode = 'server' | 'wasm';

export interface LeaderboardRow {
  id: number;
  player_name: string;
  score: number;
  max_wave: number;
  difficulty: number;
  godhood_level: number;
  equip_stars: number;
  blood_pacts: number;
  hero_form: string;
  synergies: string;
  created_at: string;
}

export interface LeaderboardSubmitPayload {
  player_name: string;
  score: number;
  max_wave: number;
  difficulty: number;
  godhood_level: number;
  equip_stars: number;
  blood_pacts: number;
  hero_form: string;
  synergies: string;
}

export interface LeaderboardFetchResult {
  engineMode: LeaderboardEngineMode;
  engineLabel: string;
  rows: LeaderboardRow[];
  totalCount: number;
}

export interface LeaderboardSubmitResult extends LeaderboardFetchResult {
  ok: boolean;
  id: number;
  rank: number;
}

const PLAYER_NAME_KEY = 'thief_gold_td_player_name_v1';
const IDB_NAME = 'thief_gold_td_sqlite_v2';
const IDB_STORE = 'sqlite_blobs';
const IDB_RECORD_KEY = 'infinite_leaderboard_db_v2';

const CREATE_SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS infinite_leaderboard (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  max_wave INTEGER NOT NULL,
  difficulty INTEGER NOT NULL DEFAULT 1,
  godhood_level INTEGER NOT NULL DEFAULT 0,
  equip_stars INTEGER NOT NULL DEFAULT 0,
  blood_pacts INTEGER NOT NULL DEFAULT 0,
  hero_form TEXT NOT NULL DEFAULT '',
  synergies TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_leaderboard_score ON infinite_leaderboard(score DESC, max_wave DESC);
`;

const SEED_ROWS: ReadonlyArray<Omit<LeaderboardRow, 'id'>> = [
  {
    player_name: '酒剑仙·剑祖',
    score: 9_850_000,
    max_wave: 82,
    difficulty: 20,
    godhood_level: 16,
    equip_stars: 64,
    blood_pacts: 4,
    hero_form: '神格16重·万界财神魔尊',
    synergies: '暗金影分身,圣殿歼星主炮,虚空引力黑洞,万剑归宗',
    created_at: '2026-11-28 22:14',
  },
  {
    player_name: '暗影猎皇·K',
    score: 5_640_000,
    max_wave: 76,
    difficulty: 15,
    godhood_level: 13,
    equip_stars: 52,
    blood_pacts: 3,
    hero_form: '神格13重·万界财神魔尊',
    synergies: '暗金影分身,九霄神雷,弹射金镖,双波共鸣',
    created_at: '2026-11-29 19:40',
  },
  {
    player_name: '深渊贪婪王',
    score: 3_420_000,
    max_wave: 71,
    difficulty: 12,
    godhood_level: 10,
    equip_stars: 40,
    blood_pacts: 3,
    hero_form: '神格10重·万界财神魔尊',
    synergies: '虚空引力黑洞,黄金牧场,连击狂热,欧皇暴击箱',
    created_at: '2026-11-30 16:25',
  },
  {
    player_name: '凛冬剑圣',
    score: 2_080_000,
    max_wave: 66,
    difficulty: 10,
    godhood_level: 8,
    equip_stars: 32,
    blood_pacts: 2,
    hero_form: '神格8重·万界财神魔尊',
    synergies: '圣殿歼星主炮,极寒碎裂,万剑归宗,晶核裂变',
    created_at: '2026-11-30 21:08',
  },
  {
    player_name: '六翼裁决者',
    score: 1_180_000,
    max_wave: 60,
    difficulty: 6,
    godhood_level: 6,
    equip_stars: 24,
    blood_pacts: 2,
    hero_form: '神格6重·万界财神魔尊',
    synergies: '暗金影分身,九霄神雷,神圣反击',
    created_at: '2026-12-01 09:50',
  },
  {
    player_name: '摸金校尉',
    score: 680_000,
    max_wave: 55,
    difficulty: 3,
    godhood_level: 4,
    equip_stars: 16,
    blood_pacts: 1,
    hero_form: '神格4重·万界财神魔尊',
    synergies: '弹射金镖,噬魂成长,副塔掠金盟约',
    created_at: '2026-12-01 14:15',
  },
  {
    player_name: '星穹破界者',
    score: 360_000,
    max_wave: 49,
    difficulty: 3,
    godhood_level: 2,
    equip_stars: 10,
    blood_pacts: 0,
    hero_form: '神格2重·万界财神魔尊',
    synergies: '虚空引力黑洞,双波共鸣',
    created_at: '2026-12-01 20:32',
  },
  {
    player_name: '夜行新手',
    score: 175_000,
    max_wave: 44,
    difficulty: 1,
    godhood_level: 1,
    equip_stars: 4,
    blood_pacts: 0,
    hero_form: '神格1重·万界财神魔尊',
    synergies: '弹射金镖,万剑归宗',
    created_at: '2026-12-02 08:10',
  },
];

function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getSavedPlayerName(): string {
  try {
    const raw = localStorage.getItem(PLAYER_NAME_KEY);
    if (raw && raw.trim().length > 0) return raw.trim().slice(0, 24);
  } catch {
    // ignore storage errors
  }
  return '暗影窃贼';
}

export function savePlayerName(name: string): string {
  const clean = name.trim().slice(0, 24) || '暗影窃贼';
  try {
    localStorage.setItem(PLAYER_NAME_KEY, clean);
  } catch {
    // ignore storage errors
  }
  return clean;
}

function openIdb(): Promise<IDBDatabase | null> {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise((resolve) => {
    try {
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function loadWasmBytesFromIdb(): Promise<Uint8Array | null> {
  const db = await openIdb();
  if (!db) return null;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_RECORD_KEY);
      req.onsuccess = () => {
        const val = req.result;
        if (val instanceof Uint8Array) resolve(val);
        else if (val instanceof ArrayBuffer) resolve(new Uint8Array(val));
        else resolve(null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function saveWasmBytesToIdb(bytes: Uint8Array): Promise<void> {
  const db = await openIdb();
  if (!db) return;
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(bytes, IDB_RECORD_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function fetchWithTimeout(input: string, init?: RequestInit, timeoutMs = 1500): Promise<Response> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  return fetch(input, { ...init, signal: controller.signal }).finally(() => {
    window.clearTimeout(timer);
  });
}

class LeaderboardService {
  private wasmDbPromise: Promise<SqlJsDatabase> | null = null;
  private lastMode: LeaderboardEngineMode | null = null;
  private forceWasm = false;

  /** Diagnostic hook to test embedded sql.js WASM fallback directly even when local Vite server is running */
  public setForceWasmFallback(force: boolean) {
    this.forceWasm = force;
    if (force) this.lastMode = 'wasm';
  }

  public getLastEngineMode(): LeaderboardEngineMode | null {
    return this.lastMode;
  }

  private async ensureWasmDb(): Promise<SqlJsDatabase> {
    if (!this.wasmDbPromise) {
      this.wasmDbPromise = (async () => {
        const mod = await import('sql.js');
        const initSqlJs = (
          typeof mod.default === 'function' ? mod.default : (mod as unknown as typeof mod.default)
        ) as typeof mod.default;

        const baseUrl = import.meta.env.BASE_URL || './';
        const wasmUrl = `${baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`}assets/wasm/sql-wasm.wasm`;
        const SQL = await initSqlJs({
          locateFile: () => wasmUrl,
        });

        const savedBytes = await loadWasmBytesFromIdb();
        const db = savedBytes ? new SQL.Database(savedBytes) : new SQL.Database();
        db.run(CREATE_SCHEMA_SQL);

        const cntRes = db.exec('SELECT COUNT(*) FROM infinite_leaderboard');
        const cnt = Number(cntRes[0]?.values?.[0]?.[0] ?? 0);
        if (cnt === 0) {
          for (const row of SEED_ROWS) {
            db.run(
              `INSERT INTO infinite_leaderboard (
                player_name, score, max_wave, difficulty, godhood_level,
                equip_stars, blood_pacts, hero_form, synergies, created_at
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
              [
                row.player_name,
                row.score,
                row.max_wave,
                row.difficulty,
                row.godhood_level,
                row.equip_stars,
                row.blood_pacts,
                row.hero_form,
                row.synergies,
                row.created_at,
              ]
            );
          }
          await saveWasmBytesToIdb(db.export());
        }
        return db;
      })();
    }
    return this.wasmDbPromise;
  }

  private queryWasmRows(db: SqlJsDatabase, sort: LeaderboardSort, limit: number): {
    rows: LeaderboardRow[];
    totalCount: number;
  } {
    const orderBy =
      sort === 'wave'
        ? 'max_wave DESC, score DESC, id ASC'
        : 'score DESC, max_wave DESC, id ASC';
    const stmt = db.prepare(
      `SELECT id, player_name, score, max_wave, difficulty, godhood_level, equip_stars, blood_pacts, hero_form, synergies, created_at
       FROM infinite_leaderboard
       ORDER BY ${orderBy}
       LIMIT ?`
    );
    stmt.bind([limit]);
    const rows: LeaderboardRow[] = [];
    while (stmt.step()) {
      const obj = stmt.getAsObject();
      rows.push({
        id: Number(obj.id ?? 0),
        player_name: String(obj.player_name ?? ''),
        score: Number(obj.score ?? 0),
        max_wave: Number(obj.max_wave ?? 1),
        difficulty: Number(obj.difficulty ?? 1),
        godhood_level: Number(obj.godhood_level ?? 0),
        equip_stars: Number(obj.equip_stars ?? 0),
        blood_pacts: Number(obj.blood_pacts ?? 0),
        hero_form: String(obj.hero_form ?? ''),
        synergies: String(obj.synergies ?? ''),
        created_at: String(obj.created_at ?? ''),
      });
    }
    stmt.free();

    const cntRes = db.exec('SELECT COUNT(*) FROM infinite_leaderboard');
    const totalCount = Number(cntRes[0]?.values?.[0]?.[0] ?? rows.length);
    return { rows, totalCount };
  }

  public async fetchLeaderboard(sort: LeaderboardSort = 'score', limit = 50): Promise<LeaderboardFetchResult> {
    if (!this.forceWasm) {
      try {
        const res = await fetchWithTimeout(
          `/api/leaderboard?sort=${encodeURIComponent(sort)}&limit=${encodeURIComponent(String(limit))}`,
          { method: 'GET', headers: { Accept: 'application/json' } },
          1500
        );
        const ct = res.headers.get('content-type') ?? '';
        if (res.ok && ct.includes('application/json')) {
          const data = (await res.json()) as {
            engine?: string;
            rows?: LeaderboardRow[];
            totalCount?: number;
          };
          if (Array.isArray(data.rows)) {
            this.lastMode = 'server';
            return {
              engineMode: 'server',
              engineLabel: data.engine ?? 'node:sqlite (data/leaderboard.sqlite)',
              rows: data.rows,
              totalCount: data.totalCount ?? data.rows.length,
            };
          }
        }
      } catch {
        // Fallback transparently to embedded sql.js WASM SQLite!
      }
    }

    const db = await this.ensureWasmDb();
    const { rows, totalCount } = this.queryWasmRows(db, sort, limit);
    this.lastMode = 'wasm';
    return {
      engineMode: 'wasm',
      engineLabel: '内置 WASM SQLite 引擎 (sql.js + IndexedDB)',
      rows,
      totalCount,
    };
  }

  public async submitScore(payload: LeaderboardSubmitPayload): Promise<LeaderboardSubmitResult> {
    const cleanPayload: LeaderboardSubmitPayload = {
      player_name: payload.player_name.trim().slice(0, 24) || '暗影窃贼',
      score: Math.max(0, Math.round(payload.score)),
      max_wave: Math.max(1, Math.round(payload.max_wave)),
      difficulty: Math.max(1, Math.min(41, Math.round(payload.difficulty))),
      godhood_level: Math.max(0, Math.round(payload.godhood_level)),
      equip_stars: Math.max(0, Math.round(payload.equip_stars)),
      blood_pacts: Math.max(0, Math.round(payload.blood_pacts)),
      hero_form: payload.hero_form.trim().slice(0, 48),
      synergies: payload.synergies.trim().slice(0, 160),
    };

    if (!this.forceWasm) {
      try {
        const res = await fetchWithTimeout(
          '/api/leaderboard',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(cleanPayload),
          },
          2000
        );
        const ct = res.headers.get('content-type') ?? '';
        if (res.ok && ct.includes('application/json')) {
          const data = (await res.json()) as {
            ok?: boolean;
            id?: number;
            rank?: number;
            engine?: string;
            rows?: LeaderboardRow[];
            totalCount?: number;
          };
          if (data.ok && Array.isArray(data.rows)) {
            this.lastMode = 'server';
            return {
              ok: true,
              id: Number(data.id ?? 0),
              rank: Number(data.rank ?? 1),
              engineMode: 'server',
              engineLabel: data.engine ?? 'node:sqlite (data/leaderboard.sqlite)',
              rows: data.rows,
              totalCount: data.totalCount ?? data.rows.length,
            };
          }
        }
      } catch {
        // Fallback transparently to embedded sql.js WASM SQLite!
      }
    }

    const db = await this.ensureWasmDb();
    const createdAt = formatNow();
    db.run(
      `INSERT INTO infinite_leaderboard (
        player_name, score, max_wave, difficulty, godhood_level,
        equip_stars, blood_pacts, hero_form, synergies, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        cleanPayload.player_name,
        cleanPayload.score,
        cleanPayload.max_wave,
        cleanPayload.difficulty,
        cleanPayload.godhood_level,
        cleanPayload.equip_stars,
        cleanPayload.blood_pacts,
        cleanPayload.hero_form,
        cleanPayload.synergies,
        createdAt,
      ]
    );
    const idRes = db.exec('SELECT last_insert_rowid()');
    const id = Number(idRes[0]?.values?.[0]?.[0] ?? 0);

    const rankStmt = db.prepare(
      `SELECT COUNT(*) + 1 AS rnk
       FROM infinite_leaderboard
       WHERE score > ? OR (score = ? AND max_wave > ?) OR (score = ? AND max_wave = ? AND id < ?)`
    );
    rankStmt.bind([
      cleanPayload.score,
      cleanPayload.score,
      cleanPayload.max_wave,
      cleanPayload.score,
      cleanPayload.max_wave,
      id,
    ]);
    let rank = 1;
    if (rankStmt.step()) {
      rank = Number(rankStmt.getAsObject().rnk ?? 1);
    }
    rankStmt.free();

    await saveWasmBytesToIdb(db.export());
    const { rows, totalCount } = this.queryWasmRows(db, 'score', 50);
    this.lastMode = 'wasm';
    return {
      ok: true,
      id,
      rank,
      engineMode: 'wasm',
      engineLabel: '内置 WASM SQLite 引擎 (sql.js + IndexedDB)',
      rows,
      totalCount,
    };
  }

  public async exportSqliteFile(): Promise<{ ok: boolean; filename: string; bytes: number }> {
    const filename = 'thief-gold-td-leaderboard.sqlite';
    let blob: Blob;

    if (!this.forceWasm && this.lastMode === 'server') {
      try {
        const res = await fetchWithTimeout('/api/leaderboard/export.sqlite', { method: 'GET' }, 2500);
        if (res.ok) {
          blob = await res.blob();
          this.triggerBlobDownload(blob, filename);
          return { ok: true, filename, bytes: blob.size };
        }
      } catch {
        // fallback to wasm
      }
    }

    const db = await this.ensureWasmDb();
    const bytes = db.export();
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes);
    blob = new Blob([copy.buffer], { type: 'application/x-sqlite3' });
    this.triggerBlobDownload(blob, filename);
    return { ok: true, filename, bytes: copy.byteLength };
  }

  private triggerBlobDownload(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export const leaderboardService = new LeaderboardService();
