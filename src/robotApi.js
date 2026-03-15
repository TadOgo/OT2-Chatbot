export const makeRobotAPI = (ip) => ({
  health:           ()        => window.electronAPI.robotHealth(ip),
  home:             ()        => window.electronAPI.robotHome(ip),
  lights:           (on)      => window.electronAPI.robotLights(ip, on),
  uploadProtocol:   (code)    => window.electronAPI.uploadProtocol(ip, code),
  createRun:        (pid)     => window.electronAPI.createRun(ip, pid),
  runAction:        (id, act) => window.electronAPI.runAction(ip, id, act),
  getRun:           (id)      => window.electronAPI.getRun(ip, id),
  getRunCommands:   (id)      => window.electronAPI.getRunCommands(ip, id),
})
