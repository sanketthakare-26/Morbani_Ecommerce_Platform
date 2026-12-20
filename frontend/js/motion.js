/**
 * MORBAANI — Soul of the Pink City
 * Luxury Editorial Motion System (GSAP + ScrollTrigger + Reduced-Motion Safe)
 * Enhances hero entrance, headline reveals, gentle parallax, feather motifs,
 * testimonial transitions, and drawer/gallery choreography without delaying shopping.
 */
"use strict";

window.MORBAANI_MOTION = (() => {
  const reducedQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

  function hasGSAP() {
    return typeof window.gsap !== "undefined" && !reducedQuery.matches;
  }

  function registerPlugins() {
    if (!hasGSAP()) return false;
    if (typeof window.ScrollTrigger !== "undefined") {
      window.gsap.registerPlugin(window.ScrollTrigger);
    }
    return true;
  }

  /**
   * Splits elements containing <br> into masked line blocks for clean upward reveals,
   * preserving inline elements such as <em> without changing typography sizing.
   */
  function splitLinesIntoMasks(headingEl) {
    if (!headingEl || headingEl.dataset.linesSplit === "true") {
      return Array.from(headingEl ? headingEl.querySelectorAll(".morb-line-inner") : []);
    }

    const html = headingEl.innerHTML.trim();
    if (!html) return [];

    const segments = html.split(/<br\s*\/?>/i);
    headingEl.innerHTML = segments
      .map(
        (seg) =>
          `<span class="morb-line-mask"><span class="morb-line-inner">${seg.trim()}</span></span>`
      )
      .join("");

    headingEl.dataset.linesSplit = "true";
    return Array.from(headingEl.querySelectorAll(".morb-line-inner"));
  }

  /**
   * Subtle quill stroke draw-on + gentle ambient sway on brand feather motifs.
   */
  function initFeatherMotif(svgEl, ambientDelay = 0.9) {
    if (!svgEl || !hasGSAP()) return;
    const gsap = window.gsap;
    const paths = Array.from(svgEl.querySelectorAll("path"));

    paths.forEach((path) => {
      if (typeof path.getTotalLength === "function") {
        const len = path.getTotalLength();
        gsap.set(path, {
          strokeDasharray: len,
          strokeDashoffset: len
        });
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.05,
          delay: 0.15,
          ease: "power2.out",
          clearProps: "strokeDasharray,strokeDashoffset"
        });
      }
    });

    gsap.to(svgEl, {
      y: -2.2,
      rotation: 1.6,
      transformOrigin: "left bottom",
      duration: 4.2,
      delay: ambientDelay,
      yoyo: true,
      repeat: -1,
      ease: "sine.inOut"
    });
  }

  /**
   * 1. Elegant Hero Entrance & 2. Masked Hero Headline Reveal
   */
  function initHero() {
    const hero = document.getElementById("hero");
    if (!hero) return;

    hero.classList.add("is-entered");

    if (!hasGSAP()) return;

    const gsap = window.gsap;
    hero.classList.add("gsap-managed");

    const blushPlane = hero.querySelector(".morb-hero__blush-plane");
    const archOrnament = hero.querySelector(".morb-hero__arch-ornament");
    const goldOutline = hero.querySelector(".morb-hero__gold-outline");
    const imageWrap = hero.querySelector(".morb-hero__image-wrap");
    const heroImage = hero.querySelector(".morb-hero__image");
    const plate = hero.querySelector(".morb-hero__plate");

    const eyebrow = hero.querySelector(".morb-hero__eyebrow");
    const scriptLine = hero.querySelector(".morb-hero__script");
    const headline = hero.querySelector(".morb-hero__headline");
    const desc = hero.querySelector(".morb-hero__description");
    const actions = hero.querySelector(".morb-hero__actions");
    const meta = hero.querySelector(".morb-hero__meta");

    const headlineLines = splitLinesIntoMasks(headline);

    const tl = gsap.timeline({
      defaults: { ease: "power3.out" }
    });

    if (blushPlane) {
      tl.fromTo(
        blushPlane,
        { opacity: 0, x: 24 },
        { opacity: 1, x: 0, duration: 0.85, clearProps: "opacity,x" },
        0
      );
    }

    if (imageWrap) {
      tl.fromTo(
        imageWrap,
        { opacity: 0, clipPath: "inset(6% 0% 0% 0%)" },
        {
          opacity: 1,
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 0.92,
          clearProps: "opacity,clipPath"
        },
        0.04
      );
    }

    if (heroImage) {
      tl.fromTo(
        heroImage,
        { scale: 1.06 },
        { scale: 1, duration: 1.05, clearProps: "transform" },
        0.04
      );
    }

    if (goldOutline) {
      tl.fromTo(
        goldOutline,
        { opacity: 0, x: 10, y: 10 },
        { opacity: 1, x: 0, y: 0, duration: 0.78, clearProps: "opacity,x,y" },
        0.14
      );
    }

    if (archOrnament) {
      tl.fromTo(
        archOrnament,
        { opacity: 0, scale: 0.96 },
        { opacity: 1, scale: 1, duration: 0.85, clearProps: "opacity,transform" },
        0.16
      );
    }

    const copyBlocks = [eyebrow, scriptLine].filter(Boolean);
    if (copyBlocks.length) {
      tl.fromTo(
        copyBlocks,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.58,
          stagger: 0.06,
          clearProps: "opacity,transform"
        },
        0.06
      );
    }

    if (headlineLines.length) {
      tl.fromTo(
        headlineLines,
        { opacity: 0, yPercent: 105 },
        {
          opacity: 1,
          yPercent: 0,
          duration: 0.72,
          stagger: 0.085,
          clearProps: "opacity,transform"
        },
        0.16
      );
    }

    const bottomBlocks = [desc, actions, meta].filter(Boolean);
    if (bottomBlocks.length) {
      tl.fromTo(
        bottomBlocks,
        { opacity: 0, y: 14 },
        {
          opacity: 1,
          y: 0,
          duration: 0.58,
          stagger: 0.065,
          clearProps: "opacity,transform"
        },
        0.28
      );
    }

    if (plate) {
      tl.fromTo(
        plate,
        { opacity: 0, y: 16 },
        { opacity: 1, y: 0, duration: 0.68, clearProps: "opacity,transform" },
        0.26
      );
    }

    initFeatherMotif(hero.querySelector(".morb-hero__feather-mark svg"), 1.0);
    initFeatherMotif(hero.querySelector(".morb-hero__plate svg"), 1.35);
  }

  /**
   * 2b. Masked Editorial Headlines (Homepage Sections & Inner Page Headers)
   */
  function initHeadlineReveals() {
    if (!hasGSAP()) return;
    const gsap = window.gsap;
    const hasST = typeof window.ScrollTrigger !== "undefined";

    const pageHeadings = document.querySelectorAll(".morb-page-hero h1");
    pageHeadings.forEach((h1) => {
      const lines = splitLinesIntoMasks(h1);
      if (!lines.length) return;
      gsap.fromTo(
        lines,
        { opacity: 0, yPercent: 105 },
        {
          opacity: 1,
          yPercent: 0,
          duration: 0.65,
          stagger: 0.08,
          ease: "power3.out",
          clearProps: "opacity,transform"
        }
      );
    });

    const sectionHeadings = document.querySelectorAll(".morb-editorial-heading");
    sectionHeadings.forEach((heading) => {
      const lines = splitLinesIntoMasks(heading);
      if (!lines.length) return;

      const animVars = {
        opacity: 1,
        yPercent: 0,
        duration: 0.72,
        stagger: 0.085,
        ease: "power3.out",
        clearProps: "opacity,transform"
      };

      if (hasST) {
        animVars.scrollTrigger = {
          trigger: heading,
          start: "top 90%",
          once: true
        };
      }

      gsap.fromTo(lines, { opacity: 0, yPercent: 105 }, animVars);
    });
  }

  /**
   * 3. Scroll-Based Section, Editorial Photography & Subtle Divider Animations
   */
  function initScrollSections() {
    if (!hasGSAP() || typeof window.ScrollTrigger === "undefined") return false;

    const gsap = window.gsap;
    const ScrollTrigger = window.ScrollTrigger;

    document.documentElement.classList.add("has-gsap");

    // Vertical Gold Thread & Ornamental Dividers
    document.querySelectorAll(".morb-thread-connector__line").forEach((line) => {
      gsap.fromTo(
        line,
        { scaleY: 0, transformOrigin: "top center" },
        {
          scaleY: 1,
          duration: 0.75,
          ease: "power2.out",
          clearProps: "transform",
          scrollTrigger: {
            trigger: line,
            start: "top 92%",
            once: true
          }
        }
      );
    });

    document.querySelectorAll(".morb-gold-ornament, .morb-motif-divider").forEach((orn) => {
      gsap.fromTo(
        orn,
        { opacity: 0, scaleX: 0.88 },
        {
          opacity: 1,
          scaleX: 1,
          duration: 0.68,
          ease: "power2.out",
          clearProps: "opacity,transform",
          scrollTrigger: {
            trigger: orn,
            start: "top 92%",
            once: true
          }
        }
      );
    });

    // Editorial Images ([data-reveal-image]): curtain clip reveal + gentle scale settle
    document.querySelectorAll("[data-reveal-image]").forEach((frame) => {
      const img = frame.querySelector("img");
      frame.classList.add("is-visible");

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: frame,
          start: "top 88%",
          once: true
        }
      });

      tl.fromTo(
        frame,
        { opacity: 0, clipPath: "inset(6% 0% 0% 0%)" },
        {
          opacity: 1,
          clipPath: "inset(0% 0% 0% 0%)",
          duration: 0.82,
          ease: "power3.out",
          clearProps: "opacity,clipPath"
        },
        0
      );

      if (img) {
        tl.fromTo(
          img,
          { scale: 1.055 },
          {
            scale: 1,
            duration: 0.96,
            ease: "power2.out",
            clearProps: "transform"
          },
          0
        );
      }
    });

    // Staggered Why Morbaani ledger rows
    const whyRows = document.querySelectorAll(".morb-why-row");
    if (whyRows.length) {
      whyRows.forEach((row) => row.classList.add("is-visible"));
      gsap.fromTo(
        whyRows,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.08,
          ease: "power2.out",
          clearProps: "opacity,transform",
          scrollTrigger: {
            trigger: ".morb-why-list",
            start: "top 86%",
            once: true
          }
        }
      );
    }

    // Why Morbaani feather crest
    const whyCrestSvg = document.querySelector(".morb-why-crest svg");
    if (whyCrestSvg) {
      ScrollTrigger.create({
        trigger: whyCrestSvg,
        start: "top 92%",
        once: true,
        onEnter: () => initFeatherMotif(whyCrestSvg, 0.7)
      });
    }

    // Staggered Instagram Gallery Tiles
    const instaTiles = document.querySelectorAll(".morb-insta-tile");
    if (instaTiles.length) {
      const instaGrid = document.querySelector(".morb-insta-grid");
      if (instaGrid) instaGrid.classList.add("is-visible");
      gsap.fromTo(
        instaTiles,
        { opacity: 0, y: 18 },
        {
          opacity: 1,
          y: 0,
          duration: 0.58,
          stagger: 0.055,
          ease: "power2.out",
          clearProps: "opacity,transform",
          scrollTrigger: {
            trigger: instaGrid || instaTiles[0],
            start: "top 86%",
            once: true
          }
        }
      );
    }

    // Remaining [data-reveal] blocks (exclude those already animated above)
    const remainingReveals = Array.from(document.querySelectorAll("[data-reveal]")).filter(
      (el) => !el.classList.contains("morb-why-row") && !el.classList.contains("morb-insta-grid")
    );

    remainingReveals.forEach((el) => {
      el.classList.add("is-visible");
      gsap.fromTo(
        el,
        { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: 0.62,
          ease: "power2.out",
          clearProps: "opacity,transform",
          scrollTrigger: {
            trigger: el,
            start: "top 89%",
            once: true
          }
        }
      );
    });

    return true;
  }

  /**
   * 10. Gentle Parallax on Selected Editorial Photography (Desktop > 1024px Only)
   */
  function initParallax() {
    if (!hasGSAP() || typeof window.ScrollTrigger === "undefined") return;

    const gsap = window.gsap;
    const mm = gsap.matchMedia();

    mm.add("(min-width: 1025px) and (prefers-reduced-motion: no-preference)", () => {
      const applyScrub = (el, triggerEl, fromY, toY, start = "top bottom", end = "bottom top") => {
        if (!el || !triggerEl) return;
        gsap.fromTo(
          el,
          { y: fromY },
          {
            y: toY,
            ease: "none",
            scrollTrigger: {
              trigger: triggerEl,
              start,
              end,
              scrub: 0.85
            }
          }
        );
      };

      const hero = document.getElementById("hero");
      if (hero) {
        applyScrub(hero.querySelector(".morb-hero__blush-plane"), hero, 0, 26, "top top", "bottom top");
        applyScrub(hero.querySelector(".morb-hero__plate"), hero, 0, -18, "top top", "bottom top");
        applyScrub(hero.querySelector(".morb-hero__gold-outline"), hero, 0, 12, "top top", "bottom top");
        applyScrub(hero.querySelector(".morb-hero__arch-ornament"), hero, 0, -14, "top top", "bottom top");
      }

      const storySection = document.getElementById("our-story") || document.querySelector(".morb-story-section");
      if (storySection) {
        applyScrub(storySection.querySelector(".morb-jaali-watermark"), storySection, -18, 18);
        applyScrub(storySection.querySelector(".morb-story-visual__frame"), storySection, 12, -12);
      }

      const heritageSection = document.getElementById("jaipur-heritage") || document.querySelector(".morb-heritage-section");
      if (heritageSection) {
        applyScrub(heritageSection.querySelector(".morb-heritage-visual__blush-mat"), heritageSection, -14, 14);
        applyScrub(heritageSection.querySelector(".morb-heritage-visual__arch"), heritageSection, 16, -16);
        applyScrub(heritageSection.querySelector(".morb-heritage-visual__tag"), heritageSection, 8, -16);
      }

      const signatureSection = document.getElementById("signature-collection") || document.querySelector(".morb-signature-section");
      if (signatureSection) {
        applyScrub(signatureSection.querySelector(".morb-signature-visual__blush"), signatureSection, -14, 14);
        applyScrub(signatureSection.querySelector(".morb-signature-visual__frame"), signatureSection, 12, -12);
      }
    });
  }

  /**
   * 4b. Lightweight Product Card Stagger (Never Blocks Interaction)
   */
  function animateProductCards(containerEl, isFilterUpdate = false) {
    if (!containerEl || !hasGSAP()) return;
    const cards = containerEl.querySelectorAll(".morb-product-card");
    if (!cards.length) return;

    window.gsap.fromTo(
      cards,
      { opacity: 0, y: isFilterUpdate ? 8 : 14 },
      {
        opacity: 1,
        y: 0,
        duration: isFilterUpdate ? 0.28 : 0.44,
        stagger: isFilterUpdate ? 0.025 : 0.04,
        ease: "power2.out",
        clearProps: "opacity,transform"
      }
    );
  }

  /**
   * 8b. Curated Drawer Item Cascade
   */
  function animateDrawerItems(containerEl) {
    if (!containerEl || !hasGSAP()) return;
    const items = containerEl.querySelectorAll(".morb-drawer-item");
    if (!items.length) return;

    window.gsap.fromTo(
      items,
      { opacity: 0, x: 10 },
      {
        opacity: 1,
        x: 0,
        duration: 0.3,
        stagger: 0.04,
        ease: "power2.out",
        clearProps: "opacity,transform"
      }
    );
  }

  /**
   * 12. Directional Smooth Testimonial Slider Transition
   */
  function animateTestimonialSwap(slideEl, applyFn, direction = 1) {
    if (!slideEl || typeof applyFn !== "function") return Promise.resolve();

    if (!hasGSAP()) {
      slideEl.classList.add("is-transitioning");
      return new Promise((resolve) => {
        window.setTimeout(() => {
          applyFn();
          slideEl.classList.remove("is-transitioning");
          resolve();
        }, 160);
      });
    }

    const gsap = window.gsap;
    const travel = direction >= 0 ? 18 : -18;

    return new Promise((resolve) => {
      gsap.to(slideEl, {
        opacity: 0,
        x: -travel,
        duration: 0.22,
        ease: "power2.in",
        onComplete: () => {
          applyFn();
          gsap.fromTo(
            slideEl,
            { opacity: 0, x: travel },
            {
              opacity: 1,
              x: 0,
              duration: 0.38,
              ease: "power2.out",
              clearProps: "opacity,transform",
              onComplete: resolve
            }
          );
        }
      });
    });
  }

  /**
   * Gentle Image Crossfade on PDP / Quick View Gallery Thumbnail Switch
   */
  function crossfadeImage(imgEl, nextSrc, nextAlt) {
    if (!imgEl || !nextSrc) return;
    if (!hasGSAP()) {
      imgEl.src = nextSrc;
      if (nextAlt) imgEl.alt = nextAlt;
      return;
    }

    const gsap = window.gsap;
    gsap.to(imgEl, {
      opacity: 0.35,
      scale: 0.99,
      duration: 0.16,
      ease: "power1.out",
      onComplete: () => {
        imgEl.src = nextSrc;
        if (nextAlt) imgEl.alt = nextAlt;
        gsap.to(imgEl, {
          opacity: 1,
          scale: 1,
          duration: 0.32,
          ease: "power2.out",
          clearProps: "opacity,transform"
        });
      }
    });
  }

  function init() {
    if (!registerPlugins()) return false;
    initHero();
    initHeadlineReveals();
    const handledScroll = initScrollSections();
    initParallax();
    return handledScroll;
  }

  return {
    init,
    animateProductCards,
    animateDrawerItems,
    animateTestimonialSwap,
    crossfadeImage
  };
})();
