/* ==========================================================================
   ProTeam Dive Vietnam - main.js
   Minimal vanilla helpers only: navigation, smooth anchors, gallery filters,
   course pre-selection, image fallbacks, year and form validation.
   ========================================================================== */
(function () {
  'use strict';

  var header = document.querySelector('.site-header');
  var nav = document.querySelector('#site-nav');
  var navToggle = document.querySelector('.nav-toggle');
  var motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------------
     Mobile navigation
     ------------------------------------------------------------------------ */
  function setNav(open) {
    if (!header || !navToggle) return;

    header.classList.toggle('is-nav-open', open);
    navToggle.setAttribute('aria-expanded', String(open));

    var label = navToggle.querySelector('.nav-toggle__label');
    if (label) label.textContent = open ? 'Close' : 'Menu';
  }

  if (navToggle && nav && header) {
    navToggle.addEventListener('click', function () {
      setNav(navToggle.getAttribute('aria-expanded') !== 'true');
    });

    nav.addEventListener('click', function (event) {
      if (event.target.closest('a')) setNav(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && header.classList.contains('is-nav-open')) {
        setNav(false);
        navToggle.focus();
      }
    });

    document.addEventListener('click', function (event) {
      if (!header.classList.contains('is-nav-open')) return;
      if (header.contains(event.target)) return;
      setNav(false);
    });

    var desktopQuery = window.matchMedia('(min-width: 1001px)');
    if (desktopQuery.addEventListener) {
      desktopQuery.addEventListener('change', function (event) {
        if (event.matches) setNav(false);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Smooth in-page anchors, respecting reduced motion
     ------------------------------------------------------------------------ */
  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function (event) {
      var hash = link.getAttribute('href');
      if (!hash || hash === '#') return;

      var target;
      try {
        target = document.querySelector(hash);
      } catch (error) {
        return;
      }
      if (!target) return;

      event.preventDefault();

      var behavior = motionQuery.matches || link.classList.contains('skip-link') ? 'auto' : 'smooth';

      if (hash === '#hero') {
        window.scrollTo({ top: 0, behavior: behavior });
      } else {
        target.scrollIntoView({ behavior: behavior, block: 'start' });
      }

      if (window.history && window.history.pushState) {
        try {
          window.history.pushState(null, '', hash);
        } catch (error) {
          /* Some file:// preview environments disallow history updates. */
        }
      }

      if (!target.hasAttribute('tabindex')) {
        target.setAttribute('tabindex', '-1');
        target.addEventListener('blur', function () {
          target.removeAttribute('tabindex');
        }, { once: true });
      }
      target.focus({ preventScroll: true });
    });
  });

  /* ------------------------------------------------------------------------
     Gallery category filter
     ------------------------------------------------------------------------ */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('[data-filter]'));
  var plates = Array.prototype.slice.call(document.querySelectorAll('.plate[data-category]'));
  var galleryCount = document.querySelector('#gallery-count');

  function filterGallery(category) {
    var visible = 0;

    plates.forEach(function (plate) {
      var show = category === 'all' || plate.getAttribute('data-category') === category;
      plate.hidden = !show;
      if (show) visible += 1;
    });

    filterButtons.forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.getAttribute('data-filter') === category));
    });

    if (galleryCount) {
      galleryCount.textContent = 'Showing ' + visible + ' photograph' + (visible === 1 ? '' : 's');
    }
  }

  filterButtons.forEach(function (button) {
    button.addEventListener('click', function () {
      filterGallery(button.getAttribute('data-filter') || 'all');
    });
  });

  if (plates.length) {
    filterGallery('all');
  }

  /* ------------------------------------------------------------------------
     Course inquiry links - pre-select the contact form interest
     ------------------------------------------------------------------------ */
  var interestSelect = document.querySelector('#interest');

  document.querySelectorAll('[data-course]').forEach(function (link) {
    link.addEventListener('click', function () {
      if (!interestSelect) return;
      interestSelect.value = link.getAttribute('data-course') || '';
      interestSelect.dispatchEvent(new Event('change', { bubbles: true }));
    });
  });

  /* ------------------------------------------------------------------------
     Photo fallbacks
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.photo').forEach(function (photo) {
    var frame = photo.closest('.photo-frame');
    if (!frame) return;

    function showPlaceholder() {
      frame.classList.add('is-missing');
      photo.remove();
    }

    if (photo.complete && photo.naturalWidth === 0) {
      showPlaceholder();
    } else {
      photo.addEventListener('error', showPlaceholder, { once: true });
    }
  });

  /* ------------------------------------------------------------------------
     Dynamic copyright year
     ------------------------------------------------------------------------ */
  var year = document.getElementById('year');
  if (year) year.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------------
     Inquiry form - lightweight validation that does not block a real
     external form endpoint once the action attribute is replaced.
     ------------------------------------------------------------------------ */
  var form = document.getElementById('inquiry-form');
  var formStatus = document.getElementById('form-status');

  if (form) {
    var fields = Array.prototype.slice.call(
      form.querySelectorAll('input:not([type="hidden"]):not([name="_gotcha"]):not([name="_honey"]), select, textarea')
    );
    var messages = {
      'name': 'Please enter your name.',
      'contact-detail': 'Please enter an email, WhatsApp or phone number.',
      'interest': 'Please select a course or programme.',
      'message': 'Please add a short message.',
      'consent': 'Please agree to be contacted about your inquiry.'
    };

    function setStatus(message, state) {
      if (!formStatus) return;
      formStatus.textContent = message;
      if (state) {
        formStatus.setAttribute('data-state', state);
      } else {
        formStatus.removeAttribute('data-state');
      }
    }

    function errorFor(field) {
      var id = field.getAttribute('aria-describedby');
      return id ? document.getElementById(id) : null;
    }

    function validateField(field) {
      var valid = field.checkValidity();
      var error = errorFor(field);

      field.setAttribute('aria-invalid', String(!valid));

      if (error) {
        error.hidden = valid;
        error.textContent = valid ? '' : (messages[field.id] || field.validationMessage);
      }

      return valid;
    }

    var submitButton = form.querySelector('button[type="submit"]');
    var submitting = false;

    function clearFieldState() {
      fields.forEach(function (field) {
        field.removeAttribute('aria-invalid');
        var error = errorFor(field);
        if (error) {
          error.hidden = true;
          error.textContent = '';
        }
      });
    }

    form.addEventListener('submit', function (event) {
      var allValid = fields.map(validateField).every(Boolean);

      if (!allValid) {
        event.preventDefault();
        setStatus('Please complete the highlighted fields so we can reply.', 'error');

        var firstInvalid = form.querySelector('[aria-invalid="true"]');
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      var action = (form.getAttribute('action') || '').trim();
      var isPlaceholder = !action || action === '#' || action.startsWith('[');

      event.preventDefault();
      if (submitting) return;

      if (isPlaceholder) {
        setStatus('This form is not connected yet. Please email dive@proteamdive.com directly.', 'error');
        return;
      }

      var endpoint = action;
      var contactField = form.querySelector('#contact-detail');
      var payload = new FormData(form);

      if (contactField) {
        var contactValue = contactField.value.trim();

        if (contactValue.indexOf('@') !== -1) {
          payload.set('email', contactValue);
        }
      }

      submitting = true;
      if (submitButton) submitButton.disabled = true;
      setStatus('Sending your inquiry...', 'pending');

      var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
      var timeout = controller ? window.setTimeout(function () {
        controller.abort();
      }, 15000) : null;

      function finish() {
        if (timeout) window.clearTimeout(timeout);
        submitting = false;
        if (submitButton) submitButton.disabled = false;
      }

      fetch(endpoint, {
        method: 'POST',
        headers: { 'Accept': 'application/json' },
        body: payload,
        signal: controller ? controller.signal : undefined
      })
        .then(function (response) {
          return response.json().catch(function () {
            return {};
          }).then(function (data) {
            if (!response.ok) {
              var detail = '';

              if (data && data.errors && data.errors.length) {
                detail = data.errors.map(function (error) {
                  return error.message;
                }).filter(Boolean).join(' ');
              }

              throw new Error(detail || 'Submission failed.');
            }
            return data;
          });
        })
        .then(function (data) {
          var accepted = data && (data.ok === true || String(data.success) === 'true');

          if (!accepted) {
            throw new Error('Submission was not accepted.');
          }

          setStatus('Thank you. Your inquiry has been sent. We will reply with availability, prerequisites and the next sensible step.', 'success');
          form.reset();
          clearFieldState();
        })
        .catch(function () {
          setStatus('We could not send your inquiry. Please try again, or email dive@proteamdive.com directly.', 'error');
        })
        .then(finish);
    });

    fields.forEach(function (field) {
      field.addEventListener('blur', function () {
        if (field.value !== '' || field.getAttribute('aria-invalid') === 'true') {
          validateField(field);
        }
      });

      field.addEventListener('change', function () {
        if (field.getAttribute('aria-invalid') === 'true') validateField(field);
      });

      field.addEventListener('input', function () {
        if (field.getAttribute('aria-invalid') === 'true') validateField(field);
      });
    });
  }
})();
