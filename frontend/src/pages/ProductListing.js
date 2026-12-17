// src/pages/ProductListing.js

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Form, Offcanvas } from 'react-bootstrap';
import client from '../api/axiosClient';
import Page, { Empty, Loading } from '../components/Page';
import ProductCard from '../components/ProductCard';

const SHORTCUTS = { handloom: 'Handloom collection', gift: 'Gift ideas' };

export default function ProductListing() {
    // The URL is the only place filters are kept, so links, the back button,
    // sorting and the filter panel can never disagree.
    const [params, setParams] = useSearchParams();

    const [products, setProducts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    // Choices in the filter panel, used only when "Apply" is pressed
    const [tempCategory, setTempCategory] = useState('');
    const [tempMin, setTempMin] = useState('');
    const [tempMax, setTempMax] = useState('');
    const [tempAvail, setTempAvail] = useState(false);
    const [tempTags, setTempTags] = useState([]);
    const [showFilters, setShowFilters] = useState(false);

    const [categories, setCategories] = useState([]);
    const [availableTags, setAvailableTags] = useState([]);

    useEffect(() => {
        client.get('/api/products/categories/').then(res => setCategories(res.data)).catch(() => {});
        client.get('/api/products/products/tags/').then(res => setAvailableTags(res.data)).catch(() => {});
    }, []);

    useEffect(() => {
        let current = true;
        setLoading(true);
        setError(null);
        client.get('/api/products/products/', { params: Object.fromEntries(params) })
            .then(res => current && setProducts(res.data))
            .catch(() => current && setError('Failed to load products'))
            .finally(() => current && setLoading(false));
        return () => { current = false; };
    }, [params]);

    const openPanel = () => {
        setTempCategory(params.get('category') || '');
        setTempMin(params.get('min_price') || '');
        setTempMax(params.get('max_price') || '');
        setTempAvail(params.get('available') === 'true');
        setTempTags((params.get('tags') || '').split(',').filter(Boolean));
        setShowFilters(true);
    };

    // Changes some filters and keeps the rest (empty value = remove)
    const updateParams = changes => {
        const next = new URLSearchParams(params);
        Object.entries(changes).forEach(([key, value]) => (value ? next.set(key, value) : next.delete(key)));
        setParams(next);
    };
    const setSort = value => updateParams({ sort: value });

    const applyFilters = () => {
        updateParams({
            category: tempCategory,
            min_price: tempMin,
            max_price: tempMax,
            available: tempAvail ? 'true' : '',
            tags: tempTags.join(','),
        });
        setShowFilters(false);
    };

    const clearFilters = () => {
        setTempCategory('');
        setTempMin('');
        setTempMax('');
        setTempAvail(false);
        setTempTags([]);
    };

    // Numeric‐only input enforcement
    const handleTempMin = e => {
        if (/^\d*$/.test(e.target.value)) setTempMin(e.target.value);
    };
    const handleTempMax = e => {
        if (/^\d*$/.test(e.target.value)) setTempMax(e.target.value);
    };

    // Toggle a tag in Offcanvas
    const handleTagToggle = tag => {
        setTempTags(prev =>
            prev.includes(tag) ? prev.filter(t => t !== tag) : [...prev, tag]
        );
    };

    const category = params.get('category') || '';
    const search = params.get('q');
    const title = search ? `Results for “${search}”`
        : SHORTCUTS[category] || category || 'Our handcrafted products';
    const filtersOn = ['min_price', 'max_price', 'available', 'tags'].filter(k => params.get(k)).length;

    return (
        <Page title={title} intro="Made by hand by artisans across Telangana.">
            <div className="km-toolbar">
                <div className="km-chips">
                    <button type="button" className="km-chip" aria-pressed={!category} onClick={() => updateParams({ category: '' })}>All</button>
                    {categories.map(c => (
                        <button
                            type="button" key={c.id} className="km-chip" aria-pressed={category === c.name}
                            onClick={() => updateParams({ category: c.name })}
                        >
                            {c.name}
                        </button>
                    ))}
                </div>
                <div className="km-tools">
                    <button type="button" className="km-btn km-btn--line" onClick={openPanel}>
                        Filters{filtersOn > 0 && ` (${filtersOn})`}
                    </button>
                    <Form.Select aria-label="Sort by" value={params.get('sort') || ''} onChange={e => setSort(e.target.value)}>
                        <option value="">Sort by</option>
                        <option value="price_asc">Price: low to high</option>
                        <option value="price_desc">Price: high to low</option>
                        <option value="new">Newest</option>
                    </Form.Select>
                </div>
            </div>

            <Offcanvas show={showFilters} onHide={() => setShowFilters(false)} placement="end">
                <Offcanvas.Header closeButton><Offcanvas.Title as="h2">Filters</Offcanvas.Title></Offcanvas.Header>
                <Offcanvas.Body className="km pt-0">
                    <Form.Group className="mb-4" controlId="filterCategory">
                        <Form.Label>Category</Form.Label>
                        <Form.Select value={tempCategory} onChange={e => setTempCategory(e.target.value)}>
                            <option value="">All</option>
                            {categories.map(c => <option key={c.id} value={c.name}>{c.name}</option>)}
                        </Form.Select>
                    </Form.Group>
                    <fieldset className="mb-4">
                        <legend className="form-label fs-6">Price in rupees</legend>
                        <div className="d-flex gap-2">
                            <Form.Control aria-label="Lowest price" inputMode="numeric" placeholder="From" value={tempMin} onChange={handleTempMin} />
                            <Form.Control aria-label="Highest price" inputMode="numeric" placeholder="To" value={tempMax} onChange={handleTempMax} />
                        </div>
                    </fieldset>
                    <Form.Check
                        className="mb-4" id="filterStock" label="Only show items in stock"
                        checked={tempAvail} onChange={e => setTempAvail(e.target.checked)}
                    />
                    <fieldset className="mb-4">
                        <legend className="form-label fs-6">Craft</legend>
                        {availableTags.map(tag => (
                            <Form.Check
                                key={tag} id={`tag-${tag}`} label={tag}
                                checked={tempTags.includes(tag)} onChange={() => handleTagToggle(tag)}
                            />
                        ))}
                    </fieldset>
                    <div className="d-flex gap-2">
                        <button type="button" className="km-btn flex-fill" onClick={applyFilters}>Show products</button>
                        <button type="button" className="km-btn km-btn--line" onClick={clearFilters}>Clear</button>
                    </div>
                </Offcanvas.Body>
            </Offcanvas>

            {loading && <Loading text="Loading products…" />}
            {!loading && error && (
                <Empty title="Products didn't load">Check that the backend is running, then refresh this page.</Empty>
            )}
            {!loading && !error && products.length === 0 && (
                <Empty title="Nothing matches" to="/products" action="Show all products">
                    Try a shorter search, or remove a filter.
                </Empty>
            )}
            {!loading && !error && products.length > 0 && (
                <>
                    <p className="km-muted">{products.length} {products.length === 1 ? 'product' : 'products'}</p>
                    <div className="km-grid">{products.map(p => <ProductCard key={p.id} product={p} />)}</div>
                </>
            )}
        </Page>
    );
}
