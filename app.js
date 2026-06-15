const GAME_CONFIG = {
  dataUrl: "foods.json",
  minRollMs: 1000,
  maxRollMs: 5000
};

const DEFAULT_FOODS = [
  {
    name: "Makaronilaatikko",
    weight: 10,
    ingredients: ["makaroni", "muna", "maito", "juustoraaste"],
    children: [
      { name: "Jauheliha", weight: 10, ingredients: ["jauhelihapaketti"] },
      { name: "Kana", weight: 5, ingredients: ["kanasuikale"] },
      { name: "Kebab", weight: 2, ingredients: ["kebablastu"] }
    ]
  },
  {
    name: "Pinaattikeitto",
    weight: 2,
    ingredients: ["pinaattikeitto", "kananmuna", "ruisleipä"]
  },
  {
    name: "Tortillat",
    weight: 7,
    ingredients: ["tortillaletut", "salsa", "salaatti", "kurkku", "juustoraaste"],
    children: [
      { name: "Kana", weight: 8, ingredients: ["kanasuikale"] },
      { name: "Nyhtökaura", weight: 4, ingredients: ["nyhtökaura"] },
      { name: "Papumuhennos", weight: 5, ingredients: ["kidneypapu", "tomaattimurska"] }
    ]
  },
  {
    name: "Pasta",
    weight: 8,
    ingredients: ["pasta", "parmesaani", "salaattisekoitus"],
    children: [
      { name: "Tomaatti-mozzarella", weight: 6, ingredients: ["tomaattimurska", "mozzarella"] },
      { name: "Tonnikala", weight: 4, ingredients: ["tonnikala", "kerma"] },
      { name: "Carbonara", weight: 3, ingredients: ["pekoni", "kananmuna"] }
    ]
  },
  {
    name: "Riisikulho",
    weight: 5,
    ingredients: ["riisi", "kurkku", "porkkana", "soijakastike"],
    children: [
      { name: "Teriyaki-kana", weight: 6, ingredients: ["kanasuikale", "teriyakikastike"] },
      { name: "Tofu", weight: 4, ingredients: ["tofu"] },
      { name: "Lohi", weight: 3, ingredients: ["lohifilee"] }
    ]
  },
  {
    name: "Uuniperunat",
    weight: 4,
    ingredients: ["uuniperuna", "ranskankerma", "salaatti"],
    children: [
      { name: "Katkarapu", weight: 5, ingredients: ["katkarapu"] },
      { name: "Kinkku", weight: 5, ingredients: ["kinkkusuikale"] },
      { name: "Kasvistäyte", weight: 3, ingredients: ["paprika", "maissi"] }
    ]
  }
];

const state = {
  foods: [],
  currentOptions: [],
  selectedPath: [],
  meals: [],
  isRolling: false,
  markerPosition: 0,
  animationFrame: null,
  roll: null
};

const els = {
  phaseLabel: document.querySelector("#phaseLabel"),
  resultLabel: document.querySelector("#resultLabel"),
  resultText: document.querySelector("#resultText"),
  choicePath: document.querySelector("#choicePath"),
  optionList: document.querySelector("#optionList"),
  playButton: document.querySelector("#playButton"),
  resetButton: document.querySelector("#resetButton"),
  buttonText: document.querySelector("#buttonText"),
  arena: document.querySelector("#arena"),
  targetTrack: document.querySelector("#targetTrack"),
  targetMarker: document.querySelector("#targetMarker"),
  mealList: document.querySelector("#mealList"),
  ingredientList: document.querySelector("#ingredientList"),
  copyButton: document.querySelector("#copyButton"),
  copyStatus: document.querySelector("#copyStatus")
};

async function init() {
  try {
    state.foods = await loadFoods();
    state.currentOptions = state.foods;
    render();
  } catch (error) {
    els.resultLabel.textContent = "Virhe";
    els.resultText.textContent = "Ruokadataa ei saatu ladattua.";
    els.playButton.disabled = true;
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

    if (option.ingredients && !Array.isArray(option.ingredients)) {
      throw new Error(`${option.name}.ingredients must be an array.`);
    }

    if (option.children) {
      validateOptions(option.children, `${option.name}.children`);
    }
  });
}

