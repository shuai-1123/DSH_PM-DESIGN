"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.prototypeIdentityDigest = prototypeIdentityDigest;
function prototypeIdentityDigest(value, length) {
    if (length === void 0) { length = 14; }
    var bytes = new TextEncoder().encode(value), size = Math.ceil((bytes.length + 9) / 64) * 64, data = new Uint8Array(size);
    data.set(bytes);
    data[bytes.length] = 128;
    var view = new DataView(data.buffer);
    view.setUint32(size - 8, Math.floor(bytes.length / 0x20000000));
    view.setUint32(size - 4, (bytes.length * 8) >>> 0);
    var h0 = 0x67452301, h1 = 0xefcdab89, h2 = 0x98badcfe, h3 = 0x10325476, h4 = 0xc3d2e1f0;
    var w = new Uint32Array(80);
    var rol = function (n, b) { return (n << b) | (n >>> (32 - b)); };
    for (var offset = 0; offset < size; offset += 64) {
        for (var i = 0; i < 16; i++)
            w[i] = view.getUint32(offset + i * 4);
        for (var i = 16; i < 80; i++)
            w[i] = rol(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
        var a = h0, b = h1, c = h2, d = h3, e = h4;
        for (var i = 0; i < 80; i++) {
            var f = i < 20 ? (b & c) | (~b & d) : i < 40 ? b ^ c ^ d : i < 60 ? (b & c) | (b & d) | (c & d) : b ^ c ^ d;
            var k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
            var t = (rol(a, 5) + f + e + k + w[i]) | 0;
            e = d;
            d = c;
            c = rol(b, 30);
            b = a;
            a = t;
        }
        h0 = (h0 + a) | 0;
        h1 = (h1 + b) | 0;
        h2 = (h2 + c) | 0;
        h3 = (h3 + d) | 0;
        h4 = (h4 + e) | 0;
    }
    return [h0, h1, h2, h3, h4].map(function (n) { return (n >>> 0).toString(16).padStart(8, '0'); }).join('').slice(0, length);
}
