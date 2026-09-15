import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Ionicons } from '@expo/vector-icons';
import { colors, borderRadius, spacing } from '../src/theme/colors';
import { Button } from '../src/components/Button';
import { getDogById } from '../src/services/dogs/dogService';

export default function QRScannerScreen() {
  const router = useRouter();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [manualId, setManualId] = useState('');
  const [searching, setSearching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const processDogId = async (rawCode: string) => {
    if (!rawCode || searching) return;
    const cleanId = rawCode.trim();
    setSearching(true);
    setErrorMessage('');

    try {
      const dog = await getDogById(cleanId);
      if (dog) {
        router.replace(`/dog/${dog.dogId}`);
      } else {
        setErrorMessage(`Dog record not found for code: "${cleanId}".`);
        setScanned(true);
      }
    } catch (e: any) {
      setErrorMessage('Search error: ' + e.message);
      setScanned(true);
    } finally {
      setSearching(false);
    }
  };

  const handleBarcodeScanned = ({ data }: { data: string }) => {
    if (scanned || searching) return;
    setScanned(true);
    processDogId(data);
  };

  return (
    <View style={styles.container}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="close" size={26} color="#FFFFFF" />
        </TouchableOpacity>
        <Text style={styles.topTitle}>Scan Dog QR ID</Text>
        <View style={{ width: 36 }} />
      </View>

      {/* Camera View or Permission Prompt */}
      <View style={styles.cameraArea}>
        {!permission ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={colors.primary} />
            <Text style={styles.permText}>Checking camera permissions...</Text>
          </View>
        ) : !permission.granted ? (
          <View style={styles.centerBox}>
            <Ionicons name="camera-outline" size={48} color={colors.textMuted} />
            <Text style={styles.permTitle}>Camera Permission Required</Text>
            <Text style={styles.permText}>
              Camera access is needed to scan QR collars on community street dogs.
            </Text>
            <Button
              title="Grant Camera Permission"
              onPress={requestPermission}
              style={{ marginTop: spacing.md }}
            />
          </View>
        ) : (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: ['qr'],
            }}
            onBarcodeScanned={scanned ? undefined : handleBarcodeScanned}
          >
            {/* Viewfinder Overlay */}
            <View style={styles.overlay}>
              <View style={styles.scanTarget}>
                <View style={[styles.corner, styles.cornerTL]} />
                <View style={[styles.corner, styles.cornerTR]} />
                <View style={[styles.corner, styles.cornerBL]} />
                <View style={[styles.corner, styles.cornerBR]} />
                <View style={styles.laserLine} />
              </View>
              <Text style={styles.overlayHint}>
                Align QR collar code inside the square
              </Text>
            </View>
          </CameraView>
        )}
      </View>

      {/* Bottom Panel & Manual Input (Test & Fallback) */}
      <View style={styles.bottomPanel}>
        {errorMessage ? (
          <View style={styles.errorBanner}>
            <Ionicons name="alert-circle" size={18} color={colors.status.red} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {scanned && (
          <Button
            title="Scan Again"
            onPress={() => {
              setScanned(false);
              setErrorMessage('');
            }}
            variant="outline"
            style={styles.rescanBtn}
          />
        )}

        <View style={styles.manualDivider}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>OR ENTER DOG ID MANUALLY</Text>
          <View style={styles.dividerLine} />
        </View>

        <View style={styles.manualInputRow}>
          <TextInput
            style={styles.manualInput}
            placeholder="e.g. SP-DOG-0001"
            placeholderTextColor={colors.textMuted}
            value={manualId}
            onChangeText={setManualId}
            autoCapitalize="characters"
          />
          <Button
            title="Lookup"
            onPress={() => processDogId(manualId)}
            loading={searching}
            style={styles.lookupBtn}
          />
        </View>

        {/* Demo Quick Tags for Evaluation */}
        <View style={styles.demoTagsRow}>
          <Text style={styles.demoTagsLabel}>Test Samples:</Text>
          {['SP-DOG-0001', 'SP-DOG-0002', 'SP-DOG-0004'].map((sampleId) => (
            <TouchableOpacity
              key={sampleId}
              onPress={() => {
                setManualId(sampleId);
                processDogId(sampleId);
              }}
              style={styles.sampleTag}
            >
              <Text style={styles.sampleTagText}>{sampleId}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0F172A',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.base,
    paddingTop: 48,
    paddingBottom: spacing.md,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  topTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  cameraArea: {
    flex: 1,
    position: 'relative',
    backgroundColor: '#000000',
  },
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
    backgroundColor: colors.surface,
  },
  permTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.textPrimary,
    marginTop: spacing.md,
    marginBottom: spacing.xs,
  },
  permText: {
    fontSize: 14,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  scanTarget: {
    width: 240,
    height: 240,
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
  },
  corner: {
    position: 'absolute',
    width: 32,
    height: 32,
    borderColor: '#10B981',
  },
  cornerTL: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4 },
  cornerTR: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4 },
  cornerBL: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4 },
  cornerBR: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4 },
  laserLine: {
    width: 210,
    height: 2,
    backgroundColor: '#10B981',
    shadowColor: '#10B981',
    shadowOpacity: 0.8,
    shadowRadius: 6,
    elevation: 4,
  },
  overlayHint: {
    marginTop: 24,
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: borderRadius.full,
  },
  bottomPanel: {
    backgroundColor: colors.surface,
    padding: spacing.base,
    borderTopLeftRadius: borderRadius.xl,
    borderTopRightRadius: borderRadius.xl,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.redLight,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    gap: 8,
  },
  errorText: {
    fontSize: 13,
    color: colors.status.redText,
    flex: 1,
  },
  rescanBtn: {
    marginBottom: spacing.md,
  },
  manualDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.textMuted,
    marginHorizontal: spacing.sm,
    letterSpacing: 0.6,
  },
  manualInputRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: spacing.md,
  },
  manualInput: {
    flex: 1,
    backgroundColor: colors.surfaceSubtle,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    paddingHorizontal: spacing.md,
    height: 46,
    fontSize: 15,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  lookupBtn: {
    minWidth: 90,
  },
  demoTagsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  demoTagsLabel: {
    fontSize: 11,
    color: colors.textMuted,
    fontWeight: '600',
  },
  sampleTag: {
    backgroundColor: colors.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: borderRadius.sm,
  },
  sampleTagText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primaryDark,
  },
});
