import React, { useState } from 'react';
import { Form } from 'react-bootstrap';

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

const LANGUAGES = [
    { code: 'te-IN', label: 'తెలుగు' },
    { code: 'hi-IN', label: 'हिन्दी' },
    { code: 'en-IN', label: 'English' },
];

// One choice for the whole form, so artisans don't pick it for every field.
export function VoiceLanguagePicker({ value, onChange }) {
    if (!SpeechRecognition) return null;
    return (
        <Form.Group controlId="voiceLanguage" className="mb-4">
            <Form.Label>🎤 Language you will speak</Form.Label>
            <Form.Select value={value} onChange={e => onChange(e.target.value)}>
                {LANGUAGES.map(l => <option key={l.code} value={l.code}>{l.label}</option>)}
            </Form.Select>
            <Form.Text>Your browser may send the recording to its own speech service.</Form.Text>
        </Form.Group>
    );
}

export default function VoiceInput({ setValue, lang = 'te-IN', label }) {
    const [listening, setListening] = useState(false);
    const [error, setError] = useState('');

    // Not every browser supports this (Firefox doesn't), so typing always works.
    if (!SpeechRecognition) return null;

    const start = () => {
        const recognition = new SpeechRecognition();
        recognition.lang = lang;
        recognition.onstart = () => { setListening(true); setError(''); };
        recognition.onend = () => setListening(false);
        recognition.onresult = e => setValue(e.results[0][0].transcript.trim());
        recognition.onerror = e => setError(
            e.error === 'not-allowed' ? 'Please allow the microphone.' : "Didn't catch that. Try again.");
        recognition.start();
    };

    return (
        <span className="ms-2 text-nowrap">
            <button
                type="button"
                onClick={start}
                disabled={listening}
                className={`btn rounded-circle ${listening ? 'btn-danger' : 'btn-light border'}`}
                aria-label={listening ? 'Listening' : `Speak ${label}`}
                title={listening ? 'Listening…' : 'Speak'}
            >
                🎤
            </button>
            {error && <small className="text-danger d-block text-wrap" role="alert">{error}</small>}
        </span>
    );
}
