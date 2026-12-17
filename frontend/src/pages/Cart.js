import React, { useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CartContext } from '../context/CartContext';
import Page, { Empty, photo, Quantity, rupees } from '../components/Page';

export default function Cart() {
    const { cart, updateQuantity, removeFromCart } = useContext(CartContext);
    const navigate = useNavigate();
    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const pieces = cart.reduce((sum, item) => sum + item.quantity, 0);

    return (
        <Page title="Your cart">
            {cart.length === 0 ? (
                <Empty title="Your cart is empty" to="/products" action="Browse products">
                    Find something handmade, and it will wait for you here.
                </Empty>
            ) : (
                <div className="km-split">
                    <div className="km-panel">
                        {cart.map(({ productId, name, price, quantity, image }) => (
                            <div className="km-row" key={productId}>
                                <img className="km-row-photo" src={photo(image, 200)} alt="" />
                                <div className="km-row-main">
                                    <Link to={`/products/${productId}`}>{name}</Link>
                                    <div className="km-muted">{rupees(price)} each</div>
                                </div>
                                <div className="km-row-side">
                                    <Quantity value={quantity} onChange={n => updateQuantity(productId, n)} />
                                    <span className="km-price">{rupees(price * quantity)}</span>
                                    <button type="button" className="km-link" onClick={() => removeFromCart(productId)}>Remove</button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <aside className="km-panel km-sticky m-0">
                        <h2>Summary</h2>
                        <div className="km-sum"><span>{pieces} {pieces === 1 ? 'item' : 'items'}</span><span>{rupees(total)}</span></div>
                        <div className="km-sum km-sum--total"><span>Total</span><span>{rupees(total)}</span></div>
                        <button type="button" className="km-btn km-btn--wide mt-3" onClick={() => navigate('/checkout')}>Proceed to checkout</button>
                    </aside>
                </div>
            )}
        </Page>
    );
}
