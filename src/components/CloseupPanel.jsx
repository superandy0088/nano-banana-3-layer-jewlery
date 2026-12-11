import React from 'react';
import { formatPrice } from '../data/pieces.js';

export function CloseupPanel({
  piece,
  altView,
  onToggleAltView,
  showWithStack,
  onToggleStack,
  onPurchase,
  onReturn,
  onPrev,
  onNext,
  lighting,
  justAdded,
}) {
  if (!piece) return null;

  const hasDedicatedMacro = !!piece.macroImages && !showWithStack && lighting === 'day';
  const viewLabel = hasDedicatedMacro
    ? altView
      ? piece.macroImages.alt.label
      : piece.macroImages.primary.label
    : altView
      ? piece.zoom.alt.label
      : piece.zoom.primary.label;

  const altThumbSrc = piece.macroImages
    ? altView
      ? piece.macroImages.primary.src
      : piece.macroImages.alt.src
    : piece.thumb;

  const isDarkSurface = lighting === 'night' && !hasDedicatedMacro;

  return (
    <aside className={`closeup-panel ${isDarkSurface ? 'is-night' : 'is-day'}`}>
      <h1 className="closeup-title">{piece.title}</h1>
      <p className="closeup-desc">{piece.description}</p>

      <dl className="spec-table">
        <div className="spec-row">
          <dt>METAL</dt>
          <dd>{piece.metal}</dd>
        </div>
        <div className="spec-row">
          <dt>STONES</dt>
          <dd>{piece.stones}</dd>
        </div>
        <div className="spec-row">
          <dt>VIEW</dt>
          <dd>{viewLabel}</dd>
        </div>
        <div className="spec-row">
          <dt>PRICE</dt>
          <dd>{formatPrice(piece.price)}</dd>
        </div>
      </dl>

      <button
        type="button"
        className="alt-view-btn"
        onClick={onToggleAltView}
        title={altView ? 'Switch to primary macro view' : 'Switch to alternate macro angle'}
      >
        <img
          src={altThumbSrc}
          alt="Alternate view"
          className={piece.macroImages ? 'is-photo' : 'is-cutout'}
        />
        <span className="alt-view-caption">{altView ? 'Primary view' : 'Alternate view'}</span>
      </button>

      <button
        type="button"
        className="purchase-btn"
        onClick={() => onPurchase(piece)}
      >
        {justAdded ? 'ADDED TO BAG' : 'PURCHASE'}
      </button>

      <div className="closeup-links">
        <button type="button" className="text-link-btn" onClick={onToggleStack}>
          {showWithStack ? 'SHOW SOLO' : 'SHOW WITH STACK'}
        </button>
        <button type="button" className="text-link-btn" onClick={onReturn}>
          RETURN TO HAND
        </button>
      </div>

      <div className="closeup-nav">
        <button type="button" className="arrow-btn" onClick={onPrev} aria-label="Previous piece" title="Previous piece (←)">
          ←
        </button>
        <button type="button" className="arrow-btn" onClick={onNext} aria-label="Next piece" title="Next piece (→)">
          →
        </button>
      </div>
    </aside>
  );
}