function togglePlay() {
  if (state.currentOptions.length === 0) {
    startNextMeal();
    return;
  }

  startRoll();
}

function startRoll() {
  if (state.isRolling) {
    return;
  }

  const duration = randomBetween(GAME_CONFIG.minRollMs, GAME_CONFIG.maxRollMs);
  const targetPosition = Math.random() * 100;
  const fullPasses = Math.floor(randomBetween(3, 8));

  state.isRolling = true;
  state.roll = {
    duration,
    startAt: 0,
    startPosition: state.markerPosition,
    travel: fullPasses * 200 + targetPosition
  };

  els.arena.classList.add("is-aiming");
  els.playButton.disabled = true;
  els.resultLabel.textContent = state.selectedPath.length === 0 ? "Arvotaan pääruokaa" : "Arvotaan tarkennusta";
  els.resultText.textContent = "Kone käy...";
  els.buttonText.textContent = "Arvotaan";
  animateRoll();
}

function finishRoll() {
  state.isRolling = false;
  window.cancelAnimationFrame(state.animationFrame);
  els.arena.classList.remove("is-aiming");

  const selected = pickByMarker(state.currentOptions, state.markerPosition);
  state.selectedPath.push(selected);

  if (Array.isArray(selected.children) && selected.children.length > 0) {
    state.currentOptions = selected.children;
    state.markerPosition = 0;
    els.targetMarker.style.left = "0%";
    els.resultLabel.textContent = "Osuma";
    els.resultText.textContent = selected.name;
  } else {
    state.currentOptions = [];
    addCurrentMeal();
    els.resultLabel.textContent = "Lisätty listaan";
    els.resultText.textContent = mealName(state.selectedPath);
  }

  render(selected);
}

function animateRoll(timestamp = 0) {
  if (!state.isRolling || !state.roll) {
    return;
  }

  if (state.roll.startAt === 0) {
    state.roll.startAt = timestamp;
  }

  const elapsed = timestamp - state.roll.startAt;
  const progress = Math.min(elapsed / state.roll.duration, 1);
  const easedProgress = easeOutCubic(progress);
  const distance = state.roll.startPosition + state.roll.travel * easedProgress;

  state.markerPosition = bouncePosition(distance);
  els.targetMarker.style.left = `${state.markerPosition}%`;

  if (progress < 1) {
    state.animationFrame = window.requestAnimationFrame(animateRoll);
    return;
  }

  finishRoll();
}

function pickByMarker(options, position) {
  const totalWeight = options.reduce((sum, option) => sum + option.weight, 0);
  let cursor = 0;

  for (const option of options) {
    cursor += (option.weight / totalWeight) * 100;
    if (position <= cursor) {
      return option;
    }
  }

  return options[options.length - 1];
}

function addCurrentMeal() {
  state.meals.push({
    name: mealName(state.selectedPath),
    ingredients: collectIngredients(state.selectedPath)
  });
}

function collectIngredients(path) {
  return path.flatMap((item) => item.ingredients || []);
}

function mealName(path) {
  return path.map((item) => item.name).join(" -> ");
}

function startNextMeal() {
  state.currentOptions = state.foods;
  state.selectedPath = [];
  state.markerPosition = 0;
  state.roll = null;
  els.targetMarker.style.left = "0%";
  els.resultLabel.textContent = "Valmiina";
  els.resultText.textContent = "Käynnistä arvontakone.";
  render();
}

function resetSession() {
  window.cancelAnimationFrame(state.animationFrame);
  state.currentOptions = state.foods;
  state.selectedPath = [];
  state.meals = [];
  state.isRolling = false;
  state.markerPosition = 0;
  state.roll = null;
  els.targetMarker.style.left = "0%";
  els.arena.classList.remove("is-aiming");
  els.resultLabel.textContent = "Valmiina";
  els.resultText.textContent = "Käynnistä arvontakone.";
  els.copyStatus.textContent = "";
  render();
}

