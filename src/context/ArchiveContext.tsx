import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  User,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from '../lib/firebase';
import {
  blobToBase64,
  clearAllMediaBlobs,
  clearLocalArchiveStorage,
  createDefaultArchiveProfile,
  createDefaultTimeline,
  deleteAudioBlob,
  deletePhotoBlob,
  getAudioBlob,
  listRecordingDrafts,
  loadLocalArchiveBundle,
  saveAudioBlob,
  saveLocalArchiveBundle,
  savePhotoBlob,
} from '../lib/localMediaDb';
import {
  CategoryId,
  LegacyArchiveProfile,
  MemoryPhoto,
  RecordingDraft,
  TimelineMilestone,
  VoiceRecording,
} from '../types';
import { getQuestionById, resolveRecordingTitle } from '../data/questions';
import { getApiUrl } from '../lib/apiUrl';

interface ArchiveContextValue {
  user: User | null;
  authReady: boolean;
  isCloudSynced: boolean;
  profile: LegacyArchiveProfile;
  recordings: VoiceRecording[];
  photos: MemoryPhoto[];
  timeline: TimelineMilestone[];
  drafts: RecordingDraft[];
  answeredQuestionIds: Set<number>;
  refreshDrafts: () => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (patch: {
    motherName: string;
    birthYear: number;
    bookTitle: string;
    dedication: string;
  }) => Promise<void>;
  savePlaybackCursor: (recordingId: string, positionSec: number) => Promise<void>;
  addRecording: (input: {
    questionId: number;
    categoryId: CategoryId;
    title: string;
    durationSec: number;
    mimeType: string;
    blob: Blob;
    notes?: string;
    autoTranscribe?: boolean;
  }) => Promise<VoiceRecording>;
  updateRecordingDetails: (recordingId: string, title: string, notes: string) => Promise<void>;
  updateTranscript: (recordingId: string, transcript: string) => Promise<void>;
  transcribeRecording: (recordingId: string) => Promise<string>;
  toggleFavoriteRecording: (recordingId: string) => Promise<void>;
  removeRecording: (recordingId: string) => Promise<void>;
  addPhoto: (input: {
    questionId: number;
    caption: string;
    year: number;
    blob: Blob;
  }) => Promise<MemoryPhoto>;
  removePhoto: (photoId: string) => Promise<void>;
  addMilestone: (input: {
    year: number;
    title: string;
    description: string;
    questionId?: number;
    recordingId?: string;
    localPhotoKey?: string;
  }) => Promise<void>;
  updateMilestone: (
    eventId: string,
    input: {
      year: number;
      title: string;
      description: string;
      questionId?: number;
      recordingId?: string;
      localPhotoKey?: string;
    },
  ) => Promise<void>;
  removeMilestone: (eventId: string) => Promise<void>;
  resetAllData: () => Promise<void>;
}

const ArchiveContext = createContext<ArchiveContextValue | null>(null);

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '_');
}

function toMillis(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number') return val;
  return Date.now();
}

