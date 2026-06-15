const GAME_CONFIG = {
  dataUrl: "foods.json",
  gameType: "dart",
  spinDurationMs: 950
};

const DEFAULT_FOODS = [
  {
    name: "Makaronilaatikko",
    weight: 10,
    children: [
      { name: "Jauheliha", weight: 10 },
      { name: "Kana", weight: 5 },
      { name: "Kebab", weight: 2 }
    ]
  },
  { name: "Pinaattikeitto", weight: 2 },
  {
    name: "Tortillat",
    weight: 7,
    children: [
      { name: "Kana", weight: 8 },
      { name: "Nyhtökaura", weight: 4 },
      { name: "Papumuhennos", weight: 5 }
    ]
  },
  {
    name: "Pasta",
    weight: 8,
    children: [
      { name: "Tomaatti-mozzarella", weight: 6 },
      { name: "Tonnikala", weight: 4 },
      { name: "Carbonara", weight: 3 }
    ]
  },
  {
    name: "Riisikulho",
    weight: 5,
    children: [
      { name: "Teriyaki-kana", weight: 6 },
      { name: "Tofu", weight: 4 },
      { name: "Lohi", weight: 3 }
    ]
  },
  {
    name: "Uuniperunat",
    weight: 4,
    children: [
      { name: "Katkarapu", weight: 5 },
      { name: "Kinkku", weight: 5 },
      { name: "Kasvistäyte", weight: 3 }
    ]
  }
];

const state = {
  foods: [],
  currentOptions: [],
  selectedPath: [],
  isRolling: false
};

const els = {
  phaseLabel: document.querySelector("#phaseLabel"),
  resultLabel: document.querySelector("#resultLabel"),
  resultText: document.querySelector("#resultText"),
  choicePath: document.querySelector("#choicePath"),
  optionList: document.querySelector("#optionList"),
  throwButton: document.querySelector("#throwButton"),
  resetButton: document.querySelector("#resetButton"),
  buttonText: document.querySelector("#buttonText"),
  gameWheel: document.querySelector("#gameWheel"),
  dart: document.querySelector("#dart")
};

const gameRenderers = {
  dart: {
    play() {
      els.gameWheel.classList.remove("is-spinning");
      els.dart.classList.remove("has-landed");
      void els.gameWheel.offsetWidth;
      els.gameWheel.classList.add("is-spinning");
      window.setTimeout(() => els.dart.classList.add("has-landed"), 430);
    }
  }
};

async function init() {
  try {
    state.foods = await loadFoods();
    state.currentOptions = state.foods;
    render();
  } catch (error) {
    els.resultLabel.textContent = "Virhe";
    els.resultText.textContent = "Ruokadataa ei saatu ladattua.";
    els.throwButton.disabled = true;
    console.error(error);
  }
}

async function loadFoods() {
  if (window.location.protocol === "file:") {
    validateOptions(DEFAULT_FOODS, "DEFAULT_FOODS");
    return DEFAULT_FOODS;
  }

  const response = await fetch(GAME_CONFIG.dataUrl, { cache: "no-store" });

  if (!response.ok) {
    throw new Error(`Food data request failed: ${response.status}`);
  }

  const foods = await response.json();
  validateOptions(foods, "foods.json");
  return foods;
}

function validateOptions(options, label) {
  if (!Array.isArray(options) || options.length === 0) {
    throw new Error(`${label} must contain a non-empty array.`);
  }

  options.forEach((option) => {
    if (!option || typeof option.name !== "string" || option.name.trim() === "") {
      throw new Error(`${label} contains an item without a name.`);
    }

    if (!Number.isFinite(option.weight) || option.weight <= 0) {
      throw new Error(`${option.name} must have a positive numeric weight.`);
    }

    if (option.children) {
      validateOptions(option.children, `${option.name}.children`);
    }
  });
}

function weightedPick(options) {
  const totalWeight = options.reduce((sum, option) => sum + option.weight, 0);
  let threshold = Math.random() * totalWeight;

  for (const option of options) {
    threshold -= option.weight;
    if (threshold <= 0) {
      return option;
    }
  }

  return options[options.length - 1];
}

