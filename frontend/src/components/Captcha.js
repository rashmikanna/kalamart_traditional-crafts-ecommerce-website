import React from 'react';
import ReCAPTCHA from 'react-google-recaptcha';

const siteKey = process.env.REACT_APP_RECAPTCHA_SITE_KEY;

// Without a site key (local development) the captcha is simply not shown.
export const captchaRequired = !!siteKey;

const Captcha = React.forwardRef(({ onChange }, ref) => (
    siteKey ? <div className="mt-3"><ReCAPTCHA ref={ref} sitekey={siteKey} onChange={onChange} /></div> : null
));

export default Captcha;
