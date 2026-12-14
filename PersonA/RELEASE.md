# v1.0.0 release steps (Person A)

## QA checklist

- [ ] Fresh database: `schema.sql` then `seed.sql` import without errors
- [ ] Existing database: `migration_v1.sql` runs twice without errors
- [ ] Catalog loads products from `products.php`; stop MySQL and confirm the fallback banner appears
- [ ] Search and every category button filter correctly
- [ ] Guest adds items, logs in, and the items appear in the account cart (guest cart cleared)
- [ ] Register with items in the guest cart: items are merged on the next page
- [ ] Checkout rejects a bad phone number and a bad M-Pesa code
- [ ] Checkout succeeds twice in a row for the same user
- [ ] Stock drops after an order; a sold-out item cannot be added
- [ ] Order history lists orders; "View" and the lookup box show details
- [ ] Logout works from every page and the header shows Login again
- [ ] Theme toggle works and survives a reload
- [ ] Keyboard only: skip link, menu, forms and checkout are all reachable
- [ ] Phone width (360px): navigation, cart table and forms are usable in light and dark mode

## Tagging

```
git checkout main
git pull
git add .
git commit -m "Release v1.0.0"
git tag -a v1.0.0 -m "CampusMarket v1.0.0"
git push origin main
git push origin v1.0.0
```
