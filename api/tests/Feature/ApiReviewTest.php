<?php

namespace Tests\Feature;

use Tests\TestCase;

class ApiReviewTest extends TestCase
{
    public function test_approved_student_can_create_review(): void
    {
        $this->markTestIncomplete();
    }

    public function test_pending_student_cannot_create_review(): void
    {
        $this->markTestIncomplete();
    }

    public function test_rejected_student_cannot_create_review(): void
    {
        $this->markTestIncomplete();
    }

    public function test_student_without_entry_cannot_create_review(): void
    {
        $this->markTestIncomplete();
    }

    public function test_guest_cannot_create_review(): void
    {
        $this->markTestIncomplete();
    }

    public function test_duplicate_review_is_rejected(): void
    {
        $this->markTestIncomplete();
    }

    public function test_body_with_one_character_is_accepted(): void
    {
        $this->markTestIncomplete();
    }

    public function test_body_with_500_characters_is_accepted(): void
    {
        $this->markTestIncomplete();
    }

    public function test_body_with_501_characters_is_rejected(): void
    {
        $this->markTestIncomplete();
    }

    public function test_empty_body_is_rejected(): void
    {
        $this->markTestIncomplete();
    }

    public function test_blank_body_is_rejected(): void
    {
        $this->markTestIncomplete();
    }

    public function test_author_can_delete_review(): void
    {
        $this->markTestIncomplete();
    }

    public function test_other_student_cannot_delete_review(): void
    {
        $this->markTestIncomplete();
    }

    public function test_admin_can_delete_review(): void
    {
        $this->markTestIncomplete();
    }

    public function test_guest_cannot_delete_review(): void
    {
        $this->markTestIncomplete();
    }

    public function test_course_detail_returns_review_permission(): void
    {
        $this->markTestIncomplete();
    }
}