"use strict";

const categories = [
  { key: "ones", label: "Ones", rule: "Sum of 1s", score: (dice) => dice.filter((value) => value === 1).length },
  { key: "twos", label: "Twos", rule: "Sum of 2s", score: (dice) => dice.filter((value) => value === 2).length * 2 },
  { key: "threes", label: "Threes", rule: "Sum of 3s", score: (dice) => dice.filter((value) => value === 3).length * 3 },
  { key: "fours", label: "Fours", rule: "Sum of 4s", score: (dice) => dice.filter((value) => value === 4).length * 4 },
  { key: "fives", label: "Fives", rule: "Sum of 5s", score: (dice) => dice.filter((value) => value === 5).length * 5 },
  { key: "sixes", label: "Sixes", rule: "Sum of 6s", score: (dice) => dice.filter((value) => value === 6).length * 6 },
  { key: "three-kind", label: "Three of a kind", rule: "3+ alike: sum", score: (dice) => hasNOfAKind(dice, 3) ? sumDice(dice) : 0 },
  { key: "four-kind", label: "Four of a kind", rule: "4+ alike: sum", score: (dice) => hasNOfAKind(dice, 4) ? sumDice(dice) : 0 },
  { key: "full-house", label: "Full house", rule: "3 alike + pair: 25", score: (dice) => hasFullHouse(dice) ? 25 : 0 },
  { key: "small-straight", label: "Small straight", rule: "4 in a row: 30", score: (dice) => hasStraight(dice, 4) ? 30 : 0 },
  { key: "large-straight", label: "Large straight", rule: "5 in a row: 40", score: (dice) => hasStraight(dice, 5) ? 40 : 0 },
  { key: "chance", label: "Chance", rule: "Sum of all dice", score: sumDice },
  { key: "yahtzee", label: "Yahtzee", rule: "5 alike: 50", score: (dice) => hasNOfAKind(dice, 5) ? 50 : 0 }
];
const upperCategories = new Set(["ones", "twos", "threes", "fours", "fives", "sixes"]);
const simulationTieOrder = ["ones", "twos", "threes", "fours", "fives", "sixes", "chance", "three-kind", "four-kind", "full-house", "small-straight", "large-straight", "yahtzee"];
const scores = {};
let dice = Array.from({ length: 5 }, () => ({ value: 0, held: false }));
let rollsInTurn = 0;
let turnsCompleted = 0;
const yahtzeeWinTarget = 175;

function sumDice(values) {
  return values.reduce((total, value) => total + value, 0);
}

function hasNOfAKind(values, minimum) {
  return Array.from({ length: 6 }, (_, index) => values.filter((value) => value === index + 1).length)
    .some((count) => count >= minimum);
}

function hasFullHouse(values) {
  const counts = Array.from({ length: 6 }, (_, index) => values.filter((value) => value === index + 1).length);
  return counts.includes(3) && counts.includes(2);
}

function hasStraight(values, length) {
  const faces = new Set(values);
  const sequences = length === 4
    ? [[1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6]]
    : [[1, 2, 3, 4, 5], [2, 3, 4, 5, 6]];
  return sequences.some((sequence) => sequence.every((face) => faces.has(face)));
}

function chooseSimulationCategory(values, availableCategories) {
  return categories.filter((category) => availableCategories.has(category.key))
    .sort((a, b) => b.score(values) - a.score(values)
      || simulationTieOrder.indexOf(a.key) - simulationTieOrder.indexOf(b.key))[0];
}

function chooseSimulationHolds(values, categoryKey) {
  const upperFaces = ["ones", "twos", "threes", "fours", "fives", "sixes"];
  const targetFace = upperFaces.indexOf(categoryKey) + 1;
  if (targetFace > 0) return values.map((value) => value === targetFace);
  if (categoryKey === "chance") return values.map((value) => value >= 5);

  if (categoryKey === "small-straight" || categoryKey === "large-straight") {
    const sequences = categoryKey === "small-straight"
      ? [[1, 2, 3, 4], [2, 3, 4, 5], [3, 4, 5, 6]]
      : [[1, 2, 3, 4, 5], [2, 3, 4, 5, 6]];
    const target = sequences.reduce((best, sequence) => {
      const matches = sequence.filter((face) => values.includes(face)).length;
      const bestMatches = best.filter((face) => values.includes(face)).length;
      return matches > bestMatches ? sequence : best;
    }, sequences[0]);
    return values.map((value) => target.includes(value));
  }

  const counts = Array.from({ length: 6 }, (_, index) => ({
    face: index + 1,
    count: values.filter((value) => value === index + 1).length
  }));
  if (categoryKey === "full-house") {
    const triple = counts.filter((entry) => entry.count >= 3).sort((a, b) => b.face - a.face)[0];
    const pair = counts.filter((entry) => entry.count >= 2 && entry.face !== (triple && triple.face))
      .sort((a, b) => b.face - a.face)[0];
    const highestFace = Math.max(...values);
    const heldFaces = triple && pair ? [triple.face, pair.face] : [triple ? triple.face : pair ? pair.face : highestFace];
    return values.map((value) => heldFaces.includes(value));
  }

  const mostCommon = counts.sort((a, b) => b.count - a.count || b.face - a.face)[0].face;
  return values.map((value) => value === mostCommon);
}

