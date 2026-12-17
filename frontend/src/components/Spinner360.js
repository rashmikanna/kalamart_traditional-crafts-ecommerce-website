import React, { useEffect, useRef, useState } from 'react';
import { Spinner } from 'react-bootstrap';
import { photo } from './Page';

const PIXELS_PER_FRAME = 8;

/** Drag sideways (or use the arrow keys) to turn the product. */
export default function Spinner360({ frames }) {
    const [index, setIndex] = useState(0);
    const [loaded, setLoaded] = useState(0);
    const [touched, setTouched] = useState(false);
    const lastX = useRef(null);
    const urls = frames.map(f => photo(f, 800));
    const key = frames.join();

    // Fetch every frame first, so turning never flickers.
    useEffect(() => {
        let current = true;
        setLoaded(0);
        setIndex(0);
        key.split(',').forEach(f => {
            const img = new Image();
            img.onload = img.onerror = () => current && setLoaded(n => n + 1);
            img.src = photo(f, 800);
        });
        return () => { current = false; };
    }, [key]);

    const turn = steps => {
        setTouched(true);
        setIndex(i => (((i + steps) % frames.length) + frames.length) % frames.length);
    };
    const onPointerDown = e => {
        lastX.current = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
    };
    const onPointerMove = e => {
        if (lastX.current === null) return;
        const steps = Math.trunc((e.clientX - lastX.current) / PIXELS_PER_FRAME);
        if (steps) {
            turn(-steps);
            lastX.current += steps * PIXELS_PER_FRAME;
        }
    };
    const stop = () => { lastX.current = null; };
    const onKeyDown = e => {
        if (e.key === 'ArrowLeft') turn(-1);
        else if (e.key === 'ArrowRight') turn(1);
        else return;
        e.preventDefault();
    };

    if (loaded < frames.length) {
        return (
            <div className="km-spin" role="status">
                <div className="text-center">
                    <Spinner animation="border" />
                    <p className="mt-2 mb-0">Loading 360° view: {loaded} of {frames.length}</p>
                </div>
            </div>
        );
    }
    return (
        <div
            className="km-spin" tabIndex={0} role="slider"
            aria-label="Turn the product" aria-valuemin={1} aria-valuemax={frames.length} aria-valuenow={index + 1}
            onPointerDown={onPointerDown} onPointerMove={onPointerMove}
            onPointerUp={stop} onPointerCancel={stop} onKeyDown={onKeyDown}
        >
            <img src={urls[index]} alt="" draggable={false} />
            {!touched && <span className="km-spin-hint">Drag to turn</span>}
        </div>
    );
}
