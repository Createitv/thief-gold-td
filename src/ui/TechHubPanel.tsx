import React, { useState } from 'react';
import type { GameEngine } from '../core/engine';
import { AmpTianShuPanel } from './AmpTianShuPanel';
import { AttrTechPanel } from './AttrTechPanel';
import { ResShopPanel } from './ResShopPanel';

type TechSubTab = 'attr' | 'resource' | 'amp';

interface Props {
  engine: GameEngine;
}

export const TechHubPanel: React.FC<Props> = ({ engine }) => {
  const [sub, setSub] = useState<TechSubTab>('attr');
  const { state } = engine;
  const canComprehend =
    state.crystals >= 100 && state.tianshuSlots.some((s) => s.skillId === null);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
      <div className="subtab-bar">
        <button
          type="button"
          className={`subtab-pill ${sub === 'attr' ? 'active' : ''}`}
          onClick={() => setSub('attr')}
        >
          属性科技
        </button>
        <button
          type="button"
          className={`subtab-pill ${sub === 'resource' ? 'active' : ''}`}
          onClick={() => setSub('resource')}
        >
          资源&高级 ({state.kills}杀)
        </button>
        <button
          type="button"
          className={`subtab-pill ${sub === 'amp' ? 'active' : ''}`}
          onClick={() => setSub('amp')}
        >
          增幅&天书 {canComprehend ? '✦' : ''}
        </button>
      </div>

      {sub === 'attr' && <AttrTechPanel engine={engine} />}
      {sub === 'resource' && <ResShopPanel engine={engine} />}
      {sub === 'amp' && <AmpTianShuPanel engine={engine} />}
    </div>
  );
};
