<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Department extends Model
{
    public const INFORMATICS = 'informatics';

    public const ECONOMICS = 'economics';

    public const HUMANITIES = 'humanities';

    public const GENERAL = 'general';

    public $timestamps = false;

    protected $fillable = ['code', 'name'];

    public function users()
    {
        return $this->hasMany(User::class);
    }

    public function courses()
    {
        return $this->hasMany(Course::class);
    }
}
