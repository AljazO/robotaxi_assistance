import { useEffect, useRef, useState } from 'react'
import { importLibrary, setOptions } from '@googlemaps/js-api-loader'
import { getVehicleMotionAt, useFleetVehicles } from '../data'
import { coordinatesToRoadPoint, roadPointToCoordinates, ROAD_MAP_SIZE } from '../driving'
import { MapPosition, Vehicle } from '../types'
import { Activity } from './Activity'
import { Icon } from './Icon'
import { VehicleMonitor } from './VehicleMonitor'

const DRAWN_MAP_SCALE = 1.2
const DRAWN_MAP_ZOOM = Math.log2(DRAWN_MAP_SCALE)

function vehicleColor(color: string) {
  return { green: '#69b86e', blue: '#6c9ed5', amber: '#dfaa4f', returning: '#9a7bd2', red: '#df7b6e' }[color] ?? '#6c9ed5'
}

function vehicleMarkerIcon(color: string, angle: number): google.maps.Icon {
  const fill = vehicleColor(color)
  const warning = color === 'red' ? '<circle cx="31" cy="5" r="5" fill="#fff"/><path d="M31 2.5v4M31 8.2v.2" stroke="#c94f4a" stroke-width="1.5" stroke-linecap="round"/>' : ''
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="42" height="32" viewBox="0 0 42 32"><g transform="rotate(${angle} 18 14)"><path d="M8 8.5 10.8 3h14.4L28 8.5l3.2 1.8A3 3 0 0 1 33 12.9V22a2 2 0 0 1-2 2h-2.5a3.5 3.5 0 0 1-7 0h-7a3.5 3.5 0 0 1-7 0H5a2 2 0 0 1-2-2v-9.1a3 3 0 0 1 1.8-2.6L8 8.5Z" fill="${fill}" stroke="white" stroke-width="2"/><path d="M11 7h14l1.2 3H9.8L11 7Z" fill="white" opacity=".8"/><circle cx="10" cy="23" r="2.1" fill="#263544"/><circle cx="26" cy="23" r="2.1" fill="#263544"/></g>${warning}</svg>`
  return { url: `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`, scaledSize: new google.maps.Size(42, 32), anchor: new google.maps.Point(18, 14) }
}

function addRoadMapOverlay(map: google.maps.Map): google.maps.OverlayView {
  class RoadMapOverlay extends google.maps.OverlayView {
    private image: HTMLImageElement | null = null

    onAdd() {
      const image = document.createElement('img')
      image.src = '/Road%20map.png'
      image.alt = ''
      image.draggable = false
      image.style.position = 'absolute'
      image.style.visibility = 'visible'
      image.style.width = `${ROAD_MAP_SIZE.width}px`
      image.style.height = `${ROAD_MAP_SIZE.height}px`
      image.style.transformOrigin = '0 0'
      image.style.pointerEvents = 'none'
      image.style.userSelect = 'none'
      this.image = image
      this.getPanes()?.overlayLayer.appendChild(image)
    }

    draw() {
      if (!this.image) return
      const projection = this.getProjection()
      const origin = projection.fromLatLngToDivPixel(roadPointToCoordinates({ left: 0, top: 0 }))
      const imageRight = projection.fromLatLngToDivPixel(roadPointToCoordinates({ left: 100 / ROAD_MAP_SIZE.width, top: 0 }))
      const imageBottom = projection.fromLatLngToDivPixel(roadPointToCoordinates({ left: 0, top: 100 / ROAD_MAP_SIZE.height }))
      if (!origin || !imageRight || !imageBottom) return

      const matrix = [
        imageRight.x - origin.x,
        imageRight.y - origin.y,
        imageBottom.x - origin.x,
        imageBottom.y - origin.y,
        origin.x,
        origin.y,
      ]
      this.image.style.transform = `matrix(${matrix.join(',')})`
    }

    onRemove() {
      this.image?.remove()
      this.image = null
    }
  }

  const overlay = new RoadMapOverlay()
  overlay.setMap(map)
  return overlay
}

function useVehiclePositions(vehicles: Vehicle[]) {
  const [animationTime, setAnimationTime] = useState(() => Date.now())

  useEffect(() => {
    let frameId = 0
    let lastFrameTime = 0
    const animate = (frameTime: number) => {
      if (frameTime - lastFrameTime >= 1000 / 30) {
        setAnimationTime(Date.now())
        lastFrameTime = frameTime
      }
      frameId = window.requestAnimationFrame(animate)
    }

    frameId = window.requestAnimationFrame(animate)
    return () => window.cancelAnimationFrame(frameId)
  }, [])

  return vehicles.map((vehicle): MapPosition => {
    const motion = getVehicleMotionAt(vehicle, animationTime)
    const point = coordinatesToRoadPoint(motion.position)
    return { ...point, lat: motion.position.lat, lng: motion.position.lng, angle: motion.heading }
  })
}

export function MapPage({ fullscreen, onFullscreenChange }: { fullscreen: boolean; onFullscreenChange: (fullscreen: boolean) => void }) {
  const vehicles = useFleetVehicles()
  const [selectedVehicleId, setSelectedVehicleId] = useState(vehicles[0].id)
  const selectedVehicle = vehicles.find((vehicle) => vehicle.id === selectedVehicleId) ?? vehicles[0]
  const [statusFilter, setStatusFilter] = useState('All')
  const [zoom, setZoom] = useState(1)
  const [showTraffic, setShowTraffic] = useState(false)
  const [dispatchSent, setDispatchSent] = useState(false)
  const [monitorVehicle, setMonitorVehicle] = useState<Vehicle | null>(null)
  const [activePanel, setActivePanel] = useState<'stats' | 'activity' | null>(null)
  const filters = ['All', 'On trip', 'Available', 'Returning to charge', 'Needs attention']
  const filteredVehicles = vehicles.filter((vehicle) => statusFilter === 'All' || vehicle.state === statusFilter)
  const countByState = (state: string) => vehicles.filter((vehicle) => vehicle.state === state).length
  const activeVehicleCount = vehicles.filter((vehicle) => vehicle.state !== 'Needs attention' && vehicle.state !== 'Charging').length

  return <div className="map-page">
    <div className="map-page-heading">
      <div><p className="eyebrow"><span className="live-dot" /> Live operations <b>·</b> Updated just now</p><h1>Live map</h1><p className="subheading">Monitor and assist every vehicle across Ljubljana.</p></div>
      <div className="map-heading-actions"><button className={`map-tool-button ${showTraffic ? 'selected' : ''}`} onClick={() => setShowTraffic(!showTraffic)}><Icon name="layers" />{showTraffic ? 'Hide traffic' : 'Traffic layer'}</button><button className="map-tool-button" onClick={() => onFullscreenChange(!fullscreen)}><Icon name={fullscreen ? 'collapse' : 'expand'} />{fullscreen ? 'Exit map' : 'Fullscreen map'}</button><button className="primary-button" onClick={() => setDispatchSent(false)}><Icon name="plus" />Dispatch trip</button></div>
    </div>
    <div className="map-workspace">
      <section className={`map-canvas ${showTraffic ? 'traffic-on' : ''}`}>
        {fullscreen && <button className="map-exit-button" onClick={() => onFullscreenChange(false)}><Icon name="collapse" />Show dashboard</button>}
        <div className="map-canvas-toolbar"><div className="map-search"><Icon name="search" /><input aria-label="Search map" placeholder="Search address or vehicle" /></div><div className="map-toolbar-buttons"><button onClick={() => setShowTraffic(!showTraffic)} className={showTraffic ? 'active' : ''} aria-label="Toggle layers"><Icon name="layers" /></button><button onClick={() => setZoom(Math.min(1.3, zoom + .1))} aria-label="Zoom in"><Icon name="zoomIn" /></button><button onClick={() => setZoom(Math.max(.8, zoom - .1))} aria-label="Zoom out"><Icon name="zoomOut" /></button><button onClick={() => setZoom(1)} aria-label="Center map"><Icon name="locate" /></button></div></div>
        <div className="map-stat-dock"><button className={activePanel === 'stats' ? 'active' : ''} onClick={() => setActivePanel(activePanel === 'stats' ? null : 'stats')}><Icon name="grid" />Fleet stats</button><button className={activePanel === 'activity' ? 'active' : ''} onClick={() => setActivePanel(activePanel === 'activity' ? null : 'activity')}><Icon name="route" />Activity</button><button className={showTraffic ? 'active' : ''} onClick={() => setShowTraffic(!showTraffic)}><Icon name="layers" />Traffic</button></div>
        {activePanel === 'stats' && <div className="map-floating-panel stats-floating-panel"><div className="floating-heading"><div><strong>Fleet at a glance</strong><small>Live network status</small></div><button onClick={() => setActivePanel(null)}>×</button></div><div className="floating-stat-grid"><div><strong>{countByState('On trip')}</strong><span>On trip</span></div><div><strong>{countByState('Available')}</strong><span>Available</span></div><div><strong>{countByState('Charging')}</strong><span>Charging</span></div><div><strong>{countByState('Needs attention')}</strong><span>Attention</span></div></div><div className="floating-progress"><span><i style={{ width: `${vehicles.length ? activeVehicleCount / vehicles.length * 100 : 0}%` }} /></span><small>{activeVehicleCount} of {vehicles.length} vehicles active</small></div></div>}
        {activePanel === 'activity' && <div className="map-floating-panel activity-floating-panel"><div className="floating-heading"><div><strong>Recent activity</strong><small>Latest fleet events</small></div><button onClick={() => setActivePanel(null)}>×</button></div><Activity icon="green" title="Trip in progress" detail="OR-204 · North loop" time="" /><Activity icon="blue" title="Route checkpoint" detail="OR-204 · Ljubljana center" time="" /><Activity icon="amber" title="Vehicle dispatched" detail="OR-204 · 14 min ago" time="" /></div>}
        <GoogleMapSurface vehicles={vehicles} showTraffic={showTraffic} onVehicleSelect={(vehicle) => setSelectedVehicleId(vehicle.id)} zoom={zoom} />
        <div className="large-map-legend"><span><i className="pin-green" />Car</span><span><i className="pin-destination" />Destination</span></div>
        <div className="map-scale">500 m</div>
      </section>
      <aside className="map-sidebar">
        <div className="fleet-sidebar-heading"><div><h2>Fleet vehicles</h2><p>{filteredVehicles.length} {filteredVehicles.length === 1 ? 'vehicle' : 'vehicles'} shown</p></div><button className="filter-button"><Icon name="filter" />Filter</button></div>
        <div className="filter-tabs">{filters.map((filter) => <button key={filter} className={statusFilter === filter ? 'active' : ''} onClick={() => setStatusFilter(filter)}>{filter}</button>)}</div>
        <div className="map-vehicle-list">{filteredVehicles.map((vehicle) => <button className={`map-vehicle-row ${selectedVehicle.id === vehicle.id ? 'selected' : ''}`} key={vehicle.id} onClick={() => setSelectedVehicleId(vehicle.id)}><span className={`vehicle-avatar ${vehicle.color}`}>▰</span><span className="map-vehicle-info"><strong>{vehicle.id}{vehicle.color === 'red' && <span className="assistance-badge" title="Assistance required">!</span>}</strong><small>{vehicle.location}</small></span><span className={`status ${vehicle.color}`}><i />{vehicle.state}</span></button>)}</div>
        <div className="selected-vehicle"><div className="selected-vehicle-heading"><div><span className={`vehicle-avatar ${selectedVehicle.color}`}>▰</span><div><strong>{selectedVehicle.id}{selectedVehicle.color === 'red' && <span className="assistance-badge" title="Assistance required">!</span>}</strong><small>{selectedVehicle.state} · {selectedVehicle.location}</small></div></div><button aria-label="More vehicle options"><Icon name="more" /></button></div><div className="selected-details"><div><span>Battery</span><strong>{selectedVehicle.battery}%</strong></div><div><span>Passenger</span><strong>{selectedVehicle.state === 'On trip' ? '1 onboard' : 'None'}</strong></div><div><span>Next stop</span><strong>{selectedVehicle.destination ? 'Random road point' : selectedVehicle.eta}</strong></div></div>{selectedVehicle.state === 'Needs attention' ? <button className="assist-button monitor-button" onClick={() => setMonitorVehicle(selectedVehicle)}><Icon name="warning" />Open first-person view <Icon name="arrow" /></button> : <button className="assist-button" onClick={() => setDispatchSent(true)}>{dispatchSent ? 'Assistance request sent' : 'Contact vehicle'} <Icon name="arrow" /></button>}</div>
      </aside>
    </div>
    {monitorVehicle && <VehicleMonitor vehicle={monitorVehicle} onClose={() => setMonitorVehicle(null)} />}
  </div>
}

function GoogleMapSurface({ vehicles, showTraffic, onVehicleSelect, zoom }: { vehicles: Vehicle[]; showTraffic: boolean; onVehicleSelect: (vehicle: Vehicle) => void; zoom: number }) {
  const mapElement = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const markersRef = useRef<google.maps.Marker[]>([])
  const destinationMarkersRef = useRef<google.maps.Marker[]>([])
  const markerIconStatesRef = useRef<Array<{ color: string; angle: number }>>([])
  const roadMapOverlayRef = useRef<google.maps.OverlayView | null>(null)
  const trafficRef = useRef<google.maps.TrafficLayer | null>(null)
  const [mapError, setMapError] = useState('')
  const positions = useVehiclePositions(vehicles)
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY

  useEffect(() => {
    if (!apiKey || !mapElement.current) return
    setOptions({ key: apiKey, v: 'weekly' })
    importLibrary('maps').then(({ Map }) => {
      if (!mapElement.current) return
      mapRef.current = new Map(mapElement.current, { center: roadPointToCoordinates({ left: 50, top: 50 }), zoom: 13 + DRAWN_MAP_ZOOM, disableDefaultUI: true, clickableIcons: false, styles: [{ featureType: 'poi', stylers: [{ visibility: 'off' }] }] })
      markersRef.current = vehicles.map((vehicle) => {
        const marker = new google.maps.Marker({ map: mapRef.current, position: vehicle.position, title: vehicle.id, icon: vehicleMarkerIcon(vehicle.color, vehicle.heading) })
        marker.addListener('click', () => onVehicleSelect(vehicle))
        return marker
      })
      destinationMarkersRef.current = vehicles.map((vehicle) => new google.maps.Marker({
        map: mapRef.current,
        position: vehicle.destination ?? vehicle.position,
        title: `${vehicle.id} destination`,
        zIndex: 2,
        icon: { path: google.maps.SymbolPath.CIRCLE, scale: 7, fillColor: '#df5148', fillOpacity: 1, strokeColor: '#fff', strokeWeight: 2 },
      }))
      markerIconStatesRef.current = vehicles.map((vehicle) => ({ color: vehicle.color, angle: vehicle.heading }))
      roadMapOverlayRef.current = addRoadMapOverlay(mapRef.current)
      trafficRef.current = new google.maps.TrafficLayer()
      trafficRef.current.setMap(showTraffic ? mapRef.current : null)
    }).catch(() => setMapError('Google Maps could not load. Check your API key and enabled APIs.'))
    return () => {
      markersRef.current.forEach((marker) => marker.setMap(null))
      destinationMarkersRef.current.forEach((marker) => marker.setMap(null))
      roadMapOverlayRef.current?.setMap(null)
      trafficRef.current?.setMap(null)
    }
  }, [apiKey])

  useEffect(() => {
    positions.forEach((position, index) => {
      const marker = markersRef.current[index]
      marker?.setPosition({ lat: position.lat, lng: position.lng })
      const destinationMarker = destinationMarkersRef.current[index]
      const destination = vehicles[index].destination
      if (destination) destinationMarker?.setPosition(destination)
      if (!marker) return

      const color = vehicles[index].color
      const previousIcon = markerIconStatesRef.current[index]
      const angleChange = previousIcon ? Math.abs(((position.angle - previousIcon.angle + 540) % 360) - 180) : Infinity
      if (!previousIcon || previousIcon.color !== color || angleChange >= 3) {
        marker.setIcon(vehicleMarkerIcon(color, position.angle))
        markerIconStatesRef.current[index] = { color, angle: position.angle }
      }
    })
  }, [positions, vehicles])

  useEffect(() => {
    if (mapRef.current) mapRef.current.setZoom(13 + DRAWN_MAP_ZOOM + Math.round((zoom - 1) * 3))
    if (trafficRef.current) trafficRef.current.setMap(showTraffic ? mapRef.current : null)
  }, [showTraffic, zoom])

  if (!apiKey) return <MockMap vehicles={vehicles} positions={positions} />
  return <div className="google-map-container"><div ref={mapElement} className="google-map" />{mapError && <div className="map-load-error">{mapError}</div>}</div>
}

function MockMap({ vehicles, positions }: { vehicles: Vehicle[]; positions: MapPosition[] }) {
  return <div className="large-map"><div className="map-stage"><img className="road-map-image" src="/Road%20map.png" alt="Hand-drawn road network" draggable={false} />{vehicles.map((vehicle, index) => { const destination = vehicle.destination ? coordinatesToRoadPoint(vehicle.destination) : null; return <span key={vehicle.id}><span className="map-destination-point" style={destination ? { left: `${destination.left}%`, top: `${destination.top}%` } : undefined} /><span className={`large-map-car ${vehicle.color}`} style={{ left: `${positions[index].left}%`, top: `${positions[index].top}%`, transform: `translate(-50%, -50%) rotate(${positions[index].angle}deg)` }}><span className="car-roof" /><i className="car-wheel left" /><i className="car-wheel right" />{vehicle.color === 'red' && <b className="map-warning-badge">!</b>}</span></span> })}</div><div className="map-provider-notice">Hand-drawn road map · simulated driving</div></div>
}
