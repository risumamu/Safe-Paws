import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Platform,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { getAllDogs } from '../../../src/services/dogs/dogService';
import { getAllReports } from '../../../src/services/reports/reportService';
import { getAllIncidents } from '../../../src/services/incidents/incidentService';
import { StatusBadge, BadgeTone } from '../../../src/components/StatusBadge';
import { SafePawsMapView, MapPin } from '../../../src/components/map';
import { SpatialGlassCard } from '../../../src/components/spatial';

type MapFilter = 'all' | 'injured' | 'hotspots' | 'vaccinated' | 'rescues';

interface MapPinItem extends MapPin {
  targetRoute: string;
}

export default function InteractiveCommunityMapScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<MapFilter>('all');
  const [pins, setPins] = useState<MapPinItem[]>([]);
  const [selectedPin, setSelectedPin] = useState<MapPinItem | null>(null);
  const [mapTheme, setMapTheme] = useState<'roadmap' | 'satellite' | 'terrain' | 'dark'>('roadmap');

  useEffect(() => {
    async function loadMapData() {
      const items: MapPinItem[] = [];

      try {
        const [dogs, reports, incidents] = await Promise.all([
          getAllDogs().catch(() => []),
          getAllReports().catch(() => []),
          getAllIncidents().catch(() => []),
        ]);

        // Dogs
        dogs.forEach((d) => {
          const isVaccinated = d.vaccinationStatus === 'vaccinated';
          items.push({
            id: d.dogId,
            type: 'dog',
            title: `🐕 ${d.name} (${d.dogId})`,
            subtitle: d.address,
            latitude: d.latitude,
            longitude: d.longitude,
            tone: isVaccinated ? 'green' : 'orange',
            badgeLabel: isVaccinated ? 'Vaccinated' : 'Unvaccinated',
            targetRoute: `/dog/${d.dogId}`,
            photoUrl: d.photoUrl,
          });
        });

        // Reports
        reports.forEach((r) => {
          items.push({
            id: r.reportId,
            type: 'report',
            title: `Report: ${r.reportId}`,
            subtitle: r.address,
            latitude: r.latitude,
            longitude: r.longitude,
            tone: r.priority === 'emergency' || r.priority === 'high' ? 'red' : 'blue',
            badgeLabel: r.status.replace('_', ' ').toUpperCase(),
            targetRoute: `/(citizen)/reports/${r.reportId}`,
            photoUrl: r.photoUrl,
          });
        });

        // Incidents
        incidents.forEach((inc) => {
          items.push({
            id: inc.incidentId,
            type: 'incident',
            title: `🚨 Bite Incident: ${inc.incidentId}`,
            subtitle: inc.locationAddress,
            latitude: inc.latitude,
            longitude: inc.longitude,
            tone: 'red',
            badgeLabel: 'HOTSPOT PIN',
            severity: inc.injurySeverity,
            targetRoute: '/emergency/bite-report',
          });
        });
      } catch (err) {
        console.warn('Error loading map data:', err);
      }

      // Safe fallback pins if database has no items yet
      if (items.length === 0) {
        items.push(
          {
            id: 'SP-DOG-0001',
            type: 'dog',
            title: '🐕 Charlie (SP-DOG-0001)',
            subtitle: 'Anna Nagar West, Chennai',
            latitude: 13.0850,
            longitude: 80.2100,
            tone: 'green',
            badgeLabel: 'Vaccinated',
            targetRoute: '/dog/SP-DOG-0001',
          },
          {
            id: 'SP-DOG-0002',
            type: 'dog',
            title: '🐕 Max (SP-DOG-0002)',
            subtitle: 'T. Nagar, Chennai',
            latitude: 13.0418,
            longitude: 80.2341,
            tone: 'orange',
            badgeLabel: 'Unvaccinated',
            targetRoute: '/dog/SP-DOG-0002',
          },
          {
            id: 'SP-INC-0001',
            type: 'incident',
            title: '🚨 Bite Incident: SP-INC-0001',
            subtitle: 'Guindy Industrial Estate, Chennai',
            latitude: 13.0067,
            longitude: 80.2025,
            tone: 'red',
            badgeLabel: 'HOTSPOT PIN',
            targetRoute: '/emergency/bite-report',
          }
        );
      }

      setPins(items);
      if (items.length > 0) {
        setSelectedPin(items[0]);
      }
    }

    loadMapData();
  }, []);

  const filteredPins = pins.filter((p) => {
    if (filter === 'all') return true;
    if (filter === 'hotspots') return p.type === 'incident';
    if (filter === 'rescues') return p.type === 'report';
    if (filter === 'vaccinated') return p.type === 'dog' && p.badgeLabel === 'Vaccinated';
    if (filter === 'injured') return p.tone === 'red';
    return true;
  });

  return (
    <View style={styles.container}>
      {/* 1. Fullscreen Edge-to-Edge Worldwide Google Map */}
      <View style={StyleSheet.absoluteFill}>
        <SafePawsMapView
          pins={filteredPins}
          selectedPinId={selectedPin?.id}
          onSelectPin={(pin) => setSelectedPin(pin as MapPinItem)}
          mapTheme={mapTheme}
          initialLatitude={selectedPin ? selectedPin.latitude : 13.0827}
          initialLongitude={selectedPin ? selectedPin.longitude : 80.2707}
          initialZoom={13}
          showControls={true}
          showLayerControl={false}
          style={StyleSheet.absoluteFill}
        />
      </View>

      {/* 2. Floating Top Glass Header Bar & Filter Controls */}
      <View style={styles.floatingTopContainer} pointerEvents="box-none">
        {/* Top Header */}
        <View style={styles.topBar}>
          <View style={styles.topTitleGroup}>
            <Text style={styles.topTitle}>🗺 Community GIS Map</Text>
            <Text style={styles.topSubtitle}>Live dog sightings, bite hotspots, & rescue zones</Text>
          </View>

          <View style={styles.topActionsRow}>
            {/* Google Maps Layer Theme Switch */}
            <TouchableOpacity
              style={styles.themeToggleBtn}
              onPress={() => {
                setMapTheme((prev) => {
                  if (prev === 'roadmap') return 'satellite';
                  if (prev === 'satellite') return 'terrain';
                  if (prev === 'terrain') return 'dark';
                  return 'roadmap';
                });
              }}
              activeOpacity={0.7}
            >
              <Ionicons
                name={
                  mapTheme === 'satellite'
                    ? 'planet'
                    : mapTheme === 'terrain'
                    ? 'trail-sign'
                    : mapTheme === 'dark'
                    ? 'moon'
                    : 'map'
                }
                size={14}
                color="#38BDF8"
              />
              <Text style={styles.themeToggleText}>
                {mapTheme === 'satellite'
                  ? 'Satellite'
                  : mapTheme === 'terrain'
                  ? 'Terrain'
                  : mapTheme === 'dark'
                  ? 'Cyber'
                  : 'Google Map'}
              </Text>
            </TouchableOpacity>

            {/* Live Indicator */}
            <View style={styles.hotspotLegend}>
              <View style={styles.legendDot} />
              <Text style={styles.legendText}>Live GIS</Text>
            </View>
          </View>
        </View>

        {/* Filter Row */}
        <View style={styles.filterRow}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterScroll}>
            {[
              { id: 'all', label: 'All Markers' },
              { id: 'hotspots', label: '🚨 Bite Hotspots' },
              { id: 'rescues', label: 'Active Rescues' },
              { id: 'vaccinated', label: 'Vaccinated Dogs' },
              { id: 'injured', label: 'Trauma / Critical' },
            ].map((item) => {
              const sel = filter === item.id;
              return (
                <TouchableOpacity
                  key={item.id}
                  onPress={() => setFilter(item.id as any)}
                  style={[styles.filterChip, sel && styles.filterChipActive]}
                >
                  <Text style={[styles.filterText, sel && styles.filterTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Quick Marker Floating Chips Overlay */}
        <View style={styles.floatingChipsOverlay} pointerEvents="box-none">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipsScroll}>
            {filteredPins.map((pin) => {
              const isSelected = selectedPin?.id === pin.id;
              const isEmergency = pin.type === 'incident';
              return (
                <TouchableOpacity
                  key={pin.id}
                  activeOpacity={0.8}
                  onPress={() => setSelectedPin(pin)}
                  style={[
                    styles.markerNode,
                    isSelected && styles.markerNodeSelected,
                    isEmergency && styles.markerNodeEmergency,
                  ]}
                >
                  <Ionicons
                    name={
                      pin.type === 'incident'
                        ? 'warning'
                        : pin.type === 'report'
                        ? 'navigate'
                        : 'paw'
                    }
                    size={13}
                    color={isSelected ? '#FFFFFF' : isEmergency ? '#EF4444' : '#38BDF8'}
                  />
                  <Text
                    style={[
                      styles.markerLabel,
                      isSelected && { color: '#FFFFFF', fontWeight: '700' },
                      isEmergency && !isSelected && { color: '#F87171' },
                    ]}
                    numberOfLines={1}
                  >
                    {pin.id}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      </View>

      {/* 3. Selected Marker Floating Glass Drawer */}
      {selectedPin ? (
        <View style={styles.drawerContainer} pointerEvents="box-none">
          <SpatialGlassCard zLevel={3} borderRadius={24} style={styles.detailGlassCard}>
            <View style={styles.drawerHeader}>
              <View style={styles.drawerTitleRow}>
                <Text style={styles.drawerTitle} numberOfLines={1}>
                  {selectedPin.title}
                </Text>
                <StatusBadge
                  label={selectedPin.badgeLabel || selectedPin.type}
                  tone={(selectedPin.tone as BadgeTone) || 'blue'}
                  size="small"
                />
              </View>
              <Text style={styles.drawerSubtitle} numberOfLines={1}>
                {selectedPin.subtitle || 'Registered location'}
              </Text>
              <Text style={styles.gpsText}>
                📍 Coordinates: {selectedPin.latitude.toFixed(4)}° N, {selectedPin.longitude.toFixed(4)}° E
              </Text>
            </View>

            <TouchableOpacity
              style={styles.inspectBtn}
              onPress={() => router.push(selectedPin.targetRoute as any)}
              activeOpacity={0.85}
            >
              <Text style={styles.inspectBtnText}>View Full Details & Action</Text>
              <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
            </TouchableOpacity>
          </SpatialGlassCard>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#080C16',
    position: 'relative',
  },
  floatingTopContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    pointerEvents: 'box-none' as any,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: Platform.OS === 'web' ? 16 : 48,
    paddingBottom: spacing.sm,
    backgroundColor: 'rgba(8, 12, 22, 0.88)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.08)',
    pointerEvents: 'auto' as any,
  },
  topTitleGroup: {
    flex: 1,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: '#F8FAFC',
    letterSpacing: -0.3,
  },
  topSubtitle: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
  },
  topActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  themeToggleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  themeToggleText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  hotspotLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(16, 185, 129, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.3)',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  legendDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
  },
  legendText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#34D399',
  },
  filterRow: {
    backgroundColor: 'rgba(8, 12, 22, 0.80)',
    paddingVertical: spacing.xs + 2,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255, 255, 255, 0.06)',
    pointerEvents: 'auto' as any,
  },
  filterScroll: {
    paddingHorizontal: spacing.base,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.1)',
  },
  filterChipActive: {
    backgroundColor: 'rgba(56, 189, 248, 0.2)',
    borderColor: '#38BDF8',
  },
  filterText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94A3B8',
  },
  filterTextActive: {
    color: '#38BDF8',
    fontWeight: '700',
  },
  floatingChipsOverlay: {
    paddingVertical: 8,
    pointerEvents: 'box-none' as any,
  },
  chipsScroll: {
    paddingHorizontal: spacing.base,
    gap: 8,
  },
  markerNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(15, 23, 42, 0.88)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  markerNodeSelected: {
    backgroundColor: '#2563EB',
    borderColor: '#60A5FA',
  },
  markerNodeEmergency: {
    borderColor: 'rgba(239, 68, 68, 0.6)',
    backgroundColor: 'rgba(239, 68, 68, 0.18)',
  },
  markerLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: '#E2E8F0',
  },
  drawerContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'web' ? 84 : 100, // keep clear of floating bottom tab pill
    left: spacing.base,
    right: spacing.base,
    zIndex: 30,
    pointerEvents: 'box-none' as any,
  },
  detailGlassCard: {
    padding: spacing.md,
    pointerEvents: 'auto' as any,
  },
  drawerHeader: {
    marginBottom: spacing.sm,
  },
  drawerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
    gap: 8,
  },
  drawerTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: '#FFFFFF',
    flex: 1,
  },
  drawerSubtitle: {
    fontSize: 12,
    color: '#94A3B8',
    marginBottom: 3,
  },
  gpsText: {
    fontSize: 10,
    color: '#64748B',
    fontFamily: Platform.OS === 'ios' ? 'Courier' : 'monospace',
  },
  inspectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 10,
    borderRadius: borderRadius.md,
  },
  inspectBtnText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
});
