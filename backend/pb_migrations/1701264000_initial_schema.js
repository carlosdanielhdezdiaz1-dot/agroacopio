migrate((db) => {
  const dao = new Dao(db);

  // 1. PRODUCTORES
  const productores = new Collection({
    name: "productores",
    type: "base",
    schema: [
      { name: "codigo", type: "text", unique: true, options: { min: 1 } },
      { name: "nombre", type: "text", required: true },
      { name: "telefono", type: "text", unique: true, options: { pattern: "^\\d{8}$" } },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: null,
    deleteRule: null,
  });
  dao.saveCollection(productores);

  // 2. PRODUCTOS
  const productos = new Collection({
    name: "productos",
    type: "base",
    schema: [
      { name: "nombre", type: "text", required: true },
      { name: "precio_kilo", type: "number", required: true, options: { min: 0.01 } },
      { name: "vida_util_dias", type: "number", required: true, options: { min: 1 } },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: null,
    deleteRule: null,
  });
  dao.saveCollection(productos);

  // 3. PUNTOS DE VENTA
  const puntosVenta = new Collection({
    name: "puntos_venta",
    type: "base",
    schema: [
      { name: "nombre", type: "text", required: true },
      { name: "direccion", type: "text" },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: null,
    deleteRule: null,
  });
  dao.saveCollection(puntosVenta);

  // 4. LOTES
  const lotes = new Collection({
    name: "lotes",
    type: "base",
    schema: [
      { name: "codigo", type: "text", unique: true },
      { name: "productor", type: "relation", required: true, options: { collectionId: productores.id, maxSelect: 1 } },
      { name: "producto", type: "relation", required: true, options: { collectionId: productos.id, maxSelect: 1 } },
      { name: "estado", type: "select", required: true, options: { values: ["anunciado", "recibido", "en_control", "aceptado", "rechazado", "cancelado"] } },
      { name: "cantidad_estimada", type: "number", required: true, options: { min: 0.01 } },
      { name: "fecha_prevista", type: "date", required: true },
      { name: "peso_bruto", type: "number" },
      { name: "peso_recipiente", type: "number" },
      { name: "calidad", type: "select", options: { values: ["A", "B", "C"] } },
      { name: "precio_kilo", type: "number" },
      { name: "motivo_rechazo", type: "text" },
      { name: "fotos", type: "file", options: { maxSelect: 3 } },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: "",
    deleteRule: "",
  });
  dao.saveCollection(lotes);

  // 5. DESPACHOS
  const despachos = new Collection({
    name: "despachos",
    type: "base",
    schema: [
      { name: "lote", type: "relation", required: true, options: { collectionId: lotes.id, maxSelect: 1 } },
      { name: "punto_venta", type: "relation", required: true, options: { collectionId: puntosVenta.id, maxSelect: 1 } },
      { name: "cantidad", type: "number", required: true, options: { min: 0.01 } },
      { name: "fecha", type: "date" },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: null,
    deleteRule: null,
  });
  dao.saveCollection(despachos);

  // 6. PAGOS
  const pagos = new Collection({
    name: "pagos",
    type: "base",
    schema: [
      { name: "productor", type: "relation", required: true, options: { collectionId: productores.id, maxSelect: 1 } },
      { name: "monto", type: "number", required: true, options: { min: 0.01 } },
      { name: "fecha", type: "date" },
      { name: "nota", type: "text" },
    ],
    listRule: "",
    viewRule: "",
    createRule: "",
    updateRule: null,
    deleteRule: null,
  });
  dao.saveCollection(pagos);

  // 7. EVENTOS
  const eventos = new Collection({
    name: "eventos",
    type: "base",
    schema: [
      { name: "lote", type: "relation", required: true, options: { collectionId: lotes.id, maxSelect: 1 } },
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
  dao.saveCollection(eventos);

}, (db) => {
  const dao = new Dao(db);
  const collections = ["eventos", "pagos", "despachos", "lotes", "puntos_venta", "productos", "productores"];
  for (const name of collections) {
    const collection = dao.findCollectionByNameOrId(name);
    if (collection) dao.deleteCollection(collection);
  }
})
