# Tafaqqad (تفقّد) – frontend: notes for Claude

Graduation project: a property-inspection platform. A client books an inspection from a licensed engineering
office, the office assigns an engineer and sets the final price, the engineer writes a report.
I am **Mahmoud, backend Person A** (accounts, roles, admin, offices – backend 100% done).
**Backend Person B** (DawoodObeid) builds bookings, payments, reports and reviews.
My current job: **link the React pages to the backend endpoints that already exist**, one page group at a time.

## Stack
- React 19 + Vite + react-router 7. Arabic, right to left, Cairo font, teal `#0d6e75` (`var(--primary)`,
  tokens in `src/index.css`).
- Pages use **inline `style={{…}}`** – keep that, don't refactor styling. The portal header / layout use CSS files
  (they need hover, active and screen-width rules).
- Backend: ASP.NET Core Web API (.NET 10) at `https://localhost:7281/api` (`VITE_API_URL` in `.env`).
  It is a separate repository (folder `Tafaqqad`, main branch `master`).
  CORS allows ports 3000, 5173, 4200 only – run Vite on **5173**.
- Some files use Windows line endings (CRLF). Keep each file's existing line endings.

## How to work with me (keep this format)
- **One substep at a time.** For each: short why → the change → a **numbered test table**
  (browser behaviour, Network tab, Swagger/DB checks, expected result) → the **git commit command**.
- Run `npm run build` and `npx eslint <changed files>` yourself after every change.
  (Every page has an unused `import React` lint warning – ignore that one only.)
- **Wait for my "ok" after each substep.** If I say "don't start the next step", wait.
- **Git:** one branch per step, commit after each substep, push + merge (PR on GitHub) after the step.
  The main branch of this repo is **`main`** (`git checkout main && git pull && git checkout -b <branch>`).
  **Never commit to `main`.** Run `git status` before `git add`; add only the files of the substep.
  Check that `git status` names the expected branch and files before `git commit` (I tend to paste several
  commands at once, so an early failure is easy to miss).
- Change only what the substep needs. Don't rewrite things that work.
- If a business rule isn't written anywhere, ask me one short question instead of guessing.
- Never ask for or print secrets (User Secrets: `Jwt:Key`, seeded admin password).
- Every reply ends with exactly two lines:
  `Progress on your part: X% (linked screens / 28; backend 100% done)`
  `Tokens left: I can't see this number.`

## Shared frontend code (already built – reuse it)
- `src/api/client.js` – `api(path, { method, body, form })`, `saveSession`, `getToken`, `getUser`, `clearSession`.
  Errors are thrown as `{ status, code, message, errors, retryAfterSeconds }`; status 0 = server unreachable
  (Arabic message). A 401 clears the session. localStorage keys `tafaqqad_token`, `tafaqqad_user`.
- `apiBlob(path)` (in `client.js`) and `components/AuthImage.jsx` – images that need the login token, such as report
  photos (`<AuthImage src="/api/report-photos/{id}" />`). `path` is the server-root path exactly as the API returns it.
- `src/api/auth.js` – `forgotPassword`, `resetPassword`, `getMe`, `authErrorMessage`.
- `src/api/offices.js` – public offices calls, `logoSrc`, `PROPERTY_TYPES`, `WEEKDAYS`, `SORT_OPTIONS`,
  `propertyTypeLabel`, `weekdayLabel`, `formatPrice` ("60 د.أ"), `formatPricePerM2` ("0.5 د.أ / م²"), `priceRowLabel`,
  `totalPrice(pricePerM2, area)` (live preview only, the server calculates the real total), `formatTime`, `memberSinceYear`.
- `src/api/location.js` – `isAllowedMapLink` (same rule as the backend), `pinLink`, `hasPin`, `DEFAULT_CENTER`, Arabic messages.
  `components/LocationPicker` (map where the client sets the pin), `LocationView` (map + «فتح» buttons, `compact` = buttons only),
  `LocationMap` (read-only). Leaflet + OpenStreetMap tiles, no API key; loaded lazily (`lazy()`), so it stays out of the main bundle.
- `src/api/officePortal.js` – profile, prices, schedule, engineers, dashboard, activity; `portalErrorMessage`,
  engineer form helpers.
