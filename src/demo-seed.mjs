import { MSF, vertical } from './demo-env.mjs';
import { block, empty, compile } from './letter.mjs';

function email(subject, heading, text, button, illustration) {
  let design = { ...empty(), width: 600, paper: '#ffffff', bg: '#eaf2f1', preheader: heading,
    blocks: [
      block('image', { src: MSF.images + illustration, alt: 'QuantumPlay', width: 500, align: 'center' }),
      block('heading', { text: heading, size: 30, color: '#15394a' }),
      block('text', { text, size: 17 }),
      block('button', { text: button, url: 'https://example.invalid/', bg: '#126851', color: '#ffffff' }),
    ],
  };
  return { subject, design, body: compile(design, subject) };
}
export function makeSeed() {
  const specs = [
    ['trigger', { event: 'status', filter: 'completed', filterLabel: 'Completed', user_limit: '0' }],
    ['delay', { mode: 'minutes', minutes: '1440', at: '' }],
    ['email', email('Did you like your order? Leave us a review', 'How was your order?',
      'Hello, {{name}}! It has been a day since order #{{order_id}} was completed. Share your experience — your feedback helps us improve.', 'Review your order', 'quest.jpg')],
    ['delay', { mode: 'minutes', minutes: '51840', at: '' }],
    ['email', email('Long time no see — here is your bonus!', 'We miss you!',
      'Hello, {{name}}! It has been a while, so we prepared a bonus: promo code **WELCOME10** gives you 10% off your next order. This promo code is for demo purposes only.', 'View the offer', 'recon.jpg')],
  ];
  const nodes = specs.map(([type, data], i) => ({
    id: `demo-node-${i}`, type, data,
    position: vertical ? { x: 0, y: i * 120 } : { x: i * 224, y: 85 },
  }));
  const edges = nodes.slice(1).map((target, i) => ({
    id: `demo-edge-${i}`, source: nodes[i].id, target: target.id, sourceHandle: 'next',
  }));
  return { id: 1, active: true, title: 'After purchase: review → return bonus', graph: { nodes, edges } };
}