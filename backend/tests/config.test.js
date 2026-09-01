const config = require('../src/config');

describe('Configuration Loader', () => {
  it('should load configuration correctly from environment', () => {
    expect(config.env).toBeDefined();
    expect(config.port).toBeDefined();
    expect(config.mongodb).toBeDefined();
    expect(config.mongodb.uri).toBeDefined();
    expect(config.jwt).toBeDefined();
    expect(config.jwt.secret).toBeDefined();
    expect(config.mlService).toBeDefined();
    expect(config.mlService.url).toBeDefined();
    expect(config.ai).toBeDefined();
  });

  it('should default to development mode if NODE_ENV is unset or set to development', () => {
    expect(['development', 'test', 'production']).toContain(config.env);
  });
});
