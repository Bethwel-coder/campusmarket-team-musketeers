# Person A: changes to existing HTML pages

Lines starting with `-` are removed, lines starting with `+` are added, the rest is context.

New code to add as it is: `javascript-append.js` (end of `javascript.js`) and `style-append.css` (end of `style.css`).


## index.html

```diff
--- current index.html
+++ updated index.html
@@ -12,9 +12,11 @@
 <body>
 
+  <a class="skip-link" href="#main">Skip to main content</a>
+
   <header class="header">
     <div class="container nav">
       <a href="index.html" class="logo">Campus<span>Market</span></a>
 
-      <nav>
+      <nav aria-label="Main">
         <ul class="nav-links" id="navLinks">
         <li><a href="index.html">Home</a></li>
@@ -33,5 +35,5 @@
     <div class="search-panel" id="searchPanel">
       <div class="container search-panel-inner">
-        <input type="text" id="homeSearch" class="home-search-input" placeholder="Search products..." />
+        <input type="text" id="homeSearch" class="home-search-input" placeholder="Search products..." aria-label="Search products" />
         <button type="button" id="homeSearchBtn" class="home-search-btn">Search</button>
       </div>
@@ -39,4 +41,5 @@
   </header>
 
+  <main id="main">
   <section class="hero" id="home">
     <div class="container hero-content">
@@ -222,10 +225,12 @@
       <p>Get the latest updates on new products and upcoming sales.</p>
       <form class="newsletter-form" id="newsletterForm" novalidate>
-        <input type="email" placeholder="Enter your email address" required />
+        <input type="email" placeholder="Enter your email address" aria-label="Email address" autocomplete="email" required />
         <button type="submit" class="btn btn-primary">Subscribe</button>
       </form>
-      <p id="newsletterMsg" class="newsletter-msg"></p>
-    </div>
-  </section>
+      <p id="newsletterMsg" class="newsletter-msg" role="status"></p>
+    </div>
+  </section>
+
+  </main>
 
   <footer class="footer">
```


## catalog.html

```diff
--- current catalog.html
+++ updated catalog.html
@@ -12,9 +12,11 @@
 <body>
 
+  <a class="skip-link" href="#main">Skip to main content</a>
+
   <header class="header">
     <div class="container nav">
       <a href="index.html" class="logo">Campus<span>Market</span></a>
-      <nav>
-        <ul class="nav-links">
+      <nav aria-label="Main">
+        <ul class="nav-links" id="navLinks">
           <li><a href="index.html">Home</a></li>
           <li><a href="catalog.html">Shop</a></li>
@@ -24,9 +26,10 @@
       <div class="nav-icons">
         <a href="cart.html" aria-label="Cart" class="cart">&#128722;<span class="cart-count" style="display:none;">0</span></a>
+        <button class="menu-toggle" id="menuToggle" aria-label="Menu" aria-controls="navLinks" aria-expanded="false">&#9776;</button>
       </div>
     </div>
   </header>
 
-  <main>
+  <main id="main">
     <section class="section" id="catalog">
       <div class="container">
@@ -38,5 +41,5 @@
         <div class="catalog-controls">
           <div class="search-row">
-            <input type="text" id="searchBox" placeholder="Search products..." />
+            <input type="text" id="searchBox" placeholder="Search products..." aria-label="Search products" />
             <button type="button" id="clearSearchBtn" class="clear-search">Clear</button>
           </div>
@@ -52,5 +55,5 @@
           </div>
           <button type="button" id="recalcBtn">Recalculate Total</button>
-          <div class="running-total">
+          <div class="running-total" aria-live="polite">
             Estimated Total: <span id="runningTotal">KSh 0</span>
             <span id="shippingHint"></span>
@@ -59,5 +62,5 @@
         </div>
 
-        <div id="searchSpinner" class="search-spinner" style="display:none;">
+        <div id="searchSpinner" class="search-spinner" style="display:none;" role="status">
           <span class="spinner-circle"></span>
           <span class="spinner-text">Searching products...</span>
```


