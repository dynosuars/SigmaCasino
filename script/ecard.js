"use strict";

function emperorRound() {
  const house = Math.floor(Math.random() * 5);
  const playerCard = "Citizen";
  const result = house === 0 ? "Loss" : "Tie";
  const net = house === 0 ? -1 : 0;
  const className = house === 0 ? "outcome-loss" : "outcome-tie";
  const houseCard = house === 0 ? "Emperor" : "Citizen";
  return { cells: `<td>${playerCard}</td><td>${houseCard}</td>`, result, net, className };
}

let ecardRounds = 0;
let ecardWins = 0;
let ecardTies = 0;
let ecardLosses = 0;
let ecardNet = 0;
let playerEcardHand = [];
let houseEcardHand = [];

function makeEcardHand(cardTypes, prefix) {
  return cardTypes.map((type, index) => ({ id: `${prefix}-${index + 1}`, type }));
}

function renderEcardCard(card, interactive) {
  const element = document.createElement(interactive ? "button" : "span");
  element.className = `hand-card ${card.type.toLowerCase()}`;
  if (interactive) {
    element.type = "button";
    element.dataset.cardId = card.id;
    element.setAttribute("aria-label", `Play ${card.type}`);
    element.title = `Play this ${card.type} card`;
  }
  const symbol = document.createElement("span");
  symbol.className = "hand-card-symbol";
  symbol.setAttribute("aria-hidden", "true");
  symbol.textContent = card.type === "Emperor" ? "♛" : card.type === "Citizen" ? "♟" : "♜";
  const label = document.createElement("strong");
  label.textContent = card.type;
  element.append(symbol, label);
  return element;
}

function renderEcardHands() {
  const houseHand = byId("ecard-house-hand");
  const playerHand = byId("ecard-player-hand");
  houseHand.replaceChildren(...houseEcardHand.map((card) => renderEcardCard(card, false)));
  playerHand.replaceChildren(...playerEcardHand.map((card) => renderEcardCard(card, true)));
  byId("ecard-house-count").textContent = `${houseEcardHand.length} card${houseEcardHand.length === 1 ? "" : "s"}`;
  byId("ecard-player-count").textContent = `${playerEcardHand.length} card${playerEcardHand.length === 1 ? "" : "s"}`;
}

function showEcardReveal(targetId, card, side) {
  const target = byId(targetId);
  target.replaceChildren();
  target.className = "revealed-card";
  if (!card) {
    target.textContent = `${side} waiting`;
    return;
  }
  target.className = `revealed-card ${card.type.toLowerCase()}`;
  target.append(renderEcardCard(card, false));
}

function playEcard(cardId) {
  const playerIndex = playerEcardHand.findIndex((card) => card.id === cardId);
  if (playerIndex < 0 || !houseEcardHand.length) return;
  const [playerCard] = playerEcardHand.splice(playerIndex, 1);
  const houseIndex = Math.floor(Math.random() * houseEcardHand.length);
  const [houseCard] = houseEcardHand.splice(houseIndex, 1);
  let result;
  let net;
  let className;
  if (playerCard.type === "Slave" && houseCard.type === "Emperor") {
    result = "Win";
    net = 1;
    className = "outcome-win";
  } else if (playerCard.type === "Citizen" && houseCard.type === "Citizen") {
    result = "Tie";
    net = 0;
    className = "outcome-tie";
  } else {
    result = "Loss";
    net = -1;
    className = "outcome-loss";
  }

  ecardRounds += 1;
  ecardNet += net;
  if (net > 0) ecardWins += 1;
  else if (net < 0) ecardLosses += 1;
  else ecardTies += 1;

  byId("ecard-round").textContent = `Round ${ecardRounds}/5`;
  byId("ecard-status").textContent = `You played ${playerCard.type}; the house revealed ${houseCard.type}. Both cards are now out of play.`;
  byId("ecard-result").textContent = `${result}: ${playerCard.type} ${result === "Tie" ? "ties with" : result === "Win" ? "beats" : "loses to"} ${houseCard.type}. Net ${money(net)} unit${net === 1 || net === -1 ? "" : "s"}.`;
  byId("ecard-result").className = `ecard-round-result ${className}`;
  byId("ecard-rounds").textContent = ecardRounds;
  byId("ecard-wins").textContent = ecardWins;
  byId("ecard-ties").textContent = ecardTies;
  byId("ecard-losses").textContent = ecardLosses;
  byId("ecard-net").textContent = `${money(ecardNet)} units`;
  byId("ecard-net").className = ecardNet > 0 ? "positive" : ecardNet < 0 ? "negative" : "";
  showEcardReveal("ecard-house-played", houseCard, "House");
  showEcardReveal("ecard-player-played", playerCard, "Your card");
  renderEcardHands();
  if (!playerEcardHand.length) {
    byId("ecard-status").textContent += " Match over—start a new match to deal again.";
  }
}

function resetEcard() {
  ecardRounds = 0;
  ecardWins = 0;
  ecardTies = 0;
  ecardLosses = 0;
  ecardNet = 0;
  playerEcardHand = makeEcardHand(["Slave", "Citizen", "Citizen", "Citizen", "Citizen"], "player");
  houseEcardHand = makeEcardHand(["Emperor", "Citizen", "Citizen", "Citizen", "Citizen"], "house");
  byId("ecard-round").textContent = "Round 0";
  byId("ecard-status").textContent = "Choose one of your five cards. Played cards leave both hands for the rest of this match.";
  byId("ecard-result").textContent = "Play a card to reveal both cards and see the result.";
  byId("ecard-result").className = "ecard-round-result";
  byId("ecard-rounds").textContent = "0";
  byId("ecard-wins").textContent = "0";
  byId("ecard-ties").textContent = "0";
  byId("ecard-losses").textContent = "0";
  byId("ecard-net").textContent = "0 units";
  byId("ecard-net").className = "";
  showEcardReveal("ecard-house-played", null, "House");
  showEcardReveal("ecard-player-played", null, "Your card");
  renderEcardHands();
}

byId("ecard-player-hand").addEventListener("click", (event) => {
  const button = event.target.closest("[data-card-id]");
  if (button) playEcard(button.dataset.cardId);
});
byId("ecard-reset").addEventListener("click", resetEcard);
resetEcard();