export const ArchiveProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const initialLocal = useMemo(() => loadLocalArchiveBundle(), []);
  const [profile, setProfile] = useState<LegacyArchiveProfile>(initialLocal.profile);
  const [recordings, setRecordings] = useState<VoiceRecording[]>(() =>
    initialLocal.recordings.map((r) => ({
      ...r,
      title: resolveRecordingTitle(r.title, r.questionId),
    })),
  );
  const [photos, setPhotos] = useState<MemoryPhoto[]>(initialLocal.photos);
  const [timeline, setTimeline] = useState<TimelineMilestone[]>(initialLocal.timeline);
  const [drafts, setDrafts] = useState<RecordingDraft[]>([]);

  const refreshDrafts = useCallback(async () => {
    try {
      const items = await listRecordingDrafts();
      setDrafts(items);
    } catch {
      setDrafts([]);
    }
  }, []);

  useEffect(() => {
    void refreshDrafts();
  }, [refreshDrafts]);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Persist local fallback whenever offline/guest
  useEffect(() => {
    if (!user) {
      saveLocalArchiveBundle({ profile, recordings, photos, timeline });
    }
  }, [user, profile, recordings, photos, timeline]);

  // Bootstrap and subscribe to Firestore when signed in
  useEffect(() => {
    if (!authReady || !user || !user.emailVerified) {
      if (authReady && !user) {
        const local = loadLocalArchiveBundle();
        setProfile(local.profile);
        setRecordings(
          local.recordings.map((r) => ({
            ...r,
            title: resolveRecordingTitle(r.title, r.questionId),
          })),
        );
        setPhotos(local.photos);
        setTimeline(local.timeline);
      }
      return;
    }

    const uid = user.uid;
    let cancelled = false;

    const bootstrapUserAndArchive = async () => {
      const userPath = `users/${uid}`;
      try {
        const userRef = doc(db, 'users', uid);
        const userSnap = await getDoc(userRef);
        if (!userSnap.exists()) {
          await setDoc(userRef, {
            uid,
            displayName: (user.displayName || 'Verhalenbewaarder').slice(0, 120),
            email: (user.email || 'familie@example.com').slice(0, 200),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, userPath);
      }

      const archivePath = `archives/${uid}`;
      try {
        const archiveRef = doc(db, 'archives', uid);
        const archiveSnap = await getDoc(archiveRef);
        if (!archiveSnap.exists()) {
          const local = loadLocalArchiveBundle();
          const base = createDefaultArchiveProfile(uid);
          await setDoc(archiveRef, {
            ownerId: uid,
            motherName: local.profile.motherName || base.motherName,
            birthYear: local.profile.birthYear || base.birthYear,
            bookTitle: local.profile.bookTitle || base.bookTitle,
            dedication: local.profile.dedication || base.dedication,
            lastRecordingId: local.profile.lastRecordingId || '',
            lastPositionSec: local.profile.lastPositionSec || 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });

          // Migrate any local device recordings/photos/timeline on first cloud link
          for (const rec of local.recordings) {
            await setDoc(doc(db, 'archives', uid, 'recordings', rec.id), {
              ownerId: uid,
              questionId: rec.questionId,
              categoryId: rec.categoryId,
              title: rec.title,
              durationSec: rec.durationSec,
              mimeType: rec.mimeType,
              transcript: rec.transcript,
              transcriptStatus: rec.transcriptStatus,
              isFavorite: rec.isFavorite,
              notes: rec.notes,
              localBlobKey: rec.localBlobKey,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
          for (const ph of local.photos) {
            await setDoc(doc(db, 'archives', uid, 'photos', ph.id), {
              ownerId: uid,
              questionId: ph.questionId,
              caption: ph.caption,
              year: ph.year,
              localBlobKey: ph.localBlobKey,
              createdAt: serverTimestamp(),
            });
          }
          for (const ev of local.timeline) {
            await setDoc(doc(db, 'archives', uid, 'timeline', ev.id), {
              ownerId: uid,
              year: ev.year,
              title: ev.title,
              description: ev.description,
              questionId: ev.questionId,
              recordingId: ev.recordingId,
              localPhotoKey: ev.localPhotoKey,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
          }
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, archivePath);
      }
    };

    bootstrapUserAndArchive().then(() => {
      if (cancelled) return;
    });

    const unsubArchive = onSnapshot(
      doc(db, 'archives', uid),
      (snap) => {
        if (!snap.exists()) return;
        const d = snap.data();
        setProfile({
          ownerId: d.ownerId,
          motherName: d.motherName,
          birthYear: d.birthYear,
          bookTitle: d.bookTitle,
          dedication: d.dedication,
          lastRecordingId: d.lastRecordingId || '',
          lastPositionSec: d.lastPositionSec || 0,
          createdAtMs: toMillis(d.createdAt),
          updatedAtMs: toMillis(d.updatedAt),
        });
      },
      (err) => handleFirestoreError(err, OperationType.GET, `archives/${uid}`),
    );

    const recQuery = query(
      collection(db, 'archives', uid, 'recordings'),
      orderBy('createdAt', 'asc'),
      limit(200),
    );
    const unsubRecs = onSnapshot(
      recQuery,
      (snap) => {
        const items: VoiceRecording[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: d.ownerId,
            questionId: d.questionId,
            categoryId: d.categoryId,
            title: resolveRecordingTitle(d.title, d.questionId),
            durationSec: d.durationSec,
            mimeType: d.mimeType,
            transcript: d.transcript || '',
            transcriptStatus: d.transcriptStatus || 'none',
            isFavorite: Boolean(d.isFavorite),
            notes: d.notes || '',
            localBlobKey: d.localBlobKey,
            createdAtMs: toMillis(d.createdAt),
            updatedAtMs: toMillis(d.updatedAt),
          };
        });
        setRecordings(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `archives/${uid}/recordings`),
    );

    const photoQuery = query(
      collection(db, 'archives', uid, 'photos'),
      orderBy('createdAt', 'desc'),
      limit(200),
    );
    const unsubPhotos = onSnapshot(
      photoQuery,
      (snap) => {
        const items: MemoryPhoto[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: d.ownerId,
            questionId: d.questionId,
            caption: d.caption || '',
            year: d.year,
            localBlobKey: d.localBlobKey,
            createdAtMs: toMillis(d.createdAt),
          };
        });
        setPhotos(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `archives/${uid}/photos`),
    );

    const timelineQuery = query(
      collection(db, 'archives', uid, 'timeline'),
      orderBy('year', 'asc'),
      limit(200),
    );
    const unsubTimeline = onSnapshot(
      timelineQuery,
      (snap) => {
        const items: TimelineMilestone[] = snap.docs.map((docSnap) => {
          const d = docSnap.data();
          return {
            id: docSnap.id,
            ownerId: d.ownerId,
            year: d.year,
            title: d.title,
            description: d.description || '',
            questionId: d.questionId ?? 0,
            recordingId: d.recordingId || '',
            localPhotoKey: d.localPhotoKey || '',
            createdAtMs: toMillis(d.createdAt),
            updatedAtMs: toMillis(d.updatedAt),
          };
        });
        setTimeline(items);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, `archives/${uid}/timeline`),
    );

    return () => {
      cancelled = true;
      unsubArchive();
      unsubRecs();
      unsubPhotos();
      unsubTimeline();
    };
  }, [authReady, user]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signOut = useCallback(async () => {
    await firebaseSignOut(auth);
  }, []);

  const updateProfile = useCallback(
    async (patch: {
      motherName: string;
      birthYear: number;
      bookTitle: string;
      dedication: string;
    }) => {
      const safeName = patch.motherName.trim().slice(0, 120) || 'Verteller';
      const safeYear = Math.min(2026, Math.max(1900, Math.round(patch.birthYear)));
      const safeTitle = patch.bookTitle.trim().slice(0, 160) || 'Ons Herinneringsboek';
      const safeDedication = patch.dedication.trim().slice(0, 1000);

      if (user && user.emailVerified) {
        const path = `archives/${user.uid}`;
        try {
          await updateDoc(doc(db, 'archives', user.uid), {
            motherName: safeName,
            birthYear: safeYear,
            bookTitle: safeTitle,
            dedication: safeDedication,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setProfile((prev) => ({
          ...prev,
          motherName: safeName,
          birthYear: safeYear,
          bookTitle: safeTitle,
          dedication: safeDedication,
          updatedAtMs: Date.now(),
        }));
        setTimeline((prev) => {
          const isUntouchedDefaults =
            prev.length === 3 &&
            prev.some((m) => m.id.startsWith('milestone_birth_')) &&
            prev.some((m) => m.id.startsWith('milestone_school_'));
          return isUntouchedDefaults ? createDefaultTimeline('local_device', safeYear) : prev;
        });
      }
    },
    [user],
  );

  const savePlaybackCursor = useCallback(
    async (recordingId: string, positionSec: number) => {
      const cleanId = recordingId.slice(0, 128);
      const cleanPos = Math.max(0, Math.min(86400, Math.round(positionSec)));
      if (user && user.emailVerified) {
        const path = `archives/${user.uid}`;
        try {
          await updateDoc(doc(db, 'archives', user.uid), {
            lastRecordingId: cleanId,
            lastPositionSec: cleanPos,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setProfile((prev) => ({
          ...prev,
          lastRecordingId: cleanId,
          lastPositionSec: cleanPos,
          updatedAtMs: Date.now(),
        }));
      }
    },
    [user],
  );

  const transcribeRecording = useCallback(
    async (recordingId: string): Promise<string> => {
      const rec = recordings.find((r) => r.id === recordingId);
      if (!rec) throw new Error('Opname niet gevonden.');

      const setStatus = async (status: VoiceRecording['transcriptStatus'], text: string) => {
        if (user && user.emailVerified) {
          const path = `archives/${user.uid}/recordings/${recordingId}`;
          try {
            await updateDoc(doc(db, 'archives', user.uid, 'recordings', recordingId), {
              transcript: text.slice(0, 20000),
              transcriptStatus: status,
              updatedAt: serverTimestamp(),
            });
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, path);
          }
        } else {
          setRecordings((prev) =>
            prev.map((item) =>
              item.id === recordingId
                ? { ...item, transcriptStatus: status, transcript: text, updatedAtMs: Date.now() }
                : item,
            ),
          );
        }
      };

      await setStatus('transcribing', rec.transcript);

      try {
        const blob = await getAudioBlob(rec.localBlobKey);
        if (!blob) {
          throw new Error('Het audiobestand is op een ander apparaat opgeslagen.');
        }
        const audioBase64 = await blobToBase64(blob);
        const question = getQuestionById(rec.questionId);

        const response = await fetch(getApiUrl('/api/transcribe'), {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            audioBase64,
            mimeType: rec.mimeType || blob.type || 'audio/webm',
            questionPrompt: question?.prompt,
          }),
        });

        const payload = (await response.json()) as { transcript?: string; error?: string };
        if (!response.ok) {
          throw new Error(payload.error || 'Transcriptie mislukt.');
        }

        const transcriptText = (payload.transcript || '').trim();
        await setStatus('ready', transcriptText);
        return transcriptText;
      } catch (error) {
        await setStatus('error', rec.transcript);
        throw error;
      }
    },
    [recordings, user],
  );

  const addRecording = useCallback(
    async (input: {
      questionId: number;
      categoryId: CategoryId;
      title: string;
      durationSec: number;
      mimeType: string;
      blob: Blob;
      notes?: string;
      autoTranscribe?: boolean;
    }): Promise<VoiceRecording> => {
      const id = makeId('rec');
      const localBlobKey = makeId('aud');
      const ownerId = user && user.emailVerified ? user.uid : 'local_device';
      const now = Date.now();
      const safeTitle = input.title.trim().slice(0, 160) || `Herinnering #${recordings.length + 1}`;
      const safeNotes = (input.notes || '').trim().slice(0, 2000);
      const safeMime = (input.mimeType || input.blob.type || 'audio/webm').slice(0, 64);

      await saveAudioBlob(localBlobKey, input.blob, safeMime);

      const created: VoiceRecording = {
        id,
        ownerId,
        questionId: input.questionId,
        categoryId: input.categoryId,
        title: safeTitle,
        durationSec: Math.max(0, Math.round(input.durationSec)),
        mimeType: safeMime,
        transcript: '',
        transcriptStatus: input.autoTranscribe ? 'transcribing' : 'none',
        isFavorite: false,
        notes: safeNotes,
        localBlobKey,
        createdAtMs: now,
        updatedAtMs: now,
      };

      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/recordings/${id}`;
        try {
          await setDoc(doc(db, 'archives', user.uid, 'recordings', id), {
            ownerId: user.uid,
            questionId: created.questionId,
            categoryId: created.categoryId,
            title: created.title,
            durationSec: created.durationSec,
            mimeType: created.mimeType,
            transcript: created.transcript,
            transcriptStatus: created.transcriptStatus,
            isFavorite: created.isFavorite,
            notes: created.notes,
            localBlobKey: created.localBlobKey,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setRecordings((prev) => [...prev, created]);
      }

      if (input.autoTranscribe) {
        // Run async transcription without blocking save completion
        void (async () => {
          try {
            const audioBase64 = await blobToBase64(input.blob);
            const question = getQuestionById(input.questionId);
            const resp = await fetch(getApiUrl('/api/transcribe'), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                audioBase64,
                mimeType: safeMime,
                questionPrompt: question?.prompt,
              }),
            });
            const data = (await resp.json()) as { transcript?: string; error?: string };
            if (!resp.ok) throw new Error(data.error || 'Transcriptiefout');
            const text = (data.transcript || '').trim().slice(0, 20000);
            if (user && user.emailVerified) {
              await updateDoc(doc(db, 'archives', user.uid, 'recordings', id), {
                transcript: text,
                transcriptStatus: 'ready',
                updatedAt: serverTimestamp(),
              });
            } else {
              setRecordings((prev) =>
                prev.map((r) =>
                  r.id === id
                    ? { ...r, transcript: text, transcriptStatus: 'ready', updatedAtMs: Date.now() }
                    : r,
                ),
              );
            }
          } catch {
            if (user && user.emailVerified) {
              await updateDoc(doc(db, 'archives', user.uid, 'recordings', id), {
                transcript: '',
                transcriptStatus: 'error',
                updatedAt: serverTimestamp(),
              }).catch(() => {});
            } else {
              setRecordings((prev) =>
                prev.map((r) =>
                  r.id === id ? { ...r, transcriptStatus: 'error', updatedAtMs: Date.now() } : r,
                ),
              );
            }
          }
        })();
      }

      return created;
    },
    [recordings.length, user],
  );

  const updateRecordingDetails = useCallback(
    async (recordingId: string, title: string, notes: string) => {
      const safeTitle = title.trim().slice(0, 160) || 'Naamloze herinnering';
      const safeNotes = notes.trim().slice(0, 2000);
      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/recordings/${recordingId}`;
        try {
          await updateDoc(doc(db, 'archives', user.uid, 'recordings', recordingId), {
            title: safeTitle,
            notes: safeNotes,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setRecordings((prev) =>
          prev.map((r) =>
            r.id === recordingId
              ? { ...r, title: safeTitle, notes: safeNotes, updatedAtMs: Date.now() }
              : r,
          ),
        );
      }
    },
    [user],
  );

  const updateTranscript = useCallback(
    async (recordingId: string, transcript: string) => {
      const clean = transcript.slice(0, 20000);
      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/recordings/${recordingId}`;
        try {
          await updateDoc(doc(db, 'archives', user.uid, 'recordings', recordingId), {
            transcript: clean,
            transcriptStatus: clean.trim() ? 'ready' : 'none',
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setRecordings((prev) =>
          prev.map((r) =>
            r.id === recordingId
              ? {
                  ...r,
                  transcript: clean,
                  transcriptStatus: clean.trim() ? 'ready' : 'none',
                  updatedAtMs: Date.now(),
                }
              : r,
          ),
        );
      }
    },
    [user],
  );

  const toggleFavoriteRecording = useCallback(
    async (recordingId: string) => {
      const target = recordings.find((r) => r.id === recordingId);
      if (!target) return;
      const nextFav = !target.isFavorite;
      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/recordings/${recordingId}`;
        try {
          await updateDoc(doc(db, 'archives', user.uid, 'recordings', recordingId), {
            isFavorite: nextFav,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        setRecordings((prev) =>
          prev.map((r) =>
            r.id === recordingId ? { ...r, isFavorite: nextFav, updatedAtMs: Date.now() } : r,
          ),
        );
      }
    },
    [recordings, user],
  );

  const removeRecording = useCallback(
    async (recordingId: string) => {
      const target = recordings.find((r) => r.id === recordingId);
      if (target) {
        await deleteAudioBlob(target.localBlobKey).catch(() => {});
      }
      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/recordings/${recordingId}`;
        try {
          await deleteDoc(doc(db, 'archives', user.uid, 'recordings', recordingId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setRecordings((prev) => prev.filter((r) => r.id !== recordingId));
      }
    },
    [recordings, user],
  );

  const addPhoto = useCallback(
    async (input: { questionId: number; caption: string; year: number; blob: Blob }) => {
      const id = makeId('pho');
      const localBlobKey = makeId('img');
      const ownerId = user && user.emailVerified ? user.uid : 'local_device';
      const safeCaption = input.caption.trim().slice(0, 300);
      const safeYear = Math.min(2026, Math.max(1900, Math.round(input.year)));

      await savePhotoBlob(localBlobKey, input.blob, input.blob.type || 'image/jpeg');

      const created: MemoryPhoto = {
        id,
        ownerId,
        questionId: input.questionId,
        caption: safeCaption,
        year: safeYear,
        localBlobKey,
        createdAtMs: Date.now(),
      };

      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/photos/${id}`;
        try {
          await setDoc(doc(db, 'archives', user.uid, 'photos', id), {
            ownerId: user.uid,
            questionId: created.questionId,
            caption: created.caption,
            year: created.year,
            localBlobKey: created.localBlobKey,
            createdAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setPhotos((prev) => [created, ...prev]);
      }

      return created;
    },
    [user],
  );

  const removePhoto = useCallback(
    async (photoId: string) => {
      const target = photos.find((p) => p.id === photoId);
      if (target) {
        await deletePhotoBlob(target.localBlobKey).catch(() => {});
      }
      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/photos/${photoId}`;
        try {
          await deleteDoc(doc(db, 'archives', user.uid, 'photos', photoId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setPhotos((prev) => prev.filter((p) => p.id !== photoId));
      }
    },
    [photos, user],
  );

  const addMilestone = useCallback(
    async (input: {
      year: number;
      title: string;
      description: string;
      questionId?: number;
      recordingId?: string;
      localPhotoKey?: string;
    }) => {
      const id = makeId('mil');
      const ownerId = user && user.emailVerified ? user.uid : 'local_device';
      const now = Date.now();
      const created: TimelineMilestone = {
        id,
        ownerId,
        year: Math.min(2026, Math.max(1900, Math.round(input.year))),
        title: input.title.trim().slice(0, 120) || 'Mijlpaal',
        description: input.description.trim().slice(0, 1000),
        questionId: Math.min(100, Math.max(0, input.questionId ?? 0)),
        recordingId: (input.recordingId || '').slice(0, 128),
        localPhotoKey: (input.localPhotoKey || '').slice(0, 128),
        createdAtMs: now,
        updatedAtMs: now,
      };

      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/timeline/${id}`;
        try {
          await setDoc(doc(db, 'archives', user.uid, 'timeline', id), {
            ownerId: user.uid,
            year: created.year,
            title: created.title,
            description: created.description,
            questionId: created.questionId,
            recordingId: created.recordingId,
            localPhotoKey: created.localPhotoKey,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, path);
        }
      } else {
        setTimeline((prev) => [...prev, created].sort((a, b) => a.year - b.year));
      }
    },
    [user],
  );

  const updateMilestone = useCallback(
    async (
      eventId: string,
      input: {
        year: number;
        title: string;
        description: string;
        questionId?: number;
        recordingId?: string;
        localPhotoKey?: string;
      },
    ) => {
      const safeYear = Math.min(2026, Math.max(1900, Math.round(input.year)));
      const safeTitle = input.title.trim().slice(0, 120) || 'Mijlpaal';
      const safeDescription = input.description.trim().slice(0, 1000);
      const safeQuestionId = Math.min(100, Math.max(0, input.questionId ?? 0));
      const safeRecordingId = (input.recordingId || '').slice(0, 128);
      const safePhotoKey = (input.localPhotoKey || '').slice(0, 128);

      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/timeline/${eventId}`;
        try {
          await updateDoc(doc(db, 'archives', user.uid, 'timeline', eventId), {
            year: safeYear,
            title: safeTitle,
            description: safeDescription,
            questionId: safeQuestionId,
            recordingId: safeRecordingId,
            localPhotoKey: safePhotoKey,
            updatedAt: serverTimestamp(),
          });
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, path);
        }
      } else {
        const now = Date.now();
        setTimeline((prev) =>
          prev
            .map((t) =>
              t.id === eventId
                ? {
                    ...t,
                    year: safeYear,
                    title: safeTitle,
                    description: safeDescription,
                    questionId: safeQuestionId,
                    recordingId: safeRecordingId,
                    localPhotoKey: safePhotoKey,
                    updatedAtMs: now,
                  }
                : t,
            )
            .sort((a, b) => a.year - b.year),
        );
      }
    },
    [user],
  );

  const removeMilestone = useCallback(
    async (eventId: string) => {
      if (user && user.emailVerified) {
        const path = `archives/${user.uid}/timeline/${eventId}`;
        try {
          await deleteDoc(doc(db, 'archives', user.uid, 'timeline', eventId));
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, path);
        }
      } else {
        setTimeline((prev) => prev.filter((t) => t.id !== eventId));
      }
    },
    [user],
  );

  const resetAllData = useCallback(async () => {
    await clearAllMediaBlobs().catch(() => {});
    clearLocalArchiveStorage();

    if (user && user.emailVerified) {
      const uid = user.uid;
      try {
        const recSnap = await getDocs(collection(db, 'archives', uid, 'recordings'));
        for (const d of recSnap.docs) {
          await deleteDoc(doc(db, 'archives', uid, 'recordings', d.id));
        }

        const photoSnap = await getDocs(collection(db, 'archives', uid, 'photos'));
        for (const d of photoSnap.docs) {
          await deleteDoc(doc(db, 'archives', uid, 'photos', d.id));
        }

        const timelineSnap = await getDocs(collection(db, 'archives', uid, 'timeline'));
        for (const d of timelineSnap.docs) {
          await deleteDoc(doc(db, 'archives', uid, 'timeline', d.id));
        }

        const freshProfile = createDefaultArchiveProfile(uid);
        await updateDoc(doc(db, 'archives', uid), {
          motherName: freshProfile.motherName,
          birthYear: freshProfile.birthYear,
          bookTitle: freshProfile.bookTitle,
          dedication: freshProfile.dedication,
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'archives', uid), {
          lastRecordingId: '',
          lastPositionSec: 0,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `archives/${uid}`);
      }
    } else {
      const freshProfile = createDefaultArchiveProfile();
      setProfile(freshProfile);
      setRecordings([]);
      setPhotos([]);
      setTimeline(createDefaultTimeline('local_device', freshProfile.birthYear));
    }
    setDrafts([]);
  }, [user]);

  const answeredQuestionIds = useMemo(
    () => new Set(recordings.map((r) => r.questionId)),
    [recordings],
  );

  const value: ArchiveContextValue = {
    user,
    authReady,
    isCloudSynced: Boolean(user && user.emailVerified),
    profile,
    recordings,
    photos,
    timeline,
    drafts,
    answeredQuestionIds,
    refreshDrafts,
    signInWithGoogle,
    signOut,
    updateProfile,
    savePlaybackCursor,
    addRecording,
    updateRecordingDetails,
    updateTranscript,
    transcribeRecording,
    toggleFavoriteRecording,
    removeRecording,
    addPhoto,
    removePhoto,
    addMilestone,
    updateMilestone,
    removeMilestone,
    resetAllData,
  };

  return <ArchiveContext.Provider value={value}>{children}</ArchiveContext.Provider>;
};

export function useArchive(): ArchiveContextValue {
  const ctx = useContext(ArchiveContext);
  if (!ctx) throw new Error('useArchive must be used inside ArchiveProvider');
  return ctx;
}
