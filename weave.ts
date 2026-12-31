import * as T from 'three'

// BC1 encodes sixteen texels as two RGB565 endpoints plus two bits per texel.
// Red controls yarn height, green controls roughness in the PBR material.
function packed(height: number, roughness: number) {
  return (Math.round(31 * height) << 11) | (Math.round(63 * roughness) << 5)
}
export function yarnLevel(width: number, level: number) {
  const blocks = Math.ceil(width / 4)
  const data = new Uint8Array(8 * blocks * blocks)
  const words = new DataView(data.buffer)
  const stride = 2 ** level
  const patterns: number[] = []
  for (let y = 0; y < 8; y++)
    for (let x = 0; x < 8; x++) {
      let code = 0
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 4; i++) {
          const u = stride * (x * 4 + i),
            v = stride * (y * 4 + j)
          // A 2/2 twill shifts one yarn on each successive row.
          const warp = ((Math.floor(u / 8) - Math.floor(v / 8)) & 3) < 2
          const t = warp ? u : v
          const phase = ((t % 8) + stride * 0.5) / 8
          const h = level >= 3 ? 0.5 : Math.sin(phase * Math.PI) * 0.85 + 0.14 * Math.sin(t * 2.1)
          const index = h > 0.84 ? 0 : h > 0.55 ? 2 : h > 0.24 ? 3 : 1
          code |= index << (2 * (j * 4 + i))
        }
      patterns.push(code)
    }
  let rng = 49151
  let offset = 0
  for (let y = 0; y < blocks; y++)
    for (let x = 0; x < blocks; x++) {
      rng = (Math.imul(1664525, rng) + 1013904223) >>> 0
      const fiber = (((rng >>> 22) / 1024 - 0.5) * 0.11) / stride
      const strength = Math.min(1, 4 / stride)
      const high = packed(0.56 + fiber + 0.32 * strength, 0.7 - 0.27 * strength)
      const low = packed(0.46 + fiber - 0.28 * strength, 0.7 + 0.23 * strength)
      words.setUint16(offset, high, true)
      words.setUint16(offset + 2, low, true)
      words.setUint32(offset + 4, patterns[(y & 7) * 8 + (x & 7)], true)
      offset += 8
    }
  return { data, width, height: width }
}
export function pcWeave() {
  const mips = Array.from({ length: 14 }, (_, i) => yarnLevel(8192 >> i, i))
  const tex = new T.CompressedTexture(mips, 8192, 8192, T.RGB_S3TC_DXT1_Format)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}
