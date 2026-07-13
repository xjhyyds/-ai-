<template>
  <div class="digital-human-3d">
    <canvas ref="canvasRef" class="human-canvas-3d"></canvas>
    <div v-if="loading" class="state-label">模型加载中({{ loadProgress }}%)...</div>
    <div v-else-if="loadError" class="state-label error-label">模型加载失败: {{ loadError }}</div>
    <div v-else class="state-label">
      <span v-if="state === 'idle'">小灵在线</span>
      <span v-else-if="state === 'thinking'">思考中...</span>
      <span v-else-if="state === 'listening'">正在听...</span>
      <span v-else>{{ state }}</span>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted } from 'vue'
import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'


const props = defineProps({
  state: { type: String, default: 'idle' },
  mouthShape: { type: String, default: null },
  animationStyle: { type: String, default: 'playful' }
})

const canvasRef = ref(null)
const loading = ref(true)
const loadProgress = ref(0)
const loadError = ref(null)

let bsMap = {}
let faceMesh = null
let renderer, scene, camera
let root, baseGroup, modelGroup
let neckBone, spineBone, headBone, baseModelY = -0.10
let leftUpperArm, rightUpperArm, leftLowerArm, rightLowerArm
let leftShoulder, rightShoulder, leftHand, rightHand
let hipsBone
let hairBones = []
let animFrame

const target = {
  swayAmp: 0.01, swaySpd: 0.8, headTilt: 0,
  breathSpd: 1.2, breathAmp: 0.015, breathVarAmp: 0,
  mouthOpen: 0, blinkWeight: 0, joyWeight: 0,
  pulseAmp: 0, armSwing: 0,
  surprisedWeight: 0, angryWeight: 0, sorrowWeight: 0, funWeight: 0,
  weightShift: 0, shoulderShrug: 0, glanceY: 0, bowAngle: 0,
  eyeGazeX: 0, eyeGazeY: 0,
  tongueWeight: 0, winkWeight: 0,
  cheekPuff: 0,
  hopAmp: 0, playfulWave: 0,
  handsBehindBack: 0, hairTuck: 0, sleeveLift: 0,
  modelTurn: 0, gentleSmile: 0,
}
const cur = {}
Object.assign(cur, target)

let blinkT, blinkRst, greetStart, greeting = false
let glanceTimer
let fidgetTimer, nodTimer, idleActionIdx = 0
let elapsed = 0, lastTime = 0

// Smooth easing functions for natural motion
function smoothstep(t) { return t * t * (3 - 2 * t) }
function lerp(a, b, t) { return a + (b - a) * smoothstep(Math.min(Math.max(t, 0), 1)) }
function springLerp(a, b, speed) { return a + (b - a) * Math.min(speed, 1) }

