import React, { useState } from 'react'
import WellTooltip from './WellTooltip.jsx'
import { ROWS, COLS } from '../constants.js'

export default function PlateMapViewer({ wells, wellOverrides, onWellOverride }) {
  const [hovered, setHovered] = useState(null)
  const [tooltipPos, setTooltipPos] = useState(null)
  const [editingWell, setEditingWell] = useState(null)
  const [editValue, setEditValue] = useState('')

  // Build a lookup: "A1" -> well data
  const wellMap = {}
  for (const w of wells) {
    wellMap[w.well] = w
  }

  const getOpacity = (vol) => {
    if (vol >= 100) return 1
    if (vol <= 10) return 0.4
    return 0.4 + (vol - 10) * (0.6 / 90)
  }

  const handleMouseEnter = (wellId, e) => {
    const rect = e.target.getBoundingClientRect()
    const parentRect = e.target.closest('.plate-grid').getBoundingClientRect()
    setHovered(wellMap[wellId] || null)
    setTooltipPos({
      x: rect.left - parentRect.left + rect.width / 2 - 40,
      y: rect.top - parentRect.top,
    })
  }

  const handleClick = (wellId) => {
    if (wellMap[wellId]) {
      setEditingWell(wellId)
      setEditValue(wellMap[wellId].volume_ul)
    }
  }

  const handleEditSubmit = () => {
    if (editingWell) {
      const val = parseFloat(editValue)
      if (!isNaN(val) && val > 0) {
        onWellOverride(editingWell, val)
      }
      setEditingWell(null)
    }
  }

  return (
    <div style={{ position: 'relative' }}>
      <div className="plate-grid">
        {/* Column headers */}
        <div className="plate-header" />
        {COLS.map(c => (
          <div key={c} className="plate-header">{c}</div>
        ))}

        {/* Rows */}
        {ROWS.map(row => (
          <React.Fragment key={row}>
            <div className="plate-row-label">{row}</div>
            {COLS.map(col => {
              const wellId = `${row}${col}`
              const wellData = wellMap[wellId]
              const isOverridden = wellId in (wellOverrides || {})

              let className = 'well'
              let style = {}

              if (wellData) {
                className += isOverridden ? ' overridden' : ' occupied'
                style.opacity = getOpacity(wellData.volume_ul)
              } else {
                className += ' empty'
              }

              return (
                <div
                  key={wellId}
                  className={className}
                  style={style}
                  onMouseEnter={(e) => handleMouseEnter(wellId, e)}
                  onMouseLeave={() => { setHovered(null); setTooltipPos(null) }}
                  onClick={() => handleClick(wellId)}
                />
              )
            })}
          </React.Fragment>
        ))}
      </div>

      <WellTooltip well={hovered} position={tooltipPos} />

      {/* Inline edit popover */}
      {editingWell && (
        <div className="modal-overlay" onClick={() => setEditingWell(null)} style={{ background: 'rgba(0,0,0,0.3)' }}>
          <div className="modal" onClick={e => e.stopPropagation()} style={{ minWidth: 200, padding: 16 }}>
            <div style={{ fontWeight: 600, marginBottom: 8 }}>{editingWell} Volume</div>
            <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
              <input
                type="number"
                min={0.1}
                step={0.5}
                value={editValue}
                onChange={e => setEditValue(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleEditSubmit()}
                autoFocus
                style={{ width: 80 }}
              />
              <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>&micro;L</span>
              <button className="btn-primary" onClick={handleEditSubmit} style={{ fontSize: 11, padding: '4px 10px' }}>
                Set
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
