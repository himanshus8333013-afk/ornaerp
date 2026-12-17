import fs from "fs";
const t = fs.readFileSync("C:/Users/himan/.cursor/projects/c-Users-himan-OneDrive-Desktop-New-folder-9/canvases/ornaerp-mmi-feature-comparison.canvas.tsx", "utf8");
const rows = [...t.matchAll(/before: "(Present|Partial|Missing)", status: "(Present|Partial|Missing)"/g)];
const c = { Present: 0, Partial: 0, Missing: 0 };
let moved = 0;
for (const r of rows) {
  c[r[2]]++;
  if (r[1] !== r[2]) moved++;
}
console.log(rows.length, c, "moved", moved);
