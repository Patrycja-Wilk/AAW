// Inicjalizacja lokalnej warstwy danych (GTM / GA4)
window.dataLayer = window.dataLayer || [];

// Mapa kompatybilnych terminów i godzin dla każdego rodzaju warsztatów
const OFFER_SCHEDULES = {
  'wieczor-offline': [
    { value: 'czwartek-18', label: 'Czwartek, 18:00 – 20:30' },
    { value: 'piatek-18', label: 'Piątek, 18:00 – 20:30' }
  ],
  'randka': [
    { value: 'piatek-1830', label: 'Piątek, 18:30 – 21:00' },
    { value: 'sobota-16', label: 'Sobota, 16:00 – 18:30' }
  ],
  'wlasny-projekt': [
    { value: 'sobota-11', label: 'Sobota, 11:00 – 14:30' },
    { value: 'niedziela-11', label: 'Niedziela, 11:00 – 14:30' }
  ]
};

document.addEventListener('DOMContentLoaded', () => {
  // 1. Przełączanie podstron / widoków w górnym pasku nawigacji
  const pageViews = document.querySelectorAll('.page-view');
  const viewLinks = document.querySelectorAll('[data-view-link]');
  const navLinks = document.querySelectorAll('.nav-list a');

  function switchView(viewName, updateHash = true) {
    let targetFound = false;

    pageViews.forEach((view) => {
      if (view.getAttribute('data-view') === viewName) {
        view.classList.add('active');
        view.hidden = false;
        targetFound = true;
      } else {
        view.classList.remove('active');
        view.hidden = true;
      }
    });

    if (!targetFound) {
      viewName = 'start';
      const defaultView = document.getElementById('view-start');
      if (defaultView) {
        defaultView.classList.add('active');
        defaultView.hidden = false;
      }
    }

    navLinks.forEach((link) => {
      if (link.getAttribute('data-view-link') === viewName) {
        link.classList.add('active');
        link.setAttribute('aria-current', 'page');
      } else {
        link.classList.remove('active');
        link.removeAttribute('aria-current');
      }
    });

    if (updateHash) {
      history.pushState(null, '', `#${viewName}`);
    }

    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  viewLinks.forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      const targetView = link.getAttribute('data-view-link');
      switchView(targetView, true);
    });
  });

  window.addEventListener('popstate', () => {
    const hash = window.location.hash.replace('#', '');
    if (hash && hash !== 'lead-form') {
      switchView(hash, false);
    } else {
      switchView('start', false);
    }
  });

  const initialHash = window.location.hash.replace('#', '');
  if (initialHash && ['oferta', 'o-nas', 'faq', 'kontakt'].includes(initialHash)) {
    switchView(initialHash, false);
  }

  // 2. Obsługa zakładek w podstronie Oferta
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabPanels = document.querySelectorAll('.tab-panel');

  tabButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      tabButtons.forEach((b) => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      tabPanels.forEach((panel) => {
        panel.classList.remove('active');
        panel.hidden = true;
      });

      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      const targetPanelId = btn.getAttribute('aria-controls');
      const targetPanel = document.getElementById(targetPanelId);
      if (targetPanel) {
        targetPanel.classList.add('active');
        targetPanel.hidden = false;
      }
    });
  });

  // 3. Synchronizacja godzin z wybranym warsztatem
  const tematSelect = document.getElementById('temat');
  const terminSelect = document.getElementById('termin');

  function updateAvailableSchedules(offerKey, autoSelectFirst = false) {
    if (!terminSelect) return;

    terminSelect.innerHTML = '';

    const schedules = OFFER_SCHEDULES[offerKey];
    if (!schedules) {
      const defaultOpt = document.createElement('option');
      defaultOpt.value = '';
      defaultOpt.textContent = '-- Najpierw wybierz rodzaj warsztatów --';
      terminSelect.appendChild(defaultOpt);
      return;
    }

    const placeholderOpt = document.createElement('option');
    placeholderOpt.value = '';
    placeholderOpt.textContent = '-- Wybierz dzień i godzinę --';
    terminSelect.appendChild(placeholderOpt);

    schedules.forEach((slot) => {
      const opt = document.createElement('option');
      opt.value = slot.value;
      opt.textContent = slot.label;
      terminSelect.appendChild(opt);
    });

    if (autoSelectFirst && schedules.length > 0) {
      terminSelect.value = schedules[0].value;
    }
  }

  tematSelect.addEventListener('change', () => {
    updateAvailableSchedules(tematSelect.value, false);
  });

  // 4. Obsługa kliknięć w przyciski CTA (cta_click) + wstępny wybór oferty i godziny
  const formSection = document.getElementById('sekcja-formularz');
  const ctaButtons = document.querySelectorAll('[data-cta-location]');

  ctaButtons.forEach((button) => {
    button.addEventListener('click', (event) => {
      event.preventDefault();

      const location = button.getAttribute('data-cta-location');
      window.dataLayer.push({
        event: 'cta_click',
        cta_location: location
      });

      switchView('start', false);

      const selectedOffer = button.getAttribute('data-select-offer');
      if (selectedOffer && tematSelect && !tematSelect.disabled) {
        tematSelect.value = selectedOffer;
        updateAvailableSchedules(selectedOffer, true);
      }

      if (formSection) {
        formSection.scrollIntoView({ behavior: 'smooth' });
      }
    });
  });

  // 5. Obsługa formularza demonstracyjnego
  const form = document.getElementById('lead-form');
  const emailInput = document.getElementById('email');
  const submitBtn = document.getElementById('submit-btn');
  const feedbackBox = document.getElementById('form-feedback');

  let formStarted = false;
  let leadSubmitted = false;

  const fields = [emailInput, terminSelect, tematSelect];
  fields.forEach((field) => {
    field.addEventListener('input', handleFormStart);
    field.addEventListener('change', handleFormStart);
  });

  function handleFormStart() {
    if (!formStarted) {
      formStarted = true;
      window.dataLayer.push({
        event: 'form_start',
        form_id: 'lead-form'
      });
    }
  }

  function setFieldError(inputElement, errorElementId, message) {
    const errorEl = document.getElementById(errorElementId);
    if (message) {
      inputElement.setAttribute('aria-invalid', 'true');
      errorEl.textContent = message;
    } else {
      inputElement.removeAttribute('aria-invalid');
      errorEl.textContent = '';
    }
  }

  function validateForm() {
    let isValid = true;

    if (!tematSelect.value) {
      setFieldError(tematSelect, 'temat-error', 'Wybierz rodzaj warsztatów.');
      isValid = false;
    } else {
      setFieldError(tematSelect, 'temat-error', '');
    }

    const allowedSlots = (OFFER_SCHEDULES[tematSelect.value] || []).map((s) => s.value);
    if (!terminSelect.value || !allowedSlots.includes(terminSelect.value)) {
      setFieldError(terminSelect, 'termin-error', 'Wybierz dostępny termin dla wybranego warsztatu.');
      isValid = false;
    } else {
      setFieldError(terminSelect, 'termin-error', '');
    }

    const emailValue = emailInput.value.trim();
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailValue) {
      setFieldError(emailInput, 'email-error', 'Podaj adres e-mail.');
      isValid = false;
    } else if (!emailPattern.test(emailValue)) {
      setFieldError(emailInput, 'email-error', 'Wpisz poprawny format adresu e-mail (np. jan@domena.pl).');
      isValid = false;
    } else {
      setFieldError(emailInput, 'email-error', '');
    }

    return isValid;
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    if (leadSubmitted) {
      return;
    }

    const isFormValid = validateForm();
    if (!isFormValid) {
      feedbackBox.className = 'form-feedback';
      feedbackBox.textContent = '';
      return;
    }

    leadSubmitted = true;

    submitBtn.disabled = true;
    submitBtn.textContent = 'Zgłoszenie zapisane';
    fields.forEach((field) => {
      field.disabled = true;
    });

    feedbackBox.className = 'form-feedback success';
    feedbackBox.textContent = 'Demonstracja zakończona — dane nie zostały wysłane.';

    window.dataLayer.push({
      event: 'lead_success',
      form_id: 'lead-form'
    });
  });

  // Przycisk ponownego otwarcia ustawień prywatności Cookiebot
  const privacyBtn = document.getElementById('privacy-settings-btn');
  if (privacyBtn) {
    privacyBtn.addEventListener('click', () => {
      if (window.Cookiebot && typeof window.Cookiebot.renew === 'function') {
        window.Cookiebot.renew();
      }
    });
  }

  // Przeładowanie strony TYLKO po cofnięciu wcześniej udzielonej zgody (np. statistics / marketing / preferences)
  let previousConsent = null;

  window.addEventListener('CookiebotOnConsentReady', () => {
    if (!window.Cookiebot || !window.Cookiebot.consent) return;

    const currentConsent = {
      preferences: Boolean(window.Cookiebot.consent.preferences),
      statistics: Boolean(window.Cookiebot.consent.statistics),
      marketing: Boolean(window.Cookiebot.consent.marketing)
    };

    // Czyścimy flagę po udanym załadowaniu nowego stanu
    const wasReloaded = sessionStorage.getItem('cookiebot_revoked_reload') === '1';
    if (wasReloaded) {
      sessionStorage.removeItem('cookiebot_revoked_reload');
    }

    if (previousConsent && !wasReloaded) {
      const revokedStatistics = previousConsent.statistics && !currentConsent.statistics;
      const revokedMarketing = previousConsent.marketing && !currentConsent.marketing;
      const revokedPreferences = previousConsent.preferences && !currentConsent.preferences;

      if (revokedStatistics || revokedMarketing || revokedPreferences) {
        sessionStorage.setItem('cookiebot_revoked_reload', '1');
        previousConsent = currentConsent;
        window.location.reload();
        return;
      }
    }

    previousConsent = currentConsent;
  });
});