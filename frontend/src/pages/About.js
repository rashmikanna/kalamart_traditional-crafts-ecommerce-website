import React from 'react';
import { Link } from 'react-router-dom';
import Page from '../components/Page';

const VALUES = [
    ['Empowerment', 'Fair pay and recognition for every artisan.'],
    ['Authenticity', 'Genuine, handcrafted goods you can trust.'],
    ['Sustainability', 'Eco-friendly materials and practices.'],
    ['Community', 'Lasting bonds between makers and buyers.'],
];

export default function About() {
    return (
        <Page title="About us" intro="Kala Mart means “art market” in Telugu.">
            <section className="km-about">
                <div>
                    <h2>Our story</h2>
                    <p className="fs-5">
                        Founded in the heart of Telangana, our platform emerged from a passion for preserving traditional handlooms
                        and handicrafts. We saw talented artisans striving for global reach, so we harnessed technology to connect
                        makers and buyers.
                    </p>
                    <Link to="/crafts" className="km-btn">See our crafts</Link>
                </div>
                <img src="/images/weave.jpeg" alt="A weaver at a handloom" />
            </section>
            <section className="km-section km-panel">
                <h2>What we offer</h2>
                <ul className="mb-0">
                    <li>Curated handloom sarees, fabrics and accessories</li>
                    <li>Metalware, woodcraft and other Telangana handicrafts</li>
                    <li>The story and technique behind every craft</li>
                </ul>
            </section>
            <section className="km-section">
                <h2>Our values</h2>
                <dl className="km-values">
                    {VALUES.map(([name, text]) => <div key={name}><dt>{name}</dt><dd>{text}</dd></div>)}
                </dl>
            </section>
        </Page>
    );
}
