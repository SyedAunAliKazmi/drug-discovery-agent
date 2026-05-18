/*import { NextResponse }   from "next/server";
import { searchChEMBL }  from "@/lib/tools/chembl";
import { searchPubChem } from "@/lib/tools/pubchem";

export const maxDuration = 60;

export async function POST(req) {
  try {
    const { targets } = await req.json();
    if (!targets?.length) {
      return NextResponse.json({ error: "Targets required" }, { status: 400 });
    }

    const molecules = [];
    const seen      = new Set();

      for (const target of targets.slice(0, 3)) {
      const name = target.gene || target.protein || "";
      if (!name) continue;

      // Primary: ChEMBL (has IC50 potency data)
      const chemblMols = await searchChEMBL(name, 4);
      for (const mol of chemblMols) {
        if (!seen.has(mol.smiles)) {
          molecules.push({ ...mol, targetName: name });
          seen.add(mol.smiles);
        }
      }

      // Fallback: PubChem if ChEMBL returns nothing
      if (molecules.length < 3) {
        const pubchemMols = await searchPubChem(name, 2);
        for (const mol of pubchemMols) {
          if (!seen.has(mol.smiles)) {
            molecules.push({ ...mol, targetName: name });
            seen.add(mol.smiles);
          }
        }
      }
    }

    return NextResponse.json({ molecules: molecules.slice(0, 8) });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}*/
import { NextResponse } from "next/server";
import { searchChEMBL } from "@/lib/tools/chembl";
import { searchPubChem } from "@/lib/tools/pubchem";

export const maxDuration = 60;

export async function POST(req) {
  try {
    const { targets } = await req.json();
    if (!targets?.length) {
      return NextResponse.json({ error: "Targets required" }, { status: 400 });
    }

    const molecules = [];
    const seen = new Set();

    for (const target of targets.slice(0, 3)) {
      let name = target.gene || target.protein || "";
      if (!name) continue;

      // FIX: Normalize informal names for ChEMBL/PubChem database compatibility
      const lowerName = name.toLowerCase();
      if (lowerName.includes("covid") || lowerName.includes("main protease")) {
        name = "SARS-CoV-2 3C-like proteinase";
      }

      // Primary: ChEMBL (has IC50 potency data)
      const chemblMols = await searchChEMBL(name, 4);
      for (const mol of chemblMols) {
        if (!seen.has(mol.smiles)) {
          molecules.push({ ...mol, targetName: target.protein || name });
          seen.add(mol.smiles);
        }
      }

      // Fallback: PubChem if ChEMBL returns nothing
      if (molecules.length < 3) {
        const pubchemMols = await searchPubChem(name, 2);
        for (const mol of pubchemMols) {
          if (!seen.has(mol.smiles)) {
            molecules.push({ ...mol, targetName: target.protein || name });
            seen.add(mol.smiles);
          }
        }
      }
    }

    return NextResponse.json({ molecules: molecules.slice(0, 8) });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}