const { fetchStats } = require('./github');

module.exports = ({ login }) => fetchStats(login);
