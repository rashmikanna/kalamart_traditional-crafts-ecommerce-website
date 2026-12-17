import React from 'react';
import { Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import '../styles/pages.css';

export const PLACEHOLDER = '/default-placeholder-image.jpg';

export const rupees = value => `₹${Number(value).toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;

// Asks Cloudinary for a smaller copy, so pages load faster.
export const photo = (url, width = 600) =>
    (url || PLACEHOLDER).replace('/image/upload/', `/image/upload/c_limit,w_${width},q_auto,f_auto/`);

/** The maroon header with the temple border, and the page body under it. */
export default function Page({ title, intro, actions, narrow, children }) {
    return (
        <>
            <header className="km-header">
                <div className="km-header-inner">
                    <div>
                        <h1>{title}</h1>
                        {intro && <p>{intro}</p>}
                    </div>
                    {actions}
                </div>
            </header>
            <div className={`km ${narrow ? 'km--narrow' : ''}`}>{children}</div>
        </>
    );
}

export function Loading({ text = 'Loading…' }) {
    return <div className="km-empty" role="status"><Spinner animation="border" /><p className="mt-3">{text}</p></div>;
}

export function Empty({ title, children, to, action }) {
    return (
        <div className="km-panel km-empty">
            <h2>{title}</h2>
            <p>{children}</p>
            {to && <Link to={to} className="km-btn">{action}</Link>}
        </div>
    );
}

export function Steps({ status }) {
    const all = ['Processing', 'Shipped', 'Delivered'];
    return (
        <ol className="km-steps" aria-label={`Status: ${status}`}>
            {all.map((step, i) => <li key={step} className={i <= all.indexOf(status) ? 'done' : ''}>{step}</li>)}
        </ol>
    );
}

export function Stars({ value }) {
    const full = Math.round(value);
    return (
        <span className="km-stars" role="img" aria-label={`${value} out of 5 stars`}>
            {'★'.repeat(full)}<i>{'★'.repeat(5 - full)}</i>
        </span>
    );
}

export function Quantity({ value, max = Infinity, onChange }) {
    return (
        <span className="km-qty">
            <button type="button" aria-label="One less" onClick={() => onChange(value - 1)}>−</button>
            <span aria-live="polite">{value}</span>
            <button type="button" aria-label="One more" disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
        </span>
    );
}
