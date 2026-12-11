import React from 'react';

export function PieceTray({
  pieces,
  activeMap,
  onTogglePiece,
  onInspectPiece,
  onClearOrWearAll,
  anyActive,
  lighting,
  inspectorActive,
  hidden,
}) {
  if (hidden) return null;

  return (
    <div className={`bottom-bar ${lighting === 'night' ? 'is-night' : 'is-day'}`}>
      <div className="piece-tray" role="group" aria-label="Toggle jewellery layers">
        {pieces.map((piece) => {
          const isOn = !!activeMap[piece.id];
          return (
            <button
              key={piece.id}
              type="button"
              className={`piece-thumb-btn ${isOn ? 'is-on' : 'is-off'}`}
              onClick={() => onTogglePiece(piece.id)}
              onDoubleClick={() => onInspectPiece(piece.id)}
              title={`${piece.title} — Click to ${isOn ? 'remove' : 'wear'}, double-click for 4K macro`}
            >
              <img src={piece.thumb} alt={piece.title} draggable="false" />
              <span className="piece-thumb-tooltip">{piece.shortTitle}</span>
            </button>
          );
        })}
      </div>

      {!inspectorActive && (
        <div className="stage-hint">
          <span>CLICK PIECE FOR MACRO</span>
          <span className="hint-dot">·</span>
          <span>HOLD SPACE FOR 3D LAYER MAPS</span>
        </div>
      )}

      <button
        type="button"
        className="clear-all-btn"
        onClick={onClearOrWearAll}
      >
        {anyActive ? 'CLEAR ALL' : 'WEAR ALL'}
      </button>
    </div>
  );
}
