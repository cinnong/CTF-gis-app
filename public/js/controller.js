import { getJSON, postJSON } from "https://cdn.jsdelivr.net/gh/jscroot/lib@0.2.8/api.min.js";
import { onClick, setInner, getValue } from "https://cdn.jsdelivr.net/gh/jscroot/lib@0.2.8/element.min.js";
import { API_BASE, ENDPOINTS, DEFAULT_CENTER, DEFAULT_ZOOM } from "./config.js";

const fallbackFlags = [
  { id: "sample-1", name: "Sample Jakarta", lat: -6.1754, lng: 106.8272, hint: "Monas area" },
  { id: "sample-2", name: "Sample Surabaya", lat: -7.2458, lng: 112.7378, hint: "Tugu Pahlawan" },
  { id: "sample-3", name: "Sample Bali", lat: -8.65, lng: 115.2167, hint: "Pantai Selatan" },
];


let map;
let customMarkers = [];

export async function initApp() {
  initMap();
  checkHealth();
  await loadFlags();
  loadCustomMarkers();
}


function initMap() {
  map = L.map("map", {
    zoomControl: true,
    worldCopyJump: true,
  }).setView(DEFAULT_CENTER, DEFAULT_ZOOM);

  L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19,
    attribution: "&copy; OpenStreetMap contributors",
  }).addTo(map);

  // Fitur: klik peta untuk tambah marker custom
  map.on("click", onMapClickAddMarker);
}

function onMapClickAddMarker(e) {
  const { lat, lng } = e.latlng;
  // Popup input deskripsi
  const popupHtml = `
    <div class="popup-body">
      <h3>Tambah Marker</h3>
      <input type="text" id="custom-desc" placeholder="Deskripsi..." />
      <button id="custom-save">Simpan</button>
    </div>
  `;
  const tempMarker = L.marker([lat, lng]).addTo(map);
  tempMarker.bindPopup(popupHtml).openPopup();
  setTimeout(() => {
    const btn = document.getElementById("custom-save");
    if (btn) {
      btn.onclick = () => {
        const desc = document.getElementById("custom-desc").value.trim();
        if (!desc) {
          alert("Isi deskripsi dulu!");
          return;
        }
        saveCustomMarker(lat, lng, desc);
        map.closePopup();
        tempMarker.remove();
        renderCustomMarkers();
      };
    }
  }, 100);
}

function saveCustomMarker(lat, lng, desc) {
  const marker = { lat, lng, desc, id: `custom-${Date.now()}` };
  customMarkers.push(marker);
  localStorage.setItem("customMarkers", JSON.stringify(customMarkers));
  renderCustomMarkerList();
}

function loadCustomMarkers() {
  try {
    const data = localStorage.getItem("customMarkers");
    if (data) {
      customMarkers = JSON.parse(data);
      renderCustomMarkers();
      renderCustomMarkerList();
    }
  } catch {}
}


function renderCustomMarkers() {
  if (!map) return;
  // Hapus marker custom lama
  if (window._customMarkerLayer) {
    window._customMarkerLayer.clearLayers();
  } else {
    window._customMarkerLayer = L.layerGroup().addTo(map);
  }
  customMarkers.forEach((m) => {
    const marker = L.marker([m.lat, m.lng]);
    marker.bindPopup(`<div class='popup-body'><h3>Custom Marker</h3><p>${m.desc}</p></div>`);
    window._customMarkerLayer.addLayer(marker);
  });
  renderCustomMarkerList();
}


function renderCustomMarkerList() {
  const ul = document.getElementById("marker-list-ul");
  if (!ul) return;
  ul.innerHTML = "";
  if (!customMarkers.length) {
    ul.innerHTML = '<li style="color:#9fb4cc;">Belum ada marker custom.</li>';
    return;
  }
  customMarkers.slice().reverse().forEach((m, idx) => {
    const li = document.createElement("li");
    li.style.marginBottom = "16px";
    li.style.background = "#232b36";
    li.style.borderRadius = "6px";
    li.style.padding = "10px";
    li.innerHTML = `<b>Deskripsi:</b> ${m.desc}<br><span style='font-size:12px;color:#9fb4cc;'>Lat: ${m.lat.toFixed(4)}, Lng: ${m.lng.toFixed(4)}</span>`;
    ul.appendChild(li);
  });
}

async function checkHealth() {
  try {
    const res = await getJSON(ENDPOINTS.ping);
    const status = res?.status || "ok";
    setInner("status-badge", `${status} @ ${API_BASE}`);
    document.getElementById("status-badge")?.classList.add("badge-ok");
  } catch (err) {
    console.error("/ping error", err);
    setInner("status-badge", "Offline");
    document.getElementById("status-badge")?.classList.add("badge-fail");
  }
}

async function loadFlags() {
  try {
    const res = await getJSON(ENDPOINTS.flags);
    const flags = normalizeFlags(res);
    if (!flags.length) {
      throw new Error("Empty flags payload");
    }
    plotFlags(flags);
  } catch (err) {
    console.warn("Flags endpoint not available, using fallback", err);
    plotFlags(fallbackFlags);
  }
}

function normalizeFlags(res) {
  if (!res) return [];
  if (Array.isArray(res)) return res;
  if (Array.isArray(res.flags)) return res.flags;
  if (Array.isArray(res.data)) return res.data;
  return [];
}

function plotFlags(flags) {
  flags.forEach((flag) => addFlagMarker(flag));
}

function addFlagMarker(flag) {
  if (typeof flag.lat !== "number" || typeof flag.lng !== "number") {
    return;
  }
  const popupInputId = `flag-input-${flag.id}`;
  const popupButtonId = `flag-submit-${flag.id}`;
  const marker = L.marker([flag.lat, flag.lng]);

  const popupHtml = `
    <div class="popup-body">
      <h3>${flag.name || "Flag"}</h3>
      <p>${flag.hint || "Submit flag untuk lokasi ini."}</p>
      <input type="text" id="${popupInputId}" placeholder="Masukkan flag" />
      <button id="${popupButtonId}">Submit</button>
      <div class="alert-info">ID: ${flag.id}</div>
    </div>
  `;

  marker.bindPopup(popupHtml);
  marker.on("popupopen", () => {
    onClick(popupButtonId, () => submitFlag(flag, popupInputId));
  });
  marker.addTo(map);
}

async function submitFlag(flag, inputId) {
  const answer = getValue(inputId)?.trim();
  if (!answer) {
    alert("Isi flag terlebih dahulu.");
    return;
  }

  // Simpan ke customMarkers agar muncul di sidebar
  saveCustomMarker(flag.lat, flag.lng, `${flag.name || "Flag"}: ${answer}`);

  const payload = { id: flag.id, flag: answer, name: flag.name };
  const target = ENDPOINTS.submitFlag(flag.id);

  try {
    const res = await postJSON(target, payload);
    alert("Submit berhasil! Lihat konsol untuk respons.");
    console.log(res);
  } catch (err) {
    console.warn("Submit endpoint gagal, mencoba fallback /echo", err);
    try {
      const resFallback = await postJSON(ENDPOINTS.fallbackEcho, { message: `${flag.id}:${answer}` });
      alert("Submit via /echo terkirim. Lihat konsol.");
      console.log(resFallback);
    } catch (finalErr) {
      console.error(finalErr);
      alert("Submit gagal. Cek konsol untuk detail.");
    }
  }
}
