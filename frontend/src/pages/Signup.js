import React, { useRef, useState } from 'react';
import { Alert, Form } from 'react-bootstrap';
import client, { errorText } from '../api/axiosClient';
import Captcha, { captchaRequired } from '../components/Captcha';
import { Link } from 'react-router-dom';
import '../styles/pages.css';


export default function Signup() {
    const [username, setUsername] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [msg, setMsg] = useState('');
    const [err, setErr] = useState(false);
    const [loading, setLoading] = useState(false);
    const [pwdErrors, setPwdErrors] = useState([]);
    const [signupSuccess, setSignupSuccess] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [captchaToken, setCaptchaToken] = useState(null);
    const captcha = useRef(null);

    const handleSignup = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErr(false);
        setMsg('');
        setPwdErrors([]);

        if (captchaRequired && !captchaToken) {
            setMsg('Please complete the reCAPTCHA');
            setErr(true);
            setLoading(false);
            return;
        }

        try {
            await client.post('/api/signup/', {
                username,
                email,
                password,
                recaptcha: captchaToken, 
            });

            setSignupSuccess(true);
        } catch (error) {
            setErr(true);
            // A captcha answer only works once
            captcha.current?.reset();
            setCaptchaToken(null);
            const pwdErrs = error.response?.data?.password_errors;
            if (Array.isArray(pwdErrs)) {
                setPwdErrors(pwdErrs);
            } else {
                setMsg(errorText(error, 'Signup failed.'));
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="km km-auth">
            <div className="km-auth-photo" style={{ backgroundImage: 'url(/images/weave.jpeg)' }} />
            {signupSuccess ? (
                <div className="km-auth-form" role="status">
                    <h1>Check your email</h1>
                    <p>We sent a link to <strong>{email}</strong>. Open it to activate your account, then log in.</p>
                    <Link to="/login" className="km-btn">Go to log in</Link>
                </div>
            ) : (
                <Form className="km-auth-form" onSubmit={handleSignup}>
                    <h1>Create your account</h1>
                    <div className="km-fields">
                        <Form.Group controlId="username">
                            <Form.Label>Username</Form.Label>
                            <Form.Control required autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} />
                        </Form.Group>
                        <Form.Group controlId="email">
                            <Form.Label>Email</Form.Label>
                            <Form.Control type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
                        </Form.Group>
                        <Form.Group controlId="password">
                            <Form.Label>Password</Form.Label>
                            <div className="km-password">
                                <Form.Control
                                    id="password" type={showPassword ? 'text' : 'password'} required autoComplete="new-password"
                                    aria-describedby="passwordHelp" value={password} onChange={e => setPassword(e.target.value)}
                                />
                                <button type="button" className="km-link" onClick={() => setShowPassword(v => !v)}>{showPassword ? 'Hide' : 'Show'}</button>
                            </div>
                            <Form.Text id="passwordHelp">At least 8 characters, with a capital letter, a number and a symbol.</Form.Text>
                        </Form.Group>
                        <Captcha ref={captcha} onChange={setCaptchaToken} />
                        {pwdErrors.length > 0 && (
                            <Alert variant="warning" className="mb-0">
                                <ul className="mb-0 ps-3">{pwdErrors.map(e => <li key={e}>{e}</li>)}</ul>
                            </Alert>
                        )}
                        {err && msg && <Alert variant="danger" className="mb-0">{msg}</Alert>}
                        <button type="submit" className="km-btn km-btn--wide" disabled={loading}>{loading ? 'Creating account…' : 'Create account'}</button>
                    </div>
                    <p className="mt-4 mb-0">Already have an account? <Link to="/login">Log in</Link></p>
                </Form>
            )}
        </div>
    );
}
