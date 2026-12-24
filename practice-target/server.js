'use strict';
const { createApp } = require('./src/app');

const port = Number(process.env.PORT) || 4871;
// 127.0.0.1 only: the practice target must never be reachable from other machines.
createApp().listen(port, '127.0.0.1', () => {
  console.log(`Vidyanta Notice Board (practice target) on http://localhost:${port}`);
  console.log('Fictional data. Test it only on this computer.');
});
