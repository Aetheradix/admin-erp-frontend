/**
 * DOMAIN LAYER
 *
 * Business rules and entities that are independent of the UI framework,
 * the backend and any storage. Nothing in this folder may import from
 * pages, components, the store, services, hooks or providers — that rule is
 * enforced by ESLint (see `eslint.config.js`).
 */
export * from './permissions';
export * from './payroll/taxCalculation';
export * from './projects/projectProgress';
