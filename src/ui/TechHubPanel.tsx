import React, { useState } from 'react';
import type { GameEngine } from '../core/engine';
import { computeDockBadges } from '../core/notifications';
import { AttrTechPanel } from './AttrTechPanel';
import { ResShopPanel } from './ResShopPanel';

export type TechSubTab = 'attr' | 'resource';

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
    <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
      <div className="subtab-bar">
        <button
          type="button"
          className={`subtab-pill ${sub === 'attr' ? 'active' : ''}`}
          onClick={() => setSub('attr')}
        >
          <span>属性科技 (四档攻/攻速/距离)</span>
          {badges.techAttr > 0 && (
            <span className="subtab-badge">{badges.techAttr > 9 ? '9+' : badges.techAttr}</span>
          )}
        </button>
        <button
          type="button"
          className={`subtab-pill ${sub === 'resource' ? 'active' : ''}`}
          onClick={() => setSub('resource')}
        >
          <span>资源科技 & 商店 ({Math.floor(state.kills)}杀)</span>
          {badges.techRes > 0 && (
            <span className="subtab-badge">{badges.techRes > 9 ? '9+' : badges.techRes}</span>
          )}
        </button>
      </div>

      {sub === 'attr' && <AttrTechPanel engine={engine} />}
      {sub === 'resource' && <ResShopPanel engine={engine} />}
    </div>
  );
};
