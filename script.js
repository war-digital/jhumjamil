(() => {
  'use strict';

  const cover1 = document.getElementById('cover-1');
  const cover2 = document.getElementById('cover-2');
  const coverVideo = document.getElementById('cover-video');
  const bgMusic = document.getElementById('bg-music');
  const musicToggleBtn = document.getElementById('music-toggle-btn');
  const utamaFixedBg = document.getElementById('utama-fixed-bg');
  const utamaFrontFrame = document.getElementById('utama-front-frame');
  const slidesContainer = document.getElementById('slides-container');
  const toastBanner = document.getElementById('toast-banner');

  let musicManuallyPaused = false;
  let musicStarted = false;

  function syncMusicButtonState() {
    if (!musicToggleBtn || !bgMusic) return;
    const isPlaying = !bgMusic.paused && !bgMusic.ended;
    musicToggleBtn.classList.toggle('is-playing', isPlaying);
    musicToggleBtn.classList.toggle('is-muted', !isPlaying);
    musicToggleBtn.setAttribute('aria-pressed', String(isPlaying));
  }

  function startBackgroundMusic() {
    if (!bgMusic || musicManuallyPaused) return;
    if (musicToggleBtn) {
      musicToggleBtn.classList.add('is-visible');
    }
    const p = bgMusic.play();
    if (p && typeof p.then === 'function') {
      p.then(() => {
        musicStarted = true;
        syncMusicButtonState();
      }).catch(() => {
        syncMusicButtonState();
      });
    } else {
      musicStarted = true;
      syncMusicButtonState();
    }
  }

  if (musicToggleBtn && bgMusic) {
    musicToggleBtn.addEventListener('click', () => {
      if (bgMusic.paused) {
        musicManuallyPaused = false;
        bgMusic.play().then(() => {
          musicStarted = true;
          syncMusicButtonState();
        }).catch(() => {});
      } else {
        musicManuallyPaused = true;
        bgMusic.pause();
        syncMusicButtonState();
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        if (!bgMusic.paused) {
          bgMusic.pause();
          syncMusicButtonState();
        }
      } else if (musicStarted && !musicManuallyPaused) {
        bgMusic.play().then(syncMusicButtonState).catch(() => {});
      }
    });
  }

  const swipeTrack = document.getElementById('swipe-track');
  const swipeThumb = document.getElementById('swipe-thumb');
  const swipeFill = document.getElementById('swipe-fill');
  const swipeLabel = document.getElementById('swipe-label');
  const btnOpenInvitation = document.getElementById('btn-open-invitation');
  const guestNameDisplay = document.getElementById('guest-name-display');
  const wishNameInput = document.getElementById('wish-name');

  let toastTimer = null;
  function showToast(message) {
    if (!toastBanner) return;
    toastBanner.textContent = message;
    toastBanner.classList.add('is-shown');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastBanner.classList.remove('is-shown');
    }, 2400);
  }

  /* --------------------------------------------------------------------------
     1. Ensure Cover Video Autoplays on iOS Safari & Android Chrome
     -------------------------------------------------------------------------- */
  function ensureVideoPlayback() {
    if (!coverVideo) return;
    coverVideo.muted = true;
    const playPromise = coverVideo.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        const resumeOnTouch = () => {
          coverVideo.play().catch(() => {});
          window.removeEventListener('touchstart', resumeOnTouch);
          window.removeEventListener('pointerdown', resumeOnTouch);
        };
        window.addEventListener('touchstart', resumeOnTouch, { passive: true, once: true });
        window.addEventListener('pointerdown', resumeOnTouch, { passive: true, once: true });
      });
    }
  }
  ensureVideoPlayback();

  /* --------------------------------------------------------------------------
     2. Guest Name from URL Parameter (?to= / ?tamu= / ?guest= / ?kepada=)
     -------------------------------------------------------------------------- */
  function initGuestName() {
    const params = new URLSearchParams(window.location.search);
    const rawGuest =
      params.get('to') ||
      params.get('tamu') ||
      params.get('guest') ||
      params.get('kepada');

    if (rawGuest && rawGuest.trim().length > 0) {
      const cleanName = rawGuest.replace(/\+/g, ' ').trim();
      guestNameDisplay.textContent = cleanName;
      if (wishNameInput) {
        wishNameInput.value = cleanName;
      }
    }
  }
  initGuestName();

  /* --------------------------------------------------------------------------
     3. Cover Utama: Tombol Geser ke Kanan untuk Membuka
     -------------------------------------------------------------------------- */
  let cover1Unlocked = false;

  function openCoverTwo() {
    if (cover1Unlocked) return;
    cover1Unlocked = true;
    startBackgroundMusic();

    cover1.classList.add('is-leaving');
    cover1.setAttribute('aria-hidden', 'true');

    cover2.classList.add('is-active');
    cover2.setAttribute('aria-hidden', 'false');

    setTimeout(() => {
      cover1.classList.remove('is-active');
      if (coverVideo && typeof coverVideo.pause === 'function') {
        coverVideo.pause();
      }
    }, 760);
  }

  function initSwipeToUnlock() {
    if (!swipeTrack || !swipeThumb || !swipeFill) return;

    let isDragging = false;
    let startX = 0;
    let currentOffset = 0;
    let maxOffset = 0;

    function computeMaxOffset() {
      const trackWidth = swipeTrack.clientWidth;
      const thumbWidth = swipeThumb.offsetWidth;
      return Math.max(trackWidth - thumbWidth - 8, 1);
    }

    function applyOffset(offset, animate) {
      const transition = animate ? 'transform 0.32s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      const fillTransition = animate ? 'width 0.32s cubic-bezier(0.22, 1, 0.36, 1)' : 'none';

      swipeThumb.style.transition = transition;
      swipeThumb.style.transform = `translate3d(${offset}px, 0, 0)`;

      swipeFill.style.transition = fillTransition;
      swipeFill.style.width = `${Math.min(swipeTrack.clientWidth, offset + swipeThumb.offsetWidth + 8)}px`;

      const ratio = maxOffset > 0 ? offset / maxOffset : 0;
      swipeTrack.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
      if (swipeLabel) {
        swipeLabel.style.opacity = String(Math.max(0.12, 1 - ratio * 1.35));
      }
    }

    function onPointerDown(event) {
      if (cover1Unlocked) return;
      isDragging = true;
      maxOffset = computeMaxOffset();
      startX = event.clientX - currentOffset;
      swipeTrack.style.cursor = 'grabbing';
      if (swipeTrack.setPointerCapture) {
        try {
          swipeTrack.setPointerCapture(event.pointerId);
        } catch (_) {}
      }
      applyOffset(currentOffset, false);
    }

    function onPointerMove(event) {
      if (!isDragging || cover1Unlocked) return;
      const delta = event.clientX - startX;
      currentOffset = Math.max(0, Math.min(maxOffset, delta));
      applyOffset(currentOffset, false);
    }

    function finishDrag() {
      if (!isDragging || cover1Unlocked) return;
      isDragging = false;
      swipeTrack.style.cursor = 'grab';

      if (currentOffset >= maxOffset * 0.72) {
        currentOffset = maxOffset;
        applyOffset(maxOffset, true);
        setTimeout(openCoverTwo, 180);
      } else {
        currentOffset = 0;
        applyOffset(0, true);
      }
    }

    swipeTrack.addEventListener('pointerdown', onPointerDown);
    swipeTrack.addEventListener('pointermove', onPointerMove);
    swipeTrack.addEventListener('pointerup', finishDrag);
    swipeTrack.addEventListener('pointercancel', finishDrag);

    // Accessibility & fallback: double click/tap or Enter/Space
    swipeTrack.addEventListener('dblclick', () => {
      maxOffset = computeMaxOffset();
      applyOffset(maxOffset, true);
      setTimeout(openCoverTwo, 180);
    });

    swipeTrack.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowRight') {
        event.preventDefault();
        maxOffset = computeMaxOffset();
        applyOffset(maxOffset, true);
        setTimeout(openCoverTwo, 180);
      }
    });
  }
  initSwipeToUnlock();

  /* --------------------------------------------------------------------------
     4. Cover Kedua -> Open Invitation (Slide 1 - Slide 7)
     -------------------------------------------------------------------------- */
  function openMainInvitation() {
    startBackgroundMusic();
    if (utamaFixedBg) {
      utamaFixedBg.classList.add('is-visible');
    }
    if (utamaFrontFrame) {
      utamaFrontFrame.classList.add('is-visible');
    }
    slidesContainer.classList.add('is-unlocked');
    slidesContainer.setAttribute('aria-hidden', 'false');

    cover2.classList.add('is-leaving');
    cover2.setAttribute('aria-hidden', 'true');

    window.scrollTo({ top: 0, behavior: 'instant' });
    // Force initial layout at scale(0.76) so Slide 1 zooms in smoothly from small to large
    void slidesContainer.offsetHeight;
    requestAnimationFrame(() => {
      initScrollObservers();
    });

    setTimeout(() => {
      cover2.classList.remove('is-active');
    }, 760);
  }

  if (btnOpenInvitation) {
    btnOpenInvitation.addEventListener('click', openMainInvitation);
  }

  /* --------------------------------------------------------------------------
     5. Countdown Timer -> Minggu, 03 Januari 2027 Pukul 10.00 WITA (UTC+8)
     -------------------------------------------------------------------------- */
  const targetTimestamp = new Date('2027-01-03T10:00:00+08:00').getTime();
  const cdDays = document.getElementById('cd-days');
  const cdHours = document.getElementById('cd-hours');
  const cdMinutes = document.getElementById('cd-minutes');
  const cdSeconds = document.getElementById('cd-seconds');

  function padTwo(val) {
    return String(val).padStart(2, '0');
  }

  function updateCountdown() {
    if (!cdDays || !cdHours || !cdMinutes || !cdSeconds) return;
    const now = Date.now();
    const diff = Math.max(0, targetTimestamp - now);

    const days = Math.floor(diff / (1000 * 60 * 60 * 24));
    const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const minutes = Math.floor((diff / (1000 * 60)) % 60);
    const seconds = Math.floor((diff / 1000) % 60);

    cdDays.textContent = padTwo(days);
    cdHours.textContent = padTwo(hours);
    cdMinutes.textContent = padTwo(minutes);
    cdSeconds.textContent = padTwo(seconds);
  }
  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* --------------------------------------------------------------------------
     6. Copy to Clipboard (Rekening & Alamat)
     -------------------------------------------------------------------------- */
  function copyText(text, successMessage) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMessage),
        () => fallbackCopy(text, successMessage)
      );
    } else {
      fallbackCopy(text, successMessage);
    }
  }

  function fallbackCopy(text, successMessage) {
    const temp = document.createElement('textarea');
    temp.value = text;
    temp.setAttribute('readonly', '');
    temp.style.position = 'fixed';
    temp.style.opacity = '0';
    document.body.appendChild(temp);
    temp.select();
    try {
      document.execCommand('copy');
      showToast(successMessage);
    } catch (_) {
      showToast('Gagal menyalin otomatis. Silakan salin manual.');
    }
    document.body.removeChild(temp);
  }

  document.querySelectorAll('.btn-copy-rek').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rek = btn.getAttribute('data-copy');
      const owner = btn.getAttribute('data-owner');
      if (rek) {
        copyText(rek, `No. Rekening BRI (${owner}) disalin!`);
      }
    });
  });

  const btnCopyAddress = document.getElementById('btn-copy-address');
  if (btnCopyAddress) {
    btnCopyAddress.addEventListener('click', () => {
      const address = btnCopyAddress.getAttribute('data-copy');
      if (address) {
        copyText(address, 'Alamat acara berhasil disalin!');
      }
    });
  }

  /* --------------------------------------------------------------------------
     7. Simpan ke Kalender (.ics download)
     -------------------------------------------------------------------------- */
  const btnSaveCalendar = document.getElementById('btn-save-calendar');
  if (btnSaveCalendar) {
    btnSaveCalendar.addEventListener('click', () => {
      const icsContent = [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        'PRODID:-//Undangan Digital//Jumriana & Muhammad Jamil//ID',
        'BEGIN:VEVENT',
        'UID:jumriana-jamil-akad-20270103@undangan',
        'DTSTAMP:20261214T120000Z',
        'DTSTART:20270103T020000Z',
        'DTEND:20270103T060000Z',
        'SUMMARY:Akad Nikah Jumriana & Muhammad Jamil',
        'LOCATION:Rumah kediaman mempelai wanita, Jl. Lorong Gn Galang Dusun Kolondom',
        'DESCRIPTION:Akad Nikah Jumriana, S.Pd.,Gr & Muhammad Jamil, S.Pi — Minggu, 03 Januari 2027 Pukul 10.00 WITA - Selesai.',
        'END:VEVENT',
        'BEGIN:VEVENT',
        'UID:jumriana-jamil-perjamuan-20270103@undangan',
        'DTSTAMP:20261214T120000Z',
        'DTSTART:20270103T113000Z',
        'DTEND:20270103T143000Z',
        'SUMMARY:Perjamuan Pernikahan Jumriana & Muhammad Jamil',
        'LOCATION:Rumah kediaman mempelai wanita, Jl. Lorong Gn Galang Dusun Kolondom',
        'DESCRIPTION:Perjamuan Pernikahan Jumriana, S.Pd.,Gr & Muhammad Jamil, S.Pi — Minggu, 03 Januari 2027 Pukul 19.30 WITA - Selesai.',
        'END:VEVENT',
        'END:VCALENDAR'
      ].join('\r\n');

      const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Akad-Nikah-Jumriana-Jamil.ics';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Undangan kalender diunduh!');
    });
  }

  /* --------------------------------------------------------------------------
     8. Pesan dan Kesan (Local Storage Guestbook)
     -------------------------------------------------------------------------- */
  const STORAGE_KEY = 'jj_bugis_wedding_wishes_v1';
  const wishesForm = document.getElementById('wishes-form');
  const wishesList = document.getElementById('wishes-list');
  const wishesCount = document.getElementById('wishes-count');

  const defaultWishes = [
    {
      name: 'Keluarga Besar Bugis',
      attendance: 'Hadir',
      message: 'Barakallahu lakuma wa baraka alaikuma wa jamaa bainakuma fi khair. Semoga menjadi keluarga sakinah, mawaddah, warahmah.',
      time: 'Baru saja'
    },
    {
      name: 'Sahabat & Rekan Kerja',
      attendance: 'Hadir',
      message: 'Selamat menempuh hidup baru untuk Jumriana & Muhammad Jamil. Semoga lancar hingga hari H dan langgeng selalu.',
      time: 'Hari ini'
    }
  ];

  function loadWishes() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch (_) {}
    return defaultWishes.slice();
  }

  function saveWishes(items) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (_) {}
  }

  function renderWishes() {
    if (!wishesList || !wishesCount) return;
    const wishes = loadWishes();
    wishesList.innerHTML = '';
    wishesCount.textContent = `${wishes.length} Ucapan`;

    wishes.forEach((item) => {
      const card = document.createElement('article');
      card.className = 'wish-item';

      const head = document.createElement('div');
      head.className = 'wish-item-head';

      const author = document.createElement('span');
      author.className = 'wish-author';
      author.textContent = item.name;

      const tag = document.createElement('span');
      tag.className = 'wish-tag';
      tag.textContent = item.attendance;

      head.appendChild(author);
      head.appendChild(tag);

      const text = document.createElement('p');
      text.className = 'wish-text';
      text.textContent = item.message;

      const time = document.createElement('p');
      time.className = 'wish-time';
      time.textContent = item.time;

      card.appendChild(head);
      card.appendChild(text);
      card.appendChild(time);

      wishesList.appendChild(card);
    });
  }

  if (wishesForm) {
    wishesForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const nameVal = (document.getElementById('wish-name')?.value || '').trim();
      const attendanceVal = document.getElementById('wish-attendance')?.value || 'Hadir';
      const messageVal = (document.getElementById('wish-message')?.value || '').trim();

      if (!nameVal || !messageVal) {
        showToast('Mohon lengkapi nama serta pesan dan kesan.');
        return;
      }

      const now = new Date();
      const timeLabel = now.toLocaleDateString('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      });

      const current = loadWishes();
      current.unshift({
        name: nameVal,
        attendance: attendanceVal,
        message: messageVal,
        time: timeLabel
      });
      saveWishes(current);
      renderWishes();

      document.getElementById('wish-message').value = '';
      showToast('Terima kasih! Pesan & kesan Anda telah terkirim.');
    });
  }
  renderWishes();

  /* --------------------------------------------------------------------------
     9. Scroll Reveal + Active Floating Nav Pill + Back to Top
     -------------------------------------------------------------------------- */
  let observersInitialized = false;

  function initScrollObservers() {
    if (observersInitialized) return;
    observersInitialized = true;

    const revealEls = document.querySelectorAll('.reveal');
    const slideEls = document.querySelectorAll('.slide');

    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver(
        (entries) => {
          let batchIndex = 0;
          entries.forEach((entry) => {
            if (entry.isIntersecting && !entry.target.classList.contains('is-visible')) {
              const delayMs = Math.min(batchIndex * 110, 330);
              entry.target.style.transitionDelay = `${delayMs}ms`;
              entry.target.classList.add('is-visible');
              batchIndex += 1;
            }
          });
        },
        { threshold: 0.12, rootMargin: '0px 0px -4% 0px' }
      );
      revealEls.forEach((el) => revealObserver.observe(el));

      // Reset animasi ketika slide keluar sepenuhnya dari layar, agar muncul lagi saat di-scroll aktif
      const slideResetObserver = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) {
              entry.target.classList.remove('is-slide-active');
              entry.target.querySelectorAll('.reveal.is-visible').forEach((child) => {
                child.style.transitionDelay = '0ms';
                child.classList.remove('is-visible');
              });
            } else {
              entry.target.classList.add('is-slide-active');
            }
          });
        },
        { threshold: 0.01 }
      );
      slideEls.forEach((slide) => slideResetObserver.observe(slide));
    } else {
      revealEls.forEach((el) => el.classList.add('is-visible'));
    }
  }

  const btnBackTop = document.getElementById('btn-back-top');
  if (btnBackTop) {
    btnBackTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  /* --------------------------------------------------------------------------
     10. Gallery Wedding Lightbox (Tap to zoom, swipe/arrow next-prev)
     -------------------------------------------------------------------------- */
  const galleryTiles = Array.from(document.querySelectorAll('.gallery-tile'));
  const lightbox = document.getElementById('gallery-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxCounter = document.getElementById('lightbox-counter');
  const lightboxClose = document.getElementById('lightbox-close');
  const lightboxPrev = document.getElementById('lightbox-prev');
  const lightboxNext = document.getElementById('lightbox-next');

  if (galleryTiles.length > 0 && lightbox && lightboxImg) {
    let activeGalleryIdx = 0;

    function showLightboxImage(idx) {
      activeGalleryIdx = (idx + galleryTiles.length) % galleryTiles.length;
      const img = galleryTiles[activeGalleryIdx].querySelector('img');
      if (!img) return;
      lightboxImg.src = img.getAttribute('src') || '';
      lightboxImg.alt = img.getAttribute('alt') || 'Foto Wedding';
      if (lightboxCounter) {
        lightboxCounter.textContent = `${activeGalleryIdx + 1} / ${galleryTiles.length}`;
      }
    }

    function openLightbox(idx) {
      showLightboxImage(idx);
      lightbox.classList.add('is-open');
      lightbox.setAttribute('aria-hidden', 'false');
    }

    function closeLightbox() {
      lightbox.classList.remove('is-open');
      lightbox.setAttribute('aria-hidden', 'true');
    }

    galleryTiles.forEach((tile, idx) => {
      tile.addEventListener('click', () => openLightbox(idx));
    });

    if (lightboxClose) {
      lightboxClose.addEventListener('click', closeLightbox);
    }
    if (lightboxPrev) {
      lightboxPrev.addEventListener('click', (e) => {
        e.stopPropagation();
        showLightboxImage(activeGalleryIdx - 1);
      });
    }
    if (lightboxNext) {
      lightboxNext.addEventListener('click', (e) => {
        e.stopPropagation();
        showLightboxImage(activeGalleryIdx + 1);
      });
    }

    lightbox.addEventListener('click', (e) => {
      if (e.target === lightbox) {
        closeLightbox();
      }
    });

    document.addEventListener('keydown', (e) => {
      if (!lightbox.classList.contains('is-open')) return;
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowLeft') showLightboxImage(activeGalleryIdx - 1);
      if (e.key === 'ArrowRight') showLightboxImage(activeGalleryIdx + 1);
    });
  }
})();