async function copyShoppingList() {
  const text = buildShoppingListText();

  if (!text) {
    els.copyStatus.textContent = "Ei vielä aineksia.";
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    els.copyStatus.textContent = "Kopioitu.";
  } catch {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.append(textarea);
  textarea.select();
  document.execCommand("copy");
  textarea.remove();
  els.copyStatus.textContent = "Kopioitu.";
}

function buildShoppingListText() {
  const ingredients = combinedIngredients();

  if (ingredients.length === 0) {
    return "";
  }

  return ingredients.join("\n");
}

function combinedIngredients() {
  const seen = new Set();
  const ingredients = [];

  state.meals.forEach((meal) => {
    meal.ingredients.forEach((ingredient) => {
      const key = ingredient.toLocaleLowerCase("fi");
      if (!seen.has(key)) {
        seen.add(key);
        ingredients.push(ingredient);
      }
    });
  });

  return ingredients;
}

function render(highlightedOption) {
  renderPhase();
  renderPath();
  renderTrack(highlightedOption);
  renderOptions(highlightedOption);
  renderSession();

  const hasResult = state.currentOptions.length === 0 && state.selectedPath.length > 0;
  els.playButton.disabled = state.isRolling;

  if (state.isRolling) {
    els.buttonText.textContent = "Arvotaan";
  } else if (hasResult) {
    els.buttonText.textContent = "Seuraava ruoka";
  } else {
    els.buttonText.textContent = state.selectedPath.length === 0 ? "Käynnistä arvonta" : "Arvo tarkennus";
  }
}

function renderPhase() {
  if (state.currentOptions.length === 0 && state.selectedPath.length > 0) {
    els.phaseLabel.textContent = "Listalla";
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

function renderTrack(highlightedOption) {
  els.targetTrack.innerHTML = "";

  if (state.currentOptions.length === 0) {
    const segment = document.createElement("div");
    segment.className = "target-segment is-empty";
    segment.textContent = "Valmis";
    els.targetTrack.append(segment);
    return;
  }

  const totalWeight = state.currentOptions.reduce((sum, option) => sum + option.weight, 0);

  state.currentOptions.forEach((option, index) => {
    const segment = document.createElement("div");
    const chance = Math.round((option.weight / totalWeight) * 100);

    segment.className = "target-segment";
    segment.style.flexGrow = option.weight;
    segment.style.setProperty("--segment-color", segmentColor(index));
    segment.textContent = `${option.name} ${chance}%`;

    if (option === highlightedOption) {
      segment.classList.add("is-hit");
    }

    els.targetTrack.append(segment);
  });
}

function renderOptions(highlightedOption) {
  els.optionList.innerHTML = "";

  if (state.currentOptions.length === 0) {
    const item = document.createElement("div");
    item.className = "option-item";
    item.textContent = "Ruoka lisätty istuntoon";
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

function renderSession() {
  renderMealList();
  renderIngredientList();
  els.copyButton.disabled = combinedIngredients().length === 0;
}

function renderMealList() {
  els.mealList.innerHTML = "";

  if (state.meals.length === 0) {
    const item = document.createElement("li");
    item.textContent = "Ei vielä ruokia";
    els.mealList.append(item);
    return;
  }

  state.meals.forEach((meal) => {
    const item = document.createElement("li");
    item.textContent = meal.name;
    els.mealList.append(item);
  });
}

function renderIngredientList() {
  els.ingredientList.innerHTML = "";

  const ingredients = combinedIngredients();
  if (ingredients.length === 0) {
    const item = document.createElement("li");
    item.textContent = "Ainekset ilmestyvät tähän";
    els.ingredientList.append(item);
    return;
  }

  ingredients.forEach((ingredient) => {
    const item = document.createElement("li");
    item.textContent = ingredient;
    els.ingredientList.append(item);
  });
}

function segmentColor(index) {
  const colors = ["#d94f30", "#187064", "#2f6f9f", "#e2a83b", "#28323d", "#9b4d2d"];
  return colors[index % colors.length];
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function easeOutCubic(progress) {
  return 1 - Math.pow(1 - progress, 3);
}

function bouncePosition(distance) {
  const cyclePosition = distance % 200;
  return cyclePosition <= 100 ? cyclePosition : 200 - cyclePosition;
}

els.playButton.addEventListener("click", togglePlay);
els.resetButton.addEventListener("click", resetSession);
els.copyButton.addEventListener("click", copyShoppingList);

init();
