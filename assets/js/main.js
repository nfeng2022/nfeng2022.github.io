(() => {
  'use strict';

  const root = document.documentElement;
  const prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     Theme toggle (light / dark with localStorage + system fallback)
     ------------------------------------------------------------------------ */
  const themeToggle = document.getElementById('theme-toggle');
  const applyTheme = (theme) => {
    root.setAttribute('data-theme', theme);
    if (themeToggle) {
      const isDark = theme === 'dark';
      themeToggle.setAttribute('aria-pressed', String(isDark));
      themeToggle.setAttribute('aria-label', isDark ? 'Switch to light theme' : 'Switch to dark theme');
    }
  };

  const savedTheme = (() => {
    try { return localStorage.getItem('nf-theme'); } catch { return null; }
  })();
  const initialTheme = savedTheme || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('nf-theme', next); } catch { /* ignore */ }
    });
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation Menu
     ------------------------------------------------------------------------ */
  const menuToggle = document.getElementById('menu-toggle');
  const navLinks = document.getElementById('nav-links');

  const closeMenu = () => {
    if (!menuToggle || !navLinks) return;
    navLinks.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
  };

  if (menuToggle && navLinks) {
    menuToggle.addEventListener('click', () => {
      const isOpen = navLinks.classList.toggle('open');
      menuToggle.setAttribute('aria-expanded', String(isOpen));
    });

    navLinks.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('click', (event) => {
      if (!navLinks.contains(event.target) && !menuToggle.contains(event.target)) {
        closeMenu();
      }
    });
  }

  /* ------------------------------------------------------------------------
     Scroll Progress Bar + Active Navigation Highlight
     ------------------------------------------------------------------------ */
  const scrollProgress = document.getElementById('scroll-progress');
  const sectionAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const trackedSections = sectionAnchors
    .map((a) => ({ id: a.getAttribute('href'), el: document.querySelector(a.getAttribute('href')) }))
    .filter((item) => item.el);

  let ticking = false;
  const updateOnScroll = () => {
    ticking = false;
    const scrollY = window.scrollY;
    const viewportHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;
    const maxScroll = Math.max(1, docHeight - viewportHeight);

    if (scrollProgress) {
      const progress = Math.min(1, Math.max(0, scrollY / maxScroll));
      scrollProgress.style.transform = `scaleX(${progress.toFixed(4)})`;
    }

    if (!trackedSections.length) return;
    let activeId = trackedSections[0].id;

    if (scrollY + viewportHeight >= docHeight - 40) {
      activeId = trackedSections[trackedSections.length - 1].id;
    } else {
      const offset = 120;
      for (const item of trackedSections) {
        if (item.el.offsetTop <= scrollY + offset) {
          activeId = item.id;
        }
      }
    }

    sectionAnchors.forEach((a) => {
      a.classList.toggle('active', a.getAttribute('href') === activeId);
    });
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(updateOnScroll);
    }
  }, { passive: true });
  window.addEventListener('resize', updateOnScroll, { passive: true });
  updateOnScroll();

  /* ------------------------------------------------------------------------
     Tasteful Scroll-Reveal Animations (IntersectionObserver + fast-scroll guard)
     ------------------------------------------------------------------------ */
  const revealNodes = Array.from(document.querySelectorAll('[data-reveal]'));
  const revealVisibleNodes = () => {
    const threshold = window.innerHeight + 40;
    for (const node of revealNodes) {
      if (!node.classList.contains('is-visible') && node.getBoundingClientRect().top <= threshold) {
        node.classList.add('is-visible');
      }
    }
  };

  if (!prefersReducedMotion && 'IntersectionObserver' in window && revealNodes.length) {
    root.classList.add('js-reveal-ready');
    const revealObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -30px 0px', threshold: 0.04 }
    );

    revealNodes.forEach((node) => {
      if (node.getBoundingClientRect().top < window.innerHeight * 0.96) {
        node.classList.add('is-visible');
      } else {
        revealObserver.observe(node);
      }
    });

    window.addEventListener('scroll', revealVisibleNodes, { passive: true });
  }

  /* ------------------------------------------------------------------------
     Interactive Simulation Animation Toggle (Live GIF <-> Final Static PNG)
     ------------------------------------------------------------------------ */
  const simToggleBtn = document.getElementById('rto3d-anim-toggle');
  const simImg = document.getElementById('rto3d-figure-img');
  const simFigureBtn = document.getElementById('rto3d-figure-btn');
  const simBadge = document.getElementById('rto3d-live-badge');

  if (simToggleBtn && simImg && simFigureBtn) {
    const animSrc = simImg.dataset.animSrc;
    const staticSrc = simImg.dataset.staticSrc;
    let isAnimated = !prefersReducedMotion;

    const renderSimState = () => {
      const src = isAnimated ? animSrc : staticSrc;
      simImg.src = src;
      simFigureBtn.dataset.fullSrc = src;
      simToggleBtn.textContent = isAnimated ? 'Final Frame' : 'Play 3D';
      simToggleBtn.setAttribute('aria-pressed', String(isAnimated));
      if (simBadge) {
        simBadge.classList.toggle('is-paused', !isAnimated);
        const label = simBadge.querySelector('.live-badge-text');
        if (label) label.textContent = isAnimated ? 'Live 3D Evolution' : 'Converged Design';
      }
    };

    renderSimState();
    simToggleBtn.addEventListener('click', () => {
      isAnimated = !isAnimated;
      renderSimState();
    });
  }

  /* ------------------------------------------------------------------------
     Publication Filter
     ------------------------------------------------------------------------ */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const pubItems = document.querySelectorAll('.pub-item');
  const pubCount = document.getElementById('pub-count');

  const updatePubFilter = (category) => {
    let visible = 0;
    pubItems.forEach((item) => {
      const match = category === 'all' || item.dataset.category === category;
      item.hidden = !match;
      if (match) {
        item.classList.add('is-visible');
        visible += 1;
      }
    });
    if (pubCount) {
      pubCount.textContent = `Showing ${visible} of ${pubItems.length} entries`;
    }
  };

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      filterBtns.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-pressed', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-pressed', 'true');
      updatePubFilter(btn.dataset.filter);
    });
  });

  /* ------------------------------------------------------------------------
     BibTeX Modal
     ------------------------------------------------------------------------ */
  const bibtexEntries = {
    'feng2026carbon': `@article{feng2026carbon,
  title={Multiscale Carbon Emission Source Inversion via Physics-Informed Neural Networks for Road Infrastructure},
  author={Feng, Nan and Mu, Linglong and Hu, Jing},
  journal={Journal of Cleaner Production (under review)},
  year={2026}
}`,
    'feng2026amortized': `@article{feng2026amortized,
  title={Amortized Variational Inference for Joint Posterior and Predictive Distributions in Bayesian Uncertainty Quantification},
  author={Feng, Nan and Huan, Xun},
  journal={arXiv preprint arXiv:2605.03710 (under review in SIAM Journal on Uncertainty Quantification)},
  year={2026}
}`,
    'feng2025rto': `@article{feng2025finite,
  title={Finite Strain Robust Topology Optimization Considering Multiple Uncertainties},
  author={Feng, Nan and Zhang, Guodong and Khandelwal, Kapil},
  journal={International Journal for Numerical Methods in Engineering},
  volume={126},
  pages={e70143},
  year={2025},
  doi={10.1002/nme.70143}
}`,
    'feng2023dissertation': `@phdthesis{feng2023applications,
  title={Applications of Stochastic Methods and Machine Learning Techniques in Computational Mechanics and Topology Optimization},
  author={Feng, Nan},
  school={University of Notre Dame},
  year={2023}
}`,
    'feng2022fe2': `@article{feng2022finite,
  title={Finite strain FE2 analysis with data-driven homogenization using deep neural networks},
  author={Feng, Nan and Zhang, Guodong and Khandelwal, Kapil},
  journal={Computers \\& Structures},
  volume={263},
  pages={106742},
  year={2022},
  doi={10.1016/j.compstruc.2022.106742}
}`,
    'zhang2021homogenization': `@article{zhang2021computational,
  title={A computational framework for homogenization and multiscale stability analyses of nonlinear periodic materials},
  author={Zhang, Guodong and Feng, Nan and Khandelwal, Kapil},
  journal={International Journal for Numerical Methods in Engineering},
  volume={122},
  number={22},
  pages={6527--6575},
  year={2021},
  doi={10.1002/nme.6802}
}`,
    'feng2021dynamics': `@article{feng2021application,
  title={On the Application of Data-Driven Deep Neural Networks in Linear and Nonlinear Structural Dynamics},
  author={Feng, Nan and Zhang, Guodong and Khandelwal, Kapil},
  journal={arXiv preprint arXiv:2111.02784},
  year={2021},
  doi={10.48550/arXiv.2111.02784}
}`,
    'feng2021sfea': `@article{feng2021performance,
  title={On the performance evaluation of stochastic finite elements in linear and nonlinear problems},
  author={Feng, Nan and Zhang, Guodong and Khandelwal, Kapil},
  journal={Computers \\& Structures},
  volume={243},
  pages={106408},
  year={2021},
  doi={10.1016/j.compstruc.2020.106408}
}`,
    'liu2013thermal': `@article{liu2013study,
  title={Study on Lasting Performance of Thermal Insulation Material in Sulphate Environment},
  author={Liu, Zengxin and Wang, Wentao and Feng, Ruiling and Feng, Nan and Tu, Hongliang and Liu, Tao},
  journal={Subgrading Engineering},
  year={2013},
  note={In Chinese}
}`
  };

  const bibtexModal = document.getElementById('bibtex-modal');
  const bibtexCode = document.getElementById('bibtex-code');
  const bibtexCopy = document.getElementById('bibtex-copy');
  const bibtexClose = document.getElementById('bibtex-close');
  let lastTrigger = null;

  const openBibtex = (key, trigger) => {
    if (!bibtexModal || !bibtexCode || !bibtexEntries[key]) return;
    lastTrigger = trigger;
    bibtexCode.textContent = bibtexEntries[key];
    bibtexModal.hidden = false;
    if (bibtexCopy) bibtexCopy.textContent = 'Copy BibTeX';
    if (bibtexClose) bibtexClose.focus();
  };

  const closeBibtex = () => {
    if (!bibtexModal || bibtexModal.hidden) return;
    bibtexModal.hidden = true;
    if (lastTrigger) lastTrigger.focus();
  };

  document.querySelectorAll('[data-bibtex]').forEach((btn) => {
    btn.addEventListener('click', () => openBibtex(btn.dataset.bibtex, btn));
  });

  if (bibtexClose) bibtexClose.addEventListener('click', closeBibtex);
  if (bibtexModal) {
    bibtexModal.addEventListener('click', (e) => {
      if (e.target === bibtexModal) closeBibtex();
    });
  }

  if (bibtexCopy && bibtexCode) {
    bibtexCopy.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(bibtexCode.textContent);
        bibtexCopy.textContent = 'Copied!';
        setTimeout(() => { bibtexCopy.textContent = 'Copy BibTeX'; }, 1800);
      } catch {
        bibtexCopy.textContent = 'Select & Copy';
      }
    });
  }

  /* ------------------------------------------------------------------------
     Figure Lightbox Modal
     ------------------------------------------------------------------------ */
  const lightboxModal = document.getElementById('lightbox-modal');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxCaption = document.getElementById('lightbox-caption');
  const lightboxClose = document.getElementById('lightbox-close');

  const openLightbox = (btn) => {
    if (!lightboxModal || !lightboxImg) return;
    lastTrigger = btn;
    lightboxImg.setAttribute('src', btn.dataset.fullSrc);
    lightboxImg.setAttribute('alt', btn.dataset.alt || '');
    if (lightboxTitle) lightboxTitle.textContent = btn.dataset.title || 'Research Figure';
    if (lightboxCaption) lightboxCaption.textContent = btn.dataset.caption || '';
    lightboxModal.hidden = false;
    if (lightboxClose) lightboxClose.focus();
  };

  const closeLightbox = () => {
    if (!lightboxModal || lightboxModal.hidden) return;
    lightboxModal.hidden = true;
    lightboxImg.removeAttribute('src');
    if (lastTrigger) lastTrigger.focus();
  };

  document.querySelectorAll('.research-figure-btn').forEach((btn) => {
    btn.addEventListener('click', () => openLightbox(btn));
  });

  if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);
  if (lightboxModal) {
    lightboxModal.addEventListener('click', (e) => {
      if (e.target === lightboxModal) closeLightbox();
    });
  }

  /* Global Escape handler */
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeBibtex();
      closeLightbox();
      closeMenu();
    }
  });

  /* ------------------------------------------------------------------------
     Copy Email Buttons
     ------------------------------------------------------------------------ */
  document.querySelectorAll('[data-copy-text]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const value = btn.dataset.copyText;
      const original = btn.textContent;
      try {
        await navigator.clipboard.writeText(value);
        btn.textContent = 'Copied';
        setTimeout(() => { btn.textContent = original; }, 1600);
      } catch {
        btn.textContent = 'Error';
        setTimeout(() => { btn.textContent = original; }, 1600);
      }
    });
  });
})();
