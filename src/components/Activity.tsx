export function Activity({ icon, title, detail, time }: { icon: string; title: string; detail: string; time: string }) {
  return <div className="activity-row"><span className={`activity-icon ${icon}`}>▰</span><div><strong>{title}</strong><span>{detail}</span></div><time>{time}</time></div>
}
