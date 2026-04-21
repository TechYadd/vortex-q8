import React from 'react'

type ViewKey = 'home' | 'packs' | 'addons' | 'mods' | 'settings'

export default function Sidebar(props: {
  view: ViewKey
  onChange: (v: ViewKey) => void
  onManage: () => void
  downloadPct: number
}): React.ReactElement {
  const { view, onChange, onManage, downloadPct } = props

  const icon = (d: string) => (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false">
      <path d={d} fill="currentColor" />
    </svg>
  )

  return (
    <aside className="sidebar">
      <div className="brand">
        <div className="brandMark">{icon('M7.5 9.5a4.5 4.5 0 1 1 1.3 3.2l-2.4 2.4a1 1 0 0 1-1.4 0l-1.7-1.7a1 1 0 1 1 1.4-1.4l1 1 1.9-1.9A4.47 4.47 0 0 1 7.5 9.5Zm4.5-2.5a2.5 2.5 0 1 0 1.77.73A2.49 2.49 0 0 0 12 7Z')} </div>
        <div className="brandText">Vortex</div>
      </div>

      <nav className="nav">
        <button className={view === 'home' ? 'navItem active' : 'navItem'} onClick={() => onChange('home')}>
          <span className="navIcon">
            {icon(
              'M12 3.2 3.5 10.2a1 1 0 0 0 .64 1.78H6v7a1 1 0 0 0 1 1h3.5a.5.5 0 0 0 .5-.5V15a1 1 0 0 1 2 0v4.5a.5.5 0 0 0 .5.5H17a1 1 0 0 0 1-1v-7h1.86a1 1 0 0 0 .64-1.78L12 3.2Z'
            )}
          </span>
          Home
        </button>
        <button
          className={view === 'packs' ? 'navItem active' : 'navItem'}
          onClick={() => onChange('packs')}
        >
          <span className="navIcon">
            {icon('M4 6.5A2.5 2.5 0 0 1 6.5 4h11A2.5 2.5 0 0 1 20 6.5v11A2.5 2.5 0 0 1 17.5 20h-11A2.5 2.5 0 0 1 4 17.5v-11Zm3 .5a1 1 0 1 0 0 2h10a1 1 0 1 0 0-2H7Zm0 5a1 1 0 1 0 0 2h6a1 1 0 1 0 0-2H7Z')}
          </span>
          Graphics
        </button>
        <button
          className={view === 'addons' ? 'navItem active' : 'navItem'}
          onClick={() => onChange('addons')}
        >
          <span className="navIcon">
            {icon('M12 2a4 4 0 0 1 4 4v2h2a4 4 0 0 1 0 8h-2v2a4 4 0 0 1-8 0v-2H6a4 4 0 1 1 0-8h2V6a4 4 0 0 1 4-4Zm-2 6h4V6a2 2 0 1 0-4 0v2Zm4 8h-4v2a2 2 0 1 0 4 0v-2Zm4-6h-2v4h2a2 2 0 1 0 0-4ZM8 14v-4H6a2 2 0 1 0 0 4h2Z')}
          </span>
          Addons
        </button>
        <button className={view === 'mods' ? 'navItem active' : 'navItem'} onClick={() => onChange('mods')}>
          <span className="navIcon">
            {icon('M12 2a7 7 0 0 1 6.93 6H21a1 1 0 1 1 0 2h-2.07a7 7 0 0 1-3.16 4.74l1.5 2.6a1 1 0 1 1-1.74 1l-1.5-2.6a6.93 6.93 0 0 1-4.06 0l-1.5 2.6a1 1 0 0 1-1.74-1l1.5-2.6A7 7 0 0 1 5.07 10H3a1 1 0 1 1 0-2h2.07A7 7 0 0 1 12 2Zm0 2a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z')}
          </span>
          Mods
        </button>
        <button
          className={view === 'settings' ? 'navItem active' : 'navItem'}
          onClick={() => onChange('settings')}
        >
          <span className="navIcon">
            {icon('M12 2a1 1 0 0 1 1 1v.6a7.9 7.9 0 0 1 1.92.8l.42-.43a1 1 0 0 1 1.41 0l1.49 1.5a1 1 0 0 1 0 1.41l-.43.42c.33.6.6 1.24.8 1.92H21a1 1 0 1 1 0 2h-.6a7.9 7.9 0 0 1-.8 1.92l.43.42a1 1 0 0 1 0 1.41l-1.5 1.49a1 1 0 0 1-1.41 0l-.42-.43c-.6.33-1.24.6-1.92.8V21a1 1 0 1 1-2 0v-.6a7.9 7.9 0 0 1-1.92-.8l-.42.43a1 1 0 0 1-1.41 0l-1.49-1.5a1 1 0 0 1 0-1.41l.43-.42a7.9 7.9 0 0 1-.8-1.92H3a1 1 0 1 1 0-2h.6c.2-.68.47-1.32.8-1.92l-.43-.42a1 1 0 0 1 0-1.41l1.5-1.49a1 1 0 0 1 1.41 0l.42.43c.6-.33 1.24-.6 1.92-.8V3a1 1 0 0 1 1-1Zm0 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z')}
          </span>
          Settings
        </button>
      </nav>

      <div className="sidebarBottom">
        <div className="sidebarWidget">
          <div className="sidebarWidgetTop">
            <div className="sidebarWidgetIcon">{icon('M12 3a1 1 0 0 1 1 1v8.6l2.3-2.3a1 1 0 1 1 1.4 1.4l-4 4a1 1 0 0 1-1.4 0l-4-4a1 1 0 1 1 1.4-1.4L11 12.6V4a1 1 0 0 1 1-1Z')}</div>
            <div className="sidebarWidgetPct">{Math.max(0, Math.min(100, Math.round(downloadPct * 100)))}%</div>
          </div>
          <div className="sidebarWidgetBar">
            <div className="sidebarWidgetFill" style={{ width: `${Math.max(0, Math.min(1, downloadPct)) * 100}%` }} />
          </div>
        </div>
        <button className="primaryBtn" onClick={onManage}>
          Game Location
        </button>
      </div>
    </aside>
  )
}