function simulateYahtzeeGame() {
  const gameScores = {};
  const availableCategories = new Set(categories.map((category) => category.key));
  for (let turn = 0; turn < categories.length; turn += 1) {
    let values = Array.from({ length: 5 }, () => Math.ceil(Math.random() * 6));
    for (let roll = 1; roll < 3; roll += 1) {
      const target = chooseSimulationCategory(values, availableCategories);
      const held = chooseSimulationHolds(values, target.key);
      values = values.map((value, index) => held[index] ? value : Math.ceil(Math.random() * 6));
    }
    const category = chooseSimulationCategory(values, availableCategories);
    gameScores[category.key] = category.score(values);
    availableCategories.delete(category.key);
  }

  const upperSubtotal = categories.filter((category) => upperCategories.has(category.key))
    .reduce((total, category) => total + gameScores[category.key], 0);
  const upperBonus = upperSubtotal >= 63 ? 35 : 0;
  const score = Object.values(gameScores).reduce((total, value) => total + value, 0) + upperBonus;
  const won = score >= yahtzeeWinTarget;
  return {
    score,
    margin: score - yahtzeeWinTarget,
    result: won ? "Win" : "Loss",
    net: won ? 1 : -1,
    className: won ? "outcome-win" : "outcome-loss"
  };
}

function currentValues() {
  return dice.map((die) => die.value);
}

function renderDice() {
  const tray = byId("dice-display");
  const pipPositions = {
    1: [4],
    2: [0, 8],
    3: [0, 4, 8],
    4: [0, 2, 6, 8],
    5: [0, 2, 4, 6, 8],
    6: [0, 2, 3, 5, 6, 8]
  };
  tray.replaceChildren();
  dice.forEach((die, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `die${die.held ? " held" : ""}`;
    button.dataset.dieIndex = index;
    button.disabled = die.value === 0 || rollsInTurn === 0 || rollsInTurn === 3 || turnsCompleted === categories.length;
    button.setAttribute("aria-label", `Die ${index + 1}: ${die.value || "not rolled"}${die.held ? ", held" : ""}`);
    button.setAttribute("aria-pressed", String(die.held));
    button.title = die.value === 0 ? "Not rolled yet" : die.held ? "Held — click to release" : "Click to hold";
    const pips = pipPositions[die.value] || [];
    for (let position = 0; position < 9; position += 1) {
      const pip = document.createElement("span");
      pip.className = `pip${pips.includes(position) ? " on" : ""}`;
      button.appendChild(pip);
    }
    tray.appendChild(button);
  });
}

