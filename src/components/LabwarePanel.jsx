import React from 'react'
import { LABWARE_OPTIONS } from '../constants.js'

export default function LabwarePanel({ selectedLabware, onSelect }) {
  return (
    <div className="labware-list">
      {LABWARE_OPTIONS.map(lw => (
        <div
          key={lw.id}
          className={`labware-item ${selectedLabware === lw.id ? 'selected' : ''}`}
          onClick={() => onSelect(selectedLabware === lw.id ? null : lw.id)}
        >
          {lw.name}
        </div>
      ))}
    </div>
  )
}