async function loadVRMModel() {
  console.log('[DigitalHuman] Starting VRM load...')
  const loader = new GLTFLoader()

  console.log('[DigitalHuman] Fetching model from /model/avatar.vrm...')
  let gltf
  try {
    gltf = await loader.loadAsync('/model/avatar.vrm', (e) => {
      if (e.lengthComputable) {
        loadProgress.value = Math.round((e.loaded / e.total) * 100)
      }
    })
  } catch (err) {
    throw new Error('GLTF load failed: ' + err.message)
  }
  console.log('[DigitalHuman] GLTF loaded, scene:', !!gltf.scene)

  // Check parser and JSON
  const json = gltf.parser?.json
  console.log('[DigitalHuman] parser.json available:', !!json)
  console.log('[DigitalHuman] extensions:', json ? Object.keys(json.extensions || {}) : 'N/A')

  const vrmExt = json?.extensions?.VRM
  if (!vrmExt) {
    console.warn('[DigitalHuman] No VRM extension found in GLTF')
  } else {
    console.log('[DigitalHuman] VRM extension keys:', Object.keys(vrmExt))
  }

  if (vrmExt?.blendShapeGroups) {
    for (const group of vrmExt.blendShapeGroups) {
      if (group.presetName && group.binds?.length > 0) {
        bsMap[group.presetName] = group.binds[0].index
      }
      // Also map by group name for non-standard blend shapes
      const gn = (group.name || '').toLowerCase()
      if (gn && group.binds?.length > 0) {
        for (const kw of ['surprised','angry','sorrow','fun','lookup','lookdown','lookleft','lookright','brow','cheek','cheekpuff','nose','tongue']) {
          if (gn.includes(kw) && bsMap[kw] === undefined) bsMap[kw] = group.binds[0].index
        }
      }
    }
    console.log('[DigitalHuman] BlendShape map:', bsMap)
  }

  // Traverse to find meshes and bones
  let meshCount = 0
  let skinnedMeshCount = 0
  const allBoneNames = []
  gltf.scene.traverse((node) => {
    if (node.isMesh) meshCount++
    if (node.isSkinnedMesh) {
      skinnedMeshCount++
      if (node.morphTargetInfluences?.length > 0 && !faceMesh) {
        faceMesh = node
        faceMesh.morphTargetInfluences.fill(0)
        console.log('[DigitalHuman] Face mesh found, morph targets:', node.morphTargetInfluences.length)
      }
    }
    const name = (node.name || '').toLowerCase()
    if (node.isBone || node.isObject3D) allBoneNames.push(node.name || '(unnamed)')
    if (name.includes('neck')) neckBone = node
    if (name.includes('spine') && !name.includes('upperchest')) spineBone = node
    if (name.includes('head')) headBone = node
    if (name.includes('upperarm') || name.includes('upper_arm') || (name.includes('arm') && !name.includes('forearm') && !name.includes('lower'))) {
      if (name.includes('left') || name.includes('l_')) leftUpperArm = node
      if (name.includes('right') || name.includes('r_')) rightUpperArm = node
    }
    if (name.includes('shoulder')) {
      if (name.includes('left') || name.includes('l_')) leftShoulder = node
      if (name.includes('right') || name.includes('r_')) rightShoulder = node
    }
    if (name.includes('lowerarm') || name.includes('lower_arm') || name.includes('forearm') || name.includes('elbow')) {
      if (name.includes('left') || name.includes('l_')) leftLowerArm = node
      if (name.includes('right') || name.includes('r_')) rightLowerArm = node
    }
    if (name.includes('hand') || name.includes('wrist')) {
      if (name.includes('left') || name.includes('l_')) leftHand = node
      if (name.includes('right') || name.includes('r_')) rightHand = node
    }
    if (name.includes('hips') || name.includes('pelvis')) hipsBone = node
    if (name.includes('hair') || name.includes('pony') || name.includes('tail') || name.includes('bangs') || name.includes('fringe')) { hairBones.push(node) }
  })
  console.log('[DigitalHuman] Meshes:', meshCount, 'Skinned:', skinnedMeshCount)
  console.log('[DigitalHuman] Bones - neck:', !!neckBone, 'spine:', !!spineBone, 'head:', !!headBone, 'hips:', !!hipsBone)
  console.log('[DigitalHuman] Arms - lUpper:', !!leftUpperArm, 'rUpper:', !!rightUpperArm, 'lLower:', !!leftLowerArm, 'rLower:', !!rightLowerArm)
  console.log('[DigitalHuman] Hands - lHand:', !!leftHand, 'rHand:', !!rightHand)
  console.log('[DigitalHuman] Shoulders - l:', !!leftShoulder, 'r:', !!rightShoulder)
  console.log('[DigitalHuman] Hair bones:', hairBones.length)
  console.log('[DigitalHuman] All bones:', allBoneNames.filter(Boolean).slice(0, 30).join(', '))

  // Detect model bounding box for auto-centering
  const box = new THREE.Box3().setFromObject(gltf.scene)
  const size = box.getSize(new THREE.Vector3())
  const center = box.getCenter(new THREE.Vector3())
  console.log('[DigitalHuman] Model size:', size.toArray(), 'center:', center.toArray())

  // Inner group for animation (sway, breathing, pulse)
  modelGroup = new THREE.Group()
  // Auto-center: shift model so origin aligns with model center
  baseModelY = -center.y
  modelGroup.position.set(-center.x, baseModelY, -center.z)
  modelGroup.add(gltf.scene)
  // Enable shadows and enhance material for skin-like PBR quality
  gltf.scene.traverse((node) => {
    if (node.isMesh) {
      node.castShadow = true
      node.receiveShadow = true
      if (node.material) {
        const mats = Array.isArray(node.material) ? node.material : [node.material]
        mats.forEach(m => {
          // Convert basic materials to standard for PBR lighting
          if (m.isMeshStandardMaterial || m.isMeshPhongMaterial) {
            m.roughness = m.roughness !== undefined ? Math.min(m.roughness, 0.55) : 0.55
            m.metalness = m.metalness !== undefined ? Math.max(Math.min(m.metalness, 0.03), 0.0) : 0.02
            m.envMapIntensity = 0.3
          }
          // Ensure color space
          if (m.map) m.map.colorSpace = THREE.SRGBColorSpace
          if (m.emissiveMap) m.emissiveMap.colorSpace = THREE.SRGBColorSpace
        })
      }
    }
  })

  // Outer group for base orientation (fix model facing/up direction)
  baseGroup = new THREE.Group()
  // Rotate to face camera (most VRM models face +Z, camera is on +Z side)
  baseGroup.rotation.y = Math.PI
  // If model appears upside down (head at bottom), uncomment below:
  // baseGroup.rotation.x = Math.PI
  baseGroup.add(modelGroup)

  console.log('[DigitalHuman] Model loaded successfully!')
  return baseGroup
}

