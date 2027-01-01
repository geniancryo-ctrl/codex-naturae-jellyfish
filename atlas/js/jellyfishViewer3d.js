// Self-hosted Three.js real-time luxury aquarium 3D engine for Volume VIII: 《莹息母书 · MEDUSOZOA》
// Features 6 sculptural anatomical archetypes, dual-wall volumetric translucent GLSL bell shaders,
// procedural 512px species pattern textures, internal glowing gonads & canals, ruffled oral arms,
// marginal tentacle curtains, 3 lighting modes, rising 3D marine snow & 4 click feedback behaviors:
//   pulse_jet | venom_whip | burglar_alarm | immortal_bloom
import * as THREE from 'three';

const LIGHT_MODES = [
  {
    id: 'abyssal',
    labelZh: '深蓝水箱',
    labelEn: 'Sapphire Tank',
    bg: 'radial-gradient(ellipse 82% 72% at 50% 24%, #0b3362 0%, #051833 52%, #020b18 100%)',
    uvBoost: 0.0,
    backlit: 0.25,
    exposure: 1.0,
  },
  {
    id: 'uv_biolum',
    labelZh: '紫外荧光',
    labelEn: 'UV Biolum',
    bg: 'radial-gradient(ellipse 76% 68% at 50% 42%, #0a1b48 0%, #030a22 58%, #01040f 100%)',
    uvBoost: 1.0,
    backlit: 0.15,
    exposure: 1.12,
  },
  {
    id: 'backlit',
    labelZh: '极光透射',
    labelEn: 'Backlit Aurora',
    bg: 'radial-gradient(ellipse 84% 72% at 50% 10%, #1d6488 0%, #0a2d54 48%, #04132a 100%)',
    uvBoost: 0.22,
    backlit: 1.0,
    exposure: 1.08,
  },
];

