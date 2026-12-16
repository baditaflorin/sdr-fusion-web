// Extension points: feature files (audio.js, record.js) register here and app.js calls them.
'use strict';

const SDR = {
  onInit: [],   // functions run once at startup, after the DOM is ready
  onStatus: [], // functions called with every status object
  onEvent: {},  // SSE event name -> handler(parsedData)
};
