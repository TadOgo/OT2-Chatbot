import Store from 'electron-store'

const store = new Store()

// ─── Simulated responses ─────────────────────────────────────────

let simRunStep = 0

const SIM = {
  health: () => ({
    name: 'OT-2 (Simulated)', fw_version: '4.7.0-sim', robot_model: 'OT-2 Standard',
  }),
  home: () => ({ message: 'Homing simulated.' }),
  lights: (on) => ({ on }),
  uploadProtocol: () => {
    const id = `sim-proto-${Date.now()}`
    return { data: { id, createdAt: new Date().toISOString() } }
  },
  createRun: (pid) => {
    const id = `sim-run-${Date.now()}`
    simRunStep = 0
    return { data: { id, protocolId: pid, status: 'idle', createdAt: new Date().toISOString() } }
  },
  runAction: (id, action) => {
    if (action === 'play' || action === 'resume') simRunStep = 1
    if (action === 'stop') simRunStep = -1
    if (action === 'pause') simRunStep = -2
    return { data: { id, actionType: action } }
  },
  getRun: (id) => {
    if (simRunStep === -1) {
      return { data: { id, status: 'stopped' } }
    }
    if (simRunStep === -2) {
      return { data: { id, status: 'paused' } }
    }
    simRunStep++
    // Simulate: running for 3 polls, then succeeds
    const status = simRunStep >= 4 ? 'succeeded' : 'running'
    return { data: { id, status } }
  },
  getRunCommands: () => ({
    data: [
      { id: 'cmd-1', commandType: 'pickUpTip', status: 'succeeded' },
      { id: 'cmd-2', commandType: 'aspirate', status: 'succeeded' },
    ],
    meta: { totalLength: 2 },
  }),
}

// ─── Register handlers ──────────────────────────────────────────

export function registerRobotHandlers(ipcMain) {
  const BASE = (ip) => `http://${ip}:31950`
  const H = { 'Opentrons-Version': '3', 'Content-Type': 'application/json' }

  const isSim = () => store.get('simulationMode', true)

  const call = async (ip, method, path, body) => {
    const res = await fetch(`${BASE(ip)}${path}`, {
      method,
      headers: H,
      ...(body ? { body: JSON.stringify(body) } : {})
    })
    if (!res.ok) {
      const text = await res.text()
      if (res.status === 409) throw new Error('The robot is busy. Wait for the current run to finish or stop it first.')
      throw new Error(`Robot error ${res.status}: ${text}`)
    }
    return res.json()
  }

  ipcMain.handle('robot:health', async (_, ip) => {
    if (isSim()) return SIM.health()
    try {
      return await call(ip, 'GET', '/health')
    } catch (e) {
      if (e.cause?.code === 'ECONNREFUSED' || e.message.includes('fetch failed')) {
        throw new Error("Can't reach the robot. Check that it's powered on and connected to the same network.")
      }
      throw e
    }
  })

  ipcMain.handle('robot:home', async (_, ip) => {
    if (isSim()) return SIM.home()
    return call(ip, 'POST', '/robot/home', { target: 'robot' })
  })

  ipcMain.handle('robot:lights', async (_, ip, on) => {
    if (isSim()) return SIM.lights(on)
    return call(ip, 'POST', '/robot/lights', { on })
  })

  ipcMain.handle('robot:createRun', async (_, ip, pid) => {
    if (isSim()) return SIM.createRun(pid)
    return call(ip, 'POST', '/runs', { data: { protocolId: pid } })
  })

  ipcMain.handle('robot:runAction', async (_, ip, id, act) => {
    if (isSim()) return SIM.runAction(id, act)
    return call(ip, 'POST', `/runs/${id}/actions`, { data: { actionType: act } })
  })

  ipcMain.handle('robot:getRun', async (_, ip, id) => {
    if (isSim()) return SIM.getRun(id)
    return call(ip, 'GET', `/runs/${id}`)
  })

  ipcMain.handle('robot:getRunCommands', async (_, ip, id) => {
    if (isSim()) return SIM.getRunCommands()
    return call(ip, 'GET', `/runs/${id}/commands?pageLength=8&sortDirection=desc`)
  })

  ipcMain.handle('robot:uploadProtocol', async (_, ip, code) => {
    if (isSim()) return SIM.uploadProtocol()
    try {
      const form = new FormData()
      form.append('files', new Blob([code], { type: 'text/x-python' }), 'nl_protocol.py')
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 30000)
      const res = await fetch(`${BASE(ip)}/protocols`, {
        method: 'POST',
        headers: { 'Opentrons-Version': '3' },
        body: form,
        signal: controller.signal,
      })
      clearTimeout(timeout)
      if (!res.ok) {
        const text = await res.text()
        throw new Error(`Upload failed (${res.status}): ${text}`)
      }
      return await res.json()
    } catch (e) {
      if (e.name === 'AbortError') {
        throw new Error('Protocol upload timed out after 30s. Check robot connection.')
      }
      throw new Error(`Protocol upload failed: ${e.message}. Check robot connection or restart the robot.`)
    }
  })
}
