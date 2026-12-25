var API_BASE = '';
var AJAX_TIMEOUT_MS = 8000;
var GUEST_CART_KEY = 'cm_guest_cart';
var ORDER_CODE_PATTERN = /^CM-[0-9]{4}-[0-9]{5}$/;
var MPESA_CODE_PATTERN = /^[A-Za-z0-9]{10}$/;

function apiUrl(name) {
  return API_BASE + name;
}

var PRODUCTS_ENDPOINT = apiUrl('products.php');

var originalFetch = window.fetch ? window.fetch.bind(window) : null;
var sessionInfo = null;
var sessionInfoRequest = null;
var csrfToken = '';
var cartIsGuest = false;
var productsLoadedFromServer = false;

function loadSessionInfo(force) {
  if (!originalFetch) {
    return Promise.resolve({});
  }
  if (!force) {
    if (sessionInfo) {
      return Promise.resolve(sessionInfo);
    }
    if (sessionInfoRequest) {
      return sessionInfoRequest;
    }
  }
  sessionInfoRequest = originalFetch(apiUrl('session.php'), { credentials: 'same-origin' })
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      sessionInfoRequest = null;
      if (data && data.ok) {
        sessionInfo = data;
        csrfToken = data.csrfToken || '';
      }
      return sessionInfo || {};
    })
    .catch(function () {
      sessionInfoRequest = null;
      return {};
    });
  return sessionInfoRequest;
}

function loadCsrfToken(force) {
  return loadSessionInfo(force).then(function (info) {
    return info.csrfToken || '';
  });
}

function fixApiPath(url) {
  if (typeof url === 'string' && url.indexOf('api/') === 0) {
    return apiUrl(url.slice(4));
  }
  return url;
}

function isSameOriginUrl(url) {
  return typeof url === 'string' && !/^([a-z][a-z0-9+.-]*:)?\/\//i.test(url);
}

function copyObject(source) {
  var copy = {};
  if (source) {
    for (var key in source) {
      if (Object.prototype.hasOwnProperty.call(source, key)) {
        copy[key] = source[key];
      }
    }
  }
  return copy;
}

function sendWithToken(url, options, canRetry) {
  return loadCsrfToken(false).then(function (token) {
    var nextOptions = copyObject(options);
    nextOptions.headers = copyObject(options.headers);
    if (token) {
      nextOptions.headers['X-CSRF-Token'] = token;
    }
    if (!nextOptions.credentials) {
      nextOptions.credentials = 'same-origin';
    }
    return originalFetch(url, nextOptions).then(function (response) {
      if (response.status !== 403 || !canRetry) {
        return response;
      }
      return response.clone().json().then(function (data) {
        if (data && data.csrf) {
          return loadCsrfToken(true).then(function () {
            return sendWithToken(url, options, false);
          });
        }
        return response;
      }).catch(function () {
        return response;
      });
    });
  });
}

if (originalFetch) {
  window.fetch = function (url, options) {
    var finalUrl = fixApiPath(url);
    var method = options && options.method ? String(options.method).toUpperCase() : 'GET';
    var changesData = method !== 'GET' && method !== 'HEAD' && method !== 'OPTIONS';
    if (!changesData || !isSameOriginUrl(finalUrl)) {
      return originalFetch(finalUrl, options);
    }
    return sendWithToken(finalUrl, options, true);
  };
}

function showPageNotice(message) {
  var box = document.getElementById('pageNotice');
  if (!box) {
    box = document.createElement('div');
    box.id = 'pageNotice';
    box.className = 'page-notice';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    document.body.appendChild(box);
  }
  box.textContent = message;
  box.classList.add('show');
  if (box.hideTimer) {
    clearTimeout(box.hideTimer);
  }
  box.hideTimer = setTimeout(function () {
    box.classList.remove('show');
    box.textContent = '';
  }, 3500);
}

function showCartMessage(message, isError) {
  var area = document.getElementById('cartArea');
  if (!area) {
    showPageNotice(message);
    return;
  }
  var box = document.getElementById('cartNotice');
  if (!box) {
    box = document.createElement('p');
    box.id = 'cartNotice';
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    area.insertBefore(box, area.firstChild);
  }
  box.className = isError ? 'cart-notice cart-notice-error' : 'cart-notice';
  box.textContent = message;
}