- `src/api/officePortal.js` also has the office seal: `SEAL_PATH` (show it with `AuthImage`), `uploadSeal`, `deleteSeal`,
  `missingStepLabel`, `sealErrorMessage`; `components/OfficeSealCard.jsx` is the card on `/company/account?tab=office`.
- `src/api/admin.js` – admin offices (list, suspend, reactivate), audit logs; `adminErrorMessage`.
- `src/api/activity.js` – audit rows → Arabic (`activityText`, `actionLabel`, `formatActivityTime`).
- `src/api/bookings.js` – `createBooking`, `bookableDates(workingHours)`, `formatBookingDate`, `bookingNumber`,
  `bookingErrorMessage`, plus the client-side booking calls (`listMyBookings`, `getMyBooking`, `approvePrice`,
  `cancelBooking`, `payBooking`), `CLIENT_TABS`, `clientStatusBadge`, `historyNote`, UTC date helpers and the Arabic error
  messages (`bookingLoadErrorMessage`, `bookingActionErrorMessage`, `paymentErrorMessage`).
- `src/api/officeOrders.js` – office orders (list, details, available engineers, accept, reject), `OFFICE_TABS`,
  `officeStatusBadge`, error messages.
- `src/api/engineerInspections.js` – engineer list and start, `ENGINEER_TABS`, error messages.
- `src/api/engineerReport.js` – report get / create (`openReport`) / save / items (`saveReportItem`, `deleteReportItem`,
  `itemKey`) / photos / issue, `RATINGS` (with `NotApplicable` = «غير موجود»), `missingLines`, `reportErrorMessage`.
  `components/ReportSectionEditor.jsx` is one collapsible section of the engineer's report.
- `src/api/reviews.js` – create / public / office / admin review calls, `NAME_DISPLAYS`, `reviewErrorMessage`,
  `adminReviewsErrorMessage`. `components/ReviewCard` (client form / saved review, `Stars`) and `components/ReviewList` (paged list).
- `src/api/reportView.js` – client / office report view calls, `downloadReportPdf`, `ratingBadge`, `reportCard`,
  `reportViewErrorMessage(err, role)`, `pdfErrorMessage`. `components/ReportBody.jsx` renders the read-only report (sections with their items).
- `components/BookingCalendar.jsx` – month calendar (week starts Saturday) for the booking day; full days are crossed out.
- `src/api/redirect.js` – `safeFrom(from)`: only internal paths, used to return after login.
- `src/hooks/useCompare.js` – compare selection in localStorage (`tafaqqad_compare`, 2–4 offices).
- `src/hooks/useOffice.js` – office name shown in the portal header (`setOfficeName` after a rename).
- **Portals (admin, office, engineer):** `components/PortalLayout` (`PortalHeader` + fixed right `PortalSidebar`,
  drawer under 900px). The menus are in `AdminLayout` / `OfficeLayout` / `EngineerLayout`; routes are nested under
  them in `App.jsx`, so a portal page renders only its own content (`components/OfficePage` gives title + width).
- `OfficeAvatar.jsx` – logo or first letter. `RequireRole.jsx` – route guard by role; saves `state.from`.
- Pattern for loading data (React 19 lint-friendly): keep `result = { key, data, error }` in state,
  `loading = result.key !== requestKey`, and call setState only inside `.then/.catch` (with an `ignore` flag).
- Show **Arabic messages only** – never the backend's English `message`. Some endpoints send no error code:
  match the English text to choose an Arabic message.
  429 → "حاولت كثيراً، حاول مجدداً بعد N دقيقة" using `retryAfterSeconds`.

## Status
**Linked (all 28 original screens; D1 is on branch `link-inspection-report`, the rest merged into `main`):** Login, Register, VerifyOtp, SetPassword, ForgotPassword,
ForgotPasswordSent, ResetPassword, ResetLinkInvalid, RegisterCompany, RequestSubmitted, Home, Companies,
CompanyDetails, CompareCompanies, BookInspection, AdminRequests, AdminRequestDetails, AdminOffices, CompanyProfile,
AddEngineer, CompanyDashboard, and the booking flow (C1–C6): MyBookings, BookingDetails, Payment, CompanyOrders,
EngineerInspections, WriteReport, and InspectionReport (D1).
Since then CompanyProfile was split into the office details (now the «بيانات المكتب» tab of `/company/account`; the
«إدارة الملف» pages of the office and the engineer were removed), `/company/prices`, `/company/schedule`,
`/company/engineers`; the admin log has its own page `/admin/audit-log`. The office dashboard now shows the real booking numbers (B2).

