/**
 * Seed data generator for FORESTGUARD AI - Advanced Forest Management System.
 * Preserves the original 5-zone / 50-station / 5-base-camp / 1-HQ architecture
 * while seeding operational records across all 9 integrated modules.
 */

function generateStationsForZones(zones) {
  const stations = [];
  zones.forEach((zone) => {
    const [centerLat, centerLng] = zone.center;
    for (let i = 1; i <= zone.stationCount; i++) {
      const angle = (i / zone.stationCount) * Math.PI * 2;
      const radius = 0.008 + (i % 3) * 0.004;
      const lat = Number((centerLat + Math.sin(angle) * radius).toFixed(5));
      const lng = Number((centerLng + Math.cos(angle) * radius * 1.15).toFixed(5));
      stations.push({
        id: `ST-${zone.id}${String(i).padStart(2, '0')}`,
        name: `Zone ${zone.id} Sensor Node ${i}`,
        zone: zone.id,
        lat,
        lng,
        battery: 72 + ((i * 7 + zone.id.charCodeAt(0)) % 26),
        solar: i % 4 === 0 ? 'Moderate' : 'Good',
        status: 'Online',
        type: i % 3 === 0 ? 'Thermal + Acoustic' : i % 2 === 0 ? 'Camera Trap' : 'Microclimate Node',
        simulated: true
      });
    }
  });
  return stations;
}

