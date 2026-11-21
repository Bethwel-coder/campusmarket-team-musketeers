/*
 * Where the product data comes from.
 *
 * AJAX/JSON stage:  'products.json'         (a static file)
 * PHP stage:        'api/products.php'      (the server returns the same JSON)
 *
 * Only this one line changes between the two stages, which is exactly why
 * the JSON was designed to match what the PHP endpoint now outputs.
 */
var PRODUCTS_ENDPOINT = 'api/products.php';

// How long to wait for the server before giving up (milliseconds).
var AJAX_TIMEOUT_MS = 8000;

/*
 * Built-in product list.
 * This is now used ONLY as a fallback: if the AJAX request to the server fails
 * (no server running, network error, timeout, bad JSON), the page still works
 * using this data. When served through PHP (XAMPP / localhost),
 * loadProductsViaAjax() overwrites this list with the data it fetches.
 */
var products = [
  { id: 'denim-jacket', name: 'Classic Denim Jacket', category: 'Fashion', price: 1559, stock: 12, tag: 'New', newArrival: true, image: 'images/denim-jacket.jpg', alt: 'Classic mid-wash blue denim jacket laid flat on a light background', description: 'A timeless mid-wash denim jacket cut for everyday campus wear. The sturdy cotton denim softens with each wash, and the button-through front layers easily over hoodies or tees for cool evenings. Features two chest pockets, two side pockets, and adjustable button cuffs.' },
  { id: 'wireless-headphones', name: 'Wireless Headphones', category: 'Electronics', price: 1299, stock: 5, tag: '-20%', sale: true, image: 'images/wireless-headphones.jpg', alt: 'Black over-ear wireless Bluetooth headphones with padded cushions', description: 'Over-ear Bluetooth headphones with soft padded cushions and passive noise isolation to help you focus during study sessions. Enjoy up to 20 hours of playback on a single charge, a built-in microphone for calls, and quick USB-C charging.' },
  { id: 'leather-watch', name: 'Leather Watch', category: 'Accessories', price: 1819, stock: 3, image: 'images/leather-watch.jpg', alt: 'Analog wristwatch with a brown leather strap and a round white dial', description: 'A minimalist analog watch with a genuine leather strap and a clean round white dial. Reliable quartz movement keeps accurate time, while the slim case pairs well with both casual and formal outfits. Water resistant for everyday splashes.' },
  { id: 'table-lamp', name: 'Modern Table Lamp', category: 'Home & Living', price: 2729, stock: 0, tag: 'Hot', image: 'images/table-lamp.jpg', alt: 'Adjustable modern LED desk lamp glowing warm white on a study desk', description: 'An adjustable LED desk lamp with warm and cool light modes to match late-night study or early-morning reading. The flexible arm directs light exactly where you need it, and the energy-saving LED stays cool to the touch.' },
  { id: 'canvas-sneakers', name: 'Canvas Sneakers', category: 'Fashion', price: 1949, stock: 9, image: 'images/canvas-sneakers.jpg', alt: 'Pair of white low-top canvas sneakers with rubber soles', description: 'Lightweight low-top canvas sneakers with a cushioned insole and durable rubber sole. The classic clean silhouette goes with everything, and the breathable canvas keeps your feet comfortable through a full day of classes.' },
  { id: 'smart-speaker', name: 'Smart Speaker', category: 'Electronics', price: 1689, stock: 6, tag: '-15%', sale: true, image: 'images/smart-speakers.jpg', alt: 'Small cylindrical voice controlled smart speaker resting on a table', description: 'A compact voice-controlled smart speaker that delivers surprisingly rich, room-filling sound for your dorm room. Stream music wirelessly, set reminders, and get quick answers hands-free. Small enough to fit on any shelf or desk.' },
  { id: 'books', name: 'Books', category: 'Stationaries', price: 850, stock: 20, tag: 'Sale', sale: true, newArrival: true, image: 'images/library.png', alt: 'Stack of assorted study books arranged on a library shelf', description: 'An assorted set of study books and notebooks to keep your coursework organised across every subject. Quality paper stands up to highlighters and ink, and the durable covers survive being tossed in and out of a backpack all semester.' },
  { id: 'pens', name: 'Pens', category: 'Stationaries', price: 150, stock: 40, tag: 'Sale', sale: true, newArrival: true, image: 'images/pens.png', alt: 'Set of ballpoint pens grouped together on a desk', description: 'A set of smooth-writing ballpoint pens that glide across the page, perfect for fast lecture notes and quick to-do lists. The comfortable grip reduces hand fatigue during long writing sessions, and the reliable ink dries quickly to avoid smudging.' }
];

function formatMoney(n) {
  var rounded = Math.round(Number(n));
  return 'KSh ' + rounded.toLocaleString('en-KE');
}

function findProduct(id) {
  for (var i = 0; i < products.length; i++) {
    if (products[i].id === id) {
      return products[i];
    }
  }
  return null;
}

var activeCategory = 'all';
var visibleProducts = products.slice();
var currentSlide = 0;

var searchTimer = null;

function showSpinner(on) {
  var spinner = document.getElementById('searchSpinner');
  if (spinner) {
    spinner.style.display = on ? '' : 'none';
  }
}

function handleSearchInput() {
  showSpinner(true);
  var noResults = document.getElementById('noResults');
  if (noResults) {
    noResults.style.display = 'none';
  }
  if (searchTimer) {
    clearTimeout(searchTimer);
  }
  searchTimer = setTimeout(function () {
    applyFilters();
    showSpinner(false);
  }, 400);
}

function applyFilters() {
  var box = document.getElementById('searchBox');
  var term = box ? box.value.trim().toLowerCase() : '';

  visibleProducts = products.filter(function (p) {
    var matchesText = p.name.toLowerCase().indexOf(term) !== -1;
    var matchesCategory = activeCategory === 'all' || (activeCategory === 'Sale' ? p.sale === true : activeCategory === 'New Arrivals' ? p.newArrival === true : p.category === activeCategory);
    return matchesText && matchesCategory;
  });

  updateCardVisibility();
  renderGallery();

  var noResults = document.getElementById('noResults');
  if (noResults) {
    noResults.style.display = visibleProducts.length === 0 ? '' : 'none';
  }
}

function isVisible(id) {
  for (var i = 0; i < visibleProducts.length; i++) {
    if (visibleProducts[i].id === id) {
      return true;
    }
  }
  return false;
}

function updateCardVisibility() {
  var cards = document.querySelectorAll('.product-card');
  for (var i = 0; i < cards.length; i++) {
    var id = cards[i].getAttribute('data-id');
    if (!id) {
      continue;
    }
    if (isVisible(id)) {
      cards[i].style.display = '';
    } else {
      cards[i].style.display = 'none';
    }
  }
}

