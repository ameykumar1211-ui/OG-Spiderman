import { cut, hold, launch } from './opening.ts'
import { outage } from './blackout.ts'
import { nightStop, nightClinic } from './night.ts'
import { cornerStop, clinicVan } from './neighborhood.ts'
import { rescueProps } from './rescue.ts'
import { transmissions } from './transmissions.ts'
import { callScenes } from './callScenes.ts'
import { interiors } from './interiors.ts'
import { apartment } from './apartment.ts'
import { incidents } from './incidents.ts'
import { threats } from './threats.ts'
import type { Surfaces } from './lighting.ts'
import { sets } from './sets.ts'
import * as T from 'three'
import type { Game } from './game.ts'
import { makeGiant } from './giant.ts'
import { makeHero, makeAunt } from './hero.ts'
import { neighbor, lostBag, market, lab, plaza } from './story.ts'
const V = T.Vector3
export function cinema(scene: T.Scene, maps: Surfaces) {
  const blackout = outage(scene)
  const locals = [makeAunt(maps, 3), makeAunt(maps, 4)]
  for (const npc of locals) scene.add(npc.root)
  const rescue = rescueProps(scene)
  const calls = callScenes(scene),
    signals = transmissions(scene)
  const home = apartment(scene, maps),
    indoors = interiors(scene, maps)
  const incident = incidents(scene),
    attack = threats(scene, maps),
    giant = makeGiant(scene, maps),
    stagecraft = sets(scene)
  let partner: ReturnType<typeof makeHero> | null = null
  let shot = '',
    time = 0
  return (g: Game, camera: T.PerspectiveCamera, dt: number) => {
    const s = g.story,
      stage = s.stage,
      p = g.p,
      m = s.modal,
      t = g.time
    const next = [s.index, s.line, m].join()
    if (next !== shot) {
      time = 0
      shot = next
    }
    time += dt
    if (partner) partner.root.visible = false
    const portrait = camera.aspect < 1
    const settle = 1 - Math.exp(-time * 0.57)
    const focus = (eye: T.Vector3, at: T.Vector3, fov = 42, shift = 0) => {
      camera.fov = fov
      camera.position.copy(eye)
      if (m === 'scene' || m === 'radio' || m === 'dispatch') camera.position.lerp(at, settle * 0.065)
      camera.lookAt(at)
      camera.rotateY(shift)
    }
    if (m === 'scene' && s.siege && !s.line && !s.siege.collapsed) {
      const arrival = Math.min(1, time / 1.6)
      s.siege.rise = 1 - (1 - arrival) ** 3
    } else if (s.siege) s.siege.rise = 1
    giant(g)
    incident(g)
    stagecraft(g)
    attack(g)
    calls(g)
    home(g, camera)
    indoors(g, camera, dt)
    signals(g)
    rescue(g)
    blackout(g)
    for (const [i, actor] of locals.entries()) {
      const l = s.life,
        field = g.outing && l.beat === 'handoff'
      const open = !s.active && !g.fight.active && !g.calls.active && l.hour >= 6 && l.hour < 21
      const rosa = g.outing && l.week === 2 && i === 1
      const spot = s.night.active
        ? i
          ? nightClinic
          : nightStop
        : rosa
          ? neighbor
          : i === 0
            ? cornerStop
            : clinicVan
      const speak =
        (m === 'dispatch' && !i) || m === 'radio' || (m === 'report' && l.report[1] === (i ? 'Rosa' : 'Luis'))
      actor.root.visible =
        !g.inside &&
        (s.night.active || open || rosa || (field && l.partner === (i ? 'Rosa' : 'Luis'))) &&
        spot.distanceTo(g.p) < 70
      if (!actor.root.visible) continue
      actor.root.position.copy(spot)
      const yaw = p.distanceTo(spot) < 6 ? Math.atan2(spot.x - p.x, spot.z - p.z) : i ? 0.29 : -1.3
      actor.root.rotation.y +=
        Math.atan2(Math.sin(yaw - actor.root.rotation.y), Math.cos(yaw - actor.root.rotation.y)) *
        (speak ? 1 : 1 - Math.exp(-9 * dt))
      actor.update(t + i, speak, g.speech)
    }
    if (g.inside) return
    if (m === 'radio' || m === 'dispatch') {
      const stop = m === 'dispatch' ? nightStop : g.target
      const at = stop.clone().add(new V(0, m === 'dispatch' ? 1.52 : 1.39, 0))
      const dir = p.clone().sub(stop).setY(0)
      if (dir.lengthSq() < 0.01) dir.z = 1
      dir.normalize().applyAxisAngle(new V(0, 1, 0), -0.52)
      focus(
        at
          .clone()
          .addScaledVector(dir, m === 'dispatch' ? 1.56 : 2.14)
          .add(new V(0, 0.13, 0)),
        at,
        portrait ? 69 : 41,
        portrait ? 0 : Math.atan(0.172 * Math.min(camera.aspect, 2.5)),
      )
      if (portrait) camera.rotateX(-0.31)
      return
    }
    if (m === 'title' && g.filmTime < cut) {
      const a = g.filmTime - hold
      const ramp = (lo: number, hi: number) => T.MathUtils.smoothstep(a, lo, hi)
      const wide = ramp(2.49, 4.6),
        orbit = ramp(3.38, 7.16),
        settle = ramp(6.14, 8.6)
      const angle = 3.53 - 3.72 * orbit
      const target = g.filmFace.clone().lerp(p.clone().add(new V(0, 1.06, -0.15)), wide)
      const d = (portrait ? 1.22 : 1.07) + 2.85 * wide - 1.57 * settle
      const y = 0.13 + 0.28 * wide + 1.52 * Math.sin(orbit * Math.PI)
      const eye = target.clone().add(new V(d * Math.sin(angle), y, d * Math.cos(angle)))
      eye.lerp(
        p.clone().add(new V(-0.2 + 0.16 * Math.sin(t * 0.39), 1.62 + 0.05 * Math.cos(0.7 * t), 2.69)),
        settle,
      )
      target.lerp(p.clone().add(new V(0, 1.18, -0.21)), settle)
      const flight = T.MathUtils.smoothstep(g.filmTime, launch - 0.04, launch + 0.68)
      let fov = (portrait ? 52 : 31) + (portrait ? 17 : 21) * wide - (portrait ? 6 : 10) * settle
      if (flight < 1) {
        // A lens-height dolly around the actor, revealing the rooftop on the pullback.
        const clock = g.filmTime
        const reveal = T.MathUtils.smoothstep(clock, 2.9, 5.36)
        const arc = 0.85 - 1.19 * T.MathUtils.smoothstep(clock, 2.1, 6.22)
        const close = g.filmFace.clone().add(new V(0, -0.094, 0.012))
        const mid = close.clone().lerp(p.clone().add(new V(0, 0.96, -0.05)), reveal)
        const distance = (portrait ? 1.34 : 0.985) + (portrait ? 2.26 : 3.58) * reveal
        const start = mid
          .clone()
          .add(new V(-Math.sin(arc) * distance, -0.043 - 0.39 * reveal, -Math.cos(arc) * distance))
        eye.lerp(start, 1 - flight)
        target.lerp(mid, 1 - flight)
        fov = T.MathUtils.lerp(portrait ? 46 : 30, fov, flight)
      }
      focus(eye, target, fov)
      camera.rotateY(settle * (portrait ? 0.006 : Math.atan(0.086 * Math.min(2.2, camera.aspect))))
      camera.rotateZ(flight * (0.08 + 0.016 * Math.cos(0.5 * t) - 0.34 * Math.sin(Math.PI * orbit)))
      return
    }
    if (m === 'title' || m === 'archive' || m === 'modes') {
      // A slow arc above Midtown. Keep the full pose on the right of the wordmark.
      const swing = 0.16 * Math.sin(t * 0.39)
      const eye = p.clone().add(new V(-0.2 + swing, 1.62 + 0.05 * Math.cos(0.7 * t), 2.69))
      focus(eye, p.clone().add(new V(0, 1.18, -0.21)), portrait ? 63 : 42)
      camera.rotateY(portrait ? 0.006 : Math.atan(0.086 * Math.min(2.2, camera.aspect)))
      camera.rotateZ(0.08 + 0.016 * Math.cos(0.5 * t))
      return
    }
    if (s.collapse && m === 'scene') {
      focus(p.clone().add(new V(-3.3, 3.7, -3)), s.supports[1], 58)
      return
    }
    if (s.backToClass && m === 'scene') {
      focus(p.clone().add(new V(0.74, 1.7, -1.95)), p.clone().add(new V(0, 1.32, 0)), 46)
      return
    }
    if (s.siege?.direct && s.siege.defeated) {
      const d = s.siege.unit!.pos
      if (s.siege.generatorFight) {
        const v = g.p.clone().sub(d).setY(0).normalize()
        const at = d.clone().addScaledVector(v, -3.5)
        at.y += 2.3 - s.siege.fall
        const eye = at.clone().addScaledVector(v, portrait ? 13 : 9)
        eye.add(new V(v.z * 5, 1.2 + s.siege.fall * 2, -v.x * 5))
        focus(eye, at, 54)
        return
      }
      focus(d.clone().add(new V(4, 3.8, 6)), d.clone().add(new V(0, 1.54, 0)), 56)
      return
    }
    if (s.siege?.defeated) {
      const a = s.siege.fall
      focus(
        stage.at.clone().add(new V(4 - a * 8, 3 + a * 2, -12)),
        stage.at.clone().add(new V(0, 9 - 7 * a, -39)),
        51 + a * 11,
      )
      return
    }
    if (!['scene', 'choice', 'credits', 'puzzle'].includes(m)) return
    const slide = 0.28 * Math.sin(time * 0.36)
    if (s.frequency.active && m === 'scene' && s.line === 0) {
      const q = s.frequency,
        at = q.point.clone()
      const eye =
        q.id === 0
          ? new V(9 + slide, 2.55, 6.6)
          : q.id === 1
            ? new V(3.8 + slide, 1.55, 3.5)
            : new V(-13 + slide, 5, 6.6)
      focus(
        at.clone().add(eye),
        at.clone().add(new V(0, q.id === 2 ? -1.6 : q.id === 1 ? -0.32 : -0.76, 0)),
        portrait ? 72 : 47,
      )
      return
    }
    const face = (a: number, range: number, y = 1.61, shift = 0) => {
      focus(
        p
          .clone()
          .add(
            new V(Math.sin(a + slide * 0.35) * range, y + slide * 0.3, -Math.cos(a + slide * 0.35) * range),
          ),
        p.clone().add(new V(0, 1.32, 0)),
        42,
        shift,
      )
    }
    if (stage.task === 'choice' || stage.task === 'end') {
      if (!partner) {
        partner = makeHero(maps)
        partner.change(1, 2)
        scene.add(partner.root)
      }
      partner.root.visible = true
      partner.root.position.copy(p).add(new V(-1.23, 0, 0.03))
      partner.root.rotation.y = -0.4
      partner.pose(t + 1, 0, false, false, 0, false, false, 1)
      partner.actionPose(g)
      if (stage.task === 'end' && s.line === 0 && m === 'scene') {
        const h = Math.min(1, time * 0.17)
        focus(
          p.clone().add(new V(-0.45, 2.2 + 4 * h, 4.2 + h * 6)),
          p.clone().add(new V(-0.7, 1.8 + 2 * h, 0)),
          54,
        )
      } else if (m === 'scene' && s.line % 2) {
        focus(p.clone().add(new V(-1.1 + slide, 1.78, -2.33)), p.clone().add(new V(-0.52, 1.19, 0)), 45)
      } else
        focus(
          p.clone().add(new V(-0.42 + slide, 2.06, 3.34)),
          p.clone().add(new V(-0.62, 1.23, 0)),
          48,
          m === 'scene' ? 0 : portrait ? 0.05 : 0.34,
        )
    } else if (stage.at === lab && stage.task === 'circuit') {
      focus(
        lab.clone().add(new V(2 + slide, 2.09, 2)),
        lab.clone().add(new V(0, 1.27, 0.18)),
        44,
        m === 'scene' ? -0.06 : 0.23,
      )
    } else if (stage.at === market && !stage.from) {
      focus(
        market.clone().add(new V(1 + slide, 1.79, -4.8)),
        market.clone().add(new V(0, 1.49, 1.1)),
        51,
        m === 'scene' ? 0 : 0.25,
      )
    } else if (stage.task === 'errand') {
      focus(
        p.clone().add(new V(0.57 + slide * 0.13, 1.68, s.line ? -2.63 : -1.62)),
        p.clone().add(new V(0, 1.48, 0)),
        s.line ? 41 : 36,
      )
    } else if (stage.task === 'theft') {
      focus(stage.at.clone().add(new V(2 + slide, 2.15, 6.4)), stage.at.clone().add(new V(-3, 1.4, -3)), 58)
    } else if (stage.task === 'rescue' || (stage.from === plaza && !s.line)) {
      focus(plaza.clone().add(new V(7 + slide * 3, 6.1 + slide, 15)), plaza.clone().add(new V(0, 3, -6)), 56)
    } else if (stage.siege && s.line !== 2) {
      const at = stage.at
      if (stage.siege === 'Sandman') {
        const height = 1.22 + T.MathUtils.smoothstep(time, 0, 3.2) * 10.6
        focus(
          at.clone().add(new V(9.6 - settle * 6.5, height, 3.4 - settle * 4.5)),
          at.clone().add(new V(0, 8, -34)),
          48,
        )
      } else if (stage.siege === 'Pitch') {
        focus(
          at.clone().add(new V(-6.4 + settle * 3.61, 0.74 + settle * 1.16, -6)),
          at.clone().add(new V(0.2, 6, -34)),
          63,
        )
      } else
        focus(
          p.clone().add(new V(-1.4 + slide + settle * 0.67, 1.43 + settle * 0.72, 2.8 - settle * 0.79)),
          at.clone().add(new V(-1, 5.45, -16)),
          54,
        )
    } else if (stage.cast && s.line % 2 === 0 && (s.line > 0 || stage.part !== 1)) {
      const boss = g.drones[s.line % g.drones.length]
      focus(
        boss.pos.clone().add(new V(1.14 + slide, 1.81, boss.heavy ? 4.48 : 3.85)),
        boss.pos.clone().add(new V(0, boss.heavy ? 1.72 : 1.47, 0)),
        48,
      )
    } else if (stage.task === 'fight' && !s.line) {
      focus(p.clone().add(new V(1.25 + slide, 1.87, 2.93)), stage.at.clone().add(new V(0, 1.26, 2)), 46)
    } else if (s.line % 2 || stage.task === 'fight') face(0.42, 1.86)
    else face(2.45, 2.87, 1.99)
  }
}