function clearCartMessage() {
  var box = document.getElementById('cartNotice');
  if (box) {
    box.textContent = '';
    box.className = 'cart-notice';
  }
}

function showGuestNote(show) {
  var area = document.getElementById('cartArea');
  if (!area) {
    return;
  }
  var note = document.getElementById('guestCartNote');
  if (!show) {
    if (note) {
      note.style.display = 'none';
    }
    return;
  }
  if (!note) {
    note = document.createElement('p');
    note.id = 'guestCartNote';
    note.className = 'guest-note';
    note.appendChild(document.createTextNode('You are shopping as a guest. '));
    var link = document.createElement('a');
    link.href = 'login.html';
    link.textContent = 'Log in';
    note.appendChild(link);
    note.appendChild(document.createTextNode(' to save this cart to your account and check out.'));
    area.insertBefore(note, area.firstChild);
  }
  note.style.display = '';
}

function readGuestCart() {
  try {
    var raw = localStorage.getItem(GUEST_CART_KEY);
    var list = raw ? JSON.parse(raw) : [];
    var clean = [];
    if (!Array.isArray(list)) {
      return clean;
    }
    for (var i = 0; i < list.length; i++) {
      var entry = list[i];
      if (!entry || typeof entry.id !== 'string') {
        continue;
      }
      var qty = parseInt(entry.qty, 10);
      if (qty > 0) {
        clean.push({ id: entry.id, qty: qty });
      }
    }
    return clean;
  } catch (error) {
    return [];
  }
}

function writeGuestCart(list) {
  try {
    localStorage.setItem(GUEST_CART_KEY, JSON.stringify(list));
  } catch (error) {
    showPageNotice('Your browser is blocking storage, so the guest cart cannot be saved.');
  }
}

function clearGuestCart() {
  try {
    localStorage.removeItem(GUEST_CART_KEY);
  } catch (error) {
    return;
  }
}

function lookupProduct(id) {
  if (typeof products === 'undefined' || !Array.isArray(products)) {
    return null;
  }
  for (var i = 0; i < products.length; i++) {
    if (products[i].id === id) {
      return products[i];
    }
  }
  return null;
}

function updateCartBadge(count) {
  var badges = document.querySelectorAll('.cart-count');
  for (var i = 0; i < badges.length; i++) {
    var n = Number(count) || 0;
    badges[i].textContent = String(n);
    badges[i].style.display = n > 0 ? '' : 'none';
  }
}

function renderCartPage(data) {
  var emptyMsg = document.getElementById('emptyCartMsg');
  var table = document.getElementById('cartTable');
  var tbody = document.getElementById('cartBody');
  var totalEl = document.getElementById('cartTotal');
  var actions = document.getElementById('cartActions');

  if (!table || !tbody) {
    return;
  }

  var items = (data && Array.isArray(data.items)) ? data.items : [];
  tbody.replaceChildren();

  if (items.length === 0) {
    table.style.display = 'none';
    if (actions) {
      actions.style.display = 'none';
    }
    if (emptyMsg) {
      emptyMsg.textContent = (data && data.message) ? data.message : 'Your cart is empty.';
      emptyMsg.style.display = '';
    }
    if (totalEl && typeof formatMoney === 'function') {
      totalEl.textContent = formatMoney(0);
    }
    return;
  }

  if (emptyMsg) {
    emptyMsg.style.display = 'none';
  }
  table.style.display = '';
  if (actions) {
    actions.style.display = '';
  }

  for (var i = 0; i < items.length; i++) {
    var item = items[i];
    var tr = document.createElement('tr');

    var tdName = document.createElement('td');
    tdName.textContent = item.name;
    tr.appendChild(tdName);

    var tdPrice = document.createElement('td');
    tdPrice.textContent = typeof formatMoney === 'function' ? formatMoney(item.price) : String(item.price);
    tr.appendChild(tdPrice);

    var tdQty = document.createElement('td');
    var qtyInput = document.createElement('input');
    qtyInput.type = 'number';
    qtyInput.min = '0';
    qtyInput.value = String(item.qty);
    qtyInput.setAttribute('aria-label', 'Quantity for ' + item.name);
    (function (prodId, inputEl) {
      inputEl.addEventListener('change', function () {
        var nextQty = parseInt(inputEl.value, 10);
        if (isNaN(nextQty) || nextQty < 0) {
          nextQty = 0;
        }
        sendCartAction({ action: 'update', id: prodId, qty: nextQty });
      });
    })(item.id, qtyInput);
    tdQty.appendChild(qtyInput);
    tr.appendChild(tdQty);

    var tdLine = document.createElement('td');
    tdLine.textContent = typeof formatMoney === 'function' ? formatMoney(item.line) : String(item.line);
    tr.appendChild(tdLine);

    var tdActions = document.createElement('td');
    var removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.textContent = 'Remove';
    (function (prodId) {
      removeBtn.addEventListener('click', function () {
        sendCartAction({ action: 'remove', id: prodId });
      });
    })(item.id);
    tdActions.appendChild(removeBtn);
    tr.appendChild(tdActions);

    tbody.appendChild(tr);
  }

  if (totalEl) {
    totalEl.textContent = typeof formatMoney === 'function' ? formatMoney(data.total || 0) : String(data.total || 0);
  }
}

