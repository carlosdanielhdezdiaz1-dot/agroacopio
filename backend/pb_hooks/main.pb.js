// Nota: PocketBase compila cada handler en un script independiente,
// por lo que los helpers se declaran dentro de cada handler.

// a) Códigos autogenerados + h) validaciones de creación de lotes
onRecordCreateRequest((e) => {
    const sequentialCode = (app, collectionName, prefix) => {
        const rows = arrayOf(new DynamicModel({ count: 0 }));
        app.db().select("count(*) as count").from(collectionName).all(rows);
        return prefix + "-" + String(rows[0].count + 1).padStart(4, "0");
    };
    const toDate = (v) => v ? new Date(String(v).replace(" ", "T")) : null;
    const today = () => {
        const n = new Date();
        return new Date(n.getFullYear(), n.getMonth(), n.getDate());
    };

    if (e.collection.name === "productores") {
        if (e.record.get("codigo")) {
            throw new BadRequestError("El código se genera automáticamente.");
        }
        e.record.set("codigo", sequentialCode(e.app, "productores", "PROD"));
    }

    if (e.collection.name === "lotes") {
        if (e.record.get("codigo")) {
            throw new BadRequestError("El código se genera automáticamente.");
        }
        e.record.set("codigo", sequentialCode(e.app, "lotes", "LOTE"));

        const cantidad = e.record.get("cantidad_estimada");
        if (!cantidad || cantidad <= 0) {
            throw new BadRequestError("La cantidad estimada debe ser mayor a 0.");
        }

        const fechaPrevista = toDate(e.record.get("fecha_prevista"));
        if (!fechaPrevista || fechaPrevista < today()) {
            throw new BadRequestError("La fecha prevista no puede ser anterior a hoy.");
        }

        e.record.set("estado", "anunciado");
    }

    e.next();
}, "productores", "lotes");

// b) Máquina de estados + c) valores congelados
onRecordUpdateRequest((e) => {
    const relationId = (v) => Array.isArray(v) ? (v[0] || "") : (v || "");
    const dateMs = (v) => {
        if (!v) return 0;
        return new Date(String(v).replace(" ", "T")).getTime();
    };
    const iso = (d) => d.toISOString().replace("T", " ").replace("Z", "Z");

    if (e.collection.name === "lotes") {
        const original = e.app.findRecordById("lotes", e.record.id);
        const oldEstado = original.get("estado");
        const newEstado = e.record.get("estado");

        const transitions = {
            anunciado: ["recibido", "cancelado"],
            recibido: ["en_control"],
            en_control: ["aceptado", "rechazado"],
            aceptado: [],
            rechazado: [],
            cancelado: [],
        };

        if (oldEstado !== newEstado) {
            if (!transitions[oldEstado] || !transitions[oldEstado].includes(newEstado)) {
                throw new BadRequestError(`Transición no permitida: ${oldEstado} -> ${newEstado}`);
            }

            if (newEstado === "recibido") {
                const bruto = e.record.get("peso_bruto") || original.get("peso_bruto");
                const recipiente = e.record.get("peso_recipiente") || original.get("peso_recipiente");
                if (!bruto || !recipiente) {
                    throw new BadRequestError("Debe indicar peso bruto y peso recipiente al recibir el lote.");
                }
                if (recipiente >= bruto) {
                    throw new BadRequestError("El peso del recipiente debe ser menor al peso bruto.");
                }
                if (bruto - recipiente <= 0) {
                    throw new BadRequestError("El peso neto debe ser mayor a 0.");
                }
                e.record.set("fecha_recepcion", iso(new Date()));
            }

            if (newEstado === "aceptado") {
                const calidad = e.record.get("calidad") || original.get("calidad");
                if (!calidad || !["A", "B", "C"].includes(calidad)) {
                    throw new BadRequestError("Debe indicar la calidad (A/B/C) para aceptar el lote.");
                }
                const producto = e.app.findRecordById("productos", relationId(e.record.get("producto")));
                e.record.set("precio_kilo", producto.get("precio_kilo"));
            }

            if (newEstado === "rechazado") {
                const motivo = e.record.get("motivo_rechazo") || original.get("motivo_rechazo");
                if (!motivo || String(motivo).trim() === "") {
                    throw new BadRequestError("Debe indicar el motivo de rechazo.");
                }
            }
        }

        if (["recibido", "en_control", "aceptado", "rechazado"].includes(oldEstado)) {
            if (e.record.get("peso_bruto") !== original.get("peso_bruto") ||
                e.record.get("peso_recipiente") !== original.get("peso_recipiente") ||
                dateMs(e.record.get("fecha_recepcion")) !== dateMs(original.get("fecha_recepcion"))) {
                throw new BadRequestError("Los pesos y la fecha de recepción quedan congelados después de recibir el lote.");
            }
        }

        if (oldEstado === "aceptado") {
            if (e.record.get("calidad") !== original.get("calidad") ||
                e.record.get("precio_kilo") !== original.get("precio_kilo")) {
                throw new BadRequestError("La calidad y el precio quedan congelados después de aceptar el lote.");
            }
        }
    }

    e.next();
}, "lotes");

