# OLX Clone — Full-Stack Marketplace

A full-stack classifieds marketplace modeled on **OLX Pakistan**. Users sign up with an email/phone OTP or Google, post ads with photos under a nested category tree, browse and search listings by keyword, category, city and price, save favorites, and chat with sellers, all through a React 19 single-page app backed by a Django REST API.

---

## Key Features

### Dual Authentication
- **OTP sign-up and verification**: 4-digit codes generated with Python's `secrets` module (`secrets.randbelow`) and compared in constant time (`secrets.compare_digest`).
- **Brute-force protection**: a code is burned after **5 failed attempts**. The OTP row is locked during verification so parallel guesses can't bypass the limit.
- **Resend cooldown**: a new code can be requested at most once every **30 seconds**. Each resend invalidates all earlier codes, and the frontend shows a matching countdown.
- **Google OAuth 2.0**: one-click sign-in via `@react-oauth/google`, with the ID token verified on the backend using `google-auth`.

### Two-Step Ad Posting
- **Step 1, category selection**: pick a category and subcategory from the dynamic category tree served by the API.
- **Step 2, attributes form**: title, description, price, location and category-specific fields such as brands for the selected subcategory.
- **Multi-image upload**: up to **11 photos** per ad, previewed in the browser before upload.
- **Pillow compression**: every upload is EXIF-rotated, resized to a maximum of **1200 px**, and re-encoded as optimized JPEG (quality 80). Already-processed images are not re-encoded on later saves.
- **Cover photo handling**: the first photo becomes the cover (`is_cover`), and the API always returns it first.

### Advanced Search & Browse
- **Ad search**: `GET /api/ads/` supports `q`, `category`, `subcategory`, `city`/`location`, `min_price`, `max_price` and `ordering` (`-created_at`, `created_at`, `price`, `-price`), with paginated "Load more".
- **Location API**: `GET /api/locations/` returns cities and supports:
  - `?state=<id|name>`: cities in a given state
  - `?parent=<id|name>`: alias of `state`
  - `?type=city`: explicit city listing
- **URL query sync**: filters, sort order, category and location live in the URL (`useSearchParams`), so every search is shareable and survives a refresh.
- **Location picker**: searchable city list with a "use my current location" shortcut.

### Buyer-Seller Chat
- **Polling-based messaging**: conversations refresh every 5 s and the open thread every 3 s.
- **Unread badges**: the navbar shows an unread-message count, refreshed every 15 s.

### Security & Data Integrity
- **JWT silent refresh**: short-lived access tokens (15 min) are refreshed automatically on a `401`. Concurrent failures share a single refresh request. If the refresh fails, the user is logged out cleanly.
- **Single default address**: setting an address as default unsets every other default for that user in the same database transaction.
- **Validated cities**: address cities must match the city catalog and are stored with canonical spelling.
- **Clean error handling**: DRF error payloads (`{ field: [msg] }` / `{ detail: msg }`) are flattened into field-level, user-friendly messages. Unexpected failures fall back to a generic message instead of raw server output.

---

## Tech Stack

| Layer              | Technologies                                                                            |
| ------------------ | --------------------------------------------------------------------------------------- |
| **Frontend**       | React 19, Vite 8, React Router DOM 7, Tailwind CSS 3, Lucide React Icons, Oxlint        |
| **Backend**        | Python, Django 6.1, Django REST Framework 3.18, SimpleJWT, Pillow, django-cors-headers   |
| **Database**       | PostgreSQL (via `psycopg2`), Django ORM                                                 |
| **Auth & Storage** | SimpleJWT (access + refresh tokens), Google OAuth 2.0, local media storage (`Backend/media/`) |

---

## System Architecture

```
┌──────────────────────────────────────────────┐
│              Browser — React 19 SPA          │
│  React Router 7 · AuthContext · useAsync     │
│  apiClient.js (JWT attach + silent refresh)  │
└──────────────────────┬───────────────────────┘
                       │  HTTPS / JSON  (multipart for images)
                       │  Authorization: Bearer <access token>
                       ▼
┌──────────────────────────────────────────────┐
│           Django REST API  (/api/...)        │
│                                              │
│  /auth/      users    → OTP, login, Google,  │
│                         JWT refresh          │
│  /           catalog  → categories, brands,  │
│                         locations            │
│  /ads/       ads      → CRUD, search,        │
│                         favorites, images    │
│  /chat/      chat     → conversations,       │
│                         messages, unread     │
│  /           orders   → orders, addresses    │
└───────────┬──────────────────────┬───────────┘
            │ Django ORM           │ Pillow
            ▼                      ▼
┌──────────────────────┐  ┌───────────────────────┐
│     PostgreSQL       │  │  Local media storage  │
│ users · ads · chat · │  │  Backend/media/ads/   │
│ catalog · orders     │  │  Backend/media/avatars│
└──────────────────────┘  └───────────────────────┘
```

