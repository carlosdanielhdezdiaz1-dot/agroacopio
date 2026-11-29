/// <reference path="../pb_data/types.d.ts" />
migrate((app) => {
  const productores = new Collection({
    name: "productores",
    type: "base",
    fields: [
      { name: "codigo", type: "text", required: true, min: 1 },
      { name: "nombre", type: "text", required: true },
      { name: "telefono", type: "text", required: true, pattern: "^\\d{8}$" },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_productores_codigo ON productores (codigo)",
      "CREATE UNIQUE INDEX idx_productores_telefono ON productores (telefono)",
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: "",
    deleteRule: "",
  });
  app.save(productores);

  const productos = new Collection({
    name: "productos",
    type: "base",
    fields: [
      { name: "nombre", type: "text", required: true },
      { name: "precio_kilo", type: "number", required: true, min: 0.01 },
      { name: "vida_util_dias", type: "number", required: true, min: 1 },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: "",
    deleteRule: "",
  });
  app.save(productos);

  const puntosVenta = new Collection({
    name: "puntos_venta",
    type: "base",
    fields: [
      { name: "nombre", type: "text", required: true },
      { name: "direccion", type: "text" },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: "",
    deleteRule: "",
  });
  app.save(puntosVenta);

  const lotes = new Collection({
    name: "lotes",
    type: "base",
    fields: [
      { name: "codigo", type: "text", required: true },
      { name: "productor", type: "relation", required: true, collectionId: productores.id, maxSelect: 1, cascadeDelete: false },
      { name: "producto", type: "relation", required: true, collectionId: productos.id, maxSelect: 1, cascadeDelete: false },
      { name: "estado", type: "select", required: true, values: ["anunciado", "recibido", "en_control", "aceptado", "rechazado", "cancelado"] },
      { name: "cantidad_estimada", type: "number", required: true, min: 0.01 },
      { name: "fecha_prevista", type: "date", required: true },
      { name: "peso_bruto", type: "number" },
      { name: "peso_recipiente", type: "number" },
      { name: "fecha_recepcion", type: "date" },
      { name: "calidad", type: "select", values: ["A", "B", "C"] },
      { name: "precio_kilo", type: "number" },
      { name: "motivo_rechazo", type: "text" },
      { name: "fotos", type: "file", maxSelect: 3 },
    ],
    indexes: [
      "CREATE UNIQUE INDEX idx_lotes_codigo ON lotes (codigo)",
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: "",
    deleteRule: "",
  });
  app.save(lotes);

  const despachos = new Collection({
    name: "despachos",
    type: "base",
    fields: [
      { name: "lote", type: "relation", required: true, collectionId: lotes.id, maxSelect: 1, cascadeDelete: false },
      { name: "punto_venta", type: "relation", required: true, collectionId: puntosVenta.id, maxSelect: 1, cascadeDelete: false },
      { name: "cantidad", type: "number", required: true, min: 0.01 },
      { name: "fecha", type: "date" },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: null,
    deleteRule: null,
  });
  app.save(despachos);

  const pagos = new Collection({
    name: "pagos",
    type: "base",
    fields: [
      { name: "productor", type: "relation", required: true, collectionId: productores.id, maxSelect: 1, cascadeDelete: false },
      { name: "monto", type: "number", required: true, min: 0.01 },
      { name: "fecha", type: "date" },
      { name: "nota", type: "text" },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: null,
    deleteRule: null,
  });
  app.save(pagos);

  const eventos = new Collection({
    name: "eventos",
    type: "base",
    fields: [
      { name: "lote", type: "relation", required: true, collectionId: lotes.id, maxSelect: 1, cascadeDelete: false },
      { name: "estado_anterior", type: "text" },
      { name: "estado_nuevo", type: "text" },
      { name: "fecha", type: "date" },
    ],
    listRule: "",
    viewRule: "",
    createRule: null,
    updateRule: null,
    deleteRule: null,
  });
  app.save(eventos);

}, (app) => {
  for (const name of ["eventos", "pagos", "despachos", "lotes", "puntos_venta", "productos", "productores"]) {
    const collection = app.findCollectionByNameOrId(name);
    if (collection) app.delete(collection);
  }
})
