// Tests the Extra Info feature: node scripts/extra-info-test.mjs (backend must be running)
const BASE = process.env.API ?? "http://localhost:3001";
const post = (path, body) =>
  fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(
    async (r) => ({ status: r.status, body: await r.json() }),
  );

console.log("health", await (await fetch(BASE + "/api/health")).json());

// 1. Text with only extra info (used to fail with "couldn't find any details")
const r1 = await post("/api/profile/extract", {
  paragraph: "I'm applying for the Summer Research Program. My hobbies are hiking and chess.",
  extraInfo: "",
});
console.log("extract #1", r1.status, r1.body.source, JSON.stringify(r1.body.profile.extraInfo));

// 2. Second round updates the existing notes
const r2 = await post("/api/profile/extract", {
  paragraph: "I also enjoy photography on weekends.",
  extraInfo: r1.body.profile.extraInfo,
});
console.log("extract #2", r2.status, JSON.stringify(r2.body.profile.extraInfo));

// 3. Mapping uses the notes for Hobbies, leaves unrelated fields alone
const profile = {
  firstName: "Jordan", lastName: "Lee", email: "jlee@example.test",
  skills: ["Python"], extraInfo: r2.body.profile.extraInfo,
};
const f = (fieldId, label, name) => ({ fieldId, label, name, id: name, placeholder: "", type: "text", options: [] });
const map = await post("/api/form/map", {
  profile,
  fields: [
    f("f1", "First Name", "first_name"),
    f("f2", "Hobbies & interests", "hobbies"),
    f("f3", "Emergency contact name", "emergency_contact"),
    f("f4", "Passport number", "passport"),
  ],
});
console.log("map", map.status, "aiUsed:", map.body.aiUsed, map.body.warning ?? "");
for (const m of map.body.mappings) console.log("  ", m.fieldId, m.profileKey, JSON.stringify(m.value), m.confidence, m.source, "-", m.reason);
