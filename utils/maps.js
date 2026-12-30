const ExpressError = require("./ExpressError.js");

async function geocode(location, country) {
    if (!process.env.MAPBOX_TOKEN) return undefined;

    const url = new URL("https://api.mapbox.com/search/geocode/v6/forward");
    url.search = new URLSearchParams({
        q: `${location}, ${country}`,
        limit: "1",
        permanent: "true",
        access_token: process.env.MAPBOX_TOKEN,
    });

    let result;
    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (!response.ok) throw new Error(`Mapbox HTTP ${response.status}`);
        result = await response.json();
    } catch {
        throw new ExpressError(502, "The map service is unavailable. Please try again.");
    }

    const coordinates = result.features?.[0]?.geometry?.coordinates;
    if (!Array.isArray(coordinates) || coordinates.length !== 2
        || !coordinates.every(Number.isFinite) || Math.abs(coordinates[0]) > 180
        || Math.abs(coordinates[1]) > 90) {
        throw new ExpressError(422, "Location could not be found. Check the location and country.");
    }
    return { type: "Point", coordinates };
}

module.exports = { geocode };
