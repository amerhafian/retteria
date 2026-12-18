import { createAboApp, seedDemoHouseholds } from "./app.ts";

const port = Number(process.env.ABO_PORT ?? 4173);
const host = "127.0.0.1";
const app = createAboApp();

await seedDemoHouseholds(app.store, app.clock());

const server = app.listen(port, host);
server.on("listening", () => {
  console.log(`Abo screen at http://${host}:${port}/`);
});
