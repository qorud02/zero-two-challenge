const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('zeroTwoChallenge', {
  platform: process.platform
});
