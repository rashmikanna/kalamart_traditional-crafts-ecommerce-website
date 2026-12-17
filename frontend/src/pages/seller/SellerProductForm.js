import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Alert, Form } from 'react-bootstrap';
import Page, { photo } from '../../components/Page';
import client, { errorText } from '../../api/axiosClient';

import VoiceInput, { VoiceLanguagePicker } from '../../components/VoiceInput';

const API_BASE = '/api';

const presetSpecs = {
    'karimnagar-silver-filigrees': [
        'material',
        'technique',
        'design',
        'dimensions',
        'weight',
        'care',
        'origin',
    ],
    'dokra-metal-crafts': [
        'material',
        'technique',
        'design',
        'dimensions',
        'weight',
        'finish',
        'care',
        'origin',
    ],
};

export default function SellerProductForm() {
    const { id } = useParams();
    const isEdit = Boolean(id);
    const navigate = useNavigate();

    const [categories, setCategories] = useState([]);
    const [crafts, setCrafts] = useState([]);
    const [form, setForm] = useState({
        name: '',
        description: '',
        price: '',
        stock: '',
        category: '',
        craft: '',
        available: true,
        images: [],
        frames: [],          // for 360° frames
        specifications: []
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);
    const [voiceLang, setVoiceLang] = useState('te-IN');

    // load dropdowns & existing product
    useEffect(() => {
        client.get(`${API_BASE}/products/categories/`)
            .then(r => setCategories(r.data))
            .catch(() => { /* ignore */ });

        client.get(`${API_BASE}/crafts/`)
            .then(r => setCrafts(r.data))
            .catch(() => { /* ignore */ });

        if (isEdit) {
            setLoading(true);
            client.get(`${API_BASE}/products/products/${id}/`)
                .then(r => {
                    const d = r.data;
                    setForm({
                        name: d.name || '',
                        description: d.description || '',
                        price: d.price?.toString() || '',
                        stock: d.stock?.toString() || '',
                        category: d.category || '',
                        craft: d.craft || '',
                        available: d.available,
                        images: d.images || [],
                        frames: [],  // we only send new frames
                        specifications: Object.entries(d.specifications || {}).map(
                            ([k, v]) => ({ key: k, value: v })
                        )
                    });
                })
                .catch(() => setError('Failed to load product'))
                .finally(() => setLoading(false));
        }
    }, [id, isEdit]);

    // auto‑fill specs for new products
    useEffect(() => {
        if (!isEdit && form.craft && presetSpecs[form.craft]) {
            setForm(f => ({
                ...f,
                specifications: presetSpecs[f.craft].map(key => ({ key, value: '' }))
            }));
        }
    }, [form.craft, isEdit]);

    const handleChange = e => {
        const { name, value, type, checked } = e.target;
        setForm(prev => ({
            ...prev,
            [name]: type === 'checkbox' ? checked : value
        }));
    };

    // single image upload
    const handleImageUpload = e => {
        const file = e.target.files[0];
        if (!file) return;
        const fd = new FormData();
        fd.append('image', file);
        client.post(`${API_BASE}/products/upload-image/`, fd)
            .then(r => setForm(p => ({
                ...p,
                images: [...p.images, r.data.image_url]
            })))
            .catch(err => setError(errorText(err, 'Image upload failed')));
    };

    // 360° frames selection only (not yet uploaded)
    const handleFramesChange = e => {
        const files = Array.from(e.target.files);
        setForm(prev => ({ ...prev, frames: files }));
    };

    // specs add/remove
    const handleSpecChange = (i, field, v) => {
        const specs = [...form.specifications];
        specs[i][field] = v;
        setForm(p => ({ ...p, specifications: specs }));
    };
    const addSpec = () =>
        setForm(p => ({
            ...p,
            specifications: [...p.specifications, { key: '', value: '' }]
        }));
    const removeSpec = i =>
        setForm(p => ({
            ...p,
            specifications: p.specifications.filter((_, j) => j !== i)
        }));

    const handleSubmit = async e => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        // build specs object
        const specsObj = {};
        form.specifications.forEach(s => {
            if (s.key && s.value) specsObj[s.key] = s.value;
        });

        // core payload
        const payload = {
            name: form.name,
            description: form.description,
            price: parseFloat(form.price),
            stock: parseInt(form.stock, 10),
            category: form.category,
            craft: form.craft,
            tags: crafts.filter(c => c.slug === form.craft).map(c => c.name),
            available: form.available,
            images: form.images,
            specifications: specsObj,
        };

        try {
            // create or update
            const url = isEdit
                ? `${API_BASE}/products/products/${id}/`
                : `${API_BASE}/products/products/`;
            const method = isEdit ? 'put' : 'post';
            const res = await client({
                method,
                url,
                data: payload
            });

            const prodId = isEdit ? id : res.data.id;
            // upload frames if any
            if (form.frames.length > 0) {
                const fd = new FormData();
                form.frames.forEach(f => fd.append('frames', f));
                await client.post(
                    `${API_BASE}/products/products/${prodId}/upload-spin-frames/`,
                    fd
                );
            }

            navigate('/seller');
        } catch (err) {
            setError(errorText(err, 'Could not save the product.'));
        } finally {
            setLoading(false);
        }
    };

    return (
        <Page title={isEdit ? 'Edit product' : 'Add a product'} narrow>
            <Form onSubmit={handleSubmit}>
                <section className="km-panel">
                    <h2>About the product</h2>
                    <VoiceLanguagePicker value={voiceLang} onChange={setVoiceLang} />
                    <div className="km-fields">
                        <Form.Group controlId="name">
                            <Form.Label>Name</Form.Label>
                            <div className="km-speak">
                                <Form.Control name="name" value={form.name} onChange={handleChange} maxLength={200} required />
                                <VoiceInput lang={voiceLang} label="name" setValue={text => setForm(p => ({ ...p, name: text }))} />
                            </div>
                        </Form.Group>
                        <Form.Group controlId="description">
                            <Form.Label>Description</Form.Label>
                            <div className="km-speak">
                                <Form.Control as="textarea" rows={4} name="description" value={form.description} onChange={handleChange} maxLength={5000} />
                                <VoiceInput lang={voiceLang} label="description" setValue={text => setForm(p => ({ ...p, description: text }))} />
                            </div>
                        </Form.Group>
                    </div>
                    <div className="km-fields km-fields--two mt-3">
                        <Form.Group controlId="category">
                            <Form.Label>Category</Form.Label>
                            <Form.Select name="category" value={form.category} onChange={handleChange} required>
                                <option value="">Choose a category</option>
                                {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                            </Form.Select>
                        </Form.Group>
                        <Form.Group controlId="craft">
                            <Form.Label>Craft</Form.Label>
                            <Form.Select name="craft" value={form.craft} onChange={handleChange} required>
                                <option value="">Choose a craft</option>
                                {crafts.map(c => <option key={c.slug} value={c.slug}>{c.name}</option>)}
                            </Form.Select>
                        </Form.Group>
                    </div>
                </section>

                <section className="km-panel">
                    <h2>Price and stock</h2>
                    <div className="km-fields km-fields--two">
                        <Form.Group controlId="price">
                            <Form.Label>Price in rupees</Form.Label>
                            <Form.Control name="price" type="number" step="0.01" min="1" value={form.price} onChange={handleChange} required />
                        </Form.Group>
                        <Form.Group controlId="stock">
                            <Form.Label>How many you have</Form.Label>
                            <Form.Control name="stock" type="number" min="0" value={form.stock} onChange={handleChange} required />
                        </Form.Group>
                    </div>
                    <Form.Check
                        id="available" name="available" type="switch" className="mt-3" label="Buyers can order this"
                        checked={form.available} onChange={handleChange}
                    />
                </section>

                <section className="km-panel">
                    <h2>Photos</h2>
                    <Form.Group controlId="images">
                        <Form.Label>Add a photo</Form.Label>
                        <Form.Control type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageUpload} />
                        <Form.Text>JPG, PNG or WebP, up to 5 MB. Add as many as 10, one at a time.</Form.Text>
                    </Form.Group>
                    {form.images.length > 0 && (
                        <div className="d-flex flex-wrap gap-3 mt-3">
                            {form.images.map(url => (
                                <div key={url} className="text-center">
                                    <img className="km-row-photo d-block" src={photo(url, 200)} alt="" />
                                    <button type="button" className="km-link small" onClick={() => setForm(p => ({ ...p, images: p.images.filter(u => u !== url) }))}>Remove</button>
                                </div>
                            ))}
                        </div>
                    )}
                    <Form.Group controlId="frames" className="mt-4">
                        <Form.Label>360° view (optional)</Form.Label>
                        <Form.Control type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleFramesChange} />
                        <Form.Text>
                            Turn the product a little between photos, then select them all together, in order. 20 to 36 photos work best.
                            {form.frames.length > 0 && <strong> {form.frames.length} selected.</strong>}
                        </Form.Text>
                    </Form.Group>
                </section>

                <section className="km-panel">
                    <h2>Details</h2>
                    <p className="km-muted">For example, material, size, weight or care.</p>
                    {form.specifications.map((s, i) => (
                        <div className="d-flex gap-2 mb-2 align-items-center" key={i}>
                            <Form.Control aria-label={`Detail ${i + 1} name`} placeholder="Material" value={s.key} onChange={e => handleSpecChange(i, 'key', e.target.value)} />
                            <Form.Control aria-label={`Detail ${i + 1} value`} placeholder="Cotton" value={s.value} onChange={e => handleSpecChange(i, 'value', e.target.value)} />
                            <button type="button" className="km-link" onClick={() => removeSpec(i)}>Remove</button>
                        </div>
                    ))}
                    <button type="button" className="km-btn km-btn--line km-btn--small mt-2" onClick={addSpec}>Add a detail</button>
                </section>

                {error && <Alert variant="danger" className="mt-4">{error}</Alert>}
                <button type="submit" className="km-btn mt-4" disabled={loading}>
                    {loading ? 'Saving…' : isEdit ? 'Save changes' : 'Add product'}
                </button>
            </Form>
        </Page>
    );
}
