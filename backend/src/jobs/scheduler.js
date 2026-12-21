const cron = require('node-cron');
const { runDueChecks } = require('../services/monitoringService');

let task;
let running = false;

function startScheduler() {
  if (task) return task;
  task = cron.schedule('* * * * *', async () => {
    if (running) return;
    running = true;
    try {
      await runDueChecks();
    } catch (error) {
      console.error('Monitor scheduler pass failed:', error);
    } finally {
      running = false;
    }
  });
  void runDueChecks().catch((error) => console.error('Initial monitor check pass failed:', error));
  return task;
}

function stopScheduler() {
  task?.stop();
  task = undefined;
}

module.exports = { startScheduler, stopScheduler };
