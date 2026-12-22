import React, { useEffect, useState } from 'react';
import {
  MessageSquare,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import type { Product, Testimonial, TestimonialComment } from '../data';
import {
  addTestimonial,
  addTestimonialComment,
  deleteTestimonial,
  deleteTestimonialComment,
  subscribeTestimonialComments,
  subscribeTestimonials,
} from '../firebase';
import { HoneyBearIcon } from './HoneyBear';

interface TestimonialSectionProps {
  products: Product[];
  isAdmin: boolean;
  adminDisplayName?: string;
  onNotify: (msg: string) => void;
}

interface CommentDrawerProps {
  testimonialId: string;
  isAdmin: boolean;
  defaultAuthorName: string;
  onNotify: (msg: string) => void;
}

const CommentThread: React.FC<CommentDrawerProps> = ({
  testimonialId,
  isAdmin,
  defaultAuthorName,
  onNotify,
}) => {
  const [comments, setComments] = useState<TestimonialComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [authorName, setAuthorName] = useState(defaultAuthorName);
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setLoading(true);
    const unsub = subscribeTestimonialComments(
      testimonialId,
      (items) => {
        setComments(items);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );
    return () => unsub();
  }, [testimonialId]);

  const handleSubmitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanName = authorName.trim();
    const cleanMsg = message.trim();
    if (!cleanName || !cleanMsg) {
      setErrorMsg('Isi nama dan komentar dulu ya.');
      return;
    }
    setSubmitting(true);
    try {
      await addTestimonialComment({
        testimonialId,
        authorName: cleanName,
        message: cleanMsg,
        isAdmin,
      });
      setMessage('');
      onNotify('Komentar tersimpan permanen! 💬');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengirim komentar.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-3 pt-3 border-t border-dashed border-[#ebd87e] space-y-3">
      {loading ? (
        <p className="text-xs font-semibold text-[#7a6b9e]">
          Memuat komentar...
        </p>
      ) : comments.length === 0 ? (
        <p className="text-xs text-[#7a6b9e]">
          Belum ada komentar. Jadilah yang pertama membalas!
        </p>
      ) : (
        <ul className="space-y-2">
          {comments.map((c) => (
            <li
              key={c.id}
              className={`rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] flex items-start justify-between gap-2 ${
                c.isAdmin
                  ? 'bg-[#fff3f8] border border-[#f5b4ce]'
                  : 'bg-[#fffdf0] border border-[#f0dc8a]'
              }`}
            >
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-bold text-[#2c2454]">
                    {c.authorName}
                  </span>
                  {c.isAdmin && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#ffe0ee] text-[#b82863] text-[10px] font-extrabold">
                      <ShieldCheck className="w-3 h-3" />
                      Admin Cwiyo
                    </span>
                  )}
                  <span className="text-[10px] text-[#7a6b9e]">
                    ·{' '}
                    {new Date(c.createdAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
                <p className="text-[#4a3f70] whitespace-pre-line break-words leading-relaxed">
                  {c.message}
                </p>
              </div>
              {isAdmin && (
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await deleteTestimonialComment(testimonialId, c.id);
                      onNotify('Komentar dihapus.');
                    } catch {
                      onNotify('Gagal menghapus komentar.');
                    }
                  }}
                  className="min-w-[28px] min-h-[28px] rounded-lg text-[#dc2626] hover:bg-[#ffe5ec] flex items-center justify-center shrink-0"
                  aria-label="Hapus komentar"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {errorMsg && (
        <p className="text-xs font-bold text-[#a32555]">{errorMsg}</p>
      )}

      <form onSubmit={handleSubmitComment} className="space-y-2">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            maxLength={40}
            placeholder="Namamu"
            className="min-h-[38px] px-3 rounded-xl bg-white border border-[#e6d5fb] text-xs font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
            required
          />
          <input
            type="text"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            maxLength={300}
            placeholder={
              isAdmin
                ? 'Tulis balasan sebagai Admin Cwiyo...'
                : 'Tulis komentar atau balasan...'
            }
            className="sm:col-span-2 min-h-[38px] px-3 rounded-xl bg-white border border-[#e6d5fb] text-xs font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
            required
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="min-h-[36px] px-4 rounded-full bg-gradient-to-r from-[#ff7ea8] to-[#9b7af5] hover:brightness-95 text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{submitting ? 'Mengirim...' : 'Kirim Komentar'}</span>
        </button>
      </form>
    </div>
  );
};

export const TestimonialSection: React.FC<TestimonialSectionProps> = ({
  products,
  isAdmin,
  adminDisplayName,
  onNotify,
}) => {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedIds, setExpandedIds] = useState<Record<string, boolean>>({});

  // Form state
  const [authorName, setAuthorName] = useState('');
  const [productName, setProductName] = useState('');
  const [rating, setRating] = useState(5);
  const [message, setMessage] = useState('');
  const [displayDate, setDisplayDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeTestimonials(
      (items) => {
        setTestimonials(items);
        setLoading(false);
      },
      () => {
        setLoading(false);
      },
    );
    return () => unsub();
  }, []);

  const toggleComments = (id: string) => {
    setExpandedIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!authorName.trim() || message.trim().length < 2) {
      setErrorMsg('Isi nama dan ulasan minimal 2 karakter ya.');
      return;
    }
    setSubmitting(true);
    try {
      await addTestimonial({
        authorName,
        productName: productName || undefined,
        rating,
        message,
        displayDate: isAdmin && displayDate ? displayDate : undefined,
      });
      setAuthorName('');
      setProductName('');
      setRating(5);
      setMessage('');
      setDisplayDate('');
      onNotify('Terima kasih! Testimoni kamu tersimpan permanen! 💗');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan testimoni.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section aria-label="Testimoni Pelanggan" className="space-y-5">
      {/* Header */}
      <div className="flex items-end justify-between gap-3 px-1">
        <div className="space-y-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#ffe8f2] border border-[#f5b4ce] text-[11px] font-extrabold tracking-wide text-[#a32555]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>TESTI & KOMENTAR</span>
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#2c2454]">
            Kata Pembeli Kedai Cwiyo 🌷
          </h2>
          <p className="text-sm text-[#4f4675] max-w-xl leading-relaxed">
            Semua testimoni dan komentar tersimpan permanen di server. Yuk
            bagikan pengalaman belanjamu di Kedai Cwiyo!
          </p>
        </div>

        <div className="shrink-0 cwiyo-float hidden sm:block">
          <HoneyBearIcon className="w-18 h-18 drop-shadow-sm" />
        </div>
      </div>

      {/* Write testimonial card */}
      <form
        onSubmit={handleSubmit}
        className="rounded-[26px] bg-gradient-to-br from-[#fffce8] via-white to-[#fff0f6] border-2 border-[#f0d677] shadow-[0_8px_22px_rgba(145,112,26,0.12)] p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-base sm:text-lg font-bold text-[#2c2454]">
            Tulis Testimoni Baru ✨
          </h3>
          <div
            className="flex items-center gap-1"
            role="radiogroup"
            aria-label="Pilih rating bintang"
          >
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                className="p-1 rounded-lg hover:scale-110 transition-transform"
                aria-label={`${star} bintang`}
                aria-checked={rating === star}
                role="radio"
              >
                <Star
                  className={`w-5 h-5 ${
                    star <= rating
                      ? 'fill-[#ffcf40] text-[#d99b0b]'
                      : 'text-[#d4c8f0]'
                  }`}
                />
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="p-2.5 rounded-xl bg-[#fff0f4] border border-[#f5a9c0] text-xs font-bold text-[#a32555]">
            {errorMsg}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <input
            type="text"
            value={authorName}
            onChange={(e) => setAuthorName(e.target.value)}
            maxLength={40}
            placeholder="Nama kamu (contoh: Naya)"
            className="min-h-[42px] px-3.5 rounded-2xl bg-white border border-[#e3d4fc] text-sm font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
            required
          />
          <select
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            className="min-h-[42px] px-3.5 rounded-2xl bg-white border border-[#e3d4fc] text-sm font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
          >
            <option value="">Pilih aplikasi (opsional)</option>
            {products.map((p) => (
              <option key={p.id} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        {isAdmin && (
          <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-[#fff8dc] border border-[#ebd065] px-3.5 py-2">
            <label
              htmlFor="cwiyo-testi-date"
              className="text-xs font-bold text-[#664f19] shrink-0"
            >
              Tanggal testi asli (Admin, opsional):
            </label>
            <input
              id="cwiyo-testi-date"
              type="date"
              value={displayDate}
              onChange={(e) => setDisplayDate(e.target.value)}
              className="min-h-[34px] px-2.5 rounded-xl bg-white border border-[#e6c95a] text-xs font-bold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa]"
            />
          </div>
        )}

        <textarea
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          maxLength={400}
          rows={3}
          placeholder="Ceritain pengalaman order di Kedai Cwiyo (mis. proses cepat, seller ramah, amanah)..."
          className="w-full px-3.5 py-2.5 rounded-2xl bg-white border border-[#e3d4fc] text-sm font-semibold text-[#2c2454] focus:outline-none focus:ring-2 focus:ring-[#a78bfa] resize-none"
          required
        />

        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-semibold text-[#7a6b9e] tabular-nums">
            {message.length}/400 karakter
          </span>
          <button
            type="submit"
            disabled={submitting}
            className="min-h-[42px] px-5 rounded-full bg-gradient-to-r from-[#ff4d9e] to-[#8d5cf6] hover:brightness-95 text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-[0_4px_12px_rgba(141,92,246,0.28)] disabled:opacity-60"
          >
            <Send className="w-4 h-4" />
            <span>{submitting ? 'Menyimpan...' : 'Kirim Testimoni'}</span>
          </button>
        </div>
      </form>

      {/* Testimonials list */}
      {loading ? (
        <div className="text-center py-8 text-sm font-bold text-[#6a5c96]">
          Memuat testimoni pembeli...
        </div>
      ) : testimonials.length === 0 ? (
        <div className="rounded-[24px] bg-white/90 border-2 border-dashed border-[#d9ccf7] p-8 text-center space-y-2">
          <p className="font-display text-base font-bold text-[#2c2454]">
            Belum ada testimoni tersimpan
          </p>
          <p className="text-xs sm:text-sm text-[#6a5c96]">
            Jadilah pembeli pertama yang meninggalkan ulasan di atas!
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {[...testimonials]
            .sort((a, b) => {
              const timeA = new Date(
                a.displayDate ? `${a.displayDate}T12:00:00` : a.createdAt,
              ).getTime();
              const timeB = new Date(
                b.displayDate ? `${b.displayDate}T12:00:00` : b.createdAt,
              ).getTime();
              return timeB - timeA;
            })
            .map((t) => {
            const isOpen = Boolean(expandedIds[t.id]);
            const formattedDate = new Date(
              t.displayDate ? `${t.displayDate}T12:00:00` : t.createdAt,
            ).toLocaleDateString('id-ID', {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            });
            return (
              <article
                key={t.id}
                className="rounded-[24px] bg-white/95 border-2 border-[#e9dcff] shadow-[0_4px_14px_rgba(74,54,132,0.08)] p-4 sm:p-5"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold text-[#2c2454]">
                        {t.authorName}
                      </span>
                      {t.productName && (
                        <span className="text-[11px] font-extrabold text-[#7c3aed]">
                          · {t.productName}
                        </span>
                      )}
                      <span className="text-[11px] text-[#8478b0]">
                        {formattedDate}
                      </span>
                    </div>

                    <div
                      className="flex items-center gap-0.5"
                      aria-label={`Rating ${t.rating} dari 5`}
                    >
                      {Array.from({ length: 5 }, (_, i) => (
                        <Star
                          key={i}
                          className={`w-4 h-4 ${
                            i < t.rating
                              ? 'fill-[#ffcf40] text-[#d99b0b]'
                              : 'text-[#e5dcf8]'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await deleteTestimonial(t.id);
                          onNotify('Testimoni dihapus.');
                        } catch {
                          onNotify('Gagal menghapus testimoni.');
                        }
                      }}
                      className="min-w-[34px] min-h-[34px] rounded-xl bg-[#fff0f3] hover:bg-[#ffe1e8] text-[#dc2626] flex items-center justify-center shrink-0"
                      aria-label={`Hapus testimoni ${t.authorName}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <p className="mt-2.5 text-sm text-[#352b61] leading-relaxed whitespace-pre-line break-words">
                  {t.message}
                </p>

                <div className="mt-3">
                  <button
                    type="button"
                    onClick={() => toggleComments(t.id)}
                    className="min-h-[34px] px-3.5 rounded-full bg-[#f5efff] hover:bg-[#eadfff] border border-[#decbff] text-[#5b3fa6] text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>{isOpen ? 'Tutup Komentar' : 'Komentar / Balas'}</span>
                  </button>
                </div>

                {isOpen && (
                  <CommentThread
                    testimonialId={t.id}
                    isAdmin={isAdmin}
                    defaultAuthorName={isAdmin ? adminDisplayName || 'Admin Cwiyo' : ''}
                    onNotify={onNotify}
                  />
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
