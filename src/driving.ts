import { MapPosition } from './types'

export type RoadPoint = { left: number; top: number }

type RoadRoute = { id: string; points: RoadPoint[] }
type AffineTransform = { x: [number, number, number]; y: [number, number, number] }

export const ROAD_MAP_SIZE = { width: 1292, height: 830 }
const CRUISE_SPEED_KPH = 200

function roadMapPoint(x: number, y: number): RoadPoint {
  return { left: x / ROAD_MAP_SIZE.width * 100, top: y / ROAD_MAP_SIZE.height * 100 }
}

function mercatorY(latitude: number) {
  return Math.log(Math.tan(Math.PI / 4 + latitude * Math.PI / 360))
}

const alignmentAnchors = [
  { image: { x: 280, y: 545 }, coordinates: { lat: 46.035, lng: 14.462 } },
  { image: { x: 760, y: 650 }, coordinates: { lat: 46.026, lng: 14.527 } },
  { image: { x: 658, y: 40 }, coordinates: { lat: 46.083, lng: 14.513 } },
]

function createAlignmentTransform(): AffineTransform {
  const [a, b, c] = alignmentAnchors
  const deltaAX = b.image.x - a.image.x
  const deltaAY = b.image.y - a.image.y
  const deltaBX = c.image.x - a.image.x
  const deltaBY = c.image.y - a.image.y
  const determinant = deltaAX * deltaBY - deltaBX * deltaAY
  const aLng = a.coordinates.lng
  const bLng = b.coordinates.lng
  const cLng = c.coordinates.lng
  const aY = mercatorY(a.coordinates.lat)
  const bY = mercatorY(b.coordinates.lat)
  const cY = mercatorY(c.coordinates.lat)

  const fit = (aValue: number, bValue: number, cValue: number): [number, number, number] => {
    const deltaA = bValue - aValue
    const deltaB = cValue - aValue
    const x = (deltaA * deltaBY - deltaB * deltaAY) / determinant
    const y = (deltaAX * deltaB - deltaBX * deltaA) / determinant
    return [x, y, aValue - x * a.image.x - y * a.image.y]
  }

  return { x: fit(aLng, bLng, cLng), y: fit(aY, bY, cY) }
}

const imageToWorld = createAlignmentTransform()
const worldToImage = (() => {
  const [a, b, e] = imageToWorld.x
  const [c, d, f] = imageToWorld.y
  const determinant = a * d - b * c
  return {
    x: [d / determinant, -b / determinant, (b * f - d * e) / determinant],
    y: [-c / determinant, a / determinant, (c * e - a * f) / determinant],
  }
})()

export const roadRoutes: RoadRoute[] = [
  {
    id: 'north-loop',
    points: [[612, 36], [510, 42], [420, 84], [339, 126], [272, 166], [235, 235], [218, 324], [177, 431], [178, 487], [217, 516], [280, 550], [372, 592], [480, 646], [550, 662], [644, 678], [756, 719], [922, 780], [993, 758], [1041, 670], [1095, 572], [1112, 477], [1112, 403], [1096, 340], [1106, 267], [1112, 218], [1025, 201], [979, 201], [939, 183], [878, 134], [823, 93], [751, 62], [657, 40], [612, 36]].map(([x, y]) => roadMapPoint(x, y)),
  },
  {
    id: 'south-loop',
    points: [[178, 487], [217, 516], [280, 550], [372, 592], [404, 562], [472, 535], [533, 516], [561, 533], [560, 612], [550, 662], [644, 678], [653, 585], [664, 481], [634, 444], [565, 435], [528, 420], [476, 447], [407, 487], [348, 524], [286, 550], [217, 516], [178, 487]].map(([x, y]) => roadMapPoint(x, y)),
  },
  {
    id: 'west-loop',
    points: [[420, 84], [461, 143], [502, 207], [538, 218], [580, 222], [591, 182], [606, 109], [612, 36], [657, 40], [644, 112], [628, 162], [641, 205], [684, 216], [710, 280], [705, 313], [650, 312], [639, 359], [702, 362], [704, 406], [688, 438], [666, 461], [634, 444], [565, 435], [528, 420], [518, 389], [548, 360], [573, 316], [538, 263], [502, 207], [461, 143], [420, 84]].map(([x, y]) => roadMapPoint(x, y)),
  },
  {
    id: 'east-loop',
    points: [[1112, 218], [1025, 201], [979, 201], [979, 266], [918, 266], [855, 277], [824, 293], [855, 332], [848, 365], [844, 414], [919, 424], [1001, 437], [1112, 462], [1112, 403], [1096, 340], [1008, 331], [925, 331], [857, 332], [824, 331], [780, 328], [744, 347], [704, 362], [704, 313], [710, 280], [742, 242], [790, 207], [836, 198], [878, 184], [939, 183], [979, 201], [1025, 201], [1112, 218]].map(([x, y]) => roadMapPoint(x, y)),
  },
]

