import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from 'react-bootstrap';
import client, { errorText, isLoggedIn } from '../api/axiosClient';
import { CartContext } from '../context/CartContext';
import Page, { Empty, Loading, photo, rupees } from '../components/Page';

export default function Wishlist() {
    const { cart, addToCart } = useContext(CartContext);
    const [products, setProducts] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isLoggedIn()) return;
        client.get('/api/usersdata/wishlist/')
            .then(res => setProducts(res.data))
            .catch(err => setError(errorText(err, "Your wishlist didn't load. Please refresh the page.")));
    }, []);

    const remove = product => {
        setError('');
        client.post('/api/usersdata/wishlist/remove_product/', { product_id: product.id })
            .then(() => setProducts(list => list.filter(p => p.id !== product.id)))
            .catch(err => setError(errorText(err)));
    };

    return (
        <Page title="Your wishlist">
            {error && <Alert variant="danger">{error}</Alert>}
            {!isLoggedIn() && <Empty title="Log in to see your wishlist" to="/login" action="Log in">Saved items are kept with your account.</Empty>}
            {isLoggedIn() && !products && !error && <Loading />}
            {products?.length === 0 && (
                <Empty title="Nothing saved yet" to="/products" action="Browse products">Press “Add to wishlist” on any product to keep it here.</Empty>
            )}
            {products?.length > 0 && (
                <div className="km-panel">
                    {products.map(p => {
                        const inCart = cart.some(item => item.productId === p.id);
                        const inStock = p.available && p.stock > 0;
                        return (
                            <div className="km-row" key={p.id}>
                                <img className="km-row-photo" src={photo(p.images?.[0], 200)} alt="" />
                                <div className="km-row-main">
                                    <Link to={`/products/${p.id}`}>{p.name}</Link>
                                    <div className="km-price">{rupees(p.price)}</div>
                                    {!inStock && <small>Out of stock</small>}
                                </div>
                                <div className="km-row-side">
                                    {inCart ? <Link to="/cart" className="km-btn km-btn--small">Go to cart</Link> : (
                                        <button
                                            type="button" className="km-btn km-btn--small" disabled={!inStock}
                                            onClick={() => addToCart({ productId: p.id, name: p.name, price: p.price, image: p.images?.[0] })}
                                        >Add to cart</button>
                                    )}
                                    <button type="button" className="km-link" onClick={() => remove(p)}>Remove</button>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </Page>
    );
}
