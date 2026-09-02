<?php

namespace App\Repositories\Base;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;

interface BaseRepositoryInterface
{
    /**
     * Retrieve all records.
     */
    public function all(array $columns = ['*']): Collection;

    /**
     * Paginate records.
     */
    public function paginate(int $perPage = 10, array $columns = ['*']): LengthAwarePaginator;

    /**
     * Find a record by its primary key.
     */
    public function find(int|string $id, array $columns = ['*']): ?Model;

    /**
     * Find a record by primary key or throw ModelNotFoundException.
     */
    public function findOrFail(int|string $id, array $columns = ['*']): Model;

    /**
     * Create a new record in the database.
     */
    public function create(array $data): Model;

    /**
     * Update an existing record by model instance or primary key.
     */
    public function update(int|string|Model $record, array $data): bool;

    /**
     * Delete an existing record by model instance or primary key.
     */
    public function delete(int|string|Model $record): bool;

    /**
     * Get a fresh query builder instance for the model.
     */
    public function query(): Builder;
}
