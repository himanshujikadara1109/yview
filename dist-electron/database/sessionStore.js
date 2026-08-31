import { app } from 'electron';
import fs from 'fs';
import path from 'path';
export const DEFAULT_APP_SETTINGS = {
    maxBrowsers: 100,
    defaultUrl: 'https://www.youtube.com',
    viewportWidth: 1280,
    viewportHeight: 720,
    profilePersistence: 'persistent',
    concurrencyLimit: 10,
    retryEnabled: true,
    maxRetries: 3,
    retryDelayMs: 500,
    maskSensitiveFields: true,
    viewportCulling: true
};
export const DEFAULT_SYNC_SETTINGS = {
    enabled: true,
    syncClick: true,
    syncDblClick: true,
    syncInput: true,
    syncKeyboard: true,
    syncScroll: true,
    syncNavigation: true,
    syncBackForward: true,
    syncReload: true,
    targetMode: 'all'
};
export class SessionStore {
    configDir;
    settingsFile;
    sessionsFile;
    constructor() {
        try {
            this.configDir = app.getPath('userData');
        }
        catch (e) {
            this.configDir = path.join(process.cwd(), '.mbc-data');
        }
        if (!fs.existsSync(this.configDir)) {
            fs.mkdirSync(this.configDir, { recursive: true });
        }
        this.settingsFile = path.join(this.configDir, 'settings.json');
        this.sessionsFile = path.join(this.configDir, 'sessions.json');
    }
    getAppSettings() {
        try {
            if (fs.existsSync(this.settingsFile)) {
                const raw = fs.readFileSync(this.settingsFile, 'utf-8');
                const parsed = JSON.parse(raw);
                return { ...DEFAULT_APP_SETTINGS, ...parsed.appSettings };
            }
        }
        catch (e) { }
        return { ...DEFAULT_APP_SETTINGS };
    }
    getSyncSettings() {
        try {
            if (fs.existsSync(this.settingsFile)) {
                const raw = fs.readFileSync(this.settingsFile, 'utf-8');
                const parsed = JSON.parse(raw);
                return { ...DEFAULT_SYNC_SETTINGS, ...parsed.syncSettings };
            }
        }
        catch (e) { }
        return { ...DEFAULT_SYNC_SETTINGS };
    }
    saveSettings(appSettings, syncSettings) {
        try {
            const currentApp = this.getAppSettings();
            const currentSync = this.getSyncSettings();
            const updatedApp = { ...currentApp, ...appSettings };
            const updatedSync = { ...currentSync, ...syncSettings };
            fs.writeFileSync(this.settingsFile, JSON.stringify({ appSettings: updatedApp, syncSettings: updatedSync }, null, 2), 'utf-8');
        }
        catch (e) { }
    }
    getSessions() {
        try {
            if (fs.existsSync(this.sessionsFile)) {
                const raw = fs.readFileSync(this.sessionsFile, 'utf-8');
                return JSON.parse(raw);
            }
        }
        catch (e) { }
        return [];
    }
    saveSession(session) {
        try {
            const sessions = this.getSessions();
            const index = sessions.findIndex((s) => s.id === session.id);
            if (index >= 0) {
                sessions[index] = session;
            }
            else {
                sessions.push(session);
            }
            fs.writeFileSync(this.sessionsFile, JSON.stringify(sessions, null, 2), 'utf-8');
        }
        catch (e) { }
    }
    deleteSession(sessionId) {
        try {
            const sessions = this.getSessions();
            const filtered = sessions.filter((s) => s.id !== sessionId);
            fs.writeFileSync(this.sessionsFile, JSON.stringify(filtered, null, 2), 'utf-8');
            return true;
        }
        catch (e) {
            return false;
        }
    }
}