function renderScorecard() {
  const body = byId("scorecard-body");
  body.replaceChildren();
  categories.forEach((category, index) => {
    if (index === 0 || index === 6) {
      const section = document.createElement("tr");
      section.className = "score-section";
      section.innerHTML = `<td colspan="2">${index === 0 ? "Upper section" : "Lower section"}</td><td></td>`;
      body.appendChild(section);
    }
    const row = document.createElement("tr");
    const used = Object.prototype.hasOwnProperty.call(scores, category.key);
    const preview = rollsInTurn > 0 && !used ? category.score(currentValues()) : null;
    row.innerHTML = `<td class="score-category">${category.label}</td><td>${category.rule}</td><td><button class="score-choice" type="button" data-score-key="${category.key}" aria-label="Score ${category.label}${preview === null ? "" : ` for ${preview} points`}" ${used || preview === null ? "disabled" : ""}>${used ? scores[category.key] : preview === null ? "—" : preview}</button></td>`;
    body.appendChild(row);
  });

  const upperSubtotal = categories.filter((category) => upperCategories.has(category.key))
    .reduce((total, category) => total + (scores[category.key] || 0), 0);
  const upperComplete = categories.filter((category) => upperCategories.has(category.key))
    .every((category) => Object.prototype.hasOwnProperty.call(scores, category.key));
  const upperBonus = upperComplete && upperSubtotal >= 63 ? 35 : 0;
  const lowerSubtotal = categories.filter((category) => !upperCategories.has(category.key))
    .reduce((total, category) => total + (scores[category.key] || 0), 0);
  const grandTotal = upperSubtotal + upperBonus + lowerSubtotal;
  const summaryRows = [
    ["Upper subtotal", upperSubtotal],
    ["Upper bonus (63+)", upperComplete ? upperBonus : "—"],
    ["Lower subtotal", lowerSubtotal],
    ["TOTAL", turnsCompleted === categories.length ? grandTotal : "—"]
  ];
  summaryRows.forEach(([label, value], index) => {
    const row = document.createElement("tr");
    row.className = index === summaryRows.length - 1 ? "score-total" : "score-section";
    row.innerHTML = `<td colspan="2">${label}</td><td id="${index === summaryRows.length - 1 ? "grand-total" : ""}">${value}</td>`;
    body.appendChild(row);
  });
  byId("turn-counter").textContent = turnsCompleted === categories.length ? `Final score: ${grandTotal}` : `Turn ${turnsCompleted + 1} of ${categories.length}`;
}

function finishTurn(categoryKey) {
  const category = categories.find((item) => item.key === categoryKey);
  if (!category || Object.prototype.hasOwnProperty.call(scores, categoryKey) || rollsInTurn === 0) return;
  scores[categoryKey] = category.score(currentValues());
  turnsCompleted += 1;
  rollsInTurn = 0;
  dice = Array.from({ length: 5 }, () => ({ value: 0, held: false }));
  renderDice();
  renderScorecard();
  const gameMessage = byId("game-message");
  if (turnsCompleted === categories.length) {
    const finalScore = Number(byId("grand-total").textContent);
    const won = finalScore >= yahtzeeWinTarget;
    gameMessage.textContent = won
      ? `You win! Final score: ${finalScore}. The target was ${yahtzeeWinTarget} points.`
      : `Game over. Final score: ${finalScore}; you needed ${yahtzeeWinTarget} points to win.`;
    gameMessage.classList.toggle("win", won);
    gameMessage.classList.toggle("loss", !won);
  } else {
    gameMessage.textContent = `${category.label} scored ${scores[categoryKey]} points. Roll Dice to start turn ${turnsCompleted + 1}.`;
    gameMessage.classList.remove("win", "loss");
  }
  byId("roll-dice").disabled = turnsCompleted === categories.length;
  byId("roll-dice").textContent = "Roll Dice";
}

function startNewGame() {
  Object.keys(scores).forEach((key) => { delete scores[key]; });
  dice = Array.from({ length: 5 }, () => ({ value: 0, held: false }));
  rollsInTurn = 0;
  turnsCompleted = 0;
  byId("win-target").textContent = `Win at ${yahtzeeWinTarget}+ points`;
  byId("game-message").textContent = "Click Roll Dice to begin your turn.";
  byId("game-message").classList.remove("win", "loss");
  byId("roll-dice").disabled = false;
  byId("roll-dice").textContent = "Roll Dice";
  renderDice();
  renderScorecard();
}

byId("roll-dice").addEventListener("click", () => {
  if (turnsCompleted === categories.length || rollsInTurn === 3) return;
  dice.forEach((die) => {
    if (!die.held || die.value === 0) die.value = Math.ceil(Math.random() * 6);
  });
  rollsInTurn += 1;
  renderDice();
  renderScorecard();
  const remaining = 3 - rollsInTurn;
  byId("game-message").textContent = remaining
    ? `Roll ${rollsInTurn} of 3 complete. Hold dice you want to keep, then roll again or choose a category.`
    : "That was your third roll. Choose an open scorecard category.";
  byId("roll-dice").disabled = remaining === 0;
  byId("roll-dice").textContent = remaining ? `Roll Again (${remaining})` : "Choose a Category";
});

byId("dice-display").addEventListener("click", (event) => {
  const button = event.target.closest("[data-die-index]");
  if (!button || rollsInTurn === 0 || rollsInTurn === 3) return;
  const index = Number(button.dataset.dieIndex);
  dice[index].held = !dice[index].held;
  renderDice();
});

byId("scorecard-body").addEventListener("click", (event) => {
  const button = event.target.closest("[data-score-key]");
  if (button && !button.disabled) finishTurn(button.dataset.scoreKey);
});

byId("new-game").addEventListener("click", startNewGame);

startNewGame();
