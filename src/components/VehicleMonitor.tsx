import { useState } from 'react'
import { Vehicle } from '../types'
import { Icon } from './Icon'

export function VehicleMonitor({ vehicle, onClose }: { vehicle: Vehicle; onClose: () => void }) {
  const [controlsVisible, setControlsVisible] = useState(true)

  return <div className="monitor-overlay" role="dialog" aria-modal="true" aria-label={`${vehicle.id} first-person view`}>
    <div className="vehicle-monitor">
      {controlsVisible ? (
        <aside className="first-person-controls" aria-label="Vehicle controls">
          <div className="first-person-controls-heading">
            <span>Vehicle controls</span>
            <button type="button" onClick={() => setControlsVisible(false)} aria-label="Hide vehicle controls">‹</button>
          </div>
          <div className="first-person-control-list">
            <button type="button" className="first-person-control emergency-control"><span className="control-symbol">■</span><span>Emergency stop</span></button>
            <button type="button" className="first-person-control"><span className="control-symbol">◉</span><span>Contact passenger</span></button>
            <button type="button" className="first-person-control"><span className="control-symbol">◷</span><span>View history</span></button>
            <button type="button" className="first-person-control"><span className="control-symbol">→</span><span>Continue driving</span></button>
            <button type="button" className="first-person-control"><span className="control-symbol">ϟ</span><span>Go charging</span></button>
          </div>
        </aside>
      ) : (
        <button type="button" className="first-person-controls-reveal" onClick={() => setControlsVisible(true)} aria-label="Show vehicle controls">›</button>
      )}
      <div className="monitor-content">
        <section className="monitor-camera-section">
          <div className="monitor-section-label"><span><span className="monitor-live-dot" /> Camera view</span><small>Front, side, and rear cameras</small></div>
          <div className="camera-grid">
            <div className="camera-wall"><img src={vehicle.state === 'Needs attention' ? '/stopped-camera-view.png' : '/front-camera-view.png'} alt="Forward-facing vehicle camera view with LiDAR detections" /><div className="camera-speed"><span>T</span> 4X SPEED</div><div className="camera-wall-label"><span className="monitor-live-dot" /> Front camera · 12:42:08</div><div className="camera-wall-status">CAMERA FEED LIVE <small>24 FPS · 1080P</small></div></div>
          </div>
        </section>
        <section className="monitor-lidar-section">
          <div className="monitor-section-label"><span><span className="lidar-live-dot" /> LiDAR view</span><small>360° surroundings and object detection</small></div>
          <div className="lidar-wall"><img src={vehicle.state === 'Needs attention' ? '/stopped-lidar-view.png' : '/lidar-view.png'} alt="LiDAR operation-data view with detected objects and vehicle trajectory" /><div className="lidar-wall-label"><span className="lidar-live-dot" /> Live point cloud · 12:42:08</div><div className="lidar-wall-status">LIDAR ONLINE <small>360° · 20 HZ</small></div></div>
        </section>
      </div>
      <footer className="monitor-info-bar"><div className="monitor-info-title"><span><span className="monitor-live-dot" /> Live vehicle feed</span><strong>{vehicle.id} · First-person view</strong><small>{vehicle.location} · {vehicle.speed} km/h</small></div><div><span>Status</span><strong className="monitor-status-text"><Icon name="warning" /> Needs attention</strong></div><div><span>Battery</span><strong>{vehicle.battery}%</strong></div><div><span>Passenger</span><strong>{vehicle.passenger}</strong></div><div><span>Last update</span><strong>{vehicle.lastUpdate}</strong></div><button className="monitor-close" onClick={onClose} aria-label="Close vehicle view">×</button></footer>
    </div>
  </div>
}
