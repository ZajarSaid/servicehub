import { tabOptions } from "../src/tab-options";

test.each([true, false])("tabs stay in place with headerShown=%s", (headerShown) => {
  const options = tabOptions(headerShown);
  expect(options.headerShown).toBe(headerShown);
  expect(options.animation).toBe("none");
  expect(options.sceneStyleInterpolator).toBeUndefined();
  expect(options.transitionSpec).toBeUndefined();
});