function throwDart() {
  if (state.isRolling || state.currentOptions.length === 0) {
    return;
  }

  state.isRolling = true;
  els.throwButton.disabled = true;
  els.resultLabel.textContent = state.selectedPath.length === 0 ? "Heitetään" : "Tarkennetaan";
  els.resultText.textContent = randomPreviewText();
  gameRenderers[GAME_CONFIG.gameType].play();

  window.setTimeout(() => {
    const selected = weightedPick(state.currentOptions);
    state.selectedPath.push(selected);

    if (Array.isArray(selected.children) && selected.children.length > 0) {
      state.currentOptions = selected.children;
      els.resultLabel.textContent = "Osuma";
      els.resultText.textContent = selected.name;
    } else {
      state.currentOptions = [];
      els.resultLabel.textContent = "Tänään syödään";
      els.resultText.textContent = state.selectedPath.map((item) => item.name).join(" -> ");
    }

    state.isRolling = false;
    render(selected);
  }, GAME_CONFIG.spinDurationMs);
}

function resetGame() {
  state.currentOptions = state.foods;
  state.selectedPath = [];
  state.isRolling = false;
  els.dart.classList.remove("has-landed");
  els.gameWheel.classList.remove("is-spinning");
  els.resultLabel.textContent = "Valmiina";
  els.resultText.textContent = "Mikä tänään osuu?";
  render();
}

function render(highlightedOption) {
  renderPhase();
  renderPath();
  renderOptions(highlightedOption);

  const hasResult = state.currentOptions.length === 0 && state.selectedPath.length > 0;
  els.throwButton.disabled = state.isRolling || hasResult;
  els.buttonText.textContent = state.selectedPath.length === 0 ? "Heitä tikka" : "Heitä tarkennus";

  if (hasResult) {
    els.buttonText.textContent = "Valmis";
  }
}

function renderPhase() {
  if (state.currentOptions.length === 0 && state.selectedPath.length > 0) {
    els.phaseLabel.textContent = "Valmis";
    return;
  }

  els.phaseLabel.textContent = state.selectedPath.length === 0 ? "Pääruoka" : "Alavaihtoehto";
}

function renderPath() {
  els.choicePath.innerHTML = "";

  if (state.selectedPath.length === 0) {
    const item = document.createElement("li");
    item.textContent = "Ei vielä osumia";
    els.choicePath.append(item);
    return;
  }

  state.selectedPath.forEach((choice, index) => {
    const item = document.createElement("li");
    const phase = document.createElement("span");
    const name = document.createElement("span");

    phase.textContent = index === 0 ? "Pääruoka" : `Vaihe ${index + 1}`;
    name.textContent = choice.name;

    item.append(phase, name);
    els.choicePath.append(item);
  });
}

function renderOptions(highlightedOption) {
  els.optionList.innerHTML = "";

  if (state.currentOptions.length === 0) {
    const item = document.createElement("div");
    item.className = "option-item";
    item.textContent = "Arvonta valmis";
    els.optionList.append(item);
    return;
  }

  const totalWeight = state.currentOptions.reduce((sum, option) => sum + option.weight, 0);

  state.currentOptions.forEach((option) => {
    const item = document.createElement("div");
    const name = document.createElement("span");
    const weight = document.createElement("span");
    const chance = Math.round((option.weight / totalWeight) * 100);

    item.className = "option-item";
    if (option === highlightedOption) {
      item.classList.add("is-highlighted");
    }

    name.className = "option-name";
    weight.className = "option-weight";
    name.textContent = option.name;
    weight.textContent = `${chance}%`;

    item.append(name, weight);
    els.optionList.append(item);
  });
}

function randomPreviewText() {
  const previews = ["Tikka ilmassa...", "Taulu pyörii...", "Kohta napsahtaa..."];
  return previews[Math.floor(Math.random() * previews.length)];
}

els.throwButton.addEventListener("click", throwDart);
els.resetButton.addEventListener("click", resetGame);

init();
