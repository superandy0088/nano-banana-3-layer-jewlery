import React, { useRef } from 'react';

const MAP_COLUMNS = ['NORMALS', 'DEPTH', 'MATERIALS', 'INSTANCES'];

export function InspectorOverlay({
  active,
  splitX,
  onSplitChange,
  hudInfo,
  pinned,
  onUnpin,
}) {
  const draggingRef = useRef(false);

  if (!active) return null;

  const startDrag = (e) => {
    e.preventDefault();
    e.stopPropagation();
    draggingRef.current = true;

    const handleMove = (ev) => {
      if (!draggingRef.current) return;
      const clientX = ev.touches ? ev.touches[0].clientX : ev.clientX;
      const next = Math.min(0.64, Math.max(0.08, clientX / window.innerWidth));
      onSplitChange(next);
    };

    const handleUp = () => {
      draggingRef.current = false;
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleUp);
    };

    window.addEventListener('pointermove', handleMove);
    window.addEventListener('pointerup', handleUp);
  };

  const photoCenterPct = (splitX * 0.5) * 100;
  const colWidth = (1 - splitX) / 4;

  return (
    <div className="inspector-overlay">
      <div
        className="inspector-pill"
        style={{ left: `${photoCenterPct}%` }}
      >
        PHOTOGRAPH
      </div>

      {MAP_COLUMNS.map((label, i) => {
        const centerPct = (splitX + colWidth * (i + 0.5)) * 100;
        return (
          <div
            key={label}
            className="inspector-pill"
            style={{ left: `${centerPct}%` }}
          >
            {label}
          </div>
        );
      })}

      <button
        type="button"
        className="split-handle"
        style={{ left: `${splitX * 100}%` }}
        onPointerDown={startDrag}
        aria-label="Drag split screen divider"
        title="Drag to resize Photograph vs. Perception Maps"
      >
        <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
          <path d="M8 9l-3 3 3 3M16 9l3 3-3 3M5 12h14" />
        </svg>
      </button>

      {hudInfo && hudInfo.visible && (
        <div
          className="cursor-depth-hud"
          style={{
            left: `${Math.min(window.innerWidth - 190, Math.max(16, hudInfo.x + 18))}px`,
            top: `${Math.min(window.innerHeight - 64, Math.max(70, hudInfo.y + 18))}px`,
          }}
        >
          <span>{hudInfo.distance.toFixed(2)} m</span>
          <span className="hud-sep">/</span>
          <span>{hudInfo.material}</span>
        </div>
      )}

      {pinned && (
        <button
          type="button"
          className="inspector-exit-chip"
          onClick={onUnpin}
        >
          EXIT 3D MAPS (ESC)
        </button>
      )}
    </div>
  );
}