function filterByCategory(category, btn) {
  activeCategory = category;
  // Remember this choice in a cookie so the catalog can reopen on it later.
  setPreferenceCookie('cm_last_category', category || '');
  var buttons = document.querySelectorAll('.cat-btn');
  for (var i = 0; i < buttons.length; i++) {
    if (buttons[i] === btn) {
      buttons[i].classList.add('active');
    } else {
      buttons[i].classList.remove('active');
    }
  }
  applyFilters();
}
function renderGallery() {
  var track = document.getElementById('galleryTrack');
  if (!track) {
    return;
  }
  track.replaceChildren();

  var counter = document.getElementById('slideCounter');
  if (visibleProducts.length === 0) {
    if (counter) {
      counter.textContent = '0 / 0';
    }
    return;
  }

  for (var i = 0; i < visibleProducts.length; i++) {
    var p = visibleProducts[i];
    var figure = document.createElement('figure');
    figure.className = 'slide';

    var img = document.createElement('img');
    img.src = p.image;
    img.alt = p.alt;
    img.loading = 'lazy';
    figure.appendChild(img);

    var caption = document.createElement('figcaption');
    caption.textContent = p.name + ' - ' + formatMoney(p.price);
    figure.appendChild(caption);

    track.appendChild(figure);
  }

  currentSlide = 0;
  showSlide(0);
}

function showSlide(index) {
  var slides = document.querySelectorAll('#galleryTrack .slide');
  if (slides.length === 0) {
    return;
  }

  if (index >= slides.length) {
    currentSlide = 0;
  } else if (index < 0) {
    currentSlide = slides.length - 1;
  } else {
    currentSlide = index;
  }

  for (var i = 0; i < slides.length; i++) {
    if (i === currentSlide) {
      slides[i].classList.add('active');
    } else {
      slides[i].classList.remove('active');
    }
  }

  var counter = document.getElementById('slideCounter');
  if (counter) {
    counter.textContent = (currentSlide + 1) + ' / ' + slides.length;
  }
}

function buildStockLabels() {
  var cards = document.querySelectorAll('.product-card');
  if (cards.length === 0) {
    return;
  }
  for (var i = 0; i < cards.length; i++) {
    var id = cards[i].getAttribute('data-id');
    var product = findProduct(id);
    var info = cards[i].querySelector('.product-info');
    if (!product || !info) {
      continue;
    }
    var stock = typeof product.stock === 'number' ? product.stock : 0;
    var label = document.createElement('p');
    label.className = 'stock-info';
    var bottom = info.querySelector('.product-bottom');
    var addBtn = cards[i].querySelector('.add-btn');
    if (stock > 0) {
      label.textContent = stock + ' units available';
      label.classList.add('in-stock');
    } else {
      label.textContent = 'Sold Out';
      label.classList.add('sold-out');
      cards[i].classList.add('is-sold-out');
      if (addBtn) {
        addBtn.disabled = true;
        addBtn.textContent = 'Sold Out';
      }
    }
    info.insertBefore(label, bottom);
  }
}

function buildQtyInputs() {
  var cards = document.querySelectorAll('.product-card');
  if (cards.length === 0) {
    return;
  }

  for (var i = 0; i < cards.length; i++) {
    var id = cards[i].getAttribute('data-id');
    var product = findProduct(id);
    var info = cards[i].querySelector('.product-info');
    if (!product || !info) {
      continue;
    }

    var wrap = document.createElement('div');
    wrap.className = 'qty-calc';

    var label = document.createElement('label');
    label.textContent = 'Qty ';

    var input = document.createElement('input');
    input.type = 'text';
    input.className = 'qty-input';
    input.value = '1';
    input.setAttribute('inputmode', 'numeric');
    input.setAttribute('data-price', product.price);
    input.setAttribute('data-id', product.id);
    input.addEventListener('input', updateTotals);
    label.appendChild(input);

    var lineTotal = document.createElement('span');
    lineTotal.className = 'line-total';
    lineTotal.textContent = formatMoney(product.price);

    var error = document.createElement('span');
    error.className = 'qty-error';

    wrap.appendChild(label);
    wrap.appendChild(lineTotal);
    wrap.appendChild(error);
    info.appendChild(wrap);
  }
}
function updateTotals() {
  var inputs = document.querySelectorAll('.qty-input');
  if (inputs.length === 0) {
    return;
  }

  var runningTotal = 0;
  var excluded = 0;

  for (var i = 0; i < inputs.length; i++) {
    var input = inputs[i];
    var wrap = input.parentNode.parentNode;
    var lineEl = wrap.querySelector('.line-total');
    var errorEl = wrap.querySelector('.qty-error');
    var price = parseFloat(input.getAttribute('data-price'));
    var raw = input.value.trim();

    var message = '';
    var include = false;
    var qty = 0;

    if (raw === '') {
      message = 'Enter a quantity to include this item in the total.';
    } else if (!/^\d+$/.test(raw)) {
      message = 'Quantity must be a whole number, so this item was left out.';
    } else if (Number(raw) === 0) {
      message = 'Quantity of zero means this item was left out.';
    } else {
      include = true;
      qty = Number(raw);
    }

    if (include) {
      var line = qty * price;
      runningTotal += line;
      if (lineEl) {
        lineEl.textContent = formatMoney(line);
      }
      input.classList.remove('invalid');
      if (errorEl) {
        errorEl.textContent = '';
        errorEl.classList.remove('show');
      }
    } else {
      excluded++;
      if (lineEl) {
        lineEl.textContent = formatMoney(0);
      }
      input.classList.add('invalid');
      if (errorEl) {
        errorEl.textContent = message;
        errorEl.classList.add('show');
      }
    }
  }

  var totalEl = document.getElementById('runningTotal');
  if (totalEl) {
    totalEl.textContent = formatMoney(runningTotal);
  }

  var note = document.getElementById('totalNote');
  if (note) {
    if (excluded > 0) {
      note.textContent = excluded + ' item(s) were left out of the total until the quantity is fixed.';
      note.classList.add('show');
    } else {
      note.textContent = '';
      note.classList.remove('show');
    }
  }

  var hint = document.getElementById('shippingHint');
  if (hint) {
    if (runningTotal >= 6500) {
      hint.textContent = 'You qualify for free shipping!';
    } else {
      hint.textContent = 'Add ' + formatMoney(6500 - runningTotal) + ' more for free shipping.';
    }
  }
}
function initReveals() {
  var targets = document.querySelectorAll('.product-card, .category-card, .section-head, .footer-col, .hero-content, .hero-card');
  if (!targets.length || !('IntersectionObserver' in window)) {
    return;
  }
  for (var i = 0; i < targets.length; i++) {
    targets[i].classList.add('reveal');
  }
  var observer = new IntersectionObserver(function (entries) {
    for (var j = 0; j < entries.length; j++) {
      if (entries[j].isIntersecting) {
        entries[j].target.classList.add('is-visible');
        observer.unobserve(entries[j].target);
      }
    }
  }, { threshold: 0.12 });
  for (var k = 0; k < targets.length; k++) {
    observer.observe(targets[k]);
  }
}

