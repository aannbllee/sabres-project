import csv
from pathlib import Path

import requests
from bs4 import BeautifulSoup


URL = "https://www.nhl.com/sabres/roster"
OUTPUT_CSV = Path(__file__).with_name("sabres_roster.csv")


def fetch_player_rows(url: str = URL) -> list[dict[str, str]]:
	response = requests.get(
		url,
		headers={
			"User-Agent": (
				"Mozilla/5.0 (X11; Linux x86_64) "
				"AppleWebKit/537.36 (KHTML, like Gecko) "
				"Chrome/124.0.0.0 Safari/537.36"
			)
		},
		timeout=30,
	)

	response.raise_for_status()

	soup = BeautifulSoup(response.text, "html.parser")

	rows: list[dict[str, str]] = []

	# NHL roster pages typically use:
	# - table rows OR
	# - div-based "roster-player" cards

	player_cards = soup.select("tbody tr")

	# fallback if table isn't present
	if not player_cards:
		player_cards = soup.select("[class*='RosterPlayer'], [class*='roster-player'], tr")

	for row in player_cards:
		cells = row.find_all(["td", "th", "div", "span"])

		# skip empty/non-player rows
		text_values = [c.get_text(strip=True) for c in cells if c.get_text(strip=True)]

		if len(text_values) < 4:
			continue

		try:
			# Heuristic-based parsing (since NHL markup is inconsistent)

			player_name = text_values[1] if len(text_values) > 1 else ""
			jersey_number = text_values[0] if text_values[0].isdigit() else ""

			position = ""
			shoots = ""
			height = ""
			weight = ""

			# scan for patterns
			for val in text_values:
				if val in ["C", "LW", "RW", "D", "G"]:
					position = val
				elif val in ["L", "R"]:
					shoots = val
				elif '"' in val or "cm" in val or "ft" in val:
					height = val
				elif val.isdigit() and len(val) > 2:
					weight = val

			if not player_name:
				continue

			rows.append(
				{
					"player_name": player_name,
					"jersey_number": jersey_number,
					"position": position,
					"shoots": shoots,
					"height": height,
					"weight": weight,
				}
			)

		except Exception:
			continue

	rows.sort(key=lambda r: r["player_name"])
	return rows


def write_csv(rows: list[dict[str, str]], output_path: Path = OUTPUT_CSV) -> None:
	output_path.parent.mkdir(parents=True, exist_ok=True)

	with output_path.open("w", newline="", encoding="utf-8") as csvfile:
		writer = csv.DictWriter(
			csvfile,
			fieldnames=[
				"player_name",
				"jersey_number",
				"position",
				"shoots",
				"height",
				"weight",
			],
		)

		writer.writeheader()
		writer.writerows(rows)


def main() -> None:
	rows = fetch_player_rows()
	write_csv(rows)
	print(f"Wrote {len(rows)} rows to {OUTPUT_CSV}")

if __name__ == "__main__":
	main()