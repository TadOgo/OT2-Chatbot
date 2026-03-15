const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electronAPI', {
  // Config
  getConfig:        ()         => ipcRenderer.invoke('store:get'),
  saveConfig:       (config)   => ipcRenderer.invoke('store:save', config),

  // Robot
  robotHealth:      (ip)       => ipcRenderer.invoke('robot:health', ip),
  robotHome:        (ip)       => ipcRenderer.invoke('robot:home', ip),
  robotLights:      (ip, on)   => ipcRenderer.invoke('robot:lights', ip, on),
  uploadProtocol:   (ip, code) => ipcRenderer.invoke('robot:uploadProtocol', ip, code),
  createRun:        (ip, pid)  => ipcRenderer.invoke('robot:createRun', ip, pid),
  runAction:        (ip, id, action) => ipcRenderer.invoke('robot:runAction', ip, id, action),
  getRun:           (ip, id)   => ipcRenderer.invoke('robot:getRun', ip, id),
  getRunCommands:   (ip, id)   => ipcRenderer.invoke('robot:getRunCommands', ip, id),

  // Claude
  sendMessage:      (payload)  => ipcRenderer.invoke('claude:message', payload),
  generatePseudocode: (protocol) => ipcRenderer.invoke('claude:pseudocode', { protocol }),

  // CSV
  parseCsv:         (csvText, defaultVolume) => ipcRenderer.invoke('csv:parse', csvText, defaultVolume),

  // Protocol validation
  validateProtocol: (code)    => ipcRenderer.invoke('protocol:validate', code),
  checkSimulator:   ()        => ipcRenderer.invoke('protocol:checkSimulator'),
})
