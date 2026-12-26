# EMBER restaurant ordering | CSCI426 Phase 2

This continues the Phase 1 restaurant website. Jaafar Sabra (72230515), individual project, Lebanese International University, instructor Ghadir Khalil. The supplied Phase 1 report identifies [the original repository](https://github.com/JaafarSabra/EMBER-Restaurant). This copy has local commits only.

Customers can browse, customize, sign up, place pickup or delivery orders, track progress and cancel before preparation. Kitchen admins see all tickets and advance the status. The cart and demo contact form stay in the browser. Use fictional details for testing. No payment, email, SMS or physical delivery is provided.

## Run locally in Windows CMD

Install Node.js 24 with npm. Extract the ZIP completely. Open the EMBER-Phase2 folder in Explorer, type cmd in the address bar and press Enter.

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

## Preserve the original Git history

The ZIP includes a local .git directory. The first commit imports the supplied snapshot. The remaining commits record this assisted implementation under Codex. To retain the actual Phase 1 history, start from a clean clone of your original repository. In this example, place the extracted folder next to the new clone. Configure your own Git identity for your own commits.

    git clone https://github.com/JaafarSabra/EMBER-Restaurant.git EMBER-review
    cd EMBER-review
    git switch -c phase2
    git remote add assisted ../EMBER-Phase2
    git fetch assisted main
    git log --oneline --reverse FETCH_HEAD

Check that the first commit matches the Phase 1 files. Use the following command if it does. It applies the later changes without importing the duplicate snapshot.

    git cherry-pick 4b824fa..FETCH_HEAD

If files differ, review and resolve any conflicts before continuing. Run npm ci and npm test. Review the code and make your own changes in meaningful commits. Push the branch with git push -u origin phase2 and merge through a pull request retaining the individual commits. Never force-push over Phase 1.

## Publish after review

1. On GitHub, select GitHub Actions as the Pages build source. The included workflow runs on main or manually. It requires the API_BASE variable. The first build may fail until step 3.
2. In Render create a Blueprint from the merged repository using render.yaml. Review plan availability and cost before accepting. Set FRONTEND_ORIGIN to https://jaafarsabra.github.io if that is the Pages origin. Do not include the repository path or a trailing slash. Render connects the web service to its private PostgreSQL database. Check the service URL ending in /api/health for {"ok":true}. The backend root alone is not the frontend.
3. Under GitHub Settings → Secrets and variables → Actions → Variables, set API_BASE to the Render HTTPS origin without /api. Run EMBER Pages again from Actions. Only dist is published. Use the URL from the successful Pages job.
4. Create the two accounts on the deployed site. To promote the verified second account, temporarily set PROMOTE_EMAIL on Render, restart and remove the variable once promoted. Repeat the local demonstration across two browsers. Inspect the console for incorrect origins if login fails.
5. Record the verified Pages and Render URLs here and in your submission. Submit those links, the updated repository, report and completed individual contribution form. Keep signed forms private. Check the database retention period before the presentation.

Deployment references: [GitHub Pages workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) and [Render Blueprint specification](https://render.com/docs/blueprint-spec).

## Screenshots from local PostgreSQL testing

| Menu | Tracking |
| --- | --- |
| ![Menu](docs/menu.jpg) | ![Tracking](docs/tracking.jpg) |
| Customer account | Kitchen dashboard |
| ![Orders](docs/orders.jpg) | ![Admin](docs/admin.jpg) |

[Phase 2 report](docs/EMBER_Phase2_Report.pdf) · [Phase 1 report](docs/EMBER_Phase1_Report.pdf)

## Credits

The original project credits OpenAI-generated imagery and Unsplash photography and uses Google Fonts. Source code and assets came from the supplied EMBER project. Phase 2 used OpenAI Codex assistance for development, testing and documentation. Review the implementation and follow your instructor's rules for assistance and attribution. Dependency versions appear in package-lock.json.
