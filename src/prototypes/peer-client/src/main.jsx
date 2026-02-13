import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import './index.css'
import { installWebLocalBridge } from './services/webLocalBridge'

const isElectronRuntime =
    typeof navigator !== 'undefined' &&
    String(navigator.userAgent || '').includes('Electron')

if (typeof window !== 'undefined' && (!window.ccLocal || !isElectronRuntime)) {
    try {
        installWebLocalBridge({ force: !isElectronRuntime })
    } catch (err) {
        console.warn('Web local bridge init failed:', err)
    }
}

ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
        <App />
    </React.StrictMode>,
)

// Use contextBridge
if (window.ipcRenderer?.on) {
    window.ipcRenderer.on('main-process-message', (_event, message) => {
        console.log('Message from main process:', message)
    })
}