function buildParticleTexture() {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(255,255,255,1.0)');
  g.addColorStop(0.32, 'rgba(180,242,255,0.75)');
  g.addColorStop(0.7, 'rgba(86,210,245,0.18)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildSpeciesBellTexture(m3d) {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = S;
  c.height = S;
  const ctx = c.getContext('2d');
  const cx = S / 2;
  const cy = S / 2;
  const R = S * 0.49;

  const col = m3d.colors;
  const pat = m3d.pattern || 'clear_canals';
  const lobes = Math.max(4, m3d.bell?.lobes || 16);

  // Base radial dome gradient
  const baseGrad = ctx.createRadialGradient(cx, cy, R * 0.04, cx, cy, R);
  baseGrad.addColorStop(0.0, col.bellCore);
  baseGrad.addColorStop(0.68, col.bellCore);
  baseGrad.addColorStop(0.92, col.bellRim);
  baseGrad.addColorStop(1.0, col.bellRim);
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, S, S);

  if (pat === 'clear_canals') {
    ctx.strokeStyle = col.bellPattern;
    ctx.lineCap = 'round';
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      ctx.globalAlpha = i % 2 === 0 ? 0.46 : 0.24;
      ctx.lineWidth = i % 4 === 0 ? 3.0 : 1.5;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.14, cy + Math.sin(a) * R * 0.14);
      ctx.quadraticCurveTo(
        cx + Math.cos(a + 0.06) * R * 0.56,
        cy + Math.sin(a + 0.06) * R * 0.56,
        cx + Math.cos(a) * R * 0.96,
        cy + Math.sin(a) * R * 0.96
      );
      ctx.stroke();
    }
    ctx.globalAlpha = 0.55;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.91, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  } else if (pat === 'radial_rays') {
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      const rg = ctx.createLinearGradient(0, R * 0.08, 0, R);
      rg.addColorStop(0.0, 'rgba(255,255,255,0.0)');
      rg.addColorStop(0.28, col.bellPattern);
      rg.addColorStop(0.85, col.bellRim);
      rg.addColorStop(1.0, 'rgba(0,0,0,0.0)');
      ctx.globalAlpha = 0.42;
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(-4, R * 0.1);
      ctx.lineTo(-18, R * 0.96);
      ctx.lineTo(18, R * 0.96);
      ctx.lineTo(4, R * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'stripes') {
    ctx.fillStyle = col.bellPattern;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(a);
      ctx.globalAlpha = i % 2 === 0 ? 0.88 : 0.42;
      ctx.beginPath();
      ctx.moveTo(0, R * 0.06);
      ctx.quadraticCurveTo(-13, R * 0.45, -18, R * 0.98);
      ctx.lineTo(18, R * 0.98);
      ctx.quadraticCurveTo(13, R * 0.45, 0, R * 0.06);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'polka_dots') {
    let seed = (m3d.colors.bellCore.charCodeAt(1) || 7) * 131 + lobes * 17;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    ctx.fillStyle = col.bellPattern;
    for (let i = 0; i < 130; i++) {
      const rr = Math.sqrt(rand()) * R * 0.92;
      const aa = rand() * Math.PI * 2;
      const sz = 2.6 + rand() * 7.8 * (0.45 + 0.65 * (1 - rr / R));
      ctx.globalAlpha = 0.5 + rand() * 0.45;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(aa) * rr, cy + Math.sin(aa) * rr, sz, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'corrugated') {
    // Deep-sea crown groove & glowing coronal ring
    const cg = ctx.createRadialGradient(cx, cy, R * 0.42, cx, cy, R * 0.72);
    cg.addColorStop(0.0, 'rgba(0,0,0,0)');
    cg.addColorStop(0.42, 'rgba(10,0,4,0.62)');
    cg.addColorStop(0.65, col.bellPattern);
    cg.addColorStop(1.0, 'rgba(0,0,0,0)');
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.78, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      ctx.strokeStyle = col.bellPattern;
      ctx.globalAlpha = 0.72;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.54, cy + Math.sin(a) * R * 0.54);
      ctx.lineTo(cx + Math.cos(a) * R * 0.96, cy + Math.sin(a) * R * 0.96);
      ctx.stroke();
      ctx.fillStyle = col.biolum;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * R * 0.58, cy + Math.sin(a) * R * 0.58, 5.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'starburst') {
    // Halitrephes fireworks explosion of magenta, amber, cyan radial branches
    const palette = ['#ff42b0', '#ffae22', '#38f2ff', '#ffe888', '#c666ff'];
    for (let i = 0; i < 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const stroke = palette[i % palette.length];
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 4.2;
      ctx.globalAlpha = 0.9;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.14, cy + Math.sin(a) * R * 0.14);
      ctx.lineTo(cx + Math.cos(a) * R * 0.92, cy + Math.sin(a) * R * 0.92);
      ctx.stroke();
      // Fine firework twigs
      for (let t = 0.45; t <= 0.78; t += 0.16) {
        const px = cx + Math.cos(a) * R * t;
        const py = cy + Math.sin(a) * R * t;
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a + 0.34) * R * 0.11, py + Math.sin(a + 0.34) * R * 0.11);
        ctx.moveTo(px, py);
        ctx.lineTo(px + Math.cos(a - 0.34) * R * 0.11, py + Math.sin(a - 0.34) * R * 0.11);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  } else if (pat === 'fried_egg') {
    const yg = ctx.createRadialGradient(cx, cy, R * 0.05, cx, cy, R * 0.96);
    yg.addColorStop(0.0, '#ff6800');
    yg.addColorStop(0.32, '#ff9d1a');
    yg.addColorStop(0.45, '#f2d374');
    yg.addColorStop(0.76, '#e0c060');
    yg.addColorStop(0.92, '#c89b32');
    yg.addColorStop(1.0, '#966d1a');
    ctx.fillStyle = yg;
    ctx.fillRect(0, 0, S, S);
    for (let i = 0; i < 32; i++) {
      const a = (i / 32) * Math.PI * 2;
      ctx.strokeStyle = 'rgba(255, 240, 180, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.42, cy + Math.sin(a) * R * 0.42);
      ctx.lineTo(cx + Math.cos(a) * R * 0.95, cy + Math.sin(a) * R * 0.95);
      ctx.stroke();
    }
  } else {
    // velvet_solid subtle longitudinal sheen
    for (let i = 0; i < lobes; i++) {
      const a = (i / lobes) * Math.PI * 2;
      ctx.strokeStyle = col.bellPattern;
      ctx.globalAlpha = 0.25;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * R * 0.18, cy + Math.sin(a) * R * 0.18);
      ctx.lineTo(cx + Math.cos(a) * R * 0.98, cy + Math.sin(a) * R * 0.98);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildBellGeometry(m3d, scaleFactor = 1.0) {
  const b = m3d.bell;
  const arch = m3d.archetype;
  const segU = 64;
  const segV = 28;
  const positions = [];
  const uvs = [];
  const rimWeights = [];
  const indices = [];

  for (let iv = 0; iv <= segV; iv++) {
    const v = iv / segV; // 0 = apex, 1 = lower margin
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const theta = u * Math.PI * 2;

      let r;
      let y;
      const lobeWave = Math.sin(theta * b.lobes) * 0.032 * Math.pow(v, 2.2);

      if (arch === 'box_cube') {
        // Rounded superellipse square cross-section (Cubozoa)
        const cosT = Math.cos(theta);
        const sinT = Math.sin(theta);
        const sq = Math.pow(Math.pow(Math.abs(cosT), 3.4) + Math.pow(Math.abs(sinT), 3.4), -1.0 / 3.4);
        const prof = Math.pow(Math.sin(v * Math.PI * 0.60), 0.72);
        r = b.radius * (0.14 + 0.88 * prof) * (0.78 + 0.24 * sq) * scaleFactor;
        y = b.height * (0.92 - Math.pow(v, 1.38) * 1.15) * scaleFactor;
      } else if (arch === 'fried_egg') {
        // Flat scalloped golden saucer + convex saffron egg-yolk apex
        const yolk = Math.exp(-Math.pow(v / 0.36, 2.4)) * 0.42;
        const brim = Math.sin(v * Math.PI * 0.56);
        const drop = v > 0.72 ? Math.pow((v - 0.72) / 0.28, 1.6) * 0.22 : 0.0;
        r = b.radius * (brim + Math.sin(theta * b.lobes) * 0.025 * v) * scaleFactor;
        y = b.height * (yolk + 0.16 * (1 - v * v) - drop) * scaleFactor;
      } else if (arch === 'crown_helmet') {
        // Corrugated coronal groove + optional tall pointed helmet cone (Periphylla)
        const groove = -0.08 * Math.exp(-Math.pow((v - 0.56) / 0.09, 2.0));
        const tall = b.flatness > 1.1;
        const prof = tall ? Math.pow(v, 0.78) * Math.sin(Math.min(1, v * 1.12) * Math.PI * 0.5) : Math.sin(v * Math.PI * 0.58);
        r = b.radius * (prof + groove + lobeWave * 1.55) * scaleFactor;
        y = b.height * (tall ? Math.pow(1 - v, 1.15) * 1.05 - 0.18 : Math.cos(v * Math.PI * 0.58) * 0.86) * scaleFactor;
      } else if (arch === 'upside_down') {
        // Inverted flat saucer resting on bottom
        const prof = Math.sin(v * Math.PI * 0.56);
        r = b.radius * (prof + lobeWave) * scaleFactor;
        y = -b.height * Math.cos(v * Math.PI * 0.56) * scaleFactor;
      } else {
        // Classic saucer_dome & bell_nettle dome with graceful flared scalloped margin
        const prof = Math.pow(Math.sin(v * Math.PI * 0.58), b.flatness * 0.82);
        const flare = Math.pow(Math.max(0, v - 0.74) / 0.26, 2.0) * b.rimFlare;
        r = b.radius * (prof + flare + lobeWave) * scaleFactor;
        y = b.height * (Math.cos(v * Math.PI * 0.56) * 0.92 + (arch === 'saucer_dome' ? 0.08 : 0.12)) * scaleFactor;
      }

      const x = Math.cos(theta) * r;
      const z = Math.sin(theta) * r;
      positions.push(x, y, z);

      // Polar planar UV matching buildSpeciesBellTexture
      const ur = v * 0.48;
      uvs.push(0.5 + Math.cos(theta) * ur, 0.5 + Math.sin(theta) * ur);
      rimWeights.push(v);
    }
  }

  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const bIdx = a + 1;
      const c = (iv + 1) * (segU + 1) + iu;
      const d = c + 1;
      indices.push(a, c, bIdx, bIdx, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aRim', new THREE.Float32BufferAttribute(rimWeights, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildOralArmsGeometry(m3d) {
  const oa = m3d.oralArms;
  const count = oa.count || 4;
  if (count <= 0 || oa.length <= 0) return null;

  const isInverted = m3d.archetype === 'upside_down';
  const segL = 26;
  const segW = 4;
  const positions = [];
  const uvs = [];
  const phases = [];
  const indices = [];
  let vertOffset = 0;

  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (isInverted ? 0.2 : 0.35);
    const rootR = isInverted ? 0.24 : 0.14;
    const baseLen = oa.length * (0.86 + (i % 3) * 0.11);
    const baseW = oa.width;
    const armPhase = i * 1.37;

    for (let il = 0; il <= segL; il++) {
      const t = il / segL;
      const taper = isInverted ? (0.45 + 0.9 * Math.sin(t * Math.PI * 0.78)) : (1.0 - Math.pow(t, 1.55) * 0.76);
      const spiral = ang + Math.sin(t * 4.2 + armPhase) * (isInverted ? 0.42 : 0.65) * t;
      const radial = rootR + t * (isInverted ? 0.62 : 0.12 + 0.18 * Math.sin(t * 2.5));
      const yBase = isInverted
        ? (0.02 + t * baseLen)
        : (0.20 - t * baseLen);

      const cx = Math.cos(spiral) * radial;
      const cz = Math.sin(spiral) * radial;
      const tx = -Math.sin(spiral);
      const tz = Math.cos(spiral);

      for (let iw = 0; iw <= segW; iw++) {
        const s = (iw / segW) * 2 - 1; // -1..1 across ribbon width
        const ruffle = Math.sin(t * 19.0 + s * 2.4 + armPhase) * oa.ruffle * 0.11 * Math.abs(s) * taper;
        const wOff = s * baseW * 0.55 * taper;
        const rx = cx + tx * wOff + Math.cos(spiral) * ruffle;
        const rz = cz + tz * wOff + Math.sin(spiral) * ruffle;
        const ry = yBase + Math.cos(t * 15.0 + armPhase) * 0.025 * Math.abs(s);

        positions.push(rx, ry, rz);
        uvs.push(iw / segW, t);
        phases.push(t, armPhase, s);
      }
    }

    const rowW = segW + 1;
    for (let il = 0; il < segL; il++) {
      for (let iw = 0; iw < segW; iw++) {
        const a = vertOffset + il * rowW + iw;
        const b = a + 1;
        const c = a + rowW;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
    vertOffset += (segL + 1) * rowW;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setAttribute('aMeta', new THREE.Float32BufferAttribute(phases, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function buildTentaclesGeometry(m3d, specimenId) {
  const tn = m3d.tentacles;
  const count = tn.count || 0;
  if (count <= 0 || tn.length <= 0) return null;

  const isBox = m3d.archetype === 'box_cube';
  const isInverted = m3d.archetype === 'upside_down';
  const isAtolla = specimenId === 'j14';
  const segL = 22;
  const sides = 3; // crisp triangular prism strands (ultra-light & silky)
  const positions = [];
  const meta = []; // t, phase, radialDirAngle
  const indices = [];
  let vertOffset = 0;

  for (let i = 0; i < count; i++) {
    let ang;
    let attachR = m3d.bell.radius * 0.90;
    let startY = m3d.archetype === 'fried_egg' ? -0.02 : 0.04;
    if (isBox) {
      // Cluster tentacles cleanly onto 4 box corners (pedalia)
      const corner = i % 4;
      const inCorner = Math.floor(i / 4);
      const totalPerCorner = Math.max(1, Math.ceil(count / 4));
      const spread = totalPerCorner > 1 ? ((inCorner / (totalPerCorner - 1)) - 0.5) * 0.16 : 0;
      ang = corner * (Math.PI / 2) + Math.PI / 4 + spread;
      attachR = m3d.bell.radius * 0.98;
      startY = -0.14;
    } else if (isInverted) {
      ang = (i / count) * Math.PI * 2;
      attachR = m3d.bell.radius * 0.72;
      startY = 0.02;
    } else {
      ang = (i / count) * Math.PI * 2 + (i % 2) * 0.04;
      if (m3d.archetype === 'crown_helmet' && specimenId === 'j15') {
        attachR = m3d.bell.radius * 0.74;
        startY = -0.10;
      }
    }

    const isHypertrophied = isAtolla && i === 0;
    const len = isHypertrophied ? tn.length * 2.5 : tn.length * (0.76 + ((i * 37) % 100) / 100 * 0.42);
    const baseThick = isHypertrophied ? tn.thickness * 1.65 : tn.thickness;
    const phase = i * 0.87 + (i % 5) * 0.4;

    for (let il = 0; il <= segL; il++) {
      const t = il / segL;
      const radius = baseThick * (1.0 - t * 0.72);
      const flareOut = isInverted ? t * 0.18 : (specimenId === 'j15' ? t * 0.34 : Math.pow(t, 1.3) * 0.14 * tn.curl);
      const curl = Math.sin(t * 5.0 + phase) * 0.07 * tn.curl * t;
      const rr = attachR + flareOut + curl;
      const cx = Math.cos(ang) * rr;
      const cz = Math.sin(ang) * rr;
      const cy = isInverted ? (startY + t * len) : (startY - t * len);

      for (let is = 0; is < sides; is++) {
        const sa = (is / sides) * Math.PI * 2 + ang;
        positions.push(cx + Math.cos(sa) * radius, cy, cz + Math.sin(sa) * radius);
        meta.push(t, phase, ang);
      }
    }

    for (let il = 0; il < segL; il++) {
      for (let is = 0; is < sides; is++) {
        const next = (is + 1) % sides;
        const a = vertOffset + il * sides + is;
        const b = vertOffset + il * sides + next;
        const c = vertOffset + (il + 1) * sides + is;
        const d = vertOffset + (il + 1) * sides + next;
        indices.push(a, c, b, b, c, d);
      }
    }
    vertOffset += (segL + 1) * sides;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aMeta', new THREE.Float32BufferAttribute(meta, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const BEHAVIOR_META = {
  pulse_jet: {
    actionZh: '喷流推进',
    actionEn: 'Pulse Jet',
    unitZh: '推进',
    unitEn: 'Pulses',
    hintZh: '点击伞钟触发强力收缩推进与涡环 · 拖拽旋转',
    hintEn: 'Click bell for hydro-vortex propulsion · Drag to orbit',
  },
  venom_whip: {
    actionZh: '刺丝鞭击',
    actionEn: 'Nematocyst Flare',
    unitZh: '鞭击',
    unitEn: 'Flares',
    hintZh: '点击触发触手甩开与警戒电流脉冲 · 拖拽旋转',
    hintEn: 'Click to lash tentacles with warning pulses · Drag to orbit',
  },
  burglar_alarm: {
    actionZh: '警报频闪',
    actionEn: 'Alarm Strobe',
    unitZh: '警报',
    unitEn: 'Alarms',
    hintZh: '点击激发旋转电蓝“防盗警报”荧光环 · 拖拽旋转',
    hintEn: 'Click to unleash spinning cyan burglar-alarm strobe · Drag to orbit',
  },
  immortal_bloom: {
    actionZh: '荧光绽放',
    actionEn: 'Bio Bloom',
    unitZh: '绽放',
    unitEn: 'Blooms',
    hintZh: '点击绽放深海荧光孢子光环 · 拖拽旋转',
    hintEn: 'Click to bloom radiant bioluminescent spores · Drag to orbit',
  },
};

export function mountJellyfishViewer3D(container, { specimen, initialView = null, autoSpin = true, onStateChange = null }) {
  const m3d = specimen?.model3d || {
    archetype: 'saucer_dome',
    pattern: 'clear_canals',
    colors: { bellCore: '#c8f0ff', bellRim: '#56e0f5', bellPattern: '#ffffff', gonad: '#f09cd8', oralArm: '#d9ecff', tentacle: '#a8e2ff', biolum: '#56e0f5' },
    bell: { radius: 1.0, height: 0.6, rimFlare: 0.14, lobes: 8, flatness: 0.78 },
    oralArms: { count: 4, length: 1.1, width: 0.16, ruffle: 0.25 },
    tentacles: { count: 24, length: 0.8, thickness: 0.01, curl: 0.3 },
    pulseRate: 1.5,
  };
  const bt = specimen?.behaviorType || 'pulse_jet';
  const bm = BEHAVIOR_META[bt] || BEHAVIOR_META.pulse_jet;

  container.innerHTML = '';
  container.dataset.jellyReady = '0';
  container.dataset.jellyBehavior = bt;
  container.dataset.jellyPulse = '0';
  container.dataset.jellyAnatomy = '0';
  container.dataset.jellyLight = LIGHT_MODES[0].id;
  container.style.background = LIGHT_MODES[0].bg;

  const width = Math.max(120, container.clientWidth || 480);
  const height = Math.max(120, container.clientHeight || 420);

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = LIGHT_MODES[0].exposure;
  renderer.setClearColor(0x000000, 0);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 60);

  const rootGroup = new THREE.Group();
  scene.add(rootGroup);

  const jellyGroup = new THREE.Group();
  rootGroup.add(jellyGroup);

  // Frame jellyfish gracefully in the upper-center tank clear of top pills and bottom HUD controls
  const totalDrop = m3d.archetype === 'upside_down'
    ? 0.35
    : Math.max(m3d.oralArms?.length || 0, m3d.tentacles?.length || 0);
  const verticalCenter = m3d.archetype === 'upside_down' ? 0.06 : Math.min(0.68, 0.22 + totalDrop * 0.18);
  jellyGroup.position.y = verticalCenter;

  const aspectSafe = Math.max(0.55, Math.min(1.4, width / height));
  const effectiveRadius = (m3d.bell.radius || 1.0) + (m3d.bell.rimFlare || 0.12) + 0.22;
  const minWidthDist = (effectiveRadius * 1.18) / (Math.tan(THREE.MathUtils.degToRad(20)) * aspectSafe);
  const baseDist = Math.max(minWidthDist, Math.max(5.4, Math.min(8.6, 4.75 + totalDrop * 0.95)));
  let yaw = initialView?.yaw ?? 0.36;
  let pitch = initialView?.pitch ?? (m3d.archetype === 'upside_down' ? 0.44 : 0.30);
  let dist = initialView?.dist ?? baseDist;
  let targetYaw = yaw;
  let targetPitch = pitch;
  let targetDist = dist;
  let smoothCam = false;
  let spinning = !!autoSpin;

  let lightIdx = 0;
  let anatomyOn = false;
  let actionCount = 0;
  let actionPulse = 0;
  let disposed = false;

  const updateCamera = () => {
    const cp = Math.cos(pitch);
    camera.position.set(
      Math.sin(yaw) * cp * dist,
      Math.sin(pitch) * dist + 0.05,
      Math.cos(yaw) * cp * dist
    );
    camera.lookAt(0, -0.42, 0);
  };
  updateCamera();

  // Shared shader uniforms
  const bellTex = buildSpeciesBellTexture(m3d);
  const sharedUniforms = {
    uTime: { value: 0 },
    uPulsePhase: { value: 0 },
    uPulseBoost: { value: 0 },
    uAlarmBurst: { value: 0 },
    uBloomBurst: { value: 0 },
    uWhipBurst: { value: 0 },
    uUvBoost: { value: LIGHT_MODES[0].uvBoost },
    uBacklit: { value: LIGHT_MODES[0].backlit },
    uAnatomyGlow: { value: 0 },
    uMap: { value: bellTex },
    uCoreColor: { value: new THREE.Color(m3d.colors.bellCore) },
    uRimColor: { value: new THREE.Color(m3d.colors.bellRim) },
    uBiolumColor: { value: new THREE.Color(m3d.colors.biolum) },
    uArmColor: { value: new THREE.Color(m3d.colors.oralArm) },
    uTentColor: { value: new THREE.Color(m3d.colors.tentacle) },
    uIsOuter: { value: 1.0 },
    uIsAtolla: { value: specimen?.id === 'j14' ? 1.0 : 0.0 },
  };

  const makeBellMat = (isOuter) => new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedUniforms.uTime,
      uPulsePhase: sharedUniforms.uPulsePhase,
      uPulseBoost: sharedUniforms.uPulseBoost,
      uAlarmBurst: sharedUniforms.uAlarmBurst,
      uBloomBurst: sharedUniforms.uBloomBurst,
      uUvBoost: sharedUniforms.uUvBoost,
      uBacklit: sharedUniforms.uBacklit,
      uAnatomyGlow: sharedUniforms.uAnatomyGlow,
      uMap: sharedUniforms.uMap,
      uCoreColor: sharedUniforms.uCoreColor,
      uRimColor: sharedUniforms.uRimColor,
      uBiolumColor: sharedUniforms.uBiolumColor,
      uIsOuter: { value: isOuter ? 1.0 : 0.0 },
      uIsAtolla: sharedUniforms.uIsAtolla,
    },
    vertexShader: `
      attribute float aRim;
      uniform float uPulsePhase;
      uniform float uPulseBoost;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vRim;
      varying float vAngle;
      void main() {
        vUv = uv;
        vRim = aRim;
        vAngle = atan(position.z, position.x);
        float amp = 0.14 + uPulseBoost * 0.18;
        float wave = sin(uPulsePhase - aRim * 1.45);
        float contract = 1.0 - wave * amp * pow(aRim, 1.35);
        float stretchY = 1.0 + sin(uPulsePhase - 0.5) * (0.09 + uPulseBoost * 0.12);
        vec3 p = position;
        p.x *= contract;
        p.z *= contract;
        p.y = p.y * stretchY + wave * 0.05 * aRim;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vViewPos = -mv.xyz;
        vNormalView = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uAlarmBurst;
      uniform float uBloomBurst;
      uniform float uUvBoost;
      uniform float uBacklit;
      uniform float uAnatomyGlow;
      uniform sampler2D uMap;
      uniform vec3 uCoreColor;
      uniform vec3 uRimColor;
      uniform vec3 uBiolumColor;
      uniform float uIsOuter;
      uniform float uIsAtolla;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vRim;
      varying float vAngle;
      void main() {
        vec3 N = normalize(vNormalView);
        vec3 V = normalize(vViewPos);
        float fres = pow(1.0 - abs(dot(N, V)), 2.05);
        vec3 texCol = texture2D(uMap, vUv).rgb;
        vec3 col = mix(texCol, uRimColor, vRim * 0.36);

        // Top museum light + backlit translucent scatter
        float keyLight = max(0.0, dot(N, normalize(vec3(0.4, 0.85, 0.55))));
        float rimGlow = fres * (0.65 + uBacklit * 0.55 + uUvBoost * 0.65);
        col *= (0.72 + keyLight * 0.55 + uBacklit * 0.32);
        col += uBiolumColor * rimGlow * 0.72;

        // Traveling bioluminescent pulse / Atolla burglar-alarm pinwheel
        float pinwheel = pow(max(0.0, sin(vAngle * 4.0 - uTime * (3.2 + uAlarmBurst * 12.0))), 3.0);
        float crownBand = exp(-pow((vRim - 0.62) / 0.16, 2.0));
        float strobe = (uIsAtolla > 0.5 ? (0.45 + uAlarmBurst * 1.8) : uAlarmBurst * 1.5) * pinwheel * crownBand;
        col += uBiolumColor * strobe * 1.35;

        // Bloom radial surge
        float ringWave = exp(-pow((vRim - fract(uTime * 0.75)) / 0.14, 2.0)) * uBloomBurst;
        col += mix(uBiolumColor, vec3(1.0, 0.92, 0.72), 0.35) * ringWave * 0.95;

        // UV blacklight contrast pop
        col = mix(col, col * 0.85 + uBiolumColor * (0.35 * fres + 0.22 * vRim), uUvBoost * 0.68);

        float baseAlpha = uIsOuter > 0.5
          ? (0.34 + fres * 0.44 + vRim * 0.16)
          : (0.16 + fres * 0.28);
        baseAlpha *= (1.0 - uAnatomyGlow * (uIsOuter > 0.5 ? 0.52 : 0.25));
        baseAlpha = clamp(baseAlpha + strobe * 0.35 + ringWave * 0.25, 0.10, 0.94);

        if (uIsOuter < 0.5) {
          col *= 0.85;
        }
        gl_FragColor = vec4(col, baseAlpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    side: isOuter ? THREE.FrontSide : THREE.BackSide,
    blending: isOuter ? THREE.NormalBlending : THREE.AdditiveBlending,
  });

  const outerBellGeo = buildBellGeometry(m3d, 1.0);
  const innerBellGeo = buildBellGeometry(m3d, 0.92);
  const outerBell = new THREE.Mesh(outerBellGeo, makeBellMat(true));
  const innerBell = new THREE.Mesh(innerBellGeo, makeBellMat(false));
  outerBell.renderOrder = 3;
  innerBell.renderOrder = 2;
  jellyGroup.add(innerBell, outerBell);

  // Internal Visible Anatomy (4 horseshoe gonads + central manubrium + 8 glowing radial canal dots)
  const anatomyGroup = new THREE.Group();
  jellyGroup.add(anatomyGroup);

  const gonadColor = new THREE.Color(m3d.colors.gonad);
  const gonadMat = new THREE.MeshBasicMaterial({
    color: gonadColor,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const gonadGeo = new THREE.TorusGeometry(
    m3d.bell.radius * 0.16,
    m3d.bell.radius * 0.022,
    12,
    24,
    Math.PI * 1.48
  );
  const gonadY = m3d.archetype === 'upside_down' ? -0.05 : m3d.bell.height * 0.42;
  const gonadR = m3d.bell.radius * 0.29;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const g = new THREE.Mesh(gonadGeo, gonadMat);
    g.position.set(Math.cos(a) * gonadR, gonadY, Math.sin(a) * gonadR);
    g.rotation.x = Math.PI / 2;
    g.rotation.z = -a - Math.PI * 0.26;
    g.renderOrder = 1;
    anatomyGroup.add(g);
  }

  // Central glowing stomach core
  const coreGeo = new THREE.SphereGeometry(m3d.bell.radius * 0.19, 18, 14);
  const coreMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(m3d.colors.biolum).lerp(gonadColor, 0.55),
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const coreMesh = new THREE.Mesh(coreGeo, coreMat);
  coreMesh.position.y = gonadY - 0.05;
  coreMesh.scale.set(1.0, 0.75, 1.0);
  coreMesh.renderOrder = 1;
  anatomyGroup.add(coreMesh);

  // Marginal rhopalia sensory clubs / violet bead tips for fried egg j07
  const clubGeo = new THREE.SphereGeometry(specimen?.id === 'j07' ? 0.052 : 0.026, 10, 8);
  const clubMat = new THREE.MeshBasicMaterial({
    color: new THREE.Color(specimen?.id === 'j07' ? '#a66bff' : m3d.colors.biolum),
    transparent: true,
    opacity: specimen?.id === 'j07' ? 0.92 : 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const clubCount = specimen?.id === 'j07' ? 16 : 8;
  const clubMeshGroup = new THREE.Group();
  for (let i = 0; i < clubCount; i++) {
    const a = (i / clubCount) * Math.PI * 2;
    const cm = new THREE.Mesh(clubGeo, clubMat);
    if (specimen?.id === 'j07') {
      cm.position.set(Math.cos(a) * (0.42 + (i % 2) * 0.18), -0.58 - (i % 3) * 0.09, Math.sin(a) * (0.42 + (i % 2) * 0.18));
    } else {
      cm.position.set(Math.cos(a) * m3d.bell.radius * 0.96, 0.04, Math.sin(a) * m3d.bell.radius * 0.96);
    }
    clubMeshGroup.add(cm);
  }
  anatomyGroup.add(clubMeshGroup);

  // GPU-animated ruffled oral arms
  const armGeo = buildOralArmsGeometry(m3d);
  let armMesh = null;
  let armMat = null;
  if (armGeo) {
    armMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedUniforms.uTime,
        uPulsePhase: sharedUniforms.uPulsePhase,
        uPulseBoost: sharedUniforms.uPulseBoost,
        uUvBoost: sharedUniforms.uUvBoost,
        uBacklit: sharedUniforms.uBacklit,
        uBloomBurst: sharedUniforms.uBloomBurst,
        uArmColor: sharedUniforms.uArmColor,
        uBiolumColor: sharedUniforms.uBiolumColor,
      },
      vertexShader: `
        attribute vec3 aMeta; // t, phase, edgeS
        uniform float uTime;
        uniform float uPulsePhase;
        uniform float uPulseBoost;
        varying vec2 vUv;
        varying float vT;
        varying float vEdge;
        void main() {
          vUv = uv;
          vT = aMeta.x;
          vEdge = abs(aMeta.z);
          vec3 p = position;
          float lag = uPulsePhase - vT * 2.5 + aMeta.y;
          float sway = (0.09 + uPulseBoost * 0.14) * pow(vT, 1.35);
          p.x += sin(lag * 0.9) * sway;
          p.z += cos(lag * 0.72 + 1.1) * sway;
          p.y += sin(uPulsePhase - 0.5) * 0.045 * (1.0 - vT * 0.5);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uUvBoost;
        uniform float uBacklit;
        uniform float uBloomBurst;
        uniform vec3 uArmColor;
        uniform vec3 uBiolumColor;
        varying vec2 vUv;
        varying float vT;
        varying float vEdge;
        void main() {
          float lace = 0.55 + 0.45 * sin(vUv.y * 44.0 + vEdge * 4.0);
          vec3 col = mix(uArmColor, uBiolumColor, (vEdge * 0.42 + vT * 0.25) * (0.45 + uUvBoost * 0.55));
          col *= (0.78 + uBacklit * 0.35 + lace * 0.25);
          col += uBiolumColor * uBloomBurst * vEdge * 0.65;
          float alpha = (0.34 + vEdge * 0.34) * (1.0 - vT * 0.42) * (0.72 + lace * 0.28);
          gl_FragColor = vec4(col, clamp(alpha, 0.10, 0.84));
        }
      `,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    armMesh = new THREE.Mesh(armGeo, armMat);
    armMesh.renderOrder = 2;
    jellyGroup.add(armMesh);
  }

  // GPU-animated curtain of marginal tentacles
  const tentGeo = buildTentaclesGeometry(m3d, specimen?.id);
  let tentMesh = null;
  let tentMat = null;
  if (tentGeo) {
    tentMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: sharedUniforms.uTime,
        uPulsePhase: sharedUniforms.uPulsePhase,
        uWhipBurst: sharedUniforms.uWhipBurst,
        uUvBoost: sharedUniforms.uUvBoost,
        uTentColor: sharedUniforms.uTentColor,
        uBiolumColor: sharedUniforms.uBiolumColor,
      },
      vertexShader: `
        attribute vec3 aMeta; // t, phase, radialAngle
        uniform float uTime;
        uniform float uPulsePhase;
        uniform float uWhipBurst;
        varying float vT;
        varying float vPhase;
        void main() {
          vT = aMeta.x;
          vPhase = aMeta.y;
          vec3 p = position;
          float wave = sin(uPulsePhase * 1.05 - vT * 4.0 + aMeta.y);
          float whip = uWhipBurst * sin(uTime * 15.0 - vT * 8.0 + aMeta.y * 0.8) * pow(vT, 1.15);
          float splay = uWhipBurst * 0.42 * pow(vT, 1.25);
          p.x += cos(aMeta.z) * splay + wave * 0.11 * pow(vT, 1.4) + whip * 0.28;
          p.z += sin(aMeta.z) * splay + cos(uPulsePhase * 0.8 - vT * 3.4 + aMeta.y) * 0.10 * pow(vT, 1.4);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform float uWhipBurst;
        uniform float uUvBoost;
        uniform vec3 uTentColor;
        uniform vec3 uBiolumColor;
        varying float vT;
        varying float vPhase;
        void main() {
          float pulseLine = pow(max(0.0, sin(vT * 12.0 - uTime * 9.0 + vPhase)), 5.0) * uWhipBurst;
          vec3 col = mix(uTentColor, uBiolumColor, 0.28 + uUvBoost * 0.55 + pulseLine * 0.9);
          col += uBiolumColor * pulseLine * 1.15;
          float alpha = (1.0 - pow(vT, 1.55) * 0.72) * (0.62 + pulseLine * 0.35);
          gl_FragColor = vec4(col, clamp(alpha, 0.08, 0.92));
        }
      `,
      transparent: true,
      depthWrite: false,
    });
    tentMesh = new THREE.Mesh(tentGeo, tentMat);
    tentMesh.renderOrder = 2;
    jellyGroup.add(tentMesh);
  }

  // Dual translucent vortex pulse rings (triggered on Pulse Jet / Bloom / Alarm)
  const vortexGeo = new THREE.RingGeometry(0.68, 0.78, 56);
  const vortexMat1 = new THREE.MeshBasicMaterial({
    color: new THREE.Color(m3d.colors.biolum),
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const vortexMat2 = vortexMat1.clone();
  const vortex1 = new THREE.Mesh(vortexGeo, vortexMat1);
  const vortex2 = new THREE.Mesh(vortexGeo, vortexMat2);
  vortex1.rotation.x = Math.PI / 2;
  vortex2.rotation.x = Math.PI / 2;
  jellyGroup.add(vortex1, vortex2);

  // Ambient rising 3D micro-bubbles & bioluminescent marine snow
  const pCount = 58;
  const pPos = new Float32Array(pCount * 3);
  const pSpd = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (Math.random() - 0.5) * 5.8;
    pPos[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
    pPos[i * 3 + 2] = (Math.random() - 0.5) * 4.4;
    pSpd[i] = 0.14 + Math.random() * 0.28;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const spriteTex = buildParticleTexture();
  const pMat = new THREE.PointsMaterial({
    size: 0.085,
    map: spriteTex,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    color: 0xbaf2ff,
  });
  const marineSnow = new THREE.Points(pGeo, pMat);
  scene.add(marineSnow);

  const emitState = () => {
    onStateChange?.({
      mode: 'jelly_pulse',
      count: actionCount,
      labelZh: `${bm.unitZh} ${actionCount} 次`,
      labelEn: `${bm.unitEn} × ${actionCount}`,
      actionZh: bm.actionZh,
      actionEn: bm.actionEn,
      hintZh: bm.hintZh,
      hintEn: bm.hintEn,
      canReset: actionCount > 0,
    });
  };

  const applyAnatomy = (on) => {
    anatomyOn = !!on;
    sharedUniforms.uAnatomyGlow.value = anatomyOn ? 1.0 : 0.0;
    gonadMat.opacity = anatomyOn ? 0.85 : 0.22;
    coreMat.opacity = anatomyOn ? 0.78 : 0.22;
    clubMat.opacity = anatomyOn ? 0.95 : (specimen?.id === 'j07' ? 0.85 : 0.38);
    container.dataset.jellyAnatomy = anatomyOn ? '1' : '0';
  };

  const applyLighting = (idx) => {
    lightIdx = ((idx % LIGHT_MODES.length) + LIGHT_MODES.length) % LIGHT_MODES.length;
    const lm = LIGHT_MODES[lightIdx];
    container.style.background = lm.bg;
    container.dataset.jellyLight = lm.id;
    renderer.toneMappingExposure = lm.exposure;
    sharedUniforms.uUvBoost.value = lm.uvBoost;
    sharedUniforms.uBacklit.value = lm.backlit;
    pMat.opacity = lm.id === 'uv_biolum' ? 0.85 : 0.52;
    return lm;
  };

  const triggerInteract = () => {
    actionCount += 1;
    actionPulse = 1.0;
    container.dataset.jellyPulse = String(actionCount);
    emitState();
  };

  // Mark ready immediately — procedural WebGL jellyfish renders on frame 1!
  container.dataset.jellyReady = '1';
  emitState();

  // Orbit & click interaction
  let dragging = false;
  let moved = false;
  let lastX = 0;
  let lastY = 0;

  const onPointerDown = (e) => {
    dragging = true;
    moved = false;
    lastX = e.clientX;
    lastY = e.clientY;
    smoothCam = false;
    renderer.domElement.setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e) => {
    if (!dragging) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) moved = true;
    lastX = e.clientX;
    lastY = e.clientY;
    yaw -= dx * 0.0085;
    pitch = Math.max(-1.15, Math.min(1.25, pitch + dy * 0.0075));
    targetYaw = yaw;
    targetPitch = pitch;
    updateCamera();
  };
  const onPointerUp = () => {
    if (!dragging) return;
    dragging = false;
    if (!moved) triggerInteract();
  };
  const onWheel = (e) => {
    e.preventDefault();
    smoothCam = false;
    dist = Math.max(baseDist * 0.44, Math.min(baseDist * 2.2, dist * (1 + e.deltaY * 0.001)));
    targetDist = dist;
    updateCamera();
  };
  const onDblClick = () => {
    yaw = 0.36;
    pitch = m3d.archetype === 'upside_down' ? 0.42 : 0.28;
    dist = baseDist;
    targetYaw = yaw;
    targetPitch = pitch;
    targetDist = dist;
    smoothCam = true;
  };

  renderer.domElement.addEventListener('pointerdown', onPointerDown);
  renderer.domElement.addEventListener('pointermove', onPointerMove);
  renderer.domElement.addEventListener('pointerup', onPointerUp);
  renderer.domElement.addEventListener('pointercancel', onPointerUp);
  renderer.domElement.addEventListener('wheel', onWheel, { passive: false });
  renderer.domElement.addEventListener('dblclick', onDblClick);

  const ro = new ResizeObserver(() => {
    if (disposed) return;
    const w = Math.max(120, container.clientWidth);
    const h = Math.max(120, container.clientHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  });
  ro.observe(container);

  let rafId = 0;
  let lastNow = performance.now();
  let tAcc = 0;
  let pulseAcc = 0;

  function animate(now) {
    if (disposed) return;
    rafId = requestAnimationFrame(animate);
    const dt = Math.min(0.05, Math.max(0.001, (now - lastNow) / 1000));
    lastNow = now;
    tAcc += dt;

    if (actionPulse > 0) {
      actionPulse = Math.max(0, actionPulse - dt * 0.62);
    }
    const pulseEased = Math.sin(actionPulse * Math.PI);

    pulseAcc += dt * (m3d.pulseRate || 1.5) * (1.0 + pulseEased * 1.45);
    sharedUniforms.uTime.value = tAcc;
    sharedUniforms.uPulsePhase.value = pulseAcc;
    sharedUniforms.uPulseBoost.value = bt === 'pulse_jet' ? pulseEased * 1.25 : pulseEased * 0.55;
    sharedUniforms.uAlarmBurst.value = bt === 'burglar_alarm' ? actionPulse : 0;
    sharedUniforms.uBloomBurst.value = bt === 'immortal_bloom' ? pulseEased : 0;
    sharedUniforms.uWhipBurst.value = bt === 'venom_whip' ? pulseEased : 0;

    // Gentle buoyant swim bobbing + click propulsion glide
    const jetLift = bt === 'pulse_jet' ? pulseEased * 0.44 : pulseEased * 0.14;
    jellyGroup.position.y = verticalCenter + Math.sin(pulseAcc - 0.8) * 0.10 + jetLift;
    jellyGroup.rotation.z = Math.sin(tAcc * 0.55) * 0.055;
    jellyGroup.rotation.x = Math.cos(tAcc * 0.42) * 0.04;

    if (anatomyOn) {
      anatomyGroup.rotation.y += dt * 0.45;
      coreMesh.scale.setScalar(0.95 + Math.sin(tAcc * 4.2) * 0.12);
    } else {
      coreMesh.scale.set(1.0, 0.75, 1.0);
    }

    // Hydro-vortex expanding rings
    const ring1Prog = 1.0 - actionPulse;
    if (actionPulse > 0.02) {
      const s1 = 0.72 + ring1Prog * 2.15;
      vortex1.position.y = -0.15 - ring1Prog * 1.15;
      vortex1.scale.set(s1, s1, 1);
      vortexMat1.opacity = Math.sin(actionPulse * Math.PI) * 0.65;

      const p2 = Math.max(0, Math.min(1, ring1Prog - 0.18));
      const s2 = 0.55 + p2 * 1.75;
      vortex2.position.y = -0.05 - p2 * 0.85;
      vortex2.scale.set(s2, s2, 1);
      vortexMat2.opacity = (1 - p2) * Math.sin(actionPulse * Math.PI) * 0.42;
    } else {
      vortexMat1.opacity = 0;
      vortexMat2.opacity = 0;
    }

    // Drift 3D marine snow gently upward
    const arr = pGeo.attributes.position.array;
    for (let i = 0; i < pCount; i++) {
      arr[i * 3 + 1] += dt * pSpd[i] * (1.0 + pulseEased * 0.8);
      if (arr[i * 3 + 1] > 2.6) arr[i * 3 + 1] = -2.6;
    }
    pGeo.attributes.position.needsUpdate = true;

    if (spinning && !dragging) {
      yaw += dt * 0.28;
      targetYaw = yaw;
    } else if (smoothCam) {
      yaw += (targetYaw - yaw) * Math.min(1, dt * 6.5);
      pitch += (targetPitch - pitch) * Math.min(1, dt * 6.5);
      dist += (targetDist - dist) * Math.min(1, dt * 6.5);
      if (Math.abs(yaw - targetYaw) < 0.002 && Math.abs(pitch - targetPitch) < 0.002 && Math.abs(dist - targetDist) < 0.005) {
        smoothCam = false;
      }
    }

    updateCamera();
    renderer.render(scene, camera);
  }
  rafId = requestAnimationFrame(animate);

  return {
    getView: () => ({ yaw, pitch, dist }),
    setAutoSpin(v) { spinning = !!v; },
    zoomBy(factor) {
      smoothCam = false;
      dist = Math.max(baseDist * 0.44, Math.min(baseDist * 2.2, dist / factor));
      targetDist = dist;
      updateCamera();
    },
    resetView() {
      yaw = 0.36;
      pitch = m3d.archetype === 'upside_down' ? 0.42 : 0.28;
      dist = baseDist;
      targetYaw = yaw;
      targetPitch = pitch;
      targetDist = dist;
      smoothCam = true;
    },
    setPresetView(preset) {
      spinning = false;
      if (preset === 'side') { targetYaw = 0.08; targetPitch = 0.08; targetDist = baseDist; }
      else if (preset === 'dorsal') { targetYaw = 0.25; targetPitch = 1.24; targetDist = baseDist * 0.92; }
      else if (preset === 'oral') { targetYaw = 0.2; targetPitch = -0.78; targetDist = baseDist * 0.96; }
      else if (preset === 'macro') { targetYaw = 0.42; targetPitch = 0.22; targetDist = baseDist * 0.56; }
      smoothCam = true;
    },
    triggerInteract,
    resetInteraction() {
      actionCount = 0;
      actionPulse = 0;
      container.dataset.jellyPulse = '0';
      emitState();
    },
    toggleAnatomyGlow() {
      applyAnatomy(!anatomyOn);
      return { active: anatomyOn };
    },
    setAnatomyGlow(v) { applyAnatomy(!!v); },
    cycleLighting() {
      const lm = applyLighting(lightIdx + 1);
      return { mode: lm.id, labelZh: lm.labelZh, labelEn: lm.labelEn };
    },
    setLightingMode(modeId) {
      const idx = LIGHT_MODES.findIndex((m) => m.id === modeId);
      if (idx >= 0) applyLighting(idx);
    },
    destroy() {
      disposed = true;
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerUp);
      renderer.domElement.removeEventListener('wheel', onWheel);
      renderer.domElement.removeEventListener('dblclick', onDblClick);
      outerBellGeo.dispose();
      innerBellGeo.dispose();
      outerBell.material.dispose();
      innerBell.material.dispose();
      gonadGeo.dispose();
      gonadMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      clubGeo.dispose();
      clubMat.dispose();
      armGeo?.dispose();
      armMat?.dispose();
      tentGeo?.dispose();
      tentMat?.dispose();
      vortexGeo.dispose();
      vortexMat1.dispose();
      vortexMat2.dispose();
      pGeo.dispose();
      pMat.dispose();
      spriteTex.dispose();
      bellTex.dispose();
      renderer.dispose();
      container.innerHTML = '';
    },
  };
}
