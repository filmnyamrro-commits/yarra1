import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Box, Eye, Layers, RotateCcw } from 'lucide-react';
import { BOARD_CONNECTIONS, getSquareCoordinates } from '../data/boardConfig';
import { Player } from '../types/game';
import { buildCharacterFigurine3D, disposeObject3D } from '../utils/threeCharacter';
import { createAfterDrawScheduler, detectSoftwareWebGL } from '../utils/threeSetup';
import { GameBoard } from './GameBoard';

interface GameBoard3DProps {
  players: Player[];
  activePlayerId: number;
  boardEvent: {
    text: string;
    type: 'ladder' | 'snake' | 'exact' | 'info';
  } | null;
}

type CameraPreset = 'isometric' | 'low' | 'top';

const TILE_COLORS = [
  '#FFFBEB',
  '#EFF6FF',
  '#ECFDF5',
  '#FEF2F2',
  '#F5F3FF',
];

const TILE_STEP = 1.15;
const TILE_TOP_Y = 0.2;

function squareToWorld(square: number): { x: number; z: number } {
  const c = getSquareCoordinates(square);
  return {
    x: (c.col - 4.5) * TILE_STEP,
    z: (c.row - 4.5) * TILE_STEP,
  };
}

function createTileTexture(
  squareNum: number,
  bgHex: string,
  connLabel?: { type: 'ladder' | 'snake'; to: number }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, 160, 160);

  // Subtle inner frame
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.12)';
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 152, 152);

  // Square number
  ctx.fillStyle =
    squareNum === 100 ? '#92400E' : squareNum === 1 ? '#075985' : '#1E293B';
  ctx.font = 'bold 46px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(squareNum), 14, 12);

  if (connLabel) {
    ctx.fillStyle = connLabel.type === 'ladder' ? '#047857' : '#BE123C';
    ctx.font = 'bold 26px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      connLabel.type === 'ladder' ? `↑${connLabel.to}` : `↓${connLabel.to}`,
      146,
      16
    );
  }

  if (squareNum === 1) {
    ctx.fillStyle = '#0284C7';
    ctx.font = 'bold 28px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('START', 80, 144);
  } else if (squareNum === 100) {
    ctx.fillStyle = '#D97706';
    ctx.font = 'bold 28px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('★ WIN', 80, 144);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSnakeCurve(fromSq: number, toSq: number, index: number): THREE.CatmullRomCurve3 {
  const start = squareToWorld(fromSq);
  const end = squareToWorld(toSq);
  const dx = end.x - start.x;
  const dz = end.z - start.z;
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len;
  const nz = dx / len;
  const wave = index % 2 === 0 ? 0.65 : -0.65;

  const p0 = new THREE.Vector3(start.x, 0.34, start.z);
  const p1 = new THREE.Vector3(
    start.x + dx * 0.25 + nx * wave,
    0.55,
    start.z + dz * 0.25 + nz * wave
  );
  const p2 = new THREE.Vector3(
    start.x + dx * 0.55 - nx * wave * 0.9,
    0.42,
    start.z + dz * 0.55 - nz * wave * 0.9
  );
  const p3 = new THREE.Vector3(
    start.x + dx * 0.8 + nx * wave * 0.45,
    0.34,
    start.z + dz * 0.8 + nz * wave * 0.45
  );
  const p4 = new THREE.Vector3(end.x, 0.24, end.z);

  return new THREE.CatmullRomCurve3([p0, p1, p2, p3, p4]);
}

const CAMERA_PRESETS: Record<CameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  isometric: { pos: [0, 11.8, 10.8], target: [0, 0.2, 0.2] },
  low: { pos: [-7.2, 6.2, 11.4], target: [0, 0.4, 0] },
  top: { pos: [0, 15.8, 2.2], target: [0, 0, 0] },
};

// Reusable math scratch objects (zero per-frame GC)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

