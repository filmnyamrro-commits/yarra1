import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CharacterConfig } from '../types/game';
import { buildCharacterFigurine3D, disposeObject3D } from '../utils/threeCharacter';
import { createAfterDrawScheduler, detectSoftwareWebGL } from '../utils/threeSetup';
import { CartoonCharacter } from './CartoonCharacter';

interface CharacterPreview3DProps {
  config: CharacterConfig;
  accentColor: string;
  celebrate?: boolean;
  heightClass?: string;
}

export const CharacterPreview3D: React.FC<CharacterPreview3DProps> = ({
  config,
  accentColor,
  celebrate = false,
  heightClass = 'h-64',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const configRef = useRef(config);
  const accentRef = useRef(accentColor);
  const celebrateRef = useRef(celebrate);

  configRef.current = config;
  accentRef.current = accentColor;
  celebrateRef.current = celebrate;

  const rebuildSignalRef = useRef(true);
  useEffect(() => {
    rebuildSignalRef.current = true;
  }, [config, accentColor]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || 260;
    const h = container.clientHeight || 256;
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 30);
    camera.position.set(0, 1.35, 3.1);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableZoom = false;
    controls.enablePan = false;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.autoRotate = !isSoftwareGl;
    controls.autoRotateSpeed = 2.0;
    controls.minPolarAngle = Math.PI * 0.25;
    controls.maxPolarAngle = Math.PI * 0.55;
    controls.target.set(0, 0.72, 0);
    controls.update();

    const hemi = new THREE.HemisphereLight('#E0F2FE', '#CBD5E1', 0.9);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF7ED', 1.4);
    keyLight.position.set(3, 5, 4);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 512;
    keyLight.shadow.mapSize.height = 512;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#7DD3FC', 0.65);
    rimLight.position.set(-3, 3, -3);
    scene.add(rimLight);

    // Turntable stage disk
    const stageMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.96, 0.12, 32),
      new THREE.MeshStandardMaterial({
        color: '#E2E8F0',
        roughness: 0.45,
        metalness: 0.12,
      })
    );
    stageMesh.position.y = -0.06;
    stageMesh.receiveShadow = true;
    scene.add(stageMesh);

    const charHolder = new THREE.Group();
    scene.add(charHolder);

    let currentFig: THREE.Group | null = null;
    const syncFigurine = () => {
      if (!rebuildSignalRef.current) return;
      rebuildSignalRef.current = false;
      if (currentFig) {
        charHolder.remove(currentFig);
        disposeObject3D(currentFig);
      }
      currentFig = buildCharacterFigurine3D(configRef.current, accentRef.current, {
        includePedestal: true,
      });
      currentFig.scale.setScalar(1.05);
      charHolder.add(currentFig);
    };

    syncFigurine();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    const afterDraw = createAfterDrawScheduler(renderer);
    let rafId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const elapsed = clock.getElapsedTime();
      syncFigurine();

      if (currentFig) {
        currentFig.position.y = celebrateRef.current
          ? Math.abs(Math.sin(elapsed * 4.2)) * 0.16
          : Math.sin(elapsed * 2.2) * 0.03;
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw.schedule(tick);
      } else {
        rafId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw.schedule(tick);
    } else {
      rafId = requestAnimationFrame(tick);
    }

    const handleResize = () => {
      if (!container || disposed) return;
      const nw = container.clientWidth || 260;
      const nh = container.clientHeight || 256;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };

    const observer = new ResizeObserver(handleResize);
    observer.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      afterDraw.cancel();
      observer.disconnect();
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      disposeObject3D(scene);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className={`flex ${heightClass} w-full items-center justify-center rounded-2xl border border-slate-200 bg-sky-50 p-4`}>
        <CartoonCharacter config={config} variant="full" mood="celebrate" className="h-48 w-48" />
      </div>
    );
  }

  return (
    <div
      style={{
        background: 'radial-gradient(circle at 50% 42%, #FFFFFF 0%, #E0F2FE 68%, #CBD5E1 100%)',
      }}
      className={`relative ${heightClass} w-full overflow-hidden rounded-2xl border border-slate-200`}
    >
      <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />
      <span className="pointer-events-none absolute bottom-2 right-2.5 rounded-md bg-white/85 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
        Drag to spin 3D
      </span>
    </div>
  );
};
