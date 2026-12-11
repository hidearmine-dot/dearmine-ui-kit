import { ICON_PATHS, type IconName } from "./icon-paths";

type IconProps = {
  name: IconName;
  size?: number;
  className?: string;
};

/** Icon nét mảnh dùng chung, cùng markup với `A.icon()` của mockup. */
export function Icon({ name, size = 20, className }: IconProps) {
  return (
    <svg
      className={className ? `ic ${className}` : "ic"}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: ICON_PATHS[name] }}
    />
  );
}
