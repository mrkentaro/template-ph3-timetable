<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Validation\ValidationException;

class AuthController extends Controller
{
    public function login(Request $request)
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string'],
        ]);

        if (!Auth::guard('web')->attempt($validated)) {
            throw ValidationException::withMessages([
                'email' => [
                    'メールアドレスまたはパスワードが違います。',
                ],
            ]);
        }

        $request->session()->regenerate();

        return response()->json(
            Auth::guard('web')->user()
                ->only(['id', 'name', 'email'])
        );
    }

    public function user(Request $request)
    {
        return response()->json(
            $request->user()
                ->only(['id', 'name', 'email'])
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