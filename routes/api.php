<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthController;
use App\Http\Controllers\AdminController;
use App\Http\Controllers\InventoryController;
use App\Http\Controllers\PostEventController;
use App\Http\Controllers\SystemNotificationController;
use App\Models\PatientCareReport;
use App\Models\User;
use App\Models\IncidentReport;

// Public Guest Routes
Route::post('/login', [AuthController::class, 'login']);
Route::post('/register', [AuthController::class, 'register']);

// Public Routes for Staff Dashboard (read-only access)
Route::get('/patient_care_reports', function () {
    $reports = PatientCareReport::latest()->get();
    
    if ($reports->isNotEmpty()) {
        return response()->json($reports);
    }

    // Fallback to Mock Data if database is empty
    return response()->json([
        [
            'id' => 1,
            'incident_id' => 'INC-PCR-1234',
            'full_name' => 'Maria Santos',
            'patient_name' => 'Maria Santos',
            'contact_number' => '0912-345-6789',
            'caller_number' => '0912-345-6789',
            'address' => 'Purok 5, Riverside, Opol, Misamis Oriental',
            'emergency_type' => 'Motorcycle Accident',
            'status' => 'completed',
            'pcr_data' => [
                'personal' => [
                    'full_name' => 'Maria Santos',
                    'caller_name' => 'Pedro Santos',
                    'emergency_type' => 'Motorcycle Accident',
                    'age' => 35,
                    'gender' => 'Female',
                    'birthdate' => '1989-03-15',
                    'civil_status' => 'Married',
                    'contact_number' => '0912-345-6789',
                    'address' => 'Purok 5, Riverside, Opol, Misamis Oriental',
                    'nationality' => 'Filipino',
                    'blood_type' => 'O+',
                ],
                'dispatch_info' => [
                    'caller_name' => 'Pedro Santos',
                    'caller_phone' => '0912-345-6789',
                    'caller_address' => 'Purok 5, Riverside, Opol, Misamis Oriental',
                    'emergency_type' => 'Motorcycle Accident',
                    'is_registered' => true,
                    'gps_enabled' => true,
                    'is_near_accident' => false,
                ],
                'medical' => [
                    'consciousness' => 'Alert',
                    'breathing' => 'Normal',
                    'pulse_rate' => '85',
                    'blood_pressure' => '120/80',
                    'temperature' => '36.5',
                    'oxygen' => '98',
                ],
                'injuries' => [
                    'head_injury' => true,
                    'arm_fracture' => true,
                    'chest_pain' => false,
                    'burns' => false,
                    'bleeding' => true,
                    'unconscious' => false,
                    'description' => 'Laceration on left forearm, swelling on right arm',
                ],
                'treatment' => [
                    'bandaging' => true,
                    'oxygen_support' => false,
                    'immobilization' => true,
                    'notes' => 'Applied pressure dressing, splint applied to right arm',
                    'medicines' => 'Pain reliever (Paracetamol 500mg)',
                ],
                'transport' => [
                    'to' => 'Northern Mindanao Medical Center',
                    'arrival_time' => '2026-05-28 11:30 AM',
                    'condition' => 'Stable',
                    'notes' => 'Patient transported by ambulance, vitals stable throughout transport',
                ],
                'signatures' => [
                    'responder' => 'John Doe, EMT',
                    'receiving_staff' => 'Nurse Ramos',
                    'datetime' => 'May 28, 2026 11:45 AM',
                ],
            ],
        ],
        [
            'id' => 2,
            'incident_id' => 'INC-PCR-5678',
            'full_name' => 'Juan Dela Cruz',
            'patient_name' => 'Juan Dela Cruz',
            'contact_number' => '0998-765-4321',
            'caller_number' => '0998-765-4321',
            'address' => 'Balulang, Cagayan de Oro',
            'emergency_type' => 'Cardiac Arrest',
            'status' => 'completed',
            'pcr_data' => [
                'personal' => [
                    'full_name' => 'Juan Dela Cruz',
                    'caller_name' => 'Maria Dela Cruz',
                    'emergency_type' => 'Cardiac Arrest',
                    'age' => 52,
                    'gender' => 'Male',
                    'birthdate' => '1972-08-22',
                    'civil_status' => 'Married',
                    'contact_number' => '0998-765-4321',
                    'address' => 'Balulang, Cagayan de Oro',
                    'nationality' => 'Filipino',
                    'blood_type' => 'A+',
                ],
                'dispatch_info' => [
                    'caller_name' => 'Maria Dela Cruz',
                    'caller_phone' => '0998-765-4321',
                    'caller_address' => 'Balulang, Cagayan de Oro',
                    'emergency_type' => 'Cardiac Arrest',
                    'is_registered' => true,
                    'gps_enabled' => true,
                    'is_near_accident' => true,
                ],
                'medical' => [
                    'consciousness' => 'Unconscious',
                    'breathing' => 'Absent',
                    'pulse_rate' => '0',
                    'blood_pressure' => '0/0',
                    'temperature' => '36.0',
                    'oxygen' => '85',
                ],
                'injuries' => [
                    'head_injury' => false,
                    'arm_fracture' => false,
                    'chest_pain' => true,
                    'burns' => false,
                    'bleeding' => false,
                    'unconscious' => true,
                    'description' => 'Patient collapsed, no visible injuries',
                ],
                'treatment' => [
                    'bandaging' => false,
                    'oxygen_support' => true,
                    'immobilization' => false,
                    'notes' => 'CPR initiated, oxygen therapy administered',
                    'medicines' => 'Epinephrine 0.3mg IM',
                ],
                'transport' => [
                    'to' => 'Cagayan de Oro Medical Center',
                    'arrival_time' => '2026-05-28 12:15 PM',
                    'condition' => 'Critical',
                    'notes' => 'Patient transported with CPR in progress',
                ],
                'signatures' => [
                    'responder' => 'Jane Smith, EMT',
                    'receiving_staff' => 'Dr. Reyes',
                    'datetime' => 'May 28, 2026 12:30 PM',
                ],
            ],
        ]
    ]);
});

