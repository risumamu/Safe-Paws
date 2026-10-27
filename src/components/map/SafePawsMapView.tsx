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
  onLocationSelect?: (coords: { latitude: number; longitude: number }) => void;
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
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const webViewRef = useRef<any>(null);

  // Generate unique map ID to avoid any iframe collision
  const mapContainerId = useRef(`map-${Math.random().toString(36).substring(2, 9)}`).current;

  // Build the complete Google Maps Template HTML bundle
  const generateMapHtml = () => {
    const serializedPins = JSON.stringify(pins);
    const serializedPickerCoord = JSON.stringify(selectedCoordinate);
    const defaultLayer = mapTheme === 'satellite' ? 'hybrid' : mapTheme === 'terrain' ? 'terrain' : mapTheme === 'dark' ? 'dark' : 'roadmap';

    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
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
      padding: 6px 12px;
      font-size: 11px;
      font-weight: 700;
      color: #374151;
      border: none;
      background: transparent;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 4px;
      transition: background 0.15s, color 0.15s;
      border-right: 1px solid rgba(0, 0, 0, 0.08);
    }
    .gmap-layer-btn:last-child {
      border-right: none;
    }
    .gmap-layer-btn.active {
      background: #1D4ED8;
      color: #FFFFFF;
    }
    .gmap-layer-btn:hover:not(.active) {
      background: #F3F4F6;
    }

    /* Google Maps Location GPS Button */
    .gmap-gps-btn {
      position: absolute;
      bottom: 24px;
      right: 14px;
      z-index: 1000;
      width: 40px;
      height: 40px;
      background: #FFFFFF;
      border-radius: 50%;
      box-shadow: 0 3px 10px rgba(0, 0, 0, 0.3);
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
      width: 20px;
      height: 20px;
      fill: #2563EB;
    }

    /* Custom Google Maps Styled Pin Markers */
    .pin-wrapper {
      position: relative;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    .pin-wrapper:hover {
      transform: scale(1.15) translateY(-5px);
      z-index: 9999 !important;
    }
    .pin-bubble {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 6px 11px;
      border-radius: 999px;
      color: #FFFFFF;
      font-weight: 700;
      font-size: 11px;
      letter-spacing: 0.3px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
      border: 2px solid #FFFFFF;
      white-space: nowrap;
    }
    .pin-bubble.green {
      background: linear-gradient(135deg, #10B981, #059669);
    }
    .pin-bubble.red {
      background: linear-gradient(135deg, #EF4444, #DC2626);
    }
    .pin-bubble.orange {
      background: linear-gradient(135deg, #F59E0B, #D97706);
    }
    .pin-bubble.blue {
      background: linear-gradient(135deg, #2563EB, #1D4ED8);
    }
    .pin-bubble.picker {
      background: linear-gradient(135deg, #7C3AED, #5B21B6);
      border: 2.5px solid #FFFFFF;
      box-shadow: 0 0 18px rgba(124, 58, 237, 0.85);
      font-size: 12px;
      padding: 7px 14px;
    }
    .pin-pointer {
      width: 0;
      height: 0;
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      border-top: 8px solid #FFFFFF;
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

    /* Google Maps InfoWindow Popup Card */
    .leaflet-popup-content-wrapper {
      background: #FFFFFF;
      border-radius: 12px;
      box-shadow: 0 6px 20px rgba(0, 0, 0, 0.25);
      padding: 0;
      overflow: hidden;
      border: 1px solid rgba(0, 0, 0, 0.08);
    }
    .leaflet-popup-content {
      margin: 12px 14px;
      line-height: 1.4;
      font-size: 12px;
    }
    .popup-title {
      font-weight: 800;
      font-size: 13px;
      margin-bottom: 3px;
      color: #111827;
    }
    .popup-sub {
      color: #4B5563;
      font-size: 11px;
      margin-bottom: 6px;
    }
    .popup-badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 6px;
      font-size: 10px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .popup-badge.green { background: #ECFDF5; color: #059669; }
    .popup-badge.red { background: #FEF2F2; color: #DC2626; }
    .popup-badge.orange { background: #FFFBEB; color: #D97706; }
    .popup-badge.blue { background: #EFF6FF; color: #2563EB; }

    /* Zoom Controls */
    .leaflet-control-zoom {
      border: none !important;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.3) !important;
      border-radius: 8px !important;
      overflow: hidden;
    }
    .leaflet-control-zoom a {
      background-color: #FFFFFF !important;
      color: #374151 !important;
      font-weight: 700;
      border-bottom: 1px solid #E5E7EB !important;
    }
    .leaflet-control-zoom a:hover {
      background-color: #F9FAFB !important;
    }
    .leaflet-control-attribution {
      background: rgba(255, 255, 255, 0.8) !important;
      font-size: 10px !important;
      color: #4B5563 !important;
    }
  </style>
</head>
<body class="${defaultLayer === 'dark' ? 'theme-dark-layer' : ''}">
  <div id="map"></div>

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

  <!-- Google GPS My Location Button -->
  <div class="gmap-gps-btn" onclick="recenterToDevice()" title="Recenter to Location">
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

    // Google Maps Tile Sources (Worldwide, No API key watermarks, Fast CDN)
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
      }).addTo(map);
    }

    function recenterToDevice() {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(function(pos) {
          var lat = pos.coords.latitude;
          var lng = pos.coords.longitude;
          map.flyTo([lat, lng], 15, { duration: 1.0 });
          if (isPicker) {
            updatePickerPosition(lat, lng, true);
          }
        }, function(err) {
          // Fallback to start
          if (pinsData.length > 0) {
            map.flyTo([pinsData[0].latitude, pinsData[0].longitude], 14);
          }
        });
      }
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
          doubleClickZoom: interactive
        });

        // Initialize Google Maps Layer
        switchLayer(currentLayerType);

        if (isPicker) {
          setupPickerMarker(startLat, startLng);
        } else {
          renderPins(pinsData);
        }

        // Tap listener on map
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

        notifyParent({ type: 'MAP_READY' });
      } catch (err) {
        console.error('SafePaws Map Init Error:', err);
      }
    }

    function setupPickerMarker(lat, lng) {
      if (pickerMarker) {
        map.removeLayer(pickerMarker);
      }

      var iconHtml = '<div class="pin-wrapper">' +
        '<div class="pin-bubble picker">📍 Sighting Spot Pin</div>' +
        '<div class="pin-pointer"></div>' +
        '</div>';

      var customIcon = L.divIcon({
        className: 'safepaws-custom-picker-pin',
        html: iconHtml,
        iconSize: [160, 42],
        iconAnchor: [80, 42]
      });

      pickerMarker = L.marker([lat, lng], {
        icon: customIcon,
        draggable: true
      }).addTo(map);

      pickerMarker.on('dragend', function(e) {
        var pos = e.target.getLatLng();
        notifyParent({
          type: 'LOCATION_SELECT',
          latitude: pos.lat,
          longitude: pos.lng
        });
      });
    }

    function updatePickerPosition(lat, lng, notify) {
      if (pickerMarker) {
        pickerMarker.setLatLng([lat, lng]);
      } else {
        setupPickerMarker(lat, lng);
      }
      map.panTo([lat, lng]);

      if (notify) {
        notifyParent({
          type: 'LOCATION_SELECT',
          latitude: lat,
          longitude: lng
        });
      }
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
          '<div class="pin-bubble ' + tone + '">' + iconSymbol + ' ' + pin.id + '</div>' +
          '<div class="pin-pointer"></div>' +
          '</div>';

        var customIcon = L.divIcon({
          className: 'safepaws-pin-node',
          html: iconHtml,
          iconSize: [120, 36],
          iconAnchor: [60, 36],
          popupAnchor: [0, -36]
        });

        var marker = L.marker([pin.latitude, pin.longitude], { icon: customIcon }).addTo(map);

        // Incident risk radius circle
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

        var popupContent = '<div class="popup-title">' + pin.title + '</div>' +
          (pin.subtitle ? '<div class="popup-sub">' + pin.subtitle + '</div>' : '') +
          '<span class="popup-badge ' + tone + '">' + (pin.badgeLabel || pin.type) + '</span>';

        marker.bindPopup(popupContent);

        marker.on('click', function() {
          notifyParent({
            type: 'PIN_SELECTED',
            pinId: pin.id
          });
        });

        markers[pin.id] = marker;
      });
    }

    // Handle messages from parent React Native component
    window.addEventListener('message', function(event) {
      try {
        var data = typeof event.data === 'string' ? JSON.parse(event.data) : event.data;
        if (!data || !map) return;

        if (data.type === 'FLY_TO') {
          map.flyTo([data.latitude, data.longitude], data.zoom || 14, { duration: 1.0 });
        } else if (data.type === 'SELECT_PIN') {
          var marker = markers[data.pinId];
          if (marker) {
            map.flyTo(marker.getLatLng(), 15, { duration: 0.8 });
            marker.openPopup();
          }
        } else if (data.type === 'UPDATE_PINS') {
          pinsData = data.pins || [];
          renderPins(pinsData);
        } else if (data.type === 'UPDATE_PICKER') {
          updatePickerPosition(data.latitude, data.longitude, false);
        }
      } catch (e) {
        console.warn('Map message handler error:', e);
      }
    });

    if (document.readyState === 'complete' || document.readyState === 'interactive') {
      setTimeout(initMap, 50);
    } else {
      window.addEventListener('DOMContentLoaded', initMap);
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
      } else if (data.type === 'PIN_SELECTED' && onSelectPin) {
        const found = pins.find((p) => p.id === data.pinId);
        if (found) {
          onSelectPin(found);
        }
      } else if (data.type === 'LOCATION_SELECT' && onLocationSelect) {
        onLocationSelect({
          latitude: data.latitude,
          longitude: data.longitude,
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
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            borderRadius: 16,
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
                source={{ html: generateMapHtml() }}
                onMessage={(e: any) => handleIncomingMessage(e.nativeEvent.data)}
                style={styles.webView}
                javaScriptEnabled={true}
                domStorageEnabled={true}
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
