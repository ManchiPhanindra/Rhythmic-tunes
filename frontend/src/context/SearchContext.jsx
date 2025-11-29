import React, { createContext, useContext, useState } from 'react';

const SearchContext = createContext();

export function SearchProvider({ children }) {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [lastSearchTerm, setLastSearchTermState] = useState(() => {
        return localStorage.getItem('lastSearchTerm') || '';
    });

    const setLastSearchTerm = (term) => {
        setLastSearchTermState(term);
        localStorage.setItem('lastSearchTerm', term);
    };

    const clearSearch = () => {
        setQuery('');
        setResults([]);
        setRecommendations([]);
        setLastSearchTerm('');
        localStorage.removeItem('lastSearchTerm');
    };

    return (
        <SearchContext.Provider value={{
            query,
            setQuery,
            results,
            setResults,
            recommendations,
            setRecommendations,
            lastSearchTerm,
            setLastSearchTerm,
            clearSearch
        }}>
            {children}
        </SearchContext.Provider>
    );
}

export function useSearch() {
    return useContext(SearchContext);
}
