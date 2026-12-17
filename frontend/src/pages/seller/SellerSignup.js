import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import client, { errorText, isLoggedIn } from '../../api/axiosClient';
import { Alert, Form } from 'react-bootstrap';
import Page from '../../components/Page';
import VoiceInput, { VoiceLanguagePicker } from '../../components/VoiceInput';

export default function SellerSignup() {
    const navigate = useNavigate();
    const [formData, setFormData] = useState({
        shop_name: '',
        craft_category: '',
        district: '',
        village: '',
        govt_id_type: '',
        govt_id_number: '',
        bank_account_no: '',
        bank_ifsc: '',
        id_document: null,
    });
    const [msg, setMsg] = useState('');
    const [err, setErr] = useState(false);
    const [loading, setLoading] = useState(false);
    const [voiceLang, setVoiceLang] = useState('te-IN');

    const handleChange = e => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleFileChange = e => {
        setFormData(prev => ({ ...prev, id_document: e.target.files[0] }));
    };

    const handleSubmit = async e => {
        e.preventDefault();
        if (!isLoggedIn()) {
            navigate('/login');
            return;
        }
        setLoading(true);
        setErr(false);

        const data = new FormData();
        Object.entries(formData).forEach(([key, val]) => {
            if (val != null) data.append(key, val);
        });

        try {
            await client.post(
                '/api/seller/signup/',
                data
            );
            setMsg('Application submitted, pending approval.');
            setTimeout(() => navigate('/seller-panel/status'), 1000);
        } catch (error) {
            setErr(true);
            setMsg(errorText(error, 'Submission failed.'));
        } finally {
            setLoading(false);
        }
    };

    const field = (name, label, { speak, ...props } = {}) => (
        <Form.Group controlId={name} key={name}>
            <Form.Label>{label}</Form.Label>
            <div className="km-speak">
                <Form.Control required name={name} value={formData[name]} onChange={handleChange} {...props} />
                {speak && (
                    <VoiceInput lang={voiceLang} label={label} setValue={text => setFormData(prev => ({ ...prev, [name]: text }))} />
                )}
            </div>
        </Form.Group>
    );

    return (
        <Page title="Sell on KalaMart" intro="Tell us about your craft. An admin checks every application before products can be listed." narrow>
            <Form onSubmit={handleSubmit}>
                <section className="km-panel">
                    <h2>Your shop</h2>
                    <VoiceLanguagePicker value={voiceLang} onChange={setVoiceLang} />
                    <div className="km-fields km-fields--two">
                        {field('shop_name', 'Shop name', { speak: true, maxLength: 100 })}
                        {field('craft_category', 'What you make', { speak: true, maxLength: 100 })}
                        {field('district', 'District', { speak: true, maxLength: 50 })}
                        {field('village', 'Village', { speak: true, maxLength: 100 })}
                    </div>
                </section>
                <section className="km-panel">
                    <h2>Identity check</h2>
                    <p className="km-muted">Only admins who review applications can see this.</p>
                    <div className="km-fields km-fields--two">
                        {field('govt_id_type', 'ID type', { placeholder: 'For example, Voter ID', maxLength: 50 })}
                        {/* ID and bank numbers are typed, so they are never sent to a speech service */}
                        {field('govt_id_number', 'ID number', { autoComplete: 'off', maxLength: 50 })}
                    </div>
                    <Form.Group controlId="id_document" className="mt-3">
                        <Form.Label>Photo or PDF of your ID</Form.Label>
                        <Form.Control required type="file" accept=".jpg,.jpeg,.png,.pdf" onChange={handleFileChange} />
                        <Form.Text>JPG, PNG or PDF, up to 5 MB.</Form.Text>
                    </Form.Group>
                </section>
                <section className="km-panel">
                    <h2>Bank account</h2>
                    <div className="km-fields km-fields--two">
                        {field('bank_account_no', 'Account number', { autoComplete: 'off', inputMode: 'numeric', maxLength: 18 })}
                        {field('bank_ifsc', 'IFSC code', { autoComplete: 'off', maxLength: 11 })}
                    </div>
                </section>
                {msg && <Alert variant={err ? 'danger' : 'success'} className="mt-4">{msg}</Alert>}
                <button type="submit" className="km-btn mt-4" disabled={loading}>{loading ? 'Submitting…' : 'Submit application'}</button>
            </Form>
        </Page>
    );
}
