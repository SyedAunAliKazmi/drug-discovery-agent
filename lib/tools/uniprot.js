export async function searchUniProt(geneName, maxResults = 2) {
  const query =
    `gene:${geneName} AND organism_name:"Homo sapiens" AND reviewed:true`;

  // TSV returns flat tab-separated strings — no nested JSON parsing needed
  const url =
    `https://rest.uniprot.org/uniprotkb/search` +
    `?query=${encodeURIComponent(query)}` +
    `&format=tsv&size=${maxResults}` +
    `&fields=accession,gene_names,protein_name,cc_function`;

  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return [];

    const text  = await res.text();
    const lines = text.trim().split("\n");
    if (lines.length < 2) return []; // Only header = no results

    // line[0] = header: Entry\tGene Names\tProtein names\tFunction [CC]
    const results = [];
    for (const line of lines.slice(1)) {
      const cols = line.split("\t");
      if (cols.length < 2) continue;

      const accession = cols[0]?.trim() || "";
      const gene      = cols[1]?.trim().split(" ")[0] || geneName;

      // cols[2] = "Beta-secretase 1 (EC 3.4.23.46) (Aspartyl protease 2)..."
      // Take everything before the first " (" to strip EC numbers
      const rawProtein = cols[2]?.trim() || "";
      const protein    = rawProtein.split(" (")[0].trim() || geneName;

      // cols[3] = "FUNCTION: Beta-secretase 1 cleaves APP..."
      const rawFn = cols[3]?.trim() || "";
      const fn    = rawFn.replace(/^FUNCTION:\s*/i, "").slice(0, 250);

      if (accession) {
        results.push({ accession, gene, protein, function: fn });
      }
    }

    return results;
  } catch {
    return [];
  }
}