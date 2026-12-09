function render() {
      const appRoot = document.getElementById("app");
      const tabs = `
        <nav class="dashboard-tabs" aria-label="Vistas del tablero">
          <button type="button" class="dashboard-tab ${state.panel === "operativa" ? "active" : ""}" aria-pressed="${state.panel === "operativa"}" onclick="openDashboardPanel('operativa')">Vista operativa</button>
          <button type="button" class="dashboard-tab ${state.panel === "mensual" ? "active" : ""}" aria-pressed="${state.panel === "mensual"}" onclick="openDashboardPanel('mensual')">Impacto mensual</button>
        </nav>`;
      document.getElementById("simulation-controls").hidden = state.panel === "mensual";
      if (state.panel === "mensual") {
        const productivityGain = ((SLOTTING_IMPACT_BASE.targetProductivity / SLOTTING_IMPACT_BASE.baselineProductivity - 1) * 100).toFixed(1).replace(".", ",");
        const hoursReduction = ((1 - SLOTTING_IMPACT_BASE.baselineProductivity / SLOTTING_IMPACT_BASE.targetProductivity) * 100).toFixed(1).replace(".", ",");
        appRoot.innerHTML = `${tabs}
          <section class="card monthly-dashboard" aria-labelledby="monthly-title">
            <div class="slotting-header"><div><p class="slotting-eyebrow">PROYECCIÓN DE SIMULACIÓN · NO ES CIERRE REAL</p><h2 id="monthly-title">Impacto mensual del piloto de slotting</h2></div><span class="badge b-info">CORTE MENSUAL</span></div>
            <p class="slotting-intro">Toma la brecha del peor corte del simulacro de 3 días frente al objetivo. Ingresá el volumen mensual y el costo hora-hombre para estimar el valor potencial.</p>
            <div class="monthly-gap-grid">
              <article class="monthly-gap"><span>Productividad de picking</span><strong>${SLOTTING_IMPACT_BASE.baselineProductivity} → ${SLOTTING_IMPACT_BASE.targetProductivity} lín/hh</strong><b>+${productivityGain}% líneas por hora-hombre</b></article>
              <article class="monthly-gap"><span>Horas para el mismo volumen</span><strong>${hoursReduction}% menos</strong><b>Si se sostiene el objetivo de ${SLOTTING_IMPACT_BASE.targetProductivity} lín/hh</b></article>
              <article class="monthly-gap"><span>Cut-off</span><strong>${SLOTTING_IMPACT_BASE.baselineCutoff}% → ${SLOTTING_IMPACT_BASE.targetCutoff}%</strong><b>Brecha: +${SLOTTING_IMPACT_BASE.targetCutoff - SLOTTING_IMPACT_BASE.baselineCutoff} puntos</b></article>
              <article class="monthly-gap"><span>IRA / FEFO</span><strong>${String(SLOTTING_IMPACT_BASE.baselineFefo).replace(".", ",")}% → &gt;${String(SLOTTING_IMPACT_BASE.targetFefo).replace(".", ",")}%</strong><b>Brecha: &gt;0,5 puntos</b></article>
            </div>
            <div class="monthly-calculator">
              <div><p class="slotting-eyebrow">ESTIMACIÓN ECONÓMICA CON TUS DATOS</p><h3>Proyección de ahorro bruto mensual</h3><p>Sin volumen mensual ni costo de hora-hombre del depósito, no se asigna un monto en pesos.</p></div>
              <div class="monthly-fields">
                <label for="monthly-period">Mes del corte<input id="monthly-period" type="month" value="${state.monthlyInputs.period}" onchange="updateMonthlyInput('period', this.value)" /></label>
                <label for="monthly-lines">Líneas de picking del mes<input id="monthly-lines" type="number" min="0" step="1" inputmode="numeric" placeholder="Ej.: 12000" value="${state.monthlyInputs.lines}" oninput="updateMonthlyInput('lines', this.value)" /></label>
                <label for="monthly-cost">Costo total por hora-hombre (ARS)<input id="monthly-cost" type="number" min="0" step="0.01" inputmode="decimal" placeholder="Ingresar costo real" value="${state.monthlyInputs.costPerHour}" oninput="updateMonthlyInput('costPerHour', this.value)" /></label>
              </div>
              <div class="monthly-result" aria-live="polite">
                <div><span>Horas potencialmente liberadas</span><strong id="monthly-hours-saved">Completá volumen mensual</strong></div>
                <div><span>Ahorro bruto teórico</span><strong id="monthly-money-saved">Completá volumen y costo hora</strong></div>
                <small>Fórmula: (líneas ÷ 27 − líneas ÷ 35) × costo hora-hombre. Supone que se alcanza y sostiene el objetivo.</small>
              </div>
            </div>
            <p class="muted-note monthly-caveat">La simulación no mide metros recorridos, costo laboral ni volumen mensual, y no demuestra que el slotting por sí solo genere estas mejoras. Confirmar con un piloto antes/después; el cálculo no contempla costos de implementación ni otros ahorros.</p>
          </section>`;
        calculateMonthlyImpact();
        return;
      }
      const esc = DATA[state.dia][state.corte];
      const kpis = computeKpis(esc);

      const kpiHtml = kpis.map(k => `
        <div class="card kpi-card">
          <div class="kpi-top">
            <span class="kpi-label">${k.label}</span>
            ${badge(k.estEfectivo)}
          </div>
          <div class="kpi-val">${k.displayVal}</div>
          <div class="kpi-objective"><span>Objetivo</span><strong class="${k.objetivo === "No definida en el simulacro" ? "unspecified" : ""}">${k.objetivo}</strong></div>
          <div class="kpi-sub">${k.sub}</div>
          ${k.deltaText ? `<div class="kpi-delta">${k.deltaText}</div>` : ""}
        </div>
      `).join("");

      const alertasHtml = esc.alertas.map(a => {
        if (state.vista === "piso") {
          const decision = state.decisiones[a.id] || "pendiente";
          const statusBadge =
            decision === "aprobada" ? `<span class="badge b-ok">APROBADA</span>` :
            decision === "pospuesta" ? `<span class="badge b-info">POSPUESTA</span>` :
            decision === "descartada" ? `<span class="badge b-mut">DESCARTADA</span>` :
            `<span class="badge ${a.sev === "crit" ? "b-crit" : "b-warn"}">${a.codigo} · PENDIENTE</span>`;
          return `
            <div class="alert-card ${a.sev === "crit" ? "crit" : ""} ${decision}">
              <div class="alert-head"><span>${a.titulo}</span>${statusBadge}</div>
              <div class="alert-meta">${a.agente} · ${a.meta}</div>
              <div class="alert-body"><strong>Recomendación operativa:</strong> ${a.sug}</div>
              <div class="alert-meta"><strong>Impacto esperado:</strong> ${a.impacto}</div>
              <div class="alert-actions">
                <button class="act-btn act-approve" onclick="decide('${a.id}','aprobada')">Aprobar</button>
                <button class="act-btn act-postpone" onclick="decide('${a.id}','pospuesta')">Posponer</button>
                <button class="act-btn act-discard" onclick="decide('${a.id}','descartada')">Descartar</button>
              </div>
            </div>`;
        }

        const followUp = state.seguimientoGerencial[a.id] || "";
        const followUpLabels = {
          plan: "PLAN SOLICITADO A JEFATURA",
          escalar: "ELEVADO A DIRECCIÓN",
          monitorear: "EN MONITOREO"
        };
        const followUpBadge = followUp
          ? `<span class="badge b-info">${followUpLabels[followUp]}</span>`
          : `<span class="badge ${a.sev === "crit" ? "b-crit" : "b-warn"}">${a.codigo} · PENDIENTE DE SEGUIMIENTO</span>`;
        return `
          <div class="alert-card ${a.sev === "crit" ? "crit" : ""} ${followUp}">
            <div class="alert-head"><span>${a.titulo}</span>${followUpBadge}</div>
            <div class="alert-meta">${a.agente} · ${a.meta}</div>
            <div class="alert-body"><strong>Riesgo / impacto:</strong> ${a.impacto}</div>
            <div class="alert-meta"><strong>Acción operativa sugerida a Jefatura:</strong> ${a.sug}</div>
            <div class="manager-actions-label">Seguimiento gerencial</div>
            <div class="alert-actions manager-actions">
              <button class="act-btn act-manager ${followUp === "plan" ? "active" : ""}" onclick="manageAlert('${a.id}','plan')">Solicitar plan a Jefatura</button>
              <button class="act-btn act-manager ${followUp === "escalar" ? "active" : ""}" onclick="manageAlert('${a.id}','escalar')">Elevar a Dirección</button>
              <button class="act-btn act-manager ${followUp === "monitorear" ? "active" : ""}" onclick="manageAlert('${a.id}','monitorear')">Monitorear</button>
            </div>
          </div>`;
      }).join("");
      const eqRows = esc.equipos.map(e => `
        <tr>
          <td><strong>${e.eq}</strong></td>
          <td>${badge(e.est)}</td>
          <td>${e.det}</td>
        </tr>
      `).join("");

      const instRows = esc.instalaciones.map(i => `
        <tr>
          <td>${i.item}</td>
          <td>${badge(i.est)}</td>
          <td>${i.det}</td>
        </tr>
      `).join("");

      const flotaRows = esc.flota.map(f => `
        <tr>
          <td><strong>${f.uni}</strong></td>
          <td>${f.ruta}</td>
          <td>${f.prog}</td>
          <td>${f.est}</td>
        </tr>
      `).join("");

      const vistaTitulo = state.vista === "piso"
        ? "Alertas y acciones operativas — Jefatura / Supervisión"
        : "Riesgos y seguimiento ejecutivo — Gerencia de Operaciones";
      const criticalCount = esc.alertas.filter(a => a.sev === "crit").length;
      const followUpCount = esc.alertas.filter(a => state.seguimientoGerencial[a.id]).length;
      const summaryPanel = state.vista === "piso"
        ? `<div class="card">
            <h2>Dotación y Supervisión — Día ${state.dia} (${state.corte})</h2>
            <p><strong>Supervisor:</strong> ${esc.dotacion.supervisor}</p>
            <p><strong>Operarios:</strong> ${esc.dotacion.activos} activos de ${esc.dotacion.total} (Ausentes: ${esc.dotacion.ausentes})</p>
            <p class="muted-note">${esc.dotacion.detalle}</p>
            <p class="muted-note"><strong>Novedad del corte:</strong> ${esc.dotacion.novedad}</p>
          </div>`
        : `<div class="card executive-summary">
            <h2>Exposición del corte — Día ${state.dia} (${state.corte})</h2>
            <div class="executive-counts">
              <div><strong>${esc.alertas.length}</strong><span>Alertas del corte</span></div>
              <div><strong>${criticalCount}</strong><span>Críticas</span></div>
              <div><strong>${followUpCount}</strong><span>Con seguimiento gerencial</span></div>
            </div>
            <p class="muted-note">Las respuestas operativas quedan en Jefatura/Supervisión. Desde esta vista se registra seguimiento, pedido de plan o escalamiento.</p>
          </div>`;
      const detailPanel = state.vista === "piso"
        ? `<div class="two-col">
            <div class="card">
              <h3>Mantenimiento de Equipos (Autoelevadores / Zorras)</h3>
              <table><thead><tr><th>Equipo</th><th>Estado</th><th>Detalle</th></tr></thead><tbody>${eqRows}</tbody></table>
            </div>
            <div class="card">
              <h3>Flota y Control de Rutas</h3>
              <table><thead><tr><th>Unidad</th><th>Ruta</th><th>Prog.</th><th>Estado</th></tr></thead><tbody>${flotaRows}</tbody></table>
            </div>
          </div>
          <div class="card">
            <h3>Checklist Diario de Estado de Instalaciones (BPM / SENASA / Seguridad)</h3>
            <div class="scroll-box"><table><thead><tr><th>Punto de Control</th><th>Estado</th><th>Observación del Corte</th></tr></thead><tbody>${instRows}</tbody></table></div>
          </div>`
        : `<div class="card executive-note">
            <h3>Alcance de la gestión</h3>
            <p>Mariano sigue los indicadores y riesgos del corte, solicita planes a Jefatura o eleva temas a Dirección. Las tareas de dotación, equipos e instalaciones se resuelven en la vista operativa.</p>
          </div>`;

      const slottingPlan = SLOTTING_PLAN[state.vista === "piso" ? "piso" : "ejecutiva"];
      const slottingStepsHtml = slottingPlan.steps.map((step, index) => `
        <div class="slotting-step">
          <span class="slotting-step-index">${String(index + 1).padStart(2, "0")}</span>
          <div><h3>${step.title}</h3><p>${step.detail}</p></div>
        </div>
      `).join("");
      const slottingTargetsHtml = SLOTTING_TARGETS.map(target => `
        <span><strong>${target.label}</strong>${target.value}</span>
      `).join("");
      const slottingImpactHtml = SLOTTING_IMPACT.map(impact => `
        <div class="slotting-impact-item">
          <span>${impact.label}</span>
          <strong>${impact.observed} <b aria-hidden="true">→</b> ${impact.target}</strong>
          <small>${impact.gap}</small>
        </div>
      `).join("");
      const slottingActionHtml = state.vista === "piso"
        ? state.slottingOrderIssued
          ? `<p class="slotting-action-status" role="status">Orden simulada emitida. Completar zona y destinos validados antes de mover mercadería.</p>`
          : `<button class="btn-slotting" type="button" onclick="manageSlotting('emitir')">Emitir orden simulada a los operarios</button>`
        : state.slottingRequested
          ? `<p class="slotting-action-status" role="status">Solicitud ejecutiva registrada para que Jefatura prepare y ejecute el piloto.</p>`
          : `<button class="btn-slotting" type="button" onclick="manageSlotting('solicitar')">Solicitar ejecución del piloto a Jefatura</button>`;
      const slottingPanel = `
        <section class="card slotting-plan ${state.vista === "piso" ? "role-piso" : "role-ejecutiva"}" aria-labelledby="slotting-title">
          <div class="slotting-header">
            <div><p class="slotting-eyebrow">PROPUESTA SIMULADA · ${slottingPlan.executive ? "SEGUIMIENTO EJECUTIVO" : "ACCIÓN OPERATIVA"}</p><h2 id="slotting-title">${slottingPlan.title}</h2></div>
            <span class="badge b-info">${slottingPlan.executive ? "DECISIÓN EJECUTIVA" : state.slottingOrderIssued ? "ORDEN EMITIDA" : "LISTA PARA ORDENAR"}</span>
          </div>
          <p class="slotting-intro">${slottingPlan.intro}</p>
          <div class="slotting-grid">${slottingStepsHtml}</div>
          <div class="slotting-impact">
            <h3>Mejora potencial según las brechas del simulacro</h3>
            <p class="slotting-impact-caption">Peor corte registrado frente al objetivo de referencia; no es una promesa ni un resultado atribuible solo al slotting.</p>
            <div class="slotting-impact-grid">${slottingImpactHtml}</div>
          </div>
          <div class="slotting-targets"><span class="slotting-target-label">Objetivos de referencia para revisar el piloto</span>${slottingTargetsHtml}</div>
          <div class="slotting-actions">${slottingActionHtml}</div>
          <p class="muted-note slotting-note">${slottingPlan.note}</p>
        </section>`;

      appRoot.innerHTML = `${tabs}
        <p class="kpi-target-note">Objetivos de referencia del simulacro; no son metas oficiales de la compañía.</p>
        <div class="grid-6 ${state.vista === "piso" ? "role-piso" : "role-ejecutiva"}">${kpiHtml}</div>
        ${slottingPanel}
        <div class="two-col">
          <div class="card">
            <h2>${vistaTitulo}</h2>
            ${state.vista === "ejecutiva" ? `<p class="muted-note">Seguimiento gerencial: las decisiones operativas se mantienen en Jefatura/Supervisión.</p>` : ""}
            ${alertasHtml || "<p>Sin alertas activas en este corte.</p>"}
          </div>
          ${summaryPanel}
        </div>
        ${detailPanel}
      `;
    }