function setBlendShape(name, weight) {
  if (!faceMesh) return
  const idx = bsMap[name]
  if (idx !== undefined) {
    faceMesh.morphTargetInfluences[idx] = weight
  }
}

function scheduleIdleFidget() {
  if (props.state !== 'idle') return
  clearTimeout(fidgetTimer)
  const style = props.animationStyle || 'playful'
  const delay = (style === 'gentle' || style === 'classical') ? 3000 + Math.random() * 5000 : 1800 + Math.random() * 3000
  fidgetTimer = setTimeout(() => {
    if (props.state !== 'idle') { scheduleIdleFidget(); return }
    const r = Math.random()

    if (style === 'playful') {
      // 淇忕毊鍔ㄦ€侊細姝ご鐪ㄧ溂銆侀紦鑵悙鑸屻€佽府鑴氥€佹尌鎵?
      if (r < 0.15) {
        target.tongueWeight = 0.6; target.cheekPuff = 0.7; target.headTilt = (Math.random() - 0.5) * 0.1
        setTimeout(() => { target.tongueWeight = 0; target.cheekPuff = 0; target.headTilt = 0.005 }, 900)
      } else if (r < 0.30) {
        target.playfulWave = 1; target.joyWeight = 0.4
        setTimeout(() => { target.playfulWave = 0; target.joyWeight = 0 }, 1200)
      } else if (r < 0.45) {
        target.hopAmp = 0.06; target.pulseAmp = 0.008
        setTimeout(() => { target.hopAmp = 0; target.pulseAmp = 0 }, 800)
      } else if (r < 0.58) {
        target.weightShift = (Math.random() - 0.5) * 0.03
        setTimeout(() => { target.weightShift = 0 }, 1200)
      } else if (r < 0.70) {
        target.shoulderShrug = 0.04
        setTimeout(() => { target.shoulderShrug = 0 }, 600)
      } else if (r < 0.83) {
        target.glanceY = (Math.random() - 0.5) * 0.35
        setTimeout(() => { target.glanceY = 0 }, 1500)
      } else {
        target.winkWeight = 1.0
        setTimeout(() => { target.winkWeight = 0 }, 180)
      }
    } else if (style === 'gentle') {
      // 娓╁闈欐€侊細鎷傚彂銆佸瀭鐪搞€佹祬绗戙€佷晶韬井鍔?
      if (r < 0.3) {
        target.hairTuck = 1; target.gentleSmile = 0.5; target.headTilt = 0.03
        setTimeout(() => { target.hairTuck = 0; target.gentleSmile = 0; target.headTilt = 0.005 }, 2500)
      } else if (r < 0.5) {
        target.glanceY = -0.15; target.gentleSmile = 0.4
        setTimeout(() => { target.glanceY = 0; target.gentleSmile = 0 }, 2000)
      } else if (r < 0.7) {
        target.weightShift = 0.02
        setTimeout(() => { target.weightShift = 0 }, 1800)
      } else {
        target.winkWeight = 1.0
        setTimeout(() => { target.winkWeight = 0 }, 200)
      }
    } else if (style === 'classical') {
      // 鍙ら鍔ㄦ€侊細鎵惰銆佽浆韬€佽。琚傞鍔?
      if (r < 0.3) {
        target.sleeveLift = 1; target.modelTurn = (Math.random() - 0.5) * 0.15
        setTimeout(() => { target.sleeveLift = 0; target.modelTurn = 0 }, 3000)
      } else if (r < 0.55) {
        target.modelTurn = (Math.random() - 0.5) * 0.2
        setTimeout(() => { target.modelTurn = 0 }, 3500)
      } else if (r < 0.75) {
        target.headTilt = 0.04; target.glanceY = 0.2
        setTimeout(() => { target.headTilt = 0.005; target.glanceY = 0 }, 2000)
      } else {
        target.weightShift = 0.015
        setTimeout(() => { target.weightShift = 0 }, 2000)
      }
    }
    scheduleIdleFidget()
  }, delay)
}

