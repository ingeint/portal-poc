export const estados = { confirmado:'Confirmado', en_proceso:'En proceso', entregado:'Entregado' };
export const ejemplo = [
  {id:1,codigo:'DEMO-001',detalle:'Kit de inventario',estado:'confirmado',total_centavos:46000},
  {id:2,codigo:'DEMO-002',detalle:'Etiquetas de almacén',estado:'en_proceso',total_centavos:32500},
  {id:3,codigo:'DEMO-003',detalle:'Lectores de códigos',estado:'entregado',total_centavos:48000},
];
export function resumen(pedidos) {
  return {total:pedidos.length,activos:pedidos.filter(p=>p.estado!=='entregado').length,
    centavos:pedidos.reduce((s,p)=>s+p.total_centavos,0)};
}
export function filtrar(pedidos, termino, estado) {
  const q=termino.trim().toLowerCase();
  return pedidos.filter(p=>(!estado||p.estado===estado) &&
    (p.codigo.toLowerCase().includes(q)||p.detalle.toLowerCase().includes(q)));
}
