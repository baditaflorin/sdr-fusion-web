// Extension points: feature files (audio.js, record.js, ...) register here and app.js calls them.
// See "Card template" in docs/MOBILE.md.
'use strict';

const SDR = {
  onInit: [],      // functions run once at startup, after the DOM is ready
  onStatus: [],    // functions called with every status object (also again after a reconnect)
  onEvent: {},     // SSE event name -> handler(parsedData)
  onReconnect: [], // functions called when the event stream came back after a drop: re-fetch your lists here
};
