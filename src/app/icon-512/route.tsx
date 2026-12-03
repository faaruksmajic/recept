import { ImageResponse } from "next/og";
import { AppIcon } from "@/components/AppIcon";

export const dynamic = "force-static";

export function GET() {
  return new ImageResponse(<AppIcon size={512} />, { width: 512, height: 512 });
}