## cart.html

```diff
--- current cart.html
+++ updated cart.html
@@ -8,9 +8,11 @@
 </head>
 <body>
+
+  <a class="skip-link" href="#main">Skip to main content</a>
   <header class="header">
     <div class="container nav">
       <a href="index.html" class="logo">Campus<span>Market</span></a>
-      <nav>
-        <ul class="nav-links">
+      <nav aria-label="Main">
+        <ul class="nav-links" id="navLinks">
           <li><a href="index.html">Home</a></li>
           <li><a href="catalog.html">Shop</a></li>
@@ -20,9 +22,10 @@
       <div class="nav-icons">
         <a href="cart.html" aria-label="Cart" class="cart">&#128722;<span class="cart-count">0</span></a>
+        <button class="menu-toggle" id="menuToggle" aria-label="Menu" aria-controls="navLinks" aria-expanded="false">&#9776;</button>
       </div>
     </div>
   </header>
 
-  <main class="container">
+  <main class="container" id="main">
     <section class="section">
       <div class="section-head">
@@ -32,13 +35,14 @@
 
       <div id="cartArea">
-        <p id="emptyCartMsg">Your cart is empty.</p>
+        <p id="emptyCartMsg" role="status">Your cart is empty.</p>
         <table id="cartTable" class="cart-table" style="display:none;">
+          <caption class="sr-only">Items in your cart</caption>
           <thead>
             <tr>
-              <th>Product</th>
-              <th>Price</th>
-              <th>Qty</th>
-              <th>Line</th>
-              <th>Actions</th>
+              <th scope="col">Product</th>
+              <th scope="col">Price</th>
+              <th scope="col">Qty</th>
+              <th scope="col">Line</th>
+              <th scope="col">Actions</th>
             </tr>
           </thead>
@@ -54,6 +58,6 @@
 
         <div id="cartActions" style="margin-top:16px; display:none;">
-          <button id="clearCartBtn">Clear Cart</button>
-          <button id="checkoutBtn" class="primary-btn">Checkout</button>
+          <button type="button" id="clearCartBtn">Clear Cart</button>
+          <button type="button" id="checkoutBtn" class="primary-btn" aria-expanded="false" aria-controls="checkoutForm">Checkout</button>
         </div>
 
@@ -62,7 +66,7 @@
           <h3>Delivery details</h3>
           <label for="checkoutName">Full name</label>
-          <input type="text" id="checkoutName" name="name" placeholder="Who should we deliver to?" required>
+          <input type="text" id="checkoutName" name="name" placeholder="Who should we deliver to?" autocomplete="name" required>
           <label for="checkoutPhone">Phone</label>
-          <input type="tel" id="checkoutPhone" name="phone" placeholder="07xx xxx xxx" required>
+          <input type="tel" id="checkoutPhone" name="phone" placeholder="07xx xxx xxx" autocomplete="tel" inputmode="tel" required>
           <label for="checkoutAddress">Delivery address</label>
           <input type="text" id="checkoutAddress" name="address" placeholder="Hostel, room or street" required>
@@ -73,10 +77,16 @@
             <option value="cash">Cash on delivery</option>
           </select>
-          <p class="hint-text">Delivery is free on orders of KSh 2,000 and above, otherwise KSh 150.</p>
+          <div id="mpesaFields">
+            <label for="checkoutMpesaPhone">M-Pesa number (leave blank to use the phone above)</label>
+            <input type="tel" id="checkoutMpesaPhone" name="mpesaPhone" placeholder="07xx xxx xxx" inputmode="tel" autocomplete="tel">
+            <label for="checkoutMpesaCode">M-Pesa confirmation code (optional)</label>
+            <input type="text" id="checkoutMpesaCode" name="mpesaCode" maxlength="10" placeholder="e.g. QGH7ABC123" autocomplete="off">
+          </div>
+          <p class="hint-text">Delivery is free on orders of KSh 6,500 and above, otherwise KSh 150.</p>
           <div class="checkout-buttons">
             <button type="submit" class="primary-btn">Place order</button>
             <button type="button" id="cancelCheckout" class="btn-ghost-dark">Cancel</button>
           </div>
-          <p class="error" id="checkoutMsg"></p>
+          <p class="error show" id="checkoutMsg" role="alert"></p>
         </form>
       </div>
```


