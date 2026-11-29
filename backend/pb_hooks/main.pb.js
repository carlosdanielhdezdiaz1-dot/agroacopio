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
