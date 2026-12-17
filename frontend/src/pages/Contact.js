import React, { useState } from 'react';
import { Alert, Form } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import client, { errorText } from '../api/axiosClient';
import Page from '../components/Page';

const EMPTY = { name: '', email: '', message: '' };

export default function Contact() {
    const [form, setForm] = useState(EMPTY);
    const [sent, setSent] = useState(false);
    const [error, setError] = useState('');
    const [sending, setSending] = useState(false);

    const change = e => setForm(f => ({ ...f, [e.target.name]: e.target.value }));

    const submit = async e => {
        e.preventDefault();
        setSending(true);
        setSent(false);
        setError('');
        try {
            await client.post('/api/contact/', form);
            setSent(true);
            setForm(EMPTY);
        } catch (err) {
            setError(errorText(err));
        } finally {
            setSending(false);
        }
    };

    return (
        <Page title="Contact us" intro="Questions about an order, a craft or selling with us? Write to us.">
            <div className="km-split">
                <Form className="km-panel" onSubmit={submit}>
                    {sent && <Alert variant="success">Thanks, your message has been sent.</Alert>}
                    {error && <Alert variant="danger">{error}</Alert>}
                    <div className="km-fields km-fields--two">
                        <Form.Group controlId="name">
                            <Form.Label>Name</Form.Label>
                            <Form.Control name="name" autoComplete="name" value={form.name} onChange={change} maxLength={100} required />
                        </Form.Group>
                        <Form.Group controlId="email">
                            <Form.Label>Email</Form.Label>
                            <Form.Control type="email" name="email" autoComplete="email" value={form.email} onChange={change} required />
                        </Form.Group>
                    </div>
                    <Form.Group controlId="message" className="my-3">
                        <Form.Label>Message</Form.Label>
                        <Form.Control as="textarea" rows={6} name="message" value={form.message} onChange={change} maxLength={2000} required />
                    </Form.Group>
                    <button type="submit" className="km-btn" disabled={sending}>{sending ? 'Sending…' : 'Send message'}</button>
                </Form>
                <aside>
                    <h2>Quick answers</h2>
                    <p>To check on an order, open <Link to="/orders/history">your orders</Link>.</p>
                    <p>Payments, selling and privacy are covered in <Link to="/help">Help and FAQ</Link>.</p>
                </aside>
            </div>
        </Page>
    );
}
