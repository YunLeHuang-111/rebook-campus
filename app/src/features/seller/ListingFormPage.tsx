import { useEffect, useMemo, useRef, useState, type ChangeEvent } from 'react';
import type {
  ChapterCondition, ChapterDisclosure, CourseUseInput, DraftInput, ExercisesLevel, HighlightingLevel, Listing, NotesLevel, PageDeps, Semester,
} from '../../contracts';
import { paths } from '../../contracts';
import {
  BookCover, Button, DEPARTMENT_OPTIONS, ErrorState, Icon, LoadingState, MockNotice, SEMESTER_LABEL, SelectField, TextField,
} from '../../ui';
import { validateForPublish, type PublishErrors } from './validation';
import { MAX_UPLOAD_BYTES, compressImage } from './imageCompress';
import './seller.css';
import { t, tr } from '../../i18n';

/**
 * Listing editor (Figma 07 · Sell a book), persisted through the catalog service.
 * 延伸欄位：老師用書紀錄（可多筆、同版次）、逐章書況、其他瑕疵。草稿可不完整；按 Preview 才跑發布驗證。
 */
export interface ListingFormPageProps extends PageDeps {
  search?: string;
  /** /sell/:draftId/edit（5 號 paths.editDraft）；舊連結 /sell?draftId= 仍可用 */
  draftId?: string;
}

// 原始圖最大 15 MB；存下來的是壓縮後的 JPEG（imageCompress.ts）
const COVER_SIZE = { maxSide: 1600, maxBytes: 400 * 1024 };
/** 存好已刊登的書後，書本頁顯示一次「已更新」 */
export const LISTING_UPDATED_KEY = 'rebook.listing.updated';
const CHAPTER_PHOTO_SIZE = { maxSide: 1400, maxBytes: 180 * 1024 };
const MAX_UPLOAD_MB = MAX_UPLOAD_BYTES / 1024 / 1024;

interface CourseRow { key: string; id: string; department: string; teacherName: string; courseName: string; academicYear: string; semester: '' | Semester; sourceNote: string }
interface ChapterRowForm { key: string; chapterNumber: string; chapterTitle: string; highlighting: HighlightingLevel; exercises: ExercisesLevel; notes: NotesLevel; noteText: string; photoUrls: string[] }
interface Form {
  title: string; author: string; edition: string; price: string; description: string; coverUrl: string;
  courses: CourseRow[]; disclosure: ChapterDisclosure; totalChapters: string; chapters: ChapterRowForm[];
  noKnownDefects: boolean; defectsText: string;
}

let keySeq = 0;
const k = () => `k${++keySeq}`;
const newCourse = (): CourseRow => ({ key: k(), id: `cu-${Date.now().toString(36)}-${keySeq}`, department: '', teacherName: '', courseName: '', academicYear: '', semester: '', sourceNote: '' });
const newChapter = (n: number | ''): ChapterRowForm => ({ key: k(), chapterNumber: n === '' ? '' : String(n), chapterTitle: '', highlighting: 'none', exercises: 'blank', notes: 'none', noteText: '', photoUrls: [] });

const EMPTY: Form = {
  title: '', author: '', edition: '', price: '', description: '', coverUrl: '',
  courses: [newCourse()], disclosure: 'unknown', totalChapters: '', chapters: [], noKnownDefects: false, defectsText: '',
};

