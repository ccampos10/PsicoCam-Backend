module.exports = {
    JWT_SECRET: process.env.JWT_SECRET || 'psicocam_secreto_desarrollo_local',
    JWT_EXPIRES_IN: process.env.JWT_EXPIRES_IN || '8h'
};