function applyGuestAction(payload) {
  var list = readGuestCart();
  var id = String(payload.id || '');
  var qty = parseInt(payload.qty, 10);
  if (isNaN(qty)) {
    qty = 1;
  }

  var index = -1;
  for (var i = 0; i < list.length; i++) {
    if (list[i].id === id) {
      index = i;
    }
  }

  if (payload.action === 'clear') {
    list = [];
  } else if (payload.action === 'remove') {
    if (index !== -1) {
      list.splice(index, 1);
    }
  } else if (payload.action === 'add') {
    var product = lookupProduct(id);
    if (!product) {
      return 'That product could not be found.';
    }
    var stock = Number(product.stock) || 0;
    if (stock < 1) {
      return product.name + ' is out of stock.';
    }
    var current = index === -1 ? 0 : list[index].qty;
    var wanted = Math.min(current + Math.max(qty, 1), stock, 100);
    if (index === -1) {
      list.push({ id: id, qty: wanted });
    } else {
      list[index].qty = wanted;
    }
  } else if (payload.action === 'update') {
    if (index === -1) {
      return '';
    }
    if (qty < 1) {
      list.splice(index, 1);
    } else {
      var known = lookupProduct(id);
      var limit = known ? Number(known.stock) || 0 : qty;
      if (qty > limit) {
        return 'Only ' + limit + ' left in stock for ' + known.name + '.';
      }
      list[index].qty = qty;
    }
  }

  writeGuestCart(list);
  return '';
}

function buildGuestCartView() {
  var list = readGuestCart();
  var items = [];
  var count = 0;
  var total = 0;

  for (var i = 0; i < list.length; i++) {
    var product = lookupProduct(list[i].id);
    if (!product) {
      continue;
    }
    var price = Number(product.price) || 0;
    var line = price * list[i].qty;
    items.push({
      id: list[i].id,
      name: product.name,
      price: price,
      qty: list[i].qty,
      line: line,
      image: product.image
    });
    count += list[i].qty;
    total += line;
  }

  return {
    ok: true,
    guest: true,
    items: items,
    count: count,
    total: total,
    message: 'Your cart is empty.'
  };
}

function showGuestCart() {
  var view = buildGuestCartView();
  cartIsGuest = true;
  updateCartBadge(view.count);
  renderCartPage(view);
  showGuestNote(view.items.length > 0);
  return view;
}

function loadServerCart() {
  if (!window.fetch) {
    return Promise.resolve(null);
  }
  return fetch(apiUrl('cart.php'), { credentials: 'same-origin' })
    .then(function (response) {
      return response.json();
    })
    .then(function (data) {
      if (!data || !data.ok) {
        return data;
      }
      if (data.guest) {
        return showGuestCart();
      }
      cartIsGuest = false;
      showGuestNote(false);
      updateCartBadge(data.count || 0);
      renderCartPage(data);
      return data;
    })
    .catch(function () {
      return null;
    });
}

