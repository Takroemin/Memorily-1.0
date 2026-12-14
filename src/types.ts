export type CategoryId =
  | 'childhood'
  | 'teen_years'
  | 'adulthood_love_career'
  | 'love_marriage'
  | 'family_life'
  | 'career_achievements'
  | 'wisdom_legacy';

export interface CategoryMeta {
  id: CategoryId;
  title: string;
  episodeTitle: string;
  subtitle: string;
  episodeNumber: number;
  coverImage: string;
  accentHex: string;
}

export interface LifeQuestion {
  id: number;
  categoryId: CategoryId;
  prompt: string;
  followUpHint: string;
}

export type TranscriptStatus = 'none' | 'transcribing' | 'ready' | 'error';

export interface VoiceRecording {
  id: string;
  ownerId: string;
  questionId: number;
  categoryId: CategoryId;
  title: string;
  durationSec: number;
  mimeType: string;
  transcript: string;
  transcriptStatus: TranscriptStatus;
  isFavorite: boolean;
  notes: string;
  localBlobKey: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface MemoryPhoto {
  id: string;
  ownerId: string;
  questionId: number;
  caption: string;
  year: number;
  localBlobKey: string;
  createdAtMs: number;
}

export interface TimelineMilestone {
  id: string;
  ownerId: string;
  year: number;
  title: string;
  description: string;
  questionId: number;
  recordingId: string;
  localPhotoKey: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface LegacyArchiveProfile {
  ownerId: string;
  motherName: string;
  birthYear: number;
  bookTitle: string;
  dedication: string;
  lastRecordingId: string;
  lastPositionSec: number;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface RecordingDraftSegment {
  blob: Blob;
  mimeType: string;
  durationSec: number;
}

export interface RecordingDraft {
  questionId: number;
  segments: RecordingDraftSegment[];
  elapsedSec: number;
  title: string;
  notes: string;
  autoTranscribe: boolean;
  updatedAtMs: number;
}

export type AppScreen =
  | 'splash'
  | 'access'
  | 'welcome'
  | 'home'
  | 'categories'
  | 'questions'
  | 'question_detail'
  | 'record'
  | 'library'
  | 'podcast'
  | 'player'
  | 'timeline'
  | 'gallery'
  | 'transcripts'
  | 'export'
  | 'settings';
