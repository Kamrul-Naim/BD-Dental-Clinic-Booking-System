/**
 * Site copy and display options that have no database field.
 * Clinic name, email, phone, address, services, prices and hours all come
 * from Supabase; edit those in the dashboard, not here.
 */
export const site = {
  /** Shown only until clinic_settings loads, or if it can't load. */
  fallbackName: 'Dental Clinic',

  /** Currency for service prices (ISO 4217 code) and number formatting locale. */
  currency: 'BDT',
  locale: 'en-GB',

  /** First day of the week in the opening-hours list. 0 = Sunday, 6 = Saturday. */
  weekStartsOn: 6,

  /** How many days ahead visitors can pick from (the database allows up to 62 per lookup). */
  bookingWindowDays: 42,

  /** The time zone the setup SQL fills in. The dashboard asks the owner to check it. */
  sampleTimeZone: 'America/New_York',

  hero: {
    title: 'Dental care for the whole family, booked in a minute',
    lead: 'Checkups, cleaning, fillings and whitening in a bright clinic that runs on time. Book online and we confirm by phone or email.',
    /** Used while the dentist profile in src/config/clinic.ts is shown. */
    leadWithDentist:
      'Gentle checkups, cleaning, fillings and whitening with {dentist}, in a bright clinic that runs on time.',
  },

  /** The studio section: who you are and how you work. */
  studio: {
    title: 'A small studio, built around one patient at a time',
    lead: 'We kept the studio small on purpose: one dentist, a few bright rooms and a diary with room to breathe. Nobody waits long, and nobody feels rushed.',
    standards: [
      {
        icon: 'heart',
        title: 'One dentist, start to finish',
        body: 'The same dentist sees you at every visit, so you never explain your story twice.',
      },
      {
        icon: 'shield',
        title: 'Sterilised for every patient',
        body: 'Instruments are cleaned, sterilised and sealed between patients, every time.',
      },
      {
        icon: 'chat',
        title: 'The price before the treatment',
        body: 'You hear the options and the cost first. Nothing starts until you say yes.',
      },
      {
        icon: 'clock',
        title: 'Appointments that run on time',
        body: 'We leave space between bookings, so your time in the waiting room stays short.',
      },
    ],
  },

  gallery: {
    title: 'Smile gallery',
    lead: 'Every case is shared with the patient’s permission. Drag the line to compare.',
  },

  dentist: {
    title: 'Your dentist',
  },

  services: {
    title: 'What we treat, and what it costs',
    lead: 'Every price is for the visit itself. If you need more care, we explain the options and the cost before anything starts.',
  },

  about: {
    title: 'How a first visit goes',
    lead: 'No rush and no surprises. You can stop and ask a question at any point.',
    steps: [
      {
        title: 'We start with a conversation',
        body: 'Tell us what brings you in, and anything that makes dental visits hard for you. We go at your pace.',
      },
      {
        title: 'A gentle, thorough checkup',
        body: 'The dentist looks at your teeth and gums and tells you what they see as they go, in plain words.',
      },
      {
        title: 'Your options, then your choice',
        body: 'You leave knowing what needs care, what it involves and what it costs. You decide what happens next.',
      },
    ],
  },

  reviews: {
    title: 'In our patients’ words',
    lead: 'Written by patients after their visit.',
  },

  booking: {
    title: 'Book your appointment',
    lead: 'Choose a treatment and a free time. Your request is pending until the clinic confirms it by phone or email.',
  },

  faq: {
    title: 'Questions before your visit',
    lead: 'If yours isn’t here, call us. A person answers during opening hours.',
  },

  visit: {
    title: 'Find the clinic',
  },
} as const;
