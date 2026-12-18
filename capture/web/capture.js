const householdInput = document.querySelector("#household");
const banner = document.querySelector("#banner");
const status = document.querySelector("#status");
const result = document.querySelector("#result");
const photoInput = document.querySelector("#photo");
const audioInput = document.querySelector("#audio");
const recordButton = document.querySelector("#record");

let health = { stock: "unconfigured", fake: false };
let recorder = null;
let recorded = null;

const healthResponse = await fetch("/api/capture/health");
health = await healthResponse.json();
if (health.fake) {
  showBanner("Lokale Attrappe. Es geht kein Bild und kein Ton an Mistral.");
} else if (!health.aiConfigured) {
  showBanner("Auf dem Server fehlt MISTRAL_API_KEY. Der Schlüssel bleibt dort und kommt nicht ins Repository.");
} else {
  showBanner("Auswertung läuft über Mistral in der EU. Im Mistral-Arbeitsbereich muss Training mit API-Daten aus sein.");
}

document.querySelector("#photo-send").addEventListener("click", () => sendFile("/api/capture/photo", photoInput.files?.[0]));
document.querySelector("#audio-send").addEventListener("click", () => {
  const file = recorded ?? audioInput.files?.[0];
  sendFile("/api/capture/dictation", file);
});
recordButton.addEventListener("click", toggleRecording);

async function sendFile(path, file) {
  if (!file) {
    setStatus("Bitte eine Datei wählen.");
    return;
  }
  const body = new FormData();
  body.set("householdId", householdInput.value.trim());
  body.set("file", file, file.name);
  setStatus("Wird ausgewertet …");
  result.hidden = true;
  const response = await fetch(path, { method: "POST", body });
  const payload = await response.json().catch(() => ({ error: "capture_failed" }));
  if (!response.ok) {
    setStatus(messageFor(payload.error));
    return;
  }
  if (!payload.items?.length) {
    setStatus("Nichts erkannt. Bitte erneut versuchen.");
    return;
  }
  if (!payload.needsConfirmation) {
    await commit(payload.source, payload.items, "Ohne Rückfrage übernommen.");
    return;
  }
  renderConfirm(payload);
}

function renderConfirm(draft) {
  setStatus("Bitte prüfen. Etwas war unklar.");
  result.hidden = false;
  result.replaceChildren();
  const heading = document.createElement("h2");
  heading.textContent = "Prüfen";
  result.append(heading);
  if (draft.transcript) {
    const transcript = document.createElement("p");
    transcript.textContent = `Gesagt: ${draft.transcript}`;
    result.append(transcript);
  }
  const form = document.createElement("form");
  draft.items.forEach((item, index) => form.append(itemFields(item, index, draft.source)));
  const save = document.createElement("button");
  save.type = "submit";
  save.textContent = "Übernehmen";
  form.append(save);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    const items = [...form.querySelectorAll(".item")].map(readItem);
    await commit(draft.source, items, "Übernommen.");
  });
  result.append(form);
}

function itemFields(item, index, source) {
  const wrap = document.createElement("fieldset");
  wrap.className = "item";
  const legend = document.createElement("legend");
  legend.textContent = `Position ${index + 1}`;
  wrap.append(legend);
  wrap.append(field("Name", "name", item.name, "text"));
  wrap.append(field("Menge", "label", item.amount?.label ?? "", "text"));
  const dateField = field("Mindesthaltbarkeit", "bestBefore", item.bestBefore ?? "", "date");
  if (source === "photo") dateField.querySelector("input").required = true;
  wrap.append(dateField);
  wrap.dataset.confidence = String(item.confidence ?? 0);
  wrap.dataset.uncertain = (item.uncertainFields ?? []).join(",");
  wrap.dataset.quantity = item.amount?.quantity ?? "";
  wrap.dataset.unit = item.amount?.unit ?? "";
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "secondary";
  remove.textContent = "Entfernen";
  remove.addEventListener("click", () => wrap.remove());
  wrap.append(remove);
  return wrap;
}

