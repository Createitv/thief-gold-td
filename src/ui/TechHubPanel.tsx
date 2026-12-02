import React, { useState } from 'react';
import type { GameEngine } from '../core/engine';
import { computeDockBadges } from '../core/notifications';
import { AmpTechPanel } from './AmpTechPanel';
import { AttrTechPanel } from './AttrTechPanel';
import { ResShopPanel } from './ResShopPanel';

export type TechSubTab = 'attr' | 'resource' | 'amp';

interface Props {
  engine: GameEngine;
  activeSub?: TechSubTab;
  onChangeSub?: (sub: TechSubTab) => void;
}

export const TechHubPanel: React.FC<Props> = ({ engine, activeSub, onChangeSub }) => {
  const [internalSub, setInternalSub] = useState<TechSubTab>('attr');
  const sub = activeSub ?? internalSub;
  const setSub = (next: TechSubTab) => {
    setInternalSub(next);
    onChangeSub?.(next);
  };
  const { state } = engine;
  const badges = computeDockBadges(engine);

  return (
    <div className="panel-stack bento-tight">
      <div className="subtab-bar bento-subtab-row">
        <button
          type="button"
          className={`subtab-pill ${sub === 'attr' ? 'active' : ''}`}
          data-tech-subtab="attr"
          onClick={() => setSub('attr')}
        >
          <span>⚔️ 属性科技</span>
          {badges.techAttr > 0 && (
            <span className="subtab-badge">{badges.techAttr > 9 ? '9+' : badges.techAttr}</span>
          )}
        </button>
        <button
          type="button"
          className={`subtab-pill ${sub === 'resource' ? 'active' : ''}`}
          data-tech-subtab="resource"
          onClick={() => setSub('resource')}
        >
          <span>🌲 资源&人口 ({Math.floor(state.kills)}杀)</span>
          {badges.techRes > 0 && (
            <span className="subtab-badge">{badges.techRes > 9 ? '9+' : badges.techRes}</span>
          )}
        </button>
        <button
          type="button"
          className={`subtab-pill ${sub === 'amp' ? 'active' : ''}`}
          data-tech-subtab="amp"
          onClick={() => setSub('amp')}
        >
          <span>💥 增幅专精</span>
          {badges.techAmp > 0 && (
            <span className="subtab-badge">{badges.techAmp > 9 ? '9+' : badges.techAmp}</span>
          )}
        </button>
        <button
          type="button"
          className={`bulk-pill ${state.bulkMode === 10 ? 'active-10' : ''}`}
          onClick={() => engine.toggleBulkMode()}
          title="切换单次/十连批量升级 (快捷键 T)"
          style={{ padding: '4px 10px' }}
        >
          ×{state.bulkMode}
        </button>
      </div>

      {sub === 'attr' && <AttrTechPanel engine={engine} />}
      {sub === 'resource' && <ResShopPanel engine={engine} />}
      {sub === 'amp' && <AmpTechPanel engine={engine} />}
    </div>
  );
};
