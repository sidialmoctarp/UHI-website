// Main Application Logic for Dashboard

document.addEventListener('DOMContentLoaded', () => {
  const runBtn = document.getElementById('run-sim-btn');
  const searchBtn = document.getElementById('search-scenes-btn');
  const sceneSelect = document.getElementById('scene-select');
  const loadingOverlay = document.getElementById('loading-overlay');
  const loadingText = document.getElementById('loading-text');

  // Handle Scene Search (Mock)
  if (searchBtn) {
    searchBtn.addEventListener('click', () => {
      searchBtn.innerText = 'Searching...';
      searchBtn.disabled = true;

      const satSelect = document.getElementById('satellite-select');
      const cloudSlider = document.getElementById('cloud-slider');
      
      const sat = satSelect ? satSelect.value : 'Landsat';
      const maxCloud = cloudSlider ? parseFloat(cloudSlider.value) : 20;

      // Extremely fast search delay
      setTimeout(() => {
        searchBtn.innerText = '🔍 Search Scenes';
        searchBtn.disabled = false;
        
        let prefix = "LC09";
        if (sat.includes("Sentinel")) prefix = "S2A";
        if (sat.includes("MODIS")) prefix = "MOD09GA";

        let c1 = (Math.random() * (maxCloud * 0.4)).toFixed(1);
        let c2 = (Math.random() * maxCloud).toFixed(1);
        let c3 = (Math.random() * (maxCloud * 0.8)).toFixed(1);

        // Populate the select dropdown with dynamic mock scenes based on user choice
        sceneSelect.innerHTML = `
          <option value="scene1">2025-08-14 | ${prefix} | ${c1}% cloud</option>
          <option value="scene2">2025-07-29 | ${prefix} | ${c2}% cloud</option>
          <option value="scene3">2025-07-13 | ${prefix} | ${c3}% cloud</option>
        `;
        sceneSelect.disabled = false;
      }, 50);
    });
  }

  // Handle Run Simulation
  if (runBtn) {
    runBtn.addEventListener('click', () => {
      // Basic validation
      const geojson = sessionStorage.getItem('aoi_geojson');
      if (!geojson) {
        alert("Please draw an Area of Interest (AOI) on the map first.");
        return;
      }
      if (!sceneSelect || sceneSelect.value === '') {
        alert("Please search and select a satellite scene first.");
        return;
      }

      // Show Loading Overlay
      loadingOverlay.classList.add('active');

      // Simulate a multi-step backend process
      const steps = [
        "Fetching STAC data...",
        "Applying scale factors to ST_B10...",
        "Masking clouds via QA_PIXEL...",
        "Detecting shape-aware swath edges...",
        "Computing UHI Index (LST - Rural Ref)...",
        "Extracting Hotspot Polygons...",
        "Generating intelligence report..."
      ];

      // Save the selected scene to sessionStorage
      const selectedOption = sceneSelect.options[sceneSelect.selectedIndex];
      sessionStorage.setItem('sim_scene', selectedOption.text);

      let stepIndex = 0;
      loadingText.innerText = steps[stepIndex];

      const interval = setInterval(() => {
        stepIndex++;
        if (stepIndex < steps.length) {
          loadingText.innerText = steps[stepIndex];
        } else {
          clearInterval(interval);
          // Redirect to results page
          window.location.href = 'results.html';
        }
      }, 50); // Extremely fast simulation
    });
  }
});
