# Wanderlust

## Local run

Requires Node.js 22.13.0 or later and MongoDB. From this project folder, run npm ci, then npm start. The default local database is mongodb://127.0.0.1:27017/majorproject and the default port is 8080.

Open http://localhost:8080/listings. To configure local values, copy .env.example to .env and edit it; .env is ignored by Git.

## Configuration

MONGODB_URI selects the database. Production requires MONGODB_URI and SESSION_SECRET. Use a stable, private session secret in production.

CLOUDINARY_URL enables image uploads. Without it, an image URL can be supplied instead.

MAPBOX_TOKEN enables server-side geocoding; MAPBOX_PUBLIC_TOKEN enables the browser map. A listing also needs coordinates. Without map configuration, the listing provides an OpenStreetMap link.

## Tests

npm test runs the local tests. To include MongoDB integration checks against a local server, run:

```sh
WANDERLUST_TEST_MONGO_URI=mongodb://127.0.0.1:27017 npm test
```

The integration test creates and removes a randomly named test database. The service tests mock Mapbox and Cloudinary; they do not verify live accounts.

## Deployment

render.yaml defines a Node web service, build and start commands, a /health check and environment placeholders. A deployment still needs a project-only repository, a reachable MongoDB database and the service credentials. Set those in the hosting environment, not in source files. After deployment, verify health, signup and login, image upload and map rendering with the actual services.
No deployment is performed by these instructions.
