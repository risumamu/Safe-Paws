export type UserRole = 'citizen' | 'ngo' | 'veterinary' | 'government' | 'admin';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  profileImage?: string;
  isVerified: boolean;
  isApproved: boolean;
  organizationName?: string;
  licenseNumber?: string;
  createdAt: string;
  updatedAt: string;
}

export type HealthStatus = 'healthy' | 'injured' | 'sick' | 'critical' | 'under_treatment';
export type VaccinationStatus = 'vaccinated' | 'partially_vaccinated' | 'not_vaccinated' | 'due_soon' | 'expired';
export type AdoptionStatus = 'available' | 'in_process' | 'adopted' | 'not_available';
export type RescueStatus = 'not_needed' | 'reported' | 'assigned' | 'in_progress' | 'rescued' | 'treated';
export type DogGender = 'male' | 'female' | 'unknown';
export type DogSize = 'small' | 'medium' | 'large';

export interface Dog {
  dogId: string;
  name: string;
  photoUrl: string;
  age: string;
  gender: DogGender;
  size: DogSize;
  color: string;
  latitude: number;
  longitude: number;
  address: string;
  healthStatus: HealthStatus;
  vaccinationStatus: VaccinationStatus;
  adoptionStatus: AdoptionStatus;
  rescueStatus: RescueStatus;
  qrCode: string;
  sterilizationStatus?: boolean;
  behaviorNotes?: string;
  description: string;
  distanceKm?: number;
  createdAt: string;
  updatedAt: string;
}

export type ReportType =
  | 'stray_sighting'
  | 'injured_dog'
  | 'sick_dog'
  | 'aggressive_dog'
  | 'dog_bite'
  | 'accident'
  | 'rescue_required'
  | 'other';

export type ReportPriority = 'low' | 'medium' | 'high' | 'emergency';

export type ReportStatus =
  | 'submitted'
  | 'under_review'
  | 'ngo_assigned'
  | 'rescue_in_progress'
  | 'medical_treatment'
  | 'resolved'
  | 'rejected';

export interface DogReportDetails {
  nickname?: string;
  approximateAge?: string;
  gender?: DogGender;
  size?: DogSize;
  color?: string;
  numberOfDogs?: number;
  visibleInjury?: boolean;
  vaccinationTagVisible?: boolean;
  sterilizationStatus?: boolean;
  behavior?: string;
  additionalNotes?: string;
}

export interface StatusTimelineEvent {
  status: ReportStatus;
  label: string;
  description: string;
  timestamp: string;
  completed: boolean;
  actorRole?: UserRole;
  actorName?: string;
}

export interface AIAnalysisResult {
  dogDetected: boolean;
  possibleInjury: boolean;
  injuryDescription?: string;
  riskLevel: 'low' | 'medium' | 'high';
  confidence: number;
  duplicateReportSuspected: boolean;
  analyzedAt: string;
  disclaimer: string;
  isMock: boolean;
}

export interface Report {
  reportId: string;
  reportedBy: string;
  reporterName?: string;
  reporterPhone?: string;
  photoUrl: string;
  latitude: number;
  longitude: number;
  address: string;
  reportType: ReportType;
  priority: ReportPriority;
  dogId?: string;
  dogDetails: DogReportDetails;
  aiAnalysis?: AIAnalysisResult;
  description: string;
  status: ReportStatus;
  assignedNgo?: string;
  assignedVeterinarian?: string;
  rescueNotes?: string;
  rescuePhotoUrl?: string;
  timeline: StatusTimelineEvent[];
  createdAt: string;
  updatedAt: string;
}

export interface BiteIncident {
  incidentId: string;
  reportedBy: string;
  reporterName?: string;
  reporterPhone?: string;
  incidentDate: string;
  locationAddress: string;
  latitude: number;
  longitude: number;
  numberOfDogs: number;
  injurySeverity: 'minor' | 'moderate' | 'severe' | 'critical';
  medicalAttentionSought: boolean;
  photoUrl?: string;
  description: string;
  status: 'reported' | 'investigating' | 'patrol_dispatched' | 'closed';
  createdAt: string;
}

export interface VaccineRecord {
  vaccinationId: string;
  dogId: string;
  veterinarianId: string;
  veterinarianName?: string;
  vaccineName: string;
  vaccineType: 'rabies' | 'dhpp' | 'booster' | 'other';
  vaccinationDate: string;
  nextDueDate: string;
  batchNumber?: string;
  notes?: string;
  createdAt: string;
}

export interface MedicalRecord {
  recordId: string;
  dogId: string;
  reportId?: string;
  veterinarianId: string;
  veterinarianName: string;
  diagnosis: string;
  treatment: string;
  medication: string;
  vaccinationGiven?: string;
  sterilizationDone: boolean;
  notes: string;
  imageUrls?: string[];
  nextVisitDate?: string;
  createdAt: string;
  updatedAt: string;
}

export type AdoptionApplicationStatus = 'pending' | 'under_review' | 'approved' | 'rejected' | 'completed';

export interface AdoptionApplication {
  applicationId: string;
  dogId: string;
  dogName: string;
  dogPhotoUrl?: string;
  applicantId: string;
  applicantName: string;
  phone: string;
  email: string;
  address: string;
  homeType: 'apartment' | 'independent_house' | 'farm_house' | 'other';
  hasOtherPets: boolean;
  experience: 'first_time' | 'some_experience' | 'experienced';
  reason: string;
  notes?: string;
  status: AdoptionApplicationStatus;
  reviewerNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: 'report' | 'rescue' | 'vaccine' | 'adoption' | 'system' | 'emergency';
  relatedReportId?: string;
  relatedDogId?: string;
  isRead: boolean;
  createdAt: string;
}
