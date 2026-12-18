<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Concerns\BuildsTenants;
use Tests\TestCase;

class MemberApiTest extends TestCase
{
    use BuildsTenants, RefreshDatabase;

    public function test_a_member_can_list_the_workspace_members_with_roles(): void
    {
        $alice = User::factory()->create(['name' => 'Alice']);
        $carol = User::factory()->create(['name' => 'Carol']);
        $workspace = $this->createWorkspace($alice);
        $this->addMember($workspace, $carol);
        Sanctum::actingAs($carol);

        $this->getJson("/api/workspaces/{$workspace->id}/members")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.name', 'Alice')
            ->assertJsonPath('data.0.role', 'owner')
            ->assertJsonPath('data.1.name', 'Carol')
            ->assertJsonPath('data.1.role', 'member');
    }

    public function test_members_of_other_workspaces_are_not_listed(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $workspaceA = $this->createWorkspace($alice, 'Company A');
        $this->createWorkspace($bob, 'Company B');
        Sanctum::actingAs($alice);

        $this->getJson("/api/workspaces/{$workspaceA->id}/members")
            ->assertOk()
            ->assertJsonCount(1, 'data');
    }

    public function test_an_outsider_gets_404_for_another_tenants_members(): void
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $workspace = $this->createWorkspace($alice);
        Sanctum::actingAs($bob);

        $this->getJson("/api/workspaces/{$workspace->id}/members")->assertNotFound();
    }
}
