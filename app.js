const GAME_CONFIG = {
  dataUrl: "foods.json",
  minRollMs: 1000,
  maxRollMs: 5000,
  // Number of rolls an item is excluded after being selected (per session)
  cooldownRolls: 1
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
  roll: null,
  // map of name -> remainingCooldownRolls
  disabledFoods: new Map()
};

const els = {
  phaseLabel: document.querySelector("#phaseLabel"),
  resultLabel: document.querySelector("#resultLabel"),
  resultText: document.querySelector("#resultText"),
  choicePath: document.querySelector("#choicePath"),
  optionList: document.querySelector("#optionList"),
  playButton: document.querySelector("#playButton"),
  playButtonSticky: document.querySelector("#playButtonSticky"),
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

// (Unlimited removals) No per-session removal limits.

// optional UI controls
els.clearDisabledButton = document.querySelector("#clearDisabledButton");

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

  // Decrease cooldown counters at the start of each roll
  for (const [name, remaining] of Array.from(state.disabledFoods.entries())) {
    const next = remaining - 1;
    if (next > 0) state.disabledFoods.set(name, next);
    else state.disabledFoods.delete(name);
  }

  // Determine which options should participate in this roll.
  let optionsForRoll = state.currentOptions;
  // For top-level selection, exclude disabled foods if possible
  if (state.selectedPath.length === 0 && state.currentOptions.length > 0) {
    const filtered = state.currentOptions.filter((o) => !(state.disabledFoods.get(o.name) > 0));
    if (filtered.length > 0) optionsForRoll = filtered;
  }

  state.isRolling = true;
  state.roll = {
    duration,
    startAt: 0,
    startPosition: state.markerPosition,
    travel: fullPasses * 200 + targetPosition,
    options: optionsForRoll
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
  const selected = pickByMarker(state.roll && state.roll.options ? state.roll.options : state.currentOptions, state.markerPosition);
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

// Select an option immediately (user clicked it) — reuse finishRoll outcome without animation
function selectOption(option) {
  if (state.isRolling) return;
  if (!option) return;
  // If top-level and option is disabled via cooldown, ignore click
  if (state.selectedPath.length === 0 && (state.disabledFoods.get(option.name) > 0)) return;

  state.selectedPath.push(option);

  if (Array.isArray(option.children) && option.children.length > 0) {
    state.currentOptions = option.children;
    state.markerPosition = 0;
    els.targetMarker.style.left = "0%";
    els.resultLabel.textContent = "Osuma";
    els.resultText.textContent = option.name;
  } else {
    state.currentOptions = [];
    addCurrentMeal();
    els.resultLabel.textContent = "Lisätty listaan";
    els.resultText.textContent = mealName(state.selectedPath);
  }

  render(option);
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
  // Mark top-level meal with cooldown to reduce repeats
  const top = state.selectedPath[0] && state.selectedPath[0].name;
  if (top) state.disabledFoods.set(top, GAME_CONFIG.cooldownRolls);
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
  state.disabledFoods.clear();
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
    if (meal.removed) return; // skip removed meals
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

  // If rolling and we have a filtered set for the current roll, render that set so the marker matches
  const trackOptions = (state.isRolling && state.roll && state.roll.options) ? state.roll.options : state.currentOptions;
  const totalWeight = trackOptions.reduce((sum, option) => sum + option.weight, 0);

  trackOptions.forEach((option, index) => {
    const segment = document.createElement("div");
    const chance = Math.round((option.weight / totalWeight) * 100);

    segment.className = "target-segment";
    if (!state.isRolling && state.disabledFoods.get(option.name) > 0) {
      segment.style.opacity = "0.45";
    }
    segment.style.flexGrow = option.weight;
    segment.style.setProperty("--segment-color", segmentColor(index));
    segment.textContent = `${option.name} ${chance}%`;

    if (option === highlightedOption) {
      segment.classList.add("is-hit");
    }

    // clicking a track segment selects it immediately
    segment.style.cursor = "pointer";
    segment.addEventListener("click", () => selectOption(option));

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

    // If we're at top-level, expose a disable toggle to remove from subsequent rolls in this session
    if (state.selectedPath.length === 0) {
      const toggle = document.createElement("input");
      toggle.type = "checkbox";
      toggle.className = "disable-toggle";
      toggle.title = "Poista arvonnasta (istunnon ajaksi)";
      toggle.checked = state.disabledFoods.get(option.name) > 0;
      toggle.addEventListener("change", () => {
        if (toggle.checked) state.disabledFoods.set(option.name, GAME_CONFIG.cooldownRolls);
        else state.disabledFoods.delete(option.name);
        render();
      });
      item.append(toggle, name, weight);
    } else {
      item.append(name, weight);
    }
    // Allow clicking the name to immediately select this option
    name.style.cursor = "pointer";
    name.addEventListener("click", () => selectOption(option));
    els.optionList.append(item);
  });
}

// Wire additional UI controls
if (els.playButtonSticky) {
  els.playButtonSticky.addEventListener("click", () => {
    // Mirror primary button behaviour
    els.playButton.click();
  });
}

if (els.clearDisabledButton) {
  els.clearDisabledButton.addEventListener("click", () => {
    state.disabledFoods.clear();
    render();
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

  state.meals.forEach((meal, idx) => {
    const item = document.createElement("li");
    const left = document.createElement("div");
    left.textContent = meal.name;
    left.style.flex = "1";

    const controls = document.createElement("div");
    controls.style.display = "flex";
    controls.style.gap = "8px";

    const btn = document.createElement("button");
    btn.className = "ghost-button";
    if (meal.removed) {
      item.style.opacity = "0.5";
      btn.textContent = "Palauta";
      btn.addEventListener("click", () => {
        toggleRemoveMeal(idx);
      });
    } else {
      btn.textContent = "Poista";
      btn.addEventListener("click", () => {
        toggleRemoveMeal(idx);
      });
    }

    controls.appendChild(btn);
    item.append(left, controls);
    item.style.display = "flex";
    item.style.alignItems = "center";
    els.mealList.append(item);
  });
}

function toggleRemoveMeal(index) {
  const meal = state.meals[index];
  if (!meal) return;

  if (meal.removed) {
    // restore
    meal.removed = false;
  } else {
    // mark removed (unlimited)
    meal.removed = true;
  }

  render();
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
