/**
 * Escena principal Three.js, cámara orbital, vistas rápidas y sincronización UI.
 */
(function () {
  const canvas = document.getElementById("scene-canvas");
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0c0e12);
  scene.fog = new THREE.Fog(0x0c0e12, 4.5, 11);

  const camera = new THREE.PerspectiveCamera(42, window.innerWidth / window.innerHeight, 0.1, 30);
  camera.position.set(1.65, 1.15, 1.45);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = 0.07;
  controls.target.set(0, 0.55, 0.05);
  controls.minDistance = 0.9;
  controls.maxDistance = 4.5;
  controls.maxPolarAngle = Math.PI * 0.49;

  // Iluminación de estudio de 3 puntos
  const ambientLight = new THREE.AmbientLight(0xffffff, 0.65);
  scene.add(ambientLight);

  const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.15);
  keyLight.position.set(2.2, 3.6, 2.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 0.5;
  keyLight.shadow.camera.far = 10;
  keyLight.shadow.camera.left = -1.6;
  keyLight.shadow.camera.right = 1.6;
  keyLight.shadow.camera.top = 2.2;
  keyLight.shadow.camera.bottom = -1.2;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
  rimLight.position.set(-2.2, 1.8, -2.0);
  scene.add(rimLight);

  // Suelo minimalista con grilla sutil
  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x11141a,
    roughness: 0.92,
    metalness: 0.02
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  let gridHelper = new THREE.GridHelper(16, 32, 0x2a3140, 0x1b202b);
  gridHelper.position.y = 0.002;
  scene.add(gridHelper);

  const mannequin = window.createMannequin(scene);
  const guides = window.createGuides(scene);
  const parkour = window.createParkourCourse(scene);

  // Estado de la app
  const state = {
    levelIndex: 1,
    t: 0,
    playing: true,
    speed: 1,
    showGuides: true,
    isLight: false,
    camTargetPos: null,
    camTargetLook: null,
    roam: {
      pos: new THREE.Vector3(0, 0, 0),
      velY: 0,
      yaw: 0,
      walkPhase: 0,
      speedNorm: 0,
      isGrounded: true,
      keys: {},
      advancing: false
    }
  };

  const CAM_PRESETS = {
    free: { pos: new THREE.Vector3(1.65, 1.15, 1.45), look: new THREE.Vector3(0, 0.55, 0.05) },
    side: { pos: new THREE.Vector3(2.25, 0.72, 0.02), look: new THREE.Vector3(0, 0.58, 0.02) },
    front: { pos: new THREE.Vector3(0, 0.78, 2.15), look: new THREE.Vector3(0, 0.55, 0.15) },
    top: { pos: new THREE.Vector3(0, 2.35, 0.45), look: new THREE.Vector3(0, 0.15, 0.2) }
  };

  // Referencias DOM
  const tabBtns = document.querySelectorAll(".tab-btn");
  const speedBtns = document.querySelectorAll(".speed-btn");
  const camBtns = document.querySelectorAll(".cam-btn");
  const playPauseBtn = document.getElementById("play-pause-btn");
  const iconPlay = document.getElementById("icon-play");
  const iconPause = document.getElementById("icon-pause");
  const scrubber = document.getElementById("phase-scrubber");
  const toggleGuidesBtn = document.getElementById("toggle-guides");
  const toggleThemeBtn = document.getElementById("toggle-theme");
  const coachPanel = document.getElementById("coach-panel");
  const toggleCoachBtn = document.getElementById("toggle-coach");
  const playbackControls = document.getElementById("playback-controls");
  const roamHints = document.getElementById("roam-hints");
  const dockDivider = document.getElementById("dock-divider");
  const cameraControls = document.getElementById("camera-controls");

  const elBadge = document.getElementById("coach-level-badge");
  const elTitle = document.getElementById("coach-title");
  const elTempo = document.getElementById("coach-tempo");
  const elPhase = document.getElementById("phase-name");
  const elCue = document.getElementById("coach-cue");
  const elMistake = document.getElementById("coach-mistake");
  const elBreath = document.getElementById("coach-breath");
  const elGoal = document.getElementById("coach-goal");

  let lastPhaseName = "";

  function updateLevelUI() {
    const lvl = window.PIKE_LEVELS[state.levelIndex];
    elBadge.textContent = lvl.badge;
    elTitle.textContent = lvl.title;
    elTempo.textContent = lvl.tempo;
    elMistake.textContent = lvl.mistake;
    elBreath.textContent = lvl.breath;
    elGoal.textContent = lvl.goal;
    lastPhaseName = "";
    updatePhaseUI();
  }

  function updatePhaseUI() {
    const lvl = window.PIKE_LEVELS[state.levelIndex];
    const currentPhase =
      lvl.phases.find((p) => state.t <= p.maxT) || lvl.phases[lvl.phases.length - 1];
    if (currentPhase.name !== lastPhaseName) {
      lastPhaseName = currentPhase.name;
      elPhase.textContent = currentPhase.name;
      elCue.textContent = currentPhase.cue;
    }
  }

  function setPlaying(playing) {
    state.playing = playing;
    iconPause.classList.toggle("hidden", !playing);
    iconPlay.classList.toggle("hidden", playing);
  }

  function applyCameraPreset(camName) {
    const preset = CAM_PRESETS[camName];
    if (!preset) return;
    state.camTargetPos = preset.pos.clone();
    state.camTargetLook = preset.look.clone();
    if (state.levelIndex === 3 && camName !== "top") {
      state.camTargetPos.multiplyScalar(1.65);
      state.camTargetPos.y += 0.22;
      state.camTargetLook.y = 0.96;
    } else if (state.levelIndex === 4) {
      state.camTargetPos.set(state.roam.pos.x, state.roam.pos.y + 1.85, state.roam.pos.z - 3.2);
      state.camTargetLook.set(state.roam.pos.x, state.roam.pos.y + 0.9, state.roam.pos.z);
    }
  }

  function resetRoam(levelIdx) {
    if (typeof levelIdx === "number") {
      parkour.setLevel(levelIdx);
    }
    state.roam.pos.set(0, 0, 0);
    state.roam.velY = 0;
    state.roam.yaw = 0;
    state.roam.walkPhase = 0;
    state.roam.speedNorm = 0;
    state.roam.isGrounded = true;
    state.roam.advancing = false;
    elPhase.textContent = parkour.getCourseName();
    elGoal.textContent = "Sube las " + parkour.totalPlatforms + " plataformas";
    applyCameraPreset("free");
  }

  // Eventos UI
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      tabBtns.forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      state.levelIndex = Number(btn.dataset.level);
      state.t = 0;
      scrubber.value = 0;
      const isRoam = state.levelIndex === 4;
      playbackControls.classList.toggle("hidden", isRoam);
      roamHints.classList.toggle("hidden", !isRoam);
      dockDivider.classList.toggle("hidden", isRoam);
      cameraControls.classList.toggle("hidden", isRoam);
      toggleGuidesBtn.classList.toggle("hidden", isRoam);
      parkour.setVisible(isRoam);
      updateLevelUI();
      if (isRoam) {
        resetRoam(0);
      } else {
        const activeCam = document.querySelector(".cam-btn.active");
        if (activeCam) {
          applyCameraPreset(activeCam.dataset.cam);
        }
      }
    });
  });

  speedBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      speedBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      state.speed = Number(btn.dataset.speed);
    });
  });

  camBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      camBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      applyCameraPreset(btn.dataset.cam);
    });
  });

  controls.addEventListener("start", () => {
    // Si el usuario mueve la cámara manualmente, cancelar transición automática
    state.camTargetPos = null;
    state.camTargetLook = null;
    camBtns.forEach((b) => b.classList.toggle("active", b.dataset.cam === "free"));
  });

  playPauseBtn.addEventListener("click", () => setPlaying(!state.playing));

  window.addEventListener("keydown", (e) => {
    state.roam.keys[e.code] = true;
    if (state.levelIndex === 4) {
      if (e.code === "Space") {
        e.preventDefault();
        if (state.roam.isGrounded) {
          state.roam.velY = 6.4;
          state.roam.isGrounded = false;
        }
      } else if (e.code === "KeyR") {
        resetRoam();
      }
      return;
    }
    if (e.code === "Space" && document.activeElement !== scrubber) {
      e.preventDefault();
      setPlaying(!state.playing);
    }
  });

  window.addEventListener("keyup", (e) => {
    state.roam.keys[e.code] = false;
  });

  scrubber.addEventListener("input", () => {
    setPlaying(false);
    state.t = Number(scrubber.value) / 1000;
    updatePhaseUI();
  });

  toggleGuidesBtn.addEventListener("click", () => {
    state.showGuides = !state.showGuides;
    toggleGuidesBtn.classList.toggle("active", state.showGuides);
  });

  toggleCoachBtn.addEventListener("click", () => {
    coachPanel.classList.toggle("collapsed");
  });

  toggleThemeBtn.addEventListener("click", () => {
    state.isLight = !state.isLight;
    document.body.setAttribute("data-theme", state.isLight ? "light" : "dark");
    const bgHex = state.isLight ? 0xf4f3ef : 0x0c0e12;
    scene.background.setHex(bgHex);
    scene.fog.color.setHex(bgHex);
    floorMat.color.setHex(state.isLight ? 0xebe9e2 : 0x11141a);
    scene.remove(gridHelper);
    gridHelper = new THREE.GridHelper(
      16,
      32,
      state.isLight ? 0xcbd5e1 : 0x2a3140,
      state.isLight ? 0xe2e8f0 : 0x1b202b
    );
    gridHelper.position.y = 0.002;
    scene.add(gridHelper);
    mannequin.setTheme(state.isLight);
    parkour.setTheme(state.isLight);
  });

  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Bucle principal
  const clock = new THREE.Clock();
  const CYCLE_SECONDS = 4.6;

  updateLevelUI();

  const camForward = new THREE.Vector3();
  const camRight = new THREE.Vector3();
  const moveVec = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);

  function updateRoam(dt) {
    const r = state.roam;
    const keys = r.keys;
    const fwdInput = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const sideInput = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);
    const sprinting = !!(keys.ShiftLeft || keys.ShiftRight);

    camera.getWorldDirection(camForward);
    camForward.y = 0;
    if (camForward.lengthSq() > 1e-5) camForward.normalize();
    camRight.crossVectors(camForward, upAxis).normalize();

    moveVec.set(0, 0, 0);
    moveVec.addScaledVector(camForward, fwdInput);
    moveVec.addScaledVector(camRight, sideInput);

    const moving = moveVec.lengthSq() > 0.001;
    const targetSpeed = moving ? (sprinting ? 4.8 : 2.6) : 0;
    const targetNorm = moving ? (sprinting ? 1.0 : 0.55) : 0;
    r.speedNorm += (targetNorm - r.speedNorm) * Math.min(1, dt * 10);

    if (moving) {
      moveVec.normalize();
      const dx = moveVec.x * targetSpeed * dt;
      const dz = moveVec.z * targetSpeed * dt;
      r.pos.x = Math.max(-7.5, Math.min(7.5, r.pos.x + dx));
      r.pos.z = Math.max(-7.5, Math.min(7.5, r.pos.z + dz));

      // Mover cámara junto con el personaje para mantener seguimiento orbital
      camera.position.x += dx;
      camera.position.z += dz;
      controls.target.x += dx;
      controls.target.z += dz;

      const targetYaw = Math.atan2(moveVec.x, moveVec.z);
      let diff = targetYaw - r.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      r.yaw += diff * Math.min(1, dt * 12);

      r.walkPhase += dt * (sprinting ? 13 : 8.5);
    } else {
      r.walkPhase += dt * 1.5;
    }

    // Gravedad y salto con colisión de plataformas de parkour
    r.velY -= 18 * dt;
    const prevY = r.pos.y;
    r.pos.y += r.velY * dt;

    const { groundY, currentPlatform } = parkour.resolveCollisions(r.pos, prevY, r.velY);
    if (r.pos.y <= groundY) {
      r.pos.y = groundY;
      r.velY = 0;
      r.isGrounded = true;
      if (currentPlatform) {
        if (currentPlatform.isGoal) {
          if (parkour.hasNextLevel() && !r.advancing) {
            r.advancing = true;
            elGoal.textContent = "¡Nivel 1 completado! Cargando Nivel 2...";
            setTimeout(() => {
              if (state.levelIndex === 4) {
                resetRoam(1);
              }
            }, 1100);
          } else if (!parkour.hasNextLevel()) {
            elGoal.textContent = "¡Nivel 2 completado!";
          }
        } else if (!r.advancing) {
          elGoal.textContent = "Plataforma " + currentPlatform.index + " / " + parkour.totalPlatforms;
        }
      }
    } else {
      r.isGrounded = false;
    }

    const dy = r.pos.y - prevY;
    camera.position.y += dy * 0.65;
    controls.target.y += dy * 0.65;

    parkour.update(clock.elapsedTime);
    mannequin.updateLocomotion(r.pos, r.yaw, r.speedNorm, r.isGrounded, r.velY, r.walkPhase);
    guides.update(mannequin.poseState, false);
  }

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(clock.getDelta(), 0.05);

    if (state.camTargetPos && state.camTargetLook) {
      camera.position.lerp(state.camTargetPos, 0.08);
      controls.target.lerp(state.camTargetLook, 0.08);
      if (camera.position.distanceTo(state.camTargetPos) < 0.015) {
        state.camTargetPos = null;
        state.camTargetLook = null;
      }
    }

    if (state.levelIndex === 4) {
      updateRoam(dt);
    } else {
      if (state.playing) {
        state.t = (state.t + (dt * state.speed) / CYCLE_SECONDS) % 1;
        scrubber.value = Math.round(state.t * 1000);
        updatePhaseUI();
      }
      mannequin.update(state.levelIndex, state.t);
      guides.update(mannequin.poseState, state.showGuides);
    }

    controls.update();
    renderer.render(scene, camera);
  }

  animate();
})();
