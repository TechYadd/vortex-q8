import { motion } from 'framer-motion'
import React from 'react'
import type { AppConfig } from '../../../../shared/types'

export default function HomeView(props: {
  config: AppConfig
  onOpenManage: () => void
  onApplyGraphics: () => void
}): React.ReactElement {
  return (
    <div className="homeGrid">
      <motion.div
        className="heroCard"
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.26 }}
      >
        <div className="heroTop">
          <div className="heroTag">FiveM Graphics Installer</div>
          <div className="heroTitle">Apply graphics in one click</div>
          <div className="heroSub">
            Validates paths and automatically backs up files before overwriting.
          </div>
        </div>

        <div className="heroMeta">
          <div className="metaRow">
            <div className="metaKey">Game location</div>
            <div className="metaVal">{props.config.installRoot ?? 'Not set'}</div>
          </div>
          <div className="metaRow">
            <div className="metaKey">Graphics packs</div>
            <div className="metaVal">{props.config.packs.length}</div>
          </div>
          <div className="metaRow">
            <div className="metaKey">Remote packs</div>
            <div className="metaVal">{props.config.packs.filter(x => x.source.kind === 'remote').length}</div>
          </div>
        </div>

        <div className="heroActions">
          <button className="primaryBtn" onClick={props.onOpenManage}>
            Set Game Location
          </button>
          <button className="ghostBtn" onClick={props.onApplyGraphics}>
            Apply Graphics
          </button>
        </div>
      </motion.div>

      <div className="infoStrip">
        <div className="infoItem">
          <div className="infoTitle">Backup</div>
          <div className="infoText">Automatically backs up overwritten files.</div>
        </div>
        <div className="infoItem">
          <div className="infoTitle">Safe Paths</div>
          <div className="infoText">Blocks zip path traversal and writes only inside your selected folder.</div>
        </div>
        <div className="infoItem">
          <div className="infoTitle">Encrypted Packs</div>
          <div className="infoText">Supports .vpack (AES-256-GCM) with a Content Key.</div>
        </div>
      </div>
    </div>
  )
}
