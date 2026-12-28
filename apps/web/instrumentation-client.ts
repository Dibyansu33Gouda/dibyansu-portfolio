import { initBotId } from 'botid/client/core';

const isLocalHost =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1', '0.0.0.0', '[::1]'].includes(window.location.hostname);

if (!isLocalHost) {
  initBotId({
    protect: [
      { path: '/api/chat', method: 'POST' },
      { path: '/api/contact', method: 'POST' },
      { path: '/api/sandbox', method: 'POST' },
      { path: '/api/projects/*', method: 'POST' },
    ],
  });
}
