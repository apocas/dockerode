var expect = require('chai').expect;
var PassThrough = require('stream').PassThrough;
var Docker = require('../lib/docker');

describe('run output', function () {
  ['callback', 'promise'].forEach(function (mode) {
    it('preserves binary output in ' + mode + ' mode', async function () {
      var docker = new Docker({ modem: {} });
      var input = new PassThrough();
      var output = new PassThrough();
      var bytes = Buffer.from([0, 0xff, 0x80, 0x0a]);
      var chunks = [];
      var finished = require('events').once(output, 'finish');
      output.on('data', function (chunk) { chunks.push(chunk); });

      function result(value, callback) {
        if (callback) return callback(null, value);
        return Promise.resolve(value);
      }

      docker.createContainer = function (opts, callback) {
        return result({
          attach: function (opts, cb) { return result(input, cb); },
          start: function (opts, cb) {
            input.end(bytes);
            return result({}, cb);
          },
          wait: function (cb) { return result({ StatusCode: 0 }, cb); }
        }, callback);
      };

      if (mode === 'callback') {
        await new Promise(function (resolve, reject) {
          docker.run('test', [], output, function (err) {
            if (err) return reject(err);
            resolve();
          });
        });
      } else {
        await docker.run('test', [], output);
      }
      await finished;
      expect(Buffer.concat(chunks)).to.eql(bytes);
    });
  });
});
