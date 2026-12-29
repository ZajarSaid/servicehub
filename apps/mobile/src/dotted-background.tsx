import { Image, StyleSheet, View } from "react-native";
import { palette } from "./theme";

// Metro registers the static tile and its density variants at bundle time.
// eslint-disable-next-line @typescript-eslint/no-require-imports
const dotTile = require("./dot-tile.png");

export function DottedBackground() {
  return (
    <View
      pointerEvents="none"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Image source={dotTile} resizeMode="repeat" style={styles.dotTile} />
    </View>
  );
}

const styles = StyleSheet.create({
  dotTile: { width: "100%", height: "100%", tintColor: palette.primary, opacity: 0.14 },
});
