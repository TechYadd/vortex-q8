import { AnimatePresence, motion } from 'framer-motion'
import React, { useMemo, useState } from 'react'
import type { AppConfig } from '../../../../shared/types'
import type { Toast } from './ToastHost'

export default function ManageModal(props: {
  open: boolean
  onClose: () => void
  mode: 'location' | 'pack'
  packId?: string
  packName?: string
  config: AppConfig
  onConfig: (c: AppConfig) => void
  onToast: (t: Omit<Toast, 'id'>) => void
  onGoSettings: () => void
  onGoPacks: () => void
}): React.ReactElement {
  const { open, onClose, config, onConfig } = props
  const [busy, setBusy] = useState<string | null>(null)

  const header = useMemo(() => {
    if (props.mode === 'pack') {
      return {
        title: `Manage ${props.packName ?? 'Pack'}`,
        sub: 'Choose an action below'
      }
    }
    return {
      title: 'Game Location',
      sub: 'Select your FiveM data folder once.'
    }
  }, [props.mode, props.packName])

  const browse = async () => {
    const folder = await window.vortexQ8.selectFolder()
    if (!folder) return
    const next = await window.vortexQ8.setInstallRoot(folder)
    onConfig(next)
    props.onToast({ kind: 'success', title: 'Game location saved' })
  }

  const browseGta = async () => {
    const folder = await window.vortexQ8.selectFolder()
    if (!folder) return
    const next = await window.vortexQ8.setGtaRoot(folder)
    onConfig(next)
    props.onToast({ kind: 'success', title: 'GTA V location saved' })
  }

  const clean = async () => {
    if (!props.packId) return
    setBusy('clean')
    try {
      const res = await window.vortexQ8.cleanPack(props.packId)
      if (res.ok) props.onToast({ kind: 'success', title: 'Cleaned', message: res.message })
      else props.onToast({ kind: 'error', title: 'Clean failed', message: res.message })
    } finally {
      setBusy(null)
    }
  }

  const install = async () => {
    if (!props.packId) return
    setBusy('install')
    try {
      const res = await window.vortexQ8.installPack(props.packId)
      if (res.ok) props.onToast({ kind: 'success', title: 'Installed', message: res.message })
      else props.onToast({ kind: 'error', title: 'Install failed', message: res.message })
    } finally {
      setBusy(null)
    }
  }

  const installLauncher = async () => {
    setBusy('launcher')
    try {
      const res = await window.vortexQ8.installLauncher()
      if (res.ok) props.onToast({ kind: 'success', title: 'Launcher', message: res.message })
      else props.onToast({ kind: 'error', title: 'Launcher failed', message: res.message })
    } finally {
      setBusy(null)
    }
  }

  const reshade = async () => {
    setBusy('reshade')
    try {
      const res = await window.vortexQ8.installReshade()
      if (res.ok) props.onToast({ kind: 'success', title: 'Reshade', message: res.message })
      else props.onToast({ kind: 'error', title: 'Reshade failed', message: res.message })
    } finally {
      setBusy(null)
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          className="modalOverlay"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onClose()
          }}
        >
          <motion.div
            className="modalCard"
            initial={{ opacity: 0, y: 18, scale: 0.98, rotateX: -6 }}
            animate={{ opacity: 1, y: 0, scale: 1, rotateX: 0 }}
            exit={{ opacity: 0, y: 10, scale: 0.98, rotateX: 6 }}
            transition={{ duration: 0.22, ease: [0.2, 0.9, 0.2, 1] }}
          >
            <div className="modalHeader">
              <div>
                <div className="modalTitle">{header.title}</div>
                <div className="modalSub">{header.sub}</div>
              </div>
              <button className="iconBtn" onClick={onClose} aria-label="Close">
                ×
              </button>
            </div>

            <div className="modalSection">
              <div className="row">
                <div className="rowText">
                  <div className="rowTitle">Game location</div>
                  <div className="rowSub">{config.installRoot ?? 'Not set'}</div>
                </div>
                <button className="ghostBtn" onClick={browse}>
                  Browse
                </button>
              </div>

              {props.mode === 'pack' ? (
                <div className="row" style={{ marginTop: 10 }}>
                  <div className="rowText">
                    <div className="rowTitle">GTA V location</div>
                    <div className="rowSub">{config.gtaRoot ?? 'Not set'}</div>
                  </div>
                  <button className="ghostBtn" onClick={browseGta}>
                    Browse
                  </button>
                </div>
              ) : null}
            </div>

            {props.mode === 'pack' ? (
              <div className="modalSection" style={{ paddingTop: 0 }}>
                <div className="manageActions">
                  <button className="manageActionBtn" onClick={clean} disabled={busy !== null}>
                    Clean Current Graphics File (Recommended)
                  </button>
                  <button className="manageActionBtn accent" onClick={install} disabled={busy !== null}>
                    Download and Install Graphics
                  </button>
                  <button className="manageActionBtn" onClick={installLauncher} disabled={busy !== null}>
                    Install Launcher
                  </button>
                  <button className="manageActionBtn" onClick={reshade} disabled={busy !== null}>
                    Activate Reshade
                  </button>
                </div>
              </div>
            ) : (
              <div className="modalActions">
                <button
                  className="actionBtn secondary"
                  onClick={() => {
                    props.onGoSettings()
                    onClose()
                  }}
                >
                  Open Settings
                </button>
                <button
                  className="actionBtn secondary"
                  onClick={() => {
                    props.onGoPacks()
                    onClose()
                  }}
                >
                  Open Graphics
                </button>
              </div>
            )}
          </motion.div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  )
}
