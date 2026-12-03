<?php

namespace Database\Factories;

use App\Models\Department;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    /**
     * The current password being used by the factory.
     */
    protected static ?string $password;

    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'name' => fake()->name(),
            'email' => fake()->unique()->safeEmail(),
            'email_verified_at' => now(),
            'password' => static::$password ??= Hash::make('password'),
            'remember_token' => Str::random(10),
            // W11：列の既定値（false）をモデルにも入れておく。入れないと、create() したばかりのモデルでは is_admin が null になり、
            // bool を返すポリシー（CoursePolicy）が型のエラーで 500 になる
            'is_admin' => false,
        ];
    }

    /**
     * Indicate that the model's email address should be unverified.
     */
    public function unverified(): static
    {
        return $this->state(fn (array $attributes) => [
            'email_verified_at' => null,
        ]);
    }

    /**
     * W11：教務課の職員（is_admin が真）。User::factory()->admin()->create() のように使う
     */
    public function admin(): static
    {
        return $this->state(fn (array $attributes) => [
            'is_admin' => true,
        ]);
    }

    public function departmentStaff(string $departmentCode = Department::INFORMATICS): static
    {
        return $this->state(fn (array $attributes) => [
            'is_admin' => false,
            'department_id' => Department::where('code', $departmentCode)->value('id'),
        ]);
    }
}