## login.html

```diff
--- current login.html
+++ updated login.html
@@ -8,12 +8,13 @@
 </head>
 <body>
-  <main class="auth-container">
+  <a class="skip-link" href="#main">Skip to main content</a>
+  <main class="auth-container" id="main">
     <h1>Login to CampusMarket</h1>
     <form id="loginForm" novalidate>
       <label for="loginEmail">Email</label>
-      <input type="email" id="loginEmail" name="email" placeholder="you@example.com" required>
+      <input type="email" id="loginEmail" name="email" placeholder="you@example.com" autocomplete="email" required>
 
       <label for="loginPassword">Password</label>
-      <input type="password" id="loginPassword" name="password" placeholder="Enter your password" required>
+      <input type="password" id="loginPassword" name="password" placeholder="Enter your password" autocomplete="current-password" required>
 
       <button type="submit">Login</button>
@@ -27,7 +28,9 @@
       <p class="hint-text">"Remember me" keeps you signed in for 30 days using a secure cookie.
         Leave it unticked on shared computers.</p>
-      <p class="error" id="loginError"></p>
-      <p class="login-success" id="loginSuccess"></p>
+      <p class="error" id="loginError" role="alert"></p>
+      <p class="login-success" id="loginSuccess" role="status"></p>
     </form>
+
+    <p class="login-link"><a href="catalog.html">Continue shopping as a guest</a></p>
 
     <p class="login-link">
```


## register.html

```diff
--- current register.html
+++ updated register.html
@@ -12,9 +12,11 @@
 <body>
 
+  <a class="skip-link" href="#main">Skip to main content</a>
+
   <header class="header">
     <div class="container nav">
       <a href="index.html" class="logo">Campus<span>Market</span></a>
-      <nav>
-        <ul class="nav-links">
+      <nav aria-label="Main">
+        <ul class="nav-links" id="navLinks">
           <li><a href="index.html">Home</a></li>
           <li><a href="catalog.html">Shop</a></li>
@@ -22,8 +24,11 @@
         </ul>
       </nav>
+      <div class="nav-icons">
+        <button class="menu-toggle" id="menuToggle" aria-label="Menu" aria-controls="navLinks" aria-expanded="false">&#9776;</button>
+      </div>
     </div>
   </header>
 
-  <main>
+  <main id="main">
     <section class="auth-section">
       <div class="auth-card">
@@ -36,5 +41,5 @@
           <div class="field">
             <label for="fullName">Full Name</label>
-            <input type="text" id="fullName" name="fullName" placeholder="Jane Doe" />
+            <input type="text" id="fullName" name="fullName" placeholder="Jane Doe" autocomplete="name" />
             <small id="nameHint" class="field-hint" style="display:none;"></small>
           </div>
@@ -42,15 +47,15 @@
           <div class="field">
             <label for="email">Email Address</label>
-            <input type="email" id="email" name="email" placeholder="jane@university.edu" />
+            <input type="email" id="email" name="email" placeholder="jane@university.edu" autocomplete="email" />
           </div>
 
           <div class="field">
             <label for="password">Password</label>
-            <input type="password" id="password" name="password" placeholder="At least 6 characters" />
+            <input type="password" id="password" name="password" placeholder="At least 6 characters" autocomplete="new-password" />
           </div>
 
           <div class="field">
             <label for="confirmPassword">Confirm Password</label>
-            <input type="password" id="confirmPassword" name="confirmPassword" placeholder="Re-type your password" />
+            <input type="password" id="confirmPassword" name="confirmPassword" placeholder="Re-type your password" autocomplete="new-password" />
           </div>
 
```