window.decide = function(id, accion) {
  if (!currentUser || currentUser.view !== "piso") return;
  state.decisiones[id] = accion;
  render();
};

window.manageAlert = function(id, action) {
  setManagerFollowUp(id, action);
  render();
};

window.manageSlotting = function(action) {
  if (!currentUser) return;
  if (action === "emitir" && currentUser.view === "piso") state.slottingOrderIssued = true;
  if (action === "solicitar" && currentUser.view === "ejecutiva") state.slottingRequested = true;
  render();
};

window.openDashboardPanel = function(panel) {
  state.panel = panel === "mensual" ? "mensual" : "operativa";
  render();
};

window.updateMonthlyInput = function(field, value) {
  if (!currentUser || !["period", "lines", "costPerHour"].includes(field)) return;
  state.monthlyInputs[field] = value;
  calculateMonthlyImpact();
};

function calculateMonthlyImpact() {
  const hoursOutput = document.getElementById("monthly-hours-saved");
  const moneyOutput = document.getElementById("monthly-money-saved");
  if (!hoursOutput || !moneyOutput) return;

  const lines = Number(state.monthlyInputs.lines);
  const hourlyCost = Number(state.monthlyInputs.costPerHour);
  if (!Number.isFinite(lines) || lines <= 0) {
    hoursOutput.textContent = "Completá volumen mensual";
    moneyOutput.textContent = "Completá volumen y costo hora";
    return;
  }

  const hoursSaved = lines / SLOTTING_IMPACT_BASE.baselineProductivity - lines / SLOTTING_IMPACT_BASE.targetProductivity;
  hoursOutput.textContent = `${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 }).format(hoursSaved)} h/mes`;
  moneyOutput.textContent = Number.isFinite(hourlyCost) && hourlyCost > 0
    ? new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS", maximumFractionDigits: 0 }).format(hoursSaved * hourlyCost)
    : "Ingresá el costo real por hora";
}

