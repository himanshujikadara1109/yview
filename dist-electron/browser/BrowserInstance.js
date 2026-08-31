import { WebContentsView, session } from 'electron';
import { generateSlaveExecutionScript, MASTER_CAPTURE_SCRIPT } from '../synchronization/ActionCapture.js';
export class BrowserInstance {
    id;
    index;
    partition;
    view = null;
    status = 'creating';
    url = 'https://www.youtube.com';
    title = 'New Tab';
    isMaster = false;
    isSelected = true;
    groupId;
    bounds = { x: 0, y: 0, width: 300, height: 200 };
    isVisible = true;
    location;
    proxy;
    userProfile;
    onStateChangeCallback;
    onMasterEventCallback;
    constructor(id, index, partition, initialUrl = 'https://www.youtube.com', location, proxy, userProfile, onStateChange, onMasterEvent) {
        this.id = id;
        this.index = index;
        this.partition = partition;
        this.url = initialUrl;
        this.location = location;
        this.proxy = proxy;
        this.userProfile = userProfile;
        this.onStateChangeCallback = onStateChange;
        this.onMasterEventCallback = onMasterEvent;
        this.initView();
    }
    initView() {
        try {
            const sess = session.fromPartition(this.partition);
            // Auto approve geolocation permission
            sess.setPermissionRequestHandler((webContents, permission, callback) => {
                callback(true);
            });
            // Apply initial Proxy if configured
            if (this.proxy && this.proxy.enabled) {
                const scheme = this.proxy.type || 'http';
                const proxyRules = `${scheme}://${this.proxy.host}:${this.proxy.port}`;
                sess.setProxy({ proxyRules }).catch(() => { });
            }
            this.view = new WebContentsView({
                webPreferences: {
                    partition: this.partition,
                    contextIsolation: true,
                    nodeIntegration: false,
                    sandbox: true
                }
            });
            const wc = this.view.webContents;
            try {
                wc.setMaxListeners(50);
            }
            catch (e) { }
            // Handle Proxy Authentication
            wc.on('login', (event, authenticationResponseDetails, authInfo, callback) => {
                if (this.proxy && this.proxy.username && this.proxy.password) {
                    event.preventDefault();
                    callback(this.proxy.username, this.proxy.password);
                }
            });
            wc.on('did-start-loading', () => {
                this.status = 'loading';
                this.notifyChange();
            });
            wc.on('did-finish-load', () => {
                this.status = 'running';
                this.url = wc.getURL();
                this.title = wc.getTitle() || 'Browser ' + (this.index + 1);
                // Apply CDP Geolocation Override if available
                if (this.location && wc.debugger) {
                    try {
                        if (!wc.debugger.isAttached()) {
                            wc.debugger.attach('1.3');
                        }
                        wc.debugger.sendCommand('Emulation.setGeolocationOverride', {
                            latitude: this.location.latitude,
                            longitude: this.location.longitude,
                            accuracy: 50
                        }).catch(() => { });
                    }
                    catch (e) { }
                }
                this.injectScripts();
                this.notifyChange();
            });
            wc.on('dom-ready', () => {
                this.injectScripts();
            });
            wc.on('did-frame-finish-load', () => {
                this.injectScripts();
            });
            wc.on('did-fail-load', (_, errorCode, errorDescription) => {
                if (errorCode !== -3) { // Ignore aborted navigation
                    this.status = 'error';
                    this.notifyChange();
                }
            });
            wc.on('page-title-updated', (_, title) => {
                this.title = title;
                this.notifyChange();
            });
            wc.on('did-navigate', (_, newUrl) => {
                this.url = newUrl;
                this.notifyChange();
                if (this.isMaster && this.onMasterEventCallback) {
                    this.onMasterEventCallback({ type: 'navigate', url: newUrl });
                }
            });
            wc.on('did-navigate-in-page', (_, newUrl) => {
                this.url = newUrl;
                this.notifyChange();
                if (this.isMaster && this.onMasterEventCallback) {
                    this.onMasterEventCallback({ type: 'navigate', url: newUrl });
                }
            });
            wc.on('render-process-gone', (_, details) => {
                this.status = 'crashed';
                this.notifyChange();
            });
            // Load initial URL
            wc.loadURL(this.url).catch(() => {
                this.status = 'error';
                this.notifyChange();
            });
        }
        catch (err) {
            this.status = 'error';
            this.notifyChange();
        }
    }
    setMaster(isMaster, maskSensitive = true) {
        this.isMaster = isMaster;
        if (this.view && !this.view.webContents.isDestroyed()) {
            if (isMaster) {
                this.view.webContents.executeJavaScript(`
          window.__mbcMaskSensitive = ${maskSensitive};
          ${MASTER_CAPTURE_SCRIPT}
        `).catch(() => { });
            }
        }
        this.notifyChange();
    }
    injectScripts() {
        if (!this.view || this.view.webContents.isDestroyed())
            return;
        const wc = this.view.webContents;
        // Inject Geolocation Override Script
        if (this.location) {
            const geoScript = `
        (function() {
          if (window.__mbcGeoOverride) return;
          window.__mbcGeoOverride = true;

          const lat = ${this.location.latitude};
          const lng = ${this.location.longitude};

          const mockPos = {
            coords: {
              latitude: lat,
              longitude: lng,
              accuracy: 25,
              altitude: null,
              altitudeAccuracy: null,
              heading: null,
              speed: null
            },
            timestamp: Date.now()
          };

          try {
            if (navigator.geolocation) {
              navigator.geolocation.getCurrentPosition = function(success) {
                if (typeof success === 'function') {
                  setTimeout(function() { success({ ...mockPos, timestamp: Date.now() }); }, 5);
                }
              };
              navigator.geolocation.watchPosition = function(success) {
                if (typeof success === 'function') {
                  setTimeout(function() { success({ ...mockPos, timestamp: Date.now() }); }, 5);
                }
                return Math.floor(Math.random() * 10000);
              };
            }
          } catch(e) {}
        })();
      `;
            wc.executeJavaScript(geoScript).catch(() => { });
        }
        if (this.isMaster) {
            wc.executeJavaScript(MASTER_CAPTURE_SCRIPT).catch(() => { });
        }
    }
    async navigate(newUrl) {
        if (!this.view || this.view.webContents.isDestroyed())
            return false;
        let targetUrl = newUrl.trim();
        if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
            targetUrl = 'https://' + targetUrl;
        }
        this.url = targetUrl;
        this.status = 'loading';
        this.notifyChange();
        if (this.isMaster && this.onMasterEventCallback) {
            this.onMasterEventCallback({ type: 'navigate', url: targetUrl });
        }
        try {
            await this.view.webContents.loadURL(targetUrl);
            return true;
        }
        catch (err) {
            this.status = 'error';
            this.notifyChange();
            return false;
        }
    }
    async reload() {
        if (!this.view || this.view.webContents.isDestroyed())
            return false;
        this.status = 'loading';
        this.notifyChange();
        if (this.isMaster && this.onMasterEventCallback) {
            this.onMasterEventCallback({ type: 'reload' });
        }
        this.view.webContents.reload();
        return true;
    }
    async goBack() {
        if (!this.view || this.view.webContents.isDestroyed())
            return false;
        if (this.view.webContents.navigationHistory.canGoBack()) {
            if (this.isMaster && this.onMasterEventCallback) {
                this.onMasterEventCallback({ type: 'back' });
            }
            this.view.webContents.navigationHistory.goBack();
            return true;
        }
        return false;
    }
    async goForward() {
        if (!this.view || this.view.webContents.isDestroyed())
            return false;
        if (this.view.webContents.navigationHistory.canGoForward()) {
            if (this.isMaster && this.onMasterEventCallback) {
                this.onMasterEventCallback({ type: 'forward' });
            }
            this.view.webContents.navigationHistory.goForward();
            return true;
        }
        return false;
    }
    async executeCommand(command) {
        if (!this.view || this.view.webContents.isDestroyed() || this.status === 'closed' || this.status === 'crashed') {
            return { success: false, error: `Browser ${this.id} is not active` };
        }
        if (command.type === 'navigate' && command.url) {
            const ok = await this.navigate(command.url);
            return { success: ok };
        }
        if (command.type === 'reload') {
            const ok = await this.reload();
            return { success: ok };
        }
        if (command.type === 'back') {
            const ok = await this.goBack();
            return { success: ok };
        }
        if (command.type === 'forward') {
            const ok = await this.goForward();
            return { success: ok };
        }
        // DOM actions
        const script = generateSlaveExecutionScript(JSON.stringify(command));
        try {
            const res = await this.view.webContents.executeJavaScript(script);
            return res || { success: true };
        }
        catch (err) {
            return { success: false, error: err.message || String(err) };
        }
    }
    setBounds(bounds) {
        this.bounds = bounds;
        if (this.view && !this.view.webContents.isDestroyed()) {
            // Ensure positive dimensions
            const w = Math.max(10, Math.floor(bounds.width));
            const h = Math.max(10, Math.floor(bounds.height));
            const x = Math.floor(bounds.x);
            const y = Math.floor(bounds.y);
            this.view.setBounds({ x, y, width: w, height: h });
        }
    }
    setVisible(visible) {
        this.isVisible = visible;
        if (this.view && !this.view.webContents.isDestroyed()) {
            // Note: WebContentsView visibility can be controlled by parent view or adjusting bounds
        }
    }
    async restart() {
        if (this.view && !this.view.webContents.isDestroyed()) {
            try {
                this.view.webContents.close();
            }
            catch (e) { }
        }
        this.view = null;
        this.status = 'creating';
        this.notifyChange();
        this.initView();
        return true;
    }
    async setProxy(proxyConfig) {
        this.proxy = proxyConfig || undefined;
        const sess = session.fromPartition(this.partition);
        if (proxyConfig && proxyConfig.enabled && proxyConfig.host && proxyConfig.port) {
            const scheme = proxyConfig.type || 'http';
            const proxyRules = `${scheme}://${proxyConfig.host}:${proxyConfig.port}`;
            try {
                await sess.setProxy({ proxyRules });
            }
            catch (e) { }
        }
        else {
            try {
                await sess.setProxy({ proxyRules: '' });
            }
            catch (e) { }
        }
        this.notifyChange();
        return true;
    }
    async autoFillUserCredentials() {
        if (!this.view || this.view.webContents.isDestroyed() || !this.userProfile)
            return false;
        const prof = this.userProfile;
        const script = `
      (function() {
        const profile = ${JSON.stringify(prof)};

        function setVal(el, val) {
          if (!el || !val) return false;
          try {
            const prototype = el.tagName === 'TEXTAREA' ? window.HTMLTextAreaElement.prototype : window.HTMLInputElement.prototype;
            const descriptor = Object.getOwnPropertyDescriptor(prototype, 'value');
            if (descriptor && descriptor.set) {
              descriptor.set.call(el, val);
            } else {
              el.value = val;
            }
            el.dispatchEvent(new Event('input', { bubbles: true }));
            el.dispatchEvent(new Event('change', { bubbles: true }));
            return true;
          } catch(e) {
            el.value = val;
            return true;
          }
        }

        let filledAny = false;

        // 1. Email / Username Field
        const userSelectors = [
          'input[type="email"]',
          'input[name*="user"]',
          'input[name*="email"]',
          'input[name*="login"]',
          'input[id*="user"]',
          'input[id*="email"]',
          'input[id*="login"]',
          'input[placeholder*="Email" i]',
          'input[placeholder*="Username" i]',
          'input[placeholder*="Phone" i]',
          'input[type="text"]'
        ];

        let userInput = null;
        for (const sel of userSelectors) {
          const el = document.querySelector(sel);
          if (el && el.type !== 'password' && el.type !== 'hidden') {
            userInput = el;
            break;
          }
        }

        if (userInput) {
          const valToSet = (userInput.type === 'email' || (userInput.name && userInput.name.includes('email'))) ? profile.email : profile.username;
          if (setVal(userInput, valToSet)) filledAny = true;
        }

        // 2. Password Field
        const passSelectors = [
          'input[type="password"]',
          'input[name*="pass"]',
          'input[id*="pass"]',
          'input[placeholder*="Password" i]'
        ];

        let passInput = null;
        for (const sel of passSelectors) {
          const el = document.querySelector(sel);
          if (el) {
            passInput = el;
            break;
          }
        }

        if (passInput) {
          if (setVal(passInput, profile.password)) filledAny = true;
        }

        // 3. Full Name field
        const nameSelectors = [
          'input[name*="first_name"]',
          'input[name*="fullname"]',
          'input[name*="name"]',
          'input[placeholder*="Full Name" i]',
          'input[placeholder*="First Name" i]'
        ];
        for (const sel of nameSelectors) {
          const el = document.querySelector(sel);
          if (el && el !== userInput) {
            setVal(el, profile.fullName);
            filledAny = true;
            break;
          }
        }

        return filledAny;
      })();
    `;
        try {
            const res = await this.view.webContents.executeJavaScript(script);
            return Boolean(res);
        }
        catch (e) {
            return false;
        }
    }
    async autoLoginYouTube() {
        return false;
    }
    async autoCreateGoogleAccount() {
        return false;
    }
    setUserProfile(profile) {
        this.userProfile = profile;
        this.notifyChange();
    }
    getInfo() {
        const wc = this.view && !this.view.webContents.isDestroyed() ? this.view.webContents : null;
        return {
            id: this.id,
            index: this.index,
            url: this.url,
            title: this.title,
            status: this.status,
            isMaster: this.isMaster,
            isSelected: this.isSelected,
            groupId: this.groupId,
            partition: this.partition,
            bounds: this.bounds,
            canGoBack: wc ? wc.navigationHistory.canGoBack() : false,
            canGoForward: wc ? wc.navigationHistory.canGoForward() : false,
            location: this.location,
            proxy: this.proxy,
            userProfile: this.userProfile
        };
    }
    destroy() {
        this.status = 'closed';
        this.notifyChange();
        if (this.view && !this.view.webContents.isDestroyed()) {
            try {
                // Destroy webContents
                this.view.webContents.destroy();
            }
            catch (e) { }
        }
        this.view = null;
    }
    notifyChange() {
        if (this.onStateChangeCallback) {
            this.onStateChangeCallback(this);
        }
    }
}
