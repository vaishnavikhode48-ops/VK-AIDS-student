import { ChangeEvent, FormEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  ImagePlus,
  Info,
  KeyRound,
  Lock,
  Trash2,
  X,
} from 'lucide-react';
import { HoldingOption, ItemType } from '../types';
import { CATEGORIES, LOCATIONS } from '../lib/constants';
import { getTodayDateInput, resizeImageToJpegBase64 } from '../lib/utils';
import { api } from '../lib/api';

interface ReportFormModalProps {
  initialType: ItemType;
  studentId: string;
  onClose: () => void;
  onSuccess: () => Promise<void>;
}

export function ReportFormModal({
  initialType,
  studentId,
  onClose,
  onSuccess,
}: ReportFormModalProps) {
  const [type, setType] = useState<ItemType>(initialType);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<string>(CATEGORIES[0]);
  const [location, setLocation] = useState<string>(LOCATIONS[0]);
  const [date, setDate] = useState<string>(getTodayDateInput());
  const [description, setDescription] = useState('');

  // Photo state
  const [imageBase64, setImageBase64] = useState('');
  const [imagePreview, setImagePreview] = useState('');
  const [imageSizeKb, setImageSizeKb] = useState<number>(0);
  const [imageProcessing, setImageProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Found-item custody state
  const [holding, setHolding] = useState<HoldingOption>('with_me');
  const [place, setPlace] = useState('');
  const [department, setDepartment] = useState('');

  // Contact & verification
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [pin, setPin] = useState('');
  const [campusCode, setCampusCode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [onClose, submitting]);

  const handlePhotoChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setImageProcessing(true);
    try {
      const processed = await resizeImageToJpegBase64(file);
      setImageBase64(processed.base64);
      setImagePreview(processed.previewUrl);
      setImageSizeKb(Math.max(1, Math.round(processed.sizeBytes / 1024)));
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not process the selected photo.');
    } finally {
      setImageProcessing(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const clearPhoto = () => {
    setImageBase64('');
    setImagePreview('');
    setImageSizeKb(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanTitle = title.trim();
    const cleanDesc = description.trim();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanPhone = phone.replace(/\s+/g, '');
    const cleanPin = pin.trim();
    const cleanCode = campusCode.trim();
    const cleanPlace = place.trim();
    const cleanDept = department.trim();

    if (!cleanTitle) {
      setError('Enter a short title for the item.');
      return;
    }
    if (!date) {
      setError('Choose the date the item was lost or found.');
      return;
    }
    if (!cleanDesc) {
      setError('Add a helpful description so others can recognize it.');
      return;
    }
    if (type === 'found' && !imageBase64) {
      setError('A photo is required for found items.');
      return;
    }
    if (type === 'found' && holding === 'submitted' && (!cleanPlace || !cleanDept)) {
      setError('Enter the place and department where you submitted the item.');
      return;
    }
    if (!cleanName) {
      setError('Enter your name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (cleanPhone && !/^\d{10}$/.test(cleanPhone)) {
      setError('Phone number must be exactly 10 digits (or leave it empty).');
      return;
    }
    if (!/^\d{4}$/.test(cleanPin)) {
      setError('Set a 4-digit PIN so you can mark this item as returned later.');
      return;
    }
    if (!cleanCode) {
      setError('Enter the campus code to submit this report.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.create(studentId, {
        code: cleanCode,
        type,
        title: cleanTitle,
        category,
        description: cleanDesc,
        location,
        date,
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
        pin: cleanPin,
        image: imageBase64,
        holding: type === 'found' ? holding : '',
        place: type === 'found' && holding === 'submitted' ? cleanPlace : '',
        department: type === 'found' && holding === 'submitted' ? cleanDept : '',
      });

      if (!res.ok) {
        setError(res.error || 'Could not submit your report. Please check your details and try again.');
        return;
      }

      await onSuccess();
    } catch {
      setError('Could not submit your report. Your form data has been kept so you can retry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#1C2A36]/55 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-form-title"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="animate-modal-in glass-modal w-full sm:max-w-xl max-h-[94vh] sm:max-h-[90vh] rounded-t-3xl sm:rounded-3xl shadow-float flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-[#1C2A36]/8 bg-white/95 shrink-0">
          <h2 id="report-form-title" className="text-lg font-bold text-[#1C2A36]">
            {type === 'lost' ? 'Report a lost item' : 'Post a found item'}
          </h2>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Close form"
            className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-2xl text-[#4E6273] hover:bg-[#ECF2F6] transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Form */}
        <form onSubmit={handleSubmit} noValidate className="flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6 space-y-5">
          {/* Lost / Found Toggle */}
          <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-[#E8EEF3]" role="group" aria-label="Report type">
            <button
              type="button"
              disabled={submitting}
              onClick={() => setType('lost')}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                type === 'lost'
                  ? 'bg-[#3B5F7A] text-white shadow-sm'
                  : 'text-[#4E6273] hover:text-[#1C2A36]'
              }`}
            >
              I Lost
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setType('found')}
              className={`min-h-[44px] rounded-xl text-sm font-semibold transition-all cursor-pointer ${
                type === 'found'
                  ? 'bg-[#D66A4F] text-white shadow-sm'
                  : 'text-[#4E6273] hover:text-[#1C2A36]'
              }`}
            >
              I Found
            </button>
          </div>

          {/* Item Details */}
          <div className="space-y-4">
            <div>
              <label htmlFor="rf-title" className="block text-sm font-medium text-[#1C2A36] mb-1.5">
                Item title <span className="text-[#C0392B]">*</span>
              </label>
              <input
                id="rf-title"
                type="text"
                placeholder={type === 'lost' ? 'e.g. Black Sony headphones' : 'e.g. Silver college ID holder'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                disabled={submitting}
                maxLength={120}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="rf-category" className="block text-sm font-medium text-[#1C2A36] mb-1.5">
                  Category <span className="text-[#C0392B]">*</span>
                </label>
                <select
                  id="rf-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="rf-location" className="block text-sm font-medium text-[#1C2A36] mb-1.5">
                  Location <span className="text-[#C0392B]">*</span>
                </label>
                <select
                  id="rf-location"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] px-3.5 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
                >
                  {LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="rf-date" className="block text-sm font-medium text-[#1C2A36] mb-1.5">
                Date {type === 'lost' ? 'lost' : 'found'} <span className="text-[#C0392B]">*</span>
              </label>
              <input
                id="rf-date"
                type="date"
                value={date}
                max={getTodayDateInput()}
                onChange={(e) => setDate(e.target.value)}
                disabled={submitting}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
              />
            </div>

            <div>
              <label htmlFor="rf-desc" className="block text-sm font-medium text-[#1C2A36] mb-1.5">
                Description <span className="text-[#C0392B]">*</span>
              </label>
              <textarea
                id="rf-desc"
                rows={3}
                placeholder="Color, brand, stickers, unique marks, or exact spot…"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                disabled={submitting}
                maxLength={500}
                className="w-full px-4 py-3 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white resize-none"
              />
            </div>
          </div>

          {/* Photo Upload */}
          <div>
            <span className="block text-sm font-medium text-[#1C2A36] mb-1.5">
              Photo{' '}
              {type === 'found' ? (
                <span className="text-[#C0392B]">* (required for found items)</span>
              ) : (
                <span className="text-[#64748B] font-normal">(optional)</span>
              )}
            </span>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              disabled={submitting || imageProcessing}
              className="hidden"
              id="rf-photo-input"
            />

            {imagePreview ? (
              <div className="relative rounded-2xl overflow-hidden bg-[#E8EEF3]">
                <img
                  src={imagePreview}
                  alt="Selected item preview"
                  className="w-full max-h-60 object-cover"
                />
                <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-[#1C2A36]/85 text-white text-xs">
                  <span className="tabular-nums">Resized JPEG · {imageSizeKb} KB</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => fileInputRef.current?.click()}
                      className="min-h-[34px] px-2.5 rounded-lg hover:bg-white/15 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      <span>Replace</span>
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={clearPhoto}
                      className="min-h-[34px] px-2.5 rounded-lg hover:bg-white/15 text-[#FECACA] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <label
                htmlFor="rf-photo-input"
                className={`flex flex-col items-center justify-center gap-1.5 min-h-[112px] rounded-2xl border-2 border-dashed transition-colors cursor-pointer px-4 text-center ${
                  type === 'found'
                    ? 'border-[#E07A5F]/50 bg-[#FDF1ED]/60 hover:bg-[#FDF1ED]'
                    : 'border-[#4C7594]/35 bg-[#ECF2F6]/60 hover:bg-[#ECF2F6]'
                }`}
              >
                <ImagePlus className={`w-6 h-6 ${type === 'found' ? 'text-[#C25A3F]' : 'text-[#3B5F7A]'}`} />
                <span className="text-sm font-medium text-[#1C2A36]">
                  {imageProcessing ? 'Preparing photo…' : 'Tap to upload or take a photo'}
                </span>
                <span className="text-xs text-[#64748B]">
                  Automatically resized to max 800px JPEG
                </span>
              </label>
            )}
          </div>

          {/* Found item custody */}
          {type === 'found' && (
            <div className="rounded-2xl bg-[#FDF1ED] p-4 space-y-3.5">
              <span className="block text-sm font-semibold text-[#1C2A36]">
                Is it with you or submitted somewhere?
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setHolding('with_me')}
                  className={`min-h-[44px] px-4 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                    holding === 'with_me'
                      ? 'bg-[#D66A4F] text-white border-[#D66A4F]'
                      : 'bg-white text-[#1C2A36] border-[#1C2A36]/12 hover:bg-[#FFF8F6]'
                  }`}
                >
                  With me
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => setHolding('submitted')}
                  className={`min-h-[44px] px-4 rounded-xl text-sm font-medium border transition-colors cursor-pointer ${
                    holding === 'submitted'
                      ? 'bg-[#D66A4F] text-white border-[#D66A4F]'
                      : 'bg-white text-[#1C2A36] border-[#1C2A36]/12 hover:bg-[#FFF8F6]'
                  }`}
                >
                  Submitted somewhere
                </button>
              </div>

              {holding === 'submitted' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label htmlFor="rf-place" className="block text-xs font-medium text-[#1C2A36] mb-1">
                      Place / desk <span className="text-[#C0392B]">*</span>
                    </label>
                    <input
                      id="rf-place"
                      type="text"
                      placeholder="e.g. Reception Room 101"
                      value={place}
                      onChange={(e) => setPlace(e.target.value)}
                      disabled={submitting}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#E07A5F]"
                    />
                  </div>
                  <div>
                    <label htmlFor="rf-dept" className="block text-xs font-medium text-[#1C2A36] mb-1">
                      Department <span className="text-[#C0392B]">*</span>
                    </label>
                    <input
                      id="rf-dept"
                      type="text"
                      placeholder="e.g. Security Office"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                      disabled={submitting}
                      className="w-full min-h-[44px] px-3.5 rounded-xl bg-white text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#E07A5F]"
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Contact Info */}
          <div className="space-y-3.5 pt-2 border-t border-[#1C2A36]/8">
            <div className="flex items-start gap-2.5 rounded-2xl bg-[#ECF2F6] px-3.5 py-3 text-xs text-[#2C4A61] leading-relaxed">
              <Info className="w-4 h-4 shrink-0 mt-0.5 text-[#3B5F7A]" />
              <span>
                Your <strong>name, email, and phone number</strong> will be visible to logged-in
                students so they can contact you about this item.
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="rf-name" className="block text-sm font-medium text-[#1C2A36] mb-1.5">
                  Your name <span className="text-[#C0392B]">*</span>
                </label>
                <input
                  id="rf-name"
                  type="text"
                  placeholder="Full name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="rf-phone" className="block text-sm font-medium text-[#1C2A36] mb-1.5">
                  Phone <span className="text-[#64748B] font-normal">(optional)</span>
                </label>
                <input
                  id="rf-phone"
                  type="tel"
                  inputMode="numeric"
                  placeholder="10 digits"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  disabled={submitting}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] tabular-nums border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label htmlFor="rf-email" className="block text-sm font-medium text-[#1C2A36] mb-1.5">
                Email <span className="text-[#C0392B]">*</span>
              </label>
              <input
                id="rf-email"
                type="email"
                placeholder="you@college.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
                className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label htmlFor="rf-pin" className="text-sm font-medium text-[#1C2A36] mb-1.5 flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-[#4C7594]" />
                  <span>4-digit PIN <span className="text-[#C0392B]">*</span></span>
                </label>
                <input
                  id="rf-pin"
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  placeholder="Used to mark returned"
                  value={pin}
                  onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  disabled={submitting}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] tracking-[0.2em] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
                />
              </div>

              <div>
                <label htmlFor="rf-code" className="text-sm font-medium text-[#1C2A36] mb-1.5 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#4C7594]" />
                  <span>Campus code <span className="text-[#C0392B]">*</span></span>
                </label>
                <input
                  id="rf-code"
                  type="password"
                  autoComplete="off"
                  placeholder="Enter campus code"
                  value={campusCode}
                  onChange={(e) => setCampusCode(e.target.value)}
                  disabled={submitting}
                  className="w-full min-h-[46px] px-4 rounded-2xl bg-[#F6F8FA] text-sm text-[#1C2A36] border border-[#1C2A36]/12 focus:outline-none focus:ring-2 focus:ring-[#4C7594] focus:bg-white"
                />
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-2xl bg-[#FDECEC] text-[#A9261C] px-4 py-3 text-sm leading-snug"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Footer Buttons */}
          <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2.5">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="min-h-[48px] px-5 rounded-2xl bg-[#EDF2F6] hover:bg-[#E1E9EF] text-[#4E6273] text-sm font-semibold transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || imageProcessing}
              className={`min-h-[48px] px-6 rounded-2xl text-white text-sm font-semibold transition-all cursor-pointer disabled:opacity-60 ${
                type === 'lost'
                  ? 'bg-[#3B5F7A] hover:bg-[#2F4E66]'
                  : 'bg-[#D66A4F] hover:bg-[#C25A3F]'
              }`}
            >
              {submitting ? 'Submitting…' : type === 'lost' ? 'Post lost item' : 'Post found item'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
