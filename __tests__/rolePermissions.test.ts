import { UserRole } from '../src/types';

/**
 * Access Control Matrix for SafePaws AI:
 * - Admin: Full administrative privileges
 * - Government / Municipal: Public safety, incident reviews, analytics
 * - Veterinary: Medical records, vaccination certificates, sterilization logs
 * - Rescuer / NGO: Incident assignment, field status updates, dog profile tracking
 * - Citizen: Report creation, public sighting reviews, personal notifications
 */

export function canCreateMedicalRecord(role: UserRole): boolean {
  return role === 'veterinary' || role === 'admin';
}

export function canAssignRescueTeam(role: UserRole): boolean {
  return role === 'ngo' || role === 'government' || role === 'admin';
}

export function canManageUserRoles(role: UserRole): boolean {
  return role === 'admin';
}

export function canUpdateIncidentStatus(role: UserRole): boolean {
  return role === 'ngo' || role === 'veterinary' || role === 'government' || role === 'admin';
}

describe('SafePaws AI — Role-Based Access Control (RBAC) Permissibility', () => {
  test('Medical record updates restricted to Veterinary & Admin', () => {
    expect(canCreateMedicalRecord('veterinary')).toBe(true);
    expect(canCreateMedicalRecord('admin')).toBe(true);
    expect(canCreateMedicalRecord('citizen')).toBe(false);
    expect(canCreateMedicalRecord('ngo')).toBe(false);
    expect(canCreateMedicalRecord('government')).toBe(false);
  });

  test('User role management strictly restricted to Administrator', () => {
    expect(canManageUserRoles('admin')).toBe(true);
    expect(canManageUserRoles('citizen')).toBe(false);
    expect(canManageUserRoles('government')).toBe(false);
    expect(canManageUserRoles('ngo')).toBe(false);
    expect(canManageUserRoles('veterinary')).toBe(false);
  });

  test('Rescue dispatch authorization allowed for NGO, Government, and Admin', () => {
    expect(canAssignRescueTeam('ngo')).toBe(true);
    expect(canAssignRescueTeam('government')).toBe(true);
    expect(canAssignRescueTeam('admin')).toBe(true);
    expect(canAssignRescueTeam('citizen')).toBe(false);
  });

  test('Incident status transitions permitted for verified field actors', () => {
    expect(canUpdateIncidentStatus('ngo')).toBe(true);
    expect(canUpdateIncidentStatus('veterinary')).toBe(true);
    expect(canUpdateIncidentStatus('admin')).toBe(true);
    expect(canUpdateIncidentStatus('citizen')).toBe(false);
  });
});
