/**
 * Clinic content that has no database field: the dentist, the reviews, the FAQs
 * and the map. Name, phone, email, address, services, prices and hours come from
 * Supabase; edit those in the dashboard.
 *
 * PLACEHOLDERS: anything marked `sample: true` is example content: a fictional
 * dentist, rating and reviews.
 *
 * DEMO MODE (demoMode: true): the examples show everywhere, including the built
 * site, and the footer carries one line saying this is a demo with example content.
 *
 * REAL CLINIC (demoMode: false): examples show only in `npm run dev`, with a
 * yellow "Sample" tag, and are LEFT OUT of the built site, so an example review or
 * qualification is never published as real. Replace each with the clinic's own
 * details, delete its `sample: true`, and it appears on the live site.
 */
export const demoMode = true;

export const showSamples = demoMode || import.meta.env.DEV;

/** True when an item may be shown on this build. */
export function isShown(item: { sample?: boolean } | null | undefined): boolean {
  return !!item && (!item.sample || showSamples);
}

export interface Dentist {
  sample?: boolean;
  name: string;
  role: string;
  /** Degrees and memberships, exactly as on your registration. */
  qualifications: string[];
  bio: string[];
  /** A sentence in the dentist's own words. */
  quote: string;
  /** Short facts shown beside the portrait. Only real, checkable facts. */
  facts: { value: string; label: string }[];
}

export const dentist: Dentist = {
  sample: true,
  name: 'Dr. Sarah Ahmed',
  role: 'Lead dentist',
  qualifications: ['BDS', 'MSc, Restorative Dentistry', 'Registered dental surgeon'],
  bio: [
    'Sarah sees every patient herself, from a first checkup to a finished filling, so you never have to explain your history twice.',
    'She trained in restorative dentistry and spends the first part of every visit listening. You hear what she sees as she works, and nothing starts until you have agreed to it.',
  ],
  quote: 'Most people put off the dentist because nobody explained things. I would rather take ten minutes to talk than rush a single tooth.',
  facts: [
    { value: '20+ years', label: 'in practice' },
    { value: 'One dentist', label: 'at every visit' },
  ],
};

export interface Rating {
  sample?: boolean;
  /** Your average, for example 4.9. */
  score: number;
  /** How many reviews the average is based on. */
  count: number;
  source: string;
  /** Link to your reviews, for example your Google Business Profile. */
  url: string;
}

export const rating: Rating = {
  sample: true,
  score: 4.9,
  count: 126,
  source: 'Google',
  /** Leave empty to hide the link (the demo has no real review page). */
  url: '',
};

export interface Review {
  sample?: boolean;
  name: string;
  text: string;
  /** 1 to 5. */
  stars: number;
  /** When it was written, as you'd say it: "March 2026". */
  when: string;
  treatment?: string;
}

/** Copy real reviews word for word, with the reviewer's permission. */
export const reviews: Review[] = [
  {
    sample: true,
    name: 'Farhana K.',
    stars: 5,
    when: 'November 2026',
    treatment: 'Checkup',
    text: 'I had not been to a dentist in six years and was dreading it. The dentist explained every step before she did it and never once made me feel judged.',
  },
  {
    sample: true,
    name: 'Imran H.',
    stars: 5,
    when: 'October 2026',
    treatment: 'Tooth filling',
    text: 'Booked online in the evening and had a call the next morning to confirm. The filling took forty minutes and I felt nothing.',
  },
  {
    sample: true,
    name: 'Nusrat J.',
    stars: 5,
    when: 'September 2026',
    treatment: 'Teeth cleaning',
    text: 'Spotless clinic, on time, and the price was exactly what the website said. My children now ask when they can go back.',
  },
  {
    sample: true,
    name: 'Tanvir A.',
    stars: 5,
    when: 'August 2026',
    treatment: 'Emergency consultation',
    text: 'Woke up with a cracked tooth and was seen the same afternoon. Clear about the options and the cost before anything started.',
  },
];

