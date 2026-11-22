const store = new Map();

module.exports = {
  getItem: jest.fn(async (key) => (store.has(key) ? store.get(key) : null)),
  setItem: jest.fn(async (key, value) => {
    store.set(key, String(value));
  }),
  removeItem: jest.fn(async (key) => {
    store.delete(key);
  }),
  multiGet: jest.fn(async (keys) => keys.map((k) => [k, store.has(k) ? store.get(k) : null])),
  multiSet: jest.fn(async (pairs) => {
    pairs.forEach(([k, v]) => store.set(k, String(v)));
  }),
  multiRemove: jest.fn(async (keys) => {
    keys.forEach((k) => store.delete(k));
  }),
  clear: jest.fn(async () => {
    store.clear();
  }),
};
