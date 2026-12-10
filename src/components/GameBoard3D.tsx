import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Box, Dices, Eye, Layers, Lock, RotateCcw } from 'lucide-react';
import {
  BOARD_COLS,
  BOARD_CONNECTIONS,
  BOARD_ROWS,
  TOTAL_SQUARES,
  getSquareCoordinates,
} from '../data/boardConfig';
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
  diceValue: number | null;
  spinNonce: number;
  canRollDice: boolean;
  isDiceRolling: boolean;
  isDiceMoving: boolean;
  onRollDice: () => void;
}

type CameraPreset = 'isometric' | 'low' | 'top';

interface TileTheme {
  top: string;
  border: string;
  side: string;
}

const TILE_THEMES: TileTheme[] = [
  { top: '#FDE68A', border: '#F59E0B', side: '#D97706' }, // Sunny Gold
  { top: '#BAE6FD', border: '#0EA5E9', side: '#0284C7' }, // Sky Blue
  { top: '#A7F3D0', border: '#10B981', side: '#059669' }, // Mint Emerald
  { top: '#FECDD3', border: '#F43F5E', side: '#E11D48' }, // Coral Pink
  { top: '#DDD6FE', border: '#8B5CF6', side: '#7C3AED' }, // Lavender Grape
  { top: '#FED7AA', border: '#F97316', side: '#EA580C' }, // Tangerine
  { top: '#99F6E4', border: '#14B8A6', side: '#0D9488' }, // Aqua Teal
  { top: '#D9F99D', border: '#84CC16', side: '#65A30D' }, // Spring Lime
];

const START_THEME: TileTheme = {
  top: '#7DD3FC',
  border: '#0284C7',
  side: '#0369A1',
};

const WIN_THEME: TileTheme = {
  top: '#FCD34D',
  border: '#D97706',
  side: '#B45309',
};

const TILE_STEP = 1.25;
const TILE_TOP_Y = 0.2;

function squareToWorld(square: number): { x: number; z: number } {
  const c = getSquareCoordinates(square);
  return {
    x: (c.col - (BOARD_COLS - 1) / 2) * TILE_STEP,
    z: (c.row - (BOARD_ROWS - 1) / 2) * TILE_STEP,
  };
}

function createTileTexture(
  squareNum: number,
  theme: TileTheme,
  connLabel?: { type: 'ladder' | 'snake'; to: number }
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 160;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = theme.top;
  ctx.fillRect(0, 0, 160, 160);

  // Soft glossy top highlight band
  const grad = ctx.createLinearGradient(0, 0, 160, 160);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.36)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 160, 160);

  // Vibrant colored inner frame
  ctx.strokeStyle = theme.border;
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 152, 152);

  // Crisp inner white hairline for board-game polish
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, 140, 140);

  // Square number
  ctx.fillStyle =
    squareNum === TOTAL_SQUARES ? '#78350F' : squareNum === 1 ? '#0C4A6E' : '#0F172A';
  ctx.font = 'bold 48px "JetBrains Mono", monospace';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(String(squareNum), 16, 14);

  if (connLabel) {
    ctx.fillStyle = connLabel.type === 'ladder' ? '#065F46' : '#9F1239';
    ctx.font = 'bold 27px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillText(
      connLabel.type === 'ladder' ? `↑${connLabel.to}` : `↓${connLabel.to}`,
      144,
      18
    );
  }

  if (squareNum === 1) {
    ctx.fillStyle = '#0369A1';
    ctx.font = 'bold 28px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('START', 80, 142);
  } else if (squareNum === TOTAL_SQUARES) {
    ctx.fillStyle = '#92400E';
    ctx.font = 'bold 28px "Outfit", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText('★ WIN', 80, 142);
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
  isometric: { pos: [0, 10.2, 10.6], target: [0, 0.15, 0.95] },
  low: { pos: [-5.8, 5.6, 10.6], target: [0, 0.2, 0.95] },
  top: { pos: [0, 13.4, 2.4], target: [0, 0, 0.8] },
};

// BoxGeometry face order: +X(3), -X(4), +Y(1), -Y(6), +Z(2), -Z(5)
const DICE_FACE_ROTATIONS: Record<number, { rx: number; rz: number }> = {
  1: { rx: 0, rz: 0 },
  2: { rx: -Math.PI / 2, rz: 0 },
  3: { rx: 0, rz: Math.PI / 2 },
  4: { rx: 0, rz: -Math.PI / 2 },
  5: { rx: Math.PI / 2, rz: 0 },
  6: { rx: Math.PI, rz: 0 },
};

