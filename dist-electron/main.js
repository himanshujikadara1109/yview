import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import { fileURLToPath } from 'url';
import { BrowserManager } from './browser/BrowserManager.js';
import { SessionStore } from './database/sessionStore.js';
import { ActionSyncEngine } from './synchronization/ActionSyncEngine.js';
let mainWindow = null;
let browserManager = null;
let syncEngine = null;
let sessionStore = null;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
async function createWindow() {
    sessionStore = new SessionStore();
    const appSettings = sessionStore.getAppSettings();
    const syncSettings = sessionStore.getSyncSettings();
    const preloadPath = path.join(__dirname, 'preload.js');
    mainWindow = new BrowserWindow({
        width: 1440,
        height: 900,
        minWidth: 1024,
        minHeight: 700,
        title: 'Multi Browser Controller',
        backgroundColor: '#090d16',
        webPreferences: {
            preload: preloadPath,
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: false
        }
    });
    // Initialize BrowserManager
    browserManager = new BrowserManager(mainWindow, appSettings, (browsers) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('mbc-browser-state-changed', browsers);
        }
    }, (masterId, eventData) => {
        if (syncEngine) {
            syncEngine.handleMasterEvent(masterId, eventData);
        }
    });
    // Initialize ActionSyncEngine
    syncEngine = new ActionSyncEngine(browserManager, syncSettings, appSettings, (commandResult) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('mbc-command-result', commandResult);
        }
    }, (logEntry) => {
        if (mainWindow && !mainWindow.isDestroyed()) {
            mainWindow.webContents.send('mbc-log-entry', logEntry);
        }
    });
    // Register IPC Handlers
    registerIpcHandlers(appSettings);
    // Load UI (Vite dev server or built production dist)
    const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;
    if (isDev) {
        const loadDevServer = async () => {
            while (mainWindow && !mainWindow.isDestroyed()) {
                try {
                    await mainWindow.loadURL('http://localhost:5173');
                    break;
                }
                catch (err) {
                    await new Promise((r) => setTimeout(r, 500));
                }
            }
        };
        await loadDevServer();
    }
    else {
        await mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
    }
    // Create initial 10 browsers for fast start
    browserManager.createBrowsers(10);
    mainWindow.on('closed', () => {
        if (browserManager) {
            browserManager.closeAll();
        }
        mainWindow = null;
    });
}
function registerIpcHandlers(initialAppSettings) {
    ipcMain.handle('mbc-create-browsers', (_, count) => {
        return browserManager ? browserManager.createBrowsers(count) : [];
    });
    ipcMain.handle('mbc-close-browser', (_, id) => {
        return browserManager ? browserManager.closeBrowser(id) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-close-all-browsers', () => {
        return browserManager ? browserManager.closeAll() : Promise.resolve(false);
    });
    ipcMain.handle('mbc-restart-browser', (_, id) => {
        return browserManager ? browserManager.restartBrowser(id) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-restart-failed-browsers', () => {
        return browserManager ? browserManager.restartFailed() : Promise.resolve(false);
    });
    ipcMain.handle('mbc-navigate-browser', (_, { id, url }) => {
        return browserManager ? browserManager.navigateBrowser(id, url) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-navigate-all-browsers', (_, url) => {
        return browserManager ? browserManager.navigateAll(url) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-reload-browser', (_, id) => {
        return browserManager ? browserManager.reloadBrowser(id) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-reload-all-browsers', () => {
        return browserManager ? browserManager.reloadAll() : Promise.resolve(false);
    });
    ipcMain.handle('mbc-goback-browser', (_, id) => {
        return browserManager ? browserManager.goBackBrowser(id) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-goforward-browser', (_, id) => {
        return browserManager ? browserManager.goForwardBrowser(id) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-set-master-browser', (_, id) => {
        return browserManager ? browserManager.setMaster(id) : false;
    });
    ipcMain.handle('mbc-set-selected-browsers', (_, ids) => {
        return browserManager ? browserManager.setSelected(ids) : false;
    });
    ipcMain.on('mbc-update-bounds', (_, bounds) => {
        if (browserManager) {
            browserManager.updateBounds(bounds);
        }
    });
    ipcMain.handle('mbc-expand-browser', (_, id) => {
        return browserManager ? browserManager.expandBrowser(id) : false;
    });
    ipcMain.handle('mbc-set-browser-proxy', (_, { id, proxy }) => {
        return browserManager ? browserManager.setBrowserProxy(id, proxy) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-set-bulk-proxies', (_, proxyLines) => {
        return browserManager ? browserManager.setBulkProxies(proxyLines) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-fetch-free-proxies', async () => {
        try {
            const httpUrl = 'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/http.txt';
            const socksUrl = 'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies/socks5.txt';
            const [httpRes, socksRes] = await Promise.all([
                fetch(httpUrl).then((r) => r.text()).catch(() => ''),
                fetch(socksUrl).then((r) => r.text()).catch(() => '')
            ]);
            const httpProxies = httpRes
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean);
            const socksProxies = socksRes
                .split('\n')
                .map((l) => `socks5://${l.trim()}`)
                .filter((l) => l !== 'socks5://');
            const combined = [...httpProxies, ...socksProxies].sort(() => Math.random() - 0.5);
            return combined;
        }
        catch (e) {
            console.error('Failed to fetch free proxies from GitHub:', e);
            return [];
        }
    });
    ipcMain.handle('mbc-autofill-user', (_, id) => {
        return browserManager ? browserManager.autoFillUserCredentials(id) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-autofill-all-users', () => {
        return browserManager ? browserManager.autoFillAllBrowsers() : Promise.resolve(false);
    });
    ipcMain.handle('mbc-autologin-yt', (_, id) => {
        return browserManager ? browserManager.autoLoginYouTube(id) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-autologin-yt-all', () => {
        return browserManager ? browserManager.autoLoginAllYouTube() : Promise.resolve(false);
    });
    ipcMain.handle('mbc-update-user-profile', (_, { id, profile }) => {
        return browserManager ? browserManager.updateBrowserUserProfile(id, profile) : false;
    });
    ipcMain.handle('mbc-import-real-accounts', (_, lines) => {
        return browserManager ? browserManager.importRealAccounts(lines) : false;
    });
    ipcMain.handle('mbc-autocreate-google', (_, id) => {
        return browserManager ? browserManager.autoCreateGoogleAccount(id) : Promise.resolve(false);
    });
    ipcMain.handle('mbc-autocreate-google-all', () => {
        return browserManager ? browserManager.autoCreateAllGoogleAccounts() : Promise.resolve(false);
    });
    ipcMain.on('mbc-master-action', (_, payload) => {
        if (browserManager && syncEngine) {
            const masterId = browserManager.getMasterId();
            if (masterId) {
                syncEngine.handleMasterEvent(masterId, payload);
            }
        }
    });
    // Sync Settings
    ipcMain.handle('mbc-get-sync-settings', () => {
        return syncEngine ? syncEngine.getSyncSettings() : sessionStore?.getSyncSettings();
    });
    ipcMain.handle('mbc-update-sync-settings', (_, settings) => {
        if (syncEngine && sessionStore) {
            const updated = syncEngine.updateSyncSettings(settings);
            sessionStore.saveSettings({}, updated);
            return updated;
        }
        return settings;
    });
    // Settings
    ipcMain.handle('mbc-get-app-settings', () => {
        return sessionStore ? sessionStore.getAppSettings() : initialAppSettings;
    });
    ipcMain.handle('mbc-update-app-settings', (_, settings) => {
        if (sessionStore && browserManager && syncEngine) {
            const updated = syncEngine.updateAppSettings(settings);
            browserManager.updateAppSettings(settings);
            sessionStore.saveSettings(updated, {});
            return updated;
        }
        return settings;
    });
    // Sessions
    ipcMain.handle('mbc-get-sessions', () => {
        return sessionStore ? sessionStore.getSessions() : [];
    });
    ipcMain.handle('mbc-save-session', (_, sessionName) => {
        if (!sessionStore || !browserManager || !syncEngine)
            throw new Error('Store not initialized');
        const browsers = browserManager.getAllBrowsersInfo();
        const syncSettings = syncEngine.getSyncSettings();
        const sessionData = {
            id: `session-${Date.now()}`,
            name: sessionName,
            createdAt: Date.now(),
            updatedAt: Date.now(),
            browserCount: browsers.length,
            browsers: browsers.map((b) => ({
                id: b.id,
                url: b.url,
                isMaster: b.isMaster,
                groupId: b.groupId
            })),
            groups: [],
            syncSettings,
            gridColumns: 6
        };
        sessionStore.saveSession(sessionData);
        return sessionData;
    });
    ipcMain.handle('mbc-load-session', (_, sessionId) => {
        if (!sessionStore || !browserManager)
            return Promise.resolve(false);
        const sessions = sessionStore.getSessions();
        const target = sessions.find((s) => s.id === sessionId);
        if (!target)
            return Promise.resolve(false);
        browserManager.createBrowsers(target.browserCount);
        const masterObj = target.browsers.find((b) => b.isMaster);
        if (masterObj) {
            browserManager.setMaster(masterObj.id);
        }
        return Promise.resolve(true);
    });
    ipcMain.handle('mbc-delete-session', (_, sessionId) => {
        return sessionStore ? sessionStore.deleteSession(sessionId) : false;
    });
}
app.whenReady().then(createWindow);
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
        createWindow();
    }
});
