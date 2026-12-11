import React from 'react';

export function TopBar({
  lighting,
  onSetLighting,
  inspectorPinned,
  inspectorActive,
  onToggleInspector,
  bagCount,
  onOpenBag,
  onReturnHome,
  hasCloseup,
}) {
  const isNight = lighting === 'night';

  return (
    <header className={`top-bar ${isNight ? 'is-night' : 'is-day'}`}>
      <button
        type="button"
        className="brand-wordmark"
        onClick={onReturnHome}
        title={hasCloseup ? 'Return to hand view' : 'AURELIA Fine Jewellery'}
      >
        AURELIA
      </button>

      <div className="top-actions">
        <button
          type="button"
          className={`icon-btn ${lighting === 'day' ? 'is-active' : ''}`}
          onClick={() => onSetLighting('day')}
          aria-label="Day lighting"
          title="Day lighting — Travertine Studio"
        >
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round">
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2.5v2.2M12 19.3v2.2M4.9 4.9l1.6 1.6M17.5 17.5l1.6 1.6M2.5 12h2.2M19.3 12h2.2M4.9 19.1l1.6-1.6M17.5 6.5l1.6-1.6" />
          </svg>
        </button>

        <button
          type="button"
          className={`icon-btn ${lighting === 'night' ? 'is-active' : ''}`}
          onClick={() => onSetLighting('night')}
          aria-label="Night lighting"
          title="Night lighting — Candlelit Lounge"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M20.2 14.5A8.2 8.2 0 0 1 9.5 3.8a8.5 8.5 0 1 0 10.7 10.7Z" />
          </svg>
        </button>

        <button
          type="button"
          className={`icon-btn ${inspectorActive || inspectorPinned ? 'is-active' : ''}`}
          onClick={onToggleInspector}
          aria-label="Toggle 3D layer maps"
          title="3D Layer Maps Inspector (or hold Spacebar)"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3 3 8l9 5 9-5-9-5Z" />
            <path d="m3 12.5 9 5 9-5" />
            <path d="m3 17 9 5 9-5" />
          </svg>
        </button>

        <button
          type="button"
          className="icon-btn bag-btn"
          onClick={onOpenBag}
          aria-label="Shopping bag"
          title="Shopping bag"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M6 8h12l-1 12H7L6 8Z" />
            <path d="M9 8V6a3 3 0 0 1 6 0v2" />
          </svg>
          {bagCount > 0 && <span className="bag-count">{bagCount}</span>}
        </button>
      </div>
    </header>
  );
}
