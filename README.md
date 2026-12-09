# Fridgful Original

A portfolio refresh of my original university project, built around two workflows: keeping shopping lists and finding recipes by name or ingredient. This version retains the original Fridgful logo and uses plain HTML, CSS and JavaScript with a small Node.js and Express backend.

- Create, rename and delete shopping lists. Add, edit and remove ingredients with quantities.
- Search a small bundled catalogue by recipe name or ingredient and filter it by meal type.
- Keep changes across server restarts with a local SQLite database.

## Run locally

Use Node.js 24 and npm. From the repository root:

```sh
npm ci
npm start
```

Open [Fridgful Original](http://127.0.0.1:8080). Start with **Shopping lists** and create a list, or search for **chickpeas** from the home page.

The server creates `data/fridgful.sqlite` on first launch. The database stays on your machine and is ignored by Git. For a custom port or database location, copy `.env.example` to `.env`, edit the values, then run `node --env-file=.env server.js`.

## Tests

```sh
npm test
```

The integration tests cover list and ingredient changes, persistence across database restarts, and public file serving.

## About this edition

The coursework used MySQL. This portfolio version uses SQLite so the original workflows can run without installing a separate database or configuring credentials. It starts with an empty shopping-list database. The recipe catalogue is bundled sample data, and the app runs as a single-user prototype on localhost.

The code is distributed under the [MIT licence](LICENSE).
