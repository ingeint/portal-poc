-- Primero crea estos dos usuarios de prueba CON confirmación desde el panel de Auth.
-- Si cambias los correos en el panel, cámbialos también en este archivo.
do $$
declare a uuid; b uuid;
begin
  select id into strict a from auth.users where email='demo-a@example.test';
  select id into strict b from auth.users where email='demo-b@example.test';
  insert into public.pedidos(propietario,codigo,detalle,estado,total_centavos) values
    (a,'DEMO-A01','Kit de inventario','confirmado',46000),
    (a,'DEMO-A02','Etiquetas de almacén','en_proceso',32500),
    (b,'DEMO-B01','Lectores de códigos','entregado',48000)
  on conflict(propietario,codigo) do nothing;
end $$;
