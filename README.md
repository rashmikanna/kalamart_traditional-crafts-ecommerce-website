# KalaMart

An online marketplace that gives Telangana's traditional artisans a place to sell their work, tell its story and reach
buyers beyond their own village.

కళ మార్ట్ (*kala maart*) means "art market" in Telugu.

**[Open the live demo](https://kalamart-rashmi.onrender.com)**, then choose **Log in → Try the demo account**.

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
- **Assisted onboarding.** Artisans can complete forms by voice in Telugu or English. The proposal also includes
  field support to help them register, photograph their products and set up their shops.
- **Craft awareness.** Each craft has a dedicated page, linked by QR code, that explains its origin and how it is made,
  so that buyers understand what distinguishes handmade work from a mass-produced copy.
- **Government partnership.** We propose that the Government of Telangana promote the platform as part of its cultural
  tourism programme, so that visitors can continue to support artisans after returning home.
- **Wider reach.** The platform aims to cover nationwide and international deliveries.

This is a student proposal. It is not affiliated with or endorsed by the Government of Telangana.

## Features

**Buyers** can search and filter products, read how each craft is made, save a wishlist, leave reviews, check out, and
get a notification when an item ships.

**Artisans** apply to sell, and can speak their answers in Telugu or English instead of typing. Once an admin
approves them, they add products, upload 360° photos and move orders from processing to shipped to delivered.

**Admins** review applications and ID documents in the Django admin site.

## How it is built

| Part | Technology | Holds |
|---|---|---|
| Frontend | React, React Bootstrap | |
| API | Django REST Framework, JWT login | |
| Relational database | PostgreSQL (SQLite for a demo) | Accounts, seller applications, orders |
| Document database | MongoDB | Products, crafts, reviews, wishlists, notifications |
| Services | Stripe, Razorpay, reCAPTCHA | |

## Team

A 2nd-year B.Tech project at JNTUH College of Engineering, Hyderabad.

- **Rashmi Kanna**, **Malladi Arya**, **Sruti Goteti**
