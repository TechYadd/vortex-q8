import React, { useMemo, useRef, useState } from 'react'

export default function TiltCard(props: {
  className?: string
  children: React.ReactNode
}): React.ReactElement {
  const ref = useRef<HTMLDivElement | null>(null)
  const [tilt, setTilt] = useState({ rx: 0, ry: 0 })

  const style = useMemo<React.CSSProperties>(
    () => ({
      transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg) translateZ(0)`,
      transition: 'transform 120ms ease'
    }),
    [tilt]
  )

  return (
    <div
      ref={ref}
      className={props.className ?? 'tiltCard'}
      style={style}
      onMouseMove={(e) => {
        const el = ref.current
        if (!el) return
        const r = el.getBoundingClientRect()
        const px = (e.clientX - r.left) / r.width
        const py = (e.clientY - r.top) / r.height
        const ry = (px - 0.5) * 10
        const rx = -(py - 0.5) * 8
        setTilt({ rx, ry })
      }}
      onMouseLeave={() => setTilt({ rx: 0, ry: 0 })}
    >
      {props.children}
    </div>
  )
}

