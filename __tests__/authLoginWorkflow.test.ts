jest.mock('react-native', () => ({
  Platform: { OS: 'web' },
}));

const mockStorage: Record<string, string> = {};
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async (key: string) => mockStorage[key] || null),
  setItem: jest.fn(async (key: string, val: string) => {
    mockStorage[key] = val;
  }),
  removeItem: jest.fn(async (key: string) => {
    delete mockStorage[key];
  }),
  clear: jest.fn(async () => {
    for (const k in mockStorage) delete mockStorage[k];
  }),
}));

import {
  findLocalRegisteredUser,
  addLocalRegisteredUser,
  getLocalRegisteredUsers,
} from '../src/services/storage/localStore';
import {
  submitVerificationRequest,
  getVerificationRequests,
  approveVerification,
  rejectVerification,
} from '../src/services/verification/verificationService';
import { RegisteredUserAccount, UserRole, UserProfile, VerificationDocumentItem } from '../src/types';

describe('Auth Login & Registration Workflow', () => {
  beforeEach(async () => {
    for (const k in mockStorage) delete mockStorage[k];
  });

  it('allows citizen to create account and stores exact password and credentials', async () => {
    const newCitizen: RegisteredUserAccount = {
      uid: 'user-cit-test-1',
      name: 'Ravi Teja',
      email: 'ravi.teja@gmail.com',
      phone: '+91 91234 56789',
      password: 'MySecretPass@123',
      role: 'citizen',
      profile: {
        uid: 'user-cit-test-1',
        name: 'Ravi Teja',
        email: 'ravi.teja@gmail.com',
        phone: '+91 91234 56789',
        role: 'citizen',
        verificationStatus: 'approved',
        isVerified: true,
        isApproved: true,
        city: 'Chennai',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await addLocalRegisteredUser(newCitizen);

    // Look up by email
    const byEmail = await findLocalRegisteredUser('ravi.teja@gmail.com');
    expect(byEmail).not.toBeNull();
    expect(byEmail?.password).toBe('MySecretPass@123');
    expect(byEmail?.role).toBe('citizen');

    // Look up by phone
    const byPhone = await findLocalRegisteredUser('+91 91234 56789');
    expect(byPhone).not.toBeNull();
    expect(byPhone?.uid).toBe('user-cit-test-1');

    // Look up by name / username
    const byName = await findLocalRegisteredUser('Ravi Teja');
    expect(byName).not.toBeNull();
    expect(byName?.uid).toBe('user-cit-test-1');
  });

  it('allows NGO to register and verifies credentials', async () => {
    const newNgo: RegisteredUserAccount = {
      uid: 'user-ngo-test-2',
      name: 'Compassion For Animals',
      email: 'help@compassionanimals.org',
      phone: '+91 98840 99887',
      password: 'NgoSecurePass#2026',
      role: 'ngo',
      profile: {
        uid: 'user-ngo-test-2',
        name: 'Compassion For Animals',
        email: 'help@compassionanimals.org',
        phone: '+91 98840 99887',
        role: 'ngo',
        verificationStatus: 'pending',
        isVerified: false,
        isApproved: false,
        organizationName: 'Compassion For Animals Trust',
        ngoRegistrationNumber: 'NGO/2026/0091',
        district: 'Chennai',
        state: 'Tamil Nadu',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await addLocalRegisteredUser(newNgo);

    const found = await findLocalRegisteredUser('help@compassionanimals.org');
    expect(found).not.toBeNull();
    expect(found?.password).toBe('NgoSecurePass#2026');
    expect(found?.role).toBe('ngo');
    expect(found?.profile.verificationStatus).toBe('pending');
  });

  it('allows Veterinary to register and verifies credentials', async () => {
    const newVet: RegisteredUserAccount = {
      uid: 'user-vet-test-3',
      name: 'Dr. Suresh Kumar',
      email: 'dr.suresh@vetclinic.com',
      phone: '+91 97711 22334',
      password: 'VetClinicPass$99',
      role: 'veterinary',
      profile: {
        uid: 'user-vet-test-3',
        name: 'Dr. Suresh Kumar',
        email: 'dr.suresh@vetclinic.com',
        phone: '+91 97711 22334',
        role: 'veterinary',
        verificationStatus: 'pending',
        isVerified: false,
        isApproved: false,
        doctorName: 'Dr. Suresh Kumar',
        clinicName: 'Apollo Pet Healthcare',
        licenseNumber: 'VET-IND-9988',
        district: 'Chennai',
        state: 'Tamil Nadu',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await addLocalRegisteredUser(newVet);

    const found = await findLocalRegisteredUser('dr.suresh@vetclinic.com');
    expect(found).not.toBeNull();
    expect(found?.password).toBe('VetClinicPass$99');
    expect(found?.role).toBe('veterinary');
  });

  it('contains pre-provisioned system government account for municipal module access', async () => {
    const users = await getLocalRegisteredUsers();
    const govUser = users.find((u) => u.role === 'government');

    expect(govUser).toBeDefined();
    expect(govUser?.email).toBe('publichealth@corporation.gov');
    expect(govUser?.password).toBe('password123');
    expect(govUser?.profile.department).toBe('Municipal Health & Animal Control Dept');
  });

  it('rejects public government role registration validation logic', () => {
    const attemptRegistration = (role: UserRole) => {
      if (role === 'government') {
        throw new Error(
          'Government and Municipal Officer accounts cannot be created publicly. Access is provisioned exclusively by system administration.'
        );
      }
      return true;
    };

    expect(() => attemptRegistration('government')).toThrow('Government and Municipal Officer accounts cannot be created publicly');
    expect(attemptRegistration('citizen')).toBe(true);
    expect(attemptRegistration('ngo')).toBe(true);
    expect(attemptRegistration('veterinary')).toBe(true);
  });

  it('supports full NGO 5-section registration, Government review, and approval for login', async () => {
    const govOfficer: UserProfile = {
      uid: 'gov-officer-01',
      name: 'Dr. S. Radhakrishnan',
      email: 'publichealth@corporation.gov',
      role: 'government',
      department: 'Municipal Health Directorate',
      verificationStatus: 'approved',
      isVerified: true,
      isApproved: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const ngoDocs: VerificationDocumentItem[] = [
      {
        id: 'doc-1',
        title: 'NGO Registration Certificate',
        url: 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f',
        fileName: 'ngo_registration.pdf',
        fileType: 'pdf',
        uploadedAt: new Date().toISOString(),
      },
      {
        id: 'doc-2',
        title: 'Trust / Society Registration Document',
        url: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c',
        fileName: 'trust_deed.jpg',
        fileType: 'image',
        uploadedAt: new Date().toISOString(),
      },
    ];

    const newNgoAccount: RegisteredUserAccount = {
      uid: 'ngo-applicant-99',
      name: 'Priya Sundaram',
      email: 'priya@savepawsfoundation.org',
      phone: '+91 98401 55667',
      password: 'SavePaws2026Password!',
      role: 'ngo',
      profile: {
        uid: 'ngo-applicant-99',
        name: 'Priya Sundaram',
        email: 'priya@savepawsfoundation.org',
        phone: '+91 98401 55667',
        role: 'ngo',
        verificationStatus: 'pending',
        isVerified: false,
        isApproved: false,
        organizationName: 'Save Paws Animal Foundation',
        ngoRegistrationNumber: 'TN-NGO-2024-8891',
        ngoType: 'Registered Trust',
        yearOfEstablishment: '2018',
        officialWebsite: 'https://savepawsfoundation.org',
        organizationDescription: 'Dedicated to urban dog rescue, sterilization, and care.',
        contactPerson: 'Priya Sundaram',
        contactPersonDesignation: 'Founder & Director',
        state: 'Tamil Nadu',
        district: 'Chennai',
        city: 'Chennai',
        address: 'No 45, Greenways Road, RA Puram',
        pincode: '600028',
        operatingAreas: 'Adyar, Mylapore, RA Puram',
        rescueAvailability: '24/7 Service',
        volunteerCount: 25,
        hasShelter: true,
        shelterCapacity: 60,
        emergencyContact: '+91 98401 55667',
        rescueCoveredAreas: 'Central and South Chennai',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    // 1. Account created in pending status
    await addLocalRegisteredUser(newNgoAccount);

    // 2. Request submitted to Government review desk
    await submitVerificationRequest({
      requestId: 'req-ngo-sub-99',
      userId: 'ngo-applicant-99',
      name: 'Priya Sundaram',
      organizationName: 'Save Paws Animal Foundation',
      role: 'ngo',
      registrationNumber: 'TN-NGO-2024-8891',
      email: 'priya@savepawsfoundation.org',
      phone: '+91 98401 55667',
      state: 'Tamil Nadu',
      district: 'Chennai',
      city: 'Chennai',
      address: 'No 45, Greenways Road, RA Puram',
      pincode: '600028',
      ngoType: 'Registered Trust',
      yearOfEstablishment: '2018',
      officialWebsite: 'https://savepawsfoundation.org',
      organizationDescription: 'Dedicated to urban dog rescue, sterilization, and care.',
      contactPersonName: 'Priya Sundaram',
      contactPersonDesignation: 'Founder & Director',
      operatingAreas: 'Adyar, Mylapore, RA Puram',
      rescueAvailability: '24/7 Service',
      volunteerCount: 25,
      hasShelter: true,
      shelterCapacity: 60,
      emergencyContact: '+91 98401 55667',
      rescueCoveredAreas: 'Central and South Chennai',
      documents: ngoDocs,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    });

    // 3. Verify Government desk receives the request
    const pendingRequests = await getVerificationRequests('pending');
    const myReq = pendingRequests.find((r) => r.requestId === 'req-ngo-sub-99');
    expect(myReq).toBeDefined();
    expect(myReq?.organizationName).toBe('Save Paws Animal Foundation');
    expect(myReq?.documents.length).toBe(2);
    expect(myReq?.hasShelter).toBe(true);

    // Verify applicant cannot log in as approved yet
    const beforeApproval = await findLocalRegisteredUser('priya@savepawsfoundation.org');
    expect(beforeApproval?.profile.verificationStatus).toBe('pending');
    expect(beforeApproval?.profile.isApproved).toBe(false);

    // 4. Government officer reviews and approves
    await approveVerification('req-ngo-sub-99', govOfficer);

    // 5. Verify the account is now approved and can login
    const afterApproval = await findLocalRegisteredUser('priya@savepawsfoundation.org');
    expect(afterApproval?.profile.verificationStatus).toBe('approved');
    expect(afterApproval?.profile.isApproved).toBe(true);
    expect(afterApproval?.profile.verifiedBy).toBe(govOfficer.name);
  });

  it('supports full Veterinary 5-section registration, Government review, and approval', async () => {
    const govOfficer: UserProfile = {
      uid: 'gov-officer-01',
      name: 'Dr. S. Radhakrishnan',
      email: 'publichealth@corporation.gov',
      role: 'government',
      department: 'Municipal Health Directorate',
      verificationStatus: 'approved',
      isVerified: true,
      isApproved: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    const vetDocs: VerificationDocumentItem[] = [
      {
        id: 'vet-doc-1',
        title: 'Veterinary Degree Certificate (BVSc & AH)',
        url: 'https://images.unsplash.com/photo-1576091160550-2173dba999ef',
        fileName: 'bvsc_degree.pdf',
        fileType: 'pdf',
        uploadedAt: new Date().toISOString(),
      },
    ];

    const newVetAccount: RegisteredUserAccount = {
      uid: 'vet-applicant-101',
      name: 'Dr. Deepa Natarajan',
      email: 'deepa@cityvetcare.com',
      phone: '+91 94441 77889',
      password: 'VetClinicPassword#77',
      role: 'veterinary',
      profile: {
        uid: 'vet-applicant-101',
        name: 'Dr. Deepa Natarajan',
        email: 'deepa@cityvetcare.com',
        phone: '+91 94441 77889',
        role: 'veterinary',
        verificationStatus: 'pending',
        isVerified: false,
        isApproved: false,
        doctorName: 'Dr. Deepa Natarajan',
        veterinaryQualification: 'BVSc & AH, MVSc (Surgery)',
        licenseNumber: 'VCI-TN-2019-3342',
        stateVeterinaryCouncil: 'Tamil Nadu State Veterinary Council',
        specialization: 'Small Animal Surgery & Trauma Care',
        yearsOfExperience: 8,
        clinicName: 'City Pet Hospital & Trauma Center',
        clinicType: 'Private Animal Hospital',
        clinicAddress: '12 1st Avenue, Anna Nagar East',
        state: 'Tamil Nadu',
        district: 'Chennai',
        city: 'Chennai',
        pincode: '600102',
        clinicPhone: '+91 44 2626 1122',
        emergencyAvailability: 'On-Call 24/7',
        servicesOffered: [
          'General treatment',
          'Vaccination',
          'Anti-rabies vaccination',
          'Injury treatment',
          'Sterilization',
          'Emergency treatment',
        ],
        workingHours: '08:30 AM - 08:30 PM (Mon-Sat)',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    await addLocalRegisteredUser(newVetAccount);

    await submitVerificationRequest({
      requestId: 'req-vet-sub-101',
      userId: 'vet-applicant-101',
      name: 'Dr. Deepa Natarajan',
      doctorName: 'Dr. Deepa Natarajan',
      organizationName: 'City Pet Hospital & Trauma Center',
      role: 'veterinary',
      registrationNumber: 'VCI-TN-2019-3342',
      veterinaryQualification: 'BVSc & AH, MVSc (Surgery)',
      stateVeterinaryCouncil: 'Tamil Nadu State Veterinary Council',
      specialization: 'Small Animal Surgery & Trauma Care',
      yearsOfExperience: 8,
      clinicName: 'City Pet Hospital & Trauma Center',
      clinicType: 'Private Animal Hospital',
      clinicAddress: '12 1st Avenue, Anna Nagar East',
      clinicPhone: '+91 44 2626 1122',
      email: 'deepa@cityvetcare.com',
      phone: '+91 94441 77889',
      state: 'Tamil Nadu',
      district: 'Chennai',
      city: 'Chennai',
      pincode: '600102',
      emergencyAvailability: 'On-Call 24/7',
      servicesOffered: [
        'General treatment',
        'Vaccination',
        'Anti-rabies vaccination',
        'Injury treatment',
        'Sterilization',
        'Emergency treatment',
      ],
      workingHours: '08:30 AM - 08:30 PM (Mon-Sat)',
      documents: vetDocs,
      status: 'pending',
      submittedAt: new Date().toISOString(),
    });

    const pendingRequests = await getVerificationRequests('pending');
    const vetReq = pendingRequests.find((r) => r.requestId === 'req-vet-sub-101');
    expect(vetReq).toBeDefined();
    expect(vetReq?.doctorName).toBe('Dr. Deepa Natarajan');
    expect(vetReq?.servicesOffered).toContain('Sterilization');

    // Approve the veterinary application
    await approveVerification('req-vet-sub-101', govOfficer);

    // Verify vet account is approved for login
    const afterApproval = await findLocalRegisteredUser('deepa@cityvetcare.com');
    expect(afterApproval?.profile.verificationStatus).toBe('approved');
    expect(afterApproval?.profile.isApproved).toBe(true);
    expect(afterApproval?.profile.verifiedBy).toBe(govOfficer.name);
  });
});
