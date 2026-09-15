import { ReportPriority, ReportStatus, ReportType, VaccinationStatus, HealthStatus, AdoptionStatus } from '../types';

export function formatDate(dateString?: string): string {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return dateString;
  }
}

export function formatDateTime(dateString?: string): string {
  if (!dateString) return 'N/A';
  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dateString;
  }
}

export function generateReportId(counter = 1): string {
  const year = new Date().getFullYear();
  const padded = String(counter).padStart(4, '0');
  return `SP-${year}-${padded}`;
}

export function generateDogId(counter = 1): string {
  const padded = String(counter).padStart(4, '0');
  return `SP-DOG-${padded}`;
}

export function getReportTypeLabel(type: ReportType): string {
  switch (type) {
    case 'stray_sighting':
      return 'Stray Dog Sighting';
    case 'injured_dog':
      return 'Injured Dog';
    case 'sick_dog':
      return 'Sick Dog';
    case 'aggressive_dog':
      return 'Aggressive Dog';
    case 'dog_bite':
      return 'Dog Bite Incident';
    case 'accident':
      return 'Accident / Severe Injury';
    case 'rescue_required':
      return 'Rescue Required';
    case 'other':
    default:
      return 'Other Incident';
  }
}

export function getStatusLabel(status: ReportStatus): string {
  switch (status) {
    case 'submitted':
      return 'Submitted';
    case 'under_review':
      return 'Under Review';
    case 'ngo_assigned':
      return 'NGO Assigned';
    case 'rescue_in_progress':
      return 'Rescue in Progress';
    case 'medical_treatment':
      return 'Medical Treatment';
    case 'resolved':
      return 'Resolved';
    case 'rejected':
      return 'Rejected';
    default:
      return status;
  }
}

export function getPriorityLabel(priority: ReportPriority): string {
  switch (priority) {
    case 'low':
      return 'Low Priority';
    case 'medium':
      return 'Medium Priority';
    case 'high':
      return 'High Priority';
    case 'emergency':
      return 'Emergency';
    default:
      return priority;
  }
}

export function getVaccineStatusLabel(status: VaccinationStatus): string {
  switch (status) {
    case 'vaccinated':
      return 'Fully Vaccinated';
    case 'partially_vaccinated':
      return 'Partially Vaccinated';
    case 'not_vaccinated':
      return 'Not Vaccinated';
    case 'due_soon':
      return 'Due Soon';
    case 'expired':
      return 'Vaccine Expired';
    default:
      return status;
  }
}

export function getAdoptionStatusLabel(status: AdoptionStatus): string {
  switch (status) {
    case 'available':
      return 'Available for Adoption';
    case 'in_process':
      return 'Adoption in Progress';
    case 'adopted':
      return 'Adopted';
    case 'not_available':
      return 'Not Available';
    default:
      return status;
  }
}

export function getHealthStatusLabel(status: HealthStatus): string {
  switch (status) {
    case 'healthy':
      return 'Healthy';
    case 'injured':
      return 'Injured';
    case 'sick':
      return 'Sick';
    case 'critical':
      return 'Critical';
    case 'under_treatment':
      return 'Under Treatment';
    default:
      return status;
  }
}
