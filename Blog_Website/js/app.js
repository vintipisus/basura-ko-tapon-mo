document.addEventListener("DOMContentLoaded", () => {
  const topBar = document.getElementById("top-bar");
  const progressFill = document.getElementById("reading-progress");
  const heroSection = document.getElementById("simula");
  const heroFrame = document.getElementById("hero-frame");
  const heroNumeral = document.getElementById("hero-numeral");
  const essayBody = document.getElementById("essay-body");
  const readTimeEl = document.getElementById("read-time");

  // 1. Awtomatikong pagkwenta ng oras ng pagbasa batay sa haba ng sanaysay
  if (essayBody && readTimeEl) {
    const words = essayBody.innerText.trim().split(/\s+/).length;
    const minutes = Math.max(1, Math.round(words / 200));
    readTimeEl.textContent = `${minutes} MINUTONG PAGBASA`;
  }

  // 2. Hero Photo Carousel na may Blurred Left & Right Previews + Animated Progress Bar
  const carouselEl = document.getElementById("hero-carousel");
  const slides = Array.from(document.querySelectorAll(".carousel-slide"));
  const segments = Array.from(document.querySelectorAll(".carousel-seg"));
  const prevBtn = document.getElementById("carousel-prev");
  const nextBtn = document.getElementById("carousel-next");
  const ambientImg = document.getElementById("hero-ambient-img");

  const SLIDE_DURATION = 4500;
  let activeIndex = 0;
  let slideTimeout = null;
  let remainingTime = SLIDE_DURATION;
  let timerStartedAt = 0;
  let isPaused = false;

  if (heroFrame) {
    heroFrame.style.setProperty("--slide-duration", `${SLIDE_DURATION}ms`);
  }

  function clearSlideTimer() {
    if (slideTimeout) {
      clearTimeout(slideTimeout);
      slideTimeout = null;
    }
  }

  function scheduleNextSlide(delay) {
    clearSlideTimer();
    remainingTime = delay;
    timerStartedAt = performance.now();
    slideTimeout = setTimeout(() => {
      goToSlide(activeIndex + 1);
    }, delay);
  }

  function pauseCarousel() {
    if (isPaused) return;
    isPaused = true;
    clearSlideTimer();
    const elapsed = performance.now() - timerStartedAt;
    remainingTime = Math.max(200, remainingTime - elapsed);
    if (heroFrame) {
      heroFrame.classList.add("is-paused");
    }
  }

  function resumeCarousel() {
    if (!isPaused) return;
    isPaused = false;
    if (heroFrame) {
      heroFrame.classList.remove("is-paused");
    }
    scheduleNextSlide(remainingTime);
  }

  function goToSlide(newIndex) {
    const total = slides.length;
    if (total === 0) return;

    activeIndex = (newIndex + total) % total;
    const prevIndex = (activeIndex - 1 + total) % total;
    const nextIndex = (activeIndex + 1) % total;

    slides.forEach((slide, idx) => {
      slide.classList.remove("is-active", "is-prev", "is-next");
      if (idx === activeIndex) {
        slide.classList.add("is-active");
      } else if (idx === prevIndex) {
        slide.classList.add("is-prev");
      } else if (idx === nextIndex) {
        slide.classList.add("is-next");
      }
    });

    // I-reset at patakbuhin ang progress bar segment ng kasalukuyang slide
    segments.forEach((seg, idx) => {
      seg.classList.remove("is-active", "is-done");
      const fill = seg.querySelector(".carousel-seg-fill");
      if (fill) {
        fill.style.animation = "none";
        void fill.offsetWidth; // Force reflow para magsimula ulit sa 0%
        fill.style.animation = "";
      }

      if (idx < activeIndex) {
        seg.classList.add("is-done");
      } else if (idx === activeIndex) {
        seg.classList.add("is-active");
      }
    });

    // I-update ang blurred background ambient image base sa kasalukuyang slide
    const activeImg = slides[activeIndex].querySelector("img");
    if (ambientImg && activeImg && activeImg.getAttribute("src")) {
      ambientImg.src = activeImg.getAttribute("src");
    }

    if (!isPaused) {
      scheduleNextSlide(SLIDE_DURATION);
    } else {
      remainingTime = SLIDE_DURATION;
    }
  }

  if (slides.length > 0) {
    goToSlide(0);

    if (prevBtn) {
      prevBtn.addEventListener("click", () => {
        goToSlide(activeIndex - 1);
      });
    }

    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        goToSlide(activeIndex + 1);
      });
    }

    segments.forEach((seg) => {
      seg.addEventListener("click", () => {
        const target = parseInt(seg.dataset.slide, 10);
        if (!Number.isNaN(target)) {
          goToSlide(target);
        }
      });
    });

    // Pag-click sa naka-blur na kaliwa o kanang preview
    slides.forEach((slide, idx) => {
      slide.addEventListener("click", () => {
        if (idx !== activeIndex) {
          goToSlide(idx);
        }
      });
    });

    // Ihinto ang timer at progress bar habang nakatutok ang mouse
    if (heroFrame) {
      heroFrame.addEventListener("mouseenter", pauseCarousel);
      heroFrame.addEventListener("mouseleave", resumeCarousel);
    }

    // Touch swipe para sa mobile
    if (carouselEl) {
      let touchStartX = 0;
      carouselEl.addEventListener(
        "touchstart",
        (e) => {
          touchStartX = e.changedTouches[0].screenX;
          pauseCarousel();
        },
        { passive: true }
      );

      carouselEl.addEventListener(
        "touchend",
        (e) => {
          const diff = e.changedTouches[0].screenX - touchStartX;
          resumeCarousel();
          if (Math.abs(diff) > 40) {
            goToSlide(diff < 0 ? activeIndex + 1 : activeIndex - 1);
          }
        },
        { passive: true }
      );
    }
  }

  // 3. Subtle Editorial Parallax + Header Contrast + Active Section Indicators
  const navLinks = Array.from(document.querySelectorAll(".bar-links a[data-nav]"));
  const trackedNavSections = ["simula", "sanaysay", "sanggunian", "panawagan"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  const tocLinks = Array.from(document.querySelectorAll(".toc-list a[data-toc]"));
  const trackedTocSections = ["panimula", "lupang-ninuno", "pagkilos", "sanggunian", "panawagan"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  let ticking = false;

  function updateOnScroll() {
    const scrollY = window.scrollY;
    const heroHeight = heroSection ? heroSection.offsetHeight : 650;
    const pastHero = scrollY >= heroHeight - 70;

    if (topBar) {
      topBar.classList.toggle("scrolled", pastHero);
    }

    if (scrollY <= heroHeight * 1.1 && window.innerWidth > 860) {
      if (heroFrame) {
        heroFrame.style.transform = `translate3d(0, ${scrollY * 0.08}px, 0)`;
      }
      if (heroNumeral) {
        heroNumeral.style.transform = `translate3d(0, ${scrollY * 0.16}px, 0)`;
      }
    } else if (heroFrame) {
      heroFrame.style.transform = "";
    }

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressFill && docHeight > 0) {
      const pct = Math.min(100, Math.max(0, (scrollY / docHeight) * 100));
      progressFill.style.width = `${pct}%`;
    }

    const triggerOffset = scrollY + window.innerHeight * 0.35;

    let currentNavId = trackedNavSections[0] ? trackedNavSections[0].id : "";
    for (const section of trackedNavSections) {
      if (triggerOffset >= section.offsetTop) {
        currentNavId = section.id;
      }
    }
    navLinks.forEach((link) => {
      link.classList.toggle("is-current", link.dataset.nav === currentNavId);
    });

    let currentTocId = trackedTocSections[0] ? trackedTocSections[0].id : "";
    for (const section of trackedTocSections) {
      if (triggerOffset >= section.offsetTop) {
        currentTocId = section.id;
      }
    }
    tocLinks.forEach((link) => {
      link.classList.toggle("is-active", link.dataset.toc === currentTocId);
    });

    ticking = false;
  }

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateOnScroll);
        ticking = true;
      }
    },
    { passive: true }
  );

  updateOnScroll();

  // 4. Dahan-dahang paglitaw ng mga talata habang binabasa
  const revealEls = document.querySelectorAll(".reveal");
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.1 }
  );

  revealEls.forEach((el) => observer.observe(el));

  // 5. Click-to-Play Lightweight Documentary Video Embed
  const videoFacade = document.getElementById("iwitness-player");
  if (videoFacade) {
    const loadVideo = () => {
      if (videoFacade.dataset.loaded === "true") return;
      videoFacade.dataset.loaded = "true";
      const videoId = videoFacade.dataset.videoId;
      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`;
      iframe.title = "I-Witness: Ibinasurang Paraiso";
      iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";
      iframe.allowFullscreen = true;
      videoFacade.innerHTML = "";
      videoFacade.appendChild(iframe);
    };

    videoFacade.addEventListener("click", loadVideo);
    videoFacade.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        loadVideo();
      }
    });
  }

  // 6. Tap-to-Zoom Photo Lightbox
  const lightbox = document.getElementById("photo-lightbox");
  const lightboxImg = document.getElementById("lightbox-img");
  const lightboxCaption = document.getElementById("lightbox-caption");
  const lightboxClose = document.getElementById("lightbox-close");
  let lastFocusedEl = null;

  function openLightbox(imgEl, captionText) {
    if (!lightbox || !lightboxImg) return;
    lastFocusedEl = document.activeElement;
    lightboxImg.src = imgEl.currentSrc || imgEl.src;
    lightboxImg.alt = imgEl.alt || "";
    if (lightboxCaption) {
      lightboxCaption.textContent = captionText || imgEl.alt || "";
    }
    lightbox.hidden = false;
    document.body.classList.add("lightbox-open");
    if (lightboxClose) lightboxClose.focus();
  }

  function closeLightbox() {
    if (!lightbox || lightbox.hidden) return;
    lightbox.hidden = true;
    document.body.classList.remove("lightbox-open");
    if (lightboxImg) lightboxImg.src = "";
    if (lastFocusedEl && typeof lastFocusedEl.focus === "function") {
      lastFocusedEl.focus();
    }
  }

  document.querySelectorAll(".essay-figure .photo-slot").forEach((slot) => {
    slot.addEventListener("click", () => {
      if (!slot.classList.contains("has-image")) return;
      const img = slot.querySelector("img");
      const figCaption = slot.parentElement.querySelector("figcaption");
      if (img) {
        openLightbox(img, figCaption ? figCaption.innerText.trim() : img.alt);
      }
    });
  });

  if (lightboxClose) {
    lightboxClose.addEventListener("click", closeLightbox);
  }

  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) {
        closeLightbox();
      }
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && lightbox && !lightbox.hidden) {
      closeLightbox();
    }
  });

  // 7. Interactive na checklist para sa Panawagan sa Pagkilos
  const pledgeChecks = document.querySelectorAll(".pledge-check");
  const pledgeStatus = document.getElementById("pledge-status");

  if (pledgeChecks.length > 0 && pledgeStatus) {
    pledgeChecks.forEach((box) => {
      box.addEventListener("change", () => {
        const checkedCount = document.querySelectorAll(".pledge-check:checked").length;
        if (checkedCount === 0) {
          pledgeStatus.textContent = "";
        } else if (checkedCount === pledgeChecks.length) {
          pledgeStatus.textContent = "Salamat! Napili mo ang lahat ng hakbang para sa kalikasan.";
        } else {
          pledgeStatus.textContent = `${checkedCount} sa ${pledgeChecks.length} hakbang ang iyong pinili.`;
        }
      });
    });
  }

  // 8. Native Mobile Share Sheet + Personalized Advocacy Copy Fallback
  function buildShareMessage() {
    const checkedCount = document.querySelectorAll(".pledge-check:checked").length;
    if (checkedCount > 0) {
      return `Nakiisa ako sa ${checkedCount} hakbang para sa pangangalaga ng lupang ninuno at pagpapatupad ng RA 9003 para sa SDG 15. Basahin ang sanaysay dito:`;
    }
    return "Hindi tambakan ang lupang ninuno. Basahin ang sanaysay tungkol sa kalagayan ng mga katutubong Aeta sa Sitio Tibag, Subic, Zambales at ang panawagan para sa SDG 15:";
  }

  async function handleShare(feedbackEl) {
    const shareText = buildShareMessage();
    const shareUrl = window.location.href;
    const shareData = {
      title: document.title,
      text: shareText,
      url: shareUrl
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
        if (feedbackEl) feedbackEl.textContent = "Salamat sa pagbabahagi ng adbokasiyang ito!";
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(`${shareText} ${shareUrl}`);
      if (feedbackEl) feedbackEl.textContent = "Nakopya na ang mensahe at link sa iyong clipboard!";
    } catch {
      if (feedbackEl) feedbackEl.textContent = "Kopyahin ang URL sa address bar upang ibahagi.";
    }
  }

  const copyBtn = document.getElementById("copy-link-btn");
  const copyFeedback = document.getElementById("copy-feedback");
  if (copyBtn && copyFeedback) {
    copyBtn.addEventListener("click", () => handleShare(copyFeedback));
  }

  const sideShareBtn = document.getElementById("side-share-btn");
  const sideShareFeedback = document.getElementById("side-share-feedback");
  if (sideShareBtn && sideShareFeedback) {
    sideShareBtn.addEventListener("click", () => handleShare(sideShareFeedback));
  }
});