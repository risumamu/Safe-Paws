import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  FlatList,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../../../src/theme/colors';
import { Dog, Report, BiteIncident } from '../../../src/types';
import { getAllDogs } from '../../../src/services/dogs/dogService';
import { getAllReports } from '../../../src/services/reports/reportService';
import { getAllIncidents } from '../../../src/services/incidents/incidentService';
import { StatusBadge, BadgeTone } from '../../../src/components/StatusBadge';

type MapFilter = 'all' | 'injured' | 'hotspots' | 'vaccinated' | 'rescues';

interface MapPinItem {
  id: string;
  type: 'dog' | 'report' | 'incident';
  title: string;
  subtitle: string;
  latitude: number;
  longitude: number;
  tone: BadgeTone;
  badgeLabel: string;
  severity?: string;
  targetRoute: string;
}

export default function InteractiveCommunityMapScreen() {
  const router = useRouter();
  const [filter, setFilter] = useState<MapFilter>('all');
  const [pins, setPins] = useState<MapPinItem[]>([]);
  const [selectedPin, setSelectedPin] = useState<MapPinItem | null>(null);

  useEffect(() => {
    async function loadMapData() {
      const [dogs, reports, incidents] = await Promise.all([
        getAllDogs(),
        getAllReports(),
        getAllIncidents(),
      ]);

      const items: MapPinItem[] = [];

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
          tone: isVaccinated ? 'green' : 'red',
          badgeLabel: isVaccinated ? 'Vaccinated' : 'Unvaccinated',
          targetRoute: `/dog/${d.dogId}`,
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
          tone: r.priority === 'emergency' || r.priority === 'high' ? 'red' : 'orange',
          badgeLabel: r.status.replace('_', ' ').toUpperCase(),
          targetRoute: `/(citizen)/reports/${r.reportId}`,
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
      {/* Top Header */}
      <View style={styles.topBar}>
        <View>
          <Text style={styles.topTitle}>🗺 Community GIS Map</Text>
          <Text style={styles.topSubtitle}>Dog sightings, bite hotspots, & active rescue zones</Text>
        </View>
        <View style={styles.hotspotLegend}>
          <View style={styles.legendDot} />
          <Text style={styles.legendText}>Live GIS</Text>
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

      {/* Interactive Map Visualizer Surface */}
      <View style={styles.mapSurface}>
        {/* Stylized Grid Lines */}
        <View style={styles.gridOverlay} />

        {/* Pin Markers Grid */}
        <ScrollView contentContainerStyle={styles.pinsGrid}>
          {filteredPins.map((pin) => {
            const isSelected = selectedPin?.id === pin.id;
            return (
              <TouchableOpacity
                key={pin.id}
                activeOpacity={0.8}
                onPress={() => setSelectedPin(pin)}
                style={[
                  styles.markerNode,
                  isSelected && styles.markerNodeSelected,
                  pin.type === 'incident' && styles.markerNodeEmergency,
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
                  size={16}
                  color={isSelected ? '#FFFFFF' : colors.primary}
                />
                <Text
                  style={[
                    styles.markerLabel,
                    isSelected && { color: '#FFFFFF', fontWeight: '700' },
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

      {/* Selected Marker Bottom Card */}
      {selectedPin ? (
        <View style={styles.detailDrawer}>
          <View style={styles.drawerHeader}>
            <View style={styles.drawerTitleRow}>
              <Text style={styles.drawerTitle}>{selectedPin.title}</Text>
              <StatusBadge label={selectedPin.badgeLabel} tone={selectedPin.tone} size="small" />
            </View>
            <Text style={styles.drawerSubtitle}>{selectedPin.subtitle}</Text>
            <Text style={styles.gpsText}>
              GPS Coordinates: {selectedPin.latitude.toFixed(4)}° N, {selectedPin.longitude.toFixed(4)}° E
            </Text>
          </View>

          <TouchableOpacity
            style={styles.inspectBtn}
            onPress={() => router.push(selectedPin.targetRoute as any)}
          >
            <Text style={styles.inspectBtnText}>View Full Details & Action</Text>
            <Ionicons name="arrow-forward" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.base,
    paddingTop: 48,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  topTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.textPrimary,
  },
  topSubtitle: {
    fontSize: 11,
    color: colors.textSecondary,
    marginTop: 2,
  },
  hotspotLegend: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: borderRadius.full,
  },
  legendDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.status.green,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
  filterRow: {
    backgroundColor: colors.surface,
    paddingVertical: spacing.sm,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  filterScroll: {
    paddingHorizontal: spacing.base,
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterChipActive: {
    backgroundColor: colors.primaryMuted,
    borderColor: colors.primary,
  },
  filterText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.textSecondary,
  },
  filterTextActive: {
    color: colors.primaryDark,
    fontWeight: '700',
  },
  mapSurface: {
    flex: 1,
    backgroundColor: '#E2E8F0',
    position: 'relative',
    overflow: 'hidden',
  },
  gridOverlay: {
    ...StyleSheet.absoluteFill,
    opacity: 0.1,
  },
  pinsGrid: {
    padding: spacing.base,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  markerNode: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.primary,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: borderRadius.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  markerNodeSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primaryDark,
  },
  markerNodeEmergency: {
    borderColor: colors.status.red,
    backgroundColor: '#FFF5F5',
  },
  markerLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.textPrimary,
  },
  detailDrawer: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
    padding: spacing.base,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -3 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 6,
  },
  drawerHeader: {
    marginBottom: spacing.md,
  },
  drawerTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  drawerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.textPrimary,
    flex: 1,
  },
  drawerSubtitle: {
    fontSize: 13,
    color: colors.textSecondary,
    marginBottom: 4,
  },
  gpsText: {
    fontSize: 11,
    color: colors.textMuted,
  },
  inspectBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.primary,
    paddingVertical: 12,
    borderRadius: borderRadius.md,
  },
  inspectBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
