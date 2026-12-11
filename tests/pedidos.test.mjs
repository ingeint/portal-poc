import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resumen, filtrar, ejemplo} from '../lib/pedidos.mjs';

test('el resumen toma los montos en centavos sin modificar entradas', () => {
  assert.deepEqual(resumen(ejemplo), {total:3, activos:2, centavos:126500});
  assert.equal(ejemplo.length, 3);
});
test('filtro combinado por estado y código, sin distinguir mayúsculas', () => {
  assert.deepEqual(filtrar(ejemplo,'  demo-002 ', 'en_proceso').map(p=>p.codigo),['DEMO-002']);
  assert.deepEqual(filtrar(ejemplo,'DEMO-002','entregado'),[]);
});
