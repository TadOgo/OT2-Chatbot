import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import { fileURLToPath } from 'url'
import { registerRobotHandlers } from './robotApi.js'
import { registerClaudeHandlers } from './claudeApi.js'
import { registerStoreHandlers } from './store.js'
import { registerCsvHandlers } from './csvParser.js'
import { registerValidatorHandlers } from './protocolValidator.js'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)

function createWindow() {
  const win = new BrowserWindow({
    width: 1200,
    height: 780,
    minWidth: 900,
    minHeight: 600,
    titleBarStyle: 'hiddenInset',
    titleBarOverlay: process.platform === 'win32' ? {
      color: '#1a1a18',
      symbolColor: '#cccccc',
      height: 36
    } : false,
    backgroundColor: '#1a1a18',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false,
    }
  })

  if (process.env.NODE_ENV === 'development' || !app.isPackaged) {
    win.loadURL('http://localhost:5173')
    win.webContents.openDevTools()
  } else {
    win.loadFile(path.join(__dirname, '../dist/renderer/index.html'))
  }

  return win
}

app.whenReady().then(() => {
  createWindow()
  registerRobotHandlers(ipcMain)
  registerClaudeHandlers(ipcMain)
  registerStoreHandlers(ipcMain)
  registerCsvHandlers(ipcMain)
  registerValidatorHandlers(ipcMain)

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
