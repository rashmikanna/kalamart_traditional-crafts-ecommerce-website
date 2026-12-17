import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert } from 'react-bootstrap';
import Page, { Empty, Loading } from '../../components/Page';
import client, { errorText } from '../../api/axiosClient';

export default function SellerStatus() {
    const [status, setStatus] = useState(null);
    const [error, setError] = useState('');
    const navigate = useNavigate();

    useEffect(() => {
        const check = () => client.get('/api/seller/status/')
            .then(res => {
                setStatus(res.data);
                setError('');
                if (res.data.approved) navigate('/seller');
            })
            .catch(err => setError(errorText(err)));
        check();
        const timer = setInterval(check, 15000);
        return () => clearInterval(timer);
    }, [navigate]);

    return (
        <Page title="Your seller application" narrow>
            {error && <Alert variant="danger">{error}</Alert>}
            {!status && !error && <Loading />}
            {status && !status.applied && (
                <Empty title="You haven't applied yet" to="/signup/seller" action="Apply to sell">It takes about five minutes.</Empty>
            )}
            {status?.applied && !status.approved && (
                <Empty title="We're checking your application">
                    Your application is waiting for approval. This page moves on by itself once it's approved.
                </Empty>
            )}
        </Page>
    );
}
