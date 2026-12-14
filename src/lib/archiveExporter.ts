import JSZip from 'jszip';
import { jsPDF } from 'jspdf';
import { CATEGORIES, LIFE_QUESTIONS } from '../data/questions';
import {
  LegacyArchiveProfile,
  MemoryPhoto,
  TimelineMilestone,
  VoiceRecording,
} from '../types';
import { getAudioBlob, getPhotoBlob } from './localMediaDb';

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

function formatDuration(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = Math.floor(sec % 60);
  return `${mins}:${rem.toString().padStart(2, '0')}`;
}

function safeSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48) || 'verhaal';
}

export async function generateMemoryBookPdf(
  profile: LegacyArchiveProfile,
  recordings: VoiceRecording[],
  photos: MemoryPhoto[],
  timeline: TimelineMilestone[],
): Promise<Blob> {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 56;
  const maxWidth = pageWidth - margin * 2;
  let y = margin;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // Omslagpagina
  doc.setFillColor(250, 248, 245);
  doc.rect(0, 0, pageWidth, pageHeight, 'F');
  doc.setDrawColor(140, 59, 74);
  doc.setLineWidth(1.5);
  doc.rect(36, 36, pageWidth - 72, pageHeight - 72);

  doc.setFont('times', 'bold');
  doc.setFontSize(34);
  doc.setTextColor(31, 29, 26);
  const titleLines = doc.splitTextToSize(profile.bookTitle || 'Ons Familieherinneringsboek', maxWidth - 40);
  doc.text(titleLines, pageWidth / 2, 220, { align: 'center' });

  doc.setFont('times', 'italic');
  doc.setFontSize(18);
  doc.setTextColor(140, 59, 74);
  doc.text(`Verteld in de eigen stem van ${profile.motherName}`, pageWidth / 2, 285, { align: 'center' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(104, 98, 89);
  const dedLines = doc.splitTextToSize(profile.dedication || '', maxWidth - 80);
  doc.text(dedLines, pageWidth / 2, 350, { align: 'center' });

  const answeredCount = new Set(recordings.map((r) => r.questionId)).size;
  doc.setFontSize(10);
  doc.text(
    `${answeredCount} van de ${LIFE_QUESTIONS.length} vragen beantwoord  ·  ${recordings.length} stemopnames  ·  ${photos.length} foto's`,
    pageWidth / 2,
    pageHeight - 100,
    { align: 'center' },
  );

  // Levenslijn
  if (timeline.length > 0) {
    doc.addPage();
    y = margin;
    doc.setFont('times', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(140, 59, 74);
    doc.text('Levenslijn', margin, y);
    y += 30;

    const sortedTimeline = [...timeline].sort((a, b) => a.year - b.year);
    for (const item of sortedTimeline) {
      ensureSpace(64);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(12);
      doc.setTextColor(31, 29, 26);
      doc.text(`${item.year} — ${item.title}`, margin, y);
      y += 16;
      if (item.description) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10.5);
        doc.setTextColor(80, 74, 67);
        const lines = doc.splitTextToSize(item.description, maxWidth);
        doc.text(lines, margin, y);
        y += lines.length * 14 + 10;
      } else {
        y += 8;
      }
    }
  }

  // Hoofdstukken per categorie
  for (const cat of CATEGORIES) {
    const catQuestions = LIFE_QUESTIONS.filter((q) => q.categoryId === cat.id);
    doc.addPage();
    y = margin;

    doc.setFont('times', 'bold');
    doc.setFontSize(22);
    doc.setTextColor(140, 59, 74);
    doc.text(`Hoofdstuk ${cat.episodeNumber}: ${cat.title}`, margin, y);
    y += 18;
    doc.setFont('times', 'italic');
    doc.setFontSize(11);
    doc.setTextColor(104, 98, 89);
    doc.text(cat.subtitle, margin, y);
    y += 28;

    for (const q of catQuestions) {
      const qRecs = recordings.filter((r) => r.questionId === q.id);
      const qPhotos = photos.filter((p) => p.questionId === q.id);

      ensureSpace(80);
      doc.setFont('times', 'bold');
      doc.setFontSize(13);
      doc.setTextColor(31, 29, 26);
      const qLines = doc.splitTextToSize(`V${q.id}. ${q.prompt}`, maxWidth);
      doc.text(qLines, margin, y);
      y += qLines.length * 16 + 6;

      if (qRecs.length === 0) {
        doc.setFont('helvetica', 'italic');
        doc.setFontSize(10);
        doc.setTextColor(140, 134, 125);
        doc.text('In afwachting van deze stemopname.', margin, y);
        y += 22;
      } else {
        for (const rec of qRecs) {
          ensureSpace(48);
          doc.setFont('helvetica', 'bold');
          doc.setFontSize(10.5);
          doc.setTextColor(62, 107, 88);
          doc.text(`${rec.title} (${formatDuration(rec.durationSec)})`, margin, y);
          y += 14;

          const bodyText = rec.transcript?.trim()
            ? rec.transcript.trim()
            : rec.notes?.trim()
              ? rec.notes.trim()
              : 'Stemopname bewaard (transcriptie volgt nog).';

          doc.setFont('helvetica', 'normal');
          doc.setFontSize(10.5);
          doc.setTextColor(45, 42, 38);
          const bodyLines = doc.splitTextToSize(bodyText, maxWidth);
          for (const line of bodyLines) {
            ensureSpace(16);
            doc.text(line, margin, y);
            y += 14;
          }
          y += 10;
        }
      }

      for (const photo of qPhotos) {
        try {
          const blob = await getPhotoBlob(photo.localBlobKey);
          if (blob) {
            const dataUrl = await blobToDataUrl(blob);
            if (dataUrl) {
              ensureSpace(170);
              const format = blob.type.includes('png') ? 'PNG' : 'JPEG';
              doc.addImage(dataUrl, format, margin, y, 180, 135, undefined, 'MEDIUM');
              y += 148;
              doc.setFont('helvetica', 'italic');
              doc.setFontSize(9.5);
              doc.setTextColor(104, 98, 89);
              doc.text(`${photo.year ? `${photo.year} · ` : ''}${photo.caption || 'Familiefoto'}`, margin, y);
              y += 18;
            }
          }
        } catch {
          // Onleesbare foto overslaan bij PDF-opbouw
        }
      }

      y += 8;
    }
  }

  return doc.output('blob');
}

export async function generateFamilyArchiveZip(
  profile: LegacyArchiveProfile,
  recordings: VoiceRecording[],
  photos: MemoryPhoto[],
  timeline: TimelineMilestone[],
  onProgress?: (msg: string) => void,
): Promise<Blob> {
  const zip = new JSZip();
  const audioFolder = zip.folder('Audio');
  const photoFolder = zip.folder('Fotos');
  const transcriptFolder = zip.folder('Transcripties');

  onProgress?.('Stemopnames verpakken...');
  for (let i = 0; i < recordings.length; i++) {
    const rec = recordings[i];
    const q = LIFE_QUESTIONS.find((item) => item.id === rec.questionId);
    const baseName = `V${String(rec.questionId).padStart(3, '0')}_${safeSlug(rec.title)}_${i + 1}`;

    const audioBlob = await getAudioBlob(rec.localBlobKey);
    if (audioBlob && audioFolder) {
      const ext = rec.mimeType.includes('mp4')
        ? 'm4a'
        : rec.mimeType.includes('ogg')
          ? 'ogg'
          : rec.mimeType.includes('wav')
            ? 'wav'
            : 'webm';
      audioFolder.file(`${baseName}.${ext}`, audioBlob);
    }

    if (transcriptFolder) {
      const content = [
        `Vraag ${rec.questionId}: ${q?.prompt ?? ''}`,
        `Opname: ${rec.title}`,
        `Duur: ${formatDuration(rec.durationSec)}`,
        `Opgenomen op: ${new Date(rec.createdAtMs).toLocaleDateString('nl-NL')}`,
        '',
        '--- Transcriptie ---',
        rec.transcript || '(Nog geen transcriptie gemaakt)',
        '',
        rec.notes ? `--- Notities ---\n${rec.notes}` : '',
      ]
        .filter(Boolean)
        .join('\n');
      transcriptFolder.file(`${baseName}.txt`, content);
    }
  }

  onProgress?.('Familiefoto’s verpakken...');
  for (let i = 0; i < photos.length; i++) {
    const photo = photos[i];
    const blob = await getPhotoBlob(photo.localBlobKey);
    if (blob && photoFolder) {
      const ext = blob.type.includes('png') ? 'png' : 'jpg';
      photoFolder.file(`V${String(photo.questionId).padStart(3, '0')}_foto_${i + 1}.${ext}`, blob);
    }
  }

  onProgress?.('Levenslijn opslaan...');
  zip.file(
    'Levenslijn.json',
    JSON.stringify(
      {
        motherName: profile.motherName,
        birthYear: profile.birthYear,
        bookTitle: profile.bookTitle,
        exportedAt: new Date().toISOString(),
        milestones: [...timeline].sort((a, b) => a.year - b.year),
      },
      null,
      2,
    ),
  );

  onProgress?.('PDF Herinneringsboek genereren...');
  const pdfBlob = await generateMemoryBookPdf(profile, recordings, photos, timeline);
  zip.file(`${safeSlug(profile.bookTitle || 'Herinneringsboek')}.pdf`, pdfBlob);

  onProgress?.('Archief comprimeren...');
  return zip.generateAsync({ type: 'blob' });
}