function initSearch() {
  var box = document.getElementById('searchBox');
  var panel = document.getElementById('searchPanel');
  var toggles = document.querySelectorAll('.search-toggle');
  for (var i = 0; i < toggles.length; i++) {
    toggles[i].addEventListener('click', function (e) {
      if (panel) {
        e.preventDefault();
        panel.classList.toggle('open');
        if (panel.classList.contains('open')) {
          var input = document.getElementById('homeSearch');
          if (input) {
            input.focus();
          }
        }
      } else if (box) {
        e.preventDefault();
        box.scrollIntoView({ behavior: 'smooth', block: 'center' });
        box.focus();
      }
    });
  }

  var homeInput = document.getElementById('homeSearch');
  var homeBtn = document.getElementById('homeSearchBtn');
  function goToCatalogSearch() {
    var term = homeInput ? homeInput.value.trim() : '';
    var url = 'catalog.html';
    if (term) {
      url += '?q=' + encodeURIComponent(term);
    } else {
      url += '#search';
    }
    window.location.href = url;
  }
  if (homeBtn) {
    homeBtn.addEventListener('click', goToCatalogSearch);
  }
  if (homeInput) {
    homeInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        goToCatalogSearch();
      }
    });
  }

  if (box) {
    var params = new URLSearchParams(window.location.search);
    var q = params.get('q');
    if (q) {
      box.value = q;
      applyFilters();
    }
    if (window.location.hash === '#search' || q) {
      box.scrollIntoView({ behavior: 'smooth', block: 'center' });
      box.focus();
    }
  }
}

function initCatalog() {
  var searchBox = document.getElementById('searchBox');
  if (!searchBox) {
    return;
  }

  searchBox.addEventListener('keyup', handleSearchInput);

  var clearBtn = document.getElementById('clearSearchBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      searchBox.value = '';
      applyFilters();
      searchBox.focus();
    });
  }

  var buttons = document.querySelectorAll('.cat-btn');
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      filterByCategory(this.getAttribute('data-category'), this);
    });
  }

  // Reopen the catalog on the category saved in the cm_last_category cookie.
  var lastCategory = getCookie('cm_last_category');
  if (lastCategory) {
    var match = null;
    for (var j = 0; j < buttons.length; j++) {
      if (buttons[j].getAttribute('data-category') === lastCategory) {
        match = buttons[j];
        break;
      }
    }
    if (match) {
      filterByCategory(lastCategory, match);
    }
  }

  var recalc = document.getElementById('recalcBtn');
  if (recalc) {
    recalc.addEventListener('click', updateTotals);
  }

  var prev = document.getElementById('prevBtn');
  if (prev) {
    prev.addEventListener('click', function () {
      showSlide(currentSlide - 1);
    });
  }

  var next = document.getElementById('nextBtn');
  if (next) {
    next.addEventListener('click', function () {
      showSlide(currentSlide + 1);
    });
  }

  buildStockLabels();
  buildQtyInputs();
  applyFilters();
  updateTotals();
}

function initRegistration() {
  var form = document.getElementById('registerForm');
  if (!form) {
    return;
  }

  var nameField = document.getElementById('fullName');
  var emailField = document.getElementById('email');
  var pwField = document.getElementById('password');
  var confirmField = document.getElementById('confirmPassword');
  var message = document.getElementById('formMessage');
  var toggle = document.getElementById('showPassword');
  var hint = document.getElementById('nameHint');

  if (toggle) {
    toggle.addEventListener('change', function () {
      var type = toggle.checked ? 'text' : 'password';
      pwField.type = type;
      confirmField.type = type;
    });
  }

  if (hint) {
    nameField.addEventListener('input', function () {
      var value = nameField.value.trim();
      if (value.length > 0) {
        hint.textContent = 'Looks good, ' + value + '!';
        hint.style.display = '';
      } else {
        hint.style.display = 'none';
      }
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var errors = [];

    if (nameField.value.trim() === '') {
      errors.push('Full name is required.');
    }

    var email = emailField.value.trim();
    if (email === '') {
      errors.push('Email address is required.');
    } else if (email.indexOf('@') === -1) {
      errors.push('Email must contain an @ symbol.');
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errors.push('Enter a valid email like name@example.com.');
    }

    if (pwField.value.length < 6) {
      errors.push('Password must be at least 6 characters long.');
    }

    if (pwField.value !== confirmField.value) {
      errors.push('The two passwords do not match.');
    }

    message.classList.remove('show-success');

    if (errors.length > 0) {
      message.className = 'form-message error';
      message.replaceChildren();
      var list = document.createElement('ul');
      for (var i = 0; i < errors.length; i++) {
        var li = document.createElement('li');
        li.textContent = errors[i];
        list.appendChild(li);
      }
      message.appendChild(list);
      void message.offsetWidth;
      message.classList.add('show');
    } else {
      // Client-side checks passed. Send the details to PHP (api/register.php),
      // which repeats the same validation on the server before saving.
      fetch('api/register.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: nameField.value.trim(),
          email: email,
          password: pwField.value,
          confirmPassword: confirmField.value
        })
      })
        .then(function (response) {
          return response.json().catch(function () {
            throw new Error('The server did not send valid JSON.');
          }).then(function (data) {
            return { ok: response.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || result.data.ok === false) {
            throw new Error(result.data.error || 'Registration failed.');
          }
          message.className = 'form-message success';
          message.textContent = result.data.message || ('Welcome to CampusMarket, ' + nameField.value.trim() + '!');
          form.reset();
          if (hint) {
            hint.style.display = 'none';
          }
          void message.offsetWidth;
          message.classList.add('show');
          message.classList.add('show-success');
        })
        .catch(function (error) {
          // Server rejected the details, or PHP is not running.
          message.className = 'form-message error';
          message.textContent = 'Could not create your account: ' + error.message;
          void message.offsetWidth;
          message.classList.add('show');
        });
    }
  });
}
function initLogin() {
  var form = document.getElementById('loginForm');
  if (!form) {
    return;
  }

  var emailField = document.getElementById('loginEmail');
  var pwField = document.getElementById('loginPassword');
  var rememberBox = document.getElementById('rememberMe');
  var errorBox = document.getElementById('loginError');
  var successBox = document.getElementById('loginSuccess');

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var email = emailField.value.trim();
    var password = pwField.value.trim();

    errorBox.textContent = '';
    errorBox.classList.remove('show');
    if (successBox) {
      successBox.textContent = '';
      successBox.classList.remove('show-success');
    }

    if (email === '' || password === '') {
      errorBox.textContent = 'Please fill in both fields.';
      void errorBox.offsetWidth;
      errorBox.classList.add('show');
      return;
    }

    if (email.indexOf('@') === -1) {
      errorBox.textContent = 'Email must contain an @ symbol.';
      void errorBox.offsetWidth;
      errorBox.classList.add('show');
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      errorBox.textContent = 'Enter a valid email like name@example.com.';
      void errorBox.offsetWidth;
      errorBox.classList.add('show');
      return;
    }

    // Client-side format checks passed. Let PHP verify the real account
    // (api/login.php compares the password hash and starts a session).
    fetch('api/login.php', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: email,
        password: password,
        remember: !!(rememberBox && rememberBox.checked)
      })
    })
      .then(function (response) {
        return response.json().catch(function () {
          throw new Error('The server did not send valid JSON.');
        }).then(function (data) {
          return { ok: response.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok || result.data.ok === false) {
          throw new Error(result.data.error || 'Incorrect email or password.');
        }
        if (successBox) {
          successBox.textContent = result.data.message || 'Login successful! Taking you home...';
          void successBox.offsetWidth;
          successBox.classList.add('show-success');
        }
        // Logged in: fold anything the visitor added as a guest into the
        // account cart in MySQL, then go home.
        currentUserInfo = result.data.user || { fullName: 'friend', id: 'pending' };
        mergeGuestCartIntoAccount().then(function () {
          window.location.href = 'index.html';
        });
      })
      .catch(function (error) {
        errorBox.textContent = error.message;
        void errorBox.offsetWidth;
        errorBox.classList.add('show');
      });
  });
}

