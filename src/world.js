import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as shaders from './shaders.js'

const assetUrl =
  typeof INLINE_MODEL === 'string' ? INLINE_MODEL : import.meta.env.BASE_URL + 'model/tokyo.glb'
// Some servers unwrap .gz files on our behalf. Test the payload before
// decompressing and fall back to the ordinary GLB if a host rejects .gz.
async function fetchModel(signal) {
  const packed =
    typeof INLINE_MODEL === 'undefined' &&
    import.meta.env.PROD &&
    typeof DecompressionStream !== 'undefined'
  async function get(url) {
    const response = await fetch(url, { signal })
    if (!response.ok) throw new Error('Model response ' + response.status)
    return response.arrayBuffer()
  }
  if (packed) {
    try {
      const bytes = await get(assetUrl + '.gz')
      const head = new DataView(bytes)
      if (head.getUint32(0) === 0x676c5446) return bytes
      if (head.getUint16(0) === 0x1f8b) {
        const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
        const uncompressed = await new Response(stream).arrayBuffer()
        if (new DataView(uncompressed).getUint32(0) === 0x676c5446) return uncompressed
      }
    } catch (error) {
      if (signal.aborted) throw error
    }
  }
  return get(assetUrl)
}
const DEG = Math.PI / 180

// A repeatable massing study, not a geospatial data set. Modelled street gaps
// let the reader see the changing density of the skyline as the camera climbs.
function district(uniforms) {
  let seed = 1958
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const plan = []
  const block = (x, y, z, w, h, d, yaw) => {
    const transform = new T.Matrix4().makeRotationY(yaw)
    transform.scale(new T.Vector3(w, h, d))
    transform.setPosition(x, y, z)
    plan.push(transform)
  }
  for (let i = -25; i <= 25; i++) {
    for (let j = -25; j <= 25; j++) {
      const x = i * 61,
        z = j * 61,
        d = Math.hypot(x, z)
      if (d < 142 || d > 1510 || Math.abs(i + j * 2 + 4) < 1.1 || random() < 0.088) continue
      const yaw = random() > 0.8 ? 0.18 : 0
      const rows = d < 615 ? 2 : 1
      for (let s = 0; s < rows; s++)
        for (let t = 0; t < rows; t++) {
          const bx = x + (s - 0.5 * (rows - 1)) * 26 + random() * 2
          const bz = z + (t - 0.5 * (rows - 1)) * 26 + random() * 2
          const w = (31 + random() * 19) / rows
          const dep = (33 + random() * 16) / rows
          const h =
            (9 + Math.pow(random(), 2.4) * 38 + (random() > 0.91 && d > 360 ? random() * 99 : 0)) *
            (d < 205 ? 0.55 : 1)
          block(bx, h / 2 - 0.3, bz, w, h, dep, yaw)
          if (d < 580 || h > 54) block(bx + 1, h + 1.1, bz - 1, w * 0.66, 3.2, dep * 0.61, yaw)
          if (h > 69) block(bx - 2, h + 4.1, bz, w * 0.21, 4.2, dep * 0.4, yaw)
        }
    }
  }
  const mesh = new T.InstancedMesh(
    new T.BoxGeometry(1, 1, 1),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: shaders.cityVertex,
      fragmentShader: shaders.cityFragment,
    }),
    plan.length
  )
  plan.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.name = 'Illustrative blocks'
  mesh.computeBoundingSphere()
  return mesh
}

function park(uniforms) {
  // Small low-poly tree canopies around the tower precinct. Colours are
  // intentionally close to the neutral architectural model in daylight.
  let seed = 6125
  const r = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const transforms = []
  function oval(x, y, z, rx, ry, rz) {
    const matrix = new T.Matrix4().makeRotationY(r() * 2 * Math.PI)
    matrix.scale(new T.Vector3(rx, ry, rz))
    matrix.setPosition(x, y, z)
    transforms.push(matrix)
  }
  for (let j = 0; j < 540; j++) {
    const x = 300 * (r() - 0.5),
      z = 300 * (r() - 0.5)
    const near = Math.min(Math.abs(x), Math.abs(z)),
      far = Math.max(Math.abs(x), Math.abs(z))
    if (far < 57 || near < 12 || far > 134 || Math.abs(far - 79) < 9 || Math.abs(near - 79) < 8)
      continue
    if (z > 30 && x > 0 && far > 78 && r() > 0.1) continue
    const h = (1.45 + r() * 2.4) * (far > 110 ? 1.32 : 1)
    oval(x, h * 0.8, z, 0.37, h, 0.37)
    oval(x, h * 1.66, z, h * 0.94, h * 1.12, h * 1.13)
    oval(x + h * 0.62, h * 1.4, z + 0.4, h * 0.76, h * 0.9, h * 0.77)
    oval(x - h * 0.63, h * 1.58, z - h * 0.33, h * 0.8, h * 1.12, h * 0.73)
  }
  const trees = new T.InstancedMesh(
    new T.IcosahedronGeometry(1, 1),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: shaders.cityVertex,
      fragmentShader: shaders.parkFragment,
    }),
    transforms.length
  )
  transforms.forEach((m, i) => trees.setMatrixAt(i, m))
  trees.name = 'Shiba • stylised canopy'
  return trees
}

