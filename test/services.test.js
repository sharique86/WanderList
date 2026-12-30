const test = require("node:test");
const assert = require("node:assert/strict");
const { geocode } = require("../utils/maps.js");
const { uploadImage, removeImage } = require("../utils/images.js");
const { v2: cloudinary } = require("cloudinary");
function setEnv(t, key, value) {
  const old = process.env[key];
  t.after(() => {
    if (old === undefined) delete process.env[key];
    else process.env[key] = old;
  });
  if (value === undefined) delete process.env[key];
  else process.env[key] = value;
}
test("geocode is optional without a token", async (t) => {
  setEnv(t, "MAPBOX_TOKEN");
  t.mock.method(globalThis, "fetch", () => {
    throw new Error("unexpected request");
  });
  assert.equal(await geocode("Malibu", "USA"), undefined);
});
test("geocode returns a valid point", async (t) => {
  setEnv(t, "MAPBOX_TOKEN", "test-token");
  let query;
  t.mock.method(globalThis, "fetch", async (url) => {
    query = url.searchParams.get("q");
    return {
      ok: true,
      json: async () => ({
        features: [{ geometry: { coordinates: [-118.7, 34.0] } }],
      }),
    };
  });
  assert.deepEqual(await geocode("Malibu", "USA"), {
    type: "Point",
    coordinates: [-118.7, 34.0],
  });
  assert.equal(query, "Malibu, USA");
});
test("geocode rejects invalid coordinates", async (t) => {
  setEnv(t, "MAPBOX_TOKEN", "test-token");
  t.mock.method(globalThis, "fetch", async () => ({
    ok: true,
    json: async () => ({ features: [{ geometry: { coordinates: [181, 0] } }] }),
  }));
  await assert.rejects(geocode("bad", "place"), /Location could not be found/);
});
test("upload reports unavailable without configuration", async (t) => {
  setEnv(t, "CLOUDINARY_URL");
  await assert.rejects(
    uploadImage({ buffer: Buffer.from("x") }),
    /Image uploads are unavailable/,
  );
});
test("upload and managed cleanup use Cloudinary", async (t) => {
  setEnv(t, "CLOUDINARY_URL", "test");
  let bytes;
  let deleted;
  t.mock.method(cloudinary.uploader, "upload_stream", (options, cb) => ({
    end: (buffer) => {
      bytes = buffer;
      cb(null, {
        secure_url: "https://example.com/image",
        public_id: "wanderlust/id",
      });
    },
  }));
  t.mock.method(cloudinary.uploader, "destroy", async (id) => {
    deleted = id;
  });
  const buffer = Buffer.from("image");
  const image = await uploadImage({ buffer });
  assert.deepEqual(image, {
    url: "https://example.com/image",
    filename: "wanderlust/id",
    managed: true,
  });
  assert.deepEqual(bytes, buffer);
  await removeImage(image);
  assert.equal(deleted, "wanderlust/id");
});