function field(labelText, name, value, type) {
  const label = document.createElement("label");
  label.textContent = labelText;
  const input = document.createElement("input");
  input.name = name;
  input.type = type;
  input.value = value;
  if (name === "name") input.required = true;
  label.append(input);
  return label;
}

function readItem(node) {
  const value = (name) => node.querySelector(`[name="${name}"]`).value.trim();
  const uncertain = node.dataset.uncertain ? node.dataset.uncertain.split(",").filter(Boolean) : [];
  const quantity = node.dataset.quantity === "" ? null : Number(node.dataset.quantity);
  return {
    name: value("name"),
    amount: {
      quantity: Number.isFinite(quantity) ? quantity : null,
      unit: node.dataset.unit || null,
      label: value("label"),
    },
    bestBefore: value("bestBefore") || null,
    confidence: Number(node.dataset.confidence || 0),
    uncertainFields: uncertain,
  };
}

async function commit(source, items, lead) {
  const response = await fetch("/api/capture/commit", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ householdId: householdInput.value.trim(), source, items }),
  });
  const payload = await response.json().catch(() => ({ error: "capture_failed" }));
  if (!response.ok) {
    setStatus(messageFor(payload.error));
    return;
  }
  const stockNote =
    health.stock === "configured"
      ? " In dieser Sitzung gemerkt. Den dauerhaften Bestand schließt der Haushalt an."
      : " Der Haushaltsbestand ist noch nicht angeschlossen.";
  setStatus(lead + stockNote);
  result.hidden = false;
  result.replaceChildren();
  const heading = document.createElement("h2");
  heading.textContent = "Übernommen";
  result.append(heading);
  for (const item of payload.items) {
    const row = document.createElement("p");
    row.className = "item";
    const date = item.bestBefore ? `, MHD ${item.bestBefore}` : "";
    row.textContent = `${item.name}, ${item.amount.label || "ohne Menge"}${date}`;
    result.append(row);
  }
}

async function toggleRecording() {
  if (recorder && recorder.state === "recording") {
    recorder.stop();
    recordButton.textContent = "Aufnahme starten";
    return;
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  recorded = null;
  recorder = new MediaRecorder(stream);
  const parts = [];
  recorder.addEventListener("dataavailable", (event) => {
    if (event.data.size > 0) parts.push(event.data);
  });
  recorder.addEventListener("stop", () => {
    stream.getTracks().forEach((track) => track.stop());
    recorded = new File(parts, "aufnahme.webm", { type: recorder.mimeType || "audio/webm" });
    setStatus("Aufnahme liegt bereit.");
  });
  recorder.start();
  recordButton.textContent = "Aufnahme stoppen";
  setStatus("Aufnahme läuft.");
}

function showBanner(text) {
  banner.hidden = false;
  banner.textContent = text;
}

function setStatus(text) {
  status.textContent = text;
}

function messageFor(code) {
  const messages = {
    ai_not_included: "Foto und Diktat gibt es in der Probe und im Abo.",
    missing_key: "Auf dem Server fehlt MISTRAL_API_KEY.",
    household_required: "Der Haushalt fehlt.",
    file_required: "Die Datei fehlt.",
    unsupported_type: "Dieser Dateityp geht nicht.",
    file_size: "Die Datei ist zu groß oder leer.",
    mistral: "Mistral hat nicht geantwortet. Es wurde nichts gespeichert.",
    invalid_model_json: "Die Antwort war nicht brauchbar. Bitte erneut versuchen.",
    photo_best_before_required: "Beim Foto braucht es ein Mindesthaltbarkeitsdatum.",
    item_name_required: "Jede Position braucht einen Namen.",
    stock_not_configured: "Der Haushaltsbestand ist noch nicht angeschlossen.",
  };
  return messages[code] ?? "Das hat nicht geklappt.";
}
