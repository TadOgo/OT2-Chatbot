import React, { useState, useRef } from 'react'

export default function PlateMapDropZone({ plateMap, plateMapError, globalVolume, onFileLoaded, onClear }) {
  const [dragOver, setDragOver] = useState(false)
  const inputRef = useRef(null)

  const handleFile = async (file) => {
    if (!file?.name.endsWith('.csv')) {
      onFileLoaded(null, 'Only .csv files are supported.')
      return
    }
    if (file.size > 500_000) {
      onFileLoaded(null, 'File is too large. Expected a 96-well plate map.')
      return
    }
    const text = await file.text()
    try {
      const result = await window.electronAPI.parseCsv(text, globalVolume)
      onFileLoaded({ ...result, filename: file.name }, null, text)
    } catch (err) {
      onFileLoaded(null, err.message)
    }
  }

  const handleDrop = (e) => {
    e.preventDefault()
    setDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }

  const handleDragOver = (e) => {
    // Only accept file drops, not labware drags
    if (e.dataTransfer.types.includes('Files')) {
      e.preventDefault()
      setDragOver(true)
    }
  }

  const handleClick = () => inputRef.current?.click()

  const handleInputChange = (e) => {
    const file = e.target.files[0]
    if (file) handleFile(file)
    e.target.value = ''
  }

  if (plateMapError) {
    return (
      <div className="dropzone error" onClick={handleClick}>
        <input ref={inputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleInputChange} />
        <div style={{ fontWeight: 600 }}>{plateMapError}</div>
        <div>
          Check your CSV format
          <span className="dropzone-clear" onClick={(e) => { e.stopPropagation(); onClear() }}>&times;</span>
        </div>
      </div>
    )
  }

  if (plateMap) {
    return (
      <div className="dropzone loaded" onClick={handleClick}>
        <input ref={inputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleInputChange} />
        <div style={{ fontWeight: 600 }}>{plateMap.filename}</div>
        <div>
          {plateMap.totalWells} wells &middot; {globalVolume}&micro;L default
          <span className="dropzone-clear" onClick={(e) => { e.stopPropagation(); onClear() }}>&times;</span>
        </div>
        {plateMap.skippedCount > 0 && (
          <div style={{ fontSize: 10, color: 'var(--amber)', marginTop: 2 }}>
            {plateMap.skippedCount} rows skipped (well IDs outside A1-H12)
          </div>
        )}
      </div>
    )
  }

  return (
    <div
      className={`dropzone ${dragOver ? 'drag-over' : ''}`}
      onClick={handleClick}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={() => setDragOver(false)}
    >
      <input ref={inputRef} type="file" accept=".csv" style={{ display: 'none' }} onChange={handleInputChange} />
      <div>{dragOver ? 'Drop to load' : 'Drop plate map CSV here'}</div>
      {!dragOver && <div>or click to browse</div>}
    </div>
  )
}
