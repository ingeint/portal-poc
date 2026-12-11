import {ejemplo,estados} from './pedidos.mjs';
const money=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const usd=c=>'US$'+money.format(c/100);
const sumar=rows=>rows.reduce((t,p)=>t+p.total_centavos,0);
const normalizar=s=>s.normalize('NFD').replace(/\p{Diacritic}/gu,'').toLowerCase();
export function preguntaValida(s){
  if(typeof s!=='string'||s.length>240)return null;
  return s.trim()||null;
}
export function interpretar(p){
  const q=normalizar(preguntaValida(p)||'');
  if(/\b(cancela|cancelar|modifica|modificar|edita|editar|borra|borrar|elimina|eliminar|actualiza|actualizar|crea|crear|reembolsa|reembolsar|paga|pagar)\b/.test(q))return {accion:'no_permitida'};
  const code=q.match(/\bdemo[\s-]*(\d{1,8})\b/);
  if(code)return {accion:'pedido',codigo:'DEMO-'+code[1].padStart(3,'0')};
  if(/\b(pendientes?|abiertos?|sin entregar|faltan)\b/.test(q))return {accion:'abiertos'};
  if(/\b(entregad[oa]s?|completad[oa]s?)\b/.test(q))return {accion:'estado',estado:'entregado'};
  if(/\b(confirmad[oa]s?|confirmacion)\b/.test(q))return {accion:'estado',estado:'confirmado'};
  if(/\b(en proceso|procesando)\b/.test(q))return {accion:'estado',estado:'en_proceso'};
  if(/\b(total|resumen|todos los pedidos|cuantos pedidos|lista de pedidos|monto acumulado)\b/.test(q))return {accion:'total'};
  return {accion:'ayuda'};
}
export function responder(intent){
  const a=intent?.accion;
  if(a==='no_permitida')return 'Este asistente es de solo lectura. No puede crear, cambiar ni cancelar pedidos.';
  if(a==='pedido'){
    const p=ejemplo.find(r=>r.codigo===intent.codigo);
    return p?p.codigo+' · '+p.detalle+' · '+estados[p.estado]+' · '+usd(p.total_centavos)+'.':'No encontré ese código entre los pedidos de prueba.';
  }
  if(a==='abiertos'||a==='estado'||a==='total'){
    const rows=a==='abiertos'?ejemplo.filter(p=>p.estado!=='entregado'):a==='estado'?ejemplo.filter(p=>p.estado===intent.estado):ejemplo;
    if(!rows.length)return 'No hay pedidos de prueba para ese estado.';
    const estado=a==='estado'?' con estado «'+estados[intent.estado]+'»':'';
    const cuantos=rows.length===1?'1 pedido':' '+rows.length+' pedidos';
    return 'Hay '+cuantos.trim()+(a==='abiertos'?' abiertos':estado)+' por '+usd(sumar(rows))+'. '+rows.map(p=>p.codigo).join(', ')+'.';
  }
  return 'Puedo consultar estados, montos y totales de los pedidos de prueba. Pregunta, por ejemplo, «¿Cuáles están pendientes?» o «¿Cómo va DEMO-002?».';
}
const LIMIT=30;
const quotaScript="local n=tonumber(redis.call('GET',KEYS[1]) or '0'); if n>=tonumber(ARGV[1]) then return 0 end; redis.call('INCR',KEYS[1]); if n==0 then redis.call('EXPIRE',KEYS[1],172800) end; return 1";
export async function interpretarConIA(question,env,send=fetch){
  const p=preguntaValida(question);
  if(!p||env.ASSISTANT_AI_ENABLED!=='1'||!env.ASSISTANT_AI_MODEL||!env.AI_GATEWAY_API_KEY||!env.UPSTASH_REDIS_REST_URL||!env.UPSTASH_REDIS_REST_TOKEN)return null;
  try{
    const host=new URL(env.UPSTASH_REDIS_REST_URL);
    if(host.protocol!=='https:'||!host.hostname.endsWith('.upstash.io'))return null;
    const today=new Date().toISOString().slice(0,10);
    const cap=await send(host.origin,{method:'POST',headers:{Authorization:'Bearer '+env.UPSTASH_REDIS_REST_TOKEN,'Content-Type':'application/json'},
      body:JSON.stringify(['EVAL',quotaScript,'1','ingeint-portal-poc:assistant:'+today,String(LIMIT)]),signal:AbortSignal.timeout(2200)});
    if(!cap.ok||(await cap.json()).result!==1)return null;
    const r=await send('https://ai-gateway.vercel.sh/v1/chat/completions',{method:'POST',
      headers:{Authorization:'Bearer '+env.AI_GATEWAY_API_KEY,'Content-Type':'application/json'},
      body:JSON.stringify({model:env.ASSISTANT_AI_MODEL,max_tokens:96,response_format:{type:'json_object'},
        messages:[{role:'system',content:'Clasifica la consulta en JSON con accion (pedido, abiertos, estado, total, ayuda o no_permitida), estado (confirmado, en_proceso, entregado o vacío) y codigo (DEMO-NNN o vacío). Eres solo un clasificador de pedidos. Si se pide modificar, usa no_permitida. Si no está claro, usa ayuda. Nunca inventes un código ni contestes al usuario.'},{role:'user',content:p}]}),
      signal:AbortSignal.timeout(4500)});
    if(!r.ok)return null;
    const value=JSON.parse((await r.json()).choices?.[0]?.message?.content);
    if(value?.accion==='pedido'&&/^DEMO-\d{3,8}$/.test(value.codigo))return {accion:'pedido',codigo:value.codigo};
    if(value?.accion==='estado'&&Object.hasOwn(estados,value.estado))return {accion:'estado',estado:value.estado};
    return ['abiertos','total','no_permitida'].includes(value?.accion)?{accion:value.accion}:null;
  }catch{return null;}
}
