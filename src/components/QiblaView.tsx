import React, { useEffect, useState } from 'react';
import { Compass, Navigation, MapPin, Loader2 } from 'lucide-react';
import { Language, PrayerSettings } from '../types';
import { Translations } from '../lib/i18n';
import { CITIES } from '../data/cities';
import {
  computeDistanceToKaabaKm,
  computeQiblaBearing,
} from '../lib/prayers';

interface QiblaViewProps {
  t: Translations;
  lang: Language;
  prayerSettings: PrayerSettings;
  onUpdateLocation: (next: PrayerSettings) => void;
}

export const QiblaView: React.FC<QiblaViewProps> = ({
  t,
  lang,
  prayerSettings,
  onUpdateLocation,
}) => {
  const isUr = lang === 'ur';
  const [heading, setHeading] = useState<number | null>(null);
  const [compassActive, setCompassActive] = useState(false);
  const [sensorUnavailable, setSensorUnavailable] = useState(false);
  const [locating, setLocating] = useState(false);
  const [locError, setLocError] = useState<string | null>(null);

  const requestGPSLocation = () => {
    if (!navigator.geolocation) {
      setLocError(
        isUr
          ? 'اس ڈیوائس پر GPS دستیاب نہیں۔ براہ کرم نیچے سے اپنا شہر منتخب کریں۔'
          : 'Geolocation is not supported on this device. Please select your city below.'
      );
      return;
    }
    setLocError(null);
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLocating(false);
        onUpdateLocation({
          ...prayerSettings,
          latitude: Number(pos.coords.latitude.toFixed(4)),
          longitude: Number(pos.coords.longitude.toFixed(4)),
          cityName: `${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`,
          cityNameUr: `${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°`,
          usingGPS: true,
          locationConfirmed: true,
        });
      },
      () => {
        setLocating(false);
        setLocError(
          isUr
            ? 'لوکیشن کی اجازت نہیں ملی۔ براہ کرم لوکیشن آن کریں یا اپنا شہر دستی منتخب کریں۔'
            : 'Location permission denied. Please enable location or select your city manually.'
        );
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  // Automatically ask for user location permission if location hasn't been confirmed yet
  useEffect(() => {
    if (!prayerSettings.locationConfirmed) {
      requestGPSLocation();
    }
  }, []);

  useEffect(() => {
    if (!compassActive) return;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const webkitHeading = (
        e as DeviceOrientationEvent & { webkitCompassHeading?: number }
      ).webkitCompassHeading;
      if (typeof webkitHeading === 'number') {
        setHeading(webkitHeading);
        return;
      }
      if (typeof e.alpha === 'number') {
        setHeading((360 - e.alpha) % 360);
      }
    };

    window.addEventListener('deviceorientation', handleOrientation, true);
    window.addEventListener(
      'deviceorientationabsolute',
      handleOrientation as EventListener,
      true
    );

    const timer = window.setTimeout(() => {
      setHeading((curr) => {
        if (curr === null) setSensorUnavailable(true);
        return curr;
      });
    }, 2500);

    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('deviceorientation', handleOrientation, true);
      window.removeEventListener(
        'deviceorientationabsolute',
        handleOrientation as EventListener,
        true
      );
    };
  }, [compassActive]);

  const handleEnableCompass = async () => {
    setSensorUnavailable(false);
    const OrientationCtor = DeviceOrientationEvent as unknown as {
      requestPermission?: () => Promise<'granted' | 'denied'>;
    };
    if (typeof OrientationCtor?.requestPermission === 'function') {
      try {
        const res = await OrientationCtor.requestPermission();
        if (res === 'granted') {
          setCompassActive(true);
        } else {
          setSensorUnavailable(true);
        }
      } catch {
        setSensorUnavailable(true);
      }
    } else if ('DeviceOrientationEvent' in window) {
      setCompassActive(true);
    } else {
      setSensorUnavailable(true);
    }
  };

  const handleSelectCity = (cityName: string) => {
    const city = CITIES.find((c) => c.name === cityName);
    if (!city) return;
    setLocError(null);
    onUpdateLocation({
      ...prayerSettings,
      cityName: city.name,
      cityNameUr: city.nameUr,
      latitude: city.latitude,
      longitude: city.longitude,
      method: city.method,
      usingGPS: false,
      locationConfirmed: true,
    });
  };

  const qiblaBearing = computeQiblaBearing(
    prayerSettings.latitude,
    prayerSettings.longitude
  );
  const distanceKm = computeDistanceToKaabaKm(
    prayerSettings.latitude,
    prayerSettings.longitude
  );

  const dialRotation = heading !== null ? -heading : 0;
  const deltaAngle =
    heading !== null ? ((qiblaBearing - heading + 540) % 360) - 180 : null;
  const isAligned = deltaAngle !== null && Math.abs(deltaAngle) <= 5;
  const cityLabel = prayerSettings.locationConfirmed
    ? isUr
      ? prayerSettings.cityNameUr
      : prayerSettings.cityName
    : isUr
    ? 'لوکیشن منتخب نہیں ہوئی'
    : 'Location not set';

  return (
    <div className="space-y-6">
      <div>
        <h1
          className={`text-2xl sm:text-3xl font-semibold text-[#0c1f19] dark:text-[#edf3f0] ${
            lang === 'en' ? 'font-display-en' : 'font-urdu-prose leading-[1.9]'
          }`}
        >
          {t.qibla.title}
        </h1>
        <p className="mt-1 text-sm text-[#546d64] dark:text-[#9cb5ab]">
          {t.qibla.subtitle}
        </p>
      </div>

      {/* Location prompt banner when not yet detected/confirmed */}
      {(!prayerSettings.locationConfirmed || locError) && (
        <div className="rounded-2xl bg-[#f8f2e1] dark:bg-[#2a2311] border border-[#e3c782] dark:border-[#5f4a19] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 text-sm text-[#5c430d] dark:text-[#f2d68a]">
            <p className="font-semibold">
              {locating
                ? isUr
                  ? 'آپ کی موجودہ لوکیشن معلوم کی جا رہی ہے...'
                  : 'Detecting your current location...'
                : locError
                ? locError
                : isUr
                ? 'درست قبلہ رخ معلوم کرنے کے لیے براہ کرم لوکیشن کی اجازت دیں'
                : 'Please allow location access for accurate Qibla direction'}
            </p>
          </div>
          <button
            type="button"
            onClick={requestGPSLocation}
            disabled={locating}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#065f46] text-white px-5 min-h-[44px] text-sm font-medium shrink-0 cursor-pointer"
          >
            {locating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <MapPin className="h-4 w-4" />
            )}
            <span>
              {isUr ? 'موجودہ لوکیشن استعمال کریں' : 'Use My Location'}
            </span>
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Realistic Modern Islamic Compass Dial */}
        <section className="lg:col-span-7 rounded-3xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-6 sm:p-10 flex flex-col items-center text-center gap-6">
          <div
            className={`relative h-80 w-80 sm:h-96 sm:w-96 rounded-full p-2 transition-shadow duration-300 ${
              isAligned
                ? 'shadow-[0_0_48px_rgba(212,175,55,0.45)]'
                : 'shadow-[0_18px_45px_rgba(4,54,40,0.16)] dark:shadow-[0_18px_45px_rgba(0,0,0,0.5)]'
            }`}
          >
            {/* Stationary top pointer triangle indicating phone top edge */}
            <div className="absolute top-0 left-1/2 -translate-x-1/2 -translate-y-1 z-20 pointer-events-none">
              <div
                className={`w-0 h-0 border-l-[9px] border-l-transparent border-r-[9px] border-r-transparent border-t-[16px] ${
                  isAligned ? 'border-t-[#d4af37]' : 'border-t-[#065f46] dark:border-t-[#d4af37]'
                }`}
              />
            </div>

            <svg
              viewBox="0 0 360 360"
              className="h-full w-full"
              role="img"
              aria-label={t.qibla.title}
            >
              <defs>
                {/* Brushed gold outer metallic ring */}
                <linearGradient id="qiblaGoldBezel" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f3dc97" />
                  <stop offset="35%" stopColor="#c59c39" />
                  <stop offset="70%" stopColor="#e8cc75" />
                  <stop offset="100%" stopColor="#8d6a18" />
                </linearGradient>

                {/* Deep emerald inner dial face */}
                <radialGradient id="qiblaDialFace" cx="50%" cy="42%" r="60%">
                  <stop offset="0%" stopColor="#0f5a44" />
                  <stop offset="55%" stopColor="#063e2e" />
                  <stop offset="100%" stopColor="#022118" />
                </radialGradient>

                {/* Subtle glass specular sheen */}
                <linearGradient id="qiblaGlassSheen" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.16" />
                  <stop offset="45%" stopColor="#ffffff" stopOpacity="0.02" />
                  <stop offset="100%" stopColor="#000000" stopOpacity="0.12" />
                </linearGradient>

                {/* Metallic Qibla pointer needle */}
                <linearGradient id="qiblaNeedleGold" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#b9902d" />
                  <stop offset="50%" stopColor="#f5de98" />
                  <stop offset="100%" stopColor="#a0781d" />
                </linearGradient>

                {/* Center jewel cap */}
                <radialGradient id="qiblaPivotCap" cx="40%" cy="35%" r="65%">
                  <stop offset="0%" stopColor="#f9e6ad" />
                  <stop offset="65%" stopColor="#c9a03d" />
                  <stop offset="100%" stopColor="#6c5012" />
                </radialGradient>
              </defs>

              {/* Outer brushed metallic bezel */}
              <circle cx="180" cy="180" r="176" fill="url(#qiblaGoldBezel)" />
              <circle cx="180" cy="180" r="165" fill="#07281e" />
              <circle cx="180" cy="180" r="161" fill="url(#qiblaDialFace)" />

              {/* Decorative 8-point subtle sacred star watermark */}
              <g opacity="0.09" stroke="#e8cc75" strokeWidth="1" fill="none">
                <rect x="108" y="108" width="144" height="144" />
                <rect
                  x="108"
                  y="108"
                  width="144"
                  height="144"
                  transform="rotate(45 180 180)"
                />
                <circle cx="180" cy="180" r="102" />
              </g>

              {/* Rotating compass card */}
              <g
                style={{
                  transform: `rotate(${dialRotation}deg)`,
                  transformOrigin: '180px 180px',
                  transition: 'transform 160ms cubic-bezier(0.16, 1, 0.3, 1)',
                }}
              >
                {/* 72 degree ticks (every 5°) */}
                {Array.from({ length: 72 }, (_, i) => {
                  const deg = i * 5;
                  const rad = (deg * Math.PI) / 180;
                  const isMajor = deg % 90 === 0;
                  const isMid = deg % 30 === 0;
                  const isSub = deg % 15 === 0;
                  const rOuter = 156;
                  const rInner = isMajor ? 140 : isMid ? 144 : isSub ? 148 : 151;
                  return (
                    <line
                      key={deg}
                      x1={180 + Math.sin(rad) * rInner}
                      y1={180 - Math.cos(rad) * rInner}
                      x2={180 + Math.sin(rad) * rOuter}
                      y2={180 - Math.cos(rad) * rOuter}
                      stroke={isMajor ? '#f3dc97' : isMid ? '#c9b377' : '#80a899'}
                      strokeWidth={isMajor ? 3 : isMid ? 2 : 1}
                      strokeLinecap="round"
                    />
                  );
                })}

                {/* Fine inner ring */}
                <circle
                  cx="180"
                  cy="180"
                  r="134"
                  fill="none"
                  stroke="#d4af37"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />

                {/* Cardinal labels */}
                <text
                  x="180"
                  y="60"
                  textAnchor="middle"
                  className="fill-[#f5de98] font-bold"
                  fontSize={isUr ? '16' : '18'}
                >
                  {t.qibla.north}
                </text>
                <text
                  x="300"
                  y="186"
                  textAnchor="middle"
                  className="fill-[#d7e8e1] font-medium"
                  fontSize={isUr ? '15' : '16'}
                >
                  {t.qibla.east}
                </text>
                <text
                  x="180"
                  y="310"
                  textAnchor="middle"
                  className="fill-[#d7e8e1] font-medium"
                  fontSize={isUr ? '15' : '16'}
                >
                  {t.qibla.south}
                </text>
                <text
                  x="60"
                  y="186"
                  textAnchor="middle"
                  className="fill-[#d7e8e1] font-medium"
                  fontSize={isUr ? '15' : '16'}
                >
                  {t.qibla.west}
                </text>

                {/* Exact Qibla Bearing Indicator Needle + Kaaba Emblem */}
                <g transform={`rotate(${qiblaBearing} 180 180)`}>
                  {/* Subtle glowing halo when aligned */}
                  {isAligned && (
                    <circle
                      cx="180"
                      cy="180"
                      r="142"
                      fill="none"
                      stroke="#f3dc97"
                      strokeWidth="3"
                      strokeOpacity="0.55"
                    />
                  )}
                  {/* Counterweight tail */}
                  <polygon points="180,256 172,180 188,180" fill="#2d5f50" />
                  {/* Golden Qibla spear pointer */}
                  <polygon
                    points="180,44 169,180 191,180"
                    fill="url(#qiblaNeedleGold)"
                  />
                  {/* Miniature Kaaba icon near tip */}
                  <g transform="translate(180 78)">
                    <rect
                      x="-11"
                      y="-11"
                      width="22"
                      height="22"
                      rx="3"
                      fill="#111111"
                      stroke="#f3dc97"
                      strokeWidth="2"
                    />
                    <line
                      x1="-11"
                      y1="-4"
                      x2="11"
                      y2="-4"
                      stroke="#e6c35a"
                      strokeWidth="2.5"
                    />
                  </g>
                </g>

                {/* Center metallic pivot cap */}
                <circle cx="180" cy="180" r="14" fill="url(#qiblaPivotCap)" />
                <circle cx="180" cy="180" r="5" fill="#063e2e" />
              </g>

              {/* Soft glass dome reflection */}
              <circle
                cx="180"
                cy="180"
                r="161"
                fill="url(#qiblaGlassSheen)"
                pointerEvents="none"
              />
            </svg>
          </div>

          <div className="space-y-1">
            <p className="text-sm text-[#546d64] dark:text-[#9cb5ab]">
              {t.qibla.directionFromNorth}
            </p>
            <p className="text-4xl font-semibold text-[#064e3b] dark:text-[#ecd07d] tabular-nums">
              {qiblaBearing}°
            </p>
            {deltaAngle !== null && (
              <p
                className={`text-sm font-medium pt-1 ${
                  isAligned
                    ? 'text-[#065f46] dark:text-[#6ee7b7]'
                    : 'text-[#8c6b1f] dark:text-[#e5c56b]'
                }`}
              >
                {isAligned
                  ? t.qibla.alignedWithQibla
                  : deltaAngle > 0
                  ? `${t.qibla.rotateRight} (${Math.abs(Math.round(deltaAngle))}°)`
                  : `${t.qibla.rotateLeft} (${Math.abs(Math.round(deltaAngle))}°)`}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleEnableCompass}
              className="inline-flex items-center gap-2 rounded-xl bg-[#065f46] text-white px-5 min-h-[46px] text-sm font-medium hover:bg-[#047857] cursor-pointer"
            >
              <Compass className="h-4 w-4" />
              <span>
                {compassActive && heading !== null
                  ? t.qibla.compassActive
                  : t.qibla.enableCompass}
              </span>
            </button>

            <button
              type="button"
              onClick={requestGPSLocation}
              disabled={locating}
              className="inline-flex items-center gap-2 rounded-xl border border-[#dce4e0] dark:border-[#1c3d32] px-5 min-h-[46px] text-sm font-medium text-[#0c1f19] dark:text-[#edf3f0] cursor-pointer"
            >
              {locating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <MapPin className="h-4 w-4" />
              )}
              <span>{t.prayers.useGPS}</span>
            </button>
          </div>
        </section>

        {/* Location Details, City Picker & Manual Guidance */}
        <aside className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-4">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#546d64] dark:text-[#9cb5ab]">
                {t.qibla.yourLocation}
              </span>
              <span className="font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
                {cityLabel}
              </span>
            </div>

            <div className="flex items-center justify-between text-sm pt-3 border-t border-[#ebf0ed] dark:border-[#19362c]">
              <span className="text-[#546d64] dark:text-[#9cb5ab]">
                {t.qibla.kaabaDistance}
              </span>
              <span className="font-semibold text-[#0c1f19] dark:text-[#edf3f0] tabular-nums">
                {distanceKm.toLocaleString()} {t.qibla.km}
              </span>
            </div>

            <div className="pt-3 border-t border-[#ebf0ed] dark:border-[#19362c] space-y-1.5">
              <label className="block text-xs text-[#546d64] dark:text-[#9cb5ab]">
                {t.prayers.selectCity}
              </label>
              <select
                value={prayerSettings.usingGPS ? '' : prayerSettings.cityName}
                onChange={(e) => handleSelectCity(e.target.value)}
                className="w-full min-h-[44px] px-3 rounded-xl bg-[#f4f6f5] dark:bg-[#071612] border border-[#dce4e0] dark:border-[#1c3d32] text-sm text-[#0c1f19] dark:text-[#edf3f0]"
              >
                {prayerSettings.usingGPS && (
                  <option value="">{cityLabel}</option>
                )}
                {CITIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {isUr
                      ? `${c.nameUr} — ${c.countryUr}`
                      : `${c.name}, ${c.country}`}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#0d241d] border border-[#dce4e0] dark:border-[#1c3d32] p-5 space-y-2.5 text-sm text-[#435a52] dark:text-[#b4c8c0]">
            <div className="flex items-center gap-2 font-semibold text-[#0c1f19] dark:text-[#edf3f0]">
              <Navigation className="h-4 w-4 text-[#065f46] dark:text-[#d4af37]" />
              <span>
                {sensorUnavailable
                  ? t.qibla.compassUnavailable
                  : t.qibla.manualHint}
              </span>
            </div>
            <p className="text-xs leading-relaxed">
              {t.qibla.calibrationHint}
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};
