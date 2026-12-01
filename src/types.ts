export type IconName = 'grid' | 'car' | 'route' | 'users' | 'settings' | 'help' | 'bell' | 'search' | 'plus' | 'arrow' | 'more' | 'warning' | 'layers' | 'locate' | 'filter' | 'zoomIn' | 'zoomOut' | 'expand' | 'collapse'

export type Vehicle = {
  id: string
  location: string
  state: string
  battery: number
  color: string
  eta: string
  position: { lat: number; lng: number }
  destination?: { lat: number; lng: number }
  heading: number
  routeId?: string
  trips: number
  speed: number
  passenger: string
  range: string
  lastUpdate: string
}

export type MapPosition = { left: number; top: number; lat: number; lng: number; angle: number }
