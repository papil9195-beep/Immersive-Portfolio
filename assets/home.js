const hasGsap = Boolean(window.gsap && window.ScrollTrigger);

if (hasGsap) {
  gsap.registerPlugin(ScrollTrigger);
}

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const debounce = (fn, delay = 180) => {
  let timeoutId;

  return (...args) => {
    window.clearTimeout(timeoutId);
    timeoutId = window.setTimeout(() => fn(...args), delay);
  };
};

const setPointerGlow = () => {
  window.addEventListener("pointermove", (event) => {
    document.body.style.setProperty("--pointer-x", `${event.clientX}px`);
    document.body.style.setProperty("--pointer-y", `${event.clientY}px`);
  });
};

const initLenis = () => {
  if (prefersReducedMotion || !window.Lenis || !hasGsap) {
    return null;
  }

  const lenis = new Lenis({
    lerp: 0.08,
    smoothWheel: true,
    syncTouch: false,
  });

  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);

  return lenis;
};

const bindAnchorLinks = (lenis) => {
  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const href = link.getAttribute("href");
      const target = href ? document.querySelector(href) : null;

      if (!target) {
        return;
      }

      event.preventDefault();

      if (lenis) {
        lenis.scrollTo(target, { offset: -36 });
        return;
      }

      target.scrollIntoView({
        behavior: prefersReducedMotion ? "auto" : "smooth",
        block: "start",
      });
    });
  });
};

const initHeader = () => {
  const header = document.querySelector(".story-header");

  if (!header) {
    return;
  }

  const update = () => {
    header.classList.toggle("is-scrolled", window.scrollY > 18);
  };

  update();
  window.addEventListener("scroll", update, { passive: true });
};

const initMobileMenu = () => {
  const header = document.querySelector(".story-header");
  const toggle = document.querySelector(".nav-toggle");
  const menuLinks = Array.from(document.querySelectorAll(".story-nav a, .header-cta a"));

  if (!header || !toggle) {
    return () => {};
  }

  const mobileBreakpoint = window.matchMedia("(max-width: 860px)");

  const setOpen = (open) => {
    header.classList.toggle("menu-open", open);
    document.body.classList.toggle("menu-open", open);
    toggle.setAttribute("aria-expanded", open ? "true" : "false");
    toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  };

  const closeMenu = () => setOpen(false);
  const toggleMenu = () => setOpen(!header.classList.contains("menu-open"));

  const handleDocumentClick = (event) => {
    if (!mobileBreakpoint.matches || !header.classList.contains("menu-open")) {
      return;
    }

    if (!header.contains(event.target)) {
      closeMenu();
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape") {
      closeMenu();
    }
  };

  const handleViewportChange = () => {
    if (!mobileBreakpoint.matches) {
      closeMenu();
    }
  };

  toggle.addEventListener("click", toggleMenu);
  menuLinks.forEach((link) => link.addEventListener("click", closeMenu));
  document.addEventListener("click", handleDocumentClick);
  document.addEventListener("keydown", handleKeyDown);
  window.addEventListener("resize", handleViewportChange, { passive: true });

  return () => {
    toggle.removeEventListener("click", toggleMenu);
    menuLinks.forEach((link) => link.removeEventListener("click", closeMenu));
    document.removeEventListener("click", handleDocumentClick);
    document.removeEventListener("keydown", handleKeyDown);
    window.removeEventListener("resize", handleViewportChange);
    closeMenu();
  };
};

const setRevealsVisible = () => {
  document.querySelectorAll("[data-reveal]").forEach((element) => {
    element.style.opacity = "1";
    element.style.transform = "none";
  });
};

