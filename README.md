# KalaMart

An online marketplace that gives Telangana's traditional artisans a place to sell their work, tell its story and reach
buyers beyond their own village.

కళ మార్ట్ (*kala maart*) means "art market" in Telugu.

[![tests](https://github.com/rashmikanna/kalamart_traditional-crafts-ecommerce-website/actions/workflows/tests.yml/badge.svg)](https://github.com/rashmikanna/kalamart_traditional-crafts-ecommerce-website/actions/workflows/tests.yml)

**[Open the live demo](https://kalamart-rashmi.onrender.com)**, then choose **Log in → Try the demo account**.
It runs on free hosting, so the first page can take about a minute to load.

![KalaMart home page](docs/home.png)

| Shop by craft | Product page with 360° view |
|---|---|
| ![Product listing](docs/products.png) | ![Product page](docs/product.png) |
| **Order tracking** | **Seller dashboard** |
| ![Order progress](docs/orders.png) | ![Seller products](docs/seller.png) |

## Background and purpose

Telangana has a rich tradition of handicrafts, including Bidri metalwork, Cheriyal scroll painting, Dokra casting and
Pochampally ikat weaving. Many of these crafts are now in decline, for three main reasons:

- **Competition from mass production.** Inexpensive factory-made goods, including machine-made imitations, sell for far
  less than work that takes an artisan days or weeks to complete.
- **Changing tastes.** Contemporary and minimalist styles dominate home decor and fashion, and traditional work receives
  little visibility beside them.
- **Limited market access.** Many artisans have low and irregular incomes, no budget for advertising and little
  experience of selling online.

As earnings fall, fewer young people take up their family's craft, and the skill itself is at risk of being lost.

### Proposed solution

KalaMart is a proposed platform that addresses these problems as follows:

- **Direct market access.** Artisans sell directly to buyers, and the platform charges no commission.
- **Assisted onboarding.** Artisans can complete forms by voice in Telugu, Hindi or English. The proposal also includes
  field support to help them register, photograph their products and set up their shops.
- **Craft awareness.** Each craft has a dedicated page, linked by QR code, that explains its origin and how it is made,
  so that buyers understand what distinguishes handmade work from a mass-produced copy.
- **Government partnership.** We propose that the Government of Telangana promote the platform as part of its cultural
  tourism programme, so that visitors can continue to support artisans after returning home.
- **Wider reach.** The platform currently accepts orders in Indian rupees. National and international delivery is planned
  as the next stage.

This is a student proposal. It is not affiliated with or endorsed by the Government of Telangana.

## Features

**Buyers** can search and filter products, read how each craft is made, save a wishlist, leave reviews, check out, and
get a notification when an item ships.

**Artisans** apply to sell, and can speak their answers in Telugu, Hindi or English instead of typing. Once an admin
approves them, they add products, upload 360° photos and move orders from processing to shipped to delivered.

**Admins** review applications and ID documents in the Django admin site.

## How it is built

| Part | Technology | Holds |
|---|---|---|
| Frontend | React, React Bootstrap | |
| API | Django REST Framework, JWT login | |
| Relational database | PostgreSQL (SQLite for a quick start) | Accounts, seller applications, orders |
| Document database | MongoDB | Products, crafts, reviews, wishlists, notifications |
| Services (all optional) | Cloudinary, Stripe, Razorpay, reCAPTCHA | |

Orders need transactions, so they are relational. Products are documents because every craft has its own
specifications: a saree has a weave, and a Dokra figure has a casting method.

### Decisions worth knowing about

- **The browser never sets a price.** It sends product ids and quantities, and the server works out the total.
- **Two people can't buy the last piece.** Checking stock and reducing it is one MongoDB operation.
- **An order is paid only when Stripe or Razorpay says so.** Cancelled or failed payments put the stock back.
- **Sellers can only change their own products**, and only after an admin approves them.
- **ID documents have no public URL.** They are stored outside the web folders and open only for staff.

## Run it

You need Python 3.10+, Node 18+ and MongoDB (installed locally, or a free MongoDB Atlas cluster).

**Backend**

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate            # Mac/Linux: source .venv/bin/activate
pip install -r requirements.txt
copy .env.example .env            # Mac/Linux: cp .env.example .env
```

Fill in `DJANGO_SECRET_KEY` and `MONGO_URI` in `.env`, then:

```bash
python manage.py migrate
python manage.py seed_demo
python manage.py createsuperuser
python manage.py runserver
```

**Frontend**, in a second terminal

```bash
cd frontend
copy .env.example .env
npm install
npm start
```

Open http://localhost:3000. `seed_demo` creates `demo_buyer` and `demo_seller`, both with the password `Kala@12345`.
It refuses to run unless `DEBUG=True`. The admin site is at http://localhost:8000/admin/.

To also bring in products from the first version of the project (same MongoDB cluster), run
`python manage.py import_old_products`.

Without keys, verification emails are printed in the terminal, cash on delivery is the only payment method, and image
uploads are off. Add keys to `backend/.env` to switch each one on.

If online payments are on, run `python manage.py release_unpaid_orders` every few minutes. It settles orders whose
buyer closed the tab.

## Tests

```bash
cd backend
python manage.py test
```

The tests need no database or keys. They cover permissions, pricing, stock, payments, private documents and the
smaller features.

## Deploy

`render.yaml` sets up the website and the API on [Render](https://render.com). Accounts and orders use
[Neon](https://neon.com) PostgreSQL, and products use MongoDB Atlas. The public demo runs with `DEMO_MODE=True`: visitors
share one buyer account, and new accounts and seller applications are off, so it never collects ID or bank details.

## Known limits

- This is a student project and has not been used for real sales. Don't upload real ID documents.
- ID and bank numbers are not encrypted in the database.
- Refunds are made by hand in the Stripe or Razorpay dashboard.
- The product list is not paginated.
- Voice input depends on the browser. Chrome supports it and Firefox does not.
- Sample product photos are for demonstration only and belong to their owners.

## Team

A 2nd-year B.Tech project at JNTUH College of Engineering, Hyderabad.

- **Rashmi Kanna**: product catalogue, filters and search, seller panel, wishlist, craft pages
- **Malladi Arya**: orders, reviews, voice input
- **Sruti Goteti**: sign-up and login, home page, payments
