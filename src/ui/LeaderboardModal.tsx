import React, { useCallback, useEffect, useState } from 'react';
import { sfx } from '../audio/sfx';
import type { GameEngine } from '../core/engine';
import { formatNumber } from '../core/format';
import { haptics } from '../core/haptics';
import {
  getSavedPlayerName,
  leaderboardService,
  savePlayerName,
  type LeaderboardEngineMode,
  type LeaderboardRow,
} from '../core/leaderboardService';

type BoardTab = 'score' | 'wave' | 'mine';

interface Props {
  engine: GameEngine;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<Props> = ({ engine, onClose }) => {
  const { state, derived } = engine;
  const [tab, setTab] = useState<BoardTab>('score');
  const [playerName, setPlayerName] = useState<string>(() => getSavedPlayerName());
  const [rows, setRows] = useState<LeaderboardRow[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [engineMode, setEngineMode] = useState<LeaderboardEngineMode | null>(null);
  const [engineLabel, setEngineLabel] = useState<string>('正在连接 SQLite 引擎...');
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [highlightId, setHighlightId] = useState<number | null>(null);

  const loadBoard = useCallback(async (activeTab: BoardTab) => {
    setLoading(true);
    try {
      const sort = activeTab === 'wave' ? 'wave' : 'score';
      const res = await leaderboardService.fetchLeaderboard(sort, 50);
      setRows(res.rows);
      setTotalCount(res.totalCount);
      setEngineMode(res.engineMode);
      setEngineLabel(res.engineLabel);
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : '读取 SQLite 排行榜失败');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBoard(tab);
  }, [tab, loadBoard]);

  const handleNameChange = (val: string) => {
    setPlayerName(val);
    savePlayerName(val);
  };

  const handleSubmitCurrentRun = async () => {
    sfx.unlock();
    if (submitting) return;
    const cleanName = savePlayerName(playerName);
    setPlayerName(cleanName);
    setSubmitting(true);
    try {
      const payload = engine.getLeaderboardSubmitPayload(cleanName);
      const res = await leaderboardService.submitScore(payload);
      if (res.ok) {
        engine.recordLeaderboardSubmitted(res.rank, payload.score);
        setRows(res.rows);
        setTotalCount(res.totalCount);
        setEngineMode(res.engineMode);
        setEngineLabel(res.engineLabel);
        setHighlightId(res.id);
        setStatusMsg(
          `🏆 成功写入 SQLite 排行榜！当前官方排名第 #${res.rank} 名（积分 ${payload.score.toLocaleString()} · 第${payload.max_wave}波）！`
        );
        sfx.playBossVictory();
        haptics.notifySuccess();
      }
    } catch (err) {
      sfx.playError();
      setStatusMsg(err instanceof Error ? err.message : '提交积分失败');
    } finally {
      setSubmitting(false);
    }
  };

  const handleExportSqlite = async () => {
    sfx.unlock();
    try {
      const res = await leaderboardService.exportSqliteFile();
      setStatusMsg(`💾 已导出标准 SQLite 数据库文件：${res.filename} (${(res.bytes / 1024).toFixed(1)} KB)`);
      sfx.playUpgrade();
    } catch (err) {
      sfx.playError();
      setStatusMsg(err instanceof Error ? err.message : '导出 .sqlite 文件失败');
    }
  };

  const cleanPlayer = playerName.trim() || '暗影窃贼';
  const displayedRows =
    tab === 'mine'
      ? rows.filter((r) => r.player_name === cleanPlayer || r.id === highlightId)
      : rows;
  const top3 = rows.slice(0, 3);
  const podiumMeta = [
    { medal: '🥇', title: '深渊至尊 #1', border: '#facc15', bg: 'linear-gradient(155deg, rgba(161,98,7,0.52), rgba(22,16,32,0.96))', color: '#fef08a' },
    { medal: '🥈', title: '暗影亚军 #2', border: '#cbd5e1', bg: 'linear-gradient(155deg, rgba(71,85,105,0.48), rgba(22,16,32,0.96))', color: '#f1f5f9' },
    { medal: '🥉', title: '破界季军 #3', border: '#fb923c', bg: 'linear-gradient(155deg, rgba(154,52,18,0.48), rgba(22,16,32,0.96))', color: '#fed7aa' },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-card modal-wide"
        onClick={(e) => e.stopPropagation()}
        style={{
          maxWidth: 1020,
          borderColor: '#facc15',
          boxShadow: '0 0 42px rgba(250, 204, 21, 0.3), 0 22px 54px rgba(0,0,0,0.9)',
        }}
      >
        {/* Header + Live SQLite Engine Status + Export Button */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            gap: 10,
            marginBottom: 10,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, color: '#fef08a' }}>
              🏆 无穷深渊 · SQLite 荣耀积分榜
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4, flexWrap: 'wrap' }}>
              <span
                className="badge-mini"
                style={{
                  background: 'rgba(20, 83, 45, 0.72)',
                  border: '1px solid #4ade80',
                  color: '#bbf7d0',
                }}
              >
                {engineMode === 'server'
                  ? `🟢 SQLite 引擎在线 · ${engineLabel}`
                  : engineMode === 'wasm'
                  ? `🟢 内置 WASM SQLite 引擎运行中`
                  : `🟡 ${engineLabel}`}
              </span>
              <span className="card-sub">
                共收录 <b style={{ color: '#fde047' }}>{totalCount}</b> 条战绩 · 支持真 SQLite 持久化
              </span>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className="df-btn df-btn-frost"
              onClick={() => void handleExportSqlite()}
              title="下载真实 .sqlite 二进制数据库文件，可用任意 SQLite 客户端打开查询"
            >
              💾 导出 .sqlite 文件
            </button>
            <button
              type="button"
              onClick={onClose}
              style={{
                background: 'none',
                border: 'none',
                color: '#cbd5e1',
                fontSize: 'var(--fs-xl)',
                cursor: 'pointer',
                fontWeight: 800,
              }}
            >
              ✕
            </button>
          </div>
        </div>

