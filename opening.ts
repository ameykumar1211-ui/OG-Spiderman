import { MathUtils as M, Vector3 as V } from 'three'
import type { Game } from './game.ts'

export const filmKey = 'skyline.firstFilm.24'
export const hold = 3.4
export const launch = 2.2 + hold
export const cut = 8.6 + hold
export const catchAt = 5.1 + hold
const end = new V(-365, 136, 351)
const ease = M.smoothstep

// Follow the fall with a travelling camera. Match the free-fall velocity to
// the tangent of the circular swing before the cord takes the load.
export function approach(t: number, out: V) {
  const radius = 38,
    rate = 0.79,
    theta0 = -0.72
  const dt = Math.max(launch, t) - catchAt,
    endAngle = theta0 + rate * (cut - catchAt) * 0.5
  const phase = theta0 + rate * Math.max(0, dt) * (1 - (0.5 * Math.max(0, dt)) / (cut - catchAt))
  const lead = Math.min(dt, 0)
  return out
    .copy(end)
    .add(
      new V(
        0,
        radius * (Math.cos(endAngle) - Math.cos(phase)) +
          lead * radius * rate * Math.sin(theta0) -
          4.9 * lead * lead,
        radius * (Math.sin(endAngle) - Math.sin(phase)) - lead * radius * rate * Math.cos(theta0),
      ),
    )
}

export function opening(g: Game) {
  // The clock starts after the first successful render, not at page load.
  let seen = false
  try {
    seen = localStorage.getItem(filmKey) === '1'
  } catch {}
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let active = false,
    started = 0,
    suspended = 0
  const stage = document.createElement('div')
  stage.id = 'opening'
  function replay() {
    if (active) return
    active = true
    started = suspended = 0
    g.filmTime = 0
    stage.classList.remove('running')
    stage.removeAttribute('style')
    stage.innerHTML =
      '<div class="credits"><div class="embers"></div><div class="present"><span>Presented by</span><strong>Ameykumar Gujar</strong></div></div><div class="widecut"></div>'
    stage.setAttribute('role', 'status')
    document.body.append(stage)
    document.body.classList.add('opening')
  }
  function finish() {
    if (!active) return
    active = false
    stage.remove()
    document.body.classList.remove('opening')
    g.filmTime = cut
    if (g.story.modal === 'title') g.p.copy(end)
    try {
      localStorage.setItem(filmKey, '1')
    } catch {}
  }
  if (!seen && !reduced) replay()
  document.addEventListener('visibilitychange', () => {
    if (!active || !started) return
    if (document.hidden) suspended = performance.now()
    else if (suspended) {
      started += performance.now() - suspended
      suspended = 0
    }
  })
  stage.onclick = finish
  window.addEventListener(
    'keydown',
    (e) => {
      if (!active || !['Escape', 'Enter', 'Space'].includes(e.code)) return
      e.preventDefault()
      e.stopImmediatePropagation()
      finish()
    },
    true,
  )
  return {
    replay,
    before(now: number) {
      if (!active) return
      if (g.story.modal !== 'title') {
        finish()
        return
      }
      if (suspended) return
      g.filmTime = started ? Math.max(0, (now - started) / 1000) : 0
      if (g.filmTime >= cut) {
        finish()
        return
      }
      approach(g.filmTime, g.p)
      const u = ease(g.filmTime, 2.05, 2.95)
      stage.style.setProperty('--reveal', String(1 - u))
      stage.style.setProperty('--matte', String(1 - ease(g.filmTime, cut - 1.25, cut)))
    },
    projected() {
      if (active && !started && !document.hidden) {
        started = performance.now()
        stage.classList.add('running')
      }
    },
  }
}
