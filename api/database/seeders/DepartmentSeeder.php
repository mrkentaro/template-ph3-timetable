<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\User;
use Illuminate\Database\Seeder;

class DepartmentSeeder extends Seeder
{
    private const STAFF = [
        Department::INFORMATICS => ['informatics.staff@example.com', '情報学部職員'],
        Department::ECONOMICS => ['economics.staff@example.com', '経済学部職員'],
        Department::HUMANITIES => ['humanities.staff@example.com', '人文学部職員'],
    ];

    public function run(): void
    {
        foreach (self::STAFF as $departmentCode => [$email, $name]) {
            $department = Department::where('code', $departmentCode)->firstOrFail();
            $user = User::updateOrCreate(
                ['email' => $email],
                ['name' => $name, 'password' => 'password123']
            );
            $user->forceFill([
                'is_admin' => false,
                'department_id' => $department->id,
            ])->save();
        }
    }
}
