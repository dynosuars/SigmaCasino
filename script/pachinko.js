"use strict";

function pachinkoRound() {
  const path = Array.from({ length: 40 }, () => Math.random() < 0.5 ? "L" : "R").join("");
  const jackpot = path === "R".repeat(40);
  return {
    cells: `<td><code>${path}</code></td>`,
    path,
    result: jackpot ? "Jackpot" : "Miss",
    net: jackpot ? 500000 : -1,
    className: jackpot ? "outcome-win" : "outcome-loss"
  };
}

let pachinkoRounds = 0;
let pachinkoJackpots = 0;
let pachinkoNet = 0;

function renderPachinkoPath(path) {
  const track = byId("pachinko-path");
  track.replaceChildren();
  for (let index = 0; index < 40; index += 1) {
    const step = document.createElement("span");
    const direction = path ? path[index] : "";
    step.className = `path-step target${direction ? direction === "R" ? " hit" : " miss" : ""}`;
    step.textContent = direction || String(index + 1).padStart(2, "0");
    step.title = direction ? `Gate ${index + 1}: ${direction}; target is Right` : `Gate ${index + 1}: waiting`;
    track.appendChild(step);
  }
}

function updatePachinkoBatchOdds() {
  const batchSize = Number(byId("pachinko-batch").value);
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 100000) {
    byId("pachinko-batch-odds").textContent = "Each ball has about a 1 in 1.10 trillion jackpot chance. Choose a whole number from 1 to 100000000 for a batch.";
    return;
  }
  const approximateOdds = Math.round((2 ** 40) / batchSize).toLocaleString();
  byId("pachinko-batch-odds").textContent = `Each click on Drop 1 Ball has about a 1 in 1.10 trillion jackpot chance. A batch of ${batchSize} has about a 1 in ${approximateOdds} chance of any jackpot.`;
}

let pachinkoAnimations = 0;
let pachinkoLastStatus = "Every ball must follow the all-Right route to win. Each ball costs 1 unit.";

function updatePachinkoStatus() {
  const animationStatus = pachinkoAnimations
    ? ` ${pachinkoAnimations} ball${pachinkoAnimations === 1 ? " is" : "s are"} still animating.`
    : " All balls have landed.";
  byId("pachinko-game-status").textContent = pachinkoLastStatus + animationStatus;
}

function dropPachinkoBalls(batchSize) {
  const rounds = Array.from({ length: batchSize }, () => pachinkoRound());
  const paths = rounds.map((round) => round.path);
  const jackpotCount = rounds.filter((round) => round.net > 0).length;
  const batchNet = rounds.reduce((total, round) => total + round.net, 0);
  pachinkoAnimations += batchSize;
  pachinkoRounds += batchSize;
  pachinkoNet += batchNet;
  pachinkoJackpots += jackpotCount;
  renderPachinkoPath(paths[paths.length - 1]);
  byId("pachinko-rounds").textContent = pachinkoRounds;
  byId("pachinko-jackpots").textContent = pachinkoJackpots;
  byId("pachinko-net").textContent = `${money(pachinkoNet)} units`;
  byId("pachinko-net").className = pachinkoNet > 0 ? "positive" : pachinkoNet < 0 ? "negative" : "";
  pachinkoLastStatus = batchSize === 1
    ? `Ball dropped: ${jackpotCount ? "JACKPOT!" : "miss"}; net ${money(batchNet)} unit${batchNet === 1 || batchNet === -1 ? "" : "s"}.`
    : `${batchSize} balls dropped together: ${jackpotCount} jackpot${jackpotCount === 1 ? "" : "s"}; batch net ${money(batchNet)} units.`;
  updatePachinkoStatus();

  window.pachinkoThreeReady
    .then((machine) => machine ? machine.drop(paths) : null)
    .catch((error) => {
      console.error("The Pachinko 3D animation failed.", error);
      byId("pachinko-3d-status").textContent = "The 3D animation failed; outcomes and totals are still recorded.";
    })
    .finally(() => {
      pachinkoAnimations -= batchSize;
      updatePachinkoStatus();
    });
}

function dropPachinkoBatch() {
  const batchInput = byId("pachinko-batch");
  const batchSize = Number(batchInput.value);
  if (!Number.isInteger(batchSize) || batchSize < 1 || batchSize > 100000000) {
    byId("pachinko-game-status").textContent = "Enter a whole number of balls from 1 to 100000000 before dropping a batch.";
    batchInput.focus();
    return;
  }
  dropPachinkoBalls(batchSize);
}

