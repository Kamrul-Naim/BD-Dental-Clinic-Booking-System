import { useCallback, useEffect, useState } from 'react';
import '@fontsource-variable/bricolage-grotesque/opsz.css';
import '@fontsource-variable/manrope';
import '../../styles/public.css';
import { site } from '../../config/site';
import type { CalendarDate } from '../../lib/types';
import { usePublicData } from './usePublicData';
import { Navbar } from './Navbar';
import { Hero } from './Hero';
import { Studio } from './Studio';
import { Dentist } from './Dentist';
import { SmileGallery } from './SmileGallery';
import { Services } from './Services';
import { About } from './About';
import { Reviews } from './Reviews';
import { Booking } from './Booking';
import { Faq } from './Faq';
import { VisitBand } from './VisitBand';
import { Footer } from './Footer';
import { MobileBookBar } from './MobileBookBar';
import { useScrollReveal } from './useScrollReveal';

export interface Preselect {
  serviceId: string;
  /** Set by the hero's next-free-time card: open the form on this day and time. */
  date?: CalendarDate;
  startKey?: string;
  /** Changes on every click, so choosing the same treatment twice still works. */
  nonce: number;
}

export function PublicSite() {
  const { state, retry } = usePublicData();
  // Cards that arrive with the data (treatments, hours) join the motion once it loads.
  useScrollReveal(state.status);
  const [preselect, setPreselect] = useState<Preselect | null>(null);

  const settings = state.status === 'ready' ? state.data.settings : null;
  const clinicName = settings?.clinic_name?.trim() || site.fallbackName;

  useEffect(() => {
    document.title = `${clinicName} — Book your appointment`;
  }, [clinicName]);

  const book = useCallback((choice: Omit<Preselect, 'nonce'>) => {
    setPreselect({ ...choice, nonce: Date.now() });
    document.getElementById('book')?.scrollIntoView({ block: 'start' });
  }, []);

  const bookService = useCallback((serviceId: string) => book({ serviceId }), [book]);

  return (
    <div className="site">
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <Navbar clinicName={clinicName} state={state} />
      <main id="main" tabIndex={-1}>
        <Hero state={state} clinicName={clinicName} onBook={book} />
        <Studio clinicName={clinicName} />
        <Dentist />
        <Services state={state} onRetry={retry} onBook={bookService} />
        <SmileGallery state={state} onBook={book} />
        <About />
        <Reviews />
        <Booking state={state} onRetry={retry} preselect={preselect} />
        <Faq state={state} />
        <VisitBand state={state} clinicName={clinicName} />
      </main>
      <Footer state={state} clinicName={clinicName} />
      <MobileBookBar phone={settings?.clinic_phone ?? null} />
    </div>
  );
}
