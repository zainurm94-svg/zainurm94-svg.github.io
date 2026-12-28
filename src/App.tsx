import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ArrowLeft } from 'lucide-react';
import seed from '../shared/content.json';
import type { Content } from './types';
import Header from './components/Header';
import { applyLanguage, effectiveLanguage } from './lib/i18n';
import { PageLoader, reducedMotion } from './components/Motion';
import Portfolio from './pages/Portfolio';
import ProjectDetail from './pages/ProjectDetail';

export default function App() {
  const content = seed as Content;
  const [route, setRoute] = useState(window.location.pathname);
  const [loading, setLoading] = useState(true);
  const overlay = useRef<HTMLDivElement>(null);
  const navigating = useRef(false);
  const entranceDelay = useRef(loading ? 0.82 : 0);
  useEffect(() => {
    const pop = () => {
      entranceDelay.current = 0;
      setRoute(window.location.pathname);
      setTimeout(() => {
        const target = window.location.hash
          ? document.getElementById(window.location.hash.slice(1))
          : null;
        if (target) target.scrollIntoView({ behavior: 'instant' });
        else window.scrollTo(0, 0);
      }, 100);
    };
    window.addEventListener('popstate', pop);
    return () => {
      window.removeEventListener('popstate', pop);
    };
  }, []);
  useEffect(() => {
    document.title = `${content.profile.name} - ${content.profile.role}`;
  }, [content.profile]);
  const navigate = useCallback((to: string) => {
    if (navigating.current) return;
    const target = new URL(to, window.location.origin);
    if (target.pathname === window.location.pathname) {
      if (target.hash)
        document
          .querySelector(target.hash)
          ?.scrollIntoView({ behavior: reducedMotion() ? 'instant' : 'smooth' });
      else window.scrollTo({ top: 0, behavior: reducedMotion() ? 'instant' : 'smooth' });
      return;
    }
    const apply = () => {
      entranceDelay.current = 0;
      window.history.pushState({}, '', target.pathname + target.hash);
      setRoute(target.pathname);
      window.scrollTo(0, 0);
      requestAnimationFrame(() =>
        document.getElementById('main-content')?.focus({ preventScroll: true }),
      );
      if (target.hash)
        setTimeout(
          () =>
            document.getElementById(target.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }),
          140,
        );
    };
    if (reducedMotion() || !overlay.current) {
      apply();
      return;
    }
    navigating.current = true;
    gsap
      .timeline({
        onComplete: () => {
          navigating.current = false;
        },
      })
      .set(overlay.current, { yPercent: 100 })
      .to(overlay.current, { yPercent: 0, duration: 0.5, ease: 'power4.inOut' })
      .call(apply)
      .to(overlay.current, { yPercent: -100, duration: 0.65, ease: 'power4.inOut', delay: 0.05 })
      .set(overlay.current, { yPercent: 100 });
  }, []);
  const [visitorLang, setVisitorLang] = useState('');
  const language = effectiveLanguage(content.settings);
  useEffect(() => {
    applyLanguage(language);
  }, [language, visitorLang]);
  const slug = route.startsWith('/projects/')
    ? route.slice('/projects/'.length).replace(/\/$/, '')
    : '';
  const project = content.projects.find((item) => item.slug === slug);
  return (
    <>
      <a className="skip-link" href="#main-content">
        Lewati ke konten
      </a>
      <Header
        profile={content.profile}
        copy={content.copy}
        isHome={route === '/'}
        navigate={navigate}
        language={content.settings?.languageMode ? language : undefined}
        onLanguage={setVisitorLang}
      />
      <div id="main-content" tabIndex={-1}>
        {route === '/' ? (
          <Portfolio content={content} navigate={navigate} entranceDelay={entranceDelay.current} />
        ) : project ? (
          <ProjectDetail key={project.id} project={project} content={content} navigate={navigate} />
        ) : (
          <main className="not-found">
            <span className="eyebrow">404 / A SMALL DETOUR</span>
            <h1>
              Nothing here.
              <br />
              Plenty to explore.
            </h1>
            <a
              className="button primary"
              href="/"
              onClick={(event) => {
                event.preventDefault();
                navigate('/');
              }}
            >
              <ArrowLeft size={16} />
              Back to home
            </a>
          </main>
        )}
      </div>
      {loading && (
        <PageLoader
          brand={content.profile.brand}
          caption={content.copy.loadingCaption}
          onComplete={() => setLoading(false)}
        />
      )}
      <div className="page-transition-shell" aria-hidden="true">
        <div ref={overlay} className="page-transition">
          <span>{content.profile.brand}.</span>
        </div>
      </div>
    </>
  );
}
