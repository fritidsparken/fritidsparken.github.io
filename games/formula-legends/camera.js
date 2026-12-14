import { T, V, clamp, sin, cos, abs, min, max, mix } from './art.js'
export const angles = ['Cockpit', 'T-cam', 'Nära', 'Följebil', 'Framvinge', 'Sida', 'TV']
export function rig(cam) {
  let last = -1,
    from,
    age = 0,
    previous,
    tv = 0
  function orbit(target, angle, height, radius, fov) {
    cam.position.copy(target).add(V(sin(angle) * radius, Math.sin(height) * radius, -cos(angle) * radius))
    cam.lookAt(target)
    cam.fov = fov
    cam.updateProjectionMatrix()
    last = -1
  }
  function drive(path, a, index, dt, clock, snap = false) {
    let { d, x, v, angle } = a,
      car = path.place(new T.Object3D(), d, x, 0, angle),
      base = car.position
    const local = (x, y, z) => V(x, y, z).applyQuaternion(car.quaternion).add(base)
    let pos,
      target,
      fov,
      shake = ((sin(clock * 61) * 0.004 + sin(clock * 47) * 0.002) * v) / 90 + (a.bounce || 0) * 0.35
    if (index === 6 && (last !== 6 || d > tv + 27 || d < tv - 190)) tv = d + max(39, v * 1.41)
    let shift = clamp(v / 95)
    if (index === 0 || index === 1 || index === 4) {
      let [h, z, drop, f] =
        index === 0
          ? [0.963, -0.022, 0.19, 77]
          : index === 1
            ? [1.215, 0.35, 0.25, 77]
            : [0.291, -3.04, 0.011, 76]
      pos = local(0, h + shake, z)
      target = local(0, h + shake - drop * 12, z - 12)
      fov = f + shift * 6
    } else if (index === 5) {
      pos = local(-3.79, 1.072 + shake, -2.62)
      target = local(0, 0.45, -0.22)
      fov = 56
    } else if (index === 6) {
      pos = path.pos(tv, path.w * (sin(tv) > 0 ? 0.91 : -0.91), 4.19)
      target = local(0, 0.48, -0.5)
      fov = clamp(732 / pos.distanceTo(base), 12, 67)
    } else {
      let far = index === 3,
        h = far ? 3.53 : 2.075,
        z = far ? 8.76 : 5.74
      pos = path.pos(d - z, x, 0)
      let want = local(0, h + shake, z)
      want.y = pos.y + h + shake
      pos.y = want.y
      pos.lerp(want, 0.49)
      target = local(0, far ? 0.36 : 0.74, far ? -2.8 : -1.07)
      target.lerp(path.pos(d + 3.4, x, far ? 0.53 : 0.84), 0.21)
      fov = (far ? 55 : 53) + 8 * shift
      if (previous && last === index && !snap) {
        let weight = 1 - Math.exp(-dt * 14),
          move = base.clone().sub(previous)
        pos.lerp(cam.position.clone().add(move), 1 - weight)
      }
    }
    if (index !== last) {
      from = last < 0 ? null : { p: cam.position.clone().sub(base), q: cam.quaternion.clone(), f: cam.fov }
      age = 0
      last = index
    }
    previous = base
    age += dt
    cam.position.copy(pos)
    cam.lookAt(target)
    cam.fov = fov
    if (!snap && from && age < 0.34) {
      let t = age / 0.34,
        s = 1 - t * t * (3 - 2 * t)
      cam.position.lerp(from.p.clone().add(base), s)
      cam.quaternion.slerp(from.q, s)
      cam.fov = mix(fov, from.f, s)
    }
    cam.updateProjectionMatrix()
  }
  function intro(path, a, t) {
    if (t < 0.49) {
      cam.position.copy(path.pos(a.d + 102 - t * 179, 12 - t * 17, 23 - t * 32))
      cam.lookAt(path.pos(a.d + 16, 0, 1))
      cam.fov = 52
    } else if (t < 0.76) {
      let p = path.place(new T.Object3D(), a.d, a.x)
      cam.position.copy(p.localToWorld(V(1.63, 0.43, -3.61 + (t - 0.49) * 3)))
      cam.lookAt(path.pos(a.d + 1.41, a.x, 0.47))
      cam.fov = 47
    } else {
      cam.position.copy(path.pos(a.d - 5.74, a.x, 2.1 + (1 - t) * 9))
      cam.lookAt(path.pos(a.d + 1.62, a.x, 0.74))
      cam.fov = 53
    }
    cam.updateProjectionMatrix()
    last = -1
  }
  return {
    orbit,
    drive,
    intro,
    reset() {
      last = -1
    },
  }
}
export function photoEffect(renderer, camera) {
  let rt,
    quad,
    screen = new T.Scene(),
    lens = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)
  function draw(scene, focus, blur) {
    if (!rt) {
      let size = renderer.getDrawingBufferSize(new T.Vector2())
      rt = new T.WebGLRenderTarget(size.x, size.y, { depthTexture: new T.DepthTexture(size.x, size.y) })
      let m = new T.ShaderMaterial({
        uniforms: {
          colorTex: { value: rt.texture },
          depth: { value: rt.depthTexture },
          focus: { value: 0 },
          blur: { value: 0 },
          near: { value: camera.near },
          far: { value: camera.far },
          res: { value: size },
        },
        vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position,1.);}',
        fragmentShader: `varying vec2 v;uniform sampler2D colorTex,depth;uniform float focus,blur,near,far;uniform vec2 res;
 void main(){float z=near*far/(far-texture2D(depth,v).x*(far-near));float radius=clamp(abs(1.-focus/z),0.,1.)*blur;vec3 col=vec3(0.);
 for(int i=0;i<32;i++){float k=float(i)*2.39996;col+=texture2D(colorTex,v+vec2(cos(k),sin(k))*sqrt(float(i)/32.)*radius/res).rgb;}
 gl_FragColor=vec4(col/32.,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
      })
      quad = new T.Mesh(new T.PlaneGeometry(2, 2), m)
      screen.add(quad)
    }
    let u = quad.material.uniforms
    renderer.getDrawingBufferSize(u.res.value)
    rt.setSize(u.res.value.x, u.res.value.y)
    u.focus.value = focus
    u.blur.value = blur
    renderer.setRenderTarget(rt)
    renderer.render(scene, camera)
    renderer.setRenderTarget(null)
    renderer.render(screen, lens)
  }
  return draw
}
