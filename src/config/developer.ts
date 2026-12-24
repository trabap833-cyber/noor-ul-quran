export interface DeveloperInfo {
  nameEn: string;
  nameUr: string;
  roleEn: string;
  roleUr: string;
  photoUrl: string;
  /** International digits only without '+', e.g. '923054337813' */
  whatsappNumber: string;
  whatsappDisplay: string;
  email: string;
  whatsappMessageUr: string;
  whatsappMessageEn: string;
  appVersion: string;
}

export const DEVELOPER_INFO: DeveloperInfo = {
  nameEn: 'ABDULLAH CHEEMA',
  nameUr: 'عبداللہ چیمہ',
  roleEn: 'Developed by ABDULLAH CHEEMA',
  roleUr: 'ڈیولپڈ بائے عبداللہ چیمہ',
  photoUrl:
    '/assets/aistudio/file_00000000aeb49208a6156e82cc7b87c8_ced2b950.png',
  whatsappNumber: '923054337813',
  whatsappDisplay: '0305-4337813',
  email: 'imshaka91@gmail.com',
  whatsappMessageUr: 'السلام علیکم! میں نور القرآن ایپ کے حوالے سے رابطہ کر رہا ہوں۔',
  whatsappMessageEn:
    'Assalamu Alaikum! I am contacting you regarding the Noor-ul-Quran app.',
  appVersion: '1.0.0',
};
