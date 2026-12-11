<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use App\Models\StaffAvailability;
use Illuminate\Http\Request;
use Illuminate\Validation\Validator;

class StaffAvailabilityController extends Controller
{
    // List all availability records for a staff member
    public function index($staffId)
    {
        $staff = Staff::findOrFail($staffId);

        $availabilities = $staff->availabilities()
            ->orderBy('day_of_week')
            ->orderBy('start_time')
            ->paginate(15);

        return response()->json($availabilities);
    }

    // Create an availability record
    public function store(Request $request, $staffId)
    {
        $staff = Staff::findOrFail($staffId);

        $validated = $request->validate([
            'day_of_week' => 'nullable|integer|between:1,7',
            'start_time' => 'nullable|date_format:H:i',
            'end_time' => 'nullable|date_format:H:i',
            'is_available' => 'required|boolean',
            'reason' => 'nullable|string',
            'effective_from' => 'nullable|date',
            'effective_until' => 'nullable|date|after_or_equal:effective_from',
            'notes' => 'nullable|string',
        ]);

        $this->validateAvailability($validated);

        $availability = $staff->availabilities()->create($validated);

        return response()->json([
            'message' => 'Staff availability created successfully.',
            'availability' => $availability,
        ], 201);
    }

    // View one availability record
    public function show($staffId, $availabilityId)
    {
        $staff = Staff::findOrFail($staffId);

        $availability = $staff->availabilities()
            ->findOrFail($availabilityId);

        return response()->json($availability);
    }

    // Update an availability record
    public function update(
        Request $request,
        $staffId,
        $availabilityId
    ) {
        $staff = Staff::findOrFail($staffId);

        $availability = $staff->availabilities()
            ->findOrFail($availabilityId);

        $validated = $request->validate([
            'day_of_week' => 'sometimes|nullable|integer|between:1,7',
            'start_time' => 'sometimes|nullable|date_format:H:i',
            'end_time' => 'sometimes|nullable|date_format:H:i',
            'is_available' => 'sometimes|required|boolean',
            'reason' => 'nullable|string',
            'effective_from' => 'nullable|date',
            'effective_until' => 'nullable|date|after_or_equal:effective_from',
            'notes' => 'nullable|string',
        ]);

        $this->validateAvailability(
            array_merge($availability->toArray(), $validated)
        );

        $availability->update($validated);

        return response()->json([
            'message' => 'Staff availability updated successfully.',
            'availability' => $availability->fresh(),
        ]);
    }

    // Delete an availability record
    public function destroy($staffId, $availabilityId)
    {
        $staff = Staff::findOrFail($staffId);

        $availability = $staff->availabilities()
            ->findOrFail($availabilityId);

        $availability->delete();

        return response()->json([
            'message' => 'Staff availability deleted successfully.',
        ]);
    }

    // Validate weekly and full-day availability rules
    private function validateAvailability(array $data): void
    {
        $validator = validator($data, [
            'day_of_week' => 'nullable|integer|between:1,7',
            'start_time' => 'nullable|date_format:H:i',
            'end_time' => 'nullable|date_format:H:i',
            'is_available' => 'required|boolean',
        ]);

        $validator->after(function (Validator $validator) use ($data) {
            $day = $data['day_of_week'] ?? null;
            $start = $data['start_time'] ?? null;
            $end = $data['end_time'] ?? null;
            $isAvailable = (bool) ($data['is_available'] ?? true);

            if ($isAvailable && ($day === null || $start === null || $end === null)) {
                $validator->errors()->add(
                    'availability',
                    'Available schedules require a day, start time and end time.'
                );
            }

            if ($start !== null && $end !== null && $start >= $end) {
                $validator->errors()->add(
                    'end_time',
                    'End time must be later than start time.'
                );
            }

            if (!$isAvailable && $start !== null && $end === null) {
                $validator->errors()->add(
                    'end_time',
                    'Provide both times or leave both empty for a full-day unavailability.'
                );
            }

            if (!$isAvailable && $start === null && $end !== null) {
                $validator->errors()->add(
                    'start_time',
                    'Provide both times or leave both empty for a full-day unavailability.'
                );
            }
        });

        $validator->validate();
    }
}

