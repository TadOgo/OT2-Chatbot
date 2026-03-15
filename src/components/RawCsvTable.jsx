import React from 'react'

export default function RawCsvTable({ rawHeaders, rawRows }) {
  if (!rawHeaders || !rawRows) return null

  return (
    <div className="plate-table-wrap">
      <table className="plate-table raw-csv-table">
        <thead>
          <tr>
            <th style={{ color: 'var(--text-muted)', fontSize: 10, width: 32 }}>#</th>
            {rawHeaders.map((h, i) => (
              <th key={i}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rawRows.map((row, ri) => (
            <tr key={ri}>
              <td style={{ color: 'var(--text-muted)', fontSize: 10 }}>{ri + 1}</td>
              {rawHeaders.map((_, ci) => (
                <td key={ci}>{row[ci] ?? ''}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
