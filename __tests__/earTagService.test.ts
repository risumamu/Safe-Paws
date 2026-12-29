jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

jest.mock('@react-native-async-storage/async-storage', () => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn(async (key: string) => store[key] || null),
    setItem: jest.fn(async (key: string, val: string) => {
      store[key] = val;
    }),
    removeItem: jest.fn(async (key: string) => {
      delete store[key];
    }),
    clear: jest.fn(async () => {
      store = {};
    }),
  };
});

import {
  parseEarTagQRCode,
  lookupDogByTag,
  assignEarTag,
  updateDogLocationFromScan,
  generateEarTagQRDataUrl,
} from '../src/services/tags/tagService';
import { UserProfile } from '../src/types';
import * as dogService from '../src/services/dogs/dogService';
import * as auditService from '../src/services/audit/auditService';

describe('SafePaws AI — Ear Tag Scanner & Identification Service', () => {
  const mockCitizenUser: UserProfile = {
    uid: 'user_cit_01',
    email: 'citizen@example.com',
    name: 'Citizen Jane',
    role: 'citizen',
    verificationStatus: 'approved',
    isVerified: true,
    isApproved: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const mockVetUser: UserProfile = {
    uid: 'user_vet_01',
    email: 'vet@safepaws.org',
    name: 'Dr. Sarah Vet',
    role: 'veterinary',
    verificationStatus: 'approved',
    isVerified: true,
    isApproved: true,
    doctorName: 'Dr. Sarah Vet',
    licenseNumber: 'VET-IN-2024-88',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const mockAdminUser: UserProfile = {
    uid: 'user_admin_01',
    email: 'admin@safepaws.org',
    name: 'Admin Dave',
    role: 'admin',
    verificationStatus: 'approved',
    isVerified: true,
    isApproved: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  describe('Scenario 1 & 4: Valid Registered QR Code and Manual ID Lookup', () => {
    test('Successfully parses raw direct tag ID (e.g. SP1025)', () => {
      const parsed = parseEarTagQRCode('SP1025');
      expect(parsed.isValid).toBe(true);
      expect(parsed.cleanId).toBe('SP1025');
      expect(parsed.isUrl).toBe(false);
    });

    test('Successfully parses canonical SafePaws URLs with /tag/:id', () => {
      const parsed = parseEarTagQRCode('https://safepaws.app/tag/SP1025');
      expect(parsed.isValid).toBe(true);
      expect(parsed.cleanId).toBe('SP1025');
      expect(parsed.isUrl).toBe(true);
    });

    test('Successfully parses custom deep link safepaws://dog/SP1025', () => {
      const parsed = parseEarTagQRCode('safepaws://dog/SP1025');
      expect(parsed.isValid).toBe(true);
      expect(parsed.cleanId).toBe('SP1025');
      expect(parsed.isUrl).toBe(true);
    });

    test('Successfully parses query string URL https://safepaws.app?tagId=SP1025', () => {
      const parsed = parseEarTagQRCode('https://safepaws.app?tagId=SP1025');
      expect(parsed.isValid).toBe(true);
      expect(parsed.cleanId).toBe('SP1025');
    });

    test('Finds registered dog record for SP1025 (Bruno)', async () => {
      const result = await lookupDogByTag('SP1025');
      expect(result.found).toBe(true);
      expect(result.status).toBe('registered');
      expect(result.dog).not.toBeNull();
      expect(result.dog?.name).toBe('Bruno');
      expect(result.dog?.tagId).toBe('SP1025');
      expect(result.dog?.dogId).toBe('SP-DOG-0001');
    });

    test('Finds registered dog record by primary Dog ID (SP-DOG-0001)', async () => {
      const result = await lookupDogByTag('SP-DOG-0001');
      expect(result.found).toBe(true);
      expect(result.status).toBe('registered');
      expect(result.dog?.name).toBe('Bruno');
    });

    test('Finds registered demo dog record for SP-1047 (Charlie)', async () => {
      const result = await lookupDogByTag('SP-1047');
      expect(result.found).toBe(true);
      expect(result.status).toBe('registered');
      expect(result.dog).not.toBeNull();
      expect(result.dog?.name).toBe('Charlie');
      expect(result.dog?.tagId).toBe('SP-1047');
      expect(result.dog?.dogId).toBe('SP-DOG-1047');
    });

    test('Finds registered demo dog record by unhyphenated clean ID (SP1047)', async () => {
      const result = await lookupDogByTag('SP1047');
      expect(result.found).toBe(true);
      expect(result.status).toBe('registered');
      expect(result.dog?.tagId).toBe('SP-1047');
    });
  });

  describe('Scenario 2 & 5: Unknown QR Code and Unknown Manual Dog ID', () => {
    test('Returns unregistered status for non-existent tag ID (SP9999)', async () => {
      const result = await lookupDogByTag('SP9999');
      expect(result.found).toBe(false);
      expect(result.status).toBe('unregistered');
      expect(result.dog).toBeNull();
      expect(result.message).toContain('This tag is not registered in SafePaws');
    });

    test('Returns unregistered status for non-existent manual Dog ID (SP-DOG-9999)', async () => {
      const result = await lookupDogByTag('SP-DOG-9999');
      expect(result.found).toBe(false);
      expect(result.status).toBe('unregistered');
      expect(result.dog).toBeNull();
    });
  });

  describe('Scenario 3: Malformed, Phishing, and Injection Prevention', () => {
    test('Rejects external untrusted phishing domain in QR code', () => {
      const result = parseEarTagQRCode('https://malicious-phishing-site.com/tag/SP1025');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Untrusted QR domain');
      expect(result.cleanId).toBe('');
    });

    test('Rejects malicious script tags in raw text', () => {
      const result = parseEarTagQRCode('<script>alert("xss")</script>');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Unsafe characters');
    });

    test('Rejects empty or whitespace-only QR code', () => {
      const result = parseEarTagQRCode('   ');
      expect(result.isValid).toBe(false);
      expect(result.error).toContain('Empty or missing');
    });
  });

  describe('Scenario 6: Damaged or Unreadable QR Code Handling', () => {
    test('lookupDogByTag reports format error on invalid characters', async () => {
      const result = await lookupDogByTag('!!!INVALID###TAG@@@');
      expect(result.found).toBe(false);
      expect(result.status).toBe('error');
    });
  });

  describe('Scenario 7: Duplicate Tag Assignment Prevention', () => {
    test('Blocks assigning a tag that is already actively assigned to another dog', async () => {
      // Rocky (SP-DOG-0002) tries to take Bruno's tag (SP1025)
      await expect(
        assignEarTag('SP-DOG-0002', 'SP1025', mockVetUser, 'Tag update')
      ).rejects.toThrow(/Duplicate tag assignment rejected/);
    });
  });

  describe('Scenario 9: Database Unavailable / Network Error Recovery', () => {
    test('Returns structured error status when database throws an exception', async () => {
      const spy = jest.spyOn(dogService, 'getAllDogs').mockRejectedValueOnce(new Error('Connection timeout'));
      const result = await lookupDogByTag('SP1025');
      expect(result.found).toBe(false);
      expect(result.status).toBe('error');
      expect(result.message).toContain('Please tap Retry');
      spy.mockRestore();
    });
  });

  describe('Scenario 10: Role-Based Access Control (RBAC)', () => {
    test('Blocks ordinary citizen from assigning or replacing tags', async () => {
      await expect(
        assignEarTag('SP-DOG-0001', 'SP7777', mockCitizenUser, 'Citizen attempt')
      ).rejects.toThrow(/Unauthorized/);
    });

    test('Allows authorized Veterinary personnel to assign ear tag', async () => {
      const result = await assignEarTag(
        'SP-DOG-0005', // Daisy
        'SP8888',
        mockVetUser,
        'Post-vaccination ear tagging'
      );
      expect(result.success).toBe(true);
      expect(result.dog.tagId).toBe('SP8888');
      expect(result.dog.tagStatus).toBe('active');
    });
  });

  describe('Scenario 11: Tag Replacement Workflow and Audit Logging', () => {
    test('Preserves tag history and logs audit action when tag is replaced', async () => {
      const auditSpy = jest.spyOn(auditService, 'logAuditAction');

      const result = await assignEarTag(
        'SP-DOG-0003', // Max
        'SP2026',
        mockAdminUser,
        'Damaged ear tag replacement'
      );

      expect(result.success).toBe(true);
      expect(result.dog.tagId).toBe('SP2026');
      expect(result.dog.tagHistory).toBeDefined();
      expect(result.dog.tagHistory?.length).toBeGreaterThan(0);
      expect(result.dog.tagHistory?.[0].action).toBe('replaced');

      expect(auditSpy).toHaveBeenCalledWith(
        mockAdminUser.uid,
        mockAdminUser.name,
        mockAdminUser.role,
        'TAG_REPLACED',
        'SP-DOG-0003',
        'dog',
        expect.stringContaining('SP2026')
      );

      auditSpy.mockRestore();
    });

    test('Logs DOG_LOCATION_UPDATED when location is updated via scanner', async () => {
      const auditSpy = jest.spyOn(auditService, 'logAuditAction');

      await updateDogLocationFromScan(
        'SP-DOG-0001',
        12.9716,
        77.5946,
        'Cubbon Park Entrance, Bengaluru',
        mockVetUser
      );

      expect(auditSpy).toHaveBeenCalledWith(
        mockVetUser.uid,
        mockVetUser.name,
        mockVetUser.role,
        'DOG_LOCATION_UPDATED',
        'SP-DOG-0001',
        'dog',
        expect.stringContaining('Cubbon Park Entrance')
      );

      auditSpy.mockRestore();
    });
  });

  describe('Scenario 12: High-Contrast QR Code Generation', () => {
    test('Generates a valid Base64 data URL for printable ear tag', async () => {
      const dataUrl = await generateEarTagQRDataUrl('SP1025');
      expect(typeof dataUrl).toBe('string');
      expect(dataUrl.startsWith('data:image/png;base64,')).toBe(true);
      expect(dataUrl.length).toBeGreaterThan(100);
    });
  });
});
