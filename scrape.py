import csv
from pathlib import Path

import requests
from bs4 import BeautifulSoup

URL = "https://www.nhl.com/sabres/roster"
OUTPUT_CSV = Path(__file__).with_name("sabres_roster.csv")


def fetch_player_rows() -> list[dict[str, str]]:
	api_url = "https://api-web.nhle.com/v1/roster/BUF/current"

	response = requests.get(api_url, timeout=30)
	response.raise_for_status()

	data = response.json()

	rows: list[dict[str, str]] = []

	for category in ["forwards", "defensemen", "goalies"]:
		players = data.get(category, [])

		for player in players:
			rows.append(
				{
					"player_name": (
						player.get("firstName", {}).get("default", "")
						+ " "
						+ player.get("lastName", {}).get("default", "")
					).strip(),
					"jersey_number": str(player.get("sweaterNumber", "")),
					"position": player.get("positionCode", ""),
					"shoots": player.get("shootsCatches", ""),
					"height": str(player.get("heightInInches", "")),
					"weight": str(player.get("weightInPounds", "")),
				}
			)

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