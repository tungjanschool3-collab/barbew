import { PDFDocument } from "pdf-lib";
import url from "./worksheets-a4.pdf?url";

// Print master order is fixed even when teachers filter the question list.
const groups = ["N1", "N2", "N3", "D1", "D2", "D3"];
const ids = groups.flatMap(group =>
  Array.from({ length: 20 }, (_, i) => group + "-" + String(i + 1).padStart(2, "0")),
);
let master;
async function load() {
  const response = await fetch(url);
  if (!response.ok) throw Error("Worksheet download failed");
  const bytes = await response.arrayBuffer();
  const doc = await PDFDocument.load(bytes);
  if (doc.getPageCount() !== ids.length) throw Error("Invalid worksheet count");
  return { bytes, doc };
}

export async function blankPDF(items) {
  const indices = items.map(item => ids.indexOf(item.id));
  if (!indices.length || indices.includes(-1)) throw Error("Unknown worksheet");
  master ??= load().catch(error => {
    master = undefined;
    throw error;
  });
  const { doc, bytes } = await master;
  if (indices.length === ids.length && indices.every((n, i) => n === i)) return bytes;
  const out = await PDFDocument.create();
  out.setTitle("น้องนักอ่าน • ใบงานนักเรียน " + items[0].id);
  for (const page of await out.copyPages(doc, indices)) out.addPage(page);
  return out.save();
}
