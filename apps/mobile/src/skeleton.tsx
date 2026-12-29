import { View, type DimensionValue } from "react-native";
import { pageLayout, palette, spacing, radius } from "./theme";

type Shape = "profile" | "catalog" | "detail" | "booking" | "slots" | "schedule" | "stats" | "row";

function Block({
  width = "100%",
  height = 16,
  round = false,
}: {
  width?: DimensionValue;
  height?: number;
  round?: boolean;
}) {
  return (
    <View
      style={{
        width,
        height,
        backgroundColor: palette.border,
        borderRadius: round ? height / 2 : radius.control,
      }}
    />
  );
}

export function Skeleton({ label, shape = "row" }: { label: string; shape?: Shape }) {
  const lines = (
    <>
      <Block width="65%" height={20} />
      <Block width="90%" />
      <Block width="45%" />
    </>
  );
  const row = (
    <View
      style={{ ...pageLayout.card, flexDirection: "row", alignItems: "center", gap: spacing.md }}
    >
      <Block width={52} height={52} />
      <View style={{ flex: 1, gap: spacing.sm }}>{lines}</View>
    </View>
  );
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityState={{ busy: true }}
      style={{ gap: spacing.md }}
    >
      {shape === "profile" ? (
        <>
          <View style={{ alignItems: "center", gap: spacing.md, padding: spacing.xl }}>
            <Block width={112} height={112} round />
            <Block width="60%" height={26} />
            <Block width="32%" height={26} />
          </View>
          <Block height={48} />
          {[0, 1, 2, 3].map((i) => (
            <View key={i}>{row}</View>
          ))}
        </>
      ) : shape === "catalog" || shape === "detail" ? (
        Array.from({ length: shape === "detail" ? 1 : 2 }, (_, i) => (
          <View key={i} style={pageLayout.card}>
            <Block height={160} />
            {lines}
            <Block height={44} />
          </View>
        ))
      ) : shape === "slots" || shape === "stats" ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: spacing.sm }}>
          {Array.from({ length: shape === "stats" ? 3 : 6 }, (_, i) => (
            <View key={i} style={{ flexGrow: 1, flexBasis: "29%" }}>
              <Block height={shape === "stats" ? 100 : 44} />
            </View>
          ))}
        </View>
      ) : shape === "schedule" ? (
        <View style={pageLayout.card}>
          {lines}
          <Block height={44} />
          <Block height={44} />
          <Block height={48} />
        </View>
      ) : (
        Array.from({ length: shape === "booking" ? 2 : 1 }, (_, i) => <View key={i}>{row}</View>)
      )}
    </View>
  );
}