        {/* Live Run Submission Bar */}
        <div
          className="df-card"
          style={{
            borderColor: '#eab308',
            background: 'linear-gradient(135deg, rgba(113,63,18,0.42), rgba(20,16,34,0.96))',
            marginBottom: 10,
          }}
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span style={{ fontSize: 'var(--fs-sm)', fontWeight: 800, color: '#fde68a' }}>
                玩家名号:
              </span>
              <input
                type="text"
                value={playerName}
                maxLength={24}
                onChange={(e) => handleNameChange(e.target.value)}
                placeholder="输入你的名号..."
                style={{
                  width: 170,
                  background: '#0d0b16',
                  border: '1.5px solid rgba(251,191,36,0.6)',
                  borderRadius: 8,
                  padding: '5px 10px',
                  color: '#fef08a',
                  fontSize: 'var(--fs-sm)',
                  fontWeight: 800,
                }}
              />
              <span className="card-desc">
                本局实时分 <b style={{ color: '#fef08a' }}>{formatNumber(state.infiniteScore)}</b> (
                {state.infiniteScore.toLocaleString()}) ·{' '}
                <b style={{ color: '#e879f9' }}>
                  {state.abyss.active || state.wave >= 41 ? `无穷 W${state.wave}` : `第${state.wave}波`}
                </b>{' '}
                · 神格<b>{state.thief.godhoodLevel}</b>重 · ★<b>{derived.totalEquipStars}</b>
                {state.abyss.bloodPactStacks > 0 && (
                  <span style={{ color: '#fda4af' }}> · 血契×{state.abyss.bloodPactStacks}</span>
                )}
              </span>
            </div>

            <button
              type="button"
              className="df-btn df-btn-primary"
              disabled={submitting}
              onClick={() => void handleSubmitCurrentRun()}
              style={{ padding: '7px 15px' }}
            >
              {submitting ? '写入 SQLite 中...' : '⚡ 立即提交当前局积分上榜'}
            </button>
          </div>
        </div>

        {statusMsg && (
          <div
            style={{
              background: 'rgba(133,77,14,0.45)',
              border: '1.5px solid rgba(250,204,21,0.75)',
              color: '#fef08a',
              borderRadius: 9,
              padding: '7px 11px',
              fontSize: 'var(--fs-sm)',
              fontWeight: 800,
              marginBottom: 10,
            }}
          >
            {statusMsg}
          </div>
        )}

