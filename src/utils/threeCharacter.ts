import * as THREE from 'three';
import { CharacterConfig } from '../types/game';

export function buildCharacterFigurine3D(
  config: CharacterConfig,
  accentColor: string,
  options: { includePedestal?: boolean; playerNumber?: number } = {}
): THREE.Group {
  const { includePedestal = true } = options;
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({
    color: config.skinTone,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: config.hairColor,
    roughness: 0.72,
    metalness: 0.05,
  });
  const outfitColor =
    config.outfitStyle === 'labcoat' ? '#F8FAFC' : config.outfitColor;
  const outfitMat = new THREE.MeshStandardMaterial({
    color: outfitColor,
    roughness: 0.55,
    metalness: 0.05,
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: config.outfitColor,
    roughness: 0.42,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: config.outfitStyle === 'overalls' ? '#2563EB' : '#334155',
    roughness: 0.7,
    metalness: 0.04,
  });
  const darkMat = new THREE.MeshStandardMaterial({
    color: '#0F172A',
    roughness: 0.35,
    metalness: 0.1,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: '#FFFFFF',
    roughness: 0.3,
    metalness: 0.05,
  });

  const baseOffset = includePedestal ? 0.14 : 0;

  if (includePedestal) {
    const pedGeo = new THREE.CylinderGeometry(0.36, 0.4, 0.11, 24);
    const pedMat = new THREE.MeshStandardMaterial({
      color: accentColor,
      roughness: 0.3,
      metalness: 0.28,
    });
    const ped = new THREE.Mesh(pedGeo, pedMat);
    ped.position.y = 0.055;
    ped.castShadow = true;
    ped.receiveShadow = true;
    root.add(ped);

    const rimGeo = new THREE.TorusGeometry(0.37, 0.028, 10, 28);
    const rimMat = new THREE.MeshStandardMaterial({
      color: '#FFFFFF',
      roughness: 0.25,
      metalness: 0.35,
    });
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.11;
    root.add(rim);
  }

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = baseOffset;
  root.add(bodyGroup);

  // Shoes
  const shoeColor =
    config.shoes === 'boots'
      ? '#EAB308'
      : config.shoes === 'rocketboots'
      ? '#E11D48'
      : config.shoes === 'loafers'
      ? '#78350F'
      : config.outfitColor;
  const shoeMat = new THREE.MeshStandardMaterial({
    color: shoeColor,
    roughness: 0.4,
    metalness: 0.15,
  });
  const shoeGeo = new THREE.BoxGeometry(0.14, 0.1, 0.22);
  const leftShoe = new THREE.Mesh(shoeGeo, shoeMat);
  leftShoe.position.set(-0.1, 0.05, 0.03);
  leftShoe.castShadow = true;
  const rightShoe = new THREE.Mesh(shoeGeo, shoeMat);
  rightShoe.position.set(0.1, 0.05, 0.03);
  rightShoe.castShadow = true;
  bodyGroup.add(leftShoe, rightShoe);

  if (config.shoes === 'rocketboots') {
    const flameMat = new THREE.MeshStandardMaterial({
      color: '#FACC15',
      emissive: '#F59E0B',
      emissiveIntensity: 0.5,
      roughness: 0.3,
    });
    const wingGeo = new THREE.ConeGeometry(0.05, 0.12, 8);
    const lw = new THREE.Mesh(wingGeo, flameMat);
    lw.rotation.z = Math.PI / 2;
    lw.position.set(-0.21, 0.06, 0);
    const rw = new THREE.Mesh(wingGeo, flameMat);
    rw.rotation.z = -Math.PI / 2;
    rw.position.set(0.21, 0.06, 0);
    bodyGroup.add(lw, rw);
  }

  // Legs
  const legGeo = new THREE.CylinderGeometry(0.06, 0.065, 0.2, 14);
  const leftLeg = new THREE.Mesh(legGeo, pantsMat);
  leftLeg.position.set(-0.1, 0.19, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, pantsMat);
  rightLeg.position.set(0.1, 0.19, 0);
  rightLeg.castShadow = true;
  bodyGroup.add(leftLeg, rightLeg);

  // Torso
  const torsoGeo = new THREE.CylinderGeometry(0.19, 0.24, 0.38, 18);
  const torso = new THREE.Mesh(torsoGeo, outfitMat);
  torso.position.y = 0.45;
  torso.castShadow = true;
  bodyGroup.add(torso);

  // Outfit accent chest detail
  if (config.outfitStyle === 'labcoat') {
    const tieGeo = new THREE.BoxGeometry(0.1, 0.22, 0.04);
    const tie = new THREE.Mesh(tieGeo, trimMat);
    tie.position.set(0, 0.49, 0.19);
    bodyGroup.add(tie);
  } else if (config.outfitStyle === 'spacetee') {
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 14, 14),
      new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.3 })
    );
    planet.position.set(0, 0.47, 0.19);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.11, 0.015, 8, 20),
      whiteMat
    );
    ring.position.set(0, 0.47, 0.19);
    ring.rotation.set(1.1, 0.3, 0);
    bodyGroup.add(planet, ring);
  } else if (config.outfitStyle === 'explorer') {
    const vestGeo = new THREE.BoxGeometry(0.36, 0.32, 0.26);
    const vest = new THREE.Mesh(
      vestGeo,
      new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.65 })
    );
    vest.position.set(0, 0.46, 0);
    bodyGroup.add(vest);
  } else if (config.outfitStyle === 'overalls') {
    const bib = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.24),
      pantsMat
    );
    bib.position.set(0, 0.39, 0.06);
    bodyGroup.add(bib);
  }

  // Arms
  const armGeo = new THREE.CapsuleGeometry(0.055, 0.2, 6, 12);
  const leftArm = new THREE.Mesh(armGeo, outfitMat);
  leftArm.position.set(-0.26, 0.46, 0);
  leftArm.rotation.z = 0.28;
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, outfitMat);
  rightArm.position.set(0.26, 0.46, 0);
  rightArm.rotation.z = -0.28;
  rightArm.castShadow = true;
  bodyGroup.add(leftArm, rightArm);

  const handGeo = new THREE.SphereGeometry(0.06, 12, 12);
  const leftHand = new THREE.Mesh(handGeo, skinMat);
  leftHand.position.set(-0.31, 0.33, 0.02);
  const rightHand = new THREE.Mesh(handGeo, skinMat);
  rightHand.position.set(0.31, 0.33, 0.02);
  bodyGroup.add(leftHand, rightHand);

  // Backpacks
  if (config.backpack === 'rocket') {
    const tankGeo = new THREE.CylinderGeometry(0.075, 0.075, 0.28, 14);
    const tankMat = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      roughness: 0.28,
      metalness: 0.7,
    });
    const noseMat = new THREE.MeshStandardMaterial({
      color: '#EF4444',
      roughness: 0.4,
    });
    [-0.09, 0.09].forEach((x) => {
      const tank = new THREE.Mesh(tankGeo, tankMat);
      tank.position.set(x, 0.48, -0.22);
      tank.castShadow = true;
      const nose = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.1, 14), noseMat);
      nose.position.set(x, 0.67, -0.22);
      const flame = new THREE.Mesh(
        new THREE.ConeGeometry(0.05, 0.1, 10),
        new THREE.MeshStandardMaterial({
          color: '#F59E0B',
          emissive: '#F59E0B',
          emissiveIntensity: 0.6,
        })
      );
      flame.rotation.x = Math.PI;
      flame.position.set(x, 0.3, -0.22);
      bodyGroup.add(tank, nose, flame);
    });
  } else if (config.backpack === 'science') {
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 0.32, 0.16),
      new THREE.MeshStandardMaterial({ color: '#0EA5E9', roughness: 0.45 })
    );
    pack.position.set(0, 0.48, -0.22);
    pack.castShadow = true;
    bodyGroup.add(pack);
  } else if (config.backpack === 'satchel') {
    const bag = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.24, 0.14),
      new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.7 })
    );
    bag.position.set(-0.08, 0.42, -0.21);
    bag.castShadow = true;
    bodyGroup.add(bag);
  }

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.87, 0);
  bodyGroup.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 24, 24), skinMat);
  head.scale.set(1.04, 0.98, 1.0);
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.055, 12, 12);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.26, 0, 0);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.26, 0, 0);
  headGroup.add(leftEar, rightEar);

  // Eyes
  const eyeGeo = new THREE.SphereGeometry(0.036, 12, 12);
  const leftEye = new THREE.Mesh(eyeGeo, darkMat);
  leftEye.position.set(-0.095, 0.02, 0.235);
  const rightEye = new THREE.Mesh(eyeGeo, darkMat);
  rightEye.position.set(0.095, 0.02, 0.235);
  headGroup.add(leftEye, rightEye);

  const shineGeo = new THREE.SphereGeometry(0.013, 8, 8);
  const ls = new THREE.Mesh(shineGeo, whiteMat);
  ls.position.set(-0.085, 0.033, 0.265);
  const rs = new THREE.Mesh(shineGeo, whiteMat);
  rs.position.set(0.105, 0.033, 0.265);
  headGroup.add(ls, rs);

  // Cheeks
  const cheekMat = new THREE.MeshStandardMaterial({
    color: '#FB7185',
    roughness: 0.8,
  });
  const cheekGeo = new THREE.SphereGeometry(0.038, 10, 10);
  const lc = new THREE.Mesh(cheekGeo, cheekMat);
  lc.scale.set(1.2, 0.7, 0.5);
  lc.position.set(-0.15, -0.05, 0.21);
  const rc = new THREE.Mesh(cheekGeo, cheekMat);
  rc.scale.set(1.2, 0.7, 0.5);
  rc.position.set(0.15, -0.05, 0.21);
  headGroup.add(lc, rc);

  // Cute Smile
  const smile = new THREE.Mesh(
    new THREE.TorusGeometry(0.055, 0.014, 8, 16, Math.PI),
    darkMat
  );
  smile.rotation.z = Math.PI;
  smile.position.set(0, -0.06, 0.235);
  headGroup.add(smile);

  // Hair Crown Base
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.275, 22, 18, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.rotation.x = -0.25;
  hairCap.position.y = 0.02;
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  if (config.hairStyle === 'wavy') {
    const backHair = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.38, 16, 1, false, Math.PI * 0.55, Math.PI * 0.9),
      hairMat
    );
    backHair.position.set(0, -0.14, -0.05);
    headGroup.add(backHair);
  } else if (config.hairStyle === 'bob') {
    const bobHair = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.29, 0.24, 18, 1, false, Math.PI * 0.5, Math.PI),
      hairMat
    );
    bobHair.position.set(0, -0.08, -0.04);
    headGroup.add(bobHair);
  } else if (config.hairStyle === 'pigtails') {
    const tailGeo = new THREE.CapsuleGeometry(0.08, 0.2, 6, 12);
    const lTail = new THREE.Mesh(tailGeo, hairMat);
    lTail.position.set(-0.29, -0.06, -0.02);
    lTail.rotation.z = 0.3;
    const rTail = new THREE.Mesh(tailGeo, hairMat);
    rTail.position.set(0.29, -0.06, -0.02);
    rTail.rotation.z = -0.3;
    const tieMat = new THREE.MeshStandardMaterial({ color: '#F43F5E', roughness: 0.4 });
    const lTie = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), tieMat);
    lTie.position.set(-0.26, 0.06, -0.01);
    const rTie = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 10), tieMat);
    rTie.position.set(0.26, 0.06, -0.01);
    headGroup.add(lTail, rTail, lTie, rTie);
  } else if (config.hairStyle === 'buns') {
    const bunGeo = new THREE.SphereGeometry(0.11, 14, 14);
    const lBun = new THREE.Mesh(bunGeo, hairMat);
    lBun.position.set(-0.22, 0.22, -0.03);
    const rBun = new THREE.Mesh(bunGeo, hairMat);
    rBun.position.set(0.22, 0.22, -0.03);
    headGroup.add(lBun, rBun);
  } else if (config.hairStyle === 'curly') {
    const puffOffsets = [
      [-0.2, 0.16, 0],
      [0.2, 0.16, 0],
      [0, 0.26, 0.02],
      [-0.12, 0.23, 0.08],
      [0.12, 0.23, 0.08],
      [0, 0.2, -0.14],
    ];
    puffOffsets.forEach(([x, y, z]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 12), hairMat);
      puff.position.set(x, y, z);
      headGroup.add(puff);
    });
  } else if (config.hairStyle === 'spiky') {
    const spikeGeo = new THREE.ConeGeometry(0.065, 0.18, 8);
    const spikePos = [
      [0, 0.3, 0.06, 0.2, 0],
      [-0.12, 0.27, 0.05, 0.2, 0.45],
      [0.12, 0.27, 0.05, 0.2, -0.45],
      [-0.07, 0.29, -0.07, -0.2, 0.2],
      [0.07, 0.29, -0.07, -0.2, -0.2],
    ];
    spikePos.forEach(([x, y, z, rx, rz]) => {
      const spike = new THREE.Mesh(spikeGeo, hairMat);
      spike.position.set(x, y, z);
      spike.rotation.set(rx, 0, rz);
      headGroup.add(spike);
    });
  }

  // Glasses
  if (config.glasses !== 'none') {
    const frameColor =
      config.glasses === 'goggles'
        ? '#0284C7'
        : config.glasses === 'star'
        ? '#DB2777'
        : '#1E293B';
    const frameMat = new THREE.MeshStandardMaterial({
      color: frameColor,
      roughness: 0.3,
      metalness: 0.4,
    });
    const lensMat = new THREE.MeshStandardMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.45,
      roughness: 0.1,
    });

    const ringGeo =
      config.glasses === 'goggles'
        ? new THREE.TorusGeometry(0.072, 0.018, 8, 18)
        : new THREE.TorusGeometry(0.062, 0.012, 8, 18);
    const lFrame = new THREE.Mesh(ringGeo, frameMat);
    lFrame.position.set(-0.095, 0.02, 0.255);
    const rFrame = new THREE.Mesh(ringGeo, frameMat);
    rFrame.position.set(0.095, 0.02, 0.255);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.015, 0.015), frameMat);
    bridge.position.set(0, 0.025, 0.258);
    headGroup.add(lFrame, rFrame, bridge);

    if (config.glasses === 'goggles') {
      const lensGeo = new THREE.CircleGeometry(0.064, 16);
      const ll = new THREE.Mesh(lensGeo, lensMat);
      ll.position.set(-0.095, 0.02, 0.252);
      const rl = new THREE.Mesh(lensGeo, lensMat);
      rl.position.set(0.095, 0.02, 0.252);
      headGroup.add(ll, rl);
    }
  }

  // Hats
  if (config.hat === 'cap') {
    const capMat = new THREE.MeshStandardMaterial({ color: '#0284C7', roughness: 0.55 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.275, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.45),
      capMat
    );
    dome.position.y = 0.06;
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.24, 0.025, 18, 1, false, -Math.PI * 0.4, Math.PI * 0.8),
      new THREE.MeshStandardMaterial({ color: '#0369A1', roughness: 0.5 })
    );
    brim.position.set(0, 0.14, 0.12);
    headGroup.add(dome, brim);
  } else if (config.hat === 'grad') {
    const gradMat = new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.6 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.1, 18), gradMat);
    base.position.y = 0.23;
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.46), gradMat);
    board.position.y = 0.29;
    board.rotation.y = Math.PI / 4;
    const tassel = new THREE.Mesh(
      new THREE.SphereGeometry(0.04, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.3 })
    );
    tassel.position.set(0.22, 0.24, 0.1);
    headGroup.add(base, board, tassel);
  } else if (config.hat === 'beanie') {
    const beanieMat = new THREE.MeshStandardMaterial({ color: '#EA580C', roughness: 0.8 });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.28, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.48),
      beanieMat
    );
    dome.position.y = 0.06;
    const pom = new THREE.Mesh(
      new THREE.SphereGeometry(0.07, 12, 12),
      new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.7 })
    );
    pom.position.y = 0.36;
    headGroup.add(dome, pom);
  } else if (config.hat === 'bow') {
    const bowMat = new THREE.MeshStandardMaterial({ color: '#EC4899', roughness: 0.45 });
    const knot = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 10, 10),
      new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.35 })
    );
    knot.position.set(0.16, 0.24, 0.05);
    const lLoop = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 10), bowMat);
    lLoop.rotation.z = -Math.PI / 2;
    lLoop.position.set(0.09, 0.25, 0.05);
    const rLoop = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.12, 10), bowMat);
    rLoop.rotation.z = Math.PI / 2;
    rLoop.position.set(0.23, 0.25, 0.05);
    headGroup.add(knot, lLoop, rLoop);
  }

  return root;
}

export function disposeObject3D(obj: THREE.Object3D) {
  obj.traverse((child) => {
    if (child instanceof THREE.Mesh) {
      child.geometry?.dispose();
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m) => {
        if (!m) return;
        if ('map' in m && m.map) {
          (m.map as THREE.Texture).dispose();
        }
        m.dispose();
      });
    }
  });
}
