import React, { useEffect, useState } from 'react';
import { Alert } from 'react-bootstrap';
import client, { errorText, isLoggedIn } from '../api/axiosClient';
import Page, { Empty, Loading } from '../components/Page';

export default function Notifications() {
    const [items, setItems] = useState(null);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isLoggedIn()) return;
        client.get('/api/notifications/')
            .then(res => {
                setItems(res.data);
                if (res.data.some(n => !n.read)) client.post('/api/notifications/read/').catch(() => {});
            })
            .catch(err => setError(errorText(err)));
    }, []);

    return (
        <Page title="Notifications" narrow>
            {error && <Alert variant="danger">{error}</Alert>}
            {!isLoggedIn() && <Empty title="Log in to see your notifications" to="/login" action="Log in">We'll tell you when an order ships.</Empty>}
            {isLoggedIn() && !items && !error && <Loading />}
            {items?.length === 0 && <Empty title="Nothing yet">Order updates will show up here.</Empty>}
            {items?.length > 0 && (
                <div className="km-panel">
                    {items.map(n => (
                        <div key={n.id} className={`km-note ${n.read ? '' : 'km-note--new'}`}>
                            {n.title}
                            <div className="km-muted fw-normal">{n.message}</div>
                            <small className="km-muted fw-normal">{new Date(n.created_at).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</small>
                        </div>
                    ))}
                </div>
            )}
        </Page>
    );
}
