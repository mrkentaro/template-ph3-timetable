<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private const DEPARTMENTS = [
        'informatics' => '情報学部',
        'economics' => '経済学部',
        'humanities' => '人文学部',
        'general' => '全学共通',
    ];

    private const COURSE_PREFIXES = [
        'informatics' => ['CS', 'IE', 'DB', 'PG', 'NW', 'DS', 'AL', 'SE', 'UX', 'AI', 'MA', 'LA', 'ST'],
        'economics' => ['EC', 'MK', 'BZ', 'LW'],
        'humanities' => ['EN', 'SO', 'HI', 'LI', 'CN', 'PS', 'ART'],
        'general' => ['PE', 'CA'],
    ];

    public function up(): void
    {
        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('code')->unique();
            $table->string('name')->unique();
        });

        foreach (self::DEPARTMENTS as $code => $name) {
            DB::table('departments')->insert([
                'code' => $code,
                'name' => $name,
            ]);
        }

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('department_id')
                ->nullable()
                ->constrained()
                ->nullOnDelete();
        });

        Schema::table('courses', function (Blueprint $table) {
            $table->foreignId('department_id')
                ->nullable()
                ->constrained()
                ->restrictOnDelete();
        });

        foreach (self::COURSE_PREFIXES as $departmentCode => $prefixes) {
            $departmentId = DB::table('departments')
                ->where('code', $departmentCode)
                ->value('id');

            DB::table('courses')
                ->where(function ($query) use ($prefixes) {
                    foreach ($prefixes as $prefix) {
                        $query->orWhere('code', 'like', $prefix.'%');
                    }
                })
                ->update(['department_id' => $departmentId]);
        }

        // 動作確認などで追加された一覧外コードの既存授業は削除せず、
        // 権限を最も狭くできる全学共通（教務課のみ管理可能）として残す。
        $generalDepartmentId = DB::table('departments')
            ->where('code', 'general')
            ->value('id');
        DB::table('courses')
            ->whereNull('department_id')
            ->update(['department_id' => $generalDepartmentId]);

        DB::statement('ALTER TABLE courses ALTER COLUMN department_id SET NOT NULL');
    }

    public function down(): void
    {
        Schema::table('courses', function (Blueprint $table) {
            $table->dropConstrainedForeignId('department_id');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropConstrainedForeignId('department_id');
        });

        Schema::dropIfExists('departments');
    }
};