const DICE_PIP_COORDS: Record<number, [number, number][]> = {
  1: [[128, 128]],
  2: [
    [68, 68],
    [188, 188],
  ],
  3: [
    [68, 68],
    [128, 128],
    [188, 188],
  ],
  4: [
    [68, 68],
    [188, 68],
    [68, 188],
    [188, 188],
  ],
  5: [
    [68, 68],
    [188, 68],
    [128, 128],
    [68, 188],
    [188, 188],
  ],
  6: [
    [68, 62],
    [188, 62],
    [68, 128],
    [188, 128],
    [68, 194],
    [188, 194],
  ],
};

function createDiceFaceTexture(pips: number, maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 256);

  const grad = ctx.createLinearGradient(0, 0, 256, 256);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(1, '#E2E8F0');
  ctx.fillStyle = grad;
  ctx.fillRect(10, 10, 236, 236);

  ctx.strokeStyle = '#CBD5E1';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.roundRect(14, 14, 228, 228, 34);
  ctx.stroke();

  const pts = DICE_PIP_COORDS[pips] || DICE_PIP_COORDS[1];
  pts.forEach(([px, py]) => {
    ctx.fillStyle = pips === 1 ? '#E11D48' : '#0F172A';
    ctx.beginPath();
    ctx.arc(px, py, pips === 1 ? 30 : 21, 0, Math.PI * 2);
    ctx.fill();

    // Subtle specular highlight inside pip
    ctx.fillStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.beginPath();
    ctx.arc(px - 5, py - 5, pips === 1 ? 9 : 6, 0, Math.PI * 2);
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

function buildBoardDice3D(maxAniso: number): {
  diceGroup: THREE.Group;
  hitMesh: THREE.Mesh;
} {
  const diceGroup = new THREE.Group();
  const faceNumbers = [3, 4, 1, 6, 2, 5]; // +X, -X, +Y, -Y, +Z, -Z
  const faceMaterials = faceNumbers.map(
    (num) =>
      new THREE.MeshStandardMaterial({
        map: createDiceFaceTexture(num, maxAniso),
        roughness: 0.24,
        metalness: 0.06,
      })
  );

  const coreCube = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.84, 0.84),
    faceMaterials
  );
  coreCube.castShadow = true;
  coreCube.receiveShadow = true;
  diceGroup.add(coreCube);

  // Rounded ivory edge rails for sculpted die silhouette
  const edgeMat = new THREE.MeshStandardMaterial({
    color: '#F1F5F9',
    roughness: 0.28,
    metalness: 0.05,
  });
  const edgeGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.74, 8);
  const o = 0.375;

  // 4 vertical edges (Y-axis)
  [
    [-o, -o],
    [o, -o],
    [-o, o],
    [o, o],
  ].forEach(([ex, ez]) => {
    const e = new THREE.Mesh(edgeGeo, edgeMat);
    e.position.set(ex, 0, ez);
    diceGroup.add(e);
  });

  // 4 horizontal X edges
  [
    [-o, -o],
    [o, -o],
    [-o, o],
    [o, o],
  ].forEach(([ey, ez]) => {
    const e = new THREE.Mesh(edgeGeo, edgeMat);
    e.rotation.z = Math.PI / 2;
    e.position.set(0, ey, ez);
    diceGroup.add(e);
  });

  // 4 horizontal Z edges
  [
    [-o, -o],
    [o, -o],
    [-o, o],
    [o, o],
  ].forEach(([ex, ey]) => {
    const e = new THREE.Mesh(edgeGeo, edgeMat);
    e.rotation.x = Math.PI / 2;
    e.position.set(ex, ey, 0);
    diceGroup.add(e);
  });

  // Generous invisible hitbox for effortless click/tap on the 3D dice
  const hitMesh = new THREE.Mesh(
    new THREE.BoxGeometry(1.38, 1.38, 1.38),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  diceGroup.add(hitMesh);

  return { diceGroup, hitMesh };
}

type BoardButtonState = 'ready' | 'rolling' | 'locked';

