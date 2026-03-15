import Store from 'electron-store'

const store = new Store({
  schema: {
    anthropicApiKey: { type: 'string', default: '' },
    robotIp:         { type: 'string', default: '192.168.68.101' },
    simulationMode:  { type: 'boolean', default: true },
    protocolHistory: { type: 'array',  default: [] },
  }
})

export function registerStoreHandlers(ipcMain) {
  ipcMain.handle('store:get', () => ({
    anthropicApiKey: store.get('anthropicApiKey'),
    robotIp: store.get('robotIp'),
    simulationMode: store.get('simulationMode'),
  }))

  ipcMain.handle('store:save', (_, cfg) => {
    if (cfg.anthropicApiKey !== undefined) store.set('anthropicApiKey', cfg.anthropicApiKey)
    if (cfg.robotIp !== undefined) store.set('robotIp', cfg.robotIp)
    if (cfg.simulationMode !== undefined) store.set('simulationMode', cfg.simulationMode)
    return true
  })

  ipcMain.handle('store:getHistory', () => store.get('protocolHistory', []))

  ipcMain.handle('store:saveProtocol', (_, { description, code }) => {
    const history = store.get('protocolHistory', [])
    history.unshift({ ts: Date.now(), description, code })
    store.set('protocolHistory', history.slice(0, 10))
    return true
  })
}
