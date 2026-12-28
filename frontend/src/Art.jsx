export default function VaultoraLogo({ size = 35, hero = false }) {
  return (
    <img
      className={hero ? "art" : undefined}
      alt=""
      src="/mark.svg"
      width={hero ? 600 : size}
      height={hero ? 520 : size}
    />
  );
}