/* =========================================================================
 * COOKIES AND SESSIONS (front-end side)
 * -------------------------------------------------------------------------
 * Two different things work together here:
 *
 *   SESSION  - kept by PHP on the server. The browser only holds an ID in
 *              the PHPSESSID cookie, and that cookie is HttpOnly, so page
 *              scripts cannot read it (this blocks cookie stealing via XSS).
 *   COOKIES  - small text values the browser stores and sends back. We use
 *              them for harmless preferences: the remembered email, the
 *              light/dark theme, the last category browsed, and whether the
 *              cookie notice has been answered.
 * ========================================================================= */

// Read one cookie value by name. Returns '' when it does not exist.
function getCookie(name) {
  var parts = document.cookie ? document.cookie.split(';') : [];
  for (var i = 0; i < parts.length; i++) {
    var piece = parts[i].trim();
    if (piece.indexOf(name + '=') === 0) {
      return decodeURIComponent(piece.substring(name.length + 1));
    }
  }
  return '';
}

// Write one cookie. `days` = 0 makes it a session cookie that dies with the tab.
function setCookie(name, value, days) {
  var expires = '';
  if (days > 0) {
    var when = new Date();
    when.setTime(when.getTime() + days * 24 * 60 * 60 * 1000);
    expires = '; expires=' + when.toUTCString();
  }
  document.cookie = name + '=' + encodeURIComponent(value) + expires + '; path=/; SameSite=Lax';
}

// Delete a cookie by expiring it in the past.
function deleteCookie(name) {
  document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
}

/*
 * Save a preference cookie twice: in the browser straight away (so the UI
 * reacts instantly) and through PHP (api/prefs.php) so the server also knows
 * about it. The PHP call is best-effort - if there is no PHP the local cookie
 * still works, so nothing breaks.
 */
function setPreferenceCookie(name, value) {
  setCookie(name, value, 365);
  if (!window.fetch) {
    return;
  }
  var payload = {};
  if (name === 'cm_theme') {
    payload.theme = value;
  } else if (name === 'cm_last_category') {
    payload.category = value;
  } else {
    return;
  }
  fetch('api/prefs.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  }).catch(function () {
    // No server nearby: the cookie above is enough.
  });
}

// Apply a theme by setting data-theme on <html>; CSS does the rest.
function applyTheme(theme) {
  if (theme === 'dark') {
    document.documentElement.setAttribute('data-theme', 'dark');
  } else {
    document.documentElement.removeAttribute('data-theme');
  }
}

/*
 * Theme toggle in the header. The choice lives in the cm_theme cookie for a
 * year, so the site opens in the same look next time.
 */
function initTheme() {
  var saved = getCookie('cm_theme');
  applyTheme(saved === 'dark' ? 'dark' : 'light');

  var nav = document.querySelector('.nav-links');
  if (!nav || document.getElementById('navTheme')) {
    return;
  }
  var li = document.createElement('li');
  li.id = 'navTheme';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nav-btn nav-theme-btn';
  btn.setAttribute('aria-label', 'Switch between light and dark theme');
  btn.textContent = saved === 'dark' ? 'Light mode' : 'Dark mode';
  btn.addEventListener('click', function () {
    var isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    var next = isDark ? 'light' : 'dark';
    applyTheme(next);
    setPreferenceCookie('cm_theme', next);
    btn.textContent = next === 'dark' ? 'Light mode' : 'Dark mode';
  });
  li.appendChild(btn);
  nav.appendChild(li);
}

/*
 * Small notice bar for cookies, shown once until the visitor answers.
 * The answer is stored in the cm_cookie_consent cookie so we never nag again.
 */
function initCookieNotice() {
  if (getCookie('cm_cookie_consent') !== '') {
    return;
  }
  var bar = document.createElement('div');
  bar.className = 'cookie-notice';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Cookie notice');

  var text = document.createElement('p');
  text.textContent = 'CampusMarket uses a session cookie to keep you logged in and small '
    + 'preference cookies (theme, remembered email). No tracking, no ads.';

  var actions = document.createElement('div');
  actions.className = 'cookie-actions';

  var accept = document.createElement('button');
  accept.type = 'button';
  accept.className = 'btn btn-small';
  accept.textContent = 'Accept';
  accept.addEventListener('click', function () {
    setCookie('cm_cookie_consent', 'accepted', 365);
    bar.remove();
  });

  var decline = document.createElement('button');
  decline.type = 'button';
  decline.className = 'btn btn-small btn-ghost';
  decline.textContent = 'Essential only';
  decline.addEventListener('click', function () {
    // Keep the session cookie (the site cannot log in without it) but wipe
    // the optional preference cookies.
    setCookie('cm_cookie_consent', 'essential', 365);
    deleteCookie('cm_theme');
    deleteCookie('cm_last_category');
    applyTheme('light');
    bar.remove();
  });

  actions.appendChild(accept);
  actions.appendChild(decline);
  bar.appendChild(text);
  bar.appendChild(actions);
  document.body.appendChild(bar);
}

/*
 * Logout button in the header - only drawn when someone is logged in.
 * It calls api/logout.php, which ends the session and clears the cookies.
 */
function addLogoutButton() {
  var nav = document.querySelector('.nav-links');
  if (!nav || document.getElementById('navLogout')) {
    return;
  }
  var li = document.createElement('li');
  li.id = 'navLogout';
  var btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'nav-btn nav-logout-btn';
  btn.textContent = 'Logout';
  btn.addEventListener('click', function () {
    btn.disabled = true;
    btn.textContent = 'Signing out...';
    fetch('api/logout.php', { method: 'POST' })
      .catch(function () {
        // Even if the request fails, drop local UI state below.
      })
      .then(function () {
        deleteCookie('cm_email'); // the remembered email goes with the login
        window.location.href = 'index.html';
      });
  });
  li.appendChild(btn);
  nav.appendChild(li);
}

/*
 * Ask PHP who is logged in (api/login.php, GET). This proves the SESSION
 * survived the page change: the browser sent PHPSESSID automatically and
 * PHP found the matching server-side session file.
 */
function initSessionUser() {
  if (!window.fetch) {
    return;
  }
  fetch('api/session.php')
    .then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      return response.json();
    })
    .then(function (data) {
      if (data && data.rememberedEmail) {
        // Pre-fill the login form from the cm_email cookie (set by PHP).
        var emailField = document.getElementById('loginEmail');
        if (emailField && !emailField.value) {
          emailField.value = data.rememberedEmail;
        }
      }
      if (!data || !data.loggedIn || !data.user) {
        return;
      }

      // Kept in a global so the cart + checkout code know a real account
      // exists in MySQL before it writes anything.
      currentUserInfo = data.user;

      // First login on a fresh browser? Pull the account cart down from MySQL.
      if (typeof loadServerCart === 'function') {
        loadServerCart();
      }

      var nav = document.querySelector('.nav-links');
      if (nav) {
        var existing = document.getElementById('navUser');
        if (existing) {
          existing.remove();
        }
        var li = document.createElement('li');
        li.id = 'navUser';
        var span = document.createElement('span');
        span.className = 'nav-user';
        span.textContent = 'Hi, ' + String(data.user.fullName || 'friend').split(' ')[0];
        li.appendChild(span);
        nav.appendChild(li);
      }
      addLogoutButton();
    })
    .catch(function () {
      // Not logged in / no PHP: show nothing extra.
    });
}