export function coordinatesToRoadPoint(coordinates: { lat: number; lng: number }): RoadPoint {
  const worldX = coordinates.lng
  const worldY = mercatorY(coordinates.lat)
  return {
    left: (worldToImage.x[0] * worldX + worldToImage.x[1] * worldY + worldToImage.x[2]) / ROAD_MAP_SIZE.width * 100,
    top: (worldToImage.y[0] * worldX + worldToImage.y[1] * worldY + worldToImage.y[2]) / ROAD_MAP_SIZE.height * 100,
  }
}

export function roadPointToCoordinates(point: RoadPoint) {
  const imageX = point.left / 100 * ROAD_MAP_SIZE.width
  const imageY = point.top / 100 * ROAD_MAP_SIZE.height
  const longitude = imageToWorld.x[0] * imageX + imageToWorld.x[1] * imageY + imageToWorld.x[2]
  const projectedY = imageToWorld.y[0] * imageX + imageToWorld.y[1] * imageY + imageToWorld.y[2]
  return {
    lat: (2 * Math.atan(Math.exp(projectedY)) - Math.PI / 2) * 180 / Math.PI,
    lng: longitude,
  }
}

function distanceMeters(start: RoadPoint, end: RoadPoint) {
  const startCoordinates = roadPointToCoordinates(start)
  const endCoordinates = roadPointToCoordinates(end)
  const meanLatitude = (startCoordinates.lat + endCoordinates.lat) / 2 * Math.PI / 180
  const northSouth = (endCoordinates.lat - startCoordinates.lat) * 111_320
  const eastWest = (endCoordinates.lng - startCoordinates.lng) * 111_320 * Math.cos(meanLatitude)
  return Math.hypot(northSouth, eastWest)
}

function angleAt(points: RoadPoint[], index: number) {
  const previous = points[(index - 1 + points.length) % points.length]
  const current = points[index]
  const next = points[(index + 1) % points.length]
  const incoming = Math.atan2(current.top - previous.top, current.left - previous.left)
  const outgoing = Math.atan2(next.top - current.top, next.left - current.left)
  const difference = Math.abs(((outgoing - incoming + Math.PI * 3) % (Math.PI * 2)) - Math.PI)
  return difference * 180 / Math.PI
}

function cornerSpeedKph(turnAngle: number) {
  if (turnAngle >= 70) return CRUISE_SPEED_KPH * 0.8
  if (turnAngle >= 35) return CRUISE_SPEED_KPH * 0.9
  return CRUISE_SPEED_KPH
}

type MotionSample = RoadPoint & { speed: number }
type MotionSegment = { start: MotionSample; end: MotionSample; startTime: number; duration: number }
type PreparedRoute = { segments: MotionSegment[]; duration: number }

function catmullRom(p0: RoadPoint, p1: RoadPoint, p2: RoadPoint, p3: RoadPoint, t: number): RoadPoint {
  const tSquared = t * t
  const tCubed = tSquared * t
  const interpolate = (start: number, previous: number, next: number, end: number) => (
    0.5 * (2 * start + (-previous + next) * t + (2 * previous - 5 * start + 4 * next - end) * tSquared + (-previous + 3 * start - 3 * next + end) * tCubed)
  )

  return {
    left: interpolate(p1.left, p0.left, p2.left, p3.left),
    top: interpolate(p1.top, p0.top, p2.top, p3.top),
  }
}

function smoothstep(progress: number) {
  return progress * progress * (3 - 2 * progress)
}

