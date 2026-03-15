import React, { useState } from 'react'

export default function RunSettingsModal({ onConfirm, onSkip, onCancel }) {
  const [filteredTips, setFilteredTips] = useState(false)
  const [leadingAirGap, setLeadingAirGap] = useState(false)
  const [leadingAirGapVol, setLeadingAirGapVol] = useState(10)
  const [trailingAirGap, setTrailingAirGap] = useState(false)
  const [trailingAirGapVol, setTrailingAirGapVol] = useState(10)
  const [aspirateHeight, setAspirateHeight] = useState(1)
  const [dispenseHeight, setDispenseHeight] = useState(1)

  const overhead = (filteredTips ? 100 : 0)
    + (leadingAirGap ? leadingAirGapVol : 0)
    + (trailingAirGap ? trailingAirGapVol : 0)

  const handleConfirm = () => {
    onConfirm({
      filteredTips,
      leadingAirGap: leadingAirGap ? leadingAirGapVol : 0,
      trailingAirGap: trailingAirGap ? trailingAirGapVol : 0,
      aspirateHeight,
      dispenseHeight,
    })
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="modal" style={{ maxWidth: 560, minWidth: 480, maxHeight: '85vh', overflowY: 'auto' }} onClick={e => e.stopPropagation()}>
        <h2>Run Settings</h2>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: '0 0 16px 0' }}>
          Configure pipetting parameters before generating the protocol. These will be built directly into the code.
        </p>

        <div className="run-settings-grid" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {/* Filtered tips */}
          <div className="setting-row">
            <label className="setting-checkbox">
              <input
                type="checkbox"
                checked={filteredTips}
                onChange={e => setFilteredTips(e.target.checked)}
              />
              <span>Filtered tips?</span>
            </label>
            {filteredTips && (
              <span className="setting-hint">Tip volume reduced by 100 uL</span>
            )}
          </div>

          {/* Leading air gap */}
          <div className="setting-row">
            <label className="setting-checkbox">
              <input
                type="checkbox"
                checked={leadingAirGap}
                onChange={e => setLeadingAirGap(e.target.checked)}
              />
              <span>Leading air gap?</span>
            </label>
            {leadingAirGap && (
              <div className="setting-inline-input">
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={leadingAirGapVol}
                  onChange={e => setLeadingAirGapVol(Number(e.target.value))}
                />
                <span className="setting-unit">uL</span>
              </div>
            )}
          </div>

          {/* Trailing air gap */}
          <div className="setting-row">
            <label className="setting-checkbox">
              <input
                type="checkbox"
                checked={trailingAirGap}
                onChange={e => setTrailingAirGap(e.target.checked)}
              />
              <span>Trailing air gap?</span>
            </label>
            {trailingAirGap && (
              <div className="setting-inline-input">
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={trailingAirGapVol}
                  onChange={e => setTrailingAirGapVol(Number(e.target.value))}
                />
                <span className="setting-unit">uL</span>
              </div>
            )}
          </div>

          {/* Aspirate height */}
          <div className="setting-row">
            <label className="setting-label">Aspirate height from bottom</label>
            <div className="setting-inline-input">
              <input
                type="number"
                min={0.5}
                max={50}
                step={0.5}
                value={aspirateHeight}
                onChange={e => setAspirateHeight(Number(e.target.value))}
              />
              <span className="setting-unit">mm</span>
            </div>
          </div>

          {/* Dispense height */}
          <div className="setting-row">
            <label className="setting-label">Dispense height from bottom</label>
            <div className="setting-inline-input">
              <input
                type="number"
                min={0.5}
                max={50}
                step={0.5}
                value={dispenseHeight}
                onChange={e => setDispenseHeight(Number(e.target.value))}
              />
              <span className="setting-unit">mm</span>
            </div>
          </div>
        </div>

        {/* Volume overhead warning */}
        {overhead > 0 && (
          <div className="setting-overhead">
            Volume overhead per aspirate: <strong>{overhead} uL</strong>
            <span style={{ color: 'var(--text-muted)', marginLeft: 6 }}>
              ({filteredTips ? 'filter 100' : ''}{filteredTips && (leadingAirGap || trailingAirGap) ? ' + ' : ''}
              {leadingAirGap ? `lead ${leadingAirGapVol}` : ''}{leadingAirGap && trailingAirGap ? ' + ' : ''}
              {trailingAirGap ? `trail ${trailingAirGapVol}` : ''})
            </span>
            <br />
            <span style={{ fontSize: 11 }}>
              e.g. 300 uL tip → {300 - overhead} uL effective capacity
            </span>
          </div>
        )}

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onSkip} style={{ marginRight: 'auto' }}>
            Skip (use defaults)
          </button>
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn-primary" onClick={handleConfirm}>
            Apply & Generate
          </button>
        </div>
      </div>
    </div>
  )
}
