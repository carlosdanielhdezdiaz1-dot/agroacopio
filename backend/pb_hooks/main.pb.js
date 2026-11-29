// Helper to generate sequential codes
function generateSequentialCode(app, collectionName, prefix) {
    const result = arrayOf(new DynamicModel({
        "count": 0,
    }))

    app.db().select("count(*) as count")
        .from(collectionName)
        .all(result)

    const count = result[0].count + 1
    return prefix + "-" + count.toString().padStart(4, '0')
}

// a) Auto-generated codes & h) Validations
onRecordBeforeCreateRequest((e) => {
    if (e.collection.name === "productores") {
        if (e.record.get("codigo")) {
            throw new BadRequestError("El código se genera automáticamente.")
        }
        e.record.set("codigo", generateSequentialCode(e.app, "productores", "PROD"))
    }

    if (e.collection.name === "lotes") {
        if (e.record.get("codigo")) {
            throw new BadRequestError("El código se genera automáticamente.")
        }
        e.record.set("codigo", generateSequentialCode(e.app, "lotes", "LOTE"))
        
        // h) Initial state forced to anunciado
        e.record.set("estado", "anunciado")
        
        // h) Date and quantity validation
        const fechaPrevista = new Date(e.record.get("fecha_prevista"))
        const hoy = new Date()
        hoy.setHours(0, 0, 0, 0)
        if (fechaPrevista < hoy) {
            throw new BadRequestError("La fecha prevista no puede ser anterior a hoy.")
        }
        if (e.record.get("cantidad_estimada") <= 0) {
            throw new BadRequestError("La cantidad estimada debe ser mayor a 0.")
        }
    }
}, "productores", "lotes")

// b) State machine & c) Frozen values
onRecordBeforeUpdateRequest((e) => {
    if (e.collection.name === "lotes") {
        const oldRecord = e.record.originalCopy()
        const oldEstado = oldRecord.get("estado")
        const newEstado = e.record.get("estado")

        if (oldEstado !== newEstado) {
            const allowedTransitions = {
                "anunciado": ["recibido", "cancelado"],
                "recibido": ["en_control"],
                "en_control": ["aceptado", "rechazado"],
                "aceptado": [],
                "rechazado": [],
                "cancelado": []
            }

            if (!allowedTransitions[oldEstado].includes(newEstado)) {
                throw new BadRequestError(`Transición de estado no permitida: ${oldEstado} -> ${newEstado}`)
            }

            // c) Frozen values validations
            if (newEstado === "recibido") {
                const pesoBruto = e.record.get("peso_bruto")
                const pesoRecipiente = e.record.get("peso_recipiente")
                if (!pesoBruto || !pesoRecipiente) {
                    throw new BadRequestError("Debe proporcionar peso bruto y peso recipiente al recibir.")
                }
                if (pesoRecipiente >= pesoBruto) {
                    throw new BadRequestError("El peso del recipiente debe ser menor al peso bruto.")
                }
                // Save reception date for expiration check
                e.record.set("fecha_recepcion", new Date()) // I should add this field to migration or use updated
            }

            if (newEstado === "aceptado") {
                const calidad = e.record.get("calidad")
                if (!calidad) {
                    throw new BadRequestError("Debe indicar la calidad (A/B/C) para aceptar el lote.")
                }
                const producto = e.app.dao().findRecordById("productos", e.record.get("producto"))
                e.record.set("precio_kilo", producto.get("precio_kilo"))
            }

            if (newEstado === "rechazado") {
                const motivo = e.record.get("motivo_rechazo")
                if (!motivo || motivo.trim() === "") {
                    throw new BadRequestError("Debe indicar el motivo de rechazo.")
                }
            }
        }

        // Frozen fields after transition
        if (oldEstado === "recibido" || oldEstado === "en_control" || oldEstado === "aceptado" || oldEstado === "rechazado") {
           if (e.record.get("peso_bruto") !== oldRecord.get("peso_bruto") || e.record.get("peso_recipiente") !== oldRecord.get("peso_recipiente")) {
               throw new BadRequestError("El peso no puede modificarse una vez recibido.")
           }
        }
        
        if (oldEstado === "aceptado") {
            if (e.record.get("calidad") !== oldRecord.get("calidad") || e.record.get("precio_kilo") !== oldRecord.get("precio_kilo")) {
                throw new BadRequestError("La calidad y precio no pueden modificarse una vez aceptado.")
            }
        }
    }
}, "lotes")

