import React from 'react'

export default function PlateMapTable({ wells, wellOverrides, onWellOverride, hasSampleIds }) {
  return (
    <div className="plate-table-wrap">
      <table className="plate-table">
        <thead>
          <tr>
            <th>Well</th>
            {hasSampleIds && <th>Sample ID</th>}
            <th>Volume (&micro;L)</th>
          </tr>
        </thead>
        <tbody>
          {wells.map(w => {
            const isOverridden = w.well in (wellOverrides || {})
            return (
              <tr key={w.well}>
                <td>{w.well}</td>
                {hasSampleIds && <td style={{ color: 'var(--text-secondary)' }}>{w.sample_id || '\u2014'}</td>}
                <td>
                  <input
                    type="number"
                    className={isOverridden ? 'overridden' : ''}
                    value={w.volume_ul}
                    min={0.1}
                    step={0.5}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value)
                      if (!isNaN(val) && val > 0) {
                        onWellOverride(w.well, val)
                      }
                    }}
                  />
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
