import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CareeraColorId } from '../utils/dealership';
import {
  CameraPresetId,
  ORBIT_BOUNDS,
  dampScalar,
  getCameraPreset,
  getVehicle3DProfile,
} from '../three/showroomConfig';
import {
  BuiltShowroomStage,
  BuiltVehicleRig,
  applyExplodedOffset,
  buildVehicleModel,
  createShowroomStage,
  disposeObjectTree,
} from '../three/vehicleModels';

export interface Showroom3DHandle {
  setPreset: (presetId: CameraPresetId) => void;
  resetView: () => void;
}

interface Showroom3DCanvasProps {
  vehicleId: string;
  careeraColor: CareeraColorId;
  vehicleLabel: string;
  exploded?: boolean;
  explodeFactor?: number;
  assemblyGlowHex?: string;
  assemblyGlowIntensity?: number;
  autoSpin?: boolean;
  headlightsOn?: boolean;
  spinWheels?: boolean;
  wideHeroOffset?: boolean;
  paused?: boolean;
  onWebGLUnsupported?: () => void;
}

function createHeadlightFloorPoolTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.25,
      6,
      size * 0.5,
      size * 0.52,
      size * 0.48,
    );
    grad.addColorStop(0, 'rgba(224, 242, 254, 0.75)');
    grad.addColorStop(0.45, 'rgba(186, 230, 253, 0.28)');
    grad.addColorStop(1, 'rgba(186, 230, 253, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function detectSoftwareRenderer(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererString = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '')
      : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(
      rendererString,
    );
  } catch {
    return true;
  }
}

