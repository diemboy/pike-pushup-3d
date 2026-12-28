/**
 * Circuito de parkour 3D con 2 niveles para el modo "5. Explorar 3D".
 * Nivel 1: Plataformas cian (7 pasos).
 * Nivel 2: Plataformas amarillas (8 pasos, mayor reto).
 */
(function () {
  const COURSES = [
    {
      name: "Circuito 1 · Cian",
      trimColor: 0x38bdf8,
      blockDark: 0x1e2430,
      blockLight: 0xdbe2ec,
      platforms: [
        { x: 0, z: 2.2, w: 1.6, h: 0.5, d: 1.4 },
        { x: 0, z: 4.4, w: 1.4, h: 1.0, d: 1.4 },
        { x: 2.1, z: 5.2, w: 1.4, h: 1.5, d: 1.4 },
        { x: 4.4, z: 3.6, w: 1.35, h: 1.8, d: 1.35 },
        { x: 4.4, z: 1.1, w: 0.9, h: 2.2, d: 1.8 },
        { x: 2.4, z: -0.8, w: 1.4, h: 2.6, d: 1.4 },
        { x: 0, z: -2.5, w: 1.9, h: 3.0, d: 1.9, isGoal: true }
      ]
    },
    {
      name: "Circuito 2 · Amarillo",
      trimColor: 0xfacc15,
      blockDark: 0x715a12,
      blockLight: 0xfef08a,
      platforms: [
        { x: 0, z: 2.3, w: 1.4, h: 0.65, d: 1.3 },
        { x: -1.9, z: 4.1, w: 1.25, h: 1.25, d: 1.25 },
        { x: -1.9, z: 6.4, w: 0.85, h: 1.75, d: 1.6 },
        { x: 0.3, z: 7.4, w: 1.2, h: 2.25, d: 1.2 },
        { x: 2.6, z: 6.2, w: 1.2, h: 2.75, d: 1.2 },
        { x: 3.4, z: 3.7, w: 0.8, h: 3.2, d: 1.7 },
        { x: 1.5, z: 1.4, w: 1.2, h: 3.6, d: 1.2 },
        { x: 0, z: -1.2, w: 1.8, h: 4.0, d: 1.8, isGoal: true }
      ]
    }
  ];

  window.createParkourCourse = function (scene) {
    const group = new THREE.Group();
    group.visible = false;
    scene.add(group);

    let currentLevel = 0;
    let isLightTheme = false;
    let platforms = [];
    let beacon = null;
    let goalTopY = 3.0;

    const blockMat = new THREE.MeshStandardMaterial({
      color: COURSES[0].blockDark,
      roughness: 0.72,
      metalness: 0.08
    });

    const trimMat = new THREE.MeshStandardMaterial({
      color: COURSES[0].trimColor,
      roughness: 0.38,
      metalness: 0.15
    });

    const goalTrimMat = new THREE.MeshStandardMaterial({
      color: 0xe07a5f,
      roughness: 0.35,
      metalness: 0.2,
      emissive: 0xe07a5f,
      emissiveIntensity: 0.28
    });

    function buildLevel(levelIdx) {
      currentLevel = Math.max(0, Math.min(COURSES.length - 1, levelIdx));
      const course = COURSES[currentLevel];

      while (group.children.length > 0) {
        group.remove(group.children[0]);
      }
      platforms = [];

      blockMat.color.setHex(isLightTheme ? course.blockLight : course.blockDark);
      trimMat.color.setHex(course.trimColor);

      course.platforms.forEach((def, idx) => {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(def.w, def.h, def.d), blockMat);
        mesh.position.set(def.x, def.h / 2, def.z);
        mesh.castShadow = true;
        mesh.receiveShadow = true;
        group.add(mesh);

        const cap = new THREE.Mesh(
          new THREE.BoxGeometry(def.w + 0.02, 0.05, def.d + 0.02),
          def.isGoal ? goalTrimMat : trimMat
        );
        cap.position.set(def.x, def.h - 0.02, def.z);
        cap.receiveShadow = true;
        group.add(cap);

        platforms.push({
          index: idx + 1,
          isGoal: !!def.isGoal,
          minX: def.x - def.w / 2,
          maxX: def.x + def.w / 2,
          minZ: def.z - def.d / 2,
          maxZ: def.z + def.d / 2,
          topY: def.h
        });
      });

      const goalDef = course.platforms[course.platforms.length - 1];
      goalTopY = goalDef.h;
      beacon = new THREE.Mesh(
        new THREE.TorusGeometry(0.42, 0.045, 16, 40),
        goalTrimMat
      );
      beacon.position.set(goalDef.x, goalDef.h + 0.85, goalDef.z);
      beacon.castShadow = true;
      group.add(beacon);
    }

    buildLevel(0);

    function setVisible(visible) {
      group.visible = visible;
    }

    function setLevel(levelIdx) {
      buildLevel(levelIdx);
    }

    function getLevel() {
      return currentLevel;
    }

    function getCourseName() {
      return COURSES[currentLevel].name;
    }

    function hasNextLevel() {
      return currentLevel < COURSES.length - 1;
    }

    function setTheme(isLight) {
      isLightTheme = isLight;
      const course = COURSES[currentLevel];
      blockMat.color.setHex(isLight ? course.blockLight : course.blockDark);
    }

    function update(elapsed) {
      if (!group.visible || !beacon) return;
      beacon.rotation.y = elapsed * 1.4;
      beacon.position.y = goalTopY + 0.85 + Math.sin(elapsed * 2.5) * 0.08;
    }

    function resolveCollisions(pos, prevY, velY) {
      const r = 0.22;
      let groundY = 0;
      let currentPlatform = null;

      for (let i = 0; i < platforms.length; i++) {
        const p = platforms[i];
        const inX = pos.x >= p.minX - r && pos.x <= p.maxX + r;
        const inZ = pos.z >= p.minZ - r && pos.z <= p.maxZ + r;

        if (inX && inZ) {
          if (pos.y < p.topY - 0.12) {
            const penLeft = pos.x - (p.minX - r);
            const penRight = p.maxX + r - pos.x;
            const penFront = pos.z - (p.minZ - r);
            const penBack = p.maxZ + r - pos.z;
            const minPen = Math.min(penLeft, penRight, penFront, penBack);

            if (minPen === penLeft) pos.x = p.minX - r;
            else if (minPen === penRight) pos.x = p.maxX + r;
            else if (minPen === penFront) pos.z = p.minZ - r;
            else pos.z = p.maxZ + r;
          } else if (prevY >= p.topY - 0.12 && velY <= 0.1) {
            if (p.topY > groundY) {
              groundY = p.topY;
              currentPlatform = p;
            }
          }
        }
      }

      return { groundY, currentPlatform };
    }

    return {
      setVisible,
      setLevel,
      getLevel,
      getCourseName,
      hasNextLevel,
      setTheme,
      update,
      resolveCollisions,
      get totalPlatforms() {
        return platforms.length;
      }
    };
  };
})();
