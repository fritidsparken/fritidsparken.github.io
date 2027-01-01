// Deploy together with js/rekord-banor.js. Never pass the service token to a game.
import "./rekord-banor.js";
type Course = { key:string; min:number; max:number; lower:boolean; step:number };
const games = (globalThis as typeof globalThis & {FPRecordGames:Record<string,{courses:Course[]}>}).FPRecordGames;
const origin = "https://fritidsparken.se";
const headers = {
  "access-control-allow-origin": origin,
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "apikey, content-type",
  "access-control-max-age": "7200",
  "cache-control": "no-store",
  "content-type": "application/json",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers });

const key = (name:string) => JSON.parse(Deno.env.get(name) || "{}").default;
const publicKey = key("SUPABASE_PUBLISHABLE_KEYS") || "sb_publishable_6IU6ykRQuyEQ6KuVUFd6pg_RCE-83Gw";
const secret = key("SUPABASE_SECRET_KEYS");
const service = secret || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const root = Deno.env.get("SUPABASE_URL")! + "/rest/v1/rpc/";

async function rpc(name:string, args:Record<string,unknown>) {
  const h: Record<string,string> = {"Content-Type":"application/json",apikey:service};
  if(!secret) h.Authorization="Bearer "+service;
  const r = await fetch(root+name, {
    method:"POST", headers:h, body:JSON.stringify(args), signal:AbortSignal.timeout(8000)
  });
  if(!r.ok)throw Error("score RPC: "+r.status);
  return await r.json();
}

function acceptable(name:string) {
  if(name.length>14 || !/^[A-Za-zÀ-ÖØ-öø-ÿĀ-ž]{2,14}[0-9]{0,2}$/.test(name))return false;
  const plain=name.toLowerCase().normalize("NFD").replace(/\p{M}/gu,"").replace(/(.)\1{2,}/g,"$1$1");
  return !/(knull|kuk|fitta|hora|bajs|pung|nigg|neger|nazist|hitler|bog|fuck|dick|bitch|porn|penis|vagina|sex|sugav|admin|moderator|fritidsparken)/i.test(plain)
    && !/^(bog|fan|idiot|javel|javlar|skit|anus|snopp|snippa)\d*$/.test(plain);
}

// Rate limit per network and minute, with plenty of room for a school network.
// The rotating bucket is never returned, nor are network addresses stored in the score table.
async function bucket(req:Request) {
  const source=req.headers.get("cf-connecting-ip") ||
    req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "shared";
  const bytes=new TextEncoder().encode(service+"|game-records|"+Math.floor(Date.now()/60000)+"|"+source);
  const digest=new Uint8Array(await crypto.subtle.digest("SHA-256",bytes));
  return Array.from(digest.slice(0,16),n=>n.toString(16).padStart(2,"0")).join("");
}

Deno.serve(async (req:Request)=>{
  if(req.method==="OPTIONS")return new Response(null,{status:204,headers});
  // Publishable keys aren't JWTs. Check the project's key at the handler.
  if(req.headers.get("apikey")!==publicKey || (req.headers.has("origin") && req.headers.get("origin")!==origin))
    return json({error:"forbidden"},403);
  try{
    const game=new URL(req.url).searchParams.get("game");
    if(!game || !Object.hasOwn(games,game))return json({error:"game"},400);
    if(req.method==="GET")return json(await rpc("fp_records_list",{p_game:game}));
    if(req.method!=="POST")return json({error:"method"},405);
    // Empire Swing writes are accepted only by its replay verifier.
    if(game==="empire-swing")return json({error:"game"},400);
    if(!req.headers.get("content-type")?.startsWith("application/json") ||
      Number(req.headers.get("content-length"))>1024)return json({error:"body"},400);
    let data;
    try{
      const body=await req.text();
      if(body.length>1024)return json({error:"body"},400);
      data=JSON.parse(body);
    }catch{return json({error:"body"},400)}
    const {name,attempt,course,value}=data||{};
    if(typeof name!=="string"||!acceptable(name))return json({error:"nickname"},400);
    if(typeof attempt!=="string"||!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/.test(attempt))
      return json({error:"attempt"},400);
    const spec=games[game].courses.find(c=>c.key===course);
    if(!spec||!Number.isSafeInteger(value)||value<spec.min||value>spec.max||(value-spec.min)%spec.step!==0)
      return json({error:"score"},400);
    const response=await rpc("fp_records_save",{
      p_game:game,p_course:course,p_name:name,p_points:spec.lower?-value:value,
      p_attempt:attempt,p_bucket:await bucket(req)
    });
    if(response.result==="wait")return json({error:"wait"},429);
    if(response.result==="used")return json({error:"used"},409);
    return json(response);
  }catch{return json({error:"unavailable"},503)}
});