function initNewsletter() {
  var form = document.getElementById('newsletterForm');
  if (!form) {
    return;
  }
  var msg = document.getElementById('newsletterMsg');
  form.addEventListener('submit', function (event) {
    event.preventDefault();
    if (msg) {
      msg.textContent = 'Thanks for subscribing!';
      void msg.offsetWidth;
      msg.classList.add('show');
    }
    form.reset();
  });
}
function getCart() {
  var raw = localStorage.getItem('campusCart');
  if (!raw) {
    return { items: {}, count: 0 };
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    return { items: {}, count: 0 };
  }
}

function saveCart(cart) {
  localStorage.setItem('campusCart', JSON.stringify(cart));
}

function countItems(cart) {
  var count = 0;
  for (var key in cart.items) {
    if (cart.items.hasOwnProperty(key)) {
      count += cart.items[key].qty;
    }
  }
  return count;
}

function updateCartCount() {
  var el = document.querySelector('.cart-count');
  if (el) {
    var count = getCart().count || 0;
    el.textContent = count;
    el.style.display = count > 0 ? '' : 'none';
  }
}

function showToast(message) {
  var toast = document.querySelector('.cart-toast');
  if (!toast) {
    toast = document.createElement('div');
    toast.className = 'cart-toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('is-visible');
  if (toast.hideTimer) {
    clearTimeout(toast.hideTimer);
  }
  toast.hideTimer = setTimeout(function () {
    toast.classList.remove('is-visible');
  }, 2200);
}

function addToCart(productId, name, price, qty) {
  qty = parseInt(qty, 10) || 1;
  var cart = getCart();
  if (!cart.items) {
    cart.items = {};
  }
  if (cart.items[productId]) {
    cart.items[productId].qty += qty;
  } else {
    cart.items[productId] = { id: productId, name: name || 'Item', price: price || 0, qty: qty };
  }
  cart.count = countItems(cart);
  saveCart(cart);
  updateCartCount();
}

function initCart() {
  var buttons = document.querySelectorAll('.add-btn');
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      var card = this.closest('.product-card');
      var id = null;
      var price = null;
      var name = null;
      var addQty = 1;

      var qtyInput = card ? card.querySelector('.qty-input') : null;
      if (qtyInput) {
        id = qtyInput.getAttribute('data-id');
        price = parseFloat(qtyInput.getAttribute('data-price'));
        var typed = parseInt(qtyInput.value, 10);
        if (!isNaN(typed) && typed > 0) {
          addQty = typed;
        }
      }

      /* If this card has no quantity box, take the id straight from data-id. */
      if (!id && card) {
        id = card.getAttribute('data-id');
      }

      var nameEl = card ? card.querySelector('.product-info h3') : null;
      if (nameEl) {
        name = nameEl.textContent.trim();
      }

      if (!price && id) {
        var found = findProduct(id);
        if (found) {
          price = found.price;
        }
      }

      if (!price) {
        var priceSpan = card ? card.querySelector('.price') : null;
        if (priceSpan) {
          var match = (priceSpan.textContent || '').match(/KSh\s*([0-9.,]+)/);
          if (match) {
            price = parseFloat(match[1].replace(/,/g, ''));
          }
        }
      }

      if (!id) {
        id = 'item-' + Math.random().toString(36).slice(2, 8);
      }

      // 1) Update the local cart immediately so the UI feels instant.
      addToCart(id, name || 'Item', price || 0, addQty);
      showToast((name || 'Item') + ' added to cart');

      // 2) Also send the change to the PHP server, which is the shared cart.
      cartRequest('add', { id: id, qty: addQty })
        .then(function (data) {
          serverCartAvailable = true;
          mirrorServerCart(data);
          renderCartPage();
        })
        .catch(function (error) {
          // No server: the localStorage cart already handled it.
          console.info('Cart kept locally only: ' + error.message);
        });
    });
  }

  updateCartCount();
}
function buildCartRow(item, line) {
  var tr = document.createElement('tr');

  var nameTd = document.createElement('td');
  nameTd.textContent = item.name || '';

  var priceTd = document.createElement('td');
  priceTd.textContent = formatMoney(item.price);

  var qtyTd = document.createElement('td');
  var dec = document.createElement('button');
  dec.className = 'dec';
  dec.setAttribute('data-id', item.id);
  dec.textContent = '-';
  var qtySpan = document.createElement('span');
  qtySpan.className = 'qty';
  qtySpan.textContent = item.qty;
  var inc = document.createElement('button');
  inc.className = 'inc';
  inc.setAttribute('data-id', item.id);
  inc.textContent = '+';
  qtyTd.appendChild(dec);
  qtyTd.appendChild(qtySpan);
  qtyTd.appendChild(inc);

  var lineTd = document.createElement('td');
  lineTd.textContent = formatMoney(line);

  var actionTd = document.createElement('td');
  var remove = document.createElement('button');
  remove.className = 'remove';
  remove.setAttribute('data-id', item.id);
  remove.textContent = 'Remove';
  actionTd.appendChild(remove);

  tr.appendChild(nameTd);
  tr.appendChild(priceTd);
  tr.appendChild(qtyTd);
  tr.appendChild(lineTd);
  tr.appendChild(actionTd);
  return tr;
}

function renderCartPage() {
  var body = document.getElementById('cartBody');
  var table = document.getElementById('cartTable');
  var emptyMsg = document.getElementById('emptyCartMsg');
  var totalEl = document.getElementById('cartTotal');
  var actions = document.getElementById('cartActions');
  if (!body || !table || !emptyMsg) {
    return;
  }

  body.replaceChildren();
  var cart = getCart();
  var total = 0;
  var hasItems = false;

  for (var key in cart.items) {
    if (!cart.items.hasOwnProperty(key)) {
      continue;
    }
    var item = cart.items[key];
    hasItems = true;
    var line = (item.price || 0) * (item.qty || 0);
    total += line;
    body.appendChild(buildCartRow(item, line));
  }

  if (hasItems) {
    table.style.display = '';
    emptyMsg.style.display = 'none';
    if (actions) {
      actions.style.display = '';
    }
    if (totalEl) {
      totalEl.textContent = formatMoney(total);
    }
    bindCartTableEvents();
  } else {
    table.style.display = 'none';
    emptyMsg.style.display = '';
    if (actions) {
      actions.style.display = 'none';
    }
    if (totalEl) {
      totalEl.textContent = formatMoney(0);
    }
  }
}

function bindCartTableEvents() {
  var incs = document.querySelectorAll('#cartBody .inc');
  var decs = document.querySelectorAll('#cartBody .dec');
  var removes = document.querySelectorAll('#cartBody .remove');

  for (var i = 0; i < incs.length; i++) {
    incs[i].addEventListener('click', function () {
      updateCartItemQty(this.getAttribute('data-id'), 1);
    });
  }
  for (var j = 0; j < decs.length; j++) {
    decs[j].addEventListener('click', function () {
      updateCartItemQty(this.getAttribute('data-id'), -1);
    });
  }
  for (var k = 0; k < removes.length; k++) {
    removes[k].addEventListener('click', function () {
      removeCartItem(this.getAttribute('data-id'));
    });
  }

  var clearBtn = document.getElementById('clearCartBtn');
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      localStorage.removeItem('campusCart');
      updateCartCount();
      renderCartPage();
      // Also clear the server-side cart, if PHP is running.
      cartRequest('clear', {})
        .then(function (data) {
          mirrorServerCart(data);
          renderCartPage();
        })
        .catch(function () { /* local cart already cleared */ });
    });
  }
}

