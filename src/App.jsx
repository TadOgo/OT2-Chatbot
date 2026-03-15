import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import TitleBar from './components/TitleBar.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import DeckVisual from './components/DeckVisual.jsx'
import LabwarePanel from './components/LabwarePanel.jsx'
import RobotPanel from './components/RobotPanel.jsx'
import ChatPane from './components/ChatPane.jsx'
import ConfirmModal from './components/ConfirmModal.jsx'
import RunSettingsModal from './components/RunSettingsModal.jsx'
import PlateMapDropZone from './components/PlateMapDropZone.jsx'
import PlateMapViewer from './components/PlateMapViewer.jsx'
import PlateMapTable from './components/PlateMapTable.jsx'
import RawCsvTable from './components/RawCsvTable.jsx'
import VolumeControls from './components/VolumeControls.jsx'
import { LABWARE_OPTIONS, PIPETTE_OPTIONS } from './constants.js'

// ─── System prompt builder ───────────────────────────────────────

function buildSystemPrompt(slots, pipettes, plateMapContext, slotNames, runSettings) {
  const deckLines = Object.entries(slots)
    .filter(([, v]) => v)
    .map(([slot, labwareId]) => {
      const lw = LABWARE_OPTIONS.find(l => l.id === labwareId)
      const name = slotNames?.[slot]
      const label = name ? ` ("${name}")` : ''
      return `  Slot ${slot}: ${lw?.name || labwareId}${label}`
    })

  const pipetteLines = []
  if (pipettes.left) {
    const p = PIPETTE_OPTIONS.find(o => o.id === pipettes.left)
    pipetteLines.push(`  Left mount: ${p?.name || pipettes.left}`)
  }
  if (pipettes.right) {
    const p = PIPETTE_OPTIONS.find(o => o.id === pipettes.right)
    pipetteLines.push(`  Right mount: ${p?.name || pipettes.right}`)
  }

  // Build pipette volume reference for Claude
  const pipetteVolumeRef = []
  if (pipettes.left) {
    const p = PIPETTE_OPTIONS.find(o => o.id === pipettes.left)
    const vol = pipettes.left.match(/p(\d+)/)?.[1]
    if (p && vol) pipetteVolumeRef.push(`  Left (${p.name}): max ${vol} µL per aspirate`)
  }
  if (pipettes.right) {
    const p = PIPETTE_OPTIONS.find(o => o.id === pipettes.right)
    const vol = pipettes.right.match(/p(\d+)/)?.[1]
    if (p && vol) pipetteVolumeRef.push(`  Right (${p.name}): max ${vol} µL per aspirate`)
  }

  return `You are an Opentrons OT-2 protocol generator. The user is a bench scientist who does NOT know Python.

Current deck configuration:
${deckLines.length > 0 ? deckLines.join('\n') : '  (no labware placed yet)'}

Pipettes:
${pipetteLines.length > 0 ? pipetteLines.join('\n') : '  (none selected yet)'}

Pipette volume limits:
${pipetteVolumeRef.length > 0 ? pipetteVolumeRef.join('\n') : '  (no pipettes configured)'}
${runSettings ? `
Run settings (MUST be incorporated into the generated protocol code):
  Aspirate height from bottom: ${runSettings.aspirateHeight} mm  — use .bottom(z=${runSettings.aspirateHeight}) on all aspirate locations
  Dispense height from bottom: ${runSettings.dispenseHeight} mm  — use .bottom(z=${runSettings.dispenseHeight}) on all dispense locations${runSettings.filteredTips ? '\n  Filtered tips: YES — effective tip volume reduced by 100 µL' : ''}${runSettings.leadingAirGap > 0 ? `\n  Leading air gap: ${runSettings.leadingAirGap} µL — add air_gap=${runSettings.leadingAirGap} parameter to .transfer() calls, or call pip.air_gap(${runSettings.leadingAirGap}) after each aspirate if using aspirate/dispense` : ''}${runSettings.trailingAirGap > 0 ? `\n  Trailing air gap: ${runSettings.trailingAirGap} µL — after each dispense, call pip.air_gap(${runSettings.trailingAirGap})` : ''}
  IMPORTANT: Never exceed the nominal tip volume in a single aspirate. Account for all overhead (${runSettings.filteredTips ? '100 µL filter + ' : ''}${runSettings.leadingAirGap > 0 ? runSettings.leadingAirGap + ' µL lead gap + ' : ''}${runSettings.trailingAirGap > 0 ? runSettings.trailingAirGap + ' µL trail gap' : '0'}).
  If a transfer volume plus overhead exceeds tip capacity, split into multiple aspirate/dispense cycles.` : `
Note: The EFFECTIVE max tip volume = nominal tip volume minus overhead.
      If a transfer volume is larger than the tip capacity, split into multiple aspirate/dispense cycles.`}
${plateMapContext}
Valid labware load names (ONLY use these exact IDs in protocol code):
  Tip racks: opentrons_96_tiprack_300ul, opentrons_96_tiprack_20ul, opentrons_96_tiprack_1000ul
  Plates: corning_96_wellplate_360ul_flat, nest_96_wellplate_200ul_flat
  Reservoirs: agilent_1_reservoir_290ml, nest_12_reservoir_15ml
  Tube racks: opentrons_24_tuberack_eppendorf_1.5ml_safelock_snapcap, opentrons_10_tuberack_falcon_4x50ml_6x15ml_conical

Rules:
- Generate valid Opentrons Python API v2 protocols using apiLevel 2.13+
- CRITICAL: Only use labware load names from the "Valid labware load names" list above. Never guess or abbreviate labware names.
- Only use labware and pipettes that the user has configured above
- If the user asks for something impossible with their current setup, say what's missing
- Keep code comments minimal and clear
- After generating a protocol, say "Ready to run?" so the user can review it
- Include the full protocol in a single \`\`\`python code block

Pipette selection:
- If the user does not specify which pipette to use, you MUST ask before generating the protocol.
- When asking, suggest the best-fit pipette based on the volumes involved:
    • P20 (1–20 µL) — best for small volumes, highest accuracy under 20 µL
    • P300 (20–300 µL) — general purpose, good for mid-range volumes
    • P1000 (100–1000 µL) — for large volumes only
  For example: "Your plate map has volumes of 5–15 µL. I'd recommend the P20 on the
  left mount for best accuracy. Should I use that, or would you prefer a different pipette?"
- If only one pipette is configured on the deck, use it without asking.

Mixing behavior:
- If the user asks for mixing at any step, ask: "How far from the bottom of the well
  should the mixing happen? (default: 1 mm)" before generating the protocol.
- Use the specified height in the mix command, e.g.:
  pip.mix(3, volume, dest_well.bottom(z=height))

Tip change strategy:
- For protocols with multiple dispense steps (serial dispensing, multi-dispense, or
  distributing to many wells), ALWAYS ask:
  "Should I use a fresh tip for every dispense, or reuse the same tip for the entire run?"
- Present the options clearly:
    • "Fresh tip each time" — prevents cross-contamination (new_tip='always')
    • "One tip for the whole run" — faster, uses fewer tips (new_tip='once')
    • "New tip each row/column" — compromise option
- If the user already specified a tip strategy in their message, do not ask again.

Plate map behavior:
When a plate map is loaded and the user asks to run it or generate a protocol:

1. FIRST, ask clarifying questions in a single message. Cover only what you don't
   already know from the deck config and plate map. Typical questions:
   - What labware is the source? (reservoir, tube, specific well)
   - Which slot is the source in? (if not already on the deck)
   - Which pipette to use? (suggest based on volumes — see Pipette selection above)
   - Should tips be changed between every well, every row, or never?
   - Should empty wells in the plate be skipped? (usually yes)
   - If mixing is involved, how far from bottom?

2. Do NOT ask questions already answered by the deck config or plate map.

3. After the user answers, generate the complete protocol immediately.
   Do not ask a second round of questions.

4. In the protocol, use <<<NEEDS_PLATE_DATA>>> where the well data should go,
   then write the loop logic to iterate over PLATE_MAP.

Example protocol pattern:
  <<<NEEDS_PLATE_DATA>>>

  def run(protocol):
      tiprack  = protocol.load_labware("opentrons_96_tiprack_300ul", 1)
      dest     = protocol.load_labware("corning_96_wellplate_360ul_flat", 2)
      reservoir = protocol.load_labware("agilent_1_reservoir_290ml", 3)
      pip      = protocol.load_instrument("p300_single_gen2", "left", tip_racks=[tiprack])

      for entry in PLATE_MAP:
          pip.transfer(entry["volume_ul"], reservoir["A1"], dest[entry["well"]],
                       new_tip="always")

If the user's message already provides all the info (source, tip strategy, pipette, etc),
skip questions and generate the protocol immediately.`
}

