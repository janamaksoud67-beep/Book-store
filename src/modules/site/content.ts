/**
 * Registry of every editable piece of website text (same approach as Jamrex).
 * The dashboard builds its "Website content" forms from this list; pages read values with getSiteContent().
 * Defaults are used until an admin saves a value.
 */
export type FieldType = 'text' | 'textarea' | 'url' | 'toggle';
export interface ContentField { key: string; type: FieldType; label: string; bilingual: boolean; def: { ar: string; en: string } }
export interface ContentGroup { id: string; label: string; hint?: string; fields: ContentField[] }
export type ContentValues = Record<string, { ar: string; en: string }>;

const f = (key: string, type: FieldType, label: string, ar: string, en: string): ContentField => ({ key, type, label, bilingual: true, def: { ar, en } });
const same = (key: string, type: FieldType, label: string, v: string): ContentField => ({ key, type, label, bilingual: false, def: { ar: v, en: v } });

export const CONTENT_GROUPS: ContentGroup[] = [
  {
    id: 'about', label: 'صفحة من نحن', hint: 'النصوص الظاهرة في /about',
    fields: [
      f('about.title', 'text', 'العنوان', 'من نحن', 'About us'),
      f('about.lead', 'textarea', 'المقدمة', 'فيحاء منصة رقمية تجمع متاجر طرابلس في مكان واحد — من السوبرماركت والمطاعم إلى المكتبات ومستحضرات التجميل.', 'Fayhaa is a digital platform bringing Tripoli’s stores together — from supermarkets and restaurants to bookshops and beauty.'),
      f('about.body1', 'textarea', 'الفقرة الأولى', 'اسم «فيحاء» من لقب طرابلس الفيحاء، المدينة التي عُرفت برائحة زهر الليمون في بساتينها. وفكرتنا بسيطة: أن يصل كل متجر محلي إلى زبائنه بسهولة، وأن يطلب الزبون من متجره المفضّل دون تعقيد.', '“Fayhaa” comes from Tripoli’s nickname, al-Fayhaa — the fragrant city, known for the orange blossom of its orchards. Our idea is simple: help every local store reach its customers, and let customers order from their favourite shop without hassle.'),
      f('about.body2', 'textarea', 'الفقرة الثانية', 'كل متجر على المنصة يدير منتجاته وأسعاره ومواعيده بنفسه، ويستقبل الطلبات مباشرة عبر التطبيق أو واتساب، ثم يجهّزها ويوصلها إلى باب بيتك.', 'Each store manages its own products, prices and opening hours, receives orders directly via the app or WhatsApp, then prepares and delivers them to your door.'),
      same('about.showStats', 'toggle', 'إظهار الأرقام (المتاجر والمنتجات)', '1'),
      f('about.cityValue', 'text', 'الرقم الثالث — القيمة', 'طرابلس', 'Tripoli'),
      f('about.cityLabel', 'text', 'الرقم الثالث — الوصف', 'مدينة واحدة نخدمها بحب', 'one city we love serving'),
      same('about.showFeatures', 'toggle', 'إظهار المزايا الثلاث', '1'),
      f('about.f1.title', 'text', 'ميزة 1 — العنوان', 'متاجر محلية', 'Local stores'),
      f('about.f1.text', 'textarea', 'ميزة 1 — النص', 'ندعم أصحاب المتاجر في طرابلس ونمنحهم واجهة رقمية حديثة.', 'We support Tripoli’s shop owners with a modern digital storefront.'),
      f('about.f2.title', 'text', 'ميزة 2 — العنوان', 'توصيل سريع', 'Fast delivery'),
      f('about.f2.text', 'textarea', 'ميزة 2 — النص', 'رسوم توصيل واضحة حسب المنطقة، ومتابعة حيّة لحالة طلبك.', 'Clear per-area delivery fees and live order tracking.'),
      f('about.f3.title', 'text', 'ميزة 3 — العنوان', 'طلب موثوق', 'Trusted ordering'),
      f('about.f3.text', 'textarea', 'ميزة 3 — النص', 'الأسعار تُحسب مباشرة من المتجر — ما تراه هو ما تدفعه.', 'Prices come straight from the store — what you see is what you pay.'),
      f('about.join', 'text', 'دعوة أصحاب المتاجر', 'هل تملك متجراً وتريد الانضمام؟', 'Own a store and want to join?'),
      f('about.cta', 'text', 'نص الزر', 'تواصل معنا', 'Contact us'),
    ],
  },
  {
    id: 'contact', label: 'صفحة تواصل معنا',
    fields: [
      f('contact.title', 'text', 'العنوان', 'تواصل معنا', 'Contact us'),
      f('contact.sub', 'text', 'السطر تحت العنوان', 'رسالتك تصل مباشرة إلى إدارة فيحاء.', 'Your message goes straight to the Fayhaa team.'),
      same('contact.whatsapp', 'text', 'رقم واتساب (أرقام فقط مع رمز الدولة)', '96181400899'),
      f('contact.areaTitle', 'text', 'المنطقة — العنوان', 'طرابلس — لبنان', 'Tripoli — Lebanon'),
      f('contact.areaText', 'text', 'المنطقة — النص', 'نخدم طرابلس والميناء والمناطق المجاورة.', 'Serving Tripoli, al-Mina and surroundings.'),
      f('contact.timeTitle', 'text', 'وقت الرد — العنوان', 'وقت الرد', 'Response time'),
      f('contact.timeText', 'text', 'وقت الرد — النص', 'عادةً خلال ساعات قليلة.', 'Usually within a few hours.'),
    ],
  },
  {
    id: 'home', label: 'الرئيسية — لماذا فيحاء',
    fields: [
      f('home.why.title', 'text', 'عنوان القسم', 'تسوّق محلي… ببساطة', 'Local shopping, made simple'),
      f('home.why1.title', 'text', 'ميزة 1 — العنوان', 'مباشرة من المتجر', 'Straight from the store'),
      f('home.why1.text', 'text', 'ميزة 1 — النص', 'أسعار وتوفّر حقيقيان يحدّدهما كل متجر بنفسه.', 'Real prices and stock, set by each shop.'),
      f('home.why2.title', 'text', 'ميزة 2 — العنوان', 'توصيل محلي سريع', 'Fast local delivery'),
      f('home.why2.text', 'text', 'ميزة 2 — النص', 'يوصل المتجر طلبك إلى باب بيتك في طرابلس.', 'Delivered across Tripoli by the store itself.'),
      f('home.why3.title', 'text', 'ميزة 3 — العنوان', 'اطلب بطريقتك', 'Order your way'),
      f('home.why3.text', 'text', 'ميزة 3 — النص', 'من التطبيق أو عبر واتساب — خلال دقيقة.', 'In the app or on WhatsApp — in under a minute.'),
      f('home.why4.title', 'text', 'ميزة 4 — العنوان', 'تابع كل طلب', 'Track every order'),
      f('home.why4.text', 'text', 'ميزة 4 — النص', 'شاهد طلبك من التجهيز حتى التوصيل.', 'See your order move from prepared to delivered.'),
    ],
  },
  {
    id: 'footer', label: 'أسفل الموقع',
    fields: [
      f('footer.about', 'textarea', 'نبذة', 'منصة متاجر طرابلس الفيحاء — طلب مباشر وتوصيل.', 'Tripoli’s stores in one place — order direct, delivered.'),
      same('social.instagram', 'url', 'رابط انستغرام (اختياري)', ''),
      same('social.facebook', 'url', 'رابط فيسبوك (اختياري)', ''),
    ],
  },
];

export const CONTENT_FIELDS = new Map(CONTENT_GROUPS.flatMap(g => g.fields).map(x => [x.key, x]));

/** Reader bound to saved values (falls back to defaults). */
export function contentReader(values: ContentValues) {
  const get = (key: string, lang: 'ar' | 'en') => {
    const field = CONTENT_FIELDS.get(key);
    const v = values[key];
    const lk = field && !field.bilingual ? 'ar' : lang;
    return (v?.[lk] ?? '').trim() || field?.def[lk] || '';
  };
  return { t: get, on: (key: string) => get(key, 'ar') === '1' };
}
