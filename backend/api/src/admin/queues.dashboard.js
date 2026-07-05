const { createBullBoard } = require("@bull-board/api");
const { BullMQAdapter } = require("@bull-board/api/bullMQAdapter");
const { ExpressAdapter } = require("@bull-board/express");
const { submissionQueue } = require("../config/queue");

function createQueueDashboard() {
  const serverAdapter = new ExpressAdapter();
  serverAdapter.setBasePath("/admin/queues");

  createBullBoard({
    queues: [new BullMQAdapter(submissionQueue)],
    serverAdapter
  });

  return serverAdapter.getRouter();
}

module.exports = { createQueueDashboard };
