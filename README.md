# RotMG build lab

[Open Build Lab](https://masonhan2024.github.io/rotmg-build-lab/) · [Downloads](https://masonhan2024.github.io/rotmg-build-lab/#downloads) · [Data sources and assumptions](https://masonhan2024.github.io/rotmg-build-lab/#about)

Compare 69 equipment builds across 19 classes. Change the gear, enchantments or enemy defense to see what drives the estimated damage. The calculator stores your selections in your browser.

## Downloads

- **[Build Lab offline](https://masonhan2024.github.io/rotmg-build-lab/downloads/RotMG-build-lab.zip)** contains one HTML file. Extract it and open it in a browser. The calculator, glossary and puzzle solver work offline. External references require a connection.
- **[GigaDodger offline source](https://masonhan2024.github.io/rotmg-build-lab/downloads/GigaDodger-1.5.0-source.zip)** contains the planner, simulation code and tests from [public snapshot fb6bdda](https://github.com/MasonHan2024/gigadodger-public/tree/fb6bddae288db97271b02a44ff6d60f0a278d157). See the enclosed README for build instructions. It does not include a game client or installer.

## Maintain the site

GitHub Pages serves `docs/` on `main`. Preview that folder with `python -m http.server 8000 --bind 127.0.0.1 --directory docs` and open `http://127.0.0.1:8000/`. After editing the site, run `python tools/pack.py` to rebuild the offline HTML ZIP. The source ZIP is a separate pinned Git archive.

Builds are based on Smite’s Meta Builds Guide in Shiny Hunters. Game data is a snapshot dated 16 December 2026. See **How it works** for the individual data sources, credits and modeling limits. This is an unofficial fan project. All game art and trademarks belong to their respective owners.
