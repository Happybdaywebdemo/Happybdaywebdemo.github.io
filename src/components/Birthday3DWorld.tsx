import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import confetti from 'canvas-confetti';
import { birthdayAudio } from '../utils/audio';
import {
  Balloon3D,
  ParticleBurst,
  create3DBalloons,
  create3DCakeAssembly,
  create3DEnvelope,
  create3DKnife,
  createHangingLamp,
  createRoomAndTable,
  spawn3DParticleBurst,
} from '../three/partyBuilders';

export type GameStage =
  | 'dark-room'
  | 'ready-question'
  | 'balloons'
  | 'cake-blow'
  | 'cake-cut'
  | 'cake-sliced'
  | 'letter-envelope'
  | 'letter-open';

interface Birthday3DWorldProps {
  stage: GameStage;
  windForceRef: React.MutableRefObject<number>;
  cutProgressRef: React.MutableRefObject<number>;
  onLightsOn: () => void;
  onBalloonPop: (poppedCount: number, total: number, wish: string) => void;
  onCutProgressUpdate: (pct: number) => void;
  onCakeSliced: () => void;
  onEnvelopeOpen: () => void;
}

export const Birthday3DWorld: React.FC<Birthday3DWorldProps> = ({
  stage,
  windForceRef,
  cutProgressRef,
  onLightsOn,
  onBalloonPop,
  onCutProgressUpdate,
  onCakeSliced,
  onEnvelopeOpen,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Refs synced with React props for the 60fps animation loop
  const stageRef = useRef<GameStage>(stage);
  const callbacksRef = useRef({
    onLightsOn,
    onBalloonPop,
    onCutProgressUpdate,
    onCakeSliced,
    onEnvelopeOpen,
  });

  stageRef.current = stage;
  callbacksRef.current = {
    onLightsOn,
    onBalloonPop,
    onCutProgressUpdate,
    onCakeSliced,
    onEnvelopeOpen,
  };

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    // Scene & Fog
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x090402);
    scene.fog = new THREE.FogExp2(0x090402, 0.055);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const aspect = width / height;

    const camera = new THREE.PerspectiveCamera(aspect < 0.85 ? 56 : 44, aspect, 0.1, 60);
    camera.position.set(0, 2.35, aspect < 0.85 ? 5.6 : 4.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      stencil: false,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0x3a1c0d, 0.25);
    scene.add(ambientLight);

    const keySpotlight = new THREE.SpotLight(0xffc980, 0, 20, Math.PI * 0.28, 0.55, 1.2);
    keySpotlight.position.set(2.4, 7.5, 4.2);
    keySpotlight.castShadow = true;
    keySpotlight.shadow.mapSize.set(512, 512);
    scene.add(keySpotlight);
    scene.add(keySpotlight.target);

    const rimLight = new THREE.PointLight(0xd87a38, 0, 16, 1.4);
    rimLight.position.set(-3.5, 4.2, -2.5);
    scene.add(rimLight);

    // Build 3D World Objects
    const { bulbMatList, floorRing } = createRoomAndTable(scene);
    const lamp = createHangingLamp();
    scene.add(lamp.pivot);

    const balloons: Balloon3D[] = create3DBalloons();
    balloons.forEach((b) => {
      b.group.visible = false;
      scene.add(b.group);
    });

    const cake = create3DCakeAssembly();
    cake.root.visible = false;
    scene.add(cake.root);

    const knife = create3DKnife();
    scene.add(knife);

    const envelope = create3DEnvelope();
    scene.add(envelope.root);

    // Ambient floating 3D golden embers
    const emberCount = 110;
    const emberPos = new Float32Array(emberCount * 3);
    for (let i = 0; i < emberCount; i++) {
      emberPos[i * 3] = (Math.random() - 0.5) * 11;
      emberPos[i * 3 + 1] = Math.random() * 6;
      emberPos[i * 3 + 2] = (Math.random() - 0.5) * 9 - 1;
    }
    const emberGeo = new THREE.BufferGeometry();
    emberGeo.setAttribute('position', new THREE.BufferAttribute(emberPos, 3));
    const emberMat = new THREE.PointsMaterial({
      color: 0xffcf87,
      size: 0.06,
      transparent: true,
      opacity: 0.5,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const embers = new THREE.Points(emberGeo, emberMat);
    scene.add(embers);

    // Active 3D particle bursts
    const bursts: ParticleBurst[] = [];

    // State trackers inside loop
    let poppedCount = 0;
    let sliceAnimTime = -1; // >= 0 once cake sliced
    let smokeSpawned = false;
    let lightsSurge = 0;
    let envelopeOpening = false;

    // Orbit angle for inspecting sliced cake
    let orbitYaw = 0.25;
    let orbitPitch = 0.42;
    let isPointerDown = false;
    let pointerStart = { x: 0, y: 0 };
    let swipeDist = 0;

    const raycaster = new THREE.Raycaster();
    const pointerNDC = new THREE.Vector2();

    const getNDC = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const spawnFireworkVolley = () => {
      const fireworkColors = [0xffcf87, 0xe09f5a, 0xb86f38, 0xfff3d8, 0xff9b42];
      bursts.push(
        spawn3DParticleBurst(scene, new THREE.Vector3(0, 3.2, 0), 85, fireworkColors, 3.6, 2.8, 1.5, 0.11),
        spawn3DParticleBurst(scene, new THREE.Vector3(-1.4, 3.6, -0.5), 60, fireworkColors, 3.2, 2.6, 1.4, 0.1),
        spawn3DParticleBurst(scene, new THREE.Vector3(1.4, 3.6, -0.5), 60, fireworkColors, 3.2, 2.6, 1.4, 0.1)
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      isPointerDown = true;
      pointerStart = { x: e.clientX, y: e.clientY };
      swipeDist = 0;
    };

    const handleCanvasClick = (e: MouseEvent) => {
      getNDC(e.clientX, e.clientY);
      raycaster.setFromCamera(pointerNDC, camera);

      const curStage = stageRef.current;

      if (curStage === 'dark-room') {
        const hits = raycaster.intersectObject(lamp.pivot, true);
        if (hits.length > 0) {
          lightsSurge = 1;
          birthdayAudio.playLightSwitchSound();
          birthdayAudio.startBackgroundMusic();
          callbacksRef.current.onLightsOn();
        }
      } else if (curStage === 'balloons') {
        const activeHits = balloons
          .filter((b) => !b.popped)
          .map((b) => b.hitMesh);
        const hits = raycaster.intersectObjects(activeHits);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.balloonIndex as number;
          const b = balloons[idx];
          if (b && !b.popped) {
            b.popped = true;
            b.group.visible = false;
            poppedCount += 1;
            birthdayAudio.playBalloonPopSound();
            bursts.push(
              spawn3DParticleBurst(
                scene,
                b.group.position.clone(),
                55,
                [0xffcf87, 0xe09f5a, 0xb86f38, 0xfff2dc],
                3.2,
                3.5,
                1.1,
                0.11
              )
            );
            confetti({
              particleCount: 18,
              spread: 60,
              origin: {
                x: e.clientX / window.innerWidth,
                y: e.clientY / window.innerHeight,
              },
              colors: ['#ffcf87', '#e09f5a', '#b86f38', '#fff4e0'],
            });
            callbacksRef.current.onBalloonPop(poppedCount, balloons.length, b.wish);
          }
        }
      } else if (curStage === 'letter-envelope' && !envelopeOpening) {
        const hits = raycaster.intersectObject(envelope.hitMesh);
        if (hits.length > 0) {
          envelopeOpening = true;
          birthdayAudio.playEnvelopeOpenSound();
          bursts.push(
            spawn3DParticleBurst(
              scene,
              envelope.root.position.clone(),
              65,
              [0xffcf87, 0xe09f5a, 0xfff2dc],
              2.8,
              1.6,
              1.3,
              0.09
            )
          );
          window.setTimeout(() => {
            callbacksRef.current.onEnvelopeOpen();
          }, 600);
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!isPointerDown) return;
      const dx = e.clientX - pointerStart.x;
      const dy = e.clientY - pointerStart.y;
      const curStage = stageRef.current;

      if (curStage === 'cake-cut') {
        const dist = Math.hypot(dx, dy);
        swipeDist = Math.max(swipeDist, dist);
        const pct = Math.min(100, Math.round((swipeDist / 75) * 100));
        cutProgressRef.current = pct;
        callbacksRef.current.onCutProgressUpdate(pct);
        if (pct >= 100 && sliceAnimTime < 0) {
          isPointerDown = false;
          sliceAnimTime = 0;
          birthdayAudio.playCakeCutSound();
          spawnFireworkVolley();
          callbacksRef.current.onCakeSliced();
        }
      } else if (curStage === 'cake-sliced') {
        orbitYaw -= dx * 0.008;
        orbitPitch = Math.max(0.15, Math.min(0.95, orbitPitch + dy * 0.006));
        pointerStart = { x: e.clientX, y: e.clientY };
      }
    };

    const handlePointerUp = () => {
      isPointerDown = false;
      if (stageRef.current === 'cake-cut' && sliceAnimTime < 0) {
        cutProgressRef.current = 0;
        callbacksRef.current.onCutProgressUpdate(0);
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('click', handleCanvasClick);
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);

    // Handle Resize
    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      const asp = w / h;
      camera.fov = asp < 0.85 ? 56 : 44;
      camera.aspect = asp;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    // 60FPS Animation Loop
    const clock = new THREE.Clock();
    let animId = 0;
    const targetCamPos = new THREE.Vector3();
    const targetLookAt = new THREE.Vector3(0, 1.5, 0);
    const currentLookAt = new THREE.Vector3(0, 2.2, 0);

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const curStage = stageRef.current;
      const isLit = curStage !== 'dark-room';
      const isNarrow = (container.clientWidth / (container.clientHeight || 1)) < 0.85;

      // 1. Lights & Atmosphere Transition
      const targetAmbient = isLit ? 1.15 : 0.22;
      const targetSpot = isLit ? 65 + lightsSurge * 55 : 0;
      const targetRim = isLit ? 22 : 0;
      ambientLight.intensity = THREE.MathUtils.lerp(ambientLight.intensity, targetAmbient, dt * 3.5);
      keySpotlight.intensity = THREE.MathUtils.lerp(keySpotlight.intensity, targetSpot, dt * 4);
      rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, targetRim, dt * 3.5);
      lightsSurge = Math.max(0, lightsSurge - dt * 1.4);

      bulbMatList.forEach((m, i) => {
        const flicker = isLit ? 1.4 + Math.sin(t * 3.5 + i) * 0.45 : 0;
        m.emissiveIntensity = THREE.MathUtils.lerp(m.emissiveIntensity, flicker, dt * 5);
      });

      // Floor ring pulse
      floorRing.rotation.z = t * 0.2;

      // Lamp swing & fade out after dark-room
      lamp.pivot.visible = curStage === 'dark-room' || curStage === 'balloons';
      lamp.pivot.rotation.z = Math.sin(t * 1.6) * 0.06;
      lamp.bulbLight.intensity = curStage === 'dark-room' ? 2.2 + Math.sin(t * 4) * 0.5 : 4.5;
      lamp.bulbMat.emissiveIntensity = curStage === 'dark-room' ? 0.75 + Math.sin(t * 4) * 0.2 : 2.2;

      // 2. Stage Visibility & Camera Swoop
      balloons.forEach((b) => {
        const shouldShow = (curStage === 'balloons' || curStage === 'ready-question') && !b.popped;
        b.group.visible = shouldShow;
        if (shouldShow) {
          b.group.position.y = b.basePos.y + Math.sin(t * b.speed + b.phase) * 0.22;
          b.group.rotation.z = Math.sin(t * 1.2 + b.phase) * 0.08;
        }
      });

      const showCake =
        curStage === 'cake-blow' || curStage === 'cake-cut' || curStage === 'cake-sliced';
      cake.root.visible = showCake;

      if (showCake) {
        // Gentle idle spin during blow stage, locked straight for cut game
        if (curStage === 'cake-blow') {
          cake.root.rotation.y = Math.sin(t * 0.45) * 0.22;
        } else if (curStage === 'cake-cut') {
          cake.root.rotation.y = THREE.MathUtils.lerp(cake.root.rotation.y, -0.35, dt * 5);
        }

        // Candles lit vs blown out
        const candlesLit = curStage === 'cake-blow';
        const wind = windForceRef.current;

        cake.flames.forEach((flame, idx) => {
          flame.visible = candlesLit;
          if (candlesLit) {
            const flicker = 1 + Math.sin(t * 14 + idx * 2) * 0.14;
            const shrink = Math.max(0.25, 1 - wind * 0.55);
            flame.scale.set(shrink, flicker * shrink, shrink);
            flame.rotation.z = wind * 0.65 + Math.sin(t * 11 + idx) * 0.08;
            cake.flameLights[idx].intensity = (2.1 + Math.sin(t * 16 + idx) * 0.5) * shrink;
          } else {
            cake.flameLights[idx].intensity = THREE.MathUtils.lerp(
              cake.flameLights[idx].intensity,
              0,
              dt * 8
            );
          }
        });

        // Spawn 3D smoke puffs once when transitioning to cake-cut
        if (!candlesLit && !smokeSpawned) {
          smokeSpawned = true;
          cake.candleTopPositions.forEach((pos) => {
            const worldPos = pos.clone().applyMatrix4(cake.root.matrixWorld);
            bursts.push(
              spawn3DParticleBurst(
                scene,
                worldPos,
                22,
                [0xe6d3be, 0xc7b099],
                0.7,
                -0.65,
                1.6,
                0.08
              )
            );
          });
        }
        if (candlesLit) {
          smokeSpawned = false;
        }

        // Cut guide visibility
        cake.cutGuideRing.visible = curStage === 'cake-cut';
        cake.cutLine.visible = curStage === 'cake-cut';
        if (curStage === 'cake-cut') {
          cake.cutGuideRing.rotation.z = t * 0.6;
        }

        // 3D Knife control (poised smoothly above the glowing cut line)
        knife.visible = curStage === 'cake-cut' || (curStage === 'cake-sliced' && sliceAnimTime < 1.1);
        if (curStage === 'cake-cut') {
          const pct = cutProgressRef.current / 100;
          knife.position.set(
            0.95 - pct * 0.42,
            2.38 - pct * 0.45 + Math.sin(t * 3) * 0.04,
            1.15 - pct * 0.65
          );
          knife.rotation.set(0.18 + pct * 0.22, -2.55, 0.08);
        }

        // Trigger external auto-cut if HUD button sets cutProgress >= 100
        if (curStage === 'cake-sliced' && sliceAnimTime < 0) {
          sliceAnimTime = 0;
          spawnFireworkVolley();
        }

        // Animate knife plunge + 3D slice sliding out cleanly!
        if (sliceAnimTime >= 0) {
          sliceAnimTime += dt;
          if (sliceAnimTime < 0.7) {
            const k = sliceAnimTime / 0.7;
            knife.position.set(0.62, 2.2 - Math.sin(k * Math.PI) * 1.1, 0.72);
            knife.rotation.set(0.42, -2.55, 0.05);
          } else {
            knife.position.y = THREE.MathUtils.lerp(knife.position.y, 4.6, dt * 3);
          }

          // Slide the 3D cake wedge outward along its bisector angle!
          const slideEase = Math.min(1, Math.max(0, (sliceAnimTime - 0.25) / 0.9));
          const bisector = Math.PI * 0.24;
          cake.cakeSliceGroup.position.set(
            Math.sin(bisector) * slideEase * 1.15,
            slideEase * 0.04,
            Math.cos(bisector) * slideEase * 1.15
          );
        } else {
          cake.cakeSliceGroup.position.set(0, 0, 0);
        }
      }

      // Reset slice state if user returns to cake-blow
      if (curStage === 'cake-blow' && sliceAnimTime >= 0) {
        sliceAnimTime = -1;
        cake.cakeSliceGroup.position.set(0, 0, 0);
      }

      // Envelope stage
      const showEnv = curStage === 'letter-envelope';
      envelope.root.visible = showEnv;
      if (showEnv) {
        envelope.root.position.y = 1.42 + Math.sin(t * 2.1) * 0.12;
        envelope.root.rotation.y = Math.sin(t * 1.1) * 0.22;
        envelope.flapPivot.rotation.x = THREE.MathUtils.lerp(
          envelope.flapPivot.rotation.x,
          envelopeOpening ? -2.2 : 0,
          dt * 6
        );
      } else {
        envelopeOpening = false;
        envelope.flapPivot.rotation.x = 0;
      }

      // Camera Choreography (responsive framing for narrow mobile portrait vs desktop)
      if (curStage === 'dark-room') {
        targetCamPos.set(0, 2.35, isNarrow ? 5.8 : 4.5);
        targetLookAt.set(0, isNarrow ? 2.1 : 2.25, 0.5);
      } else if (curStage === 'ready-question' || curStage === 'balloons') {
        targetCamPos.set(Math.sin(t * 0.25) * 0.22, 2.2, isNarrow ? 8.8 : 6.4);
        targetLookAt.set(0, isNarrow ? 2.25 : 2.35, -0.45);
      } else if (curStage === 'cake-blow') {
        targetCamPos.set(0, isNarrow ? 2.5 : 2.55, isNarrow ? 6.6 : 4.6);
        targetLookAt.set(0, isNarrow ? 1.15 : 1.4, 0);
      } else if (curStage === 'cake-cut') {
        targetCamPos.set(0.5, isNarrow ? 3.55 : 3.45, isNarrow ? 6.4 : 4.9);
        targetLookAt.set(0.15, isNarrow ? 1.25 : 1.55, 0.15);
      } else if (curStage === 'cake-sliced') {
        const radius = isNarrow ? 6.4 : 4.6;
        targetCamPos.set(
          Math.sin(orbitYaw) * Math.cos(orbitPitch) * radius,
          1.2 + Math.sin(orbitPitch) * radius * 0.85,
          Math.cos(orbitYaw) * Math.cos(orbitPitch) * radius
        );
        targetLookAt.set(0.2, isNarrow ? 1.05 : 1.25, 0.2);
      } else {
        targetCamPos.set(0, 1.75, isNarrow ? 6.1 : 4.7);
        targetLookAt.set(0, isNarrow ? 1.55 : 1.65, 0.3);
      }

      camera.position.lerp(targetCamPos, dt * 3.8);
      currentLookAt.lerp(targetLookAt, dt * 4.2);
      camera.lookAt(currentLookAt);

      // Update floating golden embers
      const eArr = emberGeo.attributes.position.array as Float32Array;
      for (let i = 0; i < emberCount; i++) {
        eArr[i * 3 + 1] += dt * (isLit ? 0.55 : 0.2);
        eArr[i * 3] += Math.sin(t + i) * dt * 0.12;
        if (eArr[i * 3 + 1] > 6.5) {
          eArr[i * 3 + 1] = 0.05;
        }
      }
      emberGeo.attributes.position.needsUpdate = true;
      emberMat.opacity = isLit ? 0.65 : 0.22;

      // Update active 3D particle bursts
      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life -= dt;
        if (b.life <= 0) {
          scene.remove(b.points);
          b.points.geometry.dispose();
          (b.points.material as THREE.Material).dispose();
          bursts.splice(i, 1);
          continue;
        }

        const pArr = b.points.geometry.attributes.position.array as Float32Array;
        const count = pArr.length / 3;
        for (let j = 0; j < count; j++) {
          b.velocities[j * 3 + 1] -= b.gravity * dt;
          pArr[j * 3] += b.velocities[j * 3] * dt;
          pArr[j * 3 + 1] += b.velocities[j * 3 + 1] * dt;
          pArr[j * 3 + 2] += b.velocities[j * 3 + 2] * dt;
        }
        b.points.geometry.attributes.position.needsUpdate = true;
        (b.points.material as THREE.PointsMaterial).opacity = Math.max(0, b.life / b.maxLife);
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('click', handleCanvasClick);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, []);

  return (
    <div
      ref={containerRef}
      className="fixed inset-0 z-0 touch-none select-none"
    />
  );
};
