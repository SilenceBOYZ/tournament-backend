import { buildApp } from "./app";
import { env } from "./env";

async function main() {
  const app = await buildApp();
  await app.listen({ host: env.HOST, port: env.PORT });
  // Dev only: print the full route table so you can see every mounted path.
  if (env.NODE_ENV !== "production") app.log.info(`Routes:\n${app.printRoutes({ commonPrefix: false })}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
