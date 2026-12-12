/**
 * Preserves 100% of the original FOREST GUARD AI.html Interactive Lab & Control Centre behaviors,
 * plus optional Live Open-Meteo weather fetching clearly labeled by source.
 */
(function () {
  let alertCount = 0;
  let wildlifeCount = 0;
  let eventHistory = [];

  function timeNow() {
    return new Date().toLocaleTimeString();
  }

  function addEvent(message, status = 'info') {
    const log = document.getElementById('eventLog');
    const alertLog = document.getElementById('alertLog');
    const colour = status === 'danger' ? '#ff8585' : status === 'warning' ? '#ffcf76' : '#65f5a4';

    if (log) {
      const item = document.createElement('div');
      item.className = 'record';
      const title = document.createElement('b');
      title.style.color = colour;
      title.textContent = message;
      const time = document.createElement('div');
      time.className = 'small';
      time.textContent = timeNow();
      item.append(title, time);
      log.prepend(item);
    }

    if (alertLog) {
      const alertEl = document.createElement('div');
      alertEl.className = 'alert-item';
      alertEl.textContent = message + ' — ' + timeNow();
      alertLog.prepend(alertEl);
    }

    eventHistory.push({ message, time: timeNow() });
    addTimeline(message);
  }

  function addTimeline(message) {
    const timeline = document.getElementById('memoryTimeline');
    if (!timeline) return;
    const item = document.createElement('div');
    item.className = 'timeline-item';
    const title = document.createElement('b');
    title.className = 'green';
    title.textContent = message;
    const desc = document.createElement('div');
    desc.className = 'muted';
    desc.textContent = timeNow();
    item.append(title, desc);
    timeline.prepend(item);
  }

  window.simulate = function simulate(type) {
    const zoneEl = document.getElementById('eventZone');
    const zone = zoneEl ? zoneEl.value : 'A';
    const zoneCards = document.querySelectorAll('#digitalZones .zone');
    const zoneCard = zoneCards[zone.charCodeAt(0) - 65];
    let message = '';
    let status = 'info';

    if (type === 'fire') {
      message = 'Possible fire event flagged in Zone ' + zone + ' — human verification required (Simulated Demo)';
      status = 'danger';
      alertCount++;
    } else if (type === 'smoke') {
      message = 'Smoke observation recorded in Zone ' + zone + ' — check authorised activity context (Simulated Demo)';
      status = 'warning';
      alertCount++;
    } else if (type === 'sensor') {
      message = 'Sample sensor fault detected in Zone ' + zone;
      status = 'warning';
      const st = document.getElementById('stationStatus');
      if (st) st.textContent = '49 / 50';
    } else if (type === 'signal') {
      message = 'Sample communication outage in Zone ' + zone + ' — offline cache active';
      status = 'warning';
      const net = document.getElementById('networkStatus');
      const cache = document.getElementById('cacheStatus');
      if (net) { net.textContent = 'Reroute simulated'; net.style.color = '#ffcf76'; }
      if (cache) cache.textContent = 'Storing locally';
    } else if (type === 'power') {
      message = 'Sample power issue in Zone ' + zone + ' — maintenance review needed';
      status = 'warning';
      const en = document.getElementById('energyStatus');
      if (en) { en.textContent = 'Review needed'; en.style.color = '#ffcf76'; }
    } else if (type === 'wildlife') {
      message = 'Wildlife observation added in Zone ' + zone;
      status = 'info';
      wildlifeCount++;
      const wc = document.getElementById('wildCount');
      if (wc) wc.textContent = wildlifeCount;
    } else if (type === 'reset') {
      window.resetDemo();
      return;
    }

    if (zoneCard) {
      if (type === 'fire' || type === 'smoke') {
        zoneCard.style.borderColor = '#ff5757';
        zoneCard.querySelector('.big').style.color = '#ff7777';
        zoneCard.querySelector('p').textContent = 'Alert — verify';
      } else if (type === 'sensor' || type === 'signal' || type === 'power') {
        zoneCard.style.borderColor = '#ffbd36';
        zoneCard.querySelector('p').textContent = 'Needs review';
      } else {
        zoneCard.querySelector('p').textContent = 'Observation added';
      }
    }

    const ac = document.getElementById('alertCount');
    if (ac) ac.textContent = alertCount;
    addEvent(message, status);
    if (window.FG) window.FG.toast(message, status === 'danger' ? 'danger' : status === 'warning' ? 'warn' : 'info');
  };

  window.resetDemo = function resetDemo() {
    alertCount = 0;
    wildlifeCount = 0;
    const ac = document.getElementById('alertCount');
    const wc = document.getElementById('wildCount');
    if (ac) ac.textContent = '0';
    if (wc) wc.textContent = '0';
    const net = document.getElementById('networkStatus');
    const cache = document.getElementById('cacheStatus');
    const en = document.getElementById('energyStatus');
    const st = document.getElementById('stationStatus');
    if (net) { net.textContent = 'Connected'; net.style.color = ''; }
    if (cache) cache.textContent = 'Ready';
    if (en) { en.textContent = 'Normal'; en.style.color = ''; }
    if (st) st.textContent = '50 / 50';
    const log = document.getElementById('eventLog');
    const alertLog = document.getElementById('alertLog');
    if (log) log.innerHTML = '<p class="small">Demo reset. No events recorded.</p>';
    if (alertLog) alertLog.innerHTML = '<div class="alert-item">🟢 Demo network reset</div>';
    document.querySelectorAll('#digitalZones .zone').forEach((z) => {
      z.style.borderColor = '';
      z.querySelector('.big').style.color = '';
      z.querySelector('p').textContent = 'Normal';
    });
    addTimeline('Demo reset');
  };

  function setupImagePreview(inputId, previewId) {
    const el = document.getElementById(inputId);
    if (!el) return;
    el.addEventListener('change', function () {
      const file = this.files[0];
      const preview = document.getElementById(previewId);
      if (!preview) return;
      if (!file) { preview.textContent = 'No image selected'; return; }
      if (!file.type.startsWith('image/')) { preview.textContent = 'Please choose an image file.'; return; }
      const reader = new FileReader();
      reader.onload = (e) => {
        preview.innerHTML = '';
        const img = document.createElement('img');
        img.src = e.target.result;
        img.alt = 'Selected image preview';
        preview.appendChild(img);
      };
      reader.readAsDataURL(file);
    });
  }

  window.saveObservation = function saveObservation(type) {
    const isWild = type === 'wildlife';
    const name = document.getElementById(isWild ? 'wildlifeName' : 'plantName').value.trim();
    const notes = document.getElementById(isWild ? 'wildlifeNotes' : 'plantNotes').value.trim();
    const file = document.getElementById(isWild ? 'wildlifeFile' : 'plantFile').files[0];
    const target = document.getElementById(isWild ? 'wildlifeRecords' : 'plantRecords');

    if (!file) {
      if (window.FG) window.FG.toast('Please upload an image first.', 'warn');
      return;
    }
    const record = document.createElement('div');
    record.className = 'record';
    const heading = document.createElement('b');
    heading.className = 'green';
    heading.textContent = (isWild ? 'Wildlife observation: ' : 'Plant observation: ') + (name || 'Unknown candidate');
    const detail = document.createElement('p');
    detail.className = 'small';
    detail.textContent = (notes || 'No extra notes.') + ' | Pending expert verification.';
    record.append(heading, detail);
    target.prepend(record);

    if (isWild) {
      wildlifeCount++;
      const wc = document.getElementById('wildCount');
      if (wc) wc.textContent = wildlifeCount;
    }
    addEvent((isWild ? 'Wildlife' : 'Plant') + ' image record submitted for expert review.');
  };

  window.saveCommunity = function saveCommunity() {
    if (!document.getElementById('communityConsent').checked) {
      if (window.FG) window.FG.toast('Please confirm the voluntary demo-report consent.', 'warn');
      return;
    }
    const area = document.getElementById('communityArea').value.trim() || 'Area not specified';
    const type = document.getElementById('communityType').value;
    const report = document.getElementById('communityReport').value.trim();
    if (!report) {
      if (window.FG) window.FG.toast('Please enter a general observation.', 'warn');
      return;
    }

    const record = document.createElement('div');
    record.className = 'record';
    const heading = document.createElement('b');
    heading.className = 'green';
    heading.textContent = 'Community report — ' + type;
    const detail = document.createElement('p');
    detail.className = 'small';
    detail.textContent = area + ' | ' + report + ' | Voluntary demo submission.';
    record.append(heading, detail);
    document.getElementById('communityRecords').prepend(record);
    addEvent('A voluntary community-level report was added.');
    document.getElementById('communityReport').value = '';
  };

  window.resourceSummary = function resourceSummary() {
    const teams = Math.max(0, Number(document.getElementById('teams').value) || 0);
    const kits = Math.max(0, Number(document.getElementById('kits').value) || 0);
    const medical = Math.max(0, Number(document.getElementById('medical').value) || 0);
    const container = document.getElementById('resourceResult');
    if (!container) return;
    container.innerHTML = '';
    const lines = [
      'Available response teams: ' + teams,
      'Available support kits: ' + kits,
      'Available medical kits: ' + medical,
      'Planning status: ' + (teams > 0 && kits > 0 ? 'Resources entered — coordinator review required' : 'Limited sample availability — review needed')
    ];
    lines.forEach((line) => {
      const p = document.createElement('p');
      p.className = 'small';
      p.style.marginBottom = '7px';
      p.textContent = line;
      container.appendChild(p);
    });
    addEvent('Resource availability summary updated.');
  };

  function updateClimate() {
    const temp = document.getElementById('temperature');
    const humidity = document.getElementById('humidity');
    const wind = document.getElementById('wind');
    if (!temp || !humidity || !wind) return;
    const t = Number(temp.value), h = Number(humidity.value), w = Number(wind.value);
    document.getElementById('tempValue').textContent = t;
    document.getElementById('humidityValue').textContent = h;
    document.getElementById('windValue').textContent = w;
    const risk = Math.min(100, Math.max(0, (t - 10) * 1.2 + (100 - h) * 0.45 + w * 0.45));
    document.getElementById('riskBar').style.width = risk + '%';
    const label = risk < 35 ? 'Low' : risk < 65 ? 'Moderate' : 'Elevated';
    document.getElementById('riskText').textContent =
      'Illustrative indicator: ' + label + ' (' + Math.round(risk) + '/100). Not a validated fire prediction.';
  }

  const alertMessages = {
    en: 'Forest safety update: Please follow official local guidance and approved safety instructions.',
    ta: 'காட்டுப் பாதுகாப்பு அறிவிப்பு: உள்ளூர் அதிகாரிகளின் அதிகாரப்பூர்வ வழிகாட்டுதல்களைப் பின்பற்றவும்.',
    hi: 'वन सुरक्षा सूचना: कृपया स्थानीय अधिकारियों के आधिकारिक निर्देशों का पालन करें।',
    ml: 'വനസുരക്ഷാ അറിയിപ്പ്: പ്രാദേശിക അധികാരികളുടെ ഔദ്യോഗിക നിർദ്ദേശങ്ങൾ പാലിക്കുക.',
    kn: 'ಅರಣ್ಯ ಸುರಕ್ಷತಾ ಸೂಚನೆ: ಸ್ಥಳೀಯ ಅಧಿಕಾರಿಗಳ ಅಧಿಕೃತ ಮಾರ್ಗಸೂಚಿಗಳನ್ನು ಅನುಸರಿಸಿ.',
    te: 'అటవీ భద్రతా సమాచారం: స్థానిక అధికారుల అధికారిక సూచనలను అనుసరించండి.'
  };

  window.previewAlert = function previewAlert() {
    const langEl = document.getElementById('alertLanguage');
    const prevEl = document.getElementById('alertPreview');
    if (langEl && prevEl) prevEl.textContent = alertMessages[langEl.value] || alertMessages.en;
  };

  window.replayMemory = function replayMemory() {
    addEvent('Sample forest timeline replay requested.');
    if (window.FG) window.FG.toast('Sample timeline replayed (demo events only).');
  };

  window.fetchLiveReserveWeather = async function fetchLiveReserveWeather() {
    const sourceEl = document.getElementById('weatherSourceBadge');
    const tempEl = document.getElementById('weatherTemp');
    const humEl = document.getElementById('weatherHumidity');
    const windEl = document.getElementById('weatherWind');
    const rainEl = document.getElementById('weatherRain');
    const noteEl = document.getElementById('weatherDisclaimer');

    try {
      if (sourceEl) sourceEl.textContent = 'Fetching...';
      let data;
      if (window.FG?.apiOnline) {
        const resp = await fetch('/api/weather/live');
        data = await resp.json();
        if (!resp.ok || !data.current) throw new Error(data.error || 'Weather feed unavailable');
      } else {
        const lat = Number(window.FG?.state?.hq?.lat || 11.58);
        const lng = Number(window.FG?.state?.hq?.lng || 76.56);
        const resp = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,rain,weather_code`
        );
        const raw = await resp.json();
        if (!resp.ok || !raw.current) throw new Error('Weather feed unavailable');
        data = { lat, lng, current: raw.current };
      }
      if (tempEl) tempEl.textContent = `${Math.round(data.current.temperature_2m)}°C`;
      if (humEl) humEl.textContent = `${Math.round(data.current.relative_humidity_2m)}%`;
      if (windEl) windEl.textContent = `${Math.round(data.current.wind_speed_10m)} km/h`;
      if (rainEl) rainEl.textContent = `${data.current.rain ?? 0} mm`;
      if (sourceEl) {
        sourceEl.className = 'badge badge-live';
        sourceEl.textContent = 'LIVE OPEN-METEO';
      }
      if (noteEl) noteEl.textContent = `Real-time Open-Meteo reading for reserve coords (${data.lat}, ${data.lng}).`;
      window.FG?.toast('Live Open-Meteo weather loaded.');
    } catch (err) {
      if (sourceEl) {
        sourceEl.className = 'badge badge-sim';
        sourceEl.textContent = 'DEMO VALUES';
      }
      window.FG?.toast('Live weather unavailable offline; showing illustrative demo values.', 'warn');
    }
  };

  window.addEventListener('DOMContentLoaded', () => {
    setupImagePreview('wildlifeFile', 'wildlifePreview');
    setupImagePreview('plantFile', 'plantPreview');
    ['temperature', 'humidity', 'wind'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('input', updateClimate);
    });
    updateClimate();
    window.previewAlert();
  });
})();