function showDashboard(user) {
  document.getElementById("login-screen").hidden = true;
  document.getElementById("app").hidden = false;
  document.getElementById("simulation-controls").hidden = false;
  document.getElementById("account-controls").hidden = false;
  document.getElementById("current-user").textContent = `${user.name} · ${user.role}`;
  document.getElementById("login-message").textContent = "";
  document.getElementById("access-key").value = "";
  document.getElementById("access-user").value = "";
  render();
}

document.getElementById("login-form").addEventListener("submit", event => {
  event.preventDefault();
  const user = authenticateAccess(document.getElementById("access-user").value, document.getElementById("access-key").value);
  if (!user) {
    document.getElementById("login-message").textContent = "Usuario o clave incorrectos. Revisá los datos e intentá otra vez.";
    return;
  }
  showDashboard(user);
});

document.getElementById("btn-logout").addEventListener("click", () => {
  closeSession();
  document.getElementById("app").hidden = true;
  document.getElementById("app").innerHTML = "";
  document.getElementById("simulation-controls").hidden = true;
  document.getElementById("account-controls").hidden = true;
  document.getElementById("login-screen").hidden = false;
  document.getElementById("access-key").value = "";
  document.getElementById("access-user").value = "";
  document.getElementById("login-message").textContent = "";
  document.getElementById("access-user").focus();
});

document.querySelectorAll("#dia-group button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#dia-group button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.dia = Number(btn.dataset.dia);
    render();
  });
});

document.querySelectorAll("#corte-group button").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("#corte-group button").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    state.corte = btn.dataset.corte;
    render();
  });
});

document.getElementById("btn-reset").addEventListener("click", () => {
  resetSimulation();
  document.querySelectorAll("#dia-group button").forEach((b, i) => b.classList.toggle("active", i === 0));
  document.querySelectorAll("#corte-group button").forEach((b, i) => b.classList.toggle("active", i === 0));
  render();
});








