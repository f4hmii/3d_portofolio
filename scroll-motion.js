(() => {
  const stage = document.querySelector("#keyboard-stage");
  const slot = document.querySelector("#keyboard-stage-slot");
  const about = document.querySelector("#about");
  const aboutGrid = about?.querySelector(".about-grid");
  const technologyDock = document.querySelector("#technology-monitor-dock");
  const technologyHeading = document.querySelector(".technologies-heading");
  const experiencePage = document.querySelector("#experience-projects");
  const fallbackBoard = document.querySelector("#keyboard-fallback .fallback-board");
  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

  if (!stage || !slot || !about || !aboutGrid || !technologyDock || !experiencePage) return;

  window.keyboardScrollProgress = 0;
  window.keyboardTravelProgress = 0;
  window.keyboardTechnologyProgress = 0;
  window.keyboardAboutSectionProgress = 0;
  let framePending = false;
  let motionEnabled = !motionPreference.matches;
  let stageWidth = 0;
  let stageHeight = 0;
  let fullBleedWidth = 0;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function smooth(value) {
    return value * value * (3 - 2 * value);
  }

  // Setelah rail tech stack habis, semua lapisan fixed di sekeliling PC ikut naik
  // sejauh halaman bergeser, jadi teks dan PC tergulir bersama seperti konten biasa.
  const releaseLayers = [...document.querySelectorAll("#hud, #tech-rail, .tech-ambient, .tech-dust")];
  let releaseTransform = "";
  function updateTechRelease() {
    const track = document.getElementById("tech-rail-track");
    const release = track
      ? Math.max(0, window.innerHeight - track.getBoundingClientRect().bottom) : 0;
    window.keyboardTechRelease = release;
    const offset = Math.min(release, window.innerHeight * 1.5);
    const transform = offset > 0 ? `translate3d(0, ${-offset}px, 0)` : "";
    if (transform !== releaseTransform) {
      releaseTransform = transform;
      releaseLayers.forEach((layer) => { layer.style.transform = transform; });
    }
    return release;
  }

  function updateMotion() {
    framePending = false;
    const release = updateTechRelease();
    if (!motionEnabled) {
      document.body.classList.remove("keyboard-motion-ready", "keyboard-about-arrived", "keyboard-technology-arrived");
      window.keyboardScrollProgress = 0;
      window.keyboardTravelProgress = 0;
      window.keyboardTechnologyProgress = 0;
      window.keyboardAboutSectionProgress = 0;
      stage.removeAttribute("style");
      stage.classList.remove("in-about", "in-technology");
      aboutGrid.style.removeProperty("--about-workspace-height");
      fallbackBoard?.style.removeProperty("--keyboard-extra-rotation");
      stageWidth = 0;
      stageHeight = 0;
      return;
    }

    document.body.classList.add("keyboard-motion-ready");
    const scrollY = window.scrollY;
    const aboutTop = about.getBoundingClientRect().top + scrollY;
    const aboutProgress = clamp(scrollY / Math.max(1, aboutTop), 0, 1);
    const aboutPositionProgress = clamp(aboutProgress / 0.84, 0, 1);
    const transferStart = aboutTop;
    const technologyRect = technologyDock.getBoundingClientRect();
    // Rest position: anchor the section 03 eyebrow/heading near the top of the
    // viewport so the label, heading, paragraph and the workstation all stay
    // visible together, regardless of viewport height.
    const technologyHeadingTop = (technologyHeading ?? technologyDock).getBoundingClientRect().top + scrollY;
    const technologyRestTopPad = Math.min(96, Math.max(48, window.innerHeight * 0.085));
    const transferEnd = Math.max(transferStart + 1, technologyHeadingTop - technologyRestTopPad);
    const technologyProgress = clamp((scrollY - transferStart) / (transferEnd - transferStart), 0, 1);
    const source = slot.getBoundingClientRect();
    const aboutRect = about.getBoundingClientRect();
    const aboutSectionProgress = clamp(-aboutRect.top / Math.max(1, aboutRect.height), 0, 1);
    const grid = aboutGrid.getBoundingClientRect();
    const isCompact = window.innerWidth <= 740;
    const aboutWidth = isCompact
      ? Math.max(180, Math.min(source.width * 0.94, grid.width - 36))
      : Math.max(220, (grid.width - 72) * 0.42);
    const aboutHeight = isCompact ? Math.min(source.height * 0.78, 230) : Math.min(source.height * 0.88, 300);
    const aboutLeft = isCompact ? grid.left + (grid.width - aboutWidth) / 2 : grid.left;
    const aboutTopPosition = isCompact ? grid.top - aboutHeight - 18 : grid.top + 8;
    const aboutCenterX = aboutLeft + aboutWidth / 2;
    const technologyCenterX = technologyRect.left + technologyRect.width / 2;
    // Locked resting pose: the on-screen centre of the section 03 dock at the
    // exact scroll position where the workstation parks (scrollY === transferEnd).
    // The dock's viewport rect moves with the page, so this is expressed in
    // absolute page coordinates and only converted back at the rest pose.
    const restCenterX = technologyCenterX;
    const restCenterY = technologyRect.top + scrollY - transferEnd + technologyRect.height / 2;
    const technologyWidth = Math.max(180, technologyRect.width * 0.96);
    const technologyHeight = Math.max(180, technologyRect.height * 0.94);
    const aboutScale = Math.min(aboutWidth / source.width, aboutHeight / source.height);
    // Dua kolom: teks di bawah meja diberi jarak setinggi gambar aslinya, jadi pusatnya
    // dihitung dari tinggi itu juga, bukan dari kotak maksimumnya.
    const aboutCenterY = aboutTopPosition + (isCompact ? aboutHeight : source.height * aboutScale) / 2;
    const technologyScale = Math.min(technologyWidth / source.width, technologyHeight / source.height);

    let centerX;
    let centerY;
    let scale;
    let stageClip = "";
    let stageOpacity = 1;
    // HP dan tablet: jalur lurus ke Tech Stack melintas di atas tab About, jadi dipecah dua.
    const isStacked = window.innerWidth <= 900;
    if (scrollY < transferStart) {
      const progress = smooth(aboutPositionProgress);
      const sourceCenterX = source.left + source.width / 2;
      const sourceCenterY = source.top + source.height / 2;
      centerX = sourceCenterX + (aboutCenterX - sourceCenterX) * progress;
      centerY = sourceCenterY + (aboutCenterY - sourceCenterY) * progress;
      scale = 1 + (aboutScale - 1) * progress;
    } else {
      const progress = smooth(technologyProgress);
      centerX = aboutCenterX + (restCenterX - aboutCenterX) * progress;
      centerY = aboutCenterY + (restCenterY - aboutCenterY) * progress;
      scale = aboutScale + (technologyScale - aboutScale) * progress;
      if (isStacked && technologyProgress < 1) {
        // Ikut tergulir keluar bersama About, lalu masuk lagi bersama dock Tech Stack.
        const sinceExit = -(aboutCenterY + (source.height * aboutScale) / 2);
        const leaving = sinceExit < 0;
        centerX = leaving ? aboutCenterX : restCenterX;
        centerY = leaving ? aboutCenterY : technologyRect.top + technologyRect.height / 2;
        scale = leaving ? aboutScale : technologyScale;
        stageOpacity = leaving ? 1 : clamp(sinceExit / 120, 0, 1);
      }
      // Setelah sampai, workstation DIPAKU di viewport selama stage tech stack
      // tergulir: teks di atasnya pergi ke atas, PC tinggal di tempatnya dan
      // mengecil sedikit saat logo tech stack muncul di atas monitornya.
      if (technologyProgress === 1) {
        const pin = clamp(window.keyboardTechPinProgress || 0, 0, 1);
        scale *= 1 - (window.keyboardTechShrink || 0);
        // Park by the STAGE's own drawn height, not by the dock's: the dock is a
        // page-box in the section while the workstation is a scaled fixed stage.
        // The desk only fills the middle of that box — measured, the drawing stops
        // ~17% above the stage's bottom edge — so the stage is allowed to hang that
        // far past the viewport foot. That empty strip is transparent, so nothing
        // visible is cut, and the desk itself lands on the bottom edge of the screen.
        const stageH = source.height * scale;
        // Measured at 1440x900: 0.17 leaves 0 px of air under the desk, 0.15 leaves
        // 20 px. 0.145 targets ~45 px — visible breathing room without floating.
        // Lalu dinaikkan 5% tinggi layar supaya meja dan kakinya tidak mepet tepi bawah.
        const heldCenterY = window.innerHeight * 0.95 + stageH * 0.145 - stageH / 2;
        const naturalCenterY = technologyRect.top + technologyRect.height / 2;
        centerY = naturalCenterY + (heldCenterY - naturalCenterY) * Math.min(1, pin * 3);

        // Lepas dari pin setelah rail tech stack habis. Selama track masih ada
        // sisa, workstation dipaku supaya rail kanan bisa berganti tech tanpa
        // PC-nya bergerak; begitu tech terakhir terpilih, PC ikut naik dengan
        // halaman sehingga SELECTED WORKS mengambil alih scroll.
        centerY -= release;
        // Kanvas menggantung melewati tepi bawah layar. Bagian itu dipotong tepat
        // di batas halaman supaya tidak menimpa kepala SELECTED WORKS.
        if (release > 0) {
          const stageBottom = centerY + (source.height * scale) / 2;
          const overflow = Math.max(0, stageBottom - (window.innerHeight - release));
          stageClip = `inset(0 0 ${overflow / scale}px 0)`;
        }
      }
    }

    const workspaceHeight = `${source.height * aboutScale}px`;
    if (aboutGrid.style.getPropertyValue("--about-workspace-height") !== workspaceHeight) {
      aboutGrid.style.setProperty("--about-workspace-height", workspaceHeight);
      requestUpdate();
    }

    // Full bleed by measurement, not by `100vw`, untuk SELECTED WORKS: halaman itu
    // masih anak dari .technologies-inner yang punya padding kiri, jadi lebarnya
    // harus dilepas ke lebar viewport yang sebenarnya.
    // Full bleed: geser section sampai tepi kirinya tepat di 0 dan lebarnya
    // sama dengan viewport. Jangan pakai rect.left atau offsetLeft sebagai
    // angka absolut — keduanya sudah MEMUAT margin-left yang kita set sendiri,
    // jadi hasilnya berayun (54 → 0 → 54). Koreksi inkremental konvergen:
    // margin baru = margin lama - sisa offset.
    const viewportWidth = document.documentElement.clientWidth;
    const bleedLeft = experiencePage.getBoundingClientRect().left;
    if (viewportWidth !== fullBleedWidth) {
      fullBleedWidth = viewportWidth;
      experiencePage.style.width = `${viewportWidth}px`;
    }
    if (Math.abs(bleedLeft) > 0.5) {
      const currentMargin = parseFloat(getComputedStyle(experiencePage).marginLeft) || 0;
      experiencePage.style.marginLeft = `${currentMargin - bleedLeft}px`;
      requestUpdate();
    }

    stage.style.left = `${centerX - source.width / 2}px`;
    stage.style.top = `${centerY - source.height / 2}px`;
    if (Math.abs(source.width - stageWidth) > 0.5) {
      stageWidth = source.width;
      stage.style.width = `${stageWidth}px`;
    }
    if (Math.abs(source.height - stageHeight) > 0.5) {
      stageHeight = source.height;
      stage.style.height = `${stageHeight}px`;
    }
    stage.style.transform = `scale(${scale})`;
    // Workstation menempel pada dock-nya lalu ikut tergulir: tanpa zoom, tidak ada
    // lagi panggung yang dipaku di viewport sementara halaman lain menimpanya.
    stage.style.opacity = String(stageOpacity);
    stage.style.clipPath = stageClip;
    stage.style.visibility = "visible";
    stage.classList.toggle("in-about", aboutProgress >= 0.84 && scrollY < transferStart);
    stage.classList.toggle("in-technology", technologyProgress >= 0.96);
    document.body.classList.toggle("keyboard-about-arrived", aboutProgress >= 0.84);
    document.body.classList.toggle("keyboard-technology-arrived", technologyProgress >= 0.96);
    window.keyboardScrollProgress = aboutProgress;
    window.keyboardTravelProgress = aboutPositionProgress;
    window.keyboardTechnologyProgress = technologyProgress;
    window.keyboardAboutSectionProgress = aboutSectionProgress;

    if (fallbackBoard) {
      const rotationProgress = scrollY < transferStart ? aboutPositionProgress : 1 + technologyProgress;
      fallbackBoard.style.setProperty("--keyboard-extra-rotation", `${-rotationProgress * 10}deg`);
    }
  }

  function requestUpdate() {
    if (framePending) return;
    framePending = true;
    window.requestAnimationFrame(updateMotion);
  }

  window.addEventListener("scroll", requestUpdate, { passive: true });
  window.addEventListener("resize", () => {
    motionEnabled = !motionPreference.matches;
    requestUpdate();
  });
  motionPreference.addEventListener?.("change", (event) => {
    motionEnabled = !event.matches;
    requestUpdate();
  });
  requestUpdate();
})();
