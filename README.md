# Pauze

Spelletjes voor tussendoor: elke dag 5 nieuwe puzzels en 5 arcadespellen, met een ranglijst voor collega's.

- **Site**: statische bestanden (`index.html`, `css/`, `js/`), geen build-stap. Elke push naar `main` zet de site via GitHub Pages online (`.github/workflows/pages.yml`).
- **Ranglijst en inloggen**: Supabase. Spelers kiezen een naam en een pincode van 4 tot 6 cijfers. De database-setup staat in `supabase/setup.sql`; dit script mag je vaker draaien. De koppeling (project-URL en publieke sleutel) staat in `js/config.js`.
- **Spellen**: elk spel is één bestand in `js/games/`, volgens het contract in `GAME_API.md`.

## Beheer

- **Speler verwijderen** (bijvoorbeeld bij valsspelen): Supabase → Table editor → `pz_players` → rij verwijderen.
- **Pincode vergeten**: verwijder de speler, dan kan die opnieuw beginnen met dezelfde naam.
- **Lokaal testen**: open `index.html` in de browser, of start `npx serve .`.
