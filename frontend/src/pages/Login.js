import React, { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Alert, Form } from 'react-bootstrap';
import client, { errorText, isDemo, saveTokens } from '../api/axiosClient';
import Captcha, { captchaRequired } from '../components/Captcha';
import '../styles/pages.css';

function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [recaptchaToken, setRecaptchaToken] = useState(null);
  const captcha = useRef(null);
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [opening, setOpening] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (captchaRequired && !recaptchaToken) {
      setError('Please complete the reCAPTCHA.');
      return;
    }

    try {
      const response = await client.post('/api/token/', {
        username,
        password,
        recaptcha: recaptchaToken,
      });

      saveTokens(response.data);
      navigate('/');
    } catch (error) {
      setError(errorText(error, 'Login failed. Please try again.'));
      // A captcha answer only works once
      captcha.current?.reset();
      setRecaptchaToken(null);
    }
  };

  const openDemo = async () => {
    setError('');
    setOpening(true);
    try {
      const { data } = await client.post('/api/token/', { username: 'demo_buyer', password: 'Kala@12345' });
      saveTokens(data);
      navigate('/');
    } catch (err) {
      setError(errorText(err, 'The demo server is still waking up. Please try again in a minute.'));
      setOpening(false);
    }
  };

  return (
    <div className="km km-auth">
      <div className="km-auth-photo" style={{ backgroundImage: 'url(/images/cheriyal.jpeg)' }} />
      <Form className="km-auth-form" onSubmit={handleSubmit}>
        <h1>Welcome back</h1>
        <div className="km-fields">
          <Form.Group controlId="username">
            <Form.Label>Username</Form.Label>
            <Form.Control required autoComplete="username" value={username} onChange={e => setUsername(e.target.value)} />
          </Form.Group>
          <Form.Group controlId="password">
            <Form.Label>Password</Form.Label>
            <div className="km-password">
              <Form.Control
                id="password" type={showPassword ? 'text' : 'password'} required autoComplete="current-password"
                value={password} onChange={e => setPassword(e.target.value)}
              />
              <button type="button" className="km-link" onClick={() => setShowPassword(v => !v)}>{showPassword ? 'Hide' : 'Show'}</button>
            </div>
          </Form.Group>
          <Captcha ref={captcha} onChange={setRecaptchaToken} />
          {error && <Alert variant="danger" className="mb-0">{error}</Alert>}
          <button type="submit" className="km-btn km-btn--wide">Log in</button>
          {isDemo && (
            <button type="button" className="km-btn km-btn--gold km-btn--wide" onClick={openDemo} disabled={opening}>
              {opening ? 'Opening the demo…' : 'Try the demo account'}
            </button>
          )}
        </div>
        {isDemo
          ? <p className="km-muted mt-4 mb-0">This is a public demo. New accounts are switched off.</p>
          : <p className="mt-4 mb-0">New to KalaMart? <Link to="/signup">Create an account</Link></p>}
      </Form>
    </div>
  );
}

export default Login;
