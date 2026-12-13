"use strict";

const roundCount = 20;
const byId = (id) => document.getElementById(id);
const money = (value) => `${value > 0 ? "+" : ""}${value.toFixed(0)}`;

function renderRows(game, rounds) {
  const body = byId(`${game}-results`);
  body.replaceChildren();
  let total = 0;
  let wins = 0;
  let losses = 0;
  let ties = 0;

  rounds.forEach((round, index) => {
    total += round.net;
    if (round.net > 0) wins += 1;
    else if (round.net < 0) losses += 1;
    else ties += 1;
    const row = document.createElement("tr");
    row.innerHTML = game === "yahtzee"
      ? `<td>${index + 1}</td><td>${round.score}</td><td class="${round.className}">${round.result}</td><td>${round.margin >= 0 ? `${round.margin} points above` : `${Math.abs(round.margin)} points short`}</td>`
      : `<td>${index + 1}</td>${round.cells}<td class="${round.className}">${round.result}</td><td class="${round.className}">${money(round.net)}</td>`;
    body.appendChild(row);
  });

  if (game === "yahtzee") {
    const averageScore = rounds.reduce((sum, round) => sum + round.score, 0) / rounds.length;
    const scoreDeviation = Math.sqrt(rounds.reduce((sum, round) => sum + (round.score - averageScore) ** 2, 0) / rounds.length);
    const winRate = wins / rounds.length * 100;
    byId(`${game}-summary`).textContent = `Observed ${wins}/${rounds.length} wins (${winRate.toFixed(0)}%) at ${yahtzeeWinTarget}+ points. Average final score: ${averageScore.toFixed(1)}; standard deviation: ${scoreDeviation.toFixed(1)} points. This small sample is illustrative, not an exact win probability.`;
    return;
  }

  const detail = ties ? `${wins} wins, ${losses} losses, ${ties} ties` : `${wins} wins, ${losses} losses`;
  byId(`${game}-summary`).textContent = `Observed: ${detail}; net ${money(total)} units over ${rounds.length} rounds.`;
}
