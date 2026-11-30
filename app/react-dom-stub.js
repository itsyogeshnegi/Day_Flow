// Safe react-dom stub for React Native / Expo environment
// Resolves Clerk's dependency on react-dom without pulling in conflicting Web React 18 DOM internals

const ReactCurrentDispatcher = { current: null };

module.exports = {
  createPortal: (children) => children,
  findDOMNode: () => null,
  render: () => null,
  hydrate: () => null,
  unmountComponentAtNode: () => false,
  version: "19.3.0",
  __SECRET_INTERNALS_DO_NOT_USE_OR_YOU_WILL_BE_FIRED: {
    ReactCurrentDispatcher,
    Events: [],
  },
  default: {
    createPortal: (children) => children,
    findDOMNode: () => null,
  },
};