function createInitialState() {
  const now = new Date();
  const isoAgo = (mins) => new Date(now.getTime() - mins * 60000).toISOString();

  const zones = [
    {
      id: 'A',
      name: 'Zone A — North Ridge Sector',
      areaKm2: 5,
      stationCount: 10,
      baseCamp: { name: 'Base Camp A', lat: 11.612, lng: 76.532 },
      center: [11.612, 76.532],
      coverage: 85,
      canopyHealth: 91,
      status: 'Normal',
      restricted: false,
      assignedOfficerId: 'sub-01',
      polygon: [
        [11.632, 76.505],
        [11.635, 76.558],
        [11.594, 76.560],
        [11.592, 76.508]
      ]
    },
    {
      id: 'B',
      name: 'Zone B — Highland Timber Sector',
      areaKm2: 5,
      stationCount: 10,
      baseCamp: { name: 'Base Camp B', lat: 11.614, lng: 76.588 },
      center: [11.614, 76.588],
      coverage: 72,
      canopyHealth: 86,
      status: 'Watch',
      restricted: false,
      assignedOfficerId: 'sub-01',
      polygon: [
        [11.635, 76.560],
        [11.632, 76.615],
        [11.594, 76.612],
        [11.594, 76.560]
      ]
    },
    {
      id: 'C',
      name: 'Zone C — River Sanctuary Core',
      areaKm2: 5,
      stationCount: 10,
      baseCamp: { name: 'Base Camp C', lat: 11.576, lng: 76.592 },
      center: [11.576, 76.592],
      coverage: 91,
      canopyHealth: 95,
      status: 'Restricted Core',
      restricted: true,
      assignedOfficerId: 'sub-02',
      polygon: [
        [11.594, 76.560],
        [11.594, 76.616],
        [11.554, 76.618],
        [11.556, 76.562]
      ]
    },
    {
      id: 'D',
      name: 'Zone D — Southern Buffer Sector',
      areaKm2: 5,
      stationCount: 10,
      baseCamp: { name: 'Base Camp D', lat: 11.546, lng: 76.558 },
      center: [11.546, 76.558],
      coverage: 78,
      canopyHealth: 88,
      status: 'Normal',
      restricted: false,
      assignedOfficerId: 'sub-03',
      polygon: [
        [11.556, 76.528],
        [11.554, 76.596],
        [11.522, 76.592],
        [11.524, 76.525]
      ]
    },
    {
      id: 'E',
      name: 'Zone E — West Grassland Corridor',
      areaKm2: 5,
      stationCount: 10,
      baseCamp: { name: 'Base Camp E', lat: 11.574, lng: 76.526 },
      center: [11.574, 76.526],
      coverage: 88,
      canopyHealth: 90,
      status: 'Normal',
      restricted: false,
      assignedOfficerId: 'sub-03',
      polygon: [
        [11.592, 76.504],
        [11.594, 76.560],
        [11.556, 76.562],
        [11.556, 76.504]
      ]
    }
  ];

  const restrictedAreas = [
    {
      id: 'RES-C1',
      name: 'Core Elephant & Tiger Breeding Sanctuary',
      zone: 'C',
      reason: 'Strict No-Entry Ecological Core',
      polygon: [
        [11.588, 76.572],
        [11.588, 76.602],
        [11.564, 76.602],
        [11.564, 76.572]
      ]
    },
    {
      id: 'RES-E2',
      name: 'Rare Orchid & Endemic Flora Reserve',
      zone: 'E',
      reason: 'Protected Botanical Buffer — Botanist Permit Only',
      polygon: [
        [11.582, 76.512],
        [11.582, 76.530],
        [11.568, 76.530],
        [11.568, 76.512]
      ]
    }
  ];

  const users = [
    {
      id: 'admin-01',
      badgeId: 'ADM-001',
      name: 'Dr. Kavitha Sundaram',
      role: 'Administrator',
      title: 'Forest Department Administrator',
      assignedZones: ['A', 'B', 'C', 'D', 'E'],
      team: 'Central Command HQ',
      phone: 'HQ-EXT-100',
      pin: 'admin123',
      active: true,
      attendance: 'Present',
      checkInTime: isoAgo(290),
      lat: 11.580,
      lng: 76.560,
      gpsMode: 'hq-fixed',
      performanceScore: 98
    },
    {
      id: 'officer-01',
      badgeId: 'FO-101',
      name: 'RFO Vikram Rathore',
      role: 'Forest Officer',
      title: 'Senior Range Forest Officer',
      assignedZones: ['A', 'B', 'C'],
      team: 'North & Core Command',
      phone: 'RFO-EXT-201',
      pin: 'officer123',
      active: true,
      attendance: 'Present',
      checkInTime: isoAgo(260),
      lat: 11.582,
      lng: 76.563,
      gpsMode: 'simulated-demo',
      performanceScore: 95
    },
    {
      id: 'officer-02',
      badgeId: 'FO-102',
      name: 'DFO Ananya Nair',
      role: 'Forest Officer',
      title: 'Divisional Forest Officer',
      assignedZones: ['D', 'E'],
      team: 'South & West Command',
      phone: 'DFO-EXT-202',
      pin: 'officer123',
      active: true,
      attendance: 'Present',
      checkInTime: isoAgo(240),
      lat: 11.568,
      lng: 76.554,
      gpsMode: 'simulated-demo',
      performanceScore: 94
    },
    {
      id: 'sub-01',
      badgeId: 'SFO-201',
      name: 'Arjun Verma',
      role: 'Subordinate Forest Officer',
      title: 'Beat Forest Guard — North & Timber',
      assignedZones: ['A', 'B'],
      team: 'Patrol Team Alpha',
      phone: 'FIELD-301',
      pin: 'ranger123',
      active: true,
      attendance: 'On Patrol',
      checkInTime: isoAgo(180),
      lat: 11.610,
      lng: 76.544,
      gpsMode: 'simulated-demo',
      performanceScore: 92
    },
    {
      id: 'sub-02',
      badgeId: 'SFO-202',
      name: 'Meera Krishnan',
      role: 'Subordinate Forest Officer',
      title: 'Wildlife Beat Officer — Sanctuary Core',
      assignedZones: ['C'],
      team: 'Patrol Team Bravo',
      phone: 'FIELD-302',
      pin: 'ranger123',
      active: true,
      attendance: 'On Patrol',
      checkInTime: isoAgo(165),
      lat: 11.577,
      lng: 76.590,
      gpsMode: 'simulated-demo',
      performanceScore: 96
    },
    {
      id: 'sub-03',
      badgeId: 'SFO-203',
      name: 'Karthik Raja',
      role: 'Subordinate Forest Officer',
      title: 'Rapid Patrol Officer — South & West',
      assignedZones: ['D', 'E'],
      team: 'Patrol Team Charlie',
      phone: 'FIELD-303',
      pin: 'ranger123',
      active: true,
      attendance: 'Standby',
      checkInTime: isoAgo(140),
      lat: 11.547,
      lng: 76.557,
      gpsMode: 'simulated-demo',
      performanceScore: 89
    },
    {
      id: 'patrol-01',
      badgeId: 'PT-301',
      name: 'Patrol Team Alpha',
      role: 'Patrol Team',
      title: 'Mobile Field Rapid Unit',
      assignedZones: ['A', 'B'],
      team: 'Patrol Team Alpha',
      phone: 'RADIO-CH4',
      pin: 'patrol123',
      active: true,
      attendance: 'On Patrol',
      checkInTime: isoAgo(170),
      lat: 11.613,
      lng: 76.578,
      gpsMode: 'simulated-demo',
      performanceScore: 91
    }
  ];

  const patrols = [
    {
      id: 'PAT-2026-101',
      officerId: 'sub-01',
      officerName: 'Arjun Verma',
      team: 'Patrol Team Alpha',
      zone: 'B',
      objective: 'Inspect northern timber boundary & acoustic node ST-B04',
      status: 'Active',
      gpsSource: 'Simulated Demo Trail',
      startTime: isoAgo(95),
      endTime: null,
      distanceKm: 4.2,
      checkpointsCompleted: 3,
      checkpointsTotal: 5,
      route: [
        [11.612, 76.532],
        [11.615, 76.555],
        [11.616, 76.576],
        [11.610, 76.588]
      ]
    },
    {
      id: 'PAT-2026-102',
      officerId: 'sub-02',
      officerName: 'Meera Krishnan',
      team: 'Patrol Team Bravo',
      zone: 'C',
      objective: 'River Sanctuary waterhole & corridor wildlife sweep',
      status: 'Active',
      gpsSource: 'Simulated Demo Trail',
      startTime: isoAgo(65),
      endTime: null,
      distanceKm: 3.1,
      checkpointsCompleted: 2,
      checkpointsTotal: 4,
      route: [
        [11.576, 76.592],
        [11.582, 76.584],
        [11.577, 76.575]
      ]
    },
    {
      id: 'PAT-2026-098',
      officerId: 'sub-03',
      officerName: 'Karthik Raja',
      team: 'Patrol Team Charlie',
      zone: 'D',
      objective: 'South Gate perimeter fence & community buffer check',
      status: 'Completed',
      gpsSource: 'Simulated Demo Trail',
      startTime: isoAgo(420),
      endTime: isoAgo(270),
      distanceKm: 6.4,
      checkpointsCompleted: 5,
      checkpointsTotal: 5,
      route: [
        [11.546, 76.558],
        [11.536, 76.548],
        [11.531, 76.565],
        [11.546, 76.558]
      ]
    }
  ];

  const tasks = [
    {
      id: 'TSK-401',
      title: 'Verify acoustic anomaly near Ridge Sector B-04',
      zone: 'B',
      assignedTo: 'sub-01',
      assignedToName: 'Arjun Verma',
      assignedBy: 'RFO Vikram Rathore',
      shift: '06:00 – 14:00',
      priority: 'High',
      status: 'In Progress',
      dueTime: '12:30',
      notes: 'Inspect trail for unauthorized timber cutting tools and log photo evidence.'
    },
    {
      id: 'TSK-402',
      title: 'Sanctuary River Camera-Trap SD & Solar Check',
      zone: 'C',
      assignedTo: 'sub-02',
      assignedToName: 'Meera Krishnan',
      assignedBy: 'RFO Vikram Rathore',
      shift: '07:00 – 15:00',
      priority: 'Medium',
      status: 'Completed',
      dueTime: '11:00',
      notes: 'All 4 core corridor nodes verified online.'
    },
    {
      id: 'TSK-403',
      title: 'Southern Buffer Village Outreach & Fence Inspection',
      zone: 'D',
      assignedTo: 'sub-03',
      assignedToName: 'Karthik Raja',
      assignedBy: 'DFO Ananya Nair',
      shift: '14:00 – 22:00',
      priority: 'Medium',
      status: 'Pending',
      dueTime: '17:30',
      notes: 'Check elephant deterrent solar fence voltage and collect community notes.'
    }
  ];

  const reports = [
    {
      id: 'RPT-501',
      title: 'Potential Chainsaw Acoustic Burst & Fresh Stump Signs',
      category: 'Illegal Logging',
      zone: 'B',
      lat: 11.617,
      lng: 76.584,
      submittedBy: 'sub-01',
      submittedByName: 'Arjun Verma',
      submittedRole: 'Subordinate Forest Officer',
      timestamp: isoAgo(48),
      status: 'Pending Review',
      severity: 'High',
      description: 'Heard intermittent saw noise near northern boundary line; discovered freshly cut hardwood branches along dry stream.',
      media: [],
      reviewedBy: null,
      reviewRemark: '',
      reviewedAt: null
    },
    {
      id: 'RPT-502',
      title: 'Thermal Smoke Plume Along Dry Scrub Border',
      category: 'Fire & Smoke',
      zone: 'B',
      lat: 11.608,
      lng: 76.597,
      submittedBy: 'sub-01',
      submittedByName: 'Arjun Verma',
      submittedRole: 'Subordinate Forest Officer',
      timestamp: isoAgo(125),
      status: 'Approved',
      severity: 'High',
      description: 'White smoke spotted 400m east of Base Camp B; verified as dry-leaf brush ignition and contained by firebreak team.',
      media: [],
      reviewedBy: 'RFO Vikram Rathore',
      reviewRemark: 'Approved. Rapid containment documented and firebreak cleared.',
      reviewedAt: isoAgo(95)
    },
    {
      id: 'RPT-503',
      title: 'Asian Elephant Herd Crossing River Corridor',
      category: 'Wildlife Sighting',
      zone: 'C',
      lat: 11.578,
      lng: 76.586,
      submittedBy: 'sub-02',
      submittedByName: 'Meera Krishnan',
      submittedRole: 'Subordinate Forest Officer',
      timestamp: isoAgo(75),
      status: 'Approved',
      severity: 'Low',
      description: 'Herd of 7 elephants including 2 calves moving southwest toward waterhole. Corridor road signposted for safety.',
      media: [],
      reviewedBy: 'RFO Vikram Rathore',
      reviewRemark: 'Logged to Wildlife Migration Observatory. Precise coordinates masked from public.',
      reviewedAt: isoAgo(50)
    },
    {
      id: 'RPT-504',
      title: 'Community Complaint: Night Vehicle Lights Near South Gate',
      category: 'Community Complaint',
      zone: 'D',
      lat: 11.534,
      lng: 76.555,
      submittedBy: 'sub-03',
      submittedByName: 'Karthik Raja',
      submittedRole: 'Subordinate Forest Officer',
      timestamp: isoAgo(30),
      status: 'Pending Review',
      severity: 'Moderate',
      description: 'Village volunteer reported an unregistered pickup truck idling outside South Gate perimeter around 02:15 hrs.',
      media: [],
      reviewedBy: null,
      reviewRemark: '',
      reviewedAt: null
    }
  ];

  const emergencies = [
    {
      id: 'EMG-901',
      category: 'Illegal Logging',
      title: 'Suspected Timber Extraction Activity — Ridge Sector B',
      zone: 'B',
      lat: 11.617,
      lng: 76.584,
      severity: 'High',
      status: 'Dispatched',
      isSOS: false,
      reportedBy: 'Arjun Verma (SFO-201)',
      assignedOfficers: ['sub-01', 'patrol-01'],
      createdAt: isoAgo(45),
      timeline: [
        { time: isoAgo(45), actor: 'Arjun Verma', action: 'Reported', note: 'Submitted field evidence of fresh felling near ST-B04.' },
        { time: isoAgo(38), actor: 'RFO Vikram Rathore', action: 'Dispatched', note: 'Assigned Patrol Team Alpha for interception & boundary sweep.' }
      ],
      closureReport: null
    },
    {
      id: 'EMG-900',
      category: 'Forest Fire',
      title: 'Dry Scrub Brush Ignition — East Slope B',
      zone: 'B',
      lat: 11.608,
      lng: 76.597,
      severity: 'Moderate',
      status: 'Contained',
      isSOS: false,
      reportedBy: 'Thermal Node ST-B07 (Demo)',
      assignedOfficers: ['sub-01'],
      createdAt: isoAgo(160),
      timeline: [
        { time: isoAgo(160), actor: 'Thermal Node ST-B07', action: 'Reported', note: 'Elevated heat + smoke signature detected in dry brush.' },
        { time: isoAgo(152), actor: 'RFO Vikram Rathore', action: 'Dispatched', note: 'Sent Beat Guard Arjun Verma with fire-beater kit.' },
        { time: isoAgo(110), actor: 'Arjun Verma', action: 'On Site', note: 'Fireline cut around 0.3 hectare patch.' },
        { time: isoAgo(95), actor: 'Arjun Verma', action: 'Contained', note: 'Active flames extinguished; cooling patrol ongoing.' }
      ],
      closureReport: null
    }
  ];

  const wildlife = {
    sightings: [
      {
        id: 'WL-301',
        species: 'Asian Elephant (Elephas maximus)',
        category: 'Endangered',
        count: 7,
        zone: 'C',
        behavior: 'Migrating toward waterhole with calves',
        health: 'Healthy',
        sensitiveMasked: true,
        lat: 11.578,
        lng: 76.586,
        reportedBy: 'Meera Krishnan',
        timestamp: isoAgo(75)
      },
      {
        id: 'WL-302',
        species: 'Bengal Tiger (Panthera tigris)',
        category: 'Endangered',
        count: 1,
        zone: 'C',
        behavior: 'Territorial pugmarks & camera-trap pass',
        health: 'Healthy',
        sensitiveMasked: true,
        lat: 11.570,
        lng: 76.595,
        reportedBy: 'Camera Node ST-C06 (Demo)',
        timestamp: isoAgo(210)
      },
      {
        id: 'WL-303',
        species: 'Spotted Deer (Axis axis)',
        category: 'Least Concern',
        count: 18,
        zone: 'E',
        behavior: 'Grazing along grassland corridor',
        health: 'Healthy',
        sensitiveMasked: false,
        lat: 11.573,
        lng: 76.525,
        reportedBy: 'Karthik Raja',
        timestamp: isoAgo(150)
      }
    ],
    endangeredSpecies: [
      { species: 'Bengal Tiger (Panthera tigris)', iucn: 'Endangered', estimatedPop: 14, trend: '+2 YoY', primaryZones: 'C, A', protectionRule: 'Exact GPS hidden from public layer' },
      { species: 'Asian Elephant (Elephas maximus)', iucn: 'Endangered', estimatedPop: 62, trend: 'Stable', primaryZones: 'C, E, D', protectionRule: 'Corridor alert priority' },
      { species: 'Indian Pangolin (Manis crassicaudata)', iucn: 'Endangered', estimatedPop: 9, trend: 'Vulnerable', primaryZones: 'B, C', protectionRule: 'Anti-poaching nocturnal sweep' },
      { species: 'Nilgiri Langur (Semnopithecus johnii)', iucn: 'Vulnerable', estimatedPop: 48, trend: '+4 YoY', primaryZones: 'A, C', protectionRule: 'Canopy corridor preservation' },
      { species: 'Great Hornbill (Buceros bicornis)', iucn: 'Vulnerable', estimatedPop: 19, trend: 'Stable', primaryZones: 'A, B', protectionRule: 'Nest tree protection zone' }
    ],
    incidents: [
      {
        id: 'WLI-101',
        type: 'Human-Wildlife Conflict',
        species: 'Asian Elephant',
        zone: 'D',
        severity: 'Moderate',
        status: 'Mitigated',
        summary: 'Crop edge raid prevented near southern hamlet using solar acoustic deterrent and safe herding.',
        reportedBy: 'Karthik Raja',
        timestamp: isoAgo(320)
      },
      {
        id: 'WLI-102',
        type: 'Injured Animal Report',
        species: 'Sambar Deer',
        zone: 'E',
        severity: 'High',
        status: 'Rescue Dispatched',
        summary: 'Limping adult deer spotted near western dry fence; veterinary unit notified.',
        reportedBy: 'Meera Krishnan',
        timestamp: isoAgo(55)
      }
    ]
  };

  const surveillanceLogs = [
    {
      id: 'SUR-701',
      sourceName: 'Drone Unit DRONE-V1 (Zone B)',
      engine: 'Simulated Demo Scenario',
      simulated: true,
      category: 'Canopy Disturbance / Logging Check',
      confidenceLabel: 'Demo Scenario — Not Real AI Output',
      summary: 'Simulated thermal + canopy scan demonstrating how unauthorized clearing triggers officer verification.',
      timestamp: isoAgo(44)
    }
  ];

  const messages = [
    {
      id: 'MSG-1',
      channel: 'hq-command',
      senderId: 'officer-01',
      senderName: 'RFO Vikram Rathore',
      senderRole: 'Forest Officer',
      type: 'Emergency Announcement',
      text: 'Priority Watch on Zone B Ridge Sector: Patrol Team Alpha verify fresh felling signs near ST-B04 and report back with photos.',
      timestamp: isoAgo(36)
    },
    {
      id: 'MSG-2',
      channel: 'patrol-ops',
      senderId: 'sub-01',
      senderName: 'Arjun Verma',
      senderRole: 'Subordinate Forest Officer',
      type: 'Team Update',
      text: 'En route to Checkpoint 4 in Zone B with Patrol Team Alpha. Acoustic trail logged; will upload photo evidence shortly.',
      timestamp: isoAgo(22)
    },
    {
      id: 'MSG-3',
      channel: 'wildlife-desk',
      senderId: 'sub-02',
      senderName: 'Meera Krishnan',
      senderRole: 'Subordinate Forest Officer',
      type: 'Report Notification',
      text: 'Elephant herd (7 individuals) safely crossed Zone C river bend. Public location masking enabled.',
      timestamp: isoAgo(18)
    },
    {
      id: 'MSG-4',
      channel: 'hq-command',
      senderId: 'admin-01',
      senderName: 'Dr. Kavitha Sundaram',
      senderRole: 'Administrator',
      type: 'Duty Notification',
      text: 'All afternoon shift beat officers please check in on attendance console before 14:00 hrs.',
      timestamp: isoAgo(10)
    }
  ];

  const analyticsBaseline = {
    note: 'Illustrative 12-month historical baseline dataset combined dynamically with live session records.',
    months: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    monthlyFires: [2, 4, 7, 9, 6, 1, 0, 1, 2, 3, 2, 1],
    forestAreaLossHa: [1.4, 2.1, 3.8, 4.2, 2.5, 0.8, 0.4, 0.6, 1.1, 1.3, 0.9, 0.5],
    wildlifeActivityIndex: [68, 72, 75, 70, 66, 82, 88, 91, 86, 84, 79, 77],
    illegalLoggingReports: [5, 4, 6, 8, 5, 3, 2, 3, 4, 5, 4, 3],
    avgResponseMinutes: [24, 22, 19, 18, 17, 15, 14, 14, 13, 12, 12, 11]
  };

  const siteConfig = {
    brandTitle: 'FORESTGUARD AI',
    tagline: 'PROTECT • PRESERVE • THRIVE',
    heroTitle: 'FOREST INTELLIGENCE CONTROL CENTRE',
    heroSubtitle: 'An integrated forest protection network combining environmental monitoring, early-warning intelligence, biodiversity observation, resilient communication and community-centred conservation.',
    publicBanner: 'Prototype & Field Command Suite — Live GPS, TensorFlow.js object detection, and Leaflet mapping run locally; clearly labeled simulated feeds never masquerade as live telemetry.',
    themePreset: 'emerald',
    customAiEndpoint: '',
    enableLiveWeather: false,
    modulesEnabled: {
      officerDashboard: true,
      subordinateDashboard: true,
      aiSurveillance: true,
      liveMap: true,
      wildlifeModule: true,
      emergencySystem: true,
      analyticsModule: true,
      commsModule: true
    },
    customPages: [
      {
        id: 'PAGE-1',
        title: 'Monsoon Patrol & Community Firebreak Advisory',
        slug: 'monsoon-advisory',
        audience: 'Public & Field Staff',
        status: 'Published',
        summary: 'Standard operating guidelines for dry-season firebreaks, voluntary community reporting, and wildlife corridor respect.',
        updatedAt: isoAgo(400)
      }
    ]
  };

  const stations = generateStationsForZones(zones);

  return {
    meta: {
      version: '2.0.0',
      reserveName: 'Nilgiri-Western Ghats Demo Forest Reserve (25 km²)',
      lastUpdated: now.toISOString()
    },
    zones,
    restrictedAreas,
    hq: { name: 'Central HQ', lat: 11.580, lng: 76.560 },
    stations,
    users,
    patrols,
    tasks,
    reports,
    emergencies,
    wildlife,
    surveillanceLogs,
    messages,
    analyticsBaseline,
    siteConfig,
    auditLog: [
      { id: 'AUD-1', time: isoAgo(290), actor: 'System', action: 'ForestGuard AI v2.0 initialized with 5 zones & 50 sample nodes.' }
    ]
  };
}

module.exports = { createInitialState };
