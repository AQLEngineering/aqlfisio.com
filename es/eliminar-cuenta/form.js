const form = document.querySelector("#deletion-request");
const status = document.querySelector("#request-status");
const button = form.querySelector("button");
const type = form.elements.namedItem("type");
const clinic = form.elements.namedItem("clinic");
const clinicLabel = document.querySelector("#clinic-label");
const endpoint = "https://djeijlkqypvaznmlvtxe.supabase.co/functions/v1/fisio-account-deletion";

function syncClinic() {
  clinic.required = type.value === "clinic";
  clinicLabel.textContent = clinic.required ? "Nombre de la clínica" : "Nombre de la clínica (si procede)";
}

function showStatus(message, state) {
  status.textContent = message;
  status.dataset.state = state;
}

type.addEventListener("change", syncClinic);
form.addEventListener("submit", async event => {
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  showStatus("Enviando la solicitud…", "pending");
  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(Object.fromEntries(new FormData(form))),
      signal: AbortSignal.timeout(35000),
    });
    await response.json();
    if (!response.ok) {
      showStatus("No se ha podido enviar la solicitud. Comprueba los datos o escribe a geral@aqlfisio.com.", "error");
    } else {
      showStatus("Solicitud recibida. Revisaremos tu identidad antes de tramitarla.", "success");
      form.reset();
      syncClinic();
    }
  } catch {
    showStatus("No se ha podido confirmar el envío. Inténtalo más tarde o escribe a geral@aqlfisio.com.", "error");
  } finally {
    button.disabled = false;
    status.focus();
  }
});
syncClinic();
form.hidden = false;
