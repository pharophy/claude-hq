import 'dotenv/config';
import { AdminServer } from './adminServer';

const port = process.env.PORT ? parseInt(process.env.PORT) : 3737;
const server = new AdminServer(port);

server.start();

process.on('SIGTERM', () => {
  console.log('SIGTERM received, closing server...');
  server.close();
  process.exit(0);
});

process.on('SIGINT', () => {
  console.log('SIGINT received, closing server...');
  server.close();
  process.exit(0);
});
