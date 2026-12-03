/** The app icon: a paprika-red bowl on paper, drawn for next/og so no binary assets are needed. */
export function AppIcon({ size }: { size: number }) {
  const bowl = Math.round(size * 0.56);
  return (
    <div
      style={{
        width: size,
        height: size,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: "#f6f1e9",
      }}
    >
      <div
        style={{
          width: bowl,
          height: Math.round(bowl / 2),
          marginTop: Math.round(bowl / 4),
          background: "#b3401f",
          borderBottomLeftRadius: bowl,
          borderBottomRightRadius: bowl,
          display: "flex",
        }}
      />
    </div>
  );
}
