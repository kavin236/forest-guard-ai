/**
 * 4. LIVE FOREST MAP (Leaflet + OpenStreetMap Integration)
 * Real Leaflet map displaying forest boundaries, restricted areas, stations, base camps,
 * HQ, permissioned/demo officer locations, patrol routes, fires, wildlife, incidents, emergencies,
 * with interactive layer filters and search.
 */
(function () {
  let map = null;
  let layers = {};
  let searchQuery = '';
  let activeFilters = {
    boundaries: true,
    restricted: true,
    stations: true,
    patrols: true,
    officers: true,
    fires: true,
    wildlife: true,
    incidents: true,
    emergencies: true
  };
  let searchableItems = [];

  function initLeaflet() {
    const container = document.getElementById('fgLiveLeafletMap');
    if (!container || typeof L === 'undefined') return;
    if (map) return;

    map = L.map(container, { zoomControl: true }).setView([11.58, 76.56], 13);

    const osm = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    const topo = L.tileLayer('https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png', {
      maxZoom: 17,
      attribution: '&copy; OpenTopoMap'
    });

    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18,
      attribution: 'Tiles &copy; Esri'
    });

    L.control.layers(
      { 'OpenStreetMap': osm, 'Topographic': topo, 'Satellite Imagery': sat },
      {},
      { position: 'topright' }
    ).addTo(map);

    Object.keys(activeFilters).forEach((k) => {
      layers[k] = L.layerGroup().addTo(map);
    });
  }

  function renderMapContainer() {
    const root = document.getElementById('live-map');
    const state = window.FG.state;
    if (!root || !state) return;

    if (!document.getElementById('fgLiveLeafletMap')) {
      root.innerHTML = `
        <div class="section-header-row">
          <div>
            <div class="section-title first">🗺️ LIVE FOREST MONITORING MAP (LEAFLET + OPENSTREETMAP)</div>
            <p class="section-sub" style="margin-bottom:0">
              Real OpenStreetMap / Satellite GIS layers overlaid with Forest Zone A–E boundaries, restricted sanctuaries, 50 sensor stations,
              patrol routes, permissioned officer GPS, fires, wildlife corridors (with sensitive species masking), and emergencies.
            </p>
          </div>
          <div class="btn-row">
            <button class="btn primary" id="mapCenterReserveBtn">🌲 Center Reserve</button>
            <button class="btn cyan-btn" id="mapMyGpsBtn">📍 Locate My Real GPS</button>
          </div>
        </div>

        <div class="panel" style="margin-bottom:14px">
          <div class="panel-body">
            <div class="grid two-col" style="margin-bottom:12px">
              <div>
                <label style="margin-top:0">Search Map (Zone, Station, Officer, Species, Emergency)</label>
                <div class="btn-row">
                  <input id="mapSearchInput" placeholder="e.g. Zone C, ST-A01, Arjun, Elephant, EMG-901" style="flex:1">
                  <button class="btn primary" id="mapSearchBtn">Search & Fly To</button>
                </div>
              </div>
              <div>
                <label style="margin-top:0">Layer Filters</label>
                <div class="map-filter-bar" id="mapFilterBar">
                  ${[
                    ['boundaries', 'Zones & Boundaries'],
                    ['restricted', 'Restricted Areas'],
                    ['stations', 'Stations & HQ'],
                    ['patrols', 'Patrol Routes'],
                    ['officers', 'Officers'],
                    ['fires', 'Fires'],
                    ['wildlife', 'Wildlife'],
                    ['incidents', 'Incidents'],
                    ['emergencies', 'Emergencies']
                  ].map(([k, lbl]) => `
                    <label class="filter-pill" style="margin:0">
                      <input type="checkbox" data-map-filter="${k}" ${activeFilters[k] ? 'checked' : ''}> ${lbl}
                    </label>
                  `).join('')}
                </div>
              </div>
            </div>
            <div id="fgLiveLeafletMap" class="leaflet-shell"></div>
            <div class="btn-row" style="margin-top:10px;justify-content:space-between">
              <div class="small">
                <span class="badge badge-live">Real OpenStreetMap Tiles & Browser GPS (when permitted)</span>
                <span class="badge badge-sim">5-Zone Reserve & Stations = Demo Operational Overlay</span>
              </div>
              <div class="small" id="mapMatchStatus">Showing all active map layers</div>
            </div>
          </div>
        </div>
      `;

      document.getElementById('mapCenterReserveBtn')?.addEventListener('click', () => map?.flyTo([11.58, 76.56], 13));
      document.getElementById('mapMyGpsBtn')?.addEventListener('click', centerOnRealGps);
      document.getElementById('mapSearchBtn')?.addEventListener('click', runMapSearch);
      document.getElementById('mapSearchInput')?.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') runMapSearch();
      });
      document.querySelectorAll('[data-map-filter]').forEach((cb) => {
        cb.addEventListener('change', () => {
          const key = cb.dataset.mapFilter;
          activeFilters[key] = cb.checked;
          if (map && layers[key]) {
            if (cb.checked) layers[key].addTo(map);
            else map.removeLayer(layers[key]);
          }
        });
      });

      initLeaflet();
    }

    syncMarkers();
  }

  function syncMarkers() {
    const state = window.FG.state;
    if (!map || !state) return;

    searchableItems = [];
    Object.values(layers).forEach((lg) => lg.clearLayers());

    // 1. Zones & Boundaries
    state.zones.forEach((z) => {
      const poly = L.polygon(z.polygon, {
        color: z.restricted ? '#ffbd36' : '#38f58a',
        weight: 2,
        fillColor: z.restricted ? '#ffbd36' : '#38f58a',
        fillOpacity: 0.1
      }).bindPopup(`<b>${window.FG.esc(z.name)}</b><br>Area: ${z.areaKm2} km² • Stations: ${z.stationCount}<br>Coverage: ${z.coverage}% • Status: ${window.FG.esc(z.status)}`);
      poly.addTo(layers.boundaries);
      searchableItems.push({ label: `Zone ${z.id} ${z.name}`, lat: z.center[0], lng: z.center[1], layer: poly });
    });

    // 2. Restricted Areas
    state.restrictedAreas.forEach((ra) => {
      const poly = L.polygon(ra.polygon, {
        color: '#ff5757',
        weight: 2,
        dashArray: '6 5',
        fillColor: '#ff5757',
        fillOpacity: 0.16
      }).bindPopup(`<b style="color:#ff8585">RESTRICTED AREA</b><br>${window.FG.esc(ra.name)}<br>${window.FG.esc(ra.reason)}`);
      poly.addTo(layers.restricted);
      const center = poly.getBounds().getCenter();
      searchableItems.push({ label: ra.name, lat: center.lat, lng: center.lng, layer: poly });
    });

    // 3. HQ, Base Camps, Stations
    const hqMarker = L.circleMarker([state.hq.lat, state.hq.lng], {
      radius: 10, color: '#eafff4', weight: 2, fillColor: '#38f58a', fillOpacity: 0.95
    }).bindPopup('<b>Central Headquarters</b><br>ForestGuard AI Command Center');
    hqMarker.addTo(layers.stations);
    searchableItems.push({ label: 'Central HQ', lat: state.hq.lat, lng: state.hq.lng, layer: hqMarker });

    state.zones.forEach((z) => {
      const camp = L.circleMarker([z.baseCamp.lat, z.baseCamp.lng], {
        radius: 7, color: '#31e7ed', weight: 2, fillColor: '#07241d', fillOpacity: 0.95
      }).bindPopup(`<b>${window.FG.esc(z.baseCamp.name)}</b><br>Regional Base Camp (Zone ${z.id})`);
      camp.addTo(layers.stations);
      searchableItems.push({ label: z.baseCamp.name, lat: z.baseCamp.lat, lng: z.baseCamp.lng, layer: camp });
    });

    state.stations.forEach((st) => {
      const m = L.circleMarker([st.lat, st.lng], {
        radius: 4, color: '#31e7ed', weight: 1, fillColor: '#31e7ed', fillOpacity: 0.75
      }).bindPopup(`<b>${window.FG.esc(st.id)}</b> — ${window.FG.esc(st.name)}<br>Type: ${window.FG.esc(st.type)}<br>Battery: ${st.battery}% (Demo Node)`);
      m.addTo(layers.stations);
      searchableItems.push({ label: `${st.id} ${st.name}`, lat: st.lat, lng: st.lng, layer: m });
    });

    // 4. Patrol Routes
    state.patrols.forEach((p) => {
      if (!p.route || p.route.length < 1) return;
      const line = L.polyline(p.route, {
        color: p.status === 'Active' ? '#38f58a' : '#8aa8a0',
        weight: 3,
        dashArray: p.status === 'Active' ? null : '5 6'
      }).bindPopup(`<b>${window.FG.esc(p.id)}</b> (${window.FG.esc(p.status)})<br>Officer: ${window.FG.esc(p.officerName)}<br>Distance: ${p.distanceKm} km<br>Source: ${window.FG.esc(p.gpsSource)}`);
      line.addTo(layers.patrols);
    });

    // 5. Officer Locations
    state.users.filter((u) => u.lat && u.lng).forEach((u) => {
      const isLive = u.gpsMode === 'live-gps';
      const marker = L.circleMarker([u.lat, u.lng], {
        radius: 8,
        color: '#ffffff',
        weight: 2,
        fillColor: isLive ? '#38f58a' : '#31e7ed',
        fillOpacity: 0.95
      }).bindPopup(`<b>${window.FG.esc(u.name)}</b> (${window.FG.esc(u.badgeId)})<br>Role: ${window.FG.esc(u.role)}<br>Attendance: ${window.FG.esc(u.attendance)}<br>GPS: <b>${isLive ? 'Live Browser GPS (Permitted)' : 'Simulated Demo Position'}</b>`);
      marker.addTo(layers.officers);
      searchableItems.push({ label: `${u.name} ${u.badgeId}`, lat: u.lat, lng: u.lng, layer: marker });
    });

    // 6 & 8. Reports -> Fires vs Incidents
    state.reports.forEach((r) => {
      const isFire = r.category === 'Fire & Smoke';
      const targetLayer = isFire ? layers.fires : layers.incidents;
      const color = isFire ? '#ff642d' : '#ffbd36';
      const m = L.circleMarker([r.lat, r.lng], {
        radius: 7, color: '#fff', weight: 1.5, fillColor: color, fillOpacity: 0.9
      }).bindPopup(`<b>${window.FG.esc(r.category)}</b>: ${window.FG.esc(r.title)}<br>Status: ${window.FG.esc(r.status)} • Zone ${window.FG.esc(r.zone)}`);
      m.addTo(targetLayer);
      searchableItems.push({ label: `${r.id} ${r.title}`, lat: r.lat, lng: r.lng, layer: m });
    });

    // 7. Wildlife Sightings (with sensitive location protection)
    state.wildlife.sightings.forEach((w) => {
      if (w.sensitiveMasked) {
        const circle = L.circle([w.lat, w.lng], {
          radius: 750, color: '#5effb3', weight: 1.5, fillColor: '#38f58a', fillOpacity: 0.14
        }).bindPopup(`<b>🐾 ${window.FG.esc(w.species)}</b> (${w.count})<br>Zone ${window.FG.esc(w.zone)} • <i>Exact coordinates protected</i>`);
        circle.addTo(layers.wildlife);
        searchableItems.push({ label: w.species, lat: w.lat, lng: w.lng, layer: circle });
      } else {
        const m = L.circleMarker([w.lat, w.lng], {
          radius: 6, color: '#eafff4', weight: 1.5, fillColor: '#38f58a', fillOpacity: 0.85
        }).bindPopup(`<b>🐾 ${window.FG.esc(w.species)}</b> (${w.count})<br>${window.FG.esc(w.behavior)}`);
        m.addTo(layers.wildlife);
        searchableItems.push({ label: w.species, lat: w.lat, lng: w.lng, layer: m });
      }
    });

    // 9. Emergencies (and fire emergencies on fires layer too)
    state.emergencies.forEach((e) => {
      if (e.status === 'Closed') return;
      const m = L.circleMarker([e.lat, e.lng], {
        radius: e.isSOS ? 11 : 9,
        color: '#ffffff',
        weight: 2,
        fillColor: '#ff3b3b',
        fillOpacity: 0.95
      }).bindPopup(`<b style="color:#ff8585">${e.isSOS ? '🆘 SOS ' : '🚨 '}${window.FG.esc(e.category)}</b><br>${window.FG.esc(e.title)}<br>Severity: ${window.FG.esc(e.severity)} • Status: ${window.FG.esc(e.status)}`);
      m.addTo(layers.emergencies);
      if (e.category === 'Forest Fire') m.addTo(layers.fires);
      searchableItems.push({ label: `${e.id} ${e.title}`, lat: e.lat, lng: e.lng, layer: m });
    });

    // Ensure checked layers stay attached
    Object.entries(activeFilters).forEach(([key, on]) => {
      if (layers[key]) {
        if (on && !map.hasLayer(layers[key])) layers[key].addTo(map);
        if (!on && map.hasLayer(layers[key])) map.removeLayer(layers[key]);
      }
    });
  }

  function runMapSearch() {
    const q = (document.getElementById('mapSearchInput')?.value || '').trim().toLowerCase();
    const status = document.getElementById('mapMatchStatus');
    if (!q) return;
    const hit = searchableItems.find((item) => item.label.toLowerCase().includes(q));
    if (hit && map) {
      map.flyTo([hit.lat, hit.lng], 15);
      hit.layer?.openPopup?.();
      if (status) status.textContent = `Focused on: ${hit.label}`;
    } else if (status) {
      status.textContent = `No map match found for "${q}"`;
      window.FG.toast(`No match found on map for "${q}"`, 'warn');
    }
  }

  function centerOnRealGps() {
    if (!navigator.geolocation) {
      window.FG.toast('Geolocation unavailable in this browser.', 'warn');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude, longitude } = pos.coords;
        if (map) {
          map.flyTo([latitude, longitude], 14);
          L.marker([latitude, longitude])
            .addTo(layers.officers)
            .bindPopup(`<b>Your Real Device GPS</b><br>${latitude.toFixed(5)}, ${longitude.toFixed(5)}`)
            .openPopup();
        }
        window.FG.toast('Map centered on your live browser GPS!');
      },
      () => window.FG.toast('Location permission declined.', 'warn')
    );
  }

  function focusOn(lat, lng, label) {
    renderMapContainer();
    setTimeout(() => {
      if (map) {
        map.invalidateSize();
        map.flyTo([lat, lng], 15);
        L.popup().setLatLng([lat, lng]).setContent(`<b>${window.FG.esc(label || 'Selected Location')}</b>`).openOn(map);
      }
    }, 150);
  }

  function invalidate() {
    if (map) setTimeout(() => map.invalidateSize(), 120);
  }

  window.FGLiveMap = { render: renderMapContainer, focusOn, invalidate };
  window.FG.subscribe(() => {
    if (map) syncMarkers();
  });
})();
