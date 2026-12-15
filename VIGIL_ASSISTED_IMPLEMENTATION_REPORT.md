# Vigil — Assisted Implementation Report

Date: 15 December 2026

## 1. Users module hardening

- Wrapped user role/status updates and deactivation in database transactions.
- Added consistent `lockForUpdate()` reads over active administrator rows before a change can remove administrator access.
- Retained the self-deactivation and self-demotion protections.
- Corrected the last-admin check so an already inactive administrator is not counted as an active administrator.
- Deactivation now changes `status` to `inactive`, retains the user row, and revokes all Sanctum tokens.
- Setting an account inactive through the edit endpoint also revokes its tokens.
- Admin-only middleware now rejects inactive accounts even when an old token is presented.
- Existing password is preserved when no replacement password is submitted; Admin role changes clear `company_id`.

New feature coverage is in `Backend/tests/Feature/UserManagementTest.php`.

## 2. Next module: Staff login account activation

The source already contained staff CRUD, supplier assignment, shift scheduling, site management and attendance APIs. The next clear gap in the existing implementation plan was activation of a staff login account from a staff profile.

Implemented:

- `POST /api/admin/staff/{staff}/activate-login` creates a Staff login or resets its PIN.
- PIN is a generated six-digit value; the User model's `hashed` password cast stores only a hash.
- The temporary PIN is returned once in the API response and shown in the Staff Directory with a Copy PIN action.
- Existing PIN is invalidated when a new PIN is issued, and active Sanctum tokens are revoked.
- Staff login requires an active linked staff profile and a matching mobile number/PIN.
- Login endpoint is rate-limited to five requests per minute.
- `GET /api/staff/me` returns only the staff profile linked to the authenticated Staff account.
- Deactivating a staff profile also disables the linked login and revokes tokens. Reactivating the employment status reactivates that linked account.
- Updating an activated staff member's mobile number keeps the login phone in sync and revokes old tokens when the phone changes.

New feature coverage is in `Backend/tests/Feature/StaffLoginActivationTest.php`.

## 3. Files changed

Backend:
- `app/Http/Controllers/Api/UserController.php`
- `app/Http/Controllers/Api/StaffController.php`
- `app/Http/Controllers/Api/AuthController.php`
- `app/Http/Middleware/EnsureUserRole.php`
- `routes/api.php`
- `tests/Feature/UserManagementTest.php` (new)
- `tests/Feature/StaffLoginActivationTest.php` (new)

Frontend:
- `src/pages/admin/staff/StaffDirectory.jsx`

No database migration or live database data changes were made. Original copies of the modified existing files are in the timestamped `Backups/` folder.

## 4. Verification performed

- PHP syntax check: passed for all PHP files under `Backend/app`, `Backend/routes`, and `Backend/tests`.
- JavaScript/JSX syntax parsing: passed for all 20 `.js` / `.jsx` files under `Frontend/src` using the installed TypeScript parser.
- Laravel feature tests: **not executed**. The supplied source archive does not contain `Backend/vendor`, Composer is unavailable in this execution environment, and this PHP runtime has no PDO database drivers.
- Frontend production build: **not executed**. The source archive does not contain `Frontend/node_modules`; Vite is not installed here. Package registry DNS access was unavailable when checked.

The source archive's `.env` was not included; no secrets were added. No local MySQL database was connected to or modified.

## 5. Local verification steps

On the development machine, with the project's existing dependencies available:

```bash
cd /mnt/Slayer_NVMe/SSS_Project_Main/Backend
php artisan test

cd /mnt/Slayer_NVMe/SSS_Project_Main/Frontend
npm run build
```

The Laravel test environment uses SQLite in-memory as configured in `Backend/phpunit.xml`, so PHP must have the `pdo_sqlite` extension enabled for those tests.

## 6. Important scope note

The current web login UI remains an Admin portal. The project requirements describe Staff-facing screens as a later mobile-app phase. This change provides the activation, authentication and own-profile API foundation; it does not claim that a complete Staff web/mobile schedule and Book On/Off interface has been delivered.