// d) Historial automático
onRecordUpdateRequest((e) => {
    const iso = (d) => d.toISOString().replace("T", " ").replace("Z", "Z");
    let estadoAnterior = null;
    if (e.collection.name === "lotes") {
        estadoAnterior = e.app.findRecordById("lotes", e.record.id).get("estado");
    }

    e.next();

    if (e.collection.name === "lotes" && estadoAnterior !== e.record.get("estado")) {
        const eventoCollection = $app.findCollectionByNameOrId("eventos");
        const evento = new Record(eventoCollection, {
            lote: [e.record.id],
            estado_anterior: estadoAnterior,
            estado_nuevo: e.record.get("estado"),
            fecha: iso(new Date()),
        });
        $app.save(evento);
    }
}, "lotes");

// e) Stock, vencimiento y FIFO en despachos
onRecordCreateRequest((e) => {
    const relationId = (v) => Array.isArray(v) ? (v[0] || "") : (v || "");
    const toDate = (v) => v ? new Date(String(v).replace(" ", "T")) : null;
    const iso = (d) => d.toISOString().replace("T", " ").replace("Z", "Z");
    const addDays = (d, n) => {
        const r = new Date(d);
        r.setDate(r.getDate() + n);
        return r;
    };
    const totalDespachado = (app, id) => {
        const rows = arrayOf(new DynamicModel({ total: 0 }));
        app.db().select("coalesce(sum(cantidad), 0) as total")
            .from("despachos")
            .where($dbx.exp("lote = {:lote}", { lote: id }))
            .all(rows);
        return rows[0].total || 0;
    };
    const neto = (l) => (l.get("peso_bruto") || 0) - (l.get("peso_recipiente") || 0);
    const vencimiento = (app, l) => {
        const producto = app.findRecordById("productos", relationId(l.get("producto")));
        const recepcion = toDate(l.get("fecha_recepcion")) || toDate(l.get("created"));
        return addDays(recepcion, producto.get("vida_util_dias"));
    };
    const stock = (app, l) => neto(l) - totalDespachado(app, l.id);

    if (e.collection.name === "despachos") {
        const loteId = relationId(e.record.get("lote"));
        const lote = e.app.findRecordById("lotes", loteId);

        if (lote.get("estado") !== "aceptado") {
            throw new BadRequestError("Solo se pueden despachar lotes aceptados.");
        }

        const vencimientoLote = vencimiento(e.app, lote);
        if (new Date() > vencimientoLote) {
            throw new BadRequestError("El lote está vencido.");
        }

        const existencia = stock(e.app, lote);
        if (e.record.get("cantidad") > existencia) {
            throw new BadRequestError(`Cantidad insuficiente. Existencia del lote: ${existencia} kg.`);
        }

        const productoId = relationId(lote.get("producto"));
        const otros = e.app.findRecordsByFilter(
            "lotes",
            `producto = "${productoId}" && estado = "aceptado" && id != "${lote.id}"`,
            "",
            500,
            0
        );
        for (const otro of otros) {
            if (stock(e.app, otro) > 0 && vencimiento(e.app, otro) < vencimientoLote) {
                throw new BadRequestError("Debe despachar primero el lote que vence antes.");
            }
        }

        e.record.set("fecha", iso(new Date()));
    }

    e.next();
}, "despachos");

// f) Pagos: no se puede pagar más de lo debido
onRecordCreateRequest((e) => {
    const relationId = (v) => Array.isArray(v) ? (v[0] || "") : (v || "");
    const iso = (d) => d.toISOString().replace("T", " ").replace("Z", "Z");
    const neto = (l) => (l.get("peso_bruto") || 0) - (l.get("peso_recipiente") || 0);

    if (e.collection.name === "pagos") {
        const productorId = relationId(e.record.get("productor"));
        const aceptados = e.app.findRecordsByFilter(
            "lotes",
            `productor = "${productorId}" && estado = "aceptado"`,
            "",
            500,
            0
        );
        let ganado = 0;
        for (const lote of aceptados) {
            ganado += neto(lote) * (lote.get("precio_kilo") || 0);
        }

        const pagos = arrayOf(new DynamicModel({ total: 0 }));
        e.app.db().select("coalesce(sum(monto), 0) as total")
            .from("pagos")
            .where($dbx.exp("productor = {:productor}", { productor: productorId }))
            .all(pagos);
        const saldo = ganado - (pagos[0].total || 0);

        if (e.record.get("monto") > saldo) {
            throw new BadRequestError(`El monto excede el saldo pendiente. Saldo disponible: ${saldo}.`);
        }

        e.record.set("fecha", iso(new Date()));
    }

    e.next();
}, "pagos");

// g) Borrado prohibido o restringido
onRecordDeleteRequest((e) => {
    const name = e.collection.name;
    if (["lotes", "despachos", "pagos", "eventos"].includes(name)) {
        throw new BadRequestError("No se permite eliminar registros de esta colección.");
    }

    const associated = {
        productores: ["lotes", "productor"],
        productos: ["lotes", "producto"],
        puntos_venta: ["despachos", "punto_venta"],
    };
    if (associated[name]) {
        const [collection, field] = associated[name];
        const found = e.app.findRecordsByFilter(collection, `${field} = "${e.record.id}"`, "", 1, 0);
        if (found.length > 0) {
            throw new BadRequestError(`No se puede eliminar el registro: tiene ${collection} asociados.`);
        }
    }

    e.next();
}, "productores", "productos", "puntos_venta", "lotes", "despachos", "pagos", "eventos");
