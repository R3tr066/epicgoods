# Epicgoods Scratch Card

A Vue 3 scratch-card demo. For epicgoods job interview. Choose either launch method below; Docker is not
required if you use the local Node.js option.

## Option 1: Launch with Docker

The app is served as a production preview, so build its assets once before
starting the container. Install [Node.js 24.12 or newer](https://nodejs.org/)
and npm, then from the repository root run:

```sh
cd app
npm ci
npm run build
cd ..
```

Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) (or
Docker Engine with the Compose plugin), then from the repository root run:

```sh
docker compose up --build
```

When the container is ready, open <http://localhost:5173>. To stop it, press
`Ctrl+C`, then run:

```sh
docker compose down
```

If port 5173 is already in use, start it on another port:

```sh
APP_PORT=5174 docker compose up --build
```

Then open <http://localhost:5174>. The container mounts the local `app/`
folder, so build output is read from `app/dist`. Rebuild the app and restart the
container after source changes.

## Option 2: Launch locally without Docker

Install [Node.js 24.12 or newer](https://nodejs.org/) and npm. From the
repository root run:

```sh
cd app
npm ci
npm run build
npm run preview
```

Open the local URL printed by Vite (usually <http://localhost:5173>). Stop the
server with `Ctrl+C`.

---
PS: if you use the app on mobile when winning prize phone vibrates
