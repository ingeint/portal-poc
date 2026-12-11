'use client';
import {useRef,useState} from 'react';
import {interpretar,preguntaValida,responder} from '../lib/asistente.mjs';
const sugerencias=['¿Cuáles están pendientes?','¿Cómo va DEMO-002?','¿Cuál es el total?'];
const IA=process.env.NEXT_PUBLIC_ASSISTANT_AI_ENABLED==='1';
export default function Asistente(){
  const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[q,setQ]=useState(''),[turns,setTurns]=useState([]);
  const locked=useRef(false);
  async function preguntar(s){
    const p=preguntaValida(s);
    if(!p||locked.current)return;
    locked.current=true;setQ('');setBusy(true);
    const intent=interpretar(p);let a=responder(intent),fuente='Consulta local';
    if(IA&&intent.accion==='ayuda'){
      try{
        const r=await fetch('/api/demo-asistente',{method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({pregunta:p}),signal:AbortSignal.timeout(7500)});
        if(r.ok){const {respuesta}=await r.json();if(respuesta){a=respuesta;fuente='Interpretación con IA';}}
      }catch{/* Sin IA, la consulta local sigue disponible. */}
    }
    setTurns(old=>[...old.slice(-3),{p,a,fuente}]);locked.current=false;setBusy(false);
  }
  return <section className="card assistant" aria-label="Asistente de pedidos">
    <div className="assistant-heading"><div className="assistant-glyph" aria-hidden="true">✦</div><div><h2>Asistente de pedidos</h2><p>Consulta estados y montos. Solo datos de prueba.</p></div>
      <button type="button" aria-expanded={open} aria-controls="assistant-chat" onClick={()=>setOpen(!open)}>{open?'Cerrar chat':'Preguntar sobre pedidos'}</button>
    </div>
    {open&&<div id="assistant-chat">
      <div className="assistant-suggestions" aria-label="Preguntas sugeridas">{sugerencias.map(s=><button type="button" key={s} disabled={busy} onClick={()=>preguntar(s)}>{s}</button>)}</div>
      <div role="log" aria-live="polite" className="assistant-log">{turns.map(({p,a,fuente},i)=><div key={i} className="assistant-turn"><p className="assistant-q">{p}</p><p className="assistant-a">{a}<small>{fuente} · Datos ficticios</small></p></div>)}{busy&&<p>Consultando…</p>}</div>
      <form onSubmit={e=>{e.preventDefault();preguntar(q);}}><label htmlFor="pregunta">Tu pregunta</label><div><input id="pregunta" autoComplete="off" placeholder="Ej. ¿Cuáles están pendientes?" maxLength={240} value={q} onChange={e=>setQ(e.target.value)}/><button disabled={busy||!q.trim()}>Enviar</button></div></form>
      <small className="assistant-note">{IA?'Las consultas no reconocidas pueden pasar por IA. No ingreses datos reales.':'Modo local · Respuestas de la demo, sin consumo de IA.'}</small>
    </div>}
  </section>;
}
