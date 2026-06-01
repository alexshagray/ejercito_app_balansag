<?php

namespace App\Http\Controllers;

use App\Models\SystemNotification;
use Illuminate\Http\Request;

class SystemNotificationController extends Controller
{
    public function index(Request $request)
    {
        // Return recent notifications (e.g. past 7 days)
        $notifications = SystemNotification::where('created_at', '>=', now()->subDays(7))
            ->orderBy('created_at', 'desc')
            ->get();
            
        return response()->json($notifications);
    }
}
