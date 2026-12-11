'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import {createClient} from '@supabase/supabase-js';
import {ejemplo, estados, filtrar, resumen} from '../lib/pedidos.mjs';

const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const amount=n=>money.format(n/100);
export default function Portal({soloDemo = false}){
  const db=useMemo(()=>!soloDemo&&url&&key?createClient(url,key):null,[soloDemo]);
  const [session,setSession]=useState(null),[ready,setReady]=useState(false);
  const [result,setResult]=useState(null),[q,setQ]=useState(''),[status,setStatus]=useState('');
  const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),[loadError,setLoadError]=useState(false);
  useEffect(()=>{
    if(!db)return;
    const {data:{subscription}}=db.auth.onAuthStateChange((_,value)=>{setSession(value);setReady(true);});
    return ()=>subscription.unsubscribe();
  },[db]);
  const uid=session?.user.id;
  useEffect(()=>{
    let active=true;
    if(db&&uid){
      setResult(null);setLoadError(false);setBusy(true);
      db.from('pedidos').select('id,codigo,detalle,estado,total_centavos').order('id',{ascending:false})
        .then(({data,error})=>{if(!active)return;setResult({uid,rows:error?[]:data??[]});setLoadError(Boolean(error));setBusy(false);});
    }
    return ()=>{active=false;};
  },[db,uid]);
  async function login(e){
    e.preventDefault();setMessage('');setBusy(true);
    const form=new FormData(e.currentTarget);
    try{const {error}=await db.auth.signInWithPassword({email:form.get('email'),password:form.get('password')});
      if(error)setMessage('No pudimos iniciar sesión. Revisa las credenciales de prueba.');}
    catch{setMessage('No se pudo conectar con el servicio de acceso.');}
    finally{setBusy(false);}
  }
  async function logout(){
    const {error}=await db.auth.signOut();
    if(error){setMessage('No se pudo cerrar la sesión.');return;}
    setResult(null);setQ('');setStatus('');setMessage('');
  }
  const data=db?(uid&&result?.uid===uid?result.rows:[]):ejemplo, list=filtrar(data,q,status), stats=resumen(data);
  return <main>
    <header><span className="brand"><span className="brand-mark" aria-hidden="true">i</span> INGEINT <small>LAB</small></span><span className="pill">{db?'Supabase':'Demo'}</span></header>
    <section className="intro"><div className="eyebrow">OPERACIONES / PEDIDOS</div><h1>Portal de pedidos</h1><p>El estado, el monto y el detalle de tus pedidos en un solo lugar.</p></section>
    {db&&!ready?<p role="status">Cargando sesión…</p>:db&&!session ?
      <form className="card login" onSubmit={login}><h2>Iniciar sesión</h2><label>Correo <input name="email" type="email" autoComplete="email" required /></label><label>Contraseña <input name="password" type="password" autoComplete="current-password" required /></label><button disabled={busy}>Entrar</button><p><Link href="/demo">Ver demo sin cuenta</Link></p>{message&&<p role="alert">{message}</p>}</form>:
      <>
        {!db&&<p className="notice">Datos ficticios. Este modo no usa una base de datos ni está conectado a Odoo. {soloDemo&&<Link href="/">Volver al portal</Link>}</p>}
        {db&&<div className="session"><span>{session.user.email}</span><button onClick={logout}>Cerrar sesión</button></div>}
        {message&&<p role="alert">{message}</p>}
        <div className="stats">{[['Pedidos',stats.total],['Abiertos',stats.activos],['Total USD',amount(stats.centavos)]].map(([label,value])=><div className="card" key={label}><span>{label}</span><strong>{busy?'…':value}</strong></div>)}</div>
        <section className="card orders"><div className="section-title"><h2>Registro de pedidos</h2><span>{list.length} {list.length===1?'resultado':'resultados'}</span></div>
          <div className="filters"><label>Buscar <input placeholder="Código o descripción" value={q} onChange={e=>setQ(e.target.value)} /></label><label>Estado <select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Todos</option>{Object.entries(estados).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
          {busy?<p role="status">Cargando pedidos…</p>:loadError?<p role="alert">No se pudieron consultar los pedidos.</p>:list.length?<div className="table-scroll"><table><thead><tr><th>Pedido</th><th>Descripción</th><th>Estado</th><th>Monto USD</th></tr></thead><tbody>{list.map(p=><tr key={p.id}><td className="order-code">{p.codigo}</td><td>{p.detalle}</td><td><span className={'state '+p.estado}>{estados[p.estado]}</span></td><td>{amount(p.total_centavos)}</td></tr>)}</tbody></table></div>:<p>No hay pedidos que coincidan.</p>}
        </section>
      </>}
    <footer>Entorno de prueba · No utilizar datos de clientes reales</footer>
  </main>;
}
