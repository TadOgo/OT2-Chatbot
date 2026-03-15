import React from 'react'
import { LABWARE_OPTIONS } from '../constants.js'

export default function SlotCell({ slotId, labware, slotName, onDrop, onClear, selectedLabware }) {
  const labwareInfo = labware ? LABWARE_OPTIONS.find(l => l.id === labware) : null
  const canDrop = selectedLabware && !labware

  const handleClick = () => {
    if (selectedLabware) {
      onDrop(selectedLabware)
    }
  }

  return (
    <div
      className={`slot-cell ${labware ? 'occupied' : ''} ${canDrop ? 'drop-ready' : ''}`}
      style={{ flex: 1 }}
      onClick={handleClick}
      title={labwareInfo ? `${labwareInfo.name}${slotName ? ` — "${slotName}"` : ''}` : selectedLabware ? 'Click to place labware' : `Slot ${slotId} — empty`}
    >
      <span className="slot-number">{slotId}</span>
      {labware && (
        <>
          {slotName
            ? <span className="slot-labware slot-custom-name">{slotName}</span>
            : <span className="slot-labware">{labwareInfo?.short || labware}</span>
          }
          <span className="slot-clear" onClick={(e) => { e.stopPropagation(); onClear() }}>
            &times;
          </span>
        </>
      )}
    </div>
  )
}