function prepareRoute(route: RoadRoute): PreparedRoute {
  const points = route.points.slice(0, -1)
  const stepsPerCorner = 32
  const samples: MotionSample[] = []

  points.forEach((point, index) => {
    const previous = points[(index - 1 + points.length) % points.length]
    const next = points[(index + 1) % points.length]
    const following = points[(index + 2) % points.length]
    const speedAtCorner = cornerSpeedKph(angleAt(points, index))
    const speedAtNextCorner = cornerSpeedKph(angleAt(points, (index + 1) % points.length))

    for (let step = 0; step < stepsPerCorner; step += 1) {
      const progress = step / stepsPerCorner
      const speed = progress < 0.25
        ? speedAtCorner + (CRUISE_SPEED_KPH - speedAtCorner) * smoothstep(progress / 0.25)
        : progress > 0.75
          ? CRUISE_SPEED_KPH + (speedAtNextCorner - CRUISE_SPEED_KPH) * smoothstep((progress - 0.75) / 0.25)
          : CRUISE_SPEED_KPH

      samples.push({ ...catmullRom(previous, point, next, following, progress), speed })
    }
  })

  let routeTime = 0
  const segments = samples.map((start, index): MotionSegment => {
    const end = samples[(index + 1) % samples.length]
    const averageSpeed = (start.speed + end.speed) / 2
    const duration = distanceMeters(start, end) / (averageSpeed / 3.6)
    const segment = { start, end, startTime: routeTime, duration }
    routeTime += duration
    return segment
  })

  return { segments, duration: routeTime }
}

const routeById = new Map(roadRoutes.map((route) => [route.id, prepareRoute(route)]))

type RoadGraphNode = { point: RoadPoint; edges: Map<string, number> }
type RoadGraphSegment = { start: RoadPoint; end: RoadPoint; startKey: string; endKey: string; id: string }

function roadPointKey(point: RoadPoint) {
  return `${point.left.toFixed(6)},${point.top.toFixed(6)}`
}

const roadGraph = new Map<string, RoadGraphNode>()
const roadGraphSegments: RoadGraphSegment[] = []

roadRoutes.forEach((route) => {
  route.points.slice(1).forEach((end, index) => {
    const start = route.points[index]
    const startKey = roadPointKey(start)
    const endKey = roadPointKey(end)
    if (startKey === endKey) return

    if (!roadGraph.has(startKey)) roadGraph.set(startKey, { point: start, edges: new Map() })
    if (!roadGraph.has(endKey)) roadGraph.set(endKey, { point: end, edges: new Map() })
    const distance = distanceMeters(start, end)
    roadGraph.get(startKey)?.edges.set(endKey, distance)
    roadGraph.get(endKey)?.edges.set(startKey, distance)
    roadGraphSegments.push({ start, end, startKey, endKey, id: [startKey, endKey].sort().join('|') })
  })
})

type RoadProjection = { point: RoadPoint; startKey: string; endKey: string; segmentId: string }

function projectOntoNearestRoad(point: RoadPoint): RoadProjection {
  const imageX = point.left / 100 * ROAD_MAP_SIZE.width
  const imageY = point.top / 100 * ROAD_MAP_SIZE.height
  let closest: RoadProjection | null = null
  let closestDistanceSquared = Infinity

  roadGraphSegments.forEach((segment) => {
    const startX = segment.start.left / 100 * ROAD_MAP_SIZE.width
    const startY = segment.start.top / 100 * ROAD_MAP_SIZE.height
    const endX = segment.end.left / 100 * ROAD_MAP_SIZE.width
    const endY = segment.end.top / 100 * ROAD_MAP_SIZE.height
    const deltaX = endX - startX
    const deltaY = endY - startY
    const lengthSquared = deltaX * deltaX + deltaY * deltaY
    const progress = Math.max(0, Math.min(1, ((imageX - startX) * deltaX + (imageY - startY) * deltaY) / lengthSquared))
    const projected = { left: segment.start.left + (segment.end.left - segment.start.left) * progress, top: segment.start.top + (segment.end.top - segment.start.top) * progress }
    const projectedX = projected.left / 100 * ROAD_MAP_SIZE.width
    const projectedY = projected.top / 100 * ROAD_MAP_SIZE.height
    const distanceSquared = (imageX - projectedX) ** 2 + (imageY - projectedY) ** 2

    if (distanceSquared < closestDistanceSquared) {
      closestDistanceSquared = distanceSquared
      closest = { point: projected, startKey: segment.startKey, endKey: segment.endKey, segmentId: segment.id }
    }
  })

  if (!closest) throw new Error('The road network has no route segments')
  return closest
}

