import React from 'react';
import { Link } from 'react-router-dom';
import { photo, rupees } from './Page';

export default function ProductCard({ product }) {
    const soldOut = !product.available || product.stock < 1;
    return (
        <Link to={`/products/${product.id}`} className="km-product">
            <div className="km-product-photo">
                <img src={photo(product.images?.[0], 500)} alt="" loading="lazy" />
                {soldOut ? <span className="km-badge km-badge--quiet">Out of stock</span>
                    : product.spin_frames?.length > 0 && <span className="km-badge">360° view</span>}
            </div>
            <div className="km-product-name">{product.name}</div>
            {product.tags?.[0] && <div className="km-muted small">{product.tags[0]}</div>}
            <div className="km-price">{rupees(product.price)}</div>
        </Link>
    );
}
