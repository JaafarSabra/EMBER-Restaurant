# EMBER Restaurant | CSCI426 Phase 2

[Open EMBER](https://jaafarsabra.github.io/EMBER-Restaurant/) · [API health](https://ember-restaurant-api.onrender.com/api/health) · [Phase 2 report](docs/EMBER_Phase2_Report.pdf) · [Phase 1 report](docs/EMBER_Phase1_Report.pdf)

**Jaafar Sabra (72230515)** · Individual project · Advanced Web Programming · Lebanese International University · Instructor Ghadir Khalil

![EMBER homepage and featured dishes](docs/live/home.jpg)

EMBER extends the Phase 1 menu with customer accounts, PostgreSQL orders and a kitchen dashboard. Customers can customize dishes, select pickup or delivery, and cancel a confirmed order before preparation begins. An admin advances the status and customers can follow it from another device.

This is a classroom demo. Use fictional contact details. It takes no payments and sends no real deliveries, emails or SMS messages. The bag and demo contact form use browser storage.

## Screenshots of the deployed site

These screenshots were captured on 31 December 2026. Contact details and account identifiers have been masked. Select an image to enlarge it.

| Menu and search | Checkout with delivery |
| --- | --- |
| ![Menu](docs/live/menu.jpg) | ![Delivery with a $38 subtotal and $3 fee](docs/live/checkout.jpg) |
| **Create account** | **Sign in** |
| ![Registration](docs/live/signup.jpg) | ![Login](docs/live/login.jpg) |

### Customer and kitchen views

The customer can cancel order #4 while it is confirmed. The kitchen can start preparing it. Both dashboards show the same $15 pickup order.

| Customer | Admin |
| --- | --- |
| ![Customer order 4](docs/live/customer.jpg) | ![Admin queue with orders 4 and 3](docs/live/kitchen.jpg) |

The customer and kitchen both show pickup order #1 as collected. Its four items cost $40 in total.

| Customer history | Kitchen history |
| --- | --- |
| ![Collected order in My orders](docs/live/customer-complete.jpg) | ![Collected order in Kitchen orders](docs/live/kitchen-complete.jpg) |

[Completed tracking screen](docs/live/tracking.jpg) · [Empty bag](docs/live/empty.jpg) · [Our Story](docs/live/story.jpg) · [Experience](docs/live/experience.jpg) · [Contact](docs/live/contact.jpg)

## Run locally in Windows CMD

Install Node.js 24 with npm and Git. In Command Prompt, clone the repository and open the project directory. If you already have the source, start in the folder containing package.json and skip the first two commands.

    git clone https://github.com/JaafarSabra/EMBER-Restaurant.git
    cd EMBER-Restaurant
    npm ci
    npm run dev

Visit http://127.0.0.1:4173 and use Account → Create account. Keep CMD open. Stop with Ctrl+C. Run npm run dev again after source edits. The script builds once before starting. npm test runs an independent API test with temporary data.

Without DATABASE_URL, development uses embedded PostgreSQL (PGlite), stored in .ember-db. Run one process at a time. For a standalone PostgreSQL server, create an empty database owned by your application user and set the connection string in CMD before running npm run dev.

    set "DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/ember"

Replace the placeholders with your own URL-encoded credentials. The app creates the tables in server/schema.sql on startup. The two storage modes have separate data. Production requires DATABASE_URL. Keep passwords and tokens out of Git.

## Demonstrate both roles

1. Add a burger to the bag. Create a customer account at checkout. Submit a delivery order with fictional contact details. Open Account to see it. Create and cancel another order to demonstrate DELETE.
2. In a private browser window, register a second account you control. Verify that this account has no orders. Stop the server. In CMD, substitute the exact email of that second account.

       set "PROMOTE_EMAIL=kitchen@example.test"
       npm start

3. Reopen Account in the private window. Mark the ticket Preparing. The customer can refresh Account or watch tracking update within 15 seconds. Advance to On the way and Delivered. Pickup uses Ready to collect and Collected.
4. Stop the server and clear the temporary variable with `set "PROMOTE_EMAIL="`. The role persists. Only promote an account you created and verified. There is no public admin signup.

## Implementation guide

- src/App.js owns the bag and checkout. src/pages/Account.js renders both dashboards. src/api.js sends the tab's bearer token. Reloading the same tab retains the session. A new browser may require login.
- server/app.js handles JSON routes, rate limiting, role checks and SQL. server/orders.js validates items against src/data and calculates totals. server/db.js selects the connection and initializes the schema.
- One user can have multiple sessions and orders. A JSONB item snapshot retains the choices and unit prices. See [the schema and example rows](docs/schema.png).
- Sessions expire after 12 hours. Passwords use salted scrypt. Only the digest of a random token is stored in the database. Sign out after testing on shared computers.
- server/test.js checks login, duplicate registration, revoked sessions, permissions, forged prices, required fields, quantities, cancellation and legal status transitions.

| Method and path | Purpose |
| --- | --- |
| GET /api/health | Check DB connectivity |
| POST /api/signup or /api/login | Send email and password to start a session |
| GET /api/me or POST /api/logout | Read or revoke the active session |
| POST /api/orders | Save a validated order |
| GET /api/orders | List own orders or all for admins |
| PATCH /api/orders/:id | Admin advances stage by one |
| DELETE /api/orders/:id | Owner or admin cancels a confirmed order |

## Database relationships

Each order and each session belongs to one user. The order stores selected items and prices as a JSONB snapshot. See [the SQL schema](server/schema.sql).

![Users, orders and sessions with their primary and foreign keys](docs/EMBER_ER_Diagram.png)

## Deployment and verification

GitHub Pages serves the React frontend. The [Pages workflow](.github/workflows/pages.yml) installs dependencies, tests the API and builds the site with esbuild. It reads the repository variable `API_BASE` and publishes the contents of `dist`. Render runs the Express service and PostgreSQL database defined in [render.yaml](render.yaml).

| Setting | Location | Value |
| --- | --- | --- |
| API_BASE | GitHub Actions repository variable | `https://ember-restaurant-api.onrender.com` |
| FRONTEND_ORIGIN | Render API environment | `https://jaafarsabra.github.io` |
| DATABASE_URL | Render API environment | Private PostgreSQL connection supplied by Render |

The browser contacts the API at /api routes. The backend root returns 404 because the homepage is hosted on GitHub Pages. The free API service may take time to wake up after inactivity.

| Check on 31 December 2026 | Result |
| --- | --- |
| [Pages run #4](https://github.com/JaafarSabra/EMBER-Restaurant/actions/runs/52919529283) | Successful build and deployment in 37 seconds |
| [Frontend](https://jaafarsabra.github.io/EMBER-Restaurant/) | EMBER homepage loaded |
| [Database health](https://ember-restaurant-api.onrender.com/api/health) | HTTP 200 with `{"ok":true}` |
| [Protected orders endpoint](https://ember-restaurant-api.onrender.com/api/orders) | HTTP 401 without a session |
| `npm test` | Order lifecycle test passed in an isolated PGlite database |

[GitHub Actions screenshot](docs/live/actions.jpg) · [Render API](docs/live/render.jpg) · [Hosted database](docs/live/postgres.jpg) · [Schema view](docs/live/tables.png)

## Version history and sources

[Pull request #1](https://github.com/JaafarSabra/EMBER-Restaurant/pull/1) merged five Phase 2 commits. [Browse main](https://github.com/JaafarSabra/EMBER-Restaurant/commits/main/) or [view the Phase 2 commit screenshot](docs/live/commits.jpg).
