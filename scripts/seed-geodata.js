// scripts/seed-geodata.js
/* Usage: node scripts/seed-geodata.js
   Make sure MONGO_URI is available in env or change the default below.
*/
const mongoose = require('mongoose');
const countries = require('world-countries');
const ISO6391 = require('iso-639-1');

const MONGO = process.env.MONGO_URI || 'mongodb://localhost:27017/SearchTool';

async function main() {
  await mongoose.connect(MONGO, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
  });

  const db = mongoose.connection.db;

  // Languages
  const languages = ISO6391.getAllNames(); // array of names
  const languageDocs = [...new Set(languages)].map((name) => ({ name }));

  // Countries & regions & nationalities
  // world-countries structure: each item has name.common, cca2, region, subregion, demonyms
  const countryDocs = [];
  const nationalitySet = new Set();
  const regionSet = new Set();

  for (const c of countries) {
    const name =
      (c.name && (c.name.common || c.name.official)) || c.cca2 || 'Unknown';
    const cca2 = c.cca2 || null;
    const region = c.region || 'Unknown';
    const subregion = c.subregion || null;

    // demonyms.eng may have male/female; prefer male then female then fallback
    let nationality = null;
    try {
      nationality =
        (c.demonyms &&
          c.demonyms.eng &&
          (c.demonyms.eng.m || c.demonyms.eng.f)) ||
        null;
    } catch (e) {
      nationality = null;
    }
    if (!nationality) {
      // fallback: "Xan" (not perfect, but works)
      nationality = `${name}`;
    }

    countryDocs.push({
      cca2,
      name,
      region,
      subregion,
    });

    nationalitySet.add(nationality);
    regionSet.add(region);
  }

  const regionDocs = Array.from(regionSet).map((r) => ({ name: r }));
  const nationalityDocs = Array.from(nationalitySet).map((n) => ({ name: n }));

  console.log('Languages:', languageDocs.length);
  console.log('Countries:', countryDocs.length);
  console.log('Regions:', regionDocs.length);
  console.log('Nationalities:', nationalityDocs.length);

  // Insert or upsert (we will drop existing collections to avoid duplicates)
  const collections = await db.listCollections().toArray();
  const existing = collections.map((c) => c.name);

  // helper to replace collection
  async function replaceCollection(name, docs) {
    if (existing.includes(name)) {
      await db.collection(name).drop();
      console.log('Dropped collection', name);
    }
    if (docs.length) {
      await db.collection(name).insertMany(docs);
      console.log('Inserted', docs.length, 'into', name);
    }
  }

  await replaceCollection('languages', languageDocs);
  await replaceCollection('countries', countryDocs);
  await replaceCollection('regions', regionDocs);
  await replaceCollection('nationalities', nationalityDocs);

  console.log('Seeding completed.');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