**No mock screens left.** InspectionReport (D1): `/report/:id` (the id is the **booking** id) is the client's read-only
report from `GET /client/bookings/{id}/report` (issued reports only; 404 `REPORT_NOT_READY` before that) and the
PDF button downloads `GET /reports/{reportId}/pdf` through `apiBlob`. The office reads the same report at
`/company/orders/:id/report` (`GET /office/orders/{id}/report`, draft or issued, read-only), opened from the
«عرض التقرير كاملاً» link in CompanyOrders. Both use `components/ReportBody`. The fake «قيّم الشركة» form was
removed; the reviews (R1–R4) replaced it, see below.
**Report checklist (merged, backend and frontend):** each of the 5 sections has a fixed list of items (seeded by the
backend, 21 in total) and the engineer can add their own («+ مشكلة أخرى»). See "Report checklist rules" below. An AI
button that suggests the summary was proposed and **cancelled** – don't build it.
**BookInspection:** the day is chosen on `BookingCalendar`; the summary card is sticky under the header. After booking,
an amber notice says the request was sent to the office and is **not accepted yet**.

**Office seal (S1–S2, made by Person B and a friend, merged in backend and frontend):** every office uploads a seal image
(JPG or PNG, 2 MB) on `/company/account?tab=office` (`PUT/GET/DELETE /api/office/profile/seal`). Without a seal the office stays
`Incomplete` (profile `completeness.missing` has `SEAL`, `hasSeal`), and accepting an order returns 403 `OFFICE_NOT_ACTIVE`.
Issuing a report copies the seal into the report and prints it on the PDF; an office without a seal makes issuing fail with
409 `OFFICE_SEAL_MISSING` (Arabic messages exist for both). Changing the seal later never changes an issued report.
The dashboard has no seal step in the API, so `CompanyDashboard` adds it from the profile.

**AI explanation (E1, merged in backend and frontend):** after an engineer issues a report, the
backend asks Gemini (free key, test data only) for a plain-Arabic explanation per section, overview and priorities, builds
the PDF with it and emails the client afterwards. The report view has `aiStatus` (`None`/`Pending`/`Ready`/`Failed`)
and `aiExplanation` (only when Ready). `ReportBody` shows the overview, priorities and a box under each section with a
«بمساعدة الذكاء الاصطناعي» label, and a "preparing" note while Pending. Engineer retry (None/Failed only):
`POST /engineer/inspections/{id}/report/ai-explanation` (202). Not used by the frontend yet.

**Cleanup (F7)** is done and merged (portals, logo, favicon, Arabic-only errors, lint; backend: removed
`WeatherForecast.cs`, README section for `/client/bookings`).

**Backend fixes A1–A7 (done, merged into backend `master`):**
- A1 office dashboard returns real `bookings: { newRequests, inProgress, completedThisMonth }` (same groups as the
  orders tabs).
- A2 deactivating an engineer is refused with `ENGINEER_HAS_BOOKINGS` while they have open inspections.
- A3 one completeness rule for the live report and for issuing it (see "Booking rules").
- A4 pay accepts only `card` / `cliq` (`test-decline` only in Development), else 400 `INVALID_PAYMENT_METHOD`.
- A5 expired unpaid bookings (client and office side).
- A6 suspending an office is refused while it has paid work, otherwise its unpaid bookings are cancelled.
- A7 README documents all of this.

**Frontend fixes (merged):** A2 and A6 Arabic messages; B1 Arabic sentences for the audit actions
`BookingAccepted`, `BookingRejected`, `ReportIssued`; B2 dashboard numbers; B3 `apiBlob` and `AuthImage`; B4 this file.

**Person B's endpoints (all linked in C1–C6):**
- Client `/api/client/bookings`: list, details, cancel, approve-price, pay.
- Office `/api/office/orders`: list, details, available-engineers, accept, reject.
- Engineer `/api/engineer/inspections`: list, details, start.
- Report `/api/engineer/inspections/{id}/report`: get, create, save, photos (upload and delete), issue.
- `GET /api/report-photos/{id}`: the photo file; needs the login token (use `AuthImage`).

