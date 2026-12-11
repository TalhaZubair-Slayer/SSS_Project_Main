<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Site;
use App\Models\SiteContact;
use Illuminate\Http\Request;

class SiteContactController extends Controller
{
    public function index(Site $site)
    {
        return response()->json(
            $site->contacts()->latest()->paginate(15)
        );
    }

    public function store(Request $request, Site $site)
    {
        $validated = $request->validate([
            'first_name' => ['required', 'string', 'max:255'],
            'last_name' => ['nullable', 'string', 'max:255'],
            'job_title' => ['nullable', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:30'],
            'email' => ['nullable', 'email', 'max:255'],
            'notes' => ['nullable', 'string'],
        ]);

        $contact = $site->contacts()->create($validated);

        return response()->json([
            'message' => 'Site contact created successfully.',
            'data' => $contact,
        ], 201);
    }

    public function show(Site $site, SiteContact $contact)
    {
        $contact = $site->contacts()->findOrFail($contact->id);

        return response()->json(['data' => $contact]);
    }

    public function update(Request $request, Site $site, SiteContact $contact)
    {
        $contact = $site->contacts()->findOrFail($contact->id);

        $validated = $request->validate([
            'first_name' => ['sometimes', 'required', 'string', 'max:255'],
            'last_name' => ['sometimes', 'nullable', 'string', 'max:255'],
            'job_title' => ['sometimes', 'nullable', 'string', 'max:255'],
            'phone' => ['sometimes', 'nullable', 'string', 'max:30'],
            'email' => ['sometimes', 'nullable', 'email', 'max:255'],
            'notes' => ['sometimes', 'nullable', 'string'],
        ]);

        $contact->update($validated);

        return response()->json([
            'message' => 'Site contact updated successfully.',
            'data' => $contact->fresh(),
        ]);
    }

    public function destroy(Site $site, SiteContact $contact)
    {
        $contact = $site->contacts()->findOrFail($contact->id);
        $contact->delete();

        return response()->json([
            'message' => 'Site contact deleted successfully.',
        ]);
    }
}
