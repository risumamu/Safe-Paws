import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  INITIAL_DOGS,
  INITIAL_REPORTS,
  INITIAL_VACCINATIONS,
  INITIAL_MEDICAL_RECORDS,
  INITIAL_NOTIFICATIONS,
  INITIAL_ADOPTIONS,
  INITIAL_REGISTERED_USERS,
} from '../../data/seedData';
import {
  Dog,
  Report,
  VaccineRecord,
  MedicalRecord,
  AdoptionApplication,
  AppNotification,
  RegisteredUserAccount,
} from '../../types';

const KEYS = {
  DOGS: 'safepaws_dogs',
  REPORTS: 'safepaws_reports',
  VACCINES: 'safepaws_vaccines',
  MEDICAL: 'safepaws_medical',
  ADOPTIONS: 'safepaws_adoptions',
  NOTIFICATIONS: 'safepaws_notifications',
  USERS: 'safepaws_registered_users',
  SEED_VERSION: 'safepaws_seed_version_v5_sp1047',
};

/**
 * Resets and initializes all local storage stores with clean, proper demo data.
 */
export async function resetToProperDemoData(): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.DOGS, JSON.stringify(INITIAL_DOGS));
    await AsyncStorage.setItem(KEYS.REPORTS, JSON.stringify(INITIAL_REPORTS));
    await AsyncStorage.setItem(KEYS.VACCINES, JSON.stringify(INITIAL_VACCINATIONS));
    await AsyncStorage.setItem(KEYS.MEDICAL, JSON.stringify(INITIAL_MEDICAL_RECORDS));
    await AsyncStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    await AsyncStorage.setItem(KEYS.ADOPTIONS, JSON.stringify(INITIAL_ADOPTIONS));
    await AsyncStorage.setItem(KEYS.USERS, JSON.stringify(INITIAL_REGISTERED_USERS));
    await AsyncStorage.setItem(KEYS.SEED_VERSION, 'v4_proper');
  } catch (error) {
    console.error('Error resetting to proper demo data:', error);
  }
}

// Seed initial demo data into AsyncStorage if empty or outdated
export async function initializeLocalData(): Promise<void> {
  try {
    const currentVersion = await AsyncStorage.getItem(KEYS.SEED_VERSION);
    if (currentVersion !== 'v4_proper') {
      await resetToProperDemoData();
      return;
    }

    const existingDogs = await AsyncStorage.getItem(KEYS.DOGS);
    if (!existingDogs) {
      await AsyncStorage.setItem(KEYS.DOGS, JSON.stringify(INITIAL_DOGS));
    }

    const existingReports = await AsyncStorage.getItem(KEYS.REPORTS);
    if (!existingReports) {
      await AsyncStorage.setItem(KEYS.REPORTS, JSON.stringify(INITIAL_REPORTS));
    }

    const existingVaccines = await AsyncStorage.getItem(KEYS.VACCINES);
    if (!existingVaccines) {
      await AsyncStorage.setItem(KEYS.VACCINES, JSON.stringify(INITIAL_VACCINATIONS));
    }

    const existingMedical = await AsyncStorage.getItem(KEYS.MEDICAL);
    if (!existingMedical) {
      await AsyncStorage.setItem(KEYS.MEDICAL, JSON.stringify(INITIAL_MEDICAL_RECORDS));
    }

    const existingNotifs = await AsyncStorage.getItem(KEYS.NOTIFICATIONS);
    if (!existingNotifs) {
      await AsyncStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    }

    const existingAdoptions = await AsyncStorage.getItem(KEYS.ADOPTIONS);
    if (!existingAdoptions) {
      await AsyncStorage.setItem(KEYS.ADOPTIONS, JSON.stringify(INITIAL_ADOPTIONS));
    }

    const existingUsers = await AsyncStorage.getItem(KEYS.USERS);
    if (!existingUsers) {
      await AsyncStorage.setItem(KEYS.USERS, JSON.stringify(INITIAL_REGISTERED_USERS));
    }
  } catch (error) {
    console.error('Error initializing local data:', error);
  }
}

