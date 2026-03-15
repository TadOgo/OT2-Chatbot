import React from 'react'

export default function WellTooltip({ well, position }) {
  if (!well || !position) return null

  return (
    <div
      className="well-tooltip"
      style={{
        left: position.x,
        top: position.y - 70,
      }}
    >
      <div className="well-id">{well.well}</div>
      <div className="tooltip-row">
        <span className="tooltip-label">Volume:</span>
        <span>{well.volume_ul} &micro;L</span>
      </div>
      {well.sample_id && (
        <div className="tooltip-row">
          <span className="tooltip-label">Sample:</span>
          <span>{well.sample_id}</span>
        </div>
      )}
    </div>
  )
}
