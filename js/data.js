const INITIAL_STATE = {
      vista: "piso",
      dia: 1,
      corte: "07:30",
      decisiones: {},
      seguimientoGerencial: {},
      slottingOrderIssued: false,
      slottingRequested: false,
      panel: "operativa",
      monthlyInputs: { period: "", lines: "", costPerHour: "" }
    };

    const ACCESS_USERS = [
      { id: "eduardo", key: "123", name: "Eduardo", role: "Jefe de Logística", view: "piso" },
      { id: "mariano", key: "321", name: "Mariano", role: "Gerente de Operaciones", view: "ejecutiva" }
    ];
    // Objetivos de referencia propuestos para este simulacro, a pedido del usuario.
    const KPI_TARGETS = {
      piso: {
        pickingProd: "≥ 35 lín/hh",
        iraFefo: "> 99,7% (lote/vencimiento)",
        dockToStock: "≤ 45 min",
        invCiclico: "> 99,5% por ubicación/lote",
        cutoff: "≥ 95%",
        frioDesvios: "0 desvíos · rango de 2–8 °C"
      },
      ejecutiva: {
        otif: "≥ 94%",
        costoLog: "≤ 6,2%",
        cortoVto: "≤ 3,2%",
        qaLead: "≤ 1,8 hs",
        rechazos: "≤ 0,5%",
        bpmCapas: "≥ 98%"
      }
    };
    // Propuesta de slotting para el simulacro; no describe una medición ni un layout real.
    const SLOTTING_PLAN = {
      piso: {
        title: "Orden de trabajo: piloto de slotting",
        intro: "Secuencia sugerida para que Eduardo instruya a los operarios y ejecute un piloto en una zona que Jefatura identifique en el layout.",
        steps: [
          { title: "Supervisor · definir zona y lista", detail: "Consultar movimientos por SKU en WMS, elegir una zona piloto y entregar a los operarios la lista de SKU y ubicaciones destino validadas." },
          { title: "Operarios · preparar posiciones", detail: "Confirmar código de producto, lote y rótulo antes de mover. En PT-ANT-12 separar A-2511 de A-2512: el simulacro reporta mezcla." },
          { title: "Operarios · reubicar por frecuencia", detail: "Acercar las referencias más tomadas al frente de picking; dejar reserva identificada y mantener productos de 2–8 °C en zona calificada." },
          { title: "Supervisor · validar y liberar", detail: "Escanear cada movimiento, actualizar WMS, hacer conteo de control y probar un pedido con FEFO antes de habilitar la nueva ubicación." }
        ],
        note: "No se incluyen códigos de pasillo ni ubicaciones porque el simulacro no trae el layout del depósito. La orden debe completarse con destinos validados por Jefatura.",
        executive: false
      },
      ejecutiva: {
        title: "Decisión ejecutiva: activar piloto de slotting",
        intro: "Mariano solicita a Jefatura ejecutar una prueba acotada; la instrucción diaria a los operarios queda a cargo de Eduardo y del supervisor.",
        steps: [
          { title: "Solicitar ejecución a Jefatura", detail: "Pedir zona piloto, listado de SKU de mayor frecuencia y ubicaciones destino validadas en WMS." },
          { title: "Exigir controles de operación", detail: "Separación SKU/lote, confirmación por escaneo, FEFO y permanencia de producto frío en zona calificada de 2–8 °C." },
          { title: "Revisar resultados del piloto", detail: "Comparar KPIs antes y después del cambio. Autorizar extensión solo si mejora el flujo sin deteriorar exactitud ni control." }
        ],
        note: "Las mejoras numéricas muestran la brecha entre el peor corte simulado y los objetivos de referencia; no son una promesa de resultado ni una atribución causal al slotting.",
        executive: true
      }
    };
    const SLOTTING_TARGETS = [
      { label: "Productividad Picking", value: KPI_TARGETS.piso.pickingProd },
      { label: "IRA / FEFO", value: KPI_TARGETS.piso.iraFefo },
      { label: "Inventario cíclico", value: KPI_TARGETS.piso.invCiclico },
      { label: "Cut-off", value: KPI_TARGETS.piso.cutoff }
    ];
    // Brechas calculadas con mínimos de la simulación frente a sus objetivos; no son efectos garantizados del slotting.
    const SLOTTING_IMPACT = [
      { label: "Productividad Picking", observed: "27 lín/hh", target: "35 lín/hh", gap: "+8 lín/hh · +29,6%" },
      { label: "Cumplimiento Cut-off", observed: "85%", target: "95%", gap: "+10 puntos porcentuales" },
      { label: "Exactitud IRA / FEFO", observed: "99,2%", target: "> 99,7%", gap: "> +0,5 puntos porcentuales" },
      { label: "Recorridos de picking", observed: "No medidos", target: "Reducir desplazamientos", gap: "Medir tiempo/distancia en el piloto" }
    ];
    const SLOTTING_IMPACT_BASE = {
      baselineProductivity: 27,
      targetProductivity: 35,
      baselineCutoff: 85,
      targetCutoff: 95,
      baselineFefo: 99.2,
      targetFefo: 99.7
    };
    const DATA = {
      1: {
        "07:30": {
          dotacion: {
            supervisor: "Presente en turno (07:00–16:00)",
            activos: 14,
            total: 14,
            ausentes: 0,
            detalle: "Recepción: 3 | Picking/Frío: 6 | Expedición: 3 | Cíclicos/Apoyo: 2",
            novedad: "Ingreso de estuches/prospectos ME-104 (L-2609) y vacunas PT-VAC-08 (V-2604) a cámara de cuarentena."
          },
          kpisPiso: [
            { id: "pickingProd", label: "Productividad Picking", val: 34, unit: " lín/hh", sub: "Picking fino + bulto cerrado", est: "ok", deltaAprob: 2 },
            { id: "iraFefo", label: "Exactitud Picking (IRA/FEFO)", val: 99.5, unit: "%", sub: "Meta > 99,7% (lote/vencimiento)", est: "warn", deltaAprob: 0.2 },
            { id: "dockToStock", label: "Dock-to-Stock", val: 42, unit: " min", sub: "Recepción a ubicación en sistema", est: "ok", deltaAprob: -5 },
            { id: "invCiclico", label: "Inventario Cíclico", val: 99.4, unit: "%", sub: "Meta > 99,5% por ubicación/lote", est: "warn", deltaAprob: 0.2 },
            { id: "cutoff", label: "Cumplimiento Cut-off", val: 94, unit: "%", sub: "Cortes 14:30 larga / 15:30 AMBA", est: "warn", deltaAprob: 4 },
            { id: "frioDesvios", label: "Excursiones Frío (2–8 °C)", val: 0, unit: " eventos", sub: "Cámara principal: 4,8 °C", est: "ok", deltaAprob: 0 }
          ],
          kpisEjec: [
            { id: "otif", label: "OTIF Proyectado", val: 93.5, unit: "%", sub: "Pendiente cierre de rutas del día", est: "warn", deltaAprob: 2.0 },
            { id: "costoLog", label: "Costo Logístico / Ventas", val: 6.2, unit: "%", sub: "Almacén + distribución + frío", est: "ok", deltaAprob: -0.1 },
            { id: "cortoVto", label: "Corto Vencimiento (<6m)", val: 3.1, unit: "%", sub: "Capital en riesgo por vencimiento", est: "ok", deltaAprob: -0.2 },
            { id: "qaLead", label: "QA Release Lead Time", val: 1.4, unit: " hs", sub: "Cuarentena a aprobación CC", est: "ok", deltaAprob: -0.2 },
            { id: "rechazos", label: "Tasa Rechazos Logísticos", val: 0.4, unit: "%", sub: "Devoluciones / no conformes", est: "ok", deltaAprob: -0.1 },
            { id: "bpmCapas", label: "CAPAs BPM / SENASA", val: 96, unit: "%", sub: "Hallazgos cerrados en término", est: "ok", deltaAprob: 2 }
          ],
          alertas: [
            {
              id: "D1-0730-EQ01",
              codigo: "D-07",
              agente: "Subagente Mantenimiento & Equipos",
              sev: "warn",
              titulo: "EQ-01 retráctil inicia con batería al 68% y leve pérdida hidráulica",
              meta: "07:05 · Checklist Pre-uso · Riesgo en racks de altura",
              sug: "Restringir altura máxima hasta recarga intermedia al mediodía y abrir orden de revisión hidráulica.",
              impacto: "Evita parada imprevista en reposición de altura; mantiene disponibilidad de retráctiles."
            }
          ],
          equipos: [
            { eq: "EQ-01 Retráctil", est: "Alerta", det: "Batería 68% / pérdida hidráulica leve" },
            { eq: "EQ-02 Retráctil", est: "OK", det: "Operativo · batería 98%" },
            { eq: "EQ-03 Dársena", est: "OK", det: "Operativo · carga/descarga" },
            { eq: "EQ-04 Zorra", est: "OK", det: "Operativo · picking" },
            { eq: "EQ-05 Zorra", est: "OK", det: "Operativo · picking" }
          ],
          instalaciones: [
            { item: "01. Cámara Fría (2–8 °C)", est: "OK", det: "4,8 °C · Burletes y cortina OK" },
            { item: "02. Antecámara / Geles", est: "OK", det: "Geles congelados completos" },
            { item: "03. Cuarentena / Rechazos", est: "OK", det: "Segregación cerrada y rotulada" },
            { item: "04. Psicotrópicos / Controlados", est: "OK", det: "Acceso restringido y conciliado" },
            { item: "05. Control de Plagas", est: "OK", det: "Estaciones y burletes sin luz" },
            { item: "06. Pisos y Pasillos", est: "Alerta", det: "Pallets de empaque invaden 40 cm pasillo" },
            { item: "07. Iluminación / RF / Wi-Fi", est: "OK", det: "Señal estable en depósito" },
            { item: "08. Dársenas y Niveladores", est: "OK", det: "Rampas y topes operativos" }
          ],
          flota: [
            { uni: "CAM-01 (Frío 2–8°C)", ruta: "AMBA Norte / CABA (11 entregas)", prog: "15:30", est: "Programado" },
            { uni: "CAM-02 (Térmico seco)", ruta: "AMBA Oeste / Sur (14 entregas)", prog: "15:30", est: "Programado" },
            { uni: "CAM-03 (Mediano seco)", ruta: "Retiros / Regional", prog: "09:00", est: "Programado" },
            { uni: "EXP-TRK-01", ruta: "Troncal Córdoba / Santa Fe", prog: "14:30", est: "Programado" }
          ]
        },
        "11:30": {
          dotacion: {
            supervisor: "En piso · coordinando fraccionamiento y frío",
            activos: 12,
            total: 14,
            ausentes: 0,
            detalle: "2 operarios de fraccionado movidos 40 min a resolver remito atrasado del viernes",
            novedad: "19 pedidos fraccionados acumulados con corte 14:30; 2 conservadoras PT-VAC-19 estuvieron 38 min fuera de cámara."
          },
          kpisPiso: [
            { id: "pickingProd", label: "Productividad Picking", val: 27, unit: " lín/hh", sub: "Caída por reasignación sin rebalanceo", est: "crit", deltaAprob: 6 },
            { id: "iraFefo", label: "Exactitud Picking (IRA/FEFO)", val: 99.2, unit: "%", sub: "Mezcla lote A-2512 en PT-ANT-12", est: "crit", deltaAprob: 0.5 },
            { id: "dockToStock", label: "Dock-to-Stock", val: 54, unit: " min", sub: "Demora en ubicación de insumos", est: "warn", deltaAprob: -9 },
            { id: "invCiclico", label: "Inventario Cíclico", val: 98.8, unit: "%", sub: "396u A-2511 + 24u A-2512 mezcladas", est: "crit", deltaAprob: 0.8 },
            { id: "cutoff", label: "Cumplimiento Cut-off", val: 86, unit: "%", sub: "19 pedidos fraccionados rumbo a 14:30", est: "crit", deltaAprob: 7 },
            { id: "frioDesvios", label: "Excursiones Frío (2–8 °C)", val: 1, unit: " evento", sub: "2 conservadoras 38 min fuera (>30m)", est: "crit", deltaAprob: -1 }
          ],
          kpisEjec: [
            { id: "otif", label: "OTIF Proyectado", val: 89.0, unit: "%", sub: "Riesgo en entregas de tarde", est: "crit", deltaAprob: 3.5 },
            { id: "costoLog", label: "Costo Logístico / Ventas", val: 6.5, unit: "%", sub: "Riesgo de horas extras para recuperar", est: "warn", deltaAprob: -0.2 },
            { id: "cortoVto", label: "Corto Vencimiento (<6m)", val: 3.4, unit: "%", sub: "Lote A-2511 próximo a vencer", est: "warn", deltaAprob: -0.3 },
            { id: "qaLead", label: "QA Release Lead Time", val: 2.1, unit: " hs", sub: "Liberación de lotes en curso", est: "warn", deltaAprob: -0.2 },
            { id: "rechazos", label: "Tasa Rechazos Logísticos", val: 0.6, unit: "%", sub: "Atención en cadena de frío", est: "warn", deltaAprob: -0.2 },
            { id: "bpmCapas", label: "CAPAs BPM / SENASA", val: 95, unit: "%", sub: "Excursión térmica en evaluación", est: "warn", deltaAprob: 1 }
          ],
          alertas: [
            {
              id: "D1-1130-PICK",
              codigo: "D-01",
              agente: "Agente Flujo & Capacidad",
              sev: "crit",
              titulo: "Caída de ritmo en picking fraccionado (19 pedidos con corte 14:30)",
              meta: "10:00–11:30 · Reasignación sin rebalanceo de dotación",
              sug: "Devolver 2 operarios a fraccionamiento y priorizar pedidos de corte 14:30 sobre reposición no crítica.",
              impacto: "Recupera ritmo de líneas/hora y reduce riesgo de incumplir el corte de las 14:30."
            },
            {
              id: "D1-1130-FRIO",
              codigo: "D-03",
              agente: "Subagente Cadena de Frío & BPM",
              sev: "crit",
              titulo: "2 conservadoras PT-VAC-19 superaron 30 min fuera de cámara (38 min)",
              meta: "11:40 · Expedición / Frío · Demora en precinto/documentación",
              sug: "Reacondicionar geles/conservadoras, registrar desvío térmico para evaluación y priorizar carga en CAM-01.",
              impacto: "Protege integridad térmica de vacunas y evita desvío no documentado ante auditoría."
            },
            {
              id: "D1-1130-INV",
              codigo: "D-05",
              agente: "Agente Inventario & FEFO",
              sev: "warn",
              titulo: "Diferencia de stock y mezcla de lotes A-2511 / A-2512 en PT-ANT-12",
              meta: "10:15 · Conteo cíclico (420 sist. vs 396+24 físico)",
              sug: "Bloquear ubicación, separar lotes físicamente y ajustar registro de stock/lote en sistema.",
              impacto: "Restaura trazabilidad FEFO y evita errores de despacho por lote mezclado."
            }
          ],
          equipos: [
            { eq: "EQ-01 Retráctil", est: "Alerta", det: "Recarga intermedia / revisión hidráulica" },
            { eq: "EQ-02 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-03 Dársena", est: "OK", det: "Operativo" },
            { eq: "EQ-04 Zorra", est: "OK", det: "Operativo" },
            { eq: "EQ-05 Zorra", est: "OK", det: "Operativo" }
          ],
          instalaciones: [
            { item: "01. Cámara Fría (2–8 °C)", est: "OK", det: "4,9 °C · Estable" },
            { item: "02. Antecámara / Geles", est: "OK", det: "Operativa" },
            { item: "03. Cuarentena / Rechazos", est: "OK", det: "Sin mezcla" },
            { item: "04. Psicotrópicos / Controlados", est: "OK", det: "Sin novedades" },
            { item: "05. Control de Plagas", est: "OK", det: "Sin novedades" },
            { item: "06. Pisos y Pasillos", est: "Alerta", det: "Pendiente liberar 40 cm de pasillo" },
            { item: "07. Iluminación / RF / Wi-Fi", est: "OK", det: "Operativo" },
            { item: "08. Dársenas y Niveladores", est: "OK", det: "Operativas" }
          ],
          flota: [
            { uni: "CAM-01 (Frío 2–8°C)", ruta: "AMBA Norte / CABA (11 entregas)", prog: "15:30", est: "Pendiente cierre frío" },
            { uni: "CAM-02 (Térmico seco)", ruta: "AMBA Oeste / Sur (14 entregas)", prog: "15:30", est: "En preparación" },
            { uni: "EXP-TRK-01", ruta: "Troncal Córdoba / Santa Fe", prog: "14:30", est: "Riesgo por fraccionado" }
          ]
        },
        "14:15": {
          dotacion: {
            supervisor: "En expedición · cerrando cortes 14:30 y 15:30",
            activos: 14,
            total: 14,
            ausentes: 0,
            detalle: "14 operarios activos en cierre; EQ-03 en reparación correctiva en dársena",
            novedad: "Falta de cajas intermedias deja 3 pedidos troncales sin cerrar; CAM-01 sale +22 min tarde."
          },
          kpisPiso: [
            { id: "pickingProd", label: "Productividad Picking", val: 31, unit: " lín/hh", sub: "Recuperado tras rebalanceo", est: "ok", deltaAprob: 3 },
            { id: "iraFefo", label: "Exactitud Picking (IRA/FEFO)", val: 99.4, unit: "%", sub: "Conteo cíclico en regularización", est: "warn", deltaAprob: 0.3 },
            { id: "dockToStock", label: "Dock-to-Stock", val: 49, unit: " min", sub: "Demora puntual por EQ-03 en dársena", est: "warn", deltaAprob: -6 },
            { id: "invCiclico", label: "Inventario Cíclico", val: 99.2, unit: "%", sub: "Ajuste en proceso", est: "warn", deltaAprob: 0.4 },
            { id: "cutoff", label: "Cumplimiento Cut-off", val: 88, unit: "%", sub: "3 pedidos sin caja intermedia", est: "crit", deltaAprob: 6 },
            { id: "frioDesvios", label: "Excursiones Frío (2–8 °C)", val: 1, unit: " evento", sub: "CAM-01 sale 15:52 (+22 min)", est: "warn", deltaAprob: 0 }
          ],
          kpisEjec: [
            { id: "otif", label: "OTIF Proyectado", val: 88.5, unit: "%", sub: "3 pedidos pasan a Día 2", est: "crit", deltaAprob: 3.0 },
            { id: "costoLog", label: "Costo Logístico / Ventas", val: 6.7, unit: "%", sub: "Desvío por cierre / flete", est: "crit", deltaAprob: -0.2 },
            { id: "cortoVto", label: "Corto Vencimiento (<6m)", val: 3.4, unit: "%", sub: "En seguimiento FEFO", est: "warn", deltaAprob: -0.2 },
            { id: "qaLead", label: "QA Release Lead Time", val: 2.2, unit: " hs", sub: "Estable", est: "warn", deltaAprob: -0.1 },
            { id: "rechazos", label: "Tasa Rechazos Logísticos", val: 0.6, unit: "%", sub: "Sin nuevas devoluciones", est: "warn", deltaAprob: -0.1 },
            { id: "bpmCapas", label: "CAPAs BPM / SENASA", val: 95, unit: "%", sub: "1 desvío térmico registrado", est: "warn", deltaAprob: 1 }
          ],
          alertas: [
            {
              id: "D1-1415-EQ03",
              codigo: "D-07",
              agente: "Subagente Mantenimiento & Equipos",
              sev: "crit",
              titulo: "EQ-03 fuera de servicio 55 min en dársena por falla de sensor/corte",
              meta: "13:10 · Mantenimiento correctivo · Carga/descarga",
              sug: "Apoyar bultos livianos con EQ-04 y priorizar carga de EXP-TRK-01 antes del corte 14:30.",
              impacto: "Evita que el camión troncal salga aún más tarde y destraba dársena."
            },
            {
              id: "D1-1415-EMPAQUE",
              codigo: "D-06",
              agente: "Agente Abastecimiento & Cumplimiento",
              sev: "crit",
              titulo: "Quiebre de cajas tamaño intermedio frena cierre de 3 pedidos troncales",
              meta: "14:10 · Expedición · Insumos de embalaje",
              sug: "Evaluar embalaje alternativo validado o pasar los 3 pedidos a prioridad #1 Día 2 con aviso a clientes.",
              impacto: "Define tratamiento formal de los 3 pedidos pendientes y evita despacho improvisado."
            }
          ],
          equipos: [
            { eq: "EQ-01 Retráctil", est: "OK", det: "Recargado y operativo" },
            { eq: "EQ-02 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-03 Dársena", est: "Crítico", det: "Correctivo 55 min · sensor/corte" },
            { eq: "EQ-04 Zorra", est: "Alerta", det: "Apoyo de carga liviana en dársena" },
            { eq: "EQ-05 Zorra", est: "OK", det: "Operativo" }
          ],
          instalaciones: [
            { item: "01. Cámara Fría (2–8 °C)", est: "OK", det: "4,9 °C · Estable" },
            { item: "02. Antecámara / Geles", est: "OK", det: "Operativa" },
            { item: "03. Cuarentena / Rechazos", est: "OK", det: "Segregación OK" },
            { item: "04. Psicotrópicos / Controlados", est: "OK", det: "Sin novedades" },
            { item: "05. Control de Plagas", est: "OK", det: "Sin novedades" },
            { item: "06. Pisos y Pasillos", est: "OK", det: "Pasillo despejado" },
            { item: "07. Iluminación / RF / Wi-Fi", est: "OK", det: "Operativo" },
            { item: "08. Dársenas y Niveladores", est: "OK", det: "Operativas" }
          ],
          flota: [
            { uni: "CAM-01 (Frío 2–8°C)", ruta: "AMBA Norte / CABA (11 entregas)", prog: "15:30", est: "Sale 15:52 (+22 min)" },
            { uni: "CAM-02 (Térmico seco)", ruta: "AMBA Oeste / Sur (14 entregas)", prog: "15:30", est: "En carga" },
            { uni: "EXP-TRK-01", ruta: "Troncal Córdoba / Santa Fe", prog: "14:30", est: "Sale 14:48 (-3 pedidos)" }
          ]
        }
      },
      2: {
        "07:30": {
          dotacion: {
            supervisor: "Presente · gestionando arrastre Día 1 y cuarentena",
            activos: 13,
            total: 14,
            ausentes: 1,
            detalle: "1 ausente en turno · 13 operarios activos · EQ-02 entra a preventivo 08:00–10:30",
            novedad: "1.800 u de PT-ANT-12 (lote A-2602) ingresan a Cuarentena con 6 pedidos clave esperando."
          },
          kpisPiso: [
            { id: "pickingProd", label: "Productividad Picking", val: 32, unit: " lín/hh", sub: "13 operarios activos + 1 ausente", est: "warn", deltaAprob: 3 },
            { id: "iraFefo", label: "Exactitud Picking (IRA/FEFO)", val: 99.6, unit: "%", sub: "Control FEFO reforzado", est: "ok", deltaAprob: 0.2 },
            { id: "dockToStock", label: "Dock-to-Stock", val: 45, unit: " min", sub: "1.800 u PT-ANT-12 en cuarentena", est: "warn", deltaAprob: -5 },
            { id: "invCiclico", label: "Inventario Cíclico", val: 99.5, unit: "%", sub: "En meta de control", est: "ok", deltaAprob: 0.2 },
            { id: "cutoff", label: "Cumplimiento Cut-off", val: 90, unit: "%", sub: "Incluye 3 pedidos arrastrados Día 1", est: "warn", deltaAprob: 4 },
            { id: "frioDesvios", label: "Excursiones Frío (2–8 °C)", val: 0, unit: " eventos", sub: "Cámara principal: 5,1 °C", est: "ok", deltaAprob: 0 }
          ],
          kpisEjec: [
            { id: "otif", label: "OTIF Proyectado", val: 90.2, unit: "%", sub: "Arrastre de 3 pedidos del Día 1", est: "warn", deltaAprob: 2.8 },
            { id: "costoLog", label: "Costo Logístico / Ventas", val: 6.4, unit: "%", sub: "Ausentismo de 1 operario", est: "warn", deltaAprob: -0.1 },
            { id: "cortoVto", label: "Corto Vencimiento (<6m)", val: 3.5, unit: "%", sub: "Lote A-2511 en rotación", est: "warn", deltaAprob: -0.3 },
            { id: "qaLead", label: "QA Release Lead Time", val: 2.5, unit: " hs", sub: "Lote A-2602 pendiente en CC", est: "crit", deltaAprob: -0.6 },
            { id: "rechazos", label: "Tasa Rechazos Logísticos", val: 0.5, unit: "%", sub: "Estable", est: "ok", deltaAprob: -0.1 },
            { id: "bpmCapas", label: "CAPAs BPM / SENASA", val: 95, unit: "%", sub: "Seguimiento activo", est: "warn", deltaAprob: 1 }
          ],
          alertas: [
            {
              id: "D2-0730-CC",
              codigo: "D-04",
              agente: "Agente Calidad & Liberación",
              sev: "crit",
              titulo: "1.800 u de PT-ANT-12 (lote A-2602) en Cuarentena con 6 pedidos clave",
              meta: "07:40 · Recepción / Control de Calidad",
              sug: "Solicitar prioridad de liberación a Calidad y notificar ventana estimada a Comercial.",
              impacto: "Reduce tiempo de espera del lote crítico y evita quiebre de pedidos importantes."
            },
            {
              id: "D2-0730-EQ02",
              codigo: "D-07",
              agente: "Subagente Mantenimiento & Equipos",
              sev: "warn",
              titulo: "Preventivo 250 hs en EQ-02 (08:00–10:30) coincide con ingreso de producción",
              meta: "07:30 · Mantenimiento preventivo · 13 operarios activos",
              sug: "Concentrar movimientos en altura con EQ-01 o coordinar ventana de servicio con Mantenimiento.",
              impacto: "Evita cuello de botella en racks altos durante el pico matutino."
            }
          ],
          equipos: [
            { eq: "EQ-01 Retráctil", est: "OK", det: "Operativo · prioridad altura" },
            { eq: "EQ-02 Retráctil", est: "Alerta", det: "Preventivo 250 hs (08:00–10:30)" },
            { eq: "EQ-03 Dársena", est: "OK", det: "Operativo" },
            { eq: "EQ-04 Zorra", est: "OK", det: "Operativo" },
            { eq: "EQ-05 Zorra", est: "OK", det: "Operativo" }
          ],
          instalaciones: [
            { item: "01. Cámara Fría (2–8 °C)", est: "OK", det: "5,1 °C · Estable" },
            { item: "02. Antecámara / Geles", est: "Alerta", det: "Geles congelados al 40% para tarde" },
            { item: "03. Cuarentena / Rechazos", est: "OK", det: "A-2602 segregado en Cuarentena" },
            { item: "04. Psicotrópicos / Controlados", est: "OK", det: "Sin novedades" },
            { item: "05. Control de Plagas", est: "OK", det: "Sin novedades" },
            { item: "06. Pisos y Pasillos", est: "OK", det: "Despejados" },
            { item: "07. Iluminación / RF / Wi-Fi", est: "Alerta", det: "Microcorte Wi-Fi 12 min pasillo 4" },
            { item: "08. Dársenas y Niveladores", est: "OK", det: "Operativas" }
          ],
          flota: [
            { uni: "CAM-02 (Térmico seco)", ruta: "AMBA Oeste (14 entregas)", prog: "15:30", est: "Programado" },
            { uni: "EXP-TRK-02", ruta: "Troncal Litoral / Entre Ríos", prog: "14:30", est: "Incluye 3 pedidos Día 1" }
          ]
        },
        "11:30": {
          dotacion: {
            supervisor: "En piso · monitoreando liberación sistémica y picking",
            activos: 13,
            total: 14,
            ausentes: 1,
            detalle: "13 operarios activos · EQ-02 liberado tras preventivo",
            novedad: "Calidad aprobó A-2602 a las 11:00, pero el alta en sistema demora; desvío FEFO frenado antes de cerrar bulto."
          },
          kpisPiso: [
            { id: "pickingProd", label: "Productividad Picking", val: 30, unit: " lín/hh", sub: "64 líneas pendientes para corte 15:30", est: "warn", deltaAprob: 4 },
            { id: "iraFefo", label: "Exactitud Picking (IRA/FEFO)", val: 99.7, unit: "%", sub: "A-2512 vs A-2511 detectado a tiempo", est: "ok", deltaAprob: 0.1 },
            { id: "dockToStock", label: "Dock-to-Stock", val: 47, unit: " min", sub: "Sin cortes de Wi-Fi adicionales", est: "ok", deltaAprob: -4 },
            { id: "invCiclico", label: "Inventario Cíclico", val: 99.5, unit: "%", sub: "Estable", est: "ok", deltaAprob: 0.1 },
            { id: "cutoff", label: "Cumplimiento Cut-off", val: 85, unit: "%", sub: "Brecha proyectada de 18 líneas", est: "crit", deltaAprob: 7 },
            { id: "frioDesvios", label: "Excursiones Frío (2–8 °C)", val: 0, unit: " eventos", sub: "Tanda de geles repuesta", est: "ok", deltaAprob: 0 }
          ],
          kpisEjec: [
            { id: "otif", label: "OTIF Proyectado", val: 89.5, unit: "%", sub: "Latencia entre aprobación y sistema", est: "crit", deltaAprob: 3.0 },
            { id: "costoLog", label: "Costo Logístico / Ventas", val: 6.4, unit: "%", sub: "Sin sobrecosto adicional aún", est: "warn", deltaAprob: -0.1 },
            { id: "cortoVto", label: "Corto Vencimiento (<6m)", val: 3.5, unit: "%", sub: "FEFO respetado en control previo", est: "warn", deltaAprob: -0.2 },
            { id: "qaLead", label: "QA Release Lead Time", val: 3.1, unit: " hs", sub: "Aprobado físico sin alta sistema", est: "crit", deltaAprob: -0.9 },
            { id: "rechazos", label: "Tasa Rechazos Logísticos", val: 0.5, unit: "%", sub: "Sin incidencias", est: "ok", deltaAprob: -0.1 },
            { id: "bpmCapas", label: "CAPAs BPM / SENASA", val: 95, unit: "%", sub: "Sin desvíos nuevos", est: "warn", deltaAprob: 1 }
          ],
          alertas: [
            {
              id: "D2-1130-SISTEMA",
              codigo: "D-04",
              agente: "Agente Calidad & Liberación",
              sev: "crit",
              titulo: "Lote A-2602 aprobado por CC a las 11:00 pero sin alta en sistema",
              meta: "11:25 · Interfaz Calidad / Logística · 2h 15m de latencia",
              sug: "Solicitar carga sistémica inmediata a Calidad/Sistemas para liberar stock antes de la tarde.",
              impacto: "Habilita el picking de los 6 pedidos clave sin perder ventana de despacho."
            },
            {
              id: "D2-1130-RITMO",
              codigo: "D-01",
              agente: "Agente Flujo & Capacidad",
              sev: "warn",
              titulo: "Proyección de 18 líneas sin cubrir antes del corte de las 15:30",
              meta: "12:20 · 64 líneas pendientes vs ritmo actual (46 líneas)",
              sug: "Reasignar 2 operarios de reposición a fraccionamiento a las 12:35 y priorizar cortes del día.",
              impacto: "Cierra la brecha proyectada de 18 líneas y sostiene el cut-off de la tarde."
            }
          ],
          equipos: [
            { eq: "EQ-01 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-02 Retráctil", est: "OK", det: "Preventivo 250 hs completado" },
            { eq: "EQ-03 Dársena", est: "OK", det: "Operativo" },
            { eq: "EQ-04 Zorra", est: "Alerta", det: "Vibración leve · cambio rueda 16:15" },
            { eq: "EQ-05 Zorra", est: "OK", det: "Operativo" }
          ],
          instalaciones: [
            { item: "01. Cámara Fría (2–8 °C)", est: "OK", det: "5,0 °C · Estable" },
            { item: "02. Antecámara / Geles", est: "OK", det: "Geles repuestos al 100%" },
            { item: "03. Cuarentena / Rechazos", est: "OK", det: "Listo para liberar A-2602" },
            { item: "04. Psicotrópicos / Controlados", est: "OK", det: "Sin novedades" },
            { item: "05. Control de Plagas", est: "OK", det: "Sin novedades" },
            { item: "06. Pisos y Pasillos", est: "OK", det: "Despejados" },
            { item: "07. Iluminación / RF / Wi-Fi", est: "OK", det: "Wi-Fi pasillo 4 restablecido" },
            { item: "08. Dársenas y Niveladores", est: "OK", det: "Operativas" }
          ],
          flota: [
            { uni: "CAM-02 (Térmico seco)", ruta: "AMBA Oeste (14 entregas)", prog: "15:30", est: "En preparación" },
            { uni: "EXP-TRK-02", ruta: "Troncal Litoral / Entre Ríos", prog: "14:30", est: "En ventana de carga" }
          ]
        },
        "14:15": {
          dotacion: {
            supervisor: "En cierre de expedición · 3 pedidos Día 1 despachados",
            activos: 13,
            total: 14,
            ausentes: 1,
            detalle: "2 reasignados a fraccionado 12:35 · cambio rueda EQ-04 programado 16:15",
            novedad: "EXP-TRK-02 sale 14:30 en hora; CAM-02 enfrenta tránsito denso en Acceso Oeste / Ruta 202 (+45 min)."
          },
          kpisPiso: [
            { id: "pickingProd", label: "Productividad Picking", val: 35, unit: " lín/hh", sub: "Reasignación aplicada a las 12:35", est: "ok", deltaAprob: 2 },
            { id: "iraFefo", label: "Exactitud Picking (IRA/FEFO)", val: 99.8, unit: "%", sub: "Por encima de meta 99,7%", est: "ok", deltaAprob: 0.1 },
            { id: "dockToStock", label: "Dock-to-Stock", val: 43, unit: " min", sub: "Alta sistémica regularizada", est: "ok", deltaAprob: -3 },
            { id: "invCiclico", label: "Inventario Cíclico", val: 99.6, unit: "%", sub: "Alta confiabilidad", est: "ok", deltaAprob: 0.1 },
            { id: "cutoff", label: "Cumplimiento Cut-off", val: 92, unit: "%", sub: "8% remanente avisado a clientes", est: "ok", deltaAprob: 4 },
            { id: "frioDesvios", label: "Excursiones Frío (2–8 °C)", val: 0, unit: " eventos", sub: "Sin excursiones térmicas", est: "ok", deltaAprob: 0 }
          ],
          kpisEjec: [
            { id: "otif", label: "OTIF Proyectado", val: 92.0, unit: "%", sub: "Recuperación parcial tras Día 1", est: "warn", deltaAprob: 2.5 },
            { id: "costoLog", label: "Costo Logístico / Ventas", val: 6.3, unit: "%", sub: "Sin sobrecosto por mantenimiento", est: "ok", deltaAprob: -0.1 },
            { id: "cortoVto", label: "Corto Vencimiento (<6m)", val: 3.4, unit: "%", sub: "Rotación controlada", est: "ok", deltaAprob: -0.2 },
            { id: "qaLead", label: "QA Release Lead Time", val: 2.6, unit: " hs", sub: "En normalización", est: "warn", deltaAprob: -0.4 },
            { id: "rechazos", label: "Tasa Rechazos Logísticos", val: 0.5, unit: "%", sub: "Estable", est: "ok", deltaAprob: -0.1 },
            { id: "bpmCapas", label: "CAPAs BPM / SENASA", val: 96, unit: "%", sub: "Dentro de meta", est: "ok", deltaAprob: 1 }
          ],
          alertas: [
            {
              id: "D2-1415-RUTA",
              codigo: "D-09",
              agente: "Agente Flota & Distribución",
              sev: "warn",
              titulo: "Congestión en Acceso Oeste / Ruta 202 proyecta +45 min en CAM-02",
              meta: "14:10 · Monitoreo de ruta · Cierre clientes 18:30",
              sug: "Reordenar secuencia de paradas de CAM-02 y dar aviso preventivo a veterinarias con cierre 18:30.",
              impacto: "Minimiza entregas fallidas o rebotes por cierre de receptoría en destino."
            }
          ],
          equipos: [
            { eq: "EQ-01 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-02 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-03 Dársena", est: "OK", det: "Operativo" },
            { eq: "EQ-04 Zorra", est: "Alerta", det: "Cambio rueda programado 16:15 (fuera de turno)" },
            { eq: "EQ-05 Zorra", est: "OK", det: "Operativo" }
          ],
          instalaciones: [
            { item: "01. Cámara Fría (2–8 °C)", est: "OK", det: "5,0 °C · Estable" },
            { item: "02. Antecámara / Geles", est: "OK", det: "Operativa" },
            { item: "03. Cuarentena / Rechazos", est: "OK", det: "Segregación OK" },
            { item: "04. Psicotrópicos / Controlados", est: "OK", det: "Sin novedades" },
            { item: "05. Control de Plagas", est: "OK", det: "Sin novedades" },
            { item: "06. Pisos y Pasillos", est: "OK", det: "Despejados" },
            { item: "07. Iluminación / RF / Wi-Fi", est: "OK", det: "Operativo" },
            { item: "08. Dársenas y Niveladores", est: "OK", det: "Operativas" }
          ],
          flota: [
            { uni: "CAM-02 (Térmico seco)", ruta: "AMBA Oeste (14 paradas)", prog: "15:30", est: "Tráfico +45 min proyectado" },
            { uni: "EXP-TRK-02", ruta: "Troncal Litoral / Entre Ríos", prog: "14:30", est: "Sale 14:30 en hora" }
          ]
        }
      },
      3: {
        "07:30": {
          dotacion: {
            supervisor: "Presente · control de devolución y cobertura de insumos",
            activos: 13,
            total: 14,
            ausentes: 1,
            detalle: "2.º día de ausencia de 1 operario · 13 activos · rueda EQ-04 reemplazada",
            novedad: "Devolución de 35u PT-VAC-08 (V-2601) en No Conforme; baja cobertura de prospectos ME-104 (4 días)."
          },
          kpisPiso: [
            { id: "pickingProd", label: "Productividad Picking", val: 34, unit: " lín/hh", sub: "Ritmo estable con 13 operarios", est: "ok", deltaAprob: 2 },
            { id: "iraFefo", label: "Exactitud Picking (IRA/FEFO)", val: 99.6, unit: "%", sub: "Conteo cíclico PT-ANT-12 en 99,6%", est: "ok", deltaAprob: 0.2 },
            { id: "dockToStock", label: "Dock-to-Stock", val: 40, unit: " min", sub: "Ingreso ágil", est: "ok", deltaAprob: -4 },
            { id: "invCiclico", label: "Inventario Cíclico", val: 99.6, unit: "%", sub: "Regularizado tras ajuste Día 1", est: "ok", deltaAprob: 0.1 },
            { id: "cutoff", label: "Cumplimiento Cut-off", val: 95, unit: "%", sub: "Buen ritmo matutino", est: "ok", deltaAprob: 3 },
            { id: "frioDesvios", label: "Excursiones Frío (2–8 °C)", val: 0, unit: " eventos", sub: "Devolución 35u segregada en No Conforme", est: "warn", deltaAprob: 0 }
          ],
          kpisEjec: [
            { id: "otif", label: "OTIF Proyectado", val: 94.0, unit: "%", sub: "Recuperación post-Día 2", est: "ok", deltaAprob: 1.5 },
            { id: "costoLog", label: "Costo Logístico / Ventas", val: 6.1, unit: "%", sub: "Retorno CAM-03 sin flete extra", est: "ok", deltaAprob: -0.2 },
            { id: "cortoVto", label: "Corto Vencimiento (<6m)", val: 3.2, unit: "%", sub: "Control activo", est: "ok", deltaAprob: -0.2 },
            { id: "qaLead", label: "QA Release Lead Time", val: 1.8, unit: " hs", sub: "Dentro de objetivo", est: "ok", deltaAprob: -0.2 },
            { id: "rechazos", label: "Tasa Rechazos Logísticos", val: 0.7, unit: "%", sub: "35u PT-VAC-08 por reclamo frío en tránsito", est: "warn", deltaAprob: -0.2 },
            { id: "bpmCapas", label: "CAPAs BPM / SENASA", val: 96, unit: "%", sub: "Devolución trazada y segregada", est: "ok", deltaAprob: 1 }
          ],
          alertas: [
            {
              id: "D3-0730-EMPAQUE",
              codigo: "D-06",
              agente: "Agente Flota & Abastecimiento",
              sev: "warn",
              titulo: "Cobertura baja de prospectos ME-104 (4 días) y devolución 35u PT-VAC-08",
              meta: "08:00–09:30 · Devoluciones / Inventario / CAM-03",
              sug: "Aprovechar viaje de retorno de CAM-03 hoy para retirar insumos urgentes sin flete extra y validar investigación de devolución.",
              impacto: "Evita freno de acondicionamiento en los próximos días sin costo adicional de transporte."
            }
          ],
          equipos: [
            { eq: "EQ-01 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-02 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-03 Dársena", est: "OK", det: "Operativo" },
            { eq: "EQ-04 Zorra", est: "OK", det: "Rueda reemplazada · operativo" },
            { eq: "EQ-05 Zorra", est: "OK", det: "Operativo" }
          ],
          instalaciones: [
            { item: "01. Cámara Fría (2–8 °C)", est: "OK", det: "4,9 °C · Estable" },
            { item: "02. Antecámara / Geles", est: "OK", det: "Operativa" },
            { item: "03. Cuarentena / Rechazos", est: "OK", det: "35u PT-VAC-08 precintadas en No Conforme" },
            { item: "04. Psicotrópicos / Controlados", est: "OK", det: "Sin novedades" },
            { item: "05. Control de Plagas", est: "OK", det: "Sin novedades" },
            { item: "06. Pisos y Pasillos", est: "OK", det: "Despejados" },
            { item: "07. Iluminación / RF / Wi-Fi", est: "OK", det: "Operativo" },
            { item: "08. Dársenas y Niveladores", est: "OK", det: "Operativas" }
          ],
          flota: [
            { uni: "CAM-01 (Frío 2–8°C)", ruta: "AMBA Sur / La Plata (9 entregas)", prog: "15:00", est: "Programado" },
            { uni: "CAM-03 (Mediano seco)", ruta: "Retorno proveedor + 4 entregas", prog: "09:00", est: "Retiro urgente programado" }
          ]
        },
        "11:30": {
          dotacion: {
            supervisor: "En piso · validando regla de vida útil para exportación",
            activos: 13,
            total: 14,
            ausentes: 1,
            detalle: "13 operarios activos · EQ-05 rotado 45 min por calor en controlador",
            novedad: "Pedido de exportación exige 9m remanentes; lote más antiguo tiene 7,5m y el siguiente 14m. Cámara fría corregida en 8 min."
          },
          kpisPiso: [
            { id: "pickingProd", label: "Productividad Picking", val: 35, unit: " lín/hh", sub: "Ritmo sostenido", est: "ok", deltaAprob: 2 },
            { id: "iraFefo", label: "Exactitud Picking (IRA/FEFO)", val: 99.7, unit: "%", sub: "Excepción exportación analizada", est: "warn", deltaAprob: 0.2 },
            { id: "dockToStock", label: "Dock-to-Stock", val: 41, unit: " min", sub: "Normal", est: "ok", deltaAprob: -3 },
            { id: "invCiclico", label: "Inventario Cíclico", val: 99.6, unit: "%", sub: "Estable", est: "ok", deltaAprob: 0.1 },
            { id: "cutoff", label: "Cumplimiento Cut-off", val: 96, unit: "%", sub: "Sin atrasos en turno", est: "ok", deltaAprob: 2 },
            { id: "frioDesvios", label: "Excursiones Frío (2–8 °C)", val: 0, unit: " eventos", sub: "Puerta corregida en 8 min (<8 °C)", est: "ok", deltaAprob: 0 }
          ],
          kpisEjec: [
            { id: "otif", label: "OTIF Proyectado", val: 94.5, unit: "%", sub: "Sin rechazo en destino de exportación", est: "ok", deltaAprob: 1.5 },
            { id: "costoLog", label: "Costo Logístico / Ventas", val: 6.0, unit: "%", sub: "Eficiencia en cierre", est: "ok", deltaAprob: -0.1 },
            { id: "cortoVto", label: "Corto Vencimiento (<6m)", val: 3.2, unit: "%", sub: "Lote 7,5m reasignado a canal local", est: "ok", deltaAprob: -0.3 },
            { id: "qaLead", label: "QA Release Lead Time", val: 1.7, unit: " hs", sub: "Sin demoras", est: "ok", deltaAprob: -0.2 },
            { id: "rechazos", label: "Tasa Rechazos Logísticos", val: 0.7, unit: "%", sub: "En seguimiento", est: "warn", deltaAprob: -0.1 },
            { id: "bpmCapas", label: "CAPAs BPM / SENASA", val: 96, unit: "%", sub: "Cierre preventivo en cámara", est: "ok", deltaAprob: 1 }
          ],
          alertas: [
            {
              id: "D3-1130-EXP",
              codigo: "D-02",
              agente: "Agente Inventario & FEFO",
              sev: "warn",
              titulo: "Exportación exige 9 meses remanentes; lote más antiguo tiene 7,5 meses",
              meta: "11:15 · Picking / Exportación · Regla de canal",
              sug: "Asignar lote de 14 meses a exportación y destinar lote de 7,5 meses a canal local dentro de vida útil.",
              impacto: "Evita rechazo en destino de exportación y mantiene rotación del lote de 7,5 meses."
            },
            {
              id: "D3-1130-INST",
              codigo: "D-08",
              agente: "Subagente Instalaciones & BPM",
              sev: "warn",
              titulo: "Cámara fría a 7,4 °C a las 13:00 y burlete Dársena 2 desprendido 15 cm",
              meta: "Checklist Instalaciones · Puerta mal cerrada / Plagas",
              sug: "Cerrar puerta de inmediato (corregido en 8 min), emitir orden urgente por burlete Dársena 2 y reforzar control.",
              impacto: "Resguarda cadena de frío y estanqueidad de plagas ante auditoría BPM/SENASA."
            }
          ],
          equipos: [
            { eq: "EQ-01 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-02 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-03 Dársena", est: "OK", det: "Operativo" },
            { eq: "EQ-04 Zorra", est: "OK", det: "Operativo" },
            { eq: "EQ-05 Zorra", est: "Alerta", det: "Rotación 45 min por calor en controlador" }
          ],
          instalaciones: [
            { item: "01. Cámara Fría (2–8 °C)", est: "Alerta", det: "7,4 °C · corregida en 8 min (<8 °C)" },
            { item: "02. Antecámara / Geles", est: "OK", det: "Operativa" },
            { item: "03. Cuarentena / Rechazos", est: "OK", det: "Segregación OK" },
            { item: "04. Psicotrópicos / Controlados", est: "OK", det: "Sin novedades" },
            { item: "05. Control de Plagas", est: "Alerta", det: "Burlete inferior Dársena 2 desprendido 15 cm" },
            { item: "06. Pisos y Pasillos", est: "OK", det: "Despejados" },
            { item: "07. Iluminación / RF / Wi-Fi", est: "OK", det: "Operativo" },
            { item: "08. Dársenas y Niveladores", est: "OK", det: "Operativas" }
          ],
          flota: [
            { uni: "CAM-01 (Frío 2–8°C)", ruta: "AMBA Sur / La Plata (9 entregas)", prog: "15:00", est: "Armado en cámara" },
            { uni: "CAM-03 (Mediano seco)", ruta: "Retorno proveedor + 4 entregas", prog: "09:00", est: "Insumos retirados" }
          ]
        },
        "14:15": {
          dotacion: {
            supervisor: "En expedición · doble control de producto controlado y cierre",
            activos: 13,
            total: 14,
            ausentes: 1,
            detalle: "13 operarios activos · EQ-05 reincorporado tras rotación térmica",
            novedad: "Envío con producto controlado requiere doble verificación lote/serie antes de precinto; CAM-01 marca 7,6 °C en reparto."
          },
          kpisPiso: [
            { id: "pickingProd", label: "Productividad Picking", val: 36, unit: " lín/hh", sub: "Cierre sólido de jornada", est: "ok", deltaAprob: 2 },
            { id: "iraFefo", label: "Exactitud Picking (IRA/FEFO)", val: 99.8, unit: "%", sub: "Doble control aplicado", est: "ok", deltaAprob: 0.1 },
            { id: "dockToStock", label: "Dock-to-Stock", val: 40, unit: " min", sub: "Estable", est: "ok", deltaAprob: -2 },
            { id: "invCiclico", label: "Inventario Cíclico", val: 99.6, unit: "%", sub: "En meta", est: "ok", deltaAprob: 0.1 },
            { id: "cutoff", label: "Cumplimiento Cut-off", val: 97, unit: "%", sub: "Despachos en ventana", est: "ok", deltaAprob: 2 },
            { id: "frioDesvios", label: "Excursiones Frío (2–8 °C)", val: 1, unit: " alerta ruta", sub: "CAM-01 a 7,6 °C en reparto", est: "warn", deltaAprob: -1 }
          ],
          kpisEjec: [
            { id: "otif", label: "OTIF Proyectado", val: 95.2, unit: "%", sub: "Cierre semanal del simulacro", est: "ok", deltaAprob: 1.0 },
            { id: "costoLog", label: "Costo Logístico / Ventas", val: 6.0, unit: "%", sub: "En línea con objetivo", est: "ok", deltaAprob: -0.1 },
            { id: "cortoVto", label: "Corto Vencimiento (<6m)", val: 3.1, unit: "%", sub: "Sin obsolescencia", est: "ok", deltaAprob: -0.2 },
            { id: "qaLead", label: "QA Release Lead Time", val: 1.6, unit: " hs", sub: "Ágil", est: "ok", deltaAprob: -0.2 },
            { id: "rechazos", label: "Tasa Rechazos Logísticos", val: 0.7, unit: "%", sub: "Devolución 35u registrada", est: "warn", deltaAprob: -0.1 },
            { id: "bpmCapas", label: "CAPAs BPM / SENASA", val: 97, unit: "%", sub: "Doble control de producto controlado activo", est: "ok", deltaAprob: 1 }
          ],
          alertas: [
            {
              id: "D3-1415-CUSTODIA",
              codigo: "D-06",
              agente: "Agente Cumplimiento & Trazabilidad",
              sev: "crit",
              titulo: "Producto controlado con remito emitido sin doble verificación lote/serie",
              meta: "13:45 · Expedición · Custodia de controlados",
              sug: "Bloquear cierre de precinto hasta completar firma de doble verificación de lote y serie.",
              impacto: "Garantiza trazabilidad y cumplimiento normativo antes de la salida del camión."
            },
            {
              id: "D3-1415-CAM01",
              codigo: "D-09",
              agente: "Agente Flota & Distribución",
              sev: "warn",
              titulo: "CAM-01 registra 7,6 °C en reparto por aperturas múltiples de puerta",
              meta: "16:40 · Monitoreo térmico en ruta · AMBA Sur / La Plata",
              sug: "Reordenar paradas críticas de frío y reducir aperturas de puerta en reparto.",
              impacto: "Mantiene temperatura dentro de 2–8 °C hasta completar entregas."
            }
          ],
          equipos: [
            { eq: "EQ-01 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-02 Retráctil", est: "OK", det: "Operativo" },
            { eq: "EQ-03 Dársena", est: "OK", det: "Operativo" },
            { eq: "EQ-04 Zorra", est: "OK", det: "Operativo" },
            { eq: "EQ-05 Zorra", est: "OK", det: "Operativo · reincorporado" }
          ],
          instalaciones: [
            { item: "01. Cámara Fría (2–8 °C)", est: "OK", det: "4,9 °C · Estable" },
            { item: "02. Antecámara / Geles", est: "OK", det: "Operativa" },
            { item: "03. Cuarentena / Rechazos", est: "OK", det: "Segregación OK" },
            { item: "04. Psicotrópicos / Controlados", est: "Alerta", det: "Doble control lote/serie requerido" },
            { item: "05. Control de Plagas", est: "Alerta", det: "Orden urgente burlete Dársena 2" },
            { item: "06. Pisos y Pasillos", est: "OK", det: "Despejados" },
            { item: "07. Iluminación / RF / Wi-Fi", est: "OK", det: "Operativo" },
            { item: "08. Dársenas y Niveladores", est: "OK", det: "Operativas" }
          ],
          flota: [
            { uni: "CAM-01 (Frío 2–8°C)", ruta: "AMBA Sur / La Plata (9 entregas)", prog: "15:00", est: "Alerta 7,6 °C en reparto" },
            { uni: "CAM-03 (Mediano seco)", ruta: "Retorno proveedor + 4 entregas", prog: "09:00", est: "Completado" }
          ]
        }
      }
    };