function updateCartItemQty(id, delta) {
  var cart = getCart();
  if (!cart.items || !cart.items[id]) {
    return;
  }
  cart.items[id].qty = (cart.items[id].qty || 0) + delta;
  var newQty = cart.items[id].qty;
  if (newQty <= 0) {
    delete cart.items[id];
  }
  cart.count = countItems(cart);
  saveCart(cart);
  updateCartCount();
  renderCartPage();

  // Mirror the change on the server (qty 0 is treated as "remove").
  if (newQty <= 0) {
    cartRequest('remove', { id: id })
      .then(function (data) { mirrorServerCart(data); renderCartPage(); })
      .catch(function () { /* local only */ });
  } else {
    cartRequest('update', { id: id, qty: newQty })
      .then(function (data) { mirrorServerCart(data); renderCartPage(); })
      .catch(function () { /* local only */ });
  }
}

function removeCartItem(id) {
  var cart = getCart();
  if (!cart.items || !cart.items[id]) {
    return;
  }
  delete cart.items[id];
  cart.count = countItems(cart);
  saveCart(cart);
  updateCartCount();
  renderCartPage();

  cartRequest('remove', { id: id })
    .then(function (data) { mirrorServerCart(data); renderCartPage(); })
    .catch(function () { /* local only */ });
}

function buildProductModal() {
  if (document.getElementById('productModal')) {
    return;
  }
  var overlay = document.createElement('div');
  overlay.id = 'productModal';
  overlay.className = 'product-modal';

  var dialog = document.createElement('div');
  dialog.className = 'product-modal-dialog';
  dialog.setAttribute('role', 'dialog');
  dialog.setAttribute('aria-modal', 'true');

  var close = document.createElement('button');
  close.type = 'button';
  close.className = 'product-modal-close';
  close.setAttribute('aria-label', 'Close');
  close.textContent = '\u00D7';

  var img = document.createElement('img');
  img.className = 'product-modal-img';
  img.loading = 'lazy';

  var cat = document.createElement('span');
  cat.className = 'product-modal-cat';

  var title = document.createElement('h3');
  title.className = 'product-modal-title';

  var price = document.createElement('p');
  price.className = 'product-modal-price';

  var stock = document.createElement('p');
  stock.className = 'product-modal-stock';

  var desc = document.createElement('p');
  desc.className = 'product-modal-desc';

  var relatedWrap = document.createElement('div');
  relatedWrap.className = 'product-modal-related';
  var relatedTitle = document.createElement('h4');
  relatedTitle.className = 'product-modal-related-title';
  relatedTitle.textContent = 'Related Products';
  var relatedGrid = document.createElement('div');
  relatedGrid.className = 'product-modal-related-grid';
  relatedWrap.appendChild(relatedTitle);
  relatedWrap.appendChild(relatedGrid);

  dialog.appendChild(close);
  dialog.appendChild(img);
  dialog.appendChild(cat);
  dialog.appendChild(title);
  dialog.appendChild(price);
  dialog.appendChild(stock);
  dialog.appendChild(desc);
  dialog.appendChild(relatedWrap);
  overlay.appendChild(dialog);
  document.body.appendChild(overlay);

  close.addEventListener('click', closeProductModal);
  overlay.addEventListener('click', function (e) {
    if (e.target === overlay) {
      closeProductModal();
    }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeProductModal();
    }
  });
}

function openProductModal(id) {
  var product = findProduct(id);
  if (!product) {
    return;
  }
  buildProductModal();
  var overlay = document.getElementById('productModal');
  overlay.querySelector('.product-modal-img').src = product.image;
  overlay.querySelector('.product-modal-img').alt = product.alt;
  overlay.querySelector('.product-modal-cat').textContent = product.category;
  overlay.querySelector('.product-modal-title').textContent = product.name;
  overlay.querySelector('.product-modal-price').textContent = formatMoney(product.price);
  var stockEl = overlay.querySelector('.product-modal-stock');
  var stock = typeof product.stock === 'number' ? product.stock : 0;
  if (stock > 0) {
    stockEl.textContent = stock + ' units available';
    stockEl.className = 'product-modal-stock in-stock';
  } else {
    stockEl.textContent = 'Sold Out';
    stockEl.className = 'product-modal-stock sold-out';
  }
  overlay.querySelector('.product-modal-desc').textContent = product.description || '';
  renderRelatedProducts(product);
  var dialog = overlay.querySelector('.product-modal-dialog');
  if (dialog) {
    dialog.scrollTop = 0;
  }
  overlay.classList.add('open');
  document.body.classList.add('modal-open');
}

function renderRelatedProducts(product) {
  var overlay = document.getElementById('productModal');
  var wrap = overlay.querySelector('.product-modal-related');
  var grid = overlay.querySelector('.product-modal-related-grid');
  if (!wrap || !grid) {
    return;
  }
  grid.replaceChildren();

  var related = [];
  var i;
  for (i = 0; i < products.length; i++) {
    if (products[i].id !== product.id && products[i].category === product.category) {
      related.push(products[i]);
    }
  }
  for (i = 0; i < products.length && related.length < 3; i++) {
    if (products[i].id !== product.id && related.indexOf(products[i]) === -1) {
      related.push(products[i]);
    }
  }
  related = related.slice(0, 3);

  if (related.length === 0) {
    wrap.style.display = 'none';
    return;
  }
  wrap.style.display = '';

  for (i = 0; i < related.length; i++) {
    (function (rp) {
      var card = document.createElement('button');
      card.type = 'button';
      card.className = 'related-card';

      var rimg = document.createElement('img');
      rimg.src = rp.image;
      rimg.alt = rp.alt;
      rimg.loading = 'lazy';

      var rname = document.createElement('span');
      rname.className = 'related-name';
      rname.textContent = rp.name;

      var rprice = document.createElement('span');
      rprice.className = 'related-price';
      rprice.textContent = formatMoney(rp.price);

      card.appendChild(rimg);
      card.appendChild(rname);
      card.appendChild(rprice);
      card.addEventListener('click', function () {
        openProductModal(rp.id);
      });
      grid.appendChild(card);
    })(related[i]);
  }
}

function closeProductModal() {
  var overlay = document.getElementById('productModal');
  if (overlay) {
    overlay.classList.remove('open');
    document.body.classList.remove('modal-open');
  }
}

function initProductDetails() {
  var cards = document.querySelectorAll('.product-card');
  if (cards.length === 0) {
    return;
  }
  for (var i = 0; i < cards.length; i++) {
    cards[i].style.cursor = 'pointer';
    cards[i].addEventListener('click', function (e) {
      if (e.target.closest('.add-btn') || e.target.closest('.qty-calc') || e.target.closest('input') || e.target.closest('button')) {
        return;
      }
      var id = this.getAttribute('data-id');
      if (id) {
        openProductModal(id);
      }
    });
  }
}

