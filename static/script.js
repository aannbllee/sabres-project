const POSITIONS = ["C", "LW", "RW", "D", "G"];

const playerSearch = document.getElementById("playerSearch");
const suggestionList = document.getElementById("suggestionList");
const clearPlayer = document.getElementById("clearPlayer");

const resultsSection = document.getElementById("resultsSection");
const selectedPlayerName = document.getElementById("selectedPlayerName");
const selectedPlayerMeta = document.getElementById("selectedPlayerMeta");
const detailPanel = document.getElementById("detailPanel");

let playerCatalog = [];
let playerByName = new Map();
let currentPlayer = null;
let _isSelecting = false;

function openSuggestions() {
	suggestionList.hidden = false;
	suggestionList.classList.add("show");
}

function closeSuggestions() {
	suggestionList.classList.remove("show");
}

function normalizeName(name) {
	return name.trim().toLowerCase();
}

async function fetchPlayers() {
	const res = await fetch("/players");
	const data = await res.json();

	if (!Array.isArray(data)) return [];

	playerCatalog = data
		.map((p) => ({
			player_name: p.player_name,
		}))
		.sort((a, b) => a.player_name.localeCompare(b.player_name));

	playerByName = new Map(
		playerCatalog.map((p) => [normalizeName(p.player_name), p]),
	);
}

function renderSuggestions(matches) {
	suggestionList.innerHTML = "";

	if (!matches.length) {
		closeSuggestions();
		return;
	}

	const fragment = document.createDocumentFragment();

	for (const player of matches) {
		const button = document.createElement("button");
		button.type = "button";
		button.className = "suggestion-item";

		// NO IMAGE — text only
		button.innerHTML = `<span>${player.player_name}</span>`;

		button.addEventListener("pointerdown", (ev) => {
			ev.preventDefault();
			_isSelecting = true;

			playerSearch.value = player.player_name;
			closeSuggestions();
			selectPlayer(player.player_name);

			setTimeout(() => (_isSelecting = false), 50);
		});

		fragment.appendChild(button);
	}

	suggestionList.appendChild(fragment);
	openSuggestions();
}

async function fetchPlayerStats(playerName) {
	const res = await fetch(
		`/player_stats?player_name=${encodeURIComponent(playerName)}`
	);

	const data = await res.json();
	if (data.error) return null;

	return data;
}

function renderPlayerDetails(stats) {
	// NO IMAGE BLOCK
	detailPanel.innerHTML = `
		<div class="detail-head">
			<div>
				<h3>${stats.player_name}</h3>
				<p>${stats.position}</p>
			</div>
		</div>

		<div class="stat-grid">
			<div class="stat-card">
				<span>Jersey</span>
				<strong>${stats.jersey_number || "-"}</strong>
			</div>

			<div class="stat-card">
				<span>Height</span>
				<strong>${stats.height || "-"}</strong>
			</div>

			<div class="stat-card">
				<span>Weight</span>
				<strong>${stats.weight || "-"}</strong>
			</div>
		</div>
	`;
}

async function selectPlayer(playerName) {
	currentPlayer = playerName;

	selectedPlayerName.textContent = playerName;
	selectedPlayerMeta.textContent = "Loading player data...";

	resultsSection.hidden = false;

	const stats = await fetchPlayerStats(playerName);

	if (!stats) {
		selectedPlayerMeta.textContent = "No data found for this player.";
		detailPanel.innerHTML = `<p class="empty-state">No stats available.</p>`;
		return;
	}

	selectedPlayerMeta.textContent = "Player loaded from database.";
	renderPlayerDetails(stats);
}

function resetSelection() {
	currentPlayer = null;
	playerSearch.value = "";
	resultsSection.hidden = true;
}

function setupSearchEvents() {
	suggestionList.hidden = false;
	closeSuggestions();

	playerSearch.addEventListener("input", () => {
		if (_isSelecting) return;

		const query = playerSearch.value.trim();

		if (!query) {
			closeSuggestions();
			return;
		}

		const normalized = normalizeName(query);

		const matches = playerCatalog
			.filter((p) => normalizeName(p.player_name).includes(normalized))
			.slice(0, 8);

		renderSuggestions(matches);
	});

	playerSearch.addEventListener("keydown", (event) => {
		if (event.key !== "Enter") return;

		const raw = playerSearch.value.trim();
		if (!raw) return;

		const match = playerByName.get(normalizeName(raw));

		if (match) {
			selectPlayer(match.player_name);
			closeSuggestions();
		}
	});

	document.addEventListener("click", (e) => {
		if (!e.target.closest(".search-panel")) {
			closeSuggestions();
		}
	});

	clearPlayer.addEventListener("click", resetSelection);
}

async function bootstrap() {
	await fetchPlayers();
	setupSearchEvents();
}

bootstrap();