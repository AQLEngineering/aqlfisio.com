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
let searchTimer;
let lastRequestAt = -Infinity;
let visibleArea;
let activeNearbyMarker;
const AREA_TTL = 5 * 60 * 1000;
const REQUEST_GAP = 3500;
const SEARCH_DELAY = 550;
const MAX_NEARBY = 80;
let publicPointCatalog;
async function localPoints(bounds) {
  const [south, west, north, east] = bounds.split(',').map(Number);
  // The national extract is independent of the visitor's position. Only the
  // visible viewport is filtered locally; no location is sent to a provider.
  const coverage = [[36.8,-9.6,42.2,-6.1],[32.3,-17.5,33.3,-16.2],[36.8,-31.5,40.1,-24.5]];
  const centerLat = (south + north) / 2, centerLon = (west + east) / 2;
  if (!coverage.some(([s,w,n,e]) => centerLat >= s && centerLon >= w && centerLat <= n && centerLon <= e)) return null;
  const readCatalog = path => fetch(path, { cache: 'no-cache' }).then(response => {
    if (!response.ok) throw Error('Catálogo indisponível');
    return response.json();
  }).then(data => {
    if (!Array.isArray(data.clinics) || !data.clinics.length) throw Error('Catálogo inválido');
    return data.clinics.filter(p => typeof p.name === 'string' && Array.isArray(p.point) && p.point.length === 2 && p.point.every(Number.isFinite));
  }).catch(() => null);
  publicPointCatalog ??= Promise.all([readCatalog('./clinic-points-pt.json'), readCatalog('./clinic-points-overture-pt.json')])
    .then(catalogs => catalogs.some(Boolean) ? catalogs.flatMap(c => c || []) : null)
    .then(points => { if (!points) publicPointCatalog = undefined; return points; });
  const points = await publicPointCatalog;
  return points?.filter(({point:[lat,lon]}) => lat >= south && lat <= north && lon >= west && lon <= east) ?? null;
}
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

function matchesNearby(a, b) {
  const identity = place => normalize(place.name).replace(/[^a-z0-9]+/g, " ").trim();
  return identity(a) === identity(b) && map.distance(a.point, b.point) < 150;
}

function renderNearby() {
  if (!map) return 0;
  activeNearbyMarker = undefined;
  nearbyMarkers.clearLayers();
  const partners = clinics.filter(clinic => clinic.usesAql)
    .map(clinic => ({ name: clinic.name, point: [clinic.latitude, clinic.longitude] }));
  const shown = [];
  for (const place of nearby) {
    if (!map.getBounds().contains(place.point) || partners.some(partner => matchesNearby(partner, place)) ||
        shown.some(item => matchesNearby(item, place))) continue;
    shown.push(place);
    const icon = L.divIcon({ className: "nearby-marker", html: '<span class="nearby-pin"></span>', iconSize: [24, 24] });
    const marker = L.marker(place.point, { icon, keyboard: true, riseOnHover: true }).addTo(nearbyMarkers)
      .bindTooltip(element("strong", place.name), { direction: "top", offset: [0, -9], className: "nearby-label" });
    const button = marker.getElement();
    button?.setAttribute("aria-label", place.name);
    button?.addEventListener("focus", () => marker.openTooltip());
    button?.addEventListener("blur", () => { if (activeNearbyMarker !== marker) marker.closeTooltip(); });
    const select = () => {
      if (activeNearbyMarker === marker) {
        marker.closeTooltip();
        activeNearbyMarker = undefined;
      } else {
        activeNearbyMarker?.closeTooltip();
        activeNearbyMarker = marker;
        marker.openTooltip();
      }
    };
    marker.on("click", select);
    // Leaflet closes a hover tooltip on mouseout even when it was tapped. Keep
    // the selected or keyboard-focused label open until dismissal.
    marker.on("mouseout", () => {
      if (activeNearbyMarker === marker || document.activeElement === button) marker.openTooltip();
    });
    button?.addEventListener("keydown", event => {
      if (event.key === "Escape") {
        marker.closeTooltip();
        if (activeNearbyMarker === marker) activeNearbyMarker = undefined;
      } else if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        event.stopPropagation();
        activeNearbyMarker?.closeTooltip();
        activeNearbyMarker = marker;
        marker.openTooltip();
      }
    });
  }
  return shown.length;
}

