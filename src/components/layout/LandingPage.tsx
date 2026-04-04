import React, { useEffect, useRef, useState } from 'react';
import './LandingPage.css';
import { useStore } from '../../store/useStore';
import heroImg from '../../assets/hero.png';

export const LandingPage: React.FC = () => {
  const setAppState = useStore((state) => state.setAppState);
  
  const loaderRef = useRef<HTMLDivElement>(null);
  const counterRef = useRef<HTMLDivElement>(null);
  const barRef = useRef<HTMLDivElement>(null);
  const heroHeadingRef = useRef<HTMLHeadingElement>(null);
  const heroSubRef = useRef<HTMLParagraphElement>(null);
  const heroCtasRef = useRef<HTMLDivElement>(null);
  const cursorRef = useRef<HTMLDivElement>(null);
  const trailRef = useRef<HTMLDivElement>(null);
  
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // @ts-ignore
    const gsap = window.gsap;
    if (!gsap) return;

    // 1. Counter animation
    const counterObj = { val: 0 };
    gsap.to(counterObj, {
      val: 100,
      duration: 2.5,
      ease: "power2.inOut",
      onUpdate: () => {
        if (counterRef.current) {
          counterRef.current.textContent = String(Math.floor(counterObj.val)).padStart(3, '0');
        }
        if (barRef.current) {
          barRef.current.style.width = `${counterObj.val}%`;
        }
      }
    });

    // 2. Wipe Left & Reveal
    gsap.to(loaderRef.current, {
      x: '-100%',
      duration: 1.0,
      ease: "expo.inOut",
      delay: 2.5,
      onComplete: () => {
        setLoaded(true);
        document.body.style.overflow = 'auto'; // Re-enable scrolling on body if needed, but we used wrapper
      }
    });
    
    gsap.to(counterRef.current, { opacity: 0, duration: 0.3, delay: 2.3 });

    // 3. Hero Heading Cuboid Roll
    const letters = heroHeadingRef.current?.querySelectorAll('.hero-letter');
    if (letters) {
      gsap.fromTo(Array.from(letters), 
        { y: '110%', rotateX: -90, transformOrigin: '50% 100%' },
        {
          y: '0%',
          rotateX: 0,
          duration: 0.7,
          ease: "back.out(1.2)",
          stagger: { each: 0.06, from: 'start' },
          delay: 3.3
        }
      );
    }

    // Fade in sub/CTAs
    gsap.to(heroSubRef.current, { opacity: 1, y: 0, duration: 0.8, delay: 3.8 });
    gsap.to(heroCtasRef.current, { opacity: 1, y: 0, duration: 0.8, delay: 4.0 });

  }, []);

  // 4. Custom Cursor
  useEffect(() => {
    // @ts-ignore
    const gsap = window.gsap;
    if (!gsap) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (cursorRef.current) {
        gsap.to(cursorRef.current, {
          x: e.clientX,
          y: e.clientY,
          duration: 0.1,
          ease: 'power2.out',
          overwrite: true
        });
      }
      if (trailRef.current) {
        gsap.to(trailRef.current, {
          x: e.clientX,
          y: e.clientY,
          duration: 0.7,
          ease: 'power3.out',
          overwrite: true
        });
      }
    };
    
    document.addEventListener('mousemove', handleMouseMove);
    return () => document.removeEventListener('mousemove', handleMouseMove);
  }, []);

  // 5. Bento Grid Intersection Observer
  useEffect(() => {
    const ob = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.intersectionRatio >= 0.5) {
          const card = entry.target as HTMLElement;
          const texts = card.querySelectorAll('.card-reveal');
          card.classList.add('card-visible');
          texts.forEach((el, i) => {
            setTimeout(() => el.classList.add('text-in'), i * 120);
          });
          ob.unobserve(card);
        }
      });
    }, { threshold: 0.5 });
    
    document.querySelectorAll('.bento-card').forEach(c => ob.observe(c));
    return () => ob.disconnect();
  }, []);

  // 6. Parallax Team
  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      document.querySelectorAll('.team-row-1 .team-card').forEach((card: any) => {
        card.style.transform = `translateY(${scrollY * 0.03}px)`;
      });
      document.querySelectorAll('.team-row-2 .team-card').forEach((card: any) => {
        card.style.transform = `translateY(${scrollY * 0.05}px)`;
      });
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const headingText = "Legacy to Logic";
  
  return (
    <div className={`landing-page-root ${loaded ? 'landing-scrollable' : ''}`}>
      
      {/* ── Custom Cursor ── */}
      <div className="cursor-trail" ref={trailRef}></div>
      <div className="custom-cursor" ref={cursorRef}></div>

      {/* ── Loader ── */}
      <div className="loader-panel" ref={loaderRef}>
        <div className="loader-bar" ref={barRef}></div>
        <div className="loader-counter" ref={counterRef}>000</div>
      </div>

      {/* ── Hero Section ── */}
      <section className="hero">
        {/* Floating assets simulated with CSS empty divs */}
        <div className="float-asset asset-1"></div>
        <div className="float-asset asset-2"></div>
        <div className="float-asset asset-3"></div>
        
        <div className="hero-content">
          <div className="hero-label">◇ AI WIRE SCANNER</div>
          
          <h1 className="hero-heading" aria-label="Legacy to Logic" ref={heroHeadingRef}>
            {headingText.split(' ').map((word, wIdx) => (
              <React.Fragment key={wIdx}>
                {word.split('').map((letter, lIdx) => (
                  <div key={lIdx} className="letter-wrap">
                    <span className="hero-letter">{letter}</span>
                  </div>
                ))}
                {wIdx < 2 && <span>&nbsp;</span>}
              </React.Fragment>
            ))}
          </h1>
          
          <p className="hero-sub" ref={heroSubRef}>Stop manually transcribing blueprints.</p>
          
          <div className="hero-ctas" ref={heroCtasRef}>
            <button className="btn-primary" onClick={() => setAppState('dashboard')}>Launch Extraction Tool</button>
            <button className="btn-ghost" onClick={() => document.getElementById('bento')?.scrollIntoView({ behavior: 'smooth' })}>
              See How It Works ↓
            </button>
          </div>
        </div>
      </section>

      {/* ── Bento Grid Section ── */}
      <section className="bento-section" id="bento">
        <div className="bento-grid">
          
          {/* Card 1 (Wide Highlight) */}
          <div className="bento-card bento-card-wide highlight">
            <div className="bento-number">01</div>
            <h3 className="bento-title card-reveal from-bottom">Instant Netlist Extraction</h3>
            <p className="bento-body card-reveal from-bottom">Convert dense 2D wire harness diagrams into structured digital netlists in milliseconds using advanced OCR and geometric parsing.</p>
            {/* Concentric circles SVG */}
            <svg viewBox="0 0 100 100" className="card-art">
              <circle cx="50" cy="50" r="10"/><circle cx="50" cy="50" r="22"/>
              <circle cx="50" cy="50" r="36"/><circle cx="50" cy="50" r="48"/>
            </svg>
          </div>

          {/* Card 2 (Tall) */}
          <div className="bento-card bento-card-tall">
            <div className="bento-number">02</div>
            <h3 className="bento-title card-reveal from-left">Neural Parsing Engine</h3>
            <p className="bento-body card-reveal from-left">Our proprietary graph-based algorithms untangle connector routing, splice junctions, and overlapping wire loops with 99.8% precision.</p>
            {/* Graph nodes SVG */}
            <svg viewBox="0 0 100 100" className="card-art">
              <circle cx="20" cy="50" r="5"/><circle cx="50" cy="20" r="5"/>
              <circle cx="80" cy="50" r="5"/><circle cx="50" cy="80" r="5"/>
              <circle cx="50" cy="50" r="5"/>
              <line x1="20" y1="50" x2="50" y2="50"/><line x1="50" y1="20" x2="50" y2="50"/>
              <line x1="80" y1="50" x2="50" y2="50"/><line x1="50" y1="80" x2="50" y2="50"/>
            </svg>
          </div>

          {/* Card 3 (Sm) */}
          <div className="bento-card bento-card-sm">
            <div className="bento-number">03</div>
            <h3 className="bento-title card-reveal from-right">3D Digital Twins</h3>
            <p className="bento-body card-reveal from-right">Auto-generate GLB models from 2D logic.</p>
            {/* AR cube wireframe SVG */}
            <svg viewBox="0 0 100 100" className="card-art">
              <rect x="20" y="30" width="45" height="45" rx="0" fill="none" stroke="currentColor"/>
              <rect x="35" y="15" width="45" height="45" rx="0" fill="none" stroke="currentColor"/>
              <line x1="20" y1="30" x2="35" y2="15" stroke="currentColor"/>
              <line x1="65" y1="30" x2="80" y2="15" stroke="currentColor"/>
              <line x1="20" y1="75" x2="35" y2="60" stroke="currentColor"/>
              <line x1="65" y1="75" x2="80" y2="60" stroke="currentColor"/>
            </svg>
          </div>
          
          {/* Middle Image Card (Span 3) */}
          <div className="bento-card" style={{ gridColumn: 'span 3', padding: 0 }}>
             <img className="card-reveal from-left" src={heroImg} alt="Hero View" style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'grayscale(100%) contrast(1.2)' }} />
          </div>
          
          {/* Card 4 (Med) */}
          <div className="bento-card bento-card-med">
            <div className="bento-number">04</div>
            <h3 className="bento-title card-reveal from-bottom">Automated Export Pipeline</h3>
            <p className="bento-body card-reveal from-bottom">Export directly to IPC-D-356, CSV, or directly into your ERP manufacturing pipeline with a single click.</p>
            {/* Export arrows SVG */}
            <svg viewBox="0 0 100 100" className="card-art">
              <rect x="15" y="20" width="50" height="60" rx="0" fill="none" stroke="currentColor"/>
              <line x1="70" y1="50" x2="90" y2="50" stroke="currentColor"/>
              <polyline points="82,42 90,50 82,58" fill="none" stroke="currentColor"/>
            </svg>
          </div>

          {/* Card 5 (Med) */}
          <div className="bento-card bento-card-med">
            <div className="bento-number">05</div>
            <h3 className="bento-title card-reveal from-right">Seamless Tooling Integration</h3>
            <p className="bento-body card-reveal from-right">REST API endpoints allow you to push schematics and pull generated 3D models seamlessly across your tech stack.</p>
            {/* Server Nodes SVG */}
            <svg viewBox="0 0 100 100" className="card-art">
              <rect x="25" y="25" width="50" height="50" rx="0" fill="none" stroke="currentColor"/>
              <line x1="50" y1="25" x2="50" y2="10" stroke="currentColor"/>
              <line x1="50" y1="75" x2="50" y2="90" stroke="currentColor"/>
              <line x1="25" y1="50" x2="10" y2="50" stroke="currentColor"/>
              <line x1="75" y1="50" x2="90" y2="50" stroke="currentColor"/>
            </svg>
          </div>

        </div>
      </section>

      {/* ── Team / Tech Section ── */}
      <section className="team-section">
        <h2 className="team-section-title">Built for Engineers</h2>
        <div className="team-grid">
          
          <div className="team-card team-row-1">
            <div className="card-number">01</div>
            {/* Using colored div as avatar placeholder */}
            <div className="card-avatar" style={{backgroundColor: 'var(--cream-border)'}}></div>
            <h4 className="card-name">Robust Architecture</h4>
            <div className="card-role">SYSTEMS</div>
            <p className="card-bio">Designed to handle massive multipage harness diagrams without memory leaks. Process tens of thousands of connections locally without cloud latency.</p>
          </div>
          
          <div className="team-card team-row-2">
            <div className="card-number">02</div>
            <div className="card-avatar" style={{backgroundColor: 'var(--cream-border)'}}></div>
            <h4 className="card-name">Zero Configuration</h4>
            <div className="card-role">DEPLOYMENT</div>
            <p className="card-bio">Runs completely in the browser for sensitive IP, or connects to our on-prem enterprise pipeline for distributed processing clusters.</p>
          </div>
          
          <div className="team-card team-row-1">
            <div className="card-number">03</div>
            <div className="card-avatar" style={{backgroundColor: 'var(--cream-border)'}}></div>
            <h4 className="card-name">WebXR Ready</h4>
            <div className="card-role">VISUALIZATION</div>
            <p className="card-bio">View generated 3D harnesses directly on the manufacturing floor using Meta Quest or HoloLens for guided augmented reality assembly.</p>
          </div>

        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="footer">
        <h2 className="footer-statement">
          Wire harness <span>logic</span><br/>redefined.
        </h2>
        
        <div className="footer-grid">
          <div>
            <div className="footer-col-label">◇ Product</div>
            <a className="footer-link">Features</a>
            <a className="footer-link">Pricing</a>
            <a className="footer-link">Documentation</a>
            <a className="footer-link">API Setup</a>
          </div>
          <div>
            <div className="footer-col-label">◇ Company</div>
            <a className="footer-link">About Us</a>
            <a className="footer-link">Careers</a>
            <a className="footer-link">Blog</a>
          </div>
          <div style={{gridColumn: 'span 2'}}>
             <div className="footer-col-label">◇ Status</div>
             <p className="text-sm" style={{color: 'var(--dark-muted)', fontFamily: '"IBM Plex Mono", monospace'}}>
                All systems operational.<br/>
                v2.14.0 — Neural update deployed.<br/>
                Server latency: 14ms
             </p>
          </div>
        </div>
        
        <div className="footer-bottom">
          <span>© 2026 Aether Systems Inc.</span>
          <span>INDUSTRIAL GRADE DESIGN</span>
        </div>
      </footer>
      
    </div>
  );
};
