const status = document.querySelector("#status");
const results = document.querySelector("#results");
const input = document.querySelector("#query");
const map = window.L?.map("map", { scrollWheelZoom: false }).setView([39.6, -8], 6);
if (map) L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
  maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
}).addTo(map);
const markers = map && L.layerGroup().addTo(map);
const nearbyMarkers = map && L.layerGroup().addTo(map);
const areaButton = document.querySelector("#search-area");
const mapStatus = document.querySelector("#map-status");
const areaCache = new Map();
let nearby = [];
let areaRequest;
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

function renderNearby(words) {
  nearbyMarkers?.clearLayers();
  for (const place of nearby) {
    const name = normalize(place.name);
    if (!words.every(word => name.includes(word))) continue;
    if (clinics.some(clinic => clinic.usesAql && normalize(clinic.name).trim() === name &&
      map.distance([clinic.latitude, clinic.longitude], place.point) < 150)) continue;

    const icon = L.divIcon({ className: "", html: '<span class="nearby-pin"></span>', iconSize: [18, 18] });
    L.marker(place.point, { icon, title: place.name }).addTo(nearbyMarkers)
      .bindPopup(element("strong", place.name));
  }
}

function areaBounds() {
  if (!map || map.getZoom() < 12) return null;
  const bounds = map.getBounds();
  const coordinates = [bounds.getSouth(), bounds.getWest(), bounds.getNorth(), bounds.getEast()];
  const [south, west, north, east] = coordinates;
  if (south < -90 || north > 90 || west < -180 || east > 180 || north - south > 0.6 || east - west > 0.8) return null;
  return coordinates.map(value => value.toFixed(5)).join(",");
}

async function searchArea() {
  const bounds = areaBounds();
  if (!bounds) return;
  areaRequest?.abort();
  const controller = new AbortController();
  areaRequest = controller;
  areaButton.disabled = true;
  mapStatus.textContent = "A pesquisar clínicas nesta zona…";
  try {
    let places = areaCache.get(bounds);
    if (!places) {
      const query = `[out:json][timeout:12][bbox:${bounds}];(
        nwr["name"]["healthcare"="physiotherapist"];
        nwr["name"]["healthcare:speciality"~"(^|;) *(physiotherapy|physical_therapy|physiotherapist) *(;|$)",i];
      );out center;`;
      let data;
      for (const host of ["overpass-api.de", "overpass.kumi.systems"]) {
        try {
          const url = new URL(`https://${host}/api/interpreter`);
          url.searchParams.set("data", query);
          const response = await fetch(url, { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(16000)]) });
          if (!response.ok) continue;
          const candidate = await response.json();
          if (!Array.isArray(candidate.elements) || candidate.remark) continue;
          data = candidate;
          break;
        } catch {
          if (controller.signal.aborted) return;
        }
      }
      if (!data) throw new Error();
      places = data.elements.flatMap(item => {
        const name = item.tags?.name?.trim();
        const { lat, lon } = item.center ?? item;
        return name && Number.isFinite(lat) && Number.isFinite(lon) ? [{ name, point: [lat, lon] }] : [];
      });
      if (areaCache.size >= 12) areaCache.delete(areaCache.keys().next().value);
      areaCache.set(bounds, places);
    }
    if (controller.signal.aborted) return;
    nearby = places;
    render();
    mapStatus.textContent = places.length ? "Resultados da zona no mapa." : "O OpenStreetMap não tem clínicas de fisioterapia identificadas nesta zona.";
  } catch {
    if (!controller.signal.aborted) mapStatus.textContent = "Não foi possível pesquisar nesta zona. Tente novamente.";
  } finally {
    if (areaRequest === controller) {
      areaRequest = undefined;
      areaButton.disabled = !areaBounds();
    }
  }
}

function render(fit = false) {
  const words = normalize(input.value).trim().split(/\s+/).filter(Boolean);
  const visible = clinics.filter(clinic => {
    if (!clinic.usesAql) return false;
    const searchable = normalize([clinic.name, clinic.city, clinic.postalCode, clinic.address, ...clinic.services].join(" "));
    return words.every(word => searchable.includes(word));
  }).sort((a, b) => {
    const proximity = locationPoint ? Math.floor(distance(a)) - Math.floor(distance(b)) : 0;
    return proximity || Number(b.usesAql) - Number(a.usesAql) ||
      (locationPoint ? distance(a) - distance(b) : a.name.localeCompare(b.name, "pt"));
  });
  status.textContent = loadFailed ? "Não foi possível carregar as clínicas. Atualize a página para tentar novamente."
    : !loaded ? "A carregar clínicas…"
    : visible.length === 0 ? "Nenhuma clínica aderente encontrada."
    : visible.length === 1 ? "1 clínica aderente" : `${visible.length} clínicas aderentes`;
  results.replaceChildren();
  markers?.clearLayers();
  for (const clinic of visible) {
    const card = element("article", "");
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
    if (booking) actions.append(link("Marcar consulta", booking, "button"));
    if (map) {
      const point = [clinic.latitude, clinic.longitude];
      const icon = L.divIcon({ className: "", html: '<span class="pin">AQL</span>', iconSize: [34, 34] });
      const marker = L.marker(point, { icon, title: clinic.name, zIndexOffset: 500 }).addTo(markers);
      const popup = element("div", "");
      popup.append(element("strong", clinic.name), element("p", address));
      if (booking) popup.append(link("Marcar consulta", booking));
      marker.bindPopup(popup);
      const locate = element("button", "Ver no mapa", "button secondary");
      locate.addEventListener("click", () => { map.setView(point, 15); marker.openPopup(); map.getContainer().scrollIntoView({ block: "nearest" }); });
      actions.append(locate);
    }
    card.append(actions);
    results.append(card);
  }
  renderNearby(words);
  if (fit && map && visible.length) {
    map.fitBounds(visible.map(clinic => [clinic.latitude, clinic.longitude]), { padding: [40, 40], maxZoom: 14 });
  }
}

input.addEventListener("input", () => render(true));
areaButton.addEventListener("click", searchArea);
map?.on("moveend", () => {
  areaRequest?.abort();
  areaRequest = undefined;
  areaButton.disabled = !areaBounds();
  mapStatus.textContent = areaButton.disabled ? "Aproxime o mapa para pesquisar na zona." : "";
});
document.querySelector("#near").addEventListener("click", () => {
  if (!navigator.geolocation) { status.textContent = "Pesquise pela sua localidade ou código postal."; return; }
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    locationPoint = [coords.latitude, coords.longitude];
    map?.setView(locationPoint, 13);
    render();
    void searchArea();
  }, () => { status.textContent = "Localização indisponível. Pesquise pela sua localidade ou código postal."; }, { timeout: 8000 });
});

fetch("https://djeijlkqypvaznmlvtxe.supabase.co/functions/v1/server/clinic-directory")
  .then(response => { if (!response.ok) throw Error(); return response.json(); })
  .then(data => { clinics = data.clinics.filter(c => Number.isFinite(c.latitude) && Number.isFinite(c.longitude)); })
  .catch(() => { loadFailed = true; })
  .finally(() => { loaded = true; render(!locationPoint && !areaBounds()); });