function findRoadNodePath(startKey: string, endKey: string): string[] | null {
  const distances = new Map<string, number>()
  const previous = new Map<string, string>()
  const unvisited = new Set(roadGraph.keys())
  roadGraph.forEach((_, key) => distances.set(key, Infinity))
  distances.set(startKey, 0)

  while (unvisited.size > 0) {
    let current: string | null = null
    let currentDistance = Infinity
    unvisited.forEach((key) => {
      const distance = distances.get(key) ?? Infinity
      if (distance < currentDistance) {
        current = key
        currentDistance = distance
      }
    })

    if (current === null || currentDistance === Infinity) break
    unvisited.delete(current)
    if (current === endKey) break
    const currentKey = current

    roadGraph.get(currentKey)?.edges.forEach((edgeDistance, neighbor) => {
      if (!unvisited.has(neighbor)) return
      const distance = currentDistance + edgeDistance
      if (distance < (distances.get(neighbor) ?? Infinity)) {
        distances.set(neighbor, distance)
        previous.set(neighbor, currentKey)
      }
    })
  }

  if (!previous.has(endKey) && startKey !== endKey) return null
  const path = [endKey]
  while (path[0] !== startKey) {
    const predecessor = previous.get(path[0])
    if (!predecessor) return null
    path.unshift(predecessor)
  }
  return path
}

function shortestRoadPath(start: RoadProjection, destination: RoadProjection): RoadPoint[] | null {
  let bestDistance = start.segmentId === destination.segmentId ? distanceMeters(start.point, destination.point) : Infinity
  let bestPath: RoadPoint[] | null = bestDistance < Infinity ? [start.point, destination.point] : null
  const startOptions = [
    { key: start.startKey, distance: distanceMeters(start.point, roadGraph.get(start.startKey)!.point) },
    { key: start.endKey, distance: distanceMeters(start.point, roadGraph.get(start.endKey)!.point) },
  ]
  const destinationOptions = [
    { key: destination.startKey, distance: distanceMeters(destination.point, roadGraph.get(destination.startKey)!.point) },
    { key: destination.endKey, distance: distanceMeters(destination.point, roadGraph.get(destination.endKey)!.point) },
  ]

  startOptions.forEach((startOption) => {
    destinationOptions.forEach((destinationOption) => {
      const nodePath = findRoadNodePath(startOption.key, destinationOption.key)
      if (!nodePath) return
      const networkDistance = nodePath.slice(1).reduce((total, key, index) => (
        total + (roadGraph.get(nodePath[index])?.edges.get(key) ?? Infinity)
      ), 0)
      const totalDistance = startOption.distance + networkDistance + destinationOption.distance
      if (totalDistance >= bestDistance) return

      bestDistance = totalDistance
      bestPath = [start.point, ...nodePath.map((key) => roadGraph.get(key)!.point), destination.point]
    })
  })

  if (!bestPath) return null
  return bestPath.filter((point, index, points) => index === 0 || roadPointKey(point) !== roadPointKey(points[index - 1]))
}

export function createRandomRoadJourney(start: RoadPoint): RoadPoint[] {
  const startProjection = projectOntoNearestRoad(start)
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const randomMapPoint = { left: Math.random() * 100, top: Math.random() * 100 }
    const destination = projectOntoNearestRoad(randomMapPoint)
    const path = shortestRoadPath(startProjection, destination)
    if (path && path.length > 1) return path
  }

  throw new Error('Could not find a connected road destination after 20 attempts')
}

export type PreparedRoadJourney = { points: RoadPoint[]; segments: MotionSegment[]; duration: number }

