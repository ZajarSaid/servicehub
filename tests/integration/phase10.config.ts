import config from "./phase8.config";

export default {
  ...config,
  test: { ...config.test, include: ["tests/integration/phase10.test.ts"], hookTimeout: 60000 },
};
