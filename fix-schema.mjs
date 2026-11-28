// Corrige prisma/schema.prisma : ajoute les relations inverses manquantes sur model User
// (et, avec --pdf, les champs de position du cachet et de la signature).
// Usage, depuis la racine du projet :  node fix-schema.mjs [--pdf]
import fs from "node:fs";

const file = "prisma/schema.prisma";
if (!fs.existsSync(file)) {
  console.error("prisma/schema.prisma introuvable : lancez ce script a la racine du projet.");
  process.exit(1);
}
let s = fs.readFileSync(file, "utf8");
fs.writeFileSync(file + ".bak", s);

function patchModel(name, fields) {
  const start = s.indexOf("model " + name + " {");
  if (start === -1) return;
  const end = s.indexOf("\n}", start);
  const body = s.slice(start, end);
  const missing = fields.filter(([key]) => !new RegExp("\n\\s*" + key + "\\s").test(body));
  if (missing.length === 0) return;
  s = s.slice(0, end) + "\n" + missing.map(([, line]) => "  " + line).join("\n") + s.slice(end);
  console.log("model " + name + " : ajout de " + missing.map(([k]) => k).join(", "));
}

const has = (m) => s.includes("model " + m + " {");
const userFields = [];
if (has("Cart")) userFields.push(["cart", "cart           Cart?"]);
if (has("StockMovement")) userFields.push(["stockMovements", "stockMovements StockMovement[]"]);
patchModel("User", userFields);

if (process.argv.includes("--pdf")) {
  patchModel("CompanySetting", [
    ["stampX", "stampX         Int @default(330)"],
    ["stampY", "stampY         Int @default(110)"],
    ["stampWidth", "stampWidth     Int @default(120)"],
    ["signatureX", "signatureX     Int @default(455)"],
    ["signatureY", "signatureY     Int @default(110)"],
    ["signatureWidth", "signatureWidth Int @default(100)"],
  ]);
}

fs.writeFileSync(file, s);
console.log("OK. Sauvegarde : " + file + ".bak");
console.log("Etape suivante : npx prisma format && npx prisma validate");
