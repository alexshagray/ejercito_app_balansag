<?php

use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/admin/{any?}', function () {
    return view('admin');
})->where('any', '.*');

Route::get('/staff2/{any?}', function () {
    return view('staff2');
})->where('any', '.*');

Route::get('/staff1/{any?}', function () {
    return view('staff1');
})->where('any', '.*');
