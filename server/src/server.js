import app from './app.js';
import { attachHub } from './realtime/hub.js';
import { startSimulator } from './simulator/loop.js';

const port = process.env.PORT || 4000;

const server = app.listen(port, (error) => {
  if (error) throw error;
  console.log(`Server running on http://localhost:${port}`);
  startSimulator();
});

attachHub(server);