export type UserRole = 'citizen' | 'ngo' | 'veterinary' | 'government' | 'admin';

export type VerificationStatus = 'pending' | 'approved' | 'rejected' | 'suspended';

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone?: string;
  role: UserRole;
  profileImage?: string;
  verificationStatus: VerificationStatus;
  isVerified: boolean; // email verified
  isApproved: boolean; // admin/system approved
  
  // Citizen specific
  dateOfBirth?: string;
  city?: string;
  homeAddress?: string;
  homeLatitude?: number;
  homeLongitude?: number;
  
  // NGO specific
  organizationName?: string;
  ngoRegistrationNumber?: string;
  ngoType?: string;
  contactPerson?: string;
  contactPersonDesignation?: string;
  yearOfEstablishment?: string;
  officialWebsite?: string;
  organizationDescription?: string;
  address?: string;
  district?: string;
  state?: string;
  pincode?: string;
  operatingAreas?: string;
  rescueAvailability?: string;
  volunteerCount?: number;
  hasShelter?: boolean;
  shelterCapacity?: number;
  emergencyContact?: string;
  rescueCoveredAreas?: string;
  certificateUrl?: string;
  officialIdUrl?: string;
  logoUrl?: string;
  
  // Veterinary specific
  doctorName?: string;
  clinicName?: string;
  clinicType?: string;
  clinicAddress?: string;
  clinicPhone?: string;
  licenseNumber?: string;
  veterinaryQualification?: string;
  stateVeterinaryCouncil?: string;
  specialization?: string;
  yearsOfExperience?: number;
  emergencyAvailability?: string;
  servicesOffered?: string[];
  workingHours?: string;
  licenseDocUrl?: string;
  
  // Government specific
  department?: string;
  designation?: string;
  employeeId?: string;
  authorizationDocUrl?: string;
  
  // Status feedback
  rejectionReason?: string;
  suspensionReason?: string;
  requestedDocuments?: string;
  verifiedBy?: string;
  verifiedAt?: string;

  createdAt: string;
  updatedAt: string;
}

export interface RegisteredUserAccount {
  uid: string;
  name: string;
  email: string;
  phone: string;
  password: string;
  role: UserRole;
  profile: UserProfile;
  createdAt: string;
  updatedAt: string;
}

export type HealthStatus = 'healthy' | 'injured' | 'sick' | 'critical' | 'under_treatment';
export type VaccinationStatus = 'vaccinated' | 'partially_vaccinated' | 'not_vaccinated' | 'due_soon' | 'expired';
export type AdoptionStatus = 'available' | 'in_process' | 'adopted' | 'not_available';
export type RescueStatus = 'not_needed' | 'reported' | 'assigned' | 'in_progress' | 'rescued' | 'treated';
export type DogGender = 'male' | 'female' | 'unknown';
export type DogSize = 'small' | 'medium' | 'large';
export type TagStatus = 'active' | 'lost' | 'replaced' | 'deactivated';

export interface TagHistoryItem {
  historyId: string;
  tagId: string;
  action: 'assigned' | 'replaced' | 'deactivated';
  timestamp: string;
  actorId: string;
  actorName?: string;
  actorRole?: UserRole;
  reason?: string;
}

export interface Dog {
  dogId: string;
  name: string;
  photoUrl: string;
  age: string;
  gender: DogGender;
  size: DogSize;
  color: string;
  breed?: string;
  latitude: number;
  longitude: number;
  address: string;
  lastLocationUpdatedAt?: string;
  healthStatus: HealthStatus;
  vaccinationStatus: VaccinationStatus;
  adoptionStatus: AdoptionStatus;
  rescueStatus: RescueStatus;
  qrCode: string;
  tagId?: string;
  tagStatus?: TagStatus;
  tagAssignedAt?: string;
  tagAssignedBy?: string;
  tagHistory?: TagHistoryItem[];
  sterilizationStatus?: boolean;
  behaviorNotes?: string;
  description: string;
  distanceKm?: number;
  createdAt: string;
  updatedAt: string;
}

