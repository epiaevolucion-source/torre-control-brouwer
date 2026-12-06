let state = JSON.parse(JSON.stringify(INITIAL_STATE));
let currentUser = null;

function authenticateAccess(userId, key) {
  const account = ACCESS_USERS.find(user =>
    user.id === userId && user.key === String(key).trim().toUpperCase()
  );
  if (!account) return null;

  currentUser = { name: account.name, role: account.role, view: account.view };
  state = JSON.parse(JSON.stringify(INITIAL_STATE));
  state.vista = currentUser.view;
  return currentUser;
}

function closeSession() {
  currentUser = null;
  state = JSON.parse(JSON.stringify(INITIAL_STATE));
}

function getCurrentScenario() {
  return DATA[state.dia][state.corte];
}

function computeKpis(esc) {
  const baseList = state.vista === "piso" ? esc.kpisPiso : esc.kpisEjec;
  const approved = esc.alertas.filter(a => state.decisiones[a.id] === "aprobada");
  const factor = approved.length;

  return baseList.map(k => {
    let value = Number(k.val);
    let deltaText = "";
    if (factor > 0 && typeof k.deltaAprob === "number" && k.deltaAprob !== 0) {
      const change = Number((k.deltaAprob * Math.min(factor, 1.5)).toFixed(2));
      value = Number((value + change).toFixed(2));
      if (k.id === "frioDesvios") value = Math.max(0, Math.round(value));
      const sign = change > 0 ? "+" : "";
      deltaText = `Ajuste por decisión aprobada: ${sign}${change}${k.unit}`;
    }
    const formatted = Number.isInteger(value) ? `${value}${k.unit}` : `${value.toFixed(1).replace(".", ",")}${k.unit}`;
    const effectiveStatus = factor > 0 && k.est === "crit" ? "warn" : k.est;
    const objetivo = KPI_TARGETS[state.vista][k.id] || "No definida en el simulacro";
    return { ...k, displayVal: formatted, estEfectivo: effectiveStatus, deltaText, objetivo };
  });
}

function badge(est) {
  if (est === "ok" || est === "OK") return `<span class="badge b-ok">OK</span>`;
  if (est === "crit" || est === "Crítico") return `<span class="badge b-crit">CRÍTICO</span>`;
  return `<span class="badge b-warn">ALERTA</span>`;
}

function setManagerFollowUp(id, action) {
  if (!currentUser || currentUser.view !== "ejecutiva") return;
  state.seguimientoGerencial[id] = action;
}
function resetSimulation() {
  const selectedView = currentUser ? currentUser.view : INITIAL_STATE.vista;
  state = JSON.parse(JSON.stringify(INITIAL_STATE));
  state.vista = selectedView;
}




