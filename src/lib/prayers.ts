import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
} from 'adhan';
import { AsrMadhabId, CalcMethodId, PrayerSettings } from '../types';

export interface DailyPrayerSchedule {
  fajr: Date;
  sunrise: Date;
  dhuhr: Date;
  asr: Date;
  maghrib: Date;
  isha: Date;
  nextName: 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';
  nextTime: Date;
  msRemaining: number;
}

function getCalculationParams(method: CalcMethodId, madhab: AsrMadhabId) {
  let params;
  switch (method) {
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'MuslimWorldLeague':
      params = CalculationMethod.MuslimWorldLeague();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'Singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'Turkey':
      params = CalculationMethod.Turkey();
      break;
    default:
      params = CalculationMethod.Karachi();
  }
  params.madhab = madhab === 'Hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function computePrayerSchedule(
  settings: PrayerSettings,
  now: Date = new Date()
): DailyPrayerSchedule {
  const coords = new Coordinates(settings.latitude, settings.longitude);
  const params = getCalculationParams(settings.method, settings.madhab);
  const pt = new PrayerTimes(coords, now, params);

  const ordered: { name: DailyPrayerSchedule['nextName']; time: Date }[] = [
    { name: 'fajr', time: pt.fajr },
    { name: 'dhuhr', time: pt.dhuhr },
    { name: 'asr', time: pt.asr },
    { name: 'maghrib', time: pt.maghrib },
    { name: 'isha', time: pt.isha },
  ];

  const upcoming = ordered.find((p) => p.time.getTime() > now.getTime());
  let nextName: DailyPrayerSchedule['nextName'];
  let nextTime: Date;

  if (upcoming) {
    nextName = upcoming.name;
    nextTime = upcoming.time;
  } else {
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    const ptTomorrow = new PrayerTimes(coords, tomorrow, params);
    nextName = 'fajr';
    nextTime = ptTomorrow.fajr;
  }

  return {
    fajr: pt.fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha: pt.isha,
    nextName,
    nextTime,
    msRemaining: Math.max(0, nextTime.getTime() - now.getTime()),
  };
}

export function computeQiblaBearing(latitude: number, longitude: number): number {
  const coords = new Coordinates(latitude, longitude);
  return Math.round(Qibla(coords) * 10) / 10;
}

export function computeDistanceToKaabaKm(latitude: number, longitude: number): number {
  const kaabaLat = 21.4225;
  const kaabaLon = 39.8262;
  const R = 6371;
  const dLat = ((kaabaLat - latitude) * Math.PI) / 180;
  const dLon = ((kaabaLon - longitude) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((latitude * Math.PI) / 180) *
      Math.cos((kaabaLat * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function formatTimeClock(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatCountdown(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return [h, m, s].map((v) => String(v).padStart(2, '0')).join(':');
}
