import { describe, expect, it } from 'bun:test';
import { resolveUserAIConfig, validateAIBaseUrl } from '../../lib/gemini';

describe('AI endpoint and key egress guards', () => {
  it('rejects local, private, metadata, mapped IPv6 and cleartext endpoints', () => {
    for (const url of [
      'http://api.example.com/v1',
      'https://localhost/v1',
      'https://127.0.0.1/v1',
      'https://10.1.2.3/v1',
      'https://172.16.0.1/v1',
      'https://192.168.1.1/v1',
      'https://169.254.169.254/latest/meta-data',
      'https://[::1]/v1',
      'https://[::ffff:127.0.0.1]/v1',
      'https://[fd00::1]/v1',
    ]) expect(() => validateAIBaseUrl(url)).toThrow();
  });

  it('requires an explicit non-empty key when a request overrides the endpoint', () => {
    expect(() => resolveUserAIConfig(
      { aiProvider: 'openai', aiApiKey: 'stored-secret' },
      null,
      { baseUrl: 'https://attacker.example/v1', apiKey: '   ' },
    )).toThrow(/non-empty API key in the same request/);
  });

  it('allows valid HTTPS public endpoints and refuses implicit localhost custom defaults', () => {
    expect(validateAIBaseUrl('https://api.example.com/v1/')).toBe('https://api.example.com/v1');
    expect(resolveUserAIConfig({aiProvider:'custom'}).baseUrl).toBe('');
  });
});
