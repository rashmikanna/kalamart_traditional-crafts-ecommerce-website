import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import client from '../api/axiosClient';
import Page, { Empty, Loading, photo } from './Page';

export default function CraftsPage() {
    const [crafts, setCrafts] = useState(null);
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        client.get('/api/crafts/').then(res => setCrafts(res.data)).catch(() => setFailed(true));
    }, []);

    return (
        <Page title="Our heritage crafts" intro="Where each craft comes from, and how it is made.">
            {failed && <Empty title="Crafts didn't load">Check that the backend is running, then refresh this page.</Empty>}
            {!crafts && !failed && <Loading />}
            <div className="km-crafts">
                {crafts?.map(craft => (
                    <Link key={craft.slug} to={`/crafts/${craft.slug}`} className="km-craft">
                        {craft.hero_image && <img src={photo(craft.hero_image, 700)} alt="" loading="lazy" />}
                        <div>
                            <h2>{craft.name}</h2>
                            <p className="km-muted mb-0">{craft.region}</p>
                            <p>{craft.excerpt}</p>
                        </div>
                    </Link>
                ))}
            </div>
        </Page>
    );
}