---

## Directory Structure

```
Olx-Clone/
├── Backend/
│   ├── config/                 # Django settings, root URLs, WSGI/ASGI
│   ├── users/                  # Custom user model, OTP, JWT & Google auth
│   ├── catalog/                # Country → State → City, categories, brands
│   │   ├── data/               # locations.json seed data
│   │   └── management/commands/seed_initial_data.py
│   ├── ads/                    # Ads, images (Pillow processing), favorites, search
│   ├── chat/                   # Conversations & messages
│   ├── orders/                 # Orders & saved addresses
│   ├── media/                  # Uploaded files (git-ignored)
│   ├── requirements.txt
│   ├── run.sh                  # Runs the dev server through the project venv
│   ├── .env.example
│   └── manage.py
│
└── Frontend/
    ├── src/
    │   ├── api/                # apiClient + per-domain API modules
    │   ├── components/
    │   │   ├── auth/           # Login, register, OTP steps, Google button
    │   │   ├── navbar/         # Search bar, location selector, user menu
    │   │   └── ...             # AdCard, CategoryBar, Layout, EmptyState, ...
    │   ├── context/            # AuthProvider
    │   ├── hooks/              # useAuth, useAsync
    │   ├── lib/                # Auth storage, formatting, data hooks
    │   ├── pages/
    │   │   ├── post/           # Two-step ad posting flow
    │   │   ├── chat/           # Buyer-seller chat
    │   │   ├── orders-and-billing/
    │   │   ├── settings/
    │   │   └── ...             # Home, Search, Ad detail, My Ads, Favorites
    │   ├── App.jsx             # Route table
    │   └── main.jsx
    ├── .env.example
    ├── .oxlintrc.json
    ├── tailwind.config.js
    └── vite.config.js
```

---

## Local Setup

### Prerequisites

- **Python 3.12+** (required by Django 6.1)
- **Node.js 20.19+** (required by Vite 8)
- **PostgreSQL** running locally (or reachable via the `DB_*` settings)

### 1. Clone the repository

```bash
git clone <repository-url> Olx-Clone
cd Olx-Clone
```

### 2. Backend setup

```bash
cd Backend

# Create and activate a virtual environment
python3 -m venv venv
source venv/bin/activate            # Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Configure environment variables
cp .env.example .env                # then set DJANGO_SECRET_KEY, DB_*, GOOGLE_CLIENT_ID

# Create the database (matches DB_NAME in .env)
createdb olx_db

# Apply migrations
python manage.py migrate

# Seed countries/states/cities, categories and brands
python manage.py seed_initial_data

# (Optional) create an admin user for /admin/
python manage.py createsuperuser

# Start the API at http://127.0.0.1:8000
python manage.py runserver          # or: ./run.sh
```

> In development, OTP emails are printed to the terminal running the server (`EMAIL_BACKEND` defaults to Django's console backend).

### 3. Frontend setup

Open a second terminal:

```bash
cd Frontend

# Install dependencies
npm install

# Configure environment variables
cp .env.example .env                # set VITE_API_BASE_URL and VITE_GOOGLE_CLIENT_ID

# Start the dev server at http://localhost:5173
npm run dev
```

`VITE_GOOGLE_CLIENT_ID` must match the backend's `GOOGLE_CLIENT_ID`.

### Useful scripts

| Command                       | Location    | Purpose                         |
| ----------------------------- | ----------- | ------------------------------- |
| `python manage.py check`      | `Backend/`  | Django system checks            |
| `python manage.py test`       | `Backend/`  | Run backend tests               |
| `npm run lint`                | `Frontend/` | Lint with Oxlint                |
| `npm run build`               | `Frontend/` | Production build to `dist/`     |
| `npm run preview`             | `Frontend/` | Preview the production build    |

---

## Author

**Abdullah Haroon Khan**
