import { NextResponse } from "next/server";
import { askGemini }   from "@/lib/gemini";

export const maxDuration = 60;

export async function POST(req) {
  try {
    const { query, papers, targets, molecules } = await req.json();

    const paperList = (papers || []).slice(0, 5)
      .map((p) => `[PMID:${p.pmid}] ${p.title} (${p.year})`)
      .join("\n");

    const targetList = (targets || []).slice(0, 3)
      .map((t) => `${t.protein} (${t.accession}): ${t.function?.slice(0, 150)}`)
      .join("\n");

    const molList = (molecules || []).slice(0, 3)
      .map((m) =>
        `${m.chemblId || m.cid}: pIC50=${m.pIC50}, ` +
        `Score=${m.drugScore}/100, ` +
        `Lipinski=${m.lipinski?.passesLipinski ?? "N/A"}, ` +
        `AMES=${m.toxicity?.AMES ?? "N/A"}, ` +
        `hERG=${m.toxicity?.hERG ?? "N/A"}`
      )
      .join("\n");

    const systemPrompt = `You are a senior pharmaceutical research writer.
Write a professional drug discovery report (400-500 words) covering:
1. Disease background and clinical need
2. Key literature findings with PMID citations
3. Why identified protein targets are promising drug targets
4. Evaluation of top 2 drug candidates with ADMET analysis
5. Final recommendation and next steps
Use scientific language. Write in flowing prose, no bullet points.`;

    const userMsg =
      `Disease: ${query}\n\nPapers:\n${paperList}\n\n` +
      `Targets:\n${targetList}\n\nDrug Candidates:\n${molList}`;

    const report = await askGemini(systemPrompt, userMsg);

    return NextResponse.json({ report });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}