import { NextResponse }                        from "next/server";
import { getLipinskiFromPubChem }             from "@/lib/tools/pubchem";
import { predictToxicity, scoreMolecule }     from "@/lib/tools/admet";

export const maxDuration = 60;

export async function POST(req) {
  try {
    const { molecules } = await req.json();
    if (!molecules?.length) {
      return NextResponse.json({ error: "Molecules required" }, { status: 400 });
    }

    const topMols = molecules.slice(0, 5);
    const scored  = [];

    // Process each molecule: get Lipinski first, then ADMET
    for (const mol of topMols) {
      const smiles = mol.smiles;
      if (!smiles) continue;

      // Step 1: Get Lipinski from PubChem (always reliable)
      const lipinski = await getLipinskiFromPubChem(smiles);

      // Step 2: Predict toxicity (rule-based + optional pkCSM)
      const toxicity = await predictToxicity(smiles, lipinski);

      // Step 3: Score
      const drugScore = scoreMolecule(lipinski, toxicity);

      scored.push({ ...mol, lipinski, toxicity, drugScore });
    }

    // Sort by drug score descending
    scored.sort((a, b) => b.drugScore - a.drugScore);

    return NextResponse.json({ scored });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}