function areaBounds() {
  if (!map || map.getZoom() < 12) return null;
  const bounds = map.getBounds();
  const [south, west, north, east] = [bounds.getSouth(), bounds.getWest(), bounds.getNorth(), bounds.getEast()];
  if (south < -90 || north > 90 || west < -180 || east > 180 || north - south > 0.45 || east - west > 0.55) return null;
  // Stable small grid cells avoid fresh queries on tiny pans. Round outward so
  // cached results cover the entire actual viewport.
  const grid = 40;
  return [Math.floor(south * grid), Math.floor(west * grid), Math.ceil(north * grid), Math.ceil(east * grid)]
    .map(value => (value / grid).toFixed(3)).join(",");
}

function showArea(bounds, places) {
  if (areaBounds() !== bounds) return;
  nearby = places;
  visibleArea = bounds;
  const count = renderNearby();
  mapStatus.textContent = count
    ? `${count} ${count === 1 ? "outra clínica visível" : "outras clínicas visíveis"} no mapa.`
    : "Sem outras clínicas de fisioterapia identificadas nas fontes disponíveis nesta zona.";
}

function scheduleAreaSearch(manual = false) {
  clearTimeout(searchTimer);
  const bounds = areaBounds();
  if (!bounds) {
    areaButton.disabled = true;
    nearby = [];
    visibleArea = undefined;
    renderNearby();
    mapStatus.textContent = "Aproxime o mapa para pesquisar na zona.";
    return;
  }
  areaButton.disabled = areaRequest?.bounds === bounds;
  const cached = areaCache.get(bounds);
  if (cached && Date.now() - cached.at < AREA_TTL) {
    showArea(bounds, cached.places);
    return;
  }
  if (areaRequest?.bounds === bounds) return;
  if (visibleArea !== bounds) {
    renderNearby();
    mapStatus.textContent = "A pesquisar clínicas nesta zona…";
  }
  const wait = Math.max(manual ? 0 : SEARCH_DELAY, REQUEST_GAP - (Date.now() - lastRequestAt));
  searchTimer = setTimeout(() => {
    if (areaBounds() !== bounds || areaRequest) return;
    void searchArea(bounds);
  }, wait);
}

