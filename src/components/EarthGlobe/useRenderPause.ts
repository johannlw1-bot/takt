import { useEffect, type RefObject } from 'react'
import type { World } from './createWorld'

/** Stop the render loop while the globe is covered or the tab is hidden (saves battery). */
export function useRenderPause(worldRef: RefObject<World | null>, active: boolean) {
  useEffect(() => {
    const update = () => {
      const world = worldRef.current?.world
      if (!world) return
      if (active && !document.hidden) world.resumeAnimation()
      else world.pauseAnimation()
    }
    update()
    document.addEventListener('visibilitychange', update)
    return () => document.removeEventListener('visibilitychange', update)
  }, [worldRef, active])
}
