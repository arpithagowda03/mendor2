'use strict';
// Sample API changes used by the dashboard. Each one holds the old and new response of an endpoint.

const scenarios = [
  {
    id: 'renamed', name: 'Field renamed', sub: 'customer_name becomes full_name',
    endpoint: 'GET /customers/{id}',
    oldRes: { id: 7, customer_name: 'Asha', city: 'Bengaluru' },
    newRes: { id: 7, full_name: 'Asha', city: 'Bengaluru' },
  },
  {
    id: 'retyped', name: 'Type changed', sub: 'price is now a number',
    endpoint: 'GET /products',
    oldRes: { sku: 'A1', price: '499' },
    newRes: { sku: 'A1', price: 499 },
  },
  {
    id: 'required', name: 'New required field', sub: 'orders need email_verified',
    endpoint: 'POST /orders',
    oldRes: { item: 'pen', qty: 2 },
    newRes: { item: 'pen', qty: 2, email_verified: true },
  },
  {
    id: 'removed', name: 'Field removed', sub: 'phone is no longer returned',
    endpoint: 'PUT /cart',
    oldRes: { cartId: 3, phone: '9876543210' },
    newRes: { cartId: 3 },
  },
];

// Find one scenario by id, or return undefined when it does not exist.
function findScenario(id) {
  return scenarios.find((s) => s.id === id);
}

module.exports = { scenarios, findScenario };
