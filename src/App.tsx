import { useEffect, useState } from 'react'
import { Activity } from './components/Activity'
import { FleetPage } from './components/FleetPage'
import { Icon } from './components/Icon'
import { MapPage } from './components/MapPage'
import { PassengersPage } from './components/PassengersPage'
import { navItems, useFleetVehicles } from './data'
import { VehicleMonitor } from './components/VehicleMonitor'
import { Vehicle } from './types'

const viewRoutes: Record<string, string> = {
  overview: 'Overview',
  fleet: 'Fleet',
  'live-map': 'Live map',
  passengers: 'Passengers',
}

function viewFromHash() {
  const route = window.location.hash.replace(/^#\/?/, '')
  return viewRoutes[route] ?? 'Overview'
}

function App() {
  const [activeNav, setActiveNav] = useState(viewFromHash)
  const [notice, setNotice] = useState(true)
  const [mapFullscreen, setMapFullscreen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [monitorVehicle, setMonitorVehicle] = useState<Vehicle | null>(null)
  const vehicles = useFleetVehicles()

  useEffect(() => {
    const syncViewFromHistory = () => {
      setActiveNav(viewFromHash())
      setMapFullscreen(false)
    }
    window.addEventListener('popstate', syncViewFromHistory)
    window.addEventListener('hashchange', syncViewFromHistory)
    if (!window.location.hash) window.history.replaceState(null, '', '#/overview')
    return () => {
      window.removeEventListener('popstate', syncViewFromHistory)
      window.removeEventListener('hashchange', syncViewFromHistory)
    }
  }, [])

  const navigateTo = (view: string) => {
    const route = Object.entries(viewRoutes).find(([, label]) => label === view)?.[0] ?? 'overview'
    if (viewFromHash() !== view) window.history.pushState(null, '', `#/${route}`)
    setActiveNav(view)
    setMapFullscreen(false)
  }

  return (
    <div className={`app-shell ${mapFullscreen ? 'map-fullscreen' : ''} ${sidebarCollapsed ? 'sidebar-collapsed' : ''}`}>
      {!mapFullscreen && <aside className="sidebar">
        <div className="brand"><div className="brand-mark">o</div><span>orbit</span><button className="sidebar-toggle" onClick={() => setSidebarCollapsed(!sidebarCollapsed)} aria-label={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}>{sidebarCollapsed ? '›' : '‹'}</button></div>
        <nav className="main-nav" aria-label="Main navigation">
          <p className="nav-label">Workspace</p>
          {navItems.map((item) => <button className={`nav-item ${activeNav === item.label ? 'active' : ''}`} onClick={() => navigateTo(item.label)} key={item.label}><Icon name={item.icon} />{item.label}{item.label === 'Fleet' && <span className="nav-count">{vehicles.length}</span>}</button>)}
          <p className="nav-label nav-label-spaced">Manage</p>
          <button className="nav-item"><Icon name="settings" />Settings</button>
          <button className="nav-item"><Icon name="help" />Help center</button>
        </nav>
        <div className="sidebar-footer"><div className="profile-avatar">OM</div><div><strong>Lojze Potrebuješ</strong><small>Control operator</small></div><Icon name="more" /></div>
      </aside>}

      <main className="content">
        {activeNav === 'Live map' ? <MapPage fullscreen={mapFullscreen} onFullscreenChange={setMapFullscreen} /> : activeNav === 'Fleet' ? <FleetPage /> : activeNav === 'Passengers' ? <PassengersPage /> : <Overview vehicles={vehicles} notice={notice} onDismissNotice={() => setNotice(false)} onOpenMap={() => navigateTo('Live map')} onOpenFleet={() => navigateTo('Fleet')} onOpenVehicleMonitor={() => setMonitorVehicle(vehicles.find((vehicle) => vehicle.state === 'Needs attention') ?? null)} />}
      </main>
      {monitorVehicle && <VehicleMonitor vehicle={monitorVehicle} onClose={() => setMonitorVehicle(null)} />}
    </div>
  )
}

function Overview({ vehicles, notice, onDismissNotice, onOpenMap, onOpenFleet, onOpenVehicleMonitor }: { vehicles: Vehicle[]; notice: boolean; onDismissNotice: () => void; onOpenMap: () => void; onOpenFleet: () => void; onOpenVehicleMonitor: () => void }) {
  return <div className="page">
    <div className="page-heading"><div><p className="eyebrow">Monday, 14 October 2024 <span className="live-dot" /> Live operations</p><h1>Good morning, Lojze <span>✦</span></h1><p className="subheading">Here’s what’s happening across your robotaxi network.</p></div><button className="primary-button"><Icon name="plus" />Add vehicle</button></div>
    {notice && vehicles.some((vehicle) => vehicle.state === 'Needs attention') && <div className="attention-banner"><div className="attention-icon"><Icon name="warning" /></div><div><strong>1 vehicle needs attention</strong><span>OR-165 has a low battery and is currently offline.</span></div><button onClick={onOpenVehicleMonitor}>View vehicle <Icon name="arrow" /></button><button className="close-button" onClick={onDismissNotice} aria-label="Dismiss">×</button></div>}

    <section className="metrics-grid">
      <div className="metric-card"><div className="metric-top"><span>Active vehicles</span><span className="metric-icon green-bg"><Icon name="car" /></span></div><strong>{vehicles.filter((vehicle) => vehicle.state === 'On trip').length} <small>/ {vehicles.length}</small></strong><div className="metric-foot positive">Currently driving <span>on the route</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Trips today</span><span className="metric-icon purple-bg"><Icon name="route" /></span></div><strong>247</strong><div className="metric-foot positive">↗ 12.1% <span>vs last week</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Avg. response time</span><span className="metric-icon orange-bg">◷</span></div><strong>4.2 <small>min</small></strong><div className="metric-foot positive">↘ 0.8 min <span>vs last week</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Customer rating</span><span className="metric-icon yellow-bg">★</span></div><strong>4.86 <small>/ 5</small></strong><div className="metric-foot neutral">→ 0.02 <span>vs last week</span></div></div>
    </section>

    <section className="dashboard-grid overview-grid">
      <div className="panel activity-panel"><div className="panel-heading"><div><h2>Recent activity</h2><p>Latest events from your fleet</p></div><button className="more-button" aria-label="More options"><Icon name="more" /></button></div><div className="activity-list"><Activity icon="green" title="Trip in progress" detail="OR-204 · Following the north loop" time="2 min ago" /><Activity icon="blue" title="Route checkpoint" detail="OR-204 · Ljubljana center" time="8 min ago" /><Activity icon="amber" title="Vehicle dispatched" detail="OR-204 · Ready for passenger" time="14 min ago" /><Activity icon="green" title="Trip completed" detail="OR-204 · Passenger dropped off" time="21 min ago" /></div><button className="view-all">View all activity <Icon name="arrow" /></button></div>
      <button className="panel map-panel overview-map-button" onClick={onOpenMap} aria-label="Open live map"><span className="overview-route route-one" /><span className="overview-route route-two" /><span className="overview-route route-three" /><span className="overview-node node-one" /><span className="overview-node node-two" /><span className="overview-node node-three" /><span className="overview-map-content"><span className="overview-map-label">FLEET OVERVIEW</span><span className="overview-map-title">See your network in motion</span><span className="overview-map-copy">Open the live map to monitor every vehicle</span><span className="overview-map-link">Open live map <Icon name="arrow" /></span></span></button>
    </section>

    <section className="panel fleet-panel"><div className="panel-heading"><div><h2>Fleet status</h2><p>All vehicles in your network</p></div><button className="secondary-button" onClick={onOpenFleet}>View fleet <Icon name="arrow" /></button></div><div className="table-wrap"><table><thead><tr><th>Vehicle</th><th>Location</th><th>Status</th><th>Battery</th><th>ETA</th><th /></tr></thead><tbody>{vehicles.map((vehicle) => <tr key={vehicle.id}><td><div className="vehicle-name"><span className={`vehicle-avatar ${vehicle.color}`}>▰</span><strong>{vehicle.id}</strong>{vehicle.color === 'red' && <span className="assistance-badge" title="Assistance required">!</span>}</div></td><td>{vehicle.location}</td><td><span className={`status ${vehicle.color}`}><i />{vehicle.state}</span></td><td><div className="battery"><span><i style={{ width: `${vehicle.battery}%` }} className={vehicle.color} /></span>{vehicle.battery}%</div></td><td>{vehicle.eta}</td><td><button className="row-more" aria-label={`More options for ${vehicle.id}`}><Icon name="more" /></button></td></tr>)}</tbody></table></div></section>
    <footer className="page-footer"><span>Orbit Control Center <b>·</b> v0.1.0</span><span><i className="live-dot" /> All systems operational</span></footer>
  </div>
}

export default App
