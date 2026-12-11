import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { PIECES } from './data/pieces.js';
import { StageCanvas } from './components/StageCanvas.jsx';
import { TopBar } from './components/TopBar.jsx';
import { PieceTray } from './components/PieceTray.jsx';
import { InspectorOverlay } from './components/InspectorOverlay.jsx';
import { CloseupPanel } from './components/CloseupPanel.jsx';
import { BagDrawer } from './components/BagDrawer.jsx';

function buildAllActive(value) {
  const map = {};
  for (const p of PIECES) map[p.id] = value;
  return map;
}

export default function App() {
  const [ready, setReady] = useState(false);
  const [lighting, setLighting] = useState('day'); // 'day' | 'night'
  const [activeMap, setActiveMap] = useState(() => buildAllActive(true));
  const [closeupId, setCloseupId] = useState(null);
  const [altView, setAltView] = useState(false);
  const [showWithStack, setShowWithStack] = useState(false);
  const [spaceHeld, setSpaceHeld] = useState(false);
  const [inspectorPinned, setInspectorPinned] = useState(false);
  const [splitX, setSplitX] = useState(0.215);
  const [hudInfo, setHudInfo] = useState({ visible: false, x: 0, y: 0, distance: 0.59, material: 'Skin' });
  const [bagOpen, setBagOpen] = useState(false);
  const [bagItems, setBagItems] = useState([]);
  const [justAdded, setJustAdded] = useState(false);

  const closeupPiece = useMemo(
    () => (closeupId ? PIECES.find((p) => p.id === closeupId) || null : null),
    [closeupId]
  );

  const anyActive = useMemo(
    () => Object.values(activeMap).some(Boolean),
    [activeMap]
  );

  const inspectorActive = (spaceHeld || inspectorPinned) && !closeupPiece;

  const bagCount = useMemo(
    () => bagItems.reduce((sum, item) => sum + item.qty, 0),
    [bagItems]
  );

  // Hold Spacebar for 3D Layer Maps, Escape to exit closeup/inspector, Arrows to navigate pieces
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.code === 'Space' && !e.repeat) {
        if (document.activeElement && document.activeElement.tagName === 'BUTTON') {
          document.activeElement.blur();
        }
        e.preventDefault();
        setSpaceHeld(true);
      } else if (e.code === 'Escape') {
        if (bagOpen) setBagOpen(false);
        else if (closeupId) setCloseupId(null);
        else if (inspectorPinned) setInspectorPinned(false);
      } else if (closeupId && (e.code === 'ArrowRight' || e.code === 'ArrowLeft')) {
        e.preventDefault();
        const idx = PIECES.findIndex((p) => p.id === closeupId);
        const dir = e.code === 'ArrowRight' ? 1 : -1;
        const next = PIECES[(idx + dir + PIECES.length) % PIECES.length];
        setCloseupId(next.id);
        setAltView(false);
      }
    };

    const onKeyUp = (e) => {
      if (e.code === 'Space') {
        e.preventDefault();
        setSpaceHeld(false);
      }
    };

    const onBlur = () => setSpaceHeld(false);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [closeupId, bagOpen, inspectorPinned]);

  const handleTogglePiece = useCallback((id) => {
    setActiveMap((prev) => ({ ...prev, [id]: !prev[id] }));
  }, []);

  const handleClearOrWearAll = useCallback(() => {
    setActiveMap((prev) => {
      const hasAny = Object.values(prev).some(Boolean);
      return buildAllActive(!hasAny);
    });
  }, []);

  const handleSelectPiece = useCallback((id) => {
    // Ensure piece is worn if opened via double-click from tray
    setActiveMap((prev) => ({ ...prev, [id]: true }));
    setCloseupId(id);
    setAltView(false);
    setShowWithStack(false);
    setInspectorPinned(false);
  }, []);

  const handleStepCloseup = useCallback((dir) => {
    setCloseupId((curr) => {
      const idx = PIECES.findIndex((p) => p.id === curr);
      const next = PIECES[(idx + dir + PIECES.length) % PIECES.length];
      setActiveMap((prev) => ({ ...prev, [next.id]: true }));
      return next.id;
    });
    setAltView(false);
  }, []);

  const handlePurchase = useCallback((piece) => {
    setBagItems((prev) => {
      const existing = prev.find((it) => it.id === piece.id);
      if (existing) {
        return prev.map((it) => (it.id === piece.id ? { ...it, qty: it.qty + 1 } : it));
      }
      return [...prev, { ...piece, qty: 1 }];
    });
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 1200);
    setBagOpen(true);
  }, []);

  const handleRemoveBagItem = useCallback((id) => {
    setBagItems((prev) => prev.filter((it) => it.id !== id));
  }, []);

  const handleClearBag = useCallback(() => {
    setBagItems([]);
  }, []);

  return (
    <main className={`atelier-shell ${lighting === 'night' ? 'theme-night' : 'theme-day'}`}>
      <StageCanvas
        activeMap={activeMap}
        lighting={lighting}
        closeupPiece={closeupPiece}
        altView={altView}
        showWithStack={showWithStack}
        inspectorActive={inspectorActive}
        splitX={splitX}
        onSelectPiece={handleSelectPiece}
        onHudUpdate={setHudInfo}
        onReady={() => setReady(true)}
      />

      {!ready && (
        <div className="loading-veil">
          <div className="loading-wordmark">AURELIA</div>
          <div className="loading-sub">Loading 7 independent layers & 4 perception maps…</div>
        </div>
      )}

      <TopBar
        lighting={lighting}
        onSetLighting={setLighting}
        inspectorPinned={inspectorPinned}
        inspectorActive={inspectorActive}
        onToggleInspector={() => {
          if (closeupId) setCloseupId(null);
          setInspectorPinned((v) => !v);
        }}
        bagCount={bagCount}
        onOpenBag={() => setBagOpen(true)}
        onReturnHome={() => {
          setCloseupId(null);
          setInspectorPinned(false);
        }}
        hasCloseup={!!closeupPiece}
      />

      <InspectorOverlay
        active={inspectorActive}
        splitX={splitX}
        onSplitChange={setSplitX}
        hudInfo={hudInfo}
        pinned={inspectorPinned && !spaceHeld}
        onUnpin={() => setInspectorPinned(false)}
      />

      <CloseupPanel
        piece={closeupPiece}
        altView={altView}
        onToggleAltView={() => setAltView((v) => !v)}
        showWithStack={showWithStack}
        onToggleStack={() => setShowWithStack((v) => !v)}
        onPurchase={handlePurchase}
        onReturn={() => setCloseupId(null)}
        onPrev={() => handleStepCloseup(-1)}
        onNext={() => handleStepCloseup(1)}
        lighting={lighting}
        justAdded={justAdded}
      />

      <PieceTray
        pieces={PIECES}
        activeMap={activeMap}
        onTogglePiece={handleTogglePiece}
        onInspectPiece={handleSelectPiece}
        onClearOrWearAll={handleClearOrWearAll}
        anyActive={anyActive}
        lighting={lighting}
        inspectorActive={inspectorActive}
        hidden={!!closeupPiece}
      />

      <BagDrawer
        open={bagOpen}
        items={bagItems}
        onClose={() => setBagOpen(false)}
        onRemove={handleRemoveBagItem}
        onClear={handleClearBag}
        lighting={lighting}
      />
    </main>
  );
}
