import { app, BrowserWindow, dialog, type MessageBoxOptions } from 'electron'
import path from 'node:path'
import { registerIpc } from './ipc'
import { autoUpdater } from 'electron-updater'

let mainWindow: BrowserWindow | null = null

function initAutoUpdate(): void {
  if (!app.isPackaged) return
  autoUpdater.autoDownload = true

  autoUpdater.on('update-available', () => {
    mainWindow?.webContents.send('update:status', { status: 'available' })
  })
  autoUpdater.on('update-not-available', () => {
    mainWindow?.webContents.send('update:status', { status: 'none' })
  })
  autoUpdater.on('error', (e) => {
    mainWindow?.webContents.send('update:status', { status: 'error', message: e?.message ?? String(e) })
  })
  autoUpdater.on('download-progress', (p) => {
    mainWindow?.webContents.send('update:status', {
      status: 'downloading',
      percent: typeof p.percent === 'number' ? p.percent : 0
    })
  })
  autoUpdater.on('update-downloaded', async () => {
    mainWindow?.webContents.send('update:status', { status: 'downloaded' })
    const box: MessageBoxOptions = {
      type: 'info',
      buttons: ['Restart now', 'Later'],
      defaultId: 0,
      cancelId: 1,
      title: 'Update ready',
      message: 'An update has been downloaded. Restart to apply it now?'
    }
    const res = mainWindow ? await dialog.showMessageBox(mainWindow, box) : await dialog.showMessageBox(box)
    if (res.response === 0) autoUpdater.quitAndInstall()
  })

  void autoUpdater.checkForUpdates()
}

function createWindow(): void {
  const preloadPath = path.join(__dirname, '../preload/index.js')

  mainWindow = new BrowserWindow({
    width: 1180,
    height: 760,
    minWidth: 980,
    minHeight: 640,
    backgroundColor: '#0b0f14',
    show: false,
    titleBarStyle: 'hidden',
    titleBarOverlay: {
      color: '#0b0f14',
      symbolColor: '#c7d2fe',
      height: 42
    },
    webPreferences: {
      preload: preloadPath,
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.once('ready-to-show', () => {
    mainWindow?.show()
    initAutoUpdate()
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL)
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    const indexHtml = path.join(__dirname, '../renderer/index.html')
    mainWindow.loadFile(indexHtml)
  }
}

app.whenReady().then(() => {
  registerIpc()
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})
