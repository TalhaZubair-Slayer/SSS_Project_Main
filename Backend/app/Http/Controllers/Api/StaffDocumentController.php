<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Staff;
use App\Models\StaffDocument;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;

class StaffDocumentController extends Controller
{
    public function index($staffId)
    {
        $staff = Staff::findOrFail($staffId);

        $documents = $staff->documents()
            ->with('verifier:id,name')
            ->latest()
            ->paginate(15);

        return response()->json($documents);
    }

    public function store(Request $request, $staffId)
    {
        $staff = Staff::findOrFail($staffId);

        $validated = $request->validate([
            'document_type' => 'required|string|max:50',
            'document_name' => 'required|string|max:255',
            'reference_number' => 'nullable|string|max:255',
            'issue_date' => 'nullable|date',
            'expiry_date' => 'nullable|date|after_or_equal:issue_date',
            'file' => 'required|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'notes' => 'nullable|string',
        ]);

        $path = $request->file('file')->store('staff-documents');

        $document = $staff->documents()->create([
            'document_type' => $validated['document_type'],
            'document_name' => $validated['document_name'],
            'reference_number' => $validated['reference_number'] ?? null,
            'issue_date' => $validated['issue_date'] ?? null,
            'expiry_date' => $validated['expiry_date'] ?? null,
            'file_path' => $path,
            'verification_status' => 'pending',
            'notes' => $validated['notes'] ?? null,
        ]);

        return response()->json([
            'message' => 'Staff document uploaded successfully.',
            'document' => $document,
        ], 201);
    }

    public function show($staffId, $documentId)
    {
        $staff = Staff::findOrFail($staffId);

        $document = $staff->documents()
            ->with('verifier:id,name')
            ->findOrFail($documentId);

        return response()->json($document);
    }

    public function update(Request $request, $staffId, $documentId)
    {
        $staff = Staff::findOrFail($staffId);
        $document = $staff->documents()->findOrFail($documentId);

        $validated = $request->validate([
            'document_type' => 'sometimes|required|string|max:50',
            'document_name' => 'sometimes|required|string|max:255',
            'reference_number' => 'nullable|string|max:255',
            'issue_date' => 'nullable|date',
            'expiry_date' => 'nullable|date|after_or_equal:issue_date',
            'file' => 'nullable|file|mimes:pdf,jpg,jpeg,png|max:10240',
            'notes' => 'nullable|string',
        ]);

        if ($request->hasFile('file')) {
            $newPath = $request->file('file')->store('staff-documents');

            Storage::disk('local')->delete($document->file_path);

            $validated['file_path'] = $newPath;
        }

        unset($validated['file']);

        $document->update($validated);

        return response()->json([
            'message' => 'Staff document updated successfully.',
            'document' => $document->fresh(),
        ]);
    }

    public function destroy($staffId, $documentId)
    {
        $staff = Staff::findOrFail($staffId);
        $document = $staff->documents()->findOrFail($documentId);

        Storage::disk('local')->delete($document->file_path);

        $document->delete();

        return response()->json([
            'message' => 'Staff document deleted successfully.',
        ]);
    }

    public function verify(Request $request, $staffId, $documentId)
    {
        
        $staff = Staff::findOrFail($staffId);
        $document = $staff->documents()->findOrFail($documentId);

        $validated = $request->validate([
            'verification_status' => 'required|in:verified,rejected',
        ]);

        $document->update([
            'verification_status' => $validated['verification_status'],
            'verified_by' => $request->user()->id,
            'verified_at' => now(),
        ]);

        return response()->json([
            'message' => 'Document verification updated successfully.',
            'document' => $document->load('verifier:id,name'),
        ]);
    }
}

