import fs from 'node:fs';
import path from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

interface SqliteStatementLike {
  all: (...params: unknown[]) => unknown[];
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  run: (...params: unknown[]) => { lastInsertRowid?: number | bigint; changes?: number };
}

interface SqliteDatabaseLike {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatementLike;
  close?: () => void;
}

export interface LeaderboardSeedRow {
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

const SEED_ROWS: ReadonlyArray<LeaderboardSeedRow> = [
  {
    player_name: '酒剑仙·剑祖',
    score: 12_860_000,
    max_wave: 115,
    difficulty: 20,
    godhood_level: 18,
    equip_stars: 72,
    blood_pacts: 6,
    hero_form: '神格18重·万界财神魔尊',
    synergies: '暗金影分身,圣殿歼星主炮,虚空引力黑洞,万剑归宗',
    created_at: '2026-11-28 22:14',
  },
  {
    player_name: '暗影猎皇·K',
    score: 7_420_000,
    max_wave: 98,
    difficulty: 15,
    godhood_level: 14,
    equip_stars: 56,
    blood_pacts: 5,
    hero_form: '神格14重·万界财神魔尊',
    synergies: '暗金影分身,九霄神雷,弹射金镖,双波共鸣',
    created_at: '2026-11-29 19:40',
  },
  {
    player_name: '深渊贪婪王',
    score: 4_580_000,
    max_wave: 86,
    difficulty: 12,
    godhood_level: 11,
    equip_stars: 44,
    blood_pacts: 4,
    hero_form: '神格11重·万界财神魔尊',
    synergies: '虚空引力黑洞,黄金牧场,连击狂热,欧皇暴击箱',
    created_at: '2026-11-30 16:25',
  },
  {
    player_name: '凛冬剑圣',
    score: 2_690_000,
    max_wave: 75,
    difficulty: 10,
    godhood_level: 8,
    equip_stars: 34,
    blood_pacts: 3,
    hero_form: '神格8重·万界财神魔尊',
    synergies: '圣殿歼星主炮,极寒碎裂,万剑归宗,晶核裂变',
    created_at: '2026-11-30 21:08',
  },
  {
    player_name: '六翼裁决者',
    score: 1_420_000,
    max_wave: 66,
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
    score: 760_000,
    max_wave: 58,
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
    score: 385_000,
    max_wave: 51,
    difficulty: 3,
    godhood_level: 2,
    equip_stars: 10,
    blood_pacts: 1,
    hero_form: '神格2重·万界财神魔尊',
    synergies: '虚空引力黑洞,双波共鸣',
    created_at: '2026-12-01 20:32',
  },
  {
    player_name: '夜行新手',
    score: 182_000,
    max_wave: 45,
    difficulty: 1,
    godhood_level: 1,
    equip_stars: 4,
    blood_pacts: 0,
    hero_form: '神格1重·万界财神魔尊',
    synergies: '弹射金镖,万剑归宗',
    created_at: '2026-12-02 08:10',
  },
];

function sendJson(res: ServerResponse, status: number, payload: unknown) {
  const body = JSON.stringify(payload);
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(body);
}

function readRequestBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    const chunks: Uint8Array[] = [];
    let total = 0;
    req.on('data', (chunk: Uint8Array | string) => {
      const buf = typeof chunk === 'string' ? new TextEncoder().encode(chunk) : chunk;
      total += buf.byteLength;
      if (total > 64 * 1024) {
        reject(new Error('Payload too large'));
        return;
      }
      chunks.push(buf);
    });
    req.on('end', () => {
      const merged = new Uint8Array(total);
      let offset = 0;
      for (const c of chunks) {
        merged.set(c, offset);
        offset += c.byteLength;
      }
      resolve(new TextDecoder().decode(merged));
    });
    req.on('error', reject);
  });
}