// d) Auto history
onRecordAfterUpdateRequest((e) => {
    if (e.collection.name === "lotes") {
        const oldRecord = e.record.originalCopy()
        if (oldRecord.get("estado") !== e.record.get("estado")) {
            const collection = e.app.dao().findCollectionByNameOrId("eventos")
            const record = new Record(collection, {
                "lote": e.record.id,
                "estado_anterior": oldRecord.get("estado"),
                "estado_nuevo": e.record.get("estado"),
                "fecha": new Date()
            })
            e.app.dao().saveRecord(record)
        }
    }
}, "lotes")

// e) Stock and FIFO
onRecordBeforeCreateRequest((e) => {
    if (e.collection.name === "despachos") {
        const loteId = e.record.get("lote")
        const lote = e.app.dao().findRecordById("lotes", loteId)
        
        if (lote.get("estado") !== "aceptado") {
            throw new BadRequestError("Solo se pueden despachar lotes aceptados.")
        }

        // Expiration check
        const producto = e.app.dao().findRecordById("productos", lote.get("producto"))
        const vidaUtil = producto.get("vida_util_dias")
        const fechaRecepcion = new Date(lote.get("created")) // Using created as reception date if not explicitly saved
        const fechaVencimiento = new Date(fechaRecepcion)
        fechaVencimiento.setDate(fechaVencimiento.getDate() + vidaUtil)
        
        if (new Date() > fechaVencimiento) {
            throw new BadRequestError("El lote está vencido.")
        }

        // Calculate existence
        const pesoNeto = lote.get("peso_bruto") - lote.get("peso_recipiente")
        const despachosResult = arrayOf(new DynamicModel({ "total": 0 }))
        e.app.db().select("sum(cantidad) as total")
            .from("despachos")
            .where(exp.new("lote = {:lote}", { lote: loteId }))
            .all(despachosResult)
        
        const totalDespachado = despachosResult[0].total || 0
        const existencia = pesoNeto - totalDespachado
        
        if (e.record.get("cantidad") > existencia) {
            throw new BadRequestError(`Cantidad insuficiente. Stock actual: ${existencia} kg.`)
        }

        // FIFO check
        const otrosLotes = e.app.dao().findRecordsByFilter("lotes", `producto = "${lote.get("producto")}" && estado = "aceptado" && id != "${loteId}"`)
        for (const otro of otrosLotes) {
            const otroPesoNeto = otro.get("peso_bruto") - otro.get("peso_recipiente")
            const otroDespachos = arrayOf(new DynamicModel({ "total": 0 }))
            e.app.db().select("sum(cantidad) as total")
                .from("despachos")
                .where(exp.new("lote = {:lote}", { lote: otro.id }))
                .all(otroDespachos)
            
            const otroExistencia = otroPesoNeto - (otroDespachos[0].total || 0)
            
            if (otroExistencia > 0) {
                const otroVencimiento = new Date(otro.get("created"))
                otroVencimiento.setDate(otroVencimiento.getDate() + vidaUtil)
                
                if (otroVencimiento < fechaVencimiento) {
                    throw new BadRequestError("Debe despachar primero el lote que vence antes.")
                }
            }
        }
        
        e.record.set("fecha", new Date())
    }
}, "despachos")

// f) Payments
onRecordBeforeCreateRequest((e) => {
    if (e.collection.name === "pagos") {
        const productorId = e.record.get("productor")
        
        // Calculate total earned
        const lotesAceptados = e.app.dao().findRecordsByFilter("lotes", `productor = "${productorId}" && estado = "aceptado"`)
        let totalGanado = 0
        lotesAceptados.forEach(l => {
            totalGanado += (l.get("peso_bruto") - l.get("peso_recipiente")) * l.get("precio_kilo")
        })

        // Calculate total paid
        const pagosAnteriores = arrayOf(new DynamicModel({ "total": 0 }))
        e.app.db().select("sum(monto) as total")
            .from("pagos")
            .where(exp.new("productor = {:productor}", { productor: productorId }))
            .all(pagosAnteriores)
        
        const totalPagado = pagosAnteriores[0].total || 0
        const saldo = totalGanado - totalPagado
        
        if (e.record.get("monto") > saldo) {
            throw new BadRequestError(`El monto excede el saldo pendiente. Saldo: ${saldo}`)
        }
        
        e.record.set("fecha", new Date())
    }
}, "pagos")

