/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const existing = app.findRecordsByFilter("productos", "1=1", "", 1, 0);
  if (existing.length > 0) return;

  const addDays = (base, days) => {
    const result = new Date(base);
    result.setDate(result.getDate() + days);
    return result.toISOString().replace("T", " ").replace("Z", "Z");
  };
  const now = new Date().toISOString().replace("T", " ").replace("Z", "Z");

  const save = (collectionName, data) => {
    const record = new Record(app.findCollectionByNameOrId(collectionName), data);
    app.save(record);
    return record;
  };

  // Productos
  const productoData = [
    { nombre: "Tomate", precio_kilo: 1.5, vida_util_dias: 3 },
    { nombre: "Lechuga", precio_kilo: 0.8, vida_util_dias: 5 },
    { nombre: "Manzana", precio_kilo: 2.0, vida_util_dias: 10 },
    { nombre: "Papa", precio_kilo: 0.5, vida_util_dias: 30 },
  ];
  const productos = productoData.map((p) => save("productos", p));

  // Productores (el último no tiene lotes)
  const productorData = [
    { codigo: "PROD-0001", nombre: "Juan Perez", telefono: "12345678" },
    { codigo: "PROD-0002", nombre: "Maria Lopez", telefono: "87654321" },
    { codigo: "PROD-0003", nombre: "Carlos Ruiz", telefono: "11223344" },
    { codigo: "PROD-0004", nombre: "Ana Garcia", telefono: "44332211" },
    { codigo: "PROD-0005", nombre: "Luis Sosa", telefono: "55667788" },
    { codigo: "PROD-0006", nombre: "Productor sin lotes", telefono: "99009900" },
  ];
  const productores = productorData.map((p) => save("productores", p));

  // Puntos de venta
  const puntos = [
    { nombre: "Mercado Central", direccion: "Av. Principal 123" },
    { nombre: "Super Selectos", direccion: "Calle 50" },
    { nombre: "Tienda Local", direccion: "Barrio El Centro" },
  ].map((p) => save("puntos_venta", p));

  // Lotes: cubre los 6 estados y las 3 calidades
  const loteData = [
    { codigo: "LOTE-0001", productor: 0, producto: 0, estado: "anunciado", cantidad_estimada: 100, fecha_prevista: addDays(now, 2) },
    { codigo: "LOTE-0002", productor: 1, producto: 1, estado: "recibido", cantidad_estimada: 50, fecha_prevista: addDays(now, 1), peso_bruto: 55, peso_recipiente: 5, fecha_recepcion: addDays(now, -1) },
    { codigo: "LOTE-0003", productor: 2, producto: 2, estado: "en_control", cantidad_estimada: 200, fecha_prevista: addDays(now, 1), peso_bruto: 210, peso_recipiente: 10, fecha_recepcion: addDays(now, -2) },
    { codigo: "LOTE-0004", productor: 3, producto: 3, estado: "aceptado", cantidad_estimada: 80, fecha_prevista: addDays(now, -1), peso_bruto: 85, peso_recipiente: 5, calidad: "A", precio_kilo: 0.5, fecha_recepcion: addDays(now, -1) },
    { codigo: "LOTE-0005", productor: 4, producto: 0, estado: "rechazado", cantidad_estimada: 120, fecha_prevista: addDays(now, -1), peso_bruto: 130, peso_recipiente: 10, motivo_rechazo: "Fruta golpeada", fecha_recepcion: addDays(now, -1) },
    { codigo: "LOTE-0006", productor: 0, producto: 1, estado: "cancelado", cantidad_estimada: 30, fecha_prevista: addDays(now, 3) },
    { codigo: "LOTE-0007", productor: 1, producto: 2, estado: "aceptado", cantidad_estimada: 150, fecha_prevista: addDays(now, -6), peso_bruto: 160, peso_recipiente: 10, calidad: "B", precio_kilo: 2.0, fecha_recepcion: addDays(now, -6) },
    { codigo: "LOTE-0008", productor: 2, producto: 3, estado: "aceptado", cantidad_estimada: 300, fecha_prevista: addDays(now, -2), peso_bruto: 310, peso_recipiente: 10, calidad: "C", precio_kilo: 0.5, fecha_recepcion: addDays(now, -2) },
    { codigo: "LOTE-0009", productor: 3, producto: 0, estado: "aceptado", cantidad_estimada: 60, fecha_prevista: addDays(now, -20), peso_bruto: 65, peso_recipiente: 5, calidad: "A", precio_kilo: 1.5, fecha_recepcion: addDays(now, -20) },
    { codigo: "LOTE-0010", productor: 0, producto: 2, estado: "aceptado", cantidad_estimada: 100, fecha_prevista: addDays(now, -3), peso_bruto: 110, peso_recipiente: 10, calidad: "A", precio_kilo: 2.0, fecha_recepcion: addDays(now, -3) },
    { codigo: "LOTE-0011", productor: 1, producto: 2, estado: "aceptado", cantidad_estimada: 70, fecha_prevista: addDays(now, -5), peso_bruto: 75, peso_recipiente: 5, calidad: "A", precio_kilo: 2.0, fecha_recepcion: addDays(now, -5) },
    { codigo: "LOTE-0012", productor: 2, producto: 1, estado: "aceptado", cantidad_estimada: 90, fecha_prevista: addDays(now, -1), peso_bruto: 95, peso_recipiente: 5, calidad: "B", precio_kilo: 0.8, fecha_recepcion: addDays(now, -1) },
  ];
  const lotes = loteData.map((l) => save("lotes", {
    codigo: l.codigo,
    productor: [productores[l.productor].id],
    producto: [productos[l.producto].id],
    estado: l.estado,
    cantidad_estimada: l.cantidad_estimada,
    fecha_prevista: l.fecha_prevista,
    peso_bruto: l.peso_bruto,
    peso_recipiente: l.peso_recipiente,
    fecha_recepcion: l.fecha_recepcion,
    calidad: l.calidad,
    precio_kilo: l.precio_kilo,
    motivo_rechazo: l.motivo_rechazo,
  }));

  // Despachos: primero el lote que vence antes (LOTE-0011), luego LOTE-0010
  [
    { lote: 10, punto: 0, cantidad: 50 },
    { lote: 10, punto: 1, cantidad: 20 },
    { lote: 9, punto: 2, cantidad: 30, dias: -1 },
  ].forEach((d) => save("despachos", {
    lote: [lotes[d.lote].id],
    punto_venta: [puntos[d.punto].id],
    cantidad: d.cantidad,
    fecha: addDays(now, d.dias || 0),
  }));

  // Pagos: productor 4 (LOTE-0004 + LOTE-0009) queda en 0; productor 2 queda con saldo
  save("pagos", { productor: [productores[3].id], monto: 130, fecha: addDays(now, -1), nota: "Pago total" });
  save("pagos", { productor: [productores[1].id], monto: 100, fecha: addDays(now, -1), nota: "A cuenta" });

  // Eventos coherentes con el estado final de cada lote
  const chain = {
    anunciado: ["anunciado"],
    recibido: ["anunciado", "recibido"],
    en_control: ["anunciado", "recibido", "en_control"],
    aceptado: ["anunciado", "recibido", "en_control", "aceptado"],
    rechazado: ["anunciado", "recibido", "en_control", "rechazado"],
    cancelado: ["anunciado", "cancelado"],
  };
  lotes.forEach((lote, i) => {
    const estados = chain[loteData[i].estado];
    for (let j = 0; j < estados.length; j++) {
      save("eventos", {
        lote: [lote.id],
        estado_anterior: j === 0 ? "" : estados[j - 1],
        estado_nuevo: estados[j],
        fecha: addDays(now, -(estados.length - j)),
      });
    }
  });

}, (app) => {
  for (const name of ["eventos", "pagos", "despachos", "lotes", "puntos_venta", "productos", "productores"]) {
    const records = app.findRecordsByFilter(name, "1=1", "", 10000, 0);
    for (const record of records) app.delete(record);
  }
})
