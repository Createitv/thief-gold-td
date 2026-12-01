import React from 'react';
import type { GameEngine } from '../core/engine';
import { metaStore } from '../core/metaStore';

interface Props {
  engine: GameEngine;
  onClose: () => void;
}

export const GuideModal: React.FC<Props> = ({ engine, onClose }) => {
  const bg = metaStore.data.beginner;
  const steps: ReadonlyArray<{
    step: 1 | 2 | 3 | 4;
    title: string;
    desc: string;
    reward: string;
    done: boolean;
    claimed: boolean;
  }> = [
    {
      step: 1,
      title: '① 点击战场瞬移至 ★黄金站位角',
      desc: '金矿正上方可同时覆盖跑道与无限血金矿，零空档偷金。',
      reward: '4万金币',
      done: bg.step1Done,
      claimed: bg.step1Claimed,
    },
    {
      step: 2,
      title: '② 开启【自动挑战1】并升1级攻速',
      desc: '解放双手循环打第1排资源怪，攻速Lv.1~20性价比极高。',
      reward: '200木材',
      done: bg.step2Done,
      claimed: bg.step2Claimed,
    },
    {
      step: 3,
      title: '③ 完成小偷【1阶潜能进化(F)】',
      desc: '耗200木+4万金，偷金倍率直接起飞，满51阶出神入化。',
      reward: '普通券×2',
      done: bg.step3Done,
      claimed: bg.step3Claimed,
    },
    {
      step: 4,
      title: '④ 召唤1次金猪并抵达第5波',
      desc: '30秒无敌30倍偷金！可配合Z震地眩晕控住金猪。',
      reward: '普通券×8 (首十连!)',
      done: bg.step4Done,
      claimed: bg.step4Claimed,
    },
  ];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-card modal-wide" onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
          <span style={{ fontSize: 14, fontWeight: 900, color: '#fef08a' }}>
            📖 新手指引与横屏快捷操作
          </span>
          <button
            type="button"
            onClick={onClose}
            style={{ background: 'none', border: 'none', color: '#94a3b8', fontSize: 16, cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <div className="modal-split-2">
          <div>
            <div className="section-label" style={{ marginTop: 0 }}>
              <span>四步开荒引导（领奖凑首抽十连SSR）</span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {steps.map((s) => (
                <div
                  key={s.step}
                  className="df-card"
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 6,
                    padding: '5px 7px',
                    borderColor: s.done && !s.claimed ? '#4ade80' : undefined,
                    opacity: s.claimed ? 0.6 : 1,
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontSize: 10.5, fontWeight: 800, color: '#fef08a' }}>{s.title}</div>
                    <div style={{ fontSize: 9.2, color: '#cbd5e1' }}>{s.desc}</div>
                  </div>
                  <button
                    type="button"
                    className={`df-btn ${s.done && !s.claimed ? 'df-btn-primary' : ''}`}
                    disabled={!s.done || s.claimed}
                    style={{ fontSize: 9.5, padding: '3px 7px', flexShrink: 0 }}
                    onClick={() => engine.claimBeginnerStep(s.step)}
                  >
                    {s.claimed ? '已领' : s.done ? `领${s.reward}` : s.reward}
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div>
            <div className="section-label" style={{ marginTop: 0 }}>
              <span>老手核心精算口诀</span>
            </div>
            <div className="df-card" style={{ gap: 4, fontSize: 10, color: '#e2e8f0', lineHeight: 1.45 }}>
              <div>• <b style={{ color: '#fde047' }}>两道价格断崖</b>：白字攻击第31级×4倍价；攻速第21级跳800万/级，及时切高档科技！</div>
              <div>• <b style={{ color: '#fb7185' }}>破甲机制</b>：怪物护甲仅减白字普攻，敏捷物理波 / 智力法术波 / 天书 <b>100%无视护甲</b>！</div>
              <div>• <b style={{ color: '#4ade80' }}>战略放跑BOSS</b>：基地32血，阶段BOSS扣10血，满血可放跑3只保经济（第40波必杀）。</div>
              <div>• <b style={{ color: '#c084fc' }}>三猪点圣流</b>：12分钟宝物没出3倍金点「放弃+1重Roll」，存满3猪爆发攒1000兆点圣！</div>
              <div>• <b style={{ color: '#7dd3fc' }}>福利礼包码</b>：F4存档兑换 <code style={{ color: '#fef08a' }}>xttj666</code> / <code style={{ color: '#fef08a' }}>xttj888</code> (冰蓝星阵) / <code style={{ color: '#fef08a' }}>xttjtd</code>。</div>
            </div>

            <div className="section-label">
              <span>键盘快捷键 (全触屏同步支持)</span>
            </div>
            <div className="df-card" style={{ fontSize: 9.5, color: '#cbd5e1', lineHeight: 1.5 }}>
              <div><b>点地图</b>: 瞬移/点选建筑 · <b>Space</b>: 暂停 · <b>F</b>: 进化 · <b>Z</b>: 震地/金猪</div>
              <div><b>X</b>: 自动挑战1 · <b>A</b>: 攻速 · <b>G</b>: 全装合成 · <b>T</b>: ×1/×10批量</div>
              <div><b>TAB</b>: 隐藏乘区 · <b>F4</b>: 局外存档 · <b>1~8</b>: 切换右侧8大指挥面板</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
