import { type FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Camera,
  Check,
  Clock,
  Instagram,
  Menu,
  Sparkles,
  X,
} from 'lucide-react';
import { bookingConfig, portfolio } from './booking-config';

const imageRoot = '/images/website-images/';
const formatNaira = (amount: number) => `₦${amount.toLocaleString('en-NG')}`;

type Enquiry = {
  name: string;
  phone: string;
  date: string;
  time: string;
  location: string;
  service: string;
  inspiration: string;
  notes: string;
};

const initialEnquiry: Enquiry = {
  name: '',
  phone: '',
  date: '',
  time: '',
  location: '',
  service: '',
  inspiration: '',
  notes: '',
};

const heroSlides = [
  {
    file: 'IMG_2802.jpg',
    label: '01 / GOLDEN HOUR STUDY',
    alt: 'Portrait of a woman in a botanical-inspired look in evening light',
  },
  {
    file: 'IMG_6953.jpg',
    label: '02 / NIGHT PORTRAITURE',
    alt: 'Night portrait of a woman in a white textured gown',
  },
  {
    file: 'IMG_2808.webp',
    label: '03 / EDITORIAL SERIES',
    alt: 'Fashion portrait in a flowing turquoise gown among tropical foliage',
  },
  {
    file: 'IMG_5011.jpg',
    label: '04 / FASHION LOOKBOOK',
    alt: 'Portrait of a woman in a pale green gown on a staircase',
  },
];

const marqueeItems = [
  'Portrait Photography',
  'Fashion Lookbooks',
  'Editorial Stories',
  'Lifestyle Sessions',
  'Night Portraits',
  'Couple Shoots',
  'Outdoor Sessions',
  'Signature Experience',
];

function getLagosTime() {
  try {
    return new Intl.DateTimeFormat('en-NG', {
      timeZone: 'Africa/Lagos',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    }).format(new Date());
  } catch {
    return 'WAT';
  }
}

