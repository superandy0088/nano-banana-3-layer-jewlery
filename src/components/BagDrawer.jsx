import React, { useState } from 'react';
import { formatPrice } from '../data/pieces.js';

export function BagDrawer({ open, items, onClose, onRemove, onClear, lighting }) {
  const [checkedOut, setCheckedOut] = useState(false);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);

  const handleCheckout = () => {
    setCheckedOut(true);
    setTimeout(() => {
      onClear();
      setCheckedOut(false);
      onClose();
    }, 1800);
  };

  return (
    <div className="bag-backdrop" onClick={onClose}>
      <div
        className={`bag-drawer ${lighting === 'night' ? 'is-night' : 'is-day'}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bag-header">
          <h2>Selection</h2>
          <button type="button" className="bag-close" onClick={onClose} aria-label="Close bag">
            ×
          </button>
        </div>

        <div className="bag-body">
          {items.length === 0 ? (
            <p className="bag-empty">
              Your selection is currently empty. Click any piece on the hand to inspect it in 4K macro and add it to your selection.
            </p>
          ) : (
            <ul className="bag-list">
              {items.map((item) => (
                <li key={item.id} className="bag-item">
                  <div className="bag-item-thumb">
                    <img src={item.thumb} alt={item.title} />
                  </div>
                  <div className="bag-item-info">
                    <div className="bag-item-title">{item.title}</div>
                    <div className="bag-item-meta">{item.metal}</div>
                    <div className="bag-item-price">
                      {formatPrice(item.price)}
                      {item.qty > 1 ? ` × ${item.qty}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    className="bag-remove"
                    onClick={() => onRemove(item.id)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="bag-footer">
            <div className="bag-subtotal">
              <span>ESTIMATED TOTAL</span>
              <strong>{formatPrice(subtotal)}</strong>
            </div>
            <button
              type="button"
              className="purchase-btn bag-checkout-btn"
              onClick={handleCheckout}
            >
              {checkedOut ? 'ATELIER RESERVATION CONFIRMED' : 'RESERVE SELECTION'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
