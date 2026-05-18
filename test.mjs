import { readFileSync } from "fs";

try {
  readFileSync(".env.local", "utf8").split("\n").forEach((line) => {
    const [k, ...rest] = line.split("=");
    if (k && rest.length) process.env[k.trim()] = rest.join("=").trim();
  });
} catch {}

async function test(name, fn) {
  process.stdout.write(`  ${name}... `);
  try {
    const r = await fn();
    console.log("✅ PASS →", r);
  } catch (e) {
    console.log("❌ FAIL →", e.message);
  }
}

console.log("\n=== Drug Discovery Agent — Full Test Suite ===\n");

await test("Gemini JSON mode", async () => {
  const { askGeminiJSON } = await import("./lib/gemini.js");
  const r = await askGeminiJSON(
    'Extract gene symbols. Return JSON: {"genes":["GENE1"]}',
    'Disease: "Alzheimer\'s disease BACE1". Gene symbols found: BACE1'
  );
  if (!Array.isArray(r.genes) || !r.genes.includes("BACE1"))
    throw new Error("genes missing BACE1: " + JSON.stringify(r));
  return `genes=${JSON.stringify(r.genes)}`;
});

await test("Gemini plain text", async () => {
  const { askGemini } = await import("./lib/gemini.js");
  const r = await askGemini("Reply in one word only.", "Say: OK");
  return r.trim().slice(0, 10);
});

await test("PubMed", async () => {
  const { searchPubMed } = await import("./lib/tools/pubmed.js");
  const { papers } = await searchPubMed("Alzheimer BACE1", 2);
  if (!papers.length) throw new Error("No papers");
  return `${papers.length} papers | ${papers[0]?.title?.slice(0, 50)}`;
});

await test("UniProt TSV (protein name NOT undefined)", async () => {
  const { searchUniProt } = await import("./lib/tools/uniprot.js");
  const r = await searchUniProt("BACE1", 1);
  const protein = r[0]?.protein;
  if (!protein || protein === "undefined" || protein === "BACE1")
    throw new Error(`protein="${protein}" (gene fallback used — TSV not working)`);
  return protein.slice(0, 55);
});

await test("Gene regex extraction from query", async () => {
  const STOP = new Set(["AND","OR","THE","FOR","WITH","ARE","NOT"]);
  const query = "Alzheimer's disease BACE1";
  const genes = [...new Set((query.match(/\b[A-Z][A-Z0-9]{1,7}\b/g)||[]).filter(g=>!STOP.has(g)))];
  if (!genes.includes("BACE1")) throw new Error(`BACE1 not found, got: ${genes}`);
  return genes.join(", ");
});

await test("ChEMBL", async () => {
  const { searchChEMBL } = await import("./lib/tools/chembl.js");
  const r = await searchChEMBL("BACE1", 2);
  if (!r.length) throw new Error("No molecules");
  return `${r.length} molecules | ${r[0]?.chemblId}`;
});

await test("PubChem Lipinski", async () => {
  const { getLipinskiFromPubChem } = await import("./lib/tools/pubchem.js");
  const r = await getLipinskiFromPubChem("CC(=O)Oc1ccccc1C(=O)O");
  if (!r?.MW) throw new Error("No MW returned");
  return `MW=${r.MW} LogP=${r.LogP} passes=${r.passesLipinski}`;
});

await test("ADMET rule-based", async () => {
  const { computeRuleBasedADMET } = await import("./lib/tools/admet.js");
  const r = computeRuleBasedADMET({ MW: 300, LogP: 2, HBD: 2, HBA: 5, TPSA: 60, passesLipinski: true });
  if (r.HIA === undefined) throw new Error("HIA missing");
  return `AMES=${r.AMES} hERG=${r.hERG} HIA=${r.HIA} BBB=${r.BBB}`;
});

await test("Molecule scoring", async () => {
  const { scoreMolecule } = await import("./lib/tools/admet.js");
  const s = scoreMolecule(
    { passesLipinski: true },
    { HIA: "1", hERG: "0", AMES: "0", Hepatotoxicity: "0" }
  );
  if (s < 80) throw new Error(`Score too low: ${s}`);
  return `${s}/100`;
});

console.log("\n=== Done ===\n");