function sendCartAction(payload) {
  if (!window.fetch) {
    return Promise.resolve(null);
  }
  return fetch(apiUrl('cart.php'), {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  })
    .then(function (response) {
      return response.json().then(function (data) {
        return { ok: response.ok, data: data };
      });
    })
    .then(function (result) {
      var data = result.data;
      clearCartMessage();

      if (data && data.guest) {
        var problem = applyGuestAction(payload);
        var view = showGuestCart();
        if (problem) {
          showCartMessage(problem, true);
          showPageNotice(problem);
        } else if (payload.action === 'add') {
          showPageNotice('Added to your cart.');
        }
        return view;
      }

      cartIsGuest = false;
      showGuestNote(false);

      if (result.ok && data && data.ok) {
        updateCartBadge(data.count || 0);
        renderCartPage(data);
        if (payload.action === 'add') {
          showPageNotice('Added to your cart.');
        }
      } else if (data && data.error) {
        showCartMessage(data.error, true);
        showPageNotice(data.error);
      }
      return data;
    })
    .catch(function () {
      showPageNotice('Could not reach the server. Please try again.');
      return null;
    });
}

function mergeGuestCartIntoAccount() {
  var guestItems = readGuestCart();
  if (guestItems.length === 0) {
    return loadServerCart();
  }
  if (!window.fetch) {
    return Promise.resolve(null);
  }
  return fetch(apiUrl('cart.php'), {
    method: 'POST',
    credentials: 'same-origin',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'merge', items: guestItems })
  })
    .then(function (response) {
      return response.json().then(function (data) {
        return { ok: response.ok, data: data };
      });
    })
    .then(function (result) {
      var data = result.data;
      if (result.ok && data && data.ok && !data.guest) {
        clearGuestCart();
        cartIsGuest = false;
        showGuestNote(false);
        updateCartBadge(data.count || 0);
        renderCartPage(data);
      }
      return data;
    })
    .catch(function () {
      return null;
    });
}

function mergeGuestCartIfLoggedIn() {
  if (readGuestCart().length === 0) {
    return;
  }
  loadSessionInfo(false).then(function (info) {
    if (info && info.loggedIn) {
      mergeGuestCartIntoAccount();
    }
  });
}

function showAjaxBanner(message) {
  if (typeof showAjaxError === 'function') {
    showAjaxError(message);
  }
}

function refreshCatalogFromProducts() {
  var onCatalog = document.getElementById('searchBox') !== null;
  var cards = document.querySelectorAll('.product-card');

  for (var i = 0; i < cards.length; i++) {
    var card = cards[i];
    var product = lookupProduct(card.getAttribute('data-id'));
    if (!product) {
      continue;
    }

    var priceEl = card.querySelector('.price');
    if (priceEl && typeof formatMoney === 'function') {
      priceEl.textContent = formatMoney(product.price);
    }

    if (!onCatalog) {
      continue;
    }

    var oldLabel = card.querySelector('.stock-info');
    if (oldLabel) {
      oldLabel.remove();
    }
    var oldCalc = card.querySelector('.qty-calc');
    if (oldCalc) {
      oldCalc.remove();
    }

    card.classList.remove('is-sold-out');
    var addBtn = card.querySelector('.add-btn');
    if (addBtn) {
      addBtn.disabled = false;
      addBtn.textContent = 'Add to Cart';
    }
  }

  if (!onCatalog) {
    return;
  }
  if (typeof buildStockLabels === 'function') {
    buildStockLabels();
  }
  if (typeof buildQtyInputs === 'function') {
    buildQtyInputs();
  }
  if (typeof applyFilters === 'function') {
    applyFilters();
  }
  if (typeof updateTotals === 'function') {
    updateTotals();
  }
}

function loadProductsViaAjax(onReady) {
  if (!window.fetch) {
    if (typeof onReady === 'function') {
      onReady(false);
    }
    return;
  }

  var controller = ('AbortController' in window) ? new AbortController() : null;
  var timedOut = false;
  var timer = setTimeout(function () {
    timedOut = true;
    if (controller) {
      controller.abort();
    }
  }, AJAX_TIMEOUT_MS);

  var options = controller ? { signal: controller.signal } : undefined;

  fetch(PRODUCTS_ENDPOINT, options)
    .then(function (response) {
      if (!response.ok) {
        throw new Error('Server responded with HTTP ' + response.status + '.');
      }
      return response.json().catch(function () {
        throw new Error('The server did not send valid JSON.');
      });
    })
    .then(function (data) {
      clearTimeout(timer);
      if (data && !Array.isArray(data) && Array.isArray(data.products)) {
        data = data.products;
      }
      if (!Array.isArray(data) || data.length === 0) {
        throw new Error('The server did not return any products.');
      }
      products = data;
      visibleProducts = products.slice();
      productsLoadedFromServer = true;
      return true;
    })
    .catch(function (error) {
      clearTimeout(timer);
      var reason = error.message || 'Unknown error.';
      if (timedOut || error.name === 'AbortError') {
        reason = 'The request to the server timed out.';
      } else if (error instanceof TypeError) {
        reason = 'Could not reach the server. Is Apache running?';
      }
      console.warn('Product load failed: ' + reason + ' Using the built-in product list.');
      showAjaxBanner('Showing saved product data. Live products could not be loaded (' + reason + ')');
      return false;
    })
    .then(function (loaded) {
      if (typeof onReady === 'function') {
        onReady(loaded);
      }
    });
}

