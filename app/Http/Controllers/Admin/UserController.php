<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(Request $request): Response
    {
        $q = trim((string) $request->query('q'));
        $student = $request->query('student');

        $users = User::query()
            ->when($q, fn ($w) => $w->where(fn ($x) => $x->where('name', 'like', "%{$q}%")->orWhere('email', 'like', "%{$q}%")->orWhere('nim', 'like', "%{$q}%")))
            ->when($student, fn ($w) => $w->where('student_status', $student))
            ->withCount('services')
            ->latest()->paginate(20)->withQueryString();

        return Inertia::render('Admin/Users', [
            'users' => $users->through(fn (User $u) => $u->only('id', 'name', 'email', 'phone', 'role', 'is_active', 'student_status', 'nim', 'campus', 'campus_email', 'student_note')
                + ['campus_email_verified' => (bool) $u->campus_email_verified_at, 'services_count' => $u->services_count, 'created_at' => $u->created_at->toIso8601String()]),
            'filters' => ['q' => $q, 'student' => $student],
        ]);
    }

    public function update(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate([
            'role' => ['required', 'in:customer,admin'],
            'is_active' => ['required', 'boolean'],
        ]);
        if ($user->id === $request->user()->id && ($data['role'] !== 'admin' || ! $data['is_active'])) {
            return back()->with('error', 'Tidak bisa menurunkan/menonaktifkan akun sendiri.');
        }
        $user->update($data);

        return back()->with('success', "User {$user->name} diperbarui.");
    }

    /** Setujui / tolak verifikasi mahasiswa. */
    public function student(Request $request, User $user): RedirectResponse
    {
        $data = $request->validate([
            'decision' => ['required', 'in:approved,rejected,none'],
            'note' => ['nullable', 'string', 'max:255'],
        ]);
        $user->update([
            'student_status' => $data['decision'],
            'student_note' => $data['note'] ?? null,
            'student_verified_at' => $data['decision'] === 'approved' ? now() : null,
        ]);

        return back()->with('success', $data['decision'] === 'approved' ? "{$user->name} terverifikasi sebagai mahasiswa." : 'Status mahasiswa diperbarui.');
    }
}
