import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Confetti from 'react-confetti';
import client from '../api/axiosClient';
import { Empty, Loading } from '../components/Page';

export default function Verify() {
    const { uidb64, token } = useParams();
    const [status, setStatus] = useState('checking');
    const sent = useRef(false);

    // The link works once, so make sure it is only used once.
    useEffect(() => {
        if (sent.current) return;
        sent.current = true;
        client.get(`/api/activate/${uidb64}/${token}/`)
            .then(() => setStatus('done'))
            .catch(() => setStatus('failed'));
    }, [uidb64, token]);

    return (
        <div className="km km--narrow">
            {status === 'checking' && <Loading text="Activating your account…" />}
            {status === 'done' && (
                <>
                    <Confetti recycle={false} colors={['#8a1c12', '#d97706', '#ffb300', '#b45309']} />
                    <Empty title="Your account is activated" to="/login" action="Log in">You can now shop, save a wishlist or apply to sell.</Empty>
                </>
            )}
            {status === 'failed' && (
                <div className="km-panel km-empty">
                    <h2>This link doesn't work</h2>
                    <p>It may be old or already used. If you activated your account before, just log in.</p>
                    <Link to="/login" className="km-btn">Log in</Link>
                </div>
            )}
        </div>
    );
}