export interface TagLookupResult {
  found: boolean;
  dog: Dog | null;
  tagId: string;
  status: 'registered' | 'unregistered' | 'deactivated' | 'error';
  message: string;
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

export type BreedClassificationType = 'purebred' | 'mixed_breed' | 'unknown';

export interface ParentBreedPrediction {
  breed: string;
  confidence?: number;
}

export interface AlternativeBreedCombination {
  label: string;
  parentBreeds?: string[];
  confidence?: number;
}

export interface DogReportDetails {
  nickname?: string;
  breed?: string;
  breedType?: BreedClassificationType;
  parentBreeds?: string[];
  approximateAge?: string;
  gender?: DogGender;
  size?: DogSize;
  color?: string;
  numberOfDogs?: number;
  visibleInjury?: boolean;
  vaccinationTagVisible?: boolean;
  earTagStatus?: 'found' | 'not_found' | 'unable_to_determine' | 'present_unreadable';
  earTagId?: string;
  earTagUnreadable?: boolean;
  earTagVerified?: boolean;
  earTagDogData?: any;
  identitySimilarityScore?: number;
  identityMatchStatus?: 'potential_match' | 'different_dogs' | 'unable_to_verify';
  identityDecision?: 'use_registered' | 'use_reported';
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

export interface BreedPredictionItem {
  breed: string;
  confidence: number;
}

export interface EarTagDetectionResult {
  status: 'found' | 'not_found' | 'unable_to_determine';
  id?: string;
  qrCode?: string;
  notes?: string;
}

export type DogGenderDetection = 'male' | 'female' | 'unknown';

export interface AIPredictionItem {
  label: string;
  confidence: number;
  notes?: string;
  is_uncertain?: boolean;
}

export interface AIImageQualityReport {
  is_acceptable: boolean;
  sharpness_score: number;
  brightness_score: number;
  lighting: string;
  warnings: string[];
}

export interface AIAnalysisResult {
  // Structured predictions per SafePaws AI specification
  breed: AIPredictionItem;
  age_group: AIPredictionItem;
  coat_colour: AIPredictionItem;
  visible_injury: AIPredictionItem;
  model_version: string;
  needs_review: boolean;
  uncertainty_warning?: string;
  image_quality?: AIImageQualityReport;

  // Compatibility & triage telemetry
  dogDetected: boolean;
  possibleInjury: boolean;
  injuryDescription?: string;
  riskLevel: 'low' | 'medium' | 'high';
  confidence: number;
  duplicateReportSuspected: boolean;
  analyzedAt: string;
  disclaimer: string;
  isMock: boolean;