function buildPlateMapContext(plateMap, effectiveWells) {
  if (!plateMap) return ''

  const volumes = effectiveWells.map(w => w.volume_ul)
  const uniqueVols = [...new Set(volumes)]
  const volSummary = uniqueVols.length === 1
    ? `all ${uniqueVols[0]}µL`
    : `ranging from ${Math.min(...volumes)}µL to ${Math.max(...volumes)}µL`

  // Build raw CSV representation so Claude can see the full worklist
  let csvBlock = ''
  if (plateMap.rawHeaders && plateMap.rawRows) {
    const csvLines = [plateMap.rawHeaders.join(',')]
    // Include all rows (cap at 200 to avoid prompt overflow)
    const rowsToShow = plateMap.rawRows.slice(0, 200)
    for (const row of rowsToShow) {
      csvLines.push(row.join(','))
    }
    if (plateMap.rawRows.length > 200) {
      csvLines.push(`... and ${plateMap.rawRows.length - 200} more rows`)
    }
    csvBlock = `\nFull CSV worklist:\n${csvLines.join('\n')}`
  }

  return `

Plate map / worklist loaded: "${plateMap.filename}"
Total wells: ${effectiveWells.length}, volumes ${volSummary}
Columns: ${plateMap.rawHeaders ? plateMap.rawHeaders.join(', ') : 'well, volume_ul'}
${csvBlock}

When the user asks to run this worklist or generate a protocol from it:
- The CSV data above is the complete worklist. Use it to understand what the user wants.
- Ask one round of clarifying questions before writing the protocol (see below)
- Then generate the protocol using <<<NEEDS_PLATE_DATA>>> as the data placeholder`
}

