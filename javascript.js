span.textContent = 'Hi, ' + String(data.user.fullName || data.user.email || 'Member');
        li.appendChild(span);
        nav.appendChild(li);
        addLogoutButton();
      }
    })
    .catch(function () {
      // If not running under PHP or session check fails, keep UI usable.
    });
}

var currentUserInfo = null;

function updateCartBadge(count) {
  var badges = document.querySelectorAll('.cart-count');
  for (var i = 0; i < badges.length; i++) {
    var n = Number(count) || 0;
    badges[i].textContent = String(n);
    badges[i].style.display = n > 0 ? '' : 'none';
  }
}

function loadServerCart() {
  if (!window.fetch) {
    return Promise.resolve(null);
  }
  return fetch('cart.php', { credentials: 'same-origin' })
    .then(function (res) {
      return res.json();
    })
    .then(function (data) {
      if (data && data.ok) {
        updateCartBadge(data.count || 0);
        renderCartPage(data);
      }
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
  return fetch('cart.php', {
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
      if (result.ok && result.data && result.data.ok) {
        updateCartBadge(result.data.count || 0);
        renderCartPage(result.data);
      } else if (result.data && result.data.guest) {
        updateCartBadge(0);
        renderCartPage(result.data);
      } else if (result.data && result.data.error) {
        alert(result.data.error);
      }
      return result.data;
    })
    .catch(function () {
      return null;
    });
}

function mergeGuestCartIntoAccount() {
  return loadServerCart();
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
    if (totalEl) {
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
    tdPrice.textContent = formatMoney(item.price);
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
    tdLine.textContent = formatMoney(item.line);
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
    totalEl.textContent = formatMoney(data.total || 0);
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

  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      sendCartAction({ action: 'clear' });
    });
  }

  if (checkoutBtn && checkoutForm) {
    checkoutBtn.addEventListener('click', function () {
      checkoutForm.style.display = checkoutForm.style.display === 'none' ? '' : 'none';
    });
  }

  if (cancelBtn && checkoutForm) {
    cancelBtn.addEventListener('click', function () {
      checkoutForm.style.display = 'none';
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

      var payload = {
        name: (document.getElementById('checkoutName')?.value || '').trim(),
        phone: (document.getElementById('checkoutPhone')?.value || '').trim(),
        address: (document.getElementById('checkoutAddress')?.value || '').trim(),
        payment: (document.getElementById('checkoutPayment')?.value || 'mpesa').trim()
      };

      fetch('checkout.php', {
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
          if (msgEl) {
            msgEl.textContent = result.data.message || 'Order placed!';
          }
          checkoutForm.reset();
          checkoutForm.style.display = 'none';
          loadServerCart();
        })
        .catch(function () {
          if (msgEl) {
            msgEl.textContent = 'Network error while placing order.';
          }
        });
    });
  }

  if (document.getElementById('cartTable')) {
    loadServerCart();
  }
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
  initTheme();
  initCookieNotice();
  initMobileMenu();
  initReveals();
  initSearch();
  initCatalog();
  initRegistration();
  initLogin();
  initAddToCartButtons();
  initCartAndCheckout();
  initNewsletterForm();
  initSessionUser();
});
