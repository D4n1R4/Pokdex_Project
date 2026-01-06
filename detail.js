const params = new URLSearchParams(window.location.search);
const id = params.get("id");

const elName = document.getElementById("pokemonName");
const elId = document.getElementById("pokemonId");
const elImg = document.getElementById("pokemonImage");
const elTypes = document.getElementById("pokemonTypes");
const elHeight = document.getElementById("pokemonHeight");
const elWeight = document.getElementById("pokemonWeight");
const elAbilities = document.getElementById("pokemonAbilities");
const elStats = document.getElementById("pokemonStats");
const elMoves = document.getElementById("pokemonMoves");
const elSprites = document.getElementById("pokemonSprites");
const elTMMoves = document.getElementById("pokemonTMMoves");

function cap(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

function formatId(n) {
  return `#${String(n).padStart(3, "0")}`;
}

function dmToM(dm) {
  return (dm / 10).toFixed(1) + " m";
}

function hgToKg(hg) {
  return (hg / 10).toFixed(1) + " kg";
}

function statLabel(apiName) {
  const map = {
    hp: "HP",
    attack: "Attack",
    defense: "Defense",
    "special-attack": "Sp. Atk",
    "special-defense": "Sp. Def",
    speed: "Speed"
  };
  return map[apiName] ?? apiName;
}

function statMaxGuess(apiName) {
  const map = {
    hp: 255,
    attack: 190,
    defense: 230,
    "special-attack": 194,
    "special-defense": 230,
    speed: 200
  };
  return map[apiName] ?? 200;
}

async function loadPokemon() {
  if (!id) {
    elName.textContent = "Keine Pokémon-ID gefunden.";
    return;
  }

  try {
    const res = await fetch(`https://pokeapi.co/api/v2/pokemon/${id}`);
    if (!res.ok) {
      elName.textContent = "Pokémon nicht gefunden.";
      return;
    }
    const pokemon = await res.json();

    // Title
    elName.textContent = cap(pokemon.name);
    elId.textContent = formatId(pokemon.id);

    // Image
    const artwork = pokemon.sprites?.other?.["official-artwork"]?.front_default;
    const fallback = pokemon.sprites?.front_default;
    elImg.src = artwork || fallback || "";
    elImg.alt = pokemon.name;

    // Types
    elTypes.innerHTML = "";
    const typeNames = pokemon.types.map(t => t.type.name);
    pokemon.types.forEach(t => {
      const span = document.createElement("span");
      span.className = `type ${t.type.name}`;
      span.textContent = t.type.name;
      elTypes.appendChild(span);
    });

    // Facts
    elHeight.textContent = dmToM(pokemon.height);
    elWeight.textContent = hgToKg(pokemon.weight);
    elAbilities.textContent = pokemon.abilities
      .map(a => cap(a.ability.name.replace("-", " ")))
      .join(", ");

    // Stats
    elStats.innerHTML = "";
    pokemon.stats.forEach(s => {
      const row = document.createElement("div");
      row.className = "stat-row";

      const label = document.createElement("div");
      label.className = "stat-label";
      label.textContent = statLabel(s.stat.name);

      const bar = document.createElement("div");
      bar.className = "stat-bar";

      const fill = document.createElement("div");
      fill.className = "stat-fill";

      const max = statMaxGuess(s.stat.name);
      const pct = Math.min(100, Math.round((s.base_stat / max) * 100));
      fill.style.width = pct + "%";

      const value = document.createElement("div");
      value.className = "stat-value";
      value.textContent = s.base_stat;

      bar.appendChild(fill);
      row.appendChild(label);
      row.appendChild(bar);
      row.appendChild(value);

      elStats.appendChild(row);
    });

    // Level-Up Moves: nach Level sortiert
    const levelUpMoves = pokemon.moves
      .map(m => {
        const levelEntries = m.version_group_details
          .filter(v => v.move_learn_method.name === "level-up");
        if (levelEntries.length === 0) return null;
        const minLevel = Math.min(...levelEntries.map(v => v.level_learned_at));
        return { name: m.move.name, level: minLevel };
      })
      .filter(Boolean)
      .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));

    elMoves.innerHTML = "";
    if (levelUpMoves.length === 0) {
      elMoves.innerHTML = "<li>Keine Level-Up Moves gefunden.</li>";
    } else {
      levelUpMoves.forEach(move => {
        const li = document.createElement("li");
        li.textContent = `Lvl ${move.level}: ${move.name.replaceAll("-", " ")}`;
        elMoves.appendChild(li);
      });
    }

    // TM/Machine Moves: alphabetisch, ohne Duplikate
    const tmMoves = [...new Set(
      pokemon.moves
        .filter(m => m.version_group_details.some(v => v.move_learn_method.name === "machine"))
        .map(m => m.move.name)
    )].sort((a, b) => a.localeCompare(b));

    elTMMoves.innerHTML = "";
    if (tmMoves.length === 0) {
      elTMMoves.innerHTML = "<li>Keine TM Moves gefunden.</li>";
    } else {
      tmMoves.forEach(name => {
        const li = document.createElement("li");
        li.textContent = name.replaceAll("-", " ");
        elTMMoves.appendChild(li);
      });
    }

    // Sprites
    const spriteCandidates = [
      { key: "front_default", label: "Front" },
      { key: "back_default", label: "Back" },
      { key: "front_shiny", label: "Shiny" },
      { key: "back_shiny", label: "Back Shiny" }
    ];

    elSprites.innerHTML = "";
    spriteCandidates.forEach(s => {
      const url = pokemon.sprites?.[s.key];
      if (!url) return;

      const item = document.createElement("div");
      item.className = "sprite-item";

      const img = document.createElement("img");
      img.src = url;
      img.alt = `${pokemon.name} ${s.label}`;
      img.loading = "lazy";

      const caption = document.createElement("div");
      caption.className = "sprite-label";
      caption.textContent = s.label;

      item.appendChild(img);
      item.appendChild(caption);
      elSprites.appendChild(item);
    });

    // Hero tint by first type
    const hero = document.getElementById("detailHero");
    hero.classList.add(`hero-${typeNames[0]}`);

  } catch (e) {
    console.error(e);
    elName.textContent = "Fehler beim Laden der Pokémon-Daten.";
  }
}

loadPokemon();
