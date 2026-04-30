import { app, BrowserWindow, globalShortcut, ipcMain, Menu, Tray, nativeImage } from 'electron'
import path from 'path'
import { abletonClient } from './server'
import { executeActions } from './actions'
import { interpretMessage } from './ai'
import { getSettings, saveSettings } from './store'

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged

let mainWindow: BrowserWindow | null = null
let tray: Tray | null = null

// Pending action sequences awaiting confirmation (preview mode)
const pendingActions = new Map<string, { resolve: (confirmed: boolean) => void }>()

// ------------------------------------------------------------------
// Window creation
// ------------------------------------------------------------------

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 420,
    height: 680,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    vibrancy: 'ultra-dark',
    visualEffectState: 'active',
    hasShadow: true,
    resizable: true,
    skipTaskbar: false,
    backgroundColor: '#00000000',
    titleBarStyle: 'hidden',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  })

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173')
    mainWindow.webContents.openDevTools({ mode: 'detach' })
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }

  // Stay above full-screen apps (macOS)
  mainWindow.setAlwaysOnTop(true, 'screen-saver', 1)

  mainWindow.on('closed', () => {
    mainWindow = null
  })
}

// ------------------------------------------------------------------
// System tray
// ------------------------------------------------------------------

function createTray() {
  const icon = nativeImage.createEmpty()
  tray = new Tray(icon)
  tray.setToolTip('AbletonGPT')

  const menu = Menu.buildFromTemplate([
    { label: 'Show AbletonGPT', click: showWindow },
    { label: 'Hide', click: () => mainWindow?.hide() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ])

  tray.setContextMenu(menu)
  tray.on('click', showWindow)
}

function showWindow() {
  if (!mainWindow) {
    createWindow()
  } else {
    mainWindow.show()
    mainWindow.setAlwaysOnTop(true, 'screen-saver', 1)
    mainWindow.focus()
  }
}

// ------------------------------------------------------------------
// App lifecycle
// ------------------------------------------------------------------

app.whenReady().then(() => {
  createWindow()
  createTray()

  // Global shortcut to toggle overlay
  globalShortcut.register('CommandOrControl+Shift+A', () => {
    if (mainWindow?.isVisible()) {
      mainWindow.hide()
    } else {
      showWindow()
    }
  })

  // Start Ableton WebSocket client
  abletonClient.connect()
  abletonClient.on('status', (status: string) => {
    mainWindow?.webContents.send('ableton-status', status)
  })
})

app.on('window-all-closed', () => {
  // Keep running in tray on macOS
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (!mainWindow) createWindow()
})

app.on('will-quit', () => {
  globalShortcut.unregisterAll()
  abletonClient.destroy()
})

// ------------------------------------------------------------------
// IPC handlers
// ------------------------------------------------------------------

ipcMain.handle('get-settings', () => getSettings())

ipcMain.handle('save-settings', (_event, partial: unknown) => {
  const updated = saveSettings(partial as Parameters<typeof saveSettings>[0])
  return updated
})

ipcMain.handle('send-message', async (_event, userMessage: string) => {
  const settings = getSettings()

  if (!settings.openaiApiKey) {
    const err = { error: 'No OpenAI API key set. Open Settings to add one.' }
    mainWindow?.webContents.send('ai-response', err)
    return err
  }

  // Notify UI we're thinking
  mainWindow?.webContents.send('ai-response', { status: 'thinking' })

  try {
    // Get current session state from Ableton
    const sessionRes = await abletonClient.send({ action: 'get_session_info', params: {} })
    const sessionState = sessionRes.success ? sessionRes.result : {}

    // Call OpenAI to interpret the user's message
    const actions = await interpretMessage(userMessage, sessionState ?? {}, settings)

    if (settings.previewMode) {
      // Send action preview to renderer and wait for confirmation
      const previewId = `preview-${Date.now()}`
      mainWindow?.webContents.send('action-preview', { id: previewId, actions })

      const confirmed = await new Promise<boolean>((resolve) => {
        pendingActions.set(previewId, { resolve })

        // Auto-execute timeout
        if (settings.autoExecuteTimeout !== null) {
          setTimeout(() => {
            if (pendingActions.has(previewId)) {
              pendingActions.delete(previewId)
              resolve(true)
            }
          }, settings.autoExecuteTimeout)
        }
      })

      if (!confirmed) {
        mainWindow?.webContents.send('ai-response', { status: 'cancelled', actions })
        return { cancelled: true }
      }
    }

    // Execute actions in sequence
    const results = await executeActions(actions, abletonClient, settings.actionDelayMs)
    const response = { status: 'complete', actions, results }
    mainWindow?.webContents.send('ai-response', response)
    return response
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err)
    const response = { status: 'error', error: errMsg }
    mainWindow?.webContents.send('ai-response', response)
    return response
  }
})

ipcMain.handle('confirm-action', (_event, id: string) => {
  const pending = pendingActions.get(id)
  if (pending) {
    pendingActions.delete(id)
    pending.resolve(true)
  }
})

ipcMain.handle('cancel-action', (_event, id: string) => {
  const pending = pendingActions.get(id)
  if (pending) {
    pendingActions.delete(id)
    pending.resolve(false)
  }
})

// Ping Ableton (for settings panel)
ipcMain.handle('ping-ableton', async () => {
  try {
    const ms = await abletonClient.ping()
    return { success: true, ms }
  } catch (err) {
    return { success: false, error: String(err) }
  }
})
