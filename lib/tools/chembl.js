const BASE = "https://www.ebi.ac.uk/chembl/api/data";

export async function searchChEMBL(targetName, maxResults = 5) {
  // Step 1: Find target ChEMBL IDs
  const tRes = await fetch(
    `${BASE}/target/search.json?q=${encodeURIComponent(targetName)}&limit=2`,
    { signal: AbortSignal.timeout(20000) }
  );
  if (!tRes.ok) return [];

  const tData   = await tRes.json();
  const targets = tData.targets || [];
  if (!targets.length) return [];

  const molecules = [];
  const seen      = new Set();

  for (const target of targets.slice(0, 2)) {
    const tid  = target.target_chembl_id;
    const aUrl =
      `${BASE}/activity.json?target_chembl_id=${tid}` +
      `&standard_type=IC50&pchembl_value__gte=6` +
      `&order_by=-pchembl_value&limit=${maxResults}`;

    const aRes = await fetch(aUrl, { signal: AbortSignal.timeout(20000) });
    if (!aRes.ok) continue;

    const aData = await aRes.json();
    for (const act of aData.activities || []) {
      const smiles = act.canonical_smiles;
      if (!smiles || seen.has(smiles)) continue;
      seen.add(smiles);

      molecules.push({
        chemblId:   act.molecule_chembl_id || "",
        smiles,
        target:     target.pref_name || targetName,
        ic50Nm:     act.standard_value || "N/A",
        pIC50:      act.pchembl_value   || "N/A",
        source:     "ChEMBL",
        url:        `https://www.ebi.ac.uk/chembl/compound_report_card/${act.molecule_chembl_id}`,
      });
    }
  }

  return molecules.slice(0, maxResults);
}