import {
  LegacyArchiveProfile,
  MemoryPhoto,
  RecordingDraft,
  TimelineMilestone,
  VoiceRecording,
} from '../types';

const DB_NAME = 'moms_voice_media_db';
const DB_VERSION = 2;
const AUDIO_STORE = 'audioBlobs';
const PHOTO_STORE = 'photoBlobs';
const DRAFT_STORE = 'recordingDrafts';
const LOCAL_ARCHIVE_KEY = 'moms_voice_local_state_v1';

interface StoredMediaItem {
  key: string;
  blob: Blob;
  mimeType: string;
  createdAtMs: number;
}

export interface LocalArchiveBundle {
  profile: LegacyArchiveProfile;
  recordings: VoiceRecording[];
  photos: MemoryPhoto[];
  timeline: TimelineMilestone[];
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(AUDIO_STORE)) {
        db.createObjectStore(AUDIO_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(PHOTO_STORE)) {
        db.createObjectStore(PHOTO_STORE, { keyPath: 'key' });
      }
      if (!db.objectStoreNames.contains(DRAFT_STORE)) {
        db.createObjectStore(DRAFT_STORE, { keyPath: 'questionId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveAudioBlob(key: string, blob: Blob, mimeType: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).put({
      key,
      blob,
      mimeType,
      createdAtMs: Date.now(),
    } satisfies StoredMediaItem);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getAudioBlob(key: string): Promise<Blob | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readonly');
    const req = tx.objectStore(AUDIO_STORE).get(key);
    req.onsuccess = () => {
      const item = req.result as StoredMediaItem | undefined;
      resolve(item ? item.blob : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteAudioBlob(key: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(AUDIO_STORE, 'readwrite');
    tx.objectStore(AUDIO_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function savePhotoBlob(key: string, blob: Blob, mimeType: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite');
    tx.objectStore(PHOTO_STORE).put({
      key,
      blob,
      mimeType,
      createdAtMs: Date.now(),
    } satisfies StoredMediaItem);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPhotoBlob(key: string): Promise<Blob | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readonly');
    const req = tx.objectStore(PHOTO_STORE).get(key);
    req.onsuccess = () => {
      const item = req.result as StoredMediaItem | undefined;
      resolve(item ? item.blob : null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deletePhotoBlob(key: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(PHOTO_STORE, 'readwrite');
    tx.objectStore(PHOTO_STORE).delete(key);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function createDefaultArchiveProfile(ownerId = 'local_device'): LegacyArchiveProfile {
  const now = Date.now();
  return {
    ownerId,
    motherName: 'Verteller',
    birthYear: 1960,
    bookTitle: 'Ons Herinneringsboek',
    dedication: 'Opgenomen in eigen stem, zodat verhalen, lach en wijsheid voor altijd bewaard blijven.',
    lastRecordingId: '',
    lastPositionSec: 0,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export function createDefaultTimeline(ownerId = 'local_device', birthYear = 1960): TimelineMilestone[] {
  const now = Date.now();
  return [
    {
      id: `milestone_birth_${birthYear}`,
      ownerId,
      year: birthYear,
      title: 'Geboren',
      description: 'Het begin van het levensverhaal.',
      questionId: 1,
      recordingId: '',
      localPhotoKey: '',
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: `milestone_school_${birthYear + 6}`,
      ownerId,
      year: birthYear + 6,
      title: 'Naar school gegaan',
      description: 'Eerste schooldagen in de klas en jeugdvriendschappen.',
      questionId: 21,
      recordingId: '',
      localPhotoKey: '',
      createdAtMs: now,
      updatedAtMs: now,
    },
    {
      id: `milestone_story_${new Date().getFullYear()}`,
      ownerId,
      year: new Date().getFullYear(),
      title: 'Levensverhaal opgenomen',
      description: 'Stem en herinneringen vastgelegd in Woentify.',
      questionId: 100,
      recordingId: '',
      localPhotoKey: '',
      createdAtMs: now,
      updatedAtMs: now,
    },
  ];
}

export function loadLocalArchiveBundle(): LocalArchiveBundle {
  try {
    const raw = localStorage.getItem(LOCAL_ARCHIVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalArchiveBundle;
      if (parsed && parsed.profile) {
        return parsed;
      }
    }
  } catch {
    // Fallback to fresh local bundle
  }
  const profile = createDefaultArchiveProfile();
  return {
    profile,
    recordings: [],
    photos: [],
    timeline: createDefaultTimeline('local_device', profile.birthYear),
  };
}

export function saveLocalArchiveBundle(bundle: LocalArchiveBundle): void {
  try {
    localStorage.setItem(LOCAL_ARCHIVE_KEY, JSON.stringify(bundle));
  } catch (err) {
    console.error('Lokale opslag van archief mislukt:', err);
  }
}

export async function saveRecordingDraft(draft: RecordingDraft): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DRAFT_STORE, 'readwrite');
    tx.objectStore(DRAFT_STORE).put(draft);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getRecordingDraft(questionId: number): Promise<RecordingDraft | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DRAFT_STORE, 'readonly');
    const req = tx.objectStore(DRAFT_STORE).get(questionId);
    req.onsuccess = () => {
      resolve((req.result as RecordingDraft | undefined) ?? null);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function listRecordingDrafts(): Promise<RecordingDraft[]> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DRAFT_STORE, 'readonly');
    const req = tx.objectStore(DRAFT_STORE).getAll();
    req.onsuccess = () => {
      const items = (req.result as RecordingDraft[] | undefined) ?? [];
      resolve(items.sort((a, b) => b.updatedAtMs - a.updatedAtMs));
    };
    req.onerror = () => reject(req.error);
  });
}

export async function deleteRecordingDraft(questionId: number): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(DRAFT_STORE, 'readwrite');
    tx.objectStore(DRAFT_STORE).delete(questionId);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function clearAllMediaBlobs(): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const storeNames = [AUDIO_STORE, PHOTO_STORE];
    if (db.objectStoreNames.contains(DRAFT_STORE)) {
      storeNames.push(DRAFT_STORE);
    }
    const tx = db.transaction(storeNames, 'readwrite');
    tx.objectStore(AUDIO_STORE).clear();
    tx.objectStore(PHOTO_STORE).clear();
    if (db.objectStoreNames.contains(DRAFT_STORE)) {
      tx.objectStore(DRAFT_STORE).clear();
    }
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export function clearLocalArchiveStorage(): void {
  try {
    localStorage.removeItem(LOCAL_ARCHIVE_KEY);
    localStorage.removeItem('moms_voice_birthday');
    localStorage.removeItem('moms_voice_onboarded');
    localStorage.removeItem('moms_voice_welcome_v2');
    localStorage.removeItem('woentify_access_unlocked_v1');
  } catch (err) {
    console.error('Lokale opslag wissen mislukt:', err);
  }
}

export function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}
