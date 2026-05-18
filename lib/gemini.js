/*import { GoogleGenerativeAI } from "@google/generative-ai";
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

export async function askGemini(systemInstruction, userMessage, maxTokens = 2048) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    systemInstruction,
    generationConfig: { temperature: 0.2, maxOutputTokens: maxTokens },
  });
  const result = await model.generateContent(userMessage);
  return result.response.text();
}

export async function askGeminiJSON(systemInstruction, userMessage) {
  const model = genAI.getGenerativeModel({
    model: "gemini-2.5-flash-lite",
    systemInstruction,
    generationConfig: {
      temperature: 0.1,
      maxOutputTokens: 1024,
      responseMimeType: "application/json",
    },
  });
  const result = await model.generateContent(userMessage);
  const text   = result.response.text().trim();
  try { return JSON.parse(text); }
  catch { const m = text.match(/\{[\s\S]*\}/); return m ? JSON.parse(m[0]) : {}; }
}*/
import{GoogleGenerativeAI}from"@google/generative-ai";
const genAI=new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const MODELS=[
"gemini-3.1-flash-lite",
"gemini-2.5-flash-lite",
"gemini-3.0-flash",
];
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function is503(err){
const m=err?.message||"";
return m.includes("503")||m.includes("Service Unavailable")||m.includes("high demand")||m.includes("quota")||m.includes("RESOURCE_EXHAUSTED");
}
async function tryModel(modelName,config,prompt,retries=2){
for(let i=0;i<=retries;i++){
try{
const model=genAI.getGenerativeModel({model:modelName,...config});
const result=await model.generateContent(prompt);
return result.response.text();
}catch(err){
if(is503(err)&&i<retries){await sleep((i+1)*3000);continue;}
throw err;
}
}
}
export async function askGemini(systemInstruction,userMessage,maxTokens=2048){
let lastErr;
for(const modelName of MODELS){
try{
return await tryModel(
modelName,
{systemInstruction,generationConfig:{temperature:0.2,maxOutputTokens:maxTokens}},
userMessage
);
}catch(err){
lastErr=err;
if(!is503(err))throw err;
await sleep(2000);
}
}
throw new Error(`All models unavailable. Last error: ${lastErr?.message}`);
}
export async function askGeminiJSON(systemInstruction,userMessage){
let lastErr;
for(const modelName of MODELS){
try{
const text=await tryModel(
modelName,
{systemInstruction,generationConfig:{temperature:0.1,maxOutputTokens:1024,responseMimeType:"application/json"}},
userMessage,
1
);
try{return JSON.parse(text);}
catch{const m=text.match(/\{[\s\S]*\}/);return m?JSON.parse(m[0]):{};}
}catch(err){
lastErr=err;
if(!is503(err))throw err;
await sleep(2000);
}
}
return{};
}

