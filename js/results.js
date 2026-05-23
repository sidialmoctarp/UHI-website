// Results Page Logic (Charts and KPIs)

document.addEventListener('DOMContentLoaded', () => {
  // Helper to create histograms
  function createHistogram(canvasId, title, labels, data, color) {
    const el = document.getElementById(canvasId);
    if (!el) return;
    const ctx = el.getContext('2d');
    
    new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Pixel Count',
          data: data,
          backgroundColor: color.bg,
          borderColor: color.border,
          borderWidth: 1,
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          title: { display: true, text: title, color: '#FAFAFA', font: { family: 'Outfit', size: 14, weight: 600 } }
        },
        scales: {
          x: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94A3B8' } },
          y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94A3B8' } }
        }
      }
    });
  }

  // Check if we have dynamic data for this session
  let simData = sessionStorage.getItem('sim_data');
  if (simData) {
    simData = JSON.parse(simData);
  } else {
    // Generate dynamic chart data to simulate real analysis
    simData = {
      lst: Array.from({length: 20}, () => Math.floor(Math.random() * 50) + 10),
      uhi: Array.from({length: 9}, () => Math.floor(Math.random() * 100) + 10),
      ndbi: Array.from({length: 8}, () => Math.floor(Math.random() * 150) + 5),
      ndvi: Array.from({length: 8}, () => Math.floor(Math.random() * 120) + 5),
      urbanLst: (36 + Math.random()*5).toFixed(1),
      ruralLst: (30 + Math.random()*4).toFixed(1)
    };
    // Make LST look like a bell curve skewed right
    simData.lst = [2, 5, 12, 25, 45, 80, 110, 140, 120, 90, 60, 40, 25, 15, 8, 4, 2, 1, 0, 0].map(v => Math.max(0, v + Math.floor(Math.random()*20 - 10)));
    sessionStorage.setItem('sim_data', JSON.stringify(simData));
  }

  // 1. LST Histogram (25 to 44 C)
  createHistogram(
    'lstHistogram', 
    'LST Distribution (°C)', 
    Array.from({length: 20}, (_, i) => 25 + i), 
    simData.lst,
    { bg: 'rgba(239, 68, 68, 0.6)', border: 'rgba(239, 68, 68, 1)' }
  );

  // 2. UHI Histogram (0 to 8 C)
  createHistogram(
    'uhiHistogram', 
    'UHI Intensity Distribution (°C)', 
    Array.from({length: 9}, (_, i) => i), 
    simData.uhi,
    { bg: 'rgba(245, 158, 11, 0.6)', border: 'rgba(245, 158, 11, 1)' }
  );

  // 3. NDBI Histogram (-1 to 1)
  createHistogram(
    'ndbiHistogram', 
    'NDBI (Built-up Index) Distribution', 
    ['-1.0', '-0.5', '0.0', '0.2', '0.4', '0.6', '0.8', '1.0'], 
    simData.ndbi,
    { bg: 'rgba(148, 163, 184, 0.6)', border: 'rgba(148, 163, 184, 1)' }
  );

  // 4. NDVI Histogram (-1 to 1)
  createHistogram(
    'ndviHistogram', 
    'NDVI (Vegetation Index) Distribution', 
    ['-1.0', '-0.5', '0.0', '0.2', '0.4', '0.6', '0.8', '1.0'], 
    simData.ndvi,
    { bg: 'rgba(16, 185, 129, 0.6)', border: 'rgba(16, 185, 129, 1)' }
  );


  // Render Box Plot (Using a Bar chart to mock a box plot for simplicity)
  const ctxBox = document.getElementById('urbanVsRural');
  if (ctxBox) {
    new Chart(ctxBox.getContext('2d'), {
      type: 'bar',
      data: {
        labels: ['Urban Area', 'Rural Reference'],
        datasets: [{
          label: 'Mean LST',
          data: [simData.urbanLst, simData.ruralLst],
          backgroundColor: ['rgba(239, 68, 68, 0.7)', 'rgba(13, 148, 136, 0.7)'],
          borderRadius: 4
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          title: { display: true, text: 'Urban vs Rural Reference LST (°C)', color: '#FAFAFA', font: { family: 'Outfit', size: 14, weight: 600 } }
        },
        scales: {
          y: { beginAtZero: false, min: 25, grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#94A3B8' } },
          x: { grid: { display: false }, ticks: { color: '#94A3B8' } }
        }
      }
    });
  }

  // Populate dynamic mock table data
  const tbody = document.getElementById('hotspot-table-body');
  if (tbody) {
    let hotspots = [];
    const savedHotspots = sessionStorage.getItem('hotspots_data');
    if (savedHotspots) {
      hotspots = JSON.parse(savedHotspots);
    } else {
      let baseLat = 31.63;
      let baseLon = -7.98;
      
      const aoiGeojsonStr = sessionStorage.getItem('aoi_geojson');
      if (aoiGeojsonStr && typeof turf !== 'undefined') {
        try {
          const aoi = JSON.parse(aoiGeojsonStr);
          if (aoi && aoi.geometry) {
            const center = turf.center(aoi);
            baseLon = center.geometry.coordinates[0];
            baseLat = center.geometry.coordinates[1];
          }
        } catch(e) {}
      }

      hotspots = [
        { id: 1, area: (Math.random() * 3 + 2).toFixed(1), peak: (43 + Math.random() * 3).toFixed(1), coords: `${(baseLat + (Math.random()*0.02 - 0.01)).toFixed(3)}, ${(baseLon + (Math.random()*0.02 - 0.01)).toFixed(3)}` },
        { id: 2, area: (Math.random() * 2 + 1).toFixed(1), peak: (41 + Math.random() * 3).toFixed(1), coords: `${(baseLat + (Math.random()*0.02 - 0.01)).toFixed(3)}, ${(baseLon + (Math.random()*0.02 - 0.01)).toFixed(3)}` },
        { id: 3, area: (Math.random() * 1 + 0.5).toFixed(1), peak: (40 + Math.random() * 2).toFixed(1), coords: `${(baseLat + (Math.random()*0.02 - 0.01)).toFixed(3)}, ${(baseLon + (Math.random()*0.02 - 0.01)).toFixed(3)}` }
      ];
      sessionStorage.setItem('hotspots_data', JSON.stringify(hotspots));
    }

    hotspots.forEach(h => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>Cluster ${h.id}</td>
        <td>${h.area}</td>
        <td style="color: var(--accent-heat); font-weight: bold;">${h.peak}</td>
        <td style="font-family: monospace;">${h.coords}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // Update AI Area Name
  const aoiName = sessionStorage.getItem('aoi_name') || 'the selected region';
  const aiAreaSpan = document.getElementById('ai-area-name');
  if (aiAreaSpan) {
    aiAreaSpan.innerText = aoiName;
  }

  // Handle AI Tree Recommendations Click
  const btnOpenTrees = document.getElementById('btn-open-trees');
  const treeContainer = document.getElementById('tree-results-container');
  const treeTableBody = document.getElementById('tree-table-body');
  const treeStrategyText = document.getElementById('tree-strategy-text');

  if (btnOpenTrees && treeContainer) {
    btnOpenTrees.addEventListener('click', () => {
      // Show container
      treeContainer.style.display = 'block';

      // Scroll to it
      treeContainer.scrollIntoView({ behavior: 'smooth', block: 'start' });

      // Populate mock table data
      const trees = [
        { name: 'Olea europaea', common: 'Olive Tree', cool: 'High', drought: 'Very High', growth: 'Slow' },
        { name: 'Ceratonia siliqua', common: 'Carob Tree', cool: 'Medium', drought: 'High', growth: 'Moderate' },
        { name: 'Pinus halepensis', common: 'Aleppo Pine', cool: 'High', drought: 'High', growth: 'Fast' },
        { name: 'Quercus ilex', common: 'Holm Oak', cool: 'Very High', drought: 'High', growth: 'Slow' },
        { name: 'Argania spinosa', common: 'Argan Tree', cool: 'Medium', drought: 'Very High', growth: 'Slow' },
        { name: 'Acacia gummifera', common: 'Gum Acacia', cool: 'Low', drought: 'Extreme', growth: 'Fast' },
        { name: 'Cupressus sempervirens', common: 'Mediterranean Cypress', cool: 'Medium', drought: 'High', growth: 'Moderate' }
      ];

      treeTableBody.innerHTML = '';
      trees.forEach(t => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><i>${t.name}</i></td>
          <td>${t.common}</td>
          <td style="color: #10B981; font-weight: 500;">${t.cool}</td>
          <td>${t.drought}</td>
          <td>${t.growth}</td>
        `;
        treeTableBody.appendChild(tr);
      });

      // Populate Strategy text
      treeStrategyText.innerHTML = `
        To effectively mitigate the +6.1 °C UHI intensity observed in <b>${aoiName}</b>, our AI model recommends deploying a mixed-canopy strategy prioritizing <b>${trees[0].common}</b> and <b>${trees[3].common}</b> in the primary hotspot zones due to their high cooling potential. <br><br>
        For peripheral zones with lower soil moisture, fast-growing pioneer species like <b>${trees[2].common}</b> and <b>${trees[5].common}</b> should be utilized to quickly establish shade coverage.
      `;
      
      // Change button text to indicate it's open
      btnOpenTrees.innerHTML = '✅ Recommendations Loaded';
      btnOpenTrees.disabled = true;
      btnOpenTrees.style.background = '#059669';
      btnOpenTrees.style.cursor = 'default';
    });
  }
});
