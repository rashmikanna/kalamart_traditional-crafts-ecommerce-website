import React, { useContext, useEffect, useRef, useState } from 'react';
import { Alert, Form } from 'react-bootstrap';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Lottie from 'react-lottie-player';
import client, { errorText, isDemo, isLoggedIn } from '../api/axiosClient';
import { CartContext } from '../context/CartContext';
import Page, { Empty, Loading, rupees } from '../components/Page';
import successAnimation from '../assets/success.json';

const loadRazorpay = () => new Promise((resolve, reject) => {
    if (window.Razorpay) return resolve();
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = resolve;
    script.onerror = () => reject(new Error('Could not load Razorpay.'));
    return document.body.appendChild(script);
});

export default function Checkout() {
    const { cart, clearCart } = useContext(CartContext);
    const navigate = useNavigate();
    const [params] = useSearchParams();
    const returnedOrder = params.get('order');
    const stripeResult = params.get('stripe');

    const [methods, setMethods] = useState([]);
    const [method, setMethod] = useState('COD');
    const [address, setAddress] = useState('');
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    const [done, setDone] = useState(false);
    const handledReturn = useRef(false);

    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

    const finish = orderId => {
        clearCart();
        setDone(true);
        setTimeout(() => navigate(`/orders/${orderId}`, { replace: true }), 2500);
    };

    // The server checks the payment itself. The browser only says "please check".
    const confirm = async (orderId, proof = {}) => {
        setBusy(true);
        try {
            const { data } = await client.post(`/api/orders/${orderId}/confirm/`, proof);
            if (data.status === 'Processing') finish(orderId);
            else setError('We received your payment after this order was cancelled. Please contact us for a refund.');
        } catch (err) {
            setError(errorText(err, `We could not confirm the payment for order #${orderId}. Check Order History before paying again.`));
        } finally {
            setBusy(false);
        }
    };

    const cancel = orderId => client.post(`/api/orders/${orderId}/cancel/`).catch(() => {});

    useEffect(() => {
        client.get('/api/orders/payment-methods/').then(res => setMethods(res.data)).catch(() => {});
    }, []);

    // Coming back from Stripe's payment page
    useEffect(() => {
        if (!returnedOrder || handledReturn.current) return;
        handledReturn.current = true;
        if (stripeResult === 'success') {
            confirm(returnedOrder);
        } else {
            cancel(returnedOrder);
            setError('Payment was cancelled. Your cart is still here.');
        }
        // Runs once per return, guarded by handledReturn.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [returnedOrder, stripeResult]);

    const payWithRazorpay = async (order, payment) => {
        try {
            await loadRazorpay();
        } catch (err) {
            await cancel(order.id);
            throw err;
        }
        let paid = false;
        new window.Razorpay({
            key: payment.razorpay_key,
            order_id: payment.razorpay_order_id,
            amount: payment.amount,
            currency: payment.currency,
            name: 'KalaMart',
            description: `Order #${order.id}`,
            handler: proof => { paid = true; confirm(order.id, proof); },
            modal: {
                ondismiss: () => {
                    if (paid) return;
                    cancel(order.id);
                    setError('Payment was cancelled. Your cart is still here.');
                },
            },
        }).open();
    };

    const submit = async e => {
        e.preventDefault();
        setError('');
        setBusy(true);
        try {
            const { data: order } = await client.post('/api/orders/create/', {
                shipping_address: address,
                payment_method: method,
                items: cart.map(item => ({ product_id: item.productId, quantity: item.quantity })),
            });
            if (method === 'COD') finish(order.id);
            else if (method === 'Card') window.location.assign(order.payment.checkout_url);
            else await payWithRazorpay(order, order.payment);
        } catch (err) {
            setError(errorText(err, err.response ? undefined : 'Could not place the order. Please try again.'));
        } finally {
            setBusy(false);
        }
    };

    if (done) {
        return (
            <div className="km km--narrow">
                <div className="km-panel km-empty" role="status">
                    <Lottie loop={false} animationData={successAnimation} play style={{ width: 150, height: 150, margin: 'auto' }} />
                    <h2>Order placed successfully!</h2>
                    <p>Opening your order…</p>
                </div>
            </div>
        );
    }

    const options = methods.length ? methods : [{ value: 'COD', label: 'Cash on delivery' }];

    return (
        <Page title="Checkout">
            {error && <Alert variant="danger">{error}</Alert>}
            {!isLoggedIn() && (
                <Empty title="Log in to check out" to="/login" action="Log in">Your cart will still be here.</Empty>
            )}
            {isLoggedIn() && cart.length === 0 && (busy ? <Loading text="Checking your payment…" /> : (
                <Empty title="Your cart is empty" to="/products" action="Browse products">Add something first, then come back here.</Empty>
            ))}
            {isLoggedIn() && cart.length > 0 && (
                <Form className="km-split" onSubmit={submit}>
                    <div>
                        <div className="km-panel">
                            <h2>Where should we send it?</h2>
                            <Form.Group controlId="shippingAddress">
                                <Form.Label>Shipping address</Form.Label>
                                <Form.Control
                                    as="textarea" rows={4} maxLength={500} required
                                    placeholder="Name, house, street, city, PIN code and phone number"
                                    value={address} onChange={e => setAddress(e.target.value)}
                                />
                                {isDemo && <Form.Text>This demo account is shared, so please use a made-up address.</Form.Text>}
                            </Form.Group>
                        </div>
                        <div className="km-panel" role="radiogroup" aria-labelledby="payHeading">
                            <h2 id="payHeading">How will you pay?</h2>
                            {options.map(m => (
                                <label className="km-option" key={m.value}>
                                    <input type="radio" name="payment" value={m.value} checked={method === m.value} onChange={() => setMethod(m.value)} />
                                    {m.label}
                                </label>
                            ))}
                        </div>
                    </div>
                    <aside className="km-panel km-sticky m-0">
                        <h2>Your order</h2>
                        {cart.map(item => (
                            <div className="km-sum" key={item.productId}>
                                <span>{item.name} × {item.quantity}</span><span>{rupees(item.price * item.quantity)}</span>
                            </div>
                        ))}
                        <div className="km-sum km-sum--total"><span>Total</span><span>{rupees(total)}</span></div>
                        <button type="submit" className="km-btn km-btn--wide mt-3" disabled={busy}>{busy ? 'Please wait…' : 'Place order'}</button>
                        <small className="km-muted d-block mt-2">Prices are checked again when you place the order.</small>
                    </aside>
                </Form>
            )}
        </Page>
    );
}
