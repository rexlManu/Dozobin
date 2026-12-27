<?php

use App\Models\InstallationSetting;
use App\Models\Share;
use Inertia\Testing\AssertableInertia as Assert;

beforeEach(fn () => InstallationSetting::factory()->create());

it('hides protected paste contents until the session unlocks it', function (): void {
    $share = Share::factory()->protected('correct horse')->create([
        'body' => 'The hidden body',
        'size_bytes' => 15,
        'views' => 0,
    ]);

    $this->get("/p/{$share->slug}")
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('pastes/show')
            ->where('share.body', '')
            ->where('share.password', 'protected'));

    expect($share->fresh()->views)->toBe(0);

    $this->postJson("/shares/{$share->slug}/unlock", ['password' => 'wrong'])
        ->assertUnprocessable()
        ->assertJsonValidationErrors('password');

    $this->postJson("/shares/{$share->slug}/unlock", ['password' => 'correct horse'])
        ->assertOk();

    $this->get("/p/{$share->slug}")
        ->assertInertia(fn (Assert $page) => $page->where('share.body', 'The hidden body'));

    expect($share->fresh()->views)->toBe(1);
});

it('does not expose protected file metadata or content', function (): void {
    $share = Share::factory()->file()->protected()->create([
        'filename' => 'confidential.pdf',
        'storage_path' => 'shares/confidential.pdf',
    ]);

    $this->get("/s/{$share->slug}")
        ->assertInertia(fn (Assert $page) => $page
            ->component('shares/show')
            ->where('share.filename', '')
            ->where('share.size', 0));

    $this->get("/shares/{$share->slug}/content")->assertForbidden();
});

it('counts rate limits per action, so sharing never blocks an unlock or a sign-in', function (): void {
    $share = Share::factory()->protected('correct horse')->create();

    foreach (range(1, 10) as $number) {
        $this->postJson('/shares/pastes', ['body' => "Paste {$number}", 'paste_type' => 'text', 'expiration' => '1d'])
            ->assertSuccessful();
    }

    foreach (range(1, 10) as $attempt) {
        $this->postJson("/shares/{$share->slug}/unlock", ['password' => 'wrong'])->assertUnprocessable();
    }

    $this->postJson("/shares/{$share->slug}/unlock", ['password' => 'correct horse'])->assertTooManyRequests();
    $this->postJson('/signin', ['email' => 'nobody@dozobin.test', 'password' => 'wrong'])->assertUnprocessable();
});