export function prepareRoadJourney(points: RoadPoint[]): PreparedRoadJourney {
  const samples: MotionSample[] = []
  const stepsPerSegment = 24

  for (let index = 0; index < points.length - 1; index += 1) {
    const previous = points[Math.max(0, index - 1)]
    const start = points[index]
    const end = points[index + 1]
    const following = points[Math.min(points.length - 1, index + 2)]

    for (let step = 0; step < stepsPerSegment; step += 1) {
      const progress = step / stepsPerSegment
      samples.push({ ...catmullRom(previous, start, end, following, progress), speed: CRUISE_SPEED_KPH })
    }
  }
  samples.push({ ...points[points.length - 1], speed: CRUISE_SPEED_KPH })

  let duration = 0
  const segments = samples.slice(0, -1).map((start, index): MotionSegment => {
    const end = samples[index + 1]
    const segmentDuration = distanceMeters(start, end) / (CRUISE_SPEED_KPH / 3.6)
    const segment = { start, end, startTime: duration, duration: segmentDuration }
    duration += segmentDuration
    return segment
  })

  return { points, segments, duration }
}

export function getRoadJourneyMotion(journey: PreparedRoadJourney, elapsedSeconds: number): MapPosition & { speed: number } {
  if (journey.segments.length === 0) {
    const coordinates = roadPointToCoordinates(journey.points[0])
    return { ...coordinates, ...journey.points[0], angle: 0, speed: 0 }
  }

  if (elapsedSeconds >= journey.duration) {
    const lastSegment = journey.segments[journey.segments.length - 1]
    const coordinates = roadPointToCoordinates(lastSegment.end)
    const angle = Math.atan2(lastSegment.end.top - lastSegment.start.top, lastSegment.end.left - lastSegment.start.left) * 180 / Math.PI
    return { ...coordinates, ...lastSegment.end, angle, speed: 0 }
  }

  const time = Math.max(0, elapsedSeconds)
  let low = 0
  let high = journey.segments.length - 1
  let segmentIndex = 0

  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    const candidate = journey.segments[middle]
    if (time < candidate.startTime) high = middle - 1
    else if (time >= candidate.startTime + candidate.duration) low = middle + 1
    else {
      segmentIndex = middle
      break
    }
  }

  const segment = journey.segments[segmentIndex]
  const progress = (time - segment.startTime) / segment.duration
  const point = {
    left: segment.start.left + (segment.end.left - segment.start.left) * progress,
    top: segment.start.top + (segment.end.top - segment.start.top) * progress,
  }
  const coordinates = roadPointToCoordinates(point)
  const angle = Math.atan2(segment.end.top - segment.start.top, segment.end.left - segment.start.left) * 180 / Math.PI
  return { ...coordinates, ...point, angle, speed: CRUISE_SPEED_KPH }
}

export function getRoadRouteDuration(routeId: string): number {
  const route = routeById.get(routeId)
  if (!route) throw new Error(`Unknown driving route: ${routeId}`)
  return route.duration
}

export function getRoadMotion(routeId: string, elapsedSeconds: number, startOffsetSeconds = 0): MapPosition & { speed: number } {
  const route = routeById.get(routeId)
  if (!route) throw new Error(`Unknown driving route: ${routeId}`)

  const routeTime = ((elapsedSeconds + startOffsetSeconds) % route.duration + route.duration) % route.duration
  let low = 0
  let high = route.segments.length - 1
  let segmentIndex = 0

  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    const candidate = route.segments[middle]
    if (routeTime < candidate.startTime) high = middle - 1
    else if (routeTime >= candidate.startTime + candidate.duration) low = middle + 1
    else {
      segmentIndex = middle
      break
    }
  }

  const segment = route.segments[segmentIndex]
  const nextSegment = route.segments[(segmentIndex + 1) % route.segments.length]
  const progress = (routeTime - segment.startTime) / segment.duration
  const left = segment.start.left + (segment.end.left - segment.start.left) * progress
  const top = segment.start.top + (segment.end.top - segment.start.top) * progress
  const coordinates = roadPointToCoordinates({ left, top })
  const angle = Math.atan2(segment.end.top - segment.start.top, segment.end.left - segment.start.left)
  const nextAngle = Math.atan2(nextSegment.end.top - nextSegment.start.top, nextSegment.end.left - nextSegment.start.left)
  const angleDifference = ((nextAngle - angle + Math.PI * 3) % (Math.PI * 2)) - Math.PI
  const heading = (angle + angleDifference * progress) * 180 / Math.PI
  const speed = segment.start.speed + (segment.end.speed - segment.start.speed) * progress

  return { ...coordinates, left, top, angle: heading, speed }
}
