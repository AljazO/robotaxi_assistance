import { icons } from '../data'
import { IconName } from '../types'

export function Icon({ name }: { name: IconName }) {
  return <span className={`icon icon-${name}`} aria-hidden="true">{icons[name]}</span>
}
