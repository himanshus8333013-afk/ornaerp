import fs from "fs";

const buf = fs.readFileSync("C:/ProgramData/Package Cache/C041C1A50BE5693CA34A0456DF20714A62FB7258/jwerp/mnu.d_");
const records = buf.readUInt16LE(4) || buf.readUInt32LE(4);
const headerLen = buf.readUInt16LE(8);
const recLen = buf.readUInt16LE(10);
const fields = [];
let off = 32;
while (off < headerLen - 1 && buf[off] !== 0x0d) {
  const name = buf.slice(off, off + 11).toString("ascii").replace(/\0.*$/, "").trim();
  const type = String.fromCharCode(buf[off + 11]);
  const len = buf[off + 16];
  fields.push({ name, type, len });
  off += 32;
}
const rows = [];
for (let i = 0; i < records; i++) {
  const start = headerLen + i * recLen;
  if (start + recLen > buf.length) break;
  if (buf[start] === 0x2a) continue;
  const row = {};
  let p = start + 1;
  for (const f of fields) {
    row[f.name] = buf.slice(p, p + f.len).toString("latin1").trim();
    p += f.len;
  }
  rows.push(row);
}
const visible = rows.filter((r) => r.HIDE !== "T" && r.MNUCAP);
console.log(JSON.stringify({ fields, records, visible: visible.length, sample: visible.slice(0, 8) }, null, 2));
const caps = visible.map((r) => r.MNUCAP);
fs.writeFileSync("C:/Users/himan/AppData/Local/Temp/mmi-menu-caps.txt", caps.join("\n"));
console.log("caps", caps.length);