function fromListing(l: Listing): Form {
  const noKnown = l.noKnownDefects;
  return {
    title: l.title, author: l.author, edition: l.edition, price: l.priceTwd ? String(l.priceTwd) : '', description: l.description, coverUrl: l.coverUrl ?? '',
    courses: l.courseUses.length ? l.courseUses.map((u) => ({
      key: k(), id: u.id, department: u.department ?? '', teacherName: u.teacherName, courseName: u.courseName,
      academicYear: String(u.academicYear ?? ''), semester: u.semester ?? '', sourceNote: u.sourceNote,
    })) : [newCourse()],
    disclosure: l.chapterDisclosure, totalChapters: l.totalChapters ? String(l.totalChapters) : '',
    chapters: l.chapterConditions.map((c) => ({ key: k(), chapterNumber: String(c.chapterNumber), chapterTitle: c.chapterTitle, highlighting: c.highlighting, exercises: c.exercises, notes: c.notes, noteText: c.noteText, photoUrls: c.photoUrls })),
    noKnownDefects: noKnown, defectsText: noKnown ? '' : l.defects.join('\n'),
  };
}

const intOrNaN = (s: string) => (/^\d+$/.test(s.trim()) ? Number(s.trim()) : NaN);

function toDraftInput(f: Form, id?: string): DraftInput {
  const edition = f.edition.trim();
  // 草稿可不完整：未填的學年度／學期存 null（5 號契約）；id 由服務決定是否沿用
  const courseUses: CourseUseInput[] = f.courses
    .filter((c) => c.teacherName.trim() || c.courseName.trim() || c.academicYear.trim() || c.semester || c.department)
    .map((c) => {
      const year = intOrNaN(c.academicYear);
      return {
        id: c.id, teacherName: c.teacherName.trim(), courseName: c.courseName.trim(), academicYear: Number.isNaN(year) ? null : year,
        semester: c.semester || null, sourceNote: c.sourceNote.trim(),
        ...(c.department ? { department: c.department } : {}),
      };
    });
  const chapterConditions: ChapterCondition[] = f.chapters.map((c) => ({
    chapterNumber: intOrNaN(c.chapterNumber), chapterTitle: c.chapterTitle.trim(), highlighting: c.highlighting, exercises: c.exercises,
    notes: c.notes, noteText: c.noteText.trim(), photoUrls: c.photoUrls,
  }));
  const total = intOrNaN(f.totalChapters);
  return {
    ...(id ? { id } : {}),
    title: f.title.trim(), author: f.author.trim(), edition, priceTwd: Number.isNaN(intOrNaN(f.price)) ? null : intOrNaN(f.price),
    description: f.description.trim(), coverUrl: f.coverUrl || null,
    courseUses, chapterConditions, chapterDisclosure: f.disclosure, totalChapters: Number.isNaN(total) ? null : total,
    defects: f.noKnownDefects ? [] : f.defectsText.split('\n').map((d) => d.trim()).filter(Boolean),
    noKnownDefects: f.noKnownDefects,
  };
}

/** Validate exactly what will be saved (same rules for preview and publish). */
function validateForm(f: Form): PublishErrors {
  const d = toDraftInput(f);
  const year = (s: string) => (Number.isNaN(intOrNaN(s)) ? null : intOrNaN(s));
  return validateForPublish({
    ...d,
    // 驗證每一列（包含空白列），而不是只驗證有填的列，讓錯誤訊息對得到畫面上的 course.{i}
    courseUses: f.courses.map((c) => ({
      id: c.id, teacherName: c.teacherName, courseName: c.courseName, academicYear: year(c.academicYear),
      semester: c.semester || null, edition: d.edition, sourceType: 'sellerReported' as const, sourceNote: c.sourceNote,
    })),
  });
}

