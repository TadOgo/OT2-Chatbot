import React from 'react'
import SlotCell from './SlotCell.jsx'

export default function DeckVisual({ slots, slotNames, onDropLabware, onClearSlot, selectedLabware }) {
  // OT-2 deck layout: slots 10,11 on top row, then 7,8,9 / 4,5,6 / 1,2,3
  const layout = [
    ['10', '11', null],
    ['7',  '8',  '9'],
    ['4',  '5',  '6'],
    ['1',  '2',  '3'],
  ]

  return (
    <div>
      {layout.map((row, ri) => (
        <div key={ri} style={{ display: 'flex', gap: 4, marginBottom: 4, padding: '0 8px' }}>
          {row.map((slotId, ci) => {
            if (!slotId) return <div key={ci} style={{ flex: 1 }} />
            return (
              <SlotCell
                key={slotId}
                slotId={slotId}
                labware={slots[slotId] || null}
                slotName={slotNames?.[slotId] || null}
                onDrop={(labwareId) => onDropLabware(slotId, labwareId)}
                onClear={() => onClearSlot(slotId)}
                selectedLabware={selectedLabware}
              />
            )
          })}
        </div>
      ))}
    </div>
  )
}
