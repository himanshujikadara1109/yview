# Multi Browser Controller — 100 Embedded Browser Desktop App

**Multi Browser Controller** is a high-performance desktop application built with **Electron.js**, **React**, **TypeScript**, **Tailwind CSS**, and **Zustand**.

It allows managing and running **up to 100 independent embedded browser instances (`WebContentsView`)** inside a single Electron window, with real-time **Master-to-Slave action synchronization**, multi-strategy DOM element target resolution, command concurrency pool, session isolation, grouping, preset saving, and real-time command logging.

---

## 🌟 Key Architecture & Capabilities

1. **Embedded WebContentsView Architecture**:
   - Uses Electron's modern `WebContentsView` API (replacing deprecated `BrowserView`).
   - All 100 browsers run directly embedded inside the single Electron window.
   - Zero external Google Chrome dependencies.

2. **Session Isolation**:
   - Each browser instance operates in an isolated session partition (`persist:browser-1` .. `persist:browser-100` or temporary memory partitions).
   - Cookies, localStorage, sessionStorage, and cache are completely isolated per browser instance.

3. **Master-to-Slave Action Synchronization**:
   - Select 1 browser as **MASTER** (`⭐ MASTER`).
   - User actions performed in the Master browser (Clicks, Double Clicks, Text Inputs, Keys, Scroll, Navigation, Back/Forward, Reload) are normalized and replicated across selected Slave browsers.
   - **No Pixel Mirroring**: Executes real DOM actions on independent slave web contents.

4. **Multi-Strategy Element Resolution Cascade**:
   When replicating an action on Slave web contents, targets are resolved using a 7-step fallback cascade:
   1. Stable Element ID (`#id`)
   2. Data attributes (`[data-testid=...]`, `[data-id=...]`)
   3. Element `name` attribute
   4. ARIA `role` & accessible label
   5. CSS selector path
   6. Unique XPath query
   7. Relative viewport X/Y coordinates fallback

5. **Command Queue & Concurrency Pool**:
   - Executes slave commands in parallel worker batches (configurable limit: 5, 10, 20, 50, 100, default: 10).
   - Automatic retry engine for failed slave browser actions.

6. **Flexible Grid Layout (Up to 10x10)**:
   - Configurable grid column layouts (1, 2, 3, 4, 5, 6, 8, 10 columns for 100 browsers).
   - Dynamic bounds calculation engine syncing React tile coordinates to Electron `WebContentsView` bounds.
   - Expanded View Modal: double-click or expand any tile into a high-res browser view.

7. **Security & Sensitive Field Protection**:
   - Automatically detects and masks password fields, credit card numbers, CVVs, and OTP fields from being captured or replicated.
   - Secure IPC with `contextIsolation: true` and `nodeIntegration: false`.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: v18.0.0 or higher
- **npm**: v9.0.0 or higher

### Installation

```bash
# Clone or open directory
cd d:/YTSUBSOFT

# Install dependencies
npm install
```

### Development Mode

Run the React dev server and Electron desktop app concurrently with hot reloading:

```bash
npm run dev
```

### Run Unit Tests

Execute Vitest unit tests for the command queue concurrency and action resolution engine:

```bash
npm run test
```

### Production Build

Compile the React frontend bundle (`dist/`) and Electron TypeScript main process (`dist-electron/`):

```bash
npm run build
```

Launch the built production app:

```bash
npm start
```

---

## 📂 Project Structure

```text
d:/YTSUBSOFT/
├── electron/
│   ├── main.ts                       # Main process window lifecycle & IPC registration
│   ├── preload.ts                    # ContextBridge secure IPC bridge
│   ├── browser/
│   │   ├── BrowserInstance.ts        # Embedded WebContentsView instance wrapper
│   │   └── BrowserManager.ts         # Pool manager for up to 100 browsers
│   ├── synchronization/
│   │   ├── ActionCapture.ts          # Master DOM injection & element resolver generator
│   │   ├── ActionSyncEngine.ts       # Master-to-slave action router
│   │   └── CommandQueue.ts           # Concurrency pool & retry manager
│   ├── database/
│   │   └── sessionStore.ts           # Storage for sessions, groups, and settings
│   └── types/
│       └── ipc.ts                    # Shared IPC type definitions
├── src/
│   ├── components/
│   │   ├── Header/                   # Top action bar, metrics, global nav, sync toggle
│   │   ├── Sidebar/                  # Navigation tabs
│   │   ├── BrowserCard/              # Individual tile with Master badge & controls
│   │   ├── BrowserGrid/              # Dynamic grid & bounds calculator
│   │   └── ExpandedBrowserModal/     # High-res single browser modal
│   ├── pages/
│   │   ├── Dashboard.tsx             # Control center & health KPIs
│   │   ├── Browsers.tsx              # Browser grid view
│   │   ├── Groups.tsx                # Browser grouping
│   │   ├── Sessions.tsx              # Save/load setup presets
│   │   ├── SyncPanel.tsx             # Granular event filters & target modes
│   │   ├── Logs.tsx                  # Real-time command log table
│   │   └── Settings.tsx              # Concurrency tuning & security masking
│   ├── store/                        # Zustand state stores
│   ├── types/                        # Frontend TypeScript definitions
│   └── App.tsx                       # Main application entry point
├── tests/
│   └── CommandQueue.test.ts          # Automated unit tests
├── package.json
├── vite.config.ts
├── tsconfig.json
├── tsconfig.electron.json
└── README.md
```