**What the booking-flow screens do (C1–C6), for later changes:**
- MyBookings: tabs with counts from the API, 10 per page. BookingDetails: buttons only from `canCancel`,
  `canApprovePrice`, `canPay`; declining a price = cancel with a reason; history notes are translated to Arabic.
- Payment: sends only the method (`card` / `cliq`); a dashed «تجربة رفض الدفع» button (sends `test-decline`) shows only
  in Vite dev mode (`import.meta.env.DEV`).
- CompanyOrders: tabs new / awaiting-client / upcoming / in-progress / completed / closed + a day filter; the reason is
  required only when the final price differs from the initial one; busy engineers are shown but not selectable.
- EngineerInspections: tabs upcoming / in-progress / completed; «ابدأ الفحص» only when `canStart`. There is no
  "today" counter (the API has none).
- WriteReport: the draft is created on the first visit; item ratings save at once, notes and the summary save when the
  field loses focus; saves run one after the other; section ratings, the score and the `missing` list come from the API
  (nothing is calculated in the page); an issued report is read-only; issuing asks for confirmation and cannot be undone
  (it completes the booking and releases the payment).

**Person B's report view and PDF endpoints (PR #28) are linked in D1. His reviews endpoints (PR #29) are linked in R1–R4
(branch `link-reviews`):**
- R1 client: `ReviewCard` on `/booking/:id` (BookingDetails) – form while `canReview`, the saved `review` afterwards. Stars 1–5,
  optional comment ≤1000, name display `FirstName` / `FullName` / `Anonymous`. One review per booking, final (409
  `ALREADY_REVIEWED`; `NOT_COMPLETED`, `REVIEW_BUSY`). `POST /client/bookings/{id}/review`.
- R2 public: `ReviewList` (10 per page, «عرض المزيد») on CompanyDetails, `GET /offices/{id}/reviews`. Null name = «عميل مجهول»;
  a null comment = none or hidden.
- R3 office: `/company/reviews` (menu «آراء العملاء»), `GET /office/reviews`, read-only, shows the review id with a copy
  button – the office sends it to the admin to report an abusive comment (no booking / client id is given to the office).
- R4 admin: `/admin/reviews` (menu «التقييمات»), `GET /admin/reviews` (filters hasComment, office) and
  `POST /admin/reviews/{id}/hide-comment { reason 5–500 }` (comment removed for good, stars stay, audit action
  `ReviewCommentHidden`, client and office emailed; 409 `NO_COMMENT`). No search by review id in the API.

## Decisions already made
- Public pages (G4): fields the public API doesn't give (reviews, engineers list, license number, experience) are
  **removed from the UI**; show "عضو في تفقّد منذ {year}", engineer count, daily capacity instead.
  The office portal does show engineers' years of experience (the backend has it). The UI is not final.
- Compare: max 4 offices (backend limit), unavailable ones (`missingIds`) are removed from the selection.
- Booking location: the client sets a pin on the map (Leaflet, optional «استخدم موقعي الحالي») and/or pastes a map link.
  **At least one is required** (400 `LOCATION_REQUIRED`); both is fine. `lat`/`lng` go together or not at all (`LOCATION_INCOMPLETE`).
  The link is only accepted from Google Maps, Waze, Apple Maps or OpenStreetMap (`INVALID_LOCATION_URL`, max 500 characters);
  the server stores it and never opens it. The client booking details, the office order details and the engineer list show
  the map / «فتح» buttons (`LocationView`). Old bookings may have no location: show nothing then.
- No admin "resend activation" for offices that are already approved (no endpoint); the account-request page
  has its own resend.
- Engineers cannot edit their own details (no endpoint); the office manager does.

- Home makes no claim about releasing the payment or keeping a property history (not built).

## Booking rules the UI must follow
- **Pricing:** each office sets **one price per m² for each property type** (`/company/prices`, `GET/PUT /office/prices` with
  `{ propertyType, pricePerM2 }`, 0.05–1000, 2 decimals, an empty field = the type is not offered). There is no size band any more.
  The booking sends `propertyType` (not `officePriceId`); the server calculates `initialPrice = pricePerM2 × areaM2`, rounded to
  2 decimals, no minimum, and stores it. The booking page only previews it. Public lists use `startingPricePerM2`,
  `pricePerM2ByType`, the filter `maxPricePerM2`. The office still sets the final price when it accepts an order.
