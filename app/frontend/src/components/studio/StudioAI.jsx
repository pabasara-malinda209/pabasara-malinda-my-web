import React,{useState} from "react";
export default function StudioAI({code,setCode,setPreview}) {
 const [prompt,P]=useState(""),[repo,R]=useState(""),[path,F]=useState("index.html"),[file,S]=useState(null),[busy,B]=useState(false),[msg,M]=useState("");
 const endpoint="/.netlify/functions/studio";
 async function call(action,data){const res=await fetch(endpoint+"?action="+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(data)});const d=await res.json();if(!res.ok)throw Error(d.error||"Request failed");return d;}
 async function run(fn){B(true);M("");try{await fn();}catch(e){M(e.message);}finally{B(false);}}
 const btn={padding:"9px 14px",border:"1px solid #526077",borderRadius:8,background:"#17243a",color:"white",cursor:"pointer"};
 const field={width:"100%",padding:10,margin:"6px 0",background:"#0b1220",color:"white",border:"1px solid #475569",borderRadius:8};
 return <div id="studio-ai">
 <h3>AI Coding Assistant & GitHub</h3>
 <p>Connect your GitHub account to use AI and edit a repository file. AI requests use the site owner's API credits.</p>
 <a style={btn} href={endpoint+"?action=login"}>Connect GitHub</a>
 <div style={{marginTop:16}}>
 <textarea style={{...field,minHeight:80}} placeholder="Describe what you want to build..." value={prompt} onChange={e=>P(e.target.value)}/>
 <button disabled={busy||!prompt.trim()} style={btn} onClick={()=>run(async()=>{const d=await call("ai",{prompt,code});if(!window.confirm("Replace the editor with the AI result?"))return;setCode(d.code);setPreview(d.code);M("AI code added to editor. Review before saving.");})}>Generate code</button>
 </div>
 <div style={{marginTop:16}}>
 <input style={field} placeholder="owner/repository" value={repo} onChange={e=>{R(e.target.value);S(null);}}/>
 <input style={field} placeholder="File path (e.g. index.html)" value={path} onChange={e=>{F(e.target.value);S(null);}}/>
 <button disabled={busy} style={btn} onClick={()=>run(async()=>{const d=await call("read",{repo,path});setCode(d.code);setPreview(d.code);S({repo,path,sha:d.sha});M("File loaded.");})}>Load file</button>{" "}
 <button disabled={busy||!file} style={btn} onClick={()=>run(async()=>{if(!window.confirm("Commit this code to "+file.repo+"/"+file.path+"?"))return;const d=await call("save",{...file,code});S({...file,sha:d.sha});M("Saved to GitHub.");})}>Commit file</button>{" "}
 <button disabled={busy} style={btn} onClick={()=>run(async()=>{await call("logout",{});S(null);M("Signed out.");})}>Sign out</button>
 </div>
 {msg&&<p role="status">{msg}</p>}
 </div>;
}
