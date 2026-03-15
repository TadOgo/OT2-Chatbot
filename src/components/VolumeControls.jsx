import React, { useState } from 'react'

export default function VolumeControls({ globalVolume, onApplyAll }) {
  const [inputValue, setInputValue] = useState(globalVolume)

  const handleApply = () => {
    const val = parseFloat(inputValue)
    if (!isNaN(val) && val > 0) {
      onApplyAll(val)
    }
  }

  return (
    <div className="volume-controls">
      <span style={{ color: 'var(--text-secondary)' }}>Default:</span>
      <input
        type="number"
        min={0.1}
        max={1000}
        step={0.5}
        value={inputValue}
        onChange={e => setInputValue(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && handleApply()}
      />
      <span className="unit">&micro;L</span>
      <button
        className="btn-secondary"
        onClick={handleApply}
        style={{ fontSize: 11, padding: '3px 8px' }}
      >
        Apply to all
      </button>
    </div>
  )
}