  // Upgraded Module Fields: Top 3 breeds, Mixed-Breed classification, Ear Tag & Gender detection
  breed_type?: BreedClassificationType;
  parent_breeds?: ParentBreedPrediction[];
  parent_breeds_unknown?: boolean;
  alternative_combinations?: AlternativeBreedCombination[];
  breed_predictions?: BreedPredictionItem[];
  selected_breed?: string;
  ear_tag?: EarTagDetectionResult;
  gender?: DogGenderDetection;
  model_limitation?: string;
}

export interface ConfirmedDogAttributes {
  breed: string;
  breedType?: BreedClassificationType;
  parentBreeds?: string[];
  ageGroup: string;
  coatColour: string;
  markings?: string;
}

export interface AttributeCorrectionIndicators {
  breedCorrected: boolean;
  ageGroupCorrected: boolean;
  coatColourCorrected: boolean;
}

export interface DogAnalysisReport {
  reportId: string;
  userId: string;
  imageUri?: string;
  imageUrl?: string;
  originalPredictions: {
    breed: AIPredictionItem;
    age_group: AIPredictionItem;
    coat_colour: AIPredictionItem;
    visible_injury?: AIPredictionItem;
  };
  confirmedAttributes: ConfirmedDogAttributes;
  corrections: AttributeCorrectionIndicators;
  notes?: string;
  location?: {
    latitude?: number;
    longitude?: number;
    address?: string;
  };
  modelVersion: string;
  status: 'confirmed' | 'draft' | 'submitted';
  createdAt: string;
  updatedAt: string;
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
  originalAiPredictions?: any;
  confirmedAttributes?: ConfirmedDogAttributes;
  corrections?: AttributeCorrectionIndicators;
  locationSource?: 'capture_gps' | 'exif_metadata' | 'manual_map' | 'address_search';
  locationConfirmationStatus?: 'confirmed' | 'unconfirmed';
  sightingTimestamp?: string;
  modelVersion?: string;
  description: string;
  status: ReportStatus;
  assignedNgo?: string;
  assignedVeterinarian?: string;
  rescueNotes?: string;
  rescuePhotoUrl?: string;
  arrivalPhotoUrl?: string;
  arrivalNotes?: string;
  arrivedAt?: string;
  treatmentPhotoUrl?: string;
  treatmentNotes?: string;
  treatedAt?: string;
  rescuedByNgo?: string;
  rescuerName?: string;
  verificationProofSentToCitizen?: boolean;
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

export type AdoptionApplicationStatus =
  | 'pending'
  | 'under_review'
  | 'home_visit_scheduled'
  | 'approved'
  | 'rejected'
  | 'completed';

export interface AdoptionApplication {
  applicationId: string;
  dogId: string;
  dogName: string;
  dogPhotoUrl?: string;
  applicantId: string;
  applicantName: string;
  phone: string;
  isPhoneVerified?: boolean;
  phoneOtpVerifiedAt?: string;
  alternatePhone?: string;
  email: string;
  citizenGovtIdType?: 'aadhaar' | 'voter_id' | 'driving_license' | 'passport';
  citizenGovtIdNumber?: string;
  isCitizenVerified?: boolean;
  applicantAge?: number;
  occupation?: string;
  monthlyPetBudget?: string;
  address: string;
  city?: string;
  district?: string;
  pincode?: string;
  homeType: 'apartment' | 'independent_house' | 'farm_house' | 'other';
  homeOwnership?: 'owned' | 'rented';
  landlordPetPermission?: boolean;
  hasOtherPets: boolean;
  otherPetsDetails?: string;
  familyMembersCount?: number;
  allFamilyMembersAgree?: boolean;
  hasSecureFencingOrNetting?: boolean;
  hoursAlonePerDay?: string;
  experience: 'first_time' | 'some_experience' | 'experienced';
  previousPetExperienceDetails?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  preferredVisitDate?: string;
  preferredVisitTimeSlot?: string;
  reason: string;
  careCommitmentAgreed?: boolean;
  notes?: string;
  status: AdoptionApplicationStatus;
  reviewerNotes?: string;
  homeVisitDate?: string;
  reviewedByNgo?: string;
  handoverDate?: string;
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

export type AuditAction =
  | 'USER_REGISTERED'
  | 'NGO_APPROVED'
  | 'NGO_REJECTED'
  | 'VET_APPROVED'
  | 'VET_REJECTED'
  | 'GOV_APPROVED'
  | 'GOV_REJECTED'
  | 'ACCOUNT_SUSPENDED'
  | 'DOCUMENT_REQUESTED'
  | 'REPORT_STATUS_CHANGED'
  | 'DOG_RECORD_MODIFIED'
  | 'VACCINATION_UPDATED'
  | 'ADOPTION_APPROVED'
  | 'TAG_ASSIGNED'
  | 'TAG_REPLACED'
  | 'TAG_DEACTIVATED'
  | 'DOG_LOCATION_UPDATED';

export interface AuditLog {
  logId: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: AuditAction;
  targetId: string;
  targetType: 'user' | 'report' | 'dog' | 'vaccination' | 'adoption';
  details: string;
  timestamp: string;
}

export interface VerificationDocumentItem {
  id?: string;
  title: string;
  url: string;
  fileName?: string;
  fileType?: 'image' | 'pdf' | 'document';
  fileUri?: string;
  uploadedAt?: string;
}

export interface VerificationRequest {
  requestId: string;
  userId: string;
  name: string;
  organizationName?: string;
  role: UserRole;
  registrationNumber?: string;
  email: string;
  phone: string;
  alternatePhone?: string;
  district?: string;
  state?: string;
  city?: string;
  address?: string;
  pincode?: string;

  // NGO details
  ngoType?: string;
  yearOfEstablishment?: string;
  officialWebsite?: string;
  organizationDescription?: string;
  contactPersonName?: string;
  contactPersonDesignation?: string;
  operatingAreas?: string;
  rescueAvailability?: string;
  volunteerCount?: number;
  hasShelter?: boolean;
  shelterCapacity?: number;
  emergencyContact?: string;
  rescueCoveredAreas?: string;

  // Veterinary details
  doctorName?: string;
  veterinaryQualification?: string;
  stateVeterinaryCouncil?: string;
  specialization?: string;
  yearsOfExperience?: number;
  clinicName?: string;
  clinicType?: string;
  clinicAddress?: string;
  clinicPhone?: string;
  emergencyAvailability?: string;
  servicesOffered?: string[];
  workingHours?: string;

  documents: VerificationDocumentItem[];
  status: VerificationStatus;
  rejectionReason?: string;
  submittedAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}



export interface DogIdentityComparisonResult {
  similarityScore: number; // 0 to 100
  isPotentialMatch: boolean; // similarityScore >= threshold (70)
  decision: 'potential_match' | 'different_dogs' | 'unable_to_verify';
  threshold: number; // default 70
  neuralCosineSimilarity?: number;
  colorHistogramSimilarity?: number;
  breedCompatibilityScore?: number;
  summary: string;
  registeredDog?: Dog | null;
  reportedBreed?: string;
  registeredBreed?: string;
  breedMatched?: boolean;
}
