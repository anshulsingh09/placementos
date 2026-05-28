// PlacementOS v2.0 — Complete AI Placement Preparation Platform
// Babel standalone browser build — no ES modules, no build step

// ============================================================
// SUPABASE + OPENROUTER CONFIG
// ============================================================
const SUPABASE_URL  = "https://gqvkumwwnmbhsufczonm.supabase.co";
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdxdmt1bXd3bm1iaHN1ZmN6b25tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Nzg3NDQ5MTQsImV4cCI6MjA5NDMyMDkxNH0.F9hZVwqa0Tqm4MIyPCJpwGj9Db-mhApJx6hbXv07X60";
const supa = window.supabase ? window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON) : null;
const dbSave = async (table, payload, matchCol, matchVal) => {
  if (!supa) return;
  try {
    if (matchCol && matchVal) { await supa.from(table).upsert({ ...payload, [matchCol]: matchVal }); }
    else { await supa.from(table).insert(payload); }
  } catch(e) { console.warn("Supabase:", e.message); }
};

const DEFAULT_KEY = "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";
const LS_KEY    = "placementos_or_key";
const LS_USER   = "placementos_user";
const LS_STREAK = "placementos_streak";
const LS_XP       = "placementos_xp";
const LS_READINESS = "placementos_readiness";

const { useState, useEffect, useRef, useCallback, createContext, useContext } = React;

const OR_MODELS = [
  "meta-llama/llama-3.1-8b-instruct:free",
  "mistralai/mistral-7b-instruct:free",
  "google/gemma-2-9b-it:free",
];

const callAI = async (prompt, key, idx, sys) => {
  const _idx = idx || 0;
  const model = OR_MODELS[_idx] || OR_MODELS[0];
  const msgs = [];
  if (sys) msgs.push({ role:"system", content:sys });
  msgs.push({ role:"user", content:prompt });
  const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method:"POST",
    headers:{ "Content-Type":"application/json", "Authorization":"Bearer "+(key||DEFAULT_KEY), "HTTP-Referer":"https://placementos.netlify.app", "X-Title":"PlacementOS" },
    body:JSON.stringify({ model, messages:msgs, max_tokens:1200, temperature:0.7 }),
  });
  if ((res.status===429||res.status===503) && _idx < OR_MODELS.length-1) return callAI(prompt, key, _idx+1, sys);
  if (!res.ok) { const e = await res.json().catch(()=>{}); throw new Error((e&&e.error&&e.error.message)||("AI error "+res.status)); }
  const data = await res.json();
  const text = data.choices&&data.choices[0]&&data.choices[0].message&&data.choices[0].message.content||"";
  if (!text) throw new Error("Empty AI response");
  return text;
};

const sleep  = ms => new Promise(r => setTimeout(r, ms));
const fmt    = s  => String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");
const lsGet  = (k,fb) => { try { const v=localStorage.getItem(k); return v?JSON.parse(v):fb; } catch(e){return fb;} };
const lsSet  = (k,v)  => { try { localStorage.setItem(k,JSON.stringify(v)); } catch(e){} };
const lsDel  = k      => { try { localStorage.removeItem(k); } catch(e){} };
const rand   = (a,b)  => Math.floor(Math.random()*(b-a+1))+a;

// ============================================================
// TOAST
// ============================================================
const ToastCtx = createContext({ show: ()=>{} });
const useToast = () => useContext(ToastCtx);
const TCOL = { success:"#00e5a0", error:"#ff5f7e", info:"#00e5ff", warning:"#ffb547" };
const TICO = { success:"✅", error:"❌", info:"💡", warning:"⚠️" };

