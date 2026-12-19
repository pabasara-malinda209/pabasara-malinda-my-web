import { useEffect, useState } from "react";

export const ProjectDemo = ({ project, onClose }) => {
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const [students, setStudents] = useState(() => {
    try { return JSON.parse(localStorage.getItem("demo-students") || "[]"); } catch { return []; }
  });
  const [score, setScore] = useState(0);
  const [running, setRunning] = useState(false);
  const [busy, setBusy] = useState(false);
  const [count, setCount] = useState(0);
  const [lane, setLane] = useState(1);
  useEffect(() => {
    const close = e => { if(e.key === "Escape") onClose(); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);
  useEffect(() => {
    if(!running) return;
    const timer = setInterval(() => setCount(c => c + 1), 1000);
    return () => clearInterval(timer);
  }, [running]);
  useEffect(() => {
    if(!running || project.id !== "symphony") return;
    const move = e => { if(e.key === "ArrowLeft") setLane(l => Math.max(0,l-1)); if(e.key === "ArrowRight") setLane(l => Math.min(2,l+1)); };
    window.addEventListener("keydown", move);
    return () => window.removeEventListener("keydown", move);
  }, [running, project.id]);
  const send = async e => {
    e.preventDefault(); if(!input.trim() || busy) return;
    const next = [...messages, {role:"user",content:input.trim()}];
    setMessages(next); setInput(""); setBusy(true);
    try {
      const r = await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({messages:next.slice(-10)})});
      const d = await r.json(); if(!r.ok || !d.reply) throw Error();
      setMessages([...next,{role:"assistant",content:d.reply}]);
    } catch { setMessages([...next,{role:"assistant",content:"AI service unavailable. Please try again later."}]); }
    setBusy(false);
  };
  const save = list => { setStudents(list); try { localStorage.setItem("demo-students",JSON.stringify(list)); } catch {} };
  const add = e => { e.preventDefault(); if(input.trim()) { save([...students,{name:input.trim(),present:false}]); setInput(""); } };
  const panel = "rounded-xl border border-white/15 bg-white/5 p-4";
  const btn = "rounded-lg bg-cyan-400 px-4 py-2 font-semibold text-black";
  const field = "min-w-0 flex-1 rounded-lg border border-white/20 bg-black/30 p-2 text-white";
  return <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
    <div role="dialog" aria-modal="true" aria-label={project.title} onClick={e=>e.stopPropagation()} className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-white/20 bg-[#101722] p-5 text-white">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-2xl font-bold">{project.title}</h2><button onClick={onClose} className="rounded-full border border-white/20 px-3 py-1" aria-label="Close">✕</button></div>
      <p className="mb-4 text-sm text-zinc-400">Interactive demo · {project.kind}</p>
      {project.id === "aether" && <><div className={panel+" max-h-64 overflow-y-auto"}>{messages.length ? messages.map((m,i)=><p key={i} className="mb-2"><b>{m.role}: </b>{m.content}</p>) : "Ask the assistant a question."}</div><form onSubmit={send} className="mt-3 flex gap-2"><input className={field} value={input} onChange={e=>setInput(e.target.value)} placeholder="Type a message" /><button disabled={busy} className={btn}>{busy?"...":"Send"}</button></form></>}
      {project.id === "velocity" && <><p className="mb-3 text-zinc-400">Local dashboard sandbox. Metrics are simulated.</p><div className="grid grid-cols-2 gap-3"><div className={panel}>Events <strong className="block text-3xl">{count}</strong></div><div className={panel}>Status <strong className="block text-xl">{running?"Monitoring":"Paused"}</strong></div></div><div className="my-4 flex h-24 items-end gap-1">{Array.from({length:16},(_,i)=><div key={i} className="flex-1 rounded-t bg-cyan-400" style={{height:(15+((i*17+count*7)%80))+"%"}} />)}</div><button className={btn} onClick={()=>setRunning(!running)}>{running?"Pause":"Start monitoring"}</button> <button onClick={()=>{setRunning(false);setCount(0);}} className="px-3 py-2">Reset</button></>}
      {project.id === "zenith" && <><p className="mb-3">Students: {students.length} · Present: {students.filter(s=>s.present).length}</p><form onSubmit={add} className="mb-4 flex gap-2"><input className={field} value={input} onChange={e=>setInput(e.target.value)} placeholder="Student name" /><button className={btn}>Add</button></form>{students.map((s,i)=><div key={i} className={panel+" mb-2 flex items-center gap-2"}><span className="flex-1">{s.name}</span><button onClick={()=>save(students.map((v,j)=>i===j?{...v,present:!v.present}:v))}>{s.present?"Present":"Absent"}</button><button onClick={()=>save(students.filter((_,j)=>i!==j))}>Remove</button></div>)}<p className="text-xs text-zinc-400">Saved only in this browser.</p></>}
      {project.id === "symphony" && <><p className="mb-3">Neon lane runner. Move left or right to avoid the obstacle.</p><div className="relative h-48 overflow-hidden rounded-xl bg-gradient-to-b from-purple-950 to-black"><div className="absolute inset-0 grid grid-cols-3">{[0,1,2].map(i=><div key={i} className="border-r border-cyan-400/30" />)}</div><div className="absolute top-4 w-1/3 text-center text-2xl" style={{left:((count*7)%3)*100/3+"%"}}>{running?"🚧":""}</div><div className="absolute bottom-3 w-1/3 text-center text-3xl" style={{left:lane*100/3+"%"}}>🏎️</div></div><p className="my-2">Time: {count}s</p><div className="flex gap-2"><button className={btn} onClick={()=>setRunning(!running)}>{running?"Pause":"Start"}</button><button className={btn} onClick={()=>setLane(l=>Math.max(0,l-1))}>←</button><button className={btn} onClick={()=>setLane(l=>Math.min(2,l+1))}>→</button><button onClick={()=>{setRunning(false);setCount(0);setLane(1);}}>Reset</button></div></>}
    </div></div>;
};
