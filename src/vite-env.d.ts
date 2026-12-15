/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />
/// <reference types="google.maps" />

// Ambient type references live in this file rather than in the `types` array of
// tsconfig.json. Some build tools transpile the project from a temporary
// tsconfig outside the project directory (Vercel's Node builder does this), and
// every `types` entry then fails to resolve from there with TS2688. A reference
// in a file inside the project resolves against this project's node_modules
// wherever the including tsconfig lives.