function scheduleListenNod() {
  if (props.state !== 'listening') return
  clearTimeout(nodTimer)
  const delay = 1500 + Math.random() * 3000
  nodTimer = setTimeout(() => {
    if (props.state !== 'listening') { scheduleListenNod(); return }
    if (headBone) {
      headBone.rotation.x = -0.15
      setTimeout(() => { headBone.rotation.x = 0.05 }, 250)
      setTimeout(() => { headBone.rotation.x = Math.sin(elapsed * 0.7 + 1.2) * 0.015 }, 450)
    }
    scheduleListenNod()
  }, delay)
}

function setTargets(s) {
  // Reset all expression weights
  target.surprisedWeight = 0; target.angryWeight = 0
  target.sorrowWeight = 0; target.funWeight = 0
  target.cheekPuff = 0; target.tongueWeight = 0
  target.hairTuck = 0; target.sleeveLift = 0; target.gentleSmile = 0
  clearTimeout(fidgetTimer); clearTimeout(nodTimer)
  target.weightShift = 0; target.shoulderShrug = 0; target.glanceY = 0

  const style = props.animationStyle || 'playful'

  // Style-specific default pose
  if (style === 'playful') {
    target.handsBehindBack = 1
    target.modelTurn = 0
  } else if (style === 'gentle') {
    target.handsBehindBack = 0
    target.modelTurn = 0.25  // 3/4 angle
  } else if (style === 'classical') {
    target.handsBehindBack = 0
    target.modelTurn = 0
  }

  const cfg = {
    idle:      { sA:0.008,sS:0.7,hT:0.01,bS:1.2,bA:0.012,bW:0,   jW:0,   pA:0,    aS:0,    greet:false, expr:null,    bow:false },
    listening: { sA:0.008,sS:0.7,hT:0.04,bS:1.4,bA:0.018,bW:0,   jW:0.05,pA:0,    aS:0.02, greet:false, expr:null,    bow:false },
    thinking:  { sA:0.02, sS:2.5,hT:0.06,bS:1.0,bA:0.01, bW:0.2, jW:0,   pA:0,    aS:0,    greet:false, expr:'sorrow', bow:false },
    speaking:  { sA:0.015,sS:1.5,hT:0.03,bS:1.3,bA:0.016,bW:0,   jW:0.1, pA:0.003,aS:0.25, greet:false, expr:null,    bow:false },
    happy:     { sA:0.015,sS:1.2,hT:0.03,bS:1.5,bA:0.02, bW:0,   jW:0.8, pA:0.006,aS:0.15, greet:false, expr:'fun',    bow:false },
    surprised: { sA:0.005,sS:0.5,hT:0.0, bS:1.6,bA:0.022,bW:0,   jW:0.3, pA:0,    aS:0.05, greet:false, expr:'surprised',bow:false },
    confused:  { sA:0.03, sS:3.0,hT:0.07,bS:1.0,bA:0.012,bW:0.1, jW:0,   pA:0,    aS:0,    greet:false, expr:'angry',   bow:false },
    greeting:  { sA:0.01, sS:1.0,hT:0.02,bS:1.3,bA:0.015,bW:0,   jW:0.6, pA:0,    aS:0,    greet:true,  expr:null,    bow:true  },
  }
  const c = cfg[s] || cfg.idle

  Object.assign(target, {
    swayAmp: c.sA, swaySpd: c.sS, headTilt: c.hT,
    breathSpd: c.bS, breathAmp: c.bA,
    blinkWeight: c.bW, joyWeight: c.jW,
    pulseAmp: c.pA, armSwing: c.aS,
  })

  // Expression blend shapes
  if (c.expr === 'surprised') target.surprisedWeight = 0.7
  if (c.expr === 'fun') target.funWeight = 0.6
  if (c.expr === 'sorrow') target.sorrowWeight = 0.4
  if (c.expr === 'angry') target.angryWeight = 0.35

  // Greeting: wave + bow
  if (c.greet) {
    greeting = true
    greetStart = null
  } else {
    greeting = false
    greetStart = null
  }
  if (c.bow) {
    target.bowAngle = 0.3
    setTimeout(() => { target.bowAngle = 0; greeting = false }, 2000)
  }

  // Start state-specific timers
  if (s === 'idle') scheduleIdleFidget()
  if (s === 'listening') scheduleListenNod()
}

