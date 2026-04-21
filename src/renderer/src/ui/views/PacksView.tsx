import { motion } from 'framer-motion'
import React, { useMemo } from 'react'
import type { AppConfig, InstallProgress } from '../../../../shared/types'
import TiltCard from '../components/TiltCard'
import type { Toast } from '../components/ToastHost'

function svgDataUri(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`
}

const PREVIEWS = {
  g1: svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700" viewBox="0 0 1200 700"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1e3a8a"/><stop offset="0.6" stop-color="#0ea5e9"/><stop offset="1" stop-color="#22c55e"/></linearGradient><linearGradient id="b" x1="0" y1="1" x2="1" y2="0"><stop offset="0" stop-color="#0b1220"/><stop offset="1" stop-color="#0b1220" stop-opacity="0"/></linearGradient></defs><rect width="1200" height="700" fill="url(#a)"/><circle cx="980" cy="160" r="110" fill="#fff" opacity=".16"/><path d="M0 520C180 430 300 470 420 510c140 46 250 44 360-16 130-70 220-76 420 18v188H0Z" fill="#0b1220" opacity=".75"/><path d="M0 560c170-70 320-60 440-20 160 54 290 44 420-20 160-78 230-60 340 10v170H0Z" fill="url(#b)" opacity=".95"/></svg>`
  ),
  g2: svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700" viewBox="0 0 1200 700"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0b1020"/><stop offset="0.55" stop-color="#111827"/><stop offset="1" stop-color="#4c1d95"/></linearGradient><radialGradient id="s" cx="65%" cy="35%" r="60%"><stop offset="0" stop-color="#a855f7" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><rect width="1200" height="700" fill="url(#a)"/><rect width="1200" height="700" fill="url(#s)"/><circle cx="340" cy="190" r="80" fill="#fff" opacity=".09"/><circle cx="380" cy="220" r="26" fill="#fff" opacity=".08"/><path d="M0 520c150-60 260-40 380 0 190 64 340 54 520-10 120-44 210-40 300 10v190H0Z" fill="#060a14" opacity=".85"/></svg>`
  ),
  g3: svgDataUri(
    `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="700" viewBox="0 0 1200 700"><defs><linearGradient id="a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#0ea5e9"/><stop offset="0.55" stop-color="#1d4ed8"/><stop offset="1" stop-color="#f43f5e"/></linearGradient><linearGradient id="b" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#0b1220" stop-opacity=".9"/><stop offset="1" stop-color="#0b1220" stop-opacity=".25"/></linearGradient></defs><rect width="1200" height="700" fill="url(#a)"/><rect y="320" width="1200" height="380" fill="url(#b)"/><g opacity=".55" fill="#0b1220"><rect x="170" y="290" width="70" height="220" rx="10"/><rect x="260" y="250" width="90" height="260" rx="10"/><rect x="370" y="310" width="80" height="200" rx="10"/><rect x="470" y="230" width="110" height="280" rx="10"/><rect x="600" y="300" width="70" height="210" rx="10"/><rect x="690" y="270" width="85" height="240" rx="10"/><rect x="790" y="320" width="70" height="190" rx="10"/></g></svg>`
  )
}

type PackUi = {
  badge: string
  tone: 'green' | 'purple' | 'pink'
  title: string
  description: string
  chips: string[]
  preview: string
  actionLabel: 'Activate' | 'Manage'
}

const PACK_UI: Record<string, PackUi> = {
  g1: {
    badge: 'STABLE',
    tone: 'green',
    title: 'G1 Pack',
    description: 'Balanced graphics pack optimized for all systems. Enhances competitive visibility.',
    chips: ['RealFX', 'Dynamic Weather', 'Natural Colors'],
    preview: PREVIEWS.g1,
    actionLabel: 'Activate'
  },
  g2: {
    badge: 'REALISTIC',
    tone: 'purple',
    title: 'G2 Pack',
    description: 'The perfect sweet spot. Adds cinematic depth of field, vibrant colors, and dynamic weather.',
    chips: ['HDR', 'Visuals', 'Advanced Reflections'],
    preview: PREVIEWS.g2,
    actionLabel: 'Manage'
  },
  g3: {
    badge: 'ULTRA',
    tone: 'pink',
    title: 'G3 Pack',
    description: 'Ultra-light visuals delivering crystal-clear quality and major performance improvements.',
    chips: ['High FPS', 'No Fog', 'Optimized'],
    preview: PREVIEWS.g3,
    actionLabel: 'Manage'
  }
}

