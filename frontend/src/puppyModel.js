import * as T from "three";
const { sin, cos, PI, max, min } = Math;
const clamp = (x) => min(1, max(0, x));
function ramp(x) {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
}
const arc = (x) => sin(PI * clamp(x));

export function puppyModel(canvas) {
  const gl = canvas.getContext("webgl2", { alpha: true, antialias: true });
  if (!gl) return null;
  const renderer = new T.WebGLRenderer({
    canvas,
    context: gl,
    alpha: true,
    antialias: true,
  });
  renderer.setSize(
    window.innerWidth < 821 ? 152 : 248,
    window.innerWidth < 821 ? 152 : 248,
    false,
  );
  const scene = new T.Scene(),
    cam = new T.OrthographicCamera(-2.45, 2.45, 4.9, 0, 0.1, 50);
  cam.position.set(0, 0.32, 10);
  cam.rotation.x = -0.09;
  scene.add(new T.HemisphereLight(0xfff6ea, 0xe2cfdb, 1.7));
  function light(x, y, z, power, color) {
    const l = new T.DirectionalLight(color, power);
    l.position.set(x, y, z);
    scene.add(l);
  }
  light(-4, 6, 5, 2.25, 0xfff0da);
  light(4, 4, -3, 3, 0xffdda3);
  function group(parent, x = 0, y = 0, z = 0) {
    const obj = new T.Group();
    parent.add(obj);
    obj.position.set(x, y, z);
    return obj;
  }
  const fur = "#30272a",
    black = "#16131b",
    tan = "#c07a44",
    honey = "#f1b977",
    ivory = "#ffd89d";
  const ball = new T.SphereGeometry(1, 24, 16);
  const mats = new Map();
  function shape(parent, color, x, y, z, w, h, d, geo = ball) {
    if (!mats.has(color))
      mats.set(
        color,
        new T.MeshStandardMaterial({
          color,
          roughness: color === black ? 0.28 : 0.87,
        }),
      );
    const o = new T.Mesh(geo, mats.get(color));
    o.scale.set(w, h, d);
    parent.add(o);
    o.position.set(x, y, z);
    return o;
  }
  function sculpt(fn) {
    const g = new T.SphereGeometry(1, 48, 32),
      p = g.attributes.position;
    for (let i = 0; i < p.count; i++)
      p.setXYZ(i, ...fn(p.getX(i), p.getY(i), p.getZ(i)));
    g.computeVertexNormals();
    return g;
  }
  const root = group(scene),
    torso = group(root, 0, 1.02, 0),
    neck = group(torso, 0, 0.43, 0.44),
    head = group(neck, 0, 0.94, 0);
  shape(torso, fur, 0, 0, -0.1, 0.68, 0.69, 1.04);
  shape(torso, tan, 0, -0.08, 0.41, 0.59, 0.62, 0.64);
  shape(torso, ivory, 0, -0.05, 0.61, 0.43, 0.53, 0.51);
  shape(neck, "#009969", 0, 0, 0, 0.716, 0.25, 0.76);
  shape(neck, "#00543d", 0, -0.14, 0.765, 0.22, 0.23, 0.07);
  for (const s of [-1, 1])
    shape(
      neck,
      "#65ffcb",
      s * 0.064,
      -0.14,
      0.838,
      0.038,
      0.15,
      0.025,
    ).rotation.z = -s * 0.46;
  const skull = sculpt((x, y, z) => [
    x * (1 - 0.12 * y),
    y,
    z * (1 - 0.06 * y),
  ]);
  // Blend the saddle and cheek markings across a single continuous coat.
  const coat = shape(head, fur, 0, 0, 0, 1.11, 1.015, 0.985, skull);
  head.scale.setScalar(0.91);
  const positions = skull.attributes.position,
    colors = [];
  for (let i = 0; i < positions.count; i++) {
    const x = Math.abs(positions.getX(i)),
      y = positions.getY(i),
      z = positions.getZ(i);
    const mask =
      ramp((x - 0.22) * 3) * ramp((0.02 - y + 0.21 * sin(x * 4 - 2)) * 5);
    const tint = new T.Color("#251f21")
      .lerp(new T.Color("#b66c35"), mask)
      .lerp(new T.Color("#ffcd86"), mask * ramp(-y - 0.24));
    tint.multiplyScalar(1 + 0.12 * sin(203 * x + 41 * z) * cos(227 * y));
    colors.push(...tint.toArray());
  }
  skull.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
  coat.material = new T.MeshStandardMaterial({
    vertexColors: true,
    roughness: 1,
  });

  const earGeo = sculpt((x, y, z) => [
    x * (1 - 0.53 * y),
    y,
    z * (1 - 0.45 * y),
  ]);
  const ears = [],
    eyes = [],
    brows = [],
    legs = [];
  for (const s of [-1, 1]) {
    const ear = group(head, s * 0.64, 0.52, -0.21);
    ears.push(ear);
    shape(ear, fur, 0, 0.46, 0, 0.42, 0.79, 0.245, earGeo);
    shape(ear, tan, 0, 0.49, 0.087, 0.338, 0.66, 0.193, earGeo);
    shape(ear, "#804237", 0, 0.48, 0.138, 0.265, 0.52, 0.165, earGeo);

    const eye = group(head, s * 0.457, 0.056, 0.827);
    eye.scale.x = 0.87;
    eyes.push(eye);
    eye.rotation.y = s * 0.32;
    shape(eye, black, 0, 0, 0, 0.276, 0.315, 0.141);
    shape(eye, "#783a18", 0, -0.022, 0.015, 0.248, 0.273, 0.145);
    const pupil = group(eye);
    eye.userData.pupil = pupil;
    shape(pupil, "#100b11", 0, 0.012, 0.075, 0.179, 0.199, 0.102);
    const shine = shape(
      pupil,
      "#ffffff",
      -0.075,
      0.107,
      0.17,
      0.044,
      0.044,
      0.025,
    );
    shine.material.emissive.set(0xffffff);
    shape(pupil, "#ffffff", 0.093, -0.07, 0.169, 0.026, 0.026, 0.012);
    const brow = shape(
      head,
      honey,
      s * 0.47,
      0.438,
      0.752,
      0.192,
      0.094,
      0.085,
    );
    brows.push(brow);
    for (const front of [false, true]) {
      const leg = group(
        root,
        s * (front ? 0.422 : 0.447),
        0,
        front ? 0.53 : -0.64,
      );
      const upper = shape(
        leg,
        front ? tan : fur,
        0,
        0.77,
        0,
        0.282,
        0.522,
        0.29,
      );
      const shin = shape(leg, tan, 0, 0.46, 0, 0.219, 0.355, 0.222);
      const foot = group(leg, 0, 0.192, 0.1);
      shape(foot, honey, 0, 0, 0.064, 0.314, 0.21, 0.33);
      for (const i of [-1, 0, 1])
        shape(foot, "#efaf69", i * 0.147, -0.018, 0.263, 0.124, 0.142, 0.14);
      legs.push({ leg, s, front, upper, shin, foot });
    }
  }
  shape(head, "#49342d", 0, -0.315, 0.916, 0.475, 0.355, 0.475, skull);
  const jaw = group(head, 0, -0.47, 1.095);
  shape(jaw, black, 0, -0.047, 0.035, 0.366, 0.176, 0.208);
  const tongue = shape(jaw, "#ef7681", 0, -0.111, 0.178, 0.15, 0.18, 0.066);
  for (const s of [-1, 1])
    shape(head, "#916344", s * 0.17, -0.378, 1.091, 0.335, 0.259, 0.259);
  shape(
    head,
    black,
    0,
    -0.201,
    1.395,
    0.24,
    0.155,
    0.132,
    sculpt((x, y, z) => [x * (1 + 0.28 * y), y, z]),
  );
  const tail = [];
  let base = group(torso, 0, 0.12, -0.81);
  for (let i = 0; i < 8; i++) {
    base = group(base, 0, 0, i ? -0.185 : 0);
    tail.push(base);
    const r = 0.122 + 0.079 * sin(i * 0.47);
    shape(base, i < 6 ? fur : tan, 0, 0, -0.105, r, r, 0.227);
  }
  const shadow = shape(scene, black, 0, -0.015, 0, 1.25, 0.02, 1.12);
  shadow.material = new T.MeshBasicMaterial({
    color: 0x201429,
    transparent: true,
    opacity: 0.19,
  });
  const shade = new Uint8Array(64 * 64 * 4);
  for (let i = 0; i < 4096; i++)
    shade[4 * i + 3] = Math.round(
      255 *
        Math.exp(
          -(((i % 64) - 32) ** 2 + (Math.floor(i / 64) - 32) ** 2) / 370,
        ),
    );
  const map = new T.DataTexture(shade, 64, 64);
  map.needsUpdate = true;
  shadow.geometry = new T.PlaneGeometry(3.6, 2.2);
  shadow.scale.set(1, 1, 1);
  shadow.position.y = 0.005;
  shadow.rotation.x = -1.41;
  shadow.material.map = map;
  shadow.material.opacity = 0.48;
  const cache = {};
  function segment(obj, a, b) {
    const dir = b.clone().sub(a);
    obj.position.copy(a).lerp(b, 0.5);
    obj.scale.y = dir.length() / 2 + 0.137;
    obj.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize());
  }
  let distance = 0,
    offset = 0,
    velocity = 0,
    previous = "",
    returnFrom = 0;
  function render({ name: m, age: a, mood, count }, t, dt, x, y, limits) {
    const follow = (key, value, speed = 10) =>
      (cache[key] = T.MathUtils.damp(cache[key] ?? 0, value, speed, dt));
    if (previous !== m) {
      returnFrom = offset;
      previous = m;
    }
    const walk = m === "walk",
      back = m === "return",
      wake = m === "wake",
      rest = m === "rest",
      bark = m === "barking" || m === "wave",
      guard = m === "guard",
      alert = guard || bark || m === "suspicious" || m === "alert";
    const target = walk
      ? a < 1
        ? limits.left * ramp(a)
        : limits.left +
          (limits.right - limits.left) *
            (0.5 - 0.5 * cos((PI * (a - 1)) / 2.25))
      : back
        ? returnFrom * (1 - ramp(a / 0.94))
        : 0;
    const old = offset;
    offset = max(
      limits.left,
      min(limits.right, walk || back ? target : follow("home", 0)),
    );
    cache.home = offset;
    const delta = ((offset - old) * 4.9) / limits.width;
    distance += Math.abs(delta);
    velocity = follow("velocity", delta / max(0.01, dt), 14);
    const stride = clamp(Math.abs(velocity) * 0.85),
      phase = (distance * PI) / 0.39;
    const facing = follow(
      "facing",
      walk || back ? Math.tanh(velocity * 3) * 1.36 : 0,
      8,
    );
    const jump = ["jump", "hop", "celebrate"].includes(m),
      happy = m === "celebrate";
    const jumpTime = m === "hop" ? a * 1.55 : a;
    const up = jump ? arc((jumpTime - 0.12) / 0.53) : 0;
    const squash = jump
      ? arc(jumpTime / 0.13) + arc((jumpTime - 0.65) / 0.19)
      : 0;
    const beat = bark && a < (count ?? 1) * 0.39 ? arc((a % 0.39) / 0.185) : 0;
    const down = rest
      ? 1
      : m === "settle"
        ? ramp(a / 0.94)
        : wake
          ? 1 - ramp((a - 1.31) / 0.95)
          : 0;
    const stretch = wake ? arc((a - 1.18) / 1.08) : 0;
    const lying = follow("lie", down, 19);
    const bow = follow("bow", guard ? 0.31 : 0);
    const sniff = walk ? arc((a - 2.65) / 1.08) + arc((a - 7.2) / 1.12) : 0;
    const tracking = m === "idle" || m === "curious";
    const look = tracking ? (mood === "email" ? -0.57 : x) : 0;
    const pitch = tracking ? (mood === "email" ? 0.34 : y * 0.235) : 0;
    const lift = follow(
      "cover",
      m === "cover" ? 1 : m === "away" ? 0.93 : 0,
      15,
    );
    const wag = follow(
      "wag",
      happy
        ? 1
        : jump && a > 0.59
          ? 0.88
          : wake && a > 1.8
            ? 0.65
            : alert || rest
              ? 0
              : 0.12,
    );
    const blink = arc((((t + sin(0.83 * t) * 0.4) % 3.79) - 3.54) / 0.2);
    root.position.y = up * 0.34;
    root.rotation.y = facing;
    root.scale.setScalar(0.985 + 0.066 * beat);
    torso.position.y =
      1.02 +
      0.038 * stride * Math.abs(sin(phase)) -
      0.535 * lying -
      0.12 * squash -
      0.15 * bow +
      0.05 * beat +
      0.026 * sin(t * 3);
    torso.rotation.z = 0.025 * sin(t * 1.63) * (1 - lying);
    torso.rotation.x = bow + 0.27 * stretch + 0.24 * sniff;
    neck.position.y =
      0.43 -
      0.23 * lying -
      0.13 * bow +
      0.12 * beat +
      (wake ? 0.15 * arc((a - 0.75) / 1) : 0);
    head.rotation.y = follow("yaw", m === "away" ? 1.14 : look * 0.55, 10);
    head.rotation.x = follow(
      "pitch",
      pitch + sniff * 0.43 + 0.15 * lying - 0.17 * beat,
      16,
    );
    head.rotation.z = follow(
      "tilt",
      m === "curious" || m === "suspicious"
        ? 0.23
        : lying * 0.18 + sin(t * 1.65) * 0.035,
    );
    const yawn = m === "settle" ? arc((a - 0.55) / 1.38) : 0;
    jaw.position.y = -0.47 - 0.2 * beat - 0.22 * yawn - (happy ? 0.15 : 0);
    tongue.visible = happy || yawn > 0.37;
    for (let i = 0; i < 2; i++) {
      const s = i * 2 - 1;
      const droop = wake ? 1 - ramp((a - 0.28 * i) / 0.53) : lying;
      ears[i].rotation.z =
        -s *
        follow(
          "ear" + i,
          0.335 +
            0.56 * droop -
            (alert ? 0.185 : 0) +
            0.19 * beat +
            sin(t * 2.2 + i) * 0.04,
          12,
        );
      const closed = rest
        ? 1
        : wake
          ? 1 - ramp((a - 0.52 - i * 0.24) / 0.46)
          : m === "settle"
            ? ramp((a - 1.3) / 0.75)
            : blink;
      eyes[i].scale.y = 0.8 * max(0.065, 1 - closed - (guard ? 0.13 : 0));
      eyes[i].userData.pupil.position.x = follow("gaze" + i, look * 0.051, 32);
      brows[i].rotation.z = s * (guard ? 0.46 : -0.15);
    }
    tail.forEach((bone, i) => {
      bone.rotation.y = i ? -0.13 + wag * 0.15 * sin(16 * t - i * 0.32) : -0.75;
      bone.rotation.x = i ? 0.18 : guard ? 0.6 : -0.41;
    });
    for (const { s, front, upper, shin, foot, leg } of legs) {
      const cycle = phase + (front ? PI : 0) + (s === 1 ? PI : 0);
      // Advance swing feet, then move stance feet back by the travelled distance.
      const step = (cycle % (2 * PI)) / PI;
      const planted = step >= 1;
      const travel = planted ? 1.5 - step : ramp(step) - 0.5;
      const raise = front ? lift * (m === "away" && s < 0 ? 0.31 : 1) : 0;
      const wave = m === "wave" && front && s === 1 ? arc(a / 0.72) : 0;
      const ankle = foot.position;
      const reach = front ? 1 : -1;
      ankle.set(
        s * (raise * 0.035 + wave * 0.32 + bow * 0.42),
        0.196 +
          raise * 2.21 +
          wave * 1.08 +
          stride * (planted ? 0 : arc(step) ** 2) * 0.24,
        0.1 +
          raise * 1.15 +
          wave * 0.48 +
          reach * (lying * 0.32 + stretch * 0.34) +
          travel * 0.39 * min(1, stride * 2),
      );
      foot.rotation.x = -raise * 1.18 - wave * 0.68;
      const hip = new T.Vector3(
        0,
        torso.position.y - 0.06 - (front ? bow * 0.65 : 0),
        0,
      );
      const joint = hip.clone().lerp(ankle, 0.49);
      joint.z += front ? -0.14 : 0.16;
      joint.x = s * (0.035 + 0.245 * raise + 0.09 * lying);
      segment(upper, hip, joint);
      segment(shin, joint, ankle);
      leg.position.x = s * (front ? 0.422 : 0.447);
    }
    renderer.render(scene, cam);
    return offset;
  }
  return {
    render,
    dispose() {
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose();
      });
      map.dispose();
      renderer.dispose();
    },
  };
}
