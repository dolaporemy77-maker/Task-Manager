# Task Manager (Vanilla JavaScript)

A multi-feature Task Management Web Application built with **vanilla JavaScript** (no external libraries).

## Features
- CRUD: Add, view, edit, delete tasks
- Categories + filter by category
- Search by title/description
- Sort by creation date or priority
- Mark tasks completed (strikethrough)
- High-priority notifications (3–5 seconds)
- Dark/Light theme toggle (saved)
- Validation + error messages
- Responsive design

## Run locally
1. Download the project
2. Open `index.html` in your browser

> Tip: If your browser blocks localStorage in file mode, run a local server:
- VS Code → Live Server extension → “Open with Live Server”

## Deploy (GitHub Pages)
1. Create a GitHub repo and upload `index.html`, `styles.css`, `app.js`
2. Go to **Settings → Pages**
3. Source: **Deploy from a branch**
4. Branch: **main** and folder **/(root)**
5. Save and wait for the published URL

## Notes
- Tasks persist using `localStorage` under key `tm_tasks_v1`.
- Theme preference persists using `localStorage` under key `tm_theme`.
