<?php

namespace Database\Seeders;

use App\Models\User;
use App\Models\Patient;
use App\Models\IncidentReport;
use App\Models\InventoryItem;
use App\Models\PatientCareReport;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Create System Administrators
        $admin = User::create([
            'name' => 'System Administrator',
            'email' => 'admin@balansag.com',
            'password' => Hash::make('password123'),
            'role' => 'admin',
            'approved' => true,
        ]);

        // 2. Create Active Approved Responders
        $responder = User::create([
            'name' => 'John Doe (EMT)',
            'email' => 'john.doe@balansag.com',
            'password' => Hash::make('password123'),
            'role' => 'responder',
            'approved' => true,
        ]);

        // 3. Create Pending Responder Requests for Approval Testing
        User::create([
            'name' => 'Maria Clara',
            'email' => 'maria@balansag.com',
            'password' => Hash::make('password123'),
            'role' => 'responder',
            'approved' => false,
        ]);

        User::create([
            'name' => 'Mark Cruz',
            'email' => 'mark@balansag.com',
            'password' => Hash::make('password123'),
            'role' => 'responder',
            'approved' => false,
        ]);

        // 4. Create Registered Residents / Patients in Opol, Misamis Oriental
        $patient1 = Patient::create([
            'first_name' => 'Juan',
            'last_name' => 'Dela Cruz',
            'date_of_birth' => '1985-05-12',
            'gender' => 'male',
            'phone' => '+639500905679', // Matches mobile client simulator phone lookup exactly
            'address' => 'Purok 3, Barangay Poblacion, Opol, Misamis Oriental',
            'emergency_contact_name' => 'Roberto Dela Cruz',
            'emergency_contact_phone' => '0917-888-9999',
            'medical_notes' => 'Known allergic reaction to penicillin. History of asthma.',
        ]);

        $patient2 = Patient::create([
            'first_name' => 'Maria',
            'last_name' => 'Santos',
            'date_of_birth' => '1990-08-20',
            'gender' => 'female',
            'phone' => '+639123456789',
            'address' => 'Purok 5, Riverside, Opol, Misamis Oriental',
            'emergency_contact_name' => 'Pedro Santos',
            'emergency_contact_phone' => '0912-345-6788',
            'medical_notes' => 'Type O+ blood. No known drug allergies.',
        ]);

        $patient3 = Patient::create([
            'first_name' => 'Elena',
            'last_name' => 'Reyes',
            'date_of_birth' => '2001-11-30',
            'gender' => 'female',
            'phone' => '+639061112222',
            'address' => 'Purok 1, Taboc, Opol, Misamis Oriental',
            'emergency_contact_name' => 'Luz Reyes',
            'emergency_contact_phone' => '0906-111-2223',
            'medical_notes' => 'No medical conditions noted.',
        ]);

        // 5. Create Incident Reports with accurate coordinates inside Opol Municipal Bounds
        // Opol Coordinates Reference: Latitude 8.5200 - 8.5300 | Longitude 124.5700 - 124.5800
        $incident1 = IncidentReport::create([
            'user_id' => $responder->id,
            'incident_id' => 'INC-1001',
            'caller_name' => 'Roberto Dela Cruz',
            'caller_number' => '+639500905679',
            'emergency_type' => 'Heart attack',
            'location' => 'Purok 3, Barangay Poblacion, Opol, Misamis Oriental',
            'latitude' => 8.51900000,
            'longitude' => 124.57650000,
            'status' => 'completed',
            'incident_data' => [
                'description' => 'Patient complaining of severe chest pain and breathlessness. Conscious.',
            ],
            'report_date' => now()->subHours(5),
        ]);

        $incident2 = IncidentReport::create([
            'user_id' => $responder->id,
            'incident_id' => 'INC-1002',
            'caller_name' => 'Pedro Santos',
            'caller_number' => '+639123456789',
            'emergency_type' => 'Severe bleeding',
            'location' => 'Purok 5, Riverside, Opol, Misamis Oriental',
            'latitude' => 8.52050000,
            'longitude' => 124.57900000,
            'status' => 'completed',
            'incident_data' => [
                'description' => 'Motorcycle slide. Victim has visible lacerations on head and arm.',
            ],
            'report_date' => now()->subHours(2),
        ]);

        $incident3 = IncidentReport::create([
            'user_id' => null, // Not yet claimed by a responder
            'incident_id' => 'INC-1003',
            'caller_name' => 'Luz Reyes',
            'caller_number' => '+639061112222',
            'emergency_type' => 'Difficulty breathing',
            'location' => 'Purok 1, Taboc, Opol, Misamis Oriental',
            'latitude' => 8.51300000,
            'longitude' => 124.56800000,
            'status' => 'pending',
            'incident_data' => [
                'description' => 'Elderly female struggling to catch breath. Oxygen needed.',
            ],
            'report_date' => now()->subMinutes(30),
        ]);

        $incident4 = IncidentReport::create([
            'user_id' => $responder->id,
            'incident_id' => 'INC-1004',
            'caller_name' => 'Unknown Bystander',
            'caller_number' => '+639998887777',
            'emergency_type' => 'Stroke',
            'location' => 'Zone 2, Barangay Barra, Opol, Misamis Oriental',
            'latitude' => 8.51050000,
            'longitude' => 124.60100000,
            'status' => 'active',
            'incident_data' => [
                'description' => 'Elderly male collapsed on side of the road. Slurred speech.',
            ],
            'report_date' => now()->subMinutes(15),
        ]);

        // 6. Create Patient Care Reports (PCRs) with complete diagnostic metadata
        PatientCareReport::create([
            'user_id' => $responder->id,
            'patient_id' => $patient1->id,
            'incident_id' => 'INC-PCR-1001',
            'full_name' => 'Juan Dela Cruz',
            'contact_number' => '+639500905679',
            'address' => 'Purok 3, Barangay Poblacion, Opol, Misamis Oriental',
            'caller_name' => 'Roberto Dela Cruz',
            'caller_number' => '+639500905679',
            'caller_address' => 'Purok 3, Barangay Poblacion, Opol, Misamis Oriental',
            'emergency_type' => 'Heart attack',
            'latitude' => 8.51900000,
            'longitude' => 124.57650000,
            'status' => 'completed',
            'report_date' => now()->subHours(5),
            'pcr_data' => [
                'personal' => [
                    'full_name' => 'Juan Dela Cruz',
                    'caller_name' => 'Roberto Dela Cruz',
                    'emergency_type' => 'Heart attack',
                    'age' => '41',
                    'gender' => 'Male',
                    'birthdate' => '1985-05-12',
                    'civil_status' => 'Married',
                    'contact_number' => '+639500905679',
                    'address' => 'Purok 3, Barangay Poblacion, Opol, Misamis Oriental',
                    'nationality' => 'Filipino',
                    'blood_type' => 'A+',
                ],
                'dispatch_info' => [
                    'caller_name' => 'Roberto Dela Cruz',
                    'caller_phone' => '+639500905679',
                    'caller_address' => 'Purok 3, Barangay Poblacion, Opol, Misamis Oriental',
                    'emergency_type' => 'Heart attack',
                    'is_registered' => true,
                    'gps_enabled' => true,
                    'is_near_accident' => true,
                ],
                'medical' => [
                    'consciousness' => 'Conscious',
                    'breathing' => 'Normal',
                    'pulse_rate' => '94',
                    'blood_pressure' => '140/90',
                    'temperature' => '36.6',
                    'oxygen' => '95',
                ],
                'injuries' => [
                    'head_injury' => false,
                    'arm_fracture' => false,
                    'chest_pain' => true,
                    'burns' => false,
                    'bleeding' => false,
                    'unconscious' => false,
                    'description' => 'Patient complained of acute radiating chest pain and numbness in the left arm.',
                ],
                'treatment' => [
                    'bandaging' => false,
                    'oxygen_support' => true,
                    'immobilization' => false,
                    'notes' => 'Administered low-flow oxygen therapy support. Patient vitals stabilized before transport.',
                ],
                'transport' => [
                    'to' => 'Capitol University Medical Center',
                    'arrival_time' => '10:45 AM',
                    'condition' => 'Stable',
                    'notes' => 'Patient safely transferred to emergency room staff.',
                ],
                'signatures' => [
                    'responder' => 'John Doe, EMT',
                    'receiving_staff' => 'Nurse Ramos',
                    'datetime' => 'May 30, 2026 10:50 AM',
                ],
            ],
        ]);

        PatientCareReport::create([
            'user_id' => $responder->id,
            'patient_id' => $patient2->id,
            'incident_id' => 'INC-PCR-1002',
            'full_name' => 'Maria Santos',
            'contact_number' => '+639123456789',
            'address' => 'Purok 5, Riverside, Opol, Misamis Oriental',
            'caller_name' => 'Pedro Santos',
            'caller_number' => '+639123456789',
            'caller_address' => 'Purok 5, Riverside, Opol, Misamis Oriental',
            'emergency_type' => 'Severe bleeding',
            'latitude' => 8.52050000,
            'longitude' => 124.57900000,
            'status' => 'completed',
            'report_date' => now()->subHours(2),
            'pcr_data' => [
                'personal' => [
                    'full_name' => 'Maria Santos',
                    'caller_name' => 'Pedro Santos',
                    'emergency_type' => 'Severe bleeding',
                    'age' => '35',
                    'gender' => 'Female',
                    'birthdate' => '1990-08-20',
                    'civil_status' => 'Married',
                    'contact_number' => '+639123456789',
                    'address' => 'Purok 5, Riverside, Opol, Misamis Oriental',
                    'nationality' => 'Filipino',
                    'blood_type' => 'O+',
                ],
                'dispatch_info' => [
                    'caller_name' => 'Pedro Santos',
                    'caller_phone' => '+639123456789',
                    'caller_address' => 'Purok 5, Riverside, Opol, Misamis Oriental',
                    'emergency_type' => 'Severe bleeding',
                    'is_registered' => true,
                    'gps_enabled' => true,
                    'is_near_accident' => false,
                ],
                'medical' => [
                    'consciousness' => 'Conscious',
                    'breathing' => 'Normal',
                    'pulse_rate' => '88',
                    'blood_pressure' => '120/80',
                    'temperature' => '36.8',
                    'oxygen' => '98',
                ],
                'injuries' => [
                    'head_injury' => true,
                    'arm_fracture' => true,
                    'chest_pain' => false,
                    'burns' => false,
                    'bleeding' => true,
                    'unconscious' => false,
                    'description' => 'Laceration on right forehead with mild hemorrhage. Suspected fracture of the left radius bone.',
                ],
                'treatment' => [
                    'bandaging' => true,
                    'oxygen_support' => false,
                    'immobilization' => true,
                    'notes' => 'Wound cleaned and sterile dressing applied. Rigid splint secured on left arm to immobilize fracture.',
                ],
                'transport' => [
                    'to' => 'Northern Mindanao Medical Center',
                    'arrival_time' => '1:10 PM',
                    'condition' => 'Stable',
                    'notes' => 'Patient kept calm during transfer. Vitals checked every 5 mins.',
                ],
                'signatures' => [
                    'responder' => 'John Doe, EMT',
                    'receiving_staff' => 'Nurse Ramos',
                    'datetime' => 'May 30, 2026 1:15 PM',
                ],
            ],
        ]);
        // 7. Create Inventory Items for Staff 1 Dashboard
        InventoryItem::create([
            'name' => 'First Aid Kits (Standard)',
            'category' => 'Medical Supplies',
            'quantity' => 15,
            'threshold' => 20,
            'status' => 'Low Stock'
        ]);

        InventoryItem::create([
            'name' => 'Portable Oxygen Cylinders',
            'category' => 'Equipment',
            'quantity' => 8,
            'threshold' => 10,
            'status' => 'Low Stock'
        ]);

        InventoryItem::create([
            'name' => 'Ambulance Unit A',
            'category' => 'Vehicles',
            'quantity' => 1,
            'threshold' => 1,
            'status' => 'Available'
        ]);

        InventoryItem::create([
            'name' => 'Bandages (Box)',
            'category' => 'Medical Supplies',
            'quantity' => 50,
            'threshold' => 10,
            'status' => 'Available'
        ]);
    }
}
