<?php

namespace App\Http\Controllers;

use App\Http\Resources\CustomerResource;
use App\Repositories\Customer\CustomerRepositoryInterface;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomerController extends Controller
{
    public function __construct(
        private readonly CustomerRepositoryInterface $customerRepo
    ) {}

    public function index(Request $request): Response
    {
        $search = $request->string('search')->toString() ?: null;
        $perPage = (int) $request->input('per_page', 10);

        $customers = $this->customerRepo->paginateCustomers($perPage, $search);

        return Inertia::render('customers/index', [
            'customers' => CustomerResource::collection($customers),
            'filters' => [
                'search' => $search,
            ],
        ]);
    }
}
