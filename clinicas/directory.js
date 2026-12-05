const status = document.querySelector("#status");
const results = document.querySelector("#results");
const input = document.querySelector("#query");
const map = window.L?.map("map", { scrollWheelZoom: false }).setView([39.6, -8], 6);
if (map) L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
const markers = map && L.layerGroup().addTo(map);
let clinics = [];
let locationPoint;
let loadFailed = false;
let loaded = false;
const normalize = value => String(value ?? "").normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();
const rad = degrees => degrees * Math.PI / 180;

function distance(clinic) {
  const [lat, lon] = locationPoint;
  const a = Math.sin(rad(clinic.latitude - lat) / 2) ** 2 +
    Math.cos(rad(lat)) * Math.cos(rad(clinic.latitude)) * Math.sin(rad(clinic.longitude - lon) / 2) ** 2;
  return 12742 * Math.asin(Math.sqrt(Math.min(1, a)));
}

function element(tag, value, className) {
  const node = document.createElement(tag);
  node.textContent = value;
  if (className) node.className = className;
  return node;
}

function httpsUrl(value) {
  try { const url = new URL(value); return url.protocol === "https:" ? url.href : null; }
  catch { return null; }
}

function link(text, href, className) {
  const node = element("a", text, className);
  node.href = href;
  return node;
}

function render() {
  const words = normalize(input.value).trim().split(/\s+/).filter(Boolean);
  const visible = clinics.filter(clinic => {
    const searchable = normalize([clinic.name, clinic.city, clinic.postalCode, clinic.address, ...clinic.services].join(" "));
    return words.every(word => searchable.includes(word));
  }).sort((a, b) => {
    const proximity = locationPoint ? Math.floor(distance(a)) - Math.floor(distance(b)) : 0;
    return proximity || Number(b.usesAql) - Number(a.usesAql) ||
      (locationPoint ? distance(a) - distance(b) : a.name.localeCompare(b.name, "pt"));
  });
  status.textContent = loadFailed ? "Não foi possível carregar as clínicas. Atualize a página para tentar novamente."
    : !loaded ? "A carregar clínicas…"
    : visible.length === 0 ? "Nenhuma clínica encontrada."
    : visible.length === 1 ? "1 clínica encontrada" : `${visible.length} clínicas encontradas`;
  results.replaceChildren();
  markers?.clearLayers();
  for (const clinic of visible) {
    const card = element("article", "");
    if (clinic.usesAql) card.classList.add("aql-clinic");
    const photo = httpsUrl(clinic.photo);
    if (photo) {
      const image = element("img", "");
      image.src = photo;
      image.alt = "";
      image.loading = "lazy";
      card.append(image);
    }
    const address = [clinic.address, clinic.postalCode, clinic.city].filter(Boolean).join(", ");
    card.append(element("h2", clinic.name), element("p", address));
    if (locationPoint) card.append(element("p", new Intl.NumberFormat("pt-PT", { maximumFractionDigits: 1 }).format(distance(clinic)) + " km", "tags"));
    if (clinic.description) card.append(element("p", clinic.description));
    if (clinic.services.length) card.append(element("p", clinic.services.join(" · "), "tags"));
    const actions = element("div", "", "actions");
    if (clinic.phone) actions.append(link(clinic.phone, "tel:" + clinic.phone.replace(/[^+\d]/g, "")));
    const website = httpsUrl(clinic.website);
    const booking = httpsUrl(clinic.booking);
    if (website) actions.append(link("Website", website));
    if (booking) actions.append(link("Marcar consulta", booking, "book"));
    if (map) {
      const point = [clinic.latitude, clinic.longitude];
      const icon = L.divIcon({ className: "", html: clinic.usesAql ? '<span class="pin">AQL</span>' : '<span class="pin">•</span>', iconSize: [34, 34] });
      const marker = L.marker(point, { icon, title: clinic.name }).addTo(markers);
      const popup = element("div", "");
      popup.append(element("strong", clinic.name), element("p", address));
      if (booking) popup.append(link("Marcar consulta", booking));
      marker.bindPopup(popup);
      const locate = element("button", "Ver no mapa", "link-button");
      locate.addEventListener("click", () => { map.setView(point, 15); marker.openPopup(); map.getContainer().scrollIntoView({ block: "nearest" }); });
      actions.append(locate);
    }
    card.append(actions);
    results.append(card);
  }
  if (map && visible.length) {
    map.fitBounds(visible.map(clinic => [clinic.latitude, clinic.longitude]), { padding: [40, 40], maxZoom: 14 });
  }
}

input.addEventListener("input", render);
document.querySelector("#near").addEventListener("click", () => {
  if (!navigator.geolocation) { status.textContent = "Pesquise pela sua localidade ou código postal."; return; }
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    locationPoint = [coords.latitude, coords.longitude];
    render();
  }, () => { status.textContent = "Localização indisponível. Pesquise pela sua localidade ou código postal."; }, { timeout: 8000 });
});

fetch("https://djeijlkqypvaznmlvtxe.supabase.co/functions/v1/server/clinic-directory")
  .then(response => { if (!response.ok) throw Error(); return response.json(); })
  .then(data => { clinics = data.clinics.filter(c => Number.isFinite(c.latitude) && Number.isFinite(c.longitude)); })
  .catch(() => { loadFailed = true; })
  .finally(() => { loaded = true; render(); });
