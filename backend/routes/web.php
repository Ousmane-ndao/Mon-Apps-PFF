<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return response()->json([
        'message' => 'Kay diague.sn API',
        'version' => '1.0.0',
        'status' => 'running'
    ]);
});