const initStoryTextMotion = () => {
  if (prefersReducedMotion || !hasGsap) {
    setRevealsVisible();
    return () => {};
  }

  const panels = gsap.utils.toArray(".story-panel");
  const motionWidth = window.innerWidth;
  const horizontalScale = motionWidth < 480 ? 0.2 : motionWidth < 680 ? 0.26 : motionWidth < 920 ? 0.34 : motionWidth < 1200 ? 0.5 : 0.88;
  const verticalDrift = motionWidth < 680 ? 6.4 : motionWidth < 920 ? 6 : 7;
  const enterFactor = motionWidth < 680 ? 0.78 : motionWidth < 920 ? 0.84 : 1;
  const timelines = [];

  panels.forEach((panel, panelIndex) => {
    const copy = panel.querySelector(".panel-copy");
    const elements = gsap.utils.toArray(panel.querySelectorAll("[data-reveal]"));

    if (!copy || !elements.length) {
      return;
    }

    const exitOpacity = panelIndex === panels.length - 1 ? 1 : 0.28;
    const exitY = panelIndex === panels.length - 1 ? -4 : motionWidth < 680 ? -10 : -16;
    const direction = panelIndex % 2 === 0 ? 1 : -1;

    const timeline = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: panel,
        start: "top bottom",
        end: "bottom top",
        scrub: 1.05,
        invalidateOnRefresh: true,
      },
    });

    timeline.fromTo(
      copy,
      {
        xPercent: direction * 3.2 * horizontalScale,
        yPercent: verticalDrift,
        rotateZ: direction * 0.18,
      },
      {
        xPercent: direction * -3.2 * horizontalScale,
        yPercent: -verticalDrift,
        rotateZ: direction * -0.08,
        duration: 1,
      },
      0,
    );

    elements.forEach((element, elementIndex) => {
      const isHeadline = element.matches(".panel-display, h2");
      const isRow = element.classList.contains("minimal-row");
      const enterY = (isHeadline ? 64 : isRow ? 40 + elementIndex * 6 : 32 + elementIndex * 7) * enterFactor;
      const leaveY = isHeadline ? exitY - 8 : exitY - elementIndex * 1.6;
      const enterXBase = isHeadline ? 14 : isRow ? 10 : 8 + elementIndex * 1.6;
      const leaveXBase = motionWidth < 680 ? 2 : 4;
      const enterX = direction * enterXBase * horizontalScale;
      const leaveX = direction * -leaveXBase * horizontalScale;
      const enterScale = isHeadline ? 0.982 : 0.99;
      const leaveScale = panelIndex === panels.length - 1 ? 1 : isHeadline ? 0.994 : 1;

      timeline
        .fromTo(
          element,
          {
            autoAlpha: elementIndex === 0 ? 0.3 : 0,
            x: enterX,
            y: enterY,
            scale: enterScale,
          },
          {
            autoAlpha: 1,
            x: 0,
            y: 0,
            scale: 1,
            duration: 0.42,
          },
          elementIndex * 0.02,
        )
        .to(
          element,
          {
            autoAlpha: exitOpacity,
            x: leaveX,
            y: leaveY,
            scale: leaveScale,
            duration: 0.58,
          },
          0.42 + elementIndex * 0.01,
        );
    });

    timelines.push(timeline);
  });

  return () => {
    timelines.forEach((timeline) => {
      timeline.scrollTrigger?.kill();
      timeline.kill();
    });

    panels.forEach((panel) => {
      const cleanupTargets = [panel.querySelector(".panel-copy"), ...panel.querySelectorAll("[data-reveal]")].filter(Boolean);
      gsap.set(cleanupTargets, { clearProps: "opacity,transform" });
    });
  };
};

