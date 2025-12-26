<?php

use Illuminate\Http\Request;

define('LARAVEL_START', microtime(true));

// Augmenter le temps d'exécution au début pour éviter les timeouts
@set_time_limit(120);
@ini_set('max_execution_time', '120');
@ini_set('max_input_time', '120');
@ini_set('memory_limit', '256M');
@ini_set('post_max_size', '10M');
@ini_set('upload_max_filesize', '5M');

// Determine if the application is in maintenance mode...
if (file_exists($maintenance = __DIR__.'/../storage/framework/maintenance.php')) {
    require $maintenance;
}

// Register the Composer autoloader...
require __DIR__.'/../vendor/autoload.php';

// Bootstrap Laravel and handle the request...
$app = require_once __DIR__.'/../bootstrap/app.php';

$kernel = $app->make(Illuminate\Contracts\Http\Kernel::class);

$response = $kernel->handle(
    $request = Request::capture()
);

$response->send();

$kernel->terminate($request, $response);

