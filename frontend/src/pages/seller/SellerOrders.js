import React, { useEffect, useState } from 'react';
import { Alert } from 'react-bootstrap';
import Page, { Empty, Loading, photo, rupees, Steps } from '../../components/Page';
import client, { errorText } from '../../api/axiosClient';

const SellerOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
      client.get('/api/orders/seller/')
    .then(response => {
      setOrders(response.data);
      setLoading(false);
    })
    .catch(err => {
      console.error(err);
      setError('Failed to load orders.');
      setLoading(false);
    });
  }, []);

  const advance = async item => {
    try {
      const { data } = await client.post(`/api/orders/items/${item.id}/advance/`);
      setOrders(list => list.map(o => ({
        ...o,
        items: o.items.map(i => (i.id === item.id ? { ...i, status: data.status } : i)),
      })));
    } catch (err) {
      setError(errorText(err));
    }
  };

  return (
    <Page title="Orders to send" intro="Only your own products are shown here.">
      {error && <Alert variant="danger">{error}</Alert>}
      {loading && <Loading />}
      {!loading && !error && orders.length === 0 && (
        <Empty title="No orders yet" to="/seller" action="See your products">New orders appear here, and you'll get a notification.</Empty>
      )}
      {orders.map(order => (
        <section className="km-panel" key={order.order_id}>
          <div className="km-order-head">
            <div>
              <h2>Order #{order.order_id}</h2>
              <span className="km-muted">{new Date(order.placed_on).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</span>
            </div>
            <span className={`km-tag ${order.paid ? 'km-tag--good' : ''}`}>{order.paid ? 'Paid' : 'Collect cash'}</span>
          </div>
          <h3>Send to</h3>
          <p style={{ whiteSpace: 'pre-line', overflowWrap: 'anywhere' }}>{order.shipping_address}</p>
          {order.items.map(item => (
            <div className="km-row border-top pt-3 mt-3" key={item.id}>
              <img className="km-row-photo" src={photo(item.image, 200)} alt="" />
              <div className="km-row-main">
                <strong>{item.product_name}</strong>
                <div className="km-muted">{item.quantity} × {rupees(item.price)}</div>
                <Steps status={item.status} />
              </div>
              {item.status !== 'Delivered' && (
                <button type="button" className="km-btn km-btn--small" onClick={() => advance(item)}>
                  Mark as {item.status === 'Processing' ? 'shipped' : 'delivered'}
                </button>
              )}
            </div>
          ))}
        </section>
      ))}
    </Page>
  );
};

export default SellerOrders;