function startProductLoad() {
  var hasCards = document.querySelector('.product-card') !== null;
  var hasCart = document.getElementById('cartTable') !== null;
  if (!hasCards && !hasCart) {
    return;
  }
  loadProductsViaAjax(function (loaded) {
    if (!loaded) {
      return;
    }
    if (hasCards) {
      refreshCatalogFromProducts();
    }
    if (hasCart && cartIsGuest) {
      showGuestCart();
    }
  });
}

function validateKenyanPhone(raw) {
  var digits = String(raw || '').replace(/[\s\-()]/g, '');
  var match = /^(?:\+?254|0)([17][0-9]{8})$/.exec(digits);
  return match ? '+254' + match[1] : '';
}

function formatOrderDate(iso) {
  if (!iso) {
    return '';
  }
  var date = new Date(iso);
  if (isNaN(date.getTime())) {
    return String(iso);
  }
  return date.toLocaleString('en-KE');
}

function addTextElement(parent, tag, className, text) {
  var el = document.createElement(tag);
  if (className) {
    el.className = className;
  }
  el.textContent = text;
  parent.appendChild(el);
  return el;
}

function buildOrderDetail(order, items) {
  var box = document.getElementById('orderDetail');
  if (!box) {
    return;
  }
  box.replaceChildren();

  var moneyFn = typeof formatMoney === 'function' ? formatMoney : String;
  addTextElement(box, 'h3', '', 'Order ' + order.order_code);
  addTextElement(box, 'p', 'order-meta', 'Placed ' + formatOrderDate(order.placed_at) + ' | Status: ' + order.status);
  addTextElement(box, 'p', 'order-meta', 'Deliver to ' + order.delivery_name + ', ' + order.delivery_address);
  addTextElement(box, 'p', 'order-meta', 'Payment: ' + order.payment_method + (order.payment_reference ? ' (' + order.payment_reference + ')' : ''));

  var wrap = document.createElement('div');
  wrap.className = 'table-scroll';
  var table = document.createElement('table');
  table.className = 'cart-table';

  var caption = document.createElement('caption');
  caption.className = 'sr-only';
  caption.textContent = 'Items in order ' + order.order_code;
  table.appendChild(caption);

  var head = document.createElement('thead');
  var headRow = document.createElement('tr');
  var titles = ['Product', 'Price', 'Qty', 'Line'];
  for (var t = 0; t < titles.length; t++) {
    var th = document.createElement('th');
    th.scope = 'col';
    th.textContent = titles[t];
    headRow.appendChild(th);
  }
  head.appendChild(headRow);
  table.appendChild(head);

  var body = document.createElement('tbody');
  for (var i = 0; i < items.length; i++) {
    var row = document.createElement('tr');
    var cells = [
      items[i].product_name,
      moneyFn(items[i].unit_price),
      String(items[i].quantity),
      moneyFn(items[i].line_total)
    ];
    for (var c = 0; c < cells.length; c++) {
      addTextElement(row, 'td', '', cells[c]);
    }
    body.appendChild(row);
  }
  table.appendChild(body);
  wrap.appendChild(table);
  box.appendChild(wrap);

  addTextElement(box, 'p', 'order-meta', 'Subtotal ' + moneyFn(order.subtotal) + ' | Delivery ' + moneyFn(order.delivery_fee) + ' | Total ' + moneyFn(order.total));

  var closeBtn = document.createElement('button');
  closeBtn.type = 'button';
  closeBtn.className = 'btn-ghost-dark';
  closeBtn.textContent = 'Close details';
  closeBtn.addEventListener('click', function () {
    box.replaceChildren();
  });
  box.appendChild(closeBtn);

  box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function viewOrder(code) {
  var msg = document.getElementById('orderLookupMsg');
  if (msg) {
    msg.textContent = '';
  }
  return fetch(apiUrl('orders.php') + '?code=' + encodeURIComponent(code), { credentials: 'same-origin' })
    .then(function (response) {
      return response.json().then(function (data) {
        return { ok: response.ok, data: data };
      });
    })
    .then(function (result) {
      if (!result.ok || !result.data || !result.data.ok) {
        var text = (result.data && result.data.error) || 'Order not found.';
        if (msg) {
          msg.textContent = text;
        }
        return;
      }
      buildOrderDetail(result.data.order, result.data.items || []);
    })
    .catch(function () {
      if (msg) {
        msg.textContent = 'Could not reach the server. Please try again.';
      }
    });
}

function renderOrderList(list, orders) {
  list.replaceChildren();
  var moneyFn = typeof formatMoney === 'function' ? formatMoney : String;

  if (orders.length === 0) {
    addTextElement(list, 'p', 'order-meta', 'You have not placed any orders yet.');
    return;
  }

  for (var i = 0; i < orders.length; i++) {
    var order = orders[i];
    var card = document.createElement('div');
    card.className = 'order-card';

    var left = document.createElement('div');
    addTextElement(left, 'strong', '', order.order_code);
    addTextElement(left, 'div', 'order-meta', formatOrderDate(order.placed_at) + ' | ' + order.item_count + (order.item_count === 1 ? ' item' : ' items'));
    card.appendChild(left);

    var right = document.createElement('div');
    right.className = 'order-side';
    addTextElement(right, 'span', 'order-status', order.status);
    addTextElement(right, 'strong', '', moneyFn(order.total));

    var viewBtn = document.createElement('button');
    viewBtn.type = 'button';
    viewBtn.className = 'btn-ghost-dark';
    viewBtn.textContent = 'View';
    viewBtn.setAttribute('aria-label', 'View order ' + order.order_code);
    (function (code) {
      viewBtn.addEventListener('click', function () {
        viewOrder(code);
      });
    })(order.order_code);
    right.appendChild(viewBtn);

    card.appendChild(right);
    list.appendChild(card);
  }
}

function buildOrderLookup(area, list) {
  if (document.getElementById('orderLookupForm')) {
    return;
  }

  var form = document.createElement('form');
  form.id = 'orderLookupForm';
  form.className = 'order-lookup';
  form.noValidate = true;

  var label = document.createElement('label');
  label.setAttribute('for', 'orderLookupCode');
  label.textContent = 'Look up an order by number';
  form.appendChild(label);

  var input = document.createElement('input');
  input.type = 'text';
  input.id = 'orderLookupCode';
  input.placeholder = 'CM-2026-00001';
  input.maxLength = 14;
  input.autocomplete = 'off';
  form.appendChild(input);

  var button = document.createElement('button');
  button.type = 'submit';
  button.className = 'primary-btn';
  button.textContent = 'Look up';
  form.appendChild(button);

  var msg = document.createElement('p');
  msg.id = 'orderLookupMsg';
  msg.className = 'error show';
  msg.setAttribute('role', 'alert');
  form.appendChild(msg);

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var code = input.value.trim().toUpperCase();
    if (!ORDER_CODE_PATTERN.test(code)) {
      msg.textContent = 'Order numbers look like CM-2026-00001.';
      input.focus();
      return;
    }
    viewOrder(code);
  });

  var detail = document.createElement('div');
  detail.id = 'orderDetail';
  detail.className = 'order-detail';
  detail.setAttribute('aria-live', 'polite');

  area.insertBefore(form, list);
  area.appendChild(detail);
}

