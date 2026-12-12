// Quick API smoke test: node scripts/smoke.mjs (backend must be running)
const BASE = process.env.API ?? "http://localhost:3001";
const post = (path, body) =>
  fetch(BASE + path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).then(
    async (r) => ({ status: r.status, body: await r.json() }),
  );

console.log("health", await (await fetch(BASE + "/api/health")).json());

const ex = await post("/api/profile/extract", {
  paragraph:
    "Hi, I'm Jordan Lee. I study Software Engineering at Northbridge University and I'm in my third year. My email is jlee@example.test and my phone is +1 555 010 0199. I live in Austin, USA. My skills include Python, React and public speaking.",
});
console.log("extract", ex.status, JSON.stringify(ex.body));

console.log("extract empty", (await post("/api/profile/extract", { paragraph: "" })).status);

const f = (fieldId, label, name = "", type = "text", options = [], placeholder = "") => ({ fieldId, label, name, id: name, placeholder, type, options });
const map = await post("/api/form/map", {
  profile: ex.body.profile,
  fields: [
    f("f1", "First Name", "first_name"),
    f("f2", "Last Name", "last_name"),
    f("f3", "Email Address", "email", "email"),
    f("f4", "Mobile", "mobile", "tel"),
    f("f5", "Country", "country", "select", ["Select…", "Canada", "United States", "USA", "Germany"]),
    f("f6", "Institution", "school"),
    f("f7", "Major / Field of study", "major"),
    f("f8", "Tell us about your hobbies", "hobbies"),
    f("f9", "Card number", "cc_number"),
    f("f10", "Passport number", "passport"),
    f("f11", "Full name", "fullname"),
    f("f12", "Which city do you currently call home?", "q12"),
    f("f13", "Year of study", "year", "select", ["1st", "2nd", "3rd", "4th"]),
  ],
});
console.log("map", map.status, map.body.aiUsed, map.body.warning ?? "");
for (const m of map.body.mappings) console.log("  ", m.fieldId, m.profileKey, JSON.stringify(m.value), m.confidence, m.source, "-", m.reason);