function createRollButtonTexture(
  state: BoardButtonState,
  maxAniso: number
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  const bgTop =
    state === 'ready' ? '#34D399' : state === 'rolling' ? '#38BDF8' : '#94A3B8';
  const bgBot =
    state === 'ready' ? '#059669' : state === 'rolling' ? '#0284C7' : '#475569';

  const grad = ctx.createRadialGradient(128, 92, 18, 128, 128, 132);
  grad.addColorStop(0, bgTop);
  grad.addColorStop(1, bgBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle =
    state === 'ready' ? '#FEF08A' : state === 'rolling' ? '#BAE6FD' : '#CBD5E1';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  if (state === 'ready') {
    ctx.font = '900 44px "Outfit", sans-serif';
    ctx.fillText('ROLL', 128, 104);
    ctx.fillText('DICE', 128, 156);
  } else if (state === 'rolling') {
    ctx.font = '900 34px "Outfit", sans-serif';
    ctx.fillText('ROLLING', 128, 128);
  } else {
    ctx.font = '800 34px "Outfit", sans-serif';
    ctx.fillText('LOCKED', 128, 128);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAniso;
  return tex;
}

// Reusable math scratch objects (zero per-frame GC)
const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _dieTargetQuat = new THREE.Quaternion();
const _dieSpinQuat = new THREE.Quaternion();
const _dieEuler = new THREE.Euler();
const _raycaster = new THREE.Raycaster();
const _pointerNdc = new THREE.Vector2();

export const GameBoard3D: React.FC<GameBoard3DProps> = ({
  players,
  activePlayerId,
  boardEvent,
  diceValue,
  spinNonce,
  canRollDice,
  isDiceRolling,
  isDiceMoving,
  onRollDice,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'3d' | '2d'>('3d');
  const [webglError, setWebglError] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');

  const playersRef = useRef<Player[]>(players);
  const activePlayerIdRef = useRef<number>(activePlayerId);
  const canRollDiceRef = useRef<boolean>(canRollDice);
  const isDiceRollingRef = useRef<boolean>(isDiceRolling);
  const onRollDiceRef = useRef<() => void>(onRollDice);
  const diceValueRef = useRef<number>(diceValue ?? 1);
  const diceRollStateRef = useRef<{
    active: boolean;
    elapsed: number;
    duration: number;
    targetFace: number;
    spinSeed: number;
  }>({
    active: false,
    elapsed: 0,
    duration: 0.9,
    targetFace: diceValue ?? 1,
    spinSeed: 0,
  });
  const buttonPressAnimRef = useRef<number>(0);
  const lastHandledSpinRef = useRef<number>(spinNonce);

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
  canRollDiceRef.current = canRollDice;
  isDiceRollingRef.current = isDiceRolling;
  onRollDiceRef.current = onRollDice;
  diceValueRef.current = diceValue ?? 1;

  useEffect(() => {
    if (spinNonce > 0 && spinNonce !== lastHandledSpinRef.current) {
      lastHandledSpinRef.current = spinNonce;
      buttonPressAnimRef.current = 0.35;
      diceRollStateRef.current = {
        active: true,
        elapsed: 0,
        duration: 0.9,
        targetFace: diceValue ?? 1,
        spinSeed: spinNonce,
      };
    }
  }, [spinNonce, diceValue]);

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
    scene.background = new THREE.Color('#DBEAFE');
    scene.fog = new THREE.Fog('#DBEAFE', 22, 46);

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
      color: '#BFDBFE',
      roughness: 0.85,
      metalness: 0.04,
    });
    const tableMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(18, 18, 0.4, 48),
      tableMat
    );
    tableMesh.position.y = -0.45;
    tableMesh.receiveShadow = true;
    tableGroup.add(tableMesh);

    // Colorful Board Base, Golden Rim & Teal Inner Deck
    const boardWidth = BOARD_COLS * TILE_STEP;
    const boardDepth = BOARD_ROWS * TILE_STEP;
    const frameMat = new THREE.MeshStandardMaterial({
      color: '#1E3A8A',
      roughness: 0.36,
      metalness: 0.16,
    });
    const trimMat = new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      roughness: 0.32,
      metalness: 0.22,
    });
    const innerBoardMat = new THREE.MeshStandardMaterial({
      color: '#0F766E',
      roughness: 0.55,
      metalness: 0.06,
    });
    const basePlinth = new THREE.Mesh(
      new THREE.BoxGeometry(boardWidth + 1.0, 0.36, boardDepth + 1.0),
      frameMat
    );
    basePlinth.position.y = -0.06;
    basePlinth.castShadow = true;
    basePlinth.receiveShadow = true;
    tableGroup.add(basePlinth);

    const goldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(boardWidth + 0.45, 0.16, boardDepth + 0.45),
      trimMat
    );
    goldTrim.position.y = 0.055;
    goldTrim.receiveShadow = true;
    tableGroup.add(goldTrim);

    const innerDeck = new THREE.Mesh(
      new THREE.BoxGeometry(boardWidth + 0.2, 0.12, boardDepth + 0.2),
      innerBoardMat
    );
    innerDeck.position.y = 0.085;
    innerDeck.receiveShadow = true;
    tableGroup.add(innerDeck);

    // 4 Colorful Corner Gems on the board frame
    const cornerColors = ['#E11D48', '#7C3AED', '#0284C7', '#10B981'];
    const cxOff = (boardWidth + 0.72) / 2;
    const czOff = (boardDepth + 0.72) / 2;
    [
      [-cxOff, -czOff],
      [cxOff, -czOff],
      [-cxOff, czOff],
      [cxOff, czOff],
    ].forEach(([cx, cz], idx) => {
      const gem = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.22, 0.16, 16),
        new THREE.MeshStandardMaterial({
          color: cornerColors[idx],
          roughness: 0.28,
          metalness: 0.18,
        })
      );
      gem.position.set(cx, 0.14, cz);
      gem.castShadow = true;
      tableGroup.add(gem);
    });
    scene.add(tableGroup);

    // 40 Raised Colorful 3D Tiles (8x5)
    const tilesGroup = new THREE.Group();
    const connStartMap = new Map(BOARD_CONNECTIONS.map((c) => [c.from, c]));
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const sideMatCache = new Map<string, THREE.MeshStandardMaterial>();
    const getSideMat = (hex: string) => {
      let mat = sideMatCache.get(hex);
      if (!mat) {
        mat = new THREE.MeshStandardMaterial({
          color: hex,
          roughness: 0.42,
          metalness: 0.06,
        });
        sideMatCache.set(hex, mat);
      }
      return mat;
    };

    for (let sq = 1; sq <= TOTAL_SQUARES; sq++) {
      const coord = getSquareCoordinates(sq);
      const { x, z } = squareToWorld(sq);
      const theme =
        sq === TOTAL_SQUARES
          ? WIN_THEME
          : sq === 1
          ? START_THEME
          : TILE_THEMES[(coord.row * 3 + coord.col) % TILE_THEMES.length];

      const conn = connStartMap.get(sq);
      const tex = createTileTexture(
        sq,
        theme,
        conn ? { type: conn.type, to: conn.to } : undefined
      );
      tex.anisotropy = maxAniso;

      const topMat = new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.45,
        metalness: 0.04,
      });
      const sideMat = getSideMat(theme.side);

      const tileHeight = (coord.row + coord.col) % 2 === 0 ? 0.13 : 0.15;
      const tileGeo = new THREE.BoxGeometry(1.15, tileHeight, 1.15);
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

        [startVec, endVec].forEach((capPos) => {
          const cap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 10), railMat);
          cap.position.copy(capPos).addScaledVector(perp, side);
          laddersGroup.add(cap);
        });
      });

      const rungCount = Math.max(4, Math.floor(length / 0.55));
      const rungGeo = new THREE.CylinderGeometry(0.034, 0.034, 0.42, 8);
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

    // 3D Cartoon Snakes with Colorful Polka-Dot Bands
    const snakesGroup = new THREE.Group();
    const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.2 });
    const eyePupilMat = new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.2 });
    const tongueMat = new THREE.MeshStandardMaterial({ color: '#FB7185', roughness: 0.4 });
    const cheekMat = new THREE.MeshStandardMaterial({ color: '#FDA4AF', roughness: 0.4 });

    BOARD_CONNECTIONS.filter((c) => c.type === 'snake').forEach((snake, idx) => {
      const curve = createSnakeCurve(snake.from, snake.to, idx);
      const bodyGeo = new THREE.TubeGeometry(curve, 36, 0.118, 12, false);
      const bodyMat = new THREE.MeshStandardMaterial({
        color: snake.primaryColor,
        roughness: 0.34,
        metalness: 0.08,
      });
      const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      snakesGroup.add(bodyMesh);

      // Colorful spots / bands along the snake body
      const spotYellowMat = new THREE.MeshStandardMaterial({
        color: '#FEF08A',
        roughness: 0.3,
      });
      const spotAccentMat = new THREE.MeshStandardMaterial({
        color: snake.secondaryColor,
        roughness: 0.3,
      });
      const spotGeo = new THREE.SphereGeometry(0.128, 10, 10);
      [0.16, 0.3, 0.44, 0.58, 0.72, 0.86].forEach((t, sIdx) => {
        const spot = new THREE.Mesh(
          spotGeo,
          sIdx % 2 === 0 ? spotYellowMat : spotAccentMat
        );
        spot.position.copy(curve.getPoint(t));
        snakesGroup.add(spot);
      });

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
        new THREE.SphereGeometry(0.185, 16, 16),
        headMat
      );
      headSphere.scale.set(1.06, 0.82, 1.25);
      headSphere.castShadow = true;
      headGroup.add(headSphere);

      [-0.08, 0.08].forEach((ex) => {
        const ew = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), eyeWhiteMat);
        ew.position.set(ex, 0.1, 0.1);
        const ep = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyePupilMat);
        ep.position.set(ex, 0.115, 0.14);
        headGroup.add(ew, ep);
      });

      [-0.12, 0.12].forEach((cx) => {
        const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 8), cheekMat);
        cheek.position.set(cx, 0.0, 0.12);
        headGroup.add(cheek);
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

    // Front Board Console: Connected 3D Dice Tray + Physical 3D Roll Button
    const consoleZ = boardDepth / 2 + 1.08;
    const trayX = -0.95;
    const btnX = 1.02;
    const trayTopY = 0.17;
    const diceRestY = trayTopY + 0.43;

    const consoleBridge = new THREE.Mesh(
      new THREE.BoxGeometry(4.45, 0.3, 1.85),
      frameMat
    );
    consoleBridge.position.set(0.03, -0.04, boardDepth / 2 + 0.72);
    consoleBridge.castShadow = true;
    consoleBridge.receiveShadow = true;
    scene.add(consoleBridge);

    const consoleGoldTrim = new THREE.Mesh(
      new THREE.BoxGeometry(4.05, 0.14, 1.52),
      trimMat
    );
    consoleGoldTrim.position.set(0.03, 0.06, boardDepth / 2 + 0.68);
    consoleGoldTrim.receiveShadow = true;
    scene.add(consoleGoldTrim);

    const diceTrayGroup = new THREE.Group();
    diceTrayGroup.position.set(trayX, 0, consoleZ);

    const trayOuter = new THREE.Mesh(
      new THREE.CylinderGeometry(1.04, 1.15, 0.3, 32),
      frameMat
    );
    trayOuter.position.y = 0.0;
    trayOuter.castShadow = true;
    trayOuter.receiveShadow = true;
    diceTrayGroup.add(trayOuter);

    const trayRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.88, 0.075, 12, 36),
      trimMat
    );
    trayRim.rotation.x = Math.PI / 2;
    trayRim.position.y = 0.16;
    trayRim.castShadow = true;
    diceTrayGroup.add(trayRim);

    const trayFelt = new THREE.Mesh(
      new THREE.CylinderGeometry(0.85, 0.85, 0.06, 32),
      new THREE.MeshStandardMaterial({
        color: '#059669',
        roughness: 0.85,
        metalness: 0.04,
      })
    );
    trayFelt.position.y = 0.14;
    trayFelt.receiveShadow = true;
    diceTrayGroup.add(trayFelt);

    const diceUnlockRingMat = new THREE.MeshBasicMaterial({
      color: '#FDE047',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.2,
    });
    const diceUnlockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.88, 1.04, 36),
      diceUnlockRingMat
    );
    diceUnlockRing.rotation.x = -Math.PI / 2;
    diceUnlockRing.position.y = 0.21;
    diceTrayGroup.add(diceUnlockRing);
    scene.add(diceTrayGroup);

    const { diceGroup: boardDiceGroup, hitMesh: diceHitMesh } = buildBoardDice3D(maxAniso);
    boardDiceGroup.position.set(trayX, diceRestY, consoleZ);
    const initialFace = DICE_FACE_ROTATIONS[diceValueRef.current] || DICE_FACE_ROTATIONS[1];
    boardDiceGroup.rotation.set(initialFace.rx, 0.3, initialFace.rz, 'YXZ');
    scene.add(boardDiceGroup);

    const diceShadowMat = new THREE.MeshBasicMaterial({
      color: '#0F172A',
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
    });
    const diceShadowMesh = new THREE.Mesh(
      new THREE.CircleGeometry(0.56, 24),
      diceShadowMat
    );
    diceShadowMesh.rotation.x = -Math.PI / 2;
    diceShadowMesh.position.set(trayX, trayTopY + 0.025, consoleZ);
    scene.add(diceShadowMesh);

    // Physical 3D Roll Dice Push-Button mounted on the board console beside the tray
    const rollBtnGroup = new THREE.Group();
    rollBtnGroup.position.set(btnX, 0, consoleZ);

    const rollBtnBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.84, 0.94, 0.3, 32),
      frameMat
    );
    rollBtnBase.castShadow = true;
    rollBtnBase.receiveShadow = true;
    rollBtnGroup.add(rollBtnBase);

    const rollBtnRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.72, 0.065, 12, 32),
      trimMat
    );
    rollBtnRim.rotation.x = Math.PI / 2;
    rollBtnRim.position.y = 0.16;
    rollBtnRim.castShadow = true;
    rollBtnGroup.add(rollBtnRim);

    const texBtnReady = createRollButtonTexture('ready', maxAniso);
    const texBtnRolling = createRollButtonTexture('rolling', maxAniso);
    const texBtnLocked = createRollButtonTexture('locked', maxAniso);

    const rollBtnSideMat = new THREE.MeshStandardMaterial({
      color: '#475569',
      roughness: 0.32,
      metalness: 0.12,
    });
    const rollBtnFaceMat = new THREE.MeshStandardMaterial({
      map: texBtnLocked,
      roughness: 0.35,
      metalness: 0.05,
    });

    const rollBtnCapGroup = new THREE.Group();
    rollBtnCapGroup.position.y = 0.22;

    const rollBtnCapBody = new THREE.Mesh(
      new THREE.CylinderGeometry(0.61, 0.65, 0.18, 32),
      rollBtnSideMat
    );
    rollBtnCapBody.castShadow = true;
    rollBtnCapBody.receiveShadow = true;
    rollBtnCapGroup.add(rollBtnCapBody);

    const rollBtnCapTop = new THREE.Mesh(
      new THREE.CircleGeometry(0.6, 32),
      rollBtnFaceMat
    );
    rollBtnCapTop.rotation.x = -Math.PI / 2;
    rollBtnCapTop.position.y = 0.092;
    rollBtnCapGroup.add(rollBtnCapTop);

    rollBtnGroup.add(rollBtnCapGroup);

    const rollBtnHitMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.88, 0.88, 0.85, 16),
      new THREE.MeshBasicMaterial({
        transparent: true,
        opacity: 0,
        depthWrite: false,
      })
    );
    rollBtnHitMesh.position.y = 0.35;
    rollBtnGroup.add(rollBtnHitMesh);
    scene.add(rollBtnGroup);

    const boardInteractables: THREE.Object3D[] = [diceHitMesh, rollBtnHitMesh];
    let lastBtnVisualState: BoardButtonState | null = null;

    // Raycaster pointer handlers for clicking/tapping the 3D dice or 3D Roll button on the board
    let pointerDownPos: { x: number; y: number } | null = null;
    let lastHoverCheck = 0;

    const updatePointerNdc = (clientX: number, clientY: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      _pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      _pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      pointerDownPos = { x: e.clientX, y: e.clientY };
    };

    const onPointerMove = (e: PointerEvent) => {
      const now = performance.now();
      if (now - lastHoverCheck < 45) return;
      lastHoverCheck = now;

      if (!canRollDiceRef.current) {
        renderer.domElement.style.cursor = 'grab';
        return;
      }
      updatePointerNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(boardInteractables, false);
      renderer.domElement.style.cursor = hits.length > 0 ? 'pointer' : 'grab';
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointerDownPos) return;
      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      pointerDownPos = null;
      if (dist > 8 || !canRollDiceRef.current) return;

      updatePointerNdc(e.clientX, e.clientY);
      _raycaster.setFromCamera(_pointerNdc, camera);
      const hits = _raycaster.intersectObjects(boardInteractables, false);
      if (hits.length > 0) {
        buttonPressAnimRef.current = 0.35;
        onRollDiceRef.current();
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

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
      localTokenMap.forEach((entry, id) => {
        if (!currentPlayers.some((p) => p.id === id)) {
          tokensContainer.remove(entry.group);
          disposeObject3D(entry.group);
          localTokenMap.delete(id);
        }
      });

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

      // Smooth 3D Board Dice Throw, Bounce & Idle Glow
      const rollState = diceRollStateRef.current;
      if (rollState.active) {
        rollState.elapsed += delta;
        const p = Math.min(1, rollState.elapsed / rollState.duration);

        // Arc onto center-front of the board tiles and bounce back to tray
        const sweep = Math.sin(p * Math.PI);
        const curZ = consoleZ - sweep * 3.05;
        const curX =
          trayX +
          sweep * 0.92 +
          Math.sin(p * Math.PI * 2 + rollState.spinSeed) * 0.35 * (1 - p);

        let bounceY = 0;
        if (p < 0.64) {
          bounceY = Math.sin((p / 0.64) * Math.PI) * 2.35;
        } else if (p < 0.88) {
          bounceY = Math.sin(((p - 0.64) / 0.24) * Math.PI) * 0.72;
        } else {
          bounceY = Math.sin(((p - 0.88) / 0.12) * Math.PI) * 0.14;
        }

        // Ground height rises slightly when die arcs over the board tiles
        const surfaceY = curZ < boardDepth / 2 + 0.2 ? TILE_TOP_Y + 0.44 : diceRestY;
        const curY = surfaceY + bounceY;
        boardDiceGroup.position.set(curX, curY, curZ);

        // Dynamic contact shadow
        const shadowFloorY = curZ < boardDepth / 2 + 0.2 ? TILE_TOP_Y + 0.02 : trayTopY + 0.025;
        diceShadowMesh.position.set(curX, shadowFloorY, curZ);
        const shadowScale = Math.max(0.42, 1 - bounceY * 0.22);
        diceShadowMesh.scale.setScalar(shadowScale);
        diceShadowMat.opacity = Math.max(0.1, 0.34 - bounceY * 0.09);

        // Tumble and settle onto exact rolled face (YXZ preserves world-up face regardless of yaw)
        const faceRot = DICE_FACE_ROTATIONS[rollState.targetFace] || DICE_FACE_ROTATIONS[1];
        _dieEuler.set(faceRot.rx, 0.25, faceRot.rz, 'YXZ');
        _dieTargetQuat.setFromEuler(_dieEuler);

        if (p < 0.62) {
          const spinRate = (1 - p * 0.4) * 14 * delta;
          _dieEuler.set(spinRate * 1.15, spinRate * 0.9, spinRate * 1.3, 'XYZ');
          _dieSpinQuat.setFromEuler(_dieEuler);
          boardDiceGroup.quaternion.multiply(_dieSpinQuat);
        } else {
          const settleAlpha = Math.min(1, (p - 0.62) / 0.34);
          boardDiceGroup.quaternion.slerp(_dieTargetQuat, Math.min(1, settleAlpha * 0.45 + delta * 12));
        }

        if (p >= 1) {
          rollState.active = false;
          boardDiceGroup.position.set(trayX, diceRestY, consoleZ);
          boardDiceGroup.quaternion.copy(_dieTargetQuat);
          diceShadowMesh.position.set(trayX, trayTopY + 0.025, consoleZ);
          diceShadowMesh.scale.setScalar(1);
          diceShadowMat.opacity = 0.28;
        }
      } else {
        const hover = canRollDiceRef.current ? Math.abs(Math.sin(elapsed * 3.6)) * 0.14 : 0;
        boardDiceGroup.position.set(trayX, diceRestY + hover, consoleZ);
        const faceRot = DICE_FACE_ROTATIONS[diceValueRef.current] || DICE_FACE_ROTATIONS[1];
        const idleSpinY = canRollDiceRef.current ? elapsed * 0.85 : 0.25;
        _dieEuler.set(
          faceRot.rx + (canRollDiceRef.current ? Math.sin(elapsed * 2.4) * 0.08 : 0),
          idleSpinY,
          faceRot.rz,
          'YXZ'
        );
        _dieTargetQuat.setFromEuler(_dieEuler);
        boardDiceGroup.quaternion.slerp(_dieTargetQuat, Math.min(1, delta * 10));

        diceShadowMesh.position.set(trayX, trayTopY + 0.025, consoleZ);
        diceShadowMesh.scale.setScalar(1 - hover * 0.5);
        diceShadowMat.opacity = 0.28 - hover * 0.25;
      }

      if (canRollDiceRef.current) {
        diceUnlockRingMat.color.set('#FDE047');
        diceUnlockRingMat.opacity = 0.55 + Math.sin(elapsed * 5.2) * 0.3;
        const ringPulse = 1 + Math.sin(elapsed * 5.2) * 0.05;
        diceUnlockRing.scale.setScalar(ringPulse);
      } else {
        diceUnlockRingMat.color.set('#94A3B8');
        diceUnlockRingMat.opacity = 0.18;
        diceUnlockRing.scale.setScalar(1);
      }

      // Physical 3D Roll Button state & spring depress animation
      const btnState: BoardButtonState = canRollDiceRef.current
        ? 'ready'
        : isDiceRollingRef.current || rollState.active
        ? 'rolling'
        : 'locked';

      if (btnState !== lastBtnVisualState) {
        lastBtnVisualState = btnState;
        if (btnState === 'ready') {
          rollBtnSideMat.color.set('#059669');
          rollBtnFaceMat.map = texBtnReady;
        } else if (btnState === 'rolling') {
          rollBtnSideMat.color.set('#0284C7');
          rollBtnFaceMat.map = texBtnRolling;
        } else {
          rollBtnSideMat.color.set('#475569');
          rollBtnFaceMat.map = texBtnLocked;
        }
        rollBtnFaceMat.needsUpdate = true;
      }

      if (buttonPressAnimRef.current > 0) {
        buttonPressAnimRef.current = Math.max(0, buttonPressAnimRef.current - delta);
        const pressSin = Math.sin((buttonPressAnimRef.current / 0.35) * Math.PI);
        rollBtnCapGroup.position.y = 0.22 - pressSin * 0.1;
      } else if (btnState === 'ready') {
        rollBtnCapGroup.position.y = 0.24 + Math.sin(elapsed * 4.5) * 0.022;
      } else {
        rollBtnCapGroup.position.y = 0.2;
      }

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
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', handleContextLost);
      disposeObject3D(scene);
      texBtnReady.dispose();
      texBtnRolling.dispose();
      texBtnLocked.dispose();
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
          diceValue={diceValue}
          canRollDice={canRollDice}
          isDiceRolling={isDiceRolling}
          isDiceMoving={isDiceMoving}
          onRollDice={onRollDice}
        />
      </div>
    );
  }

  return (
    <div className="relative w-full overflow-hidden rounded-2xl border-4 border-indigo-900 bg-indigo-950 shadow-md">
      <div className="relative h-[400px] sm:h-[490px] lg:h-[545px] w-full bg-[#DBEAFE]">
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

        {/* Bottom-Left Controls Hint */}
        <div className="pointer-events-none absolute bottom-3 left-3 z-10 hidden sm:block">
          <span className="rounded-lg border border-slate-200 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-600 shadow-xs">
            {canRollDice
              ? 'Click the 3D dice, 3D ROLL button, or bar below! · Drag to orbit'
              : 'Drag to orbit 3D board · Scroll to zoom'}
          </span>
        </div>

        {/* Transient Board Event Banner */}
        {boardEvent && (
          <div className="pointer-events-none absolute inset-x-4 bottom-12 z-20 flex justify-center animate-pop-in">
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

      {/* Integrated On-Board Roll Dice Dock (Welded to Bottom of Board Frame) */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t-2 border-amber-400/90 bg-indigo-950 px-4 py-3 text-white">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border-2 font-mono text-lg font-extrabold tabular-nums ${
              isDiceRolling
                ? 'border-sky-400 bg-sky-500/20 text-sky-200'
                : canRollDice
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-indigo-700 bg-indigo-900 text-indigo-200'
            }`}
          >
            {diceValue ?? '–'}
          </div>
          <div className="min-w-0">
            <div className="text-xs sm:text-sm font-extrabold text-white">
              {isDiceRolling
                ? 'Rolling 3D dice across the board...'
                : isDiceMoving
                ? `Rolled ${diceValue}! Moving player...`
                : canRollDice
                ? 'Dice Unlocked! Click Roll Dice on the board'
                : 'Answer correctly to unlock the board Roll Dice button'}
            </div>
            <div className="text-[11px] text-indigo-200">
              Exact roll required to land on square {TOTAL_SQUARES}
            </div>
          </div>
        </div>

        <button
          type="button"
          disabled={!canRollDice}
          onClick={onRollDice}
          className={`flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 py-2.5 text-sm font-extrabold transition-all ${
            canRollDice
              ? 'cursor-pointer bg-emerald-500 text-slate-950 shadow-[0_4px_0_#047857] hover:bg-emerald-400 active:translate-y-0.5 active:shadow-[0_1px_0_#047857]'
              : isDiceRolling
              ? 'cursor-wait bg-sky-600 text-white'
              : 'cursor-not-allowed border border-indigo-700 bg-indigo-900 text-indigo-300'
          }`}
        >
          {canRollDice ? (
            <>
              <Dices className="h-4 w-4" />
              <span>Roll Dice</span>
            </>
          ) : isDiceRolling ? (
            <>
              <Dices className="h-4 w-4" />
              <span>Rolling...</span>
            </>
          ) : isDiceMoving ? (
            <>
              <Dices className="h-4 w-4" />
              <span className="font-mono tabular-nums">Rolled {diceValue}</span>
            </>
          ) : (
            <>
              <Lock className="h-4 w-4" />
              <span>Roll Dice Locked</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
};
