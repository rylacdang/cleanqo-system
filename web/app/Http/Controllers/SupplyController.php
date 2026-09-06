<?php

namespace App\Http\Controllers;

use App\Enums\SupplyCategory;
use App\Http\Requests\Supply\StoreSupplyRequest;
use App\Http\Requests\Supply\UpdateSupplyRequest;
use App\Http\Resources\SupplyResource;
use App\Models\Supply;
use App\Repositories\Supply\SupplyRepositoryInterface;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;
use Inertia\Response;

class SupplyController extends Controller
{
    public function __construct(
        private readonly SupplyRepositoryInterface $supplyRepo
    ) {}

    /**
     * Display a listing of inventory supplies.
     */
    public function index(Request $request): Response
    {
        Gate::authorize('viewAny', Supply::class);

        $search = $request->string('search')->toString() ?: null;
        $category = $request->string('category')->toString() ?: null;
        $status = $request->string('status')->toString() ?: null;
        $perPage = (int) $request->input('per_page', 10);

        $supplies = $this->supplyRepo->paginateSupplies($perPage, $search, $category, $status);

        return Inertia::render('supplies/index', [
            'supplies' => SupplyResource::collection($supplies),
            'categories' => array_map(fn (SupplyCategory $cat) => [
                'value' => $cat->value,
                'label' => $cat->label(),
            ], SupplyCategory::cases()),
            'metrics' => [
                'low_stock_count' => $this->supplyRepo->getLowStockCount(),
                'out_of_stock_count' => $this->supplyRepo->getOutOfStockCount(),
            ],
            'filters' => [
                'search' => $search,
                'category' => $category,
                'status' => $status,
            ],
        ]);
    }

    /**
     * Store a newly created supply item in storage.
     */
    public function store(StoreSupplyRequest $request): RedirectResponse
    {
        Gate::authorize('create', Supply::class);

        $this->supplyRepo->create($request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Supply Created'),
            'description' => __('Inventory item has been added successfully.'),
        ]);

        return to_route('supplies.index');
    }

    /**
     * Update the specified supply item in storage.
     */
    public function update(UpdateSupplyRequest $request, Supply $supply): RedirectResponse
    {
        Gate::authorize('update', $supply);

        $this->supplyRepo->update($supply, $request->validated());

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Supply Updated'),
            'description' => __('Inventory item details have been updated.'),
        ]);

        return to_route('supplies.index');
    }

    /**
     * Remove the specified supply item from storage.
     */
    public function destroy(Supply $supply): RedirectResponse
    {
        Gate::authorize('delete', $supply);

        $this->supplyRepo->delete($supply);

        Inertia::flash('toast', [
            'type' => 'success',
            'title' => __('Supply Deleted'),
            'description' => __('Inventory item has been removed.'),
        ]);

        return to_route('supplies.index');
    }
}
