import React, { useEffect, useState } from 'react';
import client, { errorText } from '../../api/axiosClient';
import { Alert } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import Page, { Empty, Loading, photo, rupees } from '../../components/Page';

export default function SellerProductList() {
    const [products, setProducts] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchProducts = async () => {
            try {
                const res = await client.get(
                    '/api/seller/products/'
                );
                setProducts(res.data);
            } catch (err) {
                setError(errorText(err, 'Could not load your products.'));
            } finally {
                setLoading(false);
            }
        };
        fetchProducts();
    }, []);

    const remove = async prod => {
        if (!window.confirm(`Delete "${prod.name}"? This can't be undone.`)) return;
        try {
            await client.delete(`/api/products/products/${prod.id}/`);
            setProducts(list => list.filter(p => p.id !== prod.id));
        } catch (err) {
            setError(errorText(err));
        }
    };

    return (
        <Page
            title="Your products"
            actions={<Link to="/seller/new" className="km-btn km-btn--gold">Add a product</Link>}
        >
            {error && <Alert variant="danger">{error}</Alert>}
            {loading && <Loading />}
            {products?.length === 0 && (
                <Empty title="You have no products yet" to="/seller/new" action="Add your first product">
                    Products you add appear in the shop straight away.
                </Empty>
            )}
            {products?.length > 0 && (
                <div className="km-panel">
                    {products.map(p => (
                        <div className="km-row" key={p.id}>
                            <img className="km-row-photo" src={photo(p.images?.[0], 200)} alt="" />
                            <div className="km-row-main">
                                <Link to={`/products/${p.id}`}>{p.name}</Link>
                                <div className="km-price">{rupees(p.price)}</div>
                            </div>
                            <div className="km-row-side">
                                {p.spin_frames?.length > 0 && <span className="km-tag">360° view</span>}
                                <span className={`km-tag ${p.stock > 0 && p.available ? '' : 'km-tag--bad'}`}>
                                    {!p.available ? 'Hidden' : p.stock > 0 ? `${p.stock} in stock` : 'Out of stock'}
                                </span>
                                <Link to={`/seller/${p.id}/edit`} className="km-btn km-btn--line km-btn--small">Edit</Link>
                                <button type="button" className="km-link" onClick={() => remove(p)}>Delete</button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </Page>
    );
}
