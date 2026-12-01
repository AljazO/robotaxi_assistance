import { useState } from 'react'
import { useFleetVehicles } from '../data'
import { Icon } from './Icon'

export function PassengersPage() {
  const [vehicleFilter, setVehicleFilter] = useState('All vehicles')
  const [resolvedTroubles, setResolvedTroubles] = useState<string[]>([])
  const vehicles = useFleetVehicles()
  const reviews = [
    { id: 'review-1', passenger: 'Nina K.', vehicle: 'OR-204', rating: 5, text: 'Smooth ride and a very clean cabin. The arrival estimate was spot on.', time: '12 min ago' },
    { id: 'review-2', passenger: 'Matej R.', vehicle: 'OR-198', rating: 4, text: 'Comfortable trip, but the pickup point was a little confusing.', time: '34 min ago' },
    { id: 'review-3', passenger: 'Sara M.', vehicle: 'OR-165', rating: 2, text: 'The car arrived late and the cabin temperature was too warm.', time: '1 hr ago' },
    { id: 'review-4', passenger: 'Luka P.', vehicle: 'OR-190', rating: 5, text: 'Great experience. Quiet drive and friendly in-app updates.', time: '2 hrs ago' },
  ]
  const troubles = [
    { id: 'trouble-1', vehicle: 'OR-165', title: 'Cabin temperature issue', detail: 'Passenger reported a warm cabin during the trip.', severity: 'High', time: '1 hr ago' },
    { id: 'trouble-2', vehicle: 'OR-198', title: 'Pickup point confusion', detail: 'Passenger had trouble finding the vehicle at pickup.', severity: 'Medium', time: '34 min ago' },
    { id: 'trouble-3', vehicle: 'OR-204', title: 'No issues reported', detail: 'Trip feedback was positive with no follow-up needed.', severity: 'Resolved', time: '12 min ago' },
  ]
  const visibleReviews = vehicleFilter === 'All vehicles' ? reviews : reviews.filter((review) => review.vehicle === vehicleFilter)
  const openTroubles = troubles.filter((trouble) => trouble.severity !== 'Resolved' && !resolvedTroubles.includes(trouble.id))

  return <div className="page passengers-page">
    <div className="page-heading"><div><p className="eyebrow"><span className="live-dot" /> Passenger experience · Updated just now</p><h1>Passengers</h1><p className="subheading">Track reviews, ratings, and vehicle-specific issues from every trip.</p></div><button className="secondary-button"><Icon name="arrow" />Export feedback</button></div>
    <section className="metrics-grid passenger-metrics">
      <div className="metric-card"><div className="metric-top"><span>Average rating</span><span className="metric-icon yellow-bg">★</span></div><strong>4.86 <small>/ 5</small></strong><div className="metric-foot positive">↗ 0.12 <span>vs last month</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Reviews this week</span><span className="metric-icon purple-bg"><Icon name="users" /></span></div><strong>128</strong><div className="metric-foot positive">↗ 14.6% <span>vs last week</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Open troubles</span><span className="metric-icon orange-bg"><Icon name="warning" /></span></div><strong>{openTroubles.length}</strong><div className="metric-foot neutral">Across <span>2 vehicles</span></div></div>
      <div className="metric-card"><div className="metric-top"><span>Response rate</span><span className="metric-icon green-bg">↗</span></div><strong>96<small>%</small></strong><div className="metric-foot positive">↗ 3.2% <span>vs last month</span></div></div>
    </section>
    <section className="passenger-dashboard">
      <div className="panel reviews-panel"><div className="panel-heading"><div><h2>Passenger reviews</h2><p>Recent feedback linked to a vehicle</p></div><select className="feedback-filter" value={vehicleFilter} onChange={(event) => setVehicleFilter(event.target.value)} aria-label="Filter reviews by vehicle"><option>All vehicles</option>{vehicles.map((vehicle) => <option key={vehicle.id}>{vehicle.id}</option>)}</select></div><div className="rating-summary"><strong>4.86</strong><div><div className="rating-stars">★★★★★</div><span>Based on 1,284 passenger ratings</span></div><div className="rating-bars"><span>5 <i><b style={{ width: '86%' }} /></i></span><span>4 <i><b style={{ width: '10%' }} /></i></span><span>3 <i><b style={{ width: '3%' }} /></i></span><span>2 <i><b style={{ width: '1%' }} /></i></span><span>1 <i><b style={{ width: '0%' }} /></i></span></div></div><div className="review-list">{visibleReviews.map((review) => <article className="review-card" key={review.id}><div className="review-avatar">{review.passenger.charAt(0)}</div><div className="review-content"><div className="review-topline"><strong>{review.passenger}</strong><span>{review.vehicle}</span><time>{review.time}</time></div><div className="rating-stars small-stars">{'★'.repeat(review.rating)}<span>{'★'.repeat(5 - review.rating)}</span></div><p>{review.text}</p></div></article>)}</div></div>
      <div className="panel troubles-panel"><div className="panel-heading"><div><h2>Vehicle troubles</h2><p>Issues raised by passengers</p></div><span className="open-issue-count">{openTroubles.length} open</span></div><div className="trouble-list">{troubles.map((trouble) => { const resolved = trouble.severity === 'Resolved' || resolvedTroubles.includes(trouble.id); return <article className={`trouble-card ${resolved ? 'resolved' : ''}`} key={trouble.id}><div className={`trouble-icon ${resolved ? 'green-bg' : trouble.severity === 'High' ? 'red' : 'amber'}`}><Icon name={resolved ? 'arrow' : 'warning'} /></div><div className="trouble-content"><div className="trouble-heading"><strong>{trouble.title}</strong><span className={`trouble-severity ${resolved ? 'resolved' : trouble.severity.toLowerCase()}`}>{resolved ? 'Resolved' : trouble.severity}</span></div><p>{trouble.detail}</p><small><b>{trouble.vehicle}</b> · {trouble.time}</small>{!resolved && <button onClick={() => setResolvedTroubles((current) => [...current, trouble.id])}>Mark resolved <Icon name="arrow" /></button>}</div></article> })}</div></div>
    </section>
  </div>
}
