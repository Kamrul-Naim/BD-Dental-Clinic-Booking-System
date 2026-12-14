import { useEffect, useRef, useState } from 'react';
import { site } from '../../config/site';
import { heroVideo } from '../../config/images';
import { dentist, isShown, rating } from '../../config/clinic';
import { Icon } from '../ui/Icon';
import { formatDuration, formatPrice, telHref } from '../../lib/format';
import { addDays, todayIn, wallClock } from '../../lib/time';
import type { CalendarDate } from '../../lib/types';
import type { PublicState } from './usePublicData';
import type { Preselect } from './PublicSite';
import { useNextSlot } from './useNextSlot';
import { SampleTag, Stars } from './clinicInfo';

const dayName = new Intl.DateTimeFormat(site.locale, { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });

function whenLabel(date: CalendarDate, tz: string | null): string {
  const today = todayIn(tz);
  if (date === today) return 'Today';
  if (date === addDays(today, 1)) return 'Tomorrow';
  const wall = wallClock(date);
  return wall ? dayName.format(wall) : date;
}

interface Props {
  state: PublicState;
  clinicName: string;
  onBook: (choice: Omit<Preselect, 'nonce'>) => void;
}

/** The muted clinic clip: plays while on screen, rests for reduced motion, and has its own pause button. */
function HeroFilm() {
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [wanted, setWanted] = useState(
    () => typeof window === 'undefined' || !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  );

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    video.muted = true;
    if (!wanted) {
      video.pause();
      return;
    }
    const play = () => video.play().catch(() => setPlaying(false));
    if (!('IntersectionObserver' in window)) {
      play();
      return;
    }
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? play() : video.pause()), {
      threshold: 0.15,
    });
    io.observe(video);
    return () => io.disconnect();
  }, [wanted]);

  return (
    <>
      <video
        ref={ref}
        className="hero-video"
        poster={heroVideo.poster}
        width={heroVideo.width}
        height={heroVideo.height}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={heroVideo.label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      >
        <source src={heroVideo.src} type="video/mp4" />
      </video>
      <button
        type="button"
        className="film-toggle"
        aria-label={playing ? 'Pause the video' : 'Play the video'}
        onClick={() => setWanted(!playing)}
      >
        <Icon name={playing ? 'pause' : 'play'} size={18} />
      </button>
    </>
  );
}

/** A slim bar under the header with the next free time, live from the booking rules. */
function NextStrip({ state, onBook }: { state: PublicState; onBook: Props['onBook'] }) {
  const settings = state.status === 'ready' ? state.data.settings : null;
  const next = useNextSlot(state);
  const ready = next.status === 'ready' && next.next && settings ? next.next : null;

  return (
    <div className="next-strip" aria-live="polite">
      <div className="wrap next-strip-row">
        <Icon name="calendar" size={16} />
        <span className="next-strip-label">Next free appointment</span>
        {next.status === 'loading' ? (
          <span className="next-strip-text">Checking free times…</span>
        ) : ready ? (
          <>
            <span className="next-strip-text tnum">
              {whenLabel(ready.date, settings!.time_zone)}, {ready.slot.label}
              <span className="next-strip-service">
                {' '}
                · {ready.service.name}, {formatDuration(ready.service.duration_minutes)}, {formatPrice(ready.service.price)}
              </span>
            </span>
            <button
              type="button"
              className="next-strip-btn"
              onClick={() => onBook({ serviceId: ready.service.id, date: ready.date, startKey: ready.startKey })}
            >
              Book it
              <Icon name="arrowRight" size={15} />
            </button>
          </>
        ) : (
          <>
            <span className="next-strip-text">
              {next.status === 'ready' ? 'Call us for the next free time' : 'See free times in the booking form'}
            </span>
            <a className="next-strip-btn" href="#book">
              Open booking
              <Icon name="arrowRight" size={15} />
            </a>
          </>
        )}
      </div>
    </div>
  );
}

export function Hero({ state, clinicName, onBook }: Props) {
  const settings = state.status === 'ready' ? state.data.settings : null;
  const phone = settings?.clinic_phone?.trim() || null;
  const showRating = isShown(rating);
  const lead = isShown(dentist) ? site.hero.leadWithDentist.replace('{dentist}', dentist.name) : site.hero.lead;

  return (
    <section className="hero" aria-labelledby="hero-title">
      <HeroFilm />
      <div className="hero-shade" aria-hidden="true" />
      <NextStrip state={state} onBook={onBook} />

      <div className="wrap hero-inner">
        <div className="hero-copy" data-enter>
          {showRating ? (
            <a className="hero-rating" href="#reviews">
              <Stars value={rating.score} size={14} />
              <span className="tnum">
                <strong>{rating.score.toFixed(1)}</strong> from {rating.count} {rating.source} reviews
              </span>
              <SampleTag />
            </a>
          ) : (
            <p className="hero-kicker">{clinicName}</p>
          )}
          <h1 id="hero-title">{site.hero.title}</h1>
          <p className="hero-lead">{lead}</p>
          <div className="hero-actions">
            <a className="btn btn-accent btn-lg" href="#book">
              Book your appointment
            </a>
            {phone ? (
              <a className="btn btn-glass btn-lg tnum" href={telHref(phone)}>
                <Icon name="phone" size={18} />
                {phone}
              </a>
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