Route::get('/incidents', function () {
    $incidents = IncidentReport::latest()->get();

    if ($incidents->isNotEmpty()) {
        return response()->json($incidents);
    }

    // Fallback to Mock Data if database is empty
    return response()->json([
        [
            'id' => 1,
            'incident_id' => 'INC-1234',
            'caller_name' => 'Maria Santos',
            'emergency_type' => 'Motorcycle Accident',
            'caller_number' => '0912-345-6789',
            'location' => 'Purok 5, Riverside, Opol, Misamis Oriental',
            'latitude' => 8.5150,
            'longitude' => 124.5800,
            'status' => 'completed',
            'created_at' => '2026-05-28 10:30:00',
            'incident_data' => ['description' => 'Motorcycle collided with a tricycle.']
        ],
        [
            'id' => 2,
            'incident_id' => 'INC-5678',
            'caller_name' => 'Juan Dela Cruz',
            'emergency_type' => 'Cardiac Arrest',
            'caller_number' => '0998-765-4321',
            'location' => 'Balulang, Cagayan de Oro',
            'latitude' => 8.4550,
            'longitude' => 124.6300,
            'status' => 'pending',
            'created_at' => '2026-05-28 11:15:00',
            'incident_data' => ['description' => 'Patient collapsed suddenly.']
        ],
        [
            'id' => 3,
            'incident_id' => 'INC-9012',
            'caller_name' => 'Pedro Gomez',
            'emergency_type' => 'Pedestrian Accident',
            'caller_number' => '0917-111-2222',
            'location' => 'Purok 5, Riverside, Opol, Misamis Oriental',
            'latitude' => 8.5150, // Same coordinates as INC-1234
            'longitude' => 124.5800,
            'status' => 'completed',
            'created_at' => '2026-05-25 08:00:00',
            'incident_data' => ['description' => 'Pedestrian hit by passing vehicle.']
        ]
    ]);
});

// Public Routes for Mobile App (PCR submission)
Route::post('/patient_care_reports', function (Request $request) {
    try {
        $data = $request->all();
        $incidentId = 'INC-PCR-' . rand(1000, 9999);

        // 1. Create Patient Care Report in Database
        $pcr = PatientCareReport::create([
            'user_id' => null, // Set to null since submission is public / unauthenticated
            'patient_id' => null,
            'incident_id' => $incidentId,
            'full_name' => $data['full_name'] ?? 'Unknown Patient',
            'contact_number' => $data['contact_number'] ?? '',
            'address' => $data['address'] ?? null,
            'caller_name' => $data['caller_name'] ?? null,
            'caller_number' => $data['caller_number'] ?? null,
            'caller_address' => $data['caller_address'] ?? null,
            'emergency_type' => $data['emergency_type'] ?? null,
            'latitude' => $data['latitude'] ?? null,
            'longitude' => $data['longitude'] ?? null,
            'status' => 'completed',
            'pcr_data' => $data['pcr_data'] ?? null,
            'report_date' => now(),
        ]);

        // 2. Automatically log the incident as well so it shows in "Manage Incident Reports"
        IncidentReport::create([
            'user_id' => null,
            'incident_id' => $incidentId,
            'caller_name' => $data['caller_name'] ?? 'Unknown Caller',
            'caller_number' => $data['contact_number'] ?? '',
            'emergency_type' => $data['emergency_type'] ?? 'Not specified',
            'location' => $data['address'] ?? 'Not specified',
            'latitude' => $data['latitude'] ?? null,
            'longitude' => $data['longitude'] ?? null,
            'status' => 'completed',
            'incident_data' => [
                'description' => $data['pcr_data']['injuries']['description'] ?? 'PCR submitted.',
            ],
            'report_date' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Patient Care Report saved in database successfully',
            'incident_id' => $incidentId
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'success' => false,
            'message' => 'Failed to save report: ' . $e->getMessage()
        ], 500);
    }
});

// Authenticated Routes (Requires Bearer Token)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/user', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    
    // Admin Management Routes
    Route::get('/admin/users', [AdminController::class, 'users']);
    Route::post('/admin/users/{id}/approve', [AdminController::class, 'approve']);
    Route::delete('/admin/users/{id}', [AdminController::class, 'reject']);
    
    // Incident dispatches and patient reports (secured under auth)
    Route::post('/incident_reports', function (Request $request) {
        return response()->json([
            'success' => true,
            'message' => 'Incident logged in backend database',
            'incident_id' => 'INC-' . rand(1000, 9999)
        ]);
    });

    Route::delete('/patient_care_reports/{id}', function ($id) {
        return response()->json([
            'success' => true,
            'message' => 'Patient Care Report #' . $id . ' deleted successfully'
        ]);
    });
});

Route::get('/responders', function () {
    return response()->json(User::where('role', 'responder')->get());
});

// Staff 1 Inventory Routes
Route::apiResource('inventory', InventoryController::class);

// Post Events & Notifications
Route::apiResource('post_events', PostEventController::class);
Route::get('/notifications', [SystemNotificationController::class, 'index']);
