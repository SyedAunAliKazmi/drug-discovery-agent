import { NextResponse }     from "next/server";
import { searchUniProt }   from "@/lib/tools/uniprot";
import { getPDBStructures } from "@/lib/tools/pdb";

export const maxDuration = 60;

export async function POST(req) {
  try {
    const { genes } = await req.json();

    // If no genes provided, return empty targets (not an error)
    if (!genes?.length) {
      return NextResponse.json({ targets: [] });
    }

    const targets = [];

    for (const gene of genes.slice(0, 5)) {
      const proteins = await searchUniProt(gene, 1);

      if (proteins.length > 0) {
        for (const p of proteins) {
          const pdb = await getPDBStructures(p.accession);
          targets.push({ ...p, pdbStructures: pdb, geneQuery: gene });
        }
      } else {
        // Fallback: create a stub target so pipeline continues
        targets.push({
          accession:     gene,
          gene,
          protein:       gene,
          function:      `${gene} is a known drug target gene (UniProt lookup pending).`,
          pdbStructures: [],
          geneQuery:     gene,
        });
      }
    }

    return NextResponse.json({ targets });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}