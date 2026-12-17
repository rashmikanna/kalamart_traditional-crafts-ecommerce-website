import React from 'react';
import { Accordion } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import Page from '../components/Page';

const FAQS = [
    ['How do I check on my order?', <>
        Open <Link to="/orders/history">Order History</Link>. Each item shows whether it is processing, shipped or
        delivered, and you get a notification whenever that changes.
    </>],
    ['How can I pay?', <>
        Cash on delivery is always available. Card payments (Stripe) and UPI, netbanking and wallets (Razorpay) appear at
        checkout when they are switched on. We never see or store your card details.
    </>],
    ['I closed the payment window. What happens to my order?', <>
        The order is cancelled and the items go back into stock. Your cart is kept, so you can try again.
    </>],
    ['How do I start selling?', <>
        Create an account, then <Link to="/signup/seller">apply to sell</Link>. You can speak most answers in Telugu, Hindi
        or English. An admin checks each application before any products can be listed.
    </>],
    ['Who can see my ID and bank details?', <>
        Only KalaMart admins who review applications. They are never shown to buyers or other sellers.
    </>],
    ['I need something else', <>Send us a message from the <Link to="/contact">Contact page</Link>.</>],
];

export default function HelpFAQ() {
    return (
        <Page title="Help and FAQ" narrow>
            <div className="km-panel">
                <Accordion defaultActiveKey="0" flush>
                    {FAQS.map(([question, answer], i) => (
                        <Accordion.Item eventKey={String(i)} key={question}>
                            <Accordion.Header>{question}</Accordion.Header>
                            <Accordion.Body>{answer}</Accordion.Body>
                        </Accordion.Item>
                    ))}
                </Accordion>
            </div>
        </Page>
    );
}