function loadOrderHistory() {
  var area = document.getElementById('ordersArea');
  var list = document.getElementById('ordersList');
  if (!area || !list || !window.fetch) {
    return;
  }
  fetch(apiUrl('orders.php'), { credentials: 'same-origin' })
    .then(function (response) {
      return response.json().then(function (data) {
        return { status: response.status, data: data };
      });
    })
    .then(function (result) {
      if (result.status === 401 || !result.data || !result.data.ok) {
        area.style.display = 'none';
        return;
      }
      area.style.display = '';
      buildOrderLookup(area, list);
      renderOrderList(list, result.data.orders || []);
      if (window.location.hash === '#ordersArea') {
        area.scrollIntoView();
      }
    })
    .catch(function () {
      area.style.display = 'none';
    });
}

function fieldValue(id) {
  var el = document.getElementById(id);
  return el ? el.value.trim() : '';
}

function failCheckout(msgEl, message, fieldId) {
  if (msgEl) {
    msgEl.textContent = message;
  }
  var field = document.getElementById(fieldId);
  if (field) {
    field.focus();
  }
}

function initAddToCartButtons() {
  var buttons = document.querySelectorAll('.add-btn');
  for (var i = 0; i < buttons.length; i++) {
    buttons[i].addEventListener('click', function () {
      var card = this.closest('.product-card');
      var id = card ? card.getAttribute('data-id') : '';
      if (!id) {
        return;
      }
      var qtyInput = card ? card.querySelector('.qty-input') : null;
      var qty = 1;
      if (qtyInput) {
        var parsed = parseInt(qtyInput.value, 10);
        if (!isNaN(parsed) && parsed > 0) {
          qty = parsed;
        }
      }
      sendCartAction({ action: 'add', id: id, qty: qty });
    });
  }
}