function App() {
  const [filter, setFilter] = useState('All work');
  const [selected, setSelected] = useState<number | null>(null);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [heroIndex, setHeroIndex] = useState(0);
  const [lagosTime, setLagosTime] = useState(getLagosTime);
  const [enquiry, setEnquiry] = useState(initialEnquiry);
  const [copied, setCopied] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');
  const lightboxRef = useRef<HTMLDivElement>(null);

  const categories = ['All work', 'Portraits', 'Fashion', 'Editorial', 'Lifestyle'];

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 'All work': portfolio.length };
    for (const item of portfolio) {
      counts[item.category] = (counts[item.category] || 0) + 1;
    }
    return counts;
  }, []);

  const visiblePhotos = useMemo(
    () =>
      portfolio
        .map((photo, index) => ({ ...photo, index }))
        .filter((photo) => filter === 'All work' || photo.category === filter),
    [filter]
  );

  const current = selected === null ? null : portfolio[selected];

  // Auto-cycle hero photography slides (no video)
  useEffect(() => {
    const timer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, []);

  // Keep Lagos local time updated
  useEffect(() => {
    const timer = window.setInterval(() => setLagosTime(getLagosTime()), 30000);
    return () => window.clearInterval(timer);
  }, []);

  // Pedro-style scroll reveal observer (re-runs when portfolio filter changes)
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.reveal-up'));
    if (nodes.length === 0) return;

    const revealInView = () => {
      const cutoff = window.innerHeight + 80;
      for (const el of nodes) {
        if (!el.classList.contains('is-visible') && el.getBoundingClientRect().top <= cutoff) {
          el.classList.add('is-visible');
        }
      }
    };

    revealInView();

    if (typeof IntersectionObserver === 'undefined') {
      nodes.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.01, rootMargin: '120px 0px 120px 0px' }
    );
    nodes.forEach((el) => observer.observe(el));
    window.addEventListener('scroll', revealInView, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener('scroll', revealInView);
    };
  }, [filter]);

  // Lightbox keyboard & scroll lock
  useEffect(() => {
    if (selected === null) return;
    document.body.classList.add('lightbox-open');
    lightboxRef.current?.focus();
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setSelected(null);
      if (event.key === 'ArrowRight') {
        setSelected((value) => (value === null ? null : (value + 1) % portfolio.length));
      }
      if (event.key === 'ArrowLeft') {
        setSelected((value) =>
          value === null ? null : (value - 1 + portfolio.length) % portfolio.length
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.classList.remove('lightbox-open');
      window.removeEventListener('keydown', handleKey);
    };
  }, [selected]);

  const setField = (field: keyof Enquiry, value: string) =>
    setEnquiry((old) => ({ ...old, [field]: value }));

  const chosenService = bookingConfig.services.find((service) => service.name === enquiry.service);

  const message = [
    'Hello Boluwatife Photography, I would like to enquire about a shoot.',
    `Name: ${enquiry.name}`,
    `Contact: ${enquiry.phone}`,
    `Service: ${enquiry.service}`,
    `Preferred date: ${enquiry.date}`,
    `Preferred time: ${enquiry.time}`,
    `Location: ${enquiry.location}`,
    enquiry.inspiration ? `Inspiration: ${enquiry.inspiration}` : '',
    enquiry.notes ? `Notes: ${enquiry.notes}` : '',
    'I understand the date is subject to availability and this is an enquiry, not a confirmed booking.',
  ]
    .filter(Boolean)
    .join('\n');

  const submitEnquiry = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError('');
    if (!enquiry.service) {
      setFormError('Choose a session before continuing.');
      return;
    }
    if (!bookingConfig.whatsappNumber) {
      try {
        await navigator.clipboard.writeText(message);
        setCopied(true);
      } catch {
        setCopied(false);
      }
      setSubmitted(true);
      return;
    }
    window.open(
      `https://wa.me/${bookingConfig.whatsappNumber}?text=${encodeURIComponent(message)}`,
      '_blank',
      'noopener,noreferrer'
    );
    setSubmitted(true);
  };

  const resetEnquiry = () => {
    setSubmitted(false);
    setCopied(false);
    setEnquiry(initialEnquiry);
  };

  const scrollToBooking = () =>
    document.querySelector('#booking')?.scrollIntoView({ behavior: 'smooth' });

  return (
    <div className="min-h-screen bg-[#f6f4ef] text-[#141414]">
      {/* Sticky Top Navbar */}
      <header className="sticky top-0 z-40 border-b border-black/10 bg-[#f6f4ef]/98 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3.5 sm:px-8">
          <a
            href="#top"
            aria-label="Boluwatife Photography home"
            className="flex items-center gap-2.5 text-sm font-semibold tracking-tight text-[#141414]"
            data-testid="link-home"
          >
            <span className="h-2.5 w-2.5 rounded-full bg-[#e84c22]" />
            <span>Boluwatife Photography</span>
          </a>

          <nav
            className="hidden items-center gap-7 text-sm font-medium text-[#141414]/75 md:flex"
            aria-label="Main navigation"
          >
            <a href="#work" className="transition hover:text-[#141414]" data-testid="link-nav-work">
              Work
            </a>
            <a
              href="#sessions"
              className="transition hover:text-[#141414]"
              data-testid="link-nav-sessions"
            >
              Sessions
            </a>
            <a
              href="#about"
              className="transition hover:text-[#141414]"
              data-testid="link-nav-about"
            >
              About
            </a>
            <a
              href="#process"
              className="transition hover:text-[#141414]"
              data-testid="link-nav-process"
            >
              How it works
            </a>
            <a
              href="#policies"
              className="transition hover:text-[#141414]"
              data-testid="link-nav-policies"
            >
              Details
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <a
              href="#booking"
              className="hidden items-center gap-1.5 rounded-full bg-[#e84c22] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#cf3d16] sm:inline-flex"
              data-testid="link-nav-enquire"
            >
              Start a session <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-black/15 text-[#141414] md:hidden"
              aria-label={mobileMenu ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenu}
              onClick={() => setMobileMenu((v) => !v)}
              data-testid="button-mobile-menu"
            >
              {mobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Menu Drawer */}
        {mobileMenu && (
          <nav
            className="border-t border-black/10 bg-[#f6f4ef] px-5 py-4 md:hidden"
            aria-label="Mobile navigation"
          >
            <div className="flex flex-col gap-3 text-sm font-medium">
              <a href="#work" onClick={() => setMobileMenu(false)}>
                Work
              </a>
              <a href="#sessions" onClick={() => setMobileMenu(false)}>
                Sessions
              </a>
              <a href="#about" onClick={() => setMobileMenu(false)}>
                About
              </a>
              <a href="#process" onClick={() => setMobileMenu(false)}>
                How it works
              </a>
              <a href="#policies" onClick={() => setMobileMenu(false)}>
                Details
              </a>
              <a
                href="#booking"
                onClick={() => setMobileMenu(false)}
                className="mt-1 inline-flex w-fit items-center gap-1.5 rounded-full bg-[#e84c22] px-4 py-2 text-xs font-semibold text-white"
              >
                Start a session <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Full-Bleed Dark Photo Hero (Auto-cycling photography, no video) */}
        <section
          id="top"
          className="relative flex min-h-[88vh] flex-col justify-between overflow-hidden bg-[#0c0c0c] text-white"
        >
          {/* Background Slideshow */}
          <div className="pointer-events-none absolute inset-0">
            {heroSlides.map((slide, idx) => (
              <img
                key={slide.file}
                src={`${imageRoot}${slide.file}`}
                alt={slide.alt}
                fetchPriority={idx === 0 ? 'high' : 'auto'}
                className={`absolute inset-0 h-full w-full object-cover object-[50%_20%] transition-opacity duration-1000 ${
                  idx === heroIndex ? 'hero-slide-active opacity-60' : 'opacity-0'
                }`}
              />
            ))}
            <div className="absolute inset-0 bg-gradient-to-r from-[#0c0c0c] via-[#0c0c0c]/75 to-[#0c0c0c]/30" />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0c0c0c] via-transparent to-[#0c0c0c]/40" />
          </div>

          {/* Top Hero Bar */}
          <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 pt-6 text-[11px] uppercase tracking-[0.18em] text-white/65 sm:px-8">
            <span className="flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-[#e84c22]" />
              BOLUWATIFE PHOTOGRAPHY — PORTRAIT &amp; FASHION
            </span>
            <span className="hidden sm:inline">LAGOS, NG · {lagosTime}</span>
          </div>

          {/* Hero Main Content */}
          <div className="relative z-10 mx-auto grid w-full max-w-7xl items-end gap-10 px-5 py-14 sm:px-8 lg:grid-cols-12 lg:py-20">
            <div className="lg:col-span-8">
              <button
                type="button"
                onClick={() => setSelected(0)}
                className="hero-enter hero-enter-1 mb-6 inline-flex items-center gap-2.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-white backdrop-blur-md transition hover:border-[#e84c22] hover:bg-[#e84c22]/20"
              >
                <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#e84c22] text-white">
                  <Camera className="h-3 w-3" />
                </span>
                VIEW GALLERY · {portfolio.length} FRAMES
              </button>

              <h1 className="hero-enter hero-enter-2 font-display text-6xl font-extrabold uppercase leading-[0.88] tracking-tight text-white sm:text-7xl md:text-8xl lg:text-[7.25rem]">
                I MAKE
                <br />
                PHOTOS
                <br />
                PEOPLE <span className="text-[#e84c22]">FEEL.</span>
              </h1>

              <p className="hero-enter hero-enter-3 mt-6 max-w-xl text-sm leading-relaxed text-white/75 sm:text-base">
                I&apos;m Boluwatife, a portrait and fashion photographer based in Lagos. I create
                editorial portraits, fashion lookbooks, and lifestyle frames that feel like you—on
                your best day and every day after.
              </p>

              <div className="hero-enter hero-enter-4 mt-8 flex flex-wrap items-center gap-3">
                <a
                  href="#work"
                  className="inline-flex items-center gap-2 rounded-full bg-[#e84c22] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#cf3d16]"
                  data-testid="link-hero-work"
                >
                  Explore the work <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#booking"
                  className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/5 px-6 py-3 text-sm font-semibold text-white backdrop-blur-sm transition hover:border-white/50 hover:bg-white/10"
                >
                  Start a session <ArrowUpRight className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Right Metadata Strip */}
            <div className="hero-enter hero-enter-5 flex flex-col gap-4 border-t border-white/15 pt-5 text-xs text-white/70 lg:col-span-4 lg:border-t-0 lg:border-l lg:pl-8 lg:pt-0">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="uppercase tracking-[0.15em] text-white/45">Based in</span>
                <span className="font-medium text-white">Lagos, Nigeria</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="uppercase tracking-[0.15em] text-white/45">Focus</span>
                <span className="font-medium text-white">Portrait · Fashion · Editorial</span>
              </div>
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <span className="uppercase tracking-[0.15em] text-white/45">Local time</span>
                <span className="font-medium text-white">{lagosTime}</span>
              </div>
              <div className="flex items-center justify-between pt-1">
                <span className="uppercase tracking-[0.15em] text-white/45">Featured frame</span>
                <div className="flex items-center gap-1.5">
                  {heroSlides.map((slide, idx) => (
                    <button
                      key={slide.file}
                      type="button"
                      aria-label={`Show hero slide ${idx + 1}`}
                      onClick={() => setHeroIndex(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === heroIndex ? 'w-6 bg-[#e84c22]' : 'w-2 bg-white/30 hover:bg-white/60'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Infinite Marquee Strip */}
          <div className="marquee-wrap relative z-10 overflow-hidden border-t border-white/15 bg-black/40 py-3.5 backdrop-blur-sm">
            <div className="marquee-track">
              {[...marqueeItems, ...marqueeItems].map((item, idx) => (
                <span
                  key={`${item}-${idx}`}
                  className="font-editorial inline-flex items-center gap-8 px-4 text-lg italic text-white/80 sm:text-xl"
                >
                  <span>{item}</span>
                  <span className="h-1 w-1 rounded-full bg-[#e84c22]" />
                </span>
              ))}
            </div>
          </div>
        </section>

        {/* Sessions Section ("Six sessions. Same care either way.") */}
        <section id="sessions" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="reveal-up grid gap-8 border-b border-black/10 pb-12 lg:grid-cols-12 lg:items-end">
            <div className="lg:col-span-7">
              <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e84c22]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e84c22]" />
                SESSION MENU
              </p>
              <h2 className="font-editorial text-4xl leading-[1.05] text-[#141414] sm:text-5xl lg:text-6xl">
                Choose your frame.
                <br />
                <span className="italic text-[#e84c22]">Same care either way.</span>
              </h2>
            </div>
            <p className="text-sm leading-relaxed text-[#6b6660] lg:col-span-5">
              Every session includes curated, colour-graded &amp; retouched photographs selected from
              your proof gallery. Pick the setting that fits your story.
            </p>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {bookingConfig.services.map((service, index) => (
              <article
                key={service.name}
                style={{ transitionDelay: `${(index % 3) * 80}ms` }}
                data-testid={`service-${service.name.toLowerCase().replaceAll(' ', '-')}`}
                className="reveal-up group flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-6 transition duration-300 hover:-translate-y-1 hover:border-[#e84c22]/50 hover:shadow-xl"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold tracking-[0.14em] text-[#6b6660]">
                      0{index + 1}
                    </span>
                    <span className="rounded-full bg-[#f6f4ef] px-3 py-1 text-xs font-semibold text-[#141414]">
                      {service.images !== null ? `${service.images} edited images` : 'Bespoke'}
                    </span>
                  </div>
                  <h3 className="font-editorial mt-5 text-3xl text-[#141414]">{service.name}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6b6660]">{service.detail}</p>
                </div>

                <div className="mt-8 flex items-center justify-between border-t border-black/10 pt-4">
                  <span className="text-lg font-bold text-[#141414]">
                    {formatNaira(service.price)}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setField('service', service.name);
                      scrollToBooking();
                    }}
                    data-testid={`button-enquire-${service.name.toLowerCase().replaceAll(' ', '-')}`}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#141414] px-4 py-2 text-xs font-semibold text-white transition group-hover:bg-[#e84c22]"
                  >
                    Book session <ArrowUpRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* Filterable Photo Portfolio ("New work, frame by frame.") */}
        <section
          id="work"
          className="border-y border-black/10 bg-[#ede9e0]/60 py-20 lg:py-28"
        >
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="reveal-up grid gap-6 lg:grid-cols-12 lg:items-end">
              <div className="lg:col-span-7">
                <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e84c22]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#e84c22]" />
                  SELECTED WORK
                </p>
                <h2 className="font-editorial text-4xl leading-[1.05] text-[#141414] sm:text-5xl lg:text-6xl">
                  New work,
                  <br />
                  <span className="italic text-[#e84c22]">frame by frame.</span>
                </h2>
              </div>
              <p className="text-sm leading-relaxed text-[#6b6660] lg:col-span-5">
                Portraits, fashion lookbooks, editorial studies, and street lifestyle frames. Click
                any photograph to open the full-screen viewer.
              </p>
            </div>

            {/* Category Filter Pills with Live Counts */}
            <div
              className="mt-8 flex flex-wrap items-center gap-2.5"
              role="group"
              aria-label="Filter portfolio by category"
            >
              {categories.map((category) => {
                const active = filter === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setFilter(category)}
                    aria-pressed={active}
                    data-testid={`filter-${category.toLowerCase().replaceAll(' ', '-')}`}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-[#141414] text-white shadow-sm'
                        : 'border border-black/15 bg-white text-[#141414]/80 hover:border-black/30 hover:text-[#141414]'
                    }`}
                  >
                    <span>{category}</span>
                    <span
                      className={`text-[11px] ${active ? 'text-white/70' : 'text-[#6b6660]'}`}
                    >
                      {categoryCounts[category] ?? 0}
                    </span>
                  </button>
                );
              })}
              <span
                className="ml-auto text-xs font-semibold uppercase tracking-[0.14em] text-[#6b6660]"
                data-testid="text-work-count"
              >
                {String(visiblePhotos.length).padStart(2, '0')} frames
              </span>
            </div>

            {/* Portfolio Card Grid */}
            <div
              className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
              data-testid="portfolio-grid"
            >
              {visiblePhotos.map((photo, idx) => (
                <button
                  key={photo.file}
                  type="button"
                  style={{ transitionDelay: `${(idx % 4) * 70}ms` }}
                  onClick={() => setSelected(photo.index)}
                  aria-label={`View ${photo.category.toLowerCase()} photograph: ${photo.alt}`}
                  data-testid={`button-open-photo-${photo.file.replace(/\.(jpg|webp)$/, '')}`}
                  className="reveal-up group flex flex-col overflow-hidden rounded-2xl border border-black/10 bg-white text-left transition duration-300 hover:-translate-y-1.5 hover:shadow-xl"
                >
                  <div className="relative aspect-[3/4] w-full overflow-hidden bg-[#e4dfd5]">
                    <img
                      src={`${imageRoot}${photo.file}`}
                      alt={photo.alt}
                      decoding="async"
                      className="h-full w-full object-cover object-[50%_20%] transition duration-700 ease-out group-hover:scale-105"
                    />
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-[#141414] backdrop-blur-sm">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#e84c22]" />
                      {photo.category}
                    </span>
                    <span className="absolute top-3 right-3 rounded-full bg-black/65 px-2.5 py-1 text-[10px] font-semibold text-white backdrop-blur-sm">
                      #{String(photo.index + 1).padStart(2, '0')}
                    </span>
                    <span className="pointer-events-none absolute right-3 bottom-3 translate-y-2 rounded-full bg-[#141414]/85 px-3 py-1 text-[11px] font-semibold text-white opacity-0 backdrop-blur-sm transition duration-300 group-hover:translate-y-0 group-hover:opacity-100">
                      Open frame ↗
                    </span>
                  </div>

                  <div className="flex flex-1 flex-col justify-between p-4">
                    <p className="line-clamp-2 text-xs leading-relaxed text-[#6b6660]">
                      {photo.alt}
                    </p>
                    <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#141414] transition group-hover:text-[#e84c22]">
                      View frame <ArrowUpRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* About & Metrics ("Portrait & fashion photographer.") */}
        <section id="about" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="reveal-up grid items-center gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-black/10 bg-[#ede9e0] shadow-md">
                <img
                  src={`${imageRoot}IMG_0339.jpg`}
                  alt="Seated portrait of a woman in a burgundy lace dress"
                  loading="lazy"
                  className="aspect-[4/5] w-full object-cover object-[50%_20%]"
                />
              </div>
              <div className="mt-3 flex items-center justify-between px-1 text-xs text-[#6b6660]">
                <span>Boluwatife Photography</span>
                <span>Lagos, Nigeria</span>
              </div>
            </div>

            <div className="lg:col-span-7">
              <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e84c22]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e84c22]" />
                ABOUT BOLUWATIFE
              </p>
              <h2 className="font-editorial text-4xl leading-[1.05] text-[#141414] sm:text-5xl lg:text-6xl">
                Portrait and fashion
                <br />
                <span className="italic text-[#e84c22]">photographer.</span>
              </h2>

              <div className="mt-6 space-y-4 text-sm leading-relaxed text-[#6b6660] sm:text-base">
                <p>
                  Good portraiture is a conversation. I make space for you to settle in, find your
                  rhythm, and be met with a camera that is paying attention.
                </p>
                <p>
                  From a quiet indoor portrait to a fashion frame shaped by the city outside, every
                  session starts with who you are—not a rigid template.
                </p>
              </div>

              {/* Editorial Stats */}
              <div className="mt-10 grid grid-cols-3 gap-6 border-y border-black/10 py-6">
                <div>
                  <div className="font-editorial text-4xl text-[#e84c22] sm:text-5xl">
                    {String(portfolio.length)}
                  </div>
                  <div className="mt-1 text-xs text-[#6b6660]">Curated portfolio frames</div>
                </div>
                <div>
                  <div className="font-editorial text-4xl text-[#141414] sm:text-5xl">
                    0{bookingConfig.services.length}
                  </div>
                  <div className="mt-1 text-xs text-[#6b6660]">Tailored session types</div>
                </div>
                <div>
                  <div className="font-editorial text-4xl text-[#141414] sm:text-5xl">72h</div>
                  <div className="mt-1 text-xs text-[#6b6660]">Standard edit delivery</div>
                </div>
              </div>

              <a
                href="#process"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-[#141414] transition hover:text-[#e84c22]"
                data-testid="link-approach-enquire"
              >
                See how a shoot works <ArrowRight className="h-4 w-4" />
              </a>
            </div>
          </div>
        </section>

        {/* 4-Step Bento Process ("How it works") */}
        <section id="process" className="border-t border-black/10 bg-[#ede9e0]/60 py-20 lg:py-28">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="reveal-up mb-12">
              <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e84c22]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e84c22]" />
                PROCESS
              </p>
              <h2 className="font-editorial text-4xl leading-[1.05] text-[#141414] sm:text-5xl">
                How it <span className="italic text-[#e84c22]">works</span>
              </h2>
            </div>

            <div className="grid gap-5 md:grid-cols-2">
              {/* Step 01 */}
              <div className="reveal-up rounded-2xl border border-black/10 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lg">
                <span className="text-xs font-semibold tracking-[0.14em] text-[#e84c22]">01</span>
                <h3 className="font-editorial mt-3 text-3xl text-[#141414]">
                  Share your vision &amp; date
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6b6660]">
                  Pick a session type, send your preferred date, location, and any moodboard or
                  inspiration link. A 50% deposit confirms your slot.
                </p>
              </div>

              {/* Step 02 */}
              <div style={{ transitionDelay: '80ms' }} className="reveal-up rounded-2xl border border-black/10 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lg">
                <span className="text-xs font-semibold tracking-[0.14em] text-[#e84c22]">02</span>
                <h3 className="font-editorial mt-3 text-3xl text-[#141414]">
                  The shoot session
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6b6660]">
                  We meet on location or indoors with guided direction, relaxed pacing, and lighting
                  tailored to your look—never rushed.
                </p>
              </div>

              {/* Step 03 with Mini Proof Gallery UI */}
              <div style={{ transitionDelay: '140ms' }} className="reveal-up flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lg">
                <div className="mb-6 rounded-xl border border-black/10 bg-[#f6f4ef] p-4">
                  <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6b6660]">
                    <span>Proof Gallery</span>
                    <span className="rounded-full bg-[#e84c22]/15 px-2.5 py-0.5 text-[#e84c22]">
                      5 selected
                    </span>
                  </div>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                      <span className="font-medium text-[#141414]">Frame_014_Portrait.jpg</span>
                      <span className="text-[#e84c22]">Selected ✓</span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                      <span className="font-medium text-[#141414]">Frame_029_Editorial.jpg</span>
                      <span className="text-[#e84c22]">Selected ✓</span>
                    </div>
                  </div>
                </div>
                <div>
                  <span className="text-xs font-semibold tracking-[0.14em] text-[#e84c22]">03</span>
                  <h3 className="font-editorial mt-2 text-3xl text-[#141414]">
                    Select your favourites
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6b6660]">
                    Review your proof gallery after the shoot and pick the exact frames you want
                    retouched and colour-graded.
                  </p>
                </div>
              </div>

              {/* Step 04 with Mini Delivery UI */}
              <div style={{ transitionDelay: '200ms' }} className="reveal-up flex flex-col justify-between rounded-2xl border border-black/10 bg-white p-7 transition duration-300 hover:-translate-y-1 hover:shadow-lg">
                <div className="mb-6 rounded-xl border border-black/10 bg-[#f6f4ef] p-4">
                  <div className="mb-3 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.12em] text-[#6b6660]">
                    <span>Final Delivery</span>
                    <span className="inline-flex items-center gap-1 text-[#141414]">
                      <Clock className="h-3 w-3 text-[#e84c22]" /> 72h Standard
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-[#141414] px-4 py-3 text-xs text-white">
                    <span className="inline-flex items-center gap-2 font-medium">
                      <Sparkles className="h-3.5 w-3.5 text-[#e84c22]" />
                      High-res edited gallery ready
                    </span>
                    <span className="text-white/70">8h express available</span>
                  </div>
                </div>
                <div>
                  <span className="text-xs font-semibold tracking-[0.14em] text-[#e84c22]">04</span>
                  <h3 className="font-editorial mt-2 text-3xl text-[#141414]">
                    Retouching &amp; final delivery
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6b6660]">
                    Your edited photographs are delivered within 72 hours of selection—with
                    same-day or 8-hour express turnaround available when needed.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Booking Enquiry Form */}
        <section id="booking" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 lg:py-28">
          <div className="grid gap-12 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e84c22]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e84c22]" />
                START A SESSION
              </p>
              <h2 className="font-editorial text-4xl leading-[1.05] text-[#141414] sm:text-5xl">
                Tell me what
                <br />
                you&apos;re <span className="italic text-[#e84c22]">imagining.</span>
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-[#6b6660]">
                A few details are enough to begin. I&apos;ll follow up on WhatsApp to talk through
                the concept, location, and date availability.
              </p>

              <div className="mt-8 rounded-2xl border border-black/10 bg-white p-5">
                <span className="text-[11px] font-semibold uppercase tracking-[0.15em] text-[#6b6660]">
                  Selected session summary
                </span>
                {chosenService ? (
                  <div className="mt-2 flex items-baseline justify-between">
                    <b className="font-editorial text-2xl text-[#141414]">{chosenService.name}</b>
                    <span className="text-sm font-bold text-[#e84c22]">
                      {formatNaira(chosenService.price)}
                      {chosenService.images !== null ? ` · ${chosenService.images} edits` : ''}
                    </span>
                  </div>
                ) : (
                  <p className="mt-2 text-sm text-[#6b6660]">
                    Choose a session on the form to see pricing and included edits.
                  </p>
                )}
              </div>
            </div>

            <div className="lg:col-span-7">
              {submitted ? (
                <div
                  className="rounded-2xl border border-black/10 bg-white p-8"
                  role="status"
                  data-testid="status-enquiry-submitted"
                >
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-[#e84c22] text-white">
                    <Check className="h-5 w-5" />
                  </div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#e84c22]">
                    Enquiry prepared
                  </p>
                  <h3 className="font-editorial mt-2 text-3xl text-[#141414]">
                    {bookingConfig.whatsappNumber
                      ? 'Your message is ready.'
                      : copied
                        ? 'Your message is copied.'
                        : 'Your details are here.'}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#6b6660]">
                    WhatsApp should open with your enquiry. Your preferred date remains subject to
                    availability; this is not a confirmed booking yet.
                  </p>
                  <div className="mt-5 rounded-xl bg-[#f6f4ef] p-4 text-sm">
                    <div className="font-semibold text-[#141414]">{enquiry.service}</div>
                    <div className="text-[#6b6660]">
                      {enquiry.name} · {enquiry.date || 'Date to be discussed'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={resetEnquiry}
                    data-testid="button-new-enquiry"
                    className="mt-6 rounded-full border border-black/20 px-5 py-2.5 text-xs font-semibold text-[#141414] transition hover:bg-[#141414] hover:text-white"
                  >
                    Prepare another enquiry
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={submitEnquiry}
                  data-testid="form-booking"
                  className="rounded-2xl border border-black/10 bg-white p-6 sm:p-8"
                >
                  <div className="mb-6 flex items-center justify-between text-[11px] font-semibold uppercase tracking-[0.15em] text-[#6b6660]">
                    <span>01 — YOUR DETAILS</span>
                    <span>* Required</span>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#141414]">
                      <span>Full name *</span>
                      <input
                        required
                        autoComplete="name"
                        value={enquiry.name}
                        onChange={(e) => setField('name', e.target.value)}
                        placeholder="Your name"
                        data-testid="input-full-name"
                        className="rounded-xl border border-black/15 bg-[#f6f4ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#e84c22]"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#141414]">
                      <span>Contact number *</span>
                      <input
                        required
                        type="tel"
                        autoComplete="tel"
                        value={enquiry.phone}
                        onChange={(e) => setField('phone', e.target.value)}
                        placeholder="+234 ..."
                        data-testid="input-contact-number"
                        className="rounded-xl border border-black/15 bg-[#f6f4ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#e84c22]"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#141414]">
                      <span>Session *</span>
                      <select
                        required
                        value={enquiry.service}
                        onChange={(e) => setField('service', e.target.value)}
                        data-testid="select-session"
                        className="rounded-xl border border-black/15 bg-[#f6f4ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#e84c22]"
                      >
                        <option value="">Choose a session</option>
                        {bookingConfig.services.map((service) => (
                          <option key={service.name} value={service.name}>
                            {service.name} — {formatNaira(service.price)}
                          </option>
                        ))}
                      </select>
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#141414]">
                      <span>Preferred date *</span>
                      <input
                        required
                        type="date"
                        min={new Date().toISOString().slice(0, 10)}
                        value={enquiry.date}
                        onChange={(e) => setField('date', e.target.value)}
                        data-testid="input-preferred-date"
                        className="rounded-xl border border-black/15 bg-[#f6f4ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#e84c22]"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#141414]">
                      <span>Preferred time *</span>
                      <input
                        required
                        type="time"
                        value={enquiry.time}
                        onChange={(e) => setField('time', e.target.value)}
                        data-testid="input-preferred-time"
                        className="rounded-xl border border-black/15 bg-[#f6f4ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#e84c22]"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#141414]">
                      <span>Location *</span>
                      <input
                        required
                        value={enquiry.location}
                        onChange={(e) => setField('location', e.target.value)}
                        placeholder="City or preferred location"
                        data-testid="input-location"
                        className="rounded-xl border border-black/15 bg-[#f6f4ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#e84c22]"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#141414] sm:col-span-2">
                      <span>
                        Inspiration link <em className="font-normal text-[#6b6660]">Optional</em>
                      </span>
                      <input
                        type="url"
                        value={enquiry.inspiration}
                        onChange={(e) => setField('inspiration', e.target.value)}
                        placeholder="https://"
                        data-testid="input-inspiration-link"
                        className="rounded-xl border border-black/15 bg-[#f6f4ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#e84c22]"
                      />
                    </label>

                    <label className="flex flex-col gap-1.5 text-xs font-medium text-[#141414] sm:col-span-2">
                      <span>
                        Anything else? <em className="font-normal text-[#6b6660]">Optional</em>
                      </span>
                      <textarea
                        rows={3}
                        value={enquiry.notes}
                        onChange={(e) => setField('notes', e.target.value)}
                        placeholder="A little about the idea you have in mind…"
                        data-testid="input-notes"
                        className="rounded-xl border border-black/15 bg-[#f6f4ef] px-3.5 py-2.5 text-sm outline-none focus:border-[#e84c22]"
                      />
                    </label>
                  </div>

                  {formError && (
                    <p
                      className="mt-4 text-xs font-semibold text-[#e84c22]"
                      role="alert"
                      data-testid="status-form-error"
                    >
                      {formError}
                    </p>
                  )}

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
                    <p className="text-xs text-[#6b6660]">
                      Sending this enquiry opens WhatsApp and does not confirm a booking yet.
                    </p>
                    <button
                      type="submit"
                      data-testid="button-submit-enquiry"
                      className="inline-flex items-center gap-2 rounded-full bg-[#e84c22] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#cf3d16]"
                    >
                      Prepare enquiry <ArrowRight className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        {/* Policies ("Before we begin — The small print.") */}
        <section id="policies" className="border-t border-black/10 bg-[#ede9e0]/60 py-16 lg:py-20">
          <div className="mx-auto max-w-7xl px-5 sm:px-8">
            <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e84c22]">
                  BEFORE WE BEGIN
                </p>
                <h2 className="font-editorial text-4xl text-[#141414]">
                  The small <span className="italic text-[#e84c22]">print.</span>
                </h2>
              </div>
              <p className="text-sm text-[#6b6660]">
                Clear expectations make room for better photographs.
              </p>
            </div>

            <div className="grid gap-5 md:grid-cols-3">
              <div className="rounded-2xl border border-black/10 bg-white p-6">
                <span className="text-xs font-semibold text-[#e84c22]">01</span>
                <h3 className="font-editorial mt-2 text-2xl">Booking &amp; payment</h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#6b6660]">
                  {bookingConfig.policies.slice(0, 2).map((p) => (
                    <li key={p}>• {p}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-black/10 bg-white p-6">
                <span className="text-xs font-semibold text-[#e84c22]">02</span>
                <h3 className="font-editorial mt-2 text-2xl">Editing &amp; delivery</h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#6b6660]">
                  {bookingConfig.policies.slice(2, 6).map((p) => (
                    <li key={p}>• {p}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-2xl border border-black/10 bg-white p-6">
                <span className="text-xs font-semibold text-[#e84c22]">03</span>
                <h3 className="font-editorial mt-2 text-2xl">Late sessions</h3>
                <ul className="mt-3 space-y-2 text-xs leading-relaxed text-[#6b6660]">
                  <li>• {bookingConfig.policies[6]}</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Bottom Dark Editorial Closing Banner */}
        <section id="contact" className="bg-[#0c0c0c] py-20 text-white lg:py-24">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 sm:px-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <p className="mb-3 flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#e84c22]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#e84c22]" />
                READY WHEN YOU ARE
              </p>
              <h2 className="font-editorial text-4xl leading-[1.05] sm:text-6xl">
                Have a shoot in mind
                <br />
                <span className="italic text-[#e84c22]">or a story to tell?</span>
              </h2>
              <p className="mt-4 max-w-lg text-sm leading-relaxed text-white/70">
                Start with a note. We&apos;ll find the right light, the right place, and the version
                of you that feels most at home.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <a
                  href="#booking"
                  data-testid="link-contact-enquire"
                  className="inline-flex items-center gap-2 rounded-full bg-[#e84c22] px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#cf3d16]"
                >
                  Start an enquiry <ArrowUpRight className="h-4 w-4" />
                </a>
                <a
                  href="https://www.instagram.com/boluwatifephotographyco/"
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="link-social-instagram"
                  className="inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-xs font-semibold text-white/90 transition hover:border-white/50"
                >
                  <Instagram className="h-4 w-4" /> @boluwatifephotographyco
                </a>
              </div>
            </div>

            <div className="lg:col-span-5">
              <div className="overflow-hidden rounded-3xl border border-white/10">
                <img
                  src={`${imageRoot}IMG_6956.jpg`}
                  alt="Full-length night portrait of a woman in a white gown"
                  loading="lazy"
                  className="aspect-[4/5] w-full object-cover object-[50%_20%]"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-[#0c0c0c] py-10 text-xs text-white/60">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-6 px-5 sm:flex-row sm:items-center sm:px-8">
          <a
            href="#top"
            className="flex items-center gap-2 font-semibold text-white"
            data-testid="link-footer-home"
          >
            <img src="/brand-logo.png" alt="BP" className="h-6 w-6 rounded-full object-cover" />
            <span>Boluwatife Photography</span>
          </a>

          <div className="flex flex-wrap gap-6" id="social">
            <a
              href="https://www.instagram.com/boluwatifephotographyco/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
              data-testid="link-footer-social-instagram"
            >
              Instagram
            </a>
            <a
              href="https://www.tiktok.com/@boluwatife_photography"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
              data-testid="link-footer-social-tiktok"
            >
              TikTok
            </a>
            <a
              href="https://x.com/CreativeBolu"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white"
              data-testid="link-footer-social-x"
            >
              X (@CreativeBolu)
            </a>
          </div>

          <span>© {new Date().getFullYear()} BOLUWATIFE PHOTOGRAPHY</span>
        </div>
      </footer>

      {/* Fullscreen Lightbox */}
      {current && selected !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 p-4 text-white backdrop-blur-md"
          role="dialog"
          aria-modal="true"
          aria-label="Portfolio image viewer"
          tabIndex={-1}
          ref={lightboxRef}
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelected(null);
          }}
          data-testid="dialog-lightbox"
        >
          <button
            type="button"
            aria-label="Close image viewer"
            onClick={() => setSelected(null)}
            data-testid="button-close-lightbox"
            className="absolute top-5 right-5 flex h-10 w-10 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
          >
            <X className="h-5 w-5" />
          </button>

          <button
            type="button"
            aria-label="Previous photograph"
            onClick={() => setSelected((selected - 1 + portfolio.length) % portfolio.length)}
            data-testid="button-previous-photo"
            className="absolute left-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 sm:left-6"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <figure className="lightbox-animate flex max-h-[88vh] max-w-4xl flex-col items-center">
            <img
              src={`${imageRoot}${current.file}`}
              alt={current.alt}
              className="max-h-[78vh] w-auto rounded-xl object-contain shadow-2xl"
            />
            <figcaption className="mt-4 flex w-full items-center justify-between gap-4 text-xs text-white/75">
              <span>
                <strong className="text-[#e84c22]">{current.category}</strong> — {current.alt}
              </span>
              <span className="shrink-0 font-semibold">
                {String(selected + 1).padStart(2, '0')} / {String(portfolio.length).padStart(2, '0')}
              </span>
            </figcaption>
          </figure>

          <button
            type="button"
            aria-label="Next photograph"
            onClick={() => setSelected((selected + 1) % portfolio.length)}
            data-testid="button-next-photo"
            className="absolute right-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white transition hover:bg-white/20 sm:right-6"
          >
            <ArrowRight className="h-5 w-5" />
          </button>
        </div>
      )}
    </div>
  );
}

export default App;