export interface Faq {
  sample?: boolean;
  question: string;
  /**
   * The answer. These words are filled in from your settings:
   * {phone}, {days} (how far ahead people can book), {notice} (booking notice in hours).
   */
  answer: string;
}

export const faqs: Faq[] = [
  {
    question: 'How do I book an appointment?',
    answer:
      'Choose a treatment, pick a free day and time, and leave your name, phone and email. It takes about a minute. The clinic then contacts you to confirm.',
  },
  {
    question: 'Is my appointment confirmed as soon as I book?',
    answer:
      'Not yet. Your request holds the time while the clinic checks it, then we confirm by phone or email. If you don’t hear from us within a working day, call {phone}.',
  },
  {
    question: 'How far ahead can I book?',
    answer:
      'Up to {days} days ahead. Online booking needs at least {notice} hours’ notice; for anything sooner, call {phone} and we’ll fit you in if we can.',
  },
  {
    question: 'How do I change or cancel an appointment?',
    answer: 'Call {phone} as early as you can. We’ll move your visit or free the time for someone else.',
  },
  {
    question: 'What should I bring to my first visit?',
    answer:
      'A list of any medicines you take, and recent dental X-rays if you have them. Arrive five minutes early so we can go through your health history together.',
  },
  {
    question: 'I get nervous at the dentist. Can you help?',
    answer:
      'Tell us when you book: there’s a notes box for exactly this. We’ll explain each step before we do it, you can stop at any time, and nothing happens that you haven’t agreed to.',
  },
  {
    sample: true,
    question: 'How can I pay?',
    answer: 'Cash, card and mobile payment at the front desk. Prices on this page are for the visit itself.',
  },
];

/**
 * Smile gallery: before-and-after cases, shown with a drag-to-compare slider.
 * Use only your own patients' photos, with their written permission, taken at
 * the same angle and light. The two below are openly licensed examples from
 * other clinics (credited in the footer) and show only while demoMode is on.
 */
export interface SmileCase {
  sample?: boolean;
  treatment: string;
  summary: string;
  before: { src: string; alt: string };
  after: { src: string; alt: string };
  width: number;
  height: number;
}

const img = (file: string) => `${import.meta.env.BASE_URL}images/${file}`;

export const smileCases: SmileCase[] = [
  {
    sample: true,
    treatment: 'Porcelain veneers',
    summary: 'Worn, chipped and stained front teeth, covered with thin porcelain veneers in a natural shade.',
    before: { src: img('smile-veneers-before.jpg'), alt: 'Before: worn, chipped and yellowed front teeth' },
    after: { src: img('smile-veneers-after.jpg'), alt: 'After: even, bright front teeth with porcelain veneers' },
    width: 1280,
    height: 720,
  },
  {
    sample: true,
    treatment: 'Full-arch implant teeth',
    summary: 'Missing and failing teeth replaced with fixed bridges on dental implants, upper and lower.',
    before: { src: img('smile-implants-before.jpg'), alt: 'Before: an upper jaw with almost no teeth left' },
    after: { src: img('smile-implants-after.jpg'), alt: 'After: full upper and lower rows of fixed teeth on implants' },
    width: 960,
    height: 540,
  },
];

/**
 * The map pin.
 * - lat and lng: an exact pin. In Google Maps, right-click the clinic's door and
 *   click the numbers at the top of the menu to copy them, e.g. 23.7937, 90.4066.
 * - query: what to search for instead of the address from Settings.
 * - Both empty: the site searches the address from Settings. It leaves out the
 *   clinic name and a leading 'House 25,' part, which Google often can't place and
 *   then drops the pin somewhere else; the road and area pin reliably.
 */
export const map: { lat: number | null; lng: number | null; query: string; zoom: number } = {
  lat: null,
  lng: null,
  query: '',
  zoom: 17,
};
