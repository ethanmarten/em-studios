/**
 * EMi — original, texture-free desktop companion.
 * Front: +Z. Feet: Y=0. Height: ~3.55. The owner controls `root`.
 * update(seconds, { pose, lookX, lookY, speed, reducedMotion }) is allocation-free.
 * Supported poses: idle, held, falling, landing, sleep, wave, thinking, talking, sit.
 */
export function createEmiModel(THREE) {
  const root = new THREE.Group();
  root.name = 'EMi';
  const rig = new THREE.Group();
  root.add(rig);

  const materials = {
    shell: new THREE.MeshStandardMaterial({ color: 0x182941, metalness: 0.66, roughness: 0.3 }),
    armor: new THREE.MeshStandardMaterial({ color: 0x233b58, metalness: 0.6, roughness: 0.29 }),
    titanium: new THREE.MeshStandardMaterial({ color: 0xb0bdc9, metalness: 0.82, roughness: 0.28 }),
    rubber: new THREE.MeshStandardMaterial({ color: 0x0b1420, metalness: 0.12, roughness: 0.63 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x020e17, metalness: 0.48, roughness: 0.16 }),
    reflection: new THREE.MeshStandardMaterial({ color: 0x183047, metalness: 0.45, roughness: 0.2 }),
    led: new THREE.MeshStandardMaterial({ color: 0x5cf8ff, emissive: 0x16dce9, emissiveIntensity: 1.7, roughness: 0.24, metalness: 0.1 }),
  };
  const geometries = new Set();
  const track = (geometry) => { geometries.add(geometry); return geometry; };
  const sphere = track(new THREE.SphereGeometry(1, 16, 12));
  const cylinder = track(new THREE.CylinderGeometry(1, 1, 1, 16));
  const capsule = track(new THREE.CapsuleGeometry(0.07, 0.15, 4, 8));

  // Bevels carry real highlights at small display sizes; no environment map required.
  function roundedBox(w, h, d, r, bevel = 0.035) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    const g = new THREE.ExtrudeGeometry(s, {
      depth: d, bevelEnabled: bevel > 0, bevelSize: bevel,
      bevelThickness: bevel, bevelSegments: 3, steps: 1, curveSegments: 7,
    });
    g.translate(0, 0, -d / 2);
    g.clearGroups();
    return track(g);
  }
  function mesh(parent, geometry, material, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
    const m = new THREE.Mesh(geometry, material);
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.castShadow = material !== materials.led;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function group(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }
  function rod(parent, material, x, y, z, radius, length, axis = 'y') {
    const m = mesh(parent, cylinder, material, x, y, z, radius, length, radius);
    if (axis === 'x') m.rotation.z = Math.PI / 2;
    if (axis === 'z') m.rotation.x = Math.PI / 2;
    return m;
  }
  function line(parent, points, radius, material, closed = false) {
    const curve = new THREE.CatmullRomCurve3(points, closed, 'centripetal');
    return mesh(parent, track(new THREE.TubeGeometry(curve, Math.max(12, points.length * 4), radius, 5, closed)), material);
  }

  // Compact armored body and an engraved, emissive EM/infinity badge.
  const torso = group(rig, 0, 1.58, 0);
  mesh(torso, roundedBox(1.05, 0.91, 0.59, 0.22, 0.065), materials.shell);
  mesh(torso, roundedBox(0.76, 0.64, 0.055, 0.14, 0.025), materials.armor, 0, 0.03, 0.34);
  mesh(torso, roundedBox(0.43, 0.21, 0.018, 0.035, 0.009), materials.rubber, 0, 0.22, 0.397);
  const emblem = group(torso, -0.15, 0.22, 0.418);
  // Discrete bars keep the logo legible without loading fonts or raster textures.
  const bar = track(new THREE.BoxGeometry(1, 1, 0.008));
  mesh(emblem, bar, materials.led, 0, 0, 0, 0.018, 0.115);
  mesh(emblem, bar, materials.led, 0.036, 0.05, 0, 0.07, 0.016);
  mesh(emblem, bar, materials.led, 0.033, 0, 0, 0.064, 0.016);
  mesh(emblem, bar, materials.led, 0.036, -0.05, 0, 0.07, 0.016);
  mesh(emblem, bar, materials.led, 0.13, 0, 0, 0.018, 0.115);
  mesh(emblem, bar, materials.led, 0.25, 0, 0, 0.018, 0.115);
  const diagonalA = mesh(emblem, bar, materials.led, 0.159, 0.021, 0, 0.016, 0.077);
  diagonalA.rotation.z = 0.65;
  const diagonalB = mesh(emblem, bar, materials.led, 0.22, 0.021, 0, 0.016, 0.077);
  diagonalB.rotation.z = -0.65;
  const infinityPoints = [];
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * Math.PI * 2;
    infinityPoints.push(new THREE.Vector3(0.16 * Math.cos(a), -0.055 + 0.07 * Math.sin(2 * a), 0.41));
  }
  line(torso, infinityPoints, 0.014, materials.led, true);
  for (const side of [-1, 1]) {
    const seam = mesh(torso, bar, materials.led, side * 0.432, 0.11, 0.32, 0.02, 0.13, 1);
    seam.rotation.z = side * 0.6;
  }
  rod(rig, materials.rubber, 0, 2.08, 0, 0.21, 0.23);
  rod(rig, materials.titanium, 0, 2.13, 0, 0.19, 0.075);

  const head = group(rig, 0, 2.76, 0.01);
  mesh(head, roundedBox(1.85, 1.14, 0.77, 0.35, 0.075), materials.shell);
  mesh(head, roundedBox(1.77, 1.06, 0.1, 0.33, 0.025), materials.titanium, 0, -0.005, 0.421);
  mesh(head, roundedBox(1.64, 0.94, 0.085, 0.3, 0.025), materials.glass, 0, -0.005, 0.482);
  // A restrained upper glass strip catches light without obstructing the eyes.
  mesh(head, roundedBox(1.31, 0.07, 0.008, 0.03, 0.004), materials.reflection, 0, 0.356, 0.544);
  for (const side of [-1, 1]) {
    rod(head, materials.rubber, side * 0.95, -0.01, -0.04, 0.23, 0.1, 'x');
    rod(head, materials.titanium, side * 1.005, -0.01, -0.04, 0.17, 0.045, 'x');
  }
  rod(head, materials.rubber, 0.45, 0.681, -0.08, 0.035, 0.19);
  mesh(head, sphere, materials.titanium, 0.45, 0.78, -0.08, 0.06, 0.065, 0.06);
  mesh(head, sphere, materials.led, 0.45, 0.806, -0.045, 0.027, 0.025, 0.026);

  const eyeGeometry = roundedBox(0.125, 0.28, 0.012, 0.062, 0.008);
  const eyes = [];
  const sleepingEyes = [];
  const closedPoints = [];
  for (let i = 0; i <= 16; i++) {
    const a = Math.PI * (0.12 + i / 16 * 0.76);
    closedPoints.push(new THREE.Vector3(Math.cos(a) * 0.135, -Math.sin(a) * 0.09, 0));
  }
  const closedGeometry = track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(closedPoints), 20, 0.022, 6, false));
  for (const side of [-1, 1]) {
    const eye = mesh(head, eyeGeometry, materials.led, side * 0.36, 0.015, 0.55);
    eye.rotation.z = side * -0.08;
    eyes.push(eye);
    const closedEye = mesh(head, closedGeometry, materials.led, side * 0.36, 0, 0.56);
    closedEye.visible = false;
    sleepingEyes.push(closedEye);
  }
  const mouth = mesh(head, roundedBox(0.14, 0.025, 0.008, 0.012, 0.002), materials.led, 0, -0.24, 0.56);
  mouth.visible = false;

  const upperArmGeometry = roundedBox(0.27, 0.32, 0.28, 0.09, 0.025);
  const forearmGeometry = roundedBox(0.31, 0.34, 0.3, 0.105, 0.025);
  const arms = [];
  for (const side of [-1, 1]) {
    const shoulder = group(rig, side * 0.66, 1.91, 0);
    rod(shoulder, materials.titanium, 0, 0, 0, 0.192, 0.2, 'x');
    mesh(shoulder, upperArmGeometry, materials.shell, side * 0.055, -0.23, 0);
    const elbow = group(shoulder, side * 0.055, -0.4, 0);
    mesh(elbow, sphere, materials.rubber, 0, 0, 0, 0.133, 0.133, 0.133);
    mesh(elbow, forearmGeometry, materials.armor, 0, -0.205, 0);
    rod(elbow, materials.titanium, 0, -0.37, 0, 0.159, 0.065);
    const hand = group(elbow, 0, -0.49, 0);
    mesh(hand, sphere, materials.rubber, 0, 0, 0, 0.15, 0.16, 0.105);
    for (let f = 0; f < 3; f++) {
      const finger = mesh(hand, capsule, materials.shell, (f - 1) * 0.088, -0.12, 0.026, 0.58, 0.58, 0.68);
      finger.rotation.x = -0.25;
    }
    const thumb = mesh(hand, capsule, materials.shell, -side * 0.14, -0.018, 0.065, 0.65, 0.65, 0.7);
    thumb.rotation.z = side * -0.65;
    arms.push({ shoulder, elbow, hand, side });
  }

  const thighGeometry = roundedBox(0.3, 0.34, 0.31, 0.07, 0.025);
  const shinGeometry = roundedBox(0.29, 0.31, 0.29, 0.06, 0.025);
  const footGeometry = roundedBox(0.43, 0.19, 0.57, 0.09, 0.035);
  const soleGeometry = roundedBox(0.45, 0.075, 0.6, 0.085, 0.02);
  const legs = [];
  for (const side of [-1, 1]) {
    const hip = group(rig, side * 0.29, 1.1, 0);
    mesh(hip, sphere, materials.rubber, 0, 0, 0, 0.18, 0.18, 0.18);
    mesh(hip, thighGeometry, materials.shell, 0, -0.245, 0);
    const knee = group(hip, 0, -0.49, 0);
    rod(knee, materials.titanium, 0, 0, 0, 0.15, 0.3, 'x');
    mesh(knee, roundedBox(0.23, 0.21, 0.025, 0.045, 0.015), materials.titanium, 0, 0, 0.15);
    mesh(knee, shinGeometry, materials.armor, 0, -0.225, 0);
    const ankle = group(knee, 0, -0.43, 0);
    mesh(ankle, footGeometry, materials.shell, 0, -0.035, 0.105);
    mesh(ankle, soleGeometry, materials.titanium, 0, -0.12, 0.12);
    mesh(ankle, bar, materials.led, 0, 0.047, 0.29, 0.17, 0.018, 1);
    legs.push({ hip, knee, ankle, side });
  }

  let previousTime = -1;
  let sleepMix = 0;
  const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
  const approach = (current, target, amount) => current + (target - current) * amount;
  const emptyState = Object.freeze({});

  function update(timeSeconds, state = emptyState) {
    const t = Number.isFinite(timeSeconds) ? timeSeconds : 0;
    const dt = previousTime < 0 ? 1 / 60 : clamp(t - previousTime, 0, 0.06);
    previousTime = t;
    const smooth = 1 - Math.exp(-dt * 11);
    const pose = state.pose || 'idle';
    const reduced = Boolean(state.reducedMotion);
    const lookX = clamp(Number(state.lookX) || 0, -1, 1);
    const lookY = clamp(Number(state.lookY) || 0, -1, 1);
    const speed = clamp(Number(state.speed) || 0, 0, 1);
    const held = pose === 'held';
    const falling = pose === 'falling';
    const landing = pose === 'landing';
    const sleep = pose === 'sleep';
    const seated = sleep || pose === 'sit';
    const wave = pose === 'wave' || pose === 'play';
    const thinking = pose === 'thinking';
    const talking = pose === 'talking' || pose === 'talk';
    const motion = reduced ? 0 : 1;
    const breath = Math.sin(t * (sleep ? 1.6 : 2.2)) * motion;
    const flutter = Math.sin(t * 17) * motion;
    const stride = Math.sin(t * 11) * speed * motion;
    sleepMix = approach(sleepMix, sleep ? 1 : 0, smooth);

    // These offsets keep the beveled shoe soles at the owner's ground plane.
    const bodyY = sleep ? -0.40 : seated ? -0.485 : landing ? -0.045 : 0;
    rig.position.y = approach(rig.position.y, bodyY + breath * (seated ? 0.012 : 0.018), smooth);
    rig.rotation.x = approach(rig.rotation.x, landing ? 0.16 : falling ? -0.1 : sleep ? 0.08 : 0, smooth);
    rig.rotation.z = approach(rig.rotation.z, held ? flutter * 0.035 : breath * 0.009, smooth);
    torso.rotation.y = approach(torso.rotation.y, lookX * 0.035, smooth);
    head.rotation.x = approach(head.rotation.x, sleep ? 0.19 : thinking ? -0.11 : -lookY * 0.17 + breath * 0.012, smooth);
    head.rotation.y = approach(head.rotation.y, lookX * 0.25, smooth);
    head.rotation.z = approach(head.rotation.z, thinking ? -0.16 : held ? flutter * 0.045 : -lookX * 0.045, smooth);

    for (let i = 0; i < arms.length; i++) {
      const a = arms[i], side = a.side;
      let shoulderX = -0.15 - stride * side * 0.32;
      let shoulderZ = side * 0.12;
      let elbowX = -0.25;
      let handZ = 0;
      if (held) { shoulderX = -0.36 + flutter * side * 0.2; shoulderZ = side * (1.9 + flutter * 0.18); elbowX = -0.35 + flutter * 0.16; }
      else if (falling) { shoulderX = -0.35; shoulderZ = side * 1.02; elbowX = -0.2; }
      else if (landing) { shoulderX = -0.8; shoulderZ = side * 0.6; elbowX = -0.44; }
      else if (seated) { shoulderX = -0.58; shoulderZ = side * 0.12; elbowX = -0.48; }
      else if (wave && side === 1) { shoulderX = -0.15; shoulderZ = 2.14; elbowX = -0.4; handZ = Math.sin(t * 9) * 0.38 * motion; }
      else if (thinking && side === 1) { shoulderX = -0.8; shoulderZ = -0.2; elbowX = -1.62; }
      else if (talking) { shoulderX = -0.35; shoulderZ = side * (0.33 + Math.sin(t * 4.2 + side) * 0.09 * motion); elbowX = -0.5; }
      a.shoulder.rotation.x = approach(a.shoulder.rotation.x, shoulderX, smooth);
      a.shoulder.rotation.z = approach(a.shoulder.rotation.z, shoulderZ, smooth);
      a.elbow.rotation.x = approach(a.elbow.rotation.x, elbowX, smooth);
      a.hand.rotation.z = approach(a.hand.rotation.z, handZ, smooth);
    }
    for (let i = 0; i < legs.length; i++) {
      const l = legs[i], side = l.side;
      let hipX = stride * side * 0.35;
      let kneeX = Math.max(0, -stride * side) * 0.3;
      let hipZ = side * 0.025;
      let ankleX = 0;
      if (seated) { hipX = -1.26; kneeX = 0.14; hipZ = side * 0.18; ankleX = 0.05; }
      else if (held) { hipX = -0.35 + Math.sin(t * 12 + side * 2) * 0.22 * motion; kneeX = 0.3; hipZ = side * 0.16; }
      else if (falling) { hipX = -0.2; kneeX = 0.23; hipZ = side * 0.18; }
      else if (landing) { hipX = -0.64; kneeX = 1.12; ankleX = -0.48; hipZ = side * 0.15; }
      l.hip.rotation.x = approach(l.hip.rotation.x, hipX, smooth);
      l.hip.rotation.z = approach(l.hip.rotation.z, hipZ, smooth);
      l.knee.rotation.x = approach(l.knee.rotation.x, kneeX, smooth);
      l.ankle.rotation.x = approach(l.ankle.rotation.x, ankleX, smooth);
    }

    const blinkPhase = ((t + 1.7) % 4.9);
    const blink = reduced ? 1 : blinkPhase < 0.16 ? Math.max(0.035, Math.abs(blinkPhase - 0.08) / 0.08) : 1;
    const eyeOpen = Math.max(0.02, blink * (1 - sleepMix));
    for (let i = 0; i < eyes.length; i++) {
      const side = i ? 1 : -1;
      eyes[i].visible = sleepMix < 0.96;
      eyes[i].scale.y = eyeOpen * (held ? 1.16 : thinking && i === 0 ? 0.7 : 1);
      eyes[i].position.x = approach(eyes[i].position.x, side * 0.36 + lookX * 0.09, smooth);
      eyes[i].position.y = approach(eyes[i].position.y, 0.015 + lookY * 0.065, smooth);
      sleepingEyes[i].visible = sleepMix > 0.04;
      sleepingEyes[i].scale.x = sleepMix;
      sleepingEyes[i].scale.y = sleepMix;
    }
    mouth.visible = talking;
    mouth.scale.y = 1 + (talking ? (0.5 + Math.sin(t * 17) * 0.5) * 3 * motion : 0);
    materials.led.emissiveIntensity = approach(materials.led.emissiveIntensity, sleep ? 0.85 + breath * 0.12 : 1.7, smooth);
  }

  function dispose() {
    for (const geometry of geometries) geometry.dispose();
    for (const material of Object.values(materials)) material.dispose();
  }

  return { root, update, dispose, height: 3.6, width: 2.15, head, rig };
}
