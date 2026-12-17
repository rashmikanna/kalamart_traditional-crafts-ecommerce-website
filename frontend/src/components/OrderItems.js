import React from 'react';
import { photo, rupees, Steps } from './Page';

/** The products in a buyer's order, with delivery progress. */
export default function OrderItems({ order }) {
    return order.items.map(item => (
        <div className="km-row" key={item.id}>
            <img className="km-row-photo" src={photo(item.image, 200)} alt="" />
            <div className="km-row-main">
                <strong>{item.product_name}</strong>
                <div className="km-muted">{item.quantity} × {rupees(item.price)}</div>
                {order.status === 'Processing' && <Steps status={item.status} />}
            </div>
            <span className="km-price">{rupees(item.price * item.quantity)}</span>
        </div>
    ));
}

export function OrderTag({ order }) {
    const look = { Cancelled: 'bad', 'Refund due': 'bad' }[order.status] || (order.paid ? 'good' : '');
    const text = order.status !== 'Processing' ? order.status : order.paid ? 'Paid' : 'Pay on delivery';
    return <span className={`km-tag ${look && `km-tag--${look}`}`}>{text}</span>;
}
