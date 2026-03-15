import { parse } from 'csv-parse/sync'

export function registerCsvHandlers(ipcMain) {
  ipcMain.handle('csv:parse', (_, csvText, defaultVolume = 25) => {
    return parsePlateMap(csvText, defaultVolume)
  })
}

function parsePlateMap(text, defaultVolume) {
  const rows = parse(text, { skip_empty_lines: true, trim: true, relax_column_count: true })
  if (rows.length < 2) throw new Error('CSV appears to be empty.')

  const header = rows[0].map(h => h.toLowerCase().trim())
  const wellIdx = header.indexOf('well')
  if (wellIdx === -1) throw new Error('No "well" column found. Add a column named "well".')

  const volIdx    = header.indexOf('volume_ul')
  const sampleIdx = header.indexOf('sample_id')

  const EMPTY_VALUES = new Set(['empty', 'n/a', 'none', '', 'null', '-'])

  const wells = []
  let skippedCount = 0

  for (const row of rows.slice(1)) {
    const rawWell = row[wellIdx]?.trim()
    if (!rawWell) continue

    const wellNorm = normalizeWellId(rawWell)
    if (!wellNorm) {
      skippedCount++
      continue
    }

    const sampleId = sampleIdx >= 0 ? (row[sampleIdx]?.trim() || null) : null
    if (sampleId && EMPTY_VALUES.has(sampleId.toLowerCase())) continue

    let volume = defaultVolume
    if (volIdx >= 0 && row[volIdx]?.trim()) {
      const parsed = parseFloat(row[volIdx])
      if (!isNaN(parsed) && parsed > 0) volume = parsed
    }

    wells.push({
      well:      wellNorm,
      row:       wellNorm[0],
      col:       parseInt(wellNorm.slice(1)),
      sample_id: sampleId,
      volume_ul: volume,
      hasExplicitVolume: volIdx >= 0 && !isNaN(parseFloat(row[volIdx])),
    })
  }

  if (wells.length === 0) throw new Error('No valid wells found in the CSV.')

  const extraCols = header.filter(h => !['well', 'volume_ul', 'sample_id'].includes(h))

  // Preserve raw CSV data: headers + all data rows exactly as they appear
  const rawHeaders = rows[0].map(h => h.trim())
  const rawRows = rows.slice(1).map(row => row.map(cell => cell?.trim() ?? ''))

  return {
    wells,
    totalWells: wells.length,
    hasExplicitVolumes: volIdx >= 0,
    hasSampleIds: sampleIdx >= 0,
    extraColumns: extraCols,
    defaultVolume,
    skippedCount,
    rawHeaders,
    rawRows,
  }
}

function normalizeWellId(raw) {
  const m = raw.toUpperCase().match(/^([A-H])0?(\d{1,2})$/)
  if (!m) return null
  const col = parseInt(m[2])
  if (col < 1 || col > 12) return null
  return `${m[1]}${col}`
}
