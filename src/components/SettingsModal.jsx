import React, { useState } from 'react'

export default function SettingsModal({ config, onSave, onClose }) {
  const [apiKey, setApiKey] = useState(config.anthropicApiKey || '')
  const [robotIp, setRobotIp] = useState(config.robotIp || '192.168.68.101')
  const [simulationMode, setSimulationMode] = useState(config.simulationMode ?? true)
  const [showKey, setShowKey] = useState(false)

  const handleSave = () => {
    onSave({ anthropicApiKey: apiKey, robotIp, simulationMode })
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()}>
        <h2>Settings</h2>

        <label>Anthropic API Key</label>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={e => setApiKey(e.target.value)}
            placeholder="sk-ant-..."
            style={{ flex: 1 }}
          />
          <button className="btn-secondary" onClick={() => setShowKey(!showKey)}>
            {showKey ? 'Hide' : 'Show'}
          </button>
        </div>
        <div className="modal-hint">
          Get a key at{' '}
          <a href="https://console.anthropic.com" style={{ color: 'var(--accent)' }}>
            console.anthropic.com
          </a>
        </div>

        <label>Robot IP Address</label>
        <input
          type="text"
          value={robotIp}
          onChange={e => setRobotIp(e.target.value)}
          placeholder="192.168.68.101"
        />
        <div className="modal-hint">Find this in the Opentrons desktop app</div>

        <label style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
          <input
            type="checkbox"
            checked={simulationMode}
            onChange={e => setSimulationMode(e.target.checked)}
            style={{ width: 'auto', accentColor: 'var(--amber)' }}
          />
          <span>Simulation Mode</span>
        </label>
        <div className="modal-hint" style={{ marginLeft: 26 }}>
          {simulationMode
            ? 'Robot commands are simulated \u2014 no real robot needed. Safe for testing.'
            : 'LIVE MODE \u2014 commands will be sent to the real robot!'}
        </div>

        <div className="modal-actions">
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={handleSave}>Save</button>
        </div>
      </div>
    </div>
  )
}
