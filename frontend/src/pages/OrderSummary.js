import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import client from '../api/axiosClient';
import OrderItems, { OrderTag } from '../components/OrderItems';
import Page, { Empty, Loading, rupees } from '../components/Page';

const METHODS = { COD: 'Cash on delivery', Card: 'Card', Razorpay: 'UPI, netbanking or wallet' };

export default function OrderSummary() {
    const { id } = useParams();
    const [order, setOrder] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        client.get(`/api/orders/${id}/`).then(res => setOrder(res.data)).catch(() => setFailed(true));
    }, [id]);

    if (failed) {
        return (
            <Page title="Order not found">
                <Empty title="We can't show this order" to="/orders/history" action="See your orders">
                    Check that you are logged in to the account that placed it.
                </Empty>
            </Page>
        );
    }
    if (!order) return <div className="km"><Loading /></div>;

    return (
        <Page title={`Order #${order.id}`} intro={`Placed on ${new Date(order.created_at).toLocaleString('en-IN', { dateStyle: 'long', timeStyle: 'short' })}`}>
            <div className="km-split">
                <section className="km-panel">
                    <h2>Items</h2>
                    <OrderItems order={order} />
                </section>
                <aside className="km-panel m-0">
                    <h2>Summary</h2>
                    <p><OrderTag order={order} /></p>
                    <h3>Payment</h3>
                    <p>{METHODS[order.payment_method] || order.payment_method}</p>
                    <h3>Deliver to</h3>
                    <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{order.shipping_address}</p>
                    <div className="km-sum km-sum--total"><span>Total</span><span>{rupees(order.total_price)}</span></div>
                    <Link to="/products" className="km-btn km-btn--line km-btn--wide mt-3">Continue shopping</Link>
                </aside>
            </div>
        </Page>
    );
}