- **Expired** = an unpaid booking (`Requested`, `Accepted`, `PriceProposed`, `PriceApproved`) whose date has passed
  (Jordan calendar). The API sends `isExpired: true` and tab `closed`; no actions are allowed (`canCancel`,
  `canApprovePrice`, `canPay` are false, `needsDecision` is false) and it does not count as an open request.
  Show it as closed, never with action buttons.
- **Suspend** an office: refused with 409 `OFFICE_HAS_ACTIVE_WORK` while Paid / InProgress bookings exist;
  otherwise its unpaid bookings are cancelled and the clients are emailed.
- **Deactivate an engineer:** refused with 409 `ENGINEER_HAS_BOOKINGS` (`count`, `nextDate`).
- **Pay:** the method is `card` or `cliq` (`test-decline` works only in Development). Never send card data.
- A 409 **without** a `code` on a booking action means someone changed the booking at the same moment (RowVersion):
  show «تم تحديث الحجز من طرف آخر، حدّث الصفحة» and reload the booking.
- A report is complete when every item is rated, every item that needs maintenance or is bad has a note, at least one
  item applies, and a summary exists. The report's `missing` list says what is left (`ITEM:<section>/<item>`,
  `ITEM_NOTES:<section>/<item>`, `NOTHING_APPLICABLE`, `SUMMARY`; for a report with no items yet: a section name or
  `NOTES:<name>`); issuing while it is not empty returns 409 `REPORT_INCOMPLETE`.
- Report **section ids** come from `GET …/report` (they are seeded randomly per database). Never hard-code them.

## Report checklist rules
- `GET …/report` gives `items` next to each section (`id` null = nothing saved yet). A draft lists the whole checklist;
  issued reports and the client / office views list only saved items. Reports written before the checklist have none.
- `PUT …/report/sections/{sectionTypeId}/items` saves one item (`itemTypeId` or `itemId`; neither + `name` adds an
  extra problem) with `rating` and `notes`; `DELETE …/report/items/{itemId}` removes an extra problem only.
- Ratings: `Ok`, `NeedsMaintenance`, `Bad`, `NotApplicable` («غير موجود»: the property has no such thing).
- A section takes its rating from its items (the worst wins; `NotApplicable` only when all are) and can't be rated
  directly (`SECTION_HAS_ITEMS`). A `NotApplicable` section is left out of the score.
- Limits: 3 photos per item (`ItemId` on the photo upload), 10 extra problems per section.
- A section's own note / photos only exist on reports started before the checklist; they are still shown.

## Mappings
- Property type: شقة/فيلا/مكتب أو محل/أرض ↔ `Apartment`/`Villa`/`Commercial`/`Land`.
- Office status: نشطة/ملفه غير مكتمل/موقوفة ↔ `Active`/`Incomplete`/`Suspended`.
- Weekdays as English names `Sunday…Saturday`; the public office details list starts on Saturday, the office
  portal schedule on Sunday.
- Dates: booking dates are `yyyy-MM-dd` (Jordan). `createdAt` and audit rows are UTC (no `Z`) – show in Asia/Amman.

## Test data (made in F0c)
Since the office seal, **every office needs a seal to be Active again** (the migration moved all of them to `Incomplete`).
Admin (User Secrets), office1 + office2 (Active, schedule; capacity and hours get changed during tests; **their prices were deleted
by the per-m² migration**, so each office must enter new prices before it is visible again),
engineer1, client1 (plus more engineers and bookings created during the C tests; the old test bookings are in all
states: cancelled, expired, paid, in progress, completed). Emails, OTP codes and set-password / reset links are printed in the API log.

## Next plan
C1–C6, D1, E1, reviews (R1–R4), the per-m² pricing, the booking location (map pin + link), the booking calendar and
the report checklist are all merged. Next: the user gives the changes one by one. Possible: a frontend button for the
engineer's AI retry endpoint. Person B should be told about the checklist changes (reports are their part).
