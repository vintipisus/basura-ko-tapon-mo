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

  // 2. Full-Bleed Background Photo Carousel + Animated Progress Bar + Caption Sync
  const slides = Array.from(document.querySelectorAll(".hero-bg-slide"));
  const segments = Array.from(document.querySelectorAll(".carousel-seg"));
  const prevBtn = document.getElementById("carousel-prev");
  const nextBtn = document.getElementById("carousel-next");
  const slideTagEl = document.getElementById("hero-slide-tag");
  const slideCaptionEl = document.getElementById("hero-slide-caption");

  const SLIDE_DURATION = 5000;
  let activeIndex = 0;
  let slideTimeout = null;
  let remainingTime = SLIDE_DURATION;
  let timerStartedAt = 0;
  let isPaused = false;
  let isTouchDraggingBag = false;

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

    slides.forEach((slide, idx) => {
      slide.classList.toggle("is-active", idx === activeIndex);
    });

    const activeSlide = slides[activeIndex];
    if (slideTagEl && activeSlide.dataset.tag) {
      slideTagEl.textContent = activeSlide.dataset.tag;
    }
    if (slideCaptionEl && activeSlide.dataset.caption) {
      slideCaptionEl.textContent = activeSlide.dataset.caption;
    }

    segments.forEach((seg, idx) => {
      seg.classList.remove("is-active", "is-done");
      const fill = seg.querySelector(".carousel-seg-fill");
      if (fill) {
        fill.style.animation = "none";
        void fill.offsetWidth;
        fill.style.animation = "";
      }

      if (idx < activeIndex) {
        seg.classList.add("is-done");
      } else if (idx === activeIndex) {
        seg.classList.add("is-active");
      }
    });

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

    const controlsEl = document.querySelector(".carousel-controls");
    if (controlsEl) {
      controlsEl.addEventListener("mouseenter", pauseCarousel);
      controlsEl.addEventListener("mouseleave", resumeCarousel);
    }

    if (heroSection) {
      let touchStartX = 0;
      heroSection.addEventListener(
        "touchstart",
        (e) => {
          touchStartX = e.changedTouches[0].screenX;
          pauseCarousel();
        },
        { passive: true }
      );

      heroSection.addEventListener(
        "touchend",
        (e) => {
          const diff = e.changedTouches[0].screenX - touchStartX;
          resumeCarousel();
          if (!isTouchDraggingBag && Math.abs(diff) > 45) {
            goToSlide(diff < 0 ? activeIndex + 1 : activeIndex - 1);
          }
        },
        { passive: true }
      );
    }
  }

  // 2B. Optimized Multi-Bag Physics (3 Varying Sizes, Gravity, Momentum & Mobile Long-Press)
  const bagStage = document.getElementById("hero-bag-stage");
  const bagEls = bagStage ? Array.from(bagStage.querySelectorAll(".hero-garbage-bag")) : [];

  if (heroSection && bagStage && bagEls.length > 0) {
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const GRAVITY = 1580; // px/s² downward gravitational acceleration
    const FLOOR_RESTITUTION = 0.25;
    const FLOOR_FRICTION = 0.84;

    // Distinct weight, spring response, and initial placement per bag
    const BAG_PRESETS = [
      { initialRatioX: 0.56, springK: 22, damping: 6.8, spreadX: -36, spreadY: 6 },  // Large (heavier)
      { initialRatioX: 0.70, springK: 27, damping: 7.4, spreadX: 34, spreadY: -10 }, // Medium
      { initialRatioX: 0.45, springK: 33, damping: 8.1, spreadX: 4, spreadY: -26 }   // Small (lighter)
    ];

    const stageBounds = {
      width: 0,
      height: 0
    };

    const bags = bagEls.map((el, idx) => {
      const preset = BAG_PRESETS[idx % BAG_PRESETS.length];
      return {
        el,
        preset,
        w: 120,
        h: 135,
        minX: 12,
        maxX: 12,
        minY: -300,
        x: 0,
        y: 0,
        vx: 0,
        vy: 0,
        angle: 0,
        squish: 0,
        targetX: 0,
        targetY: 0,
        initialized: false
      };
    });

    let pointerClientX = 0;
    let pointerClientY = 0;
    let isAttracted = false;
    let isHeroVisible = true;
    let rafId = null;
    let lastTime = 0;
    let longPressTimer = null;

    function renderBag(bag, isMoving) {
      const scaleX = (1 + bag.squish).toFixed(4);
      const scaleY = (1 - bag.squish * 0.85).toFixed(4);
      bag.el.style.transform =
        `translate3d(${bag.x.toFixed(1)}px, ${bag.y.toFixed(1)}px, 0) ` +
        `rotate(${bag.angle.toFixed(2)}deg) scale(${scaleX}, ${scaleY})`;
      bag.el.classList.toggle("is-moving", isMoving);
    }

    function updateBagTargets() {
      if (!stageBounds.width || !stageBounds.height) return;
      const stageRect = bagStage.getBoundingClientRect();
      const baseX = pointerClientX - stageRect.left;
      const baseY = pointerClientY - stageRect.bottom;

      for (const bag of bags) {
        const rawX = baseX - bag.w * 0.5 + bag.preset.spreadX;
        const rawY = baseY + bag.h * 0.45 + bag.preset.spreadY;
        bag.targetX = Math.max(bag.minX, Math.min(bag.maxX, rawX));
        bag.targetY = Math.max(bag.minY, Math.min(0, rawY));
      }
    }

    function measureStage() {
      const w = bagStage.clientWidth;
      const h = bagStage.clientHeight;
      if (!w || !h) return;

      stageBounds.width = w;
      stageBounds.height = h;

      for (const bag of bags) {
        bag.w = bag.el.offsetWidth || 120;
        bag.h = bag.el.offsetHeight || 135;
        bag.minX = 12;
        bag.maxX = Math.max(12, w - bag.w - 12);
        bag.minY = -Math.max(80, h - bag.h - 76);

        if (!bag.initialized) {
          bag.x = Math.min(bag.maxX, Math.max(16, w * bag.preset.initialRatioX));
          bag.y = 0;
          bag.initialized = true;
          renderBag(bag, false);
        } else {
          bag.x = Math.max(bag.minX, Math.min(bag.maxX, bag.x));
          bag.y = Math.max(bag.minY, Math.min(0, bag.y));
          renderBag(bag, rafId !== null);
        }
      }

      if (isAttracted) {
        updateBagTargets();
      }
    }

    function wakeBagPhysics() {
      if (prefersReducedMotion || !isHeroVisible) return;
      if (!bags[0].initialized) measureStage();
      if (rafId === null) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(stepBagPhysics);
      }
    }

    function stopBagPhysics() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
      for (const bag of bags) {
        renderBag(bag, false);
      }
    }

    function setPointerPosition(clientX, clientY) {
      pointerClientX = clientX;
      pointerClientY = clientY;
      if (!bags[0].initialized) measureStage();
      updateBagTargets();
    }

    function stepBagPhysics(now) {
      if (!isHeroVisible) {
        rafId = null;
        for (const bag of bags) renderBag(bag, false);
        return;
      }

      const dt = Math.min(0.033, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let allSettled = !isAttracted;

      for (let i = 0; i < bags.length; i++) {
        const bag = bags[i];
        let ax = 0;
        let ay = GRAVITY;

        if (isAttracted) {
          ax += (bag.targetX - bag.x) * bag.preset.springK - bag.vx * bag.preset.damping;
          ay += (bag.targetY - bag.y) * bag.preset.springK - bag.vy * bag.preset.damping;
        } else {
          ax += -bag.vx * 2.2;
          ay += -bag.vy * 1.4;
        }

        // Gentle horizontal separation so the 3 bags don't completely overlap
        for (let j = 0; j < bags.length; j++) {
          if (i === j) continue;
          const other = bags[j];
          const centerA = bag.x + bag.w * 0.5;
          const centerB = other.x + other.w * 0.5;
          const dx = centerA - centerB;
          const dy = (bag.y - bag.h * 0.5) - (other.y - other.h * 0.5);
          const minSep = (bag.w + other.w) * 0.34;
          const distSq = dx * dx + dy * dy;

          if (distSq < minSep * minSep) {
            const dist = Math.sqrt(distSq) || 1;
            const push = (minSep - dist) * 18;
            ax += (dx / dist) * push;
          }
        }

        bag.vx += ax * dt;
        bag.vy += ay * dt;
        bag.x += bag.vx * dt;
        bag.y += bag.vy * dt;

        if (bag.x < bag.minX) {
          bag.x = bag.minX;
          bag.vx = -bag.vx * 0.35;
        } else if (bag.x > bag.maxX) {
          bag.x = bag.maxX;
          bag.vx = -bag.vx * 0.35;
        }

        if (bag.y < bag.minY) {
          bag.y = bag.minY;
          bag.vy = Math.max(0, -bag.vy * 0.2);
        }

        if (bag.y >= 0) {
          if (bag.vy > 140) {
            bag.squish = Math.min(0.16, bag.vy / 3200);
          }
          bag.y = 0;
          if (Math.abs(bag.vy) > 45) {
            bag.vy = -bag.vy * FLOOR_RESTITUTION;
          } else {
            bag.vy = 0;
          }
          bag.vx *= Math.pow(FLOOR_FRICTION, dt * 60);
        }

        const targetAngle = Math.max(-22, Math.min(22, bag.vx * 0.028));
        bag.angle += (targetAngle - bag.angle) * Math.min(1, dt * 12);
        bag.squish += (0 - bag.squish) * Math.min(1, dt * 14);

        const bagSettled =
          !isAttracted &&
          bag.y === 0 &&
          Math.abs(bag.vx) < 0.15 &&
          Math.abs(bag.vy) < 0.15 &&
          Math.abs(bag.angle) < 0.05 &&
          Math.abs(bag.squish) < 0.002;

        if (bagSettled) {
          bag.vx = 0;
          bag.vy = 0;
          bag.angle = 0;
          bag.squish = 0;
        } else {
          allSettled = false;
        }
      }

      if (allSettled) {
        stopBagPhysics();
        return;
      }

      for (const bag of bags) {
        renderBag(bag, true);
      }

      rafId = requestAnimationFrame(stepBagPhysics);
    }

    // Desktop cursor tracking inside the hero
    heroSection.addEventListener("pointermove", (e) => {
      if (e.pointerType !== "mouse" || prefersReducedMotion) return;
      setPointerPosition(e.clientX, e.clientY);
      isAttracted = true;
      wakeBagPhysics();
    });

    heroSection.addEventListener("pointerleave", (e) => {
      if (e.pointerType !== "mouse") return;
      isAttracted = false;
      wakeBagPhysics();
    });

    // Mobile long-press in the bottom hero area + finger drag
    function clearLongPress() {
      if (longPressTimer) {
        clearTimeout(longPressTimer);
        longPressTimer = null;
      }
    }

    heroSection.addEventListener(
      "touchstart",
      (e) => {
        if (prefersReducedMotion || e.touches.length !== 1) return;
        if (e.target.closest("a, button")) return;

        const touch = e.touches[0];
        const heroRect = heroSection.getBoundingClientRect();
        const touchRatioY = (touch.clientY - heroRect.top) / heroRect.height;

        if (touchRatioY < 0.55) return;

        const startX = touch.clientX;
        const startY = touch.clientY;
        isTouchDraggingBag = false;

        clearLongPress();
        longPressTimer = setTimeout(() => {
          isTouchDraggingBag = true;
          isAttracted = true;
          for (const bag of bags) bag.el.classList.add("is-grabbed");
          heroSection.classList.add("is-bag-dragging");
          setPointerPosition(startX, startY);
          wakeBagPhysics();
          if (navigator.vibrate) navigator.vibrate(18);
        }, 280);
      },
      { passive: true }
    );

    heroSection.addEventListener(
      "touchmove",
      (e) => {
        if (!e.touches.length) return;
        if (!isTouchDraggingBag) {
          clearLongPress();
          return;
        }
        e.preventDefault();
        const touch = e.touches[0];
        setPointerPosition(touch.clientX, touch.clientY);
        wakeBagPhysics();
      },
      { passive: false }
    );

    function endTouchBagDrag() {
      clearLongPress();
      if (isTouchDraggingBag) {
        isAttracted = false;
        for (const bag of bags) bag.el.classList.remove("is-grabbed");
        heroSection.classList.remove("is-bag-dragging");
        wakeBagPhysics();
        setTimeout(() => {
          isTouchDraggingBag = false;
        }, 40);
      }
    }

    heroSection.addEventListener("touchend", endTouchBagDrag, { passive: true });
    heroSection.addEventListener("touchcancel", endTouchBagDrag, { passive: true });

    // Pause physics completely when hero section scrolls off-screen
    if ("IntersectionObserver" in window) {
      const heroVisibilityObserver = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          isHeroVisible = entry.isIntersecting;
          if (!isHeroVisible) {
            isAttracted = false;
            stopBagPhysics();
          } else {
            const anyAirborne = bags.some(
              (b) => b.y < 0 || Math.abs(b.vx) > 0.15 || Math.abs(b.vy) > 0.15
            );
            if (anyAirborne) wakeBagPhysics();
          }
        },
        { threshold: 0.02 }
      );
      heroVisibilityObserver.observe(heroSection);
    }

    if ("ResizeObserver" in window) {
      const stageResizeObserver = new ResizeObserver(measureStage);
      stageResizeObserver.observe(bagStage);
    } else {
      window.addEventListener("resize", measureStage, { passive: true });
    }

    for (const bag of bags) {
      bag.el.addEventListener("load", measureStage, { once: true });
    }
    measureStage();
  }

  // 3. Mobile & Tablet Right-Edge Dock + Crisp Right Slide-Out Drawers
  const sideRails = Array.from(document.querySelectorAll(".side-rail"));
  const edgeTabs = Array.from(document.querySelectorAll(".rail-edge-tab"));
  const railBackdrop = document.getElementById("rail-backdrop");

  function isMobileRailMode() {
    return window.innerWidth <= 1180;
  }

  function closeAllRails() {
    sideRails.forEach((rail) => rail.classList.remove("is-open"));
    edgeTabs.forEach((tab) => tab.setAttribute("aria-expanded", "false"));
    if (railBackdrop) railBackdrop.hidden = true;
    document.body.classList.remove("rail-open");
  }

  function openRail(railEl) {
    if (!railEl || !isMobileRailMode()) return;
    closeAllRails();
    const details = railEl.querySelector(".side-drawer");
    if (details) details.open = true;
    railEl.classList.add("is-open");
    const matchingTab = edgeTabs.find((t) => t.dataset.railTarget === railEl.id);
    if (matchingTab) matchingTab.setAttribute("aria-expanded", "true");
    if (railBackdrop) railBackdrop.hidden = false;
    document.body.classList.add("rail-open");
  }

  edgeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const targetId = tab.dataset.railTarget;
      const targetRail = document.getElementById(targetId);
      if (!targetRail) return;
      if (targetRail.classList.contains("is-open")) {
        closeAllRails();
      } else {
        openRail(targetRail);
      }
    });
  });

  document.querySelectorAll(".rail-mobile-close").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeAllRails();
    });
    btn.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        e.stopPropagation();
        closeAllRails();
      }
    });
  });

  document.querySelectorAll(".side-toggle").forEach((summary) => {
    summary.addEventListener("click", (e) => {
      if (isMobileRailMode()) {
        e.preventDefault();
      }
    });
  });

  if (railBackdrop) {
    railBackdrop.addEventListener("click", closeAllRails);
  }

  document.querySelectorAll(".toc-list a").forEach((link) => {
    link.addEventListener("click", () => {
      if (isMobileRailMode()) {
        closeAllRails();
      }
    });
  });

  // 4. Subtle Editorial Parallax + Header Contrast + Synced Section Indicators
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
    const heroHeight = heroSection ? heroSection.offsetHeight : 0;
    const pastHero = !heroSection || scrollY >= heroHeight - 70;

    if (topBar) {
      topBar.classList.toggle("scrolled", pastHero);
    }

    if (heroSection && scrollY <= heroHeight * 1.1 && window.innerWidth > 860) {
      if (heroNumeral) {
        heroNumeral.style.transform = `translate3d(0, ${scrollY * 0.14}px, 0)`;
      }
    } else if (heroNumeral) {
      heroNumeral.style.transform = "";
    }

    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    if (progressFill && docHeight > 0) {
      const pct = Math.min(100, Math.max(0, (scrollY / docHeight) * 100));
      progressFill.style.width = `${pct}%`;
    }

    const nearBottom =
      window.innerHeight + scrollY >= document.documentElement.scrollHeight - 40;

    // Top Navigation sync (only on pages with [data-nav] sections)
    if (trackedNavSections.length > 0) {
      const navTriggerLine = Math.min(220, window.innerHeight * 0.28);
      let currentNavId = trackedNavSections[0].id;
      for (const section of trackedNavSections) {
        if (section.getBoundingClientRect().top <= navTriggerLine) {
          currentNavId = section.id;
        } else {
          break;
        }
      }
      if (nearBottom) {
        currentNavId = trackedNavSections[trackedNavSections.length - 1].id;
      }
      navLinks.forEach((link) => {
        link.classList.toggle("is-current", link.dataset.nav === currentNavId);
      });
    }

    // Nilalaman (Table of Contents) sync against upper reading line
    if (trackedTocSections.length > 0) {
      const tocReadingLine = Math.min(175, window.innerHeight * 0.22);
      let currentTocId = trackedTocSections[0].id;
      for (const section of trackedTocSections) {
        if (section.getBoundingClientRect().top <= tocReadingLine) {
          currentTocId = section.id;
        } else {
          break;
        }
      }
      if (nearBottom) {
        currentTocId = trackedTocSections[trackedTocSections.length - 1].id;
      }
      tocLinks.forEach((link) => {
        link.classList.toggle("is-active", link.dataset.toc === currentTocId);
      });
    }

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

  window.addEventListener(
    "resize",
    () => {
      if (!isMobileRailMode()) {
        closeAllRails();
      }
      updateOnScroll();
    },
    { passive: true }
  );

  updateOnScroll();

  // 5. Dahan-dahang paglitaw ng mga talata habang binabasa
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

  // 6. Click-to-Play Lightweight Documentary Video Embed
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

  // 7. Tap-to-Zoom Photo Lightbox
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
    if (e.key === "Escape") {
      if (lightbox && !lightbox.hidden) closeLightbox();
      if (document.body.classList.contains("rail-open")) closeAllRails();
    }
  });

  // 8. Interactive na checklist para sa Panawagan sa Pagkilos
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

  // 9. Native Mobile Share Sheet + Personalized Advocacy Copy Fallback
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