export function ListingFormPage({ services, navigate, search = '', draftId: routeDraftId }: ListingFormPageProps) {
  const draftId = useMemo(() => routeDraftId ?? new URLSearchParams(search).get('draftId') ?? undefined, [routeDraftId, search]);
  const [form, setForm] = useState<Form>(EMPTY);
  const [revision, setRevision] = useState<number>();
  const [loading, setLoading] = useState(Boolean(draftId));
  /** 4 號 2026-12-05：編輯已刊登的書（直接更新，不用再付上架費） */
  const [published, setPublished] = useState(false);
  const [loadError, setLoadError] = useState<{ message: string; code: string }>();
  const [errors, setErrors] = useState<PublishErrors>({});
  const [saving, setSaving] = useState<'draft' | 'preview' | null>(null);
  const [notice, setNotice] = useState<string>();
  const [serverError, setServerError] = useState<string>();
  const [coverError, setCoverError] = useState<string>();
  const [chapterPhotoErrors, setChapterPhotoErrors] = useState<Record<number, string>>({});
  const summaryRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!draftId) return;
    let alive = true;
    services.catalog.getListing(draftId).then((r) => {
      if (!alive) return;
      setLoading(false);
      if (!r.ok) { setLoadError(r.error); return; }
      if (r.data.publicationStatus === 'unlisted') { setLoadError({ code: 'CONFLICT', message: t('This book is unlisted. Relist it from My profile before editing.') }); return; }
      if (r.data.publicationStatus === 'published') {
        if (!services.catalog.updatePublishedListing) { setLoadError({ code: 'CONFLICT', message: t('This listing is already published and cannot be edited here.') }); return; }
        if (r.data.tradeStatus === 'sold') { setLoadError({ code: 'CONFLICT', message: t('This book is sold, so its details can’t be changed.') }); return; }
        setPublished(true);
      }
      setForm(fromListing(r.data));
      setRevision(r.data.revision);
    });
    return () => { alive = false; };
  }, [services, draftId]);

  const set = <K extends keyof Form>(key: K, v: Form[K]) => setForm((f) => ({ ...f, [key]: v }));
  const setCourse = (i: number, patch: Partial<CourseRow>) => setForm((f) => ({ ...f, courses: f.courses.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));
  const setChapter = (i: number, patch: Partial<ChapterRowForm>) => setForm((f) => ({ ...f, chapters: f.chapters.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));

  async function onCover(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) { setCoverError(t('Choose an image file.')); return; }
    if (file.size > MAX_UPLOAD_BYTES) { setCoverError(t('Image is too large (max {n} MB).', { n: MAX_UPLOAD_MB })); return; }
    try {
      const url = await compressImage(file, COVER_SIZE);
      setCoverError(undefined);
      set('coverUrl', url);
    } catch {
      setCoverError(t('Could not read this image.'));
    }
  }

  async function onChapterPhotos(index: number, e: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (!files.length) return;
    const chapter = form.chapters[index];
    if (!chapter) return;
    const remaining = 5 - chapter.photoUrls.length;
    if (files.length > remaining) {
      setChapterPhotoErrors((all) => ({ ...all, [index]: t(remaining === 1 ? 'You can add {n} more photo to this chapter.' : 'You can add {n} more photos to this chapter.', { n: remaining }) }));
      return;
    }
    const invalid = files.find((file) => !file.type.startsWith('image/') || file.size > MAX_UPLOAD_BYTES);
    if (invalid) {
      setChapterPhotoErrors((all) => ({ ...all, [index]: invalid.type.startsWith('image/') ? t('Each chapter photo must be {n} MB or smaller.', { n: MAX_UPLOAD_MB }) : t('Choose image files only.') }));
      return;
    }
    try {
      const urls = await Promise.all(files.map((file) => compressImage(file, CHAPTER_PHOTO_SIZE)));
      setChapterPhotoErrors((all) => { const next = { ...all }; delete next[index]; return next; });
      setChapter(index, { photoUrls: [...chapter.photoUrls, ...urls] });
    } catch {
      setChapterPhotoErrors((all) => ({ ...all, [index]: t('Could not read one of the photos.') }));
    }
  }

  /** 已刊登的書：先跑完整檢查，再直接更新；成功後回到書本頁 */
  async function saveChanges() {
    if (saving || !draftId || revision === undefined || !services.catalog.updatePublishedListing) return;
    setServerError(undefined);
    setNotice(undefined);
    const e = validateForm(form);
    setErrors(e);
    if (Object.keys(e).length) { requestAnimationFrame(() => summaryRef.current?.focus()); return; }
    setSaving('preview');
    const r = await services.catalog.updatePublishedListing(draftId, toDraftInput(form, draftId), revision);
    setSaving(null);
    if (!r.ok) { setServerError(`${r.error.message} (${r.error.code})`); return; }
    setRevision(r.data.revision);
    try { sessionStorage.setItem(LISTING_UPDATED_KEY, r.data.id); } catch { /* ignore */ }
    navigate(`/books/${encodeURIComponent(r.data.id)}`);
  }

  async function save(kind: 'draft' | 'preview') {
    if (saving) return;
    setServerError(undefined);
    setNotice(undefined);
    if (kind === 'preview') {
      const e = validateForm(form);
      setErrors(e);
      if (Object.keys(e).length) {
        requestAnimationFrame(() => summaryRef.current?.focus());
        return;
      }
    }
    setSaving(kind);
    const r = await services.catalog.saveDraft(toDraftInput(form, draftId), revision);
    setSaving(null);
    if (!r.ok) { setServerError(`${r.error.message} (${r.error.code})`); return; }
    setRevision(r.data.revision);
    if (kind === 'preview') navigate(`/sell/${encodeURIComponent(r.data.id)}/preview`);
    else if (!draftId) navigate(paths.editDraft(r.data.id));
    else setNotice(t('Draft saved · revision {n}', { n: r.data.revision }));
  }

  if (loading) return <div className="proto-page"><LoadingState label="Loading draft…" /></div>;
  if (loadError) {
    return (
      <div className="proto-page">
        <ErrorState title={published ? 'Can’t edit this book' : 'Can’t open this draft'} message={loadError.message} code={loadError.code} actionLabel="Start a new listing" onAction={() => navigate('/sell')} />
      </div>
    );
  }

  const errorList = Object.values(errors);
  const err = (key: string) => errors[key];

  return (
    <div className="proto-page">
      <header className="proto-sell-header">
        <h1>{t(published ? 'Edit listed book' : draftId ? 'Edit draft' : 'Sell a book')}</h1>
        <Icon name="book" size={30} />
      </header>
      <p className="proto-sub">{t('Your next chapter starts with someone else.')}</p>

      {errorList.length > 0 && (
        <div className="proto-summary-errors" role="alert" tabIndex={-1} ref={summaryRef}>
          <p>{published
            ? t(errorList.length > 1 ? 'Fix {n} items before saving:' : 'Fix {n} item before saving:', { n: errorList.length })
            : t(errorList.length > 1 ? 'Fix {n} items before preview:' : 'Fix {n} item before preview:', { n: errorList.length })}</p>
          <ul>{[...new Set(errorList)].slice(0, 8).map((m) => <li key={m}>{tr(m)}</li>)}</ul>
        </div>
      )}

      <div className="proto-photos">
        <div className="proto-photos__preview"><BookCover title={form.title || t('New book')} coverUrl={form.coverUrl} size="md" /></div>
        <label className="proto-photos__add">
          <Icon name="plus" size={24} />
          <strong>{t(form.coverUrl ? 'Change cover photo' : 'Add cover photo')}</strong>
          <span className="proto-hint">{t('Cover & edition page · up to {n} MB, compressed automatically', { n: MAX_UPLOAD_MB })}</span>
          <input type="file" accept="image/*" className="sr-only" onChange={onCover} />
        </label>
      </div>
      {coverError && <p className="proto-error" role="alert">{coverError}</p>}

      {published && <p className="proto-meta-row" role="note"><Icon name="info" size={20} /> {t('Title, author and edition can’t be changed after listing. If they’re wrong, unlist this book and list it again.')}</p>}
      <TextField label="Book title" value={form.title} onChange={(v) => set('title', v)} maxLength={200} error={err('title')} disabled={published} />
      <div className="proto-two">
        <TextField label="Edition" value={form.edition} onChange={(v) => set('edition', v.replace(/[^\d]/g, ''))} placeholder="e.g. 8" inputMode="numeric" maxLength={100} error={err('edition')} hint="Arabic numerals only" disabled={published} />
        <TextField label="Price (NT$)" value={form.price} onChange={(v) => set('price', v.replace(/[^\d]/g, ''))} inputMode="numeric" placeholder="e.g. 900" maxLength={6} error={err('price')} hint="Book price, not the listing fee" />
      </div>
      <TextField label="Author (optional)" value={form.author} onChange={(v) => set('author', v)} maxLength={100} error={err('author')} disabled={published} />
      <div className="proto-textarea">
        <label htmlFor="sell-desc">{t('Description (optional)')}</label>
        <textarea id="sell-desc" value={form.description} maxLength={2000} onChange={(e) => set('description', e.target.value)} aria-invalid={err('description') ? true : undefined} />
        {err('description') && <p className="proto-error">{tr(err('description'))}</p>}
      </div>

      {/* 老師用書紀錄 */}
      <section className="proto-section" aria-labelledby="sell-course">
        <div className="proto-section__heading">
          <h2 id="sell-course">{t('Teacher & course use')}</h2>
          <span className="proto-hint">{form.courses.length}/10</span>
        </div>
        <p className="proto-hint">{t('Which teacher used this edition, in which ROC academic year and semester? You report this as the seller — buyers will see “Seller-reported”. Don’t guess.')}</p>
        {err('courseUses') && <p className="proto-error" role="alert">{tr(err('courseUses'))}</p>}
        {form.courses.map((c, i) => (
          <div className="proto-block" key={c.key}>
            <div className="proto-block__head">
              <p>{t('Course record {n}', { n: i + 1 })}</p>
              {form.courses.length > 1 && (
                <Button variant="text" onClick={() => set('courses', form.courses.filter((_, j) => j !== i))}>Remove</Button>
              )}
            </div>
            <SelectField label="Department" value={c.department} onChange={(v) => setCourse(i, { department: v })} placeholder="Not provided" options={DEPARTMENT_OPTIONS} />
            <TextField label="Teacher" value={c.teacherName} onChange={(v) => setCourse(i, { teacherName: v })} maxLength={100} error={err(`course.${i}.teacherName`)} />
            <TextField label="Course" value={c.courseName} onChange={(v) => setCourse(i, { courseName: v })} maxLength={100} error={err(`course.${i}.courseName`)} />
            <div className="proto-two">
              <TextField label="Academic year (ROC)" value={c.academicYear} onChange={(v) => setCourse(i, { academicYear: v.replace(/[^\d]/g, '') })} inputMode="numeric" placeholder="e.g. 115" maxLength={3} error={err(`course.${i}.academicYear`)} hint="Not the print year" />
              <SelectField label="Semester" value={c.semester} onChange={(v) => setCourse(i, { semester: v as Semester })} placeholder="Choose" options={(['first', 'second', 'fullYear', 'summer'] as Semester[]).map((s) => ({ value: s, label: SEMESTER_LABEL[s] }))} error={err(`course.${i}.semester`)} />
            </div>
            <TextField label="Source note (optional)" value={c.sourceNote} onChange={(v) => setCourse(i, { sourceNote: v })} maxLength={200} placeholder="e.g. listed on the syllabus" />
            <p className="proto-hint">{t('Edition: {edition} (always the same as this copy)', { edition: form.edition.trim() || t('— set the edition above') })}</p>
          </div>
        ))}
        {form.courses.length < 10 && <Button variant="secondary" icon="plus" onClick={() => set('courses', [...form.courses, newCourse()])}>Add another course record</Button>}
      </section>

      {/* 逐章書況 */}
      <section className="proto-section" aria-labelledby="sell-chapters">
        <div className="proto-section__heading">
          <h2 id="sell-chapters">{t('Chapter condition')}</h2>
          <a className="buyer-link" href="/condition-guide" onClick={(e) => { e.preventDefault(); navigate('/condition-guide'); }}>{t('Guide')}</a>
        </div>
        <div className="proto-two">
          <SelectField
            label="How much will you describe?" value={form.disclosure} onChange={(v) => set('disclosure', v as ChapterDisclosure)}
            options={[{ value: 'complete', label: 'Every chapter' }, { value: 'partial', label: 'Some chapters' }, { value: 'unknown', label: 'Not now' }]}
          />
          <TextField label="Total chapters" value={form.totalChapters} onChange={(v) => set('totalChapters', v.replace(/[^\d]/g, ''))} inputMode="numeric" maxLength={3} error={err('totalChapters')} hint={form.disclosure === 'complete' ? 'Required' : 'Optional'} />
        </div>
        {err('chapters') && <p className="proto-error" role="alert">{tr(err('chapters'))}</p>}
        <p className="proto-hint">{t('Chapters you don’t describe are shown to buyers as “Unknown”, never as clean.')}</p>
        {form.chapters.map((c, i) => (
          <div className="proto-block" key={c.key}>
            <div className="proto-block__head">
              <p>{t('Chapter {n}', { n: c.chapterNumber || '?' })}</p>
              <Button variant="text" onClick={() => set('chapters', form.chapters.filter((_, j) => j !== i))}>Remove</Button>
            </div>
            <div className="proto-two">
              <TextField label="Chapter no." value={c.chapterNumber} onChange={(v) => setChapter(i, { chapterNumber: v.replace(/[^\d]/g, '') })} inputMode="numeric" maxLength={3} error={err(`chapter.${i}.chapterNumber`)} />
              <TextField label="Title (optional)" value={c.chapterTitle} onChange={(v) => setChapter(i, { chapterTitle: v })} maxLength={100} error={err(`chapter.${i}.chapterTitle`)} />
            </div>
            <div className="proto-three">
              <SelectField label="Highlighting" value={c.highlighting} onChange={(v) => setChapter(i, { highlighting: v as HighlightingLevel })} options={[{ value: 'none', label: 'None' }, { value: 'some', label: 'Some' }, { value: 'heavy', label: 'Heavy' }]} />
              <SelectField label="Exercises" value={c.exercises} onChange={(v) => setChapter(i, { exercises: v as ExercisesLevel })} options={[{ value: 'blank', label: 'Blank' }, { value: 'partial', label: 'Partial' }, { value: 'completed', label: 'Answered' }]} />
              <SelectField label="Notes" value={c.notes} onChange={(v) => setChapter(i, { notes: v as NotesLevel })} options={[{ value: 'none', label: 'None' }, { value: 'some', label: 'Some' }, { value: 'heavy', label: 'Heavy' }]} />
            </div>
            <TextField label="Details (optional)" value={c.noteText} onChange={(v) => setChapter(i, { noteText: v })} maxLength={1000} error={err(`chapter.${i}.noteText`)} placeholder="e.g. pencil notes on 6 pages" />
          <div className="seller-photo-field">
            <label className="rb-button rb-button--secondary">
              {t('Add chapter photos ({n}/5)', { n: c.photoUrls.length })}
              <input className="sr-only" type="file" accept="image/*" multiple onChange={(e) => void onChapterPhotos(i, e)} />
            </label>
            {c.photoUrls.length > 0 && (
              <ul className="seller-photo-thumbs" aria-label={t('Chapter {n} photos', { n: c.chapterNumber || '?' })}>
                {c.photoUrls.map((url, photoIndex) => (
                  <li key={`${photoIndex}-${url.slice(-16)}`}>
                    <img src={url} alt={t('Chapter {n} condition {i}', { n: c.chapterNumber || '?', i: photoIndex + 1 })} />
                    <button type="button" aria-label={t('Remove chapter photo {i}', { i: photoIndex + 1 })} onClick={() => setChapter(i, { photoUrls: c.photoUrls.filter((_, j) => j !== photoIndex) })}>×</button>
                  </li>
                ))}
              </ul>
            )}
            {chapterPhotoErrors[i] && <p className="proto-error" role="alert">{chapterPhotoErrors[i]}</p>}
            <p className="proto-hint">{t('Up to 5 photos per chapter · up to {n} MB each, compressed automatically.', { n: MAX_UPLOAD_MB })}</p>
          </div>
          </div>
        ))}
        <div className="proto-row-actions">
          <Button variant="secondary" icon="plus" onClick={() => {
            const used = form.chapters.map((c) => intOrNaN(c.chapterNumber)).filter((n) => !Number.isNaN(n));
            set('chapters', [...form.chapters, newChapter(used.length ? Math.max(...used) + 1 : 1)]);
          }}>Add chapter</Button>
          {intOrNaN(form.totalChapters) > 0 && intOrNaN(form.totalChapters) <= 60 && (
            <Button variant="secondary" onClick={() => {
              const total = intOrNaN(form.totalChapters);
              const have = new Set(form.chapters.map((c) => intOrNaN(c.chapterNumber)));
              const add: ChapterRowForm[] = [];
              for (let n = 1; n <= total; n++) if (!have.has(n)) add.push(newChapter(n));
              set('chapters', [...form.chapters, ...add].sort((a, b) => (intOrNaN(a.chapterNumber) || 999) - (intOrNaN(b.chapterNumber) || 999)));
            }}>{t('Add chapters 1–{n}', { n: intOrNaN(form.totalChapters) })}</Button>
          )}
        </div>
      </section>

      <section className="proto-section" aria-labelledby="sell-defects">
        <h2 id="sell-defects">{t('Other defects')}</h2>
        <label className="proto-check">
          <input type="checkbox" checked={form.noKnownDefects} onChange={(e) => set('noKnownDefects', e.target.checked)} />
          {t('No known defects')}
        </label>
        {!form.noKnownDefects && (
          <div className="proto-textarea">
            <label htmlFor="sell-defects-text">{t('List defects, one per line')}</label>
            <textarea id="sell-defects-text" value={form.defectsText} onChange={(e) => set('defectsText', e.target.value)} placeholder={t('e.g. Cover corner bent')} aria-invalid={err('defects') ? true : undefined} />
          </div>
        )}
        {err('defects') && <p className="proto-error">{tr(err('defects'))}</p>}
        <p className="proto-meta-row"><Icon name="pin" size={20} /> {t('NCCU campus pickup · arrange in chat')}</p>
      </section>

      {published ? (
        <MockNotice title="Changes go live right away">
          <p>{t('You can change the price, photos, description, course records, chapter condition and defects. Your book stays listed and keeps its trade status. No new listing fee. Buyers who saved it or are chatting with you will see the new details.')}</p>
        </MockNotice>
      ) : (
        <MockNotice title="Publishing needs a listing fee">
          <p>{t('Preview checks your listing. It goes public only after the listing fee is paid (mock payment). The trade light is set later from your profile.')}</p>
        </MockNotice>
      )}

      <div className="proto-sticky-actions">
        {serverError && <p className="proto-error" role="alert">{tr(serverError)}</p>}
        {notice && <p className="proto-hint" role="status">{notice}</p>}
        <div className="proto-row-actions">
          {published ? (
            <>
              <Button variant="secondary" disabled={saving !== null} onClick={() => navigate(`/books/${encodeURIComponent(draftId ?? '')}`)}>Cancel</Button>
              <Button loading={saving === 'preview'} disabled={saving !== null} onClick={saveChanges}>Save changes</Button>
            </>
          ) : (
            <>
              <Button variant="secondary" loading={saving === 'draft'} disabled={saving !== null} onClick={() => save('draft')}>Save draft</Button>
              <Button loading={saving === 'preview'} disabled={saving !== null} onClick={() => save('preview')}>Preview listing</Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
