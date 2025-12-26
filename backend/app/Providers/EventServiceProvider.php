<?php

namespace App\Providers;

use App\Events\PaiementReussi;
use App\Events\ReservationConfirmee;
use App\Events\ReservationCreee;
use App\Listeners\EnvoyerNotificationPaiementReussi;
use App\Listeners\EnvoyerNotificationReservationConfirmee;
use App\Listeners\EnvoyerNotificationReservationCreee;
use Illuminate\Auth\Events\Registered;
use Illuminate\Auth\Listeners\SendEmailVerificationNotification;
use Illuminate\Foundation\Support\Providers\EventServiceProvider as ServiceProvider;
use Illuminate\Support\Facades\Event;

class EventServiceProvider extends ServiceProvider
{
    /**
     * The event to listener mappings for the application.
     *
     * @var array<class-string, array<int, class-string>>
     */
    protected $listen = [
        Registered::class => [
            SendEmailVerificationNotification::class,
        ],
        ReservationCreee::class => [
            EnvoyerNotificationReservationCreee::class,
        ],
        ReservationConfirmee::class => [
            EnvoyerNotificationReservationConfirmee::class,
        ],
        PaiementReussi::class => [
            EnvoyerNotificationPaiementReussi::class,
        ],
    ];

    /**
     * Register any events for your application.
     */
    public function boot(): void
    {
        //
    }

    /**
     * Determine if events and listeners should be automatically discovered.
     */
    public function shouldDiscoverEvents(): bool
    {
        return false;
    }
}

