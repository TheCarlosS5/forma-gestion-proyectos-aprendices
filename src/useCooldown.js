import { useEffect, useState } from 'react'

export function useCooldown() {
  const [until, setUntil] = useState(0)
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    if (!until) {
      setRemaining(0)
      return undefined
    }
    const tick = () => {
      const left = Math.max(0, Math.ceil((until - Date.now()) / 1000))
      setRemaining(left)
      if (left <= 0) setUntil(0)
    }
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [until])

  return {
    remaining,
    active: remaining > 0,
    start(seconds) {
      const sec = Math.max(0, Math.ceil(Number(seconds) || 0))
      if (sec > 0) setUntil(Date.now() + sec * 1000)
    },
    reset() {
      setUntil(0)
      setRemaining(0)
    },
  }
}
