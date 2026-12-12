/**
 * 3. AI FOREST SURVEILLANCE MODULE
 * Combines:
 *  - Real TensorFlow.js COCO-SSD live neural object detection (Person, Vehicles, COCO Animals)
 *  - Real local Canvas Pixel Spectrum Heuristic (Green Canopy %, Flame-spectrum %, Gray-haze %)
 *  - Custom REST Model Endpoint Connector
 *  - Live Webcam (getUserMedia with permission) + Uploaded Image/Video frame capture
 *  - Clearly labeled SIMULATED DEMONSTRATION feeds & scenarios (never misrepresented as real AI!)
 */
(function () {
  let cocoModel = null;
  let modelStatus = 'Not Loaded (Click Load or Analyze)';
  let activeSource = 'CAM-A1';
  let webcamStream = null;
  let webcamInterval = null;
  let lastAnalysis = null;

  const DEMO_FEEDS = [
    { id: 'CAM-A1', name: 'CAM-A1 North Ridge Tower', type: 'Fixed Optical Tower', zone: 'A', simulated: true, desc: 'Canopy horizon & access trail watch' },
    { id: 'CAM-B4', name: 'CAM-B4 Timber Boundary', type: 'Thermal + Acoustic Post', zone: 'B', simulated: true, desc: 'Timber boundary intrusion monitor' },
    { id: 'CAM-C2', name: 'CAM-C2 River Waterhole', type: 'Camera Trap Node', zone: 'C', simulated: true, desc: 'Wildlife corridor observation' },
    { id: 'DRONE-V1', name: 'DRONE-V1 Canopy Patrol', type: 'Aerial Recon Drone', zone: 'B', simulated: true, desc: 'Deforestation & smoke sweep' },
    { id: 'UPLOAD', name: 'Uploaded Image / Video', type: 'Local File Input', zone: 'A', simulated: false, desc: 'Run live TF.js / pixel telemetry on your media' },
    { id: 'WEBCAM', name: 'Live Camera (getUserMedia)', type: 'Live Hardware Camera', zone: 'HQ', simulated: false, desc: 'Real-time live camera object detection' }
  ];

  const SCENARIO_PRESETS = {
    fire: { category: 'Forest Fire & Smoke Detection', zone: 'B', severity: 'Critical', summary: 'Simulated thermal spike + rising smoke plume along dry brush corridor.' },
    logging: { category: 'Illegal Logging Detection', zone: 'B', severity: 'High', summary: 'Simulated acoustic chainsaw pattern + canopy opening alert.' },
    human: { category: 'Unauthorized Human Activity', zone: 'C', severity: 'High', summary: 'Simulated nocturnal human intrusion inside Restricted Core C.' },
    animal: { category: 'Animal Movement Detection', zone: 'E', severity: 'Low', summary: 'Simulated elephant herd movement crossing West Grassland corridor.' },
    vehicle: { category: 'Vehicle Movement Detection', zone: 'D', severity: 'Moderate', summary: 'Simulated unregistered pickup detected on restricted South Gate track.' },
    deforestation: { category: 'Deforestation Monitoring', zone: 'B', severity: 'High', summary: 'Simulated multi-date NDVI canopy loss comparison (-6.4% patch).' },
    boundary: { category: 'Forest Boundary Intrusion Alert', zone: 'A', severity: 'High', summary: 'Simulated perimeter fence breach near North Ridge station ST-A08.' }
  };

  function renderSurveillance() {
    const root = document.getElementById('ai-surveillance');
    const state = window.FG.state;
    if (!root || !state) return;

    const currentFeed = DEMO_FEEDS.find((f) => f.id === activeSource) || DEMO_FEEDS[0];
    const customEndpoint = state.siteConfig?.customAiEndpoint || '';

    root.innerHTML = `
      <div class="section-header-row">
        <div>
          <div class="section-title first">🤖 AI FOREST SURVEILLANCE & DRONE COMMAND</div>
          <p class="section-sub" style="margin-bottom:0">
            Supports <b>Real TensorFlow.js COCO-SSD</b> object detection (humans, vehicles, supported animals), real pixel vegetation/flame heuristics,
            custom inference endpoints, and clearly labeled <b>Simulated Pipeline Demonstrations</b>.
          </p>
        </div>
        <div class="btn-row">
          <span class="badge ${cocoModel ? 'badge-live' : 'badge-cyan'}" id="aiModelBadge">Model: ${window.FG.esc(modelStatus)}</span>
          <button class="btn primary" id="aiLoadModelBtn">⚡ Load TF.js COCO-SSD Model</button>
        </div>
      </div>

      <!-- CAMERA & DRONE FEED SELECTOR -->
      <div class="panel" style="margin-bottom:16px">
        <div class="panel-head">
          <span>📡 Camera & Drone Monitoring Feeds</span>
          <span class="badge badge-sim">Simulated Feeds Clearly Badged • Upload/Webcam Uses Live Inference</span>
        </div>
        <div class="panel-body">
          <div class="feed-grid">
            ${DEMO_FEEDS.map((f) => `
              <div class="feed-card ${f.id === activeSource ? 'active' : ''}" data-feed-select="${f.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px">
                  <b style="font-size:12px">${window.FG.esc(f.name)}</b>
                  <span class="badge ${f.simulated ? 'badge-sim' : 'badge-live'}">${f.simulated ? 'DEMO' : 'LIVE INPUT'}</span>
                </div>
                <div class="small">${window.FG.esc(f.type)} • Zone ${window.FG.esc(f.zone)}</div>
                <div class="small">${window.FG.esc(f.desc)}</div>
              </div>
            `).join('')}
          </div>
        </div>
      </div>

      <div class="grid demo-grid" style="margin-bottom:16px">
        <!-- LEFT: STAGE + UPLOAD + WEBCAM -->
        <div class="panel">
          <div class="panel-head">
            <span>🎥 Analysis Viewport — ${window.FG.esc(currentFeed.name)}</span>
            <span class="badge ${currentFeed.simulated ? 'badge-sim' : 'badge-live'}">${currentFeed.simulated ? 'SIMULATED DEMO FEED' : 'REAL MEDIA / CAMERA INPUT'}</span>
          </div>
          <div class="panel-body">
            <div class="ai-stage" id="aiStageContainer">
              <img id="aiTargetImage" alt="Surveillance input" style="display:none">
              <video id="aiTargetVideo" playsinline muted controls style="display:none"></video>
              <canvas id="aiOverlayCanvas" width="640" height="360"></canvas>
            </div>

            <div class="grid two-col" style="margin-top:12px">
              <div>
                <label>Upload Camera / Drone Photo or Video (Real AI Analysis)</label>
                <input type="file" id="aiMediaUpload" accept="image/*,video/*">
              </div>
              <div>
                <label>Custom Vision API Endpoint (Optional)</label>
                <input id="aiEndpointDisplay" value="${window.FG.esc(customEndpoint)}" placeholder="Configure in Admin Portal or leave blank" readonly>
              </div>
            </div>

            <div class="btn-row" style="margin-top:12px">
              <button class="btn primary" id="aiRunLiveBtn">🔍 Run Real TF.js + Pixel Analysis</button>
              <button class="btn cyan-btn" id="aiStartWebcamBtn">📷 Start Live Webcam</button>
              <button class="btn danger" id="aiStopWebcamBtn" style="${webcamStream ? '' : 'display:none'}">■ Stop Webcam</button>
              <button class="btn" id="aiCustomEndpointBtn">🌐 Query Custom AI Endpoint</button>
            </div>

            <p class="small" style="margin-top:8px">
              <b>Honest Model Scope:</b> TensorFlow.js COCO-SSD genuinely detects real <i>people, vehicles, and common COCO animals</i> in uploaded photos/videos/webcam.
              Fire/smoke, logging stumps, and deforestation indices below show either <b>Local Pixel Spectrum Heuristics</b> or <b>Simulated Scenario Demos</b>—never faked neural outputs.
            </p>
          </div>
        </div>

        <!-- RIGHT: ANALYSIS RESULTS & SIMULATED SCENARIOS -->
        <div class="panel">
          <div class="panel-head">
            <span>🧠 Detection Telemetry & Scenario Demonstrator</span>
            <span class="badge badge-cyan">7 Threat Modules</span>
          </div>
          <div class="panel-body">
            <div id="aiResultBox" class="item-card" style="margin-bottom:12px">
              ${lastAnalysis ? renderAnalysisSummary(lastAnalysis) : `
                <div class="item-title">Ready for Real Inference or Demo Walkthrough</div>
                <p class="small">Upload an image/video or start your webcam and click <b>Run Real TF.js + Pixel Analysis</b>, OR test the clearly labeled simulated scenarios below.</p>
              `}
            </div>

            <div style="margin-bottom:12px">
              <div class="small" style="margin-bottom:6px"><b>Simulated Pipeline Demonstrations</b> <span class="badge badge-sim">SIMULATED DEMO — NOT REAL DETECTION</span></div>
              <div class="btn-row">
                <button class="btn sm danger" data-ai-sim="fire">🔥 Fire & Smoke</button>
                <button class="btn sm warning" data-ai-sim="logging">🪓 Illegal Logging</button>
                <button class="btn sm warning" data-ai-sim="human">🚶 Unauthorized Human</button>
                <button class="btn sm cyan-btn" data-ai-sim="animal">🐘 Animal Movement</button>
                <button class="btn sm" data-ai-sim="vehicle">🚙 Vehicle Movement</button>
                <button class="btn sm" data-ai-sim="deforestation">🛰️ Deforestation</button>
                <button class="btn sm danger" data-ai-sim="boundary">🚧 Boundary Intrusion</button>
              </div>
            </div>

            <div>
              <b class="cyan" style="font-size:12px">Recent Surveillance Logs</b>
              <div class="scroll-list" style="max-height:200px;margin-top:6px">
                ${state.surveillanceLogs.map((l) => `
                  <div class="item-card">
                    <div class="item-head">
                      <div class="item-title">${window.FG.esc(l.category)}</div>
                      <span class="badge ${l.simulated ? 'badge-sim' : 'badge-live'}">${window.FG.esc(l.engine)}</span>
                    </div>
                    <div class="small">${window.FG.esc(l.sourceName)} • ${window.FG.fmtTime(l.timestamp)}</div>
                    <div class="small">${window.FG.esc(l.summary)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    drawCurrentStage();

    // Bindings
    document.getElementById('aiLoadModelBtn')?.addEventListener('click', ensureCocoModel);
    document.getElementById('aiRunLiveBtn')?.addEventListener('click', runRealAnalysis);
    document.getElementById('aiStartWebcamBtn')?.addEventListener('click', startWebcam);
    document.getElementById('aiStopWebcamBtn')?.addEventListener('click', stopWebcam);
    document.getElementById('aiCustomEndpointBtn')?.addEventListener('click', runCustomEndpoint);
    document.getElementById('aiMediaUpload')?.addEventListener('change', handleUploadFile);

    root.querySelectorAll('[data-feed-select]').forEach((card) => {
      card.addEventListener('click', () => {
        activeSource = card.dataset.feedSelect;
        if (activeSource === 'WEBCAM') startWebcam();
        else {
          if (webcamStream && activeSource !== 'WEBCAM') stopWebcam();
          renderSurveillance();
        }
      });
    });

    root.querySelectorAll('[data-ai-sim]').forEach((btn) => {
      btn.addEventListener('click', () => triggerSimulatedScenario(btn.dataset.aiSim));
    });
  }

  function renderAnalysisSummary(res) {
    return `
      <div class="item-head">
        <div class="item-title">${window.FG.esc(res.headline)}</div>
        <span class="badge ${res.simulated ? 'badge-sim' : 'badge-live'}">${window.FG.esc(res.engineLabel)}</span>
      </div>
      <div class="small">${window.FG.esc(res.detail)}</div>
      ${res.heuristics ? `
        <div class="stat-row"><span>Canopy Greenness Index (Heuristic)</span><b class="green">${res.heuristics.greenPct}%</b></div>
        <div class="stat-row"><span>Flame-Spectrum Pixels (Heuristic)</span><b class="${res.heuristics.flamePct > 5 ? 'danger-text' : 'cyan'}">${res.heuristics.flamePct}%</b></div>
        <div class="stat-row"><span>Low-Saturation Haze Pixels (Heuristic)</span><b class="warning-text">${res.heuristics.hazePct}%</b></div>
      ` : ''}
      ${res.detections?.length ? `
        <div style="margin-top:8px">
          <b class="green" style="font-size:11px">Real COCO-SSD Object Detections:</b>
          <div class="btn-row" style="margin-top:4px">
            ${res.detections.map((d) => `<span class="badge badge-live">${window.FG.esc(d.class)} (${Math.round(d.score * 100)}%) — ${window.FG.esc(d.forestTag)}</span>`).join('')}
          </div>
        </div>
      ` : ''}
    `;
  }

  function drawCurrentStage() {
    const canvas = document.getElementById('aiOverlayCanvas');
    const img = document.getElementById('aiTargetImage');
    const video = document.getElementById('aiTargetVideo');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    if (activeSource === 'UPLOAD' && ((img && img.src && img.style.display !== 'none') || (video && video.src && video.style.display !== 'none'))) {
      return;
    }
    if (activeSource === 'WEBCAM' && webcamStream) return;

    // Render crisp clearly labeled SIMULATED DEMO visual canvas for Tower/Drone feeds
    canvas.width = 640;
    canvas.height = 360;
    const grad = ctx.createLinearGradient(0, 0, 0, 360);
    grad.addColorStop(0, '#072228');
    grad.addColorStop(0.55, '#0b3426');
    grad.addColorStop(1, '#031510');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 640, 360);

    // Horizon grid
    ctx.strokeStyle = 'rgba(56, 245, 138, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 0; x < 640; x += 40) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 360); ctx.stroke();
    }
    for (let y = 0; y < 360; y += 40) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(640, y); ctx.stroke();
    }

    // Stylized canopy hills
    ctx.fillStyle = 'rgba(22, 84, 56, 0.72)';
    ctx.beginPath();
    ctx.moveTo(0, 260);
    ctx.quadraticCurveTo(150, 175, 320, 240);
    ctx.quadraticCurveTo(490, 160, 640, 230);
    ctx.lineTo(640, 360); ctx.lineTo(0, 360); ctx.closePath();
    ctx.fill();

    // Clear watermark banner
    ctx.fillStyle = 'rgba(255, 189, 54, 0.2)';
    ctx.fillRect(14, 14, 612, 34);
    ctx.strokeStyle = '#ffbd36';
    ctx.strokeRect(14, 14, 612, 34);
    ctx.fillStyle = '#ffd67a';
    ctx.font = 'bold 13px Inter, sans-serif';
    ctx.fillText(`SIMULATED DEMO FEED (${activeSource}) — NOT LIVE CAMERA HARDWARE`, 26, 36);

    ctx.fillStyle = '#9ab9b0';
    ctx.font = '12px Inter, sans-serif';
    ctx.fillText('Upload an image/video or start Webcam above to run real TensorFlow.js object detection.', 26, 336);
  }

  async function ensureCocoModel() {
    if (cocoModel) return cocoModel;
    if (typeof window.cocoSsd === 'undefined' || typeof window.tf === 'undefined') {
      modelStatus = 'TensorFlow.js scripts unavailable';
      updateModelBadge();
      window.FG.toast('TF.js bundle not loaded.', 'warn');
      return null;
    }
    modelStatus = 'Loading COCO-SSD weights...';
    updateModelBadge();
    try {
      cocoModel = await window.cocoSsd.load();
      modelStatus = 'LIVE MODEL READY (COCO-SSD)';
      updateModelBadge();
      window.FG.toast('TensorFlow.js COCO-SSD model loaded successfully!');
      return cocoModel;
    } catch (err) {
      modelStatus = 'Offline — Model Weights Unavailable';
      updateModelBadge();
      window.FG.toast('Could not download COCO-SSD weights (offline?). Pixel heuristics & demo mode remain active.', 'warn');
      return null;
    }
  }

  function updateModelBadge() {
    const b = document.getElementById('aiModelBadge');
    if (b) {
      b.textContent = `Model: ${modelStatus}`;
      b.className = `badge ${cocoModel ? 'badge-live' : 'badge-warn'}`;
    }
  }

  function mapCocoClassToForestTag(cls) {
    if (cls === 'person') return 'Unauthorized Human Activity';
    if (['car', 'truck', 'motorcycle', 'bus', 'bicycle'].includes(cls)) return 'Vehicle Movement';
    if (['bird', 'cat', 'dog', 'horse', 'sheep', 'cow', 'elephant', 'bear', 'zebra', 'giraffe'].includes(cls)) {
      return 'Animal Movement';
    }
    return 'General Object';
  }

  function computePixelHeuristics(sourceEl) {
    const off = document.createElement('canvas');
    off.width = 160;
    off.height = 90;
    const ctx = off.getContext('2d');
    ctx.drawImage(sourceEl, 0, 0, 160, 90);
    const data = ctx.getImageData(0, 0, 160, 90).data;
    const total = 160 * 90;
    let greenCount = 0;
    let flameCount = 0;
    let hazeCount = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i], g = data[i + 1], b = data[i + 2];
      const exG = 2 * g - r - b;
      if (exG > 22 && g > 45) greenCount++;
      if (r > 205 && g > 75 && g < 210 && b < 95 && r - b > 100) flameCount++;
      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      if (maxC > 155 && maxC - minC < 24) hazeCount++;
    }

    return {
      greenPct: Number(((greenCount / total) * 100).toFixed(1)),
      flamePct: Number(((flameCount / total) * 100).toFixed(1)),
      hazePct: Number(((hazeCount / total) * 100).toFixed(1))
    };
  }

  function handleUploadFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    stopWebcam();
    activeSource = 'UPLOAD';
    const img = document.getElementById('aiTargetImage');
    const video = document.getElementById('aiTargetVideo');
    const canvas = document.getElementById('aiOverlayCanvas');
    const ctx = canvas?.getContext('2d');
    if (ctx) ctx.clearRect(0, 0, canvas.width, canvas.height);

    const url = URL.createObjectURL(file);
    if (file.type.startsWith('video/')) {
      if (img) img.style.display = 'none';
      if (video) {
        video.src = url;
        video.style.display = 'block';
        video.onloadeddata = () => {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 360;
        };
      }
    } else if (file.type.startsWith('image/')) {
      if (video) video.style.display = 'none';
      if (img) {
        img.src = url;
        img.style.display = 'block';
        img.onload = () => {
          canvas.width = img.naturalWidth || 640;
          canvas.height = img.naturalHeight || 360;
        };
      }
    }
    window.FG.toast(`Loaded ${file.name}. Click "Run Real TF.js + Pixel Analysis" to analyze.`);
  }

  async function runRealAnalysis() {
    const img = document.getElementById('aiTargetImage');
    const video = document.getElementById('aiTargetVideo');
    const canvas = document.getElementById('aiOverlayCanvas');
    const sourceEl = (video && video.style.display !== 'none' && video.readyState >= 2)
      ? video
      : (img && img.style.display !== 'none' && img.complete)
        ? img
        : null;

    if (!sourceEl) {
      window.FG.toast('Please upload a photo/video or start Webcam first to run real analysis.', 'warn');
      return;
    }

    const w = sourceEl.videoWidth || sourceEl.naturalWidth || 640;
    const h = sourceEl.videoHeight || sourceEl.naturalHeight || 360;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, w, h);

    let heuristics = null;
    try {
      heuristics = computePixelHeuristics(sourceEl);
    } catch { /* tainted canvas guard */ }

    const model = await ensureCocoModel();
    let detections = [];
    if (model) {
      const raw = await model.detect(sourceEl);
      detections = raw.map((d) => ({ ...d, forestTag: mapCocoClassToForestTag(d.class) }));

      detections.forEach((d) => {
        const [x, y, bw, bh] = d.bbox;
        ctx.strokeStyle = '#38f58a';
        ctx.lineWidth = Math.max(2, Math.round(w / 240));
        ctx.strokeRect(x, y, bw, bh);
        const label = `${d.class} ${Math.round(d.score * 100)}%`;
        ctx.fillStyle = 'rgba(3, 20, 17, 0.85)';
        ctx.fillRect(x, Math.max(0, y - 22), ctx.measureText(label).width + 14, 22);
        ctx.fillStyle = '#38f58a';
        ctx.font = 'bold 13px Inter, sans-serif';
        ctx.fillText(label, x + 6, Math.max(15, y - 6));
      });
    }

    lastAnalysis = {
      headline: detections.length ? `${detections.length} Real Object(s) Detected` : 'Real Pixel & Model Scan Complete (0 COCO Objects)',
      engineLabel: model ? 'LIVE COCO-SSD + PIXEL HEURISTIC' : 'PIXEL HEURISTIC ONLY (COCO-SSD OFFLINE)',
      simulated: false,
      detail: model
        ? 'Bounding boxes and scores above are generated in real time by TensorFlow.js COCO-SSD.'
        : 'COCO-SSD model weights could not load; optical green/flame/haze pixel percentages are real measurements.',
      heuristics,
      detections
    };

    const box = document.getElementById('aiResultBox');
    if (box) box.innerHTML = renderAnalysisSummary(lastAnalysis);

    await window.FG.request('POST', '/api/surveillance', {
      sourceName: activeSource === 'WEBCAM' ? 'Live Webcam Frame' : 'Uploaded Media',
      engine: lastAnalysis.engineLabel,
      simulated: false,
      category: detections.length ? detections[0].forestTag : 'Optical Canopy & Hazard Scan',
      confidenceLabel: 'Live Browser Inference',
      summary: `${detections.length} COCO objects; Canopy ExG ${heuristics?.greenPct ?? 0}%, Flame-spectrum ${heuristics?.flamePct ?? 0}%`,
      actor: window.FG.currentUser?.name
    }, (st) => {
      st.surveillanceLogs.unshift({
        id: `SUR-${Date.now()}`,
        sourceName: 'Live Browser Input',
        engine: lastAnalysis.engineLabel,
        simulated: false,
        category: detections.length ? detections[0].forestTag : 'Optical Scan',
        summary: lastAnalysis.headline,
        timestamp: new Date().toISOString()
      });
    });
  }

  async function startWebcam() {
    if (!navigator.mediaDevices?.getUserMedia) {
      window.FG.toast('Webcam API not available in this browser.', 'warn');
      return;
    }
    try {
      webcamStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      activeSource = 'WEBCAM';
      renderSurveillance();
      const video = document.getElementById('aiTargetVideo');
      const img = document.getElementById('aiTargetImage');
      if (img) img.style.display = 'none';
      if (video) {
        video.srcObject = webcamStream;
        video.style.display = 'block';
        await video.play();
      }
      window.FG.toast('Live webcam active. Click "Run Real TF.js + Pixel Analysis" to analyze frames.');
    } catch (err) {
      window.FG.toast('Camera permission denied or no camera found.', 'warn');
    }
  }

  function stopWebcam() {
    if (webcamInterval) { clearInterval(webcamInterval); webcamInterval = null; }
    if (webcamStream) {
      webcamStream.getTracks().forEach((t) => t.stop());
      webcamStream = null;
    }
    const video = document.getElementById('aiTargetVideo');
    if (video) { video.srcObject = null; video.style.display = 'none'; }
  }

  async function runCustomEndpoint() {
    const endpoint = window.FG.state.siteConfig?.customAiEndpoint;
    if (!endpoint) {
      window.FG.toast('No custom AI endpoint configured. Set one in Admin & Site Builder.', 'warn');
      return;
    }
    try {
      const canvas = document.getElementById('aiOverlayCanvas');
      const payload = { imageDataUrl: canvas?.toDataURL('image/jpeg', 0.8), source: activeSource };
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const result = await resp.json();
      lastAnalysis = {
        headline: 'Custom AI Endpoint Response',
        engineLabel: 'CUSTOM MODEL API',
        simulated: false,
        detail: JSON.stringify(result).slice(0, 220),
        heuristics: null,
        detections: []
      };
      const box = document.getElementById('aiResultBox');
      if (box) box.innerHTML = renderAnalysisSummary(lastAnalysis);
      window.FG.toast('Custom AI endpoint inference completed.');
    } catch (err) {
      window.FG.toast(`Custom endpoint error: ${err.message}`, 'danger');
    }
  }

  async function triggerSimulatedScenario(key) {
    const preset = SCENARIO_PRESETS[key];
    if (!preset) return;
    lastAnalysis = {
      headline: `[DEMO SCENARIO] ${preset.category}`,
      engineLabel: 'SIMULATED DEMONSTRATION — NOT REAL AI',
      simulated: true,
      detail: `${preset.summary} (Zone ${preset.zone}, Severity: ${preset.severity})`,
      heuristics: null,
      detections: []
    };

    // Draw simulated bounding box banner on stage canvas if demo feed active
    drawCurrentStage();
    const canvas = document.getElementById('aiOverlayCanvas');
    if (canvas && activeSource !== 'UPLOAD' && activeSource !== 'WEBCAM') {
      const ctx = canvas.getContext('2d');
      ctx.strokeStyle = '#ff5757';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(190, 125, 250, 145);
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(130, 20, 20, 0.85)';
      ctx.fillRect(190, 100, 250, 25);
      ctx.fillStyle = '#ffd4d4';
      ctx.font = 'bold 12px Inter, sans-serif';
      ctx.fillText(`DEMO: ${preset.category}`, 198, 117);
    }

    await window.FG.request('POST', '/api/surveillance', {
      sourceName: `${activeSource} (Demo Scenario)`,
      engine: 'Simulated Demo Scenario',
      simulated: true,
      category: preset.category,
      confidenceLabel: 'Demo Scenario — Not Real AI',
      summary: preset.summary,
      actor: window.FG.currentUser?.name
    }, (st) => {
      st.surveillanceLogs.unshift({
        id: `SUR-${Date.now()}`,
        sourceName: activeSource,
        engine: 'Simulated Demo Scenario',
        simulated: true,
        category: preset.category,
        summary: preset.summary,
        timestamp: new Date().toISOString()
      });
    });

    window.FG.toast(`Simulated scenario logged: ${preset.category}`, 'warn');
  }

  window.FGAISurveillance = { render: renderSurveillance, stopWebcam };
  window.FG.subscribe(() => {
    if (window.FG.activeView === 'ai-surveillance' || document.body.classList.contains('show-all-sections')) {
      renderSurveillance();
    }
  });
})();
