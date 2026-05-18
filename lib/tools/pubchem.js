const BASE = "https://pubchem.ncbi.nlm.nih.gov/rest/pug";

export async function searchPubChem(name, maxResults = 3) {
  const url = `${BASE}/compound/name/${encodeURIComponent(name)}/JSON`;
  const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
  if (!res.ok) return [];

  const data      = await res.json();
  const compounds = data.PC_Compounds || [];
  const results   = [];

  for (const c of compounds.slice(0, maxResults)) {
    const cid   = c.id?.id?.cid;
    const props = {};
    for (const p of c.props || []) {
      if (p.urn?.label) props[p.urn.label] = p.value?.sval || p.value?.fval || "";
    }
    const smiles = props["Canonical SMILES"];
    if (smiles) {
      results.push({
        cid,
        smiles,
        iupacName:         props["IUPAC Name"] || "",
        molecularFormula:  props["Molecular Formula"] || "",
        molecularWeight:   props["Molecular Weight"] || "",
        source:            "PubChem",
        ic50Nm:            "N/A",
        pIC50:             "N/A",
        url:               `https://pubchem.ncbi.nlm.nih.gov/compound/${cid}`,
      });
    }
  }

  return results;
}

// Get Lipinski properties directly from PubChem by SMILES
// This replaces RDKit (which has no Node.js equivalent)
export async function getLipinskiFromPubChem(smiles) {
  const props =
    "MolecularWeight,XLogP,HBondDonorCount,HBondAcceptorCount,TPSA,RotatableBondCount";
  const url =
    `${BASE}/compound/smiles/property/${props}/JSON?smiles=` +
    encodeURIComponent(smiles);

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return null;

    const data = await res.json();
    const p    = data.PropertyTable?.Properties?.[0];
    if (!p) return null;

    const mw   = p.MolecularWeight || 0;
    const hbd  = p.HBondDonorCount || 0;
    const hba  = p.HBondAcceptorCount || 0;
    const logp = p.XLogP || 0;

    const violations = [mw > 500, hbd > 5, hba > 10, logp > 5].filter(Boolean).length;

    return {
      MW:              mw,
      HBD:             hbd,
      HBA:             hba,
      LogP:            logp,
      TPSA:            p.TPSA || 0,
      RotatableBonds:  p.RotatableBondCount || 0,
      Ro5Violations:   violations,
      passesLipinski:  violations <= 1,
    };
  } catch {
    return null;
  }
}