function lights(uniforms) {
  const positions = [],
    sizes = [],
    values = []
  function lamp(x, y, z, d, gain) {
    positions.push(x, y, z)
    sizes.push(d)
    values.push(gain)
  }
  for (const [y, r, size] of [
    [7, 42, 58],
    [41, 26, 72],
    [68, 17, 64],
    [100, 12, 50],
    [117, 13, 54],
    [130, 15, 49],
    [148, 8, 37],
    [173, 7, 35],
    [193, 6, 37],
    [219, 6, 39],
    [227, 6, 28],
    [249, 6, 21],
    [268, 2, 23],
    [313, 1, 11],
  ]) {
    for (let k = 0; k < 4; k++) {
      const a = (Math.PI / 2) * k
      lamp(r * Math.cos(a), y, r * Math.sin(a), size, 0.48)
      lamp(r * (Math.cos(a) + Math.sin(a)), y, r * (Math.cos(a) - Math.sin(a)), size * 0.72, 0.44)
    }
  }
  lamp(0, 330.7, 0, 12, 1)
  for (let i = 0; i < 72; i++) {
    const x = (Math.floor(i / 4) - 8.5) * 9
    const k = i % 4
    if (i % 7)
      lamp(k % 2 ? x : k === 0 ? 77 : -77, 2.1, k % 2 === 0 ? x : k === 1 ? 77 : -77, 13, 0.2)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('size', new T.Float32BufferAttribute(sizes, 1))
  geo.setAttribute('strength', new T.Float32BufferAttribute(values, 1))
  const mat = new T.ShaderMaterial({
    uniforms,
    vertexShader: shaders.glowVertex,
    fragmentShader: shaders.glowFragment,
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
  })
  return new T.Points(geo, mat)
}

function makeMaterial(shared, original, assembly, finish) {
  const mast = assembly === 'Mast'
  const color = original.color.clone().convertLinearToSRGB()
  const is = (...names) => ({ value: Number(names.includes(finish)) })
  return new T.ShaderMaterial({
    name: assembly + ' / ' + finish,
    uniforms: {
      ...shared,
      enamel: { value: color },
      windowPane: is('Glass', 'Glint'),
      railLight: is('Lamp'),
      beacon: is('Beacon'),
      painted: is('Enamel', 'Porcelain', 'Oxide'),
      whiteSteel: is('Porcelain'),
      isDeck: { value: +(assembly === 'MainDeck') },
      isArray: { value: +(assembly === 'Arrays') },
      isMast: { value: +mast },
      isLift: { value: +(assembly === 'Lift') },
    },
    vertexShader: shaders.solidVertex,
    fragmentShader: shaders.towerFragment,
  })
}

export async function createWorld(canvas, signal) {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
  const [gltf] = await Promise.all([
    loader.parseAsync(await fetchModel(signal), ''),
    MeshoptDecoder.ready,
  ])
  signal.throwIfAborted()
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.debug.onShaderError = (gl, program, vs, fs) => {
    throw new Error(
      [gl.getShaderInfoLog(vs), gl.getShaderInfoLog(fs), gl.getProgramInfoLog(program)].join(' ')
    )
  }
  const scene = new T.Scene()
  const model = gltf.scene
  const camera = new T.PerspectiveCamera(32, 1, 0.5, 5000)
  const resolution = Math.min(
    renderer.capabilities.maxTextureSize,
    matchMedia('(pointer:coarse)').matches ? 1536 : 3072
  )
  const shadow = new T.WebGLRenderTarget(resolution, resolution, {
    depthBuffer: true,
    stencilBuffer: false,
  })
  shadow.depthTexture = new T.DepthTexture(resolution, resolution, T.UnsignedIntType)
  const sun = new T.OrthographicCamera(-139, 139, 192, -192, 0.1, 890)
  sun.position.set(1, 0.94, 0.64).normalize().multiplyScalar(455)
  sun.position.y += 154
  sun.lookAt(0, 154, 0)
  sun.updateMatrixWorld()
  const sunMatrix = new T.Matrix4().multiplyMatrices(sun.projectionMatrix, sun.matrixWorldInverse)
  const uniforms = {
    sunMatrix: { value: sunMatrix },
    texel: { value: 1 / resolution },
    sunDepth: { value: shadow.depthTexture },
    night: { value: 0 },
    summer: { value: 0 },
    hoist: { value: 0 },
    coat: { value: 0 },
    joinY: { value: 252.65 },
    centre: { value: 0.5 },
    pixels: { value: new T.Vector2() },
    invProjection: { value: camera.projectionMatrixInverse },
    eye: { value: camera.matrixWorld },
  }
  const mast = new T.Group()
  const backdrop = new T.Group()
  uniforms.sliceDepth = { value: 0 }
  const sky = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: shaders.skyVertex,
      fragmentShader: shaders.skyFragment,
      depthTest: false,
      depthWrite: false,
    })
  )
  sky.frustumCulled = false
  sky.renderOrder = -10
  const base = new T.Mesh(
    new T.PlaneGeometry(9000, 9000),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: shaders.solidVertex,
      fragmentShader: shaders.groundFragment,
    })
  )
  base.rotation.x = -Math.PI / 2
  base.position.y = -0.01
  const points = lights(uniforms)
  backdrop.add(district(uniforms), park(uniforms), base, points)
  const mastMeshes = []
  model.traverse((o) => {
    if (!o.isMesh) return
    const old = o.material
    const data = o.userData.assembly ? o.userData : o.parent.userData
    const assembly = data.assembly || o.parent.name.split('__')[0]
    o.material = makeMaterial(uniforms, old, assembly, data.finish || old.name)
    if (assembly === 'MainDeck') o.material.side = T.DoubleSide
    if (assembly === 'Mast') mastMeshes.push(o)
    old.dispose()
  })
  if (!mastMeshes.length) throw Error('Antenna assembly missing')
  model.updateMatrixWorld(true)
  mastMeshes.forEach((m) => mast.attach(m))
  scene.add(sky, backdrop, model, mast)
  // Static geometry only. Render once per context, even when orbiting.
  const caster = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false })
  let mapped = false
  const resetShadow = () => {
    mapped = false
  }
  canvas.addEventListener('webglcontextrestored', resetShadow)
  function drawShadow() {
    scene.overrideMaterial = caster
    sky.visible = backdrop.visible = false
    mast.position.y = 0
    renderer.setRenderTarget(shadow)
    renderer.render(scene, sun)
    renderer.setRenderTarget(null)
    scene.overrideMaterial = null
    sky.visible = backdrop.visible = true
    mapped = true
  }
  const point = new T.Vector3()
  const project = (y) => {
    point.set(0, y, 0).project(camera)
    return { x: (point.x + 1) / 2, y: (1 - point.y) / 2 }
  }
  let lastW = 0,
    lastH = 0
  function draw({
    w,
    h,
    ratio,
    kind,
    view,
    night,
    summer,
    offset = 0,
    coat = 0,
    slice = 0,
    portrait = false,
  }) {
    const width = Math.max(1, Math.round(w * ratio)),
      height = Math.max(1, Math.round(h * ratio))
    if (lastW !== width || lastH !== height) {
      renderer.setSize(width, height, false)
      uniforms.pixels.value.set(width, height)
      lastW = width
      lastH = height
    }
    if (!mapped) drawShadow()
    const isHoist = kind === 'hoist',
      scaled = kind === 'ascent'
    const cx = portrait ? 0.5 : scaled ? 0.65 : isHoist ? 0.254 : kind === 'night' ? 0.705 : 0.5
    const cy = portrait && scaled ? 0.559 : kind === 'viewer' && !portrait ? 0.47 : 0.5
    const az = view.azimuth * DEG,
      el = view.elevation * DEG
    const span = view.span
    const fov = kind === 'hoist' ? 17 : 32
    const radius = span / (2 * Math.tan((fov * DEG) / 2))
    camera.fov = fov
    camera.position.set(
      radius * Math.sin(az) * Math.cos(el),
      view.y + radius * Math.sin(el),
      radius * Math.cos(az) * Math.cos(el)
    )
    camera.position.y = Math.max(camera.position.y, 3.2)
    camera.lookAt(0, view.y, 0)
    camera.setViewOffset(width, height, width * (0.5 - cx), height * (0.5 - cy), width, height)
    camera.updateMatrixWorld()
    uniforms.centre.value = cx
    uniforms.night.value = night
    uniforms.summer.value = summer
    uniforms.hoist.value = Number(isHoist)
    uniforms.joinY.value = 252.65 + offset
    uniforms.coat.value = coat
    uniforms.sliceDepth.value = slice
    // The lift study deliberately exposes a concealed part of the mast.
    mast.position.y = offset
    for (const mesh of mastMeshes) {
      mesh.renderOrder = isHoist ? 10 : 0
      mesh.material.depthTest = !isHoist
      mesh.material.depthWrite = !isHoist
    }
    backdrop.visible = !isHoist
    points.visible = night > 0.015
    renderer.render(scene, camera)
    if (isHoist) return [project(333 + offset), project(252.65), project(242 + offset)]
  }
  function dispose() {
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
      if (o.isInstancedMesh) o.dispose()
    })
    canvas.removeEventListener('webglcontextrestored', resetShadow)
    caster.dispose()
    shadow.depthTexture?.dispose()
    shadow.dispose()
    renderer.dispose()
    renderer.forceContextLoss()
  }
  return { draw, dispose }
}
