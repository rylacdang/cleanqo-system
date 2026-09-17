import { router } from '@inertiajs/react';
import { useCallback, useState } from 'react';

interface UseBookingFiltersOptions {
    initialStatus?: string | null;
    initialSearch?: string | null;
}

export function useBookingFilters({
    initialStatus,
    initialSearch,
}: UseBookingFiltersOptions = {}) {
    const [selectedTab, setSelectedTab] = useState<string>(
        initialStatus || 'all',
    );
    const [searchInput, setSearchInput] = useState<string>(initialSearch || '');
    const [appliedSearch, setAppliedSearch] = useState<string>(
        initialSearch || '',
    );

    const syncUrl = useCallback((tab: string, search: string) => {
        if (typeof window === 'undefined') return;

        const url = new URL(window.location.href);
        if (tab && tab !== 'all') {
            url.searchParams.set('status', tab);
        } else {
            url.searchParams.delete('status');
        }

        if (search && search.trim()) {
            url.searchParams.set('search', search.trim());
        } else {
            url.searchParams.delete('search');
        }

        window.history.replaceState({}, '', url.toString());
    }, []);

    const handleTabChange = useCallback(
        (tab: string) => {
            setSelectedTab(tab);
            syncUrl(tab, appliedSearch);

            router.get(
                window.location.pathname,
                {
                    status: tab !== 'all' ? tab : undefined,
                    search: appliedSearch || undefined,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                },
            );
        },
        [appliedSearch, syncUrl],
    );

    const handleSearchChange = useCallback(
        (value: string) => {
            setSearchInput(value);
            if (value.trim() === '') {
                setAppliedSearch('');
                syncUrl(selectedTab, '');
                router.get(
                    window.location.pathname,
                    {
                        status: selectedTab !== 'all' ? selectedTab : undefined,
                    },
                    {
                        preserveState: true,
                        preserveScroll: true,
                        replace: true,
                    },
                );
            }
        },
        [selectedTab, syncUrl],
    );

    const handleSearchSubmit = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            const trimmed = searchInput.trim();
            setAppliedSearch(trimmed);
            syncUrl(selectedTab, trimmed);

            router.get(
                window.location.pathname,
                {
                    status: selectedTab !== 'all' ? selectedTab : undefined,
                    search: trimmed || undefined,
                },
                {
                    preserveState: true,
                    preserveScroll: true,
                    replace: true,
                },
            );
        },
        [searchInput, selectedTab, syncUrl],
    );

    const handleClearSearch = useCallback(() => {
        setSearchInput('');
        setAppliedSearch('');
        syncUrl(selectedTab, '');
        router.get(
            window.location.pathname,
            {
                status: selectedTab !== 'all' ? selectedTab : undefined,
            },
            {
                preserveState: true,
                preserveScroll: true,
                replace: true,
            },
        );
    }, [selectedTab, syncUrl]);

    return {
        selectedTab,
        searchInput,
        appliedSearch,
        handleTabChange,
        handleSearchChange,
        handleSearchSubmit,
        handleClearSearch,
    };
}
