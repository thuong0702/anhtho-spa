import { useClock } from './useClock'

export function Clock() {
  const now = useClock()
  return <time dateTime={now.toISOString()}>{now.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}</time>
}
