<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        $key = Str::lower(trim($validated['email']))
            .'|'.$request->ip();

        if (RateLimiter::tooManyAttempts($key, 5)) {
            return response()->json([
                'message' => 'ログイン試行が多すぎます。60秒後にもう一度お試しください。',
            ], 429);
        }

        if (!Auth::guard('web')->attempt($validated)) {
            RateLimiter::hit($key, 60);

            throw ValidationException::withMessages([
                'email' => [
                    'メールアドレスまたはパスワードが違います。',
                ],
            ]);
        }

        RateLimiter::clear($key);
        $request->session()->regenerate();

        return response()->json(
            Auth::guard('web')->user()
                ->only(['id', 'name', 'email', 'is_admin'])
        );
    }

    public function user(Request $request)
    {
        return response()->json(
            $request->user()
                ->only(['id', 'name', 'email', 'is_admin'])
        );
    }

    public function logout(Request $request)
    {
        Auth::guard('web')->logout();

        $request->session()->invalidate();
        $request->session()->regenerateToken();

        return response()->noContent();
    }
}
