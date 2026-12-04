import { useEffect, useRef, useState } from 'react';
import { Eye, Pause, Play, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CareeraColorId } from '../utils/dealership';
import {
  CAMERA_PRESET_ORDER,
  CameraPresetId,
  ORBIT_BOUNDS,
  dampScalar,
  getCameraPreset,
  getVehicle3DProfile,
} from '../three/showroomConfig';
import {
  BuiltShowroomStage,
  BuiltVehicleRig,
  buildVehicleModel,
  createShowroomStage,
  disposeObjectTree,
} from '../three/vehicleModels';

interface Showroom3DCanvasProps {
  vehicleId: string;
  careeraColor: CareeraColorId;
  vehicleLabel: string;
  paused?: boolean;
  onWebGLUnsupported?: () => void;
}

function detectSoftwareRenderer(): boolean {
  try {
    const testCanvas = document.createElement('canvas');
    const gl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererString = ext
      ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) ?? '')
      : '';
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|Software|Mesa OffScreen/i.test(rendererString);
  } catch {
    return true;
  }
}

export function Showroom3DCanvas({
  vehicleId,
  careeraColor,
  vehicleLabel,
  paused = false,
  onWebGLUnsupported,
}: Showroom3DCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activePreset, setActivePreset] = useState<CameraPresetId>('hero');
  const [autoSpin, setAutoSpin] = useState(true);
  const [webglError, setWebglError] = useState(false);

  // Mutable imperative handles shared safely between React state and render loop
  const turntableRef = useRef<THREE.Group | null>(null);
  const activeVehicleRigRef = useRef<BuiltVehicleRig | null>(null);
  const stageRef = useRef<BuiltShowroomStage | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sceneShadowsRef = useRef<boolean>(false);

  const autoSpinRef = useRef<boolean>(autoSpin);
  const pausedRef = useRef<boolean>(paused);
  const needsRenderRef = useRef<boolean>(true);
  const cameraTransitionRef = useRef<{
    active: boolean;
    position: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    position: new THREE.Vector3(...getCameraPreset('hero').position),
    target: new THREE.Vector3(...getCameraPreset('hero').target),
  });
  const entranceBounceRef = useRef<number>(1);
  const onUnsupportedRef = useRef(onWebGLUnsupported);
  onUnsupportedRef.current = onWebGLUnsupported;

  useEffect(() => {
    autoSpinRef.current = autoSpin;
  }, [autoSpin]);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  // Mount Three.js WebGL stage once inside dedicated container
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
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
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

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#090f1d');
    scene.fog = new THREE.Fog('#090f1d', 7.5, 16);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 45);
    const initialPreset = getCameraPreset('hero');
    camera.position.set(...initialPreset.position);
    cameraRef.current = camera;

    // PMREM IBL environment for glossy automotive metallic reflections
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    // Crisp 3-point automotive studio lighting
    const hemiLight = new THREE.HemisphereLight('#e2e8f0', '#0f172a', 0.65);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight('#fff7ed', 2.4);
    keyLight.position.set(4.5, 6.2, 4.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -3.2;
      keyLight.shadow.camera.right = 3.2;
      keyLight.shadow.camera.top = 3.2;
      keyLight.shadow.camera.bottom = -3.2;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#38bdf8', 1.15);
    rimLight.position.set(-4.2, 3.2, -3.8);
    scene.add(rimLight);

    const crimsonFill = new THREE.DirectionalLight('#ef4444', 0.45);
    crimsonFill.position.set(-3.5, 1.4, 3.2);
    scene.add(crimsonFill);

    // Turntable group holds floor stage + current 3D vehicle
    const turntableGroup = new THREE.Group();
    scene.add(turntableGroup);
    turntableRef.current = turntableGroup;

    const stage = createShowroomStage(
      renderer.capabilities.getMaxAnisotropy(),
      !isSoftwareGl,
    );
    turntableGroup.add(stage.stageGroup);
    stageRef.current = stage;

    // OrbitControls for interactive 360 drag & zoom
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = ORBIT_BOUNDS.minDistance;
    controls.maxDistance = ORBIT_BOUNDS.maxDistance;
    controls.minPolarAngle = ORBIT_BOUNDS.minPolarAngle;
    controls.maxPolarAngle = ORBIT_BOUNDS.maxPolarAngle;
    controls.target.set(...initialPreset.target);
    controls.update();
    controlsRef.current = controls;

    needsRenderRef.current = true;
    const cancelPresetGlide = () => {
      cameraTransitionRef.current.active = false;
      needsRenderRef.current = true;
    };
    const markControlsDirty = () => {
      needsRenderRef.current = true;
    };
    controls.addEventListener('start', cancelPresetGlide);
    controls.addEventListener('change', markControlsDirty);

    // ResizeObserver keeps aspect ratio exact on container/viewport changes
    const handleResize = () => {
      if (!mountRef.current || !rendererRef.current || !cameraRef.current) return;
      const w = Math.max(mountRef.current.clientWidth, 300);
      const h = Math.max(mountRef.current.clientHeight, 260);
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h, false);
      needsRenderRef.current = true;
    };
    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    // Frame pacing loop (uses adaptive setTimeout pacing on software GL to keep UI & compositor responsive)
    let disposed = false;
    let rafId = 0;
    let timerId: number | null = null;
    let lastTime = performance.now();

    const stepFrame = () => {
      if (disposed) return;

      const now = performance.now();
      const dt = Math.min(0.1, (now - lastTime) / 1000);
      lastTime = now;

      let renderMs = 0;

      if (!pausedRef.current) {
        let shouldDraw = needsRenderRef.current;

        if (autoSpinRef.current && turntableRef.current) {
          turntableRef.current.rotation.y += dt * 0.36;
          shouldDraw = true;
        }

        // Subtle vertical settle spring when switching vehicles
        if (activeVehicleRigRef.current && entranceBounceRef.current > 0.001) {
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

        // Smooth damped camera preset transitions
        if (cameraTransitionRef.current.active) {
          const targetPos = cameraTransitionRef.current.position;
          const targetLook = cameraTransitionRef.current.target;
          camera.position.x = dampScalar(camera.position.x, targetPos.x, 7.5, dt);
          camera.position.y = dampScalar(camera.position.y, targetPos.y, 7.5, dt);
          camera.position.z = dampScalar(camera.position.z, targetPos.z, 7.5, dt);
          controls.target.x = dampScalar(controls.target.x, targetLook.x, 7.5, dt);
          controls.target.y = dampScalar(controls.target.y, targetLook.y, 7.5, dt);
          controls.target.z = dampScalar(controls.target.z, targetLook.z, 7.5, dt);
          shouldDraw = true;

          if (camera.position.distanceToSquared(targetPos) < 0.0008) {
            camera.position.copy(targetPos);
            controls.target.copy(targetLook);
            cameraTransitionRef.current.active = false;
          }
        }

        const controlsChanged = controls.update();
        if (shouldDraw || controlsChanged) {
          const tDraw = performance.now();
          renderer.render(scene, camera);
          renderMs = performance.now() - tDraw;
          needsRenderRef.current = false;
        }
      }

      if (isSoftwareGl) {
        const delay = pausedRef.current
          ? 200
          : Math.max(95, Math.min(260, Math.round(renderMs * 2.5)));
        timerId = window.setTimeout(stepFrame, delay);
      } else {
        rafId = requestAnimationFrame(stepFrame);
      }
    };

    stepFrame();

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      if (timerId !== null) clearTimeout(timerId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', cancelPresetGlide);
      controls.removeEventListener('change', markControlsDirty);
      controls.dispose();
      if (activeVehicleRigRef.current) {
        disposeObjectTree(activeVehicleRigRef.current.group);
        activeVehicleRigRef.current = null;
      }
      if (stageRef.current) {
        disposeObjectTree(stageRef.current.stageGroup);
        stageRef.current.textures.forEach((t) => t.dispose());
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

  // Swap procedural 3D vehicle model & turntable ring accent when selection changes
  useEffect(() => {
    const turntable = turntableRef.current;
    if (!turntable) return;

    if (activeVehicleRigRef.current) {
      turntable.remove(activeVehicleRigRef.current.group);
      disposeObjectTree(activeVehicleRigRef.current.group);
      activeVehicleRigRef.current = null;
    }

    const profile = getVehicle3DProfile(vehicleId, careeraColor);
    const builtRig = buildVehicleModel(profile, sceneShadowsRef.current);
    builtRig.group.userData.baseY = builtRig.group.position.y;
    entranceBounceRef.current = 1;
    turntable.add(builtRig.group);
    activeVehicleRigRef.current = builtRig;

    if (stageRef.current) {
      stageRef.current.ringMaterial.color.set(profile.ringGlowHex);
      stageRef.current.ringMaterial.emissive.set(profile.ringGlowHex);
    }
    needsRenderRef.current = true;
  }, [vehicleId, careeraColor]);

  const handleSelectPreset = (presetId: CameraPresetId) => {
    setActivePreset(presetId);
    const preset = getCameraPreset(presetId);
    cameraTransitionRef.current.position.set(...preset.position);
    cameraTransitionRef.current.target.set(...preset.target);
    cameraTransitionRef.current.active = true;
    needsRenderRef.current = true;
  };

  const handleResetView = () => {
    if (turntableRef.current) {
      turntableRef.current.rotation.y = 0;
    }
    handleSelectPreset('hero');
    setAutoSpin(true);
  };

  if (webglError) {
    return (
      <div className="flex h-full min-h-[280px] flex-col items-center justify-center rounded-xl bg-slate-900 p-6 text-center text-slate-300">
        <p className="text-sm font-semibold text-white">
          Interactive 3D Showroom Preview Unavailable
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Switch to Studio Photo mode above to inspect {vehicleLabel}.
        </p>
      </div>
    );
  }

  return (
    <div className="relative h-full w-full overflow-hidden rounded-xl bg-[#090f1d] select-none">
      {/* Empty container exclusively managed by Three.js WebGLRenderer */}
      <div
        ref={mountRef}
        data-testid="three-showroom-canvas-mount"
        className="h-full w-full cursor-grab active:cursor-grabbing"
      />

      {/* Minimal Corner Instruction Label */}
      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-1.5 rounded-md bg-slate-950/85 px-2.5 py-1 text-[11px] font-medium text-slate-200 ring-1 ring-white/10">
        <Eye className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
        <span>Drag 360° · Scroll Zoom</span>
      </div>

      {/* Bottom Camera & Turntable Dock (No backdrop-blur over WebGL) */}
      <div className="absolute right-3 bottom-3 left-3 flex flex-wrap items-center justify-between gap-2">
        <div
          role="group"
          aria-label="3D camera viewpoints"
          className="inline-flex items-center gap-1 rounded-lg bg-slate-950/90 p-1 ring-1 ring-white/15"
        >
          {CAMERA_PRESET_ORDER.map((presetId) => {
            const preset = getCameraPreset(presetId);
            const isActive = activePreset === presetId;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => handleSelectPreset(preset.id)}
                className={`rounded-md px-2 py-1 text-[11px] font-semibold focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F59E0B] ${
                  isActive
                    ? 'bg-[#D32F2F] text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="inline-flex items-center gap-1 rounded-lg bg-slate-950/90 p-1 ring-1 ring-white/15">
          <button
            type="button"
            aria-pressed={autoSpin}
            aria-label={autoSpin ? 'Pause 3D turntable rotation' : 'Resume 3D turntable rotation'}
            onClick={() => setAutoSpin((prev) => !prev)}
            className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-semibold text-slate-200 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F59E0B]"
          >
            {autoSpin ? (
              <Pause className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
            ) : (
              <Play className="h-3 w-3 text-[#F59E0B]" aria-hidden="true" />
            )}
            <span>{autoSpin ? 'Spinning' : 'Paused'}</span>
          </button>

          <button
            type="button"
            aria-label="Reset 3D camera angle"
            onClick={handleResetView}
            className="inline-flex items-center rounded-md p-1 text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#F59E0B]"
            title="Reset 3D View"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
