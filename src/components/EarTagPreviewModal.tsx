import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ActivityIndicator,
  Share,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Dog } from '../types';
import { colors, borderRadius, spacing } from '../theme/colors';
import { generateEarTagQRDataUrl } from '../services/tags/tagService';

interface EarTagPreviewModalProps {
  visible: boolean;
  dog: Dog | null;
  onClose: () => void;
}

export const EarTagPreviewModal: React.FC<EarTagPreviewModalProps> = ({
  visible,
  dog,
  onClose,
}) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (visible && dog) {
      loadTagQR();
    }
  }, [visible, dog]);

  const loadTagQR = async () => {
    if (!dog) return;
    setLoading(true);
    try {
      const codeToEncode = dog.tagId || dog.qrCode || dog.dogId;
      const url = await generateEarTagQRDataUrl(codeToEncode);
      setQrDataUrl(url);
    } catch (e: any) {
      Alert.alert('QR Generation Error', e.message || 'Failed to render tag QR code.');
    } finally {
      setLoading(false);
    }
  };

  const handleShareOrPrint = async () => {
    if (!dog) return;
    const tagDisplayId = dog.tagId || dog.qrCode || dog.dogId;

    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.print?.();
      return;
    }

    try {
      await Share.share({
        title: `SafePaws Ear Tag — ${tagDisplayId}`,
        message: `SafePaws Official Canine Ear Tag\nDog ID: ${dog.dogId}\nTag ID: ${tagDisplayId}\nName: ${dog.name}\nBreed: ${dog.breed || dog.color}\nRegistry Verification: https://safepaws.app/dog/${dog.dogId}`,
      });
    } catch {}
  };

  if (!dog) return null;

  const tagId = dog.tagId || dog.qrCode || dog.dogId;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.overlay}>
        <View style={styles.container}>
          {/* Top Close Row */}
          <View style={styles.topRow}>
            <View style={styles.titleRow}>
              <Ionicons name="pricetag" size={18} color={colors.primaryLight} />
              <Text style={styles.headerTitle}>Official Ear Tag Preview</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* PHYSICAL EAR TAG DESIGN CARD (High-Contrast Printable Layout) */}
          <View style={styles.tagCard}>
            {/* Tag Mounting Hole Punch Representation */}
            <View style={styles.mountingHole}>
              <View style={styles.mountingHoleInner} />
            </View>

            {/* Tag Header */}
            <View style={styles.tagHeader}>
              <View style={styles.brandRow}>
                <Ionicons name="paw" size={14} color="#0F172A" />
                <Text style={styles.brandText}>SAFEPAWS AI</Text>
              </View>
              <Text style={styles.authorityLabel}>CANINE WELFARE REGISTRY</Text>
            </View>

            {/* Large Human-Readable Dog ID */}
            <View style={styles.idSection}>
              <Text style={styles.humanReadableLabel}>OFFICIAL TAG NUMBER</Text>
              <Text style={styles.humanReadableId}>{tagId}</Text>
              <Text style={styles.dogSubInfo}>
                {dog.name} • {dog.breed || dog.size + ' dog'}
              </Text>
            </View>

            {/* High-Contrast QR Code */}
            <View style={styles.qrWrapper}>
              {loading ? (
                <View style={styles.qrLoadingBox}>
                  <ActivityIndicator size="small" color="#0F172A" />
                </View>
              ) : qrDataUrl ? (
                <Image source={{ uri: qrDataUrl }} style={styles.qrImage} resizeMode="contain" />
              ) : (
                <View style={styles.qrLoadingBox}>
                  <Text style={styles.qrErrorText}>QR Error</Text>
                </View>
              )}
            </View>

            {/* Action Instruction */}
            <View style={styles.instructionBanner}>
              <Ionicons name="scan" size={13} color="#FFFFFF" style={{ marginRight: 4 }} />
              <Text style={styles.instructionText}>SCAN TO IDENTIFY</Text>
            </View>

            {/* Tag Footer Metadata */}
            <View style={styles.tagFooter}>
              <Text style={styles.footerText}>SECURE • NON-SENSITIVE</Text>
              <Text style={styles.footerText}>ID: {dog.dogId}</Text>
            </View>
          </View>

          {/* Disclaimer */}
          <Text style={styles.disclaimerText}>
            Digital tag-generation preview. For physical attachment, print with UV-stable ink on flexible, animal-safe polyurethane stock.
          </Text>

          {/* Action Buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity style={styles.printBtn} onPress={handleShareOrPrint} activeOpacity={0.85}>
              <Ionicons name="print-outline" size={18} color="#FFFFFF" />
              <Text style={styles.printBtnText}>{Platform.OS === 'web' ? 'Print Tag' : 'Share / Save Tag'}</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.dismissBtn} onPress={onClose} activeOpacity={0.85}>
              <Text style={styles.dismissBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(5, 10, 20, 0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.base,
  },
  container: {
    width: '100%',
    maxWidth: 380,
    backgroundColor: '#0F172A',
    borderRadius: borderRadius.xl,
    borderWidth: 1.2,
    borderColor: 'rgba(255, 255, 255, 0.12)',
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 8,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#F8FAFC',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Physical Tag Card Design (Vibrant Yellow / High-Visibility High-Contrast Ear Tag)
  tagCard: {
    backgroundColor: '#FDE047', // High-visibility ear tag yellow
    borderRadius: 20,
    padding: spacing.md,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#EAB308',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 4,
  },
  mountingHole: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#CA8A04',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 2,
    borderColor: '#A16207',
  },
  mountingHoleInner: {
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#0F172A',
  },
  tagHeader: {
    alignItems: 'center',
    marginBottom: 6,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  brandText: {
    fontSize: 13,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 1,
  },
  authorityLabel: {
    fontSize: 8,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.8,
    marginTop: 1,
  },
  idSection: {
    alignItems: 'center',
    marginVertical: 4,
  },
  humanReadableLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.8,
  },
  humanReadableId: {
    fontSize: 28,
    fontWeight: '900',
    color: '#0F172A',
    letterSpacing: 1.5,
    marginVertical: 2,
  },
  dogSubInfo: {
    fontSize: 11,
    fontWeight: '700',
    color: '#1E293B',
  },
  qrWrapper: {
    backgroundColor: '#FFFFFF',
    padding: 8,
    borderRadius: 12,
    marginVertical: 8,
    borderWidth: 1.5,
    borderColor: '#0F172A',
  },
  qrImage: {
    width: 130,
    height: 130,
  },
  qrLoadingBox: {
    width: 130,
    height: 130,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrErrorText: {
    fontSize: 12,
    color: '#DC2626',
    fontWeight: '700',
  },
  instructionBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0F172A',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 8,
    marginVertical: 4,
  },
  instructionText: {
    fontSize: 11,
    fontWeight: '900',
    color: '#FFFFFF',
    letterSpacing: 1,
  },
  tagFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
    paddingHorizontal: 4,
    marginTop: 6,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
    paddingTop: 4,
  },
  footerText: {
    fontSize: 8,
    fontWeight: '700',
    color: '#475569',
    letterSpacing: 0.5,
  },
  disclaimerText: {
    fontSize: 11,
    color: colors.textSecondary,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 15,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: spacing.md,
  },
  printBtn: {
    flex: 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#2563EB',
    paddingVertical: 12,
    borderRadius: borderRadius.md,
  },
  printBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  dismissBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    paddingVertical: 12,
    borderRadius: borderRadius.md,
  },
  dismissBtnText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.textSecondary,
  },
});
