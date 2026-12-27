import portrait1 from '../assets/images/applicant_portrait_1_1797667848980.jpg';
import portrait2 from '../assets/images/applicant_portrait_2_1797667849394.jpg';
import portrait3 from '../assets/images/applicant_portrait_3_1797667849562.jpg';
import portrait4 from '../assets/images/applicant_portrait_4_1797667849416.jpg';
import portrait5 from '../assets/images/applicant_portrait_5_1797667849531.jpg';
import portrait6 from '../assets/images/applicant_portrait_6_1797667850957.jpg';
import fullBody1 from '../assets/images/fullbody_portrait_1_1797839544752.jpg';
import fullBody2 from '../assets/images/fullbody_portrait_2_1797839545437.jpg';
import fullBody3 from '../assets/images/fullbody_portrait_3_1797839546821.jpg';

export interface CandidateMedia {
  photoUrl: string;
  fullBodyPhotoUrl: string;
  videoDuration: string;
  videoTopic: string;
  videoTopicAr: string;
  videoNote: string;
  videoNoteAr: string;
}

const PORTRAITS = [portrait1, portrait2, portrait3, portrait4, portrait5, portrait6];
const FULL_BODIES = [fullBody1, fullBody2, fullBody3];

const MEDIA_BY_ID: Record<string, CandidateMedia> = {
  'qa-101': {
    photoUrl: portrait1,
    fullBodyPhotoUrl: fullBody1,
    videoDuration: '1:45',
    videoTopic: 'Arabic Greeting & GCC Household Routine',
    videoTopicAr: 'تحية عربية وروتين العمل المنزلي الخليجي',
    videoNote: 'Calm, confident introduction demonstrating daily cleaning, family cooking, and childcare readiness.',
    videoNoteAr: 'تقديم هادئ وواثق يوضح جاهزيتها للتنظيف اليومي والطبخ العائلي ورعاية الأطفال.',
  },
  'qa-102': {
    photoUrl: portrait2,
    fullBodyPhotoUrl: fullBody2,
    videoDuration: '1:30',
    videoTopic: 'Newborn Care & Nursery Etiquette',
    videoTopicAr: 'رعاية الرضع وآداب غرفة الأطفال',
    videoNote: 'Recorded at our Dhaka studio covering bottle sterilization, nap routines, and safety.',
    videoNoteAr: 'مسجل في استوديو دكا حول تعقيم الرضاعات وروتين النوم وسلامة الأطفال.',
  },
  'sa-201': {
    photoUrl: portrait3,
    fullBodyPhotoUrl: fullBody3,
    videoDuration: '2:05',
    videoTopic: 'Kabsa, Family Cooking & Kitchen Hygiene',
    videoTopicAr: 'الكبسة والطبخ العائلي ونظافة المطبخ',
    videoNote: 'Experienced Riyadh-return cook outlining Gulf spice prep, meal planning, and neat kitchen habits.',
    videoNoteAr: 'طاهية بخبرة سابقة في الرياض تستعرض تجهيز البهارات الخليجية وتنظيم المطبخ.',
  },
  'sa-202': {
    photoUrl: portrait4,
    fullBodyPhotoUrl: fullBody1,
    videoDuration: '1:40',
    videoTopic: 'TTC Trained Household Orientation',
    videoTopicAr: 'توجيه منزلي معتمد من مركز التدريب',
    videoNote: 'Polite fresher candidate presenting English/Arabic basics and home organization skills.',
    videoNoteAr: 'مرشحة جديدة مهذبة تعرض أساسيات اللغة ومهارات ترتيب المنزل.',
  },
  'kw-301': {
    photoUrl: portrait5,
    fullBodyPhotoUrl: fullBody2,
    videoDuration: '1:55',
    videoTopic: 'Kuwait Villa Housekeeping & Laundry Care',
    videoTopicAr: 'إدارة فلل الكويت والعناية بالملابس',
    videoNote: 'GCC-return candidate sharing experience in Salmiya homes, ironing delicate fabrics, and hospitality.',
    videoNoteAr: 'مرشحة بخبرة خليجية في السالمية تتحدث عن كي الملابس الدقيقة والضيافة المنزلية.',
  },
  'jo-401': {
    photoUrl: portrait6,
    fullBodyPhotoUrl: fullBody3,
    videoDuration: '1:50',
    videoTopic: 'Gentle Senior Care & Daily Companionship',
    videoTopicAr: 'رعاية كبار السن بلطف ومرافقة يومية',
    videoNote: 'Former Amman caregiver discussing medication reminders, quiet routines, and light meal preparation.',
    videoNoteAr: 'مقدمة رعاية سابقة في عمّان تشرح متابعة الأدوية والروتين الهادئ والوجبات الخفيفة.',
  },
};

function hashId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  }
  return hash;
}

export function getCandidateMedia(id: string): CandidateMedia {
  if (MEDIA_BY_ID[id]) return MEDIA_BY_ID[id];
  const idx = hashId(id || 'default');
  return {
    photoUrl: PORTRAITS[idx % PORTRAITS.length],
    fullBodyPhotoUrl: FULL_BODIES[idx % FULL_BODIES.length],
    videoDuration: '1:35',
    videoTopic: 'Studio Introduction & Household Skills',
    videoTopicAr: 'مقدمة استوديو ومهارات العمل المنزلي',
    videoNote: 'Verified studio preview recorded prior to GCC/Jordan desk listing. Live WhatsApp interview available.',
    videoNoteAr: 'معاينة استوديو موثقة قبل الإدراج. المقابلة المباشرة عبر واتساب متاحة.',
  };
}
