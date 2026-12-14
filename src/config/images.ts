/**
 * Every photograph the site uses, in one place.
 * To use your own photos: put the files in public/images/ and change the paths
 * here. Keep the width and height of the largest file so the layout doesn't jump.
 *
 * The current photos are licensed stand-ins from Wikimedia Commons
 * (credits below). Replace them with photos of your own clinic when you can.
 */
const base = import.meta.env.BASE_URL;
const path = (file: string) => `${base}images/${file}`;

export interface SiteImage {
  src: string;
  srcSet?: string;
  width: number;
  height: number;
  alt: string;
  /** CSS object-position, so the subject stays in frame when cropped. */
  position?: string;
}

export const images = {
  studioReception: {
    src: path('studio-reception-1440.jpg'),
    srcSet: `${path('studio-reception-960.jpg')} 960w, ${path('studio-reception-1440.jpg')} 1440w`,
    width: 1440,
    height: 962,
    alt: 'The studio reception: a lit marble desk, pendant lights and chairs for waiting',
    position: '35% 50%',
  },
  studioRoom: {
    src: path('studio-room-960.jpg'),
    width: 960,
    height: 641,
    alt: 'A bright treatment room with a dental chair beside a tall window',
    position: '50% 50%',
  },
  studioTray: {
    src: path('studio-tray-960.jpg'),
    width: 960,
    height: 641,
    alt: 'Sterilised instruments laid out on a clean tray before a visit',
    position: '50% 50%',
  },
  /** Demo stand-in portrait (CC0 stock photo). Replace it with a photo of your dentist. */
  dentist: {
    src: path('dentist-portrait-960.jpg'),
    srcSet: `${path('dentist-portrait-640.jpg')} 640w, ${path('dentist-portrait-960.jpg')} 960w`,
    width: 960,
    height: 1440,
    alt: 'Portrait of the dentist in a white coat, smiling, holding a tablet',
    position: '50% 22%',
  },
  firstVisit: {
    src: path('consultation-1280.jpg'),
    srcSet: `${path('consultation-500.jpg')} 500w, ${path('consultation-960.jpg')} 960w, ${path('consultation-1280.jpg')} 1280w`,
    width: 1280,
    height: 853,
    alt: 'A smiling dentist kneels to talk with a young patient before a checkup',
    position: '35% 50%',
  },
  staffLogin: {
    src: path('clinic-table-960.jpg'),
    srcSet: `${path('clinic-table-960.jpg')} 960w, ${path('clinic-table-1280.jpg')} 1280w`,
    width: 1280,
    height: 854,
    alt: '',
    position: '50% 50%',
  },
} satisfies Record<string, SiteImage>;

/**
 * The looping clip in the hero, muted. Keep it short and small (under 5 MB);
 * the poster shows while it loads and for visitors who prefer less motion.
 * Demo stand-in: free stock footage from Mixkit. Replace it with your own clinic.
 */
export const heroVideo = {
  src: `${base}videos/clinic-720.mp4`,
  poster: path('clinic-video-poster.jpg'),
  width: 1280,
  height: 720,
  label: 'A patient rests calmly in the dental chair during a checkup',
};

/**
 * A photo for each treatment card, matched by words in the service name.
 * The first rule whose word appears in the name wins; services that match
 * nothing take the fallbacks in turn. Add a rule when you add a service.
 */
const serviceRules: { words: string[]; image: SiteImage }[] = [
  {
    words: ['checkup', 'check-up', 'exam', 'consult'],
    image: {
      src: path('checkup-960.jpg'),
      width: 960,
      height: 640,
      alt: 'A dentist gently checks a young patient’s jaw during an examination',
      position: '60% 50%',
    },
  },
  {
    words: ['clean', 'scale', 'polish', 'hygien'],
    image: {
      src: path('instruments-960.jpg'),
      width: 960,
      height: 1438,
      alt: 'Clean dental instruments standing ready on a tidy workstation',
      position: '50% 40%',
    },
  },
  {
    words: ['fill', 'restor', 'crown', 'root'],
    image: {
      src: path('curing-light-960.jpg'),
      width: 960,
      height: 641,
      alt: 'A curing light, used to set a tooth-coloured filling',
      position: '45% 50%',
    },
  },
  {
    words: ['cosmetic', 'veneer', 'smile', 'denture', 'implant'],
    image: {
      src: path('dental-model-960.jpg'),
      width: 960,
      height: 641,
      alt: 'A dental model showing a full set of teeth and gums',
      position: '50% 55%',
    },
  },
  {
    words: ['emergency', 'pain', 'urgent'],
    image: {
      src: path('chair-960.jpg'),
      width: 960,
      height: 1438,
      alt: 'A treatment chair made ready beside a bright window',
      position: '50% 55%',
    },
  },
  {
    words: ['whiten', 'bleach'],
    image: {
      src: path('treatment-room-960.jpg'),
      width: 960,
      height: 1438,
      alt: 'A bright treatment room with a dental chair beside a large window',
      position: '50% 45%',
    },
  },
];

