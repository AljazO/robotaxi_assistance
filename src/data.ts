import { IconName, Vehicle } from './types'
import { useEffect, useState } from 'react'
import { createRandomRoadJourney, getRoadJourneyMotion, getRoadMotion, prepareRoadJourney, RoadPoint, roadPointToCoordinates } from './driving'

export const icons: Record<IconName, string> = {
  grid: '⊞', car: '▰', route: '⌁', users: '♙', settings: '⚙', help: '?', bell: '♢',
  search: '⌕', plus: '+', arrow: '↗', more: '•••', warning: '△', layers: '◇', locate: '⊙', filter: '≡', zoomIn: '+', zoomOut: '−', expand: '⛶', collapse: '×',
}

export const navItems: { label: string; icon: IconName }[] = [
  { label: 'Overview', icon: 'grid' },
  { label: 'Fleet', icon: 'car' },
  { label: 'Live map', icon: 'route' },
  { label: 'Passengers', icon: 'users' },
]

export const vehicles: Vehicle[] = [
  { id: 'OR-204', location: 'Ljubljana', state: 'On trip', battery: 86, color: 'green', eta: 'Driving route', position: { lat: 46.0567, lng: 14.515 }, heading: 0, routeId: 'north-loop', trips: 18, speed: 50, passenger: '1 onboard', range: '214 km', lastUpdate: '12:42:08' },
]

const simulationStartedAt = Date.now()
const destinationPauseSeconds = 3
type JourneyLeg = { startElapsed: number; journey: ReturnType<typeof prepareRoadJourney> }
const journeyLegs = new Map<string, JourneyLeg[]>()

function getJourneyLeg(routeId: string, elapsedSeconds: number) {
  let legs = journeyLegs.get(routeId)

  if (!legs) {
    const start = getRoadMotion(routeId, 0)
    const startPoint: RoadPoint = { left: start.left, top: start.top }
    legs = [{ startElapsed: 0, journey: prepareRoadJourney(createRandomRoadJourney(startPoint)) }]
    journeyLegs.set(routeId, legs)
  }

  let leg = legs[legs.length - 1]
  while (elapsedSeconds >= leg.startElapsed + leg.journey.duration + destinationPauseSeconds) {
    const destination = leg.journey.points[leg.journey.points.length - 1]
    leg = {
      startElapsed: leg.startElapsed + leg.journey.duration + destinationPauseSeconds,
      journey: prepareRoadJourney(createRandomRoadJourney(destination)),
    }
    legs.push(leg)
  }

  return leg
}

function movingVehicle(vehicle: Vehicle, now: number): Vehicle {
  if (!vehicle.routeId) return vehicle
  const elapsedSeconds = Math.max(0, (now - simulationStartedAt) / 1000)
  const leg = getJourneyLeg(vehicle.routeId, elapsedSeconds)
  const journeyElapsed = Math.min(elapsedSeconds - leg.startElapsed, leg.journey.duration)
  const isDriving = journeyElapsed < leg.journey.duration
  const motion = getRoadJourneyMotion(leg.journey, journeyElapsed)
  const destination = leg.journey.points[leg.journey.points.length - 1]
  const destinationCoordinates = roadPointToCoordinates(destination)
  const remainingSeconds = leg.journey.duration - journeyElapsed

  return {
    ...vehicle,
    position: { lat: motion.lat, lng: motion.lng },
    destination: destinationCoordinates,
    heading: motion.angle,
    speed: isDriving ? motion.speed : 0,
    location: isDriving ? 'Driving to destination' : 'Choosing next point',
    eta: isDriving ? `${Math.max(1, Math.ceil(remainingSeconds / 60))} min` : 'Choosing next point',
  }
}

export function getVehicleMotionAt(vehicle: Vehicle, now: number): Vehicle {
  return movingVehicle(vehicle, now)
}

export function useFleetVehicles() {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  return vehicles.map((vehicle) => movingVehicle(vehicle, now))
}
