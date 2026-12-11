# Portal de pedidos · INGEINT Lab

Prueba de concepto de Next.js para Vercel, con pedidos ficticios, filtros y totales. No conecta con Odoo ni con Miami.

## Modo demo (sin cuentas ni base de datos)

Con Node.js 24, ejecuta `npm ci`, `npm test` y `npm run dev`. Abre http://localhost:3000. Para Vercel: importa este repo privado, selecciona Next.js y deja vacías las variables. Vercel Hobby es solo para uso personal no comercial; usa un equipo comercial de INGEINT ya autorizado para un despliegue corporativo.

## Modo Supabase (proyecto separado)

1. Abre un proyecto de prueba de Supabase. Ejecuta `supabase/001_pedidos.sql` en SQL Editor. Deshabilita el registro público: aquí no hay un flujo de alta de usuarios.
2. En Authentication → Users, crea y confirma `demo-a@example.test` y `demo-b@example.test` con contraseñas de prueba distintas. Ejecuta `supabase/002_datos_ficticios.sql`. Si usas otros correos ficticios, actualiza el SQL antes de correrlo. No almacenes contraseñas en GitHub.
3. Configura `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` en el entorno de prueba de Vercel (o copia `.env.example` a `.env.local` en local y completa la URL y clave **publishable**). **Nunca** uses la clave privada o service_role en el navegador. Vuelve a desplegar tras cambiar variables.
4. Verifica: A ve DEMO-A01 y DEMO-A02; B solo DEMO-B01; sin sesión no hay acceso. La política de lectura se hace cumplir en Postgres, no en la pantalla. La aplicación no permite escribir pedidos. Hasta completar estas pruebas con las cuentas de QA, no usar datos reales.

El modo sin variables muestra una maqueta. El modo con ambas variables muestra el inicio de sesión de Supabase y no usa la maqueta como respaldo cuando la conexión falla.