export async function getLocalDogs(): Promise<Dog[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.DOGS);
    return data ? JSON.parse(data) : INITIAL_DOGS;
  } catch {
    return INITIAL_DOGS;
  }
}

export async function saveLocalDogs(dogs: Dog[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.DOGS, JSON.stringify(dogs));
}

export async function getLocalReports(): Promise<Report[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.REPORTS);
    return data ? JSON.parse(data) : INITIAL_REPORTS;
  } catch {
    return INITIAL_REPORTS;
  }
}

export async function saveLocalReports(reports: Report[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.REPORTS, JSON.stringify(reports));
}

export async function getLocalVaccines(): Promise<VaccineRecord[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.VACCINES);
    return data ? JSON.parse(data) : INITIAL_VACCINATIONS;
  } catch {
    return INITIAL_VACCINATIONS;
  }
}

export async function saveLocalVaccines(vaccines: VaccineRecord[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.VACCINES, JSON.stringify(vaccines));
}

export async function getLocalMedical(): Promise<MedicalRecord[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.MEDICAL);
    return data ? JSON.parse(data) : INITIAL_MEDICAL_RECORDS;
  } catch {
    return INITIAL_MEDICAL_RECORDS;
  }
}

export async function saveLocalMedical(records: MedicalRecord[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.MEDICAL, JSON.stringify(records));
}

export async function getLocalAdoptions(): Promise<AdoptionApplication[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.ADOPTIONS);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    return INITIAL_ADOPTIONS;
  } catch {
    return INITIAL_ADOPTIONS;
  }
}

export async function saveLocalAdoptions(apps: AdoptionApplication[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.ADOPTIONS, JSON.stringify(apps));
}

export async function getLocalNotifications(): Promise<AppNotification[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.NOTIFICATIONS);
    return data ? JSON.parse(data) : INITIAL_NOTIFICATIONS;
  } catch {
    return INITIAL_NOTIFICATIONS;
  }
}

export async function saveLocalNotifications(notifs: AppNotification[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.NOTIFICATIONS, JSON.stringify(notifs));
}

export async function getLocalRegisteredUsers(): Promise<RegisteredUserAccount[]> {
  try {
    const data = await AsyncStorage.getItem(KEYS.USERS);
    if (data) {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
    return INITIAL_REGISTERED_USERS;
  } catch {
    return INITIAL_REGISTERED_USERS;
  }
}

export async function saveLocalRegisteredUsers(users: RegisteredUserAccount[]): Promise<void> {
  await AsyncStorage.setItem(KEYS.USERS, JSON.stringify(users));
}

export async function addLocalRegisteredUser(account: RegisteredUserAccount): Promise<void> {
  const users = await getLocalRegisteredUsers();
  const filtered = users.filter(
    (u) =>
      u.uid !== account.uid &&
      u.email.toLowerCase() !== account.email.toLowerCase() &&
      u.phone !== account.phone
  );
  filtered.push(account);
  await saveLocalRegisteredUsers(filtered);
}

export async function findLocalRegisteredUser(identifier: string): Promise<RegisteredUserAccount | null> {
  const users = await getLocalRegisteredUsers();
  const cleanId = identifier.trim().toLowerCase();
  const digitsOnly = identifier.replace(/[^0-9]/g, '');

  return (
    users.find((u) => {
      const userEmail = u.email.toLowerCase();
      const userName = u.name.toLowerCase();
      const userPhone = u.phone.replace(/[^0-9]/g, '');

      if (userEmail === cleanId) return true;
      if (userName === cleanId) return true;
      if (u.uid.toLowerCase() === cleanId) return true;
      if (digitsOnly.length >= 10 && userPhone.endsWith(digitsOnly.slice(-10))) return true;

      const emailPrefix = userEmail.split('@')[0];
      if (emailPrefix === cleanId) return true;

      return false;
    }) || null
  );
}
