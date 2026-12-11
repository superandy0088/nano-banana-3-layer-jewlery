import React, { useEffect, useRef, useState } from 'react';
import { LayerCompositor } from '../webgl/LayerCompositor.js';
import { PIECES, MATERIAL_NAMES, MATERIAL_NAMES_NIGHT } from '../data/pieces.js';

export function StageCanvas({
  activeMap,
  lighting,
  closeupPiece,
  altView,
  showWithStack,
  inspectorActive,
  splitX,
  onSelectPiece,
  onHudUpdate,
  onReady,
}) {
  const canvasRef = useRef(null);
  const compRef = useRef(null);
  const [hoveredPiece, setHoveredPiece] = useState(null);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 });
  const [macroParallax, setMacroParallax] = useState({ x: 0, y: 0 });

  const activeFlags = PIECES.map((p) => !!activeMap[p.id]);
  const activeFlagsRef = useRef(activeFlags);
  activeFlagsRef.current = activeFlags;

  const lightingRef = useRef(lighting);
  lightingRef.current = lighting;

  const closeupRef = useRef(closeupPiece);
  closeupRef.current = closeupPiece;

  const inspectorRef = useRef(inspectorActive);
  inspectorRef.current = inspectorActive;

  // Initialize WebGL compositor once
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const comp = new LayerCompositor(canvas, () => {
      if (onReady) onReady();
    });
    compRef.current = comp;
    return () => {
      comp.destroy();
      compRef.current = null;
    };
  }, []);

  // Sync React state -> WebGL shader targets
  useEffect(() => {
    const comp = compRef.current;
    if (!comp) return;

    // Determine effective per-piece visibility:
    // In closeup solo mode, isolate ONLY the selected piece on the hand!
    const wristOn = [0, 1, 2].map((i) => {
      const p = PIECES[i];
      if (closeupPiece && !showWithStack) return p.id === closeupPiece.id ? 1 : 0;
      return activeMap[p.id] ? 1 : 0;
    });
    const ringsOn = [3, 4, 5, 6].map((i) => {
      const p = PIECES[i];
      if (closeupPiece && !showWithStack) return p.id === closeupPiece.id ? 1 : 0;
      return activeMap[p.id] ? 1 : 0;
    });

    let zoom = 1.0;
    let focus = [0.5, 0.5];
    if (closeupPiece) {
      const zSpec = altView ? closeupPiece.zoom.alt : closeupPiece.zoom.primary;
      zoom = zSpec.scale;
      focus = zSpec.focus;
    }

    comp.setTargets({
      nightMix: lighting === 'night' ? 1.0 : 0.0,
      wristOn,
      ringsOn,
      zoom,
      focus,
      inspectMix: inspectorActive && !closeupPiece ? 1.0 : 0.0,
      splitX,
    });
  }, [activeMap, lighting, closeupPiece, altView, showWithStack, inspectorActive, splitX]);

  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const normY = (e.clientY - rect.top) / Math.max(rect.height, 1);
    const px = normX * 2 - 1;
    const py = normY * 2 - 1;

    setCursorPos({ x: e.clientX, y: e.clientY });
    setMacroParallax({ x: px, y: py });

    const comp = compRef.current;
    if (!comp || !comp.ready) return;

    comp.setTargets({ pointer: [px, py] });

    const sample = comp.sampleAtScreen(normX, normY, activeFlagsRef.current);
    const foundPiece = sample.instanceId > 0 ? PIECES[sample.instanceId - 1] : null;

    if (!closeupRef.current) {
      comp.setTargets({ hoverId: sample.instanceId });
      setHoveredPiece(foundPiece);
    } else {
      comp.setTargets({ hoverId: 0 });
      setHoveredPiece(null);
    }

    if (onHudUpdate) {
      const matDict = lightingRef.current === 'night' ? MATERIAL_NAMES_NIGHT : MATERIAL_NAMES;
      onHudUpdate({
        visible: true,
        x: e.clientX,
        y: e.clientY,
        distance: sample.distanceMeters,
        material: matDict[sample.materialId] || 'Surface',
        pieceName: foundPiece ? foundPiece.shortTitle : null,
      });
    }
  };

  const handlePointerLeave = () => {
    const comp = compRef.current;
    if (comp) {
      comp.setTargets({ pointer: [0, 0], hoverId: 0 });
    }
    setHoveredPiece(null);
    setMacroParallax({ x: 0, y: 0 });
    if (onHudUpdate) onHudUpdate({ visible: false });
  };

  const handleClick = (e) => {
    if (closeupRef.current || inspectorRef.current) return;
    const comp = compRef.current;
    if (!comp || !comp.ready) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const normX = (e.clientX - rect.left) / Math.max(rect.width, 1);
    const normY = (e.clientY - rect.top) / Math.max(rect.height, 1);
    const sample = comp.sampleAtScreen(normX, normY, activeFlagsRef.current);
    if (sample.instanceId > 0) {
      const clicked = PIECES[sample.instanceId - 1];
      if (clicked) onSelectPiece(clicked.id);
    }
  };

  // Dedicated 4K macro photo overlay (when available for solo Day view, like Crown Round Solitaire!)
  const showDedicatedMacro =
    !!closeupPiece &&
    !!closeupPiece.macroImages &&
    !showWithStack &&
    lighting === 'day';

  const macroSrc = showDedicatedMacro
    ? altView
      ? closeupPiece.macroImages.alt.src
      : closeupPiece.macroImages.primary.src
    : null;

  return (
    <div
      className={`stage-container ${hoveredPiece && !closeupPiece && !inspectorActive ? 'is-pointer' : ''}`}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={handleClick}
    >
      <canvas id="glCanvas" ref={canvasRef} className="stage-canvas" />

      {showDedicatedMacro && (
        <div className="macro-photo-layer">
          <img
            key={macroSrc}
            src={macroSrc}
            alt={closeupPiece.title}
            className="macro-photo-img"
            style={{
              transform: `scale(1.04) translate(${(-macroParallax.x * 10).toFixed(1)}px, ${(-macroParallax.y * 7).toFixed(1)}px)`,
            }}
            draggable="false"
          />
          <div className="macro-sparkle-sheen" />
        </div>
      )}

      {hoveredPiece && !closeupPiece && !inspectorActive && (
        <div
          className={`hover-piece-badge ${lighting === 'night' ? 'is-night' : 'is-day'}`}
          style={{
            left: `${Math.min(window.innerWidth - 220, Math.max(16, cursorPos.x + 16))}px`,
            top: `${Math.max(64, cursorPos.y - 36)}px`,
          }}
        >
          <span className="hover-piece-title">{hoveredPiece.title}</span>
          <span className="hover-piece-cta">Click for 4K macro</span>
        </div>
      )}
    </div>
  );
}
