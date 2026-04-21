import React, { useState } from 'react'
import type { AppConfig } from '../../../../shared/types'
import type { Toast } from '../components/ToastHost'

export default function SettingsView(props: {
  config: AppConfig
  onConfig: (c: AppConfig) => void
  onToast: (t: Omit<Toast, 'id'>) => void
}): React.ReactElement {
  const [contentKey, setContentKey] = useState(props.config.contentKey ?? '')
  const [accessCode, setAccessCode] = useState(props.config.accessCode ?? '')
  const [reveal, setReveal] = useState(false)

  const browse = async () => {
    const folder = await window.vortexQ8.selectFolder()
    if (!folder) return
    const next = await window.vortexQ8.setInstallRoot(folder)
    props.onConfig(next)
    props.onToast({ kind: 'success', title: 'Game location saved' })
  }

  const browseGta = async () => {
    const folder = await window.vortexQ8.selectFolder()
    if (!folder) return
    const next = await window.vortexQ8.setGtaRoot(folder)
    props.onConfig(next)
    props.onToast({ kind: 'success', title: 'GTA V location saved' })
  }

  const saveKey = async () => {
    const next = await window.vortexQ8.setContentKey(contentKey.trim().length ? contentKey.trim() : null)
    props.onConfig(next)
    props.onToast({ kind: 'success', title: 'Content Key saved' })
  }

  const saveCode = async () => {
    const next = await window.vortexQ8.setAccessCode(accessCode.trim().length ? accessCode.trim() : null)
    props.onConfig(next)
    props.onToast({ kind: 'success', title: 'Access code saved' })
  }

  const toggleHide = async () => {
    const next = await window.vortexQ8.setHideInstalledFiles(!props.config.hideInstalledFiles)
    props.onConfig(next)
    props.onToast({
      kind: 'success',
      title: next.hideInstalledFiles ? 'Hide installed files: ON' : 'Hide installed files: OFF'
    })
  }

  return (
    <div className="settingsGrid">
      <div className="panel">
        <div className="panelTitle">General</div>

        <div className="row">
          <div className="rowText">
            <div className="rowTitle">Game location</div>
            <div className="rowSub">{props.config.installRoot ?? 'Not set'}</div>
          </div>
          <button className="ghostBtn" onClick={browse}>
            Browse
          </button>
        </div>

        <div className="row">
          <div className="rowText">
            <div className="rowTitle">GTA V location</div>
            <div className="rowSub">{props.config.gtaRoot ?? 'Not set'}</div>
          </div>
          <button className="ghostBtn" onClick={browseGta}>
            Browse
          </button>
        </div>

        <div className="row">
          <div className="rowText">
            <div className="rowTitle">Hide installed files</div>
            <div className="rowSub">
              {props.config.hideInstalledFiles
                ? 'Installed files will be marked Hidden (Windows only).'
                : 'Installed files will not be hidden.'}
            </div>
          </div>
          <button className="ghostBtn" onClick={toggleHide}>
            {props.config.hideInstalledFiles ? 'On' : 'Off'}
          </button>
        </div>
      </div>

      <div className="panel">
        <div className="panelTitle">Security</div>

        <div className="field" style={{ marginBottom: 10 }}>
          <div className="fieldLabel">Access code</div>
          <div className="fieldSub">Used for downloading remote packs that require authentication.</div>
          <div className="fieldRow">
            <input
              className="input"
              type="password"
              value={accessCode}
              onChange={(e) => setAccessCode(e.target.value)}
              placeholder="Enter code…"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
            />
            <button className="primaryBtn" onClick={saveCode}>
              Save
            </button>
          </div>
        </div>

        <div className="field">
          <div className="fieldLabel">Content Key</div>
          <div className="fieldSub">Required to install encrypted .vpack packs.</div>
          <div className="fieldRow">
            <input
              className="input"
              type={reveal ? 'text' : 'password'}
              value={contentKey}
              onChange={(e) => setContentKey(e.target.value)}
              placeholder="Enter your key…"
              spellCheck={false}
              autoCorrect="off"
              autoCapitalize="off"
            />
            <button className="ghostBtn" onClick={() => setReveal((v) => !v)}>
              {reveal ? 'Hide' : 'Show'}
            </button>
            <button className="primaryBtn" onClick={saveKey}>
              Save
            </button>
          </div>
          <div className="hint">
            Client-side apps cannot guarantee that files can never be extracted. For strongest protection,
            host packs on a server and download them only after authentication.
          </div>
        </div>
      </div>
    </div>
  )
}
