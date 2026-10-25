import React, { createContext, useContext, useState } from 'react';
import {
  ReportType,
  ReportPriority,
  DogReportDetails,
  AIAnalysisResult,
  Report,
  ConfirmedDogAttributes,
  AttributeCorrectionIndicators,
} from '../types';

export interface ReportDraft {
  photoUri: string;
  latitude: number;
  longitude: number;
  address: string;
  locationSource?: 'capture_gps' | 'exif_metadata' | 'manual_map' | 'address_search';
  locationConfirmationStatus?: 'confirmed' | 'unconfirmed';
  sightingTimestamp?: string;
  reportType: ReportType;
  priority: ReportPriority;
  dogDetails: DogReportDetails;
  aiAnalysis?: AIAnalysisResult;
  originalAiPredictions?: any;
  confirmedAttributes?: ConfirmedDogAttributes;
  corrections?: AttributeCorrectionIndicators;
  description: string;
}

interface ReportDraftContextType {
  draft: ReportDraft;
  updateDraft: (updates: Partial<ReportDraft>) => void;
  resetDraft: () => void;
}

const DEFAULT_DRAFT: ReportDraft = {
  photoUri: '',
  latitude: 0,
  longitude: 0,
  address: '',
  locationSource: undefined,
  locationConfirmationStatus: 'unconfirmed',
  sightingTimestamp: undefined,
  reportType: 'stray_sighting',
  priority: 'low',
  dogDetails: {
    nickname: '',
    breed: 'Indian Pariah-type',
    approximateAge: 'Adult',
    gender: 'unknown',
    size: 'medium',
    color: '',
    numberOfDogs: 1,
    visibleInjury: false,
    vaccinationTagVisible: false,
    sterilizationStatus: false,
    behavior: 'Calm and friendly',
    additionalNotes: '',
  },
  aiAnalysis: undefined,
  originalAiPredictions: undefined,
  confirmedAttributes: undefined,
  corrections: undefined,
  description: '',
};

const ReportDraftContext = createContext<ReportDraftContextType | undefined>(undefined);

export const ReportDraftProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [draft, setDraft] = useState<ReportDraft>(DEFAULT_DRAFT);

  const updateDraft = (updates: Partial<ReportDraft>) => {
    setDraft((prev) => {
      const next = { ...prev, ...updates };

      // Auto-suggest higher priority for critical report types
      if (updates.reportType) {
        if (['dog_bite', 'accident'].includes(updates.reportType)) {
          next.priority = 'emergency';
        } else if (['injured_dog', 'aggressive_dog', 'rescue_required'].includes(updates.reportType)) {
          if (prev.priority === 'low') {
            next.priority = 'high';
          }
        }
      }

      // Also if visible injury is checked, suggest high priority
      if (updates.dogDetails?.visibleInjury && prev.priority === 'low') {
        next.priority = 'high';
      }

      return next;
    });
  };

  const resetDraft = () => {
    setDraft(DEFAULT_DRAFT);
  };

  return (
    <ReportDraftContext.Provider value={{ draft, updateDraft, resetDraft }}>
      {children}
    </ReportDraftContext.Provider>
  );
};

export const useReportDraft = () => {
  const context = useContext(ReportDraftContext);
  if (!context) {
    throw new Error('useReportDraft must be used within a ReportDraftProvider');
  }
  return context;
};