function triggerBlink() {
  if (props.state === 'thinking') return
  target.blinkWeight = 1.0
  clearTimeout(blinkRst)
  blinkRst = setTimeout(() => { target.blinkWeight = 0 }, 150)
}

const mouthVowels = ['a','u','i','o','a','e','a','u']
const phases = [0.3,0.7,0.4,0.8,0.3,0.6,0.2,0.5]
const ls = 5

function animate(timestamp) {
  animFrame = requestAnimationFrame(animate)
  const delta = lastTime ? Math.min((timestamp - lastTime) / 1000, 0.1) : 0.016
  lastTime = timestamp
  elapsed += delta
  const lf = Math.min(ls * delta * 60, 1)
  for (const k of Object.keys(target)) { cur[k] = lerp(cur[k], target[k], lf) }

  // === BREATHING (natural variable depth) ===
  const breathVar = Math.sin(elapsed * 0.3) * 0.25 + Math.sin(elapsed * 0.7) * 0.15
  const breathDepth = cur.breathAmp * (1 + breathVar * 0.5)
  if (spineBone) spineBone.position.y = Math.sin(elapsed * cur.breathSpd) * breathDepth

  // === BODY SWAY + TIP-TOE HOP + MODEL TURN ===
  const hopOffset = Math.abs(Math.sin(elapsed * 6.0)) * (cur.hopAmp || 0)
  if (modelGroup) {
    modelGroup.rotation.z = Math.sin(elapsed * cur.swaySpd) * cur.swayAmp + cur.weightShift
    // Absolute position (not +=) to prevent Y drift accumulation
    const breathY = spineBone ? 0 : Math.sin(elapsed * cur.breathSpd) * breathDepth
    modelGroup.position.y = baseModelY + breathY + hopOffset
  }
  // 鍙ら缂撹浆 / 娓╁渚ц韩
  const turnTarget = cur.modelTurn || 0
  if (baseGroup) {
    if (!baseGroup._turn) baseGroup._turn = 0
    baseGroup._turn = baseGroup._turn + (turnTarget - baseGroup._turn) * 0.03
    baseGroup.rotation.y = Math.PI + baseGroup._turn
  }

  // === HEAD: style-aware tilt + glance ===
  const style = props.animationStyle || 'playful'
  if (headBone) {
    headBone.rotation.z = cur.headTilt + Math.sin(elapsed * cur.swaySpd + 0.7) * cur.swayAmp * 0.5
    headBone.rotation.y = cur.glanceY
    if (props.state === 'idle') {
      if (style === 'playful') {
        headBone.rotation.x = Math.sin(elapsed * 0.7 + 1.2) * 0.015
        headBone.rotation.z += Math.sin(elapsed * 2.1) * 0.01
      } else if (style === 'gentle') {
        headBone.rotation.x = -0.06 + Math.sin(elapsed * 0.5 + 1.0) * 0.01  // 鍨傜湼
        headBone.rotation.z += Math.sin(elapsed * 0.6) * 0.005
      } else if (style === 'classical') {
        headBone.rotation.x = -0.02 + Math.sin(elapsed * 0.4 + 0.5) * 0.015
        headBone.rotation.z += Math.sin(elapsed * 0.5) * 0.015
      }
    }
  }

  // === HAIR SWAY (physics-like secondary motion) ===
  for (let i = 0; i < hairBones.length; i++) {
    const hb = hairBones[i]
    if (!hb._hairVel) { hb._hairVel = { x: 0, z: 0 }; hb._hairOffset = { x: 0, z: 0 } }
    const phase = i * 0.4
    const targetX = Math.sin(elapsed * 0.8 + phase) * 0.04 + Math.sin(elapsed * 2.5 + phase) * 0.02
    const targetZ = Math.cos(elapsed * 0.6 + phase) * 0.03 + Math.cos(elapsed * 3.0 + phase) * 0.015
    // Spring physics
    hb._hairVel.x += (targetX - hb._hairOffset.x) * 0.15 - hb._hairVel.x * 0.2
    hb._hairVel.z += (targetZ - hb._hairOffset.z) * 0.15 - hb._hairVel.z * 0.2
    hb._hairOffset.x += hb._hairVel.x
    hb._hairOffset.z += hb._hairVel.z
    hb.rotation.x = hb._hairOffset.x
    hb.rotation.z = hb._hairOffset.z
  }

  // === MICRO EXPRESSIONS ===
  if (faceMesh) {
    const browMicro = Math.sin(elapsed * 1.3 + 2.1) * 0.03 + Math.sin(elapsed * 2.7) * 0.02
    setBlendShape('brow', browMicro)
    setBlendShape('tongue', cur.tongueWeight || 0)
    setBlendShape('cheek', cur.cheekPuff || 0)
    setBlendShape('joy', (cur.joyWeight || 0) + (cur.gentleSmile || 0) * 0.5)
  }

  // === SHOULDER SHRUG ===
  if (leftShoulder) leftShoulder.rotation.z = cur.shoulderShrug
  if (rightShoulder) rightShoulder.rotation.z = -cur.shoulderShrug

  // === BOW (greeting) ===
  if (spineBone && cur.bowAngle > 0.001) {
    spineBone.rotation.x = cur.bowAngle * Math.sin(elapsed * 3.0) * 0.5
  }

  // === ARMS: base down position + gestures ===
  // T-pose arms 鈫?down: rotate upper arms around Z-axis
  // Right arm (+X) rotate -Z to go down; Left arm (-X) rotate +Z to go down
  // Tune armDownZ to control how low arms hang (0 = T-pose, ~1.5 = straight down)
  const armDownX  = 0.0   // forward tilt (try 0.3~0.8 if arms point forward)
  const armDownZ_R = -0.9 // right arm: more negative = more down
  const armDownZ_L =  0.9 // left arm: more positive = more down
  const elbowBend  = 0.6  // forearm bend

  if (props.state === 'speaking') {
    // Expressive hand gestures during speech (overlaid on base down position)
    const gesturePhase = elapsed * 4.5
    if (rightUpperArm) {
      rightUpperArm.rotation.z = armDownZ_R + Math.sin(gesturePhase) * 0.25 + Math.sin(gesturePhase * 1.7) * 0.1
      rightUpperArm.rotation.x = armDownX + Math.sin(gesturePhase * 0.8) * 0.15
    }
    if (leftUpperArm) {
      leftUpperArm.rotation.z = armDownZ_L + Math.sin(gesturePhase + 1.2) * 0.2 + Math.sin(gesturePhase * 1.3) * 0.08
      leftUpperArm.rotation.x = armDownX + Math.cos(gesturePhase * 0.9) * 0.12
    }
    if (rightLowerArm) rightLowerArm.rotation.x = elbowBend + (cur.playfulWave || 0) * 0.3 + Math.sin(gesturePhase * 0.6) * 0.25
    if (leftLowerArm) leftLowerArm.rotation.x = elbowBend + Math.cos(gesturePhase * 0.7) * 0.2
    if (headBone) headBone.rotation.x = Math.sin(elapsed * 5.5) * 0.04
  } else {
    // === Style-specific idle arm pose ===
    const style = props.animationStyle || 'playful'
    const waveZ = (cur.playfulWave || 0) * Math.abs(Math.sin(elapsed * 8.0)) * 0.5
    const behindBack = cur.handsBehindBack || 0
    const tuckArm = cur.hairTuck || 0
    const sleeve = cur.sleeveLift || 0

    if (style === 'playful' && behindBack > 0.5) {
      // 鍙屾墜鑳屽湪韬悗
      if (rightUpperArm) { rightUpperArm.rotation.z = -1.8 + Math.sin(elapsed * 1.5) * 0.03 + waveZ; rightUpperArm.rotation.x = 0.8 }
      if (leftUpperArm)  { leftUpperArm.rotation.z = 1.8 - Math.sin(elapsed * 1.5) * 0.03; leftUpperArm.rotation.x = 0.8 }
      if (rightLowerArm) rightLowerArm.rotation.x = 1.2
      if (leftLowerArm)  leftLowerArm.rotation.x = 1.2
    } else if (style === 'gentle' && tuckArm > 0.3) {
      // 鎶墜鎷傚彂
      if (rightUpperArm) { rightUpperArm.rotation.z = -0.3; rightUpperArm.rotation.x = -0.4 + Math.sin(elapsed * 2) * 0.05 }
      if (leftUpperArm)  { leftUpperArm.rotation.z = 0.6;  leftUpperArm.rotation.x = 0.2 }
      if (rightLowerArm) rightLowerArm.rotation.x = 0.3
      if (leftLowerArm)  leftLowerArm.rotation.x = 0.8
    } else if (style === 'classical' && sleeve > 0.3) {
      // 鎵惰鎶墜
      if (rightUpperArm) { rightUpperArm.rotation.z = -0.5; rightUpperArm.rotation.x = -0.6 + Math.sin(elapsed * 1.5) * 0.08 }
      if (leftUpperArm)  { leftUpperArm.rotation.z = 0.3 - Math.sin(elapsed * 1.2) * 0.05; leftUpperArm.rotation.x = 0.1 }
      if (rightLowerArm) rightLowerArm.rotation.x = 0.3 + Math.sin(elapsed * 1.8) * 0.1
      if (leftLowerArm)  leftLowerArm.rotation.x = 0.9
    } else {
      // Default down pose
      if (rightUpperArm) { rightUpperArm.rotation.z = armDownZ_R + Math.sin(elapsed * 2.5) * cur.armSwing * 0.2 + waveZ; rightUpperArm.rotation.x = armDownX }
      if (leftUpperArm)  { leftUpperArm.rotation.z = armDownZ_L - Math.sin(elapsed * 2.5) * cur.armSwing * 0.2; leftUpperArm.rotation.x = armDownX }
      if (rightLowerArm) rightLowerArm.rotation.x = elbowBend + (cur.playfulWave || 0) * 0.3
      if (leftLowerArm)  leftLowerArm.rotation.x = elbowBend
    }
    if (headBone && props.state === 'idle') {
      headBone.rotation.x = Math.sin(elapsed * 0.7 + 1.2) * 0.015
    }
  }

  // === GREETING WAVE (overrides right arm for first 2.5s) ===
  if (greeting && rightUpperArm) {
    if (!greetStart) greetStart = elapsed
    const we = elapsed - greetStart
    if (we < 2.5) {
      rightUpperArm.rotation.z = Math.sin(we * 10) * 1.5 + 0.3
      rightUpperArm.rotation.x = armDownX - Math.abs(Math.sin(we * 10)) * 0.5
      if (rightLowerArm) rightLowerArm.rotation.x = 0.2
    }
  }

  // === FACIAL EXPRESSIONS ===
  if (faceMesh) {
    setBlendShape('blink', cur.blinkWeight)
    // joy handled in MICRO EXPRESSIONS with gentleSmile
    setBlendShape('surprised', cur.surprisedWeight)
    setBlendShape('angry', cur.angryWeight)
    setBlendShape('sorrow', cur.sorrowWeight)
    setBlendShape('fun', cur.funWeight)

    if (props.state === 'speaking') {
      if (props.mouthShape) {
        const shapeMap = {
          rest: { v: 'a', w: 0 },
          'speaking-small': { v: 'i', w: 0.3 },
          'speaking-medium': { v: 'a', w: 0.5 },
          'speaking-wide': { v: 'o', w: 0.7 },
        }
        const m = shapeMap[props.mouthShape] || shapeMap.rest
        cur.mouthOpen = lerp(cur.mouthOpen, m.w, 0.6)
        for (const v of ['a','i','u','e','o']) setBlendShape(v, v === m.v ? cur.mouthOpen : 0)
      } else {
        const idx = Math.floor(elapsed * 6.5) % phases.length
        cur.mouthOpen = lerp(cur.mouthOpen, phases[idx], 0.6)
        for (const v of ['a','i','u','e','o']) setBlendShape(v, v === mouthVowels[idx] ? cur.mouthOpen : 0)
      }
    } else {
      cur.mouthOpen = lerp(cur.mouthOpen, 0, 0.3)
      for (const v of ['a','i','u','e','o']) setBlendShape(v, 0)
    }
  }

  // === PULSE (happy bounce) ===
  if (modelGroup) modelGroup.scale.setScalar(1 + Math.sin(elapsed * 2.5) * cur.pulseAmp)

  renderer.render(scene, camera)
}

