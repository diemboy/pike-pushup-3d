# PIKE 3D — Guía Interactiva hacia el Paro de Mano

> **Versión 1.0** · Aplicación web 3D minimalista, estética y portátil para aprender la biomecánica del **Pike Push-Up** y su progresión hasta el **Paro de Mano (Handstand Push-Up)**, con un modo adicional de **Exploración y Parkour 3D**.

---

## ¿De qué trata este proyecto?

**PIKE 3D** es una herramienta visual e interactiva diseñada para entender exactamente cómo se mueve el cuerpo al entrenar fuerza vertical invertida. En lugar de depender de videos planos, te permite rotar libremente un maniquí 3D articulado, congelar cualquier instante del movimiento y visualizar las líneas de fuerza y apoyo en el suelo.

### Funcionalidades principales (v1)

1. **4 Niveles de Progresión Técnica**:
   - **1. Pike Hold (Isométrico):** Alineación de caderas sobre manos y empuje escapular.
   - **2. Pike Push-Up:** Descenso en triángulo con codos a ~45° y desplazamiento de hombros al frente.
   - **3. Pies Elevados:** Mayor carga vertical apoyando los pies sobre un cajón 3D.
   - **4. Paro de Mano (Wall HSPU):** Movimiento vertical completo contra una pared translúcida.
2. **Guías Biomecánicas 3D (activables)**:
   - Triángulo de apoyo en el suelo (manos + vértice objetivo de la cabeza).
   - Plomada vertical para verificar que el codo permanezca apilado sobre la muñeca.
3. **Control total de inspección**:
   - Cámara orbital libre (`OrbitControls`) y vistas rápidas (**Libre**, **Lateral**, **Frontal**, **Superior**).
   - Línea de tiempo (*scrubber*) cuadro a cuadro, **Play/Pause** (`Espacio`) y velocidades (`0.25x`, `0.5x`, `1x`).
   - Panel lateral de *coaching* contextual (clave técnica, error común, respiración y objetivo) + selector de **tema oscuro / claro**.
4. **Modo `5. Explorar 3D` + Circuito de Parkour**:
   - Controla al personaje en tercera persona con `W A S D`, corre con `Shift`, salta con `Espacio` y reinicia con `R`.
   - Incluye **2 circuitos de parkour**: **Nivel 1 (Cian, 7 plataformas)** y **Nivel 2 (Amarillo, 8 plataformas)** con transición automática al llegar a la meta.

---

## ¿Cómo está construido?

El proyecto está pensado bajo una arquitectura **Zero-Build & Offline-First** (sin Node.js, sin bundlers y sin paso de compilación), por lo que funciona tanto en servidor local como abriendo `index.html` directamente desde el navegador:

- **`index.html`**: Estructura semántica con lienzo `<canvas>` a pantalla completa y HUD flotante.
- **`styles.css`**: Diseño minimalista tipo estudio con paneles translúcidos (*glassmorphism*), variables CSS para tema oscuro/claro y layout responsivo.
- **`js/data.js`**: Metadata educativa, fases del movimiento, errores comunes y tempo recomendado.
- **`js/mannequin.js`**: Maniquí 3D procedural animado mediante **cinemática inversa analítica de 2 huesos (`solveTwoBoneIK`)**, garantizando que manos y pies se mantengan firmes sin estiramientos artificiales, además de la animación de caminar, correr y saltar.
- **`js/guides.js`**: Renderizado de las guías biomecánicas (triángulo en el suelo y alineación vertical de antebrazos).
- **`js/parkour.js`**: Definición de los circuitos 3D (Nivel 1 Cian y Nivel 2 Amarillo), aro de meta animado y resolución de colisiones AABB.
- **`js/app.js`**: Escena Three.js con iluminación de estudio de 3 puntos, sombras suaves (`PCFSoftShadowMap`), cámara orbital, física de salto/plataformas y sincronización de la interfaz.
- **`vendor/`**: Copias locales de `three.min.js` (`0.147.0`) y `OrbitControls.js` para uso 100% offline.

---

## Cómo ejecutarlo

1. Clona o descarga este repositorio.
2. Haz doble clic en `index.html` para abrirlo directamente en tu navegador, **o** sírvelo con cualquier servidor estático local.

---

## Controles rápidos

| Modo | Acción | Tecla / Control |
| :--- | :--- | :--- |
| **Entrenamiento (1–4)** | Reproducir / Pausar | `Espacio` |
| **Entrenamiento (1–4)** | Rotar / Zoom cámara | Ratón (arrastrar / rueda) |
| **Explorar 3D (5)** | Moverse | `W` `A` `S` `D` o Flechas |
| **Explorar 3D (5)** | Correr | `Shift` |
| **Explorar 3D (5)** | Saltar | `Espacio` |
| **Explorar 3D (5)** | Reiniciar circuito | `R` |
