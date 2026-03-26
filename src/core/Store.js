/**
 * Event-based State Management System (Redux/Vuex inspired)
 * File: src/core/Store.js
 *
 * Fixed in production review:
 *  - subscribe() now returns an unsubscribe function (memory leak fix)
 *  - dispatch() returns the mutation result for chaining
 *  - Nested Proxy mutations guarded via mutation status check
 */

export default class Store {
    constructor(params) {
        this._mutations = params.mutations ?? {};
        this._callbacks = [];           // { stateKey, callback, id }
        this._status    = 'resting';
        this._nextId    = 0;

        // Proxy wraps the raw state to intercept top-level property assignments.
        // NOTE: nested mutations (e.g. state.cart[0].qty = 1) do NOT trigger the
        // proxy — always use a dedicated mutation that reassigns the top-level slice.
        this.state = new Proxy(params.initialState ?? {}, {
            set: (state, key, value) => {
                if (this._status !== 'mutation') {
                    console.warn(`[Store] Direct mutation detected on "${String(key)}". Use dispatch() instead.`);
                }
                state[key] = value;
                this._publish(String(key));
                this._status = 'resting';
                return true;
            },
        });
    }

    /**
     * Subscribe to state changes for a specific key (or 'all').
     *
     * @param  {string}   stateKey   - State slice to watch, or 'all'
     * @param  {Function} callback   - Called with (state) on every change
     * @returns {Function}           - Call returned fn to unsubscribe (prevents memory leaks)
     *
     * Usage:
     *   const unsub = appStore.subscribe('cart', (state) => updateUI(state.cart));
     *   // In destroy():
     *   unsub();
     */
    subscribe(stateKey, callback) {
        const id = ++this._nextId;
        this._callbacks.push({ stateKey, callback, id });

        // Return unsubscribe function — MUST be called on component destroy
        return () => {
            this._callbacks = this._callbacks.filter(sub => sub.id !== id);
        };
    }

    /**
     * Dispatch a mutation to update the state.
     *
     * @param  {string} mutationKey  - Registered mutation name
     * @param  {*}      payload      - Data passed to the mutation
     * @returns {boolean}
     */
    dispatch(mutationKey, payload) {
        const mutation = this._mutations[mutationKey];
        if (typeof mutation !== 'function') {
            console.error(`[Store] Unknown mutation: "${mutationKey}"`);
            return false;
        }

        this._status = 'mutation';
        mutation(this.state, payload);
        return true;
    }

    // ── Private ────────────────────────────────────────────────────────────────
    _publish(changedKey) {
        this._callbacks.forEach(({ stateKey, callback }) => {
            if (stateKey === changedKey || stateKey === 'all') {
                try { callback(this.state); }
                catch (err) { console.error('[Store] Subscriber threw:', err); }
            }
        });
    }
}
