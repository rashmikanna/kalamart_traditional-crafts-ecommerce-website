import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Alert } from 'react-bootstrap';
import client, { errorText, isLoggedIn } from '../api/axiosClient';
import OrderItems, { OrderTag } from '../components/OrderItems';
import Page, { Empty, Loading, rupees } from '../components/Page';

export default function OrderHistory() {
    const [orders, setOrders] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isLoggedIn()) return;
        client.get('/api/orders/history/')
            .then(res => setOrders(res.data))
            .catch(err => setError(errorText(err, "Your orders didn't load. Please refresh the page.")));
    }, []);

    return (
        <Page title="Your orders" narrow>
            {error && <Alert variant="danger">{error}</Alert>}
            {!isLoggedIn() && <Empty title="Log in to see your orders" to="/login" action="Log in">Orders are kept with your account.</Empty>}
            {isLoggedIn() && !orders && !error && <Loading />}
            {orders?.length === 0 && <Empty title="No orders yet" to="/products" action="Browse products">Your orders and their progress will show here.</Empty>}
            {orders?.map(order => (
                <section className="km-panel" key={order.id}>
                    <div className="km-order-head">
                        <div>
                            <h2><Link to={`/orders/${order.id}`}>Order #{order.id}</Link></h2>
                            <span className="km-muted">{new Date(order.created_at).toLocaleDateString('en-IN', { dateStyle: 'long' })}</span>
                        </div>
                        <OrderTag order={order} />
                        <span className="km-price fs-5">{rupees(order.total_price)}</span>
                    </div>
                    <OrderItems order={order} />
                </section>
            ))}
        </Page>
    );
}
