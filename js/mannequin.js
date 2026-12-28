/**
 * Maniquí 3D articulado con cinemática inversa analítica de 2 huesos
 * para garantizar que manos y pies permanezcan apoyados sin estiramientos.
 */
(function () {
  const UPPER_ARM = 0.29;
  const FOREARM = 0.27;
  const TORSO_LEN = 0.48;
  const THIGH_LEN = 0.44;
  const SHIN_LEN = 0.44;

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  /**
   * Resuelve IK de 2 huesos en 3D dado inicio (A), fin (B), longitudes L1, L2 y vector polo.
   */
  function solveTwoBoneIK(A, B, L1, L2, poleDir) {
    const AB = new THREE.Vector3().subVectors(B, A);
    let dist = AB.length();
    const maxDist = L1 + L2 - 0.002;
    const minDist = Math.abs(L1 - L2) + 0.002;
    dist = Math.max(minDist, Math.min(maxDist, dist));

    const dir = AB.clone().normalize();

    // Ley de cosenos para el ángulo en A
    const cosAngle = Math.max(
      -1,
      Math.min(1, (L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist))
    );
    const sinAngle = Math.sqrt(Math.max(0, 1 - cosAngle * cosAngle));

    // Ortogonalizar poleDir respecto a dir
    const pole = poleDir.clone().sub(dir.clone().multiplyScalar(poleDir.dot(dir)));
    if (pole.lengthSq() < 1e-6) {
      pole.set(0, 1, 0);
    }
    pole.normalize();

    const mid = A.clone()
      .addScaledVector(dir, L1 * cosAngle)
      .addScaledVector(pole, L1 * sinAngle);

    return mid;
  }

  function createLimbMesh(radiusTop, radiusBottom, material) {
    const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, 1, 16);
    const mesh = new THREE.Mesh(geo, material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }

  function orientLimb(mesh, p1, p2) {
    const mid = new THREE.Vector3().addVectors(p1, p2).multiplyScalar(0.5);
    const dir = new THREE.Vector3().subVectors(p2, p1);
    const len = dir.length();
    mesh.position.copy(mid);
    mesh.scale.set(1, len, 1);
    if (len > 1e-5) {
      mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    }
  }

  window.createMannequin = function (scene) {
    const group = new THREE.Group();
    scene.add(group);

    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xd8d6d0,
      roughness: 0.55,
      metalness: 0.05
    });

    const accentMat = new THREE.MeshStandardMaterial({
      color: 0xe07a5f,
      roughness: 0.4,
      metalness: 0.1
    });

    const darkMat = new THREE.MeshStandardMaterial({
      color: 0x3b4252,
      roughness: 0.65,
      metalness: 0.05
    });

    const propMat = new THREE.MeshStandardMaterial({
      color: 0x262b36,
      roughness: 0.75,
      metalness: 0.1
    });

    const wallMat = new THREE.MeshStandardMaterial({
      color: 0x94a3b8,
      transparent: true,
      opacity: 0.14,
      roughness: 0.4,
      side: THREE.DoubleSide
    });

    // Cajón para Pies Elevados (Nivel 2)
    const boxGeo = new THREE.BoxGeometry(0.66, 0.42, 0.48);
    const plyoBox = new THREE.Mesh(boxGeo, propMat);
    plyoBox.position.set(0, 0.21, -0.62);
    plyoBox.castShadow = true;
    plyoBox.receiveShadow = true;
    plyoBox.visible = false;
    group.add(plyoBox);

    // Pared translúcida para Paro de Mano (Nivel 3)
    const wallGeo = new THREE.BoxGeometry(1.5, 2.3, 0.04);
    const wallMesh = new THREE.Mesh(wallGeo, wallMat);
    wallMesh.position.set(0, 1.15, -0.16);
    wallMesh.visible = false;
    group.add(wallMesh);

    // Cabeza y cuello
    const headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.105, 24, 24), bodyMat);
    headMesh.castShadow = true;
    group.add(headMesh);

    const neckMesh = createLimbMesh(0.042, 0.048, bodyMat);
    group.add(neckMesh);

    // Torso (pecho + cintura)
    const torsoMesh = createLimbMesh(0.115, 0.088, bodyMat);
    group.add(torsoMesh);

    const pelvisMesh = new THREE.Mesh(new THREE.SphereGeometry(0.092, 20, 20), darkMat);
    pelvisMesh.scale.set(1.25, 0.85, 0.9);
    pelvisMesh.castShadow = true;
    group.add(pelvisMesh);

    const chestMesh = new THREE.Mesh(new THREE.SphereGeometry(0.115, 20, 20), bodyMat);
    chestMesh.scale.set(1.28, 0.85, 0.85);
    chestMesh.castShadow = true;
    group.add(chestMesh);

    // Articulaciones y extremidades
    function makeJoint(radius, mat) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(radius, 18, 18), mat);
      m.castShadow = true;
      return m;
    }

    const joints = {
      shoulderL: makeJoint(0.052, accentMat),
      shoulderR: makeJoint(0.052, accentMat),
      elbowL: makeJoint(0.04, accentMat),
      elbowR: makeJoint(0.04, accentMat),
      wristL: makeJoint(0.032, accentMat),
      wristR: makeJoint(0.032, accentMat),
      hipL: makeJoint(0.048, darkMat),
      hipR: makeJoint(0.048, darkMat),
      kneeL: makeJoint(0.042, bodyMat),
      kneeR: makeJoint(0.042, bodyMat),
      ankleL: makeJoint(0.032, darkMat),
      ankleR: makeJoint(0.032, darkMat)
    };
    Object.values(joints).forEach((j) => group.add(j));

    const limbs = {
      upperArmL: createLimbMesh(0.042, 0.036, bodyMat),
      upperArmR: createLimbMesh(0.042, 0.036, bodyMat),
      forearmL: createLimbMesh(0.035, 0.028, bodyMat),
      forearmR: createLimbMesh(0.035, 0.028, bodyMat),
      thighL: createLimbMesh(0.062, 0.046, darkMat),
      thighR: createLimbMesh(0.062, 0.046, darkMat),
      shinL: createLimbMesh(0.044, 0.03, bodyMat),
      shinR: createLimbMesh(0.044, 0.03, bodyMat)
    };
    Object.values(limbs).forEach((l) => group.add(l));

    // Manos y pies simples
    const handGeo = new THREE.BoxGeometry(0.08, 0.024, 0.14);
    const handL = new THREE.Mesh(handGeo, bodyMat);
    const handR = new THREE.Mesh(handGeo, bodyMat);
    handL.castShadow = true;
    handR.castShadow = true;
    group.add(handL, handR);

    const footGeo = new THREE.BoxGeometry(0.075, 0.04, 0.16);
    const footL = new THREE.Mesh(footGeo, darkMat);
    const footR = new THREE.Mesh(footGeo, darkMat);
    footL.castShadow = true;
    footR.castShadow = true;
    group.add(footL, footR);

    // Datos clave de la pose actual (para compartir con guías 3D)
    const poseState = {
      wristL: new THREE.Vector3(),
      wristR: new THREE.Vector3(),
      elbowL: new THREE.Vector3(),
      elbowR: new THREE.Vector3(),
      shoulderL: new THREE.Vector3(),
      shoulderR: new THREE.Vector3(),
      headPos: new THREE.Vector3(),
      headTargetFloor: new THREE.Vector3(0, 0.005, 0.56)
    };

    function getDepthFactor(t) {
      // t in [0..1]: 0..0.18 pausa arriba, 0.18..0.48 descenso, 0.48..0.62 pausa fondo, 0.62..0.92 subida, 0.92..1 pausa arriba
      if (t < 0.18) return 0;
      if (t < 0.48) return smoothstep(0.18, 0.48, t);
      if (t < 0.62) return 1;
      if (t < 0.92) return 1 - smoothstep(0.62, 0.92, t);
      return 0;
    }

    function update(levelIndex, t) {
      group.position.set(0, 0, 0);
      group.rotation.y = 0;
      plyoBox.visible = levelIndex === 2;
      wallMesh.visible = levelIndex === 3;

      const depth = levelIndex === 0 ? 0 : getDepthFactor(t);
      const breathPush = levelIndex === 0 ? Math.sin(t * Math.PI * 2) * 0.015 : 0;

      // Posición de muñecas (siempre plantadas en el suelo)
      const handZ = levelIndex === 3 ? 0.22 : 0.25;
      const wristL = new THREE.Vector3(-0.22, 0.025, handZ);
      const wristR = new THREE.Vector3(0.22, 0.025, handZ);

      let shoulderCenter, hipCenter, ankleL, ankleR;

      if (levelIndex === 0) {
        // Nivel 1: Pike Hold (isométrico con empuje escapular sutil)
        shoulderCenter = new THREE.Vector3(0, 0.565 + breathPush, 0.21);
        hipCenter = new THREE.Vector3(0, 0.85, -0.15);
        ankleL = new THREE.Vector3(-0.14, 0.05, -0.48);
        ankleR = new THREE.Vector3(0.14, 0.05, -0.48);
      } else if (levelIndex === 1) {
        // Nivel 2: Pike Push-Up estándar
        shoulderCenter = new THREE.Vector3(
          0,
          lerp(0.56, 0.27, depth),
          lerp(0.21, 0.50, depth)
        );
        hipCenter = new THREE.Vector3(
          0,
          lerp(0.85, 0.65, depth),
          lerp(-0.15, 0.16, depth)
        );
        ankleL = new THREE.Vector3(-0.14, 0.05, -0.48);
        ankleR = new THREE.Vector3(0.14, 0.05, -0.48);
      } else if (levelIndex === 2) {
        // Nivel 3: Pike Push-Up Elevado (pies sobre cajón)
        shoulderCenter = new THREE.Vector3(
          0,
          lerp(0.565, 0.275, depth),
          lerp(0.22, 0.50, depth)
        );
        hipCenter = new THREE.Vector3(
          0,
          lerp(1.02, 0.74, depth),
          lerp(0.06, 0.32, depth)
        );
        ankleL = new THREE.Vector3(-0.14, 0.46, -0.54);
        ankleR = new THREE.Vector3(0.14, 0.46, -0.54);
      } else {
        // Nivel 4: Wall Handstand Push-Up (Paro de mano contra pared)
        shoulderCenter = new THREE.Vector3(
          0,
          lerp(0.565, 0.27, depth),
          lerp(0.19, 0.46, depth)
        );
        hipCenter = new THREE.Vector3(
          0,
          lerp(1.04, 0.74, depth),
          lerp(0.06, 0.24, depth)
        );
        const ankleY = lerp(1.86, 1.54, depth);
        ankleL = new THREE.Vector3(-0.11, ankleY, -0.09);
        ankleR = new THREE.Vector3(0.11, ankleY, -0.09);
      }

      // Mantener longitud constante del torso desde shoulderCenter hacia hipCenter
      const torsoDir = new THREE.Vector3().subVectors(hipCenter, shoulderCenter).normalize();
      hipCenter.copy(shoulderCenter).addScaledVector(torsoDir, TORSO_LEN);

      const shoulderL = shoulderCenter.clone().add(new THREE.Vector3(-0.19, 0, 0));
      const shoulderR = shoulderCenter.clone().add(new THREE.Vector3(0.19, 0, 0));

      const hipL = hipCenter.clone().add(new THREE.Vector3(-0.11, 0, 0));
      const hipR = hipCenter.clone().add(new THREE.Vector3(0.11, 0, 0));

      // Pole vectors para codos: hacia atrás (-Z) y ligeramente afuera (±X) -> ~45° tuck!
      const elbowPoleL = new THREE.Vector3(-0.55, 0.05, -0.85);
      const elbowPoleR = new THREE.Vector3(0.55, 0.05, -0.85);

      const elbowL = solveTwoBoneIK(shoulderL, wristL, UPPER_ARM, FOREARM, elbowPoleL);
      const elbowR = solveTwoBoneIK(shoulderR, wristR, UPPER_ARM, FOREARM, elbowPoleR);

      // Pole vectors para rodillas: hacia adelante (+Z)
      const kneePole = new THREE.Vector3(0, 0.2, 1);
      const kneeL = solveTwoBoneIK(hipL, ankleL, THIGH_LEN, SHIN_LEN, kneePole);
      const kneeR = solveTwoBoneIK(hipR, ankleR, THIGH_LEN, SHIN_LEN, kneePole);

      // Cabeza alineada con el torso (mirada neutra)
      const neckEnd = shoulderCenter.clone().addScaledVector(torsoDir, -0.11);
      const headPos = shoulderCenter.clone().addScaledVector(torsoDir, -0.21);
      // En descenso profundo, evitar que la cabeza atraviese el suelo
      if (headPos.y < 0.115) {
        headPos.y = 0.115;
      }

      // Actualizar mallas
      chestMesh.position.copy(shoulderCenter).addScaledVector(torsoDir, 0.04);
      pelvisMesh.position.copy(hipCenter);
      orientLimb(torsoMesh, shoulderCenter, hipCenter);
      orientLimb(neckMesh, shoulderCenter, neckEnd);
      headMesh.position.copy(headPos);

      joints.shoulderL.position.copy(shoulderL);
      joints.shoulderR.position.copy(shoulderR);
      joints.elbowL.position.copy(elbowL);
      joints.elbowR.position.copy(elbowR);
      joints.wristL.position.copy(wristL);
      joints.wristR.position.copy(wristR);
      joints.hipL.position.copy(hipL);
      joints.hipR.position.copy(hipR);
      joints.kneeL.position.copy(kneeL);
      joints.kneeR.position.copy(kneeR);
      joints.ankleL.position.copy(ankleL);
      joints.ankleR.position.copy(ankleR);

      orientLimb(limbs.upperArmL, shoulderL, elbowL);
      orientLimb(limbs.upperArmR, shoulderR, elbowR);
      orientLimb(limbs.forearmL, elbowL, wristL);
      orientLimb(limbs.forearmR, elbowR, wristR);
      orientLimb(limbs.thighL, hipL, kneeL);
      orientLimb(limbs.thighR, hipR, kneeR);
      orientLimb(limbs.shinL, kneeL, ankleL);
      orientLimb(limbs.shinR, kneeR, ankleR);

      handL.position.set(wristL.x, 0.012, wristL.z + 0.055);
      handR.position.set(wristR.x, 0.012, wristR.z + 0.055);

      if (levelIndex === 3) {
        footL.position.set(ankleL.x, ankleL.y + 0.04, ankleL.z - 0.03);
        footR.position.set(ankleR.x, ankleR.y + 0.04, ankleR.z - 0.03);
        footL.rotation.x = Math.PI * 0.45;
        footR.rotation.x = Math.PI * 0.45;
      } else if (levelIndex === 2) {
        footL.position.set(ankleL.x, 0.44, ankleL.z - 0.06);
        footR.position.set(ankleR.x, 0.44, ankleR.z - 0.06);
        footL.rotation.x = 0.25;
        footR.rotation.x = 0.25;
      } else {
        footL.position.set(ankleL.x, 0.02, ankleL.z - 0.06);
        footR.position.set(ankleR.x, 0.02, ankleR.z - 0.06);
        footL.rotation.x = 0.35;
        footR.rotation.x = 0.35;
      }

      poseState.wristL.copy(wristL);
      poseState.wristR.copy(wristR);
      poseState.elbowL.copy(elbowL);
      poseState.elbowR.copy(elbowR);
      poseState.shoulderL.copy(shoulderL);
      poseState.shoulderR.copy(shoulderR);
      poseState.headPos.copy(headPos);
      poseState.headTargetFloor.set(0, 0.006, handZ + 0.31);
    }

    function updateLocomotion(pos, yaw, speedNorm, isGrounded, velY, walkPhase) {
      plyoBox.visible = false;
      wallMesh.visible = false;

      group.position.set(pos.x, pos.y, pos.z);
      group.rotation.y = yaw;

      const stride = isGrounded ? speedNorm : 0.35;
      const bounce = isGrounded ? Math.abs(Math.sin(walkPhase)) * 0.04 * speedNorm : 0;
      const lean = 0.04 + speedNorm * 0.22;

      const hipCenter = new THREE.Vector3(0, 0.87 + bounce, 0);
      const shoulderCenter = new THREE.Vector3(
        0,
        hipCenter.y + Math.cos(lean) * TORSO_LEN,
        Math.sin(lean) * TORSO_LEN
      );

      const shoulderL = shoulderCenter.clone().add(new THREE.Vector3(-0.19, 0, 0));
      const shoulderR = shoulderCenter.clone().add(new THREE.Vector3(0.19, 0, 0));
      const hipL = hipCenter.clone().add(new THREE.Vector3(-0.11, 0, 0));
      const hipR = hipCenter.clone().add(new THREE.Vector3(0.11, 0, 0));

      // Piernas: zancada alterna y elevación del pie
      const swingL = Math.sin(walkPhase);
      const swingR = -swingL;

      let ankleL, ankleR;
      if (!isGrounded) {
        const tuck = Math.max(-0.08, Math.min(0.18, velY * 0.025));
        ankleL = new THREE.Vector3(-0.11, 0.14 + Math.max(0, tuck), 0.14);
        ankleR = new THREE.Vector3(0.11, 0.08 + Math.max(0, tuck), -0.1);
      } else {
        const strideZ = 0.34 * stride;
        const liftL = Math.max(0, swingL) * 0.18 * stride;
        const liftR = Math.max(0, swingR) * 0.18 * stride;
        ankleL = new THREE.Vector3(-0.11, 0.04 + liftL, swingL * strideZ);
        ankleR = new THREE.Vector3(0.11, 0.04 + liftR, swingR * strideZ);
      }

      const kneePole = new THREE.Vector3(0, 0.12, 1);
      const kneeL = solveTwoBoneIK(hipL, ankleL, THIGH_LEN, SHIN_LEN, kneePole);
      const kneeR = solveTwoBoneIK(hipR, ankleR, THIGH_LEN, SHIN_LEN, kneePole);

      // Brazos: balanceo opuesto a las piernas
      const armReachZ = 0.28 * stride;
      const armLiftY = isGrounded ? 0.06 * speedNorm : 0.24;
      const wristL = new THREE.Vector3(
        -0.23,
        shoulderL.y - 0.48 + armLiftY + Math.max(0, -swingL) * 0.12 * stride,
        shoulderL.z - swingL * armReachZ
      );
      const wristR = new THREE.Vector3(
        0.23,
        shoulderR.y - 0.48 + armLiftY + Math.max(0, -swingR) * 0.12 * stride,
        shoulderR.z - swingR * armReachZ
      );

      const elbowPoleL = new THREE.Vector3(-0.22, -0.05, -0.95);
      const elbowPoleR = new THREE.Vector3(0.22, -0.05, -0.95);
      const elbowL = solveTwoBoneIK(shoulderL, wristL, UPPER_ARM, FOREARM, elbowPoleL);
      const elbowR = solveTwoBoneIK(shoulderR, wristR, UPPER_ARM, FOREARM, elbowPoleR);

      const neckEnd = shoulderCenter.clone().add(new THREE.Vector3(0, 0.1, 0.02));
      const headPos = shoulderCenter.clone().add(new THREE.Vector3(0, 0.2, 0.03));

      chestMesh.position.copy(shoulderCenter).add(new THREE.Vector3(0, -0.04, 0));
      pelvisMesh.position.copy(hipCenter);
      orientLimb(torsoMesh, hipCenter, shoulderCenter);
      orientLimb(neckMesh, shoulderCenter, neckEnd);
      headMesh.position.copy(headPos);

      joints.shoulderL.position.copy(shoulderL);
      joints.shoulderR.position.copy(shoulderR);
      joints.elbowL.position.copy(elbowL);
      joints.elbowR.position.copy(elbowR);
      joints.wristL.position.copy(wristL);
      joints.wristR.position.copy(wristR);
      joints.hipL.position.copy(hipL);
      joints.hipR.position.copy(hipR);
      joints.kneeL.position.copy(kneeL);
      joints.kneeR.position.copy(kneeR);
      joints.ankleL.position.copy(ankleL);
      joints.ankleR.position.copy(ankleR);

      orientLimb(limbs.upperArmL, shoulderL, elbowL);
      orientLimb(limbs.upperArmR, shoulderR, elbowR);
      orientLimb(limbs.forearmL, elbowL, wristL);
      orientLimb(limbs.forearmR, elbowR, wristR);
      orientLimb(limbs.thighL, hipL, kneeL);
      orientLimb(limbs.thighR, hipR, kneeR);
      orientLimb(limbs.shinL, kneeL, ankleL);
      orientLimb(limbs.shinR, kneeR, ankleR);

      handL.position.set(wristL.x, wristL.y - 0.04, wristL.z);
      handR.position.set(wristR.x, wristR.y - 0.04, wristR.z);

      footL.position.set(ankleL.x, ankleL.y - 0.02, ankleL.z + 0.05);
      footR.position.set(ankleR.x, ankleR.y - 0.02, ankleR.z + 0.05);
      footL.rotation.x = 0;
      footR.rotation.x = 0;
    }

    function setTheme(isLight) {
      bodyMat.color.setHex(isLight ? 0xe6e4de : 0xd8d6d0);
      darkMat.color.setHex(isLight ? 0x334155 : 0x3b4252);
      propMat.color.setHex(isLight ? 0xcbd5e1 : 0x262b36);
    }

    return {
      update,
      updateLocomotion,
      setTheme,
      poseState
    };
  };
})();
