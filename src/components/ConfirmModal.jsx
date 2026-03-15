import React, { useState, useEffect } from 'react'

export default function ConfirmModal({ protocol, onConfirm, onCancel, onDownload, simulationMode }) {
  const [validating, setValidating] = useState(false)
  const [validationResult, setValidationResult] = useState(null)
  const [pseudocode, setPseudocode] = useState(null)
  const [pseudocodeLoading, setPseudocodeLoading] = useState(true)
  const [pseudocodeError, setPseudocodeError] = useState(null)
  const [activePane, setActivePane] = useState('both') // 'code', 'steps', 'both'

  // Generate pseudocode on mount
  useEffect(() => {
    let cancelled = false
    setPseudocodeLoading(true)
    setPseudocodeError(null)

    window.electronAPI.generatePseudocode(protocol)
      .then(result => {
        if (!cancelled) {
          setPseudocode(result)
          setPseudocodeLoading(false)
        }
      })
      .catch(err => {
        if (!cancelled) {
          setPseudocodeError(err.message)
          setPseudocodeLoading(false)
        }
      })

    return () => { cancelled = true }
  }, [protocol])

  const handleValidate = async () => {
    setValidating(true)
    setValidationResult(null)
    try {
      const result = await window.electronAPI.validateProtocol(protocol)
      setValidationResult(result)
    } catch (err) {
      setValidationResult({ valid: false, output: err.message })
    }
    setValidating(false)
  }

  return (
    <div className="modal-overlay" onClick={onCancel}>
      <div className="review-modal" onClick={e => e.stopPropagation()}>
        <div className="review-header">
          <h2>Review Protocol</h2>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', margin: 0 }}>
            Verify the steps match your experiment before running.
            {simulationMode && (
              <span style={{ color: 'var(--amber)', fontWeight: 600 }}> (Simulation Mode)</span>
            )}
          </p>
          {/* View toggle */}
          <div className="review-view-toggle">
            <button
              className={activePane === 'steps' ? 'active' : ''}
              onClick={() => setActivePane('steps')}
            >
              Steps Only
            </button>
            <button
              className={activePane === 'both' ? 'active' : ''}
              onClick={() => setActivePane('both')}
            >
              Side by Side
            </button>
            <button
              className={activePane === 'code' ? 'active' : ''}
              onClick={() => setActivePane('code')}
            >
              Code Only
            </button>
          </div>
        </div>

        {/* Dual pane area */}
        <div className={`review-panes ${activePane}`}>
          {/* Pseudocode / Steps pane */}
          {activePane !== 'code' && (
            <div className="review-pane steps-pane">
              <div className="pane-label">What the robot will do</div>
              <div className="pane-content steps-content">
                {pseudocodeLoading && (
                  <div className="pseudocode-loading">
                    <div className="loading-dots">
                      <span></span><span></span><span></span>
                    </div>
                    <div style={{ marginTop: 8, color: 'var(--text-muted)', fontSize: 12 }}>
                      Generating plain-English steps...
                    </div>
                  </div>
                )}
                {pseudocodeError && (
                  <div style={{ color: 'var(--red)', fontSize: 12, padding: 12 }}>
                    Could not generate steps: {pseudocodeError}
                  </div>
                )}
                {pseudocode && (
                  <div className="pseudocode-text">{pseudocode}</div>
                )}
              </div>
            </div>
          )}

          {/* Python code pane */}
          {activePane !== 'steps' && (
            <div className="review-pane code-pane">
              <div className="pane-label">Python Protocol</div>
              <div className="pane-content">
                <pre className="code-preview">{protocol}</pre>
              </div>
            </div>
          )}
        </div>

        {/* Validation result */}
        {validationResult && (
          <div style={{
            padding: '8px 12px',
            borderRadius: 'var(--radius)',
            fontSize: 12,
            margin: '0 0 8px 0',
            background: validationResult.valid ? 'var(--green-dim)' : 'var(--red-dim)',
            border: `1px solid ${validationResult.valid ? 'var(--green)' : 'var(--red)'}`,
            color: validationResult.valid ? 'var(--green)' : 'var(--red)',
          }}>
            <div style={{ fontWeight: 600, marginBottom: 4 }}>
              {validationResult.valid ? 'Protocol is valid' : 'Validation errors found'}
            </div>
            <pre style={{
              whiteSpace: 'pre-wrap',
              fontSize: 11,
              maxHeight: 120,
              overflowY: 'auto',
              color: 'var(--text-secondary)',
              margin: 0,
              background: 'transparent',
            }}>
              {validationResult.output}
            </pre>
          </div>
        )}

        <div className="modal-actions">
          <button
            className="btn-secondary"
            onClick={handleValidate}
            disabled={validating}
            style={{ marginRight: 'auto' }}
          >
            {validating ? 'Validating...' : 'Validate'}
          </button>
          <button className="btn-secondary" onClick={onDownload}>
            Download .py
          </button>
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button className="btn-primary" onClick={() => onConfirm()}>
            {simulationMode ? 'Simulate Run' : 'Upload & Run'}
          </button>
        </div>
      </div>
    </div>
  )
}
