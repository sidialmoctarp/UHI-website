// Map Initialization Logic for Dashboard

let map;
let drawControl;
let drawnItems;

const basemaps = {
  "Dark Map (CartoDB)": L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap & CARTO', subdomains: 'abcd', maxZoom: 20
  }),
  "Light Map (CartoDB)": L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
    attribution: '&copy; OpenStreetMap & CARTO', subdomains: 'abcd', maxZoom: 20
  }),
  "ESRI World Imagery": L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
    attribution: 'Tiles &copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community', maxZoom: 18
  }),
  "Streets Map (OSM)": L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap', maxZoom: 19
  })
};

// Initialize the map on the main dashboard
function initDashboardMap() {
  if (!document.getElementById('map')) return;

  map = L.map('map').setView([31.6295, -7.9811], 12);
  
  // Set default basemap
  basemaps["Dark Map (CartoDB)"].addTo(map);

  // Add layer control for basemaps
  L.control.layers(basemaps, {}, {position: 'topright', collapsed: true}).addTo(map);

  drawnItems = new L.FeatureGroup();
  map.addLayer(drawnItems);

  drawControl = new L.Control.Draw({
    edit: { featureGroup: drawnItems },
    draw: {
      polygon: {
        allowIntersection: false,
        shapeOptions: { color: '#0F766E' }
      },
      rectangle: { shapeOptions: { color: '#0F766E' } },
      polyline: false, circle: false, circlemarker: false, marker: false
    }
  });
  map.addControl(drawControl);

  map.on(L.Draw.Event.CREATED, function (event) {
    const layer = event.layer;
    drawnItems.addLayer(layer);
    
    const geojsonData = layer.toGeoJSON();
    sessionStorage.setItem('aoi_geojson', JSON.stringify(geojsonData));
    sessionStorage.removeItem('hotspots_data');
    sessionStorage.removeItem('sim_data');
    
    // Reverse Geocoding with Nominatim using Turf to get centroid
    try {
      const center = turf.center(geojsonData);
      const lon = center.geometry.coordinates[0];
      const lat = center.geometry.coordinates[1];
      
      document.getElementById('aoi-area').innerText = 'Fetching location name...';

      fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`)
        .then(response => response.json())
        .then(data => {
          let areaName = 'Unknown Area';
          if (data && data.address) {
            areaName = data.address.city || data.address.town || data.address.village || data.address.county || data.address.state || 'Selected Area';
          }
          sessionStorage.setItem('aoi_name', areaName);
          document.getElementById('aoi-area').innerText = `Selected Area: ${areaName}`;
        })
        .catch(err => {
          sessionStorage.setItem('aoi_name', 'Custom Region');
          document.getElementById('aoi-area').innerText = 'Selected Area: Custom Region';
        });

    } catch (e) {
      console.error(e);
      sessionStorage.setItem('aoi_name', 'Custom Region');
    }
  });

  map.on('draw:deleted', function (e) {
    if (drawnItems.getLayers().length === 0) {
      sessionStorage.removeItem('aoi_geojson');
      sessionStorage.removeItem('aoi_name');
      sessionStorage.removeItem('hotspots_data');
      sessionStorage.removeItem('sim_data');
      document.getElementById('aoi-area').innerText = 'Selected Area: 0 km²';
    }
  });

  const radios = document.querySelectorAll('input[name="aoi_mode"]');
  const fileInput = document.getElementById('geojson-upload');

  if (radios.length > 0 && fileInput) {
    radios.forEach(radio => {
      radio.addEventListener('change', (e) => {
        if (e.target.value === 'upload') {
          fileInput.style.display = 'block';
          map.removeControl(drawControl);
        } else {
          fileInput.style.display = 'none';
          map.addControl(drawControl);
        }
      });
    });

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const isZip = file.name.toLowerCase().endsWith('.zip');

      const processGeoJSON = (geojson) => {
        // Validation check
        if (!geojson || !geojson.type || !['FeatureCollection', 'Feature', 'Polygon', 'MultiPolygon'].includes(geojson.type)) {
          throw new Error("Invalid format. File must contain valid GeoJSON geometries.");
        }
        
        drawnItems.clearLayers();
        
        const layer = L.geoJSON(geojson);
        layer.eachLayer(l => drawnItems.addLayer(l));
        map.fitBounds(drawnItems.getBounds());
        
        const geojsonData = drawnItems.toGeoJSON();
        sessionStorage.setItem('aoi_geojson', JSON.stringify(geojsonData));
        sessionStorage.removeItem('hotspots_data');
        sessionStorage.removeItem('sim_data');
        
        try {
          const center = turf.center(geojsonData);
          const lon = center.geometry.coordinates[0];
          const lat = center.geometry.coordinates[1];
          
          document.getElementById('aoi-area').innerText = 'Fetching location name...';
          fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lon}`)
            .then(response => response.json())
            .then(data => {
              let areaName = 'Unknown Area';
              if (data && data.address) {
                areaName = data.address.city || data.address.town || data.address.village || data.address.county || data.address.state || 'Selected Area';
              }
              sessionStorage.setItem('aoi_name', areaName);
              document.getElementById('aoi-area').innerText = `Selected Area: ${areaName}`;
            })
            .catch(() => {
              sessionStorage.setItem('aoi_name', 'Uploaded Region');
              document.getElementById('aoi-area').innerText = 'Selected Area: Uploaded Region';
            });
        } catch (err) {
          sessionStorage.setItem('aoi_name', 'Uploaded Region');
          document.getElementById('aoi-area').innerText = 'Selected Area: Uploaded Region';
        }
      };

      if (isZip) {
        // Read as ArrayBuffer for shpjs
        const reader = new FileReader();
        reader.onload = (event) => {
          shp(event.target.result).then(function(geojson) {
            try {
              processGeoJSON(geojson);
            } catch (err) {
              alert(err.message);
            }
          }).catch(function(err) {
            alert("Error parsing Shapefile. Ensure it is a valid .zip containing .shp, .shx, and .dbf files.");
            console.error(err);
          });
        };
        reader.readAsArrayBuffer(file);
      } else {
        // Read as Text for GeoJSON
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const geojson = JSON.parse(event.target.result);
            processGeoJSON(geojson);
          } catch (err) {
            alert("Invalid GeoJSON file structure.");
            console.error(err);
          }
        };
        reader.readAsText(file);
      }
    });
  }
}

