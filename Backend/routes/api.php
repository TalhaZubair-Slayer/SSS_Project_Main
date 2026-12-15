<?php
use App\Http\Controllers\Api\StaffAvailabilityController;
use App\Http\Controllers\Api\StaffSiteRestrictionController;
use App\Http\Controllers\Api\StaffLicenseController;
use App\Http\Controllers\Api\StaffDocumentController;
use App\Http\Controllers\Api\StaffController;
use App\Http\Controllers\Api\CompanyContractController;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\UserController;
use App\Http\Controllers\Api\JobPositionController;
use App\Http\Controllers\Api\CompanyController;
use App\Http\Controllers\Api\CompanyContactController;
use App\Http\Controllers\Api\SiteContactController;
use App\Http\Controllers\Api\ShiftController;
use App\Http\Controllers\Api\ShiftAssignmentController;
use App\Http\Controllers\Api\AttendanceController;

// Public login
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:5,1');

// Authenticated routes
Route::middleware('auth:sanctum')->group(function () {

    Route::post('/logout', [AuthController::class, 'logout']);

    Route::get('/user', function (Request $request) {
        return response()->json([
            'user' => $request->user(),
        ]);
    });

    Route::middleware('role:staff')->get('/staff/me', [StaffController::class, 'myProfile']);

    // Admin-only routes
    Route::middleware('role:admin')->prefix('admin')->group(function () {Route::apiResource('staff.availabilities', StaffAvailabilityController::class)
    ->except(['create', 'edit']);

Route::apiResource('staff.site-restrictions', StaffSiteRestrictionController::class)
    ->except(['create', 'edit']);

Route::apiResource('staff.documents', StaffDocumentController::class)
    ->except(['create', 'edit']);

Route::post('staff/{staff}/documents/{document}/verify', [
    StaffDocumentController::class,
    'verify'
]);
Route::apiResource('staff.licenses', StaffLicenseController::class)
    ->except(['create', 'edit']);

Route::post('staff/{staff}/licenses/{license}/verify', [
    StaffLicenseController::class,
    'verify'
]);
        Route::apiResource('sites', \App\Http\Controllers\Api\SiteController::class)->except(['create', 'edit']);
        Route::apiResource('sites.shifts', ShiftController::class)->except(['create', 'edit']);
        Route::apiResource('sites.shifts.assignments', ShiftAssignmentController::class)->except(['create', 'edit']);

        // Attendance management
        Route::get('attendance', [AttendanceController::class, 'index']);
        Route::get('sites/{site}/shifts/{shift}/assignments/{assignment}/attendance', [AttendanceController::class, 'show']);
        Route::post('sites/{site}/shifts/{shift}/assignments/{assignment}/attendance/late-notification', [AttendanceController::class, 'recordLateNotification']);
        Route::post('sites/{site}/shifts/{shift}/assignments/{assignment}/attendance/mark-absent', [AttendanceController::class, 'markAbsent']);
        Route::post('sites/{site}/shifts/{shift}/assignments/{assignment}/attendance/check-in', [AttendanceController::class, 'checkIn']);
        Route::post('sites/{site}/shifts/{shift}/assignments/{assignment}/attendance/check-out', [AttendanceController::class, 'checkOut']);
        Route::apiResource('sites.contacts', SiteContactController::class)->except(['create', 'edit']);
        Route::apiResource('users', UserController::class)->except(['create', 'edit']);
        Route::post('staff/{staff}/activate-login', [StaffController::class, 'activateLogin']);
        Route::apiResource('staff', StaffController::class);
        Route::apiResource('job-positions', JobPositionController::class);

        Route::apiResource('companies', CompanyController::class);

        // Company contacts
        Route::apiResource('companies.contacts', CompanyContactController::class);
        Route::apiResource('companies.contracts', CompanyContractController::class);

    });

});