const serviceFallbacks: SiteImage[] = [
  serviceRules[5].image,
  {
    src: path('clinic-table-960.jpg'),
    width: 960,
    height: 640,
    alt: 'Dental instruments laid out on a clinic table',
    position: '50% 50%',
  },
  serviceRules[1].image,
];

/** The photo for a treatment card. Two cards never share the same photo while others are free. */
export function serviceImages(names: string[]): SiteImage[] {
  const used = new Set<string>();
  let fallback = 0;
  return names.map((name) => {
    const n = name.toLowerCase();
    const hit = serviceRules.find((r) => !used.has(r.image.src) && r.words.some((w) => n.includes(w)));
    let image = hit?.image;
    if (!image) {
      const free = [...serviceRules.map((r) => r.image), ...serviceFallbacks].filter((i) => !used.has(i.src));
      image = free[0] ?? serviceFallbacks[fallback++ % serviceFallbacks.length];
    }
    used.add(image.src);
    return image;
  });
}

export const photoCredits = [
  {
    title: 'Smile gallery: veneers before and after (cropped)',
    by: 'Yvul',
    licence: 'CC BY-SA 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Faccette_estetiche_confronto_prima_e_dopo.jpg',
  },
  {
    title: 'Smile gallery: implant teeth before and after (cropped)',
    by: 'GrupoMedicodental',
    licence: 'CC BY 4.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/4.0',
    page: 'https://commons.wikimedia.org/wiki/File:Caso_real_implantes_dentales_carga_inmediata_Jesus_Palma_Ortiz2.jpg',
  },
  {
    title: 'Modern reception area (door lettering retouched out)',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Modern_reception_area_with_sleek_design.jpg',
  },
  {
    title: 'Dentist office and equipment',
    by: 'Nenad Stojkovic',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dentist_office_and_equipment_(49899000186).jpg',
  },
  {
    title: 'Instruments arranged on a work surface',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Surgical_tools_and_materials_arranged_neatly_on_a_work_surface_for_medical_procedures.jpg',
  },
  {
    title: 'Dentist portrait (stethoscope retouched out)',
    by: 'Direct Media, StockSnap',
    licence: 'CC0',
    licenceUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
    page: 'https://stocksnap.io/photo/female-doctor-WINC1QDMT4',
  },
  {
    title: 'Hero video: patient in the dental chair',
    by: 'Mixkit',
    licence: 'Mixkit free licence',
    licenceUrl: 'https://mixkit.co/license/#videoFree',
    page: 'https://mixkit.co/free-stock-video/dentist-uses-mirror-to-check-patient-teeth-8874/',
  },
  {
    title: 'Dental treatment room in a modern clinic',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dental_treatment_room_featuring_equipment_and_a_chair_in_a_modern_clinic.jpg',
  },
  {
    title: 'Dental tools on a clinical workstation',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dental_tools_and_equipment_arranged_neatly_on_a_clinical_workstation_at_a_modern_dental_clinic.jpg',
  },
  {
    title: 'Dentist with a young patient',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Child_receives_dental_care_in_a_clinic_with_a_smiling_dentist.jpg',
  },
  {
    title: 'Dental instruments on a clinic table',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Set_of_dental_tools_and_instruments_on_a_table_in_a_clinic_during_a_procedure.jpg',
  },
  {
    title: 'A dental professional preparing a curing light',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:A_dental_professional_in_protective_gear_is_preparing_to_use_an_orange_dental_device.jpg',
  },
  {
    title: 'Dental model of teeth and gums',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dental_model_demonstrating_oral_anatomy_with_detailed_teeth_and_gum_structure_in_clear_display.jpg',
  },
  {
    title: 'Child during a dental checkup',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Child_during_dental_checkup_in_clinic_with_dentist_examining_teeth.jpg',
  },
  {
    title: 'Dental chair in a bright clinic',
    by: 'Shixart1985',
    licence: 'CC BY 2.0',
    licenceUrl: 'https://creativecommons.org/licenses/by/2.0',
    page: 'https://commons.wikimedia.org/wiki/File:Dental_chair_covered_with_an_orange_towel_in_a_bright_clinic_during_the_day.jpg',
  },
];
