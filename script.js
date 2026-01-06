const grid = document.getElementById("pokemonGrid");
const searchInput = document.getElementById("searchInput");

// Lazy Load Parameter
let limit = 50;
let offset = 0;
let loading = false;
let maxPokemon = 1025;

let allPokemonNames = [];
let searchMode = false;

let searchDebounce;
let searchAbortController = null;

// Simple cache: riesiger Performance-Gewinn (keine Doppel-Fetches)
const pokemonCache = new Map();

function cap(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatId(n) {
  return `#${String(n).padStart(3, "0")}`;
}

function showStatus(text) {
  grid.innerHTML = `<p style="padding: 10px; margin: 0;">${text}</p>`;
}

async function getPokemon(id, signal) {
  if (pokemonCache.has(id)) return pokemonCache.get(id);

  const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`, { signal });
  if (!res.ok) throw new Error(`API Fehler (${res.status}) für ID ${id}`);
  const data = await res.json();
  pokemonCache.set(id, data);
  return data;
}

// 1) Nur Pokémon-Namen + IDs laden (leicht & schnell)
async function loadAllPokemonNames() {
  try {
    const res = await fetch("https://pokeapi.co/api/v2/pokemon?limit=2000");
    const data = await res.json();
    allPokemonNames = data.results.map((p, index) => ({
      id: index + 1,
      name: p.name
    }));
  } catch (e) {
    console.error(e);
  }
}
loadAllPokemonNames();

// 2) Lazy Load – lädt echte Pokémon-Daten (parallel)
async function loadPokemonBatch() {
  if (loading || searchMode) return;
  loading = true;

  // Beim ersten Laden eine Statusmeldung
  if (offset === 0 && grid.children.length === 0) {
    showStatus("Lade Pokémon…");
  }

  try {
    const ids = [];
    for (let id = offset + 1; id <= offset + limit && id <= maxPokemon; id++) {
      ids.push(id);
    }

    // parallel laden
    const results = await Promise.all(ids.map(id => getPokemon(id)));
    // falls wir vorher Status-Text gesetzt haben: leeren
    if (grid.children.length === 1 && grid.querySelector("p")) grid.innerHTML = "";

    results.forEach(createCard);

    offset += limit;
  } catch (e) {
    console.error(e);
    showStatus("Fehler beim Laden. Bitte später erneut versuchen.");
  } finally {
    loading = false;
  }
}

// 3) Karte erzeugen (A11y + lazy img)
function createCard(pokemon) {
  const card = document.createElement("div");
  card.classList.add("pokemon-card");

  // A11y: Tastaturbedienung
  card.tabIndex = 0;
  card.setAttribute("role", "button");
  card.setAttribute("aria-label", `Pokémon ${cap(pokemon.name)} öffnen`);

  const goDetail = () => {
    window.location.href = `detail.html?id=${pokemon.id}`;
  };

  card.addEventListener("click", goDetail);
  card.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      goDetail();
    }
  });

  const imgSrc = pokemon.sprites?.other?.["official-artwork"]?.front_default
    || pokemon.sprites?.front_default
    || "";

  card.innerHTML = `
    <div class="image-container">
      <img src="${imgSrc}" alt="${pokemon.name}" loading="lazy">
    </div>

    <p class="pokemon-id">${formatId(pokemon.id)}</p>
    <p class="pokemon-name">${cap(pokemon.name)}</p>

    <div class="types">
      ${pokemon.types
        .map(t => `<span class="type ${t.type.name}">${t.type.name}</span>`)
        .join("")}
    </div>
  `;

  grid.appendChild(card);
}

// 4) Suchfunktion (robust + parallel + abort)
searchInput.addEventListener("input", () => {
  const value = searchInput.value.toLowerCase().trim();

  clearTimeout(searchDebounce);

  searchDebounce = setTimeout(async () => {
    // leer -> zurück zu lazy load
    if (value === "") {
      searchMode = false;
      grid.innerHTML = "";
      offset = 0;
      loadPokemonBatch();
      return;
    }

    // alte Requests abbrechen
    if (searchAbortController) {
      searchAbortController.abort();
    }
    searchAbortController = new AbortController();

    searchMode = true;
    showStatus("Suche…");

    try {
      const filtered = allPokemonNames.filter(p => p.name.includes(value));

      if (filtered.length === 0) {
        showStatus("Keine Treffer gefunden.");
        return;
      }

      // Begrenzung, damit UI nicht durch 400 Treffer explodiert
      const maxResults = 60;
      const slice = filtered.slice(0, maxResults);

      // parallel laden (mit abort signal)
      const results = await Promise.all(
        slice.map(p => getPokemon(p.id, searchAbortController.signal))
      );

      grid.innerHTML = "";
      results.forEach(createCard);

      if (filtered.length > maxResults) {
        const info = document.createElement("p");
        info.style.padding = "10px";
        info.style.margin = "0";
        info.textContent = `Zeige die ersten ${maxResults} Treffer (von ${filtered.length}).`;
        grid.prepend(info);
      }

    } catch (err) {
      if (err.name === "AbortError") return;
      console.error("Suchfehler:", err);
      showStatus("Fehler bei der Suche.");
    }

  }, 200);
});

// 5) Lazy Load Scroll Event
window.addEventListener("scroll", () => {
  const bottomReached =
    window.innerHeight + window.scrollY >= document.body.offsetHeight - 200;

  if (bottomReached && !loading && !searchMode) {
    loadPokemonBatch();
  }
});

// 6) Start: erste Pokémon laden
loadPokemonBatch();