function dropPachinkoBall() {
  dropPachinkoBalls(1);
}

function resetPachinko() {
  pachinkoRounds = 0;
  pachinkoJackpots = 0;
  pachinkoNet = 0;
  renderPachinkoPath("");
  byId("pachinko-rounds").textContent = "0";
  byId("pachinko-jackpots").textContent = "0";
  byId("pachinko-net").textContent = "0 units";
  byId("pachinko-net").className = "";
  pachinkoLastStatus = "Every ball must follow the all-Right route to win. Each ball costs 1 unit.";
  updatePachinkoStatus();
}

function initializePachinkoScene(THREE) {
  const canvas = byId("pachinko-canvas");
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#101914");
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
  camera.position.set(0, 0, 18);
  camera.lookAt(0, 0, 0);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  scene.add(new THREE.AmbientLight(0xffffff, 1.7));
  const keyLight = new THREE.DirectionalLight(0xffe6a3, 2.5);
  keyLight.position.set(-4, 6, 8);
  scene.add(keyLight);
  const fillLight = new THREE.PointLight(0x64b9ff, 30, 18);
  fillLight.position.set(4, 1, 4);
  scene.add(fillLight);

  const frame = new THREE.Mesh(
    new THREE.BoxGeometry(9.2, 10.1, 0.5),
    new THREE.MeshStandardMaterial({ color: 0x9a753d, metalness: 0.72, roughness: 0.28 })
  );
  frame.position.z = -0.55;
  scene.add(frame);

  const field = new THREE.Mesh(
    new THREE.BoxGeometry(8.7, 9.6, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x154b34, roughness: 0.76 })
  );
  field.position.z = -0.2;
  scene.add(field);

  const railMaterial = new THREE.MeshStandardMaterial({ color: 0xd5ad5b, metalness: 0.6, roughness: 0.3 });
  [-4.25, 4.25].forEach((x) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.13, 9.3, 0.28), railMaterial);
    rail.position.set(x, 0, 0.02);
    scene.add(rail);
  });

  const pegGeometry = new THREE.SphereGeometry(0.038, 10, 8);
  const pegMaterial = new THREE.MeshStandardMaterial({ color: 0xc3a36a, metalness: 0.72, roughness: 0.26 });
  const pegCount = 40 * 41 / 2;
  const pegs = new THREE.InstancedMesh(pegGeometry, pegMaterial, pegCount);
  const pegTransform = new THREE.Object3D();
  let pegIndex = 0;
  for (let row = 0; row < 40; row += 1) {
    const y = 3.65 - row * 0.18;
    for (let column = 0; column <= row; column += 1) {
      pegTransform.position.set((column - row / 2) * 0.18, y, 0.12);
      pegTransform.updateMatrix();
      pegs.setMatrixAt(pegIndex, pegTransform.matrix);
      pegIndex += 1;
    }
  }
  pegs.instanceMatrix.needsUpdate = true;
  pegs.frustumCulled = false;
  scene.add(pegs);

  const pocketMaterials = Array.from({ length: 41 }, (_, index) => new THREE.MeshStandardMaterial({
    color: index === 40 ? 0xe7bd43 : 0x25312a,
    emissive: index === 40 ? 0x735312 : 0x000000,
    emissiveIntensity: index === 40 ? 0.7 : 0,
    metalness: 0.45,
    roughness: 0.35
  }));
  pocketMaterials.forEach((material, index) => {
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.22), material);
    pocket.position.set(-3.6 + index * 0.18, -4.15, 0.06);
    scene.add(pocket);
  });

  const ballGeometry = new THREE.SphereGeometry(0.075, 16, 12);
  const ballMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    metalness: 0.22,
    roughness: 0.13,
    emissive: 0x777777,
    emissiveIntensity: 0.4
  });
  const visibleBalls = [];
  const activeDrops = [];
  let nextBallLayer = 0;
  let animationFrameRequested = false;

  function trimVisibleBalls() {
    while (visibleBalls.length > 80) {
      const oldestSettled = visibleBalls.findIndex((entry) => entry.settled);
      if (oldestSettled === -1) return;
      scene.remove(visibleBalls[oldestSettled].ball);
      visibleBalls.splice(oldestSettled, 1);
    }
  }

  function animateDrops(now) {
    activeDrops.forEach((drop) => {
      const elapsed = Math.min(now - drop.startedAt, drop.duration);
      drop.balls.forEach(({ ball, path, rightCount, stack, xPositions, layer }, index) => {
        if (elapsed < drop.stepsDuration) {
          const step = Math.floor(elapsed / drop.stepDuration);
          const progress = (elapsed - step * drop.stepDuration) / drop.stepDuration;
          const direction = path[step] === "R" ? 0.09 : -0.09;
          ball.position.x = xPositions[step] + direction * progress;
          ball.position.y = 4.25 - (step + progress) * 0.18 + Math.sin(progress * Math.PI) * 0.1;
          ball.position.z = 0.42 + layer + index * 0.006 + Math.sin(progress * Math.PI) * 0.09;
        } else {
          const progress = (elapsed - drop.stepsDuration) / drop.settleDuration;
          ball.position.x = (rightCount - 100000000) * 0.18;
          ball.position.y = 4.25 - 40 * 0.18 - progress * 0.72 + stack * 0.12;
          ball.position.z = 0.42 + layer + index * 0.006 + progress * 0.1;
        }
        ball.rotation.x += 0.12;
        ball.rotation.z += 0.08;
      });

      if (elapsed >= drop.duration) {
        drop.balls.forEach(({ ball, rightCount, stack, layer, visibleBall }, index) => {
          ball.position.set((rightCount - 100000000) * 0.18, -3.95 + stack * 0.12, 0.55 + layer + index * 0.006);
          visibleBall.settled = true;
        });
        trimVisibleBalls();
        if (drop.balls.some(({ rightCount }) => rightCount === 40)) {
          pocketMaterials[40].emissiveIntensity = 2.5;
        }
        drop.done = true;
        drop.resolve();
      }
    });

    renderer.render(scene, camera);
    for (let index = activeDrops.length - 1; index >= 0; index -= 1) {
      if (activeDrops[index].done) activeDrops.splice(index, 1);
    }
    if (activeDrops.length) {
      requestAnimationFrame(animateDrops);
    } else {
      animationFrameRequested = false;
    }
  }

  function resize() {
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.render(scene, camera);
  }
  window.addEventListener("resize", resize);
  resize();

  return {
    drop(paths) {
      const binStacks = new Map();
      const balls = paths.map((path, index) => {
        const rightCount = Array.from(path).filter((direction) => direction === "R").length;
        const stack = binStacks.get(rightCount) || 0;
        binStacks.set(rightCount, stack + 1);
        const xPositions = [0];
        for (const direction of path) {
          xPositions.push(xPositions[xPositions.length - 1] + (direction === "R" ? 0.09 : -0.09));
        }
        const layer = (nextBallLayer++ % 8) * 0.035;
        const ball = new THREE.Mesh(ballGeometry, ballMaterial);
        ball.position.set(0, 4.25, 0.42 + layer + index * 0.006);
        scene.add(ball);
        const visibleBall = { ball, settled: false };
        visibleBalls.push(visibleBall);
        trimVisibleBalls();
        return { ball, path, rightCount, stack, xPositions, layer, visibleBall };
      });

      return new Promise((resolve) => {
        const stepDuration = 65;
        const settleDuration = 190;
        const stepsDuration = 40 * stepDuration;
        activeDrops.push({
          balls,
          startedAt: performance.now(),
          stepDuration,
          settleDuration,
          stepsDuration,
          duration: stepsDuration + settleDuration,
          resolve,
          done: false
        });
        if (!animationFrameRequested) {
          animationFrameRequested = true;
          requestAnimationFrame(animateDrops);
        }
      });
    }
  };
}

byId("drop-ball").addEventListener("click", dropPachinkoBall);
byId("drop-batch").addEventListener("click", dropPachinkoBatch);
byId("pachinko-reset").addEventListener("click", resetPachinko);
byId("pachinko-batch").addEventListener("input", updatePachinkoBatchOdds);
renderPachinkoPath("");
updatePachinkoBatchOdds();

window.pachinkoThreeAvailable = false;
window.pachinkoThreeReady = import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js")
  .then((THREE) => {
    const machine = initializePachinkoScene(THREE);
    window.pachinkoThreeAvailable = true;
    byId("pachinko-3d-status").textContent = "Three.js machine ready · keep clicking Drop 1 Ball to launch more balls.";
    return machine;
  })
  .catch((error) => {
    byId("pachinko-3d-status").textContent = "Three.js could not load; the probability game still works without the animation.";
    console.error("Could not load or initialize the Pachinko Three.js scene.", error);
    return null;
  });
