"use strict";

const simulators = { emperor: emperorRound, yahtzee: simulateYahtzeeGame, pachinko: pachinkoRound };

function runSimulation(game) {
  const rounds = Array.from({ length: roundCount }, () => simulators[game]());
  renderRows(game, rounds);
}

document.querySelectorAll(".run-button").forEach((button) => {
  button.addEventListener("click", () => runSimulation(button.dataset.game));
});

Object.keys(simulators).forEach(runSimulation);
