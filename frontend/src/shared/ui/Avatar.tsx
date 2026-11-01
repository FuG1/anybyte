export function Avatar({ name, size = "" }: { name: string; size?: string }) {
  return (
    <span
      className={"avatar " + size}
      style={
        {
          "--avatar-hue": (name.charCodeAt(0) * 17) % 360,
        } as React.CSSProperties
      }
    >
      {name
        .split(" ")
        .map((x) => x[0])
        .slice(0, 2)
        .join("")}
    </span>
  );
}
