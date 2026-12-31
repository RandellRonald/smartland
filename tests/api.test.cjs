const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '../frontend/js/api.js'), 'utf8');

function client(response) {
    return vm.runInNewContext(source + '\n({ analyzeLocation, fetchInfrastructureContext });', {
        fetch: async () => response, console
    });
}

test('analysis preserves the server out-of-area message', async () => {
    const api = client({ ok: false, status: 400, json: async () => ({
        status: 'out_of_service_area', message: 'Outside the supported area.'
    }) });
    const result = await api.analyzeLocation(12.97, 77.59);
    assert.equal(result.success, false);
    assert.equal(result.error.message, 'Outside the supported area.');
});

test('framework validation errors give a usable fallback message', async () => {
    const api = client({ ok: false, status: 422, json: async () => ({ detail: [{ msg: 'bad input' }] }) });
    const result = await api.analyzeLocation(0, 0);
    assert.equal(result.success, false);
    assert.equal(result.error.message, 'Analysis request failed (HTTP 422).');
});

test('non-JSON error pages do not look like connection failures', async () => {
    const api = client({ ok: false, status: 503, json: async () => { throw new Error('not json'); } });
    const result = await api.analyzeLocation(0, 0);
    assert.equal(result.success, false);
    assert.equal(result.error.message, 'Analysis request failed (HTTP 503).');
});

test('infrastructure errors remain visible instead of being mistaken for results', async () => {
    const api = client({ ok: false, status: 400, json: async () => ({ message: 'Outside.' }) });
    const result = await api.fetchInfrastructureContext(12.97, 77.59);
    assert.equal(result.success, false);
    assert.equal(result.error.message, 'Outside.');
});

test('valid analysis and infrastructure responses still pass through', async () => {
    const api = client({ ok: true, status: 200, json: async () => ({ data_provenance: 'Demo only' }) });
    for (const result of [await api.analyzeLocation(9.93, 76.30), await api.fetchInfrastructureContext(9.93, 76.30)]) {
        assert.equal(result.success, true);
        assert.equal(result.data.data_provenance, 'Demo only');
    }
});
