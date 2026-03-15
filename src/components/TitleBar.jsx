import React from 'react'

export default function TitleBar({ onOpenSettings, onReset, simulationMode, onToggleSimulation }) {
  return (
    <div className="title-bar">
      <div className="sim-toggle-wrapper" title={simulationMode ? 'Switch to Live mode' : 'Switch to Simulation mode'}>
        <span className={`sim-toggle-label ${!simulationMode ? 'active' : ''}`}>LIVE</span>
        <button
          className={`sim-toggle ${simulationMode ? 'sim' : 'live'}`}
          onClick={onToggleSimulation}
          role="switch"
          aria-checked={simulationMode}
        >
          <span className="sim-toggle-knob" />
        </button>
        <span className={`sim-toggle-label ${simulationMode ? 'active' : ''}`}>SIM</span>
      </div>
      <span className="title-bar-text">Opentrons Builder</span>
      <div className="title-bar-actions">
        <button className="title-bar-btn" onClick={onReset} title="Reset deck & chat">
          &#8635;
        </button>
        <button className="title-bar-btn" onClick={onOpenSettings} title="Settings">
          &#9881;
        </button>
      </div>
    </div>
  )
}