/*
 * ===== SERVER CART (PHP session) =====
 * The cart is stored on the server in a PHP session, so it survives page
 * reloads and works across devices. The localStorage cart above is kept as
 * an instant, offline fallback so the page is still usable without PHP.
 *
 * All calls POST JSON to api/cart.php and get JSON back.
 */
var CART_ENDPOINT = 'api/cart.php';

// Who is logged in (set by initSessionUser). It gates every MySQL write
// from the cart, so a guest never sends a pointless request.
var currentUserInfo = null;
var serverCartAvailable = false;

function cartRequest(action, payload) {
  // Guests have no rows in MySQL: the browser cart is the cart. Returning a
  // rejected promise here means the existing .catch() fallbacks keep working.
  if (!currentUserInfo && action !== 'merge') {
    return Promise.reject(new Error('Guest cart: saved in this browser only.'));
  }
  return fetch(CART_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(Object.assign({ action: action }, payload || {}))
  }).then(function (response) {
    return response.json().catch(function () {
      throw new Error('The server did not send valid JSON.');
    }).then(function (data) {
      if (!response.ok || !data || data.ok === false) {
        throw new Error((data && data.error) ? data.error : 'Cart request failed (HTTP ' + response.status + ')');
      }
      return data;
    });
  });
}

/* Mirror the server cart into localStorage so the count and cart page match. */
function mirrorServerCart(data) {
  var cart = { items: {}, count: 0 };
  var list = (data && data.items) ? data.items : [];
  for (var i = 0; i < list.length; i++) {
    var it = list[i];
    cart.items[it.id] = { id: it.id, name: it.name, price: it.price, qty: it.qty };
  }
  cart.count = countItems(cart);
  saveCart(cart);
  updateCartCount();
  return cart;
}

/* Pull the current cart from the server on page load. */
function loadServerCart() {
  if (!window.fetch) {
    return;
  }
  fetch(CART_ENDPOINT)
    .then(function (response) {
      if (!response.ok) {
        throw new Error('HTTP ' + response.status);
      }
      return response.json();
    })
    .then(function (data) {
      serverCartAvailable = true;
      mirrorServerCart(data);
      if (typeof renderCartPage === 'function') {
        renderCartPage();
      }
    })
    .catch(function (error) {
      // No PHP running: stay on the localStorage cart.
      serverCartAvailable = false;
      console.info('Server cart not available, using local cart instead.', error);
    });
}

function buildProductsSection() {
  var grid = document.querySelector('.product-grid');
  if (!grid || grid.children.length > 0) {
    return; // keep the existing hand-written cards if they are already there
  }

  for (var i = 0; i < products.length; i++) {
    var p = products[i];
    var card = document.createElement('article');
    card.className = 'product-card';
    card.setAttribute('data-id', p.id);

    var imgWrap = document.createElement('div');
    imgWrap.className = 'product-img';
    if (p.tag) {
      var tag = document.createElement('span');
      tag.className = (p.sale || p.tag === 'Sale') ? 'tag sale' : 'tag';
      tag.textContent = p.tag;
      imgWrap.appendChild(tag);
    }
    var img = document.createElement('img');
    img.src = p.image;
    img.alt = p.alt || p.name;
    img.className = 'product-card-image';
    img.loading = 'lazy';
    imgWrap.appendChild(img);

    var info = document.createElement('div');
    info.className = 'product-info';

    var cat = document.createElement('span');
    cat.className = 'product-cat';
    cat.textContent = p.category;

    var h3 = document.createElement('h3');
    h3.textContent = p.name;

    var desc = document.createElement('p');
    desc.className = 'product-desc';
    desc.textContent = p.description || '';

    var bottom = document.createElement('div');
    bottom.className = 'product-bottom';
    var price = document.createElement('span');
    price.className = 'price';
    price.textContent = formatMoney(p.price);
    var btn = document.createElement('button');
    btn.className = 'add-btn';
    btn.type = 'button';
    btn.textContent = 'Add to Cart';
    bottom.appendChild(price);
    bottom.appendChild(btn);

    info.appendChild(cat);
    info.appendChild(h3);
    info.appendChild(desc);
    info.appendChild(bottom);

    card.appendChild(imgWrap);
    card.appendChild(info);
    grid.appendChild(card);
  }
}

/*
 * startApp() wires up every feature on the page.
 * It is called AFTER the product data has been loaded over AJAX, so that
 * the catalog, modal and related-products all use the fetched JSON data.
 */
function startApp() {
  buildProductsSection(); // render cards from the AJAX-loaded data if the grid is empty
  initCatalog();
  initReveals();
  initSearch();
  initRegistration();
  initLogin();
  initNewsletter();
  initCart();
  initProductDetails();
  renderCartPage();
  loadServerCart(); // ask PHP for the saved session cart
  initSessionUser(); // show who is logged in, from the PHP session
  initTheme();       // apply the saved light/dark theme (cm_theme cookie)
  initCookieNotice(); // show the one-time cookie notice
  initCheckout();    // delivery form -> order rows in MySQL
  loadOrderHistory(); // past orders, read from the orders table
}

/*
 * AJAX + JSON
 * -----------
 * loadProductsViaAjax() sends an asynchronous HTTP request (AJAX) for the
 * external products.json file using the Fetch API, parses the JSON response
 * into JavaScript objects, and stores them in the global `products` list.
 * The page is only started once this request finishes (or fails), so no
 * existing feature is removed - the data source simply moves from a
 * hard-coded array into a JSON file loaded at runtime.
 */
function showAjaxError(message) {
  // Show a small, dismissible banner so the user knows the live data could
  // not be loaded. textContent is used (never innerHTML) so the message
  // cannot inject HTML. If the banner already exists, just update its text.
  var banner = document.getElementById('ajaxErrorBanner');
  if (!banner) {
    banner = document.createElement('div');
    banner.id = 'ajaxErrorBanner';
    banner.className = 'ajax-error';
    banner.setAttribute('role', 'alert');

    var text = document.createElement('span');
    text.className = 'ajax-error-text';
    banner.appendChild(text);

    var close = document.createElement('button');
    close.type = 'button';
    close.className = 'ajax-error-close';
    close.setAttribute('aria-label', 'Dismiss');
    close.textContent = '\u00D7';
    close.addEventListener('click', function () {
      banner.style.display = 'none';
    });
    banner.appendChild(close);

    document.body.insertBefore(banner, document.body.firstChild);
  }
  banner.querySelector('.ajax-error-text').textContent = message;
  banner.style.display = '';
}

