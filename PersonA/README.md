# CampusMarket

**Team Name:** webdevtrio
**Course:** CCS 2314 (Web-Based Programming II)
**Live Site:**

| Name | Admission number | Github username | Task owned |
| :--- | :--- | :--- | :--- |
| Sang Kiprotich Bethwel | CIT-227-089/2023 | Bethwel-coder | |
| Calistus Mboya | CIT-227-086/2023 | Calistus210 | |
| Fredrick Agengo | CIT-227-102/2024 | Ageng0 | |

## What it is

A campus marketplace: browse and search products, keep a cart as a guest or an account holder, check out with M-Pesa, card or cash on delivery, and review past orders.

## Requirements

- XAMPP (Apache + MySQL/MariaDB) with PHP 8.0 or newer
- A modern browser

## Setup

1. Copy the project folder into `htdocs` (for example `htdocs/campusmarket`).
2. Start Apache and MySQL in XAMPP.
3. In phpMyAdmin (or the mysql client) import, in this order:
   1. `schema.sql`
   2. `seed.sql`
4. If your database was created before v1.0.0, also import `migration_v1.sql` once.
5. Copy `db.local.example.php` to `db.local.php` and put your own MySQL port and password in it. `db.local.php` is git-ignored.
6. Open `http://localhost/campusmarket/index.html`.

## Environment variables

`db.php` reads these first, then `db.local.php`, then the defaults shown.

| Variable | Default |
| :--- | :--- |
| `DB_HOST` | `127.0.0.1` |
| `DB_PORT` | `3306` |
| `DB_NAME` | `campusmarket` |
| `DB_USER` | `root` |
| `DB_PASS` | empty |

## Demo account

Email: `student@example.com`. Use the password that was used when the seed hash was generated, or register a new account on `register.html`.

## How the pieces talk

All endpoints sit in the project root and answer with JSON containing `ok`, plus `error` or `message` and data keys such as `user`, `items`, `total`, `orders`.

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `session.php` | GET | Who is logged in, plus the CSRF token |
| `login.php`, `register.php`, `logout.php` | POST | Account actions |
| `products.php` | GET | Catalogue (`?q=`, `?category=`, `?id=`) |
| `cart.php` | GET, POST | Account cart (`add`, `update`, `remove`, `clear`, `merge`) |
| `checkout.php` | POST | Places an order in one transaction |
| `orders.php` | GET | Order history, or one order with `?code=` |
| `prefs.php` | GET, POST | Theme and category cookies |
| `contact.php` | GET, POST | Contact messages |

Every POST needs the `X-CSRF-Token` header. The front end adds it automatically.

## Payments

Orders are saved as `pending`. M-Pesa and card are recorded, not charged: there is no live payment gateway in v1.0.0.

## Release

See `RELEASE.md` for the QA checklist and the `v1.0.0` tagging commands.
