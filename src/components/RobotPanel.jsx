import React, { useState } from 'react'

export default function RobotPanel({ robotIp, simulationMode }) {
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(false)

  const checkHealth = async () => {
    setLoading(true)
    try {
      const data = await window.electronAPI.robotHealth(robotIp)
      setStatus({ ok: true, name: data.name || 'OT-2', fw: data.fw_version })
    } catch (e) {
      setStatus({ ok: false, error: e.message })
    }
    setLoading(false)
  }

  const handleHome = async () => {
    try {
      await window.electronAPI.robotHome(robotIp)
      setStatus(prev => ({ ...prev, message: 'Homed successfully' }))
    } catch (e) {
      setStatus(prev => ({ ...prev, error: e.message }))
    }
  }

  const toggleLights = async (on) => {
    try {
      await window.electronAPI.robotLights(robotIp, on)
    } catch (e) {
      setStatus(prev => ({ ...prev, error: e.message }))
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {simulationMode && (
        <div style={{
          padding: '6px 10px', borderRadius: 'var(--radius)', fontSize: 11,
          background: 'var(--amber-dim)', border: '1px solid var(--amber)', color: 'var(--amber)',
        }}>
          Simulation mode active — robot commands are mocked
        </div>
      )}
      <div style={{ display: 'flex', gap: 6 }}>
        <button className="btn-primary" onClick={checkHealth} disabled={loading} style={{ fontSize: 12, padding: '5px 10px' }}>
          {loading ? 'Checking...' : 'Check Connection'}
        </button>
      </div>

      {status && (
        <div style={{ fontSize: 12 }}>
          {status.ok ? (
            <div style={{ color: 'var(--green)' }}>
              Connected: {status.name} (FW {status.fw})
              {status.message && <div style={{ color: 'var(--text-secondary)', marginTop: 4 }}>{status.message}</div>}
            </div>
          ) : (
            <div style={{ color: 'var(--red)' }}>{status.error}</div>
          )}
        </div>
      )}

      {status?.ok && (
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn-secondary" onClick={handleHome} style={{ fontSize: 11, padding: '4px 8px' }}>
            Home
          </button>
          <button className="btn-secondary" onClick={() => toggleLights(true)} style={{ fontSize: 11, padding: '4px 8px' }}>
            Lights On
          </button>
          <button className="btn-secondary" onClick={() => toggleLights(false)} style={{ fontSize: 11, padding: '4px 8px' }}>
            Lights Off
          </button>
        </div>
      )}
    </div>
  )
}
