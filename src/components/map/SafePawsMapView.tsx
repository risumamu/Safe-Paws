import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, Platform, ActivityIndicator, Text } from 'react-native';

export interface MapPin {
  id: string;
  type: 'dog' | 'report' | 'incident';
  title: string;
  subtitle?: string;
  latitude: number;
  longitude: number;
  tone?: 'green' | 'red' | 'orange' | 'blue';
  badgeLabel?: string;
  photoUrl?: string;
  severity?: string;
}

export interface SafePawsMapViewProps {
  initialLatitude?: number;
  initialLongitude?: number;
  initialZoom?: number;
  pins?: MapPin[];
  selectedPinId?: string | null;
  onSelectPin?: (pin: MapPin) => void;
  pickerMode?: boolean;
  selectedCoordinate?: { latitude: number; longitude: number } | null;
  onLocationSelect?: (coords: { latitude: number; longitude: number; address?: string }) => void;
  style?: any;
  mapTheme?: 'roadmap' | 'satellite' | 'terrain' | 'dark' | 'light';
  showControls?: boolean;
  interactive?: boolean;
}

export const SafePawsMapView: React.FC<SafePawsMapViewProps> = ({
  initialLatitude = 13.0827,
  initialLongitude = 80.2707,
  initialZoom = 13,
  pins = [],
  selectedPinId = null,
  onSelectPin,
  pickerMode = false,
  selectedCoordinate = null,
  onLocationSelect,
  style,
  mapTheme = 'roadmap',
  showControls = true,
  interactive = true,
}) => {
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const webViewRef = useRef<any>(null);

  const mapContainerId = useRef(`map-${Math.random().toString(36).substring(2, 9)}`).current;

  // Build the complete Google Maps Template HTML bundle
  const generateMapHtml = () => {
    const serializedPins = JSON.stringify(pins);
    const serializedPickerCoord = JSON.stringify(selectedCoordinate);
    const defaultLayer = mapTheme === 'satellite' ? 'hybrid' : mapTheme === 'terrain' ? 'terrain' : mapTheme === 'dark' ? 'dark' : 'roadmap';
    const aiBase = process.env.EXPO_PUBLIC_AI_SERVICE_URL || 'http://localhost:8000';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <meta name="referrer" content="no-referrer" />
  <meta http-equiv="Content-Security-Policy" content="default-src * 'unsafe-inline' 'unsafe-eval' data: blob:;" />
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js"></script>
  <style>
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      width: 100%;
      height: 100%;
      overflow: hidden;
      background-color: #0F172A;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
    }
    #map {
      width: 100%;
      height: 100%;
      background: #E5E7EB;
    }

    /* Google Maps Dark Filter */
    .theme-dark-layer .leaflet-tile-pane {
      filter: invert(1) hue-rotate(185deg) brightness(0.92) contrast(0.95) saturate(0.85);
    }

    /* In-Map Google Search Bar (For locating house/street) */
    .gmap-search-bar {
      position: absolute;
      top: 12px;
      left: 12px;
      z-index: 1000;
      display: flex;
      align-items: center;
      background: #FFFFFF;
      border-radius: 8px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.28);
      border: 1px solid rgba(0, 0, 0, 0.12);
      padding: 2px 6px;
      width: min(320px, calc(100vw - 120px));
    }
    .gmap-search-bar input {
      border: none;
      outline: none;
      font-size: 12px;
      padding: 7px 8px;
      width: 100%;
      color: #111827;
      background: transparent;
    }
    .gmap-search-bar button {
      background: #2563EB;
      color: #FFFFFF;
      border: none;
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      padding: 6px 10px;
      cursor: pointer;
    }

    /* Google Maps Floating Layer Selector */
    .gmap-layer-control {
      position: absolute;
      top: 12px;
      right: 12px;
      z-index: 1000;
      display: flex;
      background: rgba(255, 255, 255, 0.95);
      border-radius: 8px;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.25);
      overflow: hidden;
      border: 1px solid rgba(0, 0, 0, 0.12);
    }
    .gmap-layer-btn {
      padding: 6px 11px;
      font-size: 11px;
      font-weight: 700;
      color: #374151;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 3px;
      border-right: 1px solid rgba(0, 0, 0, 0.08);
    }
    .gmap-layer-btn:last-child { border-right: none; }
    .gmap-layer-btn.active {
      background: #1D4ED8;
      color: #FFFFFF;
    }
    .gmap-layer-btn:hover:not(.active) {
      background: #F3F4F6;
    }

    /* Google Maps Location GPS Button (Locates exact house) */
    .gmap-gps-btn {
      position: absolute;
      bottom: 24px;
      right: 14px;
      z-index: 1000;
      width: 42px;
      height: 42px;
      background: #FFFFFF;
      border-radius: 50%;
      box-shadow: 0 3px 12px rgba(0, 0, 0, 0.35);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      border: 1px solid rgba(0, 0, 0, 0.15);
      transition: transform 0.15s, background 0.15s;
    }
    .gmap-gps-btn:hover {
      transform: scale(1.08);
      background: #F8FAFC;
    }
    .gmap-gps-btn:active {
      transform: scale(0.95);
    }
    .gmap-gps-btn svg {
      width: 22px;
      height: 22px;
      fill: #2563EB;
    }

    /* Sleek Circular Map Pins (Clean & non-cluttered) */
    .pin-wrapper {
      position: relative;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    .pin-wrapper:hover {
      transform: scale(1.22) translateY(-5px);
      z-index: 9999 !important;
    }
    .pin-circle {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 17px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
      border: 2.5px solid #FFFFFF;
      background: #1E293B;
    }
    .pin-circle.green {
      background: linear-gradient(135deg, #10B981, #059669);
    }
    .pin-circle.red {
      background: linear-gradient(135deg, #EF4444, #DC2626);
    }
    .pin-circle.orange {
      background: linear-gradient(135deg, #F59E0B, #D97706);
    }
    .pin-circle.blue {
      background: linear-gradient(135deg, #2563EB, #1D4ED8);
    }
    .pin-circle.picker {
      background: linear-gradient(135deg, #7C3AED, #5B21B6);
      width: 42px;
      height: 42px;
      font-size: 20px;
      box-shadow: 0 0 18px rgba(124, 58, 237, 0.85);
      border: 3px solid #FFFFFF;
    }
    .pin-pointer {
      width: 0;
      height: 0;
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      border-top: 7px solid #FFFFFF;
      margin-top: -1px;
    }

    /* Hotspot Pulse Halo */
    .pulse-halo {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: rgba(239, 68, 68, 0.4);
      animation: pulseAnimation 2s infinite;
      pointer-events: none;
      z-index: -1;
    }
    @keyframes pulseAnimation {
      0% { transform: translate(-50%, -50%) scale(0.6); opacity: 0.9; }
      100% { transform: translate(-50%, -50%) scale(2.2); opacity: 0; }
    }

    /* Rich Google Maps InfoWindow Pop-Up Card */
    .leaflet-popup-content-wrapper {
      background: #FFFFFF;
      border-radius: 14px;
      box-shadow: 0 8px 26px rgba(0, 0, 0, 0.28);
      padding: 0;
      overflow: hidden;
      border: 1px solid rgba(0, 0, 0, 0.08);
    }
    .leaflet-popup-content {
      margin: 0 !important;
      line-height: 1.4;
      font-size: 12px;
      width: 250px !important;
    }
    .gmap-popup-card {
      padding: 14px 15px;
    }
    .gmap-popup-header {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 8px;
    }
    .gmap-popup-avatar {
      width: 42px;
      height: 42px;
      border-radius: 21px;
      background: #F1F5F9;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      border: 2px solid #E2E8F0;
      overflow: hidden;
      flex-shrink: 0;
    }
    .gmap-popup-avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
    .gmap-popup-title {
      font-size: 13px;
      font-weight: 800;
      color: #0F172A;
      line-height: 1.25;
    }
    .popup-badge {
      display: inline-block;
      padding: 2px 7px;
      border-radius: 4px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
      margin-top: 3px;
    }
    .popup-badge.green { background: #ECFDF5; color: #059669; }
    .popup-badge.red { background: #FEF2F2; color: #DC2626; }
    .popup-badge.orange { background: #FFFBEB; color: #D97706; }
    .popup-badge.blue { background: #EFF6FF; color: #2563EB; }
    .gmap-popup-address {
      font-size: 11px;
      color: #475569;
      margin-bottom: 6px;
      line-height: 1.35;
    }
    .gmap-popup-coords {
      font-size: 10px;
      color: #94A3B8;
      font-family: monospace;
      margin-bottom: 10px;
    }
    .gmap-popup-btn {
      display: block;
      width: 100%;
      background: #2563EB;
      color: #FFFFFF;
      font-size: 12px;
      font-weight: 700;
      text-align: center;
      padding: 8px 0;
      border-radius: 8px;
      border: none;
      cursor: pointer;
      text-decoration: none;
      box-shadow: 0 2px 4px rgba(37, 99, 235, 0.25);
    }
    .gmap-popup-btn:hover {
      background: #1D4ED8;
    }
  </style>
</head>
<body class="${defaultLayer === 'dark' ? 'theme-dark-layer' : ''}">
  <div id="map"></div>

  <!-- In-Map Google Search Bar (Allows typing user's house/street) -->
  ${pickerMode ? `
  <div class="gmap-search-bar">
    <input id="map-search-input" placeholder="🔍 Find my house / street on Google Map..." />
    <button onclick="handleInMapSearch()">Search</button>
  </div>` : ''}

  <!-- Google Maps Layer Switcher -->
  <div class="gmap-layer-control">
    <button class="gmap-layer-btn ${defaultLayer === 'roadmap' ? 'active' : ''}" onclick="switchLayer('roadmap', this)">
      🗺️ Map
    </button>
    <button class="gmap-layer-btn ${defaultLayer === 'hybrid' ? 'active' : ''}" onclick="switchLayer('hybrid', this)">
      🛰️ Satellite
    </button>
    <button class="gmap-layer-btn ${defaultLayer === 'terrain' ? 'active' : ''}" onclick="switchLayer('terrain', this)">
      ⛰️ Terrain
    </button>
    <button class="gmap-layer-btn ${defaultLayer === 'dark' ? 'active' : ''}" onclick="switchLayer('dark', this)">
      🌙 Cyber
    </button>
  </div>

  <!-- Google GPS My Location Button (Finds exact house) -->
  <div class="gmap-gps-btn" onclick="recenterToDevice()" title="Locate My House">
    <svg viewBox="0 0 24 24">
      <path d="M12 8c-2.21 0-4 1.79-4 4s1.79 4 4 4 4-1.79 4-4-1.79-4-4-4zm8.94 3c-.46-4.17-3.77-7.48-7.94-7.94V1h-2v2.06C6.83 3.52 3.52 6.83 3.06 11H1v2h2.06c.46 4.17 3.77 7.48 7.94 7.94V23h2v-2.06c4.17-.46 7.48-3.77 7.94-7.94H23v-2h-2.06zM12 19c-3.87 0-7-7-7-7s3.13-7 7-7 7 3.13 7 7-3.13 7-7 7z"/>
    </svg>
  </div>

  <script>
    var map;
    var currentTileLayer;
    var currentLayerType = '${defaultLayer}';
    var markers = {};
    var circles = [];
    var pickerMarker = null;
    var pinsData = ${serializedPins};
    var isPicker = ${pickerMode ? 'true' : 'false'};
    var interactive = ${interactive ? 'true' : 'false'};
    var aiBaseUrl = '${aiBase}';

    var googleLayers = {
      roadmap: 'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
      hybrid: 'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
      satellite: 'https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
      terrain: 'https://mt{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}',
      dark: 'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}'
    };

    function notifyParent(payload) {
      var msg = JSON.stringify(payload);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent && window.parent.postMessage) {
        window.parent.postMessage(msg, '*');
      }
    }

    function switchLayer(layerType, btn) {
      currentLayerType = layerType;
      document.querySelectorAll('.gmap-layer-btn').forEach(function(b) {
        b.classList.remove('active');
      });
      if (btn) btn.classList.add('active');

      if (layerType === 'dark') {
        document.body.classList.add('theme-dark-layer');
      } else {
        document.body.classList.remove('theme-dark-layer');
      }

      if (currentTileLayer) {
        map.removeLayer(currentTileLayer);
      }

      var url = googleLayers[layerType] || googleLayers.roadmap;
      currentTileLayer = L.tileLayer(url, {
        subdomains: ['0', '1', '2', '3'],
        maxZoom: 20,
        attribution: '&copy; Google Maps'
      });

      // Resilient fallback to CartoDB Voyager tiles if Google tiles fail
      currentTileLayer.on('tileerror', function(error, tile) {
        if (!tile._fallbackTried) {
          tile._fallbackTried = true;
          var coords = error.coords;
          tile.src = 'https://a.basemaps.cartocdn.com/rastertiles/voyager/' + coords.z + '/' + coords.x + '/' + coords.y + '.png';
        }
      });

      currentTileLayer.addTo(map);
    }

    // High Accuracy GPS to find house location
    function recenterToDevice() {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function(pos) {
          var lat = pos.coords.latitude;
          var lng = pos.coords.longitude;
          map.flyTo([lat, lng], 17, { duration: 1.2 });
          if (isPicker) {
            updatePickerPosition(lat, lng, true);
          }
        }, function(err) {
          if (pinsData.length > 0) {
            map.flyTo([pinsData[0].latitude, pinsData[0].longitude], 15);
          }
        }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
      }
    }

    // Search house/street from map search bar
    function handleInMapSearch() {
      var input = document.getElementById('map-search-input');
      if (!input || !input.value.trim()) return;
      var q = input.value.trim();

      fetch(aiBaseUrl + '/api/v1/location/search?q=' + encodeURIComponent(q))
        .then(function(res) { return res.json(); })
        .then(function(items) {
          if (items && items.length > 0) {
            var item = items[0];
            map.flyTo([item.latitude, item.longitude], 17, { duration: 1.2 });
            if (isPicker) {
              updatePickerPosition(item.latitude, item.longitude, true, item.displayName);
            }
          }
        })
        .catch(function(err) {
          console.warn('Map search error:', err);
        });
    }

    function initMap() {
      try {
        var startLat = ${initialLatitude};
        var startLng = ${initialLongitude};
        var zoom = ${initialZoom};

        var pickerCoord = ${serializedPickerCoord};
        if (isPicker && pickerCoord && pickerCoord.latitude) {
          startLat = pickerCoord.latitude;
          startLng = pickerCoord.longitude;
        } else if (pinsData.length > 0 && !isPicker) {
          startLat = pinsData[0].latitude;
          startLng = pinsData[0].longitude;
        }

        map = L.map('map', {
          center: [startLat, startLng],
          zoom: zoom,
          zoomControl: ${showControls ? 'true' : 'false'},
          dragging: interactive,
          touchZoom: interactive,
          scrollWheelZoom: interactive,
          doubleClickZoom: interactive,
          tap: false
        });

        switchLayer(currentLayerType);

        if (isPicker) {
          setupPickerMarker(startLat, startLng);
        } else {
          renderPins(pinsData);
        }

        map.on('click', function(e) {
          if (isPicker) {
            updatePickerPosition(e.latlng.lat, e.latlng.lng, true);
          } else {
            notifyParent({
              type: 'MAP_TAP',
              latitude: e.latlng.lat,
              longitude: e.latlng.lng
            });
          }
        });

        // Search input enter listener
        var input = document.getElementById('map-search-input');
        if (input) {
          input.addEventListener('keydown', function(e) {
            if (e.key === 'Enter') {
              handleInMapSearch();
            }
          });
        }

        // Force Leaflet recalculation of viewport bounds
        map.invalidateSize();
        setTimeout(function() { if (map) map.invalidateSize(); }, 150);
        setTimeout(function() { if (map) map.invalidateSize(); }, 500);
        setTimeout(function() { if (map) map.invalidateSize(); }, 1200);
        window.addEventListener('resize', function() { if (map) map.invalidateSize(); });

        // Drain any messages queued before map initialization
        while (pendingMessages.length > 0) {
          processMessage(pendingMessages.shift());
        }

        notifyParent({ type: 'MAP_READY' });
      } catch (err) {
        console.error('SafePaws Map Init Error:', err);
      }
    }

    function setupPickerMarker(lat, lng, address) {
      if (pickerMarker) {
        map.removeLayer(pickerMarker);
      }

      var iconHtml = '<div class="pin-wrapper">' +
        '<div class="pin-circle picker">📍</div>' +
        '<div class="pin-pointer"></div>' +
        '</div>';

      var customIcon = L.divIcon({
        className: 'safepaws-picker-pin',
        html: iconHtml,
        iconSize: [44, 52],
        iconAnchor: [22, 52],
        popupAnchor: [0, -52]
      });

      pickerMarker = L.marker([lat, lng], {
        icon: customIcon,
        draggable: true
      }).addTo(map);

      var popupHtml = '<div class="gmap-popup-card">' +
        '<div class="gmap-popup-header">' +
        '<div class="gmap-popup-avatar">📍</div>' +
        '<div style="flex:1">' +
        '<div class="gmap-popup-title">Dog Sighting Location</div>' +
        '<span class="popup-badge green">Selected Spot</span>' +
        '</div>' +
        '</div>' +
        (address ? '<div class="gmap-popup-address">🏠 ' + address + '</div>' : '<div class="gmap-popup-address">Drag or tap map to adjust exact house spot</div>') +
        '<div class="gmap-popup-coords">GPS: ' + lat.toFixed(5) + '°, ' + lng.toFixed(5) + '°</div>' +
        '</div>';

      pickerMarker.bindPopup(popupHtml).openPopup();

      pickerMarker.on('dragend', function(e) {
        var pos = e.target.getLatLng();
        updatePickerPosition(pos.lat, pos.lng, true);
      });
    }

    function updatePickerPosition(lat, lng, notify, knownAddress) {
      if (pickerMarker) {
        pickerMarker.setLatLng([lat, lng]);
      } else {
        setupPickerMarker(lat, lng, knownAddress);
      }
      map.panTo([lat, lng]);

      // Reverse geocode to get street / house address
      fetch(aiBaseUrl + '/api/v1/location/reverse?lat=' + lat + '&lon=' + lng)
        .then(function(res) { return res.json(); })
        .then(function(data) {
          var addr = data.address || knownAddress || (lat.toFixed(5) + ', ' + lng.toFixed(5));
          if (pickerMarker) {
            var popupHtml = '<div class="gmap-popup-card">' +
              '<div class="gmap-popup-header">' +
              '<div class="gmap-popup-avatar">📍</div>' +
              '<div style="flex:1">' +
              '<div class="gmap-popup-title">Dog Sighting Location</div>' +
              '<span class="popup-badge green">Selected Spot</span>' +
              '</div>' +
              '</div>' +
              '<div class="gmap-popup-address">🏠 ' + addr + '</div>' +
              '<div class="gmap-popup-coords">GPS: ' + lat.toFixed(5) + '°, ' + lng.toFixed(5) + '°</div>' +
              '</div>';
            pickerMarker.setPopupContent(popupHtml).openPopup();
          }

          if (notify) {
            notifyParent({
              type: 'LOCATION_SELECT',
              latitude: lat,
              longitude: lng,
              address: addr
            });
          }
        })
        .catch(function() {
          if (notify) {
            notifyParent({
              type: 'LOCATION_SELECT',
              latitude: lat,
              longitude: lng,
              address: knownAddress || (lat.toFixed(5) + ', ' + lng.toFixed(5))
            });
          }
        });
    }

    function renderPins(pins) {
      Object.keys(markers).forEach(function(k) {
        map.removeLayer(markers[k]);
      });
      markers = {};
      circles.forEach(function(c) {
        map.removeLayer(c);
      });
      circles = [];

      pins.forEach(function(pin) {
        var tone = pin.tone || (pin.type === 'incident' ? 'red' : pin.type === 'report' ? 'orange' : 'green');
        var iconSymbol = pin.type === 'incident' ? '🚨' : pin.type === 'report' ? '🧭' : '🐕';
        var isHotspot = pin.type === 'incident';

        var haloHtml = isHotspot ? '<div class="pulse-halo"></div>' : '';
        var iconHtml = '<div class="pin-wrapper">' +
          haloHtml +
          '<div class="pin-circle ' + tone + '">' + iconSymbol + '</div>' +
          '<div class="pin-pointer"></div>' +
          '</div>';

        var customIcon = L.divIcon({
          className: 'safepaws-pin-marker',
          html: iconHtml,
          iconSize: [38, 46],
          iconAnchor: [19, 46],
          popupAnchor: [0, -46]
        });

        var marker = L.marker([pin.latitude, pin.longitude], { icon: customIcon }).addTo(map);

        if (isHotspot) {
          var circle = L.circle([pin.latitude, pin.longitude], {
            radius: 260,
            color: '#EF4444',
            weight: 1.5,
            fillColor: '#EF4444',
            fillOpacity: 0.18
          }).addTo(map);
          circles.push(circle);
        }

        // Rich Google Maps InfoWindow Card (Dog emoji/avatar inside popup!)
        var popupContent = '<div class="gmap-popup-card">' +
          '<div class="gmap-popup-header">' +
          '<div class="gmap-popup-avatar">' +
          (pin.photoUrl ? '<img src="' + pin.photoUrl + '" />' : '<span>' + iconSymbol + '</span>') +
          '</div>' +
          '<div style="flex:1">' +
          '<div class="gmap-popup-title">' + pin.title + '</div>' +
          '<span class="popup-badge ' + tone + '">' + (pin.badgeLabel || pin.type) + '</span>' +
          '</div>' +
          '</div>' +
          (pin.subtitle ? '<div class="gmap-popup-address">📍 ' + pin.subtitle + '</div>' : '') +
          '<div class="gmap-popup-coords">GPS: ' + pin.latitude.toFixed(4) + '° N, ' + pin.longitude.toFixed(4) + '° E</div>' +
          '<button class="gmap-popup-btn" onclick="notifyParent({ type: \'PIN_SELECTED\', pinId: \'' + pin.id + '\' })">' +
          'View Full Details & Action →' +
          '</button>' +
          '</div>';

        marker.bindPopup(popupContent);

        marker.on('click', function() {
          marker.openPopup();
          notifyParent({
            type: 'PIN_SELECTED',
            pinId: pin.id
          });
        });

        markers[pin.id] = marker;
      });
    }

    var pendingMessages = [];

    function processMessage(data) {
      if (!data || !map) return;

      if (data.type === 'FLY_TO') {
        map.flyTo([data.latitude, data.longitude], data.zoom || 16, { duration: 1.2 });
      } else if (data.type === 'SELECT_PIN') {
        var marker = markers[data.pinId];
        if (marker) {
          map.flyTo(marker.getLatLng(), 16, { duration: 1.0 });
          marker.openPopup();
        }
      } else if (data.type === 'UPDATE_PINS') {
        pinsData = data.pins || [];
        renderPins(pinsData);
      } else if (data.type === 'UPDATE_PICKER') {
        updatePickerPosition(data.latitude, data.longitude, false, data.address);
        if (map) {
          map.flyTo([data.latitude, data.longitude], Math.max(map.getZoom() || 14, 17), { duration: 1.0 });
        }
      }
    }

    // Handle messages from parent React Native component
    window.addEventListener('message', function(event) {
      try {
        var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!data) return;
        if (!map) {
          pendingMessages.push(data);
          return;
        }
        processMessage(data);
      } catch (e) {
        console.warn('Map message handler error:', e);
      }
    });

    function checkAndInit(attempts) {
      attempts = attempts || 0;
      if (typeof L !== 'undefined' && L.map) {
        initMap();
      } else if (attempts < 120) {
        setTimeout(function() { checkAndInit(attempts + 1); }, 50);
      } else {
        console.error('SafePaws: Leaflet library failed to load from CDN.');
      }
    }

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      checkAndInit();
    } else {
      window.addEventListener('DOMContentLoaded', function() { checkAndInit(); });
    }
  </script>
</body>
</html>`;
  };

  const handleIncomingMessage = (eventData: any) => {
    try {
      const data = typeof eventData === 'string' ? JSON.parse(eventData) : eventData;
      if (!data) return;

      if (data.type === 'MAP_READY') {
        setLoading(false);
        setMapReady(true);
        if (pins && pins.length > 0) {
          postMessageToMap({ type: 'UPDATE_PINS', pins });
        }
        if (selectedPinId) {
          postMessageToMap({ type: 'SELECT_PIN', pinId: selectedPinId });
        }
        if (pickerMode && selectedCoordinate) {
          postMessageToMap({
            type: 'UPDATE_PICKER',
            latitude: selectedCoordinate.latitude,
            longitude: selectedCoordinate.longitude,
          });
        }
      } else if (data.type === 'PIN_SELECTED' && onSelectPin) {
        const found = pins.find((p) => p.id === data.pinId);
        if (found) {
          onSelectPin(found);
        }
      } else if (data.type === 'LOCATION_SELECT' && onLocationSelect) {
        onLocationSelect({
          latitude: data.latitude,
          longitude: data.longitude,
          address: data.address,
        });
      }
    } catch (e) {
      // Ignore unparseable messages
    }
  };

  // Web message listener
  useEffect(() => {
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const listener = (event: MessageEvent) => {
        handleIncomingMessage(event.data);
      };
      window.addEventListener('message', listener);
      return () => window.removeEventListener('message', listener);
    }
  }, [pins, onSelectPin, onLocationSelect]);

  // Sync selected pin
  useEffect(() => {
    if (selectedPinId) {
      postMessageToMap({
        type: 'SELECT_PIN',
        pinId: selectedPinId,
      });
    }
  }, [selectedPinId]);

  // Sync picker coordinates
  useEffect(() => {
    if (pickerMode && selectedCoordinate) {
      postMessageToMap({
        type: 'UPDATE_PICKER',
        latitude: selectedCoordinate.latitude,
        longitude: selectedCoordinate.longitude,
      });
    }
  }, [pickerMode, selectedCoordinate?.latitude, selectedCoordinate?.longitude]);

  // Sync pins update
  useEffect(() => {
    if (!pickerMode && pins.length > 0) {
      postMessageToMap({
        type: 'UPDATE_PINS',
        pins,
      });
    }
  }, [pins, pickerMode]);

  const postMessageToMap = (message: any) => {
    const json = JSON.stringify(message);
    if (Platform.OS === 'web' && iframeRef.current?.contentWindow) {
      iframeRef.current.contentWindow.postMessage(json, '*');
    } else if (webViewRef.current) {
      webViewRef.current.postMessage(json);
    }
  };

  return (
    <View style={[styles.container, style]}>
      {Platform.OS === 'web' ? (
        <iframe
          ref={iframeRef}
          srcDoc={generateMapHtml()}
          title={`SafePaws Google Maps GIS ${mapContainerId}`}
          allow="geolocation; fullscreen; clipboard-read; clipboard-write"
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            borderRadius: 0,
            backgroundColor: '#0F172A',
          } as any}
        />
      ) : (
        (() => {
          try {
            const WebView = require('react-native-webview').WebView;
            return (
              <WebView
                ref={webViewRef}
                originWhitelist={['*']}
                source={{
                  html: generateMapHtml(),
                  baseUrl: Platform.OS === 'android' ? 'https://localhost' : undefined,
                }}
                onMessage={(e: any) => handleIncomingMessage(e.nativeEvent.data)}
                style={styles.webView}
                javaScriptEnabled={true}
                domStorageEnabled={true}
                allowFileAccess={true}
                allowUniversalAccessFromFileURLs={true}
                mixedContentMode="always"
                scrollEnabled={false}
                overScrollMode="never"
                startInLoadingState={true}
                renderLoading={() => (
                  <View style={styles.loadingContainer}>
                    <ActivityIndicator size="large" color="#2563EB" />
                    <Text style={styles.loadingText}>Loading Google Maps Worldwide GIS...</Text>
                  </View>
                )}
              />
            );
          } catch {
            return (
              <View style={styles.loadingContainer}>
                <Text style={styles.loadingText}>Loading Map View...</Text>
              </View>
            );
          }
        })()
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    height: '100%',
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#0F172A',
  },
  webView: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#0F172A',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    zIndex: 10,
  },
  loadingText: {
    color: '#94A3B8',
    fontSize: 12,
    fontWeight: '600',
  },
});