        {/* Sort Tabs */}
        <div className="subtab-bar" style={{ marginBottom: 10 }}>
          {(
            [
              ['score', '🔥 总积分排行'],
              ['wave', '🌌 最高深渊层数'],
              ['mine', `📜 我的上榜记录 (${rows.filter((r) => r.player_name === cleanPlayer || r.id === highlightId).length})`],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              className={`subtab-pill ${tab === k ? 'active' : ''}`}
              onClick={() => setTab(k)}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Top 3 Gold / Silver / Bronze Podium Cards */}
        {tab !== 'mine' && top3.length > 0 && (
          <div className="grid-3" style={{ marginBottom: 10 }}>
            {top3.map((row, idx) => {
              const pm = podiumMeta[idx];
              const isMine = row.player_name === cleanPlayer || row.id === highlightId;
              return (
                <div
                  key={row.id}
                  className="df-card"
                  style={{
                    borderColor: isMine ? '#4ade80' : pm.border,
                    borderWidth: 2,
                    background: pm.bg,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: 'var(--fs-md)', fontWeight: 900, color: pm.color }}>
                      {pm.medal} {row.player_name}
                      {isMine ? ' (我)' : ''}
                    </span>
                    <span
                      className="badge-mini"
                      style={{ background: 'rgba(15,12,26,0.85)', color: '#e879f9', border: '1px solid #a855f7' }}
                    >
                      {row.max_wave >= 41 ? `无穷 W${row.max_wave}` : `W${row.max_wave}`} · N{row.difficulty}
                    </span>
                  </div>
                  <div style={{ fontSize: 'var(--fs-xl)', fontWeight: 900, color: '#fef08a', fontVariantNumeric: 'tabular-nums' }}>
                    {formatNumber(row.score)}{' '}
                    <span style={{ fontSize: 'var(--fs-xs)', color: '#fde68a', fontWeight: 700 }}>
                      ({row.score.toLocaleString()})
                    </span>
                  </div>
                  <div className="card-sub" style={{ color: '#e2e8f0' }}>
                    {row.hero_form ? `${row.hero_form} · ` : ''}✨神格{row.godhood_level}重 · ★{row.equip_stars}神铸
                    {row.blood_pacts > 0 ? ` · 🩸血契×${row.blood_pacts}` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Full Dark-Gold Leaderboard Table */}
        <div className="leaderboard-table-wrap">
          {loading ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#cbd5e1', fontWeight: 700 }}>
              正在查询 SQLite 数据库...
            </div>
          ) : displayedRows.length === 0 ? (
            <div style={{ padding: 24, textAlign: 'center', color: '#cbd5e1', fontWeight: 700 }}>
              暂无【{cleanPlayer}】的上榜记录，点击上方「立即提交当前局积分上榜」留名青史吧！
            </div>
          ) : (
            <table className="leaderboard-table">
              <thead>
                <tr>
                  <th>排名</th>
                  <th>玩家名号</th>
                  <th>深渊总积分</th>
                  <th>最高波次</th>
                  <th>神格 / 神铸</th>
                  <th>难度 / 血契</th>
                  <th>出战英雄与形态</th>
                  <th>核心流派构筑</th>
                  <th>时间</th>
                </tr>
              </thead>
              <tbody>
                {displayedRows.map((row) => {
                  const globalRank = rows.findIndex((x) => x.id === row.id) + 1;
                  const isMine = row.player_name === cleanPlayer || row.id === highlightId;
                  const isJustSubmitted = row.id === highlightId;
                  return (
                    <tr
                      key={row.id}
                      className={`${isMine ? 'lb-row-mine' : ''} ${isJustSubmitted ? 'lb-row-new' : ''}`}
                    >
                      <td style={{ fontWeight: 900, color: globalRank <= 3 ? '#fef08a' : '#cbd5e1' }}>
                        {globalRank === 1
                          ? '🥇 #1'
                          : globalRank === 2
                          ? '🥈 #2'
                          : globalRank === 3
                          ? '🥉 #3'
                          : `#${globalRank}`}
                      </td>
                      <td style={{ fontWeight: 900, color: isMine ? '#86efac' : '#ffffff' }}>
                        {row.player_name}
                        {isJustSubmitted && (
                          <span
                            className="badge-mini"
                            style={{ marginLeft: 5, background: '#ca8a04', color: '#fffbeb' }}
                          >
                            NEW
                          </span>
                        )}
                      </td>
                      <td style={{ fontWeight: 900, color: '#fef08a', fontVariantNumeric: 'tabular-nums' }}>
                        {formatNumber(row.score)}{' '}
                        <span style={{ fontSize: 'var(--fs-xs)', color: '#cbd5e1', fontWeight: 600 }}>
                          ({row.score.toLocaleString()})
                        </span>
                      </td>
                      <td style={{ fontWeight: 800, color: row.max_wave >= 41 ? '#e879f9' : '#7dd3fc' }}>
                        {row.max_wave >= 41 ? `无穷 W${row.max_wave}` : `第${row.max_wave}波`}
                      </td>
                      <td style={{ color: '#fde68a' }}>
                        神格{row.godhood_level}重 · ★{row.equip_stars}
                      </td>
                      <td>
                        <span style={{ color: '#fbbf24', fontWeight: 800 }}>N{row.difficulty}</span>
                        {row.blood_pacts > 0 && (
                          <span style={{ color: '#fda4af', marginLeft: 4 }}>🩸×{row.blood_pacts}</span>
                        )}
                      </td>
                      <td
                        style={{
                          maxWidth: 195,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          color: '#f0abfc',
                          fontWeight: 800,
                        }}
                        title={row.hero_form}
                      >
                        {row.hero_form || '[暗影诡盗]'}
                      </td>
                      <td
                        style={{
                          maxWidth: 180,
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                          color: '#cbd5e1',
                        }}
                        title={row.synergies || row.hero_form}
                      >
                        {row.synergies || '经典流派'}
                      </td>
                      <td style={{ color: '#94a3b8', whiteSpace: 'nowrap', fontSize: 'var(--fs-xs)' }}>
                        {row.created_at}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};