function formatNow(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function sqliteLeaderboardPlugin(): Plugin {
  let dbPromise: Promise<SqliteDatabaseLike> | null = null;
  const dbDir = path.resolve(process.cwd(), 'data');
  const dbPath = path.join(dbDir, 'leaderboard.sqlite');

  const getDb = (): Promise<SqliteDatabaseLike> => {
    if (!dbPromise) {
      dbPromise = (async () => {
        fs.mkdirSync(dbDir, { recursive: true });
        const sqliteMod = (await import('node:sqlite')) as {
          DatabaseSync: new (filename: string) => SqliteDatabaseLike;
        };
        const db = new sqliteMod.DatabaseSync(dbPath);
        db.exec(CREATE_SCHEMA_SQL);

        const countRow = db.prepare('SELECT COUNT(*) AS cnt FROM infinite_leaderboard').get();
        const cnt = Number(countRow?.cnt ?? 0);
        if (cnt === 0) {
          const insertStmt = db.prepare(`
            INSERT INTO infinite_leaderboard (
              player_name, score, max_wave, difficulty, godhood_level,
              equip_stars, blood_pacts, hero_form, synergies, created_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
          `);
          for (const row of SEED_ROWS) {
            insertStmt.run(
              row.player_name,
              row.score,
              row.max_wave,
              row.difficulty,
              row.godhood_level,
              row.equip_stars,
              row.blood_pacts,
              row.hero_form,
              row.synergies,
              row.created_at
            );
          }
        }
        return db;
      })();
    }
    return dbPromise;
  };

  const attachMiddleware = (middlewares: {
    use: (
      handler: (req: IncomingMessage, res: ServerResponse, next: () => void) => void
    ) => void;
  }) => {
    middlewares.use((req, res, next) => {
      const rawUrl = req.url ?? '';
      if (!rawUrl.startsWith('/api/leaderboard')) {
        next();
        return;
      }

      void (async () => {
        try {
          const db = await getDb();
          const url = new URL(rawUrl, 'http://localhost');

          if (req.method === 'GET' && url.pathname === '/api/leaderboard/export.sqlite') {
            const bytes = fs.readFileSync(dbPath);
            res.statusCode = 200;
            res.setHeader('Content-Type', 'application/x-sqlite3');
            res.setHeader('Content-Disposition', 'attachment; filename="thief-gold-td-leaderboard.sqlite"');
            res.setHeader('Cache-Control', 'no-store');
            res.end(bytes);
            return;
          }

          if (req.method === 'GET' && url.pathname === '/api/leaderboard') {
            const sort = url.searchParams.get('sort') === 'wave' ? 'wave' : 'score';
            const rawLimit = Number(url.searchParams.get('limit') ?? 50);
            const limit = Math.max(1, Math.min(200, Number.isFinite(rawLimit) ? Math.floor(rawLimit) : 50));
            const orderBy =
              sort === 'wave'
                ? 'max_wave DESC, score DESC, id ASC'
                : 'score DESC, max_wave DESC, id ASC';

            const rows = db
              .prepare(
                `SELECT id, player_name, score, max_wave, difficulty, godhood_level, equip_stars, blood_pacts, hero_form, synergies, created_at
                 FROM infinite_leaderboard
                 ORDER BY ${orderBy}
                 LIMIT ?`
              )
              .all(limit);
            const totalRow = db.prepare('SELECT COUNT(*) AS cnt FROM infinite_leaderboard').get();
            sendJson(res, 200, {
              engine: 'node:sqlite (data/leaderboard.sqlite)',
              rows,
              totalCount: Number(totalRow?.cnt ?? rows.length),
            });
            return;
          }

          if (req.method === 'POST' && url.pathname === '/api/leaderboard') {
            const rawBody = await readRequestBody(req);
            const parsed = JSON.parse(rawBody || '{}') as Record<string, unknown>;

            const playerName = String(parsed.player_name ?? parsed.playerName ?? '无名暗影')
              .trim()
              .slice(0, 24) || '无名暗影';
            const score = Math.max(0, Math.min(9_999_999_999, Math.round(Number(parsed.score ?? 0) || 0)));
            const maxWave = Math.max(1, Math.min(9999, Math.round(Number(parsed.max_wave ?? parsed.maxWave ?? 1) || 1)));
            const difficulty = Math.max(1, Math.min(41, Math.round(Number(parsed.difficulty ?? 1) || 1)));
            const godhoodLevel = Math.max(0, Math.min(999, Math.round(Number(parsed.godhood_level ?? parsed.godhoodLevel ?? 0) || 0)));
            const equipStars = Math.max(0, Math.min(999, Math.round(Number(parsed.equip_stars ?? parsed.equipStars ?? 0) || 0)));
            const bloodPacts = Math.max(0, Math.min(99, Math.round(Number(parsed.blood_pacts ?? parsed.bloodPacts ?? 0) || 0)));
            const heroForm = String(parsed.hero_form ?? parsed.heroForm ?? '').trim().slice(0, 48);
            const synergies = String(parsed.synergies ?? '').trim().slice(0, 160);
            const createdAt = formatNow();

            const insertRes = db
              .prepare(
                `INSERT INTO infinite_leaderboard (
                  player_name, score, max_wave, difficulty, godhood_level,
                  equip_stars, blood_pacts, hero_form, synergies, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
              )
              .run(
                playerName,
                score,
                maxWave,
                difficulty,
                godhoodLevel,
                equipStars,
                bloodPacts,
                heroForm,
                synergies,
                createdAt
              );

            const insertedId = Number(insertRes.lastInsertRowid ?? 0);
            const rankRow = db
              .prepare(
                `SELECT COUNT(*) + 1 AS rnk
                 FROM infinite_leaderboard
                 WHERE score > ? OR (score = ? AND max_wave > ?) OR (score = ? AND max_wave = ? AND id < ?)`
              )
              .get(score, score, maxWave, score, maxWave, insertedId);
            const rank = Number(rankRow?.rnk ?? 1);

            const rows = db
              .prepare(
                `SELECT id, player_name, score, max_wave, difficulty, godhood_level, equip_stars, blood_pacts, hero_form, synergies, created_at
                 FROM infinite_leaderboard
                 ORDER BY score DESC, max_wave DESC, id ASC
                 LIMIT 50`
              )
              .all();
            const totalRow = db.prepare('SELECT COUNT(*) AS cnt FROM infinite_leaderboard').get();

            sendJson(res, 200, {
              ok: true,
              id: insertedId,
              rank,
              engine: 'node:sqlite (data/leaderboard.sqlite)',
              rows,
              totalCount: Number(totalRow?.cnt ?? rows.length),
            });
            return;
          }

          sendJson(res, 405, { ok: false, error: 'Method not allowed' });
        } catch (err) {
          sendJson(res, 500, {
            ok: false,
            error: err instanceof Error ? err.message : 'SQLite leaderboard error',
          });
        }
      })();
    });
  };

  return {
    name: 'thief-gold-td-sqlite-leaderboard',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}