onMounted(async () => {
  try {
  const canvas = canvasRef.value
  console.log('[DigitalHuman] onMounted, canvasRef:', !!canvasRef.value)
  if (!canvas) { console.error('[DigitalHuman] Canvas ref is null!'); return }
  console.log('[DigitalHuman] Canvas found, creating WebGL renderer...')
  renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.setSize(360, 460)
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.setClearColor(0x000000, 0)
  console.log('[DigitalHuman] WebGL renderer created successfully')
  // Handle WebGL context loss
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault()
    console.warn('[DigitalHuman] WebGL context lost, pausing render')
    cancelAnimationFrame(animFrame)
  })
  canvas.addEventListener('webglcontextrestored', () => {
    console.log('[DigitalHuman] WebGL context restored, resuming render')
    lastTime = 0
    animFrame = requestAnimationFrame(animate)
  })
  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(50, 360 / 460, 0.1, 100)
  camera.position.set(0, 0.2, 3.5)
  camera.lookAt(0, 0.0, 0)
  // === 3D Lighting Setup ===
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFSoftShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.1

  // Sky/ground gradient for natural ambient
  const hemi = new THREE.HemisphereLight('#B1D0FF', '#3D2B1F', 0.55)
  scene.add(hemi)

  // Subtle ambient fill
  scene.add(new THREE.AmbientLight('#FFF5EE', 0.25))

  // Key light (main direction, casts shadows)
  const key = new THREE.DirectionalLight('#FFF8F0', 3.0)
  key.position.set(4, 5, 6)
  key.castShadow = true
  key.shadow.mapSize.width = 1024
  key.shadow.mapSize.height = 1024
  key.shadow.camera.near = 0.5
  key.shadow.camera.far = 50
  key.shadow.camera.left = -5
  key.shadow.camera.right = 5
  key.shadow.camera.top = 5
  key.shadow.camera.bottom = -5
  key.shadow.bias = -0.0001
  key.shadow.normalBias = 0.02
  scene.add(key)

  // Fill light (soften shadows, opposite side)
  const fill = new THREE.DirectionalLight('#C8D8FF', 1.0)
  fill.position.set(-3, 1.5, -1)
  scene.add(fill)

  // Rim / back light (separate from background)
  const rim = new THREE.DirectionalLight('#FFD0E0', 0.8)
  rim.position.set(0, 2.5, -4)
  scene.add(rim)

  // Subtle bottom bounce light
  const bounce = new THREE.DirectionalLight('#6B5B4F', 0.4)
  bounce.position.set(0, -1, 1)
  scene.add(bounce)
  try {
    root = await loadVRMModel()
    scene.add(root)
    loading.value = false
  } catch (err) {
    console.error('[DigitalHuman] Failed to load VRM model:', err)
    loadError.value = err.message || String(err)
    loading.value = false
    return
  }

  blinkT = setInterval(triggerBlink, 2800)

  // Playful welcome sequence on page load
  const initStyle = props.animationStyle || 'playful'
  setTargets('greeting')
  setTimeout(() => {
    setTargets('happy')
    setTimeout(() => {
      setTargets('idle')
      // Quick tongue-out for extra cuteness
      target.tongueWeight = 0.6; target.cheekPuff = 0.6
      setTimeout(() => { target.tongueWeight = 0; target.cheekPuff = 0 }, 600)
    }, 1500)
  }, 2000)

  lastTime = 0; elapsed = 0
  animFrame = requestAnimationFrame(animate)
  } catch (fatalErr) {
    console.error('[DigitalHuman] Fatal init error:', fatalErr)
    loadError.value = '初始化失败: ' + (fatalErr.message || String(fatalErr))
    loading.value = false
  }
})

onUnmounted(() => {
  cancelAnimationFrame(animFrame)
  clearInterval(blinkT)
  clearTimeout(blinkRst)
  clearTimeout(fidgetTimer)
  clearTimeout(nodTimer)
  clearTimeout(glanceTimer)

  if (renderer) renderer.dispose()
})

watch(() => props.state, setTargets)
</script>

<style scoped>
.digital-human-3d {
  width: 100%; height: 100%;
  display: flex; flex-direction: column;
  align-items: center; justify-content: center;
}
.human-canvas-3d { width: 360px; height: 460px; background: rgba(201,169,110,0.08); border-radius: 12px; }
.state-label {
  padding: 6px 20px;
  background: var(--bg-card);
  border: 1px solid var(--border);
  border-radius: 20px;
  font-size: 14px;
  color: var(--primary-light);
  margin-top: 8px;
}
.error-label {
  color: #f56565;
  border-color: #f56565;
  font-size: 12px;
  max-width: 260px;
  overflow-wrap: break-word;
}
</style>