async function searchArea(bounds) {
  areaRequest = { bounds };
  lastRequestAt = Date.now();
  areaButton.disabled = true;
  mapStatus.textContent = "A pesquisar clínicas nesta zona…";
  try {
    const local = await localPoints(bounds);
    if (local !== null) {
      if (areaCache.size >= 12) areaCache.delete(areaCache.keys().next().value);
      areaCache.set(bounds, { at: Date.now(), places: local });
      showArea(bounds, local);
      return;
    }
    if (areaBounds() !== bounds) return;
    const query = `[out:json][timeout:10][bbox:${bounds}];(
      nwr["name"]["healthcare"~"^(physiotherapist|physiotherapy|physical_therapy)$",i];
      nwr["name"]["office"~"^(physiotherapist|physiotherapy)$",i];
      nwr["name"]["healthcare:speciality"~"(^|;) *(physiotherapy|physical_therapy|physiotherapist) *(;|$)",i];
      nwr["healthcare"]["name"~"fisioterap|physiotherap|fisiotherapy",i];
      nwr["amenity"~"^(clinic|doctors)$"]["name"~"fisioterap|physiotherap|fisiotherapy",i];
    );out center ${MAX_NEARBY};`;
    let data;
    for (const host of ["overpass.private.coffee"]) {
      if (areaBounds() !== bounds) break;
      try {
        const url = new URL(`https://${host}/api/interpreter`);
        url.searchParams.set("data", query);
        const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
        if (response.status === 429) break;
        if (!response.ok) continue;
        const candidate = await response.json();
        if (!Array.isArray(candidate.elements) || candidate.remark) continue;
        data = candidate;
        break;
      } catch { /* The fallback reads the same bounded area. */ }
    }
    if (!data) throw new Error();
    const places = data.elements.slice(0, MAX_NEARBY).flatMap(item => {
      const name = typeof item.tags?.name === "string" ? item.tags.name.trim() : "";
      const { lat, lon } = item.center ?? item;
      return name && Number.isFinite(lat) && Number.isFinite(lon) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180
        ? [{ name, point: [lat, lon] }] : [];
    });
    if (areaCache.size >= 12) areaCache.delete(areaCache.keys().next().value);
    areaCache.set(bounds, { at: Date.now(), places });
    showArea(bounds, places);
  } catch {
    if (areaBounds() === bounds) mapStatus.textContent = "Não foi possível pesquisar nesta zona. Use «Pesquisar nesta zona» para tentar novamente.";
  } finally {
    areaRequest = undefined;
    areaButton.disabled = !areaBounds();
    if (areaBounds() !== bounds) scheduleAreaSearch();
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
      const popup = element("div", "", "clinic-popup");
      popup.append(element("span", "CLÍNICA AQL FISIO", "clinic-popup-badge"), element("strong", clinic.name, "clinic-popup-title"), element("p", address, "clinic-popup-address"));
      if (booking) popup.append(link("Marcar consulta", booking, "clinic-popup-action"));
      else if (clinic.phone) popup.append(link("Ligar para a clínica", "tel:" + clinic.phone.replace(/[^+\d]/g, ""), "clinic-popup-action"));
      marker.bindPopup(popup, {className:"clinic-map-popup", minWidth:200, maxWidth:280, closeButton:true, offset:[0,-8]});
      const locate = element("button", "Ver no mapa", "button secondary");
      locate.addEventListener("click", () => { map.setView(point, 15); marker.openPopup(); map.getContainer().scrollIntoView({ block: "nearest" }); });
      actions.append(locate);
    }
    card.append(actions);
    results.append(card);
  }
  renderNearby();
  if (fit && map && visible.length) {
    map.fitBounds(visible.map(clinic => [clinic.latitude, clinic.longitude]), { padding: [40, 40], maxZoom: 14 });
  }
}

input.addEventListener("input", () => render(true));
areaButton.addEventListener("click", () => scheduleAreaSearch(true));
map?.on("moveend", () => scheduleAreaSearch());
map?.on("click", () => {
  activeNearbyMarker?.closeTooltip();
  activeNearbyMarker = undefined;
});
const nearButton = document.querySelector("#near");
let locationPending = false;
function locateVisitor() {
  if (locationPending) return;
  if (!navigator.geolocation) {
    mapStatus.textContent = "Localização indisponível. Navegue no mapa para pesquisar a zona.";
    return;
  }
  locationPending = true;
  nearButton.disabled = true;
  navigator.geolocation.getCurrentPosition(({ coords }) => {
    locationPending = false;
    nearButton.disabled = false;
    locationPoint = [coords.latitude, coords.longitude];
    map?.setView(locationPoint, 13);
    render();
    scheduleAreaSearch(true);
  }, () => {
    locationPending = false;
    nearButton.disabled = false;
    if (!areaBounds()) mapStatus.textContent = "Localização indisponível. Navegue no mapa ou use «Usar a minha localização».";
  }, { timeout: 8000, maximumAge: 60000, enableHighAccuracy: false });
}
nearButton.addEventListener("click", locateVisitor);
// Ask once on entry; the browser controls permission. No location is stored.
locateVisitor();

fetch("https://djeijlkqypvaznmlvtxe.supabase.co/functions/v1/server/clinic-directory")
  .then(response => { if (!response.ok) throw Error(); return response.json(); })
  .then(data => { clinics = data.clinics.filter(c => Number.isFinite(c.latitude) && Number.isFinite(c.longitude)); })
  .catch(() => { loadFailed = true; })
  .finally(() => { loaded = true; render(!locationPoint && !areaBounds()); scheduleAreaSearch(); });
