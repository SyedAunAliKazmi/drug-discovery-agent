const PKCM = "https://biosig.lab.uq.edu.au/pkcsm/api";

export function computeRuleBasedADMET(lipinski) {
  if (!lipinski?.MW) return { BBB:"N/A", HIA:"N/A", AMES:"N/A", hERG:"N/A", Hepatotoxicity:"N/A" };
  const { MW, LogP, HBD, HBA, TPSA } = lipinski;
  return {
    BBB:           (TPSA < 90 && MW < 400 && LogP >= 1 && LogP <= 3 && HBD < 3) ? 1 : 0,
    HIA:           (TPSA < 140 && MW < 500) ? 1 : 0,
    hERG:          (LogP > 4.5 && HBD < 2) ? 1 : 0,
    Hepatotoxicity:(LogP > 5 || MW > 590) ? 1 : 0,
    AMES:          (LogP > 4 && HBA > 8) ? 1 : 0,
    method:        "Rule-based (Lipinski)",
  };
}

async function tryPkCSM(endpoint, smiles) {
  try {
    const res = await fetch(`${PKCM}/${endpoint}`, {
      method:  "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body:    new URLSearchParams({ smiles }).toString(),
      signal:  AbortSignal.timeout(12000),
    });
    if (!res.ok) return null;
    const data = await res.json();
    return data.predicted ?? data.Predicted ?? null;
  } catch { return null; }
}

export async function predictToxicity(smiles, lipinski) {
  const rule  = computeRuleBasedADMET(lipinski);
  const ames  = await tryPkCSM("ames_toxicity", smiles);
  const herg  = await tryPkCSM("herg_karim",    smiles);
  const usedPkCSM = ames !== null || herg !== null;
  return {
    BBB:            rule.BBB,
    HIA:            rule.HIA,
    AMES:           ames  !== null ? ames  : rule.AMES,
    hERG:           herg  !== null ? herg  : rule.hERG,
    Hepatotoxicity: rule.Hepatotoxicity,
    method: usedPkCSM ? "pkCSM + Rule-based" : "Rule-based (Lipinski)",
  };
}

export function scoreMolecule(lipinski, toxicity) {
  if (!lipinski) return 0;
  const isRuleBased = toxicity?.method === "Rule-based (Lipinski)";
  let score = 0;

  // Lipinski: 25 pts always
  if (lipinski.passesLipinski) score += 25;

  // Toxicity: 25 pts each if pkCSM, 15 pts each if rule-based
  // → rule-based max: 25 + 15 + 15 + 15 = 70
  // → pkCSM    max: 25 + 25 + 25 + 25 = 100
  const pts = isRuleBased ? 15 : 25;
  if (["0","false","False"].includes(String(toxicity?.AMES)))           score += pts;
  if (["0","false","False"].includes(String(toxicity?.hERG)))           score += pts;
  if (["0","false","False"].includes(String(toxicity?.Hepatotoxicity))) score += pts;
  return score;
}