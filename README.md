# Audio Store – Full‑Stack DB Systems Project

This project implements a small e‑commerce flow with authentication, product browsing, cart management, a discount engine, and a checkout preview. It is built with Node.js/Express, PostgreSQL, and Prisma.

### Key features

- Cart CRUD with server‑side validation and ownership checks
- Checkout preview that calculates product‑level and cart‑level discounts
- Auth via JWT middleware
- Clean separation of concerns: controllers → models → utils, with Prisma as the data access layer

---

## Architecture at a glance

- `app.js` wires routes and global middleware; static assets served from `public/`.
- `controllers/` hold HTTP handlers (no DB logic). They orchestrate model calls and format responses.
- `models/` encapsulate data access. Some legacy parts use `database.js` (pg pool) while newer parts use Prisma via `lib/prisma.js`.
- `utils/` provide domain logic (cart utilities, discount engine, prisma error mapping).
- `middleware/` includes `jwtMiddleware.js` for protecting routes.
- `public/` contains simple pages to exercise the APIs (cart pages and checkout UX).

Discounts are computed in `utils/discountUtils.js` using rules loaded from Prisma models in `models/discounts.js` (product quantity tiers and cart‑value thresholds).

---

## Prerequisites

- Node.js 18+
- PostgreSQL 14+ with a database you can connect to

---

## Environment configuration

Create a `.env` in the project root. This project uses both a pg pool (legacy models) and Prisma, so provide both styles of DB envs.

```env
# Server
PORT=3000

# JWT
JWT_SECRET_KEY=replace-me
JWT_EXPIRES_IN=1d
JWT_ALGORITHM=HS256

# Legacy pg pool (used by some models)
DB_USER=postgres
DB_PASSWORD=postgres
DB_HOST=localhost
DB_DATABASE=audio_store
DB_CONNECTION_LIMIT=10

# Prisma (primary datasource for new code)
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/audio_store?schema=public
```

---

## Install, migrate, and seed

```bash
npm install

# Apply Prisma migrations and generate the client
npx prisma migrate deploy   # or: npx prisma migrate dev

# Optional: seed discount tiers and cart thresholds
node prisma/seed.js
```

Expected output includes logs like “Seeded product_discount_tier.” and “Seeded cart_value_discount.”

---

## Run the app

```bash
npm start          # production-style
# or
npm run dev        # with nodemon
```

Then open `http://localhost:3000`.

---

## Demo pages (static frontend)

- `GET /cart/retrieve/all/` – Manage cart items (update/delete) and view cart summary.
- `GET /checkout/` – Checkout preview. Left: cart items; Right: order summary with discounts. Per‑item unit price is shown when quantity > 1.

These pages call the backend APIs below using your JWT from login.

---

## Authentication

Login: `POST /auth/login` with JSON body `{ "username": "...", "password": "..." }`.

The token must be sent as `Authorization: Bearer <token>` for protected routes. There is no signup in this project; create users directly in the DB if needed.

---

## Key API endpoints

Cart (JWT required):

- `GET /carts/` → list items (ensures a cart exists for the member)
- `GET /carts/summary` → returns `{ totalQuantity, totalPrice }`
- `POST /carts/create` → add item `{ productId, quantity }`
- `PUT /carts/update` → update cart item `{ cartItemId, quantity }`
- `DELETE /carts/delete` → delete item `{ cartItemId }`

Checkout (JWT required):

- `GET /checkout/preview` → returns `{ items, summary }` where `summary` contains subtotal, discount breakdown, and total after discounts.

Products/Reviews and admin/analytics routes are also available; see `routes/` and `controllers/` for details.

---

## Data model (Prisma)

Primary entities: `member`, `product`, `cart`, `cartItem`, `saleOrder`, `review`, and discount tables `product_discount_tier` and `cart_value_discount`. See `prisma/schema.prisma` for fields and relations.

---

## Design notes for reviewers

- Single Responsibility: controllers only orchestrate; models handle persistence; utils hold domain calculations (e.g., quantity/stock checks, discount math).
- Defensive programming: utility functions validate and normalize inputs before DB calls.
- Prisma error handling: normalized via `utils/errors.js` where feasible.
- Mixed data access: legacy modules use `database.js` (pg pool) while new code uses Prisma; both point to the same Postgres. This illustrates an incremental migration approach.

Recent UX improvements:

- Checkout layout simplified: left column shows cart items; right column shows order totals and discounts.
- Per‑item unit pricing appears when quantity > 1.

---

## Useful scripts

```bash
npm run eslint          # lint
npx prisma studio       # browse DB in a web UI
npx prisma migrate dev  # create/apply migrations in dev
node prisma/seed.js     # seed discount tiers
```

---

## Troubleshooting

- 500 on `/carts` or `/carts/summary`: ensure JWT is provided and your DB is migrated. Controllers call `ensureCart(memberId)` from `utils/cartUtils.js` to auto‑create carts.
- Prisma connection: verify `DATABASE_URL` matches your Postgres instance and that the DB exists.
- Legacy pool queries: verify `DB_*` variables are set if you use endpoints backed by `database.js` models.

---

## License

Educational use only.
