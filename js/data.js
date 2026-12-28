/**
 * Datos educativos y progresiones hacia el Paro de Mano (HSPU).
 * Cada nivel define su metadata, tempo y guías contextuales por fase del ciclo [0..1].
 */
window.PIKE_LEVELS = [
  {
    id: "pike-hold",
    badge: "Nivel 1 · Base",
    title: "Pike Hold (Isométrico)",
    tempo: "Isométrico 20–30s",
    breath: "Respiración nasal lenta y constante",
    goal: "3 × 20–30s apilando caderas",
    mistake: "Dejar caer los hombros hacia las orejas o doblar demasiado las rodillas.",
    phases: [
      {
        maxT: 0.35,
        name: "Alineación inicial",
        cue: "Apoya las manos al ancho de hombros y camina los pies hacia adelante elevando las caderas."
      },
      {
        maxT: 0.75,
        name: "Empuje escapular",
        cue: "Empuja el suelo con fuerza alejando los hombros de las orejas (elevación escapular)."
      },
      {
        maxT: 1.0,
        name: "Control de postura",
        cue: "Mantén la mirada entre las manos o hacia los pies, abdomen firme y talones ligeros."
      }
    ]
  },
  {
    id: "pike-pushup",
    badge: "Nivel 2 · Fundamental",
    title: "Pike Push-Up",
    tempo: "Tempo 3-1-1",
    breath: "Inhala al bajar, exhala al empujar",
    goal: "3 × 6–10 reps limpias",
    mistake: "Bajar la cabeza entre las manos o abrir los codos a 90° hacia los lados.",
    phases: [
      {
        maxT: 0.18,
        name: "Inicio en V",
        cue: "Caderas altas sobre las manos, codos bloqueados y hombros empujando el suelo."
      },
      {
        maxT: 0.48,
        name: "Descenso en triángulo",
        cue: "Lleva los hombros hacia adelante para que la cabeza baje por delante de las manos, codos a 45°."
      },
      {
        maxT: 0.62,
        name: "Punto bajo (Trípode)",
        cue: "Antebrazos completamente verticales y codos apilados sobre las muñecas. Pausa breve."
      },
      {
        maxT: 1.0,
        name: "Empuje hacia atrás",
        cue: "Empuja fuerte regresando las caderas hacia arriba y la cabeza entre los brazos."
      }
    ]
  },
  {
    id: "elevated-pike",
    badge: "Nivel 3 · Intermedio",
    title: "Pike Push-Up Elevado",
    tempo: "Tempo 3-1-1",
    breath: "Inhala al bajar, bloquea arriba",
    goal: "3 × 5–8 reps en cajón",
    mistake: "Arquear la zona lumbar al bajar o perder la verticalidad del torso.",
    phases: [
      {
        maxT: 0.18,
        name: "Torso vertical",
        cue: "Con los pies sobre el cajón, alinea muñecas, hombros y caderas casi en una línea vertical."
      },
      {
        maxT: 0.48,
        name: "Descenso controlado",
        cue: "Desplaza los hombros al frente manteniendo el abdomen contraído y los codos pegados a 45°."
      },
      {
        maxT: 0.62,
        name: "Punto bajo",
        cue: "La coronilla apunta hacia el vértice delantero del triángulo en el suelo."
      },
      {
        maxT: 1.0,
        name: "Empuje vertical",
        cue: "Extiende los codos empujando el torso hacia la vertical completa."
      }
    ]
  },
  {
    id: "wall-hspu",
    badge: "Nivel 4 · Objetivo",
    title: "Paro de Mano (HSPU)",
    tempo: "Tempo 3-1-1",
    breath: "Bloquea aire al bajar, exhala al subir",
    goal: "3 × 3–6 reps estrictas",
    mistake: "Perder la tensión del core (posición banana) o despegar los talones de la pared.",
    phases: [
      {
        maxT: 0.18,
        name: "Paro de mano activo",
        cue: "Cuerpo recto en línea (hollow body), glúteos y abdomen firmes, empujando el suelo."
      },
      {
        maxT: 0.48,
        name: "Descenso en trípode",
        cue: "Lleva la cabeza hacia adelante formando el triángulo con las manos mientras los codos van a 45°."
      },
      {
        maxT: 0.62,
        name: "Fondo controlado",
        cue: "Toca suavemente con la coronilla sin colapsar el cuello; antebrazos perpendiculares al suelo."
      },
      {
        maxT: 1.0,
        name: "Empuje a vertical",
        cue: "Empuja explosivo y regresa la cabeza entre los brazos hasta bloquear por completo."
      }
    ]
  },
  {
    id: "free-roam",
    badge: "Modo Libre · Arena 3D",
    title: "Explorar 3D",
    tempo: "WASD + Espacio",
    breath: "Shift para correr más rápido",
    goal: "Muévete y salta libremente",
    mistake: "Usa el ratón para rotar la cámara y orientar hacia dónde avanzas.",
    phases: [
      {
        maxT: 1.0,
        name: "Movimiento libre",
        cue: "Usa W A S D para caminar, mantén Shift para correr y presiona Espacio para saltar."
      }
    ]
  }
];