export const GameBoard3D: React.FC<GameBoard3DProps> = ({
  players,
  activePlayerId,
  boardEvent,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [webglError, setWebglError] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');

  const playersRef = useRef<Player[]>(players);
  const activePlayerIdRef = useRef<number>(activePlayerId);
  const presetTriggerRef = useRef<{ active: boolean; preset: CameraPreset }>({
    active: false,
    preset: 'isometric',
  });

  // Token runtime animation state
  const tokenMapRef = useRef<
    Map<
      number,
      {
        group: THREE.Group;
        currentPos: THREE.Vector3;
        fromPos: THREE.Vector3;
        toPos: THREE.Vector3;
        moveProgress: number;
        lastSquare: number;
        signature: string;
      }
    >
  >(new Map());

  playersRef.current = players;
  activePlayerIdRef.current = activePlayerId;

  const selectPreset = (preset: CameraPreset) => {
    setCameraPreset(preset);
    presetTriggerRef.current = { active: true, preset };
  };

  useEffect(() => {
    if (viewMode !== '3d') return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const width = container.clientWidth || 640;
    const height = container.clientHeight || 560;
    renderer.setSize(width, height);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    renderer.domElement.addEventListener('webglcontextlost', handleContextLost);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#EAF1FB');
    scene.fog = new THREE.Fog('#EAF1FB', 20, 42);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 80);
    camera.position.set(...CAMERA_PRESETS.isometric.pos);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.minDistance = 6.5;
    controls.maxDistance = 24;
    controls.maxPolarAngle = Math.PI * 0.46;
    controls.minPolarAngle = 0.12;
    controls.target.set(...CAMERA_PRESETS.isometric.target);
    controls.update();

    const onControlsStart = () => {
      presetTriggerRef.current.active = false;
    };
    controls.addEventListener('start', onControlsStart);

    // 3-Point Studio Lighting Rig
    const hemi = new THREE.HemisphereLight('#E0F2FE', '#CBD5E1', 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight('#FFF7ED', 1.45);
    keyLight.position.set(8, 14, 9);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 2;
    keyLight.shadow.camera.far = 35;
    keyLight.shadow.camera.left = -8;
    keyLight.shadow.camera.right = 8;
    keyLight.shadow.camera.top = 8;
    keyLight.shadow.camera.bottom = -8;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight('#BAE6FD', 0.55);
    rimLight.position.set(-9, 8, -9);
    scene.add(rimLight);

    // Studio Desk Surface beneath board
    const tableGroup = new THREE.Group();
    const tableMat = new THREE.MeshStandardMaterial({
      color: '#DCE6F5',
      roughness: 0.88,
      metalness: 0.04,
    });
    const tableMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 0.4, 48),
      tableMat
    );
    tableMesh.position.y = -0.45;
    tableMesh.receiveShadow = true;
    tableGroup.add(tableMesh);

    // Board Wooden Base & Beveled Frame
    const woodMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.42,
      metalness: 0.14,
    });
    const innerBoardMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.65,
      metalness: 0.05,
    });
    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(12.6, 0.36, 12.6),
      woodMat
    );
    basePlinth.position.y = -0.06;
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    tableGroup.add(basePlinth);

    const innerDeck = new THREE.Mesh(
      new THREE.BoxGeometry(11.8, 0.12, 11.8),
      innerBoardMat
    );
    innerDeck.position.y = 0.08;
    innerDeck.receiveShadow = true;
    tableGroup.add(innerDeck);
    scene.add(tableGroup);

    // 100 Raised 3D Tiles
    const tilesGroup = new THREE.Group();
    const connStartMap = new Map(BOARD_CONNECTIONS.map((c) => [c.from, c]));
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const sideMat = new THREE.MeshStandardMaterial({
      color: '#E2E8F0',
      roughness: 0.5,
      metalness: 0.04,
    });

    for (let sq = 1; sq <= 100; sq++) {
      const coord = getSquareCoordinates(sq);
      const { x, z } = squareToWorld(sq);
      const bg =
        sq === 100
          ? '#FEF3C7'
          : sq === 1
          ? '#DBEAFE'
          : TILE_COLORS[(coord.row * 3 + coord.col) % TILE_COLORS.length];

      const conn = connStartMap.get(sq);
      const tex = createTileTexture(
        sq,
        bg,
        conn ? { type: conn.type, to: conn.to } : undefined
      );
      tex.anisotropy = maxAniso;

      const topMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.52,
        metalness: 0.03,
      });

      const tileHeight = (coord.row + coord.col) % 2 === 0 ? 0.12 : 0.14;
      const tileGeo = new THREE.BoxGeometry(1.07, tileHeight, 1.07);
      const tileMesh = new THREE.Mesh(tileGeo, [
        sideMat,
        sideMat,
        topMat,
        sideMat,
        sideMat,
        sideMat,
      ]);
      tileMesh.position.set(x, 0.14 + tileHeight / 2 - 0.06, z);
      tileMesh.receiveShadow = true;
      tileMesh.castShadow = true;
      tilesGroup.add(tileMesh);
    }
    scene.add(tilesGroup);

    // 3D Ladders
    const laddersGroup = new THREE.Group();
    BOARD_CONNECTIONS.filter((c) => c.type === 'ladder').forEach((ladder) => {
      const start = squareToWorld(ladder.from);
      const end = squareToWorld(ladder.to);
      const startVec = new THREE.Vector3(start.x, 0.28, start.z);
      const endVec = new THREE.Vector3(end.x, 0.38, end.z);
      const dir = new THREE.Vector3().subVectors(endVec, startVec);
      const length = dir.length();
      const perp = new THREE.Vector3(-dir.z, 0, dir.x).normalize().multiplyScalar(0.2);

      const railMat = new THREE.MeshStandardMaterial({
        color: ladder.primaryColor,
        roughness: 0.35,
        metalness: 0.15,
      });
      const rungMat = new THREE.MeshStandardMaterial({
        color: ladder.secondaryColor,
        roughness: 0.45,
        metalness: 0.1,
      });

      const railGeo = new THREE.CylinderGeometry(0.045, 0.045, length, 10);
      const mid = new THREE.Vector3().addVectors(startVec, endVec).multiplyScalar(0.5);
      const quat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        dir.clone().normalize()
      );

      [-1, 1].forEach((side) => {
        const rail = new THREE.Mesh(railGeo, railMat);
        rail.position.copy(mid).addScaledVector(perp, side);
        rail.quaternion.copy(quat);
        rail.castShadow = true;
        laddersGroup.add(rail);
      });

      const rungCount = Math.max(4, Math.floor(length / 0.55));
      const rungGeo = new THREE.CylinderGeometry(0.032, 0.032, 0.42, 8);
      const rungQuat = new THREE.Quaternion().setFromUnitVectors(
        new THREE.Vector3(0, 1, 0),
        perp.clone().normalize()
      );

      for (let i = 1; i < rungCount; i++) {
        const t = i / rungCount;
        const rungPos = new THREE.Vector3().lerpVectors(startVec, endVec, t);
        const rung = new THREE.Mesh(rungGeo, rungMat);
        rung.position.copy(rungPos);
        rung.quaternion.copy(rungQuat);
        rung.castShadow = true;
        laddersGroup.add(rung);
      }
    });
    scene.add(laddersGroup);

    // 3D Cartoon Snakes
    const snakesGroup = new THREE.Group();
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.2 });
    const eyePupilMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.2 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: '#FB7185', roughness: 0.4 });

    BOARD_CONNECTIONS.filter((c) => c.type === 'snake').forEach((snake, idx) => {
      const curve = createSnakeCurve(snake.from, snake.to, idx);
      const bodyGeo = new THREE.TubeGeometry(curve, 36, 0.115, 12, false);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: snake.primaryColor,
        roughness: 0.34,
        metalness: 0.08,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      snakesGroup.add(bodyMesh);

      // Cute 3D Snake Head at `from`
      const headGroup = new THREE.Group();
      const headPos = curve.getPoint(0);
      const tangent = curve.getTangent(0);
      headGroup.position.copy(headPos);
      headGroup.lookAt(headPos.clone().sub(tangent));

      const headMat = new THREE.MeshStandardMaterial({
        color: snake.secondaryColor,
        roughness: 0.3,
        metalness: 0.1,
      });
      const headSphere = new THREE.Mesh(
        new THREE.SphereGeometry(0.18, 16, 16),
        headMat
      );
      headSphere.scale.set(1.05, 0.82, 1.25);
      headSphere.castShadow = true;
      headGroup.add(headSphere);

      [-0.08, 0.08].forEach((ex) => {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), eyeWhiteMat);
        ew.position.set(ex, 0.1, 0.1);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyePupilMat);
        ep.position.set(ex, 0.115, 0.14);
        headGroup.add(ew, ep);
      });

      const tongue = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.014, 0.16),
        tongueMat
      );
      tongue.position.set(0, -0.03, 0.24);
      headGroup.add(tongue);

      snakesGroup.add(headGroup);
    });
    scene.add(snakesGroup);

    // Active Player Floor Halo Ring
    const activeHalo = new THREE.Mesh(
      new THREE.RingGeometry(0.42, 0.54, 32),
      new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        side: THREE.DoubleSide,
      })
    );
    activeHalo.rotation.x = -Math.PI / 2;
    activeHalo.position.y = TILE_TOP_Y + 0.02;
    scene.add(activeHalo);

    // Players Container
    const tokensContainer = new THREE.Group();
    scene.add(tokensContainer);
    const localTokenMap = tokenMapRef.current;
    localTokenMap.clear();

    const getOffsetForPlayer = (player: Player, allPlayers: Player[]) => {
      const occupants = allPlayers.filter((p) => p.position === player.position);
      const idx = occupants.findIndex((p) => p.id === player.id);
      if (occupants.length <= 1) return { ox: 0, oz: 0 };
      if (occupants.length === 2) {
        return idx === 0 ? { ox: -0.24, oz: -0.14 } : { ox: 0.24, oz: 0.18 };
      }
      const quad = [
        { ox: -0.25, oz: -0.25 },
        { ox: 0.25, oz: -0.25 },
        { ox: -0.25, oz: 0.25 },
        { ox: 0.25, oz: 0.25 },
      ];
      return quad[idx % 4];
    };

    const syncPlayerMeshes = () => {
      const currentPlayers = playersRef.current;
      currentPlayers.forEach((p) => {
        const sig = JSON.stringify(p.character) + p.accentColor;
        const base = squareToWorld(p.position);
        const { ox, oz } = getOffsetForPlayer(p, currentPlayers);
        const desired = new THREE.Vector3(base.x + ox, TILE_TOP_Y, base.z + oz);

        let entry = localTokenMap.get(p.id);
        if (!entry || entry.signature !== sig) {
          if (entry) {
            tokensContainer.remove(entry.group);
            disposeObject3D(entry.group);
          }
          const fig = buildCharacterFigurine3D(p.character, p.accentColor, {
            includePedestal: true,
            playerNumber: p.id,
          });
          fig.scale.setScalar(0.86);
          const startPos = entry ? entry.currentPos.clone() : desired.clone();
          fig.position.copy(startPos);
          tokensContainer.add(fig);

          entry = {
            group: fig,
            currentPos: startPos,
            fromPos: startPos.clone(),
            toPos: desired.clone(),
            moveProgress: 1,
            lastSquare: p.position,
            signature: sig,
          };
          localTokenMap.set(p.id, entry);
        } else if (
          entry.lastSquare !== p.position ||
          entry.toPos.distanceToSquared(desired) > 0.002
        ) {
          entry.fromPos.copy(entry.currentPos);
          entry.toPos.copy(desired);
          entry.moveProgress = 0;
          entry.lastSquare = p.position;
        }
      });
    };

    syncPlayerMeshes();

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const clock = new THREE.Clock();
    const afterDraw = createAfterDrawScheduler(renderer);
    let rafId = 0;
    let disposed = false;

    const tick = () => {
      if (disposed) return;
      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      syncPlayerMeshes();

      // Smooth 3D parabolic hop & slide interpolation
      localTokenMap.forEach((entry, playerId) => {
        if (entry.moveProgress < 1) {
          entry.moveProgress = Math.min(1, entry.moveProgress + delta * 4.4);
          const t = entry.moveProgress;
          entry.currentPos.lerpVectors(entry.fromPos, entry.toPos, t);
          const dist = entry.fromPos.distanceTo(entry.toPos);
          const arcHeight = Math.min(1.1, Math.max(0.28, dist * 0.25));
          const hopY = Math.sin(t * Math.PI) * arcHeight;
          entry.group.position.set(
            entry.currentPos.x,
            TILE_TOP_Y + hopY,
            entry.currentPos.z
          );
        } else {
          const isActive = playerId === activePlayerIdRef.current;
          const bob = isActive ? Math.abs(Math.sin(elapsed * 3.2)) * 0.09 : 0;
          entry.group.position.set(
            entry.currentPos.x,
            TILE_TOP_Y + bob,
            entry.currentPos.z
          );
        }

        if (playerId === activePlayerIdRef.current) {
          activeHalo.position.set(
            entry.currentPos.x,
            TILE_TOP_Y + 0.015,
            entry.currentPos.z
          );
          const pulseScale = 1 + Math.sin(elapsed * 4) * 0.06;
          activeHalo.scale.setScalar(pulseScale);
        }
      });

      // Smooth camera preset transitions
      if (presetTriggerRef.current.active) {
        const targetPreset = CAMERA_PRESETS[presetTriggerRef.current.preset];
        _targetPos.set(...targetPreset.pos);
        _targetLook.set(...targetPreset.target);

        const dampAlpha = 1 - Math.exp(-6 * delta);
        camera.position.lerp(_targetPos, dampAlpha);
        controls.target.lerp(_targetLook, dampAlpha);

        if (
          camera.position.distanceTo(_targetPos) < 0.05 &&
          controls.target.distanceTo(_targetLook) < 0.05
        ) {
          camera.position.copy(_targetPos);
          controls.target.copy(_targetLook);
          presetTriggerRef.current.active = false;
        }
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
      const w = container.clientWidth || 640;
      const h = container.clientHeight || 560;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      afterDraw.cancel();
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      disposeObject3D(scene);
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentElement === container) {
        container.removeChild(renderer.domElement);
      }
      localTokenMap.clear();
    };
  }, [viewMode]);

  if (viewMode === '2d' || webglError) {
    return (
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold text-slate-500">
            {webglError ? '2D Board Fallback' : 'Classic 2D Board View'}
          </span>
          {!webglError && (
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-sky-700 hover:bg-sky-50 cursor-pointer"
            >
              <Box className="h-3.5 w-3.5" />
              <span>Switch to 3D Board</span>
            </button>
          )}
        </div>
        <GameBoard
          players={players}
          activePlayerId={activePlayerId}
          boardEvent={boardEvent}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full">
      <div className="relative h-[430px] sm:h-[540px] lg:h-[620px] w-full overflow-hidden rounded-2xl border-2 border-slate-300 bg-[#EAF1FB] shadow-md">
        {/* Isolated Three.js Mount Container */}
        <div ref={mountRef} className="h-full w-full cursor-grab active:cursor-grabbing" />

        {/* Top Bar Inside 3D Frame: Camera Controls & View Mode */}
        <div className="pointer-events-none absolute inset-x-3 top-3 z-10 flex flex-wrap items-center justify-between gap-2">
          <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-slate-200 bg-white/95 p-1 shadow-sm">
            {(
              [
                { id: 'isometric', label: '3D Angle' },
                { id: 'low', label: 'Low View' },
                { id: 'top', label: 'Top View' },
              ] as { id: CameraPreset; label: string }[]
            ).map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => selectPreset(p.id)}
                className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                  cameraPreset === p.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {p.id === 'isometric' && <Eye className="h-3 w-3" />}
                <span>{p.label}</span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => selectPreset('isometric')}
              title="Reset camera angle"
              aria-label="Reset camera angle"
              className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={() => setViewMode('2d')}
            className="pointer-events-auto flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-sm hover:bg-slate-50 cursor-pointer whitespace-nowrap"
          >
            <Layers className="h-3.5 w-3.5 text-slate-600" />
            <span>2D View</span>
          </button>
        </div>

        {/* Bottom Hint */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden sm:block">
          <span className="rounded-lg border border-slate-200 bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-xs">
            Drag to orbit 3D board · Scroll to zoom
          </span>
        </div>

        {/* Transient Board Event Banner */}
        {boardEvent && (
          <div className="pointer-events-none absolute inset-x-4 bottom-4 z-20 flex justify-center animate-pop-in">
            <div
              className={`rounded-xl border px-4 py-2 text-xs sm:text-sm font-bold shadow-lg ${
                boardEvent.type === 'ladder'
                  ? 'border-emerald-300 bg-emerald-600 text-white'
                  : boardEvent.type === 'snake'
                  ? 'border-rose-300 bg-rose-600 text-white'
                  : 'border-amber-300 bg-amber-500 text-slate-950'
              }`}
            >
              {boardEvent.text}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
