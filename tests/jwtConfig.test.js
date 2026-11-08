const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const RUTA_CONFIG = path.resolve(__dirname, '../src/config/jwtConfig.js');

const cargarConfig = (jwtSecret) => {
    const env = { ...process.env };
    delete env.JWT_SECRET;
    if (jwtSecret !== undefined) env.JWT_SECRET = jwtSecret;
    return spawnSync(process.execPath, ['-e', `require(${JSON.stringify(RUTA_CONFIG)})`], { env, encoding: 'utf8' });
};

test('sin JWT_SECRET el arranque falla', () => {
    const resultado = cargarConfig();
    assert.notEqual(resultado.status, 0);
    assert.match(resultado.stderr, /JWT_SECRET es obligatorio/);
});

test('rechaza JWT_SECRET vacío o demasiado corto', () => {
    for (const valor of ['', '   ', 'secreto-corto']) {
        const resultado = cargarConfig(valor);
        assert.notEqual(resultado.status, 0, `debió rechazar: ${JSON.stringify(valor)}`);
    }
});

test('acepta un JWT_SECRET de al menos 32 caracteres', () => {
    const secreto = 'a'.repeat(32);
    const resultado = cargarConfig(secreto);
    assert.equal(resultado.status, 0, resultado.stderr);
    assert.doesNotMatch(resultado.stdout, new RegExp(secreto));
});
