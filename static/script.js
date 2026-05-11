const playersContainer = document.getElementById("players-container");

async function loadPlayers() {
	try {
		const response = await fetch("/players");
		const players = await response.json();

		playersContainer.innerHTML = "";

		if (players.error) {
			playersContainer.innerHTML = `<p class="error">${players.error}</p>`;
			return;
		}

		players.forEach(player => {
			const card = createPlayerCard(player);
			playersContainer.appendChild(card);
		});
	} catch (error) {
		playersContainer.innerHTML = `<p class="error">Could not load player data.</p>`;
		console.error(error);
	}
}

function createPlayerCard(player) {
	const card = document.createElement("article");
	card.className = "player-card";

	card.innerHTML = `
		<button class="player-button">
			<span class="player-name">${player.player_name}</span>
			<span class="jersey-number">#${player.jersey_number ?? "N/A"}</span>
		</button>

<div class="player-details">
	<p><strong>Position:</strong> ${player.position ?? "N/A"}</p>
	<p><strong>Shoots:</strong> ${player.shoots ?? "N/A"}</p>
	<p><strong>Height:</strong> ${formatHeight(player.height)}</p>
	<p><strong>Weight:</strong> ${player.weight ? player.weight + " lbs" : "N/A"}</p>
</div>
	`;

	const button = card.querySelector(".player-button");

	button.addEventListener("click", () => {
		card.classList.toggle("open");
	});

	return card;
}

function formatHeight(height) {
	if (!height) return "N/A";

	const totalInches = Number(height);

	if (Number.isNaN(totalInches)) {
		return height;
	}

	const feet = Math.floor(totalInches / 12);
	const inches = totalInches % 12;

	return `${feet}'${inches}"`;
}

loadPlayers();