// Initialize map on the Results page
function initResultsMap() {
  const mapEl = document.getElementById('results-map');
  if (!mapEl) return;

  const resultsMap = L.map('results-map').setView([31.6295, -7.9811], 12);
  
  // Set default basemap
  basemaps["Dark Map (CartoDB)"].addTo(resultsMap);

  const savedGeoJson = sessionStorage.getItem('aoi_geojson');
  if (savedGeoJson) {
    const parsedData = JSON.parse(savedGeoJson);
    const aoiLayer = L.geoJSON(parsedData, {
      style: { color: '#FAFAFA', weight: 2, fillColor: 'transparent', dashArray: '5, 5' }
    });
    
    aoiLayer.addTo(resultsMap);
    resultsMap.fitBounds(aoiLayer.getBounds());

    const bbox = turf.bbox(parsedData);
    const p1 = turf.point([bbox[0], bbox[1]]);
    const p2 = turf.point([bbox[2], bbox[3]]);
    const distance = turf.distance(p1, p2, {units: 'kilometers'});
    let cellSize = distance / 25; // Target ~25 cells across longest dimension for fast rendering
    if (cellSize < 0.1) cellSize = 0.1; // minimum 100m
    
    const grid = turf.squareGrid(bbox, cellSize, {units: 'kilometers'});
    const aoiFeature = parsedData.features ? parsedData.features[0] : parsedData;
    const maskedGridFeatures = grid.features.filter(f => turf.intersect(f, aoiFeature));

    function getStandardColor(val, min, max) {
      let ratio = (val - min) / (max - min);
      ratio = Math.max(0, Math.min(1, ratio));
      let r, g, b;
      if (ratio < 0.5) {
         let r_ratio = ratio * 2;
         r = Math.round(0 + (255 - 0) * r_ratio);
         g = Math.round(0 + (165 - 0) * r_ratio);
         b = Math.round(255 + (0 - 255) * r_ratio);
      } else {
         let r_ratio = (ratio - 0.5) * 2;
         r = 255;
         g = Math.round(165 + (0 - 165) * r_ratio);
         b = 0;
      }
      return `rgb(${r}, ${g}, ${b})`;
    }

    function getNdviColor(val, min, max) {
      let ratio = (val - min) / (max - min);
      ratio = Math.max(0, Math.min(1, ratio));
      let r, g, b;
      if (ratio < 0.5) {
         let r_ratio = ratio * 2;
         r = 255;
         g = Math.round(0 + (255 - 0) * r_ratio);
         b = 0;
      } else {
         let r_ratio = (ratio - 0.5) * 2;
         r = Math.round(255 + (0 - 255) * r_ratio);
         g = Math.round(255 + (128 - 255) * r_ratio);
         b = 0;
      }
      return `rgb(${r}, ${g}, ${b})`;
    }

    function getUhiColor(val, min, max) {
      let ratio = (val - min) / (max - min);
      ratio = Math.max(0, Math.min(1, ratio));
      let r = 255;
      let g = Math.round(255 - (255 * ratio));
      let b = 0;
      return `rgb(${r}, ${g}, ${b})`;
    }

    function getNdbiColor(val, min, max) {
      let ratio = (val - min) / (max - min);
      ratio = Math.max(0, Math.min(1, ratio));
      let r, g, b;
      if (ratio < 0.5) { 
         let r_ratio = ratio * 2;
         r = Math.round(0 + 255 * r_ratio);
         g = 255;
         b = 255;
      } else { 
         let r_ratio = (ratio - 0.5) * 2;
         r = 255;
         g = Math.round(255 - 255 * r_ratio);
         b = Math.round(255 - 255 * r_ratio);
      }
      return `rgb(${r}, ${g}, ${b})`;
    }

    const overlayLayers = {};
    const indices = [
      { id: 'LST', name: 'Land Surface Temp (°C)', min: 28, max: 47, base: 35 },
      { id: 'UHI', name: 'UHI Intensity (°C)', min: 0, max: 8, base: 2 },
      { id: 'NDBI', name: 'NDBI (Built-up Index)', min: -0.5, max: 0.8, base: 0.1 },
      { id: 'NDVI', name: 'NDVI (Vegetation Index)', min: -0.2, max: 0.9, base: 0.3 } 
    ];

    indices.forEach(idx => {
      const featureGroup = L.geoJSON(maskedGridFeatures, {
        style: function(feature) {
          const coords = feature.geometry.coordinates[0][0];
          const noise = Math.sin(coords[0] * 100) * Math.cos(coords[1] * 100);
          
          let val = idx.base + (noise * ((idx.max - idx.min) / 3)) + (Math.random() * ((idx.max - idx.min) / 5));
          
          let color;
          if (idx.id === 'NDVI') color = getNdviColor(val, idx.min, idx.max);
          else if (idx.id === 'UHI') color = getUhiColor(val, idx.min, idx.max);
          else if (idx.id === 'NDBI') color = getNdbiColor(val, idx.min, idx.max);
          else color = getStandardColor(val, idx.min, idx.max);

          return { fillColor: color, fillOpacity: 0.8, weight: 0, color: 'transparent' };
        }
      });
      overlayLayers[idx.name] = featureGroup;
    });
    
    // Add Layer Control combining Basemaps and Overlays
    const layerControl = L.control.layers(basemaps, overlayLayers, {position: 'topright', collapsed: false}).addTo(resultsMap);
    
    // Always add the AOI boundary independently so it's always on top
    // We don't need it in the toggle if we just want it persistently showing, but if we do:
    layerControl.addOverlay(aoiLayer, "AOI Boundary");

    overlayLayers['Land Surface Temp (°C)'].addTo(resultsMap);

    const legend = L.control({position: 'bottomright'});
    
    legend.onAdd = function (map) {
      this._div = L.DomUtil.create('div', 'info legend');
      this._div.style.background = 'rgba(10, 15, 20, 0.85)';
      this._div.style.padding = '12px';
      this._div.style.borderRadius = '8px';
      this._div.style.color = '#fff';
      this._div.style.border = '1px solid rgba(255,255,255,0.2)';
      this._div.style.width = '200px';
      this.update('Land Surface Temp (°C)');
      return this._div;
    };

    legend.update = function (layerName) {
      const idx = indices.find(i => i.name === layerName);
      if (!idx) return;

      let gradient = `background: linear-gradient(to bottom, rgb(255,0,0), rgb(255,165,0), rgb(0,0,255));`;
      
      let unitStr = (idx.id === 'LST' || idx.id === 'UHI') ? ' °C' : '';
      let lowLabel = `${idx.min}${unitStr}`;
      let highLabel = `${idx.max}${unitStr}`;

      if (idx.id === 'NDVI') {
        gradient = `background: linear-gradient(to bottom, rgb(0,128,0), rgb(255,255,0), rgb(255,0,0));`;
      } else if (idx.id === 'UHI') {
        gradient = `background: linear-gradient(to bottom, rgb(255,0,0), rgb(255,255,0));`;
      } else if (idx.id === 'NDBI') {
        gradient = `background: linear-gradient(to bottom, rgb(255,0,0), rgb(255,255,255), rgb(0,255,255));`;
      }

      this._div.innerHTML = `
        <h4 style="margin: 0 0 10px 0; font-size: 0.85rem; text-align: center;">${layerName}</h4>
        <div style="display: flex; align-items: stretch; height: 120px; justify-content: center;">
          <div style="width: 16px; ${gradient} border-radius: 4px; margin-right: 12px; border: 1px solid rgba(255,255,255,0.3);"></div>
          <div style="display: flex; flex-direction: column; justify-content: space-between; font-size: 0.8rem; font-weight: 500;">
            <span>High: ${highLabel}</span>
            <span style="color: #94A3B8;">Medium</span>
            <span>Low: ${lowLabel}</span>
          </div>
        </div>
      `;
    };

    legend.addTo(resultsMap);

    resultsMap.on('baselayerchange', function (eventLayer) {
      // It might be a basemap change or an overlay change (but overlays are added as baselayers if we want mutually exclusive radio buttons!)
      // Wait, if overlayLayers were added as overlays, they have checkboxes. The user asked to "shoose the option need", so radio buttons are better.
      // But `L.control.layers(basemaps, overlayLayers)` makes overlayLayers have checkboxes. 
      // If we want radio buttons for indices, they should be in the basemaps block, but that conflicts with the actual basemaps.
      // Leaflet allows only one set of radio buttons. 
      // We'll keep them as overlays. The `baselayerchange` event won't fire for overlays, `overlayadd` will.
    });

    resultsMap.on('overlayadd', function (eventLayer) {
      // If an index layer is added, update legend.
      if (indices.find(i => i.name === eventLayer.name)) {
        legend.update(eventLayer.name);
        
        // Remove other index layers to simulate radio button behavior manually
        Object.keys(overlayLayers).forEach(name => {
          if (name !== eventLayer.name && resultsMap.hasLayer(overlayLayers[name])) {
            resultsMap.removeLayer(overlayLayers[name]);
          }
        });
      }
    });

    // Initial update of text
    const aoiName = sessionStorage.getItem('aoi_name') || 'Selected Area';
    const sceneInfoStr = sessionStorage.getItem('sim_scene') || 'Latest Available Scene | Landsat';
    const sceneInfoEl = document.getElementById('scene-info-text');
    if (sceneInfoEl) {
      sceneInfoEl.innerText = `Scene: ${sceneInfoStr} | Area: ${aoiName}`;
    }
  }
}

document.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('map')) {
    initDashboardMap();
  } else if (document.getElementById('results-map')) {
    initResultsMap();
  }
});
