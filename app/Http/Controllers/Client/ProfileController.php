<?php

namespace App\Http\Controllers\Client;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\URL;
use Illuminate\Support\Str;
use Illuminate\Validation\Rules\Password;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class ProfileController extends Controller
{
    public function edit(Request $request): Response
    {
        $u = $request->user();

        return Inertia::render('Client/Profile', [
            'profile' => $u->only('name', 'email', 'phone', 'student_status', 'nim', 'campus', 'campus_email', 'student_note')
                + ['campus_email_verified' => (bool) $u->campus_email_verified_at],
            'studentSuffixes' => config('awanesia.student_email_suffixes'),
        ]);
    }

    public function update(Request $request): RedirectResponse
    {
        $request->user()->update($request->validate([
            'name' => ['required', 'string', 'min:3', 'max:100'],
            'phone' => ['required', 'regex:/^(\+62|62|0)8[0-9]{7,12}$/'],
        ]));

        return back()->with('success', 'Profil disimpan.');
    }

    public function password(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'current_password' => ['required', 'current_password'],
            'password' => ['required', 'confirmed', Password::min(8)],
        ]);
        $request->user()->update(['password' => $data['password']]);

        return back()->with('success', 'Password diganti.');
    }

    /** Ajukan verifikasi mahasiswa: NIM + email kampus, lalu admin menyetujui. */
    public function student(Request $request): RedirectResponse
    {
        $user = $request->user();
        if ($user->student_status === 'approved') {
            return back()->with('success', 'Status mahasiswa kamu sudah terverifikasi.');
        }
        $data = $request->validate([
            'nim' => ['required', 'string', 'min:5', 'max:32'],
            'campus' => ['required', 'string', 'min:3', 'max:150'],
            'campus_email' => ['required', 'email', 'max:150'],
        ]);
        $suffixes = config('awanesia.student_email_suffixes');
        if (! Str::endsWith(strtolower($data['campus_email']), $suffixes)) {
            throw ValidationException::withMessages(['campus_email' => 'Gunakan email kampus ('.implode(' / ', $suffixes).').']);
        }

        $changedEmail = strtolower($data['campus_email']) !== strtolower((string) $user->campus_email);
        $user->update($data + [
            'student_status' => 'pending',
            'student_note' => null,
            'campus_email_verified_at' => $changedEmail ? null : $user->campus_email_verified_at,
        ]);

        if ($changedEmail || ! $user->campus_email_verified_at) {
            $url = URL::temporarySignedRoute('student.verify-email', now()->addDays(2), ['user' => $user->id, 'email' => sha1($user->campus_email)]);
            Mail::raw("Halo {$user->name},\n\nKlik tautan berikut untuk memverifikasi email kampus kamu di ".config('awanesia.brand').":\n{$url}\n\nAbaikan email ini jika kamu tidak merasa mendaftar.", function ($m) use ($user) {
                $m->to($user->campus_email)->subject('Verifikasi email kampus – '.config('awanesia.brand'));
            });
        }

        return back()->with('success', 'Pengajuan terkirim. Cek email kampus untuk verifikasi, lalu admin akan meninjau.');
    }

    public function verifyCampusEmail(Request $request, User $user): RedirectResponse
    {
        abort_unless(hash_equals(sha1((string) $user->campus_email), (string) $request->query('email')), 403);
        $user->update(['campus_email_verified_at' => now()]);

        return redirect()->route($request->user() ? 'client.profile' : 'login')->with('success', 'Email kampus terverifikasi. Tunggu persetujuan admin ya.');
    }
}
