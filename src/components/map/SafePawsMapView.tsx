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
  mapTheme?: 'dark' | 'light';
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
  mapTheme = 'dark',
  showControls = true,
  interactive = true,
}) => {
  const [loading, setLoading] = useState(true);
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const webViewRef = useRef<any>(null);

  // Generate unique map ID to avoid any iframe collision
  const mapContainerId = useRef(`map-${Math.random().toString(36).substring(2, 9)}`).current;

  // Build the complete Leaflet HTML bundle
  const generateMapHtml = () => {
    const isDark = mapTheme === 'dark';
    const tileUrl = isDark
      ? 'https://{s}.basemaps.cartocdn.com/rastertiles/dark_all/{z}/{x}/{y}{r}.png'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    const tileAttribution = isDark
      ? '&copy; <a href="https://carto.com/">CARTO</a>'
      : '&copy; <a href="https://openstreetmap.org">OSM</a>';

    const serializedPins = JSON.stringify(pins);
    const serializedPickerCoord = JSON.stringify(selectedCoordinate);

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
      background-color: ${isDark ? '#080C16' : '#F1F5F9'};
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    #map {
      width: 100%;
      height: 100%;
      background: ${isDark ? '#080C16' : '#F1F5F9'};
    }
    /* Custom Pin Badges */
    .pin-wrapper {
      position: relative;
      cursor: pointer;
      display: flex;
      flex-direction: column;
      align-items: center;
      transition: transform 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
    }
    .pin-wrapper:hover {
      transform: scale(1.15) translateY(-4px);
      z-index: 9999 !important;
    }
    .pin-bubble {
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 6px 10px;
      border-radius: 999px;
      color: #FFFFFF;
      font-weight: 700;
      font-size: 11px;
      letter-spacing: 0.3px;
      box-shadow: 0 4px 14px rgba(0, 0, 0, 0.35);
      border: 1.5px solid rgba(255, 255, 255, 0.4);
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
      background: linear-gradient(135deg, #3B82F6, #2563EB);
    }
    .pin-bubble.picker {
      background: linear-gradient(135deg, #8B5CF6, #6D28D9);
      border: 2px solid #FFFFFF;
      box-shadow: 0 0 16px rgba(139, 92, 246, 0.8);
      font-size: 12px;
      padding: 7px 12px;
    }
    .pin-pointer {
      width: 0;
      height: 0;
      border-left: 6px solid transparent;
      border-right: 6px solid transparent;
      border-top: 8px solid rgba(255, 255, 255, 0.85);
      margin-top: -1px;
    }
    /* Pulse Halo for Incident Hotspots */
    .pulse-halo {
      position: absolute;
      top: 50%;
      left: 50%;
      transform: translate(-50%, -50%);
      width: 48px;
      height: 48px;
      border-radius: 50%;
      background: rgba(239, 68, 68, 0.35);
      animation: pulseAnimation 2s infinite;
      pointer-events: none;
      z-index: -1;
    }
    @keyframes pulseAnimation {
      0% { transform: translate(-50%, -50%) scale(0.6); opacity: 0.9; }
      100% { transform: translate(-50%, -50%) scale(2.0); opacity: 0; }
    }
    /* Dark Popup Card */
    .leaflet-popup-content-wrapper {
      background: ${isDark ? 'rgba(15, 23, 42, 0.94)' : '#FFFFFF'};
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.15)' : 'rgba(0, 0, 0, 0.1)'};
      border-radius: 16px;
      color: ${isDark ? '#F8FAFC' : '#0F172A'};
      box-shadow: 0 12px 30px rgba(0, 0, 0, 0.35);
      padding: 0;
      overflow: hidden;
    }
    .leaflet-popup-content {
      margin: 12px 14px;
      line-height: 1.4;
      font-size: 12px;
    }
    .leaflet-popup-tip {
      background: ${isDark ? '#0F172A' : '#FFFFFF'};
    }
    .popup-title {
      font-weight: 800;
      font-size: 13px;
      margin-bottom: 4px;
      color: ${isDark ? '#FFFFFF' : '#0F172A'};
    }
    .popup-sub {
      color: ${isDark ? '#94A3B8' : '#64748B'};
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
      letter-spacing: 0.4px;
    }
    .popup-badge.green { background: rgba(16, 185, 129, 0.2); color: #34D399; }
    .popup-badge.red { background: rgba(239, 68, 68, 0.2); color: #F87171; }
    .popup-badge.orange { background: rgba(245, 158, 11, 0.2); color: #FBBF24; }
    .popup-badge.blue { background: rgba(59, 130, 246, 0.2); color: #60A5FA; }

    /* Map Controls Customization */
    .leaflet-control-zoom {
      border: none !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3) !important;
      border-radius: 10px !important;
      overflow: hidden;
    }
    .leaflet-control-zoom a {
      background-color: ${isDark ? 'rgba(30, 41, 59, 0.85)' : '#FFFFFF'} !important;
      color: ${isDark ? '#FFFFFF' : '#0F172A'} !important;
      border-bottom: 1px solid ${isDark ? 'rgba(255, 255, 255, 0.1)' : '#E2E8F0'} !important;
      backdrop-filter: blur(8px);
    }
    .leaflet-control-attribution {
      background: ${isDark ? 'rgba(8, 12, 22, 0.7)' : 'rgba(255, 255, 255, 0.7)'} !important;
      color: ${isDark ? '#64748B' : '#94A3B8'} !important;
      font-size: 9px !important;
    }
  </style>
</head>
<body>
  <div id="map"></div>

  <script>
    var map;
    var markers = {};
    var circles = [];
    var pickerMarker = null;
    var pinsData = ${serializedPins};
    var isPicker = ${pickerMode ? 'true' : 'false'};
    var interactive = ${interactive ? 'true' : 'false'};

    function notifyParent(payload) {
      var msg = JSON.stringify(payload);
      if (window.ReactNativeWebView && window.ReactNativeWebView.postMessage) {
        window.ReactNativeWebView.postMessage(msg);
      } else if (window.parent && window.parent.postMessage) {
        window.parent.postMessage(msg, '*');
      }
    }

    function initMap() {
      try {
        var startLat = ${initialLatitude};
        var startLng = ${initialLongitude};
        var zoom = ${initialZoom};

        // If in picker mode with selected coord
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

        L.tileLayer('${tileUrl}', {
          attribution: '${tileAttribution}',
          maxZoom: 19,
          subdomains: ${isDark ? "['a', 'b', 'c', 'd']" : "['a', 'b', 'c']"}
        }).addTo(map);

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
        '<div class="pin-bubble picker">📍 Target Sighting Pin</div>' +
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
      // Clear existing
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

    // Auto-init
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
          title={`SafePaws GIS Map ${mapContainerId}`}
          style={{
            width: '100%',
            height: '100%',
            border: 'none',
            borderRadius: 16,
            backgroundColor: mapTheme === 'dark' ? '#080C16' : '#F1F5F9',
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
                    <ActivityIndicator size="large" color="#3B82F6" />
                    <Text style={styles.loadingText}>Initializing SafePaws GIS Map...</Text>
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
    backgroundColor: '#080C16',
  },
  webView: {
    flex: 1,
    backgroundColor: '#080C16',
  },
  loadingContainer: {
    ...StyleSheet.absoluteFill,
    backgroundColor: '#080C16',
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
