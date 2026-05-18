"use client";
import{useState,useCallback}from"react";
const AGENTS=[
{id:"literature",emoji:"📚",name:"Literature Agent",desc:"Searches PubMed & extracts drug targets via Gemini"},
{id:"hypothesis",emoji:"🧬",name:"Hypothesis Agent",desc:"Validates protein targets via UniProt & RCSB PDB"},
{id:"molecular",emoji:"⚗️",name:"Molecular Agent",desc:"Retrieves candidates from ChEMBL & PubChem"},
{id:"simulation",emoji:"🔬",name:"Simulation Agent",desc:"Runs ADMET predictions (Lipinski + pkCSM)"},
{id:"report",emoji:"📄",name:"Report Agent",desc:"Generates structured research report via Gemini"},
];
const PRESETS=[
"Alzheimer's disease BACE1",
"Type 2 diabetes DPP4",
"Lung cancer EGFR",
"COVID-19 main protease",
"Parkinson's disease LRRK2",
"Breast cancer HER2",
];
function renderMD(md){
if(!md)return"";
const lines=md.split("\n");
let html="",inTable=false,rows=[];
const inline=t=>
t.replace(/\*\*(.*?)\*\*/g,'<strong class="md-b">$1</strong>')
.replace(/\*(.*?)\*/g,'<em class="md-em">$1</em>')
.replace(/\[PMID:(\d+)\]/g,'<a class="md-pmid" href="https://pubmed.ncbi.nlm.nih.gov/$1/" target="_blank" rel="noreferrer">[PMID:$1]</a>');
const flush=()=>{
if(!rows.length)return;
html+='<div class="md-tw"><table class="md-t"><tbody>';
rows.forEach((cells,i)=>{
const tag=i===0?"th":"td";
const cls=i===0?"md-th":"md-td";
html+=`<tr class="md-tr">${cells.map(c=>`<${tag} class="${cls}">${inline(c)}</${tag}>`).join("")}</tr>`;
});
html+="</tbody></table></div>";
rows=[];inTable=false;
};
for(const line of lines){
const t=line.trim();
if(t.startsWith("|")){
inTable=true;
const cells=t.split("|").slice(1,-1).map(c=>c.trim());
if(cells.every(c=>/^[-:\s]+$/.test(c)))continue;
rows.push(cells);continue;
}
if(inTable)flush();
if(t.startsWith("### "))html+=`<h3 class="md-h3">${inline(t.slice(4))}</h3>`;
else if(t.startsWith("## "))html+=`<h2 class="md-h2">${inline(t.slice(3))}</h2>`;
else if(t.startsWith("# "))html+=`<h1 class="md-h1">${inline(t.slice(2))}</h1>`;
else if(t==="")html+='<div class="md-br"></div>';
else html+=`<p class="md-p">${inline(t)}</p>`;
}
if(inTable)flush();
return html;
}
function stripMD(md){
return(md||"")
.replace(/^#{1,3}\s+/gm,"")
.replace(/\*\*(.*?)\*\*/g,"$1")
.replace(/\*(.*?)\*/g,"$1")
.trim();
}
function ScoreRing({score,size=62}){
const r=(size-10)/2;
const circ=2*Math.PI*r;
const off=circ-(Math.min(score,100)/100)*circ;
const col=score>=70?"var(--ok)":score>=40?"var(--warn)":"var(--err)";
const cx=size/2;
return(
<svg width={size}height={size}viewBox={`0 0 ${size} ${size}`}aria-label={`Score ${score} of 100`}>
<circle cx={cx}cy={cx}r={r}fill="none"stroke="var(--bd1)"strokeWidth="5"/>
<circle cx={cx}cy={cx}r={r}fill="none"stroke={col}strokeWidth="5"strokeDasharray={circ}strokeDashoffset={off}strokeLinecap="round"transform={`rotate(-90 ${cx} ${cx})`}style={{transition:"stroke-dashoffset 1s cubic-bezier(0.4,0,0.2,1)"}}/>
<text x={cx}y={cx-4}textAnchor="middle"fill={col}fontSize="12"fontWeight="700"fontFamily="var(--mono)">{score}</text>
<text x={cx}y={cx+9}textAnchor="middle"fill="var(--t2)"fontSize="9"fontFamily="var(--mono)">/100</text>
</svg>
);
}
function PipelineFlow({statuses,progress}){
return(
<div className="pipeline-wrap wrap">
<div className="pipeline-flow">
{AGENTS.map((a,i)=>{
const s=statuses[a.id]||"idle";
const pd=i>0&&statuses[AGENTS[i-1].id]==="done";
const pf=i>0&&statuses[AGENTS[i-1].id]==="running";
const lc=pd?"p-line--done":pf?"p-line--flow":"";
return(
<div key={a.id}style={{display:"flex",alignItems:"center"}}>
{i>0&&<div className={`p-line ${lc}`}/>}
<div className={`p-node p-node--${s}`}>
<div className="p-circle">{a.emoji}</div>
<div className="p-label">{a.name.split(" ")[0]}</div>
</div>
</div>
);
})}
</div>
{progress>0&&(
<div className="prog-bar">
<div className="prog-track"><div className="prog-fill"style={{width:`${progress}%`}}/></div>
<div className="prog-label">{progress}% complete</div>
</div>
)}
</div>
);
}
function AChip({label,value}){
const v=String(value??"N/A");
const safe=["0","false","False"].includes(v);
const risk=["1","true","True"].includes(v);
return(
<div className={`a-chip ${safe?"a-chip--safe":risk?"a-chip--risk":"a-chip--na"}`}>
<span className="a-chip-l">{label}:</span>
<span className="a-chip-v">{safe?"✓ Safe":risk?"✗ Risk":"N/A"}</span>
</div>
);
}
function MolCard({mol}){
const lip=mol.lipinski||{};
const tox=mol.toxicity||{};
const src=(mol.source||"").toLowerCase();
return(
<div className="mol-card">
<div className="mol-top">
<ScoreRing score={mol.drugScore??0}/>
<div className="mol-text">
<div className="mol-id">{mol.chemblId||mol.cid||"—"}</div>
<div className="mol-tgt">{mol.targetName||"—"}</div>
<span className={`src-tag src-tag--${src}`}>{mol.source||"—"}</span>
</div>
</div>
<div className="divider"/>
<div className="mol-props">
<div><div className="mp-l">pIC50</div><div className="mp-v mp-v--g">{mol.pIC50??"N/A"}</div></div>
<div><div className="mp-l">IC50</div><div className="mp-v">{mol.ic50Nm?`${mol.ic50Nm} nM`:"N/A"}</div></div>
<div><div className="mp-l">MW</div><div className={`mp-v ${(lip.MW??0)>500?"mp-v--w":""}`}>{lip.MW??"N/A"} Da</div></div>
<div><div className="mp-l">LogP</div><div className={`mp-v ${(lip.LogP??0)>5?"mp-v--w":""}`}>{lip.LogP??"N/A"}</div></div>
</div>
<div className="divider"/>
<div className="lip-row">
{lip.passesLipinski!==undefined&&(
<span className={lip.passesLipinski?"lip-pass":"lip-fail"}>
{lip.passesLipinski?"✅ Lipinski Pass":"⚠️ Not Oral"}
</span>
)}
<span className="ro5-note">Violations: {lip.Ro5Violations??"N/A"}</span>
</div>
<div className="admet-row">
<AChip label="AMES"value={tox.AMES}/>
<AChip label="hERG"value={tox.hERG}/>
<AChip label="Hepatotox"value={tox.Hepatotoxicity}/>
</div>
<div className="method-note">Method: {tox.method||"Rule-based"}</div>
{mol.smiles&&(
<details className="smiles-det">
<summary className="smiles-sum">🔗 SMILES ▾</summary>
<div className="smiles-box">{mol.smiles}</div>
</details>
)}
<div className="divider"/>
<div className="mol-foot">
{mol.url?<a href={mol.url}target="_blank"rel="noreferrer"className="ext-link">View in {mol.source} ↗</a>:<span/>}
<span className="tpsa-note">TPSA: {lip.TPSA??"N/A"}</span>
</div>
</div>
);
}
export default function Page(){
const[query,setQuery]=useState("");
const[statuses,setStatus]=useState({});
const[summaries,setSummary]=useState({});
const[results,setResults]=useState({});
const[expanded,setExpanded]=useState({});
const[running,setRunning]=useState(false);
const[report,setReport]=useState("");
const[error,setError]=useState("");
const[progress,setProgress]=useState(0);
const setAgent=(id,status,summary="")=>{
setStatus(s=>({...s,[id]:status}));
setSummary(s=>({...s,[id]:summary}));
};
const call=async(ep,body)=>{
const res=await fetch(`/api/${ep}`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
if(!res.ok){const e=await res.json().catch(()=>({}));throw new Error(e.error||`${ep} — HTTP ${res.status}`);}
return res.json();
};
const run=useCallback(async()=>{
if(!query.trim()||running)return;
setRunning(true);setError("");setReport("");
setResults({});setStatus({});setSummary({});setExpanded({});setProgress(0);
try{
setAgent("literature","running","Searching PubMed for research papers...");
const lit=await call("literature",{query});
setResults(r=>({...r,literature:lit}));
setAgent("literature","done",`Found ${lit.papers?.length??0} papers · Targets: ${(lit.genes||[]).join(", ")||"—"}`);
setProgress(20);
setAgent("hypothesis","running","Validating protein targets via UniProt & PDB...");
const hypo=await call("hypothesis",{genes:lit.genes});
setResults(r=>({...r,hypothesis:hypo}));
setAgent("hypothesis","done",`Validated ${hypo.targets?.length??0} protein target(s)`);
setProgress(40);
setAgent("molecular","running","Retrieving drug candidates from ChEMBL & PubChem...");
const mol=await call("molecular",{targets:hypo.targets});
setResults(r=>({...r,molecular:mol}));
setAgent("molecular","done",`Retrieved ${mol.molecules?.length??0} drug candidate(s)`);
setProgress(60);
if(!mol.molecules?.length)throw new Error("No drug candidates found. Try a broader query.");
setAgent("simulation","running","Running ADMET safety predictions...");
const sim=await call("simulation",{molecules:mol.molecules});
setResults(r=>({...r,simulation:sim}));
const top=sim.scored?.[0];
setAgent("simulation","done",`Scored ${sim.scored?.length??0} molecules · Best: ${top?.drugScore??0}/100`);
setProgress(80);
setAgent("report","running","Generating research report with Gemini...");
const rep=await call("report",{query,papers:lit.papers,targets:hypo.targets,molecules:sim.scored});
setReport(rep.report||"");
setAgent("report","done","Report generated successfully");
setProgress(100);
}catch(e){
setError(e.message);
setStatus(s=>{const u={...s};for(const k of Object.keys(u))if(u[k]==="running")u[k]="error";return u;});
}finally{setRunning(false);}
},[query,running]);
const toggle=id=>setExpanded(e=>({...e,[id]:!e[id]}));
const hasData=Object.keys(results).length>0;
const download=()=>{
const blob=new Blob([stripMD(report)],{type:"text/plain"});
const url=URL.createObjectURL(blob);
const a=document.createElement("a");
a.href=url;a.download=`drug_report_${query.slice(0,20).replace(/\s+/g,"_")}.txt`;
a.click();URL.revokeObjectURL(url);
};
return(
<>
<header className="hdr">
<div className="hdr-in">
<a href="/"className="logo">
<span className="logo-icon">🧬</span>
<span>
<span className="logo-text">DrugDiscovery.ai</span>
<span className="logo-sub">Multi-Agent Research Pipeline</span>
</span>
</a>
<nav className="hdr-nav">
<span className="pill-free">100% Free APIs</span>
<a href="https://github.com/YOUR_USERNAME/drug-discovery-agent"target="_blank"rel="noreferrer"className="hdr-link">⭐ GitHub</a>
</nav>
</div>
</header>
<section className="hero">
<div className="wrap">
<div className="hero-tag">🔬 Architecture of AI Agents · Pharmaceutical Research</div>
<h1 className="hero-h1">Multi-Agent Drug Discovery</h1>
<p className="hero-sub">Five specialized AI agents search real scientific databases — from PubMed literature to scored drug candidates with full ADMET safety profiles.</p>
<div className="stats-row">
{[["5","AI Agents"],["7","Free APIs"],["1M+","Molecules"],["119","ADMET Features"]].map(([n,l])=>(
<div key={l}className="stat">
<span className="stat-n">{n}</span>
<span className="stat-l">{l}</span>
</div>
))}
</div>
<div className="search-box"role="search">
<span className="search-ico"aria-hidden>🔍</span>
<input className="search-inp"type="text"placeholder="Enter disease or drug target — e.g. Alzheimer's disease BACE1"value={query}onChange={e=>setQuery(e.target.value)}onKeyDown={e=>e.key==="Enter"&&run()}disabled={running}aria-label="Disease or drug target query"/>
<button className="search-btn"onClick={run}disabled={running||!query.trim()}aria-label="Start discovery pipeline">
{running?<><span className="spinner"/> Running…</>:"▶ Discover"}
</button>
</div>
<div className="presets"role="group"aria-label="Example queries">
{PRESETS.map(p=>(
<button key={p}className="chip"onClick={()=>setQuery(p)}disabled={running}>{p}</button>
))}
</div>
</div>
</section>
{(hasData||running)&&<PipelineFlow statuses={statuses}progress={progress}/>}
<main className="wrap">
{error&&(
<div className="err-banner"role="alert">
<span className="err-ico">⚠️</span>
<div className="err-msg">
<strong>Pipeline error:</strong> {error}
<br/><span style={{fontSize:"0.78rem",opacity:0.7}}>Try a different query or check your API keys.</span>
</div>
</div>
)}
<div className="agents">
{AGENTS.map(agent=>{
const status=statuses[agent.id]||"idle";
const res=results[agent.id];
const isOpen=expanded[agent.id];
const hasMols=agent.id==="simulation"&&results.simulation?.scored?.length;
const canOpen=Boolean(res)||Boolean(hasMols);
return(
<article key={agent.id}className={`a-card a-card--${status}`}aria-label={`${agent.name}: ${status}`}>
<div className={`a-hdr ${canOpen?"a-hdr--btn":""}`}onClick={()=>canOpen&&toggle(agent.id)}role={canOpen?"button":undefined}aria-expanded={canOpen?isOpen:undefined}>
<span className="a-emoji"aria-hidden>{agent.emoji}</span>
<div className="a-info">
<div className="a-name">{agent.name}</div>
<div className={`a-desc ${status==="running"?"a-desc--active":""}`}>{summaries[agent.id]||agent.desc}</div>
</div>
<div className="a-right">
<span className={`s-badge s-badge--${status}`}>
{status==="running"&&<span className="spinner"/>}
{status.charAt(0).toUpperCase()+status.slice(1)}
</span>
{canOpen&&<span className={`chevron ${isOpen?"chevron--open":""}`}aria-hidden>▾</span>}
</div>
</div>
{hasMols&&(
<div className="mol-grid">
{results.simulation.scored.slice(0,6).map((m,i)=><MolCard key={i}mol={m}/>)}
</div>
)}
{isOpen&&res&&(
<div className="a-expand">
{agent.id==="literature"&&res.papers?.length>0&&(
<>
<div className="sec-title">📄 Papers Retrieved from PubMed</div>
<div className="paper-list">
{res.papers.map((p,i)=>(
<div key={i}className="paper-row">
<span className="paper-n">{i+1}</span>
<div className="paper-body">
<div className="paper-title">{p.title||"—"}</div>
<div className="paper-meta">
{p.year&&<span className="paper-year">{p.year}</span>}
<a href={`https://pubmed.ncbi.nlm.nih.gov/${p.pmid}/`}target="_blank"rel="noreferrer"className="pmid-pill">PMID:{p.pmid} ↗</a>
</div>
</div>
</div>
))}
</div>
</>
)}
{agent.id==="hypothesis"&&res.targets?.length>0&&(
<>
<div className="sec-title">🧬 Validated Protein Targets</div>
<div className="target-list">
{res.targets.map((t,i)=>(
<div key={i}className="target-card">
<div className="target-top">
<div>
<div className="target-name">{t.protein||t.gene}</div>
<div className="target-acc">UniProt: {t.accession}</div>
</div>
<span className="gene-tag">{t.gene}</span>
</div>
{t.function&&<div className="target-fn">{t.function.slice(0,240)}{t.function.length>240?"…":""}</div>}
<div className="target-links">
<a href={`https://www.uniprot.org/uniprotkb/${t.accession}`}target="_blank"rel="noreferrer"className="db-link">UniProt ↗</a>
{t.pdbStructures?.slice(0,3).map((pdb,j)=>(
<a key={j}href={pdb.url}target="_blank"rel="noreferrer"className="db-link">PDB:{pdb.pdbId} ↗</a>
))}
</div>
</div>
))}
</div>
</>
)}
{agent.id==="molecular"&&res.molecules?.length>0&&(
<>
<div className="sec-title">⚗️ Candidates Retrieved</div>
<div className="cand-list">
{res.molecules.map((m,i)=>(
<div key={i}className="cand-row">
<span className="cand-id">{m.chemblId||m.cid}</span>
<span className="cand-tgt">{m.targetName}</span>
<span className="cand-pic">pIC50: {m.pIC50}</span>
<span className={`src-tag src-tag--${(m.source||"").toLowerCase()}`}>{m.source}</span>
</div>
))}
</div>
</>
)}
</div>
)}
</article>
);
})}
</div>
{report&&(
<section className="report-wrap"aria-label="Research Report">
<div className="report-hdr">
<div className="report-title-row">
<span className="report-ico">📑</span>
<span className="report-title">Research Report</span>
</div>
<div className="report-acts">
<button className="btn-dl"onClick={download}>⬇ Download .txt</button>
</div>
</div>
<div className="report-warn">
<span>⚠️</span>
<span>Computational predictions only. Experimental validation required before any clinical or research decision.</span>
</div>
<div className="report-body"dangerouslySetInnerHTML={{__html:renderMD(report)}}aria-label="Rendered research report"/>
</section>
)}
</main>
<footer className="footer">
<div className="footer-links">
{[["PubMed","https://pubmed.ncbi.nlm.nih.gov/"],["ChEMBL","https://www.ebi.ac.uk/chembl/"],["UniProt","https://www.uniprot.org/"],["RCSB PDB","https://www.rcsb.org/"],["PubChem","https://pubchem.ncbi.nlm.nih.gov/"],["Gemini","https://aistudio.google.com/"],["GitHub","https://github.com/YOUR_USERNAME/drug-discovery-agent"]].map(([l,h])=>(
<a key={l}href={h}target="_blank"rel="noreferrer"className="footer-link">{l}</a>
))}
</div>
<div className="footer-copy">Architecture of AI Agents · All data from public scientific databases · Not for clinical use</div>
</footer>
</>
);
}