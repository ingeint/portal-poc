import {interpretarConIA,preguntaValida,responder} from '../../../lib/asistente.mjs';
export async function POST(request){
  const cfg=process.env;
  if(cfg.ASSISTANT_AI_ENABLED!=='1')return Response.json({error:'IA no habilitada'},{status:503});
  const length=Number(request.headers.get('content-length'));
  if(!Number.isInteger(length)||length<1||length>1500)return Response.json({error:'Solicitud inválida'},{status:400});
  try{
    const reader=request.body?.getReader();
    if(!reader)return Response.json({error:'Solicitud inválida'},{status:400});
    const decoder=new TextDecoder();let raw='',size=0;
    while(true){
      const part=await reader.read();
      if(part.done)break;
      size+=part.value.length;
      if(size>1500){await reader.cancel();return Response.json({error:'Solicitud inválida'},{status:400});}
      raw+=decoder.decode(part.value,{stream:true});
    }
    const q=preguntaValida(JSON.parse(raw+decoder.decode())?.pregunta);
    if(!q)return Response.json({error:'Pregunta inválida'},{status:400});
    const intent=await interpretarConIA(q,cfg);
    return Response.json({respuesta:intent?responder(intent):null},{headers:{'Cache-Control':'no-store'}});
  }catch{return Response.json({error:'Solicitud inválida'},{status:400});}
}
