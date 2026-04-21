import { AnimatePresence, motion } from 'framer-motion'
import React, { useEffect, useMemo, useState } from 'react'
import type { AppConfig, InstallProgress } from '../../../shared/types'
import HomeView from './views/HomeView'
import PacksView from './views/PacksView'
import SettingsView from './views/SettingsView'
import Sidebar from './components/Sidebar'
import ToastHost, { Toast } from './components/ToastHost'
import ManageModal from './components/ManageModal'

type ViewKey = 'home' | 'packs' | 'addons' | 'mods' | 'settings'

export default function App(): React.ReactElement {
  const [view, setView] = useState<ViewKey>('home')
  const [config, setConfig] = useState<AppConfig | null>(null)
  const [manageOpen, setManageOpen] = useState(false)
  const [manageMode, setManageMode] = useState<'location' | 'pack'>('location')
  const [managePackId, setManagePackId] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [progressByPack, setProgressByPack] = useState<Record<string, InstallProgress>>({})

  const pushToast = (t: Omit<Toast, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(16).slice(2)}`
    const next: Toast = { id, ...t }
    setToasts((prev) => [next, ...prev].slice(0, 4))
    window.setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 4500)
  }

  useEffect(() => {
    let mounted = true
    window.vortexQ8
      .getConfig()
      .then((c) => {
        if (mounted) setConfig(c)
      })
      .catch(() => {
        if (mounted) pushToast({ kind: 'error', title: 'Failed to load config' })
      })
    return () => {
      mounted = false
    }
  }, [])

  useEffect(() => {
    const off = window.vortexQ8.onInstallProgress((p) => {
      setProgressByPack((prev) => ({ ...prev, [p.packId]: p }))
    })
    return () => off()
  }, [])

  const applyGraphics = async () => {
    if (!config) return
    if (!config.installRoot) {
      pushToast({ kind: 'error', title: 'Set game location first', message: 'Click “Set Game Location”.' })
      return
    }
    const pack = config.packs[0]
    if (!pack) {
      pushToast({ kind: 'error', title: 'No graphics pack available' })
      return
    }
    const res = await window.vortexQ8.installPack(pack.id)
    if (res.ok) pushToast({ kind: 'success', title: 'Applied', message: res.message })
    else pushToast({ kind: 'error', title: 'Apply failed', message: res.message })
  }

  const downloadPct = useMemo(() => {
    const items = Object.values(progressByPack)
    const active = items.find((p) => p.total > 0 && p.phase !== 'done')
    if (!active) return 0
    return Math.max(0, Math.min(1, active.current / active.total))
  }, [progressByPack])

  const content = useMemo(() => {
    if (!config) return null
    if (view === 'home')
      return (
        <HomeView
          config={config}
          onOpenManage={() => {
            setManageMode('location')
            setManagePackId(null)
            setManageOpen(true)
          }}
          onApplyGraphics={applyGraphics}
        />
      )
    if (view === 'packs')
      return (
        <PacksView
          config={config}
          progressByPack={progressByPack}
          onConfig={setConfig}
          onToast={pushToast}
          onManagePack={(packId) => {
            setManageMode('pack')
            setManagePackId(packId)
            setManageOpen(true)
          }}
        />
      )
    if (view === 'addons')
      return (
        <div className="panel">
          <div className="pageTitle">Addons</div>
          <div className="pageSub">Coming soon.</div>
        </div>
      )
    if (view === 'mods')
      return (
        <div className="panel">
          <div className="pageTitle">Mods</div>
          <div className="pageSub">Coming soon.</div>
        </div>
      )
    return (
      <SettingsView
        config={config}
        onConfig={setConfig}
        onToast={pushToast}
      />
    )
  }, [applyGraphics, config, progressByPack, view])

  return (
    <div className="appShell">
      <div className="bgGlow" />
      <Sidebar
        view={view}
        onChange={setView}
        onManage={() => {
          setManageMode('location')
          setManagePackId(null)
          setManageOpen(true)
        }}
        downloadPct={downloadPct}
      />
      <main className="mainPane">
        <header className="topBar">
          <div className="topBarTitle">Vortex Q8</div>
          <div className="topBarRight">
            <button
              className="ghostBtn"
              onClick={() => {
                setManageMode('location')
                setManagePackId(null)
                setManageOpen(true)
              }}
            >
              Game Location
            </button>
          </div>
        </header>
        <div className="contentPane">
          <AnimatePresence mode="wait">
            <motion.div
              key={view}
              initial={{ opacity: 0, y: 14, filter: 'blur(8px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              exit={{ opacity: 0, y: -10, filter: 'blur(10px)' }}
              transition={{ duration: 0.28, ease: [0.2, 0.9, 0.2, 1] }}
              className="viewHost"
            >
              {content}
            </motion.div>
          </AnimatePresence>
        </div>
      </main>
      <ToastHost toasts={toasts} />
      {config && (
        <ManageModal
          open={manageOpen}
          onClose={() => setManageOpen(false)}
          mode={manageMode}
          packId={managePackId ?? undefined}
          packName={managePackId ? config.packs.find((p) => p.id === managePackId)?.name : undefined}
          config={config}
          onConfig={setConfig}
          onToast={pushToast}
          onGoSettings={() => setView('settings')}
          onGoPacks={() => setView('packs')}
        />
      )}
    </div>
  )
}