function progressLabel(p: InstallProgress | undefined): string {
  if (!p) return 'Ready'
  if (p.phase === 'download') return 'Downloading…'
  if (p.phase === 'scan') return 'Scanning…'
  if (p.phase === 'backup') return 'Backing up…'
  if (p.phase === 'copy') return 'Installing…'
  if (p.phase === 'verify') return 'Verifying…'
  if (p.phase === 'done') return 'Done'
  return 'Working…'
}

export default function PacksView(props: {
  config: AppConfig
  progressByPack: Record<string, InstallProgress>
  onConfig: (c: AppConfig) => void
  onToast: (t: Omit<Toast, 'id'>) => void
  onManagePack: (packId: string) => void
}): React.ReactElement {
  const cards = useMemo(() => {
    if (props.config.packs.length === 0) {
      return (
        <div className="emptyState">
          <div className="emptyTitle">No graphics packs</div>
          <div className="emptySub">This build has no packs configured.</div>
        </div>
      )
    }

    return (
      <div className="gfxGrid">
        {props.config.packs.map((p, idx) => {
          const prog = props.progressByPack[p.id]
          const pct = prog && prog.total > 0 ? Math.min(1, prog.current / prog.total) : 0
          const ui =
            PACK_UI[p.id] ??
            ({
              badge: 'PACK',
              tone: 'purple',
              title: p.name,
              description: 'Choose the visual experience that suits your style.',
              chips: ['Enhanced', 'Optimized', 'Cinematic'],
              preview: idx % 3 === 0 ? PREVIEWS.g1 : idx % 3 === 1 ? PREVIEWS.g2 : PREVIEWS.g3,
              actionLabel: idx === 0 ? 'Activate' : 'Manage'
            } satisfies PackUi)
          return (
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(0.2, idx * 0.02), duration: 0.22 }}
            >
              <TiltCard className="packCard">
                <div className="gfxCard">
                  <div className="gfxPreview" style={{ backgroundImage: `url("${ui.preview}")` }}>
                    <div className={`gfxBadge tone-${ui.tone}`}>{ui.badge}</div>
                  </div>
                  <div className="gfxBody">
                    <div className="gfxTitle">{ui.title}</div>
                    <div className="gfxDesc">{ui.description}</div>
                    <div className="gfxChips">
                      {ui.chips.map((c) => (
                        <span key={c} className="gfxChip">
                          {c}
                        </span>
                      ))}
                    </div>
                    {prog && (
                      <div className="gfxProgress">
                        <div className="gfxProgressTop">
                          <div className="muted">{progressLabel(prog)}</div>
                          <div className="muted">{`${Math.min(prog.current, prog.total)}/${prog.total}`}</div>
                        </div>
                        <div className="bar">
                          <div className="barFill" style={{ width: `${pct * 100}%` }} />
                        </div>
                        <div className="packFile">{prog.currentFile ?? ''}</div>
                      </div>
                    )}
                  </div>
                  <div className="gfxFooter">
                    <button className="primaryBtn wideBtn" onClick={() => props.onManagePack(p.id)}>
                      {ui.actionLabel}
                    </button>
                  </div>
                </div>
              </TiltCard>
            </motion.div>
          )
        })}
      </div>
    )
  }, [props.config.packs, props.progressByPack])

  return (
    <div className="gfxPage">
      <div className="gfxTopRow">
        <div className="gfxTopLeft">
          <div className="pageTitle">Graphics Packs</div>
          <div className="pageSub">Choose the visual experience that suits your style</div>
        </div>
        <div className="gfxTopRight">
          <div className="gfxCountPill">
            <span className="gfxDot" />
            {props.config.packs.length} Available
          </div>
        </div>
      </div>
      {cards}
    </div>
  )
}
