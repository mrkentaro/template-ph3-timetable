<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class CourseResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'teacher' => $this->teacher,
            'day' => $this->day,
            'period' => $this->period,
            'room' => $this->room,
            'credits' => $this->credits,
            'required' => (bool) $this->required,

            'tags' => $this->whenLoaded(
                'tags',
                fn () => $this->tags->pluck('name')
            ),

            'reviews' => ReviewResource::collection(
                $this->whenLoaded('reviews')
            ),
        ];
    }
}