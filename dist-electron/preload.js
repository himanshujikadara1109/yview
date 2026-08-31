import { contextBridge, ipcRenderer } from 'electron';
contextBridge.exposeInMainWorld('electronAPI', {
    // Browser Management
    createBrowsers: (count) => ipcRenderer.invoke('mbc-create-browsers', count),
    closeBrowser: (id) => ipcRenderer.invoke('mbc-close-browser', id),
    closeAllBrowsers: () => ipcRenderer.invoke('mbc-close-all-browsers'),
    restartBrowser: (id) => ipcRenderer.invoke('mbc-restart-browser', id),
    restartFailedBrowsers: () => ipcRenderer.invoke('mbc-restart-failed-browsers'),
    navigateBrowser: (id, url) => ipcRenderer.invoke('mbc-navigate-browser', { id, url }),
    navigateAllBrowsers: (url) => ipcRenderer.invoke('mbc-navigate-all-browsers', url),
    reloadBrowser: (id) => ipcRenderer.invoke('mbc-reload-browser', id),
    reloadAllBrowsers: () => ipcRenderer.invoke('mbc-reload-all-browsers'),
    goBackBrowser: (id) => ipcRenderer.invoke('mbc-goback-browser', id),
    goForwardBrowser: (id) => ipcRenderer.invoke('mbc-goforward-browser', id),
    setMasterBrowser: (id) => ipcRenderer.invoke('mbc-set-master-browser', id),
    setSelectedBrowsers: (ids) => ipcRenderer.invoke('mbc-set-selected-browsers', ids),
    updateBrowserBounds: (bounds) => ipcRenderer.send('mbc-update-bounds', bounds),
    expandBrowser: (id) => ipcRenderer.invoke('mbc-expand-browser', id),
    setBrowserProxy: (id, proxy) => ipcRenderer.invoke('mbc-set-browser-proxy', { id, proxy }),
    setBulkProxies: (proxyLines) => ipcRenderer.invoke('mbc-set-bulk-proxies', proxyLines),
    fetchFreeProxies: () => ipcRenderer.invoke('mbc-fetch-free-proxies'),
    autoFillUserCredentials: (id) => ipcRenderer.invoke('mbc-autofill-user', id),
    autoFillAllBrowsers: () => ipcRenderer.invoke('mbc-autofill-all-users'),
    autoLoginYouTube: (id) => ipcRenderer.invoke('mbc-autologin-yt', id),
    autoLoginAllYouTube: () => ipcRenderer.invoke('mbc-autologin-yt-all'),
    updateBrowserUserProfile: (id, profile) => ipcRenderer.invoke('mbc-update-user-profile', { id, profile }),
    importRealAccounts: (lines) => ipcRenderer.invoke('mbc-import-real-accounts', lines),
    autoCreateGoogleAccount: (id) => ipcRenderer.invoke('mbc-autocreate-google', id),
    autoCreateAllGoogleAccounts: () => ipcRenderer.invoke('mbc-autocreate-google-all'),
    // Sync Settings
    getSyncSettings: () => ipcRenderer.invoke('mbc-get-sync-settings'),
    updateSyncSettings: (settings) => ipcRenderer.invoke('mbc-update-sync-settings', settings),
    // Settings
    getAppSettings: () => ipcRenderer.invoke('mbc-get-app-settings'),
    updateAppSettings: (settings) => ipcRenderer.invoke('mbc-update-app-settings', settings),
    // Sessions
    getSessions: () => ipcRenderer.invoke('mbc-get-sessions'),
    saveSession: (sessionName) => ipcRenderer.invoke('mbc-save-session', sessionName),
    loadSession: (sessionId) => ipcRenderer.invoke('mbc-load-session', sessionId),
    deleteSession: (sessionId) => ipcRenderer.invoke('mbc-delete-session', sessionId),
    // Event Listeners Main -> Renderer
    onBrowserStateChange: (callback) => {
        const subscription = (_, data) => callback(data);
        ipcRenderer.on('mbc-browser-state-changed', subscription);
        return () => ipcRenderer.removeListener('mbc-browser-state-changed', subscription);
    },
    onCommandResult: (callback) => {
        const subscription = (_, data) => callback(data);
        ipcRenderer.on('mbc-command-result', subscription);
        return () => ipcRenderer.removeListener('mbc-command-result', subscription);
    },
    onLogEntry: (callback) => {
        const subscription = (_, data) => callback(data);
        ipcRenderer.on('mbc-log-entry', subscription);
        return () => ipcRenderer.removeListener('mbc-log-entry', subscription);
    }
});