function initCartAndCheckout() {
  var clearBtn = document.getElementById('clearCartBtn');
  var checkoutBtn = document.getElementById('checkoutBtn');
  var checkoutForm = document.getElementById('checkoutForm');
  var cancelBtn = document.getElementById('cancelCheckout');
  var msgEl = document.getElementById('checkoutMsg');
  var paymentSelect = document.getElementById('checkoutPayment');
  var mpesaFields = document.getElementById('mpesaFields');

  function syncPaymentFields() {
    if (!mpesaFields || !paymentSelect) {
      return;
    }
    mpesaFields.style.display = paymentSelect.value === 'mpesa' ? '' : 'none';
  }

  if (paymentSelect) {
    paymentSelect.addEventListener('change', syncPaymentFields);
    syncPaymentFields();
  }

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      sendCartAction({ action: 'clear' });
    });
  }

  if (checkoutBtn && checkoutForm) {
    checkoutBtn.setAttribute('aria-controls', 'checkoutForm');
    checkoutBtn.addEventListener('click', function () {
      var opening = checkoutForm.style.display === 'none';
      checkoutForm.style.display = opening ? '' : 'none';
      checkoutBtn.setAttribute('aria-expanded', opening ? 'true' : 'false');
      if (opening) {
        var first = document.getElementById('checkoutName');
        if (first) {
          first.focus();
        }
      }
    });
  }

  if (cancelBtn && checkoutForm) {
    cancelBtn.addEventListener('click', function () {
      checkoutForm.style.display = 'none';
      if (checkoutBtn) {
        checkoutBtn.setAttribute('aria-expanded', 'false');
        checkoutBtn.focus();
      }
      if (msgEl) {
        msgEl.textContent = '';
      }
    });
  }

  if (checkoutForm) {
    checkoutForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (msgEl) {
        msgEl.textContent = '';
      }

      if (cartIsGuest) {
        if (msgEl) {
          msgEl.textContent = 'Please log in to place your order.';
        }
        return;
      }

      var name = fieldValue('checkoutName');
      var phone = fieldValue('checkoutPhone');
      var address = fieldValue('checkoutAddress');
      var payment = fieldValue('checkoutPayment') || 'mpesa';
      var mpesaPhone = fieldValue('checkoutMpesaPhone');
      var mpesaCode = fieldValue('checkoutMpesaCode').toUpperCase();

      if (name.length < 2) {
        failCheckout(msgEl, 'Enter your full name.', 'checkoutName');
        return;
      }
      if (!validateKenyanPhone(phone)) {
        failCheckout(msgEl, 'Enter a valid Kenyan phone number like 0712 345 678.', 'checkoutPhone');
        return;
      }
      if (address.length < 5) {
        failCheckout(msgEl, 'Enter a delivery address of at least 5 characters.', 'checkoutAddress');
        return;
      }
      if (payment === 'mpesa') {
        if (mpesaPhone !== '' && !validateKenyanPhone(mpesaPhone)) {
          failCheckout(msgEl, 'Enter a valid M-Pesa number like 0712 345 678.', 'checkoutMpesaPhone');
          return;
        }
        if (mpesaCode !== '' && !MPESA_CODE_PATTERN.test(mpesaCode)) {
          failCheckout(msgEl, 'An M-Pesa code has 10 letters and numbers, like QGH7ABC123.', 'checkoutMpesaCode');
          return;
        }
      }

      var payload = {
        name: name,
        phone: phone,
        address: address,
        payment: payment,
        mpesaPhone: mpesaPhone,
        mpesaCode: mpesaCode
      };

      var submitBtn = checkoutForm.querySelector('button[type="submit"]');
      if (submitBtn) {
        submitBtn.disabled = true;
      }

      fetch(apiUrl('checkout.php'), {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.data || result.data.ok === false) {
            if (msgEl) {
              msgEl.textContent = (result.data && result.data.error) || 'Could not place order.';
            }
            return;
          }
          checkoutForm.reset();
          syncPaymentFields();
          checkoutForm.style.display = 'none';
          if (checkoutBtn) {
            checkoutBtn.setAttribute('aria-expanded', 'false');
          }
          loadServerCart().then(function () {
            showCartMessage(result.data.message || 'Order placed!', false);
          });
          loadOrderHistory();
        })
        .catch(function () {
          if (msgEl) {
            msgEl.textContent = 'Network error while placing order.';
          }
        })
        .then(function () {
          if (submitBtn) {
            submitBtn.disabled = false;
          }
        });
    });
  }

  if (document.getElementById('cartTable')) {
    loadServerCart();
    loadOrderHistory();
  }
}

