var assert = require('assert');
var Docker = require('../lib/docker');

describe('createContainer', function () {
  function createWithCapturedRequest(config) {
    var docker = new Docker();
    var request;

    docker.modem.dial = function (options, callback) {
      request = options;
      callback(null, { Id: 'test-container-id' });
    };

    return docker.createContainer(config).then(function () {
      return request;
    });
  }

  it('should separate query parameters from container configuration', async function () {
    var config = {
      Image: 'ubuntu',
      name: 'my-container',
      platform: 'linux/amd64',
      Cmd: ['bash'],
      Env: ['PORT=3000'],
      HostConfig: {
        Memory: 512000000
      }
    };

    var request = await createWithCapturedRequest(config);

    assert.deepStrictEqual(request.options._query, {
      name: 'my-container',
      platform: 'linux/amd64'
    });

    assert.deepStrictEqual(request.options._body, {
      Image: 'ubuntu',
      Cmd: ['bash'],
      Env: ['PORT=3000'],
      HostConfig: {
        Memory: 512000000
      }
    });
  });

  it('should leave the query empty when name and platform are omitted', async function () {
    var config = {
      Image: 'ubuntu',
      Cmd: ['bash'],
      Env: ['PORT=3000']
    };

    var request = await createWithCapturedRequest(config);

    assert.deepStrictEqual(request.options._query, {});
    assert.deepStrictEqual(request.options._body, config);
  });

  it('should preserve explicit query and body options', async function () {
    var config = {
      _query: {
        name: 'my-container'
      },
      _body: {
        Image: 'ubuntu',
        name: 'my-container',
        platform: 'linux/amd64',
        Cmd: ['bash']
      }
    };

    var request = await createWithCapturedRequest(config);

    assert.deepStrictEqual(request.options._query, {
      name: 'my-container',
      platform: 'linux/amd64'
    });
    assert.deepStrictEqual(request.options._body, {
      Image: 'ubuntu',
      Cmd: ['bash']
    });
    assert.deepStrictEqual(config, {
      _query: {
        name: 'my-container'
      },
      _body: {
        Image: 'ubuntu',
        name: 'my-container',
        platform: 'linux/amd64',
        Cmd: ['bash']
      }
    });
  });

  it('should keep authconfig and abortSignal out of the body without mutating options', async function () {
    var authconfig = { username: 'test-user', password: 'test-password' };
    var abortSignal = { aborted: false };
    var config = {
      Image: 'ubuntu',
      authconfig: authconfig,
      abortSignal: abortSignal
    };

    var request = await createWithCapturedRequest(config);

    assert.deepStrictEqual(request.options._body, { Image: 'ubuntu' });
    assert.strictEqual(request.authconfig, authconfig);
    assert.strictEqual(request.abortSignal, abortSignal);
    assert.strictEqual(config.authconfig, authconfig);
    assert.strictEqual(config.abortSignal, abortSignal);
  });
});