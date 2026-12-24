// Route Electron response-stream failures through the request's normal error
// handler. Some upstream multipart-range paths only listen on the request.
const guarded = new WeakSet();
function guardUpdateTransport(updater) {
  const executor = updater?.httpExecutor;
  if (!executor || typeof executor.createRequest !== 'function' || guarded.has(executor)) return updater;
  const createRequest = executor.createRequest.bind(executor);
  executor.createRequest = function(options, callback) {
    let request;
    request = createRequest(options, response => {
      let failed = false;
      const fail = error => {
        if (failed) return;
        failed = true;
        request.emit('error', error);
      };
      response.on('error', fail);
      response.on('aborted', () => {
        const error = new Error('Update response aborted before completion');
        error.code = 'ECONNRESET';
        fail(error);
      });
      callback(response);
    });
    return request;
  };
  guarded.add(executor);
  return updater;
}
module.exports = {guardUpdateTransport};
