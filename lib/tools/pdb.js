export async function getPDBStructures(uniprotId) {
  const payload = {
    query: {
      type: "terminal",
      service: "text",
      parameters: {
        attribute:
          "rcsb_polymer_entity_container_identifiers" +
          ".reference_sequence_identifiers.database_accession",
        operator: "exact_match",
        value:    uniprotId,
      },
    },
    return_type:    "entry",
    request_options: {
      results_verbosity:    "minimal",
      results_content_type: ["experimental"],
    },
  };

  try {
    const res = await fetch("https://search.rcsb.org/rcsbsearch/v2/query", {
      method:  "POST",
      headers: { "Content-Type": "application/json" },
      body:    JSON.stringify(payload),
      signal:  AbortSignal.timeout(15000),
    });
    if (!res.ok) return [];

    const data = await res.json();
    return (data.result_set || []).slice(0, 3).map((h) => ({
      pdbId: h.identifier,
      url:   `https://www.rcsb.org/structure/${h.identifier}`,
    }));
  } catch {
    return [];
  }
}