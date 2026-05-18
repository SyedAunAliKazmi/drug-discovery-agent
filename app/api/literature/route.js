import { NextResponse }   from "next/server";
import { searchPubMed }  from "@/lib/tools/pubmed";
import { askGeminiJSON } from "@/lib/gemini";

export const maxDuration = 60;

const STOP = new Set([
  "AND","OR","THE","FOR","WITH","FROM","ARE","NOT","CAN","MAY","BUT","HAS",
  "BEEN","ALSO","THAT","THIS","HAVE","WILL","THEY","THAN","DOES","INTO",
  "OVER","SOME","SUCH","WHEN","WERE","WHAT","DNA","RNA","USA","WHO","HIV",
  "COVID","SARS","FDA","NIH","ALS","ALT","AST","ECG","ATP","ADP","GTP",
]);

// Curated seed genes per disease category (guarantees pipeline depth)
const DISEASE_GENES = {
  alzheimer:    ["BACE1","APP","APOE","PSEN1","PSEN2","MAPT"],
  parkinson:    ["SNCA","LRRK2","PINK1","PRKN","DJ1","GBA"],
  diabetes:     ["DPP4","GLP1R","PPARG","INSR","GCGR","AMPK"],
  cancer:       ["EGFR","KRAS","TP53","BRCA1","ERBB2","MYC"],
  breast:       ["ERBB2","BRCA1","ESR1","PIK3CA","CDKN2A"],
  lung:         ["EGFR","KRAS","ALK","ROS1","BRAF","MET"],
  covid:        ["ACE2","TMPRSS2","PLpro","MPro","RdRp"],
  parkinson:    ["SNCA","LRRK2","PINK1","PRKN","DJ1"],
  hypertension: ["ACE","AGTR1","CACNA1C","RAAS","RENIN"],
};

function getDiseaseHints(query) {
  const q = query.toLowerCase();
  for (const [key, genes] of Object.entries(DISEASE_GENES)) {
    if (q.includes(key)) return genes;
  }
  return [];
}

function extractGenesFromText(text) {
  return [...new Set((text.match(/\b[A-Z][A-Z0-9]{1,7}\b/g) || []).filter(g => !STOP.has(g)))];
}

export async function POST(req) {
  try {
    const { query } = await req.json();
    if (!query) return NextResponse.json({ error: "Query required" }, { status: 400 });

    const { papers, abstractText } = await searchPubMed(
      `${query} drug target molecular therapy inhibitor`, 8
    );
    if (!papers.length) return NextResponse.json({ error: "No papers found" }, { status: 404 });

    // Layer 1: Regex from query string
    const queryGenes = extractGenesFromText(query);

    // Layer 2: Disease-specific curated hints
    const hintGenes = getDiseaseHints(query);

    // Layer 3: Gemini extracts from cleaned abstracts
    const cleanText = abstractText
      .replace(/\d+\.\s.+?\n/g, "")
      .replace(/PMID:.+?\n/g, "")
      .slice(0, 2500);

    const sysInstr =
      `Extract human drug target gene symbols from biomedical text.
Gene symbols are ALL UPPERCASE 2-8 chars (e.g. BACE1, APP, APOE, EGFR, HER2).
CRITICAL: The disease query line always contains at least one gene — include it.
Return ONLY JSON: {"genes":["GENE1","GENE2","GENE3","GENE4"]}
Return 4-6 genes minimum.`;

    let geminiGenes = [];
    try {
      const out = await askGeminiJSON(
        sysInstr,
        `Disease query: "${query}"\nGenes already found: ${[...queryGenes,...hintGenes.slice(0,3)].join(", ")}\n\nAbstracts:\n${cleanText}`
      );
      geminiGenes = (out.genes || []).filter(g => typeof g === "string" && /^[A-Z][A-Z0-9]{1,7}$/.test(g));
    } catch {}

    // Merge all layers, deduplicate, take up to 6
    const allGenes = [
      ...queryGenes,
      ...geminiGenes,
      ...hintGenes,
    ];
    const finalGenes = [...new Set(allGenes)].slice(0, 6);

    return NextResponse.json({
      papers,
      genes:     finalGenes,
      pathways:  [],
      rationale: `Identified ${finalGenes.length} drug targets for ${query}`,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}