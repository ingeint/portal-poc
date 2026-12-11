'use client';
import {useEffect,useMemo,useState} from 'react';
import Link from 'next/link';
import Asistente from './asistente';
import {createClient} from '@supabase/supabase-js';
import {ejemplo, estados, filtrar, resumen} from '../lib/pedidos.mjs';

const url=process.env.NEXT_PUBLIC_SUPABASE_URL;
const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
const amount=n=>money.format(n/100);
const paths={
  box:'M4 7l8-4 8 4v10l-8 4-8-4V7zm0 0 8 4 8-4m-8 4v10',
  clock:'M12 8v4l3 2m6-2a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  wallet:'M3 7h17a1 1 0 0 1 1 1v10H4a1 1 0 0 1-1-1V7Zm0 0 15-3v3m3 5h-5m0 0v2h5',
  search:'M16 16l4 4m-2-9a7 7 0 1 1-14 0 7 7 0 0 1 14 0Z',
  arrow:'M5 12h14m-5-5 5 5-5 5',
};
function Icon({name}){return <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;}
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
  const segments=Object.entries(estados).map(([key,label],i)=>{
    const group=data.filter(p=>p.estado===key);
    return {key,label,count:group.length,centavos:group.reduce((sum,p)=>sum+p.total_centavos,0),color:['#38d9f5','#ffc66f','#a28bff'][i]};
  });
  let angle=0;
  const stops=segments.filter(v=>v.count>0).map(v=>{
    const start=angle; angle+=v.count/stats.total*360;
    return v.color+' '+start+'deg '+angle+'deg';
  });
  const maxValue=Math.max(1,...segments.map(v=>v.centavos));
  return <div className="shell">
    <aside className="sidebar">
      <Link className="brand" href="/"><span className="brand-mark" aria-hidden="true">i</span><span><b>INGEINT</b><small>Portal de clientes</small></span></Link>
      <nav aria-label="Portal"><p>OPERACIONES</p><a className="nav-active" href="#pedidos"><Icon name="box"/> Pedidos</a></nav>
      <div className="rail-footer"><span className="status-dot"/><div>Entorno de prueba<small>INGEINT Lab</small></div></div>
    </aside>
    <main id="pedidos">
      <header className="topbar"><span>Operaciones <span className="crumb">/</span> <b>Pedidos</b></span><span className="pill">{db?'Supabase':'Modo demo'}</span></header>
      <div className="workspace">
      <section className="intro"><h1>Pedidos</h1><p>Consulta el estado y el monto de cada pedido.</p></section>
    {db&&!ready?<p role="status">Cargando sesión…</p>:db&&!session ?
      <form className="card login" onSubmit={login}><h2>Iniciar sesión</h2><label>Correo <input name="email" type="email" autoComplete="email" required /></label><label>Contraseña <input name="password" type="password" autoComplete="current-password" required /></label><button disabled={busy}>Entrar</button><p><Link href="/demo">Ver demo sin cuenta</Link></p>{message&&<p role="alert">{message}</p>}</form>:
      <>
        {!db&&<p className="notice">Datos de ejemplo. No se muestran pedidos de clientes reales. {soloDemo&&<Link href="/">Ir al inicio de sesión <Icon name="arrow"/></Link>}</p>}
        {db&&<div className="session"><span>{session.user.email}</span><button onClick={logout}>Cerrar sesión</button></div>}
        {message&&<p role="alert">{message}</p>}
        <div className="stats">{[['Pedidos',stats.total,'box'],['Abiertos',stats.activos,'clock'],['Total en USD',amount(stats.centavos),'wallet']].map(([label,value,icon])=><div className="card metric" key={label}><div><span>{label}</span><strong>{busy?'…':value}</strong></div><i><Icon name={icon}/></i></div>)}</div>
        {soloDemo&&<Asistente />}
        <div className="analytics">
          <section className="card chart-panel">
            <h2>Pedidos por estado</h2>
            <p>Distribución de los pedidos disponibles</p>
            <div className="donut-layout">
              <div className="donut" aria-hidden="true" style={{background:stops.length?'conic-gradient('+stops.join(',')+')':'#263755'}}><div><strong>{stats.total}</strong><span>pedidos</span></div></div>
              <ul className="legend">{segments.map(v=><li key={v.key}><i style={{background:v.color}}/><span>{v.label}</span><b>{v.count}</b></li>)}</ul>
            </div>
          </section>
          <section className="card chart-panel">
            <h2>Monto por estado</h2>
            <p>Valor de los pedidos en dólares</p>
            <ul className="bar-chart">{segments.map(v=><li key={v.key}><div><span>{v.label}</span><b>{amount(v.centavos)}</b></div><div className="bar-track" aria-hidden="true"><i style={{width:(100*v.centavos/maxValue)+'%',background:v.color}}/></div></li>)}</ul>
          </section>
        </div>
        <section className="card orders"><div className="section-title"><h2>Registro de pedidos</h2><span>{list.length} {list.length===1?'resultado':'resultados'}</span></div>
          <div className="filters"><label>Buscar <span className="search-field"><Icon name="search"/><input type="search" placeholder="Código o descripción" value={q} onChange={e=>setQ(e.target.value)} /></span></label><label>Estado <select value={status} onChange={e=>setStatus(e.target.value)}><option value="">Todos</option>{Object.entries(estados).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
          {busy?<p role="status">Cargando pedidos…</p>:loadError?<p role="alert">No se pudieron consultar los pedidos.</p>:list.length?<div className="table-scroll"><table><thead><tr><th>Pedido</th><th>Descripción</th><th>Estado</th><th>Monto USD</th></tr></thead><tbody>{list.map(p=><tr key={p.id}><td className="order-code"><span className="order-icon"><Icon name="box"/></span>{p.codigo}</td><td className="description">{p.detalle}</td><td className="order-state"><span className={'state '+p.estado}>{estados[p.estado]}</span></td><td className="order-total">{amount(p.total_centavos)}</td></tr>)}</tbody></table></div>:<p>No hay pedidos que coincidan.</p>}
        </section>
      </>}
    <footer>Entorno de prueba · No utilizar datos de clientes reales</footer>
    </div></main></div>;
}
