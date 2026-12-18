<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Workspace;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\Gate;

class MemberController extends Controller
{
    /**
     * Members of a workspace with their roles, sorted by name.
     */
    public function index(Workspace $workspace): JsonResponse
    {
        Gate::authorize('view', $workspace);

        $members = $workspace->members()
            ->orderBy('users.name')
            ->get()
            ->map(fn($member) => [
                'id'    => $member->id,
                'name'  => $member->name,
                'email' => $member->email,
                'role'  => $member->pivot->role,
            ]);

        return response()->json(['data' => $members]);
    }
}