export const Showroom3DCanvas = forwardRef<Showroom3DHandle, Showroom3DCanvasProps>(
  function Showroom3DCanvas(
    {
      vehicleId,
      careeraColor,
      vehicleLabel,
      exploded = false,
      explodeFactor,
      assemblyGlowHex,
      assemblyGlowIntensity,
      autoSpin = true,
      headlightsOn = true,
      spinWheels = false,
      wideHeroOffset = false,
      paused = false,
      onWebGLUnsupported,
    },
    ref,
  ) {
    const mountRef = useRef<HTMLDivElement | null>(null);
    const [webglError, setWebglError] = useState(false);

    const resolvedExplodeTarget =
      typeof explodeFactor === 'number'
        ? Math.min(1, Math.max(0, explodeFactor))
        : exploded
          ? 1
          : 0;

    const turntableRef = useRef<THREE.Group | null>(null);
    const activeVehicleRigRef = useRef<BuiltVehicleRig | null>(null);
    const stageRef = useRef<BuiltShowroomStage | null>(null);
    const headlightBeamRef = useRef<THREE.PointLight | null>(null);
    const beamConeMatRef = useRef<THREE.MeshBasicMaterial | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const controlsRef = useRef<OrbitControls | null>(null);
    const sceneShadowsRef = useRef<boolean>(false);

    const autoSpinRef = useRef<boolean>(autoSpin);
    const headlightsOnRef = useRef<boolean>(headlightsOn);
    const spinWheelsRef = useRef<boolean>(spinWheels);
    const wheelSpinAngleRef = useRef<number>(0);
    const explodedTargetRef = useRef<number>(resolvedExplodeTarget);
    const explodedCurrentRef = useRef<number>(resolvedExplodeTarget);
    const glowHexRef = useRef<string | undefined>(assemblyGlowHex);
    const glowIntensityRef = useRef<number | undefined>(assemblyGlowIntensity);
    const wideOffsetRef = useRef<boolean>(wideHeroOffset);
    const pausedRef = useRef<boolean>(paused);
    const vehicleIdRef = useRef<string>(vehicleId);
    const careeraColorRef = useRef<CareeraColorId>(careeraColor);
    const builtKeyRef = useRef<string>('');
    const needsRenderRef = useRef<boolean>(true);
    const entranceBounceRef = useRef<number>(1);
    const cameraTransitionRef = useRef<{
      active: boolean;
      position: THREE.Vector3;
      target: THREE.Vector3;
    }>({
      active: false,
      position: new THREE.Vector3(
        ...getCameraPreset('hero', wideHeroOffset).position,
      ),
      target: new THREE.Vector3(
        ...getCameraPreset('hero', wideHeroOffset).target,
      ),
    });

    const onUnsupportedRef = useRef(onWebGLUnsupported);
    onUnsupportedRef.current = onWebGLUnsupported;

    useEffect(() => {
      autoSpinRef.current = autoSpin;
      needsRenderRef.current = true;
    }, [autoSpin]);

    useEffect(() => {
      headlightsOnRef.current = headlightsOn;
      if (activeVehicleRigRef.current) {
        activeVehicleRigRef.current.headlightMaterials.forEach((m) => {
          m.emissiveIntensity = headlightsOn ? 1.65 : 0.12;
        });
        activeVehicleRigRef.current.taillightMaterials.forEach((m) => {
          m.emissiveIntensity = headlightsOn ? 1.5 : 0.22;
        });
      }
      if (headlightBeamRef.current) {
        headlightBeamRef.current.intensity = headlightsOn ? 1.45 : 0;
      }
      if (beamConeMatRef.current) {
        beamConeMatRef.current.opacity = headlightsOn ? 0.24 : 0;
      }
      needsRenderRef.current = true;
    }, [headlightsOn]);

    useEffect(() => {
      spinWheelsRef.current = spinWheels;
      if (!spinWheels && activeVehicleRigRef.current) {
        wheelSpinAngleRef.current = 0;
        applyExplodedOffset(
          activeVehicleRigRef.current.explodables,
          explodedCurrentRef.current,
        );
      }
      needsRenderRef.current = true;
    }, [spinWheels]);

    useEffect(() => {
      explodedTargetRef.current = resolvedExplodeTarget;
      needsRenderRef.current = true;
    }, [resolvedExplodeTarget]);

    useEffect(() => {
      glowHexRef.current = assemblyGlowHex;
      glowIntensityRef.current = assemblyGlowIntensity;
      if (stageRef.current) {
        const profile = getVehicle3DProfile(
          vehicleIdRef.current,
          careeraColorRef.current,
        );
        const nextHex = assemblyGlowHex ?? profile.ringGlowHex;
        const nextIntensity = assemblyGlowIntensity ?? 1.25;
        stageRef.current.ringMaterial.color.set(nextHex);
        stageRef.current.ringMaterial.emissive.set(nextHex);
        stageRef.current.ringMaterial.emissiveIntensity = nextIntensity;
        stageRef.current.gantryRingMaterial.emissive.set(nextHex);
        stageRef.current.gantryRingMaterial.emissiveIntensity =
          0.55 + nextIntensity * 0.4;
        needsRenderRef.current = true;
      }
    }, [assemblyGlowHex, assemblyGlowIntensity]);

    useEffect(() => {
      pausedRef.current = paused;
      if (!paused) {
        needsRenderRef.current = true;
      }
    }, [paused]);

    useEffect(() => {
      wideOffsetRef.current = wideHeroOffset;
    }, [wideHeroOffset]);

    vehicleIdRef.current = vehicleId;
    careeraColorRef.current = careeraColor;

    useImperativeHandle(
      ref,
      () => ({
        setPreset(presetId: CameraPresetId) {
          const isWide =
            wideOffsetRef.current &&
            typeof window !== 'undefined' &&
            window.innerWidth >= 1024;
          const preset = getCameraPreset(presetId, isWide);
          cameraTransitionRef.current.position.set(...preset.position);
          cameraTransitionRef.current.target.set(...preset.target);
          cameraTransitionRef.current.active = true;
          needsRenderRef.current = true;
        },
        resetView() {
          if (turntableRef.current) {
            turntableRef.current.rotation.y = 0;
          }
          const isWide =
            wideOffsetRef.current &&
            typeof window !== 'undefined' &&
            window.innerWidth >= 1024;
          const preset = getCameraPreset('hero', isWide);
          cameraTransitionRef.current.position.set(...preset.position);
          cameraTransitionRef.current.target.set(...preset.target);
          cameraTransitionRef.current.active = true;
          needsRenderRef.current = true;
        },
      }),
      [],
    );

    // Initialize WebGLRenderer & Three.js Scene once
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;

      const isSoftwareGl = detectSoftwareRenderer();
      sceneShadowsRef.current = !isSoftwareGl;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: !isSoftwareGl,
          powerPreference: 'high-performance',
          alpha: false,
        });
      } catch {
        setWebglError(true);
        onUnsupportedRef.current?.();
        return;
      }

      const width = Math.max(container.clientWidth, 300);
      const height = Math.max(container.clientHeight, 260);
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
      );
      renderer.setSize(width, height, false);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.15;
      renderer.shadowMap.enabled = !isSoftwareGl;
      if (!isSoftwareGl) {
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      }
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      renderer.domElement.setAttribute(
        'aria-label',
        'Interactive 3D vehicle showroom canvas',
      );
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const handleContextLost = (e: Event) => {
        e.preventDefault();
      };
      const handleContextRestored = () => {
        needsRenderRef.current = true;
      };
      renderer.domElement.addEventListener('webglcontextlost', handleContextLost);
      renderer.domElement.addEventListener(
        'webglcontextrestored',
        handleContextRestored,
      );

      const scene = new THREE.Scene();
      scene.background = new THREE.Color('#ffffff');
      scene.fog = new THREE.Fog('#ffffff', 9, 22);

      const initialWide =
        wideOffsetRef.current && window.innerWidth >= 1024;
      const initialPreset = getCameraPreset('hero', initialWide);
      const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
      camera.position.set(...initialPreset.position);
      cameraRef.current = camera;

      const pmrem = new THREE.PMREMGenerator(renderer);
      const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
      scene.environment = envTarget.texture;
      pmrem.dispose();

      // Clean white studio 3-point warm/cool lighting
      const hemiLight = new THREE.HemisphereLight('#ffffff', '#cbd5e1', 1.05);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight('#fff7ed', 2.2);
      keyLight.position.set(4.5, 6.4, 4.8);
      if (!isSoftwareGl) {
        keyLight.castShadow = true;
        keyLight.shadow.mapSize.set(1024, 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 16;
        keyLight.shadow.camera.left = -3.4;
        keyLight.shadow.camera.right = 3.4;
        keyLight.shadow.camera.top = 3.4;
        keyLight.shadow.camera.bottom = -3.4;
        keyLight.shadow.bias = -0.0005;
      }
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight('#38bdf8', 0.95);
      rimLight.position.set(-4.4, 3.4, -4.0);
      scene.add(rimLight);

      const crimsonFill = new THREE.DirectionalLight('#ef4444', 0.4);
      crimsonFill.position.set(-3.2, 1.5, 3.6);
      scene.add(crimsonFill);

      const turntableGroup = new THREE.Group();
      scene.add(turntableGroup);
      turntableRef.current = turntableGroup;

      // Forward headlight floor & fairing illumination attached to turntable
      const headlightBeam = new THREE.PointLight(
        '#fef9c3',
        headlightsOnRef.current ? 1.45 : 0,
        3.6,
        1.8,
      );
      headlightBeam.position.set(0, 0.56, 1.92);
      turntableGroup.add(headlightBeam);
      headlightBeamRef.current = headlightBeam;

      const beamPoolTex = createHeadlightFloorPoolTexture();
      const beamConeGeo = new THREE.PlaneGeometry(1.7, 2.25);
      const beamConeMat = new THREE.MeshBasicMaterial({
        map: beamPoolTex,
        transparent: true,
        opacity: headlightsOnRef.current ? 0.24 : 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const beamPool = new THREE.Mesh(beamConeGeo, beamConeMat);
      beamPool.rotation.x = -Math.PI / 2;
      beamPool.position.set(0, 0.015, 1.78);
      turntableGroup.add(beamPool);
      beamConeMatRef.current = beamConeMat;

      const stage = createShowroomStage(
        renderer.capabilities.getMaxAnisotropy(),
        !isSoftwareGl,
      );
      // Keep outer architecture stationary while pedestal & vehicle spin smoothly
      scene.add(stage.stageGroup);
      stageRef.current = stage;

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.enablePan = false;
      controls.minDistance = ORBIT_BOUNDS.minDistance;
      controls.maxDistance = ORBIT_BOUNDS.maxDistance;
      controls.minPolarAngle = ORBIT_BOUNDS.minPolarAngle;
      controls.maxPolarAngle = ORBIT_BOUNDS.maxPolarAngle;
      controls.target.set(...initialPreset.target);
      controls.update();
      controlsRef.current = controls;

      const cancelPresetGlide = () => {
        cameraTransitionRef.current.active = false;
        needsRenderRef.current = true;
      };
      const markDirty = () => {
        needsRenderRef.current = true;
      };
      controls.addEventListener('start', cancelPresetGlide);
      controls.addEventListener('change', markDirty);

      const handleResize = () => {
        if (!mountRef.current || !rendererRef.current || !cameraRef.current)
          return;
        const w = Math.max(mountRef.current.clientWidth, 300);
        const h = Math.max(mountRef.current.clientHeight, 260);
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(w, h, false);
        needsRenderRef.current = true;
      };
      const resizeObserver = new ResizeObserver(handleResize);
      resizeObserver.observe(container);

      const initialProfile = getVehicle3DProfile(
        vehicleIdRef.current,
        careeraColorRef.current,
      );
      const initialRig = buildVehicleModel(initialProfile, !isSoftwareGl);
      initialRig.group.userData.baseY = initialRig.group.position.y;
      initialRig.headlightMaterials.forEach((m) => {
        m.emissiveIntensity = headlightsOnRef.current ? 1.65 : 0.12;
      });
      initialRig.taillightMaterials.forEach((m) => {
        m.emissiveIntensity = headlightsOnRef.current ? 1.5 : 0.22;
      });
      applyExplodedOffset(initialRig.explodables, explodedCurrentRef.current);
      entranceBounceRef.current = 0;
      turntableGroup.add(initialRig.group);
      activeVehicleRigRef.current = initialRig;
      const initialRingHex = glowHexRef.current ?? initialProfile.ringGlowHex;
      const initialGlowInt = glowIntensityRef.current ?? 1.25;
      stage.ringMaterial.color.set(initialRingHex);
      stage.ringMaterial.emissive.set(initialRingHex);
      stage.ringMaterial.emissiveIntensity = initialGlowInt;
      stage.gantryRingMaterial.emissive.set(initialRingHex);
      stage.gantryRingMaterial.emissiveIntensity = 0.55 + initialGlowInt * 0.4;
      builtKeyRef.current = `${vehicleIdRef.current}:${careeraColorRef.current}`;

      if (!isSoftwareGl) {
        renderer.compile(scene, camera);
      }

      // Mandatory afterDraw fenceSync pacing for software WebGL (threejs/SKILL.md)
      let disposed = false;
      let frameId = 0;
      let lastTime = performance.now();

      const afterDraw = (cb: () => void) => {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (!gl || typeof gl.fenceSync !== 'function') {
          frameId = window.setTimeout(cb, 95);
          return;
        }
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 85);
          }
        };
        frameId = window.setTimeout(poll, 5);
      };

      const tick = () => {
        if (disposed) return;

        const now = performance.now();
        const dt = Math.min(0.1, (now - lastTime) / 1000);
        lastTime = now;

        let drew = false;

        if (!pausedRef.current) {
          let shouldDraw = needsRenderRef.current;

          if (autoSpinRef.current && turntableRef.current) {
            turntableRef.current.rotation.y += dt * 0.34;
            shouldDraw = true;
          }

          if (stageRef.current) {
            stageRef.current.dustPoints.rotation.y -= dt * 0.04;
          }

          // Smooth exploded-view interpolation
          if (
            activeVehicleRigRef.current &&
            Math.abs(explodedCurrentRef.current - explodedTargetRef.current) >
              0.004
          ) {
            explodedCurrentRef.current = dampScalar(
              explodedCurrentRef.current,
              explodedTargetRef.current,
              10.5,
              dt,
            );
            if (
              Math.abs(explodedCurrentRef.current - explodedTargetRef.current) <=
              0.008
            ) {
              explodedCurrentRef.current = explodedTargetRef.current;
            }
            applyExplodedOffset(
              activeVehicleRigRef.current.explodables,
              explodedCurrentRef.current,
            );
            shouldDraw = true;
          }

          // Continuous rolling wheel spin animation when enabled
          if (spinWheelsRef.current && activeVehicleRigRef.current) {
            wheelSpinAngleRef.current =
              (wheelSpinAngleRef.current + dt * 5.2) % (Math.PI * 2);
            const expl = activeVehicleRigRef.current.explodables;
            for (const wheel of activeVehicleRigRef.current.wheels) {
              const entry = expl.find((item) => item.object === wheel);
              const baseRotX = entry
                ? entry.baseRot.x +
                  entry.rotOffset.x * explodedCurrentRef.current
                : 0;
              wheel.rotation.x = baseRotX + wheelSpinAngleRef.current;
            }
            shouldDraw = true;
          }

          // Subtle vertical settle on vehicle switch
          if (activeVehicleRigRef.current && entranceBounceRef.current > 0.002) {
            entranceBounceRef.current = dampScalar(
              entranceBounceRef.current,
              0,
              11,
              dt,
            );
            const rig = activeVehicleRigRef.current.group;
            const baseLift = rig.userData.baseY ?? 0;
            rig.position.y = baseLift + entranceBounceRef.current * 0.14;
            shouldDraw = true;
          }

          // Smooth camera preset transitions
          if (cameraTransitionRef.current.active) {
            const targetPos = cameraTransitionRef.current.position;
            const targetLook = cameraTransitionRef.current.target;
            camera.position.x = dampScalar(
              camera.position.x,
              targetPos.x,
              7.5,
              dt,
            );
            camera.position.y = dampScalar(
              camera.position.y,
              targetPos.y,
              7.5,
              dt,
            );
            camera.position.z = dampScalar(
              camera.position.z,
              targetPos.z,
              7.5,
              dt,
            );
            controls.target.x = dampScalar(
              controls.target.x,
              targetLook.x,
              7.5,
              dt,
            );
            controls.target.y = dampScalar(
              controls.target.y,
              targetLook.y,
              7.5,
              dt,
            );
            controls.target.z = dampScalar(
              controls.target.z,
              targetLook.z,
              7.5,
              dt,
            );
            shouldDraw = true;

            if (camera.position.distanceToSquared(targetPos) < 0.0008) {
              camera.position.copy(targetPos);
              controls.target.copy(targetLook);
              cameraTransitionRef.current.active = false;
            }
          }

          const controlsChanged = controls.update();
          if (shouldDraw || controlsChanged) {
            renderer.render(scene, camera);
            needsRenderRef.current = false;
            drew = true;
          }
        }

        if (isSoftwareGl) {
          if (drew) {
            afterDraw(tick);
          } else {
            frameId = window.setTimeout(tick, 140);
          }
        } else {
          frameId = requestAnimationFrame(tick);
        }
      };

      tick();

      return () => {
        disposed = true;
        cancelAnimationFrame(frameId);
        clearTimeout(frameId);
        resizeObserver.disconnect();
        controls.removeEventListener('start', cancelPresetGlide);
        controls.removeEventListener('change', markDirty);
        controls.dispose();
        renderer.domElement.removeEventListener(
          'webglcontextlost',
          handleContextLost,
        );
        renderer.domElement.removeEventListener(
          'webglcontextrestored',
          handleContextRestored,
        );
        if (activeVehicleRigRef.current) {
          disposeObjectTree(
            activeVehicleRigRef.current.group,
            activeVehicleRigRef.current.textures,
          );
          activeVehicleRigRef.current = null;
        }
        if (beamConeMatRef.current) {
          beamConeGeo.dispose();
          beamPoolTex.dispose();
          beamConeMatRef.current.dispose();
          beamConeMatRef.current = null;
        }
        headlightBeamRef.current = null;
        if (stageRef.current) {
          disposeObjectTree(
            stageRef.current.stageGroup,
            stageRef.current.textures,
          );
          stageRef.current = null;
        }
        envTarget.dispose();
        renderer.dispose();
        rendererRef.current = null;
        turntableRef.current = null;
        cameraRef.current = null;
        controlsRef.current = null;
      };
    }, []);

    // Swap procedural 3D vehicle model when selection or Careera color changes
    useEffect(() => {
      const nextKey = `${vehicleId}:${careeraColor}`;
      if (builtKeyRef.current === nextKey) return;
      const turntable = turntableRef.current;
      if (!turntable) return;

      if (activeVehicleRigRef.current) {
        turntable.remove(activeVehicleRigRef.current.group);
        disposeObjectTree(
          activeVehicleRigRef.current.group,
          activeVehicleRigRef.current.textures,
        );
        activeVehicleRigRef.current = null;
      }

      const profile = getVehicle3DProfile(vehicleId, careeraColor);
      const builtRig = buildVehicleModel(profile, sceneShadowsRef.current);
      builtRig.group.userData.baseY = builtRig.group.position.y;
      builtRig.headlightMaterials.forEach((m) => {
        m.emissiveIntensity = headlightsOnRef.current ? 1.65 : 0.12;
      });
      builtRig.taillightMaterials.forEach((m) => {
        m.emissiveIntensity = headlightsOnRef.current ? 1.5 : 0.22;
      });
      applyExplodedOffset(builtRig.explodables, explodedCurrentRef.current);
      entranceBounceRef.current = 1;
      turntable.add(builtRig.group);
      activeVehicleRigRef.current = builtRig;
      builtKeyRef.current = nextKey;

      if (stageRef.current) {
        const ringHex = glowHexRef.current ?? profile.ringGlowHex;
        stageRef.current.ringMaterial.color.set(ringHex);
        stageRef.current.ringMaterial.emissive.set(ringHex);
        stageRef.current.gantryRingMaterial.emissive.set(ringHex);
      }
      needsRenderRef.current = true;
    }, [vehicleId, careeraColor]);

    if (webglError) {
      return (
        <div className="flex h-full min-h-[280px] flex-col items-center justify-center bg-white p-6 text-center text-slate-600">
          <p className="text-sm font-semibold text-[#0F172A]">
            3D Viewport Unavailable on This Device
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Use Studio Photo mode to inspect {vehicleLabel}.
          </p>
        </div>
      );
    }

    return (
      <div
        ref={mountRef}
        data-testid="three-showroom-canvas-mount"
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />
    );
  },
);