const initActiveNav = () => {
  const panels = Array.from(document.querySelectorAll(".story-panel"));
  const links = Array.from(document.querySelectorAll(".story-nav a"));

  if (!panels.length || !links.length) {
    return () => {};
  }

  const setActive = (id) => {
    links.forEach((link) => {
      if (link.getAttribute("href") === `#${id}`) {
        link.setAttribute("aria-current", "page");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  setActive(panels[0].id);

  if (!hasGsap) {
    return () => {};
  }

  const triggers = panels.map((panel) => ScrollTrigger.create({
    trigger: panel,
    start: "top center",
    end: "bottom center",
    onEnter: () => setActive(panel.id),
    onEnterBack: () => setActive(panel.id),
  }));

  return () => {
    triggers.forEach((trigger) => trigger.kill());
  };
};

const initArtifactStory = () => {
  const title = document.querySelector("[data-artifact-title]");
  const artifactStage = document.querySelector(".artifact-stage");
  const artifactCore = document.querySelector(".artifact-core");
  const browserArtifact = document.querySelector(".artifact-browser");
  const caption = document.querySelector(".artifact-caption");
  const device = document.querySelector(".artifact-device");
  const glowBack = document.querySelector(".glow-back");
  const glowFront = document.querySelector(".glow-front");
  const shadow = document.querySelector(".artifact-shadow");
  const orbitOne = document.querySelector(".orbit-one");
  const orbitTwo = document.querySelector(".orbit-two");
  const sheen = document.querySelector(".screen-sheen");
  const pulse = document.querySelector(".screen-pulse");
  const footer = document.querySelector(".screen-footer");
  const grid = document.querySelector(".screen-grid");
  const cardOne = document.querySelector(".card-one");
  const cardTwo = document.querySelector(".card-two");
  const cardThree = document.querySelector(".card-three");

  if (
    !artifactStage ||
    !artifactCore ||
    !browserArtifact ||
    !title ||
    !caption ||
    !device ||
    !glowBack ||
    !glowFront ||
    !shadow ||
    !orbitOne ||
    !orbitTwo ||
    !sheen ||
    !pulse ||
    !footer ||
    !grid ||
    !cardOne ||
    !cardTwo ||
    !cardThree
  ) {
    return () => {};
  }

  const viewportWidth = window.innerWidth;
  const viewportMode =
    viewportWidth < 680
      ? "mobile"
      : viewportWidth < 1100
        ? "tablet"
        : viewportWidth < 1500
          ? "laptop"
          : "desktop";
  const horizontalFactor =
    viewportMode === "mobile" ? 0.48 : viewportMode === "tablet" ? 0.58 : viewportMode === "laptop" ? 0.4 : 0.86;
  const verticalFactor =
    viewportMode === "mobile" ? 0.82 : viewportMode === "tablet" ? 0.68 : viewportMode === "laptop" ? 0.22 : 0.82;

  const pick = (desktop, tablet, mobile, laptop = desktop) => {
    if (viewportMode === "mobile") {
      return mobile;
    }

    if (viewportMode === "tablet") {
      return tablet;
    }

    if (viewportMode === "laptop") {
      return laptop;
    }

    return desktop;
  };

  const percent = (value, factor = 1) => `${(value * factor).toFixed(2).replace(/\.00$/, "")}%`;
  const rem = (value, factor = 1) => `${(value * factor).toFixed(2).replace(/\.00$/, "")}rem`;

  const mapXY = (values) => {
    const next = { ...values };

    if (typeof next.xPercent === "number") {
      next.xPercent *= horizontalFactor;
    }

    if (typeof next.yPercent === "number") {
      next.yPercent *= verticalFactor;
    }

    return next;
  };

  // Drive the large artifact beats through CSS variables so the browser slab,
  // plates, and satellite scenes can unfold together without separate timelines.
  const coreState = ({
    xPercent,
    yPercent,
    rotation,
    scale,
    auraOpacity,
    auraScale,
    auraX,
    auraY,
    auraTilt,
    unfold = 0,
    panelSpread = 0,
    panelLift = 0,
    panelOpacity = 0.12,
    panelScale = 0.88,
    satelliteOpacity = 0,
    satelliteShift = 0,
    satelliteLift = 0,
    satelliteScale = 0.76,
    shellY = 0,
    shellScale = 1,
  }) => ({
    xPercent: xPercent * horizontalFactor,
    yPercent: yPercent * verticalFactor,
    rotation,
    scale,
    "--aura-opacity": auraOpacity,
    "--aura-scale": auraScale,
    "--aura-x": percent(auraX, horizontalFactor),
    "--aura-y": percent(auraY, verticalFactor),
    "--aura-tilt": `${auraTilt}deg`,
    "--artifact-unfold": unfold,
    "--artifact-panel-spread": panelSpread,
    "--artifact-panel-lift": panelLift,
    "--artifact-panel-opacity": panelOpacity,
    "--artifact-panel-scale": panelScale,
    "--artifact-satellite-opacity": satelliteOpacity,
    "--artifact-satellite-shift": rem(satelliteShift, horizontalFactor),
    "--artifact-satellite-lift": rem(satelliteLift, verticalFactor),
    "--artifact-satellite-scale": satelliteScale,
    "--artifact-shell-y": rem(shellY, verticalFactor),
    "--artifact-shell-scale": shellScale,
  });

  const captionState = ({ xPercent, yPercent, autoAlpha }) => ({
    xPercent: xPercent * horizontalFactor,
    yPercent: yPercent * verticalFactor,
    autoAlpha,
  });

  const stageState = ({ top, hue, saturation, yPercent, trailOpacity, trailScale, trailX, trailY, trailRotate, ambientOpacity, ambientShift }) => ({
    xPercent: -50,
    "--artifact-top": top,
    "--artifact-hue": hue,
    "--artifact-sat": saturation,
    yPercent: yPercent * verticalFactor,
    "--trail-opacity": trailOpacity,
    "--trail-scale": trailScale,
    "--trail-shift-x": percent(trailX, horizontalFactor),
    "--trail-shift-y": percent(trailY, verticalFactor),
    "--trail-rotate": `${trailRotate}deg`,
    "--ambient-opacity": ambientOpacity,
    "--ambient-shift": percent(ambientShift, horizontalFactor),
  });

  const scenes = [
    {
      label: "Opening",
      state: "wireframes",
      stage: stageState({
        top: pick("7.25rem", "6.7rem", "7.1rem"),
        hue: "0deg",
        saturation: 1,
        yPercent: -1,
        trailOpacity: 0.2,
        trailScale: 0.82,
        trailX: 0,
        trailY: -9,
        trailRotate: -4,
        ambientOpacity: 0.1,
        ambientShift: 0,
      }),
      core: coreState({
        xPercent: 0,
        yPercent: -8,
        rotation: -6,
        scale: 0.99,
        auraOpacity: 0.3,
        auraScale: 0.82,
        auraX: 0,
        auraY: -3,
        auraTilt: -10,
        unfold: 0.08,
        panelSpread: 0.12,
        panelLift: 0.06,
        panelOpacity: 0.18,
        panelScale: 0.88,
        satelliteOpacity: 0,
        satelliteShift: 0,
        satelliteLift: 0,
        satelliteScale: 0.74,
        shellY: -0.18,
        shellScale: 1,
      }),
      caption: captionState({ xPercent: 0, yPercent: -6, autoAlpha: 0.76 }),
      device: mapXY({ rotateX: 5, rotateY: -1, rotateZ: 1.5, scale: 1.08, xPercent: 0, yPercent: 0 }),
      glowBack: mapXY({ scale: 0.98, opacity: 0.78, xPercent: 0, yPercent: -4 }),
      glowFront: mapXY({ scale: 0.82, opacity: 0.58, xPercent: 0, yPercent: -7 }),
      shadow: mapXY({ scaleX: 0.94, opacity: 0.6, yPercent: 0 }),
      orbitOne: mapXY({ scale: 0.96, rotation: -22, opacity: 0.32, xPercent: 0, yPercent: 0 }),
      orbitTwo: mapXY({ scale: 1.1, rotation: 18, opacity: 0.18, xPercent: 0, yPercent: -2 }),
      sheen: mapXY({ xPercent: 0, yPercent: 0, opacity: 0.7, rotate: 18 }),
      grid: { opacity: 0.16 },
      pulse: mapXY({ scale: 0.88, opacity: 0.4, yPercent: 0 }),
      footer: mapXY({ scaleX: 0.6, opacity: 0.66, yPercent: 0 }),
      cardOne: mapXY({ xPercent: 0, yPercent: -12, scaleX: 1.04, opacity: 1 }),
      cardTwo: mapXY({ xPercent: 0, yPercent: 2, scaleX: 1.08, opacity: 0.92 }),
      cardThree: mapXY({ xPercent: 0, yPercent: 4, scaleX: 0.88, opacity: 0 }),
    },
    {
      label: "About",
      state: "interface",
      stage: stageState({
        top: pick("7.7rem", "6.9rem", "7.4rem"),
        hue: "26deg",
        saturation: 1.05,
        yPercent: -0.5,
        trailOpacity: 0.28,
        trailScale: 0.92,
        trailX: 0,
        trailY: -2,
        trailRotate: 2,
        ambientOpacity: 0.14,
        ambientShift: 0,
      }),
      core: coreState({
        xPercent: 0,
        yPercent: -2,
        rotation: 2,
        scale: 1.08,
        auraOpacity: 0.4,
        auraScale: 0.94,
        auraX: 0,
        auraY: -5,
        auraTilt: 6,
        unfold: 0.22,
        panelSpread: 0.22,
        panelLift: 0.12,
        panelOpacity: 0.26,
        panelScale: 0.94,
        satelliteOpacity: 0.18,
        satelliteShift: 0,
        satelliteLift: -0.18,
        satelliteScale: 0.78,
        shellY: -0.34,
        shellScale: 1.04,
      }),
      caption: captionState({ xPercent: 0, yPercent: -6, autoAlpha: 0.9 }),
      device: mapXY({ rotateX: 4, rotateY: 0, rotateZ: 1, scale: 1.12, xPercent: 0, yPercent: -1 }),
      glowBack: mapXY({ scale: 1.02, opacity: 0.84, xPercent: 0, yPercent: -5 }),
      glowFront: mapXY({ scale: 0.92, opacity: 0.68, xPercent: 0, yPercent: -9 }),
      shadow: mapXY({ scaleX: 0.98, opacity: 0.72, yPercent: -3 }),
      orbitOne: mapXY({ scale: 1.08, rotation: 62, opacity: 0.38, xPercent: 0, yPercent: -6 }),
      orbitTwo: mapXY({ scale: 0.96, rotation: -34, opacity: 0.24, xPercent: 0, yPercent: 4 }),
      sheen: mapXY({ xPercent: 0, yPercent: -4, opacity: 0.82, rotate: 14 }),
      grid: { opacity: 0.22 },
      pulse: mapXY({ scale: 1, opacity: 0.64, yPercent: -6 }),
      footer: mapXY({ scaleX: 0.72, opacity: 0.8, yPercent: -6 }),
      cardOne: mapXY({ xPercent: 0, yPercent: -22, scaleX: 0.72, opacity: 0.92 }),
      cardTwo: mapXY({ xPercent: 0, yPercent: 4, scaleX: 1.18, opacity: 0.94 }),
      cardThree: mapXY({ xPercent: 0, yPercent: 18, scaleX: 0.84, opacity: 0 }),
    },
    {
      label: "Project",
      state: "project-preview",
      stage: stageState({
        top: pick("8.55rem", "7.45rem", "7.95rem"),
        hue: "-12deg",
        saturation: 1.08,
        yPercent: 1.2,
        trailOpacity: 0.36,
        trailScale: 1.08,
        trailX: 0,
        trailY: 10,
        trailRotate: -6,
        ambientOpacity: 0.18,
        ambientShift: 0,
      }),
      core: coreState({
        xPercent: 0,
        yPercent: 7,
        rotation: -4,
        scale: 1.14,
        auraOpacity: 0.54,
        auraScale: 1.04,
        auraX: 0,
        auraY: -2,
        auraTilt: -12,
        unfold: 0.58,
        panelSpread: 0.56,
        panelLift: 0.36,
        panelOpacity: 0.52,
        panelScale: 1.04,
        satelliteOpacity: 0.96,
        satelliteShift: 0,
        satelliteLift: 0.25,
        satelliteScale: 0.92,
        shellY: -0.46,
        shellScale: 1.08,
      }),
      caption: captionState({ xPercent: 0, yPercent: 6, autoAlpha: 0.9 }),
      device: mapXY({ rotateX: 2.5, rotateY: 1, rotateZ: -1, scale: 1.14, xPercent: 0, yPercent: 1 }),
      glowBack: mapXY({ scale: 1.14, opacity: 0.94, xPercent: 0, yPercent: -2 }),
      glowFront: mapXY({ scale: 1.04, opacity: 0.8, xPercent: 0, yPercent: -10 }),
      shadow: mapXY({ scaleX: 1.02, opacity: 0.8, yPercent: 2 }),
      orbitOne: mapXY({ scale: 1.14, rotation: 156, opacity: 0.3, xPercent: 0, yPercent: -4 }),
      orbitTwo: mapXY({ scale: 1.04, rotation: -92, opacity: 0.22, xPercent: 0, yPercent: 4 }),
      sheen: mapXY({ xPercent: 0, yPercent: -10, opacity: 0.78, rotate: 10 }),
      grid: { opacity: 0.28 },
      pulse: mapXY({ scale: 1.12, opacity: 0.78, yPercent: 1 }),
      footer: mapXY({ scaleX: 0.9, opacity: 0.84, yPercent: -10 }),
      cardOne: mapXY({ xPercent: 0, yPercent: -24, scaleX: 1.22, opacity: 1 }),
      cardTwo: mapXY({ xPercent: 0, yPercent: 8, scaleX: 1.28, opacity: 0.96 }),
      cardThree: mapXY({ xPercent: 0, yPercent: 22, scaleX: 1.2, opacity: 0.9 }),
    },
    {
      label: "System",
      state: "design-system",
      stage: stageState({
        top: pick("8.8rem", "7.85rem", "8.3rem"),
        hue: "54deg",
        saturation: 1.02,
        yPercent: 1.2,
        trailOpacity: 0.32,
        trailScale: 1.16,
        trailX: 0,
        trailY: 20,
        trailRotate: 4,
        ambientOpacity: 0.22,
        ambientShift: 0,
      }),
      core: coreState({
        xPercent: 0,
        yPercent: 7,
        rotation: 7,
        scale: 1.08,
        auraOpacity: 0.48,
        auraScale: 1.02,
        auraX: 0,
        auraY: 4,
        auraTilt: 12,
        unfold: 0.82,
        panelSpread: 0.84,
        panelLift: 0.42,
        panelOpacity: 0.64,
        panelScale: 1.08,
        satelliteOpacity: 1,
        satelliteShift: 0,
        satelliteLift: 0.1,
        satelliteScale: 0.92,
        shellY: -0.5,
        shellScale: 1.08,
      }),
      caption: captionState({ xPercent: 0, yPercent: 6, autoAlpha: 0.86 }),
      device: mapXY({ rotateX: 1.2, rotateY: 0, rotateZ: 0.6, scale: 1.08, xPercent: 0, yPercent: -1 }),
      glowBack: mapXY({ scale: 1.06, opacity: 0.88, xPercent: 0, yPercent: -2 }),
      glowFront: mapXY({ scale: 0.98, opacity: 0.64, xPercent: 0, yPercent: -4 }),
      shadow: mapXY({ scaleX: 0.9, opacity: 0.58, yPercent: 0 }),
      orbitOne: mapXY({ scale: 1.24, rotation: 252, opacity: 0.36, xPercent: 0, yPercent: 0 }),
      orbitTwo: mapXY({ scale: 1.22, rotation: -146, opacity: 0.3, xPercent: 0, yPercent: 0 }),
      sheen: mapXY({ xPercent: 0, yPercent: -2, opacity: 0.56, rotate: 22 }),
      grid: { opacity: 0.34 },
      pulse: mapXY({ scale: 1.02, opacity: 0.62, yPercent: 0 }),
      footer: mapXY({ scaleX: 0.52, opacity: 0.52, yPercent: -14 }),
      cardOne: mapXY({ xPercent: 0, yPercent: -24, scaleX: 0.32, opacity: 0.86 }),
      cardTwo: mapXY({ xPercent: 0, yPercent: 7, scaleX: 0.76, opacity: 0.92 }),
      cardThree: mapXY({ xPercent: 0, yPercent: 18, scaleX: 1.12, opacity: 0.84 }),
    },
    {
      label: "Contact",
      state: "launch-surface",
      stage: stageState({
        top: pick("9.15rem", "8.15rem", "8.55rem"),
        hue: "8deg",
        saturation: 1.1,
        yPercent: 1.6,
        trailOpacity: 0.46,
        trailScale: 1.24,
        trailX: 0,
        trailY: 28,
        trailRotate: 0,
        ambientOpacity: 0.28,
        ambientShift: 0,
      }),
      core: coreState({
        xPercent: 0,
        yPercent: 9.5,
        rotation: 2,
        scale: 1.04,
        auraOpacity: 0.66,
        auraScale: 1.12,
        auraX: 0,
        auraY: -6,
        auraTilt: 0,
        unfold: 0.38,
        panelSpread: 0.34,
        panelLift: 0.18,
        panelOpacity: 0.4,
        panelScale: 0.96,
        satelliteOpacity: 0.52,
        satelliteShift: 0,
        satelliteLift: -0.2,
        satelliteScale: 0.82,
        shellY: -0.18,
        shellScale: 1.03,
      }),
      caption: captionState({ xPercent: 0, yPercent: 5, autoAlpha: 1 }),
      device: mapXY({ rotateX: 0.8, rotateY: 1, rotateZ: 0.9, scale: 1.02, xPercent: 0, yPercent: -2 }),
      glowBack: mapXY({ scale: 1.16, opacity: 0.96, xPercent: 0, yPercent: -6 }),
      glowFront: mapXY({ scale: 1.06, opacity: 0.84, xPercent: 0, yPercent: -10 }),
      shadow: mapXY({ scaleX: 0.84, opacity: 0.5, yPercent: -4 }),
      orbitOne: mapXY({ scale: 0.98, rotation: 344, opacity: 0.22, xPercent: 0, yPercent: -4 }),
      orbitTwo: mapXY({ scale: 0.86, rotation: -220, opacity: 0.12, xPercent: 0, yPercent: 2 }),
      sheen: mapXY({ xPercent: 0, yPercent: -8, opacity: 0.92, rotate: 12 }),
      grid: { opacity: 0.12 },
      pulse: mapXY({ scale: 1.18, opacity: 0.9, yPercent: -4 }),
      footer: mapXY({ scaleX: 0.4, opacity: 0.4, yPercent: -18 }),
      cardOne: mapXY({ xPercent: 0, yPercent: -10, scaleX: 0.88, opacity: 0.52 }),
      cardTwo: mapXY({ xPercent: 0, yPercent: 4, scaleX: 0.82, opacity: 0.34 }),
      cardThree: mapXY({ xPercent: 0, yPercent: 8, scaleX: 1.06, opacity: 1 }),
    },
  ];

  if (viewportMode === "laptop") {
    // Laptop widths keep the artifact in the same premium left-lane composition
    // and trade the deep descent for a tiny side-to-side drift that stays
    // anchored to the starting left-lane position.
    const laptopDrift = [0, 0.55, -0.45, 0.38, -0.3];
    const laptopCoreY = [-6.45, -6.45, -6.42, -6.4, -6.38];
    const laptopCoreScale = [0.99, 1.01, 1.02, 1.01, 1];
    const laptopStageY = [-0.18, -0.8, -6.6, -6.5, -6.35];
    const laptopDeviceY = [0, 0, 0, 0, 0];
    const laptopDeviceScale = [1.08, 1.09, 1.08, 1.06, 1.04];
    const laptopCaptionY = [-5.5, -5.48, -5.44, -5.4, -5.36];
    const laptopTop = ["7.25rem", "7.25rem", "7.25rem", "7.25rem", "7.25rem"];

    scenes.forEach((scene, index) => {
      const drift = laptopDrift[index];

      scene.stage = {
        ...scene.stage,
        "--artifact-top": laptopTop[index],
        yPercent: laptopStageY[index],
      };

      scene.core = {
        ...scene.core,
        xPercent: drift,
        yPercent: laptopCoreY[index],
        scale: laptopCoreScale[index],
      };

      scene.caption = {
        ...scene.caption,
        xPercent: drift * 0.18,
        yPercent: laptopCaptionY[index],
      };

      scene.device = {
        ...scene.device,
        xPercent: drift * 0.5,
        yPercent: laptopDeviceY[index],
        scale: laptopDeviceScale[index],
      };

      scene.glowBack = {
        ...scene.glowBack,
        xPercent: drift * 0.3,
      };

      scene.glowFront = {
        ...scene.glowFront,
        xPercent: drift * 0.36,
      };

      scene.shadow = {
        ...scene.shadow,
        xPercent: drift * 0.12,
      };

      scene.orbitOne = {
        ...scene.orbitOne,
        xPercent: drift * 0.24,
      };

      scene.orbitTwo = {
        ...scene.orbitTwo,
        xPercent: drift * 0.16,
      };

      scene.sheen = {
        ...scene.sheen,
        xPercent: drift * 0.2,
      };
    });
  }

  const setArtifactState = (index) => {
    browserArtifact.dataset.portfolioState = scenes[index].state;
  };

  const setSceneLabel = (index) => {
    title.textContent = scenes[index].label;
    setArtifactState(index);
  };

  const applyScene = (index, immediate = false) => {
    const scene = scenes[index];
    const method = immediate ? "set" : "to";
    const options = immediate ? {} : { duration: 0.95, ease: "power3.inOut" };

    setSceneLabel(index);
    gsap[method](artifactStage, { ...scene.stage, ...options });
    gsap[method](artifactCore, { ...scene.core, ...options });
    gsap[method](caption, { ...scene.caption, ...options });
    gsap[method](device, { ...scene.device, ...options });
    gsap[method](glowBack, { ...scene.glowBack, ...options });
    gsap[method](glowFront, { ...scene.glowFront, ...options });
    gsap[method](shadow, { ...scene.shadow, ...options });
    gsap[method](orbitOne, { ...scene.orbitOne, ...options });
    gsap[method](orbitTwo, { ...scene.orbitTwo, ...options });
    gsap[method](sheen, { ...scene.sheen, ...options });
    gsap[method](grid, { ...scene.grid, ...options });
    gsap[method](pulse, { ...scene.pulse, ...options });
    gsap[method](footer, { ...scene.footer, ...options });
    gsap[method](cardOne, { ...scene.cardOne, ...options });
    gsap[method](cardTwo, { ...scene.cardTwo, ...options });
    gsap[method](cardThree, { ...scene.cardThree, ...options });
  };

  if (!hasGsap) {
    setSceneLabel(0);
    artifactStage.style.left = "50%";
    artifactStage.style.transform = "translateX(-50%)";
    artifactStage.style.setProperty("--artifact-top", pick("6.6rem", "6.4rem", "7rem"));
    artifactStage.style.setProperty("--artifact-hue", "0deg");
    artifactStage.style.setProperty("--artifact-sat", "1");
    artifactStage.style.setProperty("--trail-opacity", "0.18");
    artifactStage.style.setProperty("--trail-scale", "0.76");
    return () => {};
  }

  applyScene(0, true);

  if (prefersReducedMotion) {
    return () => {};
  }

  const panels = gsap.utils.toArray(".story-panel");
  const panelTriggers = panels.map((panel, index) => ScrollTrigger.create({
    trigger: panel,
    start: "top center",
    end: "bottom center",
    onEnter: () => setSceneLabel(index),
    onEnterBack: () => setSceneLabel(index),
  }));

  // Keep the artifact as the protagonist of the page and let the scroll scrub
  // its descent, rotation, and aura across the full story.
  const artifactTimeline = gsap.timeline({
    defaults: { duration: 1, ease: "none" },
    scrollTrigger: {
      trigger: ".story-column",
      start: "top top",
      end: "bottom bottom",
      scrub: 1.05,
      invalidateOnRefresh: true,
    },
  });

  scenes.slice(1).forEach((scene, index) => {
    const position = index;

    artifactTimeline.to(artifactStage, scene.stage, position);
    artifactTimeline.to(artifactCore, scene.core, position);
    artifactTimeline.to(caption, scene.caption, position);
    artifactTimeline.to(device, scene.device, position);
    artifactTimeline.to(glowBack, scene.glowBack, position);
    artifactTimeline.to(glowFront, scene.glowFront, position);
    artifactTimeline.to(shadow, scene.shadow, position);
    artifactTimeline.to(orbitOne, scene.orbitOne, position);
    artifactTimeline.to(orbitTwo, scene.orbitTwo, position);
    artifactTimeline.to(sheen, scene.sheen, position);
    artifactTimeline.to(grid, scene.grid, position);
    artifactTimeline.to(pulse, scene.pulse, position);
    artifactTimeline.to(footer, scene.footer, position);
    artifactTimeline.to(cardOne, scene.cardOne, position);
    artifactTimeline.to(cardTwo, scene.cardTwo, position);
    artifactTimeline.to(cardThree, scene.cardThree, position);
  });

  return () => {
    panelTriggers.forEach((trigger) => trigger.kill());
    artifactTimeline.scrollTrigger?.kill();
    artifactTimeline.kill();
  };
};

const init = () => {
  setPointerGlow();
  initHeader();
  initMobileMenu();

  if (prefersReducedMotion) {
    document.documentElement.classList.add("reduced-motion");
    document.body.classList.add("reduced-motion");
  } else if (hasGsap) {
    document.body.classList.add("motion-ready");
  }

  const lenis = initLenis();
  bindAnchorLinks(lenis);

  let destroyStoryTextMotion = () => {};
  let destroyActiveNav = () => {};
  let destroyArtifactStory = () => {};

  const setupResponsiveMotion = () => {
    destroyStoryTextMotion();
    destroyActiveNav();
    destroyArtifactStory();

    destroyStoryTextMotion = initStoryTextMotion() || (() => {});
    destroyActiveNav = initActiveNav() || (() => {});
    destroyArtifactStory = initArtifactStory() || (() => {});

    if (hasGsap) {
      ScrollTrigger.refresh();
    }
  };

  setupResponsiveMotion();

  let lastViewportWidth = window.innerWidth;

  const handleResize = debounce(() => {
    const widthChanged = Math.abs(window.innerWidth - lastViewportWidth) > 24;
    lastViewportWidth = window.innerWidth;

    if (widthChanged) {
      setupResponsiveMotion();
      return;
    }

    if (hasGsap) {
      ScrollTrigger.refresh();
    }
  }, 180);

  window.addEventListener("resize", handleResize, { passive: true });
  window.addEventListener("orientationchange", handleResize, { passive: true });
};

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}




