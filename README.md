# Pitchpop

A browser party game for two teams of up to five. Players can share a device or join by room code. Includes voice chat, four sound packs, four themes and 600 double-sided cards.

## Deployment

GitHub Pages serves the docs directory on main. All asset paths are relative so invite links preserve the project path. The browser calls the separate Pitchpop multiplayer API over HTTPS. No credentials or room records belong in this repository.

The server uses a Cloudflare Worker with a D1 database bound as DB. The schema is in drizzle. The route in app/api handles room requests and permits the GitHub Pages origin. Server changes need their own deployment.

## Testing

Run `npm test` with Node 24. No package install is needed. The tests use an in-memory SQLite database.