function updateNavForSession() {
  var nav = document.querySelector('.nav-links');
  if (!nav) {
    return;
  }
  loadSessionInfo(false).then(function (info) {
    var anchors = nav.querySelectorAll('a');
    var hasLogin = false;
    var hasOrders = false;

    for (var i = anchors.length - 1; i >= 0; i--) {
      var href = anchors[i].getAttribute('href');
      if (href === 'login.html') {
        hasLogin = true;
      }
      if (href === 'cart.html#ordersArea') {
        hasOrders = true;
      }
      if (info.loggedIn && (href === 'register.html' || href === 'login.html')) {
        var item = anchors[i].parentNode;
        if (item && item.tagName === 'LI') {
          item.remove();
        }
      }
    }

    if (info.loggedIn && !hasOrders) {
      var ordersItem = document.createElement('li');
      var ordersLink = document.createElement('a');
      ordersLink.href = 'cart.html#ordersArea';
      ordersLink.textContent = 'My Orders';
      ordersItem.appendChild(ordersLink);
      nav.appendChild(ordersItem);
    }

    if (!info.loggedIn && !hasLogin) {
      var loginItem = document.createElement('li');
      var loginLink = document.createElement('a');
      loginLink.href = 'login.html';
      loginLink.textContent = 'Login';
      loginItem.appendChild(loginLink);
      nav.appendChild(loginItem);
    }
  });
}

function initNewsletterForm() {
  var form = document.getElementById('newsletterForm');
  if (!form) {
    return;
  }
  var input = form.querySelector('input[type="email"]');
  var msg = document.getElementById('newsletterMsg');
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var email = input ? input.value.trim() : '';
    if (!msg) {
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      msg.textContent = 'Please enter a valid email address.';
      return;
    }
    msg.textContent = 'Subscribed ' + email + ' for CampusMarket updates.';
    form.reset();
  });
}

function initMobileMenu() {
  var toggle = document.getElementById('menuToggle');
  var navLinks = document.getElementById('navLinks');
  if (toggle && navLinks) {
    toggle.addEventListener('click', function () {
      navLinks.classList.toggle('open');
    });
  }
}

document.addEventListener('DOMContentLoaded', function () {
  if (typeof initTheme === 'function') {
    initTheme();
  }
  if (typeof initCookieNotice === 'function') {
    initCookieNotice();
  }
  initMobileMenu();
  if (typeof initReveals === 'function') {
    initReveals();
  }
  if (typeof initSearch === 'function') {
    initSearch();
  }
  if (typeof initCatalog === 'function') {
    initCatalog();
  }
  if (typeof initRegistration === 'function') {
    initRegistration();
  }
  if (typeof initLogin === 'function') {
    initLogin();
  }
  initAddToCartButtons();
  initCartAndCheckout();
  initNewsletterForm();
  updateNavForSession();
  startProductLoad();
  mergeGuestCartIfLoggedIn();
  if (typeof initSessionUser === 'function') {
    initSessionUser();
  }
});
