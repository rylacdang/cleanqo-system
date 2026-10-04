<?php

namespace App\Http\Controllers;

use App\Http\Resources\CustomerResource;
use App\Repositories\User\UserRepositoryInterface;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function __construct(
        private readonly UserRepositoryInterface $userRepo
    ) {}

    /**
     * Display the registered customer directory.
     */
    public function __invoke(Request $request): Response
    {
        $search = $request->string('search')->toString() ?: null;
        $perPage = (int) $request->input('per_page', 10);

        $customers = $this->userRepo->paginateCustomers($perPage, $search);

        return Inertia::render('customers/index', [
            'customers' => CustomerResource::collection($customers),
            'filters' => [
                'search' => $search,
            ],
        ]);
    }
}
