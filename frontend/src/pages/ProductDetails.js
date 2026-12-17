import React, { useContext, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Alert, Form } from 'react-bootstrap';
import { FaHeart, FaRegHeart, FaShoppingCart } from 'react-icons/fa';
import { QRCodeSVG } from 'qrcode.react';
import client, { errorText, isLoggedIn } from '../api/axiosClient';
import { CartContext } from '../context/CartContext';
import Page, { Empty, Loading, photo, Quantity, rupees, Stars } from '../components/Page';
import ProductCard from '../components/ProductCard';
import Spinner360 from '../components/Spinner360';

const EMPTY_REVIEW = { rating: 5, comment: '' };

export default function ProductDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { cart, addToCart, removeFromCart, updateQuantity } = useContext(CartContext);

    const [product, setProduct] = useState(null);
    const [loading, setLoading] = useState(true);
    const [view, setView] = useState(0); // photo number, or 'spin'
    const [craft, setCraft] = useState(null);
    const [related, setRelated] = useState([]);
    const [reviews, setReviews] = useState([]);
    const [newReview, setNewReview] = useState(EMPTY_REVIEW);
    const [reviewError, setReviewError] = useState('');
    const [inWishlist, setInWishlist] = useState(false);
    const [wishlistError, setWishlistError] = useState('');

    useEffect(() => {
        let current = true;
        const keep = set => res => current && set(res.data);
        setLoading(true);
        setProduct(null);
        setCraft(null);
        setRelated([]);
        setReviews([]);
        setInWishlist(false);
        setView(0);

        client.get(`/api/products/products/${id}/`)
            .then(({ data }) => {
                if (!current) return;
                setProduct(data);
                if (data.craft) client.get(`/api/crafts/${data.craft}/`).then(keep(setCraft)).catch(() => {});
                if (data.tags?.[0]) {
                    client.get('/api/products/products/', { params: { tags: data.tags[0], limit: 5 } })
                        .then(res => current && setRelated(res.data.filter(p => p.id !== id).slice(0, 4)))
                        .catch(() => {});
                }
            })
            .catch(() => {})
            .finally(() => current && setLoading(false));
        client.get(`/api/products/${id}/reviews/`).then(keep(setReviews)).catch(() => {});
        if (isLoggedIn()) {
            client.get('/api/usersdata/wishlist/')
                .then(res => current && setInWishlist(res.data.some(p => p.id === id)))
                .catch(() => {});
        }
        return () => { current = false; };
    }, [id]);

    const toggleWishlist = () => {
        if (!isLoggedIn()) return navigate('/login');
        setWishlistError('');
        return client.post(`/api/usersdata/wishlist/${inWishlist ? 'remove' : 'add'}_product/`, { product_id: id })
            .then(() => setInWishlist(v => !v))
            .catch(() => setWishlistError("Your wishlist didn't update. Please try again."));
    };

    const submitReview = e => {
        e.preventDefault();
        if (!isLoggedIn()) return navigate('/login');
        setReviewError('');
        return client.post(`/api/products/${id}/reviews/`, newReview)
            .then(({ data }) => {
                setReviews(prev => [data, ...prev.filter(r => r.id !== data.id)]);
                setNewReview(EMPTY_REVIEW);
            })
            .catch(err => setReviewError(errorText(err, 'Your review was not saved. Please try again.')));
    };

    if (loading) return <div className="km"><Loading /></div>;
    if (!product) {
        return (
            <Page title="Product not found">
                <Empty title="We can't find this product" to="/products" action="See all products">
                    It may have been removed by the seller.
                </Empty>
            </Page>
        );
    }

    const images = product.images.length ? product.images : [null];
    const spins = product.spin_frames?.length > 0;
    const specs = Object.entries(product.specifications || {}).filter(([, value]) => value);
    const inStock = product.available && product.stock > 0;
    const quantity = cart.find(item => item.productId === id)?.quantity || 0;
    const average = reviews.length ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : null;

    return (
        <div className="km">
            <p><Link to="/products">All products</Link></p>
            <div className="km-detail">
                <div>
                    <div className="km-stage">
                        {view === 'spin'
                            ? <Spinner360 frames={product.spin_frames} />
                            : <img src={photo(images[view], 1000)} alt={product.name} />}
                    </div>
                    {(images.length > 1 || spins) && (
                        <div className="km-thumbs">
                            {images.map((url, i) => (
                                <button
                                    type="button" key={url} className="km-thumb"
                                    aria-label={`Photo ${i + 1}`} aria-pressed={view === i} onClick={() => setView(i)}
                                >
                                    <img src={photo(url, 160)} alt="" />
                                </button>
                            ))}
                            {spins && (
                                <button type="button" className="km-thumb km-thumb--spin" aria-pressed={view === 'spin'} onClick={() => setView('spin')}>
                                    360° view
                                </button>
                            )}
                        </div>
                    )}
                </div>

                <div className="km-info">
                    {product.tags?.[0] && <div className="km-muted">{product.tags[0]}</div>}
                    <h1>{product.name}</h1>
                    {average && <p><Stars value={average} /> {average} from {reviews.length} {reviews.length === 1 ? 'review' : 'reviews'}</p>}
                    <div className="km-price">{rupees(product.price)}</div>
                    <p className="mt-3">{product.description}</p>
                    {!inStock && <p className="fw-bold">Out of stock</p>}
                    {inStock && product.stock <= 5 && <p className="fw-bold">Only {product.stock} left</p>}

                    <div className="km-buy">
                        {quantity ? (
                            <>
                                <Link to="/cart" className="km-btn">Go to cart</Link>
                                <Quantity value={quantity} max={product.stock} onChange={n => (n < 1 ? removeFromCart(id) : updateQuantity(id, n))} />
                            </>
                        ) : (
                            <button
                                type="button" className="km-btn" disabled={!inStock}
                                onClick={() => addToCart({ productId: id, name: product.name, price: product.price, image: product.images[0] })}
                            >
                                <FaShoppingCart /> Add to cart
                            </button>
                        )}
                        <button type="button" className="km-btn km-btn--line" aria-pressed={inWishlist} onClick={toggleWishlist}>
                            {inWishlist ? <FaHeart /> : <FaRegHeart />} {inWishlist ? 'In wishlist' : 'Add to wishlist'}
                        </button>
                    </div>
                    {wishlistError && <Alert variant="danger">{wishlistError}</Alert>}

                    {craft && (
                        <section className="km-story">
                            <div>
                                <h3>{craft.name}</h3>
                                <p>Practised in {craft.region}.</p>
                                <Link to={`/crafts/${craft.slug}`} state={{ fromProduct: id }}>Read how it is made</Link>
                            </div>
                            <figure>
                                <QRCodeSVG
                                    value={`${window.location.origin}/crafts/${craft.slug}`} size={84} marginSize={1}
                                    fgColor="#3b2102" title={`QR code for the story of ${craft.name}`}
                                />
                                <figcaption>Scan to read</figcaption>
                            </figure>
                        </section>
                    )}
                </div>
            </div>

            {specs.length > 0 && (
                <section className="km-section km-panel">
                    <h2>Details</h2>
                    <dl className="km-specs">
                        {specs.map(([key, value]) => (
                            <React.Fragment key={key}><dt>{key.replace(/_/g, ' ')}</dt><dd>{value}</dd></React.Fragment>
                        ))}
                    </dl>
                </section>
            )}

            <section className="km-section km-split">
                <div className="km-panel">
                    <h2>Reviews</h2>
                    {reviews.length === 0 && <p className="km-muted mb-0">No reviews yet. Be the first to write one.</p>}
                    {reviews.map(r => (
                        <article className="km-review" key={r.id}>
                            <strong>{r.user}</strong> <Stars value={r.rating} />
                            <p>{r.comment}</p>
                            <small className="km-muted">{new Date(r.created_at).toLocaleDateString('en-IN', { dateStyle: 'medium' })}</small>
                        </article>
                    ))}
                </div>
                <Form className="km-panel m-0" onSubmit={submitReview}>
                    <h2>Write a review</h2>
                    <div className="km-star-input mb-2" role="group" aria-label="Rating">
                        {[1, 2, 3, 4, 5].map(n => (
                            <button
                                type="button" key={n} className={n <= newReview.rating ? 'on' : ''}
                                aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`} aria-pressed={n === newReview.rating}
                                onClick={() => setNewReview(r => ({ ...r, rating: n }))}
                            >★</button>
                        ))}
                    </div>
                    <Form.Group controlId="reviewComment" className="mb-3">
                        <Form.Label>Your review</Form.Label>
                        <Form.Control
                            as="textarea" rows={3} maxLength={1000} required value={newReview.comment}
                            onChange={e => setNewReview(r => ({ ...r, comment: e.target.value }))}
                        />
                    </Form.Group>
                    {reviewError && <Alert variant="danger">{reviewError}</Alert>}
                    <button type="submit" className="km-btn km-btn--wide">Submit review</button>
                </Form>
            </section>

            {related.length > 0 && (
                <section className="km-section">
                    <h2>More {product.tags[0]}</h2>
                    <div className="km-grid">{related.map(p => <ProductCard key={p.id} product={p} />)}</div>
                </section>
            )}
        </div>
    );
}
