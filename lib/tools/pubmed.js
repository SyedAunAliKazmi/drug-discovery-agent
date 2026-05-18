const BASE = "https://eutils.ncbi.nlm.nih.gov/entrez/eutils";
const KEY  = process.env.NCBI_API_KEY || "";
const qs   = KEY ? `&api_key=${KEY}` : "";

export async function searchPubMed(query, maxResults = 8) {
  // Step 1: Search for IDs
  const searchUrl =
    `${BASE}/esearch.fcgi?db=pubmed` +
    `&term=${encodeURIComponent(query)}&retmax=${maxResults}` +
    `&sort=relevance&retmode=json${qs}`;

  const searchRes  = await fetch(searchUrl, { signal: AbortSignal.timeout(15000) });
  const searchData = await searchRes.json();
  const ids        = searchData.esearchresult?.idlist || [];

  if (!ids.length) return [];

  // Step 2: Get titles via esummary (JSON)
  const sumUrl =
    `${BASE}/esummary.fcgi?db=pubmed&id=${ids.join(",")}&retmode=json${qs}`;
  const sumRes  = await fetch(sumUrl, { signal: AbortSignal.timeout(15000) });
  const sumData = await sumRes.json();

  // Step 3: Get abstracts (plain text — no XML parsing needed)
  const absUrl =
    `${BASE}/efetch.fcgi?db=pubmed&id=${ids.join(",")}&rettype=abstract&retmode=text${qs}`;
  const absRes  = await fetch(absUrl, { signal: AbortSignal.timeout(20000) });
  const absText = await absRes.text();

  // Build paper list
  const papers = ids.map((id) => {
    const summary = sumData.result?.[id] || {};
    return {
      pmid:    id,
      title:   summary.title || "",
      authors: (summary.authors || []).slice(0, 3).map((a) => a.name).join(", "),
      year:    summary.pubdate?.split(" ")[0] || "",
      url:     `https://pubmed.ncbi.nlm.nih.gov/${id}/`,
    };
  });

  return { papers, abstractText: absText.slice(0, 6000) };
}