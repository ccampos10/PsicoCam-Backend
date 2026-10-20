module.exports = process.env.USE_IN_MEMORY_DATA === 'true'
    ? require('./memoriaRepository')
    : require('./mongoRepository');
