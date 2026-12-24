// Shared desktop/server byte limits. Explicit exports support Node ESM named imports.
const MiB=1024*1024;
exports.MAX_PROTOTYPE_FILE_BYTES=10*MiB;
exports.MAX_PREVIEW_DOCUMENT_BYTES=16*MiB;
exports.MAX_PREVIEW_OPERATION_BYTES=48*MiB;
exports.MAX_DOCUMENT_REQUEST_BYTES=64*MiB;
Object.freeze(module.exports);
