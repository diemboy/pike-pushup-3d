/**
 * Guías visuales 3D biomecánicas:
 * 1) Triángulo de apoyo en el suelo (Manos + Punto objetivo de la cabeza).
 * 2) Líneas verticales de antebrazo (Codo sobre muñeca).
 * 3) Proyección de la cabeza al suelo.
 */
(function () {
  window.createGuides = function (scene) {
    const group = new THREE.Group();
    scene.add(group);

    const triMat = new THREE.LineBasicMaterial({
      color: 0xe07a5f,
      transparent: true,
      opacity: 0.75
    });

    const forearmMat = new THREE.LineBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.7
    });

    // Triángulo en el suelo
    const triGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3(),
      new THREE.Vector3()
    ]);
    const triLine = new THREE.Line(triGeo, triMat);
    group.add(triLine);

    // Marcador circular donde baja la cabeza
    const ringGeo = new THREE.RingGeometry(0.045, 0.065, 32);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xe07a5f,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide
    });
    const headTargetRing = new THREE.Mesh(ringGeo, ringMat);
    group.add(headTargetRing);

    // Líneas de alineación codo -> muñeca
    const alignGeoL = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3()
    ]);
    const alignGeoR = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(),
      new THREE.Vector3()
    ]);
    const alignLineL = new THREE.Line(alignGeoL, forearmMat);
    const alignLineR = new THREE.Line(alignGeoR, forearmMat);
    group.add(alignLineL, alignLineR);

    function update(poseState, visible) {
      group.visible = visible;
      if (!visible) return;

      const pL = new THREE.Vector3(poseState.wristL.x, 0.006, poseState.wristL.z);
      const pR = new THREE.Vector3(poseState.wristR.x, 0.006, poseState.wristR.z);
      const pH = poseState.headTargetFloor;

      const triPos = triGeo.attributes.position;
      triPos.setXYZ(0, pL.x, pL.y, pL.z);
      triPos.setXYZ(1, pR.x, pR.y, pR.z);
      triPos.setXYZ(2, pH.x, pH.y, pH.z);
      triPos.setXYZ(3, pL.x, pL.y, pL.z);
      triPos.needsUpdate = true;

      headTargetRing.position.copy(pH);

      // Proyección vertical desde el codo hasta el suelo para ver apilamiento sobre la muñeca
      const aL = alignGeoL.attributes.position;
      aL.setXYZ(0, poseState.elbowL.x, poseState.elbowL.y, poseState.elbowL.z);
      aL.setXYZ(1, poseState.elbowL.x, 0.006, poseState.elbowL.z);
      aL.needsUpdate = true;

      const aR = alignGeoR.attributes.position;
      aR.setXYZ(0, poseState.elbowR.x, poseState.elbowR.y, poseState.elbowR.z);
      aR.setXYZ(1, poseState.elbowR.x, 0.006, poseState.elbowR.z);
      aR.needsUpdate = true;
    }

    return { update };
  };
})();
