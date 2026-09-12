<?php

namespace App\Repositories\Base;

use Illuminate\Contracts\Pagination\LengthAwarePaginator;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\Eloquent\Model;

abstract class BaseRepository implements BaseRepositoryInterface
{
    public function __construct(protected Model $model) {}

    public function all(array $columns = ['*']): Collection
    {
        return $this->model->all($columns);
    }

    public function paginate(int $perPage = 10, array $columns = ['*']): LengthAwarePaginator
    {
        return $this->model->paginate($this->normalizePerPage($perPage), $columns);
    }

    public function find(int|string $id, array $columns = ['*']): ?Model
    {
        return $this->model->find($id, $columns);
    }

    public function findOrFail(int|string $id, array $columns = ['*']): Model
    {
        return $this->model->findOrFail($id, $columns);
    }

    public function create(array $data): Model
    {
        return $this->model->create($data);
    }

    public function update(int|string|Model $record, array $data): bool
    {
        $instance = $record instanceof Model ? $record : $this->find($record);

        return $instance ? $instance->update($data) : false;
    }

    public function delete(int|string|Model $record): bool
    {
        $instance = $record instanceof Model ? $record : $this->find($record);

        return $instance ? (bool) $instance->delete() : false;
    }

    public function query(): Builder
    {
        return $this->model->query();
    }

    /**
     * Keep list endpoints from requesting unbounded result sets.
     */
    protected function normalizePerPage(int $perPage): int
    {
        return min(max($perPage, 1), 100);
    }
}
