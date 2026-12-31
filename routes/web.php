<?php

use App\Http\Controllers\Admin;
use App\Http\Controllers\Auth\AuthController;
use App\Http\Controllers\Client;
use App\Http\Controllers\LandingController;
use App\Http\Controllers\Panel;
use App\Http\Controllers\WebhookController;
use Illuminate\Support\Facades\Route;

// ---------- publik ----------
Route::get('/', LandingController::class)->name('home');
Route::post('/webhooks/midtrans', [WebhookController::class, 'midtrans'])->name('webhooks.midtrans');
Route::get('/student/verify-email/{user}', [Client\ProfileController::class, 'verifyCampusEmail'])
    ->middleware('signed')->name('student.verify-email');

Route::middleware('guest')->group(function () {
    Route::get('/login', [AuthController::class, 'showLogin'])->name('login');
    Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
    Route::get('/register', [AuthController::class, 'showRegister'])->name('register');
    Route::post('/register', [AuthController::class, 'register'])->middleware('throttle:10,1');
});
Route::post('/logout', [AuthController::class, 'logout'])->middleware('auth')->name('logout');

// ---------- client area ----------
Route::middleware('auth')->prefix('client')->name('client.')->group(function () {
    Route::get('/', [Client\DashboardController::class, 'index'])->name('dashboard');

    Route::get('/order', [Client\OrderController::class, 'create'])->name('order.create');
    Route::post('/order/quote', [Client\OrderController::class, 'quote'])->name('order.quote');
    Route::post('/order', [Client\OrderController::class, 'store'])->name('order.store');

    Route::get('/invoices', [Client\InvoiceController::class, 'index'])->name('invoices.index');
    Route::get('/invoices/{invoice}', [Client\InvoiceController::class, 'show'])->name('invoices.show');
    Route::post('/invoices/{invoice}/pay', [Client\InvoiceController::class, 'pay'])->name('invoices.pay');

    Route::post('/services/{service}/renew', [Client\DashboardController::class, 'renew'])->name('services.renew');

    Route::get('/profile', [Client\ProfileController::class, 'edit'])->name('profile');
    Route::put('/profile', [Client\ProfileController::class, 'update'])->name('profile.update');
    Route::put('/password', [Client\ProfileController::class, 'password'])->name('password.update');
    Route::post('/student', [Client\ProfileController::class, 'student'])->name('student.submit');
});

// ---------- control panel ala cPanel ----------
Route::middleware(['auth', 'service.access'])->prefix('panel/{service}')->name('panel.')->group(function () {
    Route::get('/', [Panel\OverviewController::class, 'show'])->name('overview');

    Route::get('/files', [Panel\FileController::class, 'index'])->name('files');
    Route::get('/files/read', [Panel\FileController::class, 'read'])->name('files.read');
    Route::post('/files/save', [Panel\FileController::class, 'save'])->name('files.save');
    Route::post('/files/folder', [Panel\FileController::class, 'folder'])->name('files.folder');
    Route::post('/files/upload', [Panel\FileController::class, 'upload'])->name('files.upload');
    Route::post('/files/rename', [Panel\FileController::class, 'rename'])->name('files.rename');
    Route::post('/files/compress', [Panel\FileController::class, 'compress'])->name('files.compress');
    Route::post('/files/extract', [Panel\FileController::class, 'extract'])->name('files.extract');
    Route::post('/files/delete', [Panel\FileController::class, 'destroy'])->name('files.delete');

    Route::get('/databases', [Panel\DatabaseController::class, 'index'])->name('databases');
    Route::post('/databases', [Panel\DatabaseController::class, 'store'])->name('databases.store');
    Route::delete('/databases/{name}', [Panel\DatabaseController::class, 'destroy'])->name('databases.destroy');

    Route::get('/domains', [Panel\DomainController::class, 'index'])->name('domains');
    Route::post('/domains', [Panel\DomainController::class, 'store'])->name('domains.store');
    Route::post('/domains/ssl', [Panel\DomainController::class, 'ssl'])->name('domains.ssl');
    Route::post('/domains/remove', [Panel\DomainController::class, 'destroy'])->name('domains.destroy');

    Route::get('/ftp', [Panel\FtpController::class, 'index'])->name('ftp');
    Route::post('/ftp', [Panel\FtpController::class, 'store'])->name('ftp.store');
    Route::delete('/ftp/{user}', [Panel\FtpController::class, 'destroy'])->name('ftp.destroy');

    Route::get('/backups', [Panel\BackupController::class, 'index'])->name('backups');
    Route::post('/backups', [Panel\BackupController::class, 'store'])->name('backups.store');
    Route::post('/backups/{id}/restore', [Panel\BackupController::class, 'restore'])->name('backups.restore');
    Route::delete('/backups/{id}', [Panel\BackupController::class, 'destroy'])->name('backups.destroy');

    Route::get('/terminal', [Panel\TerminalController::class, 'show'])->name('terminal');
    Route::post('/terminal', [Panel\TerminalController::class, 'run'])->middleware('throttle:60,1')->name('terminal.run');
});

// ---------- admin ----------
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/', [Admin\DashboardController::class, 'index'])->name('dashboard');

    Route::get('/users', [Admin\UserController::class, 'index'])->name('users.index');
    Route::put('/users/{user}', [Admin\UserController::class, 'update'])->name('users.update');
    Route::post('/users/{user}/student', [Admin\UserController::class, 'student'])->name('users.student');

    Route::resource('plans', Admin\PlanController::class)->except(['show', 'create', 'edit']);
    Route::resource('coupons', Admin\CouponController::class)->except(['show', 'create', 'edit']);

    Route::get('/orders', [Admin\OrderController::class, 'index'])->name('orders.index');
    Route::post('/orders/{order}/cancel', [Admin\OrderController::class, 'cancel'])->name('orders.cancel');

    Route::get('/invoices', [Admin\InvoiceController::class, 'index'])->name('invoices.index');
    Route::post('/invoices/{invoice}/mark-paid', [Admin\InvoiceController::class, 'markPaid'])->name('invoices.mark-paid');

    Route::get('/services', [Admin\ServiceController::class, 'index'])->name('services.index');
    Route::post('/services/{service}/{action}', [Admin\ServiceController::class, 'action'])
        ->whereIn('action', ['suspend', 'unsuspend', 'provision', 'terminate'])->name('services.action');
});
