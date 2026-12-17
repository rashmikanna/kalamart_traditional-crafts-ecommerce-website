import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import client from '../api/axiosClient';
import Page, { Empty, Loading, photo } from './Page';
import ProductCard from './ProductCard';

export default function CraftDetail() {
    const { slug } = useParams();
    const fromProduct = useLocation().state?.fromProduct;
    const [craft, setCraft] = useState(null);
    const [products, setProducts] = useState([]);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        let current = true;
        setCraft(null);
        setFailed(false);
        client.get(`/api/crafts/${slug}/`).then(res => current && setCraft(res.data)).catch(() => current && setFailed(true));
        client.get('/api/products/products/')
            .then(res => current && setProducts(res.data.filter(p => p.craft === slug).slice(0, 4)))
            .catch(() => {});
        return () => { current = false; };
    }, [slug]);

    if (failed) {
        return <Page title="Craft not found"><Empty title="We don't have this craft" to="/crafts" action="See all crafts">The link may be old.</Empty></Page>;
    }
    if (!craft) return <div className="km"><Loading /></div>;

    return (
        <Page title={craft.name} intro={craft.region}>
            <p>{fromProduct ? <Link to={`/products/${fromProduct}`}>Back to the product</Link> : <Link to="/crafts">All crafts</Link>}</p>
            {craft.hero_image && <img className="km-hero" src={photo(craft.hero_image, 1400)} alt={craft.name} />}
            <div className="km-panel">
                <div className="km-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{craft.content}</ReactMarkdown></div>
            </div>
            {craft.gallery?.length > 0 && (
                <section className="km-section">
                    <h2>Gallery</h2>
                    <div className="km-gallery">{craft.gallery.map(url => <img key={url} src={photo(url, 600)} alt="" loading="lazy" />)}</div>
                </section>
            )}
            {products.length > 0 && (
                <section className="km-section">
                    <h2>Shop this craft</h2>
                    <div className="km-grid">{products.map(p => <ProductCard key={p.id} product={p} />)}</div>
                </section>
            )}
        </Page>
    );
}
