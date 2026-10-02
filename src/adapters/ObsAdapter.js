const OBSWebSocket = require("obs-websocket-js").default;
const { bitacoraService } = require("../services/bitacoraService");

const CONFIG_BOXES = {
    1: { url: process.env.OBS_BOX1_URL, password: process.env.OBS_BOX1_PASSWORD, },
    2: { url: process.env.OBS_BOX2_URL, password: process.env.OBS_BOX2_PASSWORD, },
    3: { url: process.env.OBS_BOX3_URL, password: process.env.OBS_BOX3_PASSWORD, },
    4: { url: process.env.OBS_BOX4_URL, password: process.env.OBS_BOX4_PASSWORD, },
    5: { url: process.env.OBS_BOX5_URL, password: process.env.OBS_BOX5_PASSWORD, },
};

async function iniciarTransmision(numeroBox) {
    const obs = new OBSWebSocket();

    try {
        const config = CONFIG_BOXES[numeroBox];
        
        if (!config || !config.url) {
            throw new Error(`No existe configuración de OBS para el Box ${numeroBox}`);
        }
        
        await obs.connect(config.url, config.password);
        await obs.call("StartStream");

        return { exito: true, box: numeroBox, };
    } catch (error) {
        await bitacoraService.registrarEvento({
            usuario: null,
            descripcion: `Fallo al iniciar transmisión OBS en Box ${numeroBox}: ${error.message}`,
            clasificacion: "Grave",
        });
        return {
            exito: false,
            box: numeroBox,
            error: error.message,
        };
    } finally {
        try {
            await obs.disconnect();
        } catch (error) {
            await bitacoraService.registrarEvento({
                usuario: null,
                descripcion: `Fallo al desconectar de OBS en Box ${numeroBox}: ${error.message}`,
                clasificacion: "Advertencia",
            });
        }
    }
}

module.exports = { iniciarTransmision };