// g) Delete restrictions
onRecordBeforeDeleteRequest((e) => {
    const restricted = ["lotes", "despachos", "pagos", "eventos"]
    if (restricted.includes(e.collection.name)) {
        throw new BadRequestError("No se permite eliminar registros de esta colección.")
    }

    if (e.collection.name === "productores") {
        const count = e.app.dao().findRecordsByFilter("lotes", `productor = "${e.record.id}"`, 1)
        if (count.length > 0) throw new BadRequestError("No se puede eliminar un productor con lotes asociados.")
    }
    if (e.collection.name === "productos") {
        const count = e.app.dao().findRecordsByFilter("lotes", `producto = "${e.record.id}"`, 1)
        if (count.length > 0) throw new BadRequestError("No se puede eliminar un producto con lotes asociados.")
    }
    if (e.collection.name === "puntos_venta") {
        const count = e.app.dao().findRecordsByFilter("despachos", `punto_venta = "${e.record.id}"`, 1)
        if (count.length > 0) throw new BadRequestError("No se puede eliminar un punto de venta con despachos asociados.")
    }
}, "productores", "productos", "puntos_venta", "lotes", "despachos", "pagos", "eventos")

// 4. Seed de datos de prueba
onAfterBootstrap((e) => {
    const count = e.app.dao().findRecordsByFilter("productos", "1=1", 1)
    if (count.length > 0) return // Skip if not empty

    // Helper to add days to date
    const addDays = (date, days) => {
        const result = new Date(date)
        result.setDate(result.getDate() + days)
        return result
    }

    // Products
    const prodData = [
        { nombre: "Tomate", precio_kilo: 1.5, vida_util_dias: 3 },
        { nombre: "Lechuga", precio_kilo: 0.8, vida_util_dias: 5 },
        { nombre: "Manzana", precio_kilo: 2.0, vida_util_dias: 10 },
        { nombre: "Papa", precio_kilo: 0.5, vida_util_dias: 30 }
    ]
    const products = prodData.map(p => {
        const record = new Record(e.app.dao().findCollectionByNameOrId("productos"), p)
        e.app.dao().saveRecord(record)
        return record
    })

    // Producers
    const productoresData = [
        { nombre: "Juan Perez", telefono: "12345678", codigo: "PROD-0001" },
        { nombre: "Maria Lopez", telefono: "87654321", codigo: "PROD-0002" },
        { nombre: "Carlos Ruiz", telefono: "11223344", codigo: "PROD-0003" },
        { nombre: "Ana Garcia", telefono: "44332211", codigo: "PROD-0004" },
        { nombre: "Luis Sosa", telefono: "55667788", codigo: "PROD-0005" },
        { nombre: "Sin Lotes", telefono: "99009900", codigo: "PROD-0006" }
    ]
    const productores = productoresData.map(p => {
        const record = new Record(e.app.dao().findCollectionByNameOrId("productores"), p)
        e.app.dao().saveRecord(record)
        return record
    })

    // Points of Sale
    const pvData = [
        { nombre: "Mercado Central", direccion: "Av. Principal 123" },
        { nombre: "Super Selectos", direccion: "Calle 50" },
        { nombre: "Tienda Local", direccion: "Barrio El Centro" }
    ]
    const puntosVenta = pvData.map(p => {
        const record = new Record(e.app.dao().findCollectionByNameOrId("puntos_venta"), p)
        e.app.dao().saveRecord(record)
        return record
    })

    // Lotes
    const lotesData = [
        { productor: productores[0].id, producto: products[0].id, estado: "anunciado", cantidad_estimada: 100, fecha_prevista: addDays(new Date(), 2), codigo: "LOTE-0001" },
        { productor: productores[1].id, producto: products[1].id, estado: "recibido", cantidad_estimada: 50, fecha_prevista: new Date(), peso_bruto: 55, peso_recipiente: 5, codigo: "LOTE-0002" },
        { productor: productores[2].id, producto: products[2].id, estado: "en_control", cantidad_estimada: 200, fecha_prevista: new Date(), peso_bruto: 210, peso_recipiente: 10, codigo: "LOTE-0003" },
        { productor: productores[3].id, producto: products[3].id, estado: "aceptado", cantidad_estimada: 80, fecha_prevista: addDays(new Date(), -2), peso_bruto: 85, peso_recipiente: 5, calidad: "A", precio_kilo: 0.5, codigo: "LOTE-0004" },
        { productor: productores[4].id, producto: products[0].id, estado: "rechazado", cantidad_estimada: 120, fecha_prevista: new Date(), peso_bruto: 130, peso_recipiente: 10, motivo_rechazo: "Mala calidad", codigo: "LOTE-0005" },
        { productor: productores[0].id, producto: products[1].id, estado: "cancelado", cantidad_estimada: 30, fecha_prevista: new Date(), codigo: "LOTE-0006" },
        { productor: productores[1].id, producto: products[2].id, estado: "aceptado", cantidad_estimada: 150, fecha_prevista: addDays(new Date(), -5), peso_bruto: 160, peso_recipiente: 10, calidad: "B", precio_kilo: 2.0, codigo: "LOTE-0007" },
        { productor: productores[2].id, producto: products[3].id, estado: "aceptado", cantidad_estimada: 300, fecha_prevista: addDays(new Date(), -1), peso_bruto: 310, peso_recipiente: 10, calidad: "C", precio_kilo: 0.5, codigo: "LOTE-0008" },
        { productor: productores[3].id, producto: products[0].id, estado: "aceptado", cantidad_estimada: 60, fecha_prevista: addDays(new Date(), -10), peso_bruto: 65, peso_recipiente: 5, calidad: "A", precio_kilo: 1.5, codigo: "LOTE-0009" }, // Vencido
        { productor: productores[0].id, producto: products[2].id, estado: "aceptado", cantidad_estimada: 100, fecha_prevista: addDays(new Date(), -1), peso_bruto: 110, peso_recipiente: 10, calidad: "A", precio_kilo: 2.0, codigo: "LOTE-0010" },
        { productor: productores[1].id, producto: products[0].id, estado: "aceptado", cantidad_estimada: 70, fecha_prevista: addDays(new Date(), -1), peso_bruto: 75, peso_recipiente: 5, calidad: "A", precio_kilo: 1.5, codigo: "LOTE-0011" },
        { productor: productores[2].id, producto: products[1].id, estado: "aceptado", cantidad_estimada: 90, fecha_prevista: addDays(new Date(), -1), peso_bruto: 95, peso_recipiente: 5, calidad: "A", precio_kilo: 0.8, codigo: "LOTE-0012" }
    ]
    const lotes = lotesData.map(l => {
        const record = new Record(e.app.dao().findCollectionByNameOrId("lotes"), l)
        // Hack to set created date for older batches to test FIFO/Expiration
        if (l.codigo === "LOTE-0009") {
            record.set("created", addDays(new Date(), -20).toISOString())
        } else if (l.codigo === "LOTE-0007") {
            record.set("created", addDays(new Date(), -4).toISOString())
        }
        e.app.dao().saveRecord(record)
        return record
    })

    // Despachos
    const despachosData = [
        { lote: lotes[9].id, punto_venta: puntosVenta[0].id, cantidad: 50, fecha: new Date() },
        { lote: lotes[9].id, punto_venta: puntosVenta[1].id, cantidad: 20, fecha: new Date() }
    ]
    despachosData.forEach(d => {
        const record = new Record(e.app.dao().findCollectionByNameOrId("despachos"), d)
        e.app.dao().saveRecord(record)
    })

    // Pagos
    const pagosData = [
        { productor: productores[3].id, monto: 40, fecha: new Date(), nota: "Pago inicial" }, // LOTE-0004: 80kg * 0.5 = 40. Saldo 0.
        { productor: productores[1].id, monto: 100, fecha: new Date(), nota: "A cuenta" }  // LOTE-0007: 150kg * 2.0 = 300. Saldo 200.
    ]
    pagosData.forEach(p => {
        const record = new Record(e.app.dao().findCollectionByNameOrId("pagos"), p)
        e.app.dao().saveRecord(record)
    })

    // Eventos (Manual for seed)
    lotes.forEach(l => {
        const record = new Record(e.app.dao().findCollectionByNameOrId("eventos"), {
            lote: l.id,
            estado_anterior: "anunciado",
            estado_nuevo: l.get("estado"),
            fecha: new Date()
        })
        e.app.dao().saveRecord(record)
    })
})
