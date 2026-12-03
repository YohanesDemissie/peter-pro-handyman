# Good Hands Home & Repair Co. — starter website

A static, multi-page website starter for the Modern Independent Craftsman concept.

## Run locally
Open `index.html` in a browser, or run a simple local server from this directory:

```bash
python3 -m http.server 8000
```

Then visit http://localhost:8000.

## Pages
- `index.html` — Home
- `about.html` — About
- `services.html` — Services
- `reviews.html` — Reviews
- `contact.html` — Contact

## Customize before launch
Search for `Good Hands`, the placeholder phone number, email address, and service area. Replace all sample business details with client-approved information.

The service list is illustrative only. Confirm the business's actual capabilities, licensing, insurance, and service area before publishing. The reviews page contains explicit placeholders, not real testimonials.

The contact form currently opens the visitor's email application using a placeholder email address. It is not connected to a form-processing service. Connect a real form endpoint before launch.

## Design system
All theme colors, fonts, and layout tokens are in `assets/css/style.css` under `:root`.

## Images and fonts
The starter uses Google Fonts and remote Unsplash image URLs. For production, confirm image usage rights and consider downloading/licensing optimized images into `assets/images/` so the site is less dependent on third-party image hosting.
