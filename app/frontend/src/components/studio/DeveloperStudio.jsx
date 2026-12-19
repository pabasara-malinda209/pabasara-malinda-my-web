import React, { useState } from "react";
import StudioAI from "./StudioAI";

const initial = "<!doctype html>\n<html>\n<body>\n  <h1>Hello World</h1>\n</body>\n</html>";
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64 = bytes => btoa(Array.from(bytes, b => String.fromCharCode(b)).join(""));
const unb64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function keyFor(password, salt) {
  const base = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({name:"PBKDF2", salt, iterations:250000, hash:"SHA-256"}, base, {name:"AES-GCM",length:256}, false, ["encrypt","decrypt"]);
}
export default function DeveloperStudio() {
  const [open,setOpen] = useState(false);
  const [tab,setTab] = useState("Editor");
  const [code,setCode] = useState(initial);
  const [preview,setPreview] = useState(initial);
  const [password,setPassword] = useState("");
  const [cipher,setCipher] = useState("");
  const [message,setMessage] = useState("");
  const [repo,setRepo] = useState("");
  async function encrypt() {
    try {
      if (!password || !code) throw Error("Enter code and a password.");
      const salt=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
      const key=await keyFor(password,salt);
      const data=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,enc.encode(code));
      setCipher(JSON.stringify({v:1,salt:b64(salt),iv:b64(iv),data:b64(new Uint8Array(data))}));
      setMessage("Encrypted locally. Save the password separately.");
    } catch(e) { setMessage(e.message); }
  }
  async function decrypt() {
    try {
      if (!password || !cipher) throw Error("Enter encrypted text and password.");
      const obj=JSON.parse(cipher);
      if(obj.v!==1) throw Error("Unsupported format.");
      const salt=unb64(obj.salt), iv=unb64(obj.iv);
      if(salt.length!==16 || iv.length!==12) throw Error("Invalid format.");
      const key=await keyFor(password,salt);
      const data=await crypto.subtle.decrypt({name:"AES-GCM",iv},key,unb64(obj.data));
      setCode(dec.decode(data)); setMessage("Decrypted into editor."); setTab("Editor");
    } catch { setMessage("Cannot decrypt. Check the password and encrypted text."); }
  }
  const btn={border:"1px solid #526077",borderRadius:10,padding:"9px 15px",background:"#17243a",color:"#fff",cursor:"pointer"};
  const field={width:"100%",background:"#0b1220",color:"#e5e7eb",border:"1px solid #475569",borderRadius:8,padding:12};
  return <section id="developer-studio" style={{padding:"24px 16px",maxWidth:1100,margin:"auto"}}>
    <button style={btn} onClick={()=>setOpen(!open)} aria-expanded={open}>{open?"Close Developer Studio":"Developer Studio"}</button>
    {open && <div style={{marginTop:16,padding:20,border:"1px solid #334155",borderRadius:16,background:"#101827",color:"#f8fafc"}}>
      <h2 style={{fontSize:26,fontWeight:700}}>Developer Studio</h2>
      <p style={{color:"#cbd5e1",margin:"8px 0 16px"}}>Local editor and encryption, plus optional AI and GitHub tools.</p>
      <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>{["Editor","Encryption","GitHub","AI Assistant"].map(t=><button key={t} style={{...btn,background:tab===t?"#075985":"#17243a"}} onClick={()=>{setTab(t);setMessage("");}}>{t}</button>)}</div>
      {tab==="Editor" && <><textarea aria-label="HTML CSS JavaScript editor" style={{...field,minHeight:220,fontFamily:"monospace"}} value={code} onChange={e=>setCode(e.target.value)}/>
      <button style={btn} onClick={()=>setPreview(code)}>Run preview</button>
      <iframe title="Sandboxed code preview" sandbox="allow-scripts" srcDoc={preview} style={{display:"block",width:"100%",height:260,background:"white",marginTop:12,borderRadius:8}}/></>}
      {tab==="Encryption" && <><p>Encrypt the editor code using AES-GCM. Keep your password safe; it cannot be recovered.</p>
      <input type="password" autoComplete="new-password" placeholder="Password" style={{...field,margin:"12px 0"}} value={password} onChange={e=>setPassword(e.target.value)}/>
      <div style={{display:"flex",gap:8}}><button style={btn} onClick={encrypt}>Encrypt editor code</button><button style={btn} onClick={decrypt}>Decrypt to editor</button></div>
      <textarea aria-label="Encrypted data" placeholder="Encrypted data" style={{...field,minHeight:130,marginTop:12}} value={cipher} onChange={e=>setCipher(e.target.value)}/></>}
      {tab==="GitHub" && <><p>Open a public repository. Account authorization and AI coding are not configured in this version.</p>
      <input style={{...field,margin:"12px 0"}} placeholder="owner/repository" value={repo} onChange={e=>setRepo(e.target.value)}/>
      <button style={btn} onClick={()=>{if(/^[\w.-]+\/[\w.-]+$/.test(repo)) window.open("https://github.com/"+repo,"_blank","noopener,noreferrer"); else setMessage("Enter owner/repository.");}}>Open repository</button></>}
      {tab==="AI Assistant" && <StudioAI code={code} setCode={setCode} setPreview={setPreview}/>}\n      {message && <p role="status" style={{marginTop:12}}>{message}</p>}
    </div>}
  </section>;
}