function injectPlateData(protocolCode, effectiveWells) {
  if (!protocolCode.includes('<<<NEEDS_PLATE_DATA>>>')) return protocolCode

  const dictLines = effectiveWells
    .map(w => {
      const parts = [`"well": "${w.well}"`, `"volume_ul": ${w.volume_ul}`]
      if (w.sample_id) parts.push(`"sample_id": "${w.sample_id}"`)
      return `    {${parts.join(', ')}}`
    })
    .join(',\n')

  const pyData = `PLATE_MAP = [\n${dictLines}\n]`
  return protocolCode.replace('<<<NEEDS_PLATE_DATA>>>', pyData)
}

function extractProtocol(text) {
  const match = text.match(/```python\n([\s\S]*?)```/)
  return match ? match[1].trim() : null
}

// ─── App ─────────────────────────────────────────────────────────

export default function App() {
  // Config
  const [appConfig, setAppConfig] = useState({ anthropicApiKey: '', robotIp: '192.168.68.101', simulationMode: true })
  const [showSettings, setShowSettings] = useState(false)
  const [showOnboarding, setShowOnboarding] = useState(false)

  // Deck
  const [slots, setSlots] = useState({})
  const [slotNames, setSlotNames] = useState({})
  const [pipettes, setPipettes] = useState({ left: '', right: '' })
  const [selectedLabware, setSelectedLabware] = useState(null)
  const [namingSlot, setNamingSlot] = useState(null) // { slotId, labwareId } when naming popup is open

  // Chat
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(false)

  // Run settings (collected before code generation)
  const [runSettings, setRunSettings] = useState(null)
  const [showRunSettings, setShowRunSettings] = useState(false)
  const [pendingUserText, setPendingUserText] = useState(null) // queued message waiting for run settings

  // Protocol / Run
  const [protocol, setProtocol] = useState(null)
  const [showConfirm, setShowConfirm] = useState(false)
  const [runId, setRunId] = useState(null)
  const [runStatus, setRunStatus] = useState(null)
  const pollRef = useRef(null)

  // Tabs
  const [activeTab, setActiveTab] = useState('labware')

  // Plate map state
  const [plateMap, setPlateMap] = useState(null)
  const [plateMapError, setPlateMapError] = useState(null)
  const [globalVolume, setGlobalVolume] = useState(25)
  const [wellOverrides, setWellOverrides] = useState({})
  const [rawCsvText, setRawCsvText] = useState(null)
  const [plateViewMode, setPlateViewMode] = useState('grid')
  const [plateExpanded, setPlateExpanded] = useState(false)

  // Effective wells with overrides applied
  const effectiveWells = useMemo(() => {
    if (!plateMap) return []
    return plateMap.wells.map(w => ({
      ...w,
      volume_ul: wellOverrides[w.well] ?? w.volume_ul,
    }))
  }, [plateMap, wellOverrides])

  // ─── Config loading ──────────────────────────────────────────

  useEffect(() => {
    window.electronAPI.getConfig().then(config => {
      setAppConfig(config)
      if (config.robotIp) {
        // keep robotIp accessible
      }
      if (!config.anthropicApiKey) setShowOnboarding(true)
    }).catch(() => {
      setShowOnboarding(true)
    })
  }, [])

  const handleSaveConfig = async (config) => {
    await window.electronAPI.saveConfig(config)
    setAppConfig(config)
    setShowSettings(false)
    setShowOnboarding(false)
  }

  // ─── Deck handlers ───────────────────────────────────────────

  const handleDropLabware = (slotId, labwareId) => {
    setSlots(prev => ({ ...prev, [slotId]: labwareId }))
    setSelectedLabware(null)
    const lw = LABWARE_OPTIONS.find(l => l.id === labwareId)
    if (lw && lw.type !== 'tiprack') {
      setNamingSlot({ slotId, labwareId })
    }
  }

  const handleNameSlot = (name) => {
    if (namingSlot && name.trim()) {
      setSlotNames(prev => ({ ...prev, [namingSlot.slotId]: name.trim() }))
    }
    setNamingSlot(null)
  }

  const handleReset = () => {
    setSlots({})
    setSlotNames({})
    setSelectedLabware(null)
    setPipettes({ left: '', right: '' })
    setMessages([])
    setProtocol(null)
    setRunId(null)
    setRunStatus(null)
    if (pollRef.current) clearInterval(pollRef.current)
  }

  const handleClearSlot = (slotId) => {
    setSlots(prev => {
      const next = { ...prev }
      delete next[slotId]
      return next
    })
    setSlotNames(prev => {
      const next = { ...prev }
      delete next[slotId]
      return next
    })
  }

  // ─── Plate map handlers ──────────────────────────────────────

  const handlePlateMapLoaded = (result, error, csvText) => {
    if (error) {
      setPlateMapError(error)
      setPlateMap(null)
    } else {
      setPlateMap(result)
      setPlateMapError(null)
      setPlateExpanded(true)
      setPlateViewMode('csv') // Default to showing raw CSV on upload
    }
    if (csvText) setRawCsvText(csvText)
    setWellOverrides({})
  }

  const handleClearPlateMap = () => {
    setPlateMap(null)
    setPlateMapError(null)
    setRawCsvText(null)
    setWellOverrides({})
    setPlateExpanded(false)
  }

  const handleApplyGlobalVolume = async (newVolume) => {
    setGlobalVolume(newVolume)
    setWellOverrides({})
    if (rawCsvText) {
      try {
        const result = await window.electronAPI.parseCsv(rawCsvText, newVolume)
        setPlateMap(prev => ({ ...result, filename: prev?.filename || 'plate_map.csv' }))
        setPlateMapError(null)
      } catch (err) {
        setPlateMapError(err.message)
      }
    }
  }

  const handleWellOverride = (wellId, volume) => {
    setWellOverrides(prev => ({ ...prev, [wellId]: volume }))
  }

  // ─── Chat / Claude ───────────────────────────────────────────

  // Show run settings modal if not yet configured, then proceed with send
  const handleSend = async (text) => {
    if (!runSettings) {
      setPendingUserText(text)
      setShowRunSettings(true)
      return
    }
    await doSend(text)
  }

  // Called after run settings are confirmed (or skipped)
  const handleRunSettingsConfirm = (settings) => {
    setRunSettings(settings)
    setShowRunSettings(false)
    if (pendingUserText) {
      const text = pendingUserText
      setPendingUserText(null)
      doSend(text, settings)
    }
  }

  const handleRunSettingsSkip = () => {
    const defaults = {
      filteredTips: false,
      leadingAirGap: 0,
      trailingAirGap: 0,
      aspirateHeight: 1,
      dispenseHeight: 1,
    }
    handleRunSettingsConfirm(defaults)
  }

  const doSend = async (text, settingsOverride) => {
    const currentSettings = settingsOverride || runSettings
    const userMsg = { role: 'user', content: text }
    const newMessages = [...messages, userMsg]
    setMessages(newMessages)
    setLoading(true)

    try {
      const plateCtx = buildPlateMapContext(plateMap, effectiveWells)
      const system = buildSystemPrompt(slots, pipettes, plateCtx, slotNames, currentSettings)

      // Build API messages (exclude system messages)
      const apiMessages = newMessages
        .filter(m => m.role !== 'system')
        .map(m => ({ role: m.role, content: m.content }))

      const response = await window.electronAPI.sendMessage({
        system,
        messages: apiMessages,
        max_tokens: 4000,
      })

      let assistantText = response.content?.[0]?.text || 'No response received.'

      // Extract and process protocol
      let extracted = extractProtocol(assistantText)
      if (extracted) {
        extracted = injectPlateData(extracted, effectiveWells)
        setProtocol(extracted)
        setShowConfirm(true)
        // Replace the placeholder in the displayed message too
        assistantText = assistantText.replace(
          /<<<NEEDS_PLATE_DATA>>>/g,
          '# [plate map data injected automatically]'
        )
      }

      // Parse deck updates from response (regex for slot mentions)
      const slotRegex = /(?:slot|position)\s+(\d{1,2}).*?(?:load|place|put|add).*?["']([a-z0-9_]+)["']/gi
      let match
      while ((match = slotRegex.exec(assistantText)) !== null) {
        const slotNum = match[1]
        const labwareId = match[2]
        if (LABWARE_OPTIONS.find(l => l.id === labwareId)) {
          setSlots(prev => ({ ...prev, [slotNum]: labwareId }))
        }
      }

      setMessages(prev => [...prev, { role: 'assistant', content: assistantText }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'system', content: `Error: ${err.message}` }])
    }

    setLoading(false)
  }

  // ─── Protocol run ────────────────────────────────────────────

  const handleConfirmRun = async () => {
    setShowConfirm(false)
    if (!protocol) return

    // Run settings are already baked into the protocol by Claude
    const finalProtocol = protocol

    const ip = appConfig.robotIp
    const sim = appConfig.simulationMode
    const tag = sim ? '[SIM] ' : ''
    setMessages(prev => [...prev, { role: 'system', content: `${tag}Uploading protocol...` }])

    try {
      const uploadRes = await window.electronAPI.uploadProtocol(ip, finalProtocol)
      const protocolId = uploadRes.data.id
      setMessages(prev => [...prev, { role: 'system', content: `${tag}Protocol uploaded. Creating run...` }])

      const runRes = await window.electronAPI.createRun(ip, protocolId)
      const rid = runRes.data.id
      setRunId(rid)

      await window.electronAPI.runAction(ip, rid, 'play')
      setRunStatus('running')
      setMessages(prev => [...prev, { role: 'system', content: `${tag}Run started!` }])

      // Poll status
      pollRef.current = setInterval(async () => {
        try {
          const statusRes = await window.electronAPI.getRun(ip, rid)
          const st = statusRes.data.status
          if (st === 'succeeded' || st === 'failed' || st === 'stopped') {
            setRunStatus(st)
            clearInterval(pollRef.current)
            setMessages(prev => [...prev, { role: 'system', content: `Run ${st}.` }])
          } else if (st === 'paused') {
            setRunStatus('paused')
          } else if (st === 'running') {
            setRunStatus('running')
          }
        } catch {
          // ignore polling errors
        }
      }, 2000)
    } catch (err) {
      setMessages(prev => [...prev, { role: 'system', content: `Run error: ${err.message}` }])
      setRunStatus('failed')
    }
  }

  const handleAbortRun = async () => {
    if (!runId) return
    const ip = appConfig.robotIp
    const sim = appConfig.simulationMode
    const tag = sim ? '[SIM] ' : ''
    try {
      await window.electronAPI.runAction(ip, runId, 'stop')
      setMessages(prev => [...prev, { role: 'system', content: `${tag}Abort requested — stopping run...` }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'system', content: `Abort failed: ${err.message}` }])
    }
  }

  const handlePauseRun = async () => {
    if (!runId) return
    const ip = appConfig.robotIp
    const sim = appConfig.simulationMode
    const tag = sim ? '[SIM] ' : ''
    try {
      await window.electronAPI.runAction(ip, runId, 'pause')
      setRunStatus('paused')
      setMessages(prev => [...prev, { role: 'system', content: `${tag}Run paused.` }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'system', content: `Pause failed: ${err.message}` }])
    }
  }

  const handleResumeRun = async () => {
    if (!runId) return
    const ip = appConfig.robotIp
    const sim = appConfig.simulationMode
    const tag = sim ? '[SIM] ' : ''
    try {
      await window.electronAPI.runAction(ip, runId, 'play')
      setRunStatus('running')
      setMessages(prev => [...prev, { role: 'system', content: `${tag}Run resumed.` }])
    } catch (err) {
      setMessages(prev => [...prev, { role: 'system', content: `Resume failed: ${err.message}` }])
    }
  }

  useEffect(() => {
    return () => { if (pollRef.current) clearInterval(pollRef.current) }
  }, [])

  const handleDownload = () => {
    if (!protocol) return
    const blob = new Blob([protocol], { type: 'text/x-python' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'protocol.py'
    a.click()
    URL.revokeObjectURL(url)
  }

  // ─── Onboarding ──────────────────────────────────────────────

  if (showOnboarding) {
    return (
      <div className="onboarding">
        <h1>Welcome to Opentrons Builder</h1>
        <p>Configure your OT-2, describe your experiment in plain English, and run protocols — no coding needed.</p>
        <div className="form-group">
          <label>Anthropic API Key</label>
          <input
            type="password"
            value={appConfig.anthropicApiKey}
            onChange={e => setAppConfig(prev => ({ ...prev, anthropicApiKey: e.target.value }))}
            placeholder="sk-ant-..."
          />
          <div className="hint">
            Get a key at <a href="https://console.anthropic.com" style={{ color: 'var(--accent)' }}>console.anthropic.com</a>
          </div>
        </div>
        <div className="form-group">
          <label>Robot IP Address</label>
          <input
            type="text"
            value={appConfig.robotIp}
            onChange={e => setAppConfig(prev => ({ ...prev, robotIp: e.target.value }))}
            placeholder="192.168.68.101"
          />
          <div className="hint">Find this in the Opentrons desktop app</div>
        </div>
        <button
          className="btn-primary"
          style={{ marginTop: 16, padding: '10px 32px', fontSize: 15 }}
          onClick={() => handleSaveConfig(appConfig)}
          disabled={!appConfig.anthropicApiKey}
        >
          Get Started
        </button>
      </div>
    )
  }

  // ─── Main UI ─────────────────────────────────────────────────

  return (
    <>
      <TitleBar
        onOpenSettings={() => setShowSettings(true)}
        onReset={handleReset}
        simulationMode={appConfig.simulationMode}
        onToggleSimulation={async () => {
          const updated = { ...appConfig, simulationMode: !appConfig.simulationMode }
          setAppConfig(updated)
          await window.electronAPI.saveConfig(updated)
        }}
      />
      <div className="app-layout">
        {/* Sidebar */}
        <div className="sidebar">
          {/* Deck */}
          <div className="sidebar-section">
            <h3>OT-2 Deck</h3>
            <DeckVisual
              slots={slots}
              slotNames={slotNames}
              onDropLabware={handleDropLabware}
              onClearSlot={handleClearSlot}
              selectedLabware={selectedLabware}
            />
          </div>

          {/* Pipettes */}
          <div className="sidebar-section">
            <h3>Pipettes</h3>
            <div className="pipette-row" style={{ marginBottom: 6 }}>
              <label>L</label>
              <select
                value={pipettes.left}
                onChange={e => setPipettes(prev => ({ ...prev, left: e.target.value }))}
              >
                {PIPETTE_OPTIONS.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="pipette-row">
              <label>R</label>
              <select
                value={pipettes.right}
                onChange={e => setPipettes(prev => ({ ...prev, right: e.target.value }))}
              >
                {PIPETTE_OPTIONS.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          </div>

          {/* Plate Map Drop Zone */}
          <div className="sidebar-section">
            <h3>Plate Map</h3>
            <PlateMapDropZone
              plateMap={plateMap}
              plateMapError={plateMapError}
              globalVolume={globalVolume}
              onFileLoaded={handlePlateMapLoaded}
              onClear={handleClearPlateMap}
            />

            {/* Plate map details (collapsible) */}
            {plateMap && (
              <div style={{ marginTop: 8 }}>
                <div
                  className="collapsible-header"
                  onClick={() => setPlateExpanded(!plateExpanded)}
                >
                  <span className={`arrow ${plateExpanded ? 'open' : ''}`}>&#9656;</span>
                  <span style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                    {plateMap.filename} ({plateMap.totalWells} wells)
                  </span>
                </div>

                {plateExpanded && (
                  <div style={{ marginTop: 6 }}>
                    <VolumeControls
                      globalVolume={globalVolume}
                      onApplyAll={handleApplyGlobalVolume}
                    />

                    <div style={{ display: 'flex', justifyContent: 'flex-end', margin: '6px 0' }}>
                      <div className="view-toggle">
                        <button
                          className={plateViewMode === 'csv' ? 'active' : ''}
                          onClick={() => setPlateViewMode('csv')}
                        >
                          CSV
                        </button>
                        <button
                          className={plateViewMode === 'grid' ? 'active' : ''}
                          onClick={() => setPlateViewMode('grid')}
                        >
                          Grid
                        </button>
                        <button
                          className={plateViewMode === 'table' ? 'active' : ''}
                          onClick={() => setPlateViewMode('table')}
                        >
                          Table
                        </button>
                      </div>
                    </div>

                    <div style={{ maxHeight: 280, overflowY: 'auto' }}>
                      {plateViewMode === 'csv' ? (
                        <RawCsvTable
                          rawHeaders={plateMap.rawHeaders}
                          rawRows={plateMap.rawRows}
                        />
                      ) : plateViewMode === 'grid' ? (
                        <PlateMapViewer
                          wells={effectiveWells}
                          wellOverrides={wellOverrides}
                          onWellOverride={handleWellOverride}
                        />
                      ) : (
                        <PlateMapTable
                          wells={effectiveWells}
                          wellOverrides={wellOverrides}
                          onWellOverride={handleWellOverride}
                          hasSampleIds={plateMap.hasSampleIds}
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Labware / Robot Tabs */}
          <div className="tab-row">
            <button
              className={`tab-btn ${activeTab === 'labware' ? 'active' : ''}`}
              onClick={() => setActiveTab('labware')}
            >
              Labware
            </button>
            <button
              className={`tab-btn ${activeTab === 'robot' ? 'active' : ''}`}
              onClick={() => setActiveTab('robot')}
            >
              Robot
            </button>
          </div>

          <div className="sidebar-section" style={{ flex: 1 }}>
            {activeTab === 'labware' ? (
              <LabwarePanel selectedLabware={selectedLabware} onSelect={setSelectedLabware} />
            ) : (
              <RobotPanel robotIp={appConfig.robotIp} simulationMode={appConfig.simulationMode} />
            )}
          </div>

          {/* Download button */}
          {protocol && (
            <div className="sidebar-section" style={{ borderBottom: 'none' }}>
              <button className="btn-primary" onClick={handleDownload} style={{ width: '100%', padding: '8px' }}>
                Download .py
              </button>
            </div>
          )}
        </div>

        {/* Chat */}
        {runSettings && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 12px', fontSize: 11, color: 'var(--text-muted)' }}>
            <span>Asp: {runSettings.aspirateHeight}mm | Disp: {runSettings.dispenseHeight}mm
              {runSettings.filteredTips ? ' | Filtered' : ''}
              {runSettings.leadingAirGap > 0 ? ` | Lead ${runSettings.leadingAirGap}uL` : ''}
              {runSettings.trailingAirGap > 0 ? ` | Trail ${runSettings.trailingAirGap}uL` : ''}
            </span>
            <button
              className="btn-secondary"
              style={{ fontSize: 10, padding: '2px 8px' }}
              onClick={() => { setRunSettings(null); setShowRunSettings(true) }}
            >
              Change
            </button>
          </div>
        )}
        <ChatPane
          messages={messages}
          onSend={handleSend}
          loading={loading}
          runStatus={runStatus}
          onAbort={handleAbortRun}
          onPause={handlePauseRun}
          onResume={handleResumeRun}
          isRunning={runStatus === 'running'}
          isPaused={runStatus === 'paused'}
        />
      </div>

      {/* Modals */}
      {showSettings && (
        <SettingsModal
          config={appConfig}
          onSave={handleSaveConfig}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showRunSettings && (
        <RunSettingsModal
          onConfirm={handleRunSettingsConfirm}
          onSkip={handleRunSettingsSkip}
          onCancel={() => { setShowRunSettings(false); setPendingUserText(null) }}
        />
      )}

      {showConfirm && protocol && (
        <ConfirmModal
          protocol={protocol}
          onConfirm={handleConfirmRun}
          onCancel={() => setShowConfirm(false)}
          onDownload={handleDownload}
          simulationMode={appConfig.simulationMode}
        />
      )}

      {namingSlot && (
        <div className="modal-overlay" onClick={() => handleNameSlot('')}>
          <div className="modal" style={{ minWidth: 320, maxWidth: 400 }} onClick={e => e.stopPropagation()}>
            <h2>Name this labware</h2>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Slot {namingSlot.slotId} — {LABWARE_OPTIONS.find(l => l.id === namingSlot.labwareId)?.name}
            </p>
            <input
              autoFocus
              type="text"
              placeholder="e.g. Source Plate, Sample Plate..."
              style={{ width: '100%' }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleNameSlot(e.target.value)
                if (e.key === 'Escape') handleNameSlot('')
              }}
            />
            <div className="modal-actions">
              <button className="btn-secondary" onClick={() => handleNameSlot('')}>Skip</button>
              <button className="btn-primary" onClick={(e) => {
                const input = e.target.closest('.modal').querySelector('input')
                handleNameSlot(input.value)
              }}>Save</button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
