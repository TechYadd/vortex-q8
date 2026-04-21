import { AnimatePresence, motion } from 'framer-motion'
import React from 'react'

export type ToastKind = 'success' | 'error' | 'info'

export type Toast = {
  id: string
  kind: ToastKind
  title: string
  message?: string
}

export default function ToastHost(props: { toasts: Toast[] }): React.ReactElement {
  return (
    <div className="toastHost">
      <AnimatePresence>
        {props.toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: 14, scale: 0.98, filter: 'blur(8px)' }}
            animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, y: -10, scale: 0.98, filter: 'blur(10px)' }}
            transition={{ duration: 0.22 }}
            className={`toast ${t.kind}`}
          >
            <div className="toastTitle">{t.title}</div>
            {t.message ? <div className="toastMsg">{t.message}</div> : null}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}