function loadProductsViaAjax(onReady) {
  // Browsers without fetch(): just start with the built-in fallback data.
  if (!window.fetch) {
    console.warn('This browser does not support fetch(); using built-in product data.');
    onReady();
    return;
  }

  // Guard against a request that never responds: abort it after 8 seconds
  // (AbortController is used when the browser supports it).
  var controller = ('AbortController' in window) ? new AbortController() : null;
  var didTimeOut = false;
  var timer = setTimeout(function () {
    didTimeOut = true;
    if (controller) {
      controller.abort();
    }
  }, 8000);

  fetch(PRODUCTS_ENDPOINT, controller ? { signal: controller.signal } : undefined)
    .then(function (response) {
      // 1) HTTP-level errors (404 missing endpoint, 500 server error, etc.).
      if (!response.ok) {
        throw new Error('Server responded with HTTP ' + response.status + ' (' + response.statusText + ')');
      }
      // 2) Guard against invalid JSON: response.json() rejects on bad JSON.
      return response.json().catch(function () {
        throw new Error('The server replied but did not send valid JSON.');
      });
    })
    .then(function (data) {
      // The server may answer with a bare array (like products.json) or with
      // { ok: true, products: [...] }. Accept both.
      if (data && !Array.isArray(data) && Array.isArray(data.products)) {
        data = data.products;
      }
      // 3) Guard against valid JSON that is the wrong shape / empty.
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('The server did not return a non-empty list of products.');
      }
      clearTimeout(timer);
      products = data;                   // use the data loaded over AJAX
      visibleProducts = products.slice(); // keep the filter list in sync
      console.log('Loaded ' + products.length + ' products from ' + PRODUCTS_ENDPOINT + ' via AJAX.');
      onReady();
    })
    .catch(function (error) {
      clearTimeout(timer);

      // Work out a clear, specific reason for logging and for the user.
      var reason;
      if (didTimeOut || error.name === 'AbortError') {
        reason = 'The request to the server timed out.';
      } else if (error instanceof TypeError) {
        // Network failure, blocked request, or opened via file:// with no server.
        reason = 'Could not reach the server (is PHP / XAMPP running?).';
      } else {
        reason = error.message || 'Unknown error while loading products.';
      }

      console.warn('AJAX load failed: ' + reason + ' Using built-in product data instead.', error);
      showAjaxError('Showing saved product data - live products could not be loaded (' + reason + ')');

      // The page still works: the built-in fallback list is already in
      // `products`, so start the app as normal.
      onReady();
    });
}

document.addEventListener('DOMContentLoaded', function () {
  // Load the product data over AJAX first, then start the app.
  loadProductsViaAjax(startApp);
});

/*
 * ===== CHECKOUT, ORDER HISTORY AND CART SYNC (MySQL) =====
 * Everything here talks to the PHP endpoints, which talk to MySQL:
 *
 *   POST api/checkout.php  -> one transaction: order + order_items + stock
 *   GET  api/orders.php    -> this user's past orders
 *   POST api/cart.php      -> action "merge" folds the guest cart into the
 *                             account cart right after login
 */
var CHECKOUT_ENDPOINT = 'api/checkout.php';
var ORDERS_ENDPOINT = 'api/orders.php';

/* Send a browser cart (list of {id, qty}) to the server and mirror the result. */
function mergeGuestCartIntoAccount() {
  var local = getCart();
  var lines = [];
  for (var key in local.items) {
    if (local.items.hasOwnProperty(key)) {
      lines.push({ id: key, qty: local.items[key].qty || 1 });
    }
  }
  if (lines.length === 0) {
    return Promise.resolve(null);
  }

  return cartRequest('merge', { items: lines })
    .then(function (data) {
      if (!data || data.guest) {
        return null;
      }
      mirrorServerCart(data);
      renderCartPage();
      return data;
    })
    .catch(function () {
      return null;
    });
}

/* Show / hide the delivery form and wire the two buttons. */
function initCheckout() {
  var btn = document.getElementById('checkoutBtn');
  var form = document.getElementById('checkoutForm');
  var cancel = document.getElementById('cancelCheckout');
  var msg = document.getElementById('checkoutMsg');
  if (!btn || !form) {
    return;
  }

  btn.addEventListener('click', function () {
    // Checkout needs an account, because the order must be tied to a user_id.
    if (!currentUserInfo) {
      window.location.href = 'login.html';
      return;
    }
    form.style.display = '';
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  if (cancel) {
    cancel.addEventListener('click', function () {
      form.style.display = 'none';
    });
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();

    var name = document.getElementById('checkoutName');
    var phone = document.getElementById('checkoutPhone');
    var address = document.getElementById('checkoutAddress');
    var payment = document.getElementById('checkoutPayment');

    if (msg) {
      msg.textContent = '';
      msg.classList.remove('show');
    }

    var problems = [];
    if (!name.value.trim()) {
      problems.push('a name');
    }
    if (!/^[0-9+()\-\s]{7,20}$/.test(phone.value.trim())) {
      problems.push('a valid phone number');
    }
    if (!address.value.trim()) {
      problems.push('a delivery address');
    }
    if (problems.length > 0) {
      if (msg) {
        msg.textContent = 'Please provide ' + problems.join(', ') + '.';
        void msg.offsetWidth;
        msg.classList.add('show');
      }
      return;
    }

    var submitBtn = form.querySelector('button[type="submit"]');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Placing order...';
    }

    fetch(CHECKOUT_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: name.value.trim(),
        phone: phone.value.trim(),
        address: address.value.trim(),
        payment: payment ? payment.value : 'mpesa'
      })
    })
      .then(function (response) {
        return response.json().catch(function () {
          throw new Error('The server did not send valid JSON.');
        }).then(function (data) {
          return { ok: response.ok, data: data };
        });
      })
      .then(function (result) {
        if (!result.ok || result.data.ok === false) {
          throw new Error(result.data.error || 'Checkout failed.');
        }

        // The order is in MySQL now, so the browser cart is emptied to match.
        saveCart({ items: {}, count: 0 });
        updateCartCount();
        renderCartPage();
        if (typeof loadServerCart === 'function') {
          loadServerCart();
        }
        form.reset();
        form.style.display = 'none';
        loadOrderHistory();

        if (msg) {
          msg.textContent = result.data.message + ' Total ' + formatMoney(result.data.order.total) + '.';
          msg.classList.remove('show');
          void msg.offsetWidth;
          msg.classList.add('show');
        }
      })
      .catch(function (error) {
        if (msg) {
          msg.textContent = error.message;
          msg.classList.remove('show');
          void msg.offsetWidth;
          msg.classList.add('show');
        }
      })
      .then(function () {
        if (submitBtn) {
          submitBtn.disabled = false;
          submitBtn.textContent = 'Place order';
        }
      });
  });
}

/* Read the user's past orders from MySQL and draw them as small cards. */
function loadOrderHistory() {
  var area = document.getElementById('ordersArea');
  var list = document.getElementById('ordersList');
  if (!area || !list || !currentUserInfo) {
    return;
  }

  fetch(ORDERS_ENDPOINT, { headers: { 'Accept': 'application/json' } })
    .then(function (response) {
      return response.json().catch(function () {
        throw new Error('The server did not send valid JSON.');
      });
    })
    .then(function (data) {
      if (!data || data.ok === false) {
        return;
      }
      var orders = data.orders || [];
      area.style.display = '';
      list.replaceChildren();

      if (orders.length === 0) {
        var none = document.createElement('p');
        none.className = 'hint-text';
        none.textContent = 'You have not placed an order yet.';
        list.appendChild(none);
        return;
      }

      for (var i = 0; i < orders.length; i++) {
        var o = orders[i];
        var card = document.createElement('article');
        card.className = 'order-card';

        var code = document.createElement('strong');
        code.textContent = o.order_code;

        var meta = document.createElement('span');
        meta.className = 'order-meta';
        meta.textContent = o.item_count + ' item(s) - ' + formatMoney(parseFloat(o.total)) + ' - ' + o.status;

        card.appendChild(code);
        card.appendChild(meta);
        list.appendChild(card);
      }
    })
    .catch(function () {
      // No PHP/MySQL: leave the section hidden.
    });
}