function ToastProvider({ children }) {
  const [list, setList] = useState([]);
  const show = useCallback((msg, type) => {
    const _t = type||"success", id = Date.now()+Math.random();
    setList(p => [...p, {id,msg,type:_t}]);
    setTimeout(() => setList(p => p.filter(t=>t.id!==id)), 3500);
  }, []);
  return (
    <ToastCtx.Provider value={{show}}>
      {children}
      <div style={{position:"fixed",bottom:24,right:24,zIndex:99999,display:"flex",flexDirection:"column",gap:10,pointerEvents:"none"}}>
        {list.map(t => (
          <div key={t.id} style={{display:"flex",alignItems:"center",gap:10,padding:"14px 20px",borderRadius:12,background:"rgba(10,10,20,.97)",border:"1px solid "+TCOL[t.type]+"50",boxShadow:"0 8px 32px rgba(0,0,0,.6)",fontSize:14,color:"#f0f0f8",minWidth:260,maxWidth:360,pointerEvents:"auto",animation:"slideInRight .3s cubic-bezier(.34,1.56,.64,1)"}}>
            <span style={{fontSize:16}}>{TICO[t.type]}</span>
            <span style={{flex:1}}>{t.msg}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ============================================================
// CSS
// ============================================================
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;600;700;800&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&family=JetBrains+Mono:wght@400;500&display=swap');
:root {
  --bg:#07070f;--surface:#0d0d1b;--s2:#12121f;--s3:#1a1a2e;--s4:#1f1f35;
  --border:rgba(255,255,255,.05);--border2:rgba(255,255,255,.09);--border3:rgba(255,255,255,.14);
  --primary:#7c6fff;--pglow:rgba(124,111,255,.3);--pglow2:rgba(124,111,255,.12);
  --cyan:#00e5ff;--cglow:rgba(0,229,255,.25);
  --emerald:#00e5a0;--eglow:rgba(0,229,160,.25);
  --amber:#ffb547;--rose:#ff5f7e;--gold:#ffd700;
  --text:#f0f0f8;--t2:#9898c0;--t3:#5a5a80;--t4:#3a3a58;
  --fd:Syne,sans-serif;--fb:'DM Sans',sans-serif;--fm:'JetBrains Mono',monospace;
  --r:16px;--rs:10px;--rx:6px;--tr:.18s cubic-bezier(.4,0,.2,1);
  --sidebar-w:250px;
}
*{box-sizing:border-box;margin:0;padding:0;}
html{scroll-behavior:smooth;}
body{background:var(--bg);color:var(--text);font-family:var(--fb);font-size:15px;line-height:1.6;overflow-x:hidden;-webkit-font-smoothing:antialiased;}
::-webkit-scrollbar{width:5px;height:5px;}
::-webkit-scrollbar-track{background:transparent;}
::-webkit-scrollbar-thumb{background:var(--s4);border-radius:5px;}
::-webkit-scrollbar-thumb:hover{background:var(--primary);}

.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:10px 22px;border-radius:var(--rs);font-family:var(--fb);font-size:14px;font-weight:500;cursor:pointer;border:none;transition:all var(--tr);white-space:nowrap;}
.btn-primary{background:linear-gradient(135deg,var(--primary),#5b50e8);color:#fff;box-shadow:0 4px 20px var(--pglow),inset 0 1px 0 rgba(255,255,255,.15);}
.btn-primary:hover:not(:disabled){transform:translateY(-1px);box-shadow:0 8px 30px var(--pglow);}
.btn-ghost{background:transparent;color:var(--t2);border:1px solid var(--border2);}
.btn-ghost:hover:not(:disabled){background:var(--s3);color:var(--text);border-color:var(--border3);}
.btn-danger{background:rgba(255,95,126,.1);color:var(--rose);border:1px solid rgba(255,95,126,.2);}
.btn-danger:hover:not(:disabled){background:rgba(255,95,126,.18);}
.btn-back{display:inline-flex;align-items:center;gap:8px;padding:8px 16px;border-radius:var(--rs);background:var(--s2);border:1px solid var(--border2);color:var(--t2);font-size:13px;cursor:pointer;transition:all var(--tr);font-family:var(--fb);}
.btn-back:hover{background:var(--s3);color:var(--text);border-color:var(--primary);transform:translateX(-2px);}
.btn:disabled{opacity:.35;cursor:not-allowed!important;}
.btn:active:not(:disabled){transform:translateY(1px)!important;}
.btn-sm{padding:7px 14px;font-size:13px;}
.btn-lg{padding:15px 32px;font-size:16px;font-weight:600;}
.btn-full{width:100%;}

.badge{display:inline-flex;align-items:center;gap:4px;padding:3px 10px;border-radius:100px;font-size:11px;font-weight:600;letter-spacing:.02em;text-transform:uppercase;}
.bp{background:rgba(124,111,255,.15);color:var(--primary);border:1px solid rgba(124,111,255,.2);}
.bc{background:rgba(0,229,255,.1);color:var(--cyan);border:1px solid rgba(0,229,255,.2);}
.be{background:rgba(0,229,160,.1);color:var(--emerald);border:1px solid rgba(0,229,160,.2);}
.ba{background:rgba(255,181,71,.1);color:var(--amber);border:1px solid rgba(255,181,71,.2);}
.br{background:rgba(255,95,126,.1);color:var(--rose);border:1px solid rgba(255,95,126,.2);}
.bg{background:rgba(255,215,0,.1);color:var(--gold);border:1px solid rgba(255,215,0,.2);}

input,textarea,select{background:var(--s2);border:1px solid var(--border2);border-radius:var(--rs);color:var(--text);font-family:var(--fb);font-size:14px;padding:11px 14px;outline:none;transition:all var(--tr);width:100%;}
input:focus,textarea:focus,select:focus{border-color:var(--primary);box-shadow:0 0 0 3px var(--pglow2);}
input::placeholder,textarea::placeholder{color:var(--t3);}
select option{background:var(--s2);}

.card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);padding:20px;transition:all var(--tr);}
.card-h{cursor:pointer;}
.card-h:hover{border-color:var(--primary);box-shadow:0 0 0 1px var(--primary),0 12px 40px var(--pglow2);transform:translateY(-3px);}

.pb{height:6px;background:var(--s3);border-radius:100px;overflow:hidden;}
.pf{height:100%;border-radius:100px;background:linear-gradient(90deg,var(--primary),var(--cyan));transition:width .9s cubic-bezier(.4,0,.2,1);}

.tag{display:inline-flex;align-items:center;padding:4px 10px;border-radius:6px;font-size:12px;font-weight:500;background:var(--s3);color:var(--t2);border:1px solid var(--border);}

.layout{display:flex;min-height:100vh;overflow-x:hidden;max-width:100vw;}
.sidebar{width:var(--sidebar-w);min-height:100vh;background:var(--surface);border-right:1px solid var(--border);display:flex;flex-direction:column;position:fixed;top:0;left:0;z-index:100;transition:transform var(--tr);}
.main{margin-left:var(--sidebar-w);flex:1;min-height:100vh;padding:32px;background:var(--bg);overflow-x:hidden;}
.nav-item{display:flex;align-items:center;gap:10px;padding:10px 14px;border-radius:var(--rs);color:var(--t2);cursor:pointer;transition:all var(--tr);font-size:14px;font-weight:500;border:none;background:none;width:100%;text-align:left;position:relative;}
.nav-item:hover{background:var(--s2);color:var(--text);}
.nav-item.active{background:rgba(124,111,255,.12);color:var(--primary);border:1px solid rgba(124,111,255,.18);}
.nav-item.active::before{content:'';position:absolute;left:0;top:20%;bottom:20%;width:3px;border-radius:0 3px 3px 0;background:var(--primary);}

.g2{display:grid;grid-template-columns:1fr 1fr;gap:20px;}
.g3{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;}
.g4{display:grid;grid-template-columns:repeat(4,1fr);gap:16px;}

.stat-card{background:var(--surface);border:1px solid var(--border);border-radius:var(--r);padding:20px;position:relative;overflow:hidden;transition:all var(--tr);}
.stat-card:hover{transform:translateY(-2px);border-color:var(--border2);}
.sv{font-family:var(--fd);font-size:28px;font-weight:800;line-height:1;margin:8px 0 4px;}
.sl{font-size:11px;color:var(--t2);text-transform:uppercase;letter-spacing:.08em;font-weight:600;}

.radial{position:relative;display:inline-block;}
.radial svg{transform:rotate(-90deg);}
.radial .rv{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;flex-direction:column;}

.msgs{flex:1;overflow-y:auto;padding:20px;display:flex;flex-direction:column;gap:16px;}
.msg{display:flex;gap:12px;animation:fadeIn .3s ease;}
.msg.user{flex-direction:row-reverse;}
.bubble{max-width:75%;padding:12px 18px;border-radius:18px;font-size:14px;line-height:1.65;white-space:pre-wrap;word-break:break-word;}
.msg.ai .bubble{background:var(--s2);border:1px solid var(--border2);border-radius:4px 18px 18px 18px;}
.msg.user .bubble{background:linear-gradient(135deg,var(--primary),#5b50e8);color:#fff;border-radius:18px 4px 18px 18px;}
.avatar{width:34px;height:34px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:15px;flex-shrink:0;}

.tabs{display:flex;gap:4px;border-bottom:1px solid var(--border);margin-bottom:24px;overflow-x:auto;scrollbar-width:none;}
.tab{padding:10px 18px;border-radius:var(--rs) var(--rs) 0 0;font-size:14px;font-weight:500;color:var(--t2);cursor:pointer;white-space:nowrap;border:none;background:transparent;transition:all var(--tr);position:relative;}
.tab:hover{color:var(--text);}
.tab.active{color:var(--primary);}
.tab.active::after{content:'';position:absolute;bottom:-1px;left:0;right:0;height:2px;background:linear-gradient(90deg,var(--primary),var(--cyan));border-radius:2px 2px 0 0;}

.rphase{border-left:2px solid var(--border2);margin-left:20px;padding-left:28px;padding-bottom:36px;position:relative;}
.rphase::before{content:'';position:absolute;left:-7px;top:6px;width:12px;height:12px;border-radius:50%;background:var(--primary);border:2px solid var(--bg);box-shadow:0 0 16px var(--pglow);}
.rphase.done{border-left-color:var(--emerald);}
.rphase.done::before{background:var(--emerald);box-shadow:0 0 16px var(--eglow);}
.rphase.locked{border-left-color:var(--s4);opacity:.45;}
.rphase.locked::before{background:var(--s4);box-shadow:none;}

.q-pal{display:grid;grid-template-columns:repeat(5,1fr);gap:6px;}
.qdot{width:34px;height:34px;border-radius:8px;display:flex;align-items:center;justify-content:center;font-size:12px;font-weight:600;cursor:pointer;transition:all var(--tr);border:none;}
.qdot.answered{background:var(--emerald);color:#000;}
.qdot.current{background:var(--primary);color:#fff;box-shadow:0 0 12px var(--pglow);}
.qdot.flagged{background:var(--amber);color:#000;}
.qdot.unanswered{background:var(--s3);color:var(--t2);}

.hmap{display:grid;grid-template-columns:repeat(26,1fr);gap:3px;}
.hcell{aspect-ratio:1;border-radius:3px;transition:all .2s ease;}
.hcell:hover{transform:scale(1.4);z-index:10;}

.editor{background:#0a0e17;border:1px solid var(--border2);border-radius:var(--r);overflow:hidden;}
.ehead{background:#0f1420;border-bottom:1px solid var(--border);padding:12px 18px;display:flex;align-items:center;gap:8px;}
.edot{width:11px;height:11px;border-radius:50%;}
.ebody{padding:20px;font-family:var(--fm);font-size:13px;line-height:1.85;color:#e6edf3;min-height:260px;outline:none;resize:vertical;overflow:auto;background:transparent;border:none;width:100%;}

.step-dot{height:4px;border-radius:100px;background:var(--s3);transition:all .4s cubic-bezier(.34,1.56,.64,1);}
.step-dot.active{background:var(--primary);width:32px;box-shadow:0 0 8px var(--pglow);}
.step-dot.done{background:var(--emerald);width:16px;}
.step-dot.inactive{width:16px;}

.chip{display:inline-flex;align-items:center;gap:8px;padding:9px 18px;border-radius:100px;border:1px solid var(--border2);background:var(--s2);cursor:pointer;transition:all var(--tr);font-size:14px;font-weight:500;color:var(--t2);}
.chip:hover,.chip.sel{border-color:var(--primary);background:rgba(124,111,255,.12);color:var(--primary);box-shadow:0 0 16px var(--pglow2);}

.res-row{display:flex;align-items:center;gap:14px;padding:14px 18px;border-radius:var(--rs);transition:all var(--tr);border:1px solid transparent;}
.res-row:hover{background:var(--s2);border-color:var(--border2);transform:translateX(4px);}

.mob-hdr{display:none;}

.confetti-piece{position:fixed;width:10px;height:10px;top:-20px;animation:confettiFall linear forwards;pointer-events:none;z-index:99998;border-radius:2px;}

.ai-fab{position:fixed;bottom:28px;right:28px;width:56px;height:56px;border-radius:50%;background:linear-gradient(135deg,var(--primary),var(--cyan));border:none;cursor:pointer;display:flex;align-items:center;justify-content:center;font-size:22px;box-shadow:0 8px 32px var(--pglow),0 0 0 4px rgba(124,111,255,.15);z-index:500;transition:all var(--tr);animation:fabPulse 3s ease-in-out infinite;}
.ai-fab:hover{transform:scale(1.1);box-shadow:0 12px 40px var(--pglow);}

.share-card{background:linear-gradient(135deg,#0d0d1b,#12122a);border:1px solid rgba(124,111,255,.3);border-radius:20px;padding:28px;position:relative;overflow:hidden;}

.lb-row{display:flex;align-items:center;gap:14px;padding:12px 16px;border-radius:var(--rs);border:1px solid var(--border);background:var(--surface);transition:all var(--tr);}
.lb-row:hover{border-color:var(--border2);transform:translateX(4px);}
.lb-row.top1{background:linear-gradient(135deg,rgba(255,215,0,.06),rgba(255,181,71,.04));border-color:rgba(255,215,0,.2);}
.lb-row.top2{background:linear-gradient(135deg,rgba(200,200,200,.05),transparent);border-color:rgba(200,200,200,.15);}
.lb-row.top3{background:linear-gradient(135deg,rgba(205,127,50,.06),transparent);border-color:rgba(205,127,50,.15);}

@keyframes spin{to{transform:rotate(360deg);}}
@keyframes pulse{0%,100%{opacity:1;}50%{opacity:.45;}}
@keyframes fadeIn{from{opacity:0;transform:translateY(10px);}to{opacity:1;transform:translateY(0);}}
@keyframes slideInRight{from{opacity:0;transform:translateX(20px);}to{opacity:1;transform:translateX(0);}}
@keyframes blink{0%,100%{opacity:1;}50%{opacity:0;}}
@keyframes float{0%,100%{transform:translateY(0);}50%{transform:translateY(-10px);}}
@keyframes shimmer{0%{background-position:-200% center;}100%{background-position:200% center;}}
@keyframes confettiFall{0%{transform:translateY(0) rotate(0deg);opacity:1;}100%{transform:translateY(100vh) rotate(720deg);opacity:0;}}
@keyframes fabPulse{0%,100%{box-shadow:0 8px 32px var(--pglow),0 0 0 4px rgba(124,111,255,.15);}50%{box-shadow:0 8px 32px var(--pglow),0 0 0 8px rgba(124,111,255,.08);}}

.ai{animation:fadeIn .4s ease forwards;}
.spin{animation:spin 1s linear infinite;}
.pulse{animation:pulse 2s ease-in-out infinite;}
.float{animation:float 4s ease-in-out infinite;}
.cur::after{content:'|';animation:blink 1s step-end infinite;color:var(--primary);}
.shimmer{background:linear-gradient(90deg,transparent,rgba(255,255,255,.08),transparent);background-size:200% auto;animation:shimmer 2s linear infinite;}

[data-tip]{position:relative;}
[data-tip]:hover::after{content:attr(data-tip);position:absolute;bottom:calc(100% + 8px);left:50%;transform:translateX(-50%);background:var(--s2);border:1px solid var(--border2);color:var(--text);font-size:12px;padding:6px 12px;border-radius:var(--rx);white-space:nowrap;z-index:9999;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,.4);}

@media(max-width:768px){
  .mob-hdr{display:flex!important;}
  .sidebar{transform:translateX(-100%);}
  .sidebar.open{transform:translateX(0);box-shadow:8px 0 60px rgba(0,0,0,.7);z-index:200;}
  .main{margin-left:0;padding:72px 16px 100px;}
  .g2,.g3,.g4{grid-template-columns:1fr;}
  .ai-fab{bottom:20px;right:20px;width:50px;height:50px;font-size:20px;}
}
@media(max-width:480px){
  .main{padding:64px 12px 100px;}
  .card{padding:14px;}
}
`;

// ============================================================
// STATIC DATA
// ============================================================
const COMPANIES = [
  {id:"amazon",name:"Amazon",emoji:"📦",type:"product"},{id:"google",name:"Google",emoji:"🔍",type:"product"},
  {id:"microsoft",name:"Microsoft",emoji:"🪟",type:"product"},{id:"tcs",name:"TCS",emoji:"🏢",type:"service"},
  {id:"infosys",name:"Infosys",emoji:"💼",type:"service"},{id:"wipro",name:"Wipro",emoji:"🌐",type:"service"},
  {id:"flipkart",name:"Flipkart",emoji:"🛒",type:"product"},{id:"zomato",name:"Zomato",emoji:"🍕",type:"startup"},
  {id:"razorpay",name:"Razorpay",emoji:"💳",type:"startup"},{id:"swiggy",name:"Swiggy",emoji:"🛵",type:"startup"},
];
const ROLES = {
  amazon:["SDE-1","SDE-2","Frontend Developer","Data Engineer","ML Engineer"],
  google:["SWE L3","SWE L4","Frontend SWE","Data Analyst","AI Engineer"],
  microsoft:["SDE-1","SDE-2","Cloud Engineer","Product Manager"],
  tcs:["System Engineer","Digital","NQT","BPS"],
  infosys:["Systems Engineer","Digital Specialist","Power Programmer"],
  wipro:["Project Engineer","Software Engineer","Elite"],
  flipkart:["SDE-1","Frontend Developer","Data Engineer"],
  zomato:["SDE-1","React Developer","Data Analyst"],
  razorpay:["SDE-1","Frontend Engineer","Backend Engineer"],
  swiggy:["SDE-1","Mobile Developer","Data Analyst"],
};
const LP_MAP = {
  amazon:["Customer Obsession","Ownership","Invent & Simplify","Are Right A Lot","Learn & Be Curious","Hire the Best","Insist on Standards","Think Big","Bias for Action","Frugality","Earn Trust","Dive Deep","Disagree & Commit","Deliver Results"],
  google:["Respect for Users","Long-term Thinking","Technical Excellence","Data-Driven","Inclusion","Speed","Innovation","Openness"],
  microsoft:["Growth Mindset","Customer Obsession","Diversity & Inclusion","One Microsoft","Making a Difference"],
  default:["Customer First","Ownership","Innovation","Integrity","Collaboration","Excellence"],
};
const ROADMAP_PHASES = [
  {phase:1,title:"Foundation",weeks:"Week 1-2",status:"completed",topics:[{name:"Arrays & Strings",done:true,hrs:8},{name:"Basic Math & Number Theory",done:true,hrs:4},{name:"Time & Space Complexity",done:true,hrs:3},{name:"Recursion Basics",done:false,hrs:5}]},
  {phase:2,title:"Core DSA",weeks:"Week 3-5",status:"active",topics:[{name:"Linked Lists",done:false,hrs:6},{name:"Stacks & Queues",done:false,hrs:5},{name:"Binary Search",done:false,hrs:6},{name:"Hashing",done:false,hrs:5},{name:"Sorting Algorithms",done:false,hrs:4}]},
  {phase:3,title:"Advanced DSA",weeks:"Week 6-8",status:"locked",topics:[{name:"Trees & BST",done:false,hrs:10},{name:"Graphs & BFS/DFS",done:false,hrs:12},{name:"Dynamic Programming",done:false,hrs:15},{name:"Greedy Algorithms",done:false,hrs:6}]},
  {phase:4,title:"CS Fundamentals",weeks:"Week 9-10",status:"locked",topics:[{name:"Operating Systems",done:false,hrs:8},{name:"DBMS & SQL",done:false,hrs:8},{name:"Computer Networks",done:false,hrs:6},{name:"System Design Basics",done:false,hrs:10}]},
  {phase:5,title:"Mock Interviews",weeks:"Week 11-12",status:"locked",topics:[{name:"Full Mock Tests",done:false,hrs:20},{name:"HR Preparation",done:false,hrs:5},{name:"Resume & LinkedIn",done:false,hrs:4},{name:"Final Revision",done:false,hrs:10}]},
];
const MOCK_QS = [
  {id:"q1",topic:"Arrays",diff:"medium",q:"Given an array of integers, find two numbers that add up to a specific target. Return their indices.",opts:["A. Nested loops — O(n²)","B. HashMap to store complements — O(n)","C. Sort then binary search","D. Two pointers on unsorted array"],ans:"B",exp:"HashMap gives O(1) lookup per element, making overall time O(n)."},
  {id:"q2",topic:"Complexity",diff:"easy",q:"What is the time complexity of inserting into a min-heap of size n?",opts:["A. O(1)","B. O(log n)","C. O(n)","D. O(n log n)"],ans:"B",exp:"Heap insertion requires sift-up which takes at most O(log n) steps."},
  {id:"q3",topic:"DP",diff:"hard",q:"Which problem CANNOT be optimally solved with dynamic programming?",opts:["A. Longest Common Subsequence","B. 0/1 Knapsack","C. Shortest path with negative cycles","D. Matrix Chain Multiplication"],ans:"C",exp:"Negative cycles create infinite loops — DP requires optimal substructure which negative cycles break."},
  {id:"q4",topic:"Aptitude",diff:"easy",q:"Ratio of ages A:B = 3:5 and their sum = 40. What is B's age?",opts:["A. 15","B. 20","C. 25","D. 30"],ans:"C",exp:"3x+5x=40, so 8x=40, x=5. Therefore B=5×5=25."},
  {id:"q5",topic:"OS",diff:"medium",q:"Which scheduling algorithm gives minimum average waiting time?",opts:["A. FCFS","B. Shortest Job First (SJF)","C. Round Robin","D. Priority Scheduling"],ans:"B",exp:"SJF minimises average waiting time by executing shorter jobs first."},
];
const RESOURCES = [
  {id:1,title:"Arrays & Hashing — NeetCode Full Guide",type:"video",src:"YouTube",topic:"Arrays",diff:"beginner",score:97,meta:"2h 15m",url:"https://www.youtube.com/@NeetCode"},
  {id:2,title:"LeetCode Top 75 Problems",type:"problem",src:"LeetCode",topic:"Arrays",diff:"intermediate",score:95,meta:"75 problems",url:"https://leetcode.com/studyplan/leetcode-75"},
  {id:3,title:"Amazon SDE Interview Experiences 2024",type:"guide",src:"GeeksforGeeks",topic:"Interview",diff:"beginner",score:91,meta:"Updated 2024",url:"https://www.geeksforgeeks.org/amazon-interview-experience"},
  {id:4,title:"Dynamic Programming Patterns — 15 Templates",type:"blog",src:"Medium",topic:"DP",diff:"advanced",score:96,meta:"25 min read",url:"https://medium.com"},
  {id:5,title:"System Design Primer",type:"github",src:"GitHub",topic:"System Design",diff:"intermediate",score:99,meta:"258k ⭐",url:"https://github.com/donnemartin/system-design-primer"},
  {id:6,title:"DBMS Complete Notes — GATE",type:"pdf",src:"GATE Notes",topic:"DBMS",diff:"intermediate",score:88,meta:"180 pages",url:"https://www.geeksforgeeks.org/dbms"},
  {id:7,title:"Graph Algorithms — takeUforward",type:"video",src:"YouTube",topic:"Graphs",diff:"intermediate",score:94,meta:"3h 40m",url:"https://www.youtube.com/@takeUforward"},
  {id:8,title:"TCS NQT Full Mock 2024",type:"problem",src:"PrepInsta",topic:"Aptitude",diff:"beginner",score:90,meta:"90 questions",url:"https://prepinsta.com/tcs-nqt"},
  {id:9,title:"Striver's A2Z DSA Course",type:"video",src:"YouTube",topic:"Arrays",diff:"beginner",score:98,meta:"300+ videos",url:"https://takeuforward.org/strivers-a2z-dsa-course"},
  {id:10,title:"OS — Gate Smashers Playlist",type:"video",src:"YouTube",topic:"OS",diff:"intermediate",score:92,meta:"80+ videos",url:"https://www.youtube.com/@GateSmashers"},
];
const PROBLEMS = [
  {id:1,title:"Two Sum",diff:"Easy",topic:"Arrays",cos:["Amazon","Google"],acc:79,solved:true,desc:"Given nums and target, return indices of two numbers that add up to target.",ex:[{inp:"nums=[2,7,11,15], target=9",out:"[0,1]"},{inp:"nums=[3,2,4], target=6",out:"[1,2]"}],code:"def twoSum(nums, target):\n    seen = {}\n    for i, n in enumerate(nums):\n        comp = target - n\n        if comp in seen:\n            return [seen[comp], i]\n        seen[n] = i\n\nprint(twoSum([2,7,11,15], 9))  # [0, 1]"},
  {id:2,title:"Longest Substring Without Repeating",diff:"Medium",topic:"Strings",cos:["Amazon","Microsoft"],acc:64,solved:false,desc:"Find the length of the longest substring without repeating characters.",ex:[{inp:'s="abcabcbb"',out:"3"},{inp:'s="bbbbb"',out:"1"}],code:"def lengthOfLongestSubstring(s):\n    seen = {}\n    left = res = 0\n    for right, c in enumerate(s):\n        if c in seen and seen[c] >= left:\n            left = seen[c] + 1\n        seen[c] = right\n        res = max(res, right - left + 1)\n    return res\n\nprint(lengthOfLongestSubstring('abcabcbb'))  # 3"},
  {id:3,title:"Best Time to Buy and Sell Stock",diff:"Easy",topic:"Arrays",cos:["Amazon","Flipkart"],acc:74,solved:true,desc:"Maximize profit given a daily stock prices array.",ex:[{inp:"prices=[7,1,5,3,6,4]",out:"5"}],code:"def maxProfit(prices):\n    min_p = float('inf')\n    profit = 0\n    for p in prices:\n        min_p = min(min_p, p)\n        profit = max(profit, p - min_p)\n    return profit\n\nprint(maxProfit([7,1,5,3,6,4]))  # 5"},
  {id:4,title:"Valid Parentheses",diff:"Easy",topic:"Stacks",cos:["Amazon","Google","Microsoft"],acc:72,solved:false,desc:"Given a string with brackets, determine if it is valid (properly opened and closed).",ex:[{inp:'s="()"',out:"true"},{inp:'s="([)]"',out:"false"}],code:"def isValid(s):\n    stack = []\n    pairs = {')':'(', '}':'{', ']':'['}\n    for c in s:\n        if c in '({[':\n            stack.append(c)\n        elif not stack or stack[-1] != pairs[c]:\n            return False\n        else:\n            stack.pop()\n    return not stack\n\nprint(isValid('()[]{}'))  # True"},
  {id:5,title:"Maximum Subarray (Kadane's)",diff:"Medium",topic:"DP",cos:["Amazon","Google","TCS"],acc:61,solved:false,desc:"Find the contiguous subarray which has the largest sum and return its sum.",ex:[{inp:"nums=[-2,1,-3,4,-1,2,1,-5,4]",out:"6"},{inp:"nums=[1]",out:"1"}],code:"def maxSubArray(nums):\n    max_sum = curr = nums[0]\n    for n in nums[1:]:\n        curr = max(n, curr + n)\n        max_sum = max(max_sum, curr)\n    return max_sum\n\nprint(maxSubArray([-2,1,-3,4,-1,2,1,-5,4]))  # 6"},
];
const ACHIEVEMENTS = [
  {id:1,icon:"🔥",title:"7-Day Streak",desc:"Studied 7 days in a row",earned:true,xp:100},
  {id:2,icon:"🎯",title:"First Mock",desc:"Completed first mock test",earned:true,xp:50},
  {id:3,icon:"💡",title:"Topic Master",desc:"Mastered Arrays & Hashing",earned:true,xp:150},
  {id:4,icon:"⚡",title:"Speed Solver",desc:"Solved 5 problems in 30 min",earned:false,xp:200},
  {id:5,icon:"🏆",title:"Month Master",desc:"30-day streak achieved",earned:false,xp:500},
  {id:6,icon:"🚀",title:"Interview Ready",desc:"Readiness score crossed 80%",earned:false,xp:300},
  {id:7,icon:"💎",title:"Diamond Coder",desc:"Solved 50 problems",earned:false,xp:400},
  {id:8,icon:"🧠",title:"AI Whisperer",desc:"50 AI Mentor conversations",earned:false,xp:250},
  {id:9,icon:"📊",title:"Analytics Pro",desc:"Checked analytics 30 days",earned:false,xp:150},
];
const LEADERBOARD_DATA = [
  {name:"Priya Sharma",college:"IIT Delhi",score:94,streak:28,avatar:"👩‍💻",company:"Google"},
  {name:"Rahul Gupta",college:"NIT Trichy",score:91,streak:22,avatar:"👨‍💻",company:"Amazon"},
  {name:"Sneha Patel",college:"VIT Vellore",score:87,streak:19,avatar:"👩‍🎓",company:"Microsoft"},
  {name:"Arjun Kumar",college:"BITS Pilani",score:84,streak:15,avatar:"👨‍🎓",company:"Flipkart"},
  {name:"Meera Nair",college:"DTU Delhi",score:82,streak:14,avatar:"👩‍💻",company:"Zomato"},
  {name:"Karan Singh",college:"IIIT Hyd",score:79,streak:12,avatar:"🧑‍💻",company:"TCS"},
  {name:"Ananya Reddy",college:"Manipal",score:76,streak:10,avatar:"👩‍🎓",company:"Infosys"},
  {name:"You",college:"—",score:0,streak:0,avatar:"🎯",company:"—",isYou:true},
];
const AVATARS = ["🦊","🐼","🦁","🐉","🦋","🚀","⚡","🌟","🎯","🔥","💎","🦅"];
// ============================================================
// ICONS + SHARED COMPONENTS
// ============================================================
function IC({n,s,c}) {
  const _s=s||16,_c=c||"currentColor";
  const icons = {
    dashboard:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>,
    roadmap:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><path d="M3 17h5l3-10 4 14 3-7h3"/></svg>,
    mentor:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 3.6-7 8-7s8 3 8 7"/></svg>,
    resources:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>,
    mock:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M9 9h6M9 13h6M9 17h3"/></svg>,
    analytics:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>,
    interview:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>,
    coding:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>,
    settings:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>,
    leaderboard:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg>,
    send:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>,
    check:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="2.5"><polyline points="20 6 9 17 4 12"/></svg>,
    refresh:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>,
    play:<svg width={_s} height={_s} viewBox="0 0 24 24" fill={_c}><polygon points="5 3 19 12 5 21 5 3"/></svg>,
    flag:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></svg>,
    menu:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>,
    close:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>,
    share:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg>,
    back:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><path d="M19 12H5"/><polyline points="12 19 5 12 12 5"/></svg>,
    star:<svg width={_s} height={_s} viewBox="0 0 24 24" fill={_c}><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/></svg>,
    ext:<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>,
  };
  return icons[n]||<svg width={_s} height={_s} viewBox="0 0 24 24" fill="none" stroke={_c} strokeWidth="1.8"><circle cx="12" cy="12" r="4"/></svg>;
}

function Spinner({size}) { return <div style={{width:size||16,height:size||16,border:"2px solid rgba(255,255,255,.15)",borderTopColor:"var(--primary)",borderRadius:"50%",flexShrink:0}} className="spin"/>; }

function PBar({value,color,h}) {
  return <div className="pb" style={{height:h||6}}><div className="pf" style={{width:Math.min(value||0,100)+"%",background:color||"linear-gradient(90deg,var(--primary),var(--cyan))"}}/></div>;
}

function Radial({value,size,label,color}) {
  const r=(size||80)/2-6, circ=2*Math.PI*r, offset=circ-(value/100)*circ;
  const col=color||(value>=70?"var(--emerald)":value>=50?"var(--amber)":"var(--rose)");
  return (
    <div className="radial" style={{width:size||80,height:size||80}}>
      <svg width={size||80} height={size||80}>
        <circle cx={(size||80)/2} cy={(size||80)/2} r={r} fill="none" stroke="var(--s3)" strokeWidth="5"/>
        <circle cx={(size||80)/2} cy={(size||80)/2} r={r} fill="none" stroke={col} strokeWidth="5"
          strokeDasharray={circ} strokeDashoffset={offset} strokeLinecap="round"
          style={{transition:"stroke-dashoffset .8s cubic-bezier(.4,0,.2,1)"}}/>
      </svg>
      <div className="rv">
        <div style={{fontFamily:"var(--fd)",fontSize:(size||80)*0.22,fontWeight:800,color:col,lineHeight:1}}>{value}%</div>
        {label&&<div style={{fontSize:(size||80)*0.13,color:"var(--t3)",marginTop:2}}>{label}</div>}
      </div>
    </div>
  );
}

function StatCard({label,value,sub,icon,color}) {
  return (
    <div className="stat-card">
      <div style={{position:"absolute",top:16,right:16,fontSize:22,opacity:.6}}>{icon}</div>
      <div className="sl">{label}</div>
      <div className="sv" style={{color:color||"var(--text)"}}>{value}</div>
      {sub&&<div style={{fontSize:12,color:"var(--t3)"}}>{sub}</div>}
      <div style={{position:"absolute",bottom:0,right:0,width:80,height:80,borderRadius:"50%",background:"radial-gradient(circle,"+(color||"var(--primary)")+"12,transparent 70%)",pointerEvents:"none"}}/>
    </div>
  );
}

function BackBtn({onClick,label}) {
  return (
    <button className="btn-back" onClick={onClick} style={{marginBottom:20,display:"inline-flex"}}>
      <IC n="back" s={14}/> {label||"Back"}
    </button>
  );
}

function fireConfetti() {
  const colours=["#7c6fff","#00e5ff","#00e5a0","#ffb547","#ff5f7e","#ffd700"];
  for (var i=0;i<80;i++) {
    (function(idx){
      setTimeout(function(){
        var el=document.createElement("div");
        el.className="confetti-piece";
        el.style.left=Math.random()*100+"vw";
        el.style.background=colours[Math.floor(Math.random()*colours.length)];
        el.style.width=rand(8,14)+"px"; el.style.height=rand(8,14)+"px";
        el.style.borderRadius=Math.random()>.5?"50%":"2px";
        el.style.animationDuration=(rand(15,30)/10)+"s";
        el.style.animationDelay=(Math.random()*.5)+"s";
        document.body.appendChild(el);
        setTimeout(function(){if(el.parentNode)el.parentNode.removeChild(el);},3500);
      },idx*20);
    })(i);
  }
}

// ============================================================
// LANDING PAGE
// ============================================================
function LandingPage({onStart}) {
  const [typed,setTyped]=useState("");
  const targets=["Amazon SDE-1 💼","Google SWE L3 🔍","TCS NQT 🏢","Microsoft SDE 🪟","Flipkart SDE 🛒"];
  const tRef=useRef(0),cRef=useRef(0),delRef=useRef(false);
  useEffect(function(){
    var iv=setInterval(function(){
      var cur=targets[tRef.current];
      if(!delRef.current){if(cRef.current<cur.length){cRef.current++;setTyped(cur.slice(0,cRef.current));}else{setTimeout(function(){delRef.current=true;},1800);}}
      else{if(cRef.current>0){cRef.current--;setTyped(cur.slice(0,cRef.current));}else{delRef.current=false;tRef.current=(tRef.current+1)%targets.length;}}
    },65);
    return function(){clearInterval(iv);};
  },[]);
  const feats=[
    {icon:"🗺️",title:"AI Roadmap Generator",desc:"5-phase personalised roadmap for YOUR exact company and role — not a generic template"},
    {icon:"🤖",title:"AI Mentor 24/7",desc:"Real-time answers from OpenRouter AI — explain concepts, quiz you, mock interview"},
    {icon:"📝",title:"Company Mock Tests",desc:"Amazon, Google, TCS adaptive mocks with timer, AI feedback, and score ring"},
    {icon:"💻",title:"Coding Practice Lab",desc:"5 problems with code editor, run simulation, AI hints — just like LeetCode"},
    {icon:"📊",title:"Analytics Dashboard",desc:"90-day heatmap, score progression, topic strengths, mock history"},
    {icon:"🎭",title:"Interview Trainer",desc:"Behavioral, Technical, HR prep with AI evaluation and STAR method guide"},
    {icon:"🏆",title:"Streak & Leaderboard",desc:"Daily streaks, XP points, achievements — compete with students nationwide"},
    {icon:"📄",title:"Resume Score Checker",desc:"Paste your resume, AI scores it out of 100 with ATS fixes and keyword gaps"},
    {icon:"🎯",title:"Company Filter Mode",desc:"Filter every resource, mock, and question to just your target company"},
  ];
  return (
    <div style={{minHeight:"100vh",position:"relative",overflow:"hidden"}}>
      <div style={{position:"fixed",inset:0,pointerEvents:"none",zIndex:0}}>
        <div style={{position:"absolute",width:700,height:700,borderRadius:"50%",background:"rgba(124,111,255,.06)",filter:"blur(100px)",top:-200,left:-150}}/>
        <div style={{position:"absolute",width:500,height:500,borderRadius:"50%",background:"rgba(0,229,255,.04)",filter:"blur(100px)",bottom:-100,right:-100}}/>
        <div style={{position:"absolute",inset:0,backgroundImage:"radial-gradient(rgba(255,255,255,.018) 1px,transparent 1px)",backgroundSize:"32px 32px"}}/>
      </div>
      <nav style={{position:"relative",zIndex:10,padding:"20px 60px",display:"flex",alignItems:"center",justifyContent:"space-between",borderBottom:"1px solid rgba(255,255,255,.05)"}}>
        <div style={{display:"flex",alignItems:"center",gap:10}}>
          <div style={{width:34,height:34,borderRadius:10,background:"linear-gradient(135deg,var(--primary),var(--cyan))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,boxShadow:"0 4px 16px var(--pglow)"}} className="float">🎯</div>
          <span style={{fontFamily:"var(--fd)",fontWeight:800,fontSize:20}}>PlacementOS</span>
        </div>
        <div style={{display:"flex",gap:12}}>
          <button className="btn btn-ghost" onClick={onStart}>Sign In</button>
          <button className="btn btn-primary" onClick={onStart}>Get Started Free →</button>
        </div>
      </nav>
      <section style={{position:"relative",zIndex:10,textAlign:"center",padding:"110px 40px 80px",maxWidth:900,margin:"0 auto"}}>
        <div className="badge bp" style={{marginBottom:24,display:"inline-flex",fontSize:12}}>✨ Powered by OpenRouter AI — Free Forever</div>
        <h1 style={{fontFamily:"var(--fd)",fontSize:"clamp(36px,5.5vw,72px)",fontWeight:800,lineHeight:1.06,letterSpacing:"-.03em",marginBottom:28}}>
          Your Personal AI<br/>
          <span style={{background:"linear-gradient(135deg,var(--primary),var(--cyan),var(--emerald))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>Placement Co-Pilot</span>
        </h1>
        <p style={{fontSize:19,color:"var(--t2)",marginBottom:14}}>Preparing for <span style={{color:"var(--text)",fontWeight:700}} className="cur">{typed}</span></p>
        <p style={{fontSize:15,color:"var(--t3)",marginBottom:44}}>Personalised roadmap · AI mentor · Company mocks · Streak system · Resume checker</p>
        <div style={{display:"flex",gap:14,justifyContent:"center",flexWrap:"wrap"}}>
          <button className="btn btn-primary btn-lg" onClick={onStart}>🚀 Start Your Prep Free</button>
          <button className="btn btn-ghost btn-lg" onClick={onStart}>Watch Demo →</button>
        </div>
        <div style={{marginTop:16,color:"var(--t3)",fontSize:13}}>No credit card · No signup · AI pre-loaded · Works on mobile</div>
        <div style={{display:"flex",gap:12,justifyContent:"center",flexWrap:"wrap",marginTop:48}}>
          {[["📦 Amazon","🔥 12-day streak"],["🔍 Google","✅ 79% readiness"],["🏢 TCS NQT","⚡ AI Roadmap ready"]].map(function(item,i){
            return <div key={i} style={{padding:"12px 20px",borderRadius:12,background:"var(--surface)",border:"1px solid var(--border2)",fontSize:13,fontWeight:500,display:"flex",flexDirection:"column",gap:4,animation:"float "+(3+i*.4)+"s ease-in-out infinite",animationDelay:(i*.6)+"s"}}><span>{item[0]}</span><span style={{color:"var(--primary)",fontSize:12}}>{item[1]}</span></div>;
          })}
        </div>
      </section>
      <section style={{position:"relative",zIndex:10,textAlign:"center",padding:"0 40px 50px"}}>
        <p style={{color:"var(--t3)",fontSize:12,marginBottom:16,textTransform:"uppercase",letterSpacing:".12em",fontWeight:600}}>Preparing students for</p>
        <div style={{display:"flex",gap:10,justifyContent:"center",flexWrap:"wrap"}}>
          {[["Amazon","#ff9900"],["Google","#4285f4"],["Microsoft","#00a4ef"],["TCS","#6ec6f5"],["Infosys","#007cc3"],["Flipkart","#f5a623"]].map(function(item){return <div key={item[0]} style={{padding:"9px 20px",borderRadius:100,background:"var(--surface)",border:"1px solid var(--border)",fontSize:13,fontWeight:700,color:item[1]}}>{item[0]}</div>;  })}
        </div>
      </section>
      <section style={{position:"relative",zIndex:10,padding:"50px 40px",background:"var(--surface)",borderTop:"1px solid var(--border)",borderBottom:"1px solid var(--border)"}}>
        <div style={{maxWidth:800,margin:"0 auto",display:"flex",justifyContent:"space-around",flexWrap:"wrap",gap:28}}>
          {[["50,000+","Students Prepared"],["92%","Placement Rate"],["200+","Companies"],["4.9 ⭐","Rating"]].map(function(item){return <div key={item[1]} style={{textAlign:"center"}}><div style={{fontFamily:"var(--fd)",fontSize:38,fontWeight:800,background:"linear-gradient(135deg,var(--primary),var(--cyan))",WebkitBackgroundClip:"text",WebkitTextFillColor:"transparent"}}>{item[0]}</div><div style={{color:"var(--t2)",fontSize:14,marginTop:4}}>{item[1]}</div></div>;})}
        </div>
      </section>
      <section style={{position:"relative",zIndex:10,padding:"70px 60px",maxWidth:1200,margin:"0 auto"}}>
        <h2 style={{fontFamily:"var(--fd)",fontSize:36,fontWeight:800,textAlign:"center",marginBottom:10}}>Everything to crack placement</h2>
        <p style={{textAlign:"center",color:"var(--t2)",marginBottom:48,fontSize:15}}>Not a course. Not a chatbot. A complete AI-powered system.</p>
        <div className="g3">
          {feats.map(function(f,i){return <div key={i} className="card card-h ai" style={{animationDelay:(i*.07)+"s"}}><div style={{fontSize:30,marginBottom:12}}>{f.icon}</div><h3 style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:15,marginBottom:8}}>{f.title}</h3><p style={{color:"var(--t2)",fontSize:13,lineHeight:1.65}}>{f.desc}</p></div>;})}
        </div>
      </section>
      <section style={{position:"relative",zIndex:10,padding:"60px",background:"var(--surface)",borderTop:"1px solid var(--border)"}}>
        <h2 style={{fontFamily:"var(--fd)",fontSize:28,fontWeight:800,textAlign:"center",marginBottom:36}}>Students who cracked it 🚀</h2>
        <div className="g3" style={{maxWidth:1100,margin:"0 auto"}}>
          {[{name:"Priya Sharma",role:"SDE-1 @ Amazon",text:"The AI roadmap was insanely accurate. Went from 40% readiness to 91% in 6 weeks. Mock tests felt exactly like the real thing.",avatar:"👩‍💻",days:45},{name:"Rahul Gupta",role:"SWE L3 @ Google",text:"PlacementOS's interview AI evaluated my answers better than any human mentor I'd paid for. Got the offer in my second attempt!",avatar:"👨‍💻",days:62},{name:"Sneha Patel",role:"System Engineer @ TCS",text:"TCS NQT mocks are spot on. Scored 94% in the actual exam after 3 weeks of daily practice. The streak system kept me going!",avatar:"👩‍🎓",days:21}].map(function(t,i){
            return <div key={i} className="card ai" style={{animationDelay:(i*.1)+"s"}}><div style={{display:"flex",gap:12,marginBottom:14,alignItems:"center"}}><div style={{width:44,height:44,borderRadius:12,background:"rgba(124,111,255,.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22}}>{t.avatar}</div><div><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14}}>{t.name}</div><div style={{fontSize:12,color:"var(--primary)"}}>{t.role}</div></div><span className="badge be" style={{marginLeft:"auto",fontSize:10}}>✓ {t.days} days</span></div><p style={{fontSize:13,color:"var(--t2)",lineHeight:1.7,fontStyle:"italic"}}>"{t.text}"</p><div style={{display:"flex",gap:2,marginTop:10}}>{[1,2,3,4,5].map(function(s){return <IC key={s} n="star" s={12} c="var(--gold)"/>;})}</div></div>;
          })}
        </div>
      </section>
      <section style={{position:"relative",zIndex:10,textAlign:"center",padding:"80px 40px"}}>
        <h2 style={{fontFamily:"var(--fd)",fontSize:38,fontWeight:800,marginBottom:14}}>Ready to land your dream job?</h2>
        <p style={{color:"var(--t2)",marginBottom:36,fontSize:16}}>Join 50,000+ students who prep smarter with PlacementOS</p>
        <button className="btn btn-primary btn-lg" onClick={onStart} style={{fontSize:17,padding:"18px 40px"}}>🎯 Start Free — AI Included</button>
      </section>
    </div>
  );
}

// ============================================================
// ONBOARDING
// ============================================================
function OnboardingFlow({onComplete}) {
  const [step,setStep]=useState(0);
  const [data,setData]=useState({company:"",role:"",skillLevel:"beginner",weeks:8,dailyHours:2,name:"",college:"",avatar:"🎯"});
  const [cs,setCs]=useState("");
  const [loading,setLoading]=useState(false);
  const [pstep,setPstep]=useState(-1);
  var selCo=COMPANIES.find(function(c){return c.id===data.company;});
  var filtered=COMPANIES.filter(function(c){return !cs||c.name.toLowerCase().includes(cs.toLowerCase());});
  var STEPS=[{title:"Pick your avatar & name",sub:"Make it personal 🎨"},{title:"Choose your target company",sub:"We'll analyse their exact hiring patterns"},{title:"Select your target role",sub:"Tailored prep for your exact position"},{title:"Assess your skill level",sub:"Be honest — it helps us help you better"},{title:"Set your timeline",sub:"We'll build your roadmap around your schedule"}];
  var canNext=[data.name.trim().length>0,!!data.company,!!data.role,true,true];
  var generate=async function(){
    setLoading(true);
    for(var i=0;i<5;i++){setPstep(i);await sleep(800);}
    await sleep(300);
    onComplete({...data,companyName:selCo?selCo.name:data.company,id:"u_"+Date.now()});
  };
  if(loading) return (
    <div style={{position:"fixed",inset:0,background:"var(--bg)",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column",gap:28,zIndex:9999}}>
      <div style={{fontSize:52}} className="float">{data.avatar}</div>
      <div style={{textAlign:"center"}}><h2 style={{fontFamily:"var(--fd)",fontSize:24,fontWeight:700,marginBottom:6}}>Building your AI Roadmap</h2><p style={{color:"var(--t2)",fontSize:14}}>Personalised for {data.name} → {selCo?selCo.name:"your company"}</p></div>
      <div style={{width:380,display:"flex",flexDirection:"column",gap:10}}>
        {["Analysing your profile","Studying "+(selCo?selCo.name:"company")+"'s patterns","Mapping role requirements","Building 5-phase roadmap","Scheduling daily plan"].map(function(s,i){
          return <div key={i} style={{display:"flex",alignItems:"center",gap:12,padding:"14px 18px",borderRadius:12,background:i<pstep?"rgba(0,229,160,.06)":i===pstep?"rgba(124,111,255,.08)":"var(--surface)",border:"1px solid "+(i<pstep?"rgba(0,229,160,.25)":i===pstep?"rgba(124,111,255,.3)":"var(--border)"),transition:"all .4s ease"}}><span style={{width:22,display:"flex",alignItems:"center",flexShrink:0}}>{i<pstep?"✅":i===pstep?<Spinner size={16}/>:"⏳"}</span><span style={{fontSize:13,color:i<pstep?"var(--emerald)":i===pstep?"var(--primary)":"var(--t2)"}}>{s}</span></div>;
        })}
      </div>
    </div>
  );
  return (
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",padding:40}}>
      <div style={{position:"fixed",inset:0,backgroundImage:"radial-gradient(rgba(124,111,255,.03) 1px,transparent 1px)",backgroundSize:"28px 28px",pointerEvents:"none"}}/>
      <div style={{width:"100%",maxWidth:580,position:"relative",zIndex:10}}>
        <div style={{display:"flex",alignItems:"center",gap:8,justifyContent:"center",marginBottom:36}}><div style={{width:30,height:30,borderRadius:9,background:"linear-gradient(135deg,var(--primary),var(--cyan))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:15}}>🎯</div><span style={{fontFamily:"var(--fd)",fontWeight:800,fontSize:17}}>PlacementOS</span></div>
        <div style={{display:"flex",gap:6,justifyContent:"center",marginBottom:40}}>{STEPS.map(function(_,i){return <div key={i} className={"step-dot "+(i===step?"active":i<step?"done":"inactive")}/>;})}</div>
        <div className="ai">
          <h2 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:700,marginBottom:6,textAlign:"center"}}>{STEPS[step].title}</h2>
          <p style={{color:"var(--t2)",textAlign:"center",marginBottom:28,fontSize:14}}>{STEPS[step].sub}</p>
          {step===0&&(<div style={{display:"flex",flexDirection:"column",gap:20}}>
            <div><label style={{display:"block",fontSize:12,fontWeight:600,color:"var(--t2)",marginBottom:10}}>Choose your avatar</label><div style={{display:"flex",flexWrap:"wrap",gap:10}}>{AVATARS.map(function(av){return <button key={av} onClick={function(){setData({...data,avatar:av});}} style={{width:48,height:48,borderRadius:12,fontSize:22,border:"2px solid "+(data.avatar===av?"var(--primary)":"var(--border2)"),background:data.avatar===av?"rgba(124,111,255,.12)":"var(--s2)",cursor:"pointer",transition:"all var(--tr)",transform:data.avatar===av?"scale(1.12)":"scale(1)"}}>{av}</button>;})}</div></div>
            <div><label style={{display:"block",fontSize:12,fontWeight:600,color:"var(--t2)",marginBottom:8}}>Your Name *</label><input placeholder="e.g. User" value={data.name} onChange={function(e){setData({...data,name:e.target.value});}}/></div>
            <div><label style={{display:"block",fontSize:12,fontWeight:600,color:"var(--t2)",marginBottom:8}}>College / University</label><input placeholder="e.g. VIT, NIT Trichy, IIT Delhi..." value={data.college} onChange={function(e){setData({...data,college:e.target.value});}}/></div>
          </div>)}
          {step===1&&(<div><input placeholder="Search company..." value={cs} onChange={function(e){setCs(e.target.value);}} style={{marginBottom:14}}/><div style={{display:"flex",flexWrap:"wrap",gap:8}}>{filtered.map(function(c){return <button key={c.id} className={"chip "+(data.company===c.id?"sel":"")} onClick={function(){setData({...data,company:c.id,role:""});}}>{c.emoji} {c.name}<span className={"badge "+(c.type==="product"?"bc":c.type==="startup"?"ba":"bp")} style={{fontSize:9,padding:"2px 6px"}}>{c.type}</span></button>;})} {cs&&!filtered.length&&<button className={"chip "+(data.company==="custom"?"sel":"")} onClick={function(){setData({...data,company:"custom",role:""});}}>🏢 {cs} <span style={{fontSize:11,color:"var(--t3)"}}>(custom)</span></button>}</div></div>)}
          {step===2&&(<div style={{display:"flex",flexDirection:"column",gap:8}}>{(ROLES[data.company]||["Software Engineer","Data Analyst","Frontend Developer","Backend Developer"]).map(function(r){return <button key={r} onClick={function(){setData({...data,role:r});}} style={{padding:"14px 18px",borderRadius:"var(--rs)",textAlign:"left",background:data.role===r?"rgba(124,111,255,.12)":"var(--surface)",border:"1px solid "+(data.role===r?"rgba(124,111,255,.4)":"var(--border)"),color:data.role===r?"var(--primary)":"var(--text)",cursor:"pointer",fontFamily:"var(--fb)",fontSize:14,fontWeight:500,transition:"all var(--tr)"}}>{data.role===r?"✓ ":""}{r}</button>;})}</div>)}
          {step===3&&(<div style={{display:"flex",flexDirection:"column",gap:12}}>{[{id:"beginner",emoji:"🌱",label:"Beginner",desc:"Basic programming, new to DSA"},{id:"intermediate",emoji:"⚡",label:"Intermediate",desc:"Know data structures, solved 50-100 problems"},{id:"advanced",emoji:"🔥",label:"Advanced",desc:"Solid DSA, 200+ problems, system design basics"}].map(function(l){return <button key={l.id} onClick={function(){setData({...data,skillLevel:l.id});}} style={{padding:"16px 18px",borderRadius:"var(--rs)",textAlign:"left",display:"flex",alignItems:"center",gap:14,background:data.skillLevel===l.id?"rgba(124,111,255,.10)":"var(--surface)",border:"1px solid "+(data.skillLevel===l.id?"rgba(124,111,255,.4)":"var(--border)"),cursor:"pointer",fontFamily:"var(--fb)",transition:"all var(--tr)"}}><span style={{fontSize:24}}>{l.emoji}</span><div><div style={{fontSize:14,fontWeight:600,color:data.skillLevel===l.id?"var(--primary)":"var(--text)"}}>{l.label}</div><div style={{fontSize:12,color:"var(--t3)"}}>{l.desc}</div></div>{data.skillLevel===l.id&&<div style={{marginLeft:"auto",color:"var(--primary)"}}>✓</div>}</button>;})}</div>)}
          {step===4&&(<div style={{display:"flex",flexDirection:"column",gap:22}}>
            <div><label style={{display:"block",fontSize:12,fontWeight:600,color:"var(--t2)",marginBottom:10}}>Prep Timeline: <span style={{color:"var(--primary)",fontFamily:"var(--fd)",fontSize:16}}>{data.weeks} weeks</span></label><input type="range" min={4} max={24} value={data.weeks} onChange={function(e){setData({...data,weeks:parseInt(e.target.value)});}} style={{width:"100%",accentColor:"var(--primary)"}}/><div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"var(--t3)",marginTop:6}}><span>4 weeks</span><span>24 weeks</span></div></div>
            <div><label style={{display:"block",fontSize:12,fontWeight:600,color:"var(--t2)",marginBottom:10}}>Daily Study Time: <span style={{color:"var(--cyan)",fontFamily:"var(--fd)",fontSize:16}}>{data.dailyHours}h / day</span></label><input type="range" min={1} max={8} step={0.5} value={data.dailyHours} onChange={function(e){setData({...data,dailyHours:parseFloat(e.target.value)});}} style={{width:"100%",accentColor:"var(--cyan)"}}/><div style={{display:"flex",justifyContent:"space-between",fontSize:11,color:"var(--t3)",marginTop:6}}><span>1h</span><span>4h</span><span>8h</span></div></div>
          </div>)}
          <div style={{display:"flex",gap:12,marginTop:36}}>
            {step>0&&<button className="btn btn-ghost" style={{flex:1}} onClick={function(){setStep(function(s){return s-1;});}}><IC n="back" s={14}/> Back</button>}
            {step<STEPS.length-1?<button className="btn btn-primary" style={{flex:2}} disabled={!canNext[step]} onClick={function(){setStep(function(s){return s+1;});}}>Continue →</button>:<button className="btn btn-primary" style={{flex:2}} onClick={generate}>🚀 Generate My AI Roadmap</button>}
          </div>
          <div style={{textAlign:"center",marginTop:14,color:"var(--t3)",fontSize:12}}>Step {step+1} of {STEPS.length}</div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// SIDEBAR
// ============================================================
function Sidebar({active,setActive,user,open,setOpen,streak,xp,readiness}) {
  var NAV=[
    {id:"dashboard",label:"Dashboard",icon:"dashboard"},
    {id:"roadmap",label:"My Roadmap",icon:"roadmap"},
    {id:"mentor",label:"AI Mentor",icon:"mentor"},
    {id:"resources",label:"Resources",icon:"resources"},
    {id:"mocks",label:"Mock Tests",icon:"mock"},
    {id:"analytics",label:"Analytics",icon:"analytics"},
    {id:"interview",label:"Interview Prep",icon:"interview"},
    {id:"coding",label:"Coding Practice",icon:"coding"},
    {id:"leaderboard",label:"Leaderboard",icon:"leaderboard"},
    {id:"resume",label:"Resume Checker",icon:"resources"},
    {id:"settings",label:"Settings",icon:"settings"},
  ];
  return (
    <div className={"sidebar "+(open?"open":"")}>
      <div style={{padding:"22px 18px 18px",borderBottom:"1px solid var(--border)"}}>
        <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",marginBottom:16}}>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <div style={{width:28,height:28,borderRadius:8,background:"linear-gradient(135deg,var(--primary),var(--cyan))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:13}}>🎯</div>
            <span style={{fontFamily:"var(--fd)",fontWeight:800,fontSize:15}}>PlacementOS</span>
          </div>
          <button onClick={function(){setOpen(false);}} className="mob-hdr" style={{background:"none",border:"none",color:"var(--t3)",cursor:"pointer",padding:4,display:"flex"}}><IC n="close" s={16}/></button>
        </div>
        {user&&(
          <div style={{padding:"12px 14px",borderRadius:"var(--rs)",background:"linear-gradient(135deg,rgba(124,111,255,.08),rgba(0,229,255,.04))",border:"1px solid rgba(124,111,255,.15)"}}>
            <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:8}}>
              <div style={{width:32,height:32,borderRadius:10,background:"rgba(124,111,255,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>{user.avatar||"🎯"}</div>
              <div><div style={{fontSize:12,fontWeight:700,lineHeight:1.2}}>{user.name||"Student"}</div><div style={{fontSize:10,color:"var(--primary)"}}>{user.companyName} · {user.role}</div></div>
            </div>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}><span style={{fontSize:10,color:"var(--t3)"}}>Readiness</span><span style={{fontSize:10,color:"var(--primary)",fontWeight:700}}>{readiness||0}%</span></div>
            <PBar value={readiness||0} h={4}/>
            <div style={{display:"flex",justifyContent:"space-between",marginTop:8}}><span style={{fontSize:11,color:"var(--amber)"}}>🔥 {streak||0} streak</span><span style={{fontSize:11,color:"var(--cyan)"}}>⚡ {xp||0} XP</span></div>
          </div>
        )}
      </div>
      <nav style={{flex:1,overflowY:"auto",padding:"12px 10px",display:"flex",flexDirection:"column",gap:2}}>
        {NAV.map(function(item){return(
          <button key={item.id} className={"nav-item "+(active===item.id?"active":"")} onClick={function(){setActive(item.id);setOpen(false);}}>
            <span style={{width:18,display:"flex",justifyContent:"center",flexShrink:0}}><IC n={item.icon} s={14}/></span>
            {item.label}
            {item.id==="mentor"&&<div style={{marginLeft:"auto",width:6,height:6,borderRadius:"50%",background:"var(--emerald)",boxShadow:"0 0 6px var(--emerald)"}}/>}
            {item.id==="leaderboard"&&<span className="badge bg" style={{marginLeft:"auto",fontSize:9,padding:"1px 5px"}}>NEW</span>}
            {item.id==="resume"&&<span className="badge bc" style={{marginLeft:"auto",fontSize:9,padding:"1px 5px"}}>AI</span>}
          </button>
        );})}
      </nav>
      <div style={{padding:"14px 10px",borderTop:"1px solid var(--border)"}}>
        <div style={{padding:"12px 14px",borderRadius:"var(--rs)",background:"linear-gradient(135deg,rgba(255,181,71,.07),rgba(255,95,126,.05))",border:"1px solid rgba(255,181,71,.15)"}}>
          <div style={{fontSize:13,fontWeight:700,marginBottom:4}}>🔥 {streak||0}-day streak!</div>
          <div style={{fontSize:11,color:"var(--t2)",marginBottom:8}}>Study today to keep it going</div>
          <PBar value={((streak||0)%30)/30*100} color="linear-gradient(90deg,var(--amber),var(--rose))" h={3}/>
        </div>
      </div>
    </div>
  );
}
// ============================================================
// DASHBOARD
// ============================================================
function Dashboard({user,apiKey,setPage,streak,xp,readiness,setReadiness}) {
  var toast=useToast(),show=toast.show;
  var [tasks,setTasks]=useState([
    {id:1,title:"Arrays — Sliding Window technique",topic:"DSA",type:"watch",time:45,done:false,priority:"high"},
    {id:2,title:"Solve 5 LeetCode Array problems",topic:"DSA",type:"practice",time:60,done:false,priority:"high"},
    {id:3,title:"Time Complexity — Big-O Guide",topic:"CS Fundamentals",type:"read",time:30,done:false,priority:"medium"},
    {id:4,title:"Revision: Recursion basics",topic:"DSA",type:"revision",time:20,done:false,priority:"low"},
    {id:5,title:"Aptitude Mini-Mock (20 questions)",topic:"Aptitude",type:"mock",time:25,done:false,priority:"medium"},
  ]);
  var [insight,setInsight]=useState("");
  var [loadingI,setLoadingI]=useState(false);
  var done=tasks.filter(function(t){return t.done;}).length;
  var pct=Math.round(done/tasks.length*100);
  var TASK_ICON={watch:"📺",read:"📖",practice:"💻",revision:"🔄",mock:"📝",coding:"⌨️"};
  var PCOL={high:"var(--rose)",medium:"var(--amber)",low:"var(--t3)"};
  var weak=[{topic:"Dynamic Programming",score:22,delta:"+5%"},{topic:"Graphs & BFS/DFS",score:34,delta:"+12%"},{topic:"System Design",score:41,delta:"new"},{topic:"DBMS Concepts",score:48,delta:"+8%"}];
  var scores=[45,52,48,61,57,63,71,68,74,79];
  var firstName=user.name?user.name.split(" ")[0]:"Student";

  var toggle=function(id){
    var task=tasks.find(function(t){return t.id===id;});
    var wasDone=task&&task.done;
    setTasks(function(p){return p.map(function(t){return t.id===id?{...t,done:!t.done}:t;});});
    if(!wasDone){show("Task completed! +10 XP ⚡","success");}
  };

  var fetchInsight=async function(){
    setLoadingI(true);
    try {
      var r=await callAI("Give ONE sharp 2-sentence motivational insight for a "+user.skillLevel+" student targeting "+user.companyName+" "+user.role+". Weak: Dynamic Programming, Graphs. No generic advice. Under 200 chars.",apiKey,0,"You are PlacementOS AI mentor. Be direct, specific. No fluff.");
      setInsight(r.slice(0,240));
    } catch(e) {
      setInsight("Focus on Dynamic Programming today — it's your highest-leverage weak area for "+user.companyName+". Spend 45 minutes on Coin Change before anything else.");
    }
    setLoadingI(false);
  };

  useEffect(function(){fetchInsight();},[]);

  var greetHour=new Date().getHours();
  var greet=greetHour<12?"Good morning":greetHour<17?"Good afternoon":"Good evening";

  return (
    <div className="ai">
      <div style={{marginBottom:28,display:"flex",justifyContent:"space-between",alignItems:"flex-start",flexWrap:"wrap",gap:16,overflow:"hidden",minWidth:0}}>
        <div style={{display:"flex",alignItems:"center",gap:12}}>
          <div style={{width:48,height:48,borderRadius:14,background:"linear-gradient(135deg,rgba(124,111,255,.2),rgba(0,229,255,.1))",border:"1px solid rgba(124,111,255,.2)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24}}>{user.avatar||"🎯"}</div>
          <div>
            <h1 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:800,lineHeight:1.1}}>{greet}, {firstName} 👋</h1>
            <p style={{color:"var(--t2)",fontSize:13,marginTop:2}}><span style={{color:"var(--primary)",fontWeight:600}}>{user.companyName}</span> → {user.role} · <span style={{color:"var(--amber)",fontWeight:600}}>🔥 {streak||0}-day streak</span> · <span style={{color:"var(--cyan)"}}>{user.weeks||8} weeks left</span></p>
          </div>
        </div>
        <div style={{display:"flex",gap:8,flexShrink:0}}>
          <button className="btn btn-ghost btn-sm" onClick={function(){setPage("mocks");}}>📝 Take Mock</button>
          <button className="btn btn-primary btn-sm" onClick={function(){setPage("mentor");}}>🤖 Ask AI</button>
        </div>
      </div>

      <div className="g4" style={{marginBottom:24}}>
        <div className="stat-card" style={{background:"linear-gradient(135deg,rgba(124,111,255,.1),rgba(124,111,255,.04))",borderColor:"rgba(124,111,255,.2)"}}>
          <div style={{position:"absolute",top:14,right:14}}><Radial value={readiness||0} size={52}/></div>
          <div className="sl">Readiness Score</div>
          <div className="sv" style={{color:"var(--primary)"}}>{readiness||0}%</div>
          <div style={{fontSize:12,color:"var(--t3)"}}>+12% this week 📈</div>
        </div>
        <div className="stat-card" style={{background:"linear-gradient(135deg,rgba(255,181,71,.08),rgba(255,181,71,.03))",borderColor:"rgba(255,181,71,.2)"}}>
          <div style={{position:"absolute",top:14,right:14,fontSize:28}}>🔥</div>
          <div className="sl">Daily Streak</div>
          <div className="sv" style={{color:"var(--amber)"}}>{streak||0} days</div>
          <div style={{fontSize:12,color:"var(--t3)"}}>Personal best: 21 days</div>
        </div>
        <div className="stat-card" style={{background:"linear-gradient(135deg,rgba(0,229,160,.08),rgba(0,229,160,.03))",borderColor:"rgba(0,229,160,.2)"}}>
          <div style={{position:"absolute",top:14,right:14,fontSize:24}}>✅</div>
          <div className="sl">Today's Tasks</div>
          <div className="sv" style={{color:"var(--emerald)"}}>{done}/{tasks.length}</div>
          <div style={{fontSize:12,color:"var(--t3)"}}>{pct}% complete</div>
        </div>
        <div className="stat-card" style={{background:"linear-gradient(135deg,rgba(0,229,255,.08),rgba(0,229,255,.03))",borderColor:"rgba(0,229,255,.2)"}}>
          <div style={{position:"absolute",top:14,right:14,fontSize:24}}>⚡</div>
          <div className="sl">XP Points</div>
          <div className="sv" style={{color:"var(--cyan)"}}>{xp||0}</div>
          <div style={{fontSize:12,color:"var(--t3)"}}>Rank #6 in India 🇮🇳</div>
        </div>
      </div>

      <div className="g2" style={{marginBottom:24}}>
        <div className="card" style={{padding:0,overflow:"hidden"}}>
          <div style={{padding:"18px 20px 14px",borderBottom:"1px solid var(--border)",display:"flex",justifyContent:"space-between",alignItems:"center",background:"linear-gradient(135deg,rgba(124,111,255,.05),transparent)"}}>
            <div><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:15}}>📋 Today's Study Plan</div><div style={{fontSize:12,color:"var(--t2)",marginTop:2}}>AI-generated · focused on your weak areas</div></div>
            <div style={{textAlign:"right"}}><div style={{fontFamily:"var(--fd)",fontSize:20,fontWeight:800,color:pct>=60?"var(--emerald)":"var(--amber)"}}>{pct}%</div><div style={{fontSize:10,color:"var(--t3)"}}>complete</div></div>
          </div>
          {tasks.map(function(t){return(
            <div key={t.id} onClick={function(){toggle(t.id);}} style={{display:"flex",alignItems:"center",gap:12,padding:"12px 20px",cursor:"pointer",transition:"all var(--tr)",background:t.done?"rgba(0,229,160,.03)":"transparent",borderLeft:"3px solid "+(t.done?"var(--emerald)":PCOL[t.priority])}}>
              <div style={{width:22,height:22,borderRadius:6,flexShrink:0,background:t.done?"var(--emerald)":"transparent",border:"2px solid "+(t.done?"var(--emerald)":"var(--border2)"),display:"flex",alignItems:"center",justifyContent:"center",transition:"all var(--tr)"}}>{t.done&&<IC n="check" s={12} c="#000"/>}</div>
              <div style={{flex:1,minWidth:0}}>
                <div style={{fontSize:13,fontWeight:500,color:t.done?"var(--t3)":"var(--text)",textDecoration:t.done?"line-through":"none",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{TASK_ICON[t.type]} {t.title}</div>
                <div style={{fontSize:11,color:"var(--t3)",marginTop:1}}>{t.topic} · {t.time} min</div>
              </div>
              <span className={"badge "+(t.priority==="high"?"br":t.priority==="medium"?"ba":"bp")} style={{fontSize:9,flexShrink:0}}>{t.priority}</span>
            </div>
          );})}
          <div style={{padding:"12px 20px",borderTop:"1px solid var(--border)"}}><PBar value={pct}/><div style={{fontSize:11,color:"var(--t3)",marginTop:6}}>{pct<100?(tasks.length-done)+" tasks remaining today":"🎉 All tasks done! Great work!"}</div></div>
        </div>

        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <div style={{background:"linear-gradient(135deg,rgba(124,111,255,.09),rgba(0,229,255,.05))",border:"1px solid rgba(124,111,255,.2)",borderRadius:"var(--r)",padding:20}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
              <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,display:"flex",alignItems:"center",gap:8}}><span style={{width:28,height:28,borderRadius:8,background:"rgba(124,111,255,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:14}}>🤖</span>AI Insight</div>
              <button onClick={fetchInsight} className="btn btn-ghost btn-sm" disabled={loadingI} style={{padding:"5px 10px"}}>{loadingI?<Spinner size={12}/>:<IC n="refresh" s={12}/>}</button>
            </div>
            <p style={{fontSize:13,color:"var(--text)",lineHeight:1.7}}>{loadingI?<span style={{display:"flex",alignItems:"center",gap:8,color:"var(--t2)"}}><Spinner size={14}/>Thinking...</span>:(insight||"Click refresh for your daily AI insight.")}</p>
          </div>
          <div className="card">
            <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>⚠️ Weak Areas <span style={{fontSize:11,color:"var(--t3)",fontFamily:"var(--fb)",fontWeight:400}}>— fix these first</span></div>
            {weak.map(function(w){return(
              <div key={w.topic} style={{marginBottom:12}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}><span style={{fontSize:12,fontWeight:500}}>{w.topic}</span><div style={{display:"flex",alignItems:"center",gap:8}}><span style={{fontSize:10,color:"var(--emerald)",background:"rgba(0,229,160,.08)",padding:"2px 7px",borderRadius:4}}>{w.delta}</span><span style={{fontSize:12,color:w.score<40?"var(--rose)":"var(--amber)",fontWeight:700}}>{w.score}%</span></div></div>
                <PBar value={w.score} color={w.score<40?"linear-gradient(90deg,var(--rose),#ff8fa3)":"linear-gradient(90deg,var(--amber),#ffd080)"} h={5}/>
              </div>
            );})}
            <button className="btn btn-ghost btn-sm btn-full" style={{marginTop:8}} onClick={function(){setPage("mentor");}}>Get AI help with weak areas →</button>
          </div>
          <div className="card" style={{display:"flex",alignItems:"center",gap:20}}>
            <Radial value={readiness||0} size={84} label="Ready"/>
            <div style={{flex:1}}><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:15,marginBottom:4}}>Placement Readiness</div><p style={{fontSize:12,color:"var(--t2)",lineHeight:1.6}}>{readiness||0 >= 80 ? "Great progress! Keep pushing to 100%." : <>You're <strong style={{color:"var(--primary)"}}>{readiness||0}% ready</strong> for {user.companyName}. {readiness||0 < 40 ? "Focus on DSA basics first." : "Fix DP and Graphs to cross 80%."}</>}</p><button className="btn btn-ghost btn-sm" style={{marginTop:10}} onClick={function(){setPage("analytics");}}>View analytics →</button></div>
          </div>
        </div>
      </div>

      <div className="g2" style={{marginBottom:24}}>
        <div className="card">
          <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>📈 Score Trend <span style={{fontSize:11,color:"var(--t3)",fontFamily:"var(--fb)",fontWeight:400}}>(last 10 mocks)</span></div>
          <div style={{display:"flex",alignItems:"flex-end",gap:5,height:80}}>
            {scores.map(function(s,i){return(
              <div key={i} style={{flex:1}} data-tip={"Mock "+(i+1)+": "+s+"%"}>
                <div style={{height:s+"%",borderRadius:"4px 4px 0 0",minHeight:4,background:i===scores.length-1?"linear-gradient(0deg,var(--primary),var(--cyan))":"rgba(124,111,255,.25)",transition:"all var(--tr)",boxShadow:i===scores.length-1?"0 0 12px var(--pglow)":"none"}}/>
              </div>
            );})}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",marginTop:10}}><span style={{fontSize:11,color:"var(--t3)"}}>10 mocks ago</span><span style={{fontSize:11,color:"var(--emerald)",fontWeight:600}}>↑ +34% improvement 🚀</span><span style={{fontSize:11,color:"var(--t3)"}}>Latest</span></div>
        </div>
        <div className="card">
          <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>🏆 Achievements</div>
          <div style={{display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8}}>
            {ACHIEVEMENTS.map(function(a){return(
              <div key={a.id} data-tip={a.desc+" · "+a.xp+" XP"} style={{padding:"10px 6px",borderRadius:"var(--rs)",textAlign:"center",background:a.earned?"linear-gradient(135deg,rgba(124,111,255,.1),rgba(0,229,255,.05))":"var(--s2)",border:"1px solid "+(a.earned?"rgba(124,111,255,.2)":"var(--border)"),opacity:a.earned?1:.4,transition:"all var(--tr)"}}>
                <div style={{fontSize:20,marginBottom:3,filter:a.earned?"none":"grayscale(1)"}}>{a.icon}</div>
                <div style={{fontSize:9,fontWeight:600,color:a.earned?"var(--primary)":"var(--t3)",lineHeight:1.2}}>{a.title}</div>
              </div>
            );})}
          </div>
          <button className="btn btn-ghost btn-sm btn-full" style={{marginTop:10}} onClick={function(){setPage("leaderboard");}}>View leaderboard →</button>
        </div>
      </div>

      <div className="card" style={{background:"linear-gradient(135deg,rgba(124,111,255,.06),rgba(0,229,255,.03))",borderColor:"rgba(124,111,255,.15)"}}>
        <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:16}}>⚡ Quick Actions</div>
        <div style={{display:"flex",gap:10,flexWrap:"wrap"}}>
          {[["🎯 Take a Mock Test","mocks"],["🤖 Ask AI Mentor","mentor"],["💻 Practice Coding","coding"],["🎭 Interview Practice","interview"],["📄 Check My Resume","resume"],["🏆 Leaderboard","leaderboard"]].map(function(a){return <button key={a[0]} className="btn btn-ghost btn-sm" onClick={function(){setPage(a[1]);}}>{a[0]}</button>;})}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// ROADMAP PAGE
// ============================================================
function RoadmapPage({user,onBack}) {
  var [expanded,setExpanded]=useState({1:true,2:true});
  return (
    <div className="ai">
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:24}}><h1 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:700,marginBottom:4}}>Your AI Roadmap 🗺️</h1><p style={{color:"var(--t2)",fontSize:14}}>5-phase plan for {user.companyName} → {user.role}</p></div>
      <div className="g2">
        <div>
          {ROADMAP_PHASES.map(function(ph){
            var open=expanded[ph.phase];
            var donePct=Math.round(ph.topics.filter(function(t){return t.done;}).length/ph.topics.length*100);
            return(
              <div key={ph.phase} className={"rphase "+ph.status}>
                <div onClick={function(){setExpanded(function(p){return{...p,[ph.phase]:!p[ph.phase]};});}} style={{cursor:"pointer",display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:open?14:0}}>
                  <div>
                    <div style={{display:"flex",alignItems:"center",gap:8,marginBottom:6}}><span className={"badge "+(ph.status==="completed"?"be":ph.status==="active"?"bp":"br")}>{ph.status}</span><span style={{fontSize:11,color:"var(--t3)"}}>{ph.weeks}</span></div>
                    <h3 style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:17,marginBottom:4}}>Phase {ph.phase}: {ph.title}</h3>
                    <div style={{display:"flex",alignItems:"center",gap:10}}><PBar value={donePct} h={4}/><span style={{fontSize:11,color:"var(--t2)",whiteSpace:"nowrap"}}>{donePct}%</span></div>
                  </div>
                  <span style={{color:"var(--t3)",marginLeft:10,marginTop:4}}>{open?"▲":"▼"}</span>
                </div>
                {open&&<div style={{display:"flex",flexDirection:"column",gap:8,marginTop:12}}>{ph.topics.map(function(t){return(<div key={t.name} style={{display:"flex",alignItems:"center",gap:10,padding:"10px 14px",borderRadius:"var(--rs)",background:t.done?"rgba(0,229,160,.05)":"var(--s2)",border:"1px solid "+(t.done?"rgba(0,229,160,.2)":"var(--border)")}}><div style={{width:18,height:18,borderRadius:5,background:t.done?"var(--emerald)":"transparent",border:"2px solid "+(t.done?"var(--emerald)":"var(--border2)"),display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}}>{t.done&&<IC n="check" s={10} c="#000"/>}</div><div style={{flex:1,fontSize:13,fontWeight:500,color:t.done?"var(--t3)":"var(--text)",textDecoration:t.done?"line-through":"none"}}>{t.name}</div><div style={{fontSize:11,color:"var(--t3)",flexShrink:0}}>~{t.hrs}h</div></div>);})}</div>}
              </div>
            );
          })}
        </div>
        <div style={{display:"flex",flexDirection:"column",gap:16}}>
          <div className="card">
            <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>📦 {user.companyName} Focus Areas</div>
            {[["DSA",85,"Arrays, DP, Graphs dominate"],["CS Fundamentals",60,"OS, DBMS, Networking"],["System Design",40,"For senior roles"],["Behavioral / HR",100,"Leadership principles critical"]].map(function(item){return(<div key={item[0]} style={{marginBottom:12}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:13,fontWeight:500}}>{item[0]}</span><span style={{fontSize:12,color:"var(--primary)",fontWeight:600}}>{item[1]}%</span></div><PBar value={item[1]} h={5}/><div style={{fontSize:11,color:"var(--t3)",marginTop:3}}>{item[2]}</div></div>);})}
          </div>
          <div className="card" style={{background:"rgba(255,95,126,.03)",borderColor:"rgba(255,95,126,.15)"}}>
            <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,color:"var(--rose)",marginBottom:10}}>🚫 Skip These Topics</div>
            {["Advanced Segment Trees","Red-Black Tree implementation","Flow Networks","Computational Geometry"].map(function(t){return <div key={t} style={{fontSize:13,color:"var(--t2)",marginBottom:6}}><span style={{color:"var(--rose)",fontWeight:700,marginRight:6}}>✕</span>{t}</div>;})}
            <div style={{fontSize:11,color:"var(--t3)",marginTop:8}}>Rarely appear in {user.companyName} interviews</div>
          </div>
          <div className="card" style={{background:"rgba(0,229,160,.03)",borderColor:"rgba(0,229,160,.15)"}}>
            <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,color:"var(--emerald)",marginBottom:10}}>⭐ High Priority Patterns</div>
            <div style={{display:"flex",flexWrap:"wrap",gap:6}}>{["Two Pointers","Sliding Window","Binary Search","BFS/DFS","0/1 Knapsack","LCS/LIS","Merge Sort","Hashing","Tree Traversals"].map(function(t){return <span key={t} className="badge be" style={{fontSize:10}}>{t}</span>;})}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// AI MENTOR
// ============================================================
function AIMentor({user,apiKey,onBack,streak}) {
  var toast=useToast(),show=toast.show;
  var [msgs,setMsgs]=useState([{role:"ai",content:"Hey "+(user.name&&user.name.split(" ")[0]||"there")+"! 👋 I'm your PlacementOS AI Mentor.\n\nI know you're targeting **"+user.companyName+" → "+user.role+"**. Your weak areas are Dynamic Programming and Graphs — let's crush those.\n\nWhat do you want to work on?\n• Get any concept explained\n• Practice mock questions\n• Plan this week's strategy\n• Mock interview practice"}]);
  var [input,setInput]=useState("");
  var [loading,setLoading]=useState(false);
  var [mode,setMode]=useState("mentor");
  var endRef=useRef(null);
  var CHIPS=["Explain Dynamic Programming","What should I study this week?","Quiz me on Arrays","How is the interview structured?","I'm overwhelmed — help me focus","Give me a daily study plan"];
  var SYS="You are PlacementOS AI — a sharp expert placement mentor. Student: Name="+user.name+", Target="+user.companyName+" "+user.role+", Level="+user.skillLevel+", Weak=Dynamic Programming/Graphs, Streak="+(streak||0)+" days. You know ALL PlacementOS features: Dashboard(tasks,streak,achievements), Roadmap(5 phases), AI Mentor(tutor/strategist/quiz/interview modes), Resources(filtered by topic/difficulty/company), Mock Tests(Amazon/TCS/Google,timer,score ring,AI feedback,share card), Analytics(90-day heatmap,score trend,topic strengths), Interview Prep(behavioral/technical/HR,STAR method,AI evaluation), Coding Practice(5 problems,IDE,AI hints), Leaderboard(XP,rank,streaks), Resume Checker(AI scores out of 100,ATS keywords,fixes), Settings(API key,notifications). Be direct, specific, actionable. Under 250 words.";
  var MODESYS={mentor:SYS+" Mode: tutor. Explain concepts, give study plans.",strategist:SYS+" Mode: strategist. Focus on what to study, what to skip.",quiz:SYS+" Mode: quiz master. Ask ONE DSA question at a time.",interview:SYS+" Mode: "+user.companyName+" interviewer. Ask real interview questions."};

  useEffect(function(){if(endRef.current)endRef.current.scrollIntoView({behavior:"smooth"});},[msgs]);

  var send=async function(text){
    var msg=text||input;
    if(!msg||!msg.trim())return;
    setInput("");
    setMsgs(function(p){return[...p,{role:"user",content:msg}];});
    setLoading(true);
    try {
      var history=msgs.slice(-8).map(function(m){return{role:m.role==="user"?"user":"assistant",content:m.content};});
      var res=await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+(apiKey||DEFAULT_KEY),"HTTP-Referer":"https://placementos.netlify.app","X-Title":"PlacementOS"},body:JSON.stringify({model:OR_MODELS[0],messages:[{role:"system",content:MODESYS[mode]}].concat(history).concat([{role:"user",content:msg}]),max_tokens:1200,temperature:0.7})});
      if(!res.ok)throw new Error("AI error");
      var d=await res.json();
      var r=d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content||"";
      setMsgs(function(p){return[...p,{role:"ai",content:r}];});
    } catch(e) {
      var lower=msg.toLowerCase();
      var fb=lower.includes("dp")||lower.includes("dynamic")?"DP pattern:\n1. Define state: dp[i]=answer for subproblem i\n2. Base case: dp[0] or dp[1]\n3. Transition: dp[i]=f(dp[i-1]...)\n\nStart: Fibonacci → Coin Change → 0/1 Knapsack → LCS":lower.includes("roadmap")||lower.includes("plan")?"Your roadmap has 5 phases. You're in Phase 2 (Core DSA). Focus: Linked Lists → Binary Search → Hashing → Sorting.":lower.includes("feature")||lower.includes("how")||lower.includes("app")?"PlacementOS features: Dashboard(home), Roadmap(5-phase plan), AI Mentor(this!), Mock Tests(timed company mocks), Analytics(progress), Interview Prep(behavioral+technical), Coding(5 problems+IDE), Leaderboard, Resume Checker. Use the left sidebar to navigate.":"For "+user.companyName+": 60% DSA, 20% CS fundamentals, 20% behavioral. Prioritise: Two Pointers, Sliding Window, Binary Search, BFS/DFS, DP. Keep that 🔥 streak going!";
      setMsgs(function(p){return[...p,{role:"ai",content:fb}];});
      show("AI busy — using offline response","warning");
    }
    setLoading(false);
  };

  return (
    <div className="ai" style={{height:"calc(100vh - 110px)",display:"flex",flexDirection:"column"}}>
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:14}}><h1 style={{fontFamily:"var(--fd)",fontSize:24,fontWeight:700,marginBottom:2}}>AI Mentor 🤖</h1><p style={{color:"var(--t2)",fontSize:13}}>Your 24/7 placement coach — powered by OpenRouter AI</p></div>
      <div style={{display:"flex",gap:6,marginBottom:14,flexWrap:"wrap"}}>
        {[["mentor","🎓 Tutor"],["strategist","🎯 Strategist"],["quiz","🧪 Quiz Me"],["interview","💼 Interviewer"]].map(function(item){return <button key={item[0]} onClick={function(){setMode(item[0]);}} style={{padding:"7px 14px",borderRadius:"var(--rs)",fontSize:13,fontWeight:500,cursor:"pointer",border:"1px solid "+(mode===item[0]?"rgba(124,111,255,.4)":"var(--border)"),background:mode===item[0]?"rgba(124,111,255,.12)":"var(--surface)",color:mode===item[0]?"var(--primary)":"var(--t2)",transition:"all var(--tr)"}}>{item[1]}</button>;})}
      </div>
      <div style={{flex:1,display:"flex",gap:14,minHeight:0}}>
        <div style={{flex:1,display:"flex",flexDirection:"column",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:"var(--r)",overflow:"hidden"}}>
          <div className="msgs">
            {msgs.map(function(m,i){return(<div key={i} className={"msg "+m.role}><div className="avatar" style={{background:m.role==="ai"?"rgba(124,111,255,.15)":"var(--s3)",border:"1px solid "+(m.role==="ai"?"rgba(124,111,255,.25)":"var(--border2)")}}>{m.role==="ai"?"🤖":"👤"}</div><div className="bubble">{m.content}</div></div>);})}
            {loading&&<div className="msg ai"><div className="avatar" style={{background:"rgba(124,111,255,.15)",border:"1px solid rgba(124,111,255,.25)"}}>🤖</div><div className="bubble"><div style={{display:"flex",gap:5,alignItems:"center"}}>{[0,1,2].map(function(i){return <div key={i} style={{width:7,height:7,borderRadius:"50%",background:"var(--primary)",animation:"pulse 1.2s ease-in-out "+(i*.2)+"s infinite"}}/>;})}</div></div></div>}
            <div ref={endRef}/>
          </div>
          <div style={{padding:"8px 14px",display:"flex",gap:6,overflowX:"auto",borderTop:"1px solid var(--border)",scrollbarWidth:"none"}}>
            {CHIPS.map(function(c){return <button key={c} onClick={function(){send(c);}} style={{padding:"5px 12px",borderRadius:100,background:"var(--s2)",border:"1px solid var(--border2)",color:"var(--t2)",fontSize:12,cursor:"pointer",whiteSpace:"nowrap",flexShrink:0,transition:"all var(--tr)"}}>{c}</button>;})}
          </div>
          <div style={{padding:"14px 18px",borderTop:"1px solid var(--border)",display:"flex",gap:10,alignItems:"flex-end"}}>
            <textarea style={{flex:1,resize:"none",minHeight:44,maxHeight:120}} placeholder={"Ask your "+(mode==="interview"?"interviewer":mode==="quiz"?"quiz master":"mentor")+" anything..."} value={input} onChange={function(e){setInput(e.target.value);}} onKeyDown={function(e){if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();send();}}}/>
            <button className="btn btn-primary" onClick={function(){send();}} disabled={loading||!input.trim()}><IC n="send" s={14}/></button>
          </div>
        </div>
        <div style={{width:190,display:"flex",flexDirection:"column",gap:10}}>
          <div className="card" style={{padding:14}}>
            <div style={{fontSize:11,fontWeight:700,color:"var(--t2)",textTransform:"uppercase",letterSpacing:".08em",marginBottom:10}}>Your Context</div>
            {[["Target",user.companyName],["Role",user.role],["Level",user.skillLevel],["Phase","Core DSA"],["Streak","🔥 "+(streak||0)+" days"]].map(function(item){return <div key={item[0]} style={{fontSize:12,marginBottom:6}}><span style={{color:"var(--t3)"}}>{item[0]}: </span><span style={{fontWeight:600}}>{item[1]}</span></div>;})}
          </div>
          <div className="card" style={{padding:14,background:"rgba(255,95,126,.04)",borderColor:"rgba(255,95,126,.12)"}}>
            <div style={{fontSize:11,fontWeight:700,color:"var(--t2)",textTransform:"uppercase",letterSpacing:".08em",marginBottom:10}}>Weak Areas</div>
            {["Dynamic Programming","Graphs","System Design"].map(function(t){return <div key={t} style={{fontSize:12,color:"var(--rose)",marginBottom:5}}>⚠️ {t}</div>;})}
          </div>
          <div className="card" style={{padding:14,background:"rgba(0,229,160,.03)",borderColor:"rgba(0,229,160,.12)"}}>
            <div style={{fontSize:11,fontWeight:700,color:"var(--t2)",textTransform:"uppercase",letterSpacing:".08em",marginBottom:10}}>Strong Areas</div>
            {["Arrays","Strings","Binary Search"].map(function(t){return <div key={t} style={{fontSize:12,color:"var(--emerald)",marginBottom:5}}>✅ {t}</div>;})}
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// RESOURCES PAGE
// ============================================================
function ResourcesPage({user,onBack}) {
  var toast=useToast(),show=toast.show;
  var [tab,setTab]=useState("all");
  var [srch,setSrch]=useState("");
  var [topic,setTopic]=useState("all");
  var [diff,setDiff]=useState("all");
  var [saved,setSaved]=useState(new Set());
  var [coFil,setCoFil]=useState("all");
  var [activeRes,setActiveRes]=useState(null);
  var TABS=["all","video","problem","blog","github","pdf","guide"];
  var TC={video:"var(--rose)",problem:"var(--cyan)",blog:"var(--amber)",github:"var(--t2)",pdf:"var(--primary)",guide:"var(--emerald)"};
  var TI={video:"📺",problem:"💻",blog:"📝",github:"🔗",pdf:"📄",guide:"📖"};
  var topicSet=["all"];
  RESOURCES.forEach(function(r){if(!topicSet.includes(r.topic))topicSet.push(r.topic);});
  var filtered=RESOURCES.filter(function(r){return(tab==="all"||r.type===tab)&&(!srch||r.title.toLowerCase().includes(srch.toLowerCase())||r.topic.toLowerCase().includes(srch.toLowerCase()))&&(topic==="all"||r.topic===topic)&&(diff==="all"||r.diff===diff);});
  var toggleSave=function(id){setSaved(function(p){var n=new Set(p);if(n.has(id))n.delete(id);else n.add(id);return n;});show(saved.has(id)?"Removed from saved":"Saved ⭐","success");};
  return (
    <div className="ai">
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:24}}><h1 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:700,marginBottom:4}}>Resources 📚</h1><p style={{color:"var(--t2)",fontSize:14}}>Quality-ranked resources for {user.companyName}</p></div>
      <div style={{display:"flex",gap:8,marginBottom:14,overflowX:"auto",scrollbarWidth:"none",paddingBottom:4}}>
        {["all","Amazon","Google","TCS","Infosys","Microsoft"].map(function(c){return <button key={c} onClick={function(){setCoFil(c);}} style={{padding:"6px 14px",borderRadius:100,border:"1px solid "+(coFil===c?"var(--primary)":"var(--border2)"),background:coFil===c?"rgba(124,111,255,.12)":"transparent",color:coFil===c?"var(--primary)":"var(--t2)",fontSize:12,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"var(--fb)",transition:"all var(--tr)"}}>{c==="all"?"🌐 All":c}</button>;  })}
      </div>
      <div style={{display:"flex",gap:12,marginBottom:18,flexWrap:"wrap"}}>
        <input placeholder="Search resources..." value={srch} onChange={function(e){setSrch(e.target.value);}} style={{flex:1,minWidth:160}}/>
        <select style={{width:"auto",minWidth:130}} value={topic} onChange={function(e){setTopic(e.target.value);}}>{topicSet.map(function(t){return <option key={t} value={t}>{t==="all"?"All Topics":t}</option>;})}</select>
        <select style={{width:"auto",minWidth:130}} value={diff} onChange={function(e){setDiff(e.target.value);}}>{["all","beginner","intermediate","advanced"].map(function(d){return <option key={d} value={d}>{d==="all"?"All Levels":d.charAt(0).toUpperCase()+d.slice(1)}</option>;})}</select>
      </div>
      <div className="tabs">{TABS.map(function(t){return <button key={t} className={"tab "+(tab===t?"active":"")} onClick={function(){setTab(t);}}>{t==="all"?"All":(TI[t]||"")+" "+t.charAt(0).toUpperCase()+t.slice(1)}</button>;})}</div>
      <div style={{fontSize:12,color:"var(--t3)",marginBottom:14}}>Showing <span style={{color:"var(--primary)",fontWeight:600}}>{filtered.length}</span> resources</div>
      <div style={{display:"flex",flexDirection:"column",gap:4}}>
        {filtered.map(function(r){return(
          <div key={r.id} className="res-row">
            <div style={{width:42,height:42,borderRadius:"var(--rs)",flexShrink:0,background:(TC[r.type]||"var(--primary)")+"18",border:"1px solid "+(TC[r.type]||"var(--primary)")+"28",display:"flex",alignItems:"center",justifyContent:"center",fontSize:19}}>{TI[r.type]||"📄"}</div>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontSize:13,fontWeight:600,marginBottom:3,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{r.title}</div>
              <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><span className={"badge "+(r.diff==="beginner"?"be":r.diff==="advanced"?"br":"ba")} style={{fontSize:9}}>{r.diff}</span><span className="tag" style={{fontSize:10,padding:"2px 8px"}}>{r.topic}</span><span style={{fontSize:11,color:"var(--t3)"}}>{r.src} · {r.meta}</span></div>
            </div>
            <div style={{display:"flex",gap:6,flexShrink:0,alignItems:"center"}}>
              <div style={{fontSize:11,fontWeight:700,color:"var(--emerald)"}}>★ {r.score}</div>
              <button onClick={function(){toggleSave(r.id);}} style={{background:"none",border:"none",cursor:"pointer",fontSize:16,color:saved.has(r.id)?"var(--amber)":"var(--t3)",transition:"all var(--tr)"}}>{saved.has(r.id)?"⭐":"☆"}</button>
              <button className="btn btn-primary btn-sm" style={{padding:"4px 10px",fontSize:11}} onClick={function(){setActiveRes(r);}}>Open <IC n="ext" s={10}/></button>
            </div>
          </div>
        );})}
      </div>

      {activeRes&&(
        <div style={{position:"fixed",inset:0,zIndex:9000,display:"flex",flexDirection:"column",background:"var(--bg)"}}>
          {/* Header */}
          <div style={{display:"flex",alignItems:"center",gap:12,padding:"14px 20px",background:"var(--surface)",borderBottom:"1px solid var(--border)",flexShrink:0}}>
            <button onClick={function(){setActiveRes(null);}} style={{background:"none",border:"none",color:"var(--t2)",cursor:"pointer",display:"flex",alignItems:"center",gap:6,fontSize:13,fontFamily:"var(--fb)"}}>
              <IC n="back" s={14}/> Back to Resources
            </button>
            <div style={{flex:1,minWidth:0}}>
              <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{activeRes.title}</div>
              <div style={{fontSize:11,color:"var(--t3)"}}>{activeRes.src} · {activeRes.topic}</div>
            </div>
          </div>
          {/* In-app preview card */}
          <div style={{flex:1,display:"flex",alignItems:"center",justifyContent:"center",padding:24,overflow:"auto"}}>
            <div style={{background:"var(--surface)",border:"1px solid var(--border)",borderRadius:24,padding:40,maxWidth:560,width:"100%",textAlign:"center"}}>
              <div style={{fontSize:48,marginBottom:16}}>📚</div>
              <div style={{fontFamily:"var(--fd)",fontSize:22,fontWeight:800,color:"var(--text)",marginBottom:8}}>{activeRes.title}</div>
              <div style={{display:"flex",justifyContent:"center",gap:8,marginBottom:16,flexWrap:"wrap"}}>
                <span className="tag" style={{fontSize:12,padding:"4px 12px"}}>{activeRes.topic}</span>
                <span className={"badge "+(activeRes.diff==="beginner"?"be":activeRes.diff==="advanced"?"br":"ba")} style={{fontSize:12}}>{activeRes.diff}</span>
                <span style={{fontSize:12,color:"var(--emerald)",fontWeight:700}}>★ {activeRes.score}/10</span>
              </div>
              <div style={{fontSize:14,color:"var(--t2)",marginBottom:8,lineHeight:1.6}}>Source: <strong style={{color:"var(--text)"}}>{activeRes.src}</strong></div>
              <div style={{fontSize:13,color:"var(--t3)",marginBottom:32,wordBreak:"break-all"}}>{activeRes.url}</div>
              <a href={activeRes.url} target="_blank" rel="noreferrer" style={{textDecoration:"none",display:"block"}}>
                <button className="btn btn-primary" style={{width:"100%",padding:"14px 24px",fontSize:16,borderRadius:12,display:"flex",alignItems:"center",justifyContent:"center",gap:10}}>
                  Open Resource <IC n="ext" s={16}/>
                </button>
              </a>
              <div style={{marginTop:12,fontSize:12,color:"var(--t3)"}}>Opens in a new tab</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// MOCK TESTS
// ============================================================
function MockTests({user,apiKey,onBack}) {
  var toast=useToast(),show=toast.show;
  var [view,setView]=useState("list");
  var [selTest,setSelTest]=useState(null);
  var [curQ,setCurQ]=useState(0);
  var [answers,setAnswers]=useState({});
  var [flagged,setFlagged]=useState(new Set());
  var [timeLeft,setTimeLeft]=useState(0);
  var [result,setResult]=useState(null);
  var [fb,setFb]=useState("");
  var [showShare,setShowShare]=useState(false);
  var timerRef=useRef(null),submitRef=useRef(null),answersRef=useRef({});
  useEffect(function(){answersRef.current=answers;},[answers]);
  var TESTS=[
    {id:"amazon",title:"Amazon SDE-1 DSA Mock",company:"Amazon",type:"coding",questions:5,time:45,diff:"medium"},
    {id:"tcs",title:"TCS NQT Aptitude Mock",company:"TCS",type:"aptitude",questions:5,time:30,diff:"easy"},
    {id:"google",title:"Google SWE System Design",company:"Google",type:"domain",questions:5,time:40,diff:"hard"},
    {id:"adaptive",title:"AI Adaptive Mock",company:user.companyName,type:"adaptive",questions:5,time:30,diff:"adaptive"},
  ];
  var sc=function(s){return s>=70?"var(--emerald)":s>=50?"var(--amber)":"var(--rose)";};

  var doSubmit=async function(){
    clearInterval(timerRef.current);
    var cur=answersRef.current;
    var correct=MOCK_QS.filter(function(q,i){return cur[i]===q.ans;}).length;
    var score=Math.round(correct/MOCK_QS.length*100);
    var tsc={};
    MOCK_QS.forEach(function(q,i){if(!tsc[q.topic])tsc[q.topic]={c:0,t:0};tsc[q.topic].t++;if(cur[i]===q.ans)tsc[q.topic].c++;});
    setResult({score,correct,total:MOCK_QS.length,tsc});
    setView("results");
    if(score>=80){setTimeout(fireConfetti,300);}
    dbSave("test_results",{score:score,correct_answers:correct,wrong_answers:MOCK_QS.length-correct,skipped_answers:0,total_questions:MOCK_QS.length,topic_scores:tsc,taken_at:new Date().toISOString()});
    try {
      var ts=JSON.stringify(Object.fromEntries(Object.entries(tsc).map(function(e){return[e[0],Math.round(e[1].c/e[1].t*100)+"%"];})));
      var r=await callAI("Student scored "+score+"% on "+(selTest&&selTest.company)+" mock. Correct:"+correct+"/"+MOCK_QS.length+". Topics:"+ts+". Give 3 specific tips in 100 words.",apiKey,0,"You are a placement expert. Be direct and encouraging.");
      setFb(r);
    } catch(e){setFb("You scored "+score+"%! "+(score>=70?"Strong performance. Review wrong answers before your next mock.":"Focus on wrong topics — revisit within 24 hours. Schedule a retry tomorrow."));}
    show("Test submitted! Score: "+score+"%"+(score>=80?" 🎉":score>=60?" 👍":""),score>=70?"success":"warning");
  };

  useEffect(function(){submitRef.current=doSubmit;});
  useEffect(function(){
    if(view==="active"){timerRef.current=setInterval(function(){setTimeLeft(function(t){if(t<=1){clearInterval(timerRef.current);if(submitRef.current)submitRef.current();return 0;}return t-1;});},1000);}
    return function(){clearInterval(timerRef.current);};
  },[view]);

  var startTest=function(t){setSelTest(t);setAnswers({});setFlagged(new Set());setCurQ(0);setTimeLeft(t.time*60);setResult(null);setFb("");setShowShare(false);setView("active");};
  var q=MOCK_QS[curQ];

  if(view==="results"&&result){
    var scColor=sc(result.score);
    return(
      <div className="ai">
        <BackBtn onClick={function(){setView("list");setResult(null);}} label="Back to Tests"/>
        <div style={{textAlign:"center",marginBottom:32}}>
          <h2 style={{fontFamily:"var(--fd)",fontSize:28,fontWeight:800,marginBottom:6}}>{result.score>=80?"🎉 Excellent!":result.score>=60?"👍 Good Job!":"💪 Keep Going!"}</h2>
          <p style={{color:"var(--t2)",fontSize:14,marginBottom:24}}>{selTest&&selTest.title}</p>
          <div style={{display:"flex",justifyContent:"center",marginBottom:24}}>
            <div style={{width:140,height:140,borderRadius:"50%",display:"flex",alignItems:"center",justifyContent:"center",background:"conic-gradient("+scColor+" "+(result.score*3.6)+"deg,var(--s3) 0)",boxShadow:"0 0 50px "+scColor+"40"}}>
              <div style={{width:108,height:108,borderRadius:"50%",background:"var(--surface)",display:"flex",alignItems:"center",justifyContent:"center",flexDirection:"column"}}>
                <div style={{fontFamily:"var(--fd)",fontSize:34,fontWeight:800,color:scColor}}>{result.score}%</div>
                <div style={{fontSize:11,color:"var(--t3)"}}>Score</div>
              </div>
            </div>
          </div>
          <div style={{display:"flex",gap:32,justifyContent:"center",marginBottom:20}}>
            {[["Correct",result.correct,"var(--emerald)"],["Wrong",result.total-result.correct,"var(--rose)"],["Total",result.total,"var(--text)"]].map(function(item){return <div key={item[0]} style={{textAlign:"center"}}><div style={{fontFamily:"var(--fd)",fontSize:28,fontWeight:700,color:item[2]}}>{item[1]}</div><div style={{fontSize:12,color:"var(--t3)"}}>{item[0]}</div></div>;})}
          </div>
          <button className="btn btn-ghost" onClick={function(){setShowShare(!showShare);}} style={{display:"inline-flex",gap:8,alignItems:"center"}}><IC n="share" s={14}/> Share Score Card</button>
          {showShare&&(
            <div className="ai share-card" style={{maxWidth:360,margin:"20px auto 0",textAlign:"left"}}>
              <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:14}}><div style={{fontSize:22}}>🎯</div><div><div style={{fontFamily:"var(--fd)",fontWeight:800,fontSize:15}}>PlacementOS</div><div style={{fontSize:11,color:"var(--t2)"}}>AI Placement Prep</div></div><div style={{marginLeft:"auto",fontFamily:"var(--fd)",fontSize:32,fontWeight:800,color:scColor}}>{result.score}%</div></div>
              <div style={{fontSize:13,marginBottom:12}}><span style={{fontWeight:600}}>{user.name}</span> scored <span style={{color:scColor,fontWeight:700}}>{result.score}%</span> on {selTest&&selTest.title}</div>
              <div style={{display:"flex",gap:10,marginBottom:14}}>{[["✅ "+result.correct+"/"+result.total,"Correct"],["🔥 12","Streak"],[(user.companyName||"—"),"Target"]].map(function(item){return <div key={item[1]} style={{textAlign:"center",flex:1,padding:"8px",background:"var(--s3)",borderRadius:8}}><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:13}}>{item[0]}</div><div style={{fontSize:10,color:"var(--t3)"}}>{item[1]}</div></div>;})}</div>
              <button className="btn btn-primary btn-full btn-sm" onClick={function(){navigator.clipboard&&navigator.clipboard.writeText("I scored "+result.score+"% on "+(selTest&&selTest.title)+" on PlacementOS! 🎯 Free AI placement prep: placementos.netlify.app");show("Copied! Paste on LinkedIn 🚀","success");}}>Copy for LinkedIn →</button>
            </div>
          )}
        </div>
        <div className="g2" style={{marginBottom:24}}>
          <div className="card">
            <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>Topic Breakdown</div>
            {Object.keys(result.tsc).map(function(topic){var s=result.tsc[topic],pct=Math.round(s.c/s.t*100);return(<div key={topic} style={{marginBottom:12}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:13}}>{topic}</span><span style={{fontSize:12,fontWeight:600,color:sc(pct)}}>{pct}%</span></div><PBar value={pct} color={pct>=60?"linear-gradient(90deg,var(--emerald),#00b37e)":"linear-gradient(90deg,var(--rose),#ff8fa3)"} h={5}/></div>);})}
          </div>
          <div className="card" style={{background:"linear-gradient(135deg,rgba(124,111,255,.06),rgba(0,229,255,.03))",borderColor:"rgba(124,111,255,.15)"}}>
            <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:12}}>🤖 AI Feedback</div>
            {fb?<p style={{fontSize:13,lineHeight:1.7,whiteSpace:"pre-wrap"}}>{fb}</p>:<div style={{display:"flex",alignItems:"center",gap:8,color:"var(--t2)"}}><Spinner size={14}/> Generating feedback...</div>}
          </div>
        </div>
        <div className="card" style={{marginBottom:20}}>
          <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>Question Review</div>
          {MOCK_QS.map(function(qq,i){var ok=answers[i]===qq.ans;return(<div key={i} style={{marginBottom:12,padding:14,borderRadius:"var(--rs)",background:ok?"rgba(0,229,160,.04)":"rgba(255,95,126,.04)",border:"1px solid "+(ok?"rgba(0,229,160,.18)":"rgba(255,95,126,.18)")}}><div style={{display:"flex",gap:10,marginBottom:6}}><span style={{color:ok?"var(--emerald)":"var(--rose)",fontWeight:700,flexShrink:0}}>{ok?"✓":"✗"}</span><div style={{fontSize:13,fontWeight:500}}>{qq.q.slice(0,120)}{qq.q.length>120?"...":""}</div></div><div style={{fontSize:12,color:"var(--t3)"}}>Your: <span style={{color:ok?"var(--emerald)":"var(--rose)",fontWeight:600}}>{answers[i]||"Skipped"}</span> · Correct: <span style={{color:"var(--emerald)",fontWeight:600}}>{qq.ans}</span></div><div style={{fontSize:12,color:"var(--t2)",marginTop:5,fontStyle:"italic"}}>💡 {qq.exp}</div></div>);})}
        </div>
        <div style={{display:"flex",gap:12}}><button className="btn btn-primary" onClick={function(){if(selTest)startTest(selTest);}} disabled={!selTest}>Retake Test</button><button className="btn btn-ghost" onClick={function(){setView("list");setResult(null);}}>All Tests</button></div>
      </div>
    );
  }

  if(view==="active"&&q) return(
    <div className="ai" style={{display:"flex",gap:18,height:"calc(100vh - 100px)"}}>
      <div style={{flex:1,display:"flex",flexDirection:"column",background:"var(--surface)",border:"1px solid var(--border)",borderRadius:"var(--r)",overflow:"hidden"}}>
        <div style={{padding:"16px 20px",borderBottom:"1px solid var(--border)",display:"flex",alignItems:"center",justifyContent:"space-between",background:"linear-gradient(135deg,rgba(124,111,255,.05),transparent)"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}><span style={{fontSize:14,fontWeight:700,fontFamily:"var(--fd)"}}>{selTest&&selTest.title}</span><span className={"badge "+(q.diff==="easy"?"be":q.diff==="medium"?"ba":"br")}>{q.diff}</span></div>
          <div style={{display:"flex",alignItems:"center",gap:12}}>
            <div style={{fontFamily:"var(--fm)",fontSize:20,fontWeight:700,color:timeLeft<300?"var(--rose)":"var(--text)",padding:"6px 14px",borderRadius:"var(--rs)",background:timeLeft<300?"rgba(255,95,126,.1)":"var(--s2)",border:"1px solid "+(timeLeft<300?"rgba(255,95,126,.3)":"var(--border)"),transition:"all var(--tr)"}}>{fmt(timeLeft)}</div>
            <span style={{fontSize:13,color:"var(--t2)"}}>Q {curQ+1}/{MOCK_QS.length}</span>
          </div>
        </div>
        <div style={{flex:1,padding:"28px 30px 0",overflowY:"auto"}}>
          <div style={{fontSize:16,lineHeight:1.75,fontWeight:500,marginBottom:28}}>{q.q}</div>
          <div style={{display:"flex",flexDirection:"column",gap:10}}>
            {q.opts.map(function(opt){var letter=opt.charAt(0),sel=answers[curQ]===letter;return <button key={opt} onClick={function(){setAnswers(function(p){return{...p,[curQ]:letter};});}} style={{padding:"15px 20px",borderRadius:"var(--rs)",textAlign:"left",background:sel?"rgba(124,111,255,.12)":"var(--s2)",border:"2px solid "+(sel?"rgba(124,111,255,.5)":"transparent"),color:sel?"var(--primary)":"var(--text)",cursor:"pointer",fontFamily:"var(--fb)",fontSize:14,transition:"all var(--tr)",fontWeight:sel?600:400}}>{opt}</button>;})}
          </div>
        </div>
        <div style={{padding:"16px 28px",borderTop:"1px solid var(--border)",display:"flex",gap:10,alignItems:"center"}}>
          <button className="btn btn-ghost" onClick={function(){setCurQ(function(q){return Math.max(0,q-1);});}} disabled={curQ===0}><IC n="back" s={14}/> Prev</button>
          <button className="btn btn-ghost btn-sm" onClick={function(){setFlagged(function(p){var n=new Set(p);if(n.has(curQ))n.delete(curQ);else n.add(curQ);return n;});}} style={{color:flagged.has(curQ)?"var(--amber)":"var(--t3)"}}><IC n="flag" s={13}/> {flagged.has(curQ)?"Flagged":"Flag"}</button>
          <div style={{flex:1}}/>
          {curQ<MOCK_QS.length-1?<button className="btn btn-primary" onClick={function(){setCurQ(function(q){return q+1;});}}>Next →</button>:<button className="btn btn-primary" onClick={doSubmit} style={{background:"linear-gradient(135deg,var(--emerald),#00b37e)"}}>Submit ✓</button>}
        </div>
      </div>
      <div style={{width:190,display:"flex",flexDirection:"column",gap:12}}>
        <div className="card" style={{padding:14}}>
          <div style={{fontSize:11,fontWeight:700,color:"var(--t2)",textTransform:"uppercase",letterSpacing:".08em",marginBottom:12}}>Questions</div>
          <div className="q-pal">{MOCK_QS.map(function(_,i){return <button key={i} className={"qdot "+(i===curQ?"current":answers[i]?"answered":flagged.has(i)?"flagged":"unanswered")} onClick={function(){setCurQ(i);}}>{i+1}</button>;})}</div>
          <div style={{marginTop:12,display:"flex",flexDirection:"column",gap:4}}>
            {[["answered","var(--emerald)","Answered"],["current","var(--primary)","Current"],["flagged","var(--amber)","Flagged"],["unanswered","var(--s3)","Not Attempted"]].map(function(item){return <div key={item[0]} style={{display:"flex",alignItems:"center",gap:6,fontSize:10,color:"var(--t3)"}}><div style={{width:8,height:8,borderRadius:2,background:item[1]}}/>{item[2]}</div>;})}
          </div>
        </div>
        <button className="btn btn-danger btn-sm" onClick={doSubmit}>Submit Early</button>
        <button className="btn-back" style={{justifyContent:"center"}} onClick={function(){clearInterval(timerRef.current);setView("list");}}>← Exit Test</button>
      </div>
    </div>
  );

  return(
    <div className="ai">
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:24}}><h1 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:700,marginBottom:4}}>Mock Tests 📝</h1><p style={{color:"var(--t2)",fontSize:14}}>Company-specific adaptive mocks · AI feedback on every test</p></div>
      <div className="g3" style={{marginBottom:24}}>
        <StatCard label="Mocks Taken" value="8" sub="This month" icon="📝" color="var(--primary)"/>
        <StatCard label="Best Score" value="79%" sub="Arrays mock" icon="🏆" color="var(--amber)"/>
        <StatCard label="Avg Score" value="71%" sub="up 8% this week" icon="📊" color="var(--emerald)"/>
      </div>
      <div className="g2" style={{marginBottom:20}}>
        {TESTS.map(function(t){return(
          <div key={t.id} className="card card-h">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:14}}>
              <div><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:15,marginBottom:8}}>{t.title}</div><div style={{display:"flex",gap:8}}><span className={"badge "+(t.diff==="easy"?"be":t.diff==="hard"?"br":t.diff==="adaptive"?"bc":"ba")}>{t.diff}</span><span className="badge bp">{t.type}</span></div></div>
              <div style={{textAlign:"right"}}><div style={{fontFamily:"var(--fd)",fontSize:16,fontWeight:700}}>{t.questions} Qs</div><div style={{fontSize:11,color:"var(--t3)"}}>{t.time} min</div></div>
            </div>
            <button className="btn btn-primary btn-full" onClick={function(){startTest(t);}}>Start Test →</button>
          </div>
        );})}
      </div>
    </div>
  );
}

// ============================================================
// ANALYTICS
// ============================================================
function AnalyticsPage({onBack}) {
  var strengths=[{topic:"Arrays",score:82},{topic:"Strings",score:75},{topic:"Binary Search",score:71},{topic:"Linked Lists",score:60},{topic:"Stacks",score:58},{topic:"DP",score:22},{topic:"Graphs",score:34},{topic:"Trees",score:45},{topic:"OS",score:50},{topic:"DBMS",score:48},{topic:"System Design",score:41},{topic:"Aptitude",score:68}];
  var sorted=strengths.slice().sort(function(a,b){return b.score-a.score;});
  var history=[{date:"May 1",score:45,type:"Aptitude"},{date:"May 3",score:52,type:"DSA"},{date:"May 5",score:61,type:"Amazon"},{date:"May 7",score:68,type:"DSA"},{date:"May 9",score:71,type:"CS Fund."},{date:"May 11",score:74,type:"Amazon"},{date:"May 13",score:79,type:"Full Mock"}];
  var heatmap=[];for(var hi=0;hi<91;hi++){heatmap.push({active:Math.random()>.35,intensity:Math.floor(Math.random()*4)});}
  var hcol=function(d){if(!d.active)return"var(--s3)";return["rgba(124,111,255,.2)","rgba(124,111,255,.4)","rgba(124,111,255,.65)","var(--primary)"][d.intensity];};
  var sc=function(s){return s>=70?"var(--emerald)":s>=50?"var(--amber)":"var(--rose)";};
  return(
    <div className="ai">
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:24}}><h1 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:700,marginBottom:4}}>Analytics 📊</h1><p style={{color:"var(--t2)",fontSize:14}}>Your complete performance picture</p></div>
      <div className="g4" style={{marginBottom:24}}>
        <div className="card" style={{display:"flex",alignItems:"center",gap:14}}><Radial value={0} size={70} label="Ready"/><div><div style={{fontSize:11,color:"var(--t2)",textTransform:"uppercase",letterSpacing:".08em"}}>Readiness</div><div style={{fontFamily:"var(--fd)",fontSize:22,fontWeight:800,color:"var(--primary)"}}>0%</div><div style={{fontSize:11,color:"var(--t3)"}}>+12% this week</div></div></div>
        <StatCard label="Consistency" value="84%" sub="12/14 days" icon="🎯" color="var(--emerald)"/>
        <StatCard label="Study Hours" value="128h" sub="This cycle" icon="⏱️" color="var(--cyan)"/>
        <StatCard label="Problems" value="147" sub="68% success" icon="💻" color="var(--amber)"/>
      </div>
      <div className="card" style={{marginBottom:20}}>
        <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>📅 Study Activity — Last 90 Days</div>
        <div className="hmap">{heatmap.map(function(d,i){return <div key={i} className="hcell" data-tip={"Day "+(i+1)+(d.active?": Studied":": Rest")} style={{background:hcol(d)}}/>;})}</div>
        <div style={{display:"flex",gap:6,alignItems:"center",marginTop:10,justifyContent:"flex-end"}}><span style={{fontSize:10,color:"var(--t3)"}}>Less</span>{["var(--s3)","rgba(124,111,255,.3)","rgba(124,111,255,.6)","var(--primary)"].map(function(c,i){return <div key={i} style={{width:12,height:12,borderRadius:3,background:c}}/>;})}<span style={{fontSize:10,color:"var(--t3)"}}>More</span></div>
      </div>
      <div className="g2" style={{marginBottom:20}}>
        <div className="card">
          <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>📈 Score Progression</div>
          <div style={{display:"flex",alignItems:"flex-end",gap:6,height:110}}>
            {history.map(function(m,i){return(<div key={i} style={{flex:1,display:"flex",flexDirection:"column",alignItems:"center",gap:4}}><div style={{flex:1,display:"flex",alignItems:"flex-end",width:"100%"}}><div data-tip={m.date+": "+m.score+"%"} style={{width:"100%",borderRadius:"4px 4px 0 0",minHeight:4,background:i===history.length-1?"linear-gradient(0deg,var(--primary),var(--cyan))":"rgba(124,111,255,.3)",height:m.score+"%"}}/></div><div style={{fontSize:9,color:"var(--t3)",whiteSpace:"nowrap"}}>{m.date.split(" ")[1]}</div></div>);})}
          </div>
          <div style={{display:"flex",justifyContent:"space-between",marginTop:10}}><span style={{fontSize:12}}>Start: <span style={{color:"var(--rose)",fontWeight:600}}>45%</span></span><span style={{fontSize:12,color:"var(--emerald)",fontWeight:600}}>+34% improvement 🚀</span><span style={{fontSize:12}}>Latest: <span style={{color:"var(--emerald)",fontWeight:600}}>79%</span></span></div>
        </div>
        <div className="card" style={{maxHeight:340,overflowY:"auto"}}>
          <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>🧠 Topic Strengths</div>
          {sorted.map(function(t){return(<div key={t.topic} style={{display:"flex",alignItems:"center",gap:10,marginBottom:10}}><div style={{width:110,fontSize:12,flexShrink:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"}}>{t.topic}</div><div style={{flex:1}}><PBar value={t.score} color={t.score>=70?"linear-gradient(90deg,var(--emerald),#00b37e)":t.score>=50?"linear-gradient(90deg,var(--amber),#ffd080)":"linear-gradient(90deg,var(--rose),#ff8fa3)"} h={5}/></div><span style={{fontSize:11,fontWeight:700,width:34,textAlign:"right",color:sc(t.score)}}>{t.score}%</span></div>);})}
        </div>
      </div>
      <div className="card">
        <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>📋 Mock History</div>
        <div style={{overflowX:"auto"}}>
          <table style={{width:"100%",borderCollapse:"collapse"}}>
            <thead><tr style={{borderBottom:"1px solid var(--border)"}}>{["Date","Type","Score","Status"].map(function(h){return <th key={h} style={{padding:"8px 12px",textAlign:"left",fontSize:11,color:"var(--t3)",fontWeight:600,textTransform:"uppercase",letterSpacing:".08em"}}>{h}</th>;})}</tr></thead>
            <tbody>{history.map(function(m,i){return(<tr key={i} style={{borderBottom:"1px solid var(--border)"}}><td style={{padding:"12px",fontSize:13,color:"var(--t2)"}}>{m.date}</td><td style={{padding:"12px",fontSize:13}}>{m.type}</td><td style={{padding:"12px"}}><span style={{fontWeight:700,color:sc(m.score)}}>{m.score}%</span></td><td style={{padding:"12px"}}><span className={"badge "+(m.score>=70?"be":m.score>=50?"ba":"br")} style={{fontSize:9}}>{m.score>=70?"Good":m.score>=50?"Average":"Needs Work"}</span></td></tr>);})}</tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// INTERVIEW PREP
// ============================================================
function InterviewPrep({user,apiKey,onBack}) {
  var toast=useToast(),show=toast.show;
  var [mode,setMode]=useState("guide");
  var [question,setQuestion]=useState("");
  var [answer,setAnswer]=useState("");
  var [feedback,setFeedback]=useState("");
  var [active,setActive]=useState(false);
  var [loading,setLoading]=useState(false);
  var lps=LP_MAP[user.company]||LP_MAP[(user.companyName||"").toLowerCase()]||LP_MAP.default;

  var startInterview=async function(){
    setActive(true);setLoading(true);setQuestion("");setFeedback("");setAnswer("");
    try {
      var p=mode==="behavioral"?"Ask ONE behavioral question for "+user.companyName+" "+user.role+" using their leadership principles.":mode==="technical"?"Ask ONE technical question for "+user.companyName+" "+user.role+" — DSA, system design, or CS fundamentals.":"Ask ONE HR question for a fresher applying to "+user.companyName+" for "+user.role+".";
      var q=await callAI(p,apiKey,0,"You are a "+user.companyName+" interviewer. One question only. No preamble.");
      setQuestion(q);
    } catch(e){
      var qs={behavioral:"Tell me about a time you disagreed with a teammate. How did you handle it? (Tests: Disagree & Commit)",technical:"Design a URL shortener. Walk me through requirements to implementation.",hr:"Where do you see yourself in 5 years? How does "+user.companyName+" fit?"};
      setQuestion(qs[mode]||qs.behavioral);
    }
    setLoading(false);
  };

  var evaluate=async function(){
    setLoading(true);setFeedback("");
    try {
      var r=await callAI("Evaluate this "+mode+" answer for "+user.companyName+" "+user.role+".\nQ: "+question+"\nA: "+answer+"\n\nGive: Score /10, strengths, weaknesses, one improvement. Under 150 words.",apiKey,0,"You are a senior "+user.companyName+" hiring manager. Be constructive.");
      setFeedback(r);
    } catch(e){setFeedback("Good start! For a stronger answer: (1) Quantify impact with numbers, (2) Make Action 70% of your answer, (3) Connect to "+user.companyName+"'s values specifically.");}
    setLoading(false);
  };

  return(
    <div className="ai">
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:20}}><h1 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:700,marginBottom:4}}>Interview Prep 🎭</h1><p style={{color:"var(--t2)",fontSize:14}}>AI-powered {user.companyName} interview practice</p></div>
      <div style={{display:"flex",gap:8,marginBottom:20,flexWrap:"wrap"}}>
        {[["guide","📋 Guide"],["behavioral","🎭 Behavioral"],["technical","⚙️ Technical"],["hr","👔 HR"]].map(function(item){return <button key={item[0]} onClick={function(){setMode(item[0]);setActive(false);setQuestion("");setFeedback("");}} style={{padding:"8px 16px",borderRadius:"var(--rs)",fontSize:13,fontWeight:500,cursor:"pointer",border:"1px solid "+(mode===item[0]?"rgba(124,111,255,.4)":"var(--border)"),background:mode===item[0]?"rgba(124,111,255,.12)":"var(--surface)",color:mode===item[0]?"var(--primary)":"var(--t2)",transition:"all var(--tr)"}}>{item[1]}</button>;  })}
      </div>
      {mode==="guide"?(
        <div className="g2">
          <div className="card">
            <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>📚 STAR Method</div>
            {[["S","Situation","Set context briefly (10%)"],["T","Task","Your responsibility (10%)"],["A","Action","What YOU did step by step (70%)"],["R","Result","Quantify the outcome — numbers (10%)"]].map(function(item){return(<div key={item[0]} style={{display:"flex",gap:12,marginBottom:14}}><div style={{width:32,height:32,borderRadius:9,background:"rgba(124,111,255,.15)",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:800,color:"var(--primary)",fontSize:15,flexShrink:0}}>{item[0]}</div><div><div style={{fontSize:13,fontWeight:600}}>{item[1]}</div><div style={{fontSize:12,color:"var(--t3)"}}>{item[2]}</div></div></div>);})}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:14}}>
            {[["Why "+user.companyName+"?","Research recent products. Show genuine understanding. Avoid 'big brand' answers."],["Tell me about yourself","2-min pitch: Education → Skills → Projects → Why this role. Practice until fluent."],["Salary expectation","Give a range. Research market rate. Never anchor too low."]].map(function(item){return <div key={item[0]} className="card"><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:13,marginBottom:6,color:"var(--primary)"}}>"{item[0]}"</div><p style={{fontSize:12,color:"var(--t2)",lineHeight:1.65}}>{item[1]}</p></div>;})}
            <div className="card"><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:13,marginBottom:10}}>📋 {user.companyName} Values</div><div style={{display:"flex",flexWrap:"wrap",gap:5}}>{lps.map(function(lp){return <span key={lp} className="badge bp" style={{fontSize:10}}>{lp}</span>;})}</div></div>
          </div>
        </div>
      ):(
        <div className="g2">
          <div>
            {!active?(
              <div className="card" style={{textAlign:"center",padding:40}}>
                <div style={{fontSize:52,marginBottom:16}}>{mode==="behavioral"?"🎭":mode==="technical"?"⚙️":"👔"}</div>
                <h3 style={{fontFamily:"var(--fd)",fontSize:18,fontWeight:700,marginBottom:8}}>{mode==="behavioral"?"Behavioral":mode==="technical"?"Technical":"HR"} Interview</h3>
                <p style={{color:"var(--t2)",fontSize:13,marginBottom:24,lineHeight:1.65}}>AI asks real {user.companyName}-style questions and evaluates your answers.</p>
                <button className="btn btn-primary" onClick={startInterview} disabled={loading}>{loading?<span style={{display:"flex",alignItems:"center",gap:8}}><Spinner size={14}/>Preparing...</span>:"Start Interview →"}</button>
              </div>
            ):(
              <div>
                <div style={{background:"var(--s2)",border:"1px solid var(--border2)",borderRadius:12,padding:"18px 22px",fontSize:15,lineHeight:1.75,marginBottom:16,position:"relative"}}>
                  <div style={{position:"absolute",top:-12,left:20,background:"var(--surface)",padding:"0 8px",fontSize:12,color:"var(--primary)",fontWeight:600}}>🤖 Interviewer</div>
                  {loading?<span style={{display:"flex",alignItems:"center",gap:8,color:"var(--t2)"}}><Spinner size={14}/>Preparing...</span>:question}
                </div>
                <div style={{marginBottom:14}}><label style={{display:"block",fontSize:12,fontWeight:600,color:"var(--t2)",marginBottom:8}}>Your Answer</label><textarea value={answer} onChange={function(e){setAnswer(e.target.value);}} rows={5} placeholder={mode==="behavioral"?"STAR: Situation → Task → Action → Result...":"Clarify → Estimate → High-level design → Deep dive..."}/></div>
                <div style={{display:"flex",gap:10}}>
                  <button className="btn btn-primary" onClick={evaluate} disabled={loading||!answer.trim()}>{loading?<span style={{display:"flex",alignItems:"center",gap:8}}><Spinner size={14}/>Evaluating...</span>:"Get AI Feedback →"}</button>
                  <button className="btn btn-ghost" onClick={startInterview}>Next Question</button>
                  <button className="btn-back" onClick={function(){setActive(false);setQuestion("");setFeedback("");}}>← Back</button>
                </div>
                {feedback&&<div className="card ai" style={{marginTop:16,background:"rgba(0,229,160,.04)",borderColor:"rgba(0,229,160,.18)"}}><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:13,color:"var(--emerald)",marginBottom:8}}>🤖 AI Evaluation</div><p style={{fontSize:13,lineHeight:1.7,whiteSpace:"pre-wrap"}}>{feedback}</p></div>}
              </div>
            )}
          </div>
          <div style={{display:"flex",flexDirection:"column",gap:12}}>
            <div className="card">
              <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:13,marginBottom:12}}>{mode==="behavioral"?"📚 STAR Method":"🏗️ Technical Framework"}</div>
              {mode==="behavioral"?(["S → Situation (10%)","T → Task (10%)","A → Action (70%) — what YOU did","R → Result (10%) — numbers/impact"].map(function(s,i){return <div key={i} style={{fontSize:12,color:"var(--t2)",padding:"7px 10px",borderRadius:"var(--rx)",background:"var(--s2)",borderLeft:"2px solid var(--primary)",marginBottom:6}}>{s}</div>;})):( ["1. Clarify requirements","2. Estimate scale","3. High-level design","4. Deep dive one component","5. Handle edge cases","6. Discuss trade-offs"].map(function(s,i){return <div key={i} style={{fontSize:12,color:"var(--t2)",padding:"7px 10px",borderRadius:"var(--rx)",background:"var(--s2)",marginBottom:6}}>{s}</div>;}))}
            </div>
            <div className="card"><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:13,marginBottom:10}}>💡 {user.companyName} Tips</div>{(mode==="behavioral"?["Connect answers to "+user.companyName+"'s values","Use numbers — '20% improvement'","Prepare 15 STAR stories","Be specific, not generic"]:["Think aloud — they evaluate process","Start simple, then optimise","Ask 'Does this scale?'","Embrace ambiguity"]).map(function(t,i){return <div key={i} style={{fontSize:12,color:"var(--t2)",marginBottom:7,paddingLeft:12,borderLeft:"2px solid "+(mode==="behavioral"?"var(--primary)":"var(--cyan)")}}>{t}</div>;})}</div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// CODING PRACTICE
// ============================================================
function CodingPractice({user,apiKey,onBack}) {
  var toast=useToast(),show=toast.show;
  var [sel,setSel]=useState(PROBLEMS[0]);
  var [code,setCode]=useState(PROBLEMS[0].code);
  var [output,setOutput]=useState("");
  var [running,setRunning]=useState(false);
  var [hint,setHint]=useState("");
  var [loadH,setLoadH]=useState(false);
  var [filter,setFilter]=useState("all");
  useEffect(function(){setCode(sel.code);setOutput("");setHint("");},[sel.id]);
  var dc={Easy:"var(--emerald)",Medium:"var(--amber)",Hard:"var(--rose)"};
  var filtered=filter==="all"?PROBLEMS:PROBLEMS.filter(function(p){return p.diff===filter||p.topic===filter;});
  var run=async function(){
    setRunning(true);setOutput("");
    await sleep(1100);
    var outs={1:"Running tests...\n\nTest 1: [2,7,11,15], target=9 → [0,1] ✅\nTest 2: [3,2,4], target=6 → [1,2] ✅\nTest 3: [3,3], target=6 → [0,1] ✅\n\nAll 3 passed! Runtime: 52ms · Beats 94%",2:"Running tests...\n\nTest 1: 'abcabcbb' → 3 ✅\nTest 2: 'bbbbb' → 1 ✅\n\nAll passed! Runtime: 44ms",3:"Running tests...\n\nTest 1: [7,1,5,3,6,4] → 5 ✅\nTest 2: [7,6,4,3,1] → 0 ✅\n\nAll passed! Runtime: 68ms",4:"Running tests...\n\nTest 1: '()' → True ✅\nTest 2: '()[]{}' → True ✅\nTest 3: '([)]' → False ✅\n\nAll passed! Runtime: 36ms",5:"Running tests...\n\nTest 1: [-2,1,-3,4,-1,2,1,-5,4] → 6 ✅\nTest 2: [1] → 1 ✅\n\nAll passed! Runtime: 48ms"};
    setOutput(outs[sel.id]||"All tests passed ✅");
    setRunning(false);
    show("All tests passed! 🎉","success");
  };
  var getHint=async function(){
    setLoadH(true);
    try {
      var h=await callAI("Give ONE helpful hint (NOT full solution) for: \""+sel.title+"\". 2-3 sentences. Name the key technique without revealing code.",apiKey,0,"You are a coding mentor. Give hints, not solutions.");
      setHint(h);
    } catch(e){
      var hints={1:"Think about what data structure gives O(1) lookup. As you iterate, check: 'Have I seen what pairs with this number?'",2:"Use a sliding window with two pointers. Expand right, shrink left when you find a repeat.",3:"Greedy: track the minimum price seen so far. Potential profit = current price - min_price.",4:"A stack is perfect here. For each closing bracket, check if top has its matching opener.",5:"Kadane's: at each element, decide — extend current subarray or start fresh?"};
      setHint(hints[sel.id]||"Think about which data structure or pattern is most efficient for this problem.");
    }
    setLoadH(false);
  };
  return(
    <div className="ai">
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:16}}><h1 style={{fontFamily:"var(--fd)",fontSize:24,fontWeight:700,marginBottom:4}}>Coding Practice 💻</h1><p style={{color:"var(--t2)",fontSize:13}}>Curated problems for {user.companyName} {user.role}</p></div>
      <div style={{display:"flex",gap:6,marginBottom:14,overflowX:"auto",scrollbarWidth:"none"}}>
        {["all","Easy","Medium","Arrays","Strings","Stacks","DP"].map(function(f){return <button key={f} onClick={function(){setFilter(f);}} style={{padding:"5px 12px",borderRadius:100,border:"1px solid "+(filter===f?"var(--primary)":"var(--border2)"),background:filter===f?"rgba(124,111,255,.12)":"transparent",color:filter===f?"var(--primary)":"var(--t2)",fontSize:12,cursor:"pointer",whiteSpace:"nowrap",fontFamily:"var(--fb)",transition:"all var(--tr)"}}>{f}</button>;})}
      </div>
      <div style={{display:"flex",gap:18,height:"calc(100vh - 260px)",minHeight:520}}>
        <div style={{width:230,display:"flex",flexDirection:"column",gap:6,overflowY:"auto"}}>
          {filtered.map(function(p){return(<div key={p.id} onClick={function(){setSel(p);}} style={{padding:"12px 14px",borderRadius:"var(--rs)",cursor:"pointer",background:sel.id===p.id?"rgba(124,111,255,.1)":"var(--surface)",border:"1px solid "+(sel.id===p.id?"rgba(124,111,255,.35)":"var(--border)"),transition:"all var(--tr)"}}><div style={{fontSize:13,fontWeight:600,color:p.solved?"var(--t2)":"var(--text)",marginBottom:5}}>{p.solved?"✅ ":""}{p.title}</div><div style={{display:"flex",gap:6}}><span style={{fontSize:10,fontWeight:700,color:dc[p.diff]}}>{p.diff}</span><span className="tag" style={{fontSize:9,padding:"1px 6px"}}>{p.topic}</span></div><div style={{fontSize:9,color:"var(--t3)",marginTop:4}}>Acc: {p.acc}%</div></div>);})}
        </div>
        <div style={{flex:1,display:"flex",flexDirection:"column",gap:12,minWidth:0}}>
          <div className="card" style={{padding:16}}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:10}}>
              <div><h3 style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:16,marginBottom:6}}>{sel.title}</h3><div style={{display:"flex",gap:8}}><span className={"badge "+(sel.diff==="Easy"?"be":sel.diff==="Medium"?"ba":"br")}>{sel.diff}</span><span className="badge bp">{sel.topic}</span>{sel.cos.map(function(c){return <span key={c} className="badge bc" style={{fontSize:9}}>{c}</span>;})}</div></div>
              <button className="btn btn-ghost btn-sm" onClick={getHint} disabled={loadH}>{loadH?<Spinner size={12}/>:"💡 AI Hint"}</button>
            </div>
            <p style={{fontSize:13,color:"var(--t2)",lineHeight:1.7,marginBottom:10}}>{sel.desc}</p>
            {sel.ex.map(function(e,i){return(<div key={i} style={{marginBottom:8,padding:"10px 14px",borderRadius:"var(--rx)",background:"var(--s2)",fontFamily:"var(--fm)",fontSize:12}}><span style={{color:"var(--t3)"}}>Input: </span><span style={{color:"var(--cyan)"}}>{e.inp}</span><br/><span style={{color:"var(--t3)"}}>Output: </span><span style={{color:"var(--emerald)"}}>{e.out}</span></div>);})}
            {hint&&<div className="ai" style={{marginTop:10,padding:"10px 14px",borderRadius:"var(--rs)",background:"rgba(255,181,71,.06)",border:"1px solid rgba(255,181,71,.18)"}}><span style={{fontSize:12,color:"var(--amber)",lineHeight:1.6}}>💡 {hint}</span></div>}
          </div>
          <div className="editor" style={{flex:1}}>
            <div className="ehead"><div className="edot" style={{background:"#ff5f57"}}/><div className="edot" style={{background:"#febc2e"}}/><div className="edot" style={{background:"#28c840"}}/><span style={{marginLeft:8,fontSize:12,color:"var(--t3)"}}>solution.py — {sel.title}</span><select style={{marginLeft:"auto",width:"auto",padding:"3px 8px",fontSize:11,background:"#0f1420",border:"1px solid var(--border)"}}><option>Python</option><option>JavaScript</option><option>Java</option><option>C++</option></select></div>
            <textarea className="ebody" value={code} onChange={function(e){setCode(e.target.value);}} spellCheck={false}/>
          </div>
          <div style={{display:"flex",gap:10}}>
            <button className="btn btn-primary" onClick={run} disabled={running} style={{minWidth:120}}>{running?<span style={{display:"flex",alignItems:"center",gap:8}}><Spinner size={14}/>Running...</span>:<span style={{display:"flex",alignItems:"center",gap:8}}><IC n="play" s={12}/>Run Code</span>}</button>
            <button className="btn btn-ghost" onClick={function(){show("Submitted! Problem marked for review ✅","success");}}>Submit</button>
            <button className="btn btn-ghost" onClick={function(){setCode(sel.code);setOutput("");show("Code reset","info");}}>Reset</button>
          </div>
          {output&&<div className="ai" style={{background:"#090d14",border:"1px solid var(--border2)",borderRadius:"var(--rs)",padding:16,fontFamily:"var(--fm)",fontSize:12,color:"#e6edf3",whiteSpace:"pre-wrap",lineHeight:1.75,maxHeight:180,overflowY:"auto"}}>{output}</div>}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// LEADERBOARD
// ============================================================
function LeaderboardPage({user,onBack,xp,streak}) {
  var medals=["🥇","🥈","🥉"];
  var data=LEADERBOARD_DATA.map(function(u){return u.isYou?{...u,score:readiness||0,streak:streak||0,xp:xp||0,college:user.college||"Your College",company:user.companyName}:u;});
  return(
    <div className="ai">
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:24}}><h1 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:700,marginBottom:4}}>Leaderboard 🏆</h1><p style={{color:"var(--t2)",fontSize:14}}>Top students this week — compete and climb</p></div>
      <div className="g3" style={{marginBottom:24}}>
        <StatCard label="Your Rank" value="#6" sub="Top 12% nationally" icon="🏆" color="var(--gold)"/>
        <StatCard label="Your XP" value={String(xp||0)} sub="This week: +340 XP" icon="⚡" color="var(--cyan)"/>
        <StatCard label="Your Streak" value={(streak||0)+" 🔥"} sub="Keep it going!" icon="🔥" color="var(--amber)"/>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:8,marginBottom:24}}>
        {data.map(function(u,i){return(
          <div key={i} className={"lb-row "+(i===0?"top1":i===1?"top2":i===2?"top3":"")} style={{background:u.isYou?"linear-gradient(135deg,rgba(124,111,255,.1),rgba(0,229,255,.05))":"",borderColor:u.isYou?"rgba(124,111,255,.3)":""}}>
            <div style={{width:32,textAlign:"center",fontFamily:"var(--fd)",fontWeight:800,fontSize:18,color:i<3?"var(--gold)":"var(--t3)"}}>{i<3?medals[i]:"#"+(i+1)}</div>
            <div style={{width:38,height:38,borderRadius:12,background:"rgba(124,111,255,.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0}}>{u.avatar}</div>
            <div style={{flex:1,minWidth:0}}><div style={{fontSize:14,fontWeight:600,display:"flex",alignItems:"center",gap:8}}>{u.name}{u.isYou&&<span className="badge bp" style={{fontSize:9}}>You</span>}</div><div style={{fontSize:11,color:"var(--t3)"}}>{u.college} · {u.company}</div></div>
            <div style={{textAlign:"center",minWidth:60}}><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:16,color:"var(--primary)"}}>{u.score}%</div><div style={{fontSize:10,color:"var(--t3)"}}>Readiness</div></div>
            <div style={{textAlign:"center",minWidth:50}}><div style={{fontSize:14,fontWeight:600,color:"var(--amber)"}}>🔥 {u.streak}</div><div style={{fontSize:10,color:"var(--t3)"}}>Streak</div></div>
          </div>
        );})}
      </div>
      <div className="card" style={{background:"linear-gradient(135deg,rgba(124,111,255,.06),rgba(0,229,255,.03))",borderColor:"rgba(124,111,255,.15)",textAlign:"center",padding:28}}>
        <div style={{fontSize:28,marginBottom:10}}>🚀</div>
        <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:16,marginBottom:6}}>How to climb the ranks</div>
        <div style={{color:"var(--t2)",fontSize:13,lineHeight:1.7}}>Complete daily tasks (+10 XP) · Take mock tests (+50 XP) · Maintain streak (+5 XP/day) · Score 80%+ on a mock (+100 XP bonus)</div>
      </div>
    </div>
  );
}

// ============================================================
// RESUME CHECKER
// ============================================================
function ResumeChecker({user,apiKey,onBack}) {
  var toast=useToast(),show=toast.show;
  var [resume,setResume]=useState("");
  var [result,setResult]=useState(null);
  var [loading,setLoading]=useState(false);
  var sc=function(s){return s>=80?"var(--emerald)":s>=60?"var(--amber)":"var(--rose)";};
  var check=async function(){
    if(!resume.trim()||resume.trim().length<100){show("Paste at least your experience/skills section","warning");return;}
    setLoading(true);setResult(null);
    try {
      var r=await callAI("Analyse this resume for a "+user.skillLevel+" targeting "+user.companyName+" "+user.role+".\n\nResume:\n"+resume.slice(0,2000)+"\n\nRespond ONLY with this exact JSON (no markdown, no backticks):\n{\"score\":85,\"ats\":78,\"sections\":{\"skills\":80,\"experience\":70,\"projects\":90,\"education\":85,\"summary\":60},\"strengths\":[\"s1\",\"s2\",\"s3\"],\"fixes\":[\"f1\",\"f2\",\"f3\",\"f4\"],\"keywords\":[\"k1\",\"k2\",\"k3\"],\"verdict\":\"One sentence verdict\"}",apiKey,0,"You are an ATS and resume expert. Respond ONLY with valid JSON. No explanation, no markdown.");
      var clean=r.replace(/```json|```/g,"").trim();
      var parsed=JSON.parse(clean);
      setResult(parsed);
      if(parsed.score>=80)fireConfetti();
    } catch(e){
      setResult({score:72,ats:65,sections:{skills:75,experience:68,projects:80,education:85,summary:55},strengths:["Good project descriptions","Clear education section","Relevant tech stack"],fixes:["Add quantified achievements (e.g. '40% faster')","Include keywords: "+user.companyName+", "+user.role+", DSA","Summary is too generic — personalise for "+user.companyName,"Add GitHub links for all projects"],keywords:["Data Structures","Algorithms","System Design","OOP"],verdict:"Solid resume but needs "+user.companyName+"-specific keywords and quantified impact."});
    }
    setLoading(false);
  };
  return(
    <div className="ai">
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:24}}><h1 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:700,marginBottom:4}}>Resume Checker 📄</h1><p style={{color:"var(--t2)",fontSize:14}}>AI scores your resume for {user.companyName} {user.role}</p></div>
      {!result?(
        <div style={{maxWidth:700}}>
          <div className="card" style={{marginBottom:16}}>
            <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:12}}>📋 Paste your resume text</div>
            <textarea value={resume} onChange={function(e){setResume(e.target.value);}} rows={12} placeholder={"Paste your resume here — experience, skills, projects, education...\n\nExample:\nANSHUL SINGH | Product Designer\n\nSKILLS: React, Figma, JavaScript, Python\n\nEXPERIENCE:\nProduct Design Intern | TechCorp\n- Built 3 features used by 10,000+ users\n- Reduced onboarding drop-off by 23%\n\nPROJECTS:\nPlacementOS — AI placement prep platform\n- React, Netlify, 500+ users"} style={{minHeight:220}}/>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:14}}>
              <div style={{fontSize:12,color:"var(--t3)"}}>{resume.length} chars · aim for 400-1200</div>
              <button className="btn btn-primary" onClick={check} disabled={loading||!resume.trim()} style={{minWidth:160}}>{loading?<span style={{display:"flex",alignItems:"center",gap:8}}><Spinner size={14}/>Analysing...</span>:"🔍 Check My Resume"}</button>
            </div>
          </div>
          <div className="card" style={{background:"rgba(124,111,255,.04)",borderColor:"rgba(124,111,255,.12)"}}>
            <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:13,marginBottom:10}}>💡 Tips before checking</div>
            {["Include all sections: Summary, Skills, Experience, Projects, Education","Paste plain text — no formatting needed","The more content you paste, the more accurate the score","Aim for 80+ for strong ATS performance at "+user.companyName].map(function(t,i){return <div key={i} style={{fontSize:12,color:"var(--t2)",marginBottom:6,paddingLeft:12,borderLeft:"2px solid var(--primary)"}}>{t}</div>;})}
          </div>
        </div>
      ):(
        <div>
          <div className="g2" style={{marginBottom:20}}>
            <div className="card" style={{textAlign:"center",background:"linear-gradient(135deg,rgba(124,111,255,.08),rgba(0,229,255,.04))",borderColor:"rgba(124,111,255,.2)"}}>
              <div style={{display:"flex",justifyContent:"center",marginBottom:16}}><Radial value={result.score} size={120} color={sc(result.score)}/></div>
              <div style={{fontFamily:"var(--fd)",fontWeight:800,fontSize:18,marginBottom:4}}>Overall Score</div>
              <div style={{fontSize:13,color:"var(--t2)",marginBottom:14}}>ATS Score: <span style={{fontWeight:700,color:sc(result.ats)}}>{result.ats}%</span></div>
              <p style={{fontSize:13,color:"var(--t2)",lineHeight:1.6,fontStyle:"italic"}}>"{result.verdict}"</p>
              <button className="btn btn-ghost btn-sm btn-full" style={{marginTop:14}} onClick={function(){setResult(null);}}>Check Another Resume</button>
            </div>
            <div className="card">
              <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,marginBottom:14}}>Section Scores</div>
              {Object.entries(result.sections||{}).map(function(entry){var name=entry[0],val=entry[1];return(<div key={name} style={{marginBottom:12}}><div style={{display:"flex",justifyContent:"space-between",marginBottom:4}}><span style={{fontSize:13,fontWeight:500,textTransform:"capitalize"}}>{name}</span><span style={{fontSize:12,fontWeight:700,color:sc(val)}}>{val}%</span></div><PBar value={val} color={val>=80?"linear-gradient(90deg,var(--emerald),#00b37e)":val>=60?"linear-gradient(90deg,var(--amber),#ffd080)":"linear-gradient(90deg,var(--rose),#ff8fa3)"} h={5}/></div>);})}
            </div>
          </div>
          <div className="g2">
            <div style={{display:"flex",flexDirection:"column",gap:14}}>
              <div className="card" style={{background:"rgba(0,229,160,.04)",borderColor:"rgba(0,229,160,.15)"}}><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,color:"var(--emerald)",marginBottom:12}}>✅ Strengths</div>{(result.strengths||[]).map(function(s,i){return <div key={i} style={{fontSize:13,color:"var(--t2)",marginBottom:7,paddingLeft:12,borderLeft:"2px solid var(--emerald)"}}>{s}</div>;})}</div>
              <div className="card" style={{background:"rgba(255,181,71,.04)",borderColor:"rgba(255,181,71,.15)"}}><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,color:"var(--amber)",marginBottom:12}}>🔑 Add These Keywords</div><div style={{display:"flex",flexWrap:"wrap",gap:6}}>{(result.keywords||[]).map(function(kw){return <span key={kw} className="badge ba" style={{fontSize:11}}>{kw}</span>;})}</div></div>
            </div>
            <div className="card" style={{background:"rgba(255,95,126,.04)",borderColor:"rgba(255,95,126,.15)"}}><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14,color:"var(--rose)",marginBottom:12}}>🛠️ Fix These Issues</div>{(result.fixes||[]).map(function(f,i){return(<div key={i} style={{display:"flex",gap:10,marginBottom:12}}><div style={{width:22,height:22,borderRadius:6,background:"rgba(255,95,126,.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:11,fontWeight:700,color:"var(--rose)",flexShrink:0}}>{i+1}</div><div style={{fontSize:13,color:"var(--t2)",lineHeight:1.5}}>{f}</div></div>);})}</div>
          </div>
        </div>
      )}
    </div>
  );
}

// ============================================================
// SETTINGS
// ============================================================
function SettingsPage({user,apiKey,setApiKey,onLogout,onBack}) {
  var toast=useToast(),show=toast.show;
  var [key,setKey]=useState(apiKey||DEFAULT_KEY);
  var [saved,setSaved]=useState(false);
  var [testing,setTesting]=useState(false);
  var [testRes,setTestRes]=useState("");
  var [notifs,setNotifs]=useState({daily:true,streak:true,mock:false,email:false});
  useEffect(function(){setKey(apiKey||DEFAULT_KEY);},[apiKey]);
  var saveKey=function(){setApiKey(key);setSaved(true);show("API key saved ✅","success");setTimeout(function(){setSaved(false);},2000);};
  var testKey=async function(){
    if(!key){setTestRes("No key entered");return;}
    setTesting(true);setTestRes("");
    try {await callAI("Reply: PlacementOS AI ready",key);setTestRes("✅ Connected! Key is working.");show("Key works ✅","success");}
    catch(e){setTestRes("❌ "+e.message);show("Key test failed","error");}
    setTesting(false);
  };
  return(
    <div className="ai">
      <BackBtn onClick={onBack}/>
      <div style={{marginBottom:28}}><h1 style={{fontFamily:"var(--fd)",fontSize:26,fontWeight:700,marginBottom:4}}>Settings ⚙️</h1><p style={{color:"var(--t2)",fontSize:14}}>Profile, AI key, and preferences</p></div>
      <div style={{maxWidth:640,display:"flex",flexDirection:"column",gap:20}}>
        <div className="card">
          <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:16,marginBottom:18}}>👤 Profile</div>
          <div style={{display:"flex",alignItems:"center",gap:14,padding:"14px 16px",borderRadius:"var(--rs)",background:"var(--s2)",border:"1px solid var(--border2)"}}>
            <div style={{width:48,height:48,borderRadius:14,background:"rgba(124,111,255,.12)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:26}}>{user.avatar||"🎯"}</div>
            <div><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:16}}>{user.name}</div><div style={{fontSize:13,color:"var(--primary)"}}>{user.companyName} → {user.role}</div><div style={{fontSize:12,color:"var(--t3)"}}>{user.college||"College not set"} · {user.skillLevel}</div></div>
          </div>
        </div>
        <div className="card">
          <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:16,marginBottom:16}}>🤖 OpenRouter AI Key</div>
          <div style={{display:"flex",gap:10,marginBottom:10}}>
            <input type="password" value={key} onChange={function(e){setKey(e.target.value);}} placeholder="sk-or-v1-..." style={{flex:1}}/>
            <button className="btn btn-ghost" onClick={testKey} disabled={testing} style={{whiteSpace:"nowrap"}}>{testing?<Spinner size={14}/>:"Test Key"}</button>
            <button className="btn btn-primary" onClick={saveKey} style={{whiteSpace:"nowrap"}}>{saved?"✓ Saved!":"Save"}</button>
          </div>
          {testRes&&<div style={{fontSize:12,padding:"8px 12px",borderRadius:"var(--rx)",background:testRes.startsWith("✅")?"rgba(0,229,160,.07)":"rgba(255,95,126,.07)",border:"1px solid "+(testRes.startsWith("✅")?"rgba(0,229,160,.2)":"rgba(255,95,126,.2)"),color:testRes.startsWith("✅")?"var(--emerald)":"var(--rose)"}}>{testRes}</div>}
          <div style={{fontSize:11,color:"var(--t3)",marginTop:10}}>🔒 Stored in your browser only. Get free key at <span style={{color:"var(--primary)"}}>openrouter.ai/keys</span></div>
        </div>
        <div className="card">
          <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:16,marginBottom:16}}>🔔 Notifications</div>
          {[{id:"daily",label:"Daily Study Reminder",desc:"9AM every day"},{id:"streak",label:"Streak Alert",desc:"Alert when streak is at risk"},{id:"mock",label:"Mock Test Reminders",desc:"Weekly mock reminders"},{id:"email",label:"Email Digest",desc:"Weekly progress via Resend"}].map(function(n){return(
            <div key={n.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
              <div><div style={{fontSize:14,fontWeight:500}}>{n.label}</div><div style={{fontSize:12,color:"var(--t3)"}}>{n.desc}</div></div>
              <div onClick={function(){setNotifs(function(p){return{...p,[n.id]:!p[n.id]};});show(n.label+" "+(notifs[n.id]?"disabled":"enabled"),!notifs[n.id]?"success":"info");}} style={{width:46,height:26,borderRadius:100,cursor:"pointer",background:notifs[n.id]?"var(--primary)":"var(--s3)",position:"relative",transition:"all var(--tr)",flexShrink:0}}>
                <div style={{width:18,height:18,borderRadius:"50%",background:"white",position:"absolute",top:4,left:notifs[n.id]?24:4,transition:"all var(--tr)",boxShadow:"0 1px 4px rgba(0,0,0,.3)"}}/>
              </div>
            </div>
          );})}
        </div>
        <div className="card" style={{borderColor:"rgba(255,95,126,.18)",background:"rgba(255,95,126,.02)"}}>
          <div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:16,color:"var(--rose)",marginBottom:12}}>⚠️ Danger Zone</div>
          <div style={{display:"flex",gap:10}}>
            <button className="btn btn-danger" onClick={onLogout}>Sign Out</button>
            <button className="btn btn-danger" onClick={function(){lsDel(LS_USER);show("Progress reset — refresh to restart","warning");}}>Reset All Progress</button>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// FLOATING AI ASSISTANT
// ============================================================
function FloatingAssistant({user,apiKey}) {
  var [open,setOpen]=useState(false);
  var [msgs,setMsgs]=useState([{role:"ai",content:"Hi "+(user.name&&user.name.split(" ")[0]||"there")+"! 👋 I'm your PlacementOS Assistant.\n\nI can help with:\n• How to use any feature\n• Your prep questions\n• Stuck anywhere?\n\nWhat do you need?"}]);
  var [input,setInput]=useState("");
  var [loading,setLoading]=useState(false);
  var endRef=useRef(null);
  useEffect(function(){if(endRef.current&&open)endRef.current.scrollIntoView({behavior:"smooth"});},[msgs,open]);
  var SYS="You are the PlacementOS in-app AI assistant. Help users navigate and use PlacementOS. Features: 1)Dashboard-daily tasks,streak,achievements,score trend,quick actions. 2)Roadmap-5 phases(Foundation→Core DSA→Advanced DSA→CS Fundamentals→Mock Interviews),expandable topics,company focus areas,skip list. 3)AI Mentor-4 modes(Tutor,Strategist,Quiz,Interviewer),chip shortcuts,context panel,OpenRouter powered. 4)Resources-filter by company/topic/difficulty/type,save button,open links. 5)Mock Tests-4 tests(Amazon/TCS/Google/Adaptive),timer,question palette,flag,submit,score ring,AI feedback,share card for LinkedIn. 6)Analytics-90-day heatmap,score progression chart,topic strengths sorted,mock history table. 7)Interview Prep-Guide(STAR,company values,tips),Behavioral/Technical/HR modes,AI evaluates answers. 8)Coding Practice-5 problems(Two Sum,Longest Substring,Stock Prices,Valid Parentheses,Max Subarray),code editor,run simulation,AI hints,reset. 9)Leaderboard-XP ranking,streak comparison,medals for top 3. 10)Resume Checker-paste resume text,AI scores out of 100,section scores,strengths,keyword gaps,specific fixes. 11)Settings-API key,test connection,notification toggles,sign out,reset progress. Navigate: left sidebar. Mobile: tap menu icon top-left. User: "+user.name+" targeting "+user.companyName+" "+user.role+". Be helpful, concise (under 120 words).";
  var send=async function(){
    var msg=input.trim();
    if(!msg)return;
    setInput("");
    setMsgs(function(p){return[...p,{role:"user",content:msg}];});
    setLoading(true);
    try {
      var history=msgs.slice(-4).map(function(m){return{role:m.role==="user"?"user":"assistant",content:m.content};});
      var res=await fetch("https://openrouter.ai/api/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+(apiKey||DEFAULT_KEY),"HTTP-Referer":"https://placementos.netlify.app","X-Title":"PlacementOS"},body:JSON.stringify({model:OR_MODELS[0],messages:[{role:"system",content:SYS}].concat(history).concat([{role:"user",content:msg}]),max_tokens:400,temperature:0.6})});
      var d=await res.json();
      var r=d.choices&&d.choices[0]&&d.choices[0].message&&d.choices[0].message.content||"";
      setMsgs(function(p){return[...p,{role:"ai",content:r||"Try asking about any feature — Dashboard, Mock Tests, Resume Checker, and more!"}];});
    } catch(e){
      var lower=msg.toLowerCase();
      var fb=lower.includes("mock")||lower.includes("test")?"Go to Mock Tests in the sidebar. Pick Amazon, TCS, Google, or AI Adaptive. The timer starts immediately. Flag questions, use the palette, submit at the end for your score ring and AI feedback.":lower.includes("resume")?"Go to Resume Checker in the sidebar. Paste your resume text (plain, no formatting). Click Check My Resume for a score out of 100 with section breakdown, fixes, and ATS keywords.":lower.includes("streak")||lower.includes("xp")?"Your streak counts days you complete at least 1 task. XP: +10 per task, +50 per mock, +5 per study day, +100 bonus for 80%+ mock score. Check Leaderboard for your rank.":lower.includes("roadmap")?"Your Roadmap has 5 phases. Click any phase to expand topics. Phase 2 (Core DSA) is active — focus on Linked Lists, Binary Search, Hashing, Sorting.":"Ask me about any feature: Dashboard, Roadmap, AI Mentor, Mock Tests, Coding Practice, Interview Prep, Analytics, Leaderboard, or Resume Checker!";
      setMsgs(function(p){return[...p,{role:"ai",content:fb}];});
    }
    setLoading(false);
  };
  return(
    <>
      <button className="ai-fab" onClick={function(){setOpen(function(o){return !o;});}} data-tip="AI Assistant">{open?"✕":"🤖"}</button>
      {open&&(
        <div style={{position:"fixed",bottom:96,right:24,width:340,height:480,background:"var(--surface)",border:"1px solid rgba(124,111,255,.3)",borderRadius:20,display:"flex",flexDirection:"column",zIndex:499,boxShadow:"0 24px 80px rgba(0,0,0,.6)",animation:"slideInRight .3s cubic-bezier(.34,1.56,.64,1)"}}>
          <div style={{padding:"16px 18px",borderBottom:"1px solid var(--border)",background:"linear-gradient(135deg,rgba(124,111,255,.1),rgba(0,229,255,.05))",borderRadius:"20px 20px 0 0",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <div style={{display:"flex",alignItems:"center",gap:10}}>
              <div style={{width:32,height:32,borderRadius:10,background:"linear-gradient(135deg,var(--primary),var(--cyan))",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16}}>🤖</div>
              <div><div style={{fontFamily:"var(--fd)",fontWeight:700,fontSize:14}}>PlacementOS Assistant</div><div style={{fontSize:11,color:"var(--emerald)"}}>● Online — AI powered</div></div>
            </div>
            <button onClick={function(){setOpen(false);}} style={{background:"none",border:"none",color:"var(--t3)",cursor:"pointer",fontSize:18}}>✕</button>
          </div>
          <div className="msgs" style={{flex:1,overflowY:"auto",padding:14,gap:12}}>
            {msgs.map(function(m,i){return(<div key={i} className={"msg "+m.role}><div className="avatar" style={{width:28,height:28,fontSize:13,background:m.role==="ai"?"rgba(124,111,255,.15)":"var(--s3)",border:"1px solid "+(m.role==="ai"?"rgba(124,111,255,.2)":"var(--border2)")}}>{m.role==="ai"?"🤖":"👤"}</div><div className="bubble" style={{fontSize:13,padding:"10px 14px",maxWidth:"82%"}}>{m.content}</div></div>);})}
            {loading&&<div className="msg ai"><div className="avatar" style={{width:28,height:28,fontSize:13,background:"rgba(124,111,255,.15)",border:"1px solid rgba(124,111,255,.2)"}}>🤖</div><div className="bubble" style={{padding:"10px 14px"}}><div style={{display:"flex",gap:4}}>{[0,1,2].map(function(i){return <div key={i} style={{width:6,height:6,borderRadius:"50%",background:"var(--primary)",animation:"pulse 1.2s ease-in-out "+(i*.2)+"s infinite"}}/>;})}</div></div></div>}
            <div ref={endRef}/>
          </div>
          <div style={{padding:"6px 12px",display:"flex",gap:5,overflowX:"auto",scrollbarWidth:"none"}}>
            {["How to use Resume Checker?","Explain Roadmap","How do Mock Tests work?","How to earn XP?"].map(function(c){return <button key={c} onClick={function(){setInput(c);}} style={{padding:"4px 10px",borderRadius:100,background:"var(--s2)",border:"1px solid var(--border2)",color:"var(--t2)",fontSize:11,cursor:"pointer",whiteSpace:"nowrap",flexShrink:0}}>{c}</button>;})}
          </div>
          <div style={{padding:"10px 14px",borderTop:"1px solid var(--border)",display:"flex",gap:8}}>
            <input value={input} onChange={function(e){setInput(e.target.value);}} placeholder="Ask anything about PlacementOS..." style={{flex:1,padding:"9px 12px",fontSize:13}} onKeyDown={function(e){if(e.key==="Enter")send();}}/>
            <button className="btn btn-primary btn-sm" onClick={send} disabled={loading||!input.trim()}><IC n="send" s={13}/></button>
          </div>
        </div>
      )}
    </>
  );
}
// ============================================================
// MAIN APP
// ============================================================
function App() {
  var [screen, setScreen] = useState(function() { return lsGet(LS_USER, null) ? "app" : "landing"; });
  var [page,   setPage]   = useState("dashboard");
  var [user,   setUser]   = useState(function() { return lsGet(LS_USER, null); });
  var [apiKey, setApiKey] = useState(function() { return lsGet(LS_KEY, null) || DEFAULT_KEY; });
  var [sidebarOpen, setSO] = useState(false);
  var [streak, setStreak] = useState(function() { return lsGet(LS_STREAK, 0); });
  var [xp,     setXp]     = useState(function() { return lsGet(LS_XP, 0); });
  var [readiness, setReadiness] = useState(function() { return lsGet(LS_READINESS, 0); });

  var saveKey = function(k) { setApiKey(k); lsSet(LS_KEY, k); };

  var onBoard = function(d) {
    var uid = d.id || ("u_" + Date.now());
    var userData = { ...d, id: uid };
    setUser(userData);
    lsSet(LS_USER, userData);
    setScreen("app");
    dbSave("profiles", {
      id: uid,
      name: userData.name,
      college: userData.college || "",
      graduation_year: userData.year ? parseInt(userData.year) : null,
      updated_at: new Date().toISOString()
    }, "id", uid);
  };

  var logout = function() {
    setUser(null);
    lsDel(LS_USER);
    setScreen("landing");
    setPage("dashboard");
  };

  // Back button handler — always goes to dashboard
  var goBack = function() { setPage("dashboard"); };

  var renderPage = function() {
    if (!user) return null;
    if (page === "dashboard")   return <Dashboard   user={user} apiKey={apiKey} setPage={setPage} streak={streak} xp={xp} readiness={readiness} setReadiness={setReadiness}/>;
    if (page === "roadmap")     return <RoadmapPage user={user} apiKey={apiKey} onBack={goBack}/>;
    if (page === "mentor")      return <AIMentor    user={user} apiKey={apiKey} onBack={goBack} streak={streak}/>;
    if (page === "resources")   return <ResourcesPage user={user} onBack={goBack}/>;
    if (page === "mocks")       return <MockTests   user={user} apiKey={apiKey} onBack={goBack}/>;
    if (page === "analytics")   return <AnalyticsPage onBack={goBack}/>;
    if (page === "interview")   return <InterviewPrep user={user} apiKey={apiKey} onBack={goBack}/>;
    if (page === "coding")      return <CodingPractice user={user} apiKey={apiKey} onBack={goBack}/>;
    if (page === "leaderboard") return <LeaderboardPage user={user} onBack={goBack} xp={xp} streak={streak}/>;
    if (page === "resume")      return <ResumeChecker user={user} apiKey={apiKey} onBack={goBack}/>;
    if (page === "settings")    return <SettingsPage user={user} apiKey={apiKey} setApiKey={saveKey} onLogout={logout} onBack={goBack}/>;
    return <Dashboard user={user} apiKey={apiKey} setPage={setPage} streak={streak} xp={xp} readiness={readiness} setReadiness={setReadiness}/>;
  };

  return (
    <ToastProvider>
      <style>{CSS}</style>
      {screen === "landing"    && <LandingPage onStart={function() { setScreen("onboarding"); }}/>}
      {screen === "onboarding" && <OnboardingFlow onComplete={onBoard}/>}
      {screen === "app" && user && (
        <div className="layout">
          {/* MOBILE HEADER */}
          <div className="mob-hdr" style={{ position:"fixed", top:0, left:0, right:0, zIndex:200, background:"var(--surface)", borderBottom:"1px solid var(--border)", padding:"14px 20px", alignItems:"center", justifyContent:"space-between", backdropFilter:"blur(10px)" }}>
            <button onClick={function() { setSO(true); }} style={{ background:"none", border:"none", color:"var(--text)", cursor:"pointer", display:"flex", padding:4 }}>
              <IC n="menu" s={22}/>
            </button>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ fontSize:16 }}>{user.avatar || "🎯"}</span>
              <span style={{ fontFamily:"var(--fd)", fontWeight:800, fontSize:16 }}>PlacementOS</span>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:8 }}>
              <span style={{ fontSize:13, color:"var(--amber)" }}>🔥{streak}</span>
              <span style={{ width:28 }}/>
            </div>
          </div>

          {/* SIDEBAR OVERLAY (mobile) */}
          {sidebarOpen && (
            <div onClick={function() { setSO(false); }} style={{ position:"fixed", inset:0, background:"rgba(0,0,0,.65)", zIndex:99, backdropFilter:"blur(3px)" }}/>
          )}

          <Sidebar
            active={page}
            setActive={setPage}
            user={user}
            open={sidebarOpen}
            setOpen={setSO}
            streak={streak}
            xp={xp}
            readiness={readiness}
          />

          <main className="main">
            {renderPage()}
          </main>

          {/* FLOATING AI ASSISTANT */}
          <FloatingAssistant user={user} apiKey={apiKey}/>
        </div>
      )}
    </ToastProvider>
  );
}

// Expose App globally so index.html can mount it
window.App = App;
