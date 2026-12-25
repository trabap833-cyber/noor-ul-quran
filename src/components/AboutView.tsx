import React from 'react';
import { MessageCircle, Mail, ShieldCheck, HardDrive, BookOpen } from 'lucide-react';
import { Language } from '../types';
import { Translations } from '../lib/i18n';
import { DEVELOPER_INFO } from '../config/developer';

interface AboutViewProps {
  t: Translations;
  lang: Language;
}

export const AboutView: React.FC<AboutViewProps> = ({ t, lang }) => {
  const isUr = lang === 'ur';

  const cleanNum = DEVELOPER_INFO.whatsappNumber.replace(/[^\d]/g, '');
  const waMsg = encodeURIComponent(
    isUr ? DEVELOPER_INFO.whatsappMessageUr : DEVELOPER_INFO.whatsappMessageEn
  );
  const waHref = `https://wa.me/${cleanNum}?text=${waMsg}`;
  const mailHref = `mailto:${DEVELOPER_INFO.email}?subject=${encodeURIComponent(
    'Noor-ul-Quran App'
  )}`;

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1
          className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
            lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
          }`}
        >
          {isUr ? 'ہمارے بارے میں' : 'About Noor-ul-Quran'}
        </h1>
        <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {isUr
            ? 'ایپ کا تعارف، ڈویلپر کی تفصیل اور آف لائن ڈیٹا کی معلومات'
            : 'App overview, developer details, and offline package information'}
        </p>
      </div>

      {/* Developer Attribution Card */}
      <section className="rounded-3xl bg-[#043628] text-white p-6 sm:p-10 flex flex-col sm:flex-row items-center gap-6 sm:gap-8">
        {/* Developer Portrait */}
        <div className="relative h-32 w-32 sm:h-36 sm:w-36 rounded-full border-[3px] border-[#d4af37] bg-gradient-to-b from-[#edf6f1] to-[#c4ded2] flex items-center justify-center overflow-hidden shrink-0 shadow-[0_12px_32px_rgba(0,0,0,0.3)]">
          {DEVELOPER_INFO.photoUrl ? (
            <img
              src={DEVELOPER_INFO.photoUrl}
              alt={DEVELOPER_INFO.nameEn}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover object-top scale-105"
            />
          ) : (
            <span className="font-display-en text-3xl sm:text-4xl font-semibold text-[#f3dc97] tracking-wide">
              AC
            </span>
          )}
        </div>

        <div className="text-center sm:text-start space-y-2 flex-1">
          <p className="text-xs sm:text-sm text-[#ecd07d]">
            {isUr ? 'ڈیولپڈ بائے' : 'Developed by'}
          </p>
          <h2 className="text-2xl sm:text-3xl font-semibold text-white tracking-wide">
            {isUr ? DEVELOPER_INFO.nameUr : DEVELOPER_INFO.nameEn}
          </h2>
          <p className="text-sm text-[#cfe5dc]">
            {DEVELOPER_INFO.nameEn} · {t.appName} ({isUr ? 'ورژن' : 'Version'}{' '}
            {DEVELOPER_INFO.appVersion})
          </p>
          <div className="flex flex-wrap items-center justify-center sm:justify-start gap-x-3 gap-y-1 text-xs sm:text-sm text-[#d9ebe4] tabular-nums pt-0.5" dir="ltr">
            <span>{DEVELOPER_INFO.whatsappDisplay}</span>
            <span aria-hidden="true">·</span>
            <span>{DEVELOPER_INFO.email}</span>
          </div>

          <div className="pt-3 flex flex-wrap items-center justify-center sm:justify-start gap-3">
            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#25D366] text-[#052414] font-semibold px-5 min-h-[44px] text-sm hover:bg-[#2ee070] transition-colors whitespace-nowrap"
            >
              <MessageCircle className="h-4 w-4 shrink-0" />
              <span>{isUr ? 'واٹس ایپ پر رابطہ' : 'WhatsApp'}</span>
            </a>

            <a
              href={mailHref}
              className="inline-flex items-center gap-2 rounded-xl bg-white/12 border border-[#d4af37]/40 text-white font-medium px-5 min-h-[44px] text-sm hover:bg-white/20 transition-colors whitespace-nowrap"
            >
              <Mail className="h-4 w-4 shrink-0 text-[#ecd07d]" />
              <span>{isUr ? 'جی میل پر رابطہ' : 'Email / Gmail'}</span>
            </a>
          </div>
        </div>
      </section>

      {/* About the Application */}
      <section className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
          <BookOpen className="h-5 w-5 text-[#065f46] dark:text-[#d4af37]" />
          <span>{isUr ? 'نور القرآن کا مقصد' : 'Mission of Noor-ul-Quran'}</span>
        </div>
        <p
          className={`text-sm sm:text-base text-[#344d44] dark:text-[#cfe1d9] ${
            isUr ? 'leading-[2.15]' : 'leading-relaxed'
          }`}
        >
          {isUr
            ? 'نور القرآن ایک آسان، مستند اور مکمل آف لائن اسلامی ایپ ہے جو بچوں، بڑوں اور بزرگوں کے لیے بنائی گئی ہے۔ اس میں تمام 114 سورتیں، 30 پارے اور 6,236 آیات مستند عربی رسم الخط، مولانا فتح محمد جالندھری کا اردو ترجمہ، صحیح انٹرنیشنل انگریزی ترجمہ، لفظ بہ لفظ معانی، الگ مسلسل آڈیو پلیئر، روزمرہ مسنون دعائیں، تسبیح کاؤنٹر، نماز کے اوقات اور قبلہ نما کمپاس شامل ہیں۔'
            : 'Noor-ul-Quran is a simple, verified, offline-first Islamic companion crafted for children, adults, and elderly readers. It includes all 114 Surahs, 30 Paras, and 6,236 Ayahs in Uthmani script, complete Urdu (Fateh Muhammad Jalandhry) and English (Saheeh International) translations, word-by-word meanings, a dedicated continuous audio player, authentic daily Duas, a digital Tasbeeh counter, astronomical prayer times, and a precision Qibla compass.'}
        </p>
      </section>

      {/* Verified Offline Storage Breakdown */}
      <section className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-6 space-y-4">
        <div className="flex items-center gap-2 text-base font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
          <HardDrive className="h-5 w-5 text-[#065f46] dark:text-[#d4af37]" />
          <span>
            {isUr
              ? 'مکمل ایپ اور آف لائن سائز کی تفصیل'
              : 'Exact App & Offline Storage Breakdown'}
          </span>
        </div>

        <div className="divide-y divide-[#ebf0ed] dark:divide-[#19362c] text-sm">
          {[
            [
              isUr ? 'ایپ کوڈ اور ڈیزائن' : 'App Interface & Logic',
              '0.90 MB',
            ],
            [
              isUr ? 'تصاویر اور ایپ آئیکنز' : 'Images & PWA Icons',
              '1.56 MB',
            ],
            [
              isUr ? 'قرآن متن (114 سورتیں — عربی، اردو، انگریزی)' : 'All 114 Surahs (Arabic, Urdu, English)',
              '3.90 MB',
            ],
            [
              isUr ? 'آف لائن سرچ انڈیکس (6,236 آیات)' : 'Offline Search Index (6,236 Ayahs)',
              '3.64 MB',
            ],
            [
              isUr ? 'لفظ بہ لفظ اردو و انگریزی (114 سورتیں)' : 'Word-by-Word Urdu & English (114 Surahs)',
              '4.12 MB',
            ],
            [
              isUr ? 'شامل شدہ مقامی آڈیو (سورہ 1، 112، 113، 114)' : 'Pre-bundled Local Audio (Surahs 1, 112–114)',
              '3.37 MB',
            ],
            [
              isUr ? 'مکمل ایپ کا کل سائز' : 'Total App Bundle Size',
              '17.55 MB',
            ],
          ].map(([label, size], idx, arr) => (
            <div
              key={label}
              className={`py-3 flex items-center justify-between gap-4 ${
                idx === arr.length - 1
                  ? 'font-semibold text-[#065f46] dark:text-[#ecd07d]'
                  : 'text-[#2e473e] dark:text-[#d2e2db]'
              }`}
            >
              <span>{label}</span>
              <span className="tabular-nums shrink-0">{size}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 flex items-start gap-3 text-xs sm:text-sm text-[#546d64] dark:text-[#9cb5ab]">
        <ShieldCheck className="h-5 w-5 text-[#065f46] dark:text-[#d4af37] shrink-0 mt-0.5" />
        <p>{t.settings.privacyDesc}</p>
      </section>
    </div>